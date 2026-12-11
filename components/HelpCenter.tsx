import React, { useMemo, useState } from 'react';
import { APP_VERSION } from './VersionChecker';
import FiscalSetupGuide from './FiscalSetupGuide';

type HelpCategory =
  | 'Todos'
  | 'Iniciante & Operação'
  | 'Salão & Garçons'
  | 'Cardápio & Entregas'
  | 'Impressão & Sistema'
  | 'Vendas & Clientes'
  | 'Financeiro & Fiscal';

interface HelpSection {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  icon: string;
  category: Exclude<HelpCategory, 'Todos'>;
  badge?: string;
  summary: string;
  keywords: string;
  content: React.ReactNode;
}

const CATEGORIES: HelpCategory[] = [
  'Todos',
  'Iniciante & Operação',
  'Salão & Garçons',
  'Cardápio & Entregas',
  'Impressão & Sistema',
  'Vendas & Clientes',
  'Financeiro & Fiscal',
];

interface HelpCenterProps {
  onBack?: () => void;
  embedded?: boolean;
}

const HelpCenter: React.FC<HelpCenterProps> = ({ onBack, embedded = false }) => {
  const [activeSectionId, setActiveSectionId] = useState<string>('visao-geral');
  const [selectedCategory, setSelectedCategory] = useState<HelpCategory>('Todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewAllMode, setViewAllMode] = useState<boolean>(false);
  const [copiedCommand, setCopiedCommand] = useState<string | null>(null);

  const handleCopyCommand = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCommand(label);
    setTimeout(() => setCopiedCommand(null), 2500);
  };

  const sections: HelpSection[] = useMemo(
    () => [
      {
        id: 'visao-geral',
        number: '01',
        title: 'Visão Geral, Fluxo do Dia & Perfis de Acesso',
        shortTitle: 'Visão Geral & Perfis',
        icon: '🚀',
        category: 'Iniciante & Operação',
        badge: 'Comece Aqui',
        summary:
          'Entenda a estrutura do GuaraFood, como instalar como aplicativo (PWA), o que cada cargo enxerga e por que configurar não interrompe pedidos.',
        keywords:
          'inicio comecar visao geral pwa aplicativo celular navegador configuracoes pedidos segundo plano admin gerente atendente garcom cozinha contador',
        content: (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 p-6 sm:p-7 rounded-2xl text-white shadow-lg">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="bg-white/20 text-white text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-wider">
                  Guia Definitivo GuaraFood • v{APP_VERSION}
                </span>
                <span className="bg-emerald-500/90 text-white text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-wider">
                  Operação 100% em Tempo Real
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black mb-2">
                Tudo o que seu restaurante precisa dominar em um só lugar
              </h3>
              <p className="text-sm text-orange-50 leading-relaxed">
                O GuaraFood une <strong>Vitrine Online (Delivery/Retirada)</strong>,{' '}
                <strong>Salão (Mesas, Comandas e Garçons)</strong>, <strong>Cozinha (KDS)</strong>,{' '}
                <strong>Impressão Térmica Silenciosa</strong>, <strong>Financeiro</strong> e{' '}
                <strong>Emissão de NFC-e (SEFAZ)</strong> no mesmo painel.
              </p>
            </div>

            {/* Regra de Ouro da Operação */}
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
              <span className="text-2xl shrink-0">🛡️</span>
              <div className="text-xs sm:text-sm text-emerald-900 space-y-1">
                <p className="font-black">
                  Posso mexer nas Configurações enquanto o restaurante está aberto?
                </p>
                <p className="text-emerald-800 leading-relaxed">
                  <strong>Sim, com 100% de segurança!</strong> Mesmo enquanto você edita o cardápio, ajusta taxas ou consulta relatórios dentro de <strong>Configurações</strong>, o motor de pedidos continua rodando em segundo plano: novos pedidos continuam sendo recebidos, o alerta sonoro continua tocando e a impressão automática dispara normalmente.
                </p>
              </div>
            </div>

            {/* Estrutura do Sistema */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                1. As 3 Áreas Principais do GuaraFood
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-4 bg-white border border-gray-200 rounded-xl shadow-xs space-y-1.5">
                  <span className="text-2xl block">📱</span>
                  <h5 className="font-black text-gray-900 text-sm">1. Vitrine Pública do Cliente</h5>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Link exclusivo do seu restaurante e QR Code das mesas. O cliente escolhe itens, personaliza sabores/adicionais, aplica cupom, paga via Pix ou escolhe pagamento na entrega e acompanha o status em tempo real.
                  </p>
                </div>
                <div className="p-4 bg-white border border-gray-200 rounded-xl shadow-xs space-y-1.5">
                  <span className="text-2xl block">📦</span>
                  <h5 className="font-black text-gray-900 text-sm">2. Tela Operacional de Pedidos</h5>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Onde o caixa, atendente, cozinha e garçons trabalham durante o expediente: abas rápidas de <em>Pedidos</em>, <em>Mesas</em>, <em>Comandas</em>, <em>Monitor Garçom</em> e atalho rápido de <em>Frete</em> e <em>Link de Divulgação</em>.
                  </p>
                </div>
                <div className="p-4 bg-white border border-gray-200 rounded-xl shadow-xs space-y-1.5">
                  <span className="text-2xl block">⚙️</span>
                  <h5 className="font-black text-gray-900 text-sm">3. Painel de Configurações</h5>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Menu lateral esquerdo com todos os módulos de ajuste da loja: Alertas, Cardápio, Entregas, Horários, Impressoras, Equipe, Promoções, Kilo, Fidelidade, Clientes, Financeiro, Mensalistas e Notas Fiscais.
                  </p>
                </div>
              </div>
            </section>

            {/* Instalação PWA */}
            <section className="space-y-2 p-4 bg-indigo-50 border border-indigo-200 rounded-xl">
              <h4 className="font-black text-indigo-950 text-sm flex items-center gap-2">
                <span>📲</span>
                <span>Como instalar o GuaraFood como Aplicativo (PWA) no PC e Celular</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-indigo-900 pt-1">
                <div className="bg-white/80 p-3 rounded-lg border border-indigo-100">
                  <p className="font-black mb-1">💻 No Windows / Notebook (Chrome ou Edge)</p>
                  <p className="leading-relaxed text-indigo-800">
                    No canto direito da barra de endereço do navegador, clique no ícone de monitor com seta (<strong>"Instalar GuaraFood"</strong>). Ele cria um atalho direto na Área de Trabalho e abre em janela própria, mais leve e sem distrações.
                  </p>
                </div>
                <div className="bg-white/80 p-3 rounded-lg border border-indigo-100">
                  <p className="font-black mb-1">📱 No Celular (Android e iPhone)</p>
                  <p className="leading-relaxed text-indigo-800">
                    No Android (Chrome): toque nos <strong>3 pontinhos &rarr; Instalar aplicativo</strong>. No iPhone (Safari): toque em <strong>Compartilhar &rarr; Adicionar à Tela de Início</strong>. Ideal para garçons e gerentes!
                  </p>
                </div>
              </div>
            </section>
          </div>
        ),
      },
      {
        id: 'pedidos',
        number: '02',
        title: 'Tela de Pedidos (Delivery, Retirada & Cozinha KDS)',
        shortTitle: 'Pedidos & Cozinha (KDS)',
        icon: '📦',
        category: 'Iniciante & Operação',
        badge: 'Operação',
        summary:
          'Aprenda o ciclo completo do pedido na tela operacional: aceitar, enviar à cozinha, despachar motoboy, editar, cancelar e reimprimir.',
        keywords:
          'pedidos delivery retirada balcao kds cozinha aceitar preparo pronto a caminho entregue cancelar editar motivo reimprimir status pix pago',
        content: (
          <div className="space-y-6">
            <p className="text-sm text-gray-600 leading-relaxed">
              A aba <strong>Pedidos</strong> organiza todas as solicitações de Delivery e Retirada no Balcão em fluxo contínuo. Você pode usar apenas a tela digital (KDS na cozinha) ou combinar com impressoras térmicas automáticas.
            </p>

            {/* Ciclo de Status */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                1. Ciclo Visual do Pedido (Passo a Passo)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 bg-blue-50 rounded-xl border border-blue-200 space-y-1">
                  <p className="text-[11px] font-black text-blue-900 uppercase">1. Novo / Pendente</p>
                  <p className="text-xs text-blue-800 leading-relaxed">
                    Acabou de chegar! O card pisca e toca a campainha. Confira itens, pagamento e clique em <strong>Aceitar / Iniciar Preparo</strong>.
                  </p>
                </div>
                <div className="p-4 bg-orange-50 rounded-xl border border-orange-200 space-y-1">
                  <p className="text-[11px] font-black text-orange-900 uppercase">2. Em Preparo (Cozinha)</p>
                  <p className="text-xs text-orange-800 leading-relaxed">
                    A cozinha está produzindo. Se a impressora automática estiver ligada, a comanda já saiu no papel da cozinha ao aceitar.
                  </p>
                </div>
                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 space-y-1">
                  <p className="text-[11px] font-black text-emerald-900 uppercase">3. Pronto / A Caminho</p>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    Para Delivery, selecione o <strong>Entregador</strong> e despache para o trajeto (contabiliza a taxa do motoboy no Financeiro). Para Balcão, avisa que pode retirar.
                  </p>
                </div>
                <div className="p-4 bg-purple-50 rounded-xl border border-purple-200 space-y-1">
                  <p className="text-[11px] font-black text-purple-900 uppercase">4. Finalizado / Entregue</p>
                  <p className="text-xs text-purple-800 leading-relaxed">
                    O pedido vai para o histórico e entra no faturamento líquido do Financeiro e na fila de emissão de NFC-e.
                  </p>
                </div>
              </div>
            </section>

            {/* Ações Importantes nos Cards */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                2. Ações Úteis Dentro de Cada Pedido
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                  <p className="font-black text-gray-900 text-sm">💳 Conferência de Pagamento (Pix Online vs Entrega)</p>
                  <p className="text-gray-600 leading-relaxed">
                    Pedidos pagos via <strong>Pix Automático (Mercado Pago/Asaas)</strong> exibem selo verde de <strong>PAGO</strong> automaticamente após o webhook confirmar. Pedidos para pagar na entrega mostram o meio escolhido (Cartão, Dinheiro + Troco para quanto).
                  </p>
                </div>
                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                  <p className="font-black text-gray-900 text-sm">🖨️ Reimpressão e Ações de Balcão</p>
                  <p className="text-gray-600 leading-relaxed">
                    Precisou de uma 2ª via para o motoboy ou para a cozinha? Clique no botão de <strong>Imprimir</strong> dentro do pedido a qualquer instante. Você também pode lançar um <strong>Novo Pedido Manual (Balcão/Telefone)</strong> direto no botão do topo da tela.
                  </p>
                </div>
                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                  <p className="font-black text-gray-900 text-sm">✏️ Edição e Cancelamento Seguro</p>
                  <p className="text-gray-600 leading-relaxed">
                    Caso o cliente ligue pedindo troca ou desistência, utilize os botões de editar ou cancelar no pedido. Pedidos cancelados saem do cálculo de faturamento líquido no Financeiro para não distorcer seu caixa.
                  </p>
                </div>
                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                  <p className="font-black text-gray-900 text-sm">🏷️ Etiqueta de Encomenda Programada</p>
                  <p className="text-gray-600 leading-relaxed">
                    Se o pedido for uma encomenda agendada para data/horário futuro, ele mostra data e hora programadas destacadas no card e no topo do cupom impresso para evitar confusão na linha de preparo.
                  </p>
                </div>
              </div>
            </section>
          </div>
        ),
      },
      {
        id: 'garcons-salao',
        number: '03',
        title: 'Garçons, Mesas, Comandas Individuais & QR Code',
        shortTitle: 'Mesas, Comandas & Garçons',
        icon: '🪑',
        category: 'Salão & Garçons',
        badge: 'Completo',
        summary:
          'Domine todo o salão: mapa de mesas colorido, múltiplas comandas, envio diferencial à cozinha, divisão de conta, troco e QR Code na mesa.',
        keywords:
          'mesas comandas garcom salao celular abrir mesa multiplas comandas enviar cozinha sem duplicar pre-conta dividir pagamento parcial troco mensalista qr code autoatendimento monitor',
        content: (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 p-5 sm:p-6 rounded-2xl text-white shadow-md">
              <h3 className="text-lg sm:text-xl font-black mb-1.5">
                📱 Módulo Salão & Comandas na Palma da Mão
              </h3>
              <p className="text-xs sm:text-sm text-orange-50 leading-relaxed">
                O sistema de salão foi desenhado para <strong>smartphones de garçons, tablets e computadores de caixa</strong>. Garçons abrem mesas/comandas com login individual, disparam pedidos apenas novos para a cozinha sem duplicidade e solicitam fechamento no caixa em segundos.
              </p>
            </div>

            {/* 1. Login do Garçom */}
            <section className="space-y-2.5">
              <h4 className="font-black text-gray-900 text-base">
                1. Acesso no Celular do Garçom e Monitor de Garçons
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1">
                  <p className="font-black text-gray-900 text-sm">🔐 Login Individual (Sem PIN)</p>
                  <p className="text-gray-600 leading-relaxed">
                    Cada garçom entra no celular usando seu próprio <strong>e-mail e senha de 6 dígitos</strong> cadastrados em <em>Configurações &rarr; Equipe &amp; Acessos</em>. Não há mais códigos numéricos/PIN extras no meio da tela.
                  </p>
                </div>
                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1">
                  <p className="font-black text-gray-900 text-sm">👀 Aba Monitor Garçom</p>
                  <p className="text-gray-600 leading-relaxed">
                    A aba operacional <strong>Monitor</strong> mostra rapidamente quais pedidos de mesa estão prontos na cozinha para serem servidos ou se algum cliente da mesa acionou/pediu conta.
                  </p>
                </div>
              </div>
            </section>

            {/* 2. Mapa de Mesas */}
            <section className="space-y-2.5">
              <h4 className="font-black text-gray-900 text-base">
                2. Mapa Visual de Mesas por Cores
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 bg-emerald-50 border-2 border-emerald-200 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                    <span className="font-black text-xs text-emerald-900 uppercase">Verde — Livre</span>
                  </div>
                  <p className="text-xs text-emerald-800">
                    Mesa desocupada. Clique uma vez para abrir e identificar cliente ou pessoas.
                  </p>
                </div>
                <div className="p-3.5 bg-orange-50 border-2 border-orange-200 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-3 h-3 rounded-full bg-orange-500"></span>
                    <span className="font-black text-xs text-orange-900 uppercase">Laranja — Ocupada</span>
                  </div>
                  <p className="text-xs text-orange-800">
                    Comanda em andamento. Exibe valor acumulado em tempo real e tempo de abertura.
                  </p>
                </div>
                <div className="p-3.5 bg-blue-50 border-2 border-blue-200 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                    <span className="font-black text-xs text-blue-900 uppercase">Azul — Conta Pedida</span>
                  </div>
                  <p className="text-xs text-blue-800">
                    Cliente pediu conferência/pré-conta. Aguardando recebimento no caixa para liberar.
                  </p>
                </div>
              </div>
            </section>

            {/* 3. Mesas vs Comandas Individuais */}
            <section className="space-y-2.5">
              <h4 className="font-black text-gray-900 text-base">
                3. Múltiplas Comandas na Mesma Mesa &amp; Comandas Numeradas
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5">
                  <p className="font-black text-gray-900 text-sm">🔀 Múltiplas Comandas por Mesa</p>
                  <p className="text-gray-600 leading-relaxed">
                    Em grupos grandes na mesma mesa, você pode abrir várias subcomandas independentes (ex: <em>Mesa 04 - Lucas</em> e <em>Mesa 04 - Juliana</em>). Cada pessoa paga exatamente o que consumiu.
                  </p>
                </div>
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5">
                  <p className="font-black text-gray-900 text-sm">🎫 Aba Comandas (Comandas Individuais / Cartão)</p>
                  <p className="text-gray-600 leading-relaxed">
                    Ideal para bares, casas de açaí, padarias e self-services por cartão/pulseira numerada (Comanda 01, 02, 03...). O cliente consome circulando pelo salão e acerta no caixa pelo número ou nome na comanda.
                  </p>
                </div>
              </div>
            </section>

            {/* 4. Envio Diferencial */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-1.5">
              <h4 className="font-black text-amber-950 text-sm flex items-center gap-2">
                <span>👨‍🍳</span>
                <span>Envio Inteligente para Cozinha e Bar (Zero Duplicidade)</span>
              </h4>
              <p className="text-xs text-amber-900 leading-relaxed">
                Quando o cliente pede uma segunda ou terceira rodada na mesma mesa e o garçom clica em <strong>"Enviar para Cozinha"</strong>, o GuaraFood imprime na cozinha <strong>somente os itens novos desta rodada</strong>, nunca repetindo o que já foi enviado anteriormente. Economiza papel e evita pratos feitos duas vezes!
              </p>
            </div>

            {/* 5. Fechamento, Divisão e QR Code */}
            <section className="space-y-2.5">
              <h4 className="font-black text-gray-900 text-base">
                4. Pré-Conta, Divisão de Pagamentos, Mensalistas &amp; QR Code na Mesa
              </h4>
              <div className="space-y-2 text-xs text-gray-700">
                <div className="p-3 bg-white border border-gray-200 rounded-xl">
                  <strong>📄 Pré-Conta com Chave Pix Impressa:</strong> Ao clicar em <em>"Imprimir Conta"</em> / <em>"Pedir Conta"</em>, o caixa imprime o resumo discriminado de todos os itens para conferência do cliente antes de pagar.
                </div>
                <div className="p-3 bg-white border border-gray-200 rounded-xl">
                  <strong>💳 Pagamentos Parciais e Divididos:</strong> Aceite vários pagamentos na mesma conta (ex: R$ 50 Pix + R$ 40 Cartão + R$ 30 Dinheiro). O saldo restante atualiza em tempo real com cálculo automático de troco.
                </div>
                <div className="p-3 bg-white border border-gray-200 rounded-xl">
                  <strong>🤝 Transferir para Mensalista:</strong> Com 1 clique no fechamento, lance o total da mesa/comanda direto na conta de um cliente mensalista cadastrado para acerto quinzenal ou mensal.
                </div>
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-900">
                  <strong>🔒 Trava de Segurança:</strong> O sistema bloqueia o encerramento definitivo caso ainda falte dinheiro para quitar o total da comanda.
                </div>
                <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-purple-950">
                  <strong>📷 Autoatendimento por QR Code na Mesa:</strong> Imprima os QR Codes das mesas em acrílico ou adesivo. Ao escanear, o cardápio abre já vinculado ao número daquela mesa e cai direto na comanda e na cozinha.
                </div>
              </div>
            </section>
          </div>
        ),
      },
      {
        id: 'alertas-sistema',
        number: '04',
        title: 'Alertas Sonoros & Desempenho no Navegador (Alertas & Manutenção)',
        shortTitle: 'Alertas & Manutenção',
        icon: '🔔',
        category: 'Impressão & Sistema',
        badge: 'Importante',
        summary:
          'Configure a campainha sonora do computador de pedidos, autorize som no navegador e evite que o Chrome adormeça a aba em segundo plano.',
        keywords:
          'alertas manutencao loja campainha som notificacao chrome memory saver economia memoria segundo plano atraso pedido nao toca',
        content: (
          <div className="space-y-6">
            <p className="text-sm text-gray-600 leading-relaxed">
              A primeira aba das configurações da loja (<strong>Alertas &amp; Manutenção</strong>) garante que o computador principal do caixa ou da cozinha avise imediatamente sempre que um novo pedido chegar.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl space-y-2">
                <h4 className="font-black text-orange-950 text-sm flex items-center gap-2">
                  <span>🔊</span>
                  <span>Alertas Sonoros (Configuração por Computador)</span>
                </h4>
                <p className="text-orange-900 leading-relaxed">
                  Ligue ou desligue o som de campainha conforme o aparelho. <strong>Dica:</strong> Deixe ligado no computador do Caixa e da Cozinha; celulares de garçons podem ficar silenciosos se preferir.
                </p>
                <p className="text-[11px] text-orange-800 bg-white/80 p-2 rounded border border-orange-200">
                  <strong>Importante:</strong> Navegadores modernos exigem pelo menos <strong>um clique na tela</strong> após abrir o painel pela manhã para liberar o áudio automático.
                </p>
              </div>

              <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-2">
                <h4 className="font-black text-blue-950 text-sm flex items-center gap-2">
                  <span>⚡</span>
                  <span>Manter Guia Sempre Ativa (Chrome Memory Saver)</span>
                </h4>
                <p className="text-blue-900 leading-relaxed">
                  O Google Chrome possui um recurso chamado <em>Economia de Memória</em> que "hiberna" abas abertas se você estiver usando outro programa. Se a aba dormir, o som e a impressão automática podem atrasar alguns segundos.
                </p>
                <div className="text-[11px] text-blue-900 bg-white p-2.5 rounded border border-blue-200 space-y-1">
                  <p className="font-black">Como evitar que a aba durma no Chrome:</p>
                  <p>1. Abra as configurações do Chrome &rarr; <strong>Desempenho</strong>.</p>
                  <p>2. Em <em>"Sempre manter estes sites ativos"</em>, clique em <strong>Adicionar</strong> e coloque o endereço do GuaraFood.</p>
                </div>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'cardapio',
        number: '05',
        title: 'Cardápio, Categorias, Adicionais, Combos & Cupons',
        shortTitle: 'Cardápio & Complementos',
        icon: '🍕',
        category: 'Cardápio & Entregas',
        summary:
          'Monte categorias ordenáveis, horários por categoria, pizzas meio-a-meio, complementos com preço mínimo/máximo, pausa instantânea, combos e cupons.',
        keywords:
          'cardapio menu categorias produtos fotos pausar esgotado pizza tamanhos sabores meio a meio adicionais complementos marmitex acai combos cupons desconto',
        content: (
          <div className="space-y-6">
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 leading-relaxed">
              <strong>📌 Onde fica a taxa de entrega?</strong> Para evitar confusão, toda configuração de <strong>taxa de frete e pausa de entregas</strong> foi centralizada exclusivamente na aba <strong>Entregas &amp; Frete</strong> (e no atalho rápido <em>Frete</em> do topo operacional). A aba Cardápio cuida 100% dos seus produtos, categorias, combos e cupons.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <h4 className="font-black text-gray-900 text-sm">📂 1. Categorias, Ordem &amp; Horário por Categoria</h4>
                <p className="text-gray-600 leading-relaxed">
                  Crie seções (Lanches, Pizzas, Bebidas, Porções) e defina a ordem em que aparecem para o cliente. Você também pode restringir horários específicos por categoria (ex: categoria <em>Prato Feito / Marmita</em> só aparece das 10h às 15h).
                </p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <h4 className="font-black text-gray-900 text-sm">⏸️ 2. Pausar Produto Esgotado em 1 Clique</h4>
                <p className="text-gray-600 leading-relaxed">
                  Acabou a batata ou determinado sabor de refrigerante? Desative a disponibilidade no cardápio e o item desaparece imediatamente da vitrine do cliente sem perder fotos nem configurações.
                </p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <h4 className="font-black text-gray-900 text-sm">🍕 3. Pizzas (Tamanhos &amp; Meio a Meio)</h4>
                <p className="text-gray-600 leading-relaxed">
                  Cadastre tamanhos (Brotinho, Média, Grande, Família) e habilite sabores divididos (2 ou mais sabores), escolhendo bordas recheadas e adicionais com preço automático.
                </p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <h4 className="font-black text-gray-900 text-sm">🥗 4. Complementos (Marmitex, Açaí e Lanches)</h4>
                <p className="text-gray-600 leading-relaxed">
                  Crie grupos de complementos obrigatórios ou opcionais definindo quantidade mínima e máxima (ex: <em>Escolha até 3 acompanhamentos grátis</em> e cobre adicional apenas se passar do limite).
                </p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <h4 className="font-black text-gray-900 text-sm">🎁 5. Combos Promocionais</h4>
                <p className="text-gray-600 leading-relaxed">
                  Monte combos fechados (ex: <em>2 X-Bacon + Refrigerante 2L</em>) com preço especial para aumentar o ticket médio do pedido.
                </p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <h4 className="font-black text-gray-900 text-sm">🎟️ 6. Cupons de Desconto</h4>
                <p className="text-gray-600 leading-relaxed">
                  Crie cupons em porcentagem (%) ou valor fixo (R$), com pedido mínimo opcional e validade, para divulgar no WhatsApp e Instagram (ex: <code>BEMVINDO10</code>).
                </p>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'entregas-horarios',
        number: '06',
        title: 'Entregas & Frete, Cidade e Horários & Marmitas',
        shortTitle: 'Entregas, Frete & Horários',
        icon: '🛵',
        category: 'Cardápio & Entregas',
        summary:
          'Ajuste taxa fixa de entrega, pause delivery mantendo retirada no balcão, defina sua cidade na vitrine GPS e configure 1º e 2º turnos por dia da semana.',
        keywords:
          'entrega frete taxa fixa gratis pausar entregas retirada balcao cidade gps horario funcionamento dois turnos marmitas almoco fechado aberto',
        content: (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-2">
                <h4 className="font-black text-gray-900 text-sm flex items-center gap-2">
                  <span>🛵</span>
                  <span>Aba Entregas &amp; Frete</span>
                </h4>
                <ul className="list-disc list-inside text-gray-600 space-y-1.5">
                  <li>
                    <strong>Taxa Fixa de Entrega:</strong> Defina o valor cobrado nas entregas (ou use os botões rápidos de <em>Grátis / R$ 3 / R$ 5 / R$ 7 / R$ 10</em>). Também há um botão rápido <strong>Frete</strong> direto no topo da tela de Pedidos para alterações imediatas em dias de chuva.
                  </li>
                  <li>
                    <strong>Pausar Entregas (Só Retirada):</strong> Faltou motoboy em horário de pico? Desligue entregas temporariamente mantendo a loja aberta apenas para retirada no balcão.
                  </li>
                  <li>
                    <strong>Cidade de Atendimento:</strong> Selecione a cidade correta para seu restaurante aparecer nas buscas e no filtro por localização da vitrine GuaraFood.
                  </li>
                </ul>
              </div>

              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-2">
                <h4 className="font-black text-gray-900 text-sm flex items-center gap-2">
                  <span>⏰</span>
                  <span>Aba Horários &amp; Marmitas</span>
                </h4>
                <ul className="list-disc list-inside text-gray-600 space-y-1.5">
                  <li>
                    <strong>Abertura Automática e Dois Turnos:</strong> Configure para cada dia da semana (Segunda a Domingo) o <strong>1º Turno</strong> (ex: Almoço 11:00–14:30) e o <strong>2º Turno</strong> (ex: Jantar 18:30–23:30). Fora do horário o cardápio muda para <em>Fechado</em> automaticamente.
                  </li>
                  <li>
                    <strong>Botão Abrir / Fechar Agora:</strong> Precisa fechar mais cedo por emergência ou abrir fora de hora? Use o controle manual no topo da tela operacional.
                  </li>
                  <li>
                    <strong>Horário de Marmitas:</strong> Defina o intervalo exclusivo para exibição das opções de almoço/marmitex para o cliente não pedir marmita durante a madrugada.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'impressoras',
        number: '07',
        title: 'Impressoras Térmicas & Impressão Automática (--kiosk-printing)',
        shortTitle: 'Impressoras & Auto-Print',
        icon: '🖨️',
        category: 'Impressão & Sistema',
        badge: 'Essencial',
        summary:
          'Passo a passo completo para imprimir sem abrir pop-up usando Chrome --kiosk-printing, bobinas 58mm/80mm, roteamento Balcão vs Cozinha e Bluetooth RawBT.',
        keywords:
          'impressora termica impressao automatica kiosk-printing kiosk chrome 58mm 80mm cozinha bar balcao caixa garcom celular rawbt bluetooth margem cabecalho',
        content: (
          <div className="space-y-6">
            {/* Destaque Inicial */}
            <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-5 sm:p-6 rounded-2xl text-white shadow-lg">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-2xl">⚡</span>
                <h3 className="text-lg sm:text-xl font-black tracking-tight">
                  Impressão Silenciosa e Instantânea via Chrome Kiosk-Printing
                </h3>
              </div>
              <p className="text-gray-300 text-xs sm:text-sm leading-relaxed">
                O GuaraFood usa o recurso nativo <strong>Kiosk Printing do Google Chrome</strong>: você <strong>NÃO precisa instalar programas pesados (como QZ Tray)</strong>. Com o parâmetro{' '}
                <code className="bg-orange-600/40 text-orange-200 px-1.5 py-0.5 rounded font-mono">
                  --kiosk-printing
                </code>{' '}
                no atalho do Chrome, os pedidos saem direto na impressora padrão em milissegundos, sem janela de confirmação!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 bg-orange-50 border border-orange-200 rounded-xl">
                <p className="font-black text-xs text-orange-900 uppercase mb-1">🚀 100% Automático</p>
                <p className="text-xs text-orange-800">Novos pedidos saem sozinhos na impressora assim que chegam.</p>
              </div>
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl">
                <p className="font-black text-xs text-emerald-900 uppercase mb-1">🔇 Zero Pop-ups</p>
                <p className="text-xs text-emerald-800">Sem caixas do Windows perguntando em qual impressora imprimir.</p>
              </div>
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl">
                <p className="font-black text-xs text-blue-900 uppercase mb-1">📶 Centralizado</p>
                <p className="text-xs text-blue-800">Garçons lançam no celular e o computador do caixa/cozinha imprime na hora.</p>
              </div>
            </div>

            {/* Passo a Passo Windows + Chrome */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                Guia Passo a Passo no Computador do Caixa ou Cozinha
              </h4>

              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5 text-xs">
                <p className="font-black text-gray-900 text-sm">
                  Passo 1 — Definir a Impressora Térmica como Padrão no Windows
                </p>
                <p className="text-gray-600 leading-relaxed">
                  Conecte sua impressora (USB ou Rede). Abra{' '}
                  <strong>Menu Iniciar &rarr; Configurações &rarr; Dispositivos &rarr; Impressoras e Scanners</strong>, clique na sua impressora térmica e selecione{' '}
                  <strong>"Definir como Padrão"</strong> (desative a opção do Windows "Deixar o Windows gerenciar minha impressora padrão", se marcada).
                </p>
              </div>

              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5 text-xs">
                <p className="font-black text-gray-900 text-sm">
                  Passo 2 — Adicionar --kiosk-printing no Atalho do Google Chrome
                </p>
                <p className="text-gray-600 leading-relaxed">
                  Na Área de Trabalho: clique com o <strong>botão direito</strong> no ícone do Google Chrome &rarr; <strong>Propriedades</strong> &rarr; aba <strong>Atalho</strong> &rarr; campo <strong>Destino</strong>. Após as aspas finais (<code className="bg-gray-200 px-1 rounded">...chrome.exe"</code>), dê <strong>um espaço</strong> e cole:
                </p>

                <div className="bg-gray-900 text-orange-400 p-3 rounded-xl font-mono text-xs flex items-center justify-between gap-2">
                  <span>--kiosk-printing</span>
                  <button
                    type="button"
                    onClick={() => handleCopyCommand('--kiosk-printing', 'flag')}
                    className="bg-orange-600 hover:bg-orange-500 text-white px-3 py-1 rounded text-[11px] font-sans font-bold transition-colors shrink-0 cursor-pointer"
                  >
                    {copiedCommand === 'flag' ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>

                <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-blue-950">
                  <p className="font-bold mb-1">📌 Como deve ficar o campo Destino:</p>
                  <code className="block bg-white p-2 rounded border border-blue-200 font-mono text-[11px] text-gray-800 break-all">
                    "C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk-printing
                  </code>
                </div>

                <p className="text-gray-600">
                  Clique em <strong>Aplicar &rarr; OK</strong>. <strong>MUITO IMPORTANTE:</strong> Feche todas as janelas do Chrome (inclusive o ícone perto do relógio) e abra novamente por esse atalho.
                </p>
              </div>

              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5 text-xs">
                <p className="font-black text-gray-900 text-sm">
                  Passo 3 — Ajustar Margens e Remover Cabeçalho/Rodapé (só 1 vez)
                </p>
                <p className="text-gray-600 leading-relaxed">
                  Antes de ativar o atalho ou no primeiro teste sem o parâmetro: na tela de impressão do Chrome, abra <strong>Mais Definições</strong>, coloque <strong>Margens: Nenhuma</strong> (ou Mínima) e <strong>desmarque "Cabeçalhos e rodapés"</strong> para não imprimir URL e data nas pontas da bobina.
                </p>
              </div>

              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5 text-xs">
                <p className="font-black text-gray-900 text-sm">
                  Passo 4 — Configurar na Aba "Impressora" do GuaraFood
                </p>
                <p className="text-gray-600 leading-relaxed">
                  Abra <strong>Configurações &rarr; Impressora</strong>: cadastre sua impressora escolhendo a largura da bobina (<strong>80mm</strong> para padrão de balcão ou <strong>58mm</strong> para mini-térmica), marque a função deste computador (<strong>Estação de Impressão Automática</strong>) e clique em <strong>Imprimir Cupom de Teste</strong>.
                </p>
              </div>
            </section>

            {/* Múltiplas Impressoras e Celulares */}
            <section className="p-4 sm:p-5 bg-orange-50/70 border border-orange-200 rounded-2xl space-y-3">
              <h4 className="font-black text-gray-900 text-sm sm:text-base">
                🔀 Roteamento por Setor: Cozinha/Bar vs Balcão/Caixa &amp; Celulares de Garçons
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 bg-white rounded-xl border border-orange-200 space-y-1">
                  <p className="font-black text-gray-900">🍳 Computador da Cozinha / Bar</p>
                  <p className="text-gray-600 leading-relaxed">
                    Em <strong>Impressora</strong>, cadastre o perfil <strong>Cozinha / Bar</strong> e vincule somente as categorias desejadas (ex: <em>Pratos e Lanches</em> vão para a Cozinha; <em>Drinks</em> vão para o Bar).
                  </p>
                </div>
                <div className="p-3.5 bg-white rounded-xl border border-orange-200 space-y-1">
                  <p className="font-black text-gray-900">🛎️ Computador do Balcão / Caixa</p>
                  <p className="text-gray-600 leading-relaxed">
                    Recebe pedidos completos de Delivery/Retirada, fechamentos e pré-contas das mesas solicitadas pelos garçons.
                  </p>
                </div>
              </div>
              <p className="text-xs text-gray-700 leading-relaxed bg-white p-3 rounded-xl border border-blue-200">
                <strong>📱 Celulares dos Garçons:</strong> Garçons NÃO ligam o modo estação de impressão no celular. Quando clicam em <em>Enviar Cozinha</em> ou <em>Pedir Conta</em>, o computador do Caixa/Cozinha imprime automaticamente! (Opcional: se usar mini-impressora Bluetooth presa ao cinto em Android, use o app <em>RawBT Print Service</em>.)
              </p>
            </section>

            {/* Modo Totem Tela Cheia */}
            <div className="p-4 bg-gray-900 text-white rounded-2xl space-y-2">
              <p className="font-bold text-sm text-orange-400">
                💡 Modo Quiosque em Tela Cheia (Caixa Dedicado)
              </p>
              <p className="text-xs text-gray-300 leading-relaxed">
                Para abrir em tela cheia sem barra de endereço, adicione também{' '}
                <code className="font-mono text-orange-300">--kiosk</code> (para sair depois use <strong>Alt + F4</strong>):
              </p>
              <div className="bg-black/50 p-2.5 rounded-lg font-mono text-xs text-orange-300 flex items-center justify-between gap-2">
                <span className="break-all">--kiosk --kiosk-printing</span>
                <button
                  type="button"
                  onClick={() => handleCopyCommand('--kiosk --kiosk-printing', 'kiosk')}
                  className="bg-orange-600 hover:bg-orange-500 text-white px-2.5 py-1 rounded text-[11px] font-sans font-bold shrink-0 cursor-pointer"
                >
                  {copiedCommand === 'kiosk' ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
            </div>

            {/* FAQ Impressão */}
            <div className="space-y-2 text-xs">
              <p className="font-black text-gray-900 text-sm">❓ Dúvidas Rápidas de Impressão</p>
              <div className="p-3 bg-gray-50 border rounded-xl">
                <p className="font-bold text-gray-900">A janela de pré-visualização ainda aparece?</p>
                <p className="text-gray-600 mt-0.5">Feche TODAS as abas do Chrome (veja a bandeja do sistema ao lado do relógio) e abra apenas pelo atalho modificado.</p>
              </div>
              <div className="p-3 bg-gray-50 border rounded-xl">
                <p className="font-bold text-gray-900">O cupom está cortando texto nas laterais?</p>
                <p className="text-gray-600 mt-0.5">Na aba <strong>Impressora</strong>, edite sua impressora e ajuste entre <strong>58mm</strong> e <strong>80mm</strong> conforme sua bobina térmica.</p>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'equipe',
        number: '08',
        title: 'Equipe & Acessos (Cargos, Senhas e Permissão Financeira)',
        shortTitle: 'Equipe & Acessos',
        icon: '👥',
        category: 'Impressão & Sistema',
        summary:
          'Crie logins individuais para gerentes, atendentes, garçons, cozinha e contador, com trava de acesso ao financeiro e desativação rápida.',
        keywords:
          'equipe acessos funcionarios cadastrar usuario gerente atendente garcom cozinha contador permissao financeira senha 6 digitos email desativar',
        content: (
          <div className="space-y-6">
            <p className="text-sm text-gray-600 leading-relaxed">
              Na aba <strong>Equipe &amp; Acessos</strong>, você controla exatamente quem pode acessar o painel do seu restaurante. Nunca compartilhe sua senha de proprietário: crie uma conta individual para cada colaborador.
            </p>

            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                O que cada perfil de equipe pode fazer:
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl space-y-1">
                  <p className="font-black text-gray-900">👔 Gerente (Manager)</p>
                  <p className="text-gray-600">Acessa pedidos, mesas, cardápio e configurações operacionais. Só vê faturamento se a chave financeira estiver liberada.</p>
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl space-y-1">
                  <p className="font-black text-gray-900">🛎️ Atendente / Caixa</p>
                  <p className="text-gray-600">Opera Pedidos, Mesas, Comandas, Monitor Garçom e impressões no dia a dia sem mexer em relatórios ou cardápio avançado.</p>
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl space-y-1">
                  <p className="font-black text-gray-900">🍽️ Garçom (Waiter)</p>
                  <p className="text-gray-600">Interface mobile enxuta focada em abrir Mesas, Comandas e acompanhar o Monitor de pratos prontos.</p>
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl space-y-1">
                  <p className="font-black text-gray-900">👨‍🍳 Cozinha (Kitchen)</p>
                  <p className="text-gray-600">Visualiza os pedidos em andamento na tela KDS e o guia de apoio, sem acesso a caixa, clientes ou financeiro.</p>
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl space-y-1">
                  <p className="font-black text-gray-900">🧾 Contador (Accountant)</p>
                  <p className="text-gray-600">Acesso exclusivo à tela de <strong>Notas Fiscais (NFC-e / SEFAZ)</strong> para baixar XMLs, enviar lotes e gerar relatórios contábeis.</p>
                </div>
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
                  <p className="font-black text-emerald-950">🔒 Chave Permissão Financeira</p>
                  <p className="text-emerald-800">Controle individual por funcionário se ele pode ou não visualizar faturamento bruto, despesas e lucro na aba Financeiro.</p>
                </div>
              </div>
            </section>

            <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-700 space-y-1">
              <p className="font-black text-gray-900">Como cadastrar ou desligar um colaborador:</p>
              <p>1. Informe Nome, E-mail de login, Senha de 6 dígitos e Cargo.</p>
              <p>2. Caso alguém saia da equipe, basta desativar ou remover o colaborador na lista — o acesso dele é bloqueado na hora.</p>
            </div>
          </div>
        ),
      },
      {
        id: 'vendas-avancadas',
        number: '09',
        title: 'Promoções em Destaque, Kilo, Fidelidade, Encomendas & Vitrine',
        shortTitle: 'Promoções, Kilo, Fidelidade & Vitrine',
        icon: '✨',
        category: 'Vendas & Clientes',
        summary:
          'Explore os recursos que aumentam vendas: oferta do dia com frete grátis, balança por kg, clube de pontos, encomendas programadas e capa/avisos da loja.',
        keywords:
          'promocoes destaque dia semana frete gratis comida por kilo kg gramas balanca clube fidelidade pontos premio recompensa encomenda programada capa aviso banner vitrine',
        content: (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
              <h4 className="font-black text-gray-900 text-sm flex items-center gap-2">
                <span>🔥</span>
                <span>Promoções em Destaque (Ofertas por Dia da Semana)</span>
              </h4>
              <p className="text-gray-600 leading-relaxed">
                Crie campanhas relâmpago ou semanais (ex: <em>Quarta da Pizza em Dobro</em> ou <em>Sexta do Combo com Frete Grátis</em>). Você define o título, preço promocional, em quais dias da semana a oferta aparece ativa e se oferece frete grátis.
              </p>
            </div>

            <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
              <h4 className="font-black text-gray-900 text-sm flex items-center gap-2">
                <span>⚖️</span>
                <span>Comida por Kilo (Venda por Peso na Balança)</span>
              </h4>
              <p className="text-gray-600 leading-relaxed">
                Ative a opção <strong>Serviço de Comida por Kilo</strong> e cadastre o valor do quilo. No lançamento do balcão ou mesa, basta digitar o peso em gramas da balança (ex: <code>480g</code>) e o sistema calcula o valor exato em centavos sem conta de cabeça.
              </p>
            </div>

            <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
              <h4 className="font-black text-gray-900 text-sm flex items-center gap-2">
                <span>🏆</span>
                <span>Clube de Fidelidade Automático</span>
              </h4>
              <p className="text-gray-600 leading-relaxed">
                Fidelize clientes sem cartões de papel! Ative o clube, defina a regra de pontuação por pedido/valor gasto e a recompensa (desconto em R$ ou brinde). Quando o cliente informa o telefone no checkout, o sistema acumula e libera o prêmio automaticamente.
              </p>
            </div>

            <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
              <h4 className="font-black text-gray-900 text-sm flex items-center gap-2">
                <span>📅</span>
                <span>Encomendas Programadas (Pedidos Antecipados)</span>
              </h4>
              <p className="text-gray-600 leading-relaxed">
                Ideal para assados de domingo, bolos, kits festa ou encomendas para o fim de semana. O cliente escolhe data e horário de entrega/retirada antecipados, e na comanda impressa sai o destaque{' '}
                <code className="bg-amber-100 text-amber-900 px-1 rounded">*** ENCOMENDA ***</code> para a cozinha não confundir com entrega imediata.
              </p>
            </div>

            <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
              <h4 className="font-black text-gray-900 text-sm flex items-center gap-2">
                <span>🖼️</span>
                <span>Capa &amp; Aviso da Vitrine</span>
              </h4>
              <p className="text-gray-600 leading-relaxed">
                Personalize a foto de capa do seu cardápio online e publique um <strong>Aviso Especial</strong> no topo da loja para comunicar novidades, mudança de horário em feriados ou tempo estimado de entrega.
              </p>
            </div>
          </div>
        ),
      },
      {
        id: 'clientes-mensalistas',
        number: '10',
        title: 'Clientes & Mensalistas (Contas Periódicas / Convênios)',
        shortTitle: 'Clientes & Mensalistas',
        icon: '🤝',
        category: 'Vendas & Clientes',
        summary:
          'Consulte sua base automática de compradores e controle vendas fiado/convênio com extrato discriminado e vencimento para empresas e clientes fixos.',
        keywords:
          'clientes historico telefone endereco mensalistas fiado convenio empresa extrato vencimento quitar conta pagar',
        content: (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-2">
                <h4 className="font-black text-gray-900 text-sm flex items-center gap-2">
                  <span>📇</span>
                  <span>Aba Clientes (Agenda Automática)</span>
                </h4>
                <p className="text-gray-600 leading-relaxed">
                  Todo cliente que faz pedido pelo delivery, balcão ou QR Code fica salvo automaticamente com nome, WhatsApp, endereços de entrega, total de pedidos e valor acumulado gasto. Use a busca para encontrar clientes VIP ou conferir endereço antes de despachar.
                </p>
              </div>

              <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl space-y-2">
                <h4 className="font-black text-purple-950 text-sm flex items-center gap-2">
                  <span>🤝</span>
                  <span>Aba Mensalistas ("Fiado" Profissional)</span>
                </h4>
                <p className="text-purple-900 leading-relaxed">
                  Ative o módulo de Mensalistas para cadastrar empresas vizinhas, funcionários ou clientes fixos que almoçam/consomem na semana e acertam em data combinada (quinzenal ou mensal).
                </p>
              </div>
            </div>

            <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-700 space-y-1.5">
              <p className="font-black text-gray-900 text-sm">Como usar Mensalistas no dia a dia:</p>
              <p>1. Cadastre o mensalista em <strong>Configurações &rarr; Mensalistas</strong> (nome, telefone, limite opcional e dia de vencimento).</p>
              <p>2. No fechamento de uma Mesa, Comanda ou Pedido Manual, escolha a forma <strong>Mensalista</strong> e vincule ao cadastro dele.</p>
              <p>3. No dia do acerto, abra o cadastro do mensalista, gere o extrato completo de itens/datas consumidos e registre o pagamento (quitação parcial ou total).</p>
            </div>
          </div>
        ),
      },
      {
        id: 'financeiro',
        number: '11',
        title: 'Financeiro, Motoboys, Despesas & Fechamento de Caixa',
        shortTitle: 'Financeiro & Caixa',
        icon: '💰',
        category: 'Financeiro & Fiscal',
        summary:
          'Acompanhe faturamento bruto vs líquido, vendas por canal e forma de pagamento, acerto de entregadores, despesas operacionais e impressão de fechamento.',
        keywords:
          'financeiro caixa faturamento lucro liquido despesas entregadores motoboys taxas pagamento pix cartao dinheiro fechamento turno imprimir',
        content: (
          <div className="space-y-6">
            <p className="text-sm text-gray-600 leading-relaxed">
              A aba <strong>Financeiro</strong> consolida todas as vendas concluídas (Delivery, Retirada, Mesas e Comandas) — ignorando pedidos cancelados — e calcula seu resultado financeiro real.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <h4 className="font-black text-gray-900 text-sm">📊 Divisão por Canal e Forma de Pagamento</h4>
                <p className="text-gray-600 leading-relaxed">
                  Filtre por Hoje, Semana, Mês ou datas personalizadas e confira exatamente quanto entrou em <strong>Pix</strong>, <strong>Cartão de Crédito</strong>, <strong>Débito</strong>, <strong>Dinheiro</strong> e <strong>Mensalista</strong>, separando Delivery de Salão.
                </p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <h4 className="font-black text-gray-900 text-sm">🛵 Acerto de Entregadores (Motoboys)</h4>
                <p className="text-gray-600 leading-relaxed">
                  Ao atribuir o entregador ao despachar um pedido, o sistema soma quantas corridas ele fez no turno e o valor exato de taxas de entrega a repassar no fim da noite.
                </p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <h4 className="font-black text-gray-900 text-sm">📉 Lançamento de Despesas &amp; Lucro Líquido</h4>
                <p className="text-gray-600 leading-relaxed">
                  Registre saídas diárias (fornecedores, gás, gelo, embalagens, diárias) em <strong>Despesas</strong>. O painel calcula automaticamente: <em>Faturamento Bruto &minus; Despesas = Lucro Líquido Real</em>.
                </p>
              </div>
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1.5">
                <h4 className="font-black text-emerald-950 text-sm">🧾 Fechamento de Caixa Impresso</h4>
                <p className="text-emerald-900 leading-relaxed">
                  No final do expediente, gere e imprima o resumo de fechamento de turno direto na impressora térmica 58mm/80mm para conferência da gaveta de dinheiro.
                </p>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'fiscal',
        number: '12',
        title: 'Nota Fiscal (NFC-e / SEFAZ), Contador & Ativação Focus NFe',
        shortTitle: 'Nota Fiscal (NFC-e / SEFAZ)',
        icon: '🧾',
        category: 'Financeiro & Fiscal',
        badge: 'SEFAZ',
        summary:
          'Emita NFC-e individual ou em lote, corrija CPF/CNPJ antes do envio, baixe XMLs/PDFs, dê acesso ao contador e siga o guia completo de ativação Focus NFe.',
        keywords:
          'nota fiscal nfce sefaz focus nfe enviar lote xml danfe pdf csv contador cpf cnpj certificado a1 csc token imposto simples nacional',
        content: (
          <div className="space-y-6">
            {/* Como operar a aba Nota fiscal */}
            <div className="bg-blue-50 border border-blue-200 p-5 rounded-2xl space-y-2">
              <h4 className="font-black text-blue-950 text-base">
                🧾 Como usar a aba "Nota fiscal" no dia a dia
              </h4>
              <p className="text-xs text-blue-900 leading-relaxed">
                O GuaraFood centraliza todas as vendas na aba <strong>Nota fiscal</strong> (disponível também no menu rápido do usuário <strong>Contador</strong>) para emitir NFC-e (Modelo 65) na SEFAZ sem precisar redigitar pedido por pedido.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <p className="font-black text-gray-900 text-sm">⚡ 1. Envio Individual ou em Lote (Sem Imprimir Papel)</p>
                <p className="text-gray-600 leading-relaxed">
                  Filtre por mês ou situação (<em>Pendentes</em>, <em>Emitidas</em>, <em>Com Erro</em>). Clique em <strong>⚡ Enviar SEFAZ</strong> em um pedido ou selecione vários / use o envio em lote para regularizar o mês com 1 clique.
                </p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <p className="font-black text-gray-900 text-sm">🪪 2. Editar CPF/CNPJ Antes de Transmitir</p>
                <p className="text-gray-600 leading-relaxed">
                  Se o cliente informou o CPF na nota pelo WhatsApp após finalizar o pedido, você pode preencher ou corrigir o CPF/CNPJ diretamente na linha do pedido antes de enviar à SEFAZ.
                </p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <p className="font-black text-gray-900 text-sm">🔍 3. Ver DANFE, Baixar XML, CSV e PDF Contábil</p>
                <p className="text-gray-600 leading-relaxed">
                  Notas autorizadas exibem o botão <strong>🔍 Ver NF / XML</strong> para visualizar/imprimir o DANFE ou baixar o XML individual. No topo do painel, exporte relatórios mensais em CSV/PDF e calcule automaticamente o imposto estimado conforme a alíquota configurada.
                </p>
              </div>
              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-1.5">
                <p className="font-black text-gray-900 text-sm">👨‍💼 4. Login Exclusivo para o Contador</p>
                <p className="text-gray-600 leading-relaxed">
                  Em <em>Equipe &amp; Acessos</em>, crie um usuário com cargo <strong>Contador</strong>. Todo mês ele entra diretamente na aba fiscal para baixar os arquivos contábeis sem precisar incomodar sua equipe no horário de pico.
                </p>
              </div>
            </div>

            {/* Guia Completo de Ativação Fiscal Focus NFe / Certificado A1 / CSC */}
            <div className="pt-2 border-t border-gray-200">
              <div className="mb-4">
                <h4 className="font-black text-gray-900 text-base">
                  Guia Técnico Completo: Ativação Fiscal (Certificado A1, CSC, Token e Focus NFe)
                </h4>
                <p className="text-xs text-gray-500">
                  Use este roteiro caso ainda esteja habilitando a emissão de NFC-e no seu restaurante pela primeira vez.
                </p>
              </div>
              <FiscalSetupGuide />
            </div>
          </div>
        ),
      },
      {
        id: 'pagamentos',
        number: '13',
        title: 'Pagamentos Online (Mercado Pago / Asaas) & Chave Pix',
        shortTitle: 'Pagamentos & Pix',
        icon: '💳',
        category: 'Financeiro & Fiscal',
        summary:
          'Entenda a diferença entre Pix Automático com baixa instantânea via gateway (Mercado Pago / Asaas) e Chave Pix Manual no balcão/mesas.',
        keywords:
          'pagamentos pix automatico mercado pago asaas gateway cartao online webhook chave pix manual comprovante',
        content: (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                <h4 className="font-black text-emerald-950 text-sm flex items-center gap-2">
                  <span>⚡</span>
                  <span>Pix Automático + Cartão Online (Mercado Pago / Asaas)</span>
                </h4>
                <p className="text-emerald-900 leading-relaxed">
                  Quando você conecta seu token do <strong>Mercado Pago</strong> ou <strong>Asaas</strong> em <em>Configurações &rarr; Pagamentos &amp; Pix</em>, o sistema gera um QR Code exclusivo para cada pedido no checkout.
                </p>
                <p className="text-emerald-800 leading-relaxed">
                  Assim que o cliente paga no aplicativo do banco, o sistema recebe a confirmação automática (webhook) em segundos, muda o pedido para <strong>PAGO</strong> e libera para sua cozinha sem precisar conferir comprovante no WhatsApp!
                </p>
              </div>

              <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-2">
                <h4 className="font-black text-gray-900 text-sm flex items-center gap-2">
                  <span>🔑</span>
                  <span>Chave Pix Manual (Balcão e Pré-Conta de Mesa)</span>
                </h4>
                <p className="text-gray-600 leading-relaxed">
                  Cadastre também sua Chave Pix (CNPJ, Celular, E-mail ou Aleatória) e nome do favorecido para exibir em transferências diretas na pré-conta impressa da mesa ou para conferência visual rápida no caixa.
                </p>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'vendas-promocoes-fidelidade',
        number: '14',
        title: 'Estratégias de Vendas, Promoções e Fidelidade (Como Atrair Mais Pedidos)',
        shortTitle: 'Vendas, Promoções & Fidelidade',
        icon: '📈',
        category: 'Vendas & Clientes',
        badge: 'Playbook',
        summary:
          'Aprenda o passo a passo definitivo para usar promoções em destaque, ofertas upsell, programas de fidelidade e divulgação em redes sociais para lotar seu delivery e salão sem pagar comissões abusivas.',
        keywords:
          'vendas promocoes fidelidade atrair pedidos marketing cupom frete gratis combo upsell cashback instagram whatsapp link direto',
        content: (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 p-6 sm:p-7 rounded-2xl text-white shadow-lg">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="bg-white/20 text-white text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-wider">
                  Playbook de Crescimento GuaraFood
                </span>
                <span className="bg-emerald-500/90 text-white text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-wider">
                  Zero Comissões Abusivas
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black mb-2">
                Como transformar seu link próprio em uma máquina de vendas diária
              </h3>
              <p className="text-sm text-orange-50 leading-relaxed">
                Manter um canal de vendas próprio no GuaraFood garante que você fature 100% do valor dos pedidos sem pagar 27% de comissão para grandes marketplaces. Veja abaixo as estratégias comprovadas para atrair clientes e fidelizar.
              </p>
            </div>

            {/* 1. Tipos de Promoções */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                1. Dominando os 3 Tipos de Promoções do GuaraFood
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-orange-600 font-black">
                    <span className="text-xl">🔥</span>
                    <span>Promoções em Destaque</span>
                  </div>
                  <p className="text-gray-600 leading-relaxed">
                    Exibidas no topo da sua vitrine com grande destaque visual. Ideais para combos irresistíveis (ex: <em>Caixa com 6 Esfihas + Guaraná</em> ou <em>Pizza Grande + Refri</em>). O cliente clica, escolhe os sabores com contadores <code>-</code> e <code>+</code> e adiciona tudo de uma vez.
                  </p>
                </div>

                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-amber-600 font-black">
                    <span className="text-xl">🎁</span>
                    <span>Ofertas Especiais (Upsell)</span>
                  </div>
                  <p className="text-gray-600 leading-relaxed">
                    Aparecem dentro do modal de personalização quando o cliente abre um lanche ou pizza principal (ex: <em>"Por apenas + R$ 9,90 leve uma porção de batata frita"</em>). Aumenta significativamente o ticket médio por pedido com 1 clique.
                  </p>
                </div>

                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-600 font-black">
                    <span className="text-xl">🏷️</span>
                    <span>Cupons &amp; Frete Grátis</span>
                  </div>
                  <p className="text-gray-600 leading-relaxed">
                    Crie cupons de primeira compra (ex: <code>BEMVINDO10</code>) ou ofereça entrega grátis em dias de menor movimento para incentivar novos clientes a experimentarem sua comida.
                  </p>
                </div>
              </div>
            </section>

            {/* 2. Fidelidade */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                2. Programa de Fidelidade &amp; Retenção de Clientes
              </h4>
              <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl space-y-2 text-xs text-purple-950">
                <p className="font-black text-sm">🔄 Por que fidelizar custa 5x menos do que conquistar novos?</p>
                <p className="leading-relaxed text-purple-900">
                  O módulo de Fidelidade do GuaraFood recompensa clientes frequentes com pontos ou prêmios após um número X de pedidos. Além disso, na aba <strong>Clientes</strong>, você visualiza quem não compra há mais de 30 dias e pode disparar ofertas de reativação via WhatsApp com facilidade.
                </p>
              </div>
            </section>

            {/* 3. Playbook */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                3. Playbook: Passo a Passo para Atrair Mais Pedidos
              </h4>
              <div className="space-y-2.5 text-xs text-gray-700">
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">Passo 1 — Divulgue o Link Próprio em Todos os Canais:</strong> Coloque o link direto do seu GuaraFood na Bio do Instagram, nos Stories diários (com sticker de link), no perfil do Google Meu Negócio e na mensagem automática do WhatsApp Business.
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">Passo 2 — Crie o "Combo Âncora" da Semana:</strong> Destaque um produto carro-chefe com preço promocional agressivo e brinde (ex: refrigerante grátis). Isso funciona como ímã para atrair novos clientes que depois experimentam o restante do cardápio.
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">Passo 3 — Invista em Fotos Reais e Descrições de Dar Água na Boca:</strong> Cardápios com fotos bem iluminadas dos pratos reais e descrições detalhadas convertem até 40% mais visitantes em compradores.
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">Passo 4 — Movimente Dias Fracos (Segunda a Quarta):</strong> Dias de semana com pouco movimento podem ser salvos com campanhas relâmpago de frete grátis ou cupom de 10% válido apenas entre segunda e quarta-feira.
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">Passo 5 — Pós-Venda e Atendimento Nota 10:</strong> Entregue no prazo estimado, envie a comanda e os itens organizados sem vazamentos, e inclua um bilhetinho de agradecimento ou cupom de desconto para a próxima compra dentro da embalagem.
                </div>
              </div>
            </section>
          </div>
        ),
      },
      {
        id: 'integracao-pdv-estoque',
        number: '15',
        title: 'Integração com Sistemas de PDV, ERP e Baixa Automática de Estoque para Mercados',
        shortTitle: 'Integração PDV & Estoque',
        icon: '🛒',
        category: 'Integrações & Sistema',
        badge: 'Guia Supermercados',
        summary:
          'Aprenda como anexar um supermercado que já possui sistema de PDV (Totvs, Linx, Hiper, Bling, Tiny ou ERP próprio) ao GuaraFood para sincronizar o catálogo de produtos e dar baixa automática no estoque a cada venda realizada.',
        keywords:
          'pdv erp mercado supermercado estoque baixa automatica codigo de barras ean sku webhook integracao api',
        content: (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-600 p-6 sm:p-7 rounded-2xl text-white shadow-lg">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="bg-white/25 text-white text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-wider">
                  Solução para Supermercados &amp; Mercados
                </span>
                <span className="bg-emerald-500/90 text-white text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-wider">
                  Estoque Sincronizado em Tempo Real
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black mb-2">
                Como conectar seu PDV atual ao GuaraFood sem redigitar produtos
              </h3>
              <p className="text-sm text-blue-50 leading-relaxed">
                Supermercados que já utilizam um sistema de PDV / ERP próprio podem operar no GuaraFood mantendo o catálogo centralizado e garantindo que cada venda realizada no app dê baixa imediata no estoque físico da loja.
              </p>
            </div>

            {/* 1. Visão Geral */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                1. Como Funciona a Arquitetura de Integração
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-blue-600 font-black">
                    <span className="text-xl">📥</span>
                    <span>Passo 1: Carga Inicial do Catálogo (PDV &rarr; GuaraFood)</span>
                  </div>
                  <p className="text-gray-600 leading-relaxed">
                    Para não cadastrar milhares de produtos um a um, o mercado exporta a base de dados do PDV atual (em planilha CSV com Nome, Preço, Código de Barras EAN/SKU, Categoria e Estoque) e importa diretamente no painel do GuaraFood ou via API de sincronização.
                  </p>
                </div>

                <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-emerald-600 font-black">
                    <span className="text-xl">⚡</span>
                    <span>Passo 2: Baixa Automática de Estoque (GuaraFood &rarr; PDV)</span>
                  </div>
                  <p className="text-gray-600 leading-relaxed">
                    Assim que um cliente conclui um pedido no GuaraFood e o pagamento é confirmado, o sistema dispara um <strong>Webhook (Notificação HTTP POST)</strong> para o servidor do PDV ou ERP da loja, informando o ID do pedido, itens e quantidades. O PDV processa o JSON e abate instantaneamente do estoque físico.
                  </p>
                </div>
              </div>
            </section>

            {/* 2. Métodos de Conexão */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                2. Métodos Disponíveis para Conectar o PDV
              </h4>
              <div className="space-y-2.5 text-xs text-gray-700">
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">Opção A — Webhook de Saída de Pedidos (Recomendado):</strong> Configure em <em>Painel da Loja &rarr; Configurações &rarr; Integrações &amp; Webhooks</em> a URL do seu servidor de PDV (ex: <code>https://api.seudominio.com.br/v1/webhook/guarafood</code>). Sempre que entrar um pedido, seu sistema recebe os itens com códigos de barras e atualiza o estoque.
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">Opção B — API REST do GuaraFood / Supabase:</strong> Se o seu ERP possui desenvolvedores próprios, é possível consultar o banco de dados do GuaraFood em tempo real via endpoints seguros para buscar novos pedidos ou atualizar a disponibilidade de produtos (marcando como esgotados caso acabem no caixa físico).
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">Opção C — Sincronização por Planilha / Importação Periódica:</strong> Para mercados menores, é possível exportar o relatório de estoque do PDV ao final do dia e atualizar rapidamente o catálogo do GuaraFood.
                </div>
              </div>
            </section>

            {/* 3. Vantagens */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                3. Benefícios para o Supermercado
              </h4>
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2 text-xs text-emerald-950">
                <p className="font-black text-sm">✅ Zero Furo de Estoque &amp; Zero Duplicidade de Trabalho</p>
                <p className="leading-relaxed text-emerald-900">
                  Com a baixa automática integrada, a equipe do supermercado não precisa dar baixa manual no caixa e nem se preocupar se vendeu online o último item da prateleira. O estoque físico e o delivery ficam 100% sincronizados.
                </p>
              </div>
            </section>

            {/* 4. Garantia de Funcionamento Sem Falhas */}
            <section className="space-y-3">
              <h4 className="font-black text-gray-900 text-base">
                4. Como Garantir Funcionamento 100% Sem Falhas (Resiliência)
              </h4>
              <div className="space-y-2.5 text-xs text-gray-700">
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">🔄 Retentativas Automáticas (Retry):</strong> Caso a internet do mercado ou o servidor do PDV caia momentaneamente, o GuaraFood enfileira a notificação do pedido e realiza novas tentativas automáticas (exponential backoff) até que o PDV confirme o recebimento com sucesso.
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">🛡️ Idempotência por ID de Pedido:</strong> Cada pedido possui um identificador único (UUID). Mesmo que um webhook seja entregue duas vezes por instabilidade de rede, o PDV processa a baixa no estoque apenas uma vez, evitando divergências.
                </div>
                <div className="p-3.5 bg-white border border-gray-200 rounded-xl">
                  <strong className="text-gray-900 text-sm">🖥️ Botão de Reenvio no Painel do Lojista:</strong> Se houver qualquer dúvida, o gerente pode acessar o painel de pedidos do GuaraFood e clicar em <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">"Reenviar Notificação ao PDV"</span> a qualquer momento.
                </div>
              </div>
            </section>
          </div>
        ),
      },
    ],
    [copiedCommand]
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sections.filter((sec) => {
      const matchesCategory = selectedCategory === 'Todos' || sec.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        sec.title.toLowerCase().includes(q) ||
        sec.shortTitle.toLowerCase().includes(q) ||
        sec.summary.toLowerCase().includes(q) ||
        sec.keywords.toLowerCase().includes(q) ||
        sec.category.toLowerCase().includes(q)
      );
    });
  }, [sections, selectedCategory, searchQuery]);

  const activeSection = useMemo(() => {
    return (
      filteredSections.find((s) => s.id === activeSectionId) ||
      filteredSections[0] ||
      sections[0]
    );
  }, [filteredSections, activeSectionId, sections]);

  const activeIndex = filteredSections.findIndex((s) => s.id === activeSection?.id);
  const prevSection = activeIndex > 0 ? filteredSections[activeIndex - 1] : null;
  const nextSection =
    activeIndex >= 0 && activeIndex < filteredSections.length - 1
      ? filteredSections[activeIndex + 1]
      : null;

  const handleSelectSection = (id: string) => {
    setActiveSectionId(id);
    setViewAllMode(false);
  };

  return (
    <div className={embedded ? 'space-y-5' : 'min-h-screen bg-slate-50 flex flex-col'}>
      {/* Cabeçalho próprio apenas quando aberto fora do SettingsWorkspaceLayout */}
      {!embedded && (
        <div className="bg-white px-4 sm:px-6 py-4 flex items-center justify-between border-b border-slate-200 sticky top-0 z-20 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors shrink-0 cursor-pointer"
                title="Voltar"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-4 h-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                  />
                </svg>
                <span>Voltar</span>
              </button>
            )}
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
                Central de Ajuda &amp; Guia Completo
              </h1>
              <p className="text-xs text-slate-500 truncate">
                Manual detalhado de cada função e configuração do GuaraFood
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex px-3 py-1 bg-orange-100 text-orange-800 font-bold text-xs rounded-full shrink-0">
            v{APP_VERSION}
          </span>
        </div>
      )}

      <div className={embedded ? 'space-y-5' : 'max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5'}>
        {/* Barra Superior de Busca, Categorias e Modo de Visualização */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[11px] font-black uppercase">
                  Manual Completo
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                  {sections.length} capítulos detalhados • v{APP_VERSION}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 mt-1.5">
                Central de Ajuda &amp; Guia Definitivo GuaraFood
              </h2>
              <p className="text-xs text-slate-500">
                Busque qualquer dúvida ou escolha um capítulo abaixo para dominar 100% da operação e das configurações.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
              <div className="relative flex-1 lg:w-72">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar assunto (ex: pix, impressora, mesa, nfce...)"
                  className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                  🔍
                </span>
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
                    title="Limpar busca"
                  >
                    ✕
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setViewAllMode((v) => !v)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewAllMode
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {viewAllMode ? '📑 Ver Por Capítulo' : '📖 Ler Tudo na Tela'}
              </button>
            </div>
          </div>

          {/* Filtros de Categoria (Quebra automática em linhas, sem rolagem horizontal) */}
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Índice de Capítulos em Grade Responsiva (Sem barra de arrastar lateral) */}
          {!viewAllMode && (
            <div className="pt-2 border-t border-slate-100">
              {filteredSections.length === 0 ? (
                <div className="p-4 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <p className="text-xs font-bold text-slate-700">
                    Nenhum capítulo encontrado para "{searchQuery}".
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('Todos');
                    }}
                    className="px-3 py-1.5 bg-orange-600 text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Mostrar Todos os Capítulos
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {filteredSections.map((sec) => {
                    const isActive = activeSection?.id === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => handleSelectSection(sec.id)}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isActive
                            ? 'bg-orange-600 text-white border-orange-600 shadow-sm'
                            : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-900'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-base shrink-0">{sec.icon}</span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">
                              {sec.number}. {sec.shortTitle}
                            </p>
                            <p
                              className={`text-[10px] truncate ${
                                isActive ? 'text-orange-100' : 'text-slate-500'
                              }`}
                            >
                              {sec.category}
                            </p>
                          </div>
                        </div>
                        {sec.badge && (
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase shrink-0 ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-orange-100 text-orange-800'
                            }`}
                          >
                            {sec.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Conteúdo: Capítulo Ativo OU Todos em Sequência */}
        {filteredSections.length > 0 && (
          <div className="space-y-6">
            {(viewAllMode ? filteredSections : [activeSection]).map((sec) => (
              <article
                key={sec.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs space-y-6"
              >
                <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 bg-orange-100 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl shrink-0">
                      {sec.icon}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-0.5">
                        <span className="text-[11px] font-black text-orange-600 uppercase tracking-wider">
                          Capítulo {sec.number} • {sec.category}
                        </span>
                        {sec.badge && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-orange-100 text-orange-800">
                            {sec.badge}
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                        {sec.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{sec.summary}</p>
                    </div>
                  </div>
                </header>

                <div>{sec.content}</div>

                {/* Navegação Anterior / Próximo no modo por capítulo */}
                {!viewAllMode && filteredSections.length > 1 && (
                  <footer className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                    {prevSection ? (
                      <button
                        type="button"
                        onClick={() => handleSelectSection(prevSection.id)}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 text-left transition-colors cursor-pointer"
                      >
                        &larr; Anterior: {prevSection.number}. {prevSection.shortTitle}
                      </button>
                    ) : (
                      <div />
                    )}

                    {nextSection && (
                      <button
                        type="button"
                        onClick={() => handleSelectSection(nextSection.id)}
                        className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-xs font-bold text-white text-right transition-colors shadow-xs cursor-pointer"
                      >
                        Próximo: {nextSection.number}. {nextSection.shortTitle} &rarr;
                      </button>
                    )}
                  </footer>
                )}
              </article>
            ))}
          </div>
        )}

        {/* Rodapé de Suporte Direto */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-6 h-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z"
                />
              </svg>
            </div>
            <div>
              <h4 className="font-black text-slate-900 text-sm">
                Ainda ficou com alguma dúvida ou precisa configurar sua impressora?
              </h4>
              <p className="text-xs text-slate-500">
                Nossa equipe de suporte técnico ajuda você passo a passo pelo WhatsApp.
              </p>
            </div>
          </div>
          <a
            href="https://wa.me/5535991048020"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full md:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm rounded-xl shadow-xs transition-colors text-center whitespace-nowrap"
          >
            Falar no WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};

export default HelpCenter;
