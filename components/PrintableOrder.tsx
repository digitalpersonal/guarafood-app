import React from 'react';
import type { Order, Restaurant } from '../types';

import FiscalDanfeReceipt from './FiscalDanfeReceipt';

interface PrintableOrderProps {
    order: Order;
    printerWidth?: number; // 80 or 58
    printMode?: 'full' | 'kitchen' | 'admin' | 'fiscal'; 
    printedItems?: string[]; // IDs of items already printed (for kitchen mode)
    restaurant?: Restaurant | null;
}

const sanitizePrintText = (str?: string): string => {
    if (!str) return '';
    return str
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/[–—]/g, '-')
        .trim();
};

const PrintableOrder: React.FC<PrintableOrderProps> = ({ order, printerWidth = 80, printMode = 'full', printedItems = [], restaurant }) => {
    const isMobileDevice = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (!order) {
        console.error(`[PrintableOrder]${isMobileDevice ? '[MOBILE]' : ''} Pedido nulo/inválido recebido para renderização.`, { printMode, printerWidth });
        return null;
    }

    const paperSize = printerWidth === 58 ? '44mm' : '64mm';

    const sidePadding = printerWidth === 58 ? '0.5mm' : '1mm';
    const baseFontSize = printerWidth === 58 ? '9.5px' : '10.5px';
    const headerFontSize = printerWidth === 58 ? '10.5px' : '11.5px';
    const titleFontSize = printerWidth === 58 ? '13px' : '14px';
    const smallFontSize = printerWidth === 58 ? '8.5px' : '9px';
    const lineHeight = printerWidth === 58 ? '1.2' : '1.15';

    const safePaymentMethod = order.paymentMethod || 'A Combinar';
    const pmLower = safePaymentMethod.toLowerCase();
    const isPixMethod = pmLower.includes('pix');
    const isPaidOrder = order.paymentStatus === 'paid' && order.status !== 'Aguardando Pagamento';
    const isAutoAppPixPaid = isPixMethod && isPaidOrder && !pmLower.includes('comprovante');
    const isManualPixConfirmed = isPixMethod && isPaidOrder && pmLower.includes('comprovante');
    const isPixPending = isPixMethod && !isPaidOrder;
    
    const isPickup = !order.customerAddress || 
                     !order.customerAddress.street ||
                     order.customerAddress.street.includes('Retirada') || 
                     order.customerAddress.street.includes('Consumo Local') ||
                     order.tableNumber !== undefined ||
                     order.comandaNumber !== undefined;

    const displayOrderNum = order.order_number 
        ? `${String(order.order_number).padStart(3, '0')}`
        : `${(order.id || '0000').substring(Math.max(0, (order.id || '0000').length - 4)).toUpperCase()}`;

    const displaySubtotal = Number(order.subtotal) > 0 
        ? Number(order.subtotal) 
        : (order.items || []).reduce((acc, item) => acc + (Number(item.price || 0) * (item.quantity || 1)), 0);
    
    const displayTotal = Number(order.totalPrice) > 0 
        ? Number(order.totalPrice) 
        : (displaySubtotal + Number(order.deliveryFee || 0) - Number(order.discountAmount || 0));

    if (printMode === 'fiscal') {
        return (
            <div id="thermal-receipt-container" style={{ width: paperSize, margin: '0 auto', background: '#fff', color: '#000' }}>
                <FiscalDanfeReceipt
                    order={order}
                    restaurant={restaurant}
                    printerWidth={printerWidth}
                />
            </div>
        );
    }

    // Filter items for kitchen/admin printing (only new items)
    const itemsToPrint = (printMode === 'kitchen' || printMode === 'admin')
        ? (order.items || []).filter(item => !printedItems.includes(item.id))
        : (order.items || []);

    // If no items to print, don't render anything to avoid blank prints
    if (itemsToPrint.length === 0) {
        console.error(`[PrintableOrder]${isMobileDevice ? '[MOBILE]' : ''} Payload sem itens válidos para renderizar o cupom.`, {
            orderId: order.id,
            orderNumber: order.order_number,
            printMode,
            rawItemsCount: order.items?.length || 0,
            printedItemsCount: printedItems?.length || 0,
            isMobileDevice,
        });
        return null; 
    }

    const content = (
        <div id="thermal-receipt-container">
            <style dangerouslySetInnerHTML={{ __html: `
                @media screen {
                    #thermal-receipt-container {
                        display: none !important;
                    }
                }

                @media print {
                    @page {
                        margin: 0 !important;
                        size: ${paperSize};
                    }
                    
                    /* Aggressive reset for printing */
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        width: ${paperSize} !important;
                        height: auto !important;
                        min-height: 0 !important;
                        max-height: none !important;
                        overflow: visible !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }

                    /* Hide everything on the page except #thermal-receipt-container and its ancestors */
                    body *:not(:has(#thermal-receipt-container)):not(#thermal-receipt-container):not(#thermal-receipt-container *) {
                        display: none !important;
                    }

                    /* Show ONLY the thermal container and its children */
                    #thermal-receipt-container, 
                    #thermal-receipt-container *,
                    body > #thermal-receipt-container,
                    body > #thermal-receipt-container * {
                        display: block !important;
                        visibility: visible !important;
                    }

                    /* Explicitly keep tables behaving correctly */
                    #thermal-receipt-container table {
                        display: table !important;
                    }
                    #thermal-receipt-container tr {
                        display: table-row !important;
                    }
                    #thermal-receipt-container th,
                    #thermal-receipt-container td {
                        display: table-cell !important;
                    }

                    /* CRITICAL: Explicitly hide the style tag itself from the print output */
                    #thermal-receipt-container style {
                        display: none !important;
                    }

                    #thermal-receipt-container {
                        position: static !important;
                        left: auto !important;
                        top: auto !important;
                        width: ${paperSize} !important;
                        max-width: ${paperSize} !important;
                        height: auto !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        background: white !important;
                        z-index: 999999 !important;
                        box-sizing: border-box !important;
                    }

                    #thermal-content {
                        width: 100% !important;
                        max-width: ${paperSize} !important;
                        margin: 0 !important;
                        padding: 1mm ${sidePadding} 6mm ${sidePadding} !important;
                        box-sizing: border-box !important;
                    }

                    .section-divider {
                        border-top: 1px dashed black !important;
                        margin: 3px 0 !important;
                        width: 100% !important;
                        height: 1px !important;
                        display: block !important;
                    }

                    /* Prevent items from being split across page breaks if they occur */
                    .item-row, .receipt-header, .payment-box, .condiments-box {
                        break-inside: avoid !important;
                        page-break-inside: avoid !important;
                    }

                    /* Fix for some browsers that add headers/footers */
                    header, footer, nav {
                        display: none !important;
                    }
                }

                #thermal-content {
                    font-family: Arial, Helvetica, -apple-system, sans-serif; 
                    color: #000 !important;
                    line-height: ${lineHeight};
                    background: #fff !important;
                    width: ${paperSize};
                    max-width: ${paperSize};
                    padding: 4px ${sidePadding} 30px ${sidePadding};
                    box-sizing: border-box;
                    margin: 0 auto;
                }

                #thermal-content * {
                    color: #000 !important;
                    background: #fff !important;
                    word-wrap: break-word !important;
                    overflow-wrap: anywhere !important;
                    white-space: normal !important;
                    font-weight: 700 !important;
                    box-sizing: border-box !important;
                }

                .receipt-header {
                    text-align: center;
                    margin-bottom: 4px;
                }

                .order-number-box {
                    font-size: ${titleFontSize};
                    border: 2px solid #000;
                    display: inline-block;
                    padding: 4px 10px;
                    margin: 4px 0;
                    line-height: 1.1;
                    font-weight: 900 !important;
                    text-transform: uppercase;
                }

                .mode-indicator {
                    font-size: ${headerFontSize};
                    font-weight: 900 !important;
                    text-align: center;
                    padding: 4px 0;
                    margin: 3px 0;
                    text-transform: uppercase;
                    border-top: 1.5px solid #000;
                    border-bottom: 1.5px solid #000;
                    display: block;
                    width: 100%;
                }

                .section-divider {
                    border-top: 1px solid #000;
                    margin: 3px 0;
                }

                .label-center {
                    text-align: center;
                    font-size: ${smallFontSize};
                    font-weight: 900 !important;
                    letter-spacing: 0.5px;
                    margin: 2px 0;
                }

                .payment-box {
                    border: 2px solid #000;
                    padding: 5px;
                    text-align: center;
                    margin-top: 6px;
                    font-size: ${baseFontSize};
                    text-transform: uppercase;
                }

                .condiments-box {
                    border: 1.5px solid #000;
                    padding: 4px;
                    text-align: center;
                    margin: 3px 0;
                    font-size: ${headerFontSize};
                    font-weight: 900 !important;
                }
            ` }} />

            <div id="thermal-content">
                {/* CABEÇALHO */}
                <div className="receipt-header">
                    <div style={{ fontSize: headerFontSize, fontWeight: '900', marginBottom: '2px' }}>{sanitizePrintText(order.restaurantName).toUpperCase()}</div>
                    <div style={{ fontSize: smallFontSize, fontWeight: 'bold', marginBottom: '4px' }}>
                        {new Date(order.timestamp).toLocaleDateString('pt-BR')} - {new Date(order.timestamp).toLocaleTimeString('pt-BR').substring(0,5)}
                    </div>
                    <div className="order-number-box">
                        {printMode === 'kitchen' ? 'COZINHA / BAR' : printMode === 'admin' ? 'VIA ADMINISTRADOR' : `PEDIDO: ${displayOrderNum}`}
                    </div>
                </div>

                {order.preorderInfo && (
                    <div style={{
                        border: '3px solid #000',
                        backgroundColor: '#000',
                        color: '#fff',
                        textAlign: 'center',
                        padding: '6px',
                        margin: '4px 0',
                        fontSize: headerFontSize,
                        fontWeight: '900',
                        textTransform: 'uppercase'
                    }}>
                        *** {order.preorderInfo.toUpperCase()} ***
                    </div>
                )}

                <div className="section-divider"></div>

                {/* MODO DE ENTREGA */}
                <div className="mode-indicator" style={{ border: '2px solid #000', margin: '4px 0', padding: '4px' }}>
                    {order.tableNumber 
                        ? `>> MESA ${order.tableNumber}${order.comandaNumber ? ` (CMD ${order.comandaNumber})` : ''} <<` 
                        : order.comandaNumber
                            ? `>> COMANDA #${order.comandaNumber} <<`
                            : isPickup 
                                ? ">> RETIRADA NO BALCÃO <<" 
                                : ">> ENTREGA EM DOMICÍLIO <<"}
                </div>

                {/* SACHÊS / CONDIMENTOS */}
                {printMode === 'full' && (
                    <div className="condiments-box" style={{ border: '2px solid #000', margin: '4px 0', padding: '4px', textAlign: 'center' }}>
                        {order.wantsSachets 
                            ? ">>> ENVIAR SACHÊS <<<" 
                            : ">>> NÃO ENVIAR SACHÊS <<<"}
                    </div>
                )}

                {/* DADOS DO CLIENTE / ENTREGA */}
                {(order.customerName || order.customerPhone) && (
                    <div style={{ marginTop: '2px', marginBottom: '4px', fontSize: baseFontSize, border: '2px solid #000', padding: '3px' }}>
                        <div style={{ fontWeight: '900', textAlign: 'center', borderBottom: '2px solid #000', paddingBottom: '2px', marginBottom: '3px' }}>
                            {isPickup ? 'DADOS DO CLIENTE' : 'DADOS DE ENTREGA'}
                        </div>
                        <div style={{ marginBottom: '1px' }}><strong>CLIENTE:</strong> {(order.customerName || 'Cliente').toUpperCase()}</div>
                        <div style={{ marginBottom: '1px' }}><strong>FONE:</strong> {order.customerPhone || '-'}</div>
                        
                        {!isPickup && order.customerAddress && (
                            <div style={{ marginBottom: '1px' }}>
                                <strong>END: </strong>
                                {(order.customerAddress.street || '').toUpperCase()}, {order.customerAddress.number || ''}
                                {order.customerAddress.complement && `, ${order.customerAddress.complement.toUpperCase()}`}
                                {order.customerAddress.neighborhood && ` - ${order.customerAddress.neighborhood.toUpperCase()}`}
                            </div>
                        )}
                    </div>
                )}

                {/* VISUALIZAÇÃO APENAS PARA COZINHA/ADMIN (SEM PREÇOS TOTAIS) */}
                {(printMode === 'kitchen' || printMode === 'admin') && (
                     <div style={{ textAlign: 'center', margin: '6px 0', fontSize: headerFontSize, fontWeight: '900' }}>
                        *** NOVOS ITENS ***
                     </div>
                )}

                {/* SEÇÃO ITENS */}
                <div className="section-divider"></div>
                <div className="label-center">ITENS DO PEDIDO</div>
                <div className="section-divider"></div>

                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '6px', tableLayout: 'fixed' }}>
                    <tbody>
                        {itemsToPrint.map((item, index) => {
                            const qty = Number(item.quantity) || 1;
                            return (
                            <React.Fragment key={index}>
                                <tr>
                                    <td style={{ 
                                        textAlign: 'left', 
                                        verticalAlign: 'top', 
                                        textTransform: 'uppercase', 
                                        fontSize: headerFontSize, 
                                        paddingBottom: '3px', 
                                        paddingRight: '3px', 
                                        fontWeight: '900'
                                    }}>
                                        {qty}x {item.name} {item.sizeName && `(${item.sizeName})`} {item.weight && item.isKiloItem && `(${Number(item.weight).toFixed(3)}kg)`}
                                    </td>
                                    <td style={{ 
                                        textAlign: 'right', 
                                        verticalAlign: 'top', 
                                        fontSize: headerFontSize, 
                                        whiteSpace: 'nowrap', 
                                        paddingBottom: '3px', 
                                        fontWeight: '900',
                                        width: printerWidth === 58 ? '42px' : '48px'
                                    }}>
                                        {(Number(item.price || 0) * qty).toFixed(2)}
                                    </td>
                                </tr>
                                {(item.selectedOptions?.length || item.selectedAddons?.length || item.notes) ? (
                                    <tr>
                                        <td colSpan={2} style={{ paddingLeft: '2mm', paddingBottom: '5px' }}>
                                            {item.selectedOptions?.map((opt, i) => (
                                                <div key={i} style={{ fontSize: smallFontSize }}>• {(opt.groupTitle || '').toUpperCase()}: {(opt.optionName || '').toUpperCase()} {Number(opt.price) > 0 ? `(+R$ ${Number(opt.price).toFixed(2)})` : ''}</div>
                                            ))}
                                            {item.selectedAddons?.map((a, i) => (
                                                <div key={i} style={{ fontSize: smallFontSize }}>+ {(a.name || '').toUpperCase()}</div>
                                            ))}
                                            {item.notes && (
                                                <div style={{ fontSize: baseFontSize, borderLeft: '3px solid #000', paddingLeft: '2mm', marginTop: '2px', fontWeight: '900', whiteSpace: 'normal' }}>
                                                    OBS: {String(item.notes).toUpperCase()}
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ) : null}
                            </React.Fragment>
                            );
                        })}
                    </tbody>
                </table>

                {/* TOTAIS - APENAS SE NÃO FOR MODO COZINHA */}
                {printMode === 'full' && (
                    <>
                        <div className="section-divider"></div>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: baseFontSize, tableLayout: 'fixed' }}>
                            <tbody>
                                <tr>
                                    <td style={{ textAlign: 'left', paddingBottom: '2px' }}>SUBTOTAL:</td>
                                    <td style={{ textAlign: 'right', paddingBottom: '2px', whiteSpace: 'nowrap', width: printerWidth === 58 ? '70px' : '84px' }}>R$ {displaySubtotal.toFixed(2)}</td>
                                </tr>
                                {!isPickup && (
                                    <tr>
                                        <td style={{ textAlign: 'left', paddingBottom: '2px' }}>TAXA ENTREGA:</td>
                                        <td style={{ textAlign: 'right', paddingBottom: '2px', whiteSpace: 'nowrap', width: printerWidth === 58 ? '70px' : '84px' }}>R$ {Number(order.deliveryFee || 0).toFixed(2)}</td>
                                    </tr>
                                )}
                                {Number(order.discountAmount || 0) > 0 && (
                                    <tr>
                                        <td style={{ textAlign: 'left', paddingBottom: '2px' }}>DESCONTO:</td>
                                        <td style={{ textAlign: 'right', paddingBottom: '2px', whiteSpace: 'nowrap', width: printerWidth === 58 ? '70px' : '84px' }}>- R$ {Number(order.discountAmount).toFixed(2)}</td>
                                    </tr>
                                )}
                                <tr>
                                    <td colSpan={2} style={{ padding: '0' }}><div className="section-divider" style={{ margin: '3px 0' }}></div></td>
                                </tr>
                                <tr>
                                    <td style={{ textAlign: 'left', fontSize: titleFontSize, fontWeight: '900', paddingTop: '2px' }}>TOTAL:</td>
                                    <td style={{ textAlign: 'right', fontSize: titleFontSize, fontWeight: '900', paddingTop: '2px', whiteSpace: 'nowrap', width: printerWidth === 58 ? '70px' : '84px' }}>R$ {displayTotal.toFixed(2)}</td>
                                </tr>
                            </tbody>
                        </table>

                        {/* PAGAMENTO */}
                        <div className="payment-box">
                            <div style={{ fontWeight: '900' }}>FORMA PGTO: {safePaymentMethod.split('(')[0].trim().toUpperCase()}</div>
                            {(order.changeFor || safePaymentMethod.includes('Troco para')) && (
                                <div style={{ fontSize: headerFontSize, marginTop: '3px', borderTop: '1.5px dashed #000', paddingTop: '3px', fontWeight: '900' }}>
                                    {order.changeFor 
                                        ? `TROCO PARA: R$ ${Number(order.changeFor).toFixed(2)}`
                                        : (safePaymentMethod.match(/\(([^)]+)\)/)?.[1].toUpperCase() || safePaymentMethod.toUpperCase())
                                    }
                                    {order.changeFor && Number(order.changeFor) > displayTotal && (
                                        <div style={{ fontSize: smallFontSize, marginTop: '1px', fontWeight: '900' }}>
                                            TROCO A DEVOLVER: R$ {(Number(order.changeFor) - displayTotal).toFixed(2)}
                                        </div>
                                    )}
                                </div>
                            )}
                            {isAutoAppPixPaid && <div style={{ fontSize: smallFontSize, marginTop: '2px', fontWeight: '900' }}>(PAGO PELO APP)</div>}
                            {isManualPixConfirmed && <div style={{ fontSize: smallFontSize, marginTop: '2px', fontWeight: '900' }}>(PIX CONFIRMADO)</div>}
                            {isPixPending && <div style={{ fontSize: smallFontSize, marginTop: '2px', fontWeight: '900' }}>(AGUARDANDO CONFIRMACAO PIX)</div>}
                        </div>
                    </>
                )}

                {/* RODAPÉ */}
                <div style={{ textAlign: 'center', fontSize: smallFontSize, marginTop: '8px', borderTop: '1px dashed #000', paddingTop: '4px' }}>
                    GUARA-FOOD PDV
                </div>
            </div>
        </div>
    );

    return content;
};

export default PrintableOrder;
