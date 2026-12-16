import React, { useState, useEffect, useMemo, useRef } from 'react';
import type { Restaurant, Coupon, Order, CartItem } from '../types';
import { useCart } from '../hooks/useCart';
import { useNotification } from '../hooks/useNotification';
import { checkIfMensalista, getMensalistaByPhone, getMensalistaById, updateMensalista } from '../services/mensalistaService';
import { createOrder, type NewOrderData } from '../services/orderService';
import { validateCouponByCode, fetchCouponsForRestaurant, fetchCustomerLoyalty } from '../services/databaseService';
import { supabase } from '../services/api';
import { isRestaurantOpen } from '../utils/restaurantUtils';
import Spinner from './Spinner';
import OptimizedImage from './OptimizedImage';
import { triggerHapticFeedback } from '../utils/haptic';

const CheckCircleIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
    </svg>
);
const UserIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.507 15.324a3.75 3.75 0 011.084-3.515 11.25 11.25 0 00-4.06-1.17 11.25 11.25 0 0111.25 0 11.25 11.25 0 00-4.06 1.17c.213.914.249 1.87.11 2.766a3.75 3.75 0 01-.235.485 3.75 3.75 0 01-1.084 3.515A11.25 11.25 0 0012 21a11.25 11.25 0 008.25-3.676 3.75 3.75 0 01-1.084-3.515c-.139-.896-.103-1.852.11-2.766z" />
    </svg>
);
const CreditCardIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15A2.25 2.25 0 002.25 6.75v10.5A2.25 2.25 0 004.5 19.5z" />
    </svg>
);
const ShoppingBagIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.658-.463 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
);
const ClipboardIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v3.043c0 .317-.135.619-.372.83h-9.312a1.125 1.125 0 01-1.125-1.125v-3.043c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
    </svg>
);
const TruckIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
    </svg>
);
const StoreIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 0 1 .75-.75h3a.75.75 0 0 1 .75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 0 0 3.75-.615A2.993 2.993 0 0 0 9.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 0 0 2.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 0 0 3.75.614m-16.5 0a3.004 3.004 0 0 1-.621-4.72l1.189-1.19A1.5 1.5 0 0 1 5.378 3h13.243a1.5 1.5 0 0 1 1.06.44l1.19 1.189a3 3 0 0 1-.621 4.72m-13.5 8.65h3.75a.75.75 0 0 0 .75-.75V13.5a.75.75 0 0 0-.75-.75H6.75a.75.75 0 0 0-.75.75v3.75c0 .415.336.75.75.75Z" />
    </svg>
);
const LeafIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path fillRule="evenodd" d="M12.963 2.286a.75.75 0 00-1.071-.136 9.742 9.742 0 00-3.539 6.177 7.547 7.547 0 01-1.705-1.715.75.75 0 00-1.152-.082A9 9 0 1015.68 4.534a7.46 7.46 0 01-2.717-2.248zM15.75 14.25a3.75 3.75 0 11-7.313-1.172c.628.465 1.35.81 2.133 1a5.99 5.99 0 011.925-3.545 3.75 3.75 0 013.255 3.717z" clipRule="evenodd" />
    </svg>
);
const WhatsAppIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
    </svg>
);

interface CheckoutModalProps {
    isOpen: boolean;
    onClose: () => void;
    restaurant: Restaurant;
}

type CheckoutStep = 'SUMMARY' | 'DETAILS' | 'PIX_PAYMENT' | 'CARD_REDIRECT' | 'SUCCESS';
type DeliveryMethod = 'DELIVERY' | 'PICKUP';

const isCardOnlineMethod = (method?: string) => {
    const m = (method || '').toLowerCase();
    return m.includes('mercado pago') && m.includes('cartão');
};

const steps: { id: CheckoutStep; title: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'SUMMARY', title: 'Resumo', icon: ShoppingBagIcon },
    { id: 'DETAILS', title: 'Dados e Pagamento', icon: UserIcon },
    { id: 'PIX_PAYMENT', title: 'Pagar com Pix', icon: CreditCardIcon },
    { id: 'CARD_REDIRECT', title: 'Mercado Pago', icon: CreditCardIcon },
    { id: 'SUCCESS', title: 'Confirmado', icon: CheckCircleIcon },
];

const normalizeOrder = (data: any): Order => {
    const wantsSachets = data.customer_address?.wantsSachets === true;
    return {
        id: data.id, order_number: data.order_number, timestamp: data.timestamp || data.created_at, status: data.status,
        customerName: data.customer_name, customerPhone: data.customer_phone, customerAddress: data.customer_address,
        wantsSachets: wantsSachets, items: data.items, totalPrice: data.total_price, restaurantId: data.restaurant_id,
        restaurantName: data.restaurant_name, restaurantAddress: data.restaurant_address, restaurantPhone: data.restaurant_phone,
        paymentMethod: data.payment_method, couponCode: data.coupon_code, discountAmount: data.discount_amount,
        subtotal: data.subtotal, deliveryFee: data.delivery_fee, payment_id: data.payment_id,
        payment_details: data.payment_details,
        paymentStatus: data.payment_status || 'paid'
    };
};

const formatOrderDetailsForWhatsApp = (order: Order): string => {
    const displayOrderNum = order.order_number 
        ? `#${String(order.order_number).padStart(3, '0')}`
        : `#${order.id.substring(order.id.length - 4).toUpperCase()}`;
    let detailsMessage = `\n\n--- DETALHES DO PEDIDO ${displayOrderNum} ---\n`;
    detailsMessage += `*Itens:*\n`;
    order.items.forEach((item: CartItem) => {
        let itemLine = `- ${item.quantity}x ${item.name}`;
        if (item.sizeName && item.sizeName !== 'Único') itemLine += ` (${item.sizeName})`;
        itemLine += ` (R$ ${item.price.toFixed(2)})`;
        detailsMessage += `${itemLine}\n`;
        if (item.selectedOptions && item.selectedOptions.length > 0) {
            item.selectedOptions.forEach(opt => {
                detailsMessage += `  _ + ${opt.optionName} ${opt.price > 0 ? `(R$ ${opt.price.toFixed(2)})` : ''}_\n`;
            });
        }
        if (item.selectedAddons && item.selectedAddons.length > 0) {
            item.selectedAddons.forEach(addon => {
                detailsMessage += `  _ + ${addon.name} ${addon.price > 0 ? `(R$ ${addon.price.toFixed(2)})` : ''}_\n`;
            });
        }
        if (item.notes) {
            detailsMessage += `  _ OBS: ${item.notes}_\n`;
        }
    });
    detailsMessage += `\n*Totais:*\n`;
    detailsMessage += `Subtotal: R$ ${Number(order.subtotal || 0).toFixed(2)}\n`;
    if (order.deliveryFee && Number(order.deliveryFee) > 0) {
        detailsMessage += `Entrega: R$ ${Number(order.deliveryFee).toFixed(2)}\n`;
    }
    if (order.discountAmount && Number(order.discountAmount) > 0) {
        detailsMessage += `Desconto (${order.couponCode || 'Cupom'}): - R$ ${Number(order.discountAmount).toFixed(2)}\n`;
    }
    detailsMessage += `*TOTAL: R$ ${order.totalPrice.toFixed(2)}*\n\n`;
    detailsMessage += `*Pagamento:* ${order.paymentMethod}\n`;
    if (order.wantsSachets === false) {
        detailsMessage += `_Cliente solicitou *NÃO ENVIAR SACHÊS/TALHERES*._\n`;
    }
    if (order.customerAddress && order.customerAddress.street !== 'Retirada no Local') {
        detailsMessage += `*Endereço:* ${order.customerAddress.street}, ${order.customerAddress.number}`;
        if (order.customerAddress.complement) detailsMessage += ` - ${order.customerAddress.complement}`;
        detailsMessage += `\nBairro: ${order.customerAddress.neighborhood}\n`;
    } else {
        detailsMessage += `*Retirada no Balcão.*\n`;
    }
    detailsMessage += `---------------------------------`;
    return detailsMessage;
};

