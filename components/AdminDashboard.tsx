import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../services/authService';
import { APP_VERSION } from './VersionChecker';
import { useNotification } from '../hooks/useNotification';
import { fetchRestaurantsSecure } from '../services/databaseService';
import type { Restaurant } from '../types';
import RestaurantManagement from './RestaurantManagement';
import CategoryManagement from './CategoryManagement';
import MarketingManagement from './MarketingManagement';
import AdManagement from './AdManagement';
import MenuManagement from './MenuManagement';
import RestaurantSettings, { type RestaurantSettingsSection } from './RestaurantSettings';
import GlobalCustomerList from './GlobalCustomerList';
import AdminSalesReport from './AdminSalesReport';
import PlatformUsersManagement from './PlatformUsersManagement';
import HelpCenter from './HelpCenter';
import AdminPromotionsManagement from './AdminPromotionsManagement';
import { FiscalEmissionChart } from './FiscalEmissionChart';
import FiscalInvoicesStatusList from './FiscalInvoicesStatusList';
import FiscalConfigModule from './FiscalConfigModule';
import FiscalSetupGuide from './FiscalSetupGuide';
import PrinterManagement from './PrinterManagement';
import AccountantFiscalView from './AccountantFiscalView';
import SettingsWorkspaceLayout, { type SettingsNavItem } from './SettingsWorkspaceLayout';
import Spinner from './Spinner';

const ArrowLeftIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
  </svg>
);

const LogoutIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
  </svg>
);

const ArrowDownTrayIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);

const CogIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

type AdminMainTab = 'restaurants' | 'sales' | 'promotions' | 'customers';
type AdminSettingsTab =
  | 'printers'
  | 'fiscal-config'
  | 'fiscal-accountant'
  | 'fiscal-chart'
  | 'fiscal-guide'
  | 'menu'
  | 'store-delivery'
  | 'store-hours'
  | 'store-preorder'
  | 'store-payments'
  | 'store-appearance'
  | 'store-featured-promo'
  | 'store-kilo'
  | 'store-loyalty'
  | 'store-mensalistas'
  | 'store-system'
  | 'categories'
  | 'marketing'
  | 'ads'
  | 'users'
  | 'pwa-system'
  | 'help';

const STORE_TAB_TO_SECTION: Partial<Record<AdminSettingsTab, RestaurantSettingsSection>> = {
  'store-delivery': 'delivery',
  'store-hours': 'hours',
  'store-preorder': 'preorder',
  'store-payments': 'payments',
  'store-appearance': 'appearance',
  'store-featured-promo': 'featured_promo',
  'store-kilo': 'kilo',
  'store-loyalty': 'loyalty',
  'store-mensalistas': 'mensalistas',
  'store-system': 'system',
};

