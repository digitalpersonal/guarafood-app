import React from 'react';

export interface SettingsFieldDetail {
  name: string;
  description: string;
}

export interface SettingsModuleUsageFooter {
  summary: string;
  steps: string[];
  settingsDetails?: SettingsFieldDetail[];
  tip: string;
}

export interface SettingsNavItem {
  id: string;
  label: string;
  group?: 'primary' | 'store' | 'management' | 'support';
  description: string;
  usageFooter: SettingsModuleUsageFooter;
  icon?: React.ReactNode;
}

export interface SettingsGroupLabels {
  primary?: string;
  store?: string;
  management?: string;
  support?: string;
}

interface SettingsWorkspaceLayoutProps {
  breadcrumbRoot: string;
  panelTitle: string;
  backLabel: string;
  onBack: () => void;
  items: SettingsNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  groupLabels?: SettingsGroupLabels;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

const ArrowLeftIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
  </svg>
);

const ChevronRightIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.75} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
  </svg>
);

export const SettingsWorkspaceLayout: React.FC<SettingsWorkspaceLayoutProps> = ({
  breadcrumbRoot,
  panelTitle,
  backLabel,
  onBack,
  items,
  activeId,
  onSelect,
  groupLabels,
  headerExtra,
  children,
}) => {
  const activeItem = items.find((item) => item.id === activeId) || items[0];

  const primaryItems = items.filter((item) => !item.group || item.group === 'primary');
  const storeItems = items.filter((item) => item.group === 'store');
  const managementItems = items.filter((item) => item.group === 'management');
  const supportItems = items.filter((item) => item.group === 'support');

  const labels = {
    primary: groupLabels?.primary || 'Operação e vendas',
    store: groupLabels?.store || 'Configurações da loja',
    management: groupLabels?.management || 'Gestão e sistema',
    support: groupLabels?.support || 'Suporte e manuais',
  };

  const renderNavButton = (item: SettingsNavItem) => {
    const isActive = item.id === activeItem?.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelect(item.id)}
        className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
          isActive
            ? 'bg-orange-50 text-orange-700 font-semibold'
            : 'text-slate-600 font-medium hover:text-slate-900 hover:bg-slate-50'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {item.icon && <span className={`shrink-0 ${isActive ? 'text-orange-600' : 'text-slate-400'}`}>{item.icon}</span>}
          <span className="truncate">{item.label}</span>
        </span>
        {isActive && <ChevronRightIcon className="w-4 h-4 text-orange-600 shrink-0 hidden md:block" />}
      </button>
    );
  };

  return (
    <div className="font-dashboard w-full min-h-[calc(100vh-76px)] bg-slate-50">
      {/* Sub-header contextual com breadcrumb e ação de retorno */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 hover:border-emerald-700 active:bg-emerald-800 shadow-sm text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              <span>{backLabel}</span>
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-500 min-w-0 truncate">
              <span className="hidden md:inline truncate">{breadcrumbRoot}</span>
              <span aria-hidden="true" className="hidden md:inline text-slate-300">/</span>
              <span className="truncate">{panelTitle}</span>
              {activeItem && (
                <>
                  <span aria-hidden="true" className="text-slate-300">/</span>
                  <span className="font-semibold text-slate-900 truncate">{activeItem.label}</span>
                </>
              )}
            </nav>
          </div>

          {headerExtra && <div className="flex items-center gap-3 shrink-0">{headerExtra}</div>}
        </div>
      </div>

      {/* Área principal em 2 colunas: coluna esquerda de navegação (notebooks e computadores) + conteúdo do módulo */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row gap-5 lg:gap-6 items-start">
        {/* Navegação compacta em grade apenas para celulares (< 768px), sem rolagem lateral */}
        <div className="w-full md:hidden bg-white border border-slate-200 rounded-xl p-2">
          <div className="grid grid-cols-2 gap-1.5">
            {items.map((item) => {
              const isActive = item.id === activeItem?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className={`px-3 py-2 rounded-lg text-xs text-left truncate transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-orange-600 text-white font-semibold'
                      : 'text-slate-700 font-medium bg-slate-50 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Coluna lateral esquerda (Notebooks e Desktops >= 768px) */}
        <aside className="hidden md:block w-64 lg:w-72 xl:w-80 shrink-0 bg-white border border-slate-200/90 rounded-2xl shadow-xs p-3.5 lg:p-4 md:sticky md:top-20 md:max-h-[calc(100vh-6rem)] md:overflow-y-auto no-scrollbar">
          <div className="px-3 pb-3 mb-3 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-bold shadow-xs">
                ⚙️
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 leading-tight">Configurações</h2>
                <p className="text-[11px] text-slate-500 font-medium">Navegação e módulos</p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 uppercase">
              {items.length} itens
            </span>
          </div>

          {primaryItems.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 py-1.5 mb-1 bg-slate-50/80 rounded-lg">
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{labels.primary}</h3>
              </div>
              <nav className="space-y-1" aria-label="Menu de configurações principais">
                {primaryItems.map(renderNavButton)}
              </nav>
            </div>
          )}

          {storeItems.length > 0 && (
            <div className="mt-4 space-y-1">
              <div className="px-3 py-1.5 mb-1 bg-slate-50/80 rounded-lg">
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{labels.store}</h3>
              </div>
              <nav className="space-y-1" aria-label="Configurações da loja">
                {storeItems.map(renderNavButton)}
              </nav>
            </div>
          )}

          {managementItems.length > 0 && (
            <div className="mt-4 space-y-1">
              <div className="px-3 py-1.5 mb-1 bg-slate-50/80 rounded-lg">
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{labels.management}</h3>
              </div>
              <nav className="space-y-1" aria-label="Gestão e sistema">
                {managementItems.map(renderNavButton)}
              </nav>
            </div>
          )}

          {supportItems.length > 0 && (
            <div className="mt-4 space-y-1">
              <div className="px-3 py-1.5 mb-1 bg-slate-50/80 rounded-lg">
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{labels.support}</h3>
              </div>
              <nav className="space-y-1" aria-label="Suporte">
                {supportItems.map(renderNavButton)}
              </nav>
            </div>
          )}
        </aside>

        {/* Área do módulo selecionado + rodapé explicativo detalhado de uso e configurações */}
        <section className="flex-1 min-w-0 w-full bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
          {activeItem && (
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-white">
              <h2 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
                {activeItem.label}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">{activeItem.description}</p>
            </div>
          )}

          <div className="p-4 sm:p-6 flex-1 min-w-0 bg-slate-50/40">{children}</div>

          {activeItem && (
            <footer className="border-t border-slate-200 bg-slate-50 px-5 sm:px-6 py-6 mt-auto space-y-5">
              <div className="flex flex-col gap-1.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Guia detalhado de uso e configurações — {activeItem.label}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed max-w-4xl">
                  {activeItem.usageFooter.summary}
                </p>
              </div>

              <div className={`grid grid-cols-1 ${activeItem.usageFooter.steps.length >= 4 ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3'} gap-4 pt-4 border-t border-slate-200/80`}>
                {activeItem.usageFooter.steps.map((step, idx) => (
                  <div key={idx} className="text-sm text-slate-600 leading-relaxed">
                    <span className="font-semibold text-slate-900 mr-1.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>

              {activeItem.usageFooter.settingsDetails && activeItem.usageFooter.settingsDetails.length > 0 && (
                <div className="pt-4 border-t border-slate-200/80">
                  <h4 className="text-xs font-semibold text-slate-700 mb-3">
                    O que cada opção ou ferramenta deste módulo faz
                  </h4>
                  <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
                    {activeItem.usageFooter.settingsDetails.map((detail, idx) => (
                      <div key={idx} className="text-xs leading-relaxed">
                        <dt className="font-semibold text-slate-900">{detail.name}</dt>
                        <dd className="text-slate-600 mt-0.5">{detail.description}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              <p className="pt-3 border-t border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                <strong className="font-semibold text-slate-800">Dica prática:</strong>{' '}
                {activeItem.usageFooter.tip}
              </p>
            </footer>
          )}
        </section>
      </div>
    </div>
  );
};

export default SettingsWorkspaceLayout;
