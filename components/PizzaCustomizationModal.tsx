
import React, { useState, useMemo, useEffect } from 'react';
import type { MenuItem, Addon, CartItem, SizeOption, OptionGroup } from '../types';
import OptimizedImage from './OptimizedImage';
import PromotionalUpsellOffer from './PromotionalUpsellOffer';


interface PizzaCustomizationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddToCart: (customizedPizza: CartItem) => void;
    initialPizza: MenuItem;
    allPizzas: MenuItem[];
    allAddons: Addon[];
}

const PizzaCustomizationModal: React.FC<PizzaCustomizationModalProps> = ({
    isOpen,
    onClose,
    onAddToCart,
    initialPizza,
    allPizzas,
    allAddons,
}) => {
    const [selectedSize, setSelectedSize] = useState<SizeOption | null>(null);
    const [firstHalf, setFirstHalf] = useState<MenuItem>(initialPizza);
    const [secondHalf, setSecondHalf] = useState<MenuItem | null>(null);
    const [selectedAddonIds, setSelectedAddonIds] = useState<Set<number>>(new Set());
    const [selectedOptions, setSelectedOptions] = useState<{ [groupId: string]: string[] }>({});
    const [showSecondHalfSelector, setShowSecondHalfSelector] = useState(false);
    const [notes, setNotes] = useState('');
    const [upsellSelected, setUpsellSelected] = useState(false);
    const [selectedUpsellOptions, setSelectedUpsellOptions] = useState<string[]>([]);

    const [isAdding, setIsAdding] = useState(false);

    useEffect(() => {
        setFirstHalf(initialPizza);
        if (initialPizza.sizes && initialPizza.sizes.length > 0) {
            setSelectedSize(initialPizza.sizes[0]);
        } else {
            setSelectedSize({ name: 'Único', price: initialPizza.price });
        }
        setSecondHalf(null);
        setSelectedAddonIds(new Set());
        
        const initialOptions: { [groupId: string]: string[] } = {};
        initialPizza.optionGroups?.forEach(group => {
            const defaults = group.options.filter(o => o.default).map(o => o.name);
            initialOptions[group.id] = defaults;
        });
        setSelectedOptions(initialOptions);

        setShowSecondHalfSelector(false);
        setNotes('');
        setIsAdding(false);
        setUpsellSelected(false);
        const upsellMax = initialPizza.activePromotion?.upsellMaxSelections || 1;
        setSelectedUpsellOptions(
            upsellMax === 1 && initialPizza.activePromotion?.upsellOptions?.[0]
                ? [initialPizza.activePromotion.upsellOptions[0]]
                : []
        );
    }, [initialPizza, isOpen]);

    const handleUpsellOptionToggle = (opt: string) => {
        const max = initialPizza.activePromotion?.upsellMaxSelections || 1;
        setSelectedUpsellOptions(prev => {
            if (max === 1) {
                return [opt];
            }
            if (prev.includes(opt)) {
                return prev.filter(o => o !== opt);
            }
            if (prev.length >= max) {
                return prev;
            }
            return [...prev, opt];
        });
    };

    const handleUpsellOptionQuantityChange = (opt: string, delta: number) => {
        const max = initialPizza.activePromotion?.upsellMaxSelections || 1;
        setSelectedUpsellOptions(prev => {
            if (delta > 0) {
                if (prev.length >= max) return prev;
                return [...prev, opt];
            }
            const idx = prev.lastIndexOf(opt);
            if (idx === -1) return prev;
            const next = [...prev];
            next.splice(idx, 1);
            return next;
        });
    };

    const allowsMultipleFlavors = useMemo(() => {
        if (!selectedSize) return true;
        const name = selectedSize.name.toLowerCase().trim();
        if (
            name.includes('méd') ||
            name.includes('med') ||
            name === 'm' ||
            name.includes('peque') ||
            name.includes('peq') ||
            name === 'p' ||
            name.includes('broto') ||
            name.includes('individual')
        ) {
            return false;
        }
        return true;
    }, [selectedSize]);

    useEffect(() => {
        if (!allowsMultipleFlavors) {
            setSecondHalf(null);
            setShowSecondHalfSelector(false);
        }
    }, [allowsMultipleFlavors]);

    const availableAddons = useMemo(() => {
        return allAddons.filter(addon => firstHalf.availableAddonIds?.includes(addon.id));
    }, [allAddons, firstHalf]);

    const { totalPrice, basePrice } = useMemo(() => {
        if (!selectedSize) return { basePrice: 0, totalPrice: 0 };
        
        const getPriceForSize = (pizza: MenuItem, sizeName: string): number => {
            const sizeOption = pizza.sizes?.find(s => s.name === sizeName);
            return Number(sizeOption ? sizeOption.price : pizza.price);
        };

        const firstHalfPrice = getPriceForSize(firstHalf, selectedSize.name);
        const secondHalfPrice = secondHalf ? getPriceForSize(secondHalf, selectedSize.name) : 0;
        
        const pizzaPrice = secondHalf ? Math.max(firstHalfPrice, secondHalfPrice) : firstHalfPrice;
        
        const addonsPrice = allAddons
            .filter(addon => selectedAddonIds.has(addon.id))
            .reduce((total, addon) => total + Number(addon.price || 0), 0);

        let optionsPrice = 0;
        initialPizza.optionGroups?.forEach(group => {
            const selectedInGroup = selectedOptions[group.id] || [];
            selectedInGroup.forEach(optName => {
                const opt = group.options.find(o => o.name === optName);
                if (opt) optionsPrice += Number(opt.price || 0);
            });
        });

        const upsellAdd = (upsellSelected && initialPizza.activePromotion?.discountType === 'UPSELL') 
            ? Number(initialPizza.activePromotion.upsellPrice) || 0 
            : 0;

        return { 
            basePrice: pizzaPrice, 
            totalPrice: pizzaPrice + addonsPrice + optionsPrice + upsellAdd
        };
    }, [firstHalf, secondHalf, selectedAddonIds, allAddons, selectedSize, selectedOptions, initialPizza.optionGroups, upsellSelected, initialPizza.activePromotion]);
    
    const handleAddonToggle = (addonId: number) => {
        setSelectedAddonIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(addonId)) {
                newSet.delete(addonId);
            } else {
                newSet.add(addonId);
            }
            return newSet;
        });
    };

    const handleSelectSecondHalf = (pizza: MenuItem) => {
        setSecondHalf(pizza);
        setShowSecondHalfSelector(false);
    };

    const handleOptionToggle = (groupId: string, optionName: string, max: number) => {
        setSelectedOptions(prev => {
            const current = prev[groupId] || [];
            const isSelected = current.includes(optionName);
            
            if (isSelected) {
                return { ...prev, [groupId]: current.filter(o => o !== optionName) };
            } else {
                if (max === 1) {
                    return { ...prev, [groupId]: [optionName] };
                }
                if (current.length < max) {
                    return { ...prev, [groupId]: [...current, optionName] };
                }
                return { ...prev, [groupId]: [...current.slice(1), optionName] };
            }
        });
    };

    const isGroupValid = (group: OptionGroup) => {
        const count = (selectedOptions[group.id] || []).length;
        return count >= group.minSelections;
    };

    const upsellOptionsList = initialPizza.activePromotion?.upsellOptions || [];
    const upsellValid = !(
        upsellSelected &&
        initialPizza.activePromotion?.discountType === 'UPSELL' &&
        upsellOptionsList.length > 0 &&
        selectedUpsellOptions.length === 0
    );

    const allGroupsValid = (initialPizza.optionGroups
        ? initialPizza.optionGroups.every(isGroupValid)
        : true) && upsellValid;
    
    const handleAddToCartClick = () => {
        if (!selectedSize || !allGroupsValid) return;

        setIsAdding(true);

        const halves = secondHalf ? [
            { name: firstHalf.name, price: firstHalf.price },
            { name: secondHalf.name, price: secondHalf.price }
        ] : [{ name: firstHalf.name, price: firstHalf.price }];

        const selectedAddons = allAddons.filter(a => selectedAddonIds.has(a.id));
        
        const name = secondHalf
            ? `Pizza Meia ${firstHalf.name} / Meia ${secondHalf.name}`
            : `Pizza ${firstHalf.name}`;

        const cartSelectedOptions: { groupTitle: string, optionName: string, price: number }[] = [];
        initialPizza.optionGroups?.forEach(group => {
            const selected = selectedOptions[group.id] || [];
            selected.forEach(optName => {
                const opt = group.options.find(o => o.name === optName);
                if (opt) {
                    cartSelectedOptions.push({
                        groupTitle: group.title,
                        optionName: opt.name,
                        price: Number(opt.price) || 0
                    });
                }
            });
        });

        if (upsellSelected && initialPizza.activePromotion?.discountType === 'UPSELL') {
            const counts: Record<string, number> = {};
            selectedUpsellOptions.forEach(opt => {
                counts[opt] = (counts[opt] || 0) + 1;
            });
            const formattedUpsell = Object.entries(counts)
                .map(([opt, count]) => (count > 1 ? `${count}x ${opt}` : opt))
                .join(', ');
            cartSelectedOptions.push({
                groupTitle: `🎁 ${initialPizza.activePromotion.upsellTitle || 'Oferta'}`,
                optionName: formattedUpsell || initialPizza.activePromotion.upsellTitle || 'Adicional promocional',
                price: Number(initialPizza.activePromotion.upsellPrice) || 0
            });
        }

        const sortedHalfIds = secondHalf ? [firstHalf.id, secondHalf.id].sort() : [firstHalf.id];
        const sortedAddonIds = Array.from(selectedAddonIds).sort();
        const optionKey = cartSelectedOptions.map(o => `${o.groupTitle}:${o.optionName}`).sort().join('|');
        const cartId = `pizza-${sortedHalfIds.join('-')}_size-${selectedSize.name}_addons-${sortedAddonIds.join('-')}_options-${optionKey}`;

        const customizedPizza: CartItem = {
            id: cartId,
            restaurantId: initialPizza.restaurantId,
            categoryId: initialPizza.categoryId,
            name,
            price: totalPrice,
            basePrice,
            imageUrl: firstHalf.imageUrl,
            quantity: 1,
            description: secondHalf ? 'Pizza com dois sabores' : firstHalf.description,
            halves,
            selectedAddons,
            selectedOptions: cartSelectedOptions.length > 0 ? cartSelectedOptions : undefined,
            sizeName: selectedSize.name,
            notes: notes.trim() || undefined,
        };
        
        setTimeout(() => {
            onAddToCart(customizedPizza);
        }, 300);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[120] flex justify-center items-center p-4" onClick={onClose} aria-modal="true" role="dialog" aria-labelledby="pizza-modal-title">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="p-4 border-b flex justify-between items-center">
                    <h2 id="pizza-modal-title" className="text-xl font-bold text-gray-800">Monte sua Pizza</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl font-bold" aria-label="Fechar">&times;</button>
                </div>

                <div className="overflow-y-auto p-4 space-y-4">
                    <PromotionalUpsellOffer
                        promotion={initialPizza.activePromotion}
                        selected={upsellSelected}
                        onToggle={setUpsellSelected}
                        selectedOptions={selectedUpsellOptions}
                        onToggleOption={handleUpsellOptionToggle}
                        onChangeOptionQuantity={handleUpsellOptionQuantityChange}
                    />

                    {initialPizza.sizes && initialPizza.sizes.length > 0 && (
                        <div>
                            <h3 className="font-bold mb-2">1. Escolha o Tamanho</h3>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {initialPizza.sizes.map(size => (
                                    <label key={size.name} className="flex flex-col items-center p-3 border rounded-lg cursor-pointer has-[:checked]:bg-orange-50 has-[:checked]:border-orange-500">
                                        <input
                                            type="radio"
                                            name="pizza-size"
                                            value={size.name}
                                            checked={selectedSize?.name === size.name}
                                            onChange={() => setSelectedSize(size)}
                                            className="sr-only"
                                        />
                                        <span className="font-bold text-gray-800">{size.name}</span>
                                        <span className="text-sm text-gray-600">R$ {Number(size.price).toFixed(2)}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}
                    
                     <div>
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="font-bold">2. Escolha o(s) Sabor(es)</h3>
                            {!allowsMultipleFlavors && (
                                <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200">
                                    Sabor único ({selectedSize?.name || 'Média'})
                                </span>
                            )}
                        </div>

                        {allowsMultipleFlavors ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="border rounded-lg p-3">
                                    <h3 className="font-bold text-center text-gray-600 text-sm mb-2">1ª Metade</h3>
                                    <div className="flex items-center space-x-3">
                                        <OptimizedImage src={firstHalf.imageUrl || ''} alt={firstHalf.name} className="w-14 h-14 rounded-md object-cover flex-shrink-0" />
                                        <div>
                                            <p className="font-semibold">{firstHalf.name}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="border rounded-lg p-3 flex flex-col justify-center items-center">
                                    <h3 className="font-bold text-center text-gray-600 text-sm mb-2">2ª Metade</h3>
                                    {secondHalf ? (
                                        <div className="w-full">
                                            <div className="flex items-center space-x-3">
                                                <OptimizedImage src={secondHalf.imageUrl || ''} alt={secondHalf.name} className="w-14 h-14 rounded-md object-cover flex-shrink-0" />
                                                <div className="flex-grow">
                                                    <p className="font-semibold">{secondHalf.name}</p>
                                                </div>
                                                <button onClick={() => setSecondHalf(null)} className="text-red-500 hover:text-red-700 text-xl font-bold p-1">&times;</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <button onClick={() => setShowSecondHalfSelector(true)} className="w-full text-center text-orange-600 font-semibold border-2 border-dashed border-gray-300 rounded-lg py-4 hover:bg-orange-50">
                                            + Escolher outro sabor
                                        </button>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="border rounded-lg p-3 bg-gray-50 flex items-center space-x-3">
                                <OptimizedImage src={firstHalf.imageUrl || ''} alt={firstHalf.name} className="w-14 h-14 rounded-md object-cover flex-shrink-0" />
                                <div>
                                    <p className="font-semibold text-gray-800">{firstHalf.name}</p>
                                    <p className="text-xs text-amber-700 font-medium mt-0.5">
                                        Pizzas tamanho {selectedSize?.name || 'Média'} possuem sabor único. Para dividir em 2 sabores (meia-meia), selecione o tamanho Grande.
                                    </p>
                                </div>
                            </div>
                        )}
                     </div>
                    
                    {allowsMultipleFlavors && showSecondHalfSelector && (
                        <div>
                            <h3 className="font-bold mb-2">Escolha o segundo sabor:</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 border rounded-lg bg-gray-50">
                                {allPizzas.filter(p => p.id !== firstHalf.id).map(pizza => (
                                    <div key={pizza.id} onClick={() => handleSelectSecondHalf(pizza)} className="p-2 flex items-center space-x-3 rounded-md hover:bg-gray-200 cursor-pointer">
                                        <OptimizedImage src={pizza.imageUrl || ''} alt={pizza.name} className="w-10 h-10 rounded-md object-cover flex-shrink-0" />
                                        <span className="font-semibold text-sm">{pizza.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    {initialPizza.optionGroups?.map((group, gIdx) => {
                        const isValid = isGroupValid(group);
                        const selectedCount = (selectedOptions[group.id] || []).length;
                        
                        return (
                            <div key={group.id} className="p-4 bg-white rounded-xl shadow-sm border border-gray-100">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                        {group.title}
                                        {group.minSelections > 0 && (
                                            <span className="bg-red-100 text-red-600 text-[10px] px-2 py-0.5 rounded-full font-black uppercase">Obrigatório</span>
                                        )}
                                    </h3>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${isValid ? 'bg-green-50 text-green-600 border-green-200' : 'bg-orange-50 text-orange-600 border-orange-200 animate-pulse'}`}>
                                        {selectedCount} / {group.maxSelections}
                                    </span>
                                </div>

                                <div className="space-y-2">
                                    {group.options.map(option => {
                                        const isSelected = (selectedOptions[group.id] || []).includes(option.name);
                                        
                                        return (
                                            <label key={option.name} className={`flex items-center justify-between p-3 border rounded-lg transition-all cursor-pointer hover:bg-gray-50 ${isSelected ? 'bg-orange-50 border-orange-400 ring-1 ring-orange-400' : 'border-gray-200'}`}>
                                                <div className="flex items-center gap-3">
                                                    <input 
                                                        type={group.maxSelections === 1 ? "radio" : "checkbox"}
                                                        checked={isSelected}
                                                        onChange={() => handleOptionToggle(group.id, option.name, group.maxSelections)}
                                                        className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                                                    />
                                                    <span className={`font-semibold ${isSelected ? 'text-orange-900' : 'text-gray-700'}`}>{option.name}</span>
                                                </div>
                                                {option.price > 0 && (
                                                    <span className="text-sm font-bold text-gray-500">+ R$ {option.price.toFixed(2)}</span>
                                                )}
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}

                    {availableAddons.length > 0 && (
                        <div>
                            <h3 className="font-bold mb-2">3. Adicionais (Opcional)</h3>
                            <div className="space-y-2">
                                {availableAddons.map(addon => (
                                     <label key={addon.id} className="flex items-center justify-between p-3 border rounded-lg cursor-pointer hover:bg-gray-50 has-[:checked]:bg-orange-50 has-[:checked]:border-orange-400">
                                        <div className="flex items-center">
                                            <input
                                                type="checkbox"
                                                checked={selectedAddonIds.has(addon.id)}
                                                onChange={() => handleAddonToggle(addon.id)}
                                                className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                                            />
                                            <span className="ml-3 font-semibold text-gray-700">{addon.name}</span>
                                        </div>
                                        {addon.price > 0 && <span className="font-semibold text-gray-600">+ R$ {Number(addon.price).toFixed(2)}</span>}
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="mt-4">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Observações</label>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Ex: Tirar cebola, borda recheada, etc."
                            className="w-full p-3 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-orange-400 focus:outline-none text-sm"
                            rows={2}
                        />
                    </div>


                </div>

                <div className="p-4 border-t bg-gray-50 flex justify-between items-center">
                    <div className="text-lg font-bold">
                        <span>Total: </span>
                        <span className="text-orange-600">R$ {totalPrice.toFixed(2)}</span>
                    </div>
                    <button 
                        onClick={handleAddToCartClick}
                        disabled={isAdding || !allGroupsValid}
                        className={`font-bold py-3 px-6 rounded-lg transition-all flex items-center gap-2 ${isAdding ? 'bg-green-600 text-white scale-105' : (!allGroupsValid ? 'bg-gray-400 text-gray-200 cursor-not-allowed' : 'bg-orange-600 text-white hover:bg-orange-700')}`}
                    >
                        {isAdding ? (
                            <>
                                <span>Adicionado!</span>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                                </svg>
                            </>
                        ) : (
                            'Adicionar ao Carrinho'
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PizzaCustomizationModal;
