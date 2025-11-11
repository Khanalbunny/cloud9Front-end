"use client";

import { Button } from "@/components/ui/button";
import { Download, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

interface InvoiceItem {
  name: string;
  quantity: number;
  price: number;
}

interface InvoiceData {
  orderId: string;
  orderDate: string;
  userName: string;
  userPhone: string;
  deliveryAddress: string;
  paymentStatus: string;
  paymentMethod: string;
  items: InvoiceItem[];
  promoDiscount?: number;
  loyaltyAmountRedeemed?: number;
  loyaltyPointsEarned?: number;
  orderType: string;
  deliveryFee?: number;
}

interface OrderInvoiceProps {
  invoiceData: InvoiceData;
  canDownload?: boolean;
}

export function OrderInvoice({ invoiceData, canDownload = true }: OrderInvoiceProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [justDownloaded, setJustDownloaded] = useState(false);

  const handleDownloadPDF = async () => {
    if (!canDownload) {
      toast.error("Invoice download is only available for paid orders");
      return;
    }

    if (isDownloading) {
      return;
    }

    try {
      setIsDownloading(true);
      toast.info("Generating invoice...", { duration: 2000 });
      
      // Call server-side PDF generation API
      const response = await fetch(`/api/invoice/pdf?orderId=${invoiceData.orderId}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate PDF');
      }

      // Get PDF blob from response
      const pdfBlob = await response.blob();
      
      // Create object URL
      const pdfUrl = URL.createObjectURL(pdfBlob);
      
      // Create download link
      const downloadLink = document.createElement('a');
      downloadLink.href = pdfUrl;
      downloadLink.download = `Invoice-${invoiceData.orderId}.pdf`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      // Check if we're in an iframe
      const isInIframe = window.self !== window.top;
      
      if (!isInIframe) {
        // Not in iframe, safe to open in new tab
        window.open(pdfUrl, '_blank', 'noopener,noreferrer');
      }
      
      // Show success state
      setJustDownloaded(true);
      toast.success("Invoice downloaded successfully!");
      
      // Reset downloaded state after 3 seconds
      setTimeout(() => {
        setJustDownloaded(false);
      }, 3000);
      
      // Clean up object URL after a longer delay to ensure download completes
      setTimeout(() => URL.revokeObjectURL(pdfUrl), 5000);
      
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error(`Failed to generate invoice: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsDownloading(false);
    }
  };

  // Calculate subtotal from items ONLY
  const itemsSubtotal = invoiceData.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  // Get delivery fee from invoice data or calculate it
  const deliveryFee = invoiceData.deliveryFee !== undefined 
    ? invoiceData.deliveryFee 
    : (invoiceData.orderType === 'delivery' ? (itemsSubtotal < 499 ? 50 : 0) : 0);
  
  // Calculate grand total
  const grandTotal = itemsSubtotal + deliveryFee - (invoiceData.promoDiscount || 0) - (invoiceData.loyaltyAmountRedeemed || 0);

  // Calculate loyalty points earned based on ITEMS AMOUNT ONLY (excluding delivery fee)
  const pointsEarned = (itemsSubtotal / 100).toFixed(2);

  const isPaid = invoiceData.paymentStatus === 'paid';

  return (
    <div className="space-y-4">
      {canDownload && isPaid && (
        <div className="flex justify-center">
          <Button 
            onClick={handleDownloadPDF}
            disabled={isDownloading}
            className={`
              font-semibold transition-all duration-300
              ${justDownloaded 
                ? 'bg-green-500 text-white hover:bg-green-600' 
                : 'bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] hover:scale-105'
              }
            `}
          >
            {justDownloaded ? (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Downloaded
              </>
            ) : isDownloading ? (
              <>
                <div className="h-4 w-4 mr-2 border-2 border-[#000000] border-t-transparent rounded-full animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Download Invoice
              </>
            )}
          </Button>
        </div>
      )}

      {!isPaid && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-center">
          <p className="text-sm text-yellow-800">
            Invoice download will be available once payment status is marked as "Paid"
          </p>
        </div>
      )}

      {/* Preview invoice on page */}
      <div className="bg-[#000000] text-white rounded-lg p-8 border border-[#D4AF37]/40">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-[#D4AF37] mb-1">Cloud 9 Cafe</h1>
            <p className="text-sm text-gray-300">Devinagar-11, Butwal, Nepal</p>
            <p className="text-sm text-gray-300">Phone: +977 9800000000</p>
          </div>

          {/* Invoice Info */}
          <div className="border border-[#D4AF37]/40 rounded-lg p-4 mb-6 text-sm text-gray-300">
            <p className="mb-1">
              <span className="text-white font-semibold">Invoice ID:</span> {invoiceData.orderId}
            </p>
            <p>
              <span className="text-white font-semibold">Date:</span> {new Date(invoiceData.orderDate).toLocaleDateString('en-CA')}
            </p>
          </div>

          {/* Customer Details */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-[#D4AF37] mb-2">Customer Details</h2>
            <p className="text-sm text-gray-300 mb-1">{invoiceData.userName}</p>
            <p className="text-sm text-gray-300">{invoiceData.userPhone}</p>
          </div>

          {/* Items Table */}
          <table className="w-full text-sm text-gray-300 mb-8">
            <thead>
              <tr className="border-b border-[#D4AF37]/40">
                <th className="text-left py-2">Item</th>
                <th className="text-center py-2">Qty</th>
                <th className="text-right py-2">Price</th>
                <th className="text-right py-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoiceData.items.map((item, index) => (
                <tr key={index} className="border-b border-gray-800">
                  <td className="py-2">{item.name}</td>
                  <td className="text-center py-2">{item.quantity}</td>
                  <td className="text-right py-2">Rs. {item.price.toFixed(2)}</td>
                  <td className="text-right py-2">Rs. {(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="text-sm text-gray-300 mb-6">
            <div className="flex justify-between mb-1">
              <span>Items Subtotal:</span>
              <span className="text-white">Rs. {itemsSubtotal.toFixed(2)}</span>
            </div>
            {invoiceData.orderType === 'delivery' && (
              <div className="flex justify-between mb-1">
                <span>
                  Delivery Charge:
                  {deliveryFee === 0 && itemsSubtotal >= 499 && (
                    <span className="text-xs text-green-400 ml-1">(Free on orders ≥ Rs. 499)</span>
                  )}
                </span>
                <span className={deliveryFee === 0 && itemsSubtotal >= 499 ? "text-green-400 font-semibold" : "text-white"}>
                  {deliveryFee === 0 && itemsSubtotal >= 499 ? 'FREE' : `Rs. ${deliveryFee.toFixed(2)}`}
                </span>
              </div>
            )}
            {invoiceData.promoDiscount && invoiceData.promoDiscount > 0 && (
              <div className="flex justify-between mb-1 text-green-400">
                <span>Promo Discount:</span>
                <span>- Rs. {invoiceData.promoDiscount.toFixed(2)}</span>
              </div>
            )}
            {invoiceData.loyaltyAmountRedeemed && invoiceData.loyaltyAmountRedeemed > 0 && (
              <div className="flex justify-between mb-1 text-purple-400">
                <span>Loyalty Discount:</span>
                <span>- Rs. {invoiceData.loyaltyAmountRedeemed.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-[#D4AF37] mt-3 pt-3 border-t border-gray-700">
              <span>Grand Total:</span>
              <span>Rs. {grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Loyalty Points Banner */}
          <div className="bg-[#D4AF37]/10 border border-[#D4AF37]/40 text-[#D4AF37] rounded-lg p-3 mb-4">
            <div className="text-center text-sm mb-2">
              🎁 You earned <span className="font-bold">{pointsEarned} points</span> from this order
            </div>
            <div className="text-xs text-gray-400 text-center">
              Points calculated on items amount only (Rs. {itemsSubtotal.toFixed(2)}) • Delivery charge excluded
            </div>
          </div>

          {/* QR Code */}
          <div className="flex justify-center mt-6">
            <div className="bg-white p-3 rounded">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=https://cloud-9-cafe-ordering-system.vercel.app/orders/${invoiceData.orderId}`} 
                alt="QR Code"
                width="110"
                height="110"
              />
            </div>
          </div>

          <p className="text-center text-gray-400 text-xs mt-4">Scan to View Order</p>
          <p className="text-center text-[#D4AF37] font-semibold mt-6 text-sm">Thank you for dining with us!</p>
        </div>
      </div>
    </div>
  );
}