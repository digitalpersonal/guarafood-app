
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { subscribeToOrders, fetchOrders, markPrintJobAsDone, isTableOrComandaOrder } from '../services/orderService';
import { retryWithExponentialBackoff } from '../utils/retry';
import { useAuth } from '../services/authService'; 
import { APP_VERSION } from './VersionChecker';
import { fetchRestaurantByIdSecure, updateRestaurant } from '../services/databaseService';
import { getErrorMessage } from '../services/api';
import type { Order, CartItem, Restaurant } from '../types';
import OrdersView from './OrdersView';
import MenuManagement from './MenuManagement';
import RestaurantSettings from './RestaurantSettings';
import PrinterManagement from './PrinterManagement';
import PrintableOrder from './PrintableOrder';
import { printThermalElement } from '../utils/thermalPrint';
import TableManagement from './TableManagement';
import ComandaManagement from './ComandaManagement';
import WaiterMonitor from './WaiterMonitor';
import StaffManagement from './StaffManagement';
import HelpCenter from './HelpCenter';
import { RestaurantShareModal } from './RestaurantShareModal';
import AccountantFiscalView from './AccountantFiscalView';
import { useSound } from '../hooks/useSound';
import { useNotification } from '../hooks/useNotification';
import SettingsWorkspaceLayout, { type SettingsNavItem } from './SettingsWorkspaceLayout';

const ArrowLeftIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
  </svg>
);

const LogoutIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
    </svg>
);

const SalesDashboard = React.lazy(() => import('./SalesDashboard'));
const CustomerList = React.lazy(() => import('./CustomerList'));

type OperationalTab = 'orders' | 'waiter_monitor' | 'tables' | 'comandas' | 'help' | 'accountant';
type RestaurantSettingsTab =
    | 'printers'
    | 'accountant'
    | 'menu'
    | 'featured_promo'
    | 'financial'
    | 'customers'
    | 'delivery'
    | 'hours'
    | 'preorder'
    | 'payments'
    | 'appearance'
    | 'kilo'
    | 'loyalty'
    | 'mensalistas'
    | 'staff'
    | 'system'
    | 'help';