const CheckoutModal: React.FC<CheckoutModalProps> = ({ isOpen, onClose, restaurant }) => {
    const { cartItems, totalPrice, clearCart } = useCart();
    const { addToast } = useNotification();
    const [currentStep, setCurrentStep] = useState<CheckoutStep>('SUMMARY');
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [paymentMethod, setPaymentMethod] = useState(''); 
    const [changeFor, setChangeFor] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isSubmittingRef = useRef(false); // <--- Adicionado para proteger contra cliques duplos
    const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(restaurant?.disableDelivery ? 'PICKUP' : 'DELIVERY');

    useEffect(() => {
        if (restaurant?.disableDelivery) {
            setDeliveryMethod('PICKUP');
        }
    }, [restaurant?.disableDelivery]);

    const [wantsSachets, setWantsSachets] = useState(false);
    const [address, setAddress] = useState({
        zipCode: '37810-000', 
        street: '',
        number: '',
        neighborhood: '',
        complement: '',
    });
    const [pixData, setPixData] = useState<{ qrCode: string; qrCodeBase64: string } | null>(null);
    const [pixError, setPixError] = useState<string | null>(null);
    const [isManualPix, setIsManualPix] = useState(false);
    const [activePixOrderId, setActivePixOrderId] = useState<string | null>(null);
    const [mpCheckoutUrl, setMpCheckoutUrl] = useState<string | null>(null);
    const [cardProError, setCardProError] = useState<string | null>(null);
    const [countdown, setCountdown] = useState(300);
    const countdownIntervalRef = useRef<number | null>(null);
    const pixChannelRef = useRef<any>(null);
    const pixPollingRef = useRef<number | null>(null);
    const mpRedirectTimerRef = useRef<number | null>(null);
    const whatsappTriggeredRef = useRef(false);
    const pixVerifiedRef = useRef(false);
    const [couponCodeInput, setCouponCodeInput] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
    const [hasAvailableCoupons, setHasAvailableCoupons] = useState(false);

    const [isMensalista, setIsMensalista] = useState(false);
    const [mensalistaId, setMensalistaId] = useState<string | undefined>(undefined);
    
    const [customerLoyalty, setCustomerLoyalty] = useState<any | null>(null);
    const [loyaltyRedeemed, setLoyaltyRedeemed] = useState(false);
    
    const [knownCustomers, setKnownCustomers] = useState<Record<string, { phone: string, address: any }>>({});
    const [highlightFields, setHighlightFields] = useState(false);
    const [stepTransitionLock, setStepTransitionLock] = useState(false);
    const [successfulOrder, setSuccessfulOrder] = useState<Order | null>(null);
    
    const deliveryMethodRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            const loaded: Record<string, { phone: string, address: any }> = {};
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith('customerData-')) {
                    try {
                        const rawName = key.replace('customerData-', '');
                        const data = JSON.parse(localStorage.getItem(key) || '{}');
                        if (data.phone && data.address) {
                            loaded[rawName.toLowerCase()] = data;
                        }
                    } catch (e) { console.error("Error loading data", e); }
                }
            }
            setKnownCustomers(loaded);

            const lastData = localStorage.getItem('guarafood-last-customer');
            if (lastData) {
                try {
                    const parsed = JSON.parse(lastData);
                    setCustomerName(parsed.name || '');
                    setCustomerPhone(parsed.phone || '');
                    if (parsed.address) setAddress(parsed.address);
                    setHighlightFields(true);
                    setTimeout(() => setHighlightFields(false), 2000);
                } catch (e) { console.error("Error parsing last customer", e); }
            }
        }
    }, [isOpen]);

    const saveCustomerDataLocally = (name: string, phone: string, addr: any) => {
        if (!name || name.length < 3) return;
        const customerPayload = { phone, address: addr, name, lastUpdated: new Date().toISOString() };
        localStorage.setItem(`customerData-${name.toLowerCase().trim()}`, JSON.stringify(customerPayload));
        localStorage.setItem('guarafood-last-customer', JSON.stringify(customerPayload));
    };

    const handleNameChange = (val: string) => {
        setCustomerName(val);
        const searchName = val.toLowerCase().trim();
        const matched = knownCustomers[searchName];

        if (matched) {
            setCustomerPhone(matched.phone);
            setAddress({ ...matched.address, zipCode: matched.address.zipCode || '37810-000' });
            setHighlightFields(true);
            setTimeout(() => setHighlightFields(false), 2000);
            addToast({ message: "Dados recuperados!", type: 'success', duration: 1000 });
        }
    };

    const handleNameBlur = () => {
        if (customerName.length >= 3) {
            setTimeout(() => {
                deliveryMethodRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 100);
        }
    };

    const isOpenNow = isRestaurantOpen(restaurant);

    const paymentOptions = useMemo(() => {
        let options = restaurant.paymentGateways && restaurant.paymentGateways.length > 0 
            ? [...restaurant.paymentGateways] 
            : ["Pix", "Cartão de Crédito", "Cartão de Débito", "Cartão Alelo (Voucher)", "Dinheiro"];
            
        // Remove "Fiado / Conta" if it exists
        options = options.filter(opt => opt !== "Fiado / Conta");

        // Ensure "Mensalista" is included only if enabled
        if (restaurant.hasMensalistas) {
            if (!options.includes("Mensalista")) {
                options.push("Mensalista");
            }
        } else {
            options = options.filter(opt => opt !== "Mensalista");
        }

        // Cartão Online (Mercado Pago) só fica visível se o restaurante usa Mercado Pago e tem Access Token configurado
        const hasMpConfigured = Boolean(
            restaurant.hasPixConfigured ||
            (restaurant.mercado_pago_credentials?.accessToken && restaurant.mercado_pago_credentials.accessToken.trim().length > 0)
        );
        if (restaurant.selectedPaymentGateway === 'asaas' || !hasMpConfigured) {
            options = options.filter(opt => !isCardOnlineMethod(opt));
        }

        return options;
    }, [restaurant]);

    const resetState = () => {
        setCurrentStep('SUMMARY');
        setPaymentMethod(''); // FIX: Inicia vazio para forçar escolha do cliente
        setChangeFor('');
        setIsSubmitting(false);
        isSubmittingRef.current = false;
        setCouponCodeInput('');
        setAppliedCoupon(null);
        setFormError(null);
        setPixData(null);
        setPixError(null);
        setIsManualPix(false);
        setActivePixOrderId(null);
        whatsappTriggeredRef.current = false;
        pixVerifiedRef.current = false;
        setMpCheckoutUrl(null);
        setCardProError(null);
        setWantsSachets(false); 
        setCountdown(300);
        setDeliveryMethod(restaurant?.disableDelivery ? 'PICKUP' : 'DELIVERY');
        setStepTransitionLock(false);
        setSuccessfulOrder(null);
        setMensalistaId(undefined);
        setCustomerLoyalty(null);
        setLoyaltyRedeemed(false);
        if (mpRedirectTimerRef.current) {
            clearTimeout(mpRedirectTimerRef.current);
            mpRedirectTimerRef.current = null;
        }
        if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
        }
        if (pixPollingRef.current) {
            clearInterval(pixPollingRef.current);
            pixPollingRef.current = null;
        }
        if (pixChannelRef.current) {
            pixChannelRef.current.unsubscribe();
            pixChannelRef.current = null;
        }
    };

    useEffect(() => {
        const check = async () => {
            if (customerPhone.length >= 8) {
                const mensalista = await getMensalistaByPhone(customerPhone, restaurant.id);
                const isM = !!mensalista;
                setIsMensalista(isM);
                setMensalistaId(mensalista?.id);
                if (isM) {
                    setPaymentMethod('Mensalista');
                } else if (paymentMethod === 'Mensalista') {
                    setPaymentMethod('');
                }
                
                if (restaurant.loyaltyProgram?.active) {
                    const loyalty = await fetchCustomerLoyalty(restaurant.id, customerPhone);
                    setCustomerLoyalty(loyalty);
                    if (!loyalty || loyalty.points < restaurant.loyaltyProgram.rewardThreshold) {
                         setLoyaltyRedeemed(false);
                    }
                } else {
                    setCustomerLoyalty(null);
                    setLoyaltyRedeemed(false);
                }
            } else {
                setIsMensalista(false);
                setMensalistaId(undefined);
                setCustomerLoyalty(null);
                setLoyaltyRedeemed(false);
                if (paymentMethod === 'Mensalista') {
                    setPaymentMethod('');
                }
            }
        };
        check();
    }, [customerPhone, restaurant.id]);

    useEffect(() => {
        if (isOpen) {
            resetState();
            const checkCoupons = async () => {
                try {
                    const coupons = await fetchCouponsForRestaurant(restaurant.id);
                    const hasActive = coupons.some(c => {
                        const now = new Date();
                        const expirationDate = new Date(c.expirationDate);
                        expirationDate.setHours(23, 59, 59, 999);
                        return c.isActive && now <= expirationDate;
                    });
                    setHasAvailableCoupons(hasActive);
                } catch (e) { console.error("Failed to check coupons", e); }
            };
            checkCoupons();
        }
    }, [isOpen, restaurant.id]);

    const { finalPrice, discountAmount } = useMemo(() => {
        const totalNum = Number(totalPrice || 0);
        let discount = 0;
        
        if (appliedCoupon) {
            discount += appliedCoupon.discountType === 'PERCENTAGE' ? totalNum * (Number(appliedCoupon.discountValue) / 100) : Number(appliedCoupon.discountValue);
        }
        
        if (loyaltyRedeemed && restaurant.loyaltyProgram) {
            if (restaurant.loyaltyProgram.rewardType === 'FIXED_DISCOUNT') {
                discount += Number(restaurant.loyaltyProgram.rewardValue);
            } else if (restaurant.loyaltyProgram.rewardType === 'PERCENTAGE_DISCOUNT') {
                discount += totalNum * (Number(restaurant.loyaltyProgram.rewardValue) / 100);
            }
        }
        
        return { finalPrice: Math.max(0, totalNum - discount), discountAmount: discount };
    }, [totalPrice, appliedCoupon, loyaltyRedeemed, restaurant.loyaltyProgram]);

    const hasFreeDeliveryPromo = cartItems.some(item => item.includeFreeDelivery === true);
    const effectiveDeliveryFee = (deliveryMethod === 'PICKUP' || hasFreeDeliveryPromo) ? 0 : Number(restaurant.deliveryFee || 0);
    const finalPriceWithFee = Number(finalPrice) + Number(effectiveDeliveryFee);
    
    const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setAddress(prev => ({ ...prev, [name]: value }));
    };
    
    const handleApplyCoupon = async () => {
        if (!couponCodeInput.trim()) { setFormError("Por favor, insira um código."); return; }
        setIsApplyingCoupon(true);
        setFormError(null);
        setAppliedCoupon(null);
        try {
            const coupon = await validateCouponByCode(couponCodeInput, restaurant.id);
            if (!coupon || !coupon.isActive || new Date(coupon.expirationDate) < new Date()) throw new Error("Cupom inválido ou expirado.");
            if (coupon.minOrderValue && Number(totalPrice) < Number(coupon.minOrderValue)) throw new Error(`Pedido mínimo de R$ ${Number(coupon.minOrderValue).toFixed(2)}.`);
            setAppliedCoupon(coupon);
            addToast({ message: 'Cupom aplicado!', type: 'success' });
        } catch (err: any) { setFormError(err.message); } finally { setIsApplyingCoupon(false); }
    };

    const handleRemoveCoupon = () => {
        setAppliedCoupon(null);
        setCouponCodeInput('');
        setFormError(null);
    };

    const persistOrderIdGlobally = (orderId: string) => {
        try {
            const active = JSON.parse(localStorage.getItem('guarafood-active-orders') || '[]');
            if (!active.includes(orderId)) {
                active.push(orderId);
                localStorage.setItem('guarafood-active-orders', JSON.stringify(active));
            }
            const historyIds = JSON.parse(localStorage.getItem('guarafood-order-history-ids') || '[]');
            if (!historyIds.includes(orderId)) {
                historyIds.push(orderId);
                localStorage.setItem('guarafood-order-history-ids', JSON.stringify(historyIds));
            }
        } catch (e) {
            console.error("Failed to persist order ID", e);
        }
    };

    const handlePixPayment = async (orderData: NewOrderData) => {
        setIsSubmitting(true);
        setPixError(null);
        saveCustomerDataLocally(customerName, customerPhone, address);

        try {
            const response = await supabase.functions.invoke('create-payment', {
                body: { restaurantId: restaurant.id, orderData },
            });
            
            if (response.error) throw new Error(response.error.message || "Falha na conexão");
            if (response.data && response.data.error) throw new Error(response.data.error);

            const { orderId, qrCode, qrCodeBase64 } = response.data;
            pixVerifiedRef.current = false;
            setPixData({ qrCode, qrCodeBase64 });
            setActivePixOrderId(orderId);
            setCurrentStep('PIX_PAYMENT');
            persistOrderIdGlobally(orderId);
            clearCart();

            countdownIntervalRef.current = window.setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        if (countdownIntervalRef.current) {
                            clearInterval(countdownIntervalRef.current);
                            countdownIntervalRef.current = null;
                        }
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            const channel = supabase.channel(`order-status:${orderId}`);
            pixChannelRef.current = channel;
            channel.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` },
                (payload) => {
                    const updatedOrder = payload.new;
                    if (updatedOrder.status === 'Novo Pedido' || updatedOrder.payment_status === 'paid' || (updatedOrder.status !== 'Aguardando Pagamento' && updatedOrder.status !== 'Cancelado')) {
                        promotePixToSuccess(updatedOrder);
                    }
                }
            ).subscribe();

            // Polling de backup a cada 3 segundos
            pixPollingRef.current = window.setInterval(() => {
                verifyAndPromotePixOrder(orderId);
            }, 3000);

        } catch (err: any) {
            console.error("Pix Auto Error:", err);
            const errMsg = typeof err?.message === 'string' ? err.message : '';
            const isGatewayNotConfigured = errMsg.includes('não configurad');

            // Só usa Pix Manual se o restaurante NÃO tiver gateway automático configurado.
            // Nunca cria pedido antecipado antes do cliente confirmar o pagamento.
            if (restaurant.manualPixKey && isGatewayNotConfigured) {
                setPixError(null);
                setIsManualPix(true);
                setCurrentStep('PIX_PAYMENT');
            } else {
                setIsManualPix(false);
                setPixError(`Erro ao gerar Pix: ${errMsg || 'Falha de comunicação'}. Tente novamente ou escolha outra forma.`);
                setCurrentStep('PIX_PAYMENT');
            }
        } finally {
            setIsSubmitting(false);
            isSubmittingRef.current = false;
        }
    };

    const handleCardProPayment = async (orderData: NewOrderData) => {
        setIsSubmitting(true);
        setCardProError(null);
        setMpCheckoutUrl(null);
        saveCustomerDataLocally(customerName, customerPhone, address);

        try {
            const cleanReturnUrl = `${window.location.origin}${window.location.pathname}`;
            const response = await supabase.functions.invoke('create-payment', {
                body: {
                    restaurantId: restaurant.id,
                    orderData,
                    paymentType: 'card_pro',
                    returnUrl: cleanReturnUrl,
                },
            });

            if (response.error) throw new Error(response.error.message || "Falha na conexão");
            if (response.data && response.data.error) throw new Error(response.data.error);

            const { orderId, initPoint } = response.data;
            if (!orderId || !initPoint) {
                throw new Error("O Mercado Pago não retornou o link de pagamento.");
            }

            persistOrderIdGlobally(orderId);
            clearCart();
            try {
                localStorage.setItem('guarafood-pending-mp-checkout', JSON.stringify({
                    orderId,
                    restaurantId: restaurant.id,
                    initPoint,
                    createdAt: Date.now()
                }));
            } catch (storageErr) {
                console.warn("Erro ao salvar checkout pendente:", storageErr);
            }

            setMpCheckoutUrl(initPoint);
            setCurrentStep('CARD_REDIRECT');

            // Escuta caso o pagamento seja confirmado em paralelo
            const channel = supabase.channel(`order-card-status:${orderId}`);
            pixChannelRef.current = channel;
            channel.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` },
                (payload) => {
                    const updatedOrder = payload.new;
                    if (updatedOrder.status === 'Novo Pedido' || updatedOrder.payment_status === 'paid' || (updatedOrder.status !== 'Aguardando Pagamento' && updatedOrder.status !== 'Cancelado')) {
                        if (mpRedirectTimerRef.current) clearTimeout(mpRedirectTimerRef.current);
                        if (pixChannelRef.current) {
                            try { pixChannelRef.current.unsubscribe(); } catch {}
                            pixChannelRef.current = null;
                        }
                        try { localStorage.removeItem('guarafood-pending-mp-checkout'); } catch {}
                        setSuccessfulOrder(normalizeOrder(updatedOrder));
                        setCurrentStep('SUCCESS');
                        clearCart();
                    }
                }
            ).subscribe();

            // Redireciona na mesma aba para o ambiente seguro do Mercado Pago
            mpRedirectTimerRef.current = window.setTimeout(() => {
                window.location.assign(initPoint);
            }, 600);

        } catch (err: any) {
            console.error("Card Pro Error:", err);
            setCardProError(err.message || "Erro ao iniciar pagamento com cartão no Mercado Pago.");
            setCurrentStep('CARD_REDIRECT');
        } finally {
            setIsSubmitting(false);
            isSubmittingRef.current = false;
        }
    };

    const handlePayOnDelivery = async (orderData: NewOrderData) => {
        setIsSubmitting(true);
        saveCustomerDataLocally(customerName, customerPhone, address);

        try {
            if (orderData.paymentMethod === 'Mensalista' && orderData.mensalistaId) {
                const mensalista = await getMensalistaById(orderData.mensalistaId);
                if (mensalista) {
                    await updateMensalista(mensalista.id, {
                        ...mensalista,
                        balance: mensalista.balance + orderData.totalPrice
                    });
                }
            }
            const order = await createOrder(orderData);
            setSuccessfulOrder(order);
            persistOrderIdGlobally(order.id);
            addToast({ message: 'Pedido enviado!', type: 'success' });
            clearCart();
            setCurrentStep('SUCCESS');
        } catch (err: any) {
            console.error('Failed to create order:', err);
            const errorMessage = err.message || 'Erro desconhecido';
            addToast({ message: `Erro ao enviar pedido: ${errorMessage}`, type: 'error' });
        } finally {
            setIsSubmitting(false);
            isSubmittingRef.current = false;
        }
    };

    function buildOrderData(paymentMethodOverride?: string, finalPaymentMethodCalculated?: string): NewOrderData {
        const customerAddress = deliveryMethod === 'PICKUP' 
            ? { zipCode: '00000-000', street: 'Retirada no Local', number: 'S/N', neighborhood: restaurant.name, complement: 'Cliente irá buscar' }
            : { zipCode: address.zipCode, street: address.street, number: address.number, neighborhood: address.neighborhood, complement: address.complement };

        let finalCartItems = [...cartItems];
        let pointsRedeemed = 0;
        let finalCouponCode = appliedCoupon?.code;
        
        if (loyaltyRedeemed && restaurant.loyaltyProgram) {
             pointsRedeemed = restaurant.loyaltyProgram.rewardThreshold;
             if (restaurant.loyaltyProgram.rewardType === 'FREE_ITEM') {
                  finalCartItems.push({
                      id: 'loyalty-reward',
                      name: `🎁 ${restaurant.loyaltyProgram.rewardItemName || 'Item Grátis'} (Fidelidade)`,
                      price: 0,
                      basePrice: 0,
                      imageUrl: '',
                      quantity: 1,
                      description: 'Recompensa de Fidelidade'
                  });
             } else {
                  finalCouponCode = finalCouponCode ? `${finalCouponCode} + Fidelidade` : 'Fidelidade Recompensa';
             }
        }

        const changeValue = parseFloat(changeFor.replace(',', '.').trim());
        const pm = finalPaymentMethodCalculated || paymentMethodOverride || paymentMethod;

        return {
            customerName, customerPhone, items: finalCartItems, totalPrice: Number(finalPriceWithFee), subtotal: Number(totalPrice),
            discountAmount: Number(discountAmount), couponCode: finalCouponCode, deliveryFee: Number(effectiveDeliveryFee), restaurantId: restaurant.id,
            restaurantName: restaurant.name, restaurantAddress: restaurant.address, restaurantPhone: restaurant.phone,
            paymentMethod: pm, customerAddress, wantsSachets, 
            changeFor: (!isNaN(changeValue) && changeValue > 0) ? changeValue : undefined, 
            mensalistaId, pointsRedeemed,
            status: pm.toLowerCase().includes('pix') ? 'Aguardando Pagamento' : 'Novo Pedido',
            paymentStatus: pm.toLowerCase().includes('pix') ? 'pending' : 'paid',
            preorderInfo: restaurant.hasPreorderMode 
                ? `ENTREGA PROGRAMADA: ${restaurant.preorderDeliveryDay || 'Data Combinada'} • ${restaurant.preorderDeliveryTime || ''}`
                : undefined,
        };
    }

    const handleConfirmManualPix = async () => {
        if (isSubmittingRef.current) return;
        isSubmittingRef.current = true;
        const orderData = buildOrderData("Pix (Comprovante via WhatsApp)");
        orderData.status = 'Aguardando Pagamento';
        orderData.paymentStatus = 'pending';
        await handlePayOnDelivery(orderData);
    };

    const handleSubmitDetails = async (e: React.FormEvent) => {
        e.preventDefault();
        triggerHapticFeedback();
        if (isSubmittingRef.current || currentStep !== 'DETAILS' || stepTransitionLock) return;
        
        isSubmittingRef.current = true;
        setIsSubmitting(true);
        
        if (!isOpenNow) { setIsSubmitting(false); isSubmittingRef.current = false; addToast({ message: "O restaurante acabou de fechar.", type: 'error' }); return; }
        if (!customerName || !customerPhone || !paymentMethod) { 
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            setFormError('Por favor, preencha seu nome, telefone e selecione uma forma de pagamento.'); 
            return; 
        }
        if (paymentMethod === 'Mensalista' && !mensalistaId) {
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            setFormError('Por favor, insira um telefone válido de mensalista.');
            return;
        }
        if (deliveryMethod === 'DELIVERY' && (!address.street || !address.number || !address.neighborhood)) { 
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            setFormError('Endereço incompleto.'); 
            return; 
        }
        
        setFormError(null);
        let finalPaymentMethod = paymentMethod;
        if (paymentMethod.toLowerCase() === 'dinheiro' && changeFor) {
            const cleanChangeFor = changeFor.replace(',', '.').trim();
            const changeValue = parseFloat(cleanChangeFor);
            if (!isNaN(changeValue) && changeValue > 0) {
                finalPaymentMethod = `Dinheiro (Troco para R$ ${changeValue.toFixed(2)})`;
            }
        }

        const orderData = buildOrderData(undefined, finalPaymentMethod);

        if (paymentMethod === 'Pix') await handlePixPayment(orderData);
        else if (isCardOnlineMethod(paymentMethod)) await handleCardProPayment(orderData);
        else await handlePayOnDelivery(orderData);
    };

    const promotePixToSuccess = (updatedOrder: any) => {
        if (pixVerifiedRef.current) return;
        pixVerifiedRef.current = true;
        if (pixChannelRef.current) {
            try { pixChannelRef.current.unsubscribe(); } catch {}
            pixChannelRef.current = null;
        }
        if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
        }
        if (pixPollingRef.current) {
            clearInterval(pixPollingRef.current);
            pixPollingRef.current = null;
        }
        setSuccessfulOrder(normalizeOrder(updatedOrder));
        setCurrentStep('SUCCESS');
        clearCart();
    };

    const verifyAndPromotePixOrder = async (orderId: string) => {
        if (pixVerifiedRef.current) return;
        try {
            const { data, error } = await supabase
                .from('orders')
                .select('*')
                .eq('id', orderId)
                .maybeSingle();

            if (!error && data) {
                if (data.status === 'Novo Pedido' || data.payment_status === 'paid' || (data.status !== 'Aguardando Pagamento' && data.status !== 'Cancelado')) {
                    promotePixToSuccess(data);
                    return;
                }

                // Fallback ativo caso o webhook do Mercado Pago atrase ou não dispare a tempo
                if (data.payment_id && restaurant.selectedPaymentGateway !== 'asaas') {
                    try {
                        const verifyRes = await supabase.functions.invoke('create-payment', {
                            body: {
                                action: 'verify',
                                restaurantId: restaurant.id,
                                orderId,
                                paymentId: data.payment_id
                            }
                        });
                        if (verifyRes.data?.verified) {
                            const { data: refreshed } = await supabase
                                .from('orders')
                                .select('*')
                                .eq('id', orderId)
                                .maybeSingle();
                            if (refreshed) {
                                promotePixToSuccess(refreshed);
                                return;
                            }
                        }
                    } catch (verifyErr) {
                        console.warn("Aviso ao verificar Pix no Mercado Pago:", verifyErr);
                    }
                }
            }
        } catch (e) {
            console.error("Error checking Pix status:", e);
        }
    };

    useEffect(() => {
        if (!isOpen || currentStep !== 'PIX_PAYMENT' || isManualPix || !activePixOrderId) return;
        const onReturnToTab = () => {
            if (document.visibilityState === 'visible') {
                verifyAndPromotePixOrder(activePixOrderId);
            }
        };
        window.addEventListener('focus', onReturnToTab);
        document.addEventListener('visibilitychange', onReturnToTab);
        return () => {
            window.removeEventListener('focus', onReturnToTab);
            document.removeEventListener('visibilitychange', onReturnToTab);
        };
    }, [isOpen, currentStep, isManualPix, activePixOrderId]);

    useEffect(() => {
        if (!isOpen || currentStep !== 'SUCCESS') return;
        const onReturnFromWhatsApp = () => {
            if (whatsappTriggeredRef.current && document.visibilityState === 'visible') {
                whatsappTriggeredRef.current = false;
                window.dispatchEvent(new Event('guarafood:update-orders'));
                window.dispatchEvent(new Event('guarafood:open-tracker'));
                onClose();
            }
        };
        window.addEventListener('focus', onReturnFromWhatsApp);
        document.addEventListener('visibilitychange', onReturnFromWhatsApp);
        return () => {
            window.removeEventListener('focus', onReturnFromWhatsApp);
            document.removeEventListener('visibilitychange', onReturnFromWhatsApp);
        };
    }, [isOpen, currentStep, onClose]);

    const handleBackFromPix = () => {
        if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
        }
        if (pixPollingRef.current) {
            clearInterval(pixPollingRef.current);
            pixPollingRef.current = null;
        }
        if (pixChannelRef.current) {
            try { pixChannelRef.current.unsubscribe(); } catch {}
            pixChannelRef.current = null;
        }
        setCurrentStep('DETAILS');
        setPixData(null);
        setPixError(null);
        setIsManualPix(false);
        setActivePixOrderId(null);
        pixVerifiedRef.current = false;
    };

    const handleNextStep = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (currentStep === 'SUMMARY') {
            if (cartItems.length === 0) return;
            if (!isOpenNow) return;
            
            setStepTransitionLock(true);
            setCurrentStep('DETAILS');
            setTimeout(() => setStepTransitionLock(false), 500);
        }
    };

    const handlePrevStep = () => {
        if (currentStep === 'SUMMARY') onClose();
        else if (currentStep === 'DETAILS') setCurrentStep('SUMMARY');
        else if (currentStep === 'PIX_PAYMENT') handleBackFromPix();
        else if (currentStep === 'CARD_REDIRECT') {
            if (mpRedirectTimerRef.current) clearTimeout(mpRedirectTimerRef.current);
            if (pixChannelRef.current) {
                try { pixChannelRef.current.unsubscribe(); } catch {}
                pixChannelRef.current = null;
            }
            setMpCheckoutUrl(null);
            setCardProError(null);
            setCurrentStep('DETAILS');
        }
    };

    const whatsappConfirmationText = useMemo(() => {
        if (!successfulOrder) return '';
        const customerMessage = `Olá, ${restaurant.name}! Recebi a confirmação "Seu pedido foi recebido!" no app.\n\nEstou enviando uma cópia aqui no WhatsApp para registro. Entendo que o acompanhamento oficial é 100% pelo GuaraFood.\n`;
        const orderDetails = formatOrderDetailsForWhatsApp(successfulOrder);
        return `${customerMessage}${orderDetails}`;
    }, [successfulOrder, restaurant.name]);

    const whatsappConfirmationUrl = useMemo(() => {
        if (!successfulOrder || !whatsappConfirmationText) return null;
        let cleanPhone = (restaurant.phone || successfulOrder.restaurantPhone || '').replace(/\D/g, '').replace(/^0+/, '');
        if (cleanPhone.startsWith('55') && cleanPhone.length > 11) {
            cleanPhone = cleanPhone.substring(2);
        }
        if (cleanPhone.length < 10) return null;
        return `https://api.whatsapp.com/send?phone=55${cleanPhone}&text=${encodeURIComponent(whatsappConfirmationText)}`;
    }, [successfulOrder, whatsappConfirmationText, restaurant.phone]);

    const handleSuccessAction = () => {
        whatsappTriggeredRef.current = true;
        setTimeout(() => {
            if (!whatsappTriggeredRef.current) return;
            whatsappTriggeredRef.current = false;
            window.dispatchEvent(new Event('guarafood:update-orders'));
            window.dispatchEvent(new Event('guarafood:open-tracker'));
            onClose();
        }, 180);
    };

    const handleCopyOrderSummary = () => {
        if (!whatsappConfirmationText) return;
        if (navigator.clipboard) {
            navigator.clipboard.writeText(whatsappConfirmationText);
            addToast({ message: 'Resumo do pedido copiado!', type: 'success' });
        }
    };

    if (!isOpen) return null;

    const currentStepIndex = steps.findIndex(step => step.id === currentStep);

    return (
        <div className="fixed inset-0 bg-black/60 z-[102] flex justify-center items-center p-4 backdrop-blur-sm transition-opacity duration-200" onClick={currentStep === 'SUCCESS' ? undefined : onClose}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden transform transition-all duration-200 scale-100" onClick={e => e.stopPropagation()}>
                
                {currentStep !== 'SUCCESS' && (
                    <div className="p-4 border-b flex justify-between items-start gap-4 bg-white sticky top-0 z-10">
                        <div className="flex-grow min-w-0">
                             <h2 className="text-xl font-bold text-gray-800 truncate">{restaurant.name}</h2>
                             <p className="text-[10px] text-gray-500 truncate">{restaurant.address}</p>
                        </div>
                        <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-800 text-3xl font-light p-2 -mt-2 -mr-2 transition-colors active:scale-90">&times;</button>
                    </div>
                )}

                {currentStep !== 'SUCCESS' && (
                    <div className="flex justify-between items-center px-4 py-3 bg-gray-50 border-b">
                        {steps.map((step, index) => {
                            if (step.id === 'PIX_PAYMENT' && paymentMethod !== 'Pix' && currentStep !== 'PIX_PAYMENT') return null;
                            if (step.id === 'CARD_REDIRECT' && !isCardOnlineMethod(paymentMethod) && currentStep !== 'CARD_REDIRECT') return null;
                            if (step.id === 'SUCCESS' && currentStep !== 'SUCCESS' && index > currentStepIndex) return null;
                            const isCurrent = index === currentStepIndex;
                            const isCompleted = index < currentStepIndex;
                            const textColor = isCompleted ? 'text-orange-600' : isCurrent ? 'text-orange-500' : 'text-gray-400';
                            const circleBg = isCompleted ? 'bg-orange-600' : isCurrent ? 'bg-orange-500' : 'bg-gray-300';
                            return (
                                <React.Fragment key={step.id}>
                                    <div className="flex flex-col items-center flex-1">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${circleBg} text-white transition-all ${isCurrent ? 'scale-110 shadow-md' : ''}`}>
                                            {isCompleted ? <CheckCircleIcon className="w-5 h-5" /> : <step.icon className="w-5 h-5" />}
                                        </div>
                                        <span className={`text-[10px] mt-1 text-center whitespace-nowrap font-bold ${textColor}`}>{step.title}</span>
                                    </div>
                                    {index < steps.length - 1 && <div className={`flex-1 border-t-2 mx-1 ${index < currentStepIndex ? 'border-orange-600' : 'border-gray-300'}`}></div>}
                                </React.Fragment>
                            );
                        })}
                    </div>
                )}

                {!isOpenNow && currentStep !== 'SUCCESS' && (
                    <div className="bg-red-600 text-white p-3 text-center animate-pulse">
                        <p className="text-xs font-black uppercase tracking-widest">🚨 Atenção: O Restaurante acaba de fechar!</p>
                        <p className="text-[10px] opacity-80">Não é possível finalizar pedidos fora do horário de funcionamento.</p>
                    </div>
                )}

                {currentStep === 'SUMMARY' && (
                    <div className="overflow-y-auto p-4 space-y-4">
                        <h3 className="text-xl font-bold text-gray-800">Seu Pedido</h3>

                        {restaurant.hasPreorderMode && (
                            <div className="bg-purple-50 border-2 border-purple-300 rounded-xl p-3.5 flex items-start gap-3 text-left shadow-sm">
                                <span className="text-xl flex-shrink-0">📅</span>
                                <div>
                                    <div className="text-xs font-black uppercase tracking-wider text-purple-900">Atenção: Encomenda Programada</div>
                                    <div className="text-xs font-bold text-purple-950 mt-0.5">
                                        Entrega: {restaurant.preorderDeliveryDay || 'Programada'} {restaurant.preorderDeliveryTime ? `das ${restaurant.preorderDeliveryTime}` : ''}
                                    </div>
                                    {restaurant.preorderCutoffInfo && (
                                        <div className="text-[11px] text-purple-800 mt-0.5 font-medium">
                                            ⏱️ {restaurant.preorderCutoffInfo}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="space-y-3">
                            {cartItems.map(item => (
                                <div key={item.id} className="flex items-start space-x-3 border-b pb-3 last:border-b-0">
                                    <OptimizedImage src={item.imageUrl} alt={item.name} className="w-16 h-16 rounded-md object-cover flex-shrink-0" />
                                    <div className="flex-grow">
                                        <p className="font-semibold text-gray-800 text-sm">{item.quantity}x {item.name} {item.sizeName && `(${item.sizeName})`}</p>
                                        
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
                                            <ul className="text-xs text-gray-500 pl-1 mt-1 font-semibold">
                                                {item.selectedAddons.map(addon => (
                                                    <li key={addon.id}>
                                                        + {addon.name} {addon.price > 0 && `(+ R$ ${addon.price.toFixed(2)})`}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        {item.notes && (
                                            <p className="text-xs text-orange-600 font-bold mt-1 italic">Obs: {item.notes}</p>
                                        )}

                                        <p className="text-xs text-orange-600 font-bold mt-1">R$ {(Number(item.price) * item.quantity).toFixed(2)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="border-t pt-4 space-y-2 text-sm">
                            <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>R$ {Number(totalPrice).toFixed(2)}</span></div>
                            {appliedCoupon && <div className="flex justify-between text-green-600 font-semibold"><span>Desconto</span><span>- R$ {Number(discountAmount).toFixed(2)}</span></div>}
                            <div className="flex justify-between text-gray-600"><span>Entrega</span><span>{deliveryMethod === 'PICKUP' ? 'Grátis' : (hasFreeDeliveryPromo ? 'Grátis (Promoção)' : `R$ ${Number(effectiveDeliveryFee).toFixed(2)}`)}</span></div>
                            <div className="flex justify-between font-bold text-lg text-gray-800 border-t pt-2"><span>Total</span><span>R$ {Number(finalPriceWithFee).toFixed(2)}</span></div>
                        </div>
                    </div>
                )}

                {currentStep === 'DETAILS' && (
                    <form onSubmit={handleSubmitDetails} id="checkout-form" className="overflow-y-auto space-y-5 p-4 relative">
                        <h3 className="text-xl font-bold text-gray-800 mb-2">Dados e Pagamento</h3>
                        
                        <div className="space-y-4 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                            <div className="relative">
                                <label htmlFor="customerName" className="block text-xs font-black text-gray-500 uppercase mb-1 tracking-widest">Seu Nome</label>
                                <input 
                                    id="customerName" 
                                    list="known-customers-list"
                                    type="text" 
                                    value={customerName} 
                                    onChange={(e) => handleNameChange(e.target.value)}
                                    onBlur={handleNameBlur}
                                    required 
                                    autoComplete="name" 
                                    className={`w-full p-3 border-2 rounded-xl bg-white shadow-sm focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition-all font-bold text-gray-800 ${highlightFields ? 'border-blue-400 ring-2 ring-blue-100' : 'border-white'}`}
                                    placeholder="Ex: Maria Silva"
                                />
                                <datalist id="known-customers-list">
                                    {Object.keys(knownCustomers).map(name => (
                                        <option key={name} value={name.charAt(0).toUpperCase() + name.slice(1)} />
                                    ))}
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="customerPhone" className="block text-xs font-black text-gray-500 uppercase mb-1 tracking-widest">
                                    WhatsApp / Telefone Celular
                                </label>
                                <p className="text-[11px] text-gray-500 mb-1.5 font-medium leading-tight">
                                    Digite seu DDD e número celular (somente números) para receber o status e atualizações do seu pedido.
                                </p>
                                <input 
                                    id="customerPhone" 
                                    type="tel" 
                                    value={customerPhone} 
                                    onChange={e => setCustomerPhone(e.target.value.replace(/\D/g, ''))} 
                                    required 
                                    className={`w-full p-3 border-2 rounded-xl bg-white shadow-sm focus:ring-2 focus:ring-orange-400 font-bold transition-all ${highlightFields ? 'border-blue-400 ring-2 ring-blue-100' : 'border-white'}`} 
                                    placeholder="Ex: 35999998888" 
                                />
                            </div>
                        </div>

                        <div ref={deliveryMethodRef} className="space-y-3 animate-fadeIn">
                             <label className="block text-xs font-black text-gray-500 uppercase tracking-widest">Como quer receber seu pedido?</label>
                             <div className="bg-gray-100 p-1 rounded-xl flex shadow-inner border border-gray-200">
                                <button 
                                    type="button" 
                                    onClick={() => {
                                        if (restaurant?.disableDelivery) {
                                            addToast({ message: "As entregas estão desativadas no momento. Apenas retirada no balcão.", type: 'error' });
                                            return;
                                        }
                                        setDeliveryMethod('DELIVERY');
                                    }} 
                                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-black text-sm transition-all ${restaurant?.disableDelivery ? 'opacity-40 cursor-not-allowed text-gray-400 bg-gray-50' : deliveryMethod === 'DELIVERY' ? 'bg-white text-orange-600 shadow-md scale-[1.02]' : 'text-gray-500'}`}
                                >
                                    <TruckIcon className="w-5 h-5" />ENTREGA
                                </button>
                                <button type="button" onClick={() => setDeliveryMethod('PICKUP')} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-black text-sm transition-all ${deliveryMethod === 'PICKUP' ? 'bg-white text-orange-600 shadow-md scale-[1.02]' : 'text-gray-500'}`}><StoreIcon className="w-5 h-5" />RETIRADA</button>
                            </div>
                            {restaurant?.disableDelivery && (
                                <p className="text-xs text-amber-700 font-bold bg-amber-50 p-2.5 rounded-xl border border-amber-200 flex items-center gap-2">
                                    <span>⚠️</span> <strong>Atenção:</strong> As entregas estão temporariamente desativadas. O pedido será para retirada no balcão.
                                </p>
                            )}
                        </div>
                        
                        {deliveryMethod === 'DELIVERY' && (
                            <div className="bg-white p-4 rounded-2xl border-2 border-orange-100 space-y-3 animate-fadeIn">
                                <h4 className="text-xs font-black text-orange-800 uppercase tracking-widest">Endereço de Entrega</h4>
                                <div className="grid grid-cols-4 gap-2">
                                    <input name="street" placeholder="Rua / Avenida" type="text" value={address.street} onChange={handleAddressChange} required className={`col-span-3 p-3 border-2 rounded-xl bg-gray-50 text-sm font-semibold transition-all ${highlightFields ? 'border-blue-300 ring-1 ring-blue-50' : 'border-gray-100'}`} />
                                    <input name="number" placeholder="Nº" type="text" value={address.number} onChange={handleAddressChange} required className={`p-3 border-2 rounded-xl bg-gray-50 text-sm font-bold text-center transition-all ${highlightFields ? 'border-blue-300 ring-1 ring-blue-50' : 'border-gray-100'}`} />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <input name="neighborhood" placeholder="Bairro" type="text" value={address.neighborhood} onChange={handleAddressChange} required className={`p-3 border-2 rounded-xl bg-gray-50 text-sm font-semibold transition-all ${highlightFields ? 'border-blue-300 ring-1 ring-blue-50' : 'border-gray-100'}`} />
                                    <input name="complement" placeholder="Apto / Bloco / Referência" type="text" value={address.complement} onChange={handleAddressChange} className={`p-3 border-2 rounded-xl bg-gray-50 text-sm transition-all ${highlightFields ? 'border-blue-300 ring-1 ring-blue-50' : 'border-gray-100'}`} />
                                </div>
                            </div>
                        )}

                        <div className="border-t pt-4">
                            <button type="button" onClick={() => setWantsSachets(!wantsSachets)} className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all shadow-sm active:scale-[0.98] ${wantsSachets ? 'bg-emerald-100 border-emerald-500 shadow-emerald-100' : 'bg-emerald-50/40 border-emerald-100'}`}>
                                <div className="flex items-center gap-3 text-left">
                                    <div className={`p-2.5 rounded-full ${wantsSachets ? 'bg-emerald-500 text-white' : 'bg-emerald-100 text-emerald-600'}`}><LeafIcon className="w-5 h-5" /></div>
                                    <div className="flex-grow">
                                        <p className="text-sm font-black text-emerald-900 leading-tight">🌿 Reduza o lixo: Só mandamos sachês se você pedir!</p>
                                        <p className="text-[10px] text-emerald-700 font-medium mt-1">Ajude o planeta. Peça talheres ou condimentos apenas se for realmente utilizar agora.</p>
                                    </div>
                                </div>
                                <div className={`w-7 h-7 rounded-lg border-2 flex-shrink-0 flex items-center justify-center transition-all ${wantsSachets ? 'bg-emerald-600 border-emerald-600' : 'bg-white border-emerald-200'}`}>
                                    {wantsSachets && <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                                </div>
                            </button>
                        </div>

                        <div className="border-t pt-4">
                            <span className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Forma de Pagamento</span>
                            {isMensalista ? (
                                <div className="bg-emerald-100 p-4 rounded-xl border-2 border-emerald-500 text-emerald-900 font-bold text-sm">
                                    ✅ Cliente Mensalista identificado! O pagamento será processado conforme o plano mensal.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {paymentOptions.map(gateway => {
                                        const isSelected = paymentMethod === gateway;
                                        const isCash = gateway.toLowerCase().includes('dinheiro');
                                        return (
                                            <div key={gateway} className={`border-2 rounded-xl transition-all ${isSelected ? 'border-orange-500 bg-orange-50/30' : 'border-gray-100 hover:border-orange-200'}`}>
                                                <label className="flex items-center p-3 cursor-pointer">
                                                    <input type="radio" name="payment" value={gateway} checked={isSelected} onChange={e => { setPaymentMethod(e.target.value); setFormError(null); }} className="h-5 w-5 text-orange-600" />
                                                    <div className="ml-3 flex flex-col">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-sm font-bold text-gray-700">{gateway}</span>
                                                            {isCardOnlineMethod(gateway) && (
                                                                <span className="text-[9px] font-black uppercase tracking-wider bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                                                                    Online
                                                                </span>
                                                            )}
                                                        </div>
                                                        {isCardOnlineMethod(gateway) ? (
                                                            <span className="text-[10px] text-blue-700 font-medium">ⓘ Você será levado ao ambiente seguro do Mercado Pago (Crédito/Débito).</span>
                                                        ) : (
                                                            gateway.toLowerCase().includes('cartão') && <span className="text-[10px] text-blue-600">ⓘ Maquininha na entrega.</span>
                                                        )}
                                                    </div>
                                                </label>
                                                {isSelected && isCash && (
                                                    <div className="p-3 border-t border-orange-200 bg-white/50 animate-fadeIn">
                                                        <label htmlFor="changeFor" className="block text-[10px] font-black text-orange-800 uppercase mb-1 tracking-wider">Precisa de troco para quanto?</label>
                                                        <div className="flex items-center bg-white border-2 border-orange-100 rounded-lg px-3 py-2 focus-within:border-orange-400 transition-colors">
                                                            <span className="text-orange-400 mr-1 font-black">R$</span>
                                                            <input id="changeFor" type="number" step="0.01" placeholder="Ex: 50.00" value={changeFor} onChange={(e) => setChangeFor(e.target.value)} className="w-full bg-transparent outline-none font-black text-gray-800 placeholder-gray-300"/>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                        {hasAvailableCoupons && (
                            <div className="pt-2">
                                <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Cupom</label>
                                {appliedCoupon ? (
                                    <div className="flex justify-between items-center p-3 border rounded-xl bg-green-50 border-green-300 animate-fadeIn">
                                        <p className="text-green-800 text-xs font-bold">Cupom "{appliedCoupon.code}" ativo!</p>
                                        <button type="button" onClick={handleRemoveCoupon} className="text-red-600 font-bold p-2 active:scale-90">&times;</button>
                                    </div>
                                ) : (
                                    <div className="flex gap-2">
                                        <input type="text" value={couponCodeInput} onChange={e => setCouponCodeInput(e.target.value.toUpperCase())} placeholder="CÓDIGO" className="flex-grow p-3 border-2 border-gray-100 rounded-xl bg-gray-50 uppercase text-sm font-black" />
                                        <button type="button" onClick={handleApplyCoupon} disabled={isApplyingCoupon} className="bg-gray-800 text-white font-black px-6 rounded-xl disabled:opacity-50 text-xs active:scale-95 transition-transform uppercase">{isApplyingCoupon ? '...' : 'Aplicar'}</button>
                                    </div>
                                )}
                            </div>
                        )}
                        
                        {customerLoyalty && restaurant.loyaltyProgram?.active && (
                            <div className="pt-4 border-t border-gray-100 mt-2">
                                <label className="block text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2 flex items-center gap-1">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" /></svg>
                                    Clube de Fidelidade
                                </label>
                                <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100 p-4 rounded-2xl flex items-center justify-between shadow-sm">
                                    <div>
                                        <p className="text-xs font-bold text-indigo-900">Seus Pontos: <span className="text-indigo-600 tabular-nums text-sm">{customerLoyalty.points}</span></p>
                                        <p className="text-[10px] text-indigo-600 font-medium">{customerLoyalty.points >= restaurant.loyaltyProgram.rewardThreshold ? (restaurant.loyaltyProgram.rewardType === 'FREE_ITEM' ? `Recompensa disponível: ${restaurant.loyaltyProgram.rewardItemName}` : `Recompensa disponível!`) : `Faltam ${Math.max(0, restaurant.loyaltyProgram.rewardThreshold - customerLoyalty.points)} pontos para a recompensa!`}</p>
                                    </div>
                                    {customerLoyalty.points >= restaurant.loyaltyProgram.rewardThreshold && (
                                        <button type="button" onClick={() => setLoyaltyRedeemed(!loyaltyRedeemed)} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider backdrop-blur-sm transition-colors shadow-sm ${loyaltyRedeemed ? 'bg-indigo-600 text-white shadow-inner' : 'bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50'}`}>
                                            {loyaltyRedeemed ? '✓ Resgatado' : 'Resgatar!'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                        
                        {formError && <p className="text-red-500 text-xs mt-2 font-bold animate-shake">{formError}</p>}
                    </form>
                )}

                {currentStep === 'PIX_PAYMENT' && (
                    <div className="flex-1 overflow-y-auto w-full p-4 sm:p-6 flex flex-col items-center animate-fadeIn font-sans bg-white pb-32">
                        <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight mb-4">
                            {isManualPix ? 'Pagamento Pix' : 'Pedido Registrado!'}
                        </h3>
                        
                        {!isManualPix && (
                            <div className="bg-emerald-50 border-2 border-emerald-100 p-3 rounded-2xl w-full max-w-sm mb-4 text-center">
                                <p className="text-[11px] text-emerald-800 font-bold leading-relaxed">
                                    Realize o pagamento do Pix abaixo para que o restaurante possa confirmar seu pedido.
                                </p>
                            </div>
                        )}

                        {isManualPix ? (
                            <div className="w-full max-w-sm bg-orange-50 p-5 rounded-3xl border-2 border-orange-100 flex flex-col items-center text-center">
                                <div className="w-14 h-14 bg-orange-600 text-white rounded-2xl flex items-center justify-center mb-3 shadow-lg">
                                    <WhatsAppIcon className="w-8 h-8" />
                                </div>
                                <h4 className="font-bold text-orange-900 mb-1">Pix Manual</h4>
                                <p className="text-[10px] text-orange-800 mb-4 px-4">Copie a chave, pague no seu banco e envie o comprovante no WhatsApp.</p>
                                
                                <div className="w-full text-left">
                                    <p className="text-[10px] text-orange-700 font-black uppercase mb-1 ml-1">Chave Pix</p>
                                    <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-2xl border-2 border-orange-100 shadow-sm overflow-hidden">
                                        <span className="text-xs font-mono font-bold text-gray-800 break-all select-all flex-1">{restaurant.manualPixKey}</span>
                                        <button 
                                            type="button" 
                                            onClick={() => { 
                                                if (navigator.clipboard) {
                                                    navigator.clipboard.writeText(restaurant.manualPixKey || ''); 
                                                    addToast({ message: 'Chave copiada!', type: 'success' }); 
                                                }
                                            }} 
                                            className="bg-orange-600 text-white p-2 rounded-xl shadow-md active:scale-90 transition-transform flex-shrink-0"
                                        >
                                            <ClipboardIcon className="w-5 h-5"/>
                                        </button>
                                    </div>
                                </div>
                                <button type="button" onClick={handleConfirmManualPix} className="mt-6 bg-green-600 text-white font-black py-4 px-8 rounded-2xl w-full shadow-lg active:scale-95 transition-transform" disabled={isSubmitting}>JÁ FIZ O PAGAMENTO</button>
                            </div>
                        ) : (
                            pixData ? (
                                <div className="flex flex-col items-center w-full max-w-sm">
                                    <div className="bg-white p-2 rounded-2xl border-2 border-gray-100 shadow-md mb-4 flex items-center justify-center">
                                        <img 
                                            src={`data:image/png;base64,${pixData.qrCodeBase64}`} 
                                            alt="PIX" 
                                            className="w-32 h-32 sm:w-48 sm:h-48 object-contain" 
                                        />
                                    </div>

                                    <button 
                                        type="button" 
                                        onClick={() => { 
                                            if (navigator.clipboard) {
                                                navigator.clipboard.writeText(pixData.qrCode); 
                                                addToast({ message: 'Código copiado!', type: 'success' }); 
                                            }
                                        }} 
                                        className="bg-blue-600 text-white font-black py-3.5 px-8 rounded-2xl w-full shadow-xl shadow-blue-100 flex justify-center items-center gap-3 active:scale-95 transition-all hover:bg-blue-700 mb-4 h-14"
                                    >
                                        <ClipboardIcon className="w-6 h-6"/>
                                        <span className="text-sm">COPIAR CÓDIGO</span>
                                    </button>

                                    <div className="flex flex-col items-center gap-2 w-full">
                                        <p className="text-xl font-black text-gray-900 uppercase">R$ {Number(finalPriceWithFee).toFixed(2).replace('.', ',')}</p>
                                        <div className="bg-gray-100 px-3 py-1 rounded-full">
                                            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                                {countdown > 0
                                                    ? `Expira em: ${Math.floor(countdown / 60)}:${(countdown % 60).toString().padStart(2, '0')}`
                                                    : 'QR Code expirado (verificando pagamento automaticamente)'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                pixError ? (
                                    <div className="p-8 bg-red-50 rounded-3xl border-2 border-red-100 flex flex-col items-center text-center w-full max-w-sm">
                                        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                                            </svg>
                                        </div>
                                        <p className="font-black text-red-900 uppercase tracking-tight mb-2">Erro no Pix</p>
                                        <p className="text-sm font-medium text-red-700 mb-6">{pixError}</p>
                                        <button 
                                            type="button" 
                                            onClick={handleBackFromPix}
                                            className="text-blue-600 font-black hover:underline"
                                        >
                                            Voltar e trocar pagamento
                                        </button>
                                    </div>
                                ) : <Spinner message="Gerando Pix..." />
                            )
                        )}
                    </div>
                )}

                {currentStep === 'CARD_REDIRECT' && (
                    <div className="flex-1 overflow-y-auto w-full p-6 flex flex-col items-center justify-center text-center animate-fadeIn bg-white min-h-[340px]">
                        {cardProError ? (
                            <div className="p-6 bg-red-50 rounded-3xl border-2 border-red-100 flex flex-col items-center w-full max-w-sm">
                                <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-3">
                                    <CreditCardIcon className="w-8 h-8" />
                                </div>
                                <p className="font-black text-red-900 uppercase tracking-tight mb-2">Não foi possível abrir o Mercado Pago</p>
                                <p className="text-xs font-medium text-red-700 mb-5">{cardProError}</p>
                                <button
                                    type="button"
                                    onClick={handlePrevStep}
                                    className="bg-gray-900 text-white font-black text-xs uppercase tracking-wider px-6 py-3 rounded-xl hover:bg-gray-800 active:scale-95 transition-all"
                                >
                                    Voltar e escolher outro pagamento
                                </button>
                            </div>
                        ) : (
                            <div className="w-full max-w-sm flex flex-col items-center">
                                <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-4 border border-blue-100 shadow-sm">
                                    <CreditCardIcon className="w-9 h-9" />
                                </div>
                                <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight mb-2">
                                    Ambiente Seguro Mercado Pago
                                </h3>
                                <p className="text-xs text-gray-600 leading-relaxed mb-5">
                                    Estamos abrindo a tela oficial do <strong>Mercado Pago</strong> para você concluir o pagamento com seu cartão. Seus itens continuam salvos até a aprovação!
                                </p>
                                <div className="w-full bg-blue-50 border border-blue-100 rounded-2xl p-3 mb-5">
                                    <p className="text-[11px] font-bold text-blue-900">
                                        Total a pagar: <span className="text-base font-black">R$ {Number(finalPriceWithFee).toFixed(2).replace('.', ',')}</span>
                                    </p>
                                </div>
                                {mpCheckoutUrl ? (
                                    <a
                                        href={mpCheckoutUrl}
                                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 px-6 rounded-2xl shadow-lg shadow-blue-100 active:scale-95 transition-all text-sm uppercase tracking-wider block"
                                    >
                                        Ir para o Mercado Pago agora
                                    </a>
                                ) : (
                                    <Spinner message="Conectando ao Mercado Pago..." />
                                )}
                                <button
                                    type="button"
                                    onClick={handlePrevStep}
                                    className="mt-4 text-xs font-bold text-gray-400 hover:text-gray-600 underline"
                                >
                                    Cancelar e trocar forma de pagamento
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {currentStep === 'SUCCESS' && (
                    <div className="text-center flex flex-col items-center justify-center p-6 sm:p-8 bg-emerald-50 h-full overflow-y-auto animate-fadeIn min-h-[380px]">
                        <div className="relative mb-5">
                            <div className="absolute inset-0 bg-emerald-200 rounded-full animate-ping scale-75 opacity-20"></div>
                            <CheckCircleIcon className="w-20 h-20 sm:w-24 sm:h-24 text-emerald-600 relative z-10" />
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-emerald-900 uppercase tracking-tighter">Pedido Criado!</h2>
                        
                        <div className="mt-4 bg-orange-100 border-2 border-orange-200 p-4 sm:p-5 rounded-2xl w-full max-w-sm mb-6 relative overflow-hidden group">
                           <div className="absolute top-0 left-0 w-1.5 h-full bg-orange-600"></div>
                           <p className="text-[10px] font-black text-orange-800 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                             <span className="w-2 h-2 bg-orange-600 rounded-full animate-pulse"></span>
                             Passo Obrigatório
                           </p>
                           <p className="text-sm font-extrabold text-orange-950 leading-tight">
                             Clique no botão abaixo para que o restaurante receba o seu alerta no WhatsApp!
                           </p>
                        </div>

                        {whatsappConfirmationUrl ? (
                            <a
                                href={whatsappConfirmationUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={handleSuccessAction}
                                className="w-full max-w-sm bg-green-600 text-white font-black py-4 sm:py-5 px-6 sm:px-8 rounded-2xl shadow-xl shadow-green-200 active:scale-95 transition-all text-base sm:text-lg uppercase tracking-tight flex items-center justify-center gap-3 hover:bg-green-700 no-underline"
                                style={{ animation: 'pulse-grow 2s infinite' }}
                            >
                                <WhatsAppIcon className="w-8 h-8 flex-shrink-0" />
                                <span>CONFIRMAR NO WHATSAPP</span>
                            </a>
                        ) : (
                            <div className="w-full max-w-sm bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 font-bold space-y-3">
                                <p>Este restaurante não cadastrou um número de WhatsApp válido, mas seu pedido já foi registrado no sistema.</p>
                                <button
                                    type="button"
                                    onClick={handleCopyOrderSummary}
                                    className="w-full bg-amber-600 hover:bg-amber-700 text-white font-black py-3 px-4 rounded-xl uppercase text-xs"
                                >
                                    Copiar Resumo do Pedido
                                </button>
                            </div>
                        )}

                        {whatsappConfirmationUrl && (
                            <button
                                type="button"
                                onClick={handleCopyOrderSummary}
                                className="mt-4 text-emerald-800 text-xs font-bold underline hover:text-emerald-950 transition-colors"
                            >
                                Ou copiar mensagem do pedido
                            </button>
                        )}

                        <button 
                            type="button" 
                            onClick={() => {
                                window.dispatchEvent(new Event('guarafood:update-orders'));
                                window.dispatchEvent(new Event('guarafood:open-tracker')); 
                                onClose();
                            }}
                            className="mt-4 text-gray-500 text-xs font-black uppercase tracking-widest hover:text-gray-700 transition-colors py-2 px-4 rounded-lg"
                        >
                            Pular e Acompanhar Pedido
                        </button>

                        <style>{`
                            @keyframes pulse-grow {
                                0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.4); }
                                50% { transform: scale(1.03); box-shadow: 0 0 0 20px rgba(22, 163, 74, 0); }
                                100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(22, 163, 74, 0); }
                            }
                        `}</style>
                    </div>
                )}
                
                {(currentStep === 'SUMMARY' || currentStep === 'DETAILS' || currentStep === 'PIX_PAYMENT') && (
                    <div className="mt-auto p-4 border-t bg-gray-50 rounded-b-lg flex justify-between items-center bg-white sticky bottom-0 z-10">
                        <button type="button" onClick={handlePrevStep} className="px-5 py-2.5 rounded-lg bg-gray-200 text-gray-800 font-semibold text-sm active:scale-90 transition-transform">{currentStep === 'SUMMARY' ? 'Fechar' : 'Voltar'}</button>
                        
                        <div className="flex flex-col items-end">
                            <span className="font-bold text-[10px] text-gray-400">Total: <span className="text-orange-600 text-lg">R$ {Number(finalPriceWithFee).toFixed(2)}</span></span>
                            
                            {currentStep === 'SUMMARY' && (
                                <button 
                                    onClick={handleNextStep} 
                                    type="button"
                                    disabled={isSubmitting || cartItems.length === 0 || !isOpenNow} 
                                    className="mt-1 bg-orange-600 text-white font-bold py-2.5 px-8 rounded-lg shadow-lg disabled:opacity-50 text-sm active:scale-95 transition-all"
                                >
                                    {isSubmitting ? '...' : 'Continuar'}
                                </button>
                            )}

                            {currentStep === 'DETAILS' && (
                                <button 
                                    type="submit" 
                                    form="checkout-form"
                                    disabled={isSubmitting || !isOpenNow || stepTransitionLock || !paymentMethod} 
                                    className={`mt-1 text-white font-bold py-2.5 px-8 rounded-lg shadow-lg text-sm active:scale-95 transition-all ${!paymentMethod ? 'bg-gray-400 cursor-not-allowed' : isCardOnlineMethod(paymentMethod) ? 'bg-blue-600 hover:bg-blue-700' : 'bg-orange-600 hover:bg-orange-700'}`}
                                >
                                    {isSubmitting ? '...' : (paymentMethod === 'Pix' ? 'Pagar Agora' : isCardOnlineMethod(paymentMethod) ? 'Pagar no Mercado Pago' : 'Confirmar Pedido')}
                                </button>
                            )}

                            {currentStep === 'PIX_PAYMENT' && (
                                <button 
                                    onClick={handleBackFromPix} 
                                    type="button"
                                    className="mt-1 bg-gray-500 text-white font-bold py-2.5 px-8 rounded-lg shadow-lg text-sm active:scale-95 transition-all"
                                >
                                    Trocar Pagamento
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CheckoutModal;