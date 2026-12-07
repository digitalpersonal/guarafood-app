import React from 'react';
import type { Promotion } from '../types';

interface PromotionalUpsellOfferProps {
    promotion?: Promotion | null;
    selected: boolean;
    onToggle: (selected: boolean) => void;
    selectedOptions: string[];
    onToggleOption: (option: string) => void;
    onChangeOptionQuantity?: (option: string, delta: number) => void;
}

export const PromotionalUpsellOffer: React.FC<PromotionalUpsellOfferProps> = ({
    promotion,
    selected,
    onToggle,
    selectedOptions,
    onToggleOption,
    onChangeOptionQuantity
}) => {
    if (!promotion || promotion.discountType !== 'UPSELL' || !promotion.upsellTitle) {
        return null;
    }

    const price = Number(promotion.upsellPrice) || 0;
    const options = promotion.upsellOptions || [];
    const maxSelections = promotion.upsellMaxSelections || 1;
    const totalSelected = selectedOptions.length;

    return (
        <div className={`my-4 p-4 rounded-2xl border-2 transition-all ${
            selected 
                ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-orange-500 shadow-md ring-2 ring-orange-400/20' 
                : 'bg-orange-50/40 border-orange-200/80 hover:border-orange-300'
        }`}>
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                    <span className="text-2xl mt-0.5 animate-bounce">🎁</span>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-black uppercase tracking-wider bg-orange-600 text-white px-2 py-0.5 rounded-full">
                                OFERTA ESPECIAL
                            </span>
                            <span className="text-xs font-black text-orange-700">
                                + R$ {price.toFixed(2)}
                            </span>
                            {maxSelections > 1 && (
                                <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                                    Escolha até {maxSelections}
                                </span>
                            )}
                        </div>
                        <h4 className="font-black text-gray-900 text-sm mt-1">
                            {promotion.name || promotion.upsellTitle}
                        </h4>
                        <p className="text-xs text-gray-600 mt-0.5 leading-snug">
                            {promotion.upsellDescription || `Na compra deste item, leve ${promotion.upsellTitle} por apenas + R$ ${price.toFixed(2)}!`}
                        </p>
                    </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer flex-shrink-0 pt-1">
                    <input
                        type="checkbox"
                        checked={selected}
                        onChange={(e) => onToggle(e.target.checked)}
                        className="w-5 h-5 rounded border-orange-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                    />
                    <span className="text-xs font-black text-orange-800 hidden sm:inline">
                        {selected ? 'Adicionado' : 'Aproveitar'}
                    </span>
                </label>
            </div>

            {/* Seleção de Sabores / Opções quando a oferta estiver marcada */}
            {selected && options.length > 0 && (
                <div className="mt-3 pt-3 border-t border-orange-200/70">
                    <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                        <p className="text-xs font-black text-gray-800 uppercase tracking-tight">
                            {maxSelections > 1 
                                ? `Escolha até ${maxSelections} opções (pode repetir):`
                                : 'Escolha o sabor / opção desejada:'
                            }
                        </p>
                        {maxSelections > 1 && (
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                                totalSelected === maxSelections
                                    ? 'bg-green-50 text-green-700 border-green-200'
                                    : 'bg-orange-100 text-amber-800 border-orange-200'
                            }`}>
                                {totalSelected}/{maxSelections} selecionados
                            </span>
                        )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {options.map((opt) => {
                            const count = selectedOptions.filter(o => o === opt).length;
                            const isOptSelected = count > 0;

                            if (maxSelections > 1) {
                                return (
                                    <div
                                        key={opt}
                                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-between gap-2 ${
                                            isOptSelected
                                                ? 'bg-orange-50 border-orange-500 ring-1 ring-orange-400 text-orange-950 shadow-xs'
                                                : 'bg-white text-gray-800 border-orange-200'
                                        }`}
                                    >
                                        <span className="truncate">{opt}</span>
                                        <div className="flex items-center gap-1.5 flex-shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => onChangeOptionQuantity ? onChangeOptionQuantity(opt, -1) : onToggleOption(opt)}
                                                disabled={count === 0}
                                                className="w-6 h-6 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-black flex items-center justify-center disabled:opacity-30 cursor-pointer transition-all"
                                                aria-label={`Diminuir ${opt}`}
                                            >
                                                -
                                            </button>
                                            <span className="w-5 text-center text-xs font-black text-orange-700">{count}</span>
                                            <button
                                                type="button"
                                                onClick={() => onChangeOptionQuantity ? onChangeOptionQuantity(opt, 1) : onToggleOption(opt)}
                                                disabled={totalSelected >= maxSelections}
                                                className="w-6 h-6 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-black flex items-center justify-center disabled:opacity-30 cursor-pointer transition-all"
                                                aria-label={`Aumentar ${opt}`}
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <button
                                    key={opt}
                                    type="button"
                                    onClick={() => onToggleOption(opt)}
                                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-left flex items-center justify-between cursor-pointer ${
                                        isOptSelected 
                                            ? 'bg-orange-600 text-white border-orange-600 shadow-xs' 
                                            : 'bg-white text-gray-800 border-orange-200 hover:bg-orange-100/50'
                                    }`}
                                >
                                    <span>{opt}</span>
                                    {isOptSelected && <span>✓</span>}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default PromotionalUpsellOffer;