const AdminDashboard: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { currentUser, logout } = useAuth();
  const { addToast } = useNotification();

  const [activeTab, setActiveTab] = useState<AdminMainTab>('restaurants');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [settingsTab, setSettingsTab] = useState<AdminSettingsTab>('printers');
  const [selectedPromoRestaurantId, setSelectedPromoRestaurantId] = useState<number | null>(null);

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [isLoadingRestaurants, setIsLoadingRestaurants] = useState<boolean>(false);
  const [selectedConfigRestaurantId, setSelectedConfigRestaurantId] = useState<number | null>(null);

  const loadRestaurants = useCallback(async () => {
    setIsLoadingRestaurants(true);
    try {
      const list = await fetchRestaurantsSecure(true);
      setRestaurants(list);
      setSelectedConfigRestaurantId((prev) => {
        if (prev && list.some((r) => r.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch (err) {
      console.error('Erro ao carregar restaurantes para configurações:', err);
    } finally {
      setIsLoadingRestaurants(false);
    }
  }, []);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  const selectedRestaurant = useMemo(
    () => restaurants.find((r) => r.id === selectedConfigRestaurantId) || restaurants[0] || null,
    [restaurants, selectedConfigRestaurantId]
  );

  const handleOpenSettings = (tab: AdminSettingsTab = 'printers', restaurantId?: number) => {
    if (restaurantId) {
      setSelectedConfigRestaurantId(restaurantId);
    }
    setSettingsTab(tab);
    setIsSettingsOpen(true);
    if (restaurants.length === 0) {
      loadRestaurants();
    }
  };

  const handleDownloadIcons = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.src = `${window.location.origin}/vite.svg?t=${new Date().getTime()}`;
    img.crossOrigin = 'Anonymous';

    img.onload = () => {
      const sizes = [192, 512];
      sizes.forEach((size) => {
        canvas.width = size;
        canvas.height = size;
        if (ctx) {
          ctx.clearRect(0, 0, size, size);
          ctx.drawImage(img, 0, 0, size, size);
          try {
            const link = document.createElement('a');
            link.download = `icon-${size}.png`;
            link.href = canvas.toDataURL('image/png');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          } catch (e) {
            console.error('Canvas Security Error:', e);
            addToast({ message: 'Erro de segurança do navegador ao salvar imagem.', type: 'error' });
          }
        }
      });
      addToast({ message: 'Ícones baixados! Verifique sua pasta de downloads.', type: 'success' });
    };
    img.onerror = (e) => {
      console.error('Image load error:', e);
      addToast({ message: 'Erro ao encontrar o arquivo vite.svg na raiz do site.', type: 'error' });
    };
  };

  const settingsNavItems: SettingsNavItem[] = useMemo(
    () => [
      // --- GRUPO 1: FISCAL, IMPRESSÃO & CARDÁPIO ---
      {
        id: 'printers',
        label: 'Impressoras Térmicas',
        group: 'primary',
        description: 'Gerencie impressoras térmicas (80mm e 58mm), setores e estações de impressão da loja selecionada.',
        usageFooter: {
          summary:
            'Configure o roteamento completo de impressão de qualquer loja cadastrada no GuaraFood sem precisar acessar o painel individual do lojista.',
          steps: [
            'Selecione a loja no seletor do topo e cadastre as impressoras térmicas (Caixa, Cozinha ou Bar).',
            'Defina a largura do papel (58mm ou 80mm) e vincule quais categorias saem em cada setor.',
            'Imprima uma via de teste para validar alinhamento e espaçamento antes da operação.',
          ],
          settingsDetails: [
            { name: 'Tipo de Setor', description: 'Separa comprovantes completos (Caixa) de vias simplificadas de preparo (Cozinha/Bar).' },
            { name: 'Roteamento por Categoria', description: 'Envia somente itens das categorias selecionadas para aquela impressora específica.' },
            { name: 'Estação Local', description: 'Define qual papel este navegador específico assume ao receber comandos remotos de impressão.' },
          ],
          tip: 'Caso o restaurante use impressora separada para bebidas, crie um setor Bar e marque apenas as categorias de bebidas.',
        },
      },
      {
        id: 'fiscal-config',
        label: 'Configuração Fiscal (Tokens)',
        group: 'primary',
        description: 'Cadastre tokens Focus NFe (Produção/Homologação), CSC, ID CSC, CNPJ e Inscrição Estadual por loja.',
        usageFooter: {
          summary:
            'Aba técnica dedicada para conectar cada restaurante à API da Focus NFe e autorizar emissão de NFC-e (Modelo 65) na SEFAZ.',
          steps: [
            'Escolha o restaurante na lista desta tela e preencha CNPJ, Inscrição Estadual, CSC e ID do Token CSC.',
            'Cole os tokens da Focus NFe (Produção e/ou Homologação) e defina o ambiente ativo.',
            'Salve os dados e clique em Testar Conexão para confirmar que a comunicação com a Focus NFe respondeu corretamente.',
          ],
          settingsDetails: [
            { name: 'Token Focus NFe (Prod/Homolog)', description: 'Chave individual da empresa cadastrada no painel da Focus NFe para autorizar notas.' },
            { name: 'CSC e ID CSC', description: 'Código de Segurança do Contribuinte emitido pela SEFAZ estadual para assinatura do QR Code da NFC-e.' },
            { name: 'Alíquota Média Aproximada (%)', description: 'Percentual exibido em tributos aproximados no rodapé do cupom fiscal conforme Lei da Transparência.' },
            { name: 'Ativar Emissão Fiscal', description: 'Habilita ou suspende os botões de emissão de NFC-e dentro do painel daquele restaurante.' },
          ],
          tip: 'Em Produção, garanta que o Certificado Digital A1 da loja já esteja ativo na Focus NFe antes de tentar emitir.',
        },
      },
      {
        id: 'fiscal-accountant',
        label: 'Emissão Mensal NFC-e',
        group: 'primary',
        description: 'Emita notas pendentes, corrija rejeições, baixe XML/PDF e gere o lote mensal da loja selecionada.',
        usageFooter: {
          summary:
            'Painel operacional de notas fiscais da loja selecionada: permite transmitir pedidos em lote, corrigir documentos com rejeição e exportar o fechamento fiscal do contador.',
          steps: [
            'Escolha a loja no seletor superior e defina o mês e o ano que deseja auditar.',
            'Filtre pedidos Pendentes ou Com Erro e clique em Transmitir Agora ou em Emitir Pendentes em Lote.',
            'Baixe os arquivos XML individuais ou exporte o relatório consolidado em PDF para o contador.',
          ],
          settingsDetails: [
            { name: 'Edição de CPF/CNPJ no Pedido', description: 'Permite corrigir documento inválido de um pedido rejeitado sem precisar cancelar a venda.' },
            { name: 'Impressão de DANFE Térmico', description: 'Gera a via fiscal do consumidor formatada para impressora térmica 58mm ou 80mm.' },
            { name: 'Filtro de Pendências', description: 'Separa rapidamente o que ainda precisa de autorização da SEFAZ do que já está concluído.' },
          ],
          tip: 'Sempre filtre por Com Rejeição primeiro ao fechar o mês para evitar lacunas fiscais antes de enviar os XMLs ao contador.',
        },
      },
      {
        id: 'fiscal-chart',
        label: 'Gráfico & Notas Emitidas',
        group: 'primary',
        description: 'Visualize métricas globais, histórico de autorizações e gráficos de volume fiscal na plataforma.',
        usageFooter: {
          summary:
            'Monitoramento consolidado das emissões de NFC-e realizadas em toda a rede GuaraFood para acompanhar crescimento e estabilidade fiscal.',
          steps: [
            'Analise os totais de notas autorizadas, rejeitadas e em processamento no período.',
            'Acompanhe picos diários de emissão pelo gráfico interativo.',
            'Identifique rapidamente se alguma loja apresenta volume incomum de rejeições para suporte proativo.',
          ],
          settingsDetails: [
            { name: 'Gráfico de Volume Diário', description: 'Exibe a evolução diária das emissões fiscais processadas pela plataforma.' },
            { name: 'Status Consolidado', description: 'Resume a taxa de sucesso entre notas autorizadas pela SEFAZ e notas com falha.' },
            { name: 'Lista de Notas Emitidas & XML', description: 'Permite filtrar notas por restaurante ou status, reconsultar a SEFAZ e baixar o XML oficial da Focus NFe.' },
          ],
          tip: 'Use esta visão semanalmente para conferir a saúde da integração fiscal de todas as lojas ativas.',
        },
      },
      {
        id: 'fiscal-guide',
        label: 'Guia Passo a Passo NFC-e',
        group: 'primary',
        description: 'Roteiro completo para credenciar um novo restaurante na Focus NFe, gerar CSC e solicitar Certificado A1.',
        usageFooter: {
          summary:
            'Checklist interativo passo a passo para orientar administradores e contadores na ativação fiscal de um restaurante do zero.',
          steps: [
            'Siga a sequência dos passos 1 a 4 desde o contato com o contador até a primeira emissão teste.',
            'Copie o modelo pronto de mensagem para solicitar Certificado Digital A1, CSC e Inscrição Estadual.',
            'Use o botão de acesso rápido ao final para ir direto à aba Credenciais Focus NFe.',
          ],
          settingsDetails: [
            { name: 'Modelo para Contador', description: 'Texto pronto copiável com exatamente os 4 dados fiscais exigidos para habilitar NFC-e.' },
            { name: 'Checklist de Progresso', description: 'Permite marcar cada etapa concluída durante a implantação fiscal de um novo cliente.' },
          ],
          tip: 'Envie o modelo de mensagem do Passo 1 ao contador assim que fechar contrato com um novo restaurante.',
        },
      },
      {
        id: 'menu',
        label: 'Cardápio & Preços',
        group: 'primary',
        description: 'Edite categorias, produtos, tamanhos, adicionais, combos e cupons da loja selecionada.',
        usageFooter: {
          summary:
            'Permite montar, revisar e atualizar o cardápio completo de qualquer loja diretamente pelo Painel Master.',
          steps: [
            'Escolha o restaurante no seletor superior e organize as categorias na ordem desejada.',
            'Adicione ou edite itens com fotos, descrições, preços, adicionais e combos.',
            'Ative ou pause produtos em falta instantaneamente para refletir no cardápio do cliente.',
          ],
          settingsDetails: [
            { name: 'Reordenação de Categorias/Itens', description: 'Define exatamente a vitrine exibida para os consumidores daquela loja.' },
            { name: 'Cupons e Combos', description: 'Permite criar códigos promocionais e pacotes especiais direto no catálogo da loja.' },
          ],
          tip: 'Você também pode abrir este editor direto pelo botão Cardápio dentro de Restaurantes.',
        },
      },

      // --- GRUPO 2: CONFIGURAÇÕES INDIVIDUAIS POR LOJA ---
      {
        id: 'store-delivery',
        label: 'Entregas & Frete',
        group: 'store',
        description: 'Taxa fixa de entrega, atalhos rápidos, modo somente retirada e cidade atendida da loja selecionada.',
        usageFooter: {
          summary:
            'Ajusta as condições de entrega e região de cobertura do restaurante selecionado no topo desta tela.',
          steps: [
            'Selecione a loja no menu superior e defina o valor da taxa fixa de entrega ou frete grátis.',
            'Ative ou desative o modo Apenas Retirada no Balcão conforme a necessidade operacional.',
            'Confirme a Cidade de Atendimento e salve as alterações.',
          ],
          settingsDetails: [
            { name: 'Taxa Fixa de Entrega', description: 'Valor cobrado do consumidor quando escolhe receber o pedido em casa.' },
            { name: 'Desativar Entregas', description: 'Trava temporariamente o delivery mantendo retirada no local.' },
            { name: 'Cidade de Atendimento', description: 'Vincula o restaurante à cidade correta na busca por GPS do aplicativo.' },
          ],
          tip: 'Para atualização emergencial apenas do valor de entrega, use Salvar Taxa de Frete Agora.',
        },
      },
      {
        id: 'store-hours',
        label: 'Horários & Marmitas',
        group: 'store',
        description: 'Dias de funcionamento, 1º e 2º turnos e horário específico de marmitas da loja selecionada.',
        usageFooter: {
          summary:
            'Controla a agenda automática de abertura e fechamento da loja selecionada e a janela horária dedicada a marmitas.',
          steps: [
            'Marque os dias em que a loja atende e preencha os horários de abertura e fechamento.',
            'Configure o 2º Turno para restaurantes que fecham entre o almoço e o jantar.',
            'Ajuste o horário de Marmitas (Almoço) e salve as configurações da loja.',
          ],
          settingsDetails: [
            { name: 'Grade Semanal (1º e 2º Turnos)', description: 'Abre e fecha o recebimento automático de pedidos online sem intervenção manual.' },
            { name: 'Horário de Marmitas', description: 'Controla em que faixa horária o serviço de marmitas fica disponível.' },
          ],
          tip: 'Sempre confira esta aba ao cadastrar um restaurante novo para evitar que ele apareça fechado por padrão.',
        },
      },
      {
        id: 'store-preorder',
        label: 'Encomendas Programadas',
        group: 'store',
        description: 'Habilite modo sob encomenda com dia fixo, horário de entrega e corte da loja selecionada.',
        usageFooter: {
          summary:
            'Configura restaurantes que trabalham por reserva antecipada informando dia de entrega e horário limite de pedido.',
          steps: [
            'Ative Modo Encomenda Programada para a loja selecionada.',
            'Informe Dia da Entrega, Horário de Entrega e Informações de Corte.',
            'Salve as alterações para exibir o agendamento no cardápio da loja.',
          ],
          settingsDetails: [
            { name: 'Dia e Janela de Entrega', description: 'Mostra ao cliente quando o lote semanal será entregue ou retirado.' },
            { name: 'Informações de Corte', description: 'Define o prazo limite para aceitação de novas encomendas.' },
          ],
          tip: 'Excelente recurso para lojas que operam exclusivamente por encomenda em dias específicos da semana.',
        },
      },
      {
        id: 'store-payments',
        label: 'Pagamentos & Pix',
        group: 'store',
        description: 'Mercado Pago (Pix e Cartão Online), Asaas e chave Pix manual da loja selecionada.',
        usageFooter: {
          summary:
            'Gerencia as chaves financeiras individuais que conectam os pagamentos do aplicativo direto na conta do lojista.',
          steps: [
            'Escolha Mercado Pago ou Asaas e preencha o Access Token ou API Key de produção da loja.',
            'Ative Cartão Online (Checkout Pro) se o lojista usar Mercado Pago para crédito/débito online.',
            'Informe a Chave Pix Manual de exibição e salve as alterações.',
          ],
          settingsDetails: [
            { name: 'Gateway Ativo e Credenciais', description: 'Gera Pix automático com confirmação em tempo real na tela de pedidos do lojista.' },
            { name: 'Cartão Online (Checkout Pro)', description: 'Permite pagamento com cartão dentro do ambiente oficial do Mercado Pago.' },
            { name: 'Chave Pix Manual', description: 'Exibida quando há necessidade de conferência manual no atendimento.' },
          ],
          tip: 'Siga o Guia Mercado Pago exibido abaixo do formulário para copiar a URL exata de webhook da loja.',
        },
      },
      {
        id: 'store-appearance',
        label: 'Capa & Aviso da Vitrine',
        group: 'store',
        description: 'Foto de capa do cardápio e banner de Informação Especial da loja selecionada.',
        usageFooter: {
          summary:
            'Atualiza a imagem principal e o recado de destaque exibido aos clientes no topo da loja selecionada.',
          steps: [
            'Envie uma imagem de capa horizontal (1200x600px recomendado) para personalizar o cabeçalho da loja.',
            'Escreva ou limpe o texto da Informação Especial exibida abaixo do nome do restaurante.',
            'Clique em Salvar Configurações da Loja para aplicar imediatamente.',
          ],
          settingsDetails: [
            { name: 'Capa do Cardápio', description: 'Banner otimizado automaticamente no upload para carregamento leve em redes móveis.' },
            { name: 'Informação Especial', description: 'Aviso de texto visível no topo do cardápio digital; deixe vazio para ocultar.' },
          ],
          tip: 'Capas bem iluminadas aumentam consideravelmente a taxa de cliques na vitrine da cidade.',
        },
      },
      {
        id: 'store-featured-promo',
        label: 'Promoções em Destaque',
        group: 'store',
        description: 'Crie ofertas especiais e combos com preço fixo exibidos em destaque para a loja selecionada.',
        usageFooter: {
          summary:
            'Gerencia as campanhas de destaque interno no cardápio do restaurante selecionado no topo.',
          steps: [
            'Escolha a loja e crie uma promoção definindo título, preço fixo promocional e imagem.',
            'Configure os dias da semana em que a oferta fica disponível.',
            'Ative frete grátis exclusivo da promoção se desejar destacar a campanha.',
          ],
          settingsDetails: [
            { name: 'Agenda por Dia da Semana', description: 'Ativa automaticamente a oferta apenas nos dias selecionados.' },
            { name: 'Preço De / Por', description: 'Compara o preço original com o preço promocional para evidenciar economia ao cliente.' },
          ],
          tip: 'Use promoções programadas para impulsionar lojas parceiras em dias específicos da semana.',
        },
      },
      {
        id: 'store-kilo',
        label: 'Comida por Kilo',
        group: 'store',
        description: 'Ative venda por peso na balança e configure o valor por quilo da loja selecionada.',
        usageFooter: {
          summary:
            'Configura restaurantes que vendem buffet/refeição por peso no balcão e mesas calculando automaticamente pelo valor do quilo.',
          steps: [
            'Selecione a loja e ative Ativar Venda por Peso.',
            'Digite o Valor do Quilo (R$) praticado pelo estabelecimento.',
            'Salve as configurações da loja para liberar o lançamento por peso.',
          ],
          settingsDetails: [
            { name: 'Ativar Venda por Peso', description: 'Libera a modalidade por peso nos lançamentos operacionais da loja.' },
            { name: 'Valor do Quilo (R$)', description: 'Multiplicador usado sobre o peso informado em cada prato.' },
          ],
          tip: 'Mantenha o valor atualizado junto ao lojista sempre que houver reajuste de tabela.',
        },
      },
      {
        id: 'store-loyalty',
        label: 'Clube de Fidelidade',
        group: 'store',
        description: 'Configure acúmulo de pontos por real gasto e regras de recompensa da loja selecionada.',
        usageFooter: {
          summary:
            'Habilita e personaliza o programa de pontuação para recompensar clientes fiéis da loja selecionada.',
          steps: [
            'Ative o Clube de Pontos e informe quantos pontos o cliente ganha por R$ 1,00 gasto.',
            'Defina a pontuação mínima de resgate e o tipo de benefício (Desconto Fixo, % ou Prêmio Físico).',
            'Valide o quadro Resumo e salve as alterações.',
          ],
          settingsDetails: [
            { name: 'Taxa de Pontuação e Meta', description: 'Equilibra o quanto o cliente precisa gastar para ganhar o benefício.' },
            { name: 'Formato da Recompensa', description: 'Permite oferecer desconto em reais, percentual na conta ou produto gratuito.' },
          ],
          tip: 'Comece com uma meta acessível (ex: 100 pontos = R$ 10 de desconto) para incentivar a primeira troca.',
        },
      },
      {
        id: 'store-mensalistas',
        label: 'Mensalistas',
        group: 'store',
        description: 'Ative o módulo de mensalistas e gerencie os clientes mensais da loja selecionada.',
        usageFooter: {
          summary:
            'Permite habilitar a função de mensalistas para qualquer restaurante parceiro e administrar sua carteira de clientes mensais.',
          steps: [
            'Escolha a loja no seletor superior e ative Ativar Mensalistas na Loja.',
            'Salve as configurações da loja para liberar essa forma de fechamento no painel do lojista.',
            'Cadastre e gerencie os assinantes e recebimentos mensais na lista abaixo.',
          ],
          settingsDetails: [
            { name: 'Ativar Mensalistas na Loja', description: 'Exibe o módulo e a forma de pagamento Mensalista na operação do restaurante.' },
            { name: 'Lista de Mensalistas da Loja', description: 'Cadastro com valor combinado, telefone, histórico e baixa de pagamento.' },
          ],
          tip: 'Selecione a loja desejada no topo antes de cadastrar um novo mensalista para vinculá-lo corretamente.',
        },
      },
      {
        id: 'store-system',
        label: 'Alertas & Manutenção da Loja',
        group: 'store',
        description: 'Alertas sonoros locais, guia de desempenho Chrome e acesso rápido às impressoras da loja selecionada.',
        usageFooter: {
          summary:
            'Reúne utilitários operacionais do navegador, alertas de pedidos e atalho para as impressoras térmicas da loja selecionada.',
          steps: [
            'Ative e teste a campainha sonora para receber avisos imediatos quando um novo pedido chegar neste terminal.',
            'Consulte as recomendações de economia de memória do Chrome para impedir que o navegador suspenda o painel.',
            'Use o atalho para ir diretamente às configurações de impressoras térmicas da loja.',
          ],
          settingsDetails: [
            { name: 'Campainha Sonora Local', description: 'Testa e ativa alertas sonoros no navegador em uso.' },
            { name: 'Desempenho no Chrome', description: 'Orientações para manter a guia ativa sem interrupções em computadores de caixa e cozinha.' },
          ],
          tip: 'Mantenha o Chrome configurado sem suspensão automática da guia do GuaraFood para garantir alertas sonoros e impressões pontuais.',
        },
      },

      // --- GRUPO 3: PLATAFORMA GUARAFOOD ---
      {
        id: 'categories',
        label: 'Categorias da Vitrine',
        group: 'management',
        description: 'Gerencie as categorias globais de busca exibidas na página inicial do GuaraFood.',
        usageFooter: {
          summary:
            'Define os filtros principais exibidos no marketplace para o usuário navegar por tipo de culinária.',
          steps: [
            'Cadastre categorias globais como Lanches, Pizzarias, Marmitas, Açaí e Bebidas.',
            'Associe ícones visuais limpos para facilitar o reconhecimento no celular.',
            'Mantenha apenas categorias com restaurantes ativos para evitar telas vazias.',
          ],
          settingsDetails: [
            { name: 'Nome e Ícone da Categoria', description: 'Identificação visual exibida na barra horizontal de descoberta de lojas.' },
          ],
          tip: 'Nomes curtos e objetivos garantem melhor encaixe na tela de smartphones.',
        },
      },
      {
        id: 'marketing',
        label: 'Marketing',
        group: 'management',
        description: 'Configure campanhas, notificações e ações promocionais globais da plataforma.',
        usageFooter: {
          summary:
            'Central de ações de divulgação e engajamento para impulsionar pedidos em datas comemorativas ou campanhas da cidade.',
          steps: [
            'Crie campanhas temáticas destacando oportunidades para os clientes do aplicativo.',
            'Direcione comunicações para estimular recompra em horários estratégicos.',
            'Acompanhe o impacto das ações pela aba Relatório Vendas.',
          ],
          settingsDetails: [
            { name: 'Campanhas Ativas', description: 'Gerencia peças e ações de marketing voltadas à base de usuários da plataforma.' },
          ],
          tip: 'Alinhe as campanhas da plataforma com combos especiais criados nos cardápios das lojas parceiras.',
        },
      },
      {
        id: 'ads',
        label: 'Propagandas & Banners',
        group: 'management',
        description: 'Gerencie banners publicitários e espaços patrocinados exibidos aos usuários.',
        usageFooter: {
          summary:
            'Administra os espaços de destaque publicitário e banners rotativos exibidos na vitrine principal do GuaraFood.',
          steps: [
            'Cadastre a imagem do anúncio em boa resolução e dê um título identificador.',
            'Defina o destino ou loja vinculada ao clique do banner.',
            'Ative ou pause anúncios conforme o período contratado.',
          ],
          settingsDetails: [
            { name: 'Banner e Link de Destino', description: 'Imagem exibida no carrossel e ação executada quando o cliente toca no anúncio.' },
            { name: 'Status Ativo', description: 'Permite pausar uma campanha instantaneamente sem perder o cadastro.' },
          ],
          tip: 'Prefira imagens horizontais leves para abrir instantaneamente em conexões 4G.',
        },
      },
      {
        id: 'users',
        label: 'Equipe & Usuários',
        group: 'management',
        description: 'Gerencie contas de administradores, lojistas, operadores e permissões financeiras.',
        usageFooter: {
          summary:
            'Controla os logins de acesso à plataforma e define quais usuários têm permissão para visualizar dados financeiros.',
          steps: [
            'Crie usuários informando e-mail, senha, papel na plataforma e restaurante vinculado quando aplicável.',
            'Configure a flag de acesso financeiro para proteger relatórios de faturamento global.',
            'Revogue ou atualize acessos imediatamente quando houver desligamento ou troca de equipe.',
          ],
          settingsDetails: [
            { name: 'Papel / Permissão', description: 'Define se o acesso é Master Admin, Administrador da Loja, Gerente, Operacional ou Contador.' },
            { name: 'Bloqueio Financeiro', description: 'Quando desativado o financeiro, o usuário opera cadastros e pedidos sem ver valores totais de faturamento.' },
          ],
          tip: 'Para operadores de suporte cadastral, mantenha o acesso financeiro desabilitado.',
        },
      },
      {
        id: 'pwa-system',
        label: 'Sistema & Ícones PWA',
        group: 'management',
        description: 'Gere ícones oficiais (192px e 512px) para instalação do aplicativo PWA em Android e iOS.',
        usageFooter: {
          summary:
            'Utilitário técnico do administrador do site para exportar os ícones PNG padrão exigidos para instalação como aplicativo no celular e computador.',
          steps: [
            'Certifique-se de que o ícone base vetorizado na raiz do projeto está atualizado.',
            'Clique em Gerar e Baixar Ícones (PNG) para gerar os arquivos 192px e 512px.',
            'Substitua os arquivos na pasta pública se fizer atualização de marca.',
          ],
          settingsDetails: [
            { name: 'Exportação 192px e 512px', description: 'Tamanhos obrigatórios no Web App Manifest para instalação limpa no Android e iOS.' },
          ],
          tip: 'Sempre valide a instalação na tela inicial em um celular após trocar os ícones.',
        },
      },

      // --- GRUPO 4: SUPORTE ---
      {
        id: 'help',
        label: 'Central de Ajuda & Guia',
        group: 'support',
        description: 'Super manual completo com busca por tema e instruções detalhadas de todos os módulos do GuaraFood.',
        usageFooter: {
          summary:
            'Manual definitivo unificado para orientar lojistas e operadores na implantação completa e operação diária de cada módulo do GuaraFood.',
          steps: [
            'Use a busca por palavras-chave ou filtre pela categoria desejada.',
            'Consulte os 13 capítulos detalhados ou ative o modo "Ler Tudo na Tela".',
            'Copie comandos de impressão e roteiros de ativação NFC-e diretamente da tela.',
          ],
          settingsDetails: [
            { name: 'Manual Unificado', description: 'Reúne em um só lugar a antiga Central de Ajuda e o Guia Mestre completo da plataforma.' },
          ],
          tip: 'Recomendado como material padrão durante a entrega do sistema e treinamento de novos restaurantes.',
        },
      },
    ],
    []
  );

  const needsRestaurantSelector =
    settingsTab === 'printers' ||
    settingsTab === 'fiscal-accountant' ||
    settingsTab === 'menu' ||
    settingsTab.startsWith('store-');

  const renderRestaurantSelectorExtra = () => {
    if (!needsRestaurantSelector) return null;
    return (
      <div className="flex items-center gap-2">
        <label htmlFor="admin-config-restaurant-select" className="text-xs font-medium text-slate-500 whitespace-nowrap">
          Loja:
        </label>
        <select
          id="admin-config-restaurant-select"
          value={selectedRestaurant?.id ?? ''}
          onChange={(e) => setSelectedConfigRestaurantId(Number(e.target.value))}
          disabled={isLoadingRestaurants || restaurants.length === 0}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500 max-w-[240px]"
        >
          {restaurants.length === 0 ? (
            <option value="">Carregando lojas...</option>
          ) : (
            restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))
          )}
        </select>
      </div>
    );
  };

  const renderSystemPwaSettings = () => (
    <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6">
      <h3 className="text-base font-semibold text-slate-900 mb-2">Ícones do Aplicativo (PWA)</h3>
      <p className="text-sm text-slate-600 mb-5 leading-relaxed">
        Para que o GuaraFood seja instalado corretamente na tela inicial de dispositivos Android e iOS, gere os ícones PNG oficiais nos tamanhos 192px e 512px.
      </p>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50">
        <div className="flex items-center gap-3">
          <img src="/vite.svg" alt="Ícone base do aplicativo" className="w-9 h-9 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Pacote de ícones PNG</p>
            <p className="text-xs text-slate-500 font-dashboard-mono">192x192px · 512x512px</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDownloadIcons}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowDownTrayIcon className="w-4 h-4" />
          <span>Gerar e Baixar Ícones (PNG)</span>
        </button>
      </div>
    </div>
  );

  const renderSettingsContent = () => {
    const storeSection = STORE_TAB_TO_SECTION[settingsTab];
    if (storeSection) {
      if (isLoadingRestaurants && !selectedRestaurant) {
        return (
          <div className="py-12 flex justify-center">
            <Spinner message="Carregando dados da loja..." />
          </div>
        );
      }
      if (!selectedRestaurant) {
        return (
          <div className="p-8 text-center bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
            Selecione ou cadastre um restaurante primeiro para editar suas configurações.
          </div>
        );
      }
      return (
        <RestaurantSettings
          key={`${selectedRestaurant.id}-${storeSection}`}
          restaurantIdOverride={selectedRestaurant.id}
          controlledSection={storeSection}
          onNavigateToPrinters={() => setSettingsTab('printers')}
          onRestaurantUpdated={(updated) => {
            setRestaurants((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
          }}
        />
      );
    }

    switch (settingsTab) {
      case 'printers':
        if (isLoadingRestaurants && !selectedRestaurant) {
          return (
            <div className="py-12 flex justify-center">
              <Spinner message="Carregando restaurantes..." />
            </div>
          );
        }
        if (!selectedRestaurant) {
          return (
            <div className="p-8 text-center bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
              Nenhum restaurante encontrado para configurar impressoras.
            </div>
          );
        }
        return (
          <PrinterManagement
            key={selectedRestaurant.id}
            restaurant={selectedRestaurant}
            onUpdateRestaurant={(updated) => {
              setRestaurants((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
            }}
          />
        );
      case 'fiscal-config':
        return <FiscalConfigModule initialRestaurantId={selectedRestaurant?.id} onOpenGuide={() => setSettingsTab('fiscal-guide')} />;
      case 'fiscal-accountant':
        return (
          <AccountantFiscalView
            restaurant={selectedRestaurant}
            onUpdateRestaurant={(updated) => {
              setRestaurants((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
            }}
          />
        );
      case 'fiscal-chart':
        return (
          <div className="space-y-6">
            <FiscalEmissionChart />
            <FiscalInvoicesStatusList />
          </div>
        );
      case 'fiscal-guide':
        return (
          <FiscalSetupGuide
            onGoToConfig={() => setSettingsTab('fiscal-config')}
            onBack={() => setSettingsTab('fiscal-config')}
          />
        );
      case 'menu':
        if (isLoadingRestaurants && !selectedRestaurant) {
          return (
            <div className="py-12 flex justify-center">
              <Spinner message="Carregando cardápio..." />
            </div>
          );
        }
        if (!selectedRestaurant) {
          return (
            <div className="p-8 text-center bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
              Selecione ou cadastre um restaurante primeiro para gerenciar o cardápio.
            </div>
          );
        }
        return <MenuManagement key={selectedRestaurant.id} restaurantId={selectedRestaurant.id} />;
      case 'categories':
        return <CategoryManagement />;
      case 'marketing':
        return <MarketingManagement />;
      case 'ads':
        return <AdManagement />;
      case 'users':
        return <PlatformUsersManagement />;
      case 'pwa-system':
        return renderSystemPwaSettings();
      case 'help':
        return <HelpCenter embedded onBack={() => setIsSettingsOpen(false)} />;
      default:
        return null;
    }
  };

  const renderMainContent = () => {
    switch (activeTab) {
      case 'restaurants':
        return (
          <RestaurantManagement
            onEditMenu={(restaurant) => handleOpenSettings('menu', restaurant.id)}
            onEditSettings={(restaurant) => handleOpenSettings('store-delivery', restaurant.id)}
            onManagePromotions={(restaurant) => {
              setSelectedPromoRestaurantId(restaurant.id);
              setActiveTab('promotions');
            }}
          />
        );
      case 'promotions':
        return <AdminPromotionsManagement initialRestaurantId={selectedPromoRestaurantId} />;
      case 'sales':
        if (currentUser && currentUser.canAccessFinancial === false) {
          return (
            <div className="p-8 text-center bg-white rounded-xl max-w-md mx-auto my-12 border border-slate-200">
              <h3 className="text-lg font-bold text-slate-900 mb-1.5">Acesso Financeiro Bloqueado</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Seu perfil de usuário não possui permissão para visualizar relatórios de vendas, faturamento e dados financeiros da plataforma GuaraFood.
              </p>
            </div>
          );
        }
        return <AdminSalesReport />;
      case 'customers':
        return <GlobalCustomerList />;
      default:
        return null;
    }
  };

  return (
    <div className="font-dashboard w-full min-h-screen bg-slate-50 flex flex-col">
      <header className="px-4 sm:px-6 py-3 sticky top-0 bg-white z-20 border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto flex justify-between items-center gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="bg-white border border-slate-200 rounded-lg p-2 hover:bg-slate-50 transition-colors shrink-0 cursor-pointer"
              title="Voltar ao início"
            >
              <ArrowLeftIcon className="w-5 h-5 text-slate-700" />
            </button>
            <div className="flex flex-col min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                Administração GuaraFood
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
                <span>Painel Master</span>
                <span aria-hidden="true">·</span>
                <span className="font-dashboard-mono text-slate-400">v{APP_VERSION}</span>
                {currentUser?.canAccessFinancial === false && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-700 font-medium">Operacional (Sem financeiro)</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-1.5 px-3 py-2 text-slate-600 hover:text-rose-600 hover:bg-slate-50 rounded-lg transition-colors font-semibold text-sm shrink-0 whitespace-nowrap cursor-pointer"
            title="Sair"
          >
            <LogoutIcon className="w-5 h-5" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      {!isSettingsOpen && (
        <nav className="bg-white border-b border-slate-200 px-4 sm:px-6 sticky top-[65px] z-10">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4 py-2 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('restaurants')}
                className={`px-4 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'restaurants'
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 font-medium hover:text-slate-900'
                }`}
              >
                Restaurantes
              </button>

              {currentUser?.canAccessFinancial !== false ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('sales')}
                  className={`px-4 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'sales'
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 font-medium hover:text-slate-900'
                  }`}
                >
                  Relatório Vendas
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    addToast({
                      message:
                        'Acesso Financeiro Bloqueado: Seu perfil não possui permissão para relatórios de vendas.',
                      type: 'warning',
                    })
                  }
                  className="px-4 py-2 text-sm rounded-md text-slate-400 cursor-not-allowed whitespace-nowrap shrink-0"
                  title="Acesso Financeiro Bloqueado"
                >
                  Vendas (Bloqueado)
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSelectedPromoRestaurantId(null);
                  setActiveTab('promotions');
                }}
                className={`px-4 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'promotions'
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 font-medium hover:text-slate-900'
                }`}
              >
                Promoções
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('customers')}
                className={`px-4 py-2 text-sm rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'customers'
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 font-medium hover:text-slate-900'
                }`}
              >
                Clientes
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleOpenSettings('printers')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <CogIcon className="w-4 h-4" />
              <span>Configurações</span>
            </button>
          </div>
        </nav>
      )}

      <main className="flex-grow">
        {isSettingsOpen ? (
          <SettingsWorkspaceLayout
            breadcrumbRoot="Administração GuaraFood"
            panelTitle="Configurações"
            backLabel="Voltar ao Painel"
            onBack={() => setIsSettingsOpen(false)}
            items={settingsNavItems}
            activeId={settingsTab}
            onSelect={(id) => setSettingsTab(id as AdminSettingsTab)}
            groupLabels={{
              primary: 'Fiscal, Impressão e Cardápio',
              store: 'Configurações por Loja',
              management: 'Plataforma GuaraFood',
              support: 'Suporte e manuais',
            }}
            headerExtra={renderRestaurantSelectorExtra()}
          >
            {renderSettingsContent()}
          </SettingsWorkspaceLayout>
        ) : (
          <div className="max-w-[1440px] mx-auto p-4 sm:p-6">{renderMainContent()}</div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
