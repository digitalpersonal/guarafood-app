import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../services/authService';
import { useNotification } from '../hooks/useNotification';
import { useSound } from '../hooks/useSound';
import { supabase, getErrorMessage } from '../services/api';
import { fetchRestaurantByIdSecure, updateRestaurant } from '../services/databaseService';
import type { Restaurant, OperatingHours } from '../types';
import Spinner from './Spinner';
import PrinterManagement from './PrinterManagement';
import MensalistasManager from './MensalistasManager';
import MercadoPagoGuide from './MercadoPagoGuide';
import { FeaturedPromoManager } from './FeaturedPromoManager';
import ChromeMemorySaverGuide from './ChromeMemorySaverGuide';
import { KNOWN_CITIES } from '../utils/locationService';

export type RestaurantSettingsSection =
    | 'delivery'
    | 'hours'
    | 'preorder'
    | 'payments'
    | 'appearance'
    | 'featured_promo'
    | 'kilo'
    | 'loyalty'
    | 'mensalistas'
    | 'system';

const SECTION_TABS: Array<{
    id: RestaurantSettingsSection;
    label: string;
    title: string;
    nature: string;
}> = [
    {
        id: 'delivery',
        label: 'Entregas & Frete',
        title: 'Entregas, Taxa de Frete e Cidade de Atendimento',
        nature: 'Configure quanto é cobrado na entrega, pause entregas deixando apenas retirada no balcão e defina em qual cidade sua loja aparece para os clientes.',
    },
    {
        id: 'hours',
        label: 'Horários & Marmitas',
        title: 'Horários de Funcionamento e Janela de Marmitas',
        nature: 'Determine em quais dias e turnos a loja abre automaticamente no cardápio digital e o horário específico de exibição para marmitas.',
    },
    {
        id: 'preorder',
        label: 'Encomendas Programadas',
        title: 'Modo Encomenda Programada',
        nature: 'Habilite o recebimento antecipado de pedidos ao longo da semana para entregas agendadas em dia e horário específicos.',
    },
    {
        id: 'payments',
        label: 'Pagamentos & Pix',
        title: 'Pagamentos Online (Mercado Pago / Asaas) e Chave Pix',
        nature: 'Configure o recebimento automático por Pix e Cartão Online no checkout do cliente, além da chave Pix manual exibida no atendimento.',
    },
    {
        id: 'appearance',
        label: 'Capa & Vitrine',
        title: 'Foto de Capa e Informação Especial do Cardápio',
        nature: 'Personalize a imagem principal da loja e o aviso em destaque exibido logo abaixo do nome no cardápio digital.',
    },
    {
        id: 'featured_promo',
        label: 'Promoções em Destaque',
        title: 'Promoções e Ofertas em Destaque',
        nature: 'Crie pacotes e ofertas especiais com preço fixo que aparecem em posição de destaque no topo do cardápio digital.',
    },
    {
        id: 'kilo',
        label: 'Comida por Kilo',
        title: 'Venda por Peso / Comida por Kilo',
        nature: 'Ative o cálculo automático por balança nos lançamentos de balcão e mesa informando o valor cobrado por quilograma.',
    },
    {
        id: 'loyalty',
        label: 'Clube de Fidelidade',
        title: 'Clube de Fidelidade e Pontuação',
        nature: 'Configure regras de acúmulo de pontos a cada real gasto e o prêmio liberado quando o cliente atingir a meta definida.',
    },
    {
        id: 'mensalistas',
        label: 'Mensalistas',
        title: 'Módulo e Carteira de Clientes Mensalistas',
        nature: 'Ative o módulo de mensalistas na operação e gerencie cadastros, limites, consumo mensal e recebimentos periódicos.',
    },
    {
        id: 'system',
        label: 'Alertas & Sistema',
        title: 'Alertas Sonoros, Desempenho do Navegador e Impressoras',
        nature: 'Configure avisos sonoros de novos pedidos nesta máquina, dicas de desempenho no Chrome e atalho rápido para as impressoras.',
    },
];

const NotificationSettings: React.FC = () => {
    const { addToast } = useNotification();
    const { playNotification, initAudioContext } = useSound();
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);
    const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>(
        typeof Notification !== 'undefined' ? Notification.permission : 'default'
    );

    useEffect(() => {
        const savedPref = localStorage.getItem('guarafood-notifications-enabled') === 'true';
        if (savedPref) {
            setNotificationsEnabled(true);
        }
    }, []);

    const handleToggleNotifications = async () => {
        initAudioContext();
        if (!notificationsEnabled) {
            if (permissionStatus === 'granted') {
                setNotificationsEnabled(true);
                localStorage.setItem('guarafood-notifications-enabled', 'true');
                addToast({ message: 'Alertas sonoros ativados!', type: 'success' });
                playNotification();
            } else {
                if (permissionStatus !== 'denied' && typeof Notification !== 'undefined') {
                    try {
                        const result = await Notification.requestPermission();
                        setPermissionStatus(result);
                    } catch (e) {
                        console.error('Erro ao pedir permissão de notificação', e);
                    }
                }

                setNotificationsEnabled(true);
                localStorage.setItem('guarafood-notifications-enabled', 'true');

                if (permissionStatus === 'denied') {
                    addToast({
                        message: 'Alerta sonoro ativado! (Notificações visuais bloqueadas no navegador)',
                        type: 'warning',
                    });
                } else {
                    addToast({ message: 'Alertas sonoros ativados!', type: 'success' });
                }
                playNotification();
            }
        } else {
            setNotificationsEnabled(false);
            localStorage.setItem('guarafood-notifications-enabled', 'false');
        }
    };

    return (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-3">Alertas Sonoros</h3>
            <div className="space-y-3">
                <div className="flex items-center justify-between p-4 border rounded-xl bg-orange-50/70 border-orange-200">
                    <div>
                        <span className="font-semibold text-slate-900 block text-sm">Tocar Campainha em Novos Pedidos</span>
                        <span className="text-xs text-slate-500">
                            Permissão do navegador: {permissionStatus === 'granted' ? 'Ativa' : permissionStatus === 'denied' ? 'Bloqueada (som ativo)' : 'Pendente'}
                        </span>
                    </div>
                    <label className="flex items-center cursor-pointer">
                        <div className="relative">
                            <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={notificationsEnabled}
                                onChange={handleToggleNotifications}
                            />
                            <div className="w-12 h-6 bg-slate-300 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[3px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
                        </div>
                    </label>
                </div>

                {notificationsEnabled && (
                    <button
                        type="button"
                        onClick={() => {
                            initAudioContext();
                            playNotification();
                        }}
                        className="w-full py-2.5 text-xs font-semibold bg-white border border-orange-200 text-orange-700 rounded-lg hover:bg-orange-50 transition-colors cursor-pointer"
                    >
                        Testar Som da Campainha
                    </button>
                )}
            </div>
        </div>
    );
};

const BannerSettings: React.FC<{
    restaurantId: number;
    currentBanner: string | undefined;
    onUpdate: (url: string) => void;
}> = ({ restaurantId, currentBanner, onUpdate }) => {
    const { addToast } = useNotification();
    const [isUploading, setIsUploading] = useState(false);
    const [preview, setPreview] = useState(currentBanner || '');

    useEffect(() => {
        setPreview(currentBanner || '');
    }, [currentBanner]);

    const compressImage = async (file: File): Promise<File> => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.src = URL.createObjectURL(file);
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    URL.revokeObjectURL(img.src);
                    reject(new Error('Não foi possível processar a imagem.'));
                    return;
                }
                const MAX_WIDTH = 1200;
                const MAX_HEIGHT = 600;
                let width = img.width;
                let height = img.height;
                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                ctx.drawImage(img, 0, 0, width, height);
                canvas.toBlob(
                    (blob) => {
                        URL.revokeObjectURL(img.src);
                        if (blob) {
                            const compressedFile = new File([blob], 'banner.jpg', { type: 'image/jpeg' });
                            resolve(compressedFile);
                        } else {
                            reject(new Error('Falha na compressão.'));
                        }
                    },
                    'image/jpeg',
                    0.7
                );
            };
        });
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setIsUploading(true);
            try {
                const compressed = await compressImage(file);
                const fileName = `banner-${Date.now()}.jpg`;
                const filePath = `${restaurantId}/${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from('product-images')
                    .upload(filePath, compressed);

                if (uploadError) throw uploadError;

                const { data } = supabase.storage.from('product-images').getPublicUrl(filePath);

                setPreview(data.publicUrl);
                onUpdate(data.publicUrl);
                addToast({ message: 'Imagem de capa atualizada!', type: 'success' });
            } catch (err: any) {
                console.error(err);
                addToast({ message: 'Erro ao enviar imagem.', type: 'error' });
            } finally {
                setIsUploading(false);
            }
        }
    };

    return (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-1">Capa do Cardápio</h3>
            <p className="text-xs text-slate-500 mb-4">
                Recomendado: 1200x600px. Deixe sem imagem para usar o padrão da categoria.
            </p>
            <div className="relative h-44 w-full bg-slate-100 rounded-lg overflow-hidden mb-4 border border-slate-200">
                {preview ? (
                    <img src={preview} alt="Prévia da capa" className="w-full h-full object-cover" />
                ) : (
                    <div className="flex items-center justify-center h-full text-slate-400 text-xs font-medium">
                        Sem imagem de capa personalizada
                    </div>
                )}
                {isUploading && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
                    </div>
                )}
            </div>
            <label className="block">
                <span className="sr-only">Escolher foto de capa</span>
                <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={isUploading}
                    className="block w-full text-sm text-slate-600
                        file:mr-4 file:py-2 file:px-4
                        file:rounded-lg file:border file:border-orange-200
                        file:text-xs file:font-semibold
                        file:bg-orange-50 file:text-orange-700
                        hover:file:bg-orange-100 cursor-pointer disabled:opacity-50"
                />
            </label>
        </div>
    );
};

const daysOfWeek = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const getDefaultOperatingHours = (): OperatingHours[] =>
    daysOfWeek.map((_, index) => ({
        dayOfWeek: index,
        opens: '18:00',
        closes: '23:00',
        isOpen: false,
    }));

const LoyaltyProgramSettings: React.FC<{
    loyaltyProgram: Restaurant['loyaltyProgram'];
    onChange: (loyaltyProgram: Restaurant['loyaltyProgram']) => void;
}> = ({ loyaltyProgram, onChange }) => {
    const config = loyaltyProgram || {
        active: false,
        pointsPerReal: 1,
        rewardThreshold: 100,
        rewardType: 'FIXED_DISCOUNT',
        rewardValue: 10,
    };

    return (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-1">Clube de Fidelidade</h3>
            <p className="text-xs text-slate-500 mb-4">
                Recompense clientes frequentes com pontos convertidos em desconto ou item grátis.
            </p>

            <div className="space-y-4">
                <label className="flex items-center justify-between gap-3 p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl cursor-pointer hover:bg-indigo-50 transition-colors">
                    <div>
                        <span className="font-semibold text-indigo-950 block text-sm">Ativar Clube de Pontos</span>
                        <span className="text-xs text-indigo-700">
                            Clientes acumulam pontos automaticamente a cada pedido concluído.
                        </span>
                    </div>
                    <div className="relative shrink-0">
                        <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={config.active}
                            onChange={(e) => onChange({ ...config, active: e.target.checked })}
                        />
                        <div className="w-11 h-6 bg-indigo-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600" />
                    </div>
                </label>

                {config.active && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Pontos por cada R$ 1,00 gasto
                                </label>
                                <input
                                    type="number"
                                    value={config.pointsPerReal}
                                    onChange={(e) =>
                                        onChange({ ...config, pointsPerReal: parseFloat(e.target.value) || 0 })
                                    }
                                    className="w-full p-2.5 border border-slate-200 rounded-lg font-dashboard-mono text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Pontos necessários para resgate
                                </label>
                                <input
                                    type="number"
                                    value={config.rewardThreshold}
                                    onChange={(e) =>
                                        onChange({ ...config, rewardThreshold: parseInt(e.target.value, 10) || 0 })
                                    }
                                    className="w-full p-2.5 border border-slate-200 rounded-lg font-dashboard-mono text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200">
                            <label className="block text-xs font-semibold text-slate-700 mb-2">
                                Tipo de Recompensa
                            </label>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                                <label
                                    className={`p-3 border rounded-lg cursor-pointer text-xs font-semibold text-center transition-colors ${
                                        config.rewardType === 'FIXED_DISCOUNT'
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        className="hidden"
                                        checked={config.rewardType === 'FIXED_DISCOUNT'}
                                        onChange={() => onChange({ ...config, rewardType: 'FIXED_DISCOUNT' })}
                                    />
                                    Desconto Fixo (R$)
                                </label>
                                <label
                                    className={`p-3 border rounded-lg cursor-pointer text-xs font-semibold text-center transition-colors ${
                                        config.rewardType === 'PERCENTAGE_DISCOUNT'
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        className="hidden"
                                        checked={config.rewardType === 'PERCENTAGE_DISCOUNT'}
                                        onChange={() => onChange({ ...config, rewardType: 'PERCENTAGE_DISCOUNT' })}
                                    />
                                    % de Desconto
                                </label>
                                <label
                                    className={`p-3 border rounded-lg cursor-pointer text-xs font-semibold text-center transition-colors ${
                                        config.rewardType === 'FREE_ITEM'
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        className="hidden"
                                        checked={config.rewardType === 'FREE_ITEM'}
                                        onChange={() => onChange({ ...config, rewardType: 'FREE_ITEM' })}
                                    />
                                    Prêmio Físico
                                </label>
                            </div>
                        </div>

                        {config.rewardType !== 'FREE_ITEM' ? (
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Valor do Desconto
                                </label>
                                <div className="relative">
                                    {config.rewardType === 'FIXED_DISCOUNT' && (
                                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-slate-400 text-sm">
                                            R$
                                        </span>
                                    )}
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={config.rewardValue}
                                        onChange={(e) =>
                                            onChange({ ...config, rewardValue: parseFloat(e.target.value) || 0 })
                                        }
                                        className={`w-full p-2.5 ${
                                            config.rewardType === 'FIXED_DISCOUNT' ? 'pl-10' : ''
                                        } border border-slate-200 rounded-lg font-dashboard-mono text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none`}
                                    />
                                    {config.rewardType === 'PERCENTAGE_DISCOUNT' && (
                                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-semibold text-slate-400 text-sm">
                                            %
                                        </span>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Item de Recompensa
                                </label>
                                <input
                                    type="text"
                                    placeholder="Ex: 1 Refrigerante 2L / 1 X-Tudo"
                                    value={config.rewardItemName || ''}
                                    onChange={(e) => onChange({ ...config, rewardItemName: e.target.value })}
                                    className="w-full p-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        )}

                        <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 text-xs text-indigo-900">
                            <strong>Resumo:</strong> A cada R$ 1,00 gasto o cliente ganha {config.pointsPerReal} ponto(s). Ao acumular{' '}
                            {config.rewardThreshold} pontos, ele recebe{' '}
                            {config.rewardType === 'FIXED_DISCOUNT'
                                ? `R$ ${config.rewardValue.toFixed(2)} de desconto`
                                : config.rewardType === 'PERCENTAGE_DISCOUNT'
                                ? `${config.rewardValue}% de desconto`
                                : `o item "${config.rewardItemName || 'a definir'}" gratuitamente`}{' '}
                            na próxima compra.
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

interface RestaurantSettingsProps {
    restaurantIdOverride?: number;
    controlledSection?: RestaurantSettingsSection;
    onBack?: () => void;
    onNavigateToPrinters?: () => void;
    onRestaurantUpdated?: (updated: Restaurant) => void;
}

const RestaurantSettings: React.FC<RestaurantSettingsProps> = ({
    restaurantIdOverride,
    controlledSection,
    onBack,
    onNavigateToPrinters,
    onRestaurantUpdated,
}) => {
    const { currentUser } = useAuth();
    const { addToast } = useNotification();
    const [internalSection, setInternalSection] = useState<RestaurantSettingsSection>('delivery');
    const activeSection = controlledSection || internalSection;
    const isControlled = Boolean(controlledSection);

    const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
    const [city, setCity] = useState('Guaranésia');
    const [informacaoEspecial, setInformacaoEspecial] = useState('');
    const [mercadoPagoToken, setMercadoPagoToken] = useState('');
    const [asaasApiKey, setAsaasApiKey] = useState('');
    const [selectedPaymentGateway, setSelectedPaymentGateway] = useState<'mercadopago' | 'asaas'>('mercadopago');
    const [paymentGateways, setPaymentGateways] = useState<string[]>([]);
    const [manualPixKey, setManualPixKey] = useState('');
    const [bannerImageUrl, setBannerImageUrl] = useState('');
    const [hasMensalistas, setHasMensalistas] = useState(false);
    const [hasKiloService, setHasKiloService] = useState(false);
    const [showPrintersInline, setShowPrintersInline] = useState(false);
    const [pricePerKilo, setPricePerKilo] = useState(0);
    const [deliveryFee, setDeliveryFee] = useState(0);
    const [disableDelivery, setDisableDelivery] = useState(false);
    const [hasPreorderMode, setHasPreorderMode] = useState(false);
    const [preorderDeliveryDay, setPreorderDeliveryDay] = useState('');
    const [preorderDeliveryTime, setPreorderDeliveryTime] = useState('');
    const [preorderCutoffInfo, setPreorderCutoffInfo] = useState('');
    const [printerWidth, setPrinterWidth] = useState(80);
    const [operatingHours, setOperatingHours] = useState<OperatingHours[]>(getDefaultOperatingHours());
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isSavingFeeQuick, setIsSavingFeeQuick] = useState(false);

    const restaurantId = restaurantIdOverride || currentUser?.restaurantId;

    const loadData = useCallback(async () => {
        if (!restaurantId) {
            setIsLoading(false);
            addToast({ message: 'Erro: ID do restaurante não encontrado no perfil do usuário.', type: 'error' });
            return;
        }
        try {
            setIsLoading(true);

            const data = await Promise.race([
                fetchRestaurantByIdSecure(restaurantId),
                new Promise<null>((_, reject) => setTimeout(() => reject(new Error('Fetch timeout')), 3500)),
            ]).catch((err) => {
                console.warn('[GuaraFood Offline Mode] Settings fetch timed out or failed. Pulling from local cache.', err);
                const cachedRestaurant = localStorage.getItem('guarafood-cached-restaurant');
                return cachedRestaurant ? JSON.parse(cachedRestaurant) : null;
            });

            if (data) {
                setRestaurant(data);
                localStorage.setItem('guarafood-cached-restaurant', JSON.stringify(data));
                setCity(data.city || 'Guaranésia');
                setInformacaoEspecial(data.informacao_especial || '');
                setHasPreorderMode(data.hasPreorderMode || false);
                setPreorderDeliveryDay(data.preorderDeliveryDay || '');
                setPreorderDeliveryTime(data.preorderDeliveryTime || '');
                setPreorderCutoffInfo(data.preorderCutoffInfo || '');
                setMercadoPagoToken(data.mercado_pago_credentials?.accessToken || '');
                setAsaasApiKey(data.asaas_credentials?.apiKey || '');
                setSelectedPaymentGateway(data.selectedPaymentGateway || 'mercadopago');
                setPaymentGateways(
                    Array.isArray(data.paymentGateways) && data.paymentGateways.length > 0
                        ? data.paymentGateways
                        : ['Pix', 'Cartão de Crédito', 'Cartão de Débito', 'Cartão Alelo (Voucher)', 'Dinheiro']
                );
                setManualPixKey(data.manualPixKey || '');
                setBannerImageUrl(data.bannerImageUrl || '');
                setHasMensalistas(data.hasMensalistas || false);
                setHasKiloService(data.hasKiloService || false);
                setPricePerKilo(data.pricePerKilo || 0);
                setDeliveryFee(data.deliveryFee != null ? Number(data.deliveryFee) : 0);
                setDisableDelivery(data.disableDelivery || false);
                setOperatingHours(data.operatingHours || getDefaultOperatingHours());

                const savedWidth = data.printerWidth || 80;
                setPrinterWidth(savedWidth);
                localStorage.setItem('guarafood-printer-width', savedWidth.toString());
            }
        } catch (err) {
            console.error(err);
            addToast({ message: 'Erro ao carregar dados. Usando dados locais.', type: 'warning' });
        } finally {
            setIsLoading(false);
        }
    }, [restaurantId, addToast]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleOperatingHoursChange = (dayIndex: number, field: keyof OperatingHours, value: any) => {
        setOperatingHours((prev) => {
            const newHours = [...prev];
            newHours[dayIndex] = { ...newHours[dayIndex], [field]: value };
            return newHours;
        });
    };

    const handleSaveChanges = async () => {
        if (!restaurantId || !restaurant) return;

        setIsSaving(true);
        const cleanMpToken = (mercadoPagoToken || '').trim().replace(/^(pp_usr|p_usr|app_usr)-/i, 'APP_USR-');
        try {
            const payload = {
                city,
                informacao_especial: informacaoEspecial.trim(),
                hasPreorderMode,
                preorderDeliveryDay: preorderDeliveryDay.trim(),
                preorderDeliveryTime: preorderDeliveryTime.trim(),
                preorderCutoffInfo: preorderCutoffInfo.trim(),
                mercado_pago_credentials: { accessToken: cleanMpToken },
                asaas_credentials: { apiKey: (asaasApiKey || '').trim() },
                selectedPaymentGateway,
                paymentGateways,
                operatingHours,
                marmitaStartTime: restaurant.marmitaStartTime,
                marmitaEndTime: restaurant.marmitaEndTime,
                manualPixKey,
                printerWidth,
                bannerImageUrl,
                hasMensalistas,
                hasKiloService,
                pricePerKilo,
                deliveryFee: Number(deliveryFee) || 0,
                disableDelivery,
                loyaltyProgram: restaurant.loyaltyProgram,
            };
            await updateRestaurant(restaurantId, payload);
            const updatedRestaurant: Restaurant = { ...restaurant, ...payload };
            setRestaurant(updatedRestaurant);
            onRestaurantUpdated?.(updatedRestaurant);
            localStorage.setItem('guarafood-cached-restaurant', JSON.stringify(updatedRestaurant));
            localStorage.setItem('guarafood-printer-width', printerWidth.toString());
            window.dispatchEvent(new CustomEvent('guarafood:print-station-changed'));
            addToast({ message: 'Configurações salvas e sincronizadas!', type: 'success' });
        } catch (err: any) {
            console.error('Save Error:', err);
            addToast({ message: `Erro ao salvar: ${getErrorMessage(err)}`, type: 'error' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveDeliveryFeeQuick = async () => {
        if (!restaurantId) return;
        setIsSavingFeeQuick(true);
        try {
            const fee = Number(deliveryFee) || 0;
            await updateRestaurant(restaurantId, {
                deliveryFee: fee,
                disableDelivery,
            });
            if (restaurant) {
                const updated = { ...restaurant, deliveryFee: fee, disableDelivery };
                setRestaurant(updated);
                onRestaurantUpdated?.(updated);
                localStorage.setItem('guarafood-cached-restaurant', JSON.stringify(updated));
            }
            addToast({
                message: `Taxa de entrega salva com sucesso (${fee === 0 ? 'Grátis' : `R$ ${fee.toFixed(2)}`})!`,
                type: 'success',
            });
        } catch (err: any) {
            console.error('Save Fee Error:', err);
            addToast({ message: `Erro ao salvar taxa de entrega: ${getErrorMessage(err)}`, type: 'error' });
        } finally {
            setIsSavingFeeQuick(false);
        }
    };

    if (isLoading) {
        return (
            <div className="p-8 flex justify-center">
                <Spinner message="Carregando configurações da loja..." />
            </div>
        );
    }

    if (!restaurant) return null;

    const currentSectionMeta = SECTION_TABS.find((t) => t.id === activeSection) || SECTION_TABS[0];
    const showUnifiedSaveBar = activeSection !== 'featured_promo' && activeSection !== 'system';

    const renderSectionContent = () => {
        switch (activeSection) {
            case 'delivery':
                return (
                    <div className="space-y-6">
                        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
                                <div>
                                    <h3 className="text-base font-semibold text-slate-900">Taxa Fixa de Entrega</h3>
                                    <p className="text-xs text-slate-500">
                                        Defina quanto será cobrado no delivery ou mantenha em 0 para frete grátis.
                                    </p>
                                </div>
                                <span className="text-xs font-semibold text-orange-700 font-dashboard-mono">
                                    {deliveryFee === 0 ? 'Frete grátis ativo' : `R$ ${deliveryFee.toFixed(2)} por entrega`}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-end">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                        Valor cobrado por entrega (R$)
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-sm">
                                            R$
                                        </span>
                                        <input
                                            type="number"
                                            step="0.50"
                                            min="0"
                                            value={deliveryFee}
                                            onChange={(e) => setDeliveryFee(Math.max(0, parseFloat(e.target.value) || 0))}
                                            placeholder="0.00"
                                            className="w-full p-3 pl-10 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white font-dashboard-mono text-lg font-semibold text-slate-900 outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <span className="text-xs font-medium text-slate-500 block mb-1.5">Atalhos rápidos:</span>
                                    <div className="flex flex-wrap gap-1.5">
                                        {[0, 3, 5, 6, 7, 8, 10, 12].map((val) => (
                                            <button
                                                key={val}
                                                type="button"
                                                onClick={() => setDeliveryFee(val)}
                                                className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer font-dashboard-mono ${
                                                    deliveryFee === val
                                                        ? 'bg-orange-600 text-white border-orange-600'
                                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-orange-50 hover:border-orange-200'
                                                }`}
                                            >
                                                {val === 0 ? 'Grátis' : `R$ ${val}`}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <label className="flex items-center justify-between gap-4 cursor-pointer p-4 bg-slate-50 rounded-xl border border-slate-200 hover:bg-slate-100/70 transition-colors">
                                <div>
                                    <span className="font-semibold text-slate-900 block text-sm">
                                        Desativar Entregas (Apenas Retirada no Balcão)
                                    </span>
                                    <span className="text-xs text-slate-500">
                                        Útil em dias de chuva forte ou falta de entregadores: clientes só conseguem retirar no local.
                                    </span>
                                </div>
                                <div className="relative shrink-0">
                                    <input
                                        type="checkbox"
                                        className="sr-only peer"
                                        checked={disableDelivery}
                                        onChange={(e) => setDisableDelivery(e.target.checked)}
                                    />
                                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600" />
                                </div>
                            </label>

                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={handleSaveDeliveryFeeQuick}
                                    disabled={isSavingFeeQuick}
                                    className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-300 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer"
                                >
                                    {isSavingFeeQuick ? 'Salvando frete...' : 'Salvar Taxa de Frete Agora'}
                                </button>
                            </div>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-5">
                            <h3 className="text-base font-semibold text-slate-900 mb-1">Cidade de Atendimento</h3>
                            <p className="text-xs text-slate-500 mb-4">
                                Clientes com localização nesta cidade verão sua loja na lista principal do aplicativo.
                            </p>
                            <input
                                type="text"
                                list="settings-cities-list"
                                value={city}
                                onChange={(e) => setCity(e.target.value)}
                                placeholder="Ex: Guaranésia, Guaxupé..."
                                className="w-full p-3 border border-slate-200 rounded-lg font-medium text-slate-900 bg-white focus:ring-2 focus:ring-orange-500 outline-none text-sm"
                            />
                            <datalist id="settings-cities-list">
                                {KNOWN_CITIES.map((c) => (
                                    <option key={c.name} value={c.name}>
                                        {c.name} - {c.state}
                                    </option>
                                ))}
                            </datalist>
                        </div>
                    </div>
                );

            case 'hours':
                return (
                    <div className="space-y-6">
                        <div className="bg-white border border-slate-200 rounded-xl p-5">
                            <h3 className="text-base font-semibold text-slate-900 mb-1">Horário de Funcionamento</h3>
                            <p className="text-xs text-slate-500 mb-4">
                                Marque os dias abertos e defina o 1º turno (e 2º turno caso feche no intervalo).
                            </p>
                            <div className="space-y-2.5">
                                {operatingHours.map((day, index) => (
                                    <div key={index} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                        <div className="grid grid-cols-12 gap-2 items-center">
                                            <label className="col-span-12 sm:col-span-4 flex items-center cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={!!day.isOpen}
                                                    onChange={(e) => handleOperatingHoursChange(index, 'isOpen', e.target.checked)}
                                                    className="h-4 w-4 mr-2.5 accent-orange-600 rounded"
                                                />
                                                <span className="font-semibold text-xs text-slate-800">{daysOfWeek[index]}</span>
                                            </label>
                                            <div className="col-span-5 sm:col-span-3">
                                                <input
                                                    type="time"
                                                    value={day.opens || ''}
                                                    onChange={(e) => handleOperatingHoursChange(index, 'opens', e.target.value)}
                                                    disabled={!day.isOpen}
                                                    className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white disabled:bg-slate-100 font-dashboard-mono"
                                                />
                                            </div>
                                            <div className="col-span-2 sm:col-span-2 text-center text-slate-400 font-medium text-xs">
                                                às
                                            </div>
                                            <div className="col-span-5 sm:col-span-3">
                                                <input
                                                    type="time"
                                                    value={day.closes || ''}
                                                    onChange={(e) => handleOperatingHoursChange(index, 'closes', e.target.value)}
                                                    disabled={!day.isOpen}
                                                    className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white disabled:bg-slate-100 font-dashboard-mono"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-12 gap-2 items-center pt-1.5 border-t border-slate-200/70">
                                            <div className="col-span-12 sm:col-span-4">
                                                <span className="text-[11px] font-medium text-slate-500 sm:ml-6">
                                                    2º Turno (Opcional)
                                                </span>
                                            </div>
                                            <div className="col-span-5 sm:col-span-3">
                                                <input
                                                    type="time"
                                                    value={day.opens2 || ''}
                                                    onChange={(e) => handleOperatingHoursChange(index, 'opens2', e.target.value)}
                                                    disabled={!day.isOpen}
                                                    className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white disabled:bg-slate-100 font-dashboard-mono"
                                                />
                                            </div>
                                            <div className="col-span-2 sm:col-span-2 text-center text-slate-400 font-medium text-xs">
                                                às
                                            </div>
                                            <div className="col-span-5 sm:col-span-3">
                                                <input
                                                    type="time"
                                                    value={day.closes2 || ''}
                                                    onChange={(e) => handleOperatingHoursChange(index, 'closes2', e.target.value)}
                                                    disabled={!day.isOpen}
                                                    className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white disabled:bg-slate-100 font-dashboard-mono"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-xl p-5">
                            <h3 className="text-base font-semibold text-slate-900 mb-1">Horário de Marmitas (Almoço)</h3>
                            <p className="text-xs text-slate-500 mb-4">
                                Janela em que a categoria/opção de marmitas fica disponível para pedidos.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Início (Almoço)</label>
                                    <input
                                        type="time"
                                        value={restaurant.marmitaStartTime || '10:00'}
                                        onChange={(e) => setRestaurant({ ...restaurant, marmitaStartTime: e.target.value })}
                                        className="w-full p-2.5 border border-slate-200 rounded-lg font-dashboard-mono text-sm bg-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Fim (Almoço)</label>
                                    <input
                                        type="time"
                                        value={restaurant.marmitaEndTime || '15:30'}
                                        onChange={(e) => setRestaurant({ ...restaurant, marmitaEndTime: e.target.value })}
                                        className="w-full p-2.5 border border-slate-200 rounded-lg font-dashboard-mono text-sm bg-white"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                );

            case 'preorder':
                return (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <h3 className="text-base font-semibold text-slate-900">Modo Encomenda Programada</h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Ideal para produções por encomenda (ex: comida japonesa, assados de fim de semana, kits festa). Os clientes visualizam a data e horário previstos no cardápio.
                                </p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                <input
                                    type="checkbox"
                                    checked={hasPreorderMode}
                                    onChange={(e) => setHasPreorderMode(e.target.checked)}
                                    className="sr-only peer"
                                />
                                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600" />
                            </label>
                        </div>

                        {hasPreorderMode ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Dia da Entrega</label>
                                    <input
                                        type="text"
                                        value={preorderDeliveryDay}
                                        onChange={(e) => setPreorderDeliveryDay(e.target.value)}
                                        placeholder="Ex: Sexta-feira"
                                        className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Horário de Entrega</label>
                                    <input
                                        type="text"
                                        value={preorderDeliveryTime}
                                        onChange={(e) => setPreorderDeliveryTime(e.target.value)}
                                        placeholder="Ex: 18:00 às 21:00"
                                        className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-sm"
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Informações de Corte / Prazo Limite (Opcional)
                                    </label>
                                    <input
                                        type="text"
                                        value={preorderCutoffInfo}
                                        onChange={(e) => setPreorderCutoffInfo(e.target.value)}
                                        placeholder="Ex: Pedidos aceitos até quinta-feira às 20h"
                                        className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-sm"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                                O modo de encomendas programadas está desativado. Ative a chave acima para informar os dias e horários fixos de entrega ao cliente.
                            </div>
                        )}
                    </div>
                );

            case 'payments':
                return (
                    <div className="space-y-6">
                        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                            <div>
                                <h3 className="text-base font-semibold text-slate-900">Gateway de Pagamento Automático</h3>
                                <p className="text-xs text-slate-500">
                                    Escolha o provedor usado para gerar QR Code Pix automático e checkout de cartão online.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <label
                                    className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                                        selectedPaymentGateway === 'mercadopago'
                                            ? 'border-orange-500 bg-orange-50 text-slate-900'
                                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        className="sr-only"
                                        checked={selectedPaymentGateway === 'mercadopago'}
                                        onChange={() => setSelectedPaymentGateway('mercadopago')}
                                    />
                                    <span className="font-semibold text-sm block">Mercado Pago</span>
                                    <span className="text-xs text-slate-500">Pix instantâneo + Cartão Checkout Pro</span>
                                </label>
                                <label
                                    className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                                        selectedPaymentGateway === 'asaas'
                                            ? 'border-orange-500 bg-orange-50 text-slate-900'
                                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        className="sr-only"
                                        checked={selectedPaymentGateway === 'asaas'}
                                        onChange={() => setSelectedPaymentGateway('asaas')}
                                    />
                                    <span className="font-semibold text-sm block">Asaas</span>
                                    <span className="text-xs text-slate-500">Pix automático via chave de API</span>
                                </label>
                            </div>

                            {selectedPaymentGateway === 'mercadopago' ? (
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Access Token de Produção (Mercado Pago)
                                        </label>
                                        <input
                                            type="password"
                                            value={mercadoPagoToken}
                                            onChange={(e) => setMercadoPagoToken(e.target.value)}
                                            className="w-full p-2.5 border border-slate-200 rounded-lg font-dashboard-mono text-sm bg-slate-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none"
                                            placeholder="APP_USR-..."
                                        />
                                    </div>

                                    <label className="flex items-center justify-between cursor-pointer p-4 bg-blue-50/70 rounded-xl border border-blue-200 hover:bg-blue-50 transition-colors gap-4">
                                        <div>
                                            <span className="font-semibold text-blue-950 block text-sm">
                                                Aceitar Cartão Online (Mercado Pago Checkout Pro)
                                            </span>
                                            <span className="text-xs text-blue-800 block mt-0.5 leading-snug">
                                                O cliente paga no ambiente seguro do Mercado Pago (Crédito ou Débito) e retorna ao cardápio com confirmação automática.
                                            </span>
                                        </div>
                                        <div className="relative shrink-0">
                                            <input
                                                type="checkbox"
                                                className="sr-only peer"
                                                checked={paymentGateways.includes('Cartão Online (Mercado Pago)')}
                                                onChange={(e) => {
                                                    const checked = e.target.checked;
                                                    setPaymentGateways((prev) => {
                                                        const withoutCardOnline = prev.filter(
                                                            (m) => m !== 'Cartão Online (Mercado Pago)'
                                                        );
                                                        if (!checked) return withoutCardOnline;
                                                        const pixIdx = withoutCardOnline.findIndex(
                                                            (m) => m.toLowerCase() === 'pix'
                                                        );
                                                        if (pixIdx >= 0) {
                                                            const copy = [...withoutCardOnline];
                                                            copy.splice(pixIdx + 1, 0, 'Cartão Online (Mercado Pago)');
                                                            return copy;
                                                        }
                                                        return ['Cartão Online (Mercado Pago)', ...withoutCardOnline];
                                                    });
                                                }}
                                            />
                                            <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
                                        </div>
                                    </label>

                                    {paymentGateways.includes('Cartão Online (Mercado Pago)') && !mercadoPagoToken.trim() && (
                                        <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-lg">
                                            Preencha o Access Token do Mercado Pago acima e salve as alterações para habilitar o cartão online.
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        API Key (Asaas)
                                    </label>
                                    <input
                                        type="password"
                                        value={asaasApiKey}
                                        onChange={(e) => setAsaasApiKey(e.target.value)}
                                        className="w-full p-2.5 border border-slate-200 rounded-lg font-dashboard-mono text-sm bg-slate-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none"
                                        placeholder="$aact_..."
                                    />
                                </div>
                            )}

                            <div className="pt-4 border-t border-slate-200">
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Chave Pix Manual (para exibição / pagamento no balcão)
                                </label>
                                <input
                                    type="text"
                                    value={manualPixKey}
                                    onChange={(e) => setManualPixKey(e.target.value)}
                                    className="w-full p-2.5 border border-slate-200 rounded-lg font-dashboard-mono text-sm bg-slate-50 focus:bg-white focus:ring-2 focus:ring-orange-500 outline-none"
                                    placeholder="Ex: CNPJ, Telefone ou E-mail"
                                />
                            </div>
                        </div>

                        {restaurantId && <MercadoPagoGuide restaurantId={restaurantId} />}
                    </div>
                );

            case 'appearance':
                return (
                    <div className="space-y-6">
                        {restaurantId && (
                            <BannerSettings
                                restaurantId={restaurantId}
                                currentBanner={bannerImageUrl}
                                onUpdate={setBannerImageUrl}
                            />
                        )}

                        <div className="bg-white border border-slate-200 rounded-xl p-5">
                            <h3 className="text-base font-semibold text-slate-900 mb-1">
                                Informação Especial (Aviso no Cardápio)
                            </h3>
                            <p className="text-xs text-slate-500 mb-3">
                                Exibida logo abaixo do nome da loja para avisar sobre encomendas, prazos especiais ou regras de entrega. Deixe em branco para ocultar.
                            </p>
                            <textarea
                                rows={3}
                                value={informacaoEspecial}
                                onChange={(e) => setInformacaoEspecial(e.target.value)}
                                placeholder="Ex: Somente encomendas! Entregas toda Sexta-feira das 18h às 21h."
                                className="w-full p-3 border border-slate-200 rounded-lg font-medium text-slate-900 bg-white focus:ring-2 focus:ring-orange-500 outline-none text-sm"
                            />
                        </div>
                    </div>
                );

            case 'featured_promo':
                return restaurantId ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                        <FeaturedPromoManager restaurantId={restaurantId} />
                    </div>
                ) : null;

            case 'kilo':
                return (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                        <div>
                            <h3 className="text-base font-semibold text-slate-900">Serviço de Comida por Kilo</h3>
                            <p className="text-xs text-slate-500">
                                Permite lançar pedidos no balcão ou na mesa informando apenas o peso da balança em quilogramas.
                            </p>
                        </div>
                        <label className="flex items-center justify-between gap-4 cursor-pointer p-4 bg-slate-50 rounded-xl border border-slate-200">
                            <div>
                                <span className="font-semibold text-slate-900 block text-sm">Ativar Venda por Peso</span>
                                <span className="text-xs text-slate-500">
                                    O sistema calcula o valor multiplicando o peso (kg) pelo valor do quilo configurado abaixo.
                                </span>
                            </div>
                            <div className="relative shrink-0">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={hasKiloService}
                                    onChange={(e) => setHasKiloService(e.target.checked)}
                                />
                                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
                            </div>
                        </label>

                        {hasKiloService && (
                            <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200">
                                <label className="block text-xs font-semibold text-emerald-900 mb-1.5">
                                    Valor do Quilo (R$)
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-emerald-700 text-sm">
                                        R$
                                    </span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={pricePerKilo}
                                        onChange={(e) => setPricePerKilo(parseFloat(e.target.value) || 0)}
                                        className="w-full p-2.5 pl-10 border border-emerald-200 rounded-lg font-dashboard-mono text-base bg-white text-emerald-950 focus:ring-2 focus:ring-emerald-500 outline-none"
                                        placeholder="0,00"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                );

            case 'loyalty':
                return (
                    <LoyaltyProgramSettings
                        loyaltyProgram={restaurant.loyaltyProgram}
                        onChange={(loyaltyProgram) => setRestaurant({ ...restaurant, loyaltyProgram })}
                    />
                );

            case 'mensalistas':
                return (
                    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
                        <div>
                            <h3 className="text-base font-semibold text-slate-900">Gerenciamento de Mensalistas</h3>
                            <p className="text-xs text-slate-500">
                                Habilite o módulo de mensalistas na operação e cadastre clientes fixos com pagamento periódico.
                            </p>
                        </div>
                        <label className="flex items-center justify-between gap-4 cursor-pointer p-4 bg-slate-50 rounded-xl border border-slate-200">
                            <div>
                                <span className="font-semibold text-slate-900 block text-sm">Ativar Mensalistas na Loja</span>
                                <span className="text-xs text-slate-500">
                                    Permite selecionar Mensalista ao fechar pedidos, mesas ou comandas deste restaurante.
                                </span>
                            </div>
                            <div className="relative shrink-0">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={hasMensalistas}
                                    onChange={(e) => setHasMensalistas(e.target.checked)}
                                />
                                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
                            </div>
                        </label>
                        <MensalistasManager restaurantId={restaurantId} />
                    </div>
                );

            case 'system':
                return (
                    <div className="space-y-6">
                        <NotificationSettings />

                        <ChromeMemorySaverGuide />

                        <div className="bg-white border border-slate-200 rounded-xl p-5">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div>
                                    <h3 className="font-semibold text-slate-900 text-base">
                                        Impressoras Térmicas Conectadas
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                                        O cadastro completo por setor (Caixa, Cozinha, Bar), largura do papel e testes fica na aba dedicada de Impressoras Térmicas.
                                    </p>
                                    <div className="mt-2 flex items-center gap-3 text-xs text-slate-600 flex-wrap font-dashboard-mono">
                                        <span>
                                            <strong>{restaurant.printers?.length || 0}</strong> impressora(s) cadastrada(s)
                                        </span>
                                        <span aria-hidden="true">·</span>
                                        <span>
                                            Padrão:{' '}
                                            <strong>
                                                {restaurant.printers?.find((p) => p.isDefault)?.name ||
                                                    `Térmica (${restaurant.printerWidth || 80}mm)`}
                                            </strong>
                                        </span>
                                    </div>
                                </div>

                                <div className="shrink-0">
                                    {onNavigateToPrinters ? (
                                        <button
                                            type="button"
                                            onClick={onNavigateToPrinters}
                                            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
                                        >
                                            Ir para Aba Impressora
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setShowPrintersInline(!showPrintersInline)}
                                            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold text-xs transition-colors cursor-pointer"
                                        >
                                            {showPrintersInline ? 'Ocultar Impressoras' : 'Gerenciar Impressoras Aqui'}
                                        </button>
                                    )}
                                </div>
                            </div>

                            {showPrintersInline && (
                                <div className="mt-5 pt-5 border-t border-slate-200">
                                    <PrinterManagement
                                        restaurant={restaurant}
                                        onUpdateRestaurant={(updated) => setRestaurant(updated)}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <div className="w-full max-w-5xl mx-auto space-y-5">
            {onBack && (
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-2 text-slate-700 hover:text-slate-900 font-semibold text-sm bg-white border border-slate-200 hover:bg-slate-50 px-4 py-2 rounded-lg transition-colors cursor-pointer"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                    </svg>
                    Voltar para Administração
                </button>
            )}

            {/* Barra de sub-abas exibida apenas quando usado fora da barra lateral dedicada */}
            {!isControlled && (
                <>
                    <div className="bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto no-scrollbar">
                        <div className="flex items-center gap-1 min-w-max">
                            {SECTION_TABS.map((tab) => {
                                const isActive = activeSection === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setInternalSection(tab.id)}
                                        className={`px-3.5 py-2 rounded-lg text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                            isActive
                                                ? 'bg-white text-slate-900 font-semibold shadow-xs'
                                                : 'text-slate-600 font-medium hover:text-slate-900'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5">
                        <h3 className="text-sm font-semibold text-slate-900">{currentSectionMeta.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{currentSectionMeta.nature}</p>
                    </div>
                </>
            )}

            <div>{renderSectionContent()}</div>

            {showUnifiedSaveBar && (
                <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <p className="text-xs text-slate-500">
                        Clique em salvar para gravar as alterações de <strong className="text-slate-700">{restaurant.name}</strong> e sincronizar imediatamente com o cardápio.
                    </p>
                    <button
                        type="button"
                        onClick={handleSaveChanges}
                        disabled={isSaving}
                        className="px-6 py-3 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-300 text-white font-semibold rounded-lg transition-colors text-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                        {isSaving ? 'Salvando alterações...' : 'Salvar Configurações da Loja'}
                    </button>
                </div>
            )}
        </div>
    );
};

export default RestaurantSettings;
