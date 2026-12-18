
import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Order, OrderStatus, PaymentEntry } from '../types';
import PrintableOrder from './PrintableOrder';
import OrderEditorModal from './OrderEditorModal'; // Import the new modal
import FiscalInvoiceViewModal from './FiscalInvoiceViewModal';
import FiscalDocumentModal from './FiscalDocumentModal';
import { recordOrderPayment, updateOrderCustomerDocument, emitOrderFiscalToSefaz } from '../services/orderService';
import { useNotification } from '../hooks/useNotification';
import { printThermalElement } from '../utils/thermalPrint';

const XIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);
const PrintIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 2.523a1.125 1.125 0 0 1-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0c1.253 1.464 2.405 3.06 2.405 4.5 0 1.356-1.07 2.448-2.384 2.448H6.384C5.07 24.948 4 23.856 4 22.5c0-1.44 1.152-3.036 2.405-4.5m11.318 0c.397-1.362.63-2.826.63-4.342 0-1.44-1.152-3.036-2.405-4.5l-1.050-1.242A3.375 3.375 0 0 0 14.25 6H9.75a3.375 3.375 0 0 0-2.345 1.05L6.34 8.292c-1.253 1.464-2.405 3.06-2.405 4.5 0 1.516.233 2.98.63 4.342m6.78-4.571a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z" />
    </svg>
);
const EditIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" /></svg>
);
const LeafIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path fillRule="evenodd" d="M12.963 2.286a.75.75 0 00-1.071-.136 9.742 9.742 0 00-3.539 6.177 7.547 7.547 0 01-1.705-1.715.75.75 0 00-1.152-.082A9 9 0 1015.68 4.534a7.46 7.46 0 01-2.717-2.248zM15.75 14.25a3.75 3.75 0 11-7.313-1.172c.628.465 1.35.81 2.133 1a5.99 5.99 0 011.925-3.545 3.75 3.75 0 013.255 3.717z" clipRule="evenodd" />
    </svg>
);
const StoreIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path fillRule="evenodd" d="M7.5 6v.75H5.513c-.96 0-1.764.724-1.865 1.679l-1.263 12A1.875 1.875 0 004.25 22.5h15.5a1.875 1.875 0 001.865-2.071l-1.263-12a1.875 1.875 0 00-1.865-1.679H16.5V6a4.5 4.5 0 10-9 0zM12 3a3 3 0 00-3 3v.75h6V6a3 3 0 00-3-3zm-3 8.25a3 3 0 106 0v-.75a.75.75 0 011.5 0v.75a4.5 4.5 0 11-9 0v-.75a.75.75 0 011.5v.75z" clipRule="evenodd" />
    </svg>
);

const statusConfig: { [key in OrderStatus]: { text: string; color: string; } } = {
    'Aguardando Pagamento': { text: 'Aguardando Pagamento', color: 'bg-gray-400' },
    'Novo Pedido': { text: 'Novo Pedido', color: 'bg-blue-500' },
    'Preparando': { text: 'Em Preparo', color: 'bg-yellow-500' },
    'A Caminho': { text: 'A Caminho', color: 'bg-orange-500' },
    'Entregue': { text: 'Entregue', color: 'bg-green-500' },
    'Cancelado': { text: 'Cancelado', color: 'bg-red-500' },
    'Mesa Aberta': { text: 'Mesa Aberta', color: 'bg-purple-600' },
};

interface OrderDetailsModalProps { 
    order: Order; 
    onClose: () => void; 
    printerWidth?: number; // Keep printerWidth for printable order
    restaurant?: any;
    onPrint?: (order: Order, mode?: 'full' | 'kitchen' | 'admin' | 'fiscal') => void;
}