const OrderManagement: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { currentUser, logout } = useAuth();
    const [activeTab, setActiveTab] = useState<OperationalTab>(
        () => (currentUser?.role === 'accountant' ? 'accountant' : 'orders')
    );
    const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
    const [settingsTab, setSettingsTab] = useState<RestaurantSettingsTab>('system');
    const [orders, setOrders] = useState<Order[]>(() => {
        try {
            const cached = localStorage.getItem('guarafood-cached-orders');
            return cached ? JSON.parse(cached) : [];
        } catch {
            return [];
        }
    });
    const [restaurant, setRestaurant] = useState<Restaurant | null>(() => {
        try {
            const cached = localStorage.getItem('guarafood-cached-restaurant');
            return cached ? JSON.parse(cached) : null;
        } catch {
            return null;
        }
    });
    const [printJob, setPrintJob] = useState<{ 
        order: Order, 
        mode: 'full' | 'kitchen' | 'admin' | 'fiscal', 
        items?: CartItem[], 
        jobId?: string,
        handledSynchronously?: boolean
    } | null>(null);
    const printJobRef = useRef(printJob);
    printJobRef.current = printJob;
    const [printQueue, setPrintQueue] = useState<Array<{ 
        order: Order, 
        mode: 'full' | 'kitchen' | 'admin' | 'fiscal', 
        items?: CartItem[], 
        jobId?: string 
    }>>([]);
    const [isPrintingCooldown, setIsPrintingCooldown] = useState<boolean>(false);
    const [connectionStatus, setConnectionStatus] = useState<'CONNECTED' | 'RECONNECTING'>('CONNECTED');
    const [isManualSyncing, setIsManualSyncing] = useState(false);
    const { playNotification, initAudioContext } = useSound();
    const { addToast } = useNotification();
    
    // Modals rápidos
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const [isDeliveryFeeModalOpen, setIsDeliveryFeeModalOpen] = useState(false);
    const [quickDeliveryFee, setQuickDeliveryFee] = useState<number>(0);
    const [isSavingDeliveryFee, setIsSavingDeliveryFee] = useState(false);

    useEffect(() => {
        try {
            localStorage.removeItem('guarafood-panel-locked');
        } catch {}
    }, []);

    const handleOpenDeliveryFeeModal = () => {
        setQuickDeliveryFee(restaurant?.deliveryFee != null ? Number(restaurant.deliveryFee) : 0);
        setIsDeliveryFeeModalOpen(true);
    };

    const handleSaveDeliveryFee = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!restaurant?.id) return;
        setIsSavingDeliveryFee(true);
        try {
            const newFee = Math.max(0, Number(quickDeliveryFee) || 0);
            await updateRestaurant(restaurant.id, { deliveryFee: newFee });
            setRestaurant(prev => prev ? { ...prev, deliveryFee: newFee } : prev);
            addToast({ 
                message: `Taxa de entrega alterada com sucesso para ${newFee === 0 ? 'Grátis' : `R$ ${newFee.toFixed(2)}`}!`, 
                type: 'success' 
            });
            setIsDeliveryFeeModalOpen(false);
        } catch (err: any) {
            addToast({ message: `Erro ao alterar taxa de entrega: ${getErrorMessage(err)}`, type: 'error' });
        } finally {
            setIsSavingDeliveryFee(false);
        }
    };

    const lastSuccessfulSyncRef = useRef<number>(Date.now());
    const [lastSuccessfulSyncTime, setLastSuccessfulSyncTime] = useState<number>(Date.now());
    const isSyncingRef = useRef<boolean>(false);
    const previousOrdersStatusRef = useRef<Map<string, string>>(
        new Map(orders.filter(o => !currentUser?.restaurantId || o.restaurantId === currentUser.restaurantId).map(o => [o.id, o.status]))
    );
    const previousOrdersPaymentStatusRef = useRef<Map<string, string>>(
        new Map(orders.filter(o => !currentUser?.restaurantId || o.restaurantId === currentUser.restaurantId).map(o => [o.id, o.paymentStatus || 'paid']))
    );
    const isFirstLoadRef = useRef(true);
    const autoPrintStorageKey = `guarafood-auto-printed-orders-${currentUser?.restaurantId || 'default'}`;
    const printedOrderIdsRef = useRef<Set<string>>((() => {
        try {
            const raw = localStorage.getItem(autoPrintStorageKey);
            const parsed = raw ? JSON.parse(raw) : [];
            return new Set<string>(Array.isArray(parsed) ? parsed : []);
        } catch {
            return new Set<string>();
        }
    })());
    const processedJobIdsRef = useRef<Set<string>>(new Set());
    const alertedOrderIdsRef = useRef<Set<string>>(new Set());
    const heartbeatIntervalRef = useRef<number | null>(null);
    const reconnectGraceTimeoutRef = useRef<number | null>(null);
    const appStartTimeRef = useRef<number>(Date.now());
    const printSourceRef = useRef<HTMLDivElement | null>(null);
    const hasShownKioskTipRef = useRef<boolean>(false);
    const [isBrowserOffline, setIsBrowserOffline] = useState(!navigator.onLine);

    const markOrderAsAutoPrinted = useCallback((orderId: string) => {
        printedOrderIdsRef.current.add(orderId);
        try {
            const recent = Array.from(printedOrderIdsRef.current).slice(-300);
            localStorage.setItem(autoPrintStorageKey, JSON.stringify(recent));
        } catch {}
    }, [autoPrintStorageKey]);

    useEffect(() => {
        const handlePrintDialogOpened = () => {
            if (hasShownKioskTipRef.current) return;
            hasShownKioskTipRef.current = true;
            addToast({
                message: '💡 Pedido enviado à tela de impressão do navegador. Para sair direto no papel sem clicar em "Imprimir", abra o Chrome com --kiosk-printing (veja em 🖨️ Impressoras).',
                type: 'info',
            });
        };
        window.addEventListener('guarafood:print-dialog-opened', handlePrintDialogOpened);
        return () => window.removeEventListener('guarafood:print-dialog-opened', handlePrintDialogOpened);
    }, [addToast]);

    // Screen Wake Lock API
    const [isWakeLocked, setIsWakeLocked] = useState<boolean>(false);
    const wakeLockRef = useRef<any>(null);

    const requestWakeLock = useCallback(async () => {
        if ('wakeLock' in navigator) {
            try {
                if (wakeLockRef.current) {
                    await wakeLockRef.current.release();
                }
                const lock = await (navigator as any).wakeLock.request('screen');
                wakeLockRef.current = lock;
                setIsWakeLocked(true);
                console.log('[GuaraFood] Screen Wake Lock ativo com sucesso!');
                
                lock.addEventListener('release', () => {
                    setIsWakeLocked(false);
                    console.log('[GuaraFood] Screen Wake Lock foi liberado.');
                });
            } catch (err: any) {
                console.warn('[GuaraFood] Falha ao solicitar Screen Wake Lock:', err.message || err);
                setIsWakeLocked(false);
            }
        }
    }, []);

    const releaseWakeLock = useCallback(async () => {
        if (wakeLockRef.current) {
            try {
                await wakeLockRef.current.release();
                wakeLockRef.current = null;
            } catch (err) {
                console.error('[GuaraFood] Erro ao liberar Screen Wake Lock:', err);
            }
        }
    }, []);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                requestWakeLock();
            }
        };

        requestWakeLock();

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            releaseWakeLock();
        };
    }, [requestWakeLock, releaseWakeLock]);

    const [printerWidth, setPrinterWidth] = useState<number>(() => {
        try {
            if (restaurant?.printerWidth) return Number(restaurant.printerWidth);
            const saved = localStorage.getItem('guarafood-printer-width');
            return saved ? parseInt(saved, 10) : 80;
        } catch {
            return 80;
        }
    });
    const [printStationTick, setPrintStationTick] = useState<number>(0);

    useEffect(() => {
        const handleStationChange = () => setPrintStationTick(t => t + 1);
        window.addEventListener('guarafood:print-station-changed', handleStationChange);
        return () => window.removeEventListener('guarafood:print-station-changed', handleStationChange);
    }, []);

    // Garante que, mesmo após limpar histórico ou pressionar F5, a impressão automática esteja ativada por padrão em terminais POS/Desktop não-garçom
    useEffect(() => {
        try {
            const effectiveRole = currentUser?.role;
            const isWaiterRestricted = effectiveRole === 'waiter' || effectiveRole === 'accountant';
            const isMobileDevice = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

            if (!isWaiterRestricted && !isMobileDevice) {
                let changed = false;
                if (localStorage.getItem('guarafood-is-print-server') === null) {
                    localStorage.setItem('guarafood-is-print-server', 'true');
                    changed = true;
                }
                if (!localStorage.getItem('guarafood-print-station-id')) {
                    localStorage.setItem('guarafood-print-station-id', localStorage.getItem('guarafood-print-server-role') || 'all');
                    changed = true;
                }
                if (localStorage.getItem('guarafood-auto-print-orders') === null && restaurant?.autoPrintOrders !== false) {
                    localStorage.setItem('guarafood-auto-print-orders', 'true');
                }
                if (changed) {
                    setPrintStationTick(t => t + 1);
                }
            }
        } catch {}
    }, [currentUser?.role, restaurant?.autoPrintOrders]);

    // Carrega configuração da loja e impressoras do Banco de Dados
    useEffect(() => {
        if (!currentUser?.restaurantId) return;
        
        const loadConfig = async () => {
            try {
                // Implement automatic 3.5s timeout race to prevent rendering thread from locking under poor network condition
                const rest = await Promise.race([
                    fetchRestaurantByIdSecure(currentUser.restaurantId),
                    new Promise<null>((_, reject) => setTimeout(() => reject(new Error('Fetch timeout')), 3500))
                ]).catch(err => {
                    console.warn("[GuaraFood Offline Mode] Restaurant details fetch timed out or failed. Utilizing cached state.", err);
                    return null;
                });

                if (rest) {
                    setRestaurant(rest);
                    localStorage.setItem('guarafood-cached-restaurant', JSON.stringify(rest));
                    if (rest.printerWidth) {
                        setPrinterWidth(rest.printerWidth);
                        localStorage.setItem('guarafood-printer-width', rest.printerWidth.toString());
                    } else if (rest.printers?.length) {
                        const def = rest.printers.find((p: any) => p.isDefault) || rest.printers[0];
                        if (def?.width) {
                            setPrinterWidth(def.width);
                            localStorage.setItem('guarafood-printer-width', def.width.toString());
                        }
                    } else {
                        const saved = localStorage.getItem('guarafood-printer-width');
                        if (saved) setPrinterWidth(parseInt(saved, 10));
                    }
                    if (rest.staff) {
                        localStorage.setItem('guarafood-cached-staff', JSON.stringify(rest.staff));
                    }
                } else {
                    const saved = localStorage.getItem('guarafood-printer-width');
                    if (saved) setPrinterWidth(parseInt(saved, 10));
                }
            } catch (e) {
                const saved = localStorage.getItem('guarafood-printer-width');
                if (saved) setPrinterWidth(parseInt(saved, 10));
            }
        };
        loadConfig();
    }, [currentUser, activeTab]); // Reload staff when tabs change (e.g. after editing staff)

    // Segurança Financeira: Determina se o usuário ativo atual tem autorização para o Financeiro
    const hasFinancialAccess = useMemo(() => {
        if (currentUser?.canAccessFinancial !== undefined) {
            return Boolean(currentUser.canAccessFinancial);
        }
        if (currentUser?.role === 'admin' || currentUser?.role === 'merchant' || currentUser?.role === 'manager') {
            return true;
        }
        return false;
    }, [currentUser]);

    const effectiveRole = currentUser?.role;
    const canOpenSettings =
        effectiveRole !== 'waiter' &&
        effectiveRole !== 'kitchen' &&
        effectiveRole !== 'accountant';

    // Apenas os fluxos operacionais na tela inicial
    const visibleTabs = useMemo<OperationalTab[]>(() => {
        if (effectiveRole === 'accountant') {
            return ['accountant'];
        }
        if (effectiveRole === 'waiter') {
            return ['waiter_monitor', 'tables', 'comandas', 'help'];
        }
        if (effectiveRole === 'kitchen') {
            return ['orders', 'help'];
        }
        return ['orders', 'waiter_monitor', 'tables', 'comandas'];
    }, [effectiveRole]);

    // Itens disponíveis dentro de Configurações — ordem personalizada dos módulos do restaurante
    const settingsNavItems = useMemo<SettingsNavItem[]>(() => {
        const items: SettingsNavItem[] = [];
        const isNonOperator = effectiveRole !== 'operator';

        if (isNonOperator) {
            items.push({
                id: 'system',
                label: 'Alertas & Manutenção',
                group: 'primary',
                description: 'Ative campainha sonora nesta máquina, otimize a memória do Chrome e acesse as impressoras.',
                usageFooter: {
                    summary: 'Ajusta comportamentos locais do computador ou tablet usado no caixa/cozinha (campainha sonora e economia de memória do navegador) além de atalho rápido para impressoras.',
                    steps: [
                        'Ative Tocar Campainha em Novos Pedidos e clique em Testar Som para confirmar o áudio neste computador.',
                        'Siga o guia de Desempenho do Navegador para impedir que o Chrome suspenda a aba e atrase alertas sonoros ou impressões.',
                        'Confira o resumo das impressoras conectadas ou clique no atalho para ajustar setores e bobinas.',
                    ],
                    settingsDetails: [
                        { name: 'Alertas Sonoros', description: 'Configuração salva localmente neste navegador para soar a campainha assim que chegar um pedido novo.' },
                        { name: 'Economia de Memória / Tela Ativa', description: 'Mantém a guia do GuaraFood sempre desperta para nunca perder notificações nem pausar a fila de impressão.' },
                        { name: 'Atalho de Impressoras', description: 'Mostra quantas impressoras estão configuradas na loja e leva direto à aba de Impressora.' },
                    ],
                    tip: 'Ao trocar de computador no caixa ou formatar a máquina, lembre-se de reativar os Alertas Sonoros e conferir a estação da Impressora.',
                },
            });
        }

        items.push({
            id: 'menu',
            label: 'Cardápio',
            group: 'primary',
            description: 'Gerencie categorias, produtos, tamanhos, adicionais, combos, cupons de desconto e disponibilidade imediata.',
            usageFooter: {
                summary: 'Painel completo de gerenciamento dos itens vendidos tanto no aplicativo/link do cliente quanto nos lançamentos dos garçons e balcão.',
                steps: [
                    'Crie, renomeie ou reordene categorias e defina horários específicos caso alguma categoria só apareça em determinado turno.',
                    'Cadastre produtos com foto, descrição, preço, grupos de opções (tamanhos, sabores, bordas) e adicionais.',
                    'Use o botão de disponibilidade para pausar itens esgotados no momento sem apagar o cadastro.',
                ],
                settingsDetails: [
                    { name: 'Categorias & Ordem', description: 'Define a sequência de seções exibidas no cardápio digital e serve de base para separar impressões de Cozinha e Bar.' },
                    { name: 'Grupos de Opções e Adicionais', description: 'Permite configurar escolha obrigatória de sabores, pontos da carne ou complementos pagos à parte.' },
                    { name: 'Combos e Cupons', description: 'Monte pacotes promocionais com múltiplos itens e crie códigos de desconto por valor fixo ou percentual.' },
                    { name: 'Pausa Rápida de Produto', description: 'Oculta temporariamente itens sem estoque no aplicativo sem perder fotos nem configurações.' },
                ],
                tip: 'Mantenha cada produto na categoria correta para garantir o roteamento automático entre as impressoras de Cozinha e Bar.',
            },
        });

        if (isNonOperator) {
            items.push(
                {
                    id: 'delivery',
                    label: 'Entregas & Frete',
                    group: 'primary',
                    description: 'Defina a taxa fixa de entrega, atalhos rápidos, pausa de delivery (só retirada) e cidade atendida.',
                    usageFooter: {
                        summary: 'Centraliza todas as regras geográficas e financeiras de entrega da loja: quanto o cliente paga de frete, se o delivery está ativo agora e em qual cidade sua loja aparece.',
                        steps: [
                            'Informe o valor da taxa fixa de entrega (ou clique em Grátis para frete zero) e use o botão Salvar Taxa de Frete Agora se quiser aplicar na hora.',
                            'Em dias de chuva ou falta de motoboy, ative Desativar Entregas para aceitar somente retirada no balcão.',
                            'Confira o campo Cidade de Atendimento para garantir que clientes com GPS na sua região encontrem a loja e salve.',
                        ],
                        settingsDetails: [
                            { name: 'Valor Cobrado por Entrega (R$)', description: 'Taxa fixa somada automaticamente ao carrinho nos pedidos com opção Entrega.' },
                            { name: 'Atalhos Rápidos de Frete', description: 'Botões de 1 clique (Grátis até R$ 12) para alterar o valor sem precisar digitar.' },
                            { name: 'Apenas Retirada no Balcão', description: 'Oculta temporariamente a opção de delivery no cardápio digital mantendo retirada e mesas ativos.' },
                            { name: 'Cidade de Atendimento', description: 'Define em qual município a loja é exibida na vitrine principal do GuaraFood.' },
                        ],
                        tip: 'Na correria do expediente, você também pode clicar no botão Frete no cabeçalho superior para mudar o valor sem sair da tela de pedidos.',
                    },
                },
                {
                    id: 'hours',
                    label: 'Horários & Marmitas',
                    group: 'primary',
                    description: 'Configure dias da semana, 1º e 2º turnos de atendimento e o horário exclusivo de venda de marmitas.',
                    usageFooter: {
                        summary: 'Controla automaticamente quando o cardápio digital aparece como Aberto ou Fechado para os clientes, além de definir o intervalo específico em que marmitas de almoço ficam disponíveis.',
                        steps: [
                            'Marque a caixa ao lado de cada dia da semana em que o restaurante funciona.',
                            'Defina a abertura e fechamento do 1º turno e preencha o 2º turno caso feche durante a tarde.',
                            'Ajuste os horários de Início e Fim das Marmitas (Almoço) e clique em Salvar Configurações da Loja.',
                        ],
                        settingsDetails: [
                            { name: '1º Turno (Diurno/Principal)', description: 'Horário padrão de abertura e encerramento de cada dia marcado como aberto.' },
                            { name: '2º Turno (Opcional)', description: 'Permite ter dois períodos no mesmo dia (ex: almoço das 11h às 14h e jantar das 18h às 23h).' },
                            { name: 'Horário de Marmitas', description: 'Limita o pedido de marmitas exclusivamente à faixa de horário configurada para o almoço.' },
                        ],
                        tip: 'Sempre confira todos os dias da semana após feriados ou mudanças de expediente para não receber pedidos fora da hora.',
                    },
                }
            );
        }

        items.push({
            id: 'printers',
            label: 'Impressora',
            group: 'primary',
            description: 'Configure impressoras térmicas (58mm/80mm), setores de produção e estação automática deste computador.',
            usageFooter: {
                summary: 'Controla em quais impressoras térmicas cada via do pedido é impressa (Caixa/Balcão, Cozinha ou Bar), evitando papel desperdiçado e garantindo que cada setor receba apenas o que prepara.',
                steps: [
                    'Cadastre suas impressoras informando largura da bobina (80mm ou 58mm) e tipo de setor.',
                    'Mapeie as categorias do cardápio que devem sair em cada impressora (ex: Lanches na Cozinha, Bebidas no Bar).',
                    'Escolha qual estação este computador representa e clique em Imprimir Teste para confirmar o alinhamento.',
                ],
                settingsDetails: [
                    { name: 'Estação deste Computador', description: 'Define se esta máquina imprime todas as vias, apenas Cozinha, apenas Balcão ou fica desativada como servidor de impressão.' },
                    { name: 'Largura da Bobina (58mm / 80mm)', description: 'Ajusta automaticamente o tamanho da fonte e quebras de linha para caber na sua impressora térmica.' },
                    { name: 'Roteamento por Categoria', description: 'Envia somente itens das categorias escolhidas para a impressora de produção daquele setor.' },
                    { name: 'Via Completa vs. Via Cozinha', description: 'A via completa inclui valores e endereço; a via de cozinha destaca apenas quantidades, sabores e observações.' },
                ],
                tip: 'Para imprimir direto sem abrir a janela de confirmação do navegador, abra o Google Chrome com o atalho --kiosk-printing ativado.',
            },
        });

        if (isNonOperator) {
            items.push(
                {
                    id: 'staff',
                    label: 'Equipe & Acessos',
                    group: 'primary',
                    description: 'Cadastre garçons, cozinha, atendentes, gerentes e contadores com login próprio e controle financeiro.',
                    usageFooter: {
                        summary: 'Controla quem pode operar cada área do painel, protegendo dados financeiros, notas fiscais e alterações de preço contra acessos indevidos.',
                        steps: [
                            'Adicione cada colaborador definindo nome, e-mail, senha de 6 dígitos e função (Garçom, Atendente, Cozinha, Gerente ou Contador).',
                            'Defina individualmente quem possui permissão para visualizar o Financeiro e relatórios de vendas.',
                            'Ative ou desative o acesso do colaborador a qualquer momento diretamente no cartão da equipe.',
                        ],
                        settingsDetails: [
                            { name: 'Perfis de Acesso', description: 'Garçom enxerga apenas salão/mesas/comandas; Cozinha vê pedidos; Atendente opera vendas sem alterar configurações da loja.' },
                            { name: 'Login Individual (E-mail e Senha)', description: 'Cada colaborador acessa o GuaraFood direto do seu celular ou computador usando seu próprio e-mail e senha de 6 dígitos.' },
                            { name: 'Permissão Financeira', description: 'Restringe acesso a faturamento total, fechamento de caixa e emissão fiscal apenas a pessoas autorizadas.' },
                        ],
                        tip: 'Crie contas individuais com perfil Garçom ou Cozinha para que cada membro veja exatamente apenas o que precisa no trabalho.',
                    },
                },
                {
                    id: 'featured_promo',
                    label: 'Promoções em Destaque',
                    group: 'primary',
                    description: 'Crie ofertas especiais e combos com preço fixo exibidos em destaque no topo do cardápio digital.',
                    usageFooter: {
                        summary: 'Módulo exclusivo para montar campanhas promocionais visuais no topo da vitrine da loja, ideais para dias específicos da semana ou queima de estoque.',
                        steps: [
                            'Clique para criar uma nova promoção informando título atrativo, descrição, foto e preço promocional.',
                            'Selecione os dias da semana em que a promoção deve ficar ativa automaticamente.',
                            'Escolha os itens participantes e ative frete grátis na oferta caso deseje impulsionar as vendas.',
                        ],
                        settingsDetails: [
                            { name: 'Preço Original vs. Preço Fixo', description: 'Exibe o valor antigo riscado ao lado do valor promocional para destacar o desconto ao cliente.' },
                            { name: 'Dias da Semana Ativos', description: 'Programa automaticamente em quais dias (ex: só terça a quinta) a oferta aparece para compra.' },
                            { name: 'Frete Grátis na Promoção', description: 'Zera a taxa de entrega exclusivamente quando o pedido incluir esta oferta em destaque.' },
                            { name: 'Ativar / Pausar Oferta', description: 'Liga ou desliga a vitrine promocional sem excluir a campanha já montada.' },
                        ],
                        tip: 'Use promoções programadas em dias de menor movimento para aumentar o volume de pedidos sem mexer no preço fixo do cardápio.',
                    },
                },
                {
                    id: 'kilo',
                    label: 'Comida por Kilo',
                    group: 'primary',
                    description: 'Ative o lançamento de refeições por peso na balança e configure o preço cobrado por quilograma.',
                    usageFooter: {
                        summary: 'Permite que o caixa ou garçom lance itens de self-service / buffet informando apenas o peso da balança, calculando o total automaticamente.',
                        steps: [
                            'Ative a opção Ativar Venda por Peso.',
                            'Informe o Valor do Quilo (R$) exatamente como é praticado no restaurante.',
                            'Salve as configurações para liberar o campo de peso nos lançamentos de mesas, comandas e balcão.',
                        ],
                        settingsDetails: [
                            { name: 'Ativar Venda por Peso', description: 'Habilita a função de cálculo por balança dentro do painel operacional do restaurante.' },
                            { name: 'Valor do Quilo (R$)', description: 'Preço base por 1,000 kg usado na fórmula automática (Peso informado × Valor do Quilo).' },
                        ],
                        tip: 'Sempre atualize o Valor do Quilo aqui quando houver reajuste de tabela no buffet para manter o caixa exato.',
                    },
                },
                {
                    id: 'loyalty',
                    label: 'Clube de Fidelidade',
                    group: 'primary',
                    description: 'Recompense clientes recorrentes com acúmulo de pontos a cada real gasto e prêmios configuráveis.',
                    usageFooter: {
                        summary: 'Programa automático de fidelização que incentiva o cliente a voltar sempre ao seu restaurante acumulando pontos a cada compra.',
                        steps: [
                            'Ative a chave Ativar Clube de Pontos para ligar o programa na loja.',
                            'Defina quantos pontos o cliente ganha por cada R$ 1,00 gasto e quantos pontos precisa acumular para resgatar.',
                            'Escolha o tipo de recompensa (Desconto Fixo em R$, % de Desconto ou Prêmio Físico) e salve.',
                        ],
                        settingsDetails: [
                            { name: 'Pontos por R$ 1,00', description: 'Define a velocidade de pontuação (ex: 1 ponto por real ou 2 pontos em campanhas especiais).' },
                            { name: 'Pontos para Resgate', description: 'Meta mínima acumulada pelo cliente para liberar o benefício na próxima compra.' },
                            { name: 'Tipo de Recompensa', description: 'Permite premiar com desconto em dinheiro (R$), porcentagem (%) sobre o pedido ou um item físico gratuito.' },
                        ],
                        tip: 'Confira o quadro Resumo na parte inferior do formulário antes de salvar para validar a margem de desconto oferecida.',
                    },
                }
            );
        }

        items.push({
            id: 'customers',
            label: 'Clientes',
            group: 'primary',
            description: 'Consulte a base de clientes atendidos, telefones de contato, endereços recentes e histórico de pedidos.',
            usageFooter: {
                summary: 'Agenda automática construída a partir de todos os pedidos válidos recebidos pela loja no delivery, retirada ou salão.',
                steps: [
                    'Use a busca por nome ou telefone para localizar rapidamente o cadastro de qualquer cliente.',
                    'Consulte a frequência de compras e os pedidos anteriores realizados por aquele contato.',
                    'Utilize os dados salvos para agilizar confirmações de entrega ou atendimento telefônico.',
                ],
                settingsDetails: [
                    { name: 'Busca Rápida', description: 'Filtra instantaneamente a lista pelo nome completo, apelido ou número de WhatsApp/telefone.' },
                    { name: 'Último Endereço Utilizado', description: 'Guarda o endereço mais recente informado pelo cliente para facilitar conferência em entregas recorrentes.' },
                    { name: 'Frequência de Pedidos', description: 'Ajuda a identificar clientes mais fiéis para ações promocionais ou atendimento prioritário.' },
                ],
                tip: 'Mantenha o telefone correto nos pedidos de balcão sempre que possível para enriquecer sua base de clientes recorrentes.',
            },
        });

        if (hasFinancialAccess) {
            items.push({
                id: 'financial',
                label: 'Financeiro',
                group: 'primary',
                description: 'Acompanhe faturamento, ticket médio, divisão por forma de pagamento, despesas e fechamento de caixa.',
                usageFooter: {
                    summary: 'Visão consolidada da saúde financeira do restaurante, detalhando vendas por canal (Delivery, Retirada, Mesas e Comandas) e por meio de pagamento.',
                    steps: [
                        'Selecione o período desejado (hoje, semana, mês ou intervalo personalizado) para atualizar os totais.',
                        'Confira o detalhamento entre Dinheiro, Pix, Cartão de Crédito, Cartão de Débito e Mensalistas.',
                        'Lance despesas do caixa e utilize o resumo de fechamento para conferência ou impressão em bobina térmica.',
                    ],
                    settingsDetails: [
                        { name: 'Total Líquido vs. Cancelados', description: 'Pedidos cancelados são descontados automaticamente para o fechamento refletir apenas o valor real vendido.' },
                        { name: 'Ticket Médio e Volume', description: 'Mostra quantos pedidos foram concluídos e o valor médio gasto por cliente no período selecionado.' },
                        { name: 'Registro de Despesas', description: 'Permite abater saídas rápidas de caixa (gelo, troco, motoboy, insumos) direto no relatório.' },
                        { name: 'Fechamento Térmico', description: 'Gera um comprovante resumido do turno pronto para imprimir na impressora do caixa.' },
                    ],
                    tip: 'Faça a conferência do fechamento ao final de cada turno para cruzar os valores do Pix e da maquininha com o sistema.',
                },
            });
        }

        if (isNonOperator) {
            items.push({
                id: 'mensalistas',
                label: 'Mensalistas',
                group: 'primary',
                description: 'Habilite o módulo de mensalistas na loja e administre cadastros, consumo e pagamentos periódicos.',
                usageFooter: {
                    summary: 'Unifica a ativação e o controle completo de clientes que possuem acordo mensal ou conta periódica com o restaurante.',
                    steps: [
                        'Ative a chave Ativar Mensalistas na Loja e clique em Salvar Configurações da Loja para liberar esta opção no caixa e nas mesas.',
                        'Cadastre os mensalistas com nome, telefone, valor/plano e data de próximo vencimento.',
                        'Consulte os pedidos vinculados a cada mensalista e registre os pagamentos recebidos no fechamento.',
                    ],
                    settingsDetails: [
                        { name: 'Ativar Mensalistas na Loja', description: 'Habilita a opção Mensalista nas formas de recebimento e no acompanhamento operacional.' },
                        { name: 'Carteira de Mensalistas', description: 'Lista os clientes cadastrados, histórico de pedidos consumidos e situação do pagamento mensal.' },
                    ],
                    tip: 'Cadastre sempre o telefone com WhatsApp de cada mensalista para enviar rapidamente o extrato do mês.',
                },
            });
        }

        if (hasFinancialAccess) {
            items.push({
                id: 'accountant',
                label: 'Nota fiscal',
                group: 'primary',
                description: 'Emita NFC-e para pedidos concluídos, acompanhe rejeições da SEFAZ, baixe XML/DANFE e exporte o lote mensal.',
                usageFooter: {
                    summary: 'Central de emissão e auditoria fiscal (NFC-e Modelo 65) integrada à Focus NFe e SEFAZ, permitindo emitir notas avulsas ou em lote direto dos pedidos.',
                    steps: [
                        'Selecione o mês e o ano desejados e filtre por Pendentes, Emitidas ou Com Rejeição.',
                        'Clique em Transmitir Agora em um pedido ou marque vários pedidos para emissão em lote.',
                        'Após autorizada, imprima o DANFE térmico, baixe o XML oficial ou gere o pacote ZIP/PDF para o contador.',
                    ],
                    settingsDetails: [
                        { name: 'CPF / CNPJ na Nota', description: 'Permite informar ou corrigir o documento do cliente antes de retransmitir uma nota com erro ou pendente.' },
                        { name: 'Status na SEFAZ', description: 'Exibe em tempo real se o cupom foi Autorizado, está Processando ou retornou código de rejeição com motivo detalhado.' },
                        { name: 'Exportação Contábil Mensal', description: 'Gera relatório em PDF e arquivos XML completos do período para envio direto à contabilidade.' },
                        { name: 'Configuração de Token e CSC', description: 'As chaves técnicas Focus NFe e código CSC são gerenciadas na Administração Master para segurança fiscal.' },
                    ],
                    tip: 'Caso alguma nota retorne rejeição por dado cadastral do cliente, edite o documento no próprio pedido e clique novamente em Transmitir.',
                },
            });
        }

        if (isNonOperator) {
            items.push(
                {
                    id: 'preorder',
                    label: 'Encomendas Programadas',
                    group: 'primary',
                    description: 'Ative pedidos antecipados durante a semana com dia, janela de entrega e prazo limite de corte.',
                    usageFooter: {
                        summary: 'Recurso ideal para estabelecimentos que trabalham sob encomenda (ex: comida japonesa em dias fixos, assados de domingo ou kits sob reserva), informando claramente ao cliente quando o pedido será entregue.',
                        steps: [
                            'Ative a chave Modo Encomenda Programada para habilitar o agendamento no cardápio.',
                            'Preencha o Dia da Entrega (ex: Sexta-feira) e o Horário de Entrega (ex: 18:00 às 21:00).',
                            'Informe opcionalmente o prazo limite de corte (ex: Pedidos até quinta às 20h) e salve.',
                        ],
                        settingsDetails: [
                            { name: 'Modo Encomenda Programada', description: 'Exibe um aviso estruturado no cardápio e nos pedidos indicando que se trata de entrega agendada.' },
                            { name: 'Dia e Horário da Entrega', description: 'Mostra exatamente ao cliente quando a produção agendada sairá para entrega ou retirada.' },
                            { name: 'Informações de Corte', description: 'Deixa claro até que dia e hora o cliente pode confirmar a encomenda para entrar no lote.' },
                        ],
                        tip: 'Combine o Modo Encomenda Programada com uma Informação Especial curta na aba Capa & Aviso para reforçar as regras ao cliente.',
                    },
                },
                {
                    id: 'payments',
                    label: 'Pagamentos & Pix',
                    group: 'primary',
                    description: 'Configure Pix automático e Cartão Online (Mercado Pago ou Asaas) além da chave Pix manual.',
                    usageFooter: {
                        summary: 'Define como o restaurante recebe pagamentos digitais diretamente no checkout do aplicativo, confirmando Pix e cartões automaticamente sem precisar conferir comprovante manual.',
                        steps: [
                            'Escolha seu gateway principal (Mercado Pago ou Asaas) e cole o Token de Produção / API Key.',
                            'Se usar Mercado Pago e quiser aceitar Crédito/Débito online, ative Aceitar Cartão Online (Checkout Pro).',
                            'Preencha a Chave Pix Manual caso queira exibi-la no atendimento de balcão/mesa e siga o Guia Mercado Pago se precisar configurar webhooks.',
                        ],
                        settingsDetails: [
                            { name: 'Gateway Ativo (Mercado Pago / Asaas)', description: 'Seleciona qual provedor gera o QR Code Pix automático com baixa instantânea no painel.' },
                            { name: 'Access Token / API Key', description: 'Chave secreta de produção obtida na sua conta do provedor para autenticar as cobranças da loja.' },
                            { name: 'Cartão Online (Checkout Pro)', description: 'Direciona o cliente ao ambiente protegido do Mercado Pago para pagar no cartão e retornar confirmado.' },
                            { name: 'Chave Pix Manual', description: 'Chave exibida para conferência simples quando o pagamento for feito fora da geração automática.' },
                        ],
                        tip: 'Sempre utilize credenciais de Produção (não de teste) e valide o webhook seguindo os 3 passos exibidos na própria aba.',
                    },
                },
                {
                    id: 'appearance',
                    label: 'Capa & Aviso da Vitrine',
                    group: 'primary',
                    description: 'Envie a imagem de capa do cardápio digital e defina a Informação Especial exibida abaixo do nome.',
                    usageFooter: {
                        summary: 'Controla os principais elementos visuais que recebem o cliente quando ele abre o cardápio da sua loja no celular ou computador.',
                        steps: [
                            'Selecione uma foto horizontal nítida (recomendado 1200x600px) para personalizar a Capa do Cardápio.',
                            'Se desejar destacar um recado fixo (ex: prazo de entrega, taxa ou aviso de encomenda), escreva no campo Informação Especial.',
                            'Clique em Salvar Configurações da Loja para publicar a capa e o aviso no cardápio digital.',
                        ],
                        settingsDetails: [
                            { name: 'Capa do Cardápio', description: 'Banner superior exibido na página da loja. As imagens enviadas são otimizadas automaticamente para carregar rápido.' },
                            { name: 'Informação Especial', description: 'Faixa de destaque exibida logo abaixo do título da loja; deixe em branco sempre que não quiser mostrar nenhum aviso.' },
                        ],
                        tip: 'Evite textos muito longos na Informação Especial: frases diretas de 1 ou 2 linhas chamam mais atenção no celular.',
                    },
                }
            );
        }

        items.push(
            {
                id: 'help',
                label: 'Central de Ajuda & Guia',
                group: 'support',
                description: 'Super manual completo com busca por tema, passo a passo de todas as funções do GuaraFood, impressão e NFC-e.',
                usageFooter: {
                    summary: 'Guia definitivo unificado cobrindo desde o primeiro acesso e uso pelos garçons até impressoras térmicas, cardápio, mensalistas, financeiro e emissão fiscal.',
                    steps: [
                        'Digite qualquer palavra-chave na busca ou filtre por categoria (Salão, Cardápio, Impressão, Financeiro & Fiscal).',
                        'Clique no capítulo desejado ou ative "Ler Tudo na Tela" para consultar o manual inteiro em sequência.',
                        'Copie comandos como --kiosk-printing com um clique ou siga o guia técnico de NFC-e integrado.',
                    ],
                    settingsDetails: [
                        { name: '13 Capítulos Completos', description: 'Explica todas as abas e ferramentas do restaurante sem deixar dúvidas operacionais.' },
                        { name: 'Busca + Leitura Contínua', description: 'Permite ir direto ao assunto ou visualizar todos os módulos em uma única página.' },
                    ],
                    tip: 'Consulte o Capítulo 04 e o Capítulo 07 ao configurar um novo computador de caixa ou impressora térmica.',
                },
            }
        );

        return items;
    }, [hasFinancialAccess, effectiveRole]);

    // Force valid operational tab & valid settings section when permissions change
    useEffect(() => {
        if (!visibleTabs.includes(activeTab)) {
            const fallbackTab = visibleTabs.includes('orders')
                ? 'orders'
                : (visibleTabs[0] || 'waiter_monitor');
            setActiveTab(fallbackTab);
        }
    }, [visibleTabs, activeTab]);

    useEffect(() => {
        if (!canOpenSettings && isSettingsOpen) {
            setIsSettingsOpen(false);
        }
    }, [canOpenSettings, isSettingsOpen]);

    useEffect(() => {
        if (settingsNavItems.length > 0 && !settingsNavItems.some((item) => item.id === settingsTab)) {
            setSettingsTab(settingsNavItems[0].id as RestaurantSettingsTab);
        }
    }, [settingsNavItems, settingsTab]);

    const processOrdersUpdate = useCallback((allOrders: Order[]) => {
        const areNotificationsEnabled = localStorage.getItem('guarafood-notifications-enabled') === 'true';
        const isFirstLoad = isFirstLoadRef.current;

        const currentStatusMap = new Map<string, string>();
        const currentPaymentStatusMap = new Map<string, string>();
        allOrders.forEach(o => {
            currentStatusMap.set(o.id, o.status);
            currentPaymentStatusMap.set(o.id, o.paymentStatus || 'paid');
        });

        // We keep 'Aguardando Pagamento' in the main orders state because TableManagement needs them.
        // OrdersView and other components will filter them out internally if needed.
        const visibleOrders = allOrders;

        const ordersToAlert = visibleOrders.filter(order => {
            if (alertedOrderIdsRef.current.has(order.id)) return false;

            const prevStatus = previousOrdersStatusRef.current.get(order.id);
            const prevPaymentStatus = previousOrdersPaymentStatusRef.current.get(order.id);
            const orderTime = order.timestamp ? new Date(order.timestamp).getTime() : Date.now();
            const pmLower = (order.paymentMethod || '').toLowerCase();
            const isOnlineWebhookOrder =
                order.paymentStatus === 'paid' &&
                (pmLower.includes('pix') || pmLower.includes('mercado pago') || pmLower.includes('cartão online'));

            const isRecent = (Date.now() - orderTime) < (isOnlineWebhookOrder ? 3600000 : 600000);
            const isWithinStartupWindow = orderTime > appStartTimeRef.current - 120000;
            const hasJustChangedStatus = prevStatus !== undefined && prevStatus !== order.status;

            const isConfirmedPendingPayment =
                prevStatus === 'Aguardando Pagamento' &&
                (order.status === 'Novo Pedido' || order.status === 'Preparando') &&
                (Date.now() - orderTime) < 86400000;

            const isPaidTransition =
                prevPaymentStatus !== undefined &&
                prevPaymentStatus !== 'paid' &&
                order.paymentStatus === 'paid' &&
                !['Entregue', 'Cancelado'].includes(order.status);

            const isSalonOrder = isTableOrComandaOrder(order);

            if (isFirstLoad) {
                // Na primeira carga após abrir/recarregar o painel, captura confirmações de webhook que ocorreram durante o reload
                const wasCachedPendingAndConfirmed =
                    !isSalonOrder &&
                    (isConfirmedPendingPayment || isPaidTransition) &&
                    !printedOrderIdsRef.current.has(order.id);
                const isBrandNewConfirmedWebhook =
                    !isSalonOrder &&
                    isOnlineWebhookOrder &&
                    (order.status === 'Novo Pedido' || order.status === 'Preparando') &&
                    (Date.now() - orderTime) < 120000 &&
                    !printedOrderIdsRef.current.has(order.id) &&
                    prevStatus === undefined;

                return wasCachedPendingAndConfirmed || isBrandNewConfirmedWebhook;
            }

            const isNewDelivery =
                !isSalonOrder &&
                (order.status === 'Novo Pedido' || (order.status === 'Preparando' && prevStatus === 'Novo Pedido') || isPaidTransition) &&
                (isConfirmedPendingPayment || isPaidTransition || (isRecent && (isWithinStartupWindow || hasJustChangedStatus || isOnlineWebhookOrder)));

            const isNewTable =
                isSalonOrder &&
                !previousOrdersStatusRef.current.has(order.id) &&
                isRecent &&
                (isWithinStartupWindow || prevStatus !== undefined);

            return isNewDelivery || isNewTable;
        });

        if (ordersToAlert.length > 0) {
            const isAutoPrintActive = restaurant?.autoPrintOrders ?? (localStorage.getItem('guarafood-auto-print-orders') !== 'false');
            const storedIsPrintServer = localStorage.getItem('guarafood-is-print-server');
            const stationId = localStorage.getItem('guarafood-print-station-id') || localStorage.getItem('guarafood-print-server-role') || 'all';
            const effectiveRole = currentUser?.role;
            const isWaiterRestricted = effectiveRole === 'waiter' || effectiveRole === 'accountant';
            const isMobileDevice = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
            const isPrintServer = !isWaiterRestricted && storedIsPrintServer !== 'false' && stationId !== 'off' && (storedIsPrintServer === 'true' || !isMobileDevice);

            const activePrinters = (restaurant?.printers || []).filter(p => p.active !== false);
            const matchedPrinter = (stationId && stationId !== 'all' && stationId !== 'kitchen' && stationId !== 'counter')
                ? activePrinters.find(p => p.id === stationId)
                : null;

            let autoPrintMode: 'full' | 'kitchen' | null = null;
            if (isAutoPrintActive && isPrintServer) {
                if (stationId === 'all' || stationId === 'counter') {
                    autoPrintMode = 'full';
                } else if (stationId === 'kitchen') {
                    autoPrintMode = 'kitchen';
                } else if (matchedPrinter) {
                    if (matchedPrinter.printFullReceipt !== false) {
                        autoPrintMode = 'full';
                    } else if (matchedPrinter.printKitchenReceipt !== false) {
                        autoPrintMode = 'kitchen';
                    }
                } else {
                    autoPrintMode = 'full';
                }
            }

            const newPrintJobs: Array<{ order: Order; mode: 'full' | 'kitchen' }> = [];

            ordersToAlert.forEach(o => {
                alertedOrderIdsRef.current.add(o.id);
                if (!isTableOrComandaOrder(o) && o.items && o.items.length > 0 && autoPrintMode) {
                    if (autoPrintMode === 'full' && printedOrderIdsRef.current.has(o.id)) {
                        return;
                    }
                    if (printJobRef.current?.order?.id === o.id && printJobRef.current?.mode === autoPrintMode) {
                        return;
                    }
                    newPrintJobs.push({ order: o, mode: autoPrintMode });
                }
            });

            if (newPrintJobs.length > 0) {
                setPrintQueue(prev => {
                    const deduped = newPrintJobs.filter(job =>
                        !prev.some(existing => existing.order.id === job.order.id && existing.mode === job.mode && !existing.jobId)
                    );
                    return deduped.length > 0 ? [...prev, ...deduped] : prev;
                });

                const firstPrinted = newPrintJobs[0].order;
                const displayNum = firstPrinted.order_number
                    ? `#${String(firstPrinted.order_number).padStart(3, '0')}`
                    : `#${firstPrinted.id.substring(Math.max(0, firstPrinted.id.length - 4)).toUpperCase()}`;
                const isPixOrOnline = (firstPrinted.paymentMethod || '').toLowerCase().includes('pix') || firstPrinted.paymentStatus === 'paid';
                addToast({
                    message: newPrintJobs.length === 1
                        ? `🖨️ Pedido ${displayNum}${isPixOrOnline ? ' (Pgto Confirmado)' : ''} enviado para impressão automática!`
                        : `🖨️ ${newPrintJobs.length} novos pedidos enviados para impressão automática!`,
                    type: 'success',
                });
            }

            const newestOrder = ordersToAlert[0];
            const effectiveRoleForAlert = currentUser?.role;
            if (areNotificationsEnabled && effectiveRoleForAlert !== 'accountant') {
                if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                    try {
                        new Notification(
                            newestOrder.tableNumber
                                ? 'Nova Mesa Aberta!'
                                : newestOrder.comandaNumber
                                    ? 'Nova Comanda Aberta!'
                                    : 'Novo Pedido!',
                            {
                                body: newestOrder.tableNumber
                                    ? `Mesa ${newestOrder.tableNumber} foi aberta.`
                                    : newestOrder.comandaNumber
                                        ? `Comanda #${newestOrder.comandaNumber} foi aberta.`
                                        : `Pedido ${newestOrder.order_number || ''} - R$ ${newestOrder.totalPrice.toFixed(2)}`,
                            icon: '/vite.svg',
                            tag: newestOrder.id
                        });
                    } catch (e) { console.error("Notification API error", e); }
                }
                playNotification();
            }
        }

        previousOrdersStatusRef.current = currentStatusMap;
        previousOrdersPaymentStatusRef.current = currentPaymentStatusMap;
        setOrders(visibleOrders);
        try {
            localStorage.setItem('guarafood-cached-orders', JSON.stringify(visibleOrders));
        } catch (err) {
            console.error("Erro ao persistir cache local de pedidos:", err);
        }
        if (isFirstLoad) {
            visibleOrders.forEach(o => {
                if (o.status !== 'Aguardando Pagamento') {
                    alertedOrderIdsRef.current.add(o.id);
                }
            });
        }
        isFirstLoadRef.current = false;
        lastSuccessfulSyncRef.current = Date.now();
        setLastSuccessfulSyncTime(Date.now());
        setConnectionStatus('CONNECTED');
    }, [playNotification, restaurant, currentUser?.role, addToast]);

    const forceSync = useCallback(async () => {
        if (!currentUser?.restaurantId || isSyncingRef.current) return;
        isSyncingRef.current = true;
        setIsManualSyncing(true);
        try {
            // Sincronização resiliente com retry exponencial para evitar falhas em conexões instáveis de Wi-Fi
            const allOrders = await retryWithExponentialBackoff(
                () => fetchOrders(currentUser.restaurantId, { limit: 150 }),
                { maxRetries: 3, initialDelayMs: 600, timeoutMs: 12000 }
            );
            processOrdersUpdate(allOrders);
            lastSuccessfulSyncRef.current = Date.now();
            setLastSuccessfulSyncTime(Date.now());
            setConnectionStatus('CONNECTED');
        } catch (e) {
            console.warn("[GuaraFood Sync] Falha na sincronização após tentativas. Utilizando estado guardado offline.", e);
            try {
                const cached = localStorage.getItem('guarafood-cached-orders');
                if (cached && orders.length === 0) {
                    const parsed = JSON.parse(cached);
                    setOrders(parsed);
                }
            } catch (err) {
                console.error("Erro ao ler cache secundário de pedidos:", err);
            }
        } finally {
            isSyncingRef.current = false;
            setIsManualSyncing(false);
        }
    }, [currentUser?.restaurantId, processOrdersUpdate, orders.length]);

    useEffect(() => {
        let wakeLock: any = null;
        const requestWakeLock = async () => {
            if ('wakeLock' in navigator) {
                try { 
                    wakeLock = await (navigator as any).wakeLock.request('screen'); 
                } catch (err: any) { 
                    // Silenciamos o erro de permissão (NotAllowedError) que ocorre em iframes restritos
                    if (err.name !== 'NotAllowedError') {
                        console.warn(`WakeLock request failed: ${err.name}, ${err.message}`); 
                    }
                }
            }
        };
        requestWakeLock();

        const handleOnline = () => {
            setIsBrowserOffline(false);
            forceSync();
        };
        const handleOffline = () => {
            setIsBrowserOffline(true);
        };
        const handleFocus = () => {
            const now = Date.now();
            lastSuccessfulSyncRef.current = now;
            setLastSuccessfulSyncTime(now);
            forceSync();
        };
        const handleVisibilityChange = () => { 
            if (document.visibilityState === 'visible') {
                const now = Date.now();
                lastSuccessfulSyncRef.current = now;
                setLastSuccessfulSyncTime(now);
                forceSync(); 
            }
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        window.addEventListener('focus', handleFocus);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('guarafood:update-orders', forceSync);

        heartbeatIntervalRef.current = window.setInterval(() => {
            const idleTime = Date.now() - lastSuccessfulSyncRef.current;
            if (idleTime > 90000) { // Antes era 30000. Damos tolerância de 90s para redes móveis lentas
                setConnectionStatus('RECONNECTING');
                forceSync();
            } else if (idleTime > 45000) { // Antes era 10000. Damos tolerância de 45s para evitar acúmulo de tráfego
                forceSync();
            }
        }, 15000); // Executa verificação a cada 15 segundos (antes era 8s)

        return () => { 
            if (wakeLock !== null) wakeLock.release(); 
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
            window.removeEventListener('focus', handleFocus);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('guarafood:update-orders', forceSync);
            if (heartbeatIntervalRef.current) clearInterval(heartbeatIntervalRef.current);
            if (reconnectGraceTimeoutRef.current) clearTimeout(reconnectGraceTimeoutRef.current);
        };
    }, [forceSync]);

    const enableAudio = useCallback(() => { initAudioContext(); }, [initAudioContext]);

    const resolveActivePrinterWidth = useCallback((mode: 'full' | 'kitchen' | 'admin' | 'fiscal'): number => {
        const stationId = localStorage.getItem('guarafood-print-station-id') || localStorage.getItem('guarafood-print-server-role') || 'all';
        const activePrinters = (restaurant?.printers || []).filter(p => p.active !== false);
        const configuredPrinter = (stationId && stationId !== 'all' && stationId !== 'off')
            ? activePrinters.find(p => p.id === stationId)
            : null;
        if (configuredPrinter?.width) {
            return Number(configuredPrinter.width);
        }

        if (mode === 'kitchen') {
            const kitchenPrinter = activePrinters.find(p => p.type === 'kitchen' || p.printKitchenReceipt === true);
            if (kitchenPrinter?.width) {
                return Number(kitchenPrinter.width);
            }
        }

        const defaultPrinter = activePrinters.find(p => p.isDefault) || activePrinters[0];
        return Number(defaultPrinter?.width || restaurant?.printerWidth || printerWidth || 80);
    }, [restaurant, printerWidth]);

    const resolveActivePrinterWidthRef = useRef(resolveActivePrinterWidth);
    resolveActivePrinterWidthRef.current = resolveActivePrinterWidth;
    const markOrderAsAutoPrintedRef = useRef(markOrderAsAutoPrinted);
    markOrderAsAutoPrintedRef.current = markOrderAsAutoPrinted;

    useEffect(() => {
        if (!printJob || printJob.handledSynchronously) {
            return;
        }

        const isMobileDevice = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const logTag = isMobileDevice ? '[OrderManagement][PrintQueue][MOBILE]' : '[OrderManagement][PrintQueue]';

        // Se o pedido não tiver itens, cancelamos o printJob para evitar impressão em branco
        const itemsToPrint = printJob.items || printJob.order.items || [];
        if (itemsToPrint.length === 0) {
            console.error(`${logTag} Cancelando job de impressão: nenhum item no payload.`, {
                orderId: printJob.order?.id,
                orderNumber: printJob.order?.order_number,
                mode: printJob.mode,
                jobId: printJob.jobId,
                isMobileDevice,
            });
            if (printJob.jobId) {
                markPrintJobAsDone(printJob.order.id, printJob.jobId)
                    .catch(err => console.error("Erro ao finalizar job em branco:", err));
            }
            setPrintJob(null);
            return;
        }

        // Se for um pedido de delivery novo, evitamos duplicidade pelo ID
        if (printJob.mode === 'full' && !printJob.jobId && printedOrderIdsRef.current.has(printJob.order.id)) {
            setPrintJob(null);
            return;
        }

        let cancelled = false;
        let activeTimer: number | null = null;
        let attempt = 0;

        const executePrint = async () => {
            if (cancelled) return;

            const container = printSourceRef.current;
            const htmlContent = container?.innerHTML?.trim() || '';
            if (!container || !htmlContent) {
                if (attempt < 8) {
                    attempt++;
                    activeTimer = window.setTimeout(executePrint, 45);
                    return;
                }
                console.error(`${logTag} Erro: container printSourceRef vazio antes de imprimir fila após ${attempt} tentativas.`, {
                    orderId: printJob.order.id,
                    orderNumber: printJob.order?.order_number,
                    mode: printJob.mode,
                    itemCount: itemsToPrint.length,
                    hasContainer: Boolean(container),
                    isMobileDevice,
                });
                setIsPrintingCooldown(true);
                setPrintJob(null);
                setTimeout(() => setIsPrintingCooldown(false), 800);
                return;
            }

            const printJobId = printJob.jobId;
            const orderId = printJob.order.id;
            try {
                if (printJob.mode === 'full' && !printJobId) {
                    markOrderAsAutoPrintedRef.current(orderId);
                }

                const activeWidth = resolveActivePrinterWidthRef.current(printJob.mode);
                await printThermalElement(container, activeWidth, {
                    mode: printJob.mode,
                    orderId,
                    orderNumber: printJob.order?.order_number,
                    itemCount: itemsToPrint.length,
                    source: printJobId ? 'OrderManagement.remotePrintQueue' : 'OrderManagement.localPrintQueue',
                });

                // Se era um trabalho da fila remota (jobId), marcamos como feito no banco
                if (printJobId) {
                    try {
                        await markPrintJobAsDone(orderId, printJobId);
                    } catch (e) {
                        console.error("Erro ao marcar impressão como concluída:", e);
                    }
                }
            } catch (err) {
                console.error(`${logTag} Erro ao processar impressão:`, err, {
                    orderId,
                    mode: printJob.mode,
                    isMobileDevice,
                });
            } finally {
                // Ativa o cooldown e limpa o job ativo de forma limpa para recuperar thread
                setIsPrintingCooldown(true);
                setPrintJob(null);
                setTimeout(() => {
                    setIsPrintingCooldown(false);
                }, 1200);
            }
        };

        activeTimer = window.setTimeout(executePrint, 50);
        return () => {
            cancelled = true;
            if (activeTimer !== null) {
                clearTimeout(activeTimer);
            }
        };
    }, [printJob]);

    // GESTOR DE FILA DE IMPRESSÃO LOCAL
    useEffect(() => {
        if (!printJob && !isPrintingCooldown && printQueue.length > 0) {
            const nextJob = printQueue[0];
            setPrintQueue(prev => prev.slice(1));
            setPrintJob(nextJob);
        }
    }, [printJob, printQueue, isPrintingCooldown]);

    // MONITOR DE FILA DE IMPRESSÃO REMOTA (Para Mesas/Garçons/Multi-Impressoras)
    useEffect(() => {
        const storedIsPrintServer = localStorage.getItem('guarafood-is-print-server');
        const stationId = localStorage.getItem('guarafood-print-station-id') || localStorage.getItem('guarafood-print-server-role') || 'all';
        const effectiveRole = currentUser?.role;
        const isWaiterRestricted = effectiveRole === 'waiter' || effectiveRole === 'accountant';
        const isMobileDevice = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        // Ativo se explicitamente ativado OU se estiver em terminal POS desktop não-garçom sem desativação explícita
        const isPrintServer = stationId !== 'off' && (
            storedIsPrintServer === 'true' ||
            (storedIsPrintServer !== 'false' && !isWaiterRestricted && !isMobileDevice)
        );

        if (!isPrintServer || orders.length === 0) {
            if (!isPrintServer && orders.some(o => (o.payment_details?.print_queue || []).some((j: any) => j.status === 'pending'))) {
                console.warn('[OrderManagement][RemotePrint] Há trabalhos pendentes na fila remota, mas este terminal está com impressão automática desativada.', {
                    restaurantId: restaurant?.id,
                    restaurantName: restaurant?.name,
                    storedIsPrintServer,
                    stationId,
                    isWaiterRestricted,
                    isMobileDevice,
                });
            }
            return;
        }

        const activePrinters = (restaurant?.printers || []).filter(p => p.active !== false);
        const currentPrinterConfig = (stationId && stationId !== 'all')
            ? activePrinters.find(p => p.id === stationId)
            : undefined;

        if (stationId && stationId !== 'all' && stationId !== 'kitchen' && stationId !== 'counter' && !currentPrinterConfig) {
            console.warn('[OrderManagement][RemotePrint] Estação local configurada com ID inexistente nas impressoras do restaurante; operando em modo geral.', {
                stationId,
                availablePrinterIds: activePrinters.map(p => p.id),
                restaurantId: restaurant?.id,
            });
        }

        const kitchenCapablePrinters = activePrinters.filter(
            p => (p.type === 'kitchen' || p.type === 'bar' || p.type === 'other') && p.printKitchenReceipt !== false
        );
        const isSingleKitchenPrinter = kitchenCapablePrinters.length <= 1;
        const primaryKitchenPrinter = kitchenCapablePrinters.find(p => p.isDefault)
            || kitchenCapablePrinters.find(p => p.type === 'kitchen')
            || kitchenCapablePrinters[0];
        const allClaimedCatIds = new Set<number>(
            kitchenCapablePrinters.flatMap(p => (p.mappedCategoryIds || []).map(Number).filter(n => !isNaN(n)))
        );

        // Procuramos em todos os pedidos ativos por solicitações de impressão pendentes
        const pendingJobsToQueue: Array<{
            order: Order;
            mode: 'full' | 'kitchen' | 'admin';
            items?: any[];
            jobId?: string;
        }> = [];
        let shouldPlayNotification = false;

        for (const order of orders) {
            const queue = order.payment_details?.print_queue || [];
            const pendingJobs = queue.filter((job: any) => job.status === 'pending');
            
            for (const pendingJob of pendingJobs) {
                const rawJobType = pendingJob.type || 'kitchen';
                const normalizedMode: 'full' | 'kitchen' | 'admin' =
                    rawJobType === 'kitchen' ? 'kitchen' : rawJobType === 'admin' ? 'admin' : 'full';

                // Se houver um targetPrinterId específico no job e não for este terminal
                if (pendingJob.targetPrinterId && currentPrinterConfig && pendingJob.targetPrinterId !== currentPrinterConfig.id) {
                    continue;
                }

                let jobItemsToPrint = pendingJob.items && pendingJob.items.length > 0 ? pendingJob.items : (order.items || []);

                if (currentPrinterConfig) {
                    // Impressora customizada cadastrada pelo lojista (Caixa, Cozinha, Bar, etc.)
                    if (rawJobType === 'full' || rawJobType === 'admin' || rawJobType === 'bill') {
                        if (!currentPrinterConfig.printFullReceipt) {
                            continue;
                        }
                    } else if (rawJobType === 'kitchen') {
                        if (!currentPrinterConfig.printKitchenReceipt) {
                            continue;
                        }
                        // Roteamento inteligente por categorias mapeadas (com fallback seguro para itens sem categoria ou não mapeados)
                        const mappedIds = (currentPrinterConfig.mappedCategoryIds || []).map(Number).filter(n => !isNaN(n));
                        if (mappedIds.length > 0) {
                            const isPrimaryKitchen = primaryKitchenPrinter?.id === currentPrinterConfig.id;
                            const filtered = jobItemsToPrint.filter((item: any) => {
                                const catId = item?.categoryId !== undefined && item?.categoryId !== null ? Number(item.categoryId) : NaN;
                                if (!isNaN(catId) && mappedIds.includes(catId)) {
                                    return true;
                                }
                                const isUnmappedOrNoCat = isNaN(catId) || !allClaimedCatIds.has(catId);
                                if (isUnmappedOrNoCat && (currentPrinterConfig.isDefault || isSingleKitchenPrinter || isPrimaryKitchen)) {
                                    return true;
                                }
                                return false;
                            });
                            if (filtered.length === 0) {
                                // Nenhum item deste pedido pertence ao escopo desta impressora (ex: Bar ignorando pratos quentes)
                                continue;
                            }
                            jobItemsToPrint = filtered;
                        }
                    }
                } else {
                    // Roteamento legado baseado em counter / kitchen
                    if (stationId === 'kitchen' && rawJobType !== 'kitchen') {
                        continue;
                    }
                    if (stationId === 'counter' && rawJobType === 'kitchen') {
                        continue;
                    }
                }

                // Se já processamos esse ID ou se já está em processamento, ignoramos
                if (!processedJobIdsRef.current.has(pendingJob.id)) {
                    processedJobIdsRef.current.add(pendingJob.id);
                    
                    if (jobItemsToPrint.length === 0) {
                        markPrintJobAsDone(order.id, pendingJob.id).catch(e => console.error(e));
                        continue;
                    }

                    shouldPlayNotification = true;
                    pendingJobsToQueue.push({
                        order: order,
                        mode: normalizedMode,
                        items: jobItemsToPrint,
                        jobId: pendingJob.id
                    });
                }
            }
        }

        if (pendingJobsToQueue.length > 0) {
            if (shouldPlayNotification) {
                const areNotificationsEnabled = localStorage.getItem('guarafood-notifications-enabled') === 'true';
                if (areNotificationsEnabled && effectiveRole !== 'accountant') {
                    playNotification();
                }
            }
            // Enfilera no spooler local de forma limpa
            setPrintQueue(prev => [...prev, ...pendingJobsToQueue]);
        }
    }, [orders, playNotification, restaurant, currentUser, printStationTick]);

    const handleManualPrint = (order: Order, mode: 'full' | 'kitchen' | 'admin' | 'fiscal' = 'full', customItems?: CartItem[]) => {
        const isMobileDevice = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const logTag = isMobileDevice ? '[OrderManagement][Print][MOBILE]' : '[OrderManagement][Print]';

        if (!order || !order.id) {
            console.error(`${logTag} Erro: payload de pedido inválido ou ausente ao acionar impressão.`, {
                mode,
                hasOrder: Boolean(order),
                isMobileDevice,
                userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
            });
            addToast({ message: 'Erro: dados do pedido inválidos para impressão.', type: 'error' });
            return;
        }

        const effectiveItems = customItems && customItems.length > 0 ? customItems : (order.items || []);
        if (effectiveItems.length === 0) {
            console.error(`${logTag} Erro: o pedido não possui itens para imprimir.`, {
                orderId: order.id,
                orderNumber: order.order_number,
                mode,
                customItemsLength: customItems?.length || 0,
                orderItemsLength: order.items?.length || 0,
                isMobileDevice,
            });
            addToast({ message: 'O pedido não possui itens para imprimir.', type: 'warning' });
            return;
        }

        printedOrderIdsRef.current.delete(order.id);
        const scopedItems = customItems && customItems.length > 0 ? customItems : undefined;

        if (printJobRef.current) {
            if (isMobileDevice) {
                console.warn(`${logTag} Impressora ocupada; impressão colocada na fila assíncrona (userActivation mobile pode expirar).`, {
                    orderId: order.id,
                    mode,
                    activeOrderId: printJobRef.current.order.id,
                });
            }
            setPrintQueue(prev => [...prev, { order, mode, items: scopedItems }]);
            return;
        }

        try {
            // Renderiza sincronamente para preservar transient user activation em dispositivos mobile
            flushSync(() => {
                setPrintJob({ order, mode, items: scopedItems, handledSynchronously: true });
            });

            const container = printSourceRef.current;
            const renderedHtml = container?.innerHTML?.trim() || '';
            if (!container || !renderedHtml) {
                console.error(`${logTag} Erro: payload não chegou ou PrintableOrder retornou HTML vazio após flushSync.`, {
                    orderId: order.id,
                    orderNumber: order.order_number,
                    mode,
                    itemCount: effectiveItems.length,
                    hasContainer: Boolean(container),
                    htmlLength: renderedHtml.length,
                    isMobileDevice,
                    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
                });
                setPrintJob(null);
                addToast({ message: 'Não foi possível gerar o cupom para impressão.', type: 'error' });
                return;
            }

            const userActivation = typeof navigator !== 'undefined' ? (navigator as any).userActivation : undefined;
            if (isMobileDevice && userActivation && !userActivation.isActive) {
                console.error(`${logTag} Gesto de clique (userActivation.isActive) inativo antes de disparar printThermalElement; navegador mobile pode bloquear o diálogo.`, {
                    orderId: order.id,
                    orderNumber: order.order_number,
                    mode,
                    userAgent: navigator.userAgent,
                });
            }

            if (mode === 'full') {
                printedOrderIdsRef.current.add(order.id);
            }

            const activeWidth = resolveActivePrinterWidth(mode);
            printThermalElement(container, activeWidth, {
                mode,
                orderId: order.id,
                orderNumber: order.order_number,
                itemCount: effectiveItems.length,
                source: 'OrderManagement.handleManualPrint',
            })
                .catch(err => {
                    console.error(`${logTag} Falha ao executar printThermalElement:`, err, {
                        orderId: order.id,
                        mode,
                        activeWidth,
                        isMobileDevice,
                    });
                })
                .finally(() => {
                    setPrintJob(null);
                });
        } catch (err) {
            console.error(`${logTag} Exceção no disparo síncrono de impressão; usando fila como fallback:`, err, {
                orderId: order.id,
                mode,
                isMobileDevice,
            });
            setPrintJob(null);
            setPrintQueue(prev => [...prev, { order, mode, items: scopedItems }]);
        }
    };

    const processOrdersUpdateRef = useRef(processOrdersUpdate);
    processOrdersUpdateRef.current = processOrdersUpdate;

    useEffect(() => {
        if (!currentUser?.restaurantId) return;

        const handleRealtimeStatus = (status: string) => {
            if (status === 'SUBSCRIBED') {
                setConnectionStatus('CONNECTED');
                if (reconnectGraceTimeoutRef.current) {
                    clearTimeout(reconnectGraceTimeoutRef.current);
                    reconnectGraceTimeoutRef.current = null;
                }
            } else {
                // Quando o canal de tempo real oscila ou desconecta, nós não mostramos a temida tarja vermelha
                // imediatamente porque o polling de backup em segundo plano está 100% ativo e atualizando tudo.
                // A tarja vermelha só será ativada se ambos falharem no intervalo do heartbeat.
                console.log(`Canal de tempo real oscilou (${status}). Polling HTTP de backup ativo operando.`);
            }
        };

        const unsubscribe = subscribeToOrders((allOrders) => {
            processOrdersUpdateRef.current(allOrders);
        }, currentUser.restaurantId, handleRealtimeStatus); 

        return () => {
            unsubscribe();
        };
    }, [currentUser?.restaurantId]);

    const renderOperationalContent = () => {
        switch (activeTab) {
            case 'orders':
                return <OrdersView orders={orders} printerWidth={printerWidth} onPrint={handleManualPrint} currentStaffUser={null} restaurant={restaurant} />;
            case 'waiter_monitor':
                return (
                    <WaiterMonitor 
                        orders={orders} 
                        restaurant={restaurant} 
                        currentStaffUser={null}
                        onOpenTableDetail={() => setActiveTab('tables')}
                        onOpenComandaDetail={() => setActiveTab('comandas')}
                    />
                );
            case 'tables':
                return <TableManagement orders={orders} currentStaffUser={null} onPrint={handleManualPrint} restaurant={restaurant} />;
            case 'comandas':
                return <ComandaManagement orders={orders} currentStaffUser={null} restaurant={restaurant} onPrint={handleManualPrint} />;
            case 'accountant':
                return <AccountantFiscalView restaurant={restaurant} onUpdateRestaurant={(updated) => setRestaurant(updated)} />;
            case 'help':
                return <HelpCenter onBack={() => setActiveTab(visibleTabs[0] || 'orders')} />;
            default:
                return null;
        }
    };

    const renderSettingsContent = () => {
        switch (settingsTab) {
            case 'printers':
                return restaurant ? (
                    <PrinterManagement
                        restaurant={restaurant}
                        onUpdateRestaurant={(updated) => setRestaurant(updated)}
                    />
                ) : (
                    <div className="p-8 text-center text-sm text-slate-500">Carregando dados de impressoras...</div>
                );
            case 'accountant':
                return <AccountantFiscalView restaurant={restaurant} onUpdateRestaurant={(updated) => setRestaurant(updated)} />;
            case 'menu':
                return <MenuManagement />;
            case 'featured_promo':
            case 'delivery':
            case 'hours':
            case 'preorder':
            case 'payments':
            case 'appearance':
            case 'kilo':
            case 'loyalty':
            case 'mensalistas':
            case 'system':
                return (
                    <RestaurantSettings
                        controlledSection={settingsTab}
                        onNavigateToPrinters={() => setSettingsTab('printers')}
                        onRestaurantUpdated={(updated) => setRestaurant(updated)}
                    />
                );
            case 'financial':
                if (!hasFinancialAccess) {
                    return (
                        <div className="p-8 text-center bg-white rounded-xl max-w-md mx-auto my-8 border border-slate-200">
                            <h3 className="text-lg font-semibold text-slate-900 mb-1">Acesso Financeiro Restrito</h3>
                            <p className="text-sm text-slate-500">
                                Seu perfil de usuário não possui autorização para visualizar relatórios de vendas, faturamento total ou fluxo de caixa deste restaurante.
                            </p>
                        </div>
                    );
                }
                return (
                    <React.Suspense fallback={<div className="p-6 text-center text-sm text-slate-500">Carregando financeiro...</div>}>
                        <SalesDashboard currentStaffUser={null} />
                    </React.Suspense>
                );
            case 'customers':
                return (
                    <React.Suspense fallback={<div className="p-6 text-center text-sm text-slate-500">Carregando clientes...</div>}>
                        <CustomerList orders={orders} />
                    </React.Suspense>
                );
            case 'staff':
                return <StaffManagement />;
            case 'help':
                return <HelpCenter embedded onBack={() => setIsSettingsOpen(false)} />;
            default:
                return null;
        }
    };
    
    // A tarja vermelha só é exibida se realmente ficarmos mais de 60 segundos sem conseguir atualizar os pedidos
    const showOfflineBanner = isBrowserOffline || (Date.now() - lastSuccessfulSyncTime > 60000);
    
    return (
        <div className="font-dashboard w-full min-h-screen bg-slate-50 flex flex-col" onClick={enableAudio} onTouchStart={enableAudio}>
            {showOfflineBanner && (
                <div 
                    className="text-white text-center text-[10px] uppercase tracking-widest font-black p-1.5 cursor-pointer bg-red-600 animate-pulse flex items-center justify-center gap-2 transition-all duration-500 z-50 sticky top-0"
                    onClick={forceSync}
                >
                    <div className="w-2.5 h-2.5 rounded-full bg-white animate-ping"></div>
                    <span>{isBrowserOffline ? 'Sem Conexão com a Internet' : 'Sincronização Lenta ou Desconectado...'} - Clique para Forçar</span>
                </div>
            )}

            <header className="px-4 sm:px-6 py-3 sticky top-0 bg-white z-20 border-b border-slate-200 flex justify-between items-center gap-4">
                <div className="flex items-center gap-3 flex-grow min-w-0">
                    <button onClick={onBack} className="bg-white border border-slate-200 rounded-lg p-2 hover:bg-slate-50 transition-colors flex-shrink-0 cursor-pointer" title="Voltar ao início">
                        <ArrowLeftIcon className="w-5 h-5 text-slate-700"/>
                    </button>
                    <div className="flex flex-col min-w-0">
                        <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate flex items-center gap-2">
                            <span className="truncate">{restaurant?.name || currentUser?.name || 'Painel do Restaurante'}</span>
                            <span 
                                className={`inline-block w-2 h-2 rounded-full shrink-0 transition-colors ${
                                    connectionStatus === 'CONNECTED' 
                                        ? 'bg-emerald-500' 
                                        : (Date.now() - lastSuccessfulSyncTime < 45000 
                                            ? 'bg-amber-500' 
                                            : 'bg-red-500')
                                }`} 
                                title={
                                    connectionStatus === 'CONNECTED' 
                                        ? 'Conexão em Tempo Real Ativa' 
                                        : (Date.now() - lastSuccessfulSyncTime < 45000 
                                            ? 'Tempo real instável, sincronização HTTP ativa' 
                                            : 'Sem contato com o servidor. Verifique sua conexão...')
                                }
                            />
                        </h1>
                        <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
                            <span className="font-semibold text-orange-600">
                                {currentUser?.role === 'waiter' ? 'Garçom' :
                                currentUser?.role === 'kitchen' ? 'Cozinha' :
                                currentUser?.role === 'operator' ? 'Atendente' :
                                currentUser?.role === 'accountant' ? 'Contador' :
                                currentUser?.role === 'manager' ? 'Gerente' : 'Administrador'}
                            </span>
                            {!hasFinancialAccess && effectiveRole !== 'accountant' && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-rose-700 font-medium" title="Acesso financeiro restrito">Sem financeiro</span>
                                </>
                            )}
                            <span aria-hidden="true">·</span>
                            <button
                                type="button"
                                onClick={requestWakeLock}
                                className={`cursor-pointer hover:text-slate-900 transition-colors ${isWakeLocked ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}
                                title={isWakeLocked ? 'Tela mantida sempre ativa' : 'Clique para manter a tela sempre ativa'}
                            >
                                {isWakeLocked ? 'Tela ativa' : 'Tela normal'}
                            </button>
                            {(() => {
                                const stationId = localStorage.getItem('guarafood-print-station-id') || localStorage.getItem('guarafood-print-server-role') || 'all';
                                const isExplicitlyOn = localStorage.getItem('guarafood-is-print-server') === 'true' && stationId !== 'off';
                                if (!isExplicitlyOn || effectiveRole === 'accountant') return null;
                                const customPrinter = restaurant?.printers?.find(p => p.id === stationId);
                                const stationLabel = customPrinter
                                    ? `Estação ${customPrinter.name}`
                                    : stationId === 'kitchen'
                                        ? 'Estação Cozinha'
                                        : stationId === 'counter'
                                            ? 'Estação Balcão'
                                            : 'Estação Geral';
                                return (
                                    <>
                                        <span aria-hidden="true" className="hidden md:inline">·</span>
                                        <span className="hidden md:inline text-slate-600 font-medium" title={`Impressão automática (${stationLabel})`}>
                                            {stationLabel}
                                        </span>
                                    </>
                                );
                            })()}
                            <span aria-hidden="true" className="hidden sm:inline">·</span>
                            <span className="hidden sm:inline font-dashboard-mono text-slate-400">v{APP_VERSION}</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {restaurant && effectiveRole !== 'accountant' && effectiveRole !== 'waiter' && (
                        <>
                            <button 
                                onClick={handleOpenDeliveryFeeModal}
                                className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg transition-colors font-semibold text-xs cursor-pointer border border-slate-200 whitespace-nowrap shrink-0 font-dashboard-mono"
                                title="Clique para alterar rapidamente a taxa de frete"
                            >
                                <span>Frete: {restaurant.deliveryFee > 0 ? `R$ ${Number(restaurant.deliveryFee).toFixed(2)}` : 'Grátis'}</span>
                            </button>
                            <button 
                                onClick={() => setIsShareModalOpen(true)}
                                className="hidden md:flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg transition-colors font-semibold text-xs cursor-pointer border border-slate-200 whitespace-nowrap shrink-0"
                                title="Divulgar Cardápio Oficial via WhatsApp"
                            >
                                <span>Compartilhar Cardápio</span>
                            </button>
                        </>
                    )}
                    <button 
                        onClick={forceSync}
                        className={`p-2 rounded-lg transition-colors cursor-pointer ${isManualSyncing ? 'bg-orange-50 text-orange-600' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`}
                        disabled={isManualSyncing}
                        title="Sincronizar Manualmente"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className={`w-5 h-5 ${isManualSyncing ? 'animate-spin' : ''}`}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                        </svg>
                    </button>
                    <button onClick={logout} className="flex items-center gap-1.5 px-3 py-2 text-slate-600 hover:text-rose-600 hover:bg-slate-50 rounded-lg transition-colors font-semibold text-sm flex-shrink-0 whitespace-nowrap cursor-pointer">
                        <LogoutIcon className="w-5 h-5" />
                        <span className="hidden sm:inline">Sair</span>
                    </button>
                </div>
            </header>

            {!isSettingsOpen && (visibleTabs.length > 1 || canOpenSettings) && (
                <nav className="bg-white border-b border-slate-200 px-4 sm:px-6 sticky top-[69px] z-10">
                    <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4 py-2 overflow-x-auto no-scrollbar">
                        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
                            {visibleTabs.map((tab) => {
                                const labels: Record<OperationalTab, string> = {
                                    orders: 'Pedidos',
                                    waiter_monitor: 'Garçons',
                                    tables: 'Mesas',
                                    comandas: 'Comandas',
                                    help: 'Ajuda',
                                    accountant: 'Nota Fiscal',
                                };
                                const isActive = activeTab === tab;
                                return (
                                    <button
                                        key={tab}
                                        type="button"
                                        onClick={() => setActiveTab(tab)}
                                        className={`px-4 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                            isActive
                                                ? 'bg-white text-slate-900 font-semibold shadow-xs'
                                                : 'text-slate-600 font-medium hover:text-slate-900'
                                        }`}
                                    >
                                        {labels[tab]}
                                    </button>
                                );
                            })}
                        </div>

                        {canOpenSettings && (
                            <button
                                type="button"
                                onClick={() => setIsSettingsOpen(true)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span>Configurações</span>
                            </button>
                        )}
                    </div>
                </nav>
            )}

            <main className="flex-grow">
                {isSettingsOpen && canOpenSettings ? (
                    <SettingsWorkspaceLayout
                        breadcrumbRoot={restaurant?.name || 'Restaurante'}
                        panelTitle="Configurações"
                        backLabel="Voltar à tela dos pedidos"
                        onBack={() => setIsSettingsOpen(false)}
                        items={settingsNavItems}
                        activeId={settingsTab}
                        onSelect={(id) => setSettingsTab(id as RestaurantSettingsTab)}
                        groupLabels={{
                            primary: 'Módulos e Configurações',
                            support: 'Suporte e manuais',
                        }}
                    >
                        {renderSettingsContent()}
                    </SettingsWorkspaceLayout>
                ) : (
                    renderOperationalContent()
                )}
            </main>

            <div ref={printSourceRef} className="hidden print:block" aria-hidden="true">
                {printJob && (
                    <PrintableOrder 
                        order={printJob.items ? { ...printJob.order, items: printJob.items } : printJob.order} 
                        printerWidth={resolveActivePrinterWidth(printJob.mode)} 
                        printMode={printJob.mode}
                        restaurant={restaurant}
                    />
                )}
            </div>

            {restaurant && (
                <RestaurantShareModal 
                    isOpen={isShareModalOpen}
                    onClose={() => setIsShareModalOpen(false)}
                    restaurant={restaurant}
                />
            )}

            {/* Modal Rápido de Alteração do Frete */}
            {isDeliveryFeeModalOpen && restaurant && (
                <div 
                    className="fixed inset-0 bg-black/60 z-[140] flex items-center justify-center p-4 animate-fade-in"
                    onClick={() => setIsDeliveryFeeModalOpen(false)}
                >
                    <div 
                        className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-5"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b pb-3">
                            <div className="flex items-center gap-2">
                                <span className="text-2xl">🛵</span>
                                <div>
                                    <h3 className="text-lg font-black text-gray-900 leading-tight">
                                        Taxa de Entrega (Frete)
                                    </h3>
                                    <p className="text-xs text-gray-500 font-medium">
                                        {restaurant.name}
                                    </p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setIsDeliveryFeeModalOpen(false)}
                                className="text-gray-400 hover:text-gray-700 font-bold p-1 text-lg leading-none"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSaveDeliveryFee} className="space-y-4">
                            <div>
                                <label className="block text-xs font-black text-gray-700 uppercase mb-1">
                                    Valor da Taxa de Entrega (R$)
                                </label>
                                <p className="text-xs text-gray-500 mb-2">
                                    Valor fixo somado em todos os pedidos de delivery. Deixe <strong>0</strong> para <strong>Frete Grátis</strong>.
                                </p>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-black text-lg">R$</span>
                                    <input 
                                        type="number" 
                                        step="0.50" 
                                        min="0"
                                        value={quickDeliveryFee}
                                        onChange={e => setQuickDeliveryFee(Math.max(0, parseFloat(e.target.value) || 0))}
                                        placeholder="0.00"
                                        className="w-full p-3.5 pl-12 border-2 border-orange-300 rounded-2xl focus:ring-2 focus:ring-orange-500 bg-white font-mono text-2xl font-black text-gray-900 shadow-inner outline-none"
                                        autoFocus
                                    />
                                </div>
                            </div>

                            {/* Atalhos Rápidos */}
                            <div>
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block mb-1.5">
                                    Valores Rápidos:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                    {[0, 3, 5, 6, 7, 8, 10, 12].map(val => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() => setQuickDeliveryFee(val)}
                                            className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all ${
                                                quickDeliveryFee === val
                                                    ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                                                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-orange-50 hover:border-orange-200'
                                            }`}
                                        >
                                            {val === 0 ? 'Grátis (0)' : `R$ ${val},00`}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3 border-t">
                                <button
                                    type="button"
                                    onClick={() => setIsDeliveryFeeModalOpen(false)}
                                    className="px-4 py-2.5 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSavingDeliveryFee}
                                    className="px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-sm transition-all disabled:opacity-50 flex items-center gap-1.5"
                                >
                                    {isSavingDeliveryFee ? 'Salvando...' : 'Salvar Frete'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {printQueue.length > 0 && (
                <div id="print-queue-indicator" className="fixed bottom-6 right-6 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-3xl p-5 shadow-2xl z-[80] flex items-center gap-4 animate-bounce max-w-sm border border-orange-500/30">
                    <div className="flex-shrink-0 relative flex items-center justify-center">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-40 animate-ping"></span>
                        <svg className="w-6 h-6 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    </div>
                    <div className="flex-grow min-w-0">
                        <p className="font-black text-xs uppercase tracking-wider">Fila de Impressão</p>
                        <p className="text-[11px] opacity-90 truncate">{printQueue.length} {printQueue.length === 1 ? 'impressão na fila' : 'impressões na fila'}...</p>
                    </div>
                    <button 
                        id="btn-cancel-print-queue"
                        onClick={() => {
                            setPrintQueue([]);
                            setPrintJob(null);
                            setIsPrintingCooldown(false);
                        }}
                        className="bg-white/20 hover:bg-white/35 active:scale-95 transition-all text-[9px] font-black uppercase px-3 py-2 rounded-xl border border-white/25 flex-shrink-0"
                    >
                        Limpar
                    </button>
                </div>
            )}
        </div>
    );
};

export default OrderManagement;
