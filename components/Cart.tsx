import React, { useState, useEffect, useRef } from 'react';
import { useCart } from '../hooks/useCart';
import type { Restaurant } from '../types';
import { useAnimation } from '../hooks/useAnimation';
import { useNotification } from '../hooks/useNotification';
import { isRestaurantOpen } from '../utils/restaurantUtils';
import CheckoutModal from './CheckoutModal';
import OptimizedImage from './OptimizedImage';
import { CartUpsellSuggestions } from './CartUpsellSuggestions';


const CartIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.658-.463 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
);

const TrashIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.09-2.134H8.09a2.09 2.09 0 00-2.09 2.134v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
);

const PencilIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
    </svg>
);


const Cart: React.FC<{ restaurant?: Restaurant | null }> = ({ restaurant }) => {
    const { cartItems, updateQuantity, updateItemNotes, removeFromCart, totalPrice, totalItems, clearCart, cartRestaurantId } = useCart();
    const { addToast } = useNotification();
    const { setCartElement } = useAnimation();
    const cartButtonRef = useRef<HTMLButtonElement>(null);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [checkoutRestaurant, setCheckoutRestaurant] = useState<Restaurant | null>(null);
    
    const [activeNoteInputId, setActiveNoteInputId] = useState<string | null>(null);

    const isOpen = restaurant ? isRestaurantOpen(restaurant) : true;

    const isDifferentRestaurant = Boolean(
        restaurant && cartRestaurantId && Number(restaurant.id) !== Number(cartRestaurantId)
    );

    const [isBumping, setIsBumping] = useState(false);
    const prevTotalItems = useRef(totalItems);

    useEffect(() => {
        if (totalItems > prevTotalItems.current) {
            setIsBumping(true);
            const timer = setTimeout(() => setIsBumping(false), 300);
            return () => clearTimeout(timer);
        }
        prevTotalItems.current = totalItems;
    }, [totalItems]);

    useEffect(() => {
        if (cartButtonRef.current) {
            setCartElement(cartButtonRef.current);
        }
        return () => {
            setCartElement(null);
        };
    }, [totalItems, setCartElement]);


    const handleCheckout = () => {
        if (!restaurant) {
            addToast({ message: "Erro: Restaurante não selecionado.", type: 'error' });
            return;
        }
        if (!isOpen) {
            addToast({ message: "Desculpe, o restaurante fechou enquanto você escolhia.", type: 'error' });
            return;
        }
        
        // Block checkout if cart has items from another restaurant
        if (isDifferentRestaurant) {
            addToast({ message: "Seu carrinho contém itens de outro restaurante. Por favor, esvazie o carrinho para pedir aqui.", type: 'error' });
            return;
        }

        setCheckoutRestaurant(restaurant);
        setIsCheckoutOpen(true);
    };

    const modalRestaurant = checkoutRestaurant || restaurant;
    const checkoutModalElement = isCheckoutOpen && modalRestaurant ? (
        <CheckoutModal 
            isOpen={isCheckoutOpen} 
            onClose={() => {
                setIsCheckoutOpen(false);
                setCheckoutRestaurant(null);
                if (cartItems.length === 0) {
                    setIsCartOpen(false);
                }
            }}
            restaurant={modalRestaurant}
        />
    ) : null;

    if (totalItems === 0 && !isCartOpen) {
        return checkoutModalElement;
    }
    
    if (!isCartOpen) {
        return (
            <>
                <div className="fixed bottom-5 right-5 z-[101]">
                    <button
                        ref={cartButtonRef}
                        onClick={() => setIsCartOpen(true)}
                        className={`bg-orange-600 text-white rounded-full shadow-lg p-4 flex items-center justify-center space-x-2 hover:bg-orange-700 transition-all duration-300 ${isBumping ? 'scale-125 rotate-12' : 'scale-100'}`}
                        aria-label={`Abrir carrinho com ${totalItems} itens`}
                    >
                        <CartIcon className="w-8 h-8"/>
                        <span className={`absolute -top-1 -right-1 bg-white text-orange-600 rounded-full text-xs font-bold w-6 h-6 flex items-center justify-center border-2 border-orange-600 transition-transform duration-300 ${isBumping ? 'scale-110' : 'scale-100'}`}>{totalItems}</span>
                    </button>
                </div>
                {checkoutModalElement}
            </>
        )
    }

    return (
        <>
            <div className="fixed inset-0 bg-black bg-opacity-50 z-[101] flex justify-center items-center" onClick={() => setIsCartOpen(false)}>
                <div className="bg-white rounded-lg shadow-xl w-full max-w-md m-4 flex flex-col max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
                    <div className="p-4 border-b flex justify-between items-start gap-4">
                        <div className="flex-grow min-w-0">
                             <h2 className="text-xl font-bold text-gray-800 truncate" title={restaurant ? restaurant.name : 'Seu Pedido'}>
                                {restaurant ? restaurant.name : 'Seu Pedido'}
                            </h2>
                            {restaurant && (
                                <p className="text-xs text-gray-500 truncate" title={restaurant.address}>{restaurant.address}</p>
                            )}
                        </div>
                        <div className="flex items-center space-x-4 flex-shrink-0">
                            {cartItems.length > 0 && (
                                <button 
                                    onClick={clearCart} 
                                    className="text-sm text-orange-600 font-semibold hover:underline flex items-center space-x-1"
                                    aria-label="Limpar todo o carrinho"
                                >
                                    <TrashIcon className="w-4 h-4" />
                                    <span>Limpar</span>
                                </button>
                            )}
                            <button onClick={() => setIsCartOpen(false)} className="text-gray-500 hover:text-gray-800 text-2xl font-bold" aria-label="Fechar carrinho">&times;</button>
                        </div>
                    </div>

                    {isDifferentRestaurant && (
                        <div className="bg-amber-50 border-l-4 border-amber-500 p-3 mx-4 mt-3 rounded-r-lg text-xs flex flex-col gap-2 shadow-sm">
                            <p className="text-amber-800 font-bold flex items-center gap-1.5">
                                <span>⚠️</span>
                                <span>Itens de outro restaurante na sacola</span>
                            </p>
                            <p className="text-amber-700 leading-relaxed">
                                Os produtos atuais no seu carrinho são de outro estabelecimento. Para fazer pedidos em <strong>{restaurant?.name}</strong>, você precisa esvaziar o carrinho atual.
                            </p>
                            <button
                                onClick={() => {
                                    clearCart();
                                    addToast({ message: 'Carrinho esvaziado com sucesso!', type: 'info' });
                                }}
                                className="bg-amber-600 hover:bg-amber-700 text-white font-bold py-1.5 px-3 rounded-lg text-xs w-fit transition-colors shadow-sm"
                            >
                                Esvaziar Sacola e Pedir Aqui
                            </button>
                        </div>
                    )}
                    
                    {cartItems.length === 0 ? (
                        <div className="p-8 text-center text-gray-500 flex-grow flex flex-col justify-center items-center">
                            <CartIcon className="w-16 h-16 mx-auto text-gray-300 mb-4"/>
                            Sua sacola está vazia.
                        </div>
                    ) : (
                        <div className="overflow-y-auto p-4 flex-grow space-y-6">
                            {cartItems.map(item => {
                                const hasNotes = item.notes && item.notes.trim().length > 0;
                                const isNoteOpen = hasNotes || activeNoteInputId === item.id;

                                return (
                                <div key={item.id} className="flex flex-col space-y-2 border-b pb-4 last:border-b-0 last:pb-0">
                                    <div className="flex items-start space-x-4">
                                        <OptimizedImage src={item.imageUrl} alt={item.name} className="w-16 h-16 rounded-md flex-shrink-0" />
                                        <div className="flex-grow">
                                            <p className="font-semibold text-gray-800">
                                                {item.name} {item.sizeName && `(${item.sizeName})`}
                                            </p>
                                            {item.halves && item.halves.length > 1 && (
                                                <p className="text-xs text-gray-500 pl-1">
                                                    (Meia {item.halves.map(h => h.name).join(' / Meia ')})
                                                </p>
                                            )}
                                            {item.selectedOptions && item.selectedOptions.length > 0 && (
                                                <ul className="text-xs text-blue-600 font-semibold pl-1 mt-1 space-y-0.5">
                                                    {item.selectedOptions.map((opt, idx) => (
                                                        <li key={idx}>
                                                            • {opt.groupTitle}: {opt.optionName} {opt.price > 0 && `(+ R$ ${opt.price.toFixed(2)})`}
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                            {item.selectedAddons && item.selectedAddons.length > 0 && (
                                                <ul className="text-xs text-gray-500 pl-1 mt-1">
                                                    {item.selectedAddons.map(addon => (
                                                        <li key={addon.id}>
                                                            + {addon.name} {addon.price > 0 && `(R$ ${addon.price.toFixed(2)})`}
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}

                                             {item.originalPrice ? (
                                                <div className="flex items-baseline gap-2 mt-1">
                                                    <p className="text-sm text-orange-600 font-bold">R$ {item.price.toFixed(2)}</p>
                                                    <p className="text-xs text-gray-500 line-through">R$ {item.originalPrice.toFixed(2)}</p>
                                                </div>
                                            ) : (
                                                <p className="text-sm text-orange-600 font-bold mt-1">R$ {item.price.toFixed(2)}</p>
                                            )}
                                        </div>
                                        <div className="flex flex-col items-end space-y-2">
                                            <button onClick={() => removeFromCart(item.id)} className="text-gray-400 hover:text-red-500" aria-label={`Remover ${item.name}`}>
                                                <TrashIcon className="w-5 h-5"/>
                                            </button>
                                            <div className="flex items-center space-x-2 flex-shrink-0 bg-gray-100 rounded-lg p-1">
                                                <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-6 h-6 flex items-center justify-center text-lg font-bold text-gray-600 hover:bg-white rounded">-</button>
                                                <span className="font-bold w-4 text-center text-sm">{item.quantity}</span>
                                                <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-6 h-6 flex items-center justify-center text-lg font-bold text-gray-600 hover:bg-white rounded">+</button>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="pl-20"> 
                                        {!isNoteOpen ? (
                                            <button 
                                                onClick={() => setActiveNoteInputId(item.id)}
                                                className="text-xs text-blue-600 hover:text-blue-800 flex items-center space-x-1 font-medium"
                                            >
                                                <PencilIcon className="w-3 h-3" />
                                                <span>Adicionar observação</span>
                                            </button>
                                        ) : (
                                            <textarea
                                                placeholder="Ex: Sem cebola, bem passado..."
                                                value={item.notes || ''}
                                                onChange={(e) => updateItemNotes(item.id, e.target.value)}
                                                className="w-full text-xs p-2 border rounded-md bg-gray-50 focus:bg-white focus:ring-1 focus:ring-orange-300 outline-none resize-none"
                                                rows={2}
                                                autoFocus={activeNoteInputId === item.id && !hasNotes} 
                                            />
                                        )}
                                    </div>
                                </div>
                            )})}
                            {restaurant && !isDifferentRestaurant && <CartUpsellSuggestions restaurantId={restaurant.id} />}
                        </div>
                    )}

                    {cartItems.length > 0 && (
                         <div className="p-4 border-t bg-gray-50 rounded-b-lg">
                            <button
                                onClick={handleCheckout}
                                disabled={!isOpen || isDifferentRestaurant}
                                className={`w-full text-white font-bold py-3 px-4 rounded-lg transition-all flex justify-between items-center ${
                                    isDifferentRestaurant
                                        ? 'bg-amber-600 hover:bg-amber-700'
                                        : isOpen 
                                            ? 'bg-orange-600 hover:bg-orange-700' 
                                            : 'bg-gray-400 cursor-not-allowed shadow-inner'
                                }`}
                            >
                                <span>
                                    {isDifferentRestaurant 
                                        ? 'Itens de outro restaurante' 
                                        : isOpen ? 'Finalizar Pedido' : 'Restaurante Fechado'}
                                </span>
                                <span>R$ {totalPrice.toFixed(2)}</span>
                            </button>
                            {isDifferentRestaurant ? (
                                <p className="text-[11px] text-amber-700 font-bold mt-2 text-center">
                                    Esvazie o carrinho para poder finalizar compras neste restaurante.
                                </p>
                            ) : !isOpen && (
                                <p className="text-[10px] text-red-500 font-bold mt-2 text-center">Infelizmente este restaurante encerrou o expediente.</p>
                            )}
                        </div>
                    )}
                </div>
            </div>
            {checkoutModalElement}
        </>
    );
};

export default Cart;