const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({ order, onClose, printerWidth = 80, restaurant, onPrint }) => {
    const { addToast } = useNotification();
    const { text, color } = statusConfig[order.status] || { text: order.status || 'Pedido', color: 'bg-gray-500' };
    const [isEditing, setIsEditing] = useState(false); // State to control editing modal
    const [currentOrder, setCurrentOrder] = useState<Order>(order); // Use internal state for order
    const [printMode, setPrintMode] = useState<'full' | 'kitchen' | 'admin' | 'fiscal'>('full');
    const [showFiscalInvoiceModal, setShowFiscalInvoiceModal] = useState<boolean>(false);
    const [isFiscalDocModalOpen, setIsFiscalDocModalOpen] = useState<boolean>(false);
    const [isLocalPrinting, setIsLocalPrinting] = useState<boolean>(false);
    const printSourceRef = useRef<HTMLDivElement | null>(null);

    const hasKitchenPrinter = Boolean(restaurant?.printers?.some((p: any) => (p.type === 'kitchen' || p.type === 'bar' || p.printKitchenReceipt === true) && p.active !== false));

    useEffect(() => {
        setCurrentOrder(order); // Update internal state if parent order changes
    }, [order]);
    
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
           if (event.key === 'Escape') {
              onClose();
           }
        };
        window.addEventListener('keydown', handleEsc);
        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [onClose]);

    const getEffectiveWidth = (mode: 'full' | 'kitchen' | 'admin' | 'fiscal'): number => {
        const activePrinters = (restaurant?.printers || []).filter((p: any) => p.active !== false);
        if (mode === 'kitchen') {
            const kitchenPrinter = activePrinters.find((p: any) => p.type === 'kitchen' || p.printKitchenReceipt === true);
            if (kitchenPrinter?.width) return Number(kitchenPrinter.width);
        }
        const defaultPrinter = activePrinters.find((p: any) => p.isDefault) || activePrinters[0];
        if (defaultPrinter?.width) return Number(defaultPrinter.width);
        if (restaurant?.printerWidth) return Number(restaurant.printerWidth);
        try {
            const saved = localStorage.getItem('guarafood-printer-width');
            if (saved) return parseInt(saved, 10);
        } catch {}
        return Number(printerWidth || 80);
    };

    const triggerLocalPrint = (mode: 'full' | 'kitchen' | 'admin' | 'fiscal', orderOverride?: Order) => {
        const orderToPrint = orderOverride || currentOrder;
        const isMobileDevice = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const logTag = isMobileDevice ? '[OrderDetailsModal][Print][MOBILE]' : '[OrderDetailsModal][Print]';

        if (!orderToPrint || !(orderToPrint.items || []).length) {
            console.error(`${logTag} Erro: pedido sem itens para impressão local.`, {
                orderId: orderToPrint?.id,
                mode,
                isMobileDevice,
            });
            addToast({ message: 'O pedido não possui itens para imprimir.', type: 'warning' });
            return;
        }

        const effectiveWidth = getEffectiveWidth(mode);

        try {
            flushSync(() => {
                if (orderOverride) setCurrentOrder(orderOverride);
                setPrintMode(mode);
                setIsLocalPrinting(true);
            });

            const container = printSourceRef.current;
            const renderedHtml = container?.innerHTML?.trim() || '';
            if (!container || !renderedHtml) {
                console.error(`${logTag} Erro: payload não renderizado em PrintableOrder após flushSync.`, {
                    orderId: orderToPrint.id,
                    mode,
                    itemCount: orderToPrint.items?.length || 0,
                    hasContainer: Boolean(container),
                    htmlLength: renderedHtml.length,
                    isMobileDevice,
                });
                setIsLocalPrinting(false);
                return;
            }

            printThermalElement(container, effectiveWidth, {
                mode,
                orderId: orderToPrint.id,
                orderNumber: orderToPrint.order_number,
                itemCount: orderToPrint.items?.length || 0,
                source: 'OrderDetailsModal.triggerLocalPrint',
            }).finally(() => {
                setIsLocalPrinting(false);
            });
        } catch (err) {
            console.error(`${logTag} Falha ao disparar impressão local:`, err, {
                orderId: orderToPrint.id,
                mode,
                isMobileDevice,
            });
            setIsLocalPrinting(false);
        }
    };

    const handlePrintFull = () => {
        if (onPrint) {
            onPrint(currentOrder, 'full');
        } else {
            triggerLocalPrint('full');
        }
    };

    const handlePrintKitchen = () => {
        const isMobileDevice = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const logTag = isMobileDevice ? '[OrderDetailsModal][ImprimirCozinha][MOBILE]' : '[OrderDetailsModal][ImprimirCozinha]';

        if (!currentOrder || !currentOrder.id || !(currentOrder.items || []).length) {
            console.error(`${logTag} Clique em "Imprimir Cozinha" sem pedido/itens válidos no payload.`, {
                orderId: currentOrder?.id,
                itemsCount: currentOrder?.items?.length || 0,
                isMobileDevice,
            });
            addToast({ message: 'O pedido não possui itens para imprimir na cozinha.', type: 'warning' });
            return;
        }

        try {
            if (onPrint) {
                onPrint(currentOrder, 'kitchen');
            } else {
                triggerLocalPrint('kitchen');
            }
        } catch (err) {
            console.error(`${logTag} Erro ao processar clique em "Imprimir Cozinha":`, err, {
                orderId: currentOrder.id,
                isMobileDevice,
            });
        }
    };

    const handlePrintFiscal = () => {
        setIsFiscalDocModalOpen(true);
    };

    const handleConfirmFiscalDoc = async (document: string | null, customerName?: string, customDesc?: string, customPrice?: number, fiscalAddress?: any) => {
        setIsFiscalDocModalOpen(false);
        const finalPrice = customPrice !== undefined && !isNaN(customPrice) ? customPrice : currentOrder.totalPrice;
        const finalItems = customDesc ? [{ ...currentOrder.items?.[0], name: customDesc, price: finalPrice, quantity: 1 }] : currentOrder.items;
        const nextFiscalMeta = { ...(currentOrder.payment_details?.fiscal || {}) };
        if (fiscalAddress) {
            nextFiscalMeta.address = fiscalAddress;
        } else {
            delete nextFiscalMeta.address;
        }

        const isOverridden = Boolean(customDesc || (customPrice !== undefined && !isNaN(customPrice)));
        let orderForFiscal: Order = {
            ...currentOrder,
            customerDocument: document || undefined,
            customerFiscalAddress: fiscalAddress || undefined,
            customerName: customerName || currentOrder.customerName,
            totalPrice: finalPrice,
            subtotal: isOverridden ? finalPrice : currentOrder.subtotal,
            items: finalItems,
            payment_details: {
                ...(currentOrder.payment_details || {}),
                fiscal: nextFiscalMeta,
            },
        };
        setCurrentOrder(orderForFiscal);

        try {
            await updateOrderCustomerDocument(currentOrder.id, document, customerName, fiscalAddress ?? null, currentOrder.payment_details);
        } catch (err) {
            console.warn('Erro ao atualizar CPF/CNPJ no banco:', err);
        }

        if (orderForFiscal.fiscalStatus !== 'autorizado') {
            addToast({ message: 'Transmitindo NFC-e para a SEFAZ via Focus NFe...', type: 'info' });
            const res = await emitOrderFiscalToSefaz(orderForFiscal, restaurant);
            orderForFiscal = {
                ...orderForFiscal,
                fiscalStatus: res.fiscalStatus,
                fiscalKey: res.fiscalKey || orderForFiscal.fiscalKey,
                fiscalNumber: res.fiscalNumber || orderForFiscal.fiscalNumber,
                fiscalProtocol: res.fiscalProtocol || orderForFiscal.fiscalProtocol,
                fiscalDanfeUrl: res.fiscalDanfeUrl || orderForFiscal.fiscalDanfeUrl,
                fiscalXmlUrl: res.fiscalXmlUrl || orderForFiscal.fiscalXmlUrl,
                fiscalQrCodeUrl: res.fiscalQrCodeUrl || orderForFiscal.fiscalQrCodeUrl,
                fiscalConsultUrl: res.fiscalConsultUrl || orderForFiscal.fiscalConsultUrl,
                fiscalMessage: res.fiscalMessage || orderForFiscal.fiscalMessage,
            };
            setCurrentOrder(orderForFiscal);

            if (!res.success) {
                addToast({
                    message: res.fiscalMessage || 'Rejeição na SEFAZ ao emitir NFC-e pela Focus NFe.',
                    type: 'error'
                });
                return;
            }

            if (res.fiscalStatus === 'processando') {
                addToast({
                    message: 'NFC-e em processamento na SEFAZ. Aguarde alguns segundos e clique em Ver Nota (XML/DANFE) para consultar.',
                    type: 'warning'
                });
                return;
            }

            addToast({
                message: 'NFC-e autorizada pela SEFAZ! Imprimindo DANFE...',
                type: 'success'
            });
        }

        if (onPrint) {
            onPrint(orderForFiscal, 'fiscal');
        } else {
            triggerLocalPrint('fiscal', orderForFiscal);
        }
    };

    const handleOrderUpdated = (updatedOrder: Order) => {
        setCurrentOrder(updatedOrder); // Update local state when editing modal saves
        setIsEditing(false); // Close editing modal
    };

    const canEditOrder = ['Novo Pedido', 'Preparando', 'Mesa Aberta'].includes(currentOrder.status);

    const displayOrderNum = currentOrder.order_number 
        ? `#${String(currentOrder.order_number).padStart(3, '0')}`
        : `#${currentOrder.id.substring(currentOrder.id.length - 4).toUpperCase()}`;

    const totalPaid = (currentOrder.paymentHistory || []).reduce((acc, p) => acc + p.amount, 0);

    return (
        <>
            <div
                className="fixed inset-0 bg-black/60 z-[100] flex justify-center items-center p-4 backdrop-blur-sm transition-opacity duration-200"
                onClick={onClose}
                aria-modal="true"
                role="dialog"
            >
                <div
                    className="bg-white p-4 sm:p-6 rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col transform transition-transform duration-200 scale-100"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex justify-between items-center border-b pb-3 mb-4">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Detalhes do Pedido</h2>
                        <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-800 p-2 -mt-2 -mr-2 transition-colors active:scale-90">
                            <XIcon className="w-7 h-7" />
                        </button>
                    </div>

                    <div className="overflow-y-auto space-y-6 pr-2 -mr-2">
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                            <div>
                                <p className="font-black text-2xl text-orange-600">Pedido {displayOrderNum}</p>
                                <p className="text-sm text-gray-500">{new Date(currentOrder.timestamp).toLocaleString('pt-BR')}</p>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                                <span className={`px-4 py-1.5 text-sm font-semibold text-white rounded-full ${color} self-start sm:self-auto shadow-sm`}>{text}</span>
                                {currentOrder.tableNumber && (
                                    <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-lg text-xs font-black uppercase">Mesa {currentOrder.tableNumber}</span>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1">
                                <h3 className="font-bold text-gray-700 border-b pb-1 mb-2">Cliente</h3>
                                <p className="font-semibold text-gray-900">{currentOrder.customerName}</p>
                                <p className="text-sm text-gray-600">Telefone: {currentOrder.customerPhone}</p>
                                 {currentOrder.customerAddress && currentOrder.customerAddress.street !== 'Consumo Local' && (
                                    <p className="text-sm text-gray-600 mt-1">
                                        <strong>Endereço:</strong> {currentOrder.customerAddress.street}, {currentOrder.customerAddress.number} - {currentOrder.customerAddress.neighborhood}
                                        {currentOrder.customerAddress.complement && `, ${currentOrder.customerAddress.complement}`}
                                        <br/>
                                        CEP: {currentOrder.customerAddress.zipCode}
                                    </p>
                                )}
                                {currentOrder.tableNumber && (
                                     <p className="text-sm text-purple-600 font-bold mt-1 flex items-center gap-1">
                                         <StoreIcon className="w-4 h-4" /> CONSUMO LOCAL NA MESA {currentOrder.tableNumber}
                                     </p>
                                )}
                                <p className="text-sm text-gray-600">Pagamento: <span className="font-medium text-gray-900">{currentOrder.paymentMethod}</span></p>
                                {currentOrder.changeFor && (
                                    <div className="mt-1 p-2 bg-orange-50 border border-orange-100 rounded-lg">
                                        <p className="text-xs font-black text-orange-700 uppercase">Troco para: R$ {currentOrder.changeFor.toFixed(2)}</p>
                                        <p className="text-xs font-bold text-orange-600">Troco: R$ {(currentOrder.changeFor - currentOrder.totalPrice).toFixed(2)}</p>
                                    </div>
                                )}
                                <div className={`mt-2 p-2 rounded-lg border flex items-center gap-2 ${currentOrder.wantsSachets ? 'bg-green-50 border-green-100 text-green-700' : 'bg-gray-50 border-gray-100 text-gray-500'}`}>
                                    <div className={`w-2 h-2 rounded-full ${currentOrder.wantsSachets ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                                    <span className="text-xs font-black uppercase">
                                        {currentOrder.wantsSachets ? 'Enviar Sachês: SIM' : 'Não enviar sachês'}
                                    </span>
                                </div>
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-bold text-gray-700 border-b pb-1 mb-2">Restaurante</h3>
                                <p className="font-semibold text-gray-900">{currentOrder.restaurantName}</p>
                                <p className="text-sm text-gray-600">{currentOrder.restaurantAddress}</p>
                                <p className="text-sm text-gray-600">Telefone: {currentOrder.restaurantPhone}</p>
                            </div>
                        </div>
                        
                        {/* CONDIMENTS PREFERENCE HIGHLIGHT */}
                        {!currentOrder.tableNumber && (
                            <div className={`p-4 rounded-xl border-2 flex items-center gap-4 transition-all shadow-sm ${currentOrder.wantsSachets ? 'bg-emerald-50 border-emerald-500' : 'bg-gray-50 border-gray-100 opacity-70'}`}>
                                <div className={`p-3 rounded-full ${currentOrder.wantsSachets ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-200 text-gray-400'}`}>
                                    <LeafIcon className="w-6 h-6" />
                                </div>
                                <div className="flex-grow">
                                    <p className="text-sm font-black text-gray-800 uppercase tracking-wide">
                                        {currentOrder.wantsSachets ? '🌿 Enviar Sachês e Talheres' : '🚫 Não enviar sachês/talheres'}
                                    </p>
                                </div>
                            </div>
                        )}

                        <div>
                            <h3 className="font-bold text-gray-700 border-b pb-1 mb-3">Itens do Pedido</h3>
                            <ul className="space-y-3 text-gray-800">
                                {currentOrder.items.length > 0 ? currentOrder.items.map(item => (
                                    <li key={item.id} className="flex justify-between items-start border-b border-gray-100 pb-2 last:border-0">
                                        <div className="flex-grow">
                                            <p className="font-semibold">{item.quantity}x {item.name} {item.sizeName && `(${item.sizeName})`} {item.weight && item.isKiloItem && <span className="text-gray-500 font-normal">({Number(item.weight).toFixed(3)}kg)</span>}</p>
                                            
                                            {item.selectedOptions && item.selectedOptions.length > 0 && (
                                                <ul className="text-xs text-blue-600 mt-1 pl-2 border-l-2 border-blue-200 space-y-0.5">
                                                    {item.selectedOptions.map((opt, idx) => (
                                                        <li key={idx} className="font-medium">
                                                            • {opt.groupTitle}: {opt.optionName}
                                                            {opt.price > 0 && ` (+ R$ ${Number(opt.price).toFixed(2)})`}
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}

                                            {item.halves && item.halves.length > 1 && (
                                                <p className="text-xs text-gray-500 pl-2">½ {item.halves[0].name} | ½ {item.halves[1].name}</p>
                                            )}

                                            {item.selectedAddons && (
                                                <ul className="text-xs text-gray-500 pl-2 mt-1">
                                                    {item.selectedAddons.map(addon => (
                                                        <li key={addon.id}>+ {addon.name} {addon.price > 0 && `(+ R$ ${Number(addon.price).toFixed(2)})`}</li>
                                                    ))}
                                                </ul>
                                            )}
                                            
                                            {item.notes && <p className="text-xs text-orange-600 font-bold mt-1">Nota: {item.notes}</p>}
                                        </div>
                                        <p className="font-semibold ml-4 whitespace-nowrap">R$ {(Number(item.price) * item.quantity).toFixed(2)}</p>
                                    </li>
                                )) : (
                                    <li className="text-center py-4 text-gray-400 italic">Comanda vazia</li>
                                )}
                            </ul>
                        </div>

                        <div className="border-t pt-4 space-y-2">
                            {currentOrder.subtotal && (
                              <div className="flex justify-between text-gray-600 text-sm">
                                <span>Subtotal</span>
                                <span>R$ {Number(currentOrder.subtotal).toFixed(2)}</span>
                              </div>
                            )}
                            {currentOrder.discountAmount && Number(currentOrder.discountAmount) > 0 && (
                              <div className="flex justify-between text-green-600 text-sm font-semibold">
                                <span>Desconto ({currentOrder.couponCode})</span>
                                <span>- R$ {Number(currentOrder.discountAmount).toFixed(2)}</span>
                              </div>
                            )}
                            {currentOrder.deliveryFee != null && Number(currentOrder.deliveryFee) > 0 && (
                                <div className="flex justify-between text-gray-600 text-sm">
                                    <span>Taxa de Entrega</span>
                                    <span>R$ {Number(currentOrder.deliveryFee).toFixed(2)}</span>
                                </div>
                            )}
                            <div className="flex justify-between items-center font-bold text-lg sm:text-xl text-gray-900 border-t pt-2 mt-1">
                                <span>Total do Pedido</span>
                                <span>R$ {Number(currentOrder.totalPrice).toFixed(2)}</span>
                            </div>
                            
                            {/* EXIBIÇÃO DE PAGAMENTOS PARCIAIS SE HOUVER */}
                            {currentOrder.paymentHistory && currentOrder.paymentHistory.length > 0 && (
                                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 space-y-1 mt-4">
                                    <div className="flex justify-between text-emerald-800 text-xs font-bold uppercase">
                                        <span>Total Já Pago:</span>
                                        <span>R$ {totalPaid.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-red-600 text-sm font-black uppercase">
                                        <span>Restante:</span>
                                        <span>R$ {(currentOrder.totalPrice - totalPaid).toFixed(2)}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-3 bg-white sticky bottom-0">
                        <div className="flex flex-wrap gap-2 items-center">
                            {canEditOrder && (
                                <button
                                    type="button"
                                    onClick={() => setIsEditing(true)}
                                    className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700 transition-all active:scale-95 shadow-md"
                                >
                                    <EditIcon className="w-5 h-5"/>
                                    <span className="hidden sm:inline">Editar</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={handlePrintFull}
                                className="flex items-center space-x-1.5 px-3 sm:px-4 py-2 rounded-lg bg-gray-700 text-white font-bold hover:bg-gray-800 transition-all active:scale-95 shadow-md text-xs sm:text-sm"
                                title="Imprimir cupom completo (Caixa/Entrega)"
                            >
                                <PrintIcon className="w-4 h-4 sm:w-5 sm:h-5"/>
                                <span>{hasKitchenPrinter ? 'Via Caixa' : 'Imprimir'}</span>
                            </button>
                            {Boolean(restaurant?.enableFiscal) && (
                                <>
                                    <button
                                        type="button"
                                        onClick={handlePrintFiscal}
                                        className="flex items-center space-x-1.5 px-3 sm:px-4 py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-black transition-all active:scale-95 shadow-md text-xs sm:text-sm"
                                        title="Imprimir Cupom Fiscal Eletrônico (NFC-e / SAT)"
                                    >
                                        <span>🧾</span>
                                        <span>Cupom Fiscal</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowFiscalInvoiceModal(true)}
                                        className="flex items-center space-x-1.5 px-3 sm:px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-black transition-all active:scale-95 shadow-md text-xs sm:text-sm"
                                        title="Visualizar XML da Focus NFe e DANFE Simplificado"
                                    >
                                        <span>🔍</span>
                                        <span>Ver Nota (XML/DANFE)</span>
                                    </button>
                                </>
                            )}
                            {hasKitchenPrinter && (
                                <button
                                    type="button"
                                    onClick={handlePrintKitchen}
                                    className="flex items-center space-x-1.5 px-3 sm:px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold transition-all active:scale-95 shadow-md text-xs sm:text-sm"
                                    title="Enviar/Imprimir comanda para a Cozinha"
                                >
                                    <span>🍳</span>
                                    <span>Imprimir Cozinha</span>
                                </button>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 sm:px-6 py-2 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 transition-all active:scale-95 shadow-md text-xs sm:text-sm ml-auto"
                        >
                            Fechar
                        </button>
                    </div>
                </div>
            </div>
            {isLocalPrinting && (
                <div ref={printSourceRef} className="hidden print:block" aria-hidden="true">
                    <PrintableOrder
                        order={currentOrder}
                        printerWidth={getEffectiveWidth(printMode)}
                        printMode={printMode}
                        restaurant={restaurant}
                    />
                </div>
            )}

            {isEditing && (
                <OrderEditorModal
                    isOpen={isEditing}
                    onClose={() => setIsEditing(false)}
                    order={currentOrder}
                    onSave={handleOrderUpdated}
                    restaurantId={currentOrder.restaurantId}
                    restaurantName={currentOrder.restaurantName}
                />
            )}

            {showFiscalInvoiceModal && (
                <FiscalInvoiceViewModal
                    isOpen={showFiscalInvoiceModal}
                    onClose={() => setShowFiscalInvoiceModal(false)}
                    order={currentOrder}
                    restaurant={restaurant}
                    printerWidth={printerWidth}
                />
            )}

            {isFiscalDocModalOpen && (
                <FiscalDocumentModal
                    isOpen={isFiscalDocModalOpen}
                    onClose={() => setIsFiscalDocModalOpen(false)}
                    order={currentOrder}
                    onConfirm={handleConfirmFiscalDoc}
                    actionLabel="Imprimir Cupom Fiscal"
                />
            )}
        </>
    );
};

export default OrderDetailsModal;
