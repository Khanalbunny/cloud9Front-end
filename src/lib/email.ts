import nodemailer from 'nodemailer';

// Email service for Cloud 9 Cafe
// Create SMTP transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendOTPEmail(email: string, otp: string) {
  try {
    // Check if SMTP is configured
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('⚠️  SMTP not configured - OTP would be sent to:', email);
      console.log('📧 OTP Code:', otp);
      return { success: true, message: 'Development mode - OTP logged to console' };
    }

    // Send email using nodemailer
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Cloud 9 Cafe" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Cloud 9 Cafe - Email Verification Code',
      html: `
        <!DOCTYPE html>
              <html>
              <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              </head>
              <body style="margin:0; padding:0; background:#1E1B2C; font-family:'Montserrat', sans-serif;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#1E1B2C; padding:50px 0;">
              <tr>
              <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background:#FDF8F2; border-radius:20px; border:2px solid #F5C518; box-shadow:0 15px 40px rgba(0,0,0,0.3);">
              <tr>
              <td align="center" style="position:relative; padding:60px 30px; background:linear-gradient(135deg, #1E1B2C 0%, #2E2740 100%); color:#F5C518; text-align:center;">
              <h1 style="margin:0; font-family:'Playfair Display', serif; font-size:36px; font-weight:700;">Cloud <span style="color:#FDF8F2;">9</span> Cafe</h1>
              <p style="margin:12px 0 0 0; font-size:18px; font-weight:600;">Your VIP Invitation Awaits</p>
              <div style="position:absolute; top:-30px; right:-30px; width:80px; height:80px; border:2px solid #F5C518; transform:rotate(45deg); opacity:0.15;"></div>
              <div style="position:absolute; bottom:-30px; left:-30px; width:60px; height:60px; border:2px solid #F5C518; transform:rotate(-30deg); opacity:0.1;"></div>
              </td>
              </tr>
              <tr>
              <td align="center" style="padding:40px; text-align:center;">
              <h2 style="margin:0 0 20px 0; color:#1E1B2C; font-size:26px;">Your Exclusive Verification Code</h2>
              <div style="background:linear-gradient(145deg, #FFD700, #F5C518); border-radius:20px; padding:40px 60px; display:inline-block; box-shadow:0 12px 30px rgba(0,0,0,0.4);">
              <p style="margin:0; font-family:'Courier New', monospace; font-size:54px; letter-spacing:14px; font-weight:bold; color:#1E1B2C;">${otp}</p>
              </div>
              <a href="#" style="display:inline-block; padding:16px 50px; margin-top:30px; border-radius:12px; background:#F5C518; color:#1E1B2C; font-weight:700; text-decoration:none;">Verify Now</a>
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:40px;">
              <tr>
              <td align="center" style="padding:15px;">
              <img src="https://img.icons8.com/emoji/48/000000/star-emoji.png" style="display:block; margin:0 auto 10px auto;" />
              <p style="margin:0; color:#1E1B2C; font-size:14px;">Exclusive Offers</p>
              </td>
              <td align="center" style="padding:15px;">
              <img src="https://img.icons8.com/color/48/000000/coffee-to-go.png" style="display:block; margin:0 auto 10px auto;" />
              <p style="margin:0; color:#1E1B2C; font-size:14px;">Fresh Coffee Daily</p>
              </td>
              <td align="center" style="padding:15px;">
              <img src="https://img.icons8.com/color/48/000000/cake.png" style="display:block; margin:0 auto 10px auto;" />
              <p style="margin:0; color:#1E1B2C; font-size:14px;">Delicious Pastries</p>
              </td>
              </tr>
              </table>
              <p style="color:#6b5e5e; font-size:14px; margin-top:30px;">This code expires in <strong>10 minutes</strong>. If you didn't request it, just ignore this email.</p>
              </td>
              </tr>
              <tr>
              <td align="center" style="background:#f9fafb; padding:30px; font-size:12px; color:#9ca3af;">
              <p style="margin:0;">Need help? Visit us at Devinagar-11, Butwal, Nepal</p>
              <p style="margin:5px 0 0 0;">© ${new Date().getFullYear()} Cloud 9 Cafe. All rights reserved.</p>
              </td>
              </tr>
              </table>
              </td>
              </tr>
              </table>
              </body>
              </html>

      `,
    });

    console.log('✅ Email sent successfully:', info.messageId);
    return { success: true, data: info };
  } catch (error) {
    console.error('SMTP email error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to send email' };
  }
}

export async function sendOrderConfirmationEmail(
  email: string,
  orderDetails: {
    orderId: number;
    customerName: string;
    items: Array<{ name: string; quantity: number; price: number }>;
    subtotal: number;
    deliveryFee: number;
    total: number;
    deliveryAddress: string;
    phone: string;
    orderType: string;
    paymentMethod: string;
  }
) {
  try {
    // Check if SMTP is configured
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('⚠️  SMTP not configured - Order confirmation would be sent to:', email);
      console.log('📧 Order Details:', orderDetails);
      return { success: true, message: 'Development mode - Order confirmation logged to console' };
    }

    const itemsHtml = orderDetails.items
      .map(
        (item) => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
            <strong>${item.name}</strong><br>
            <span style="color: #6b7280; font-size: 14px;">Qty: ${item.quantity}</span>
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
            Rs. ${item.price * item.quantity}
          </td>
        </tr>
      `
      )
      .join('');

    // Send email using nodemailer
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Cloud 9 Cafe" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Order Confirmation #${orderDetails.orderId} - Cloud 9 Cafe`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f9fafb;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 40px 0;">
              <tr>
                <td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                      <td style="background: linear-gradient(135deg, #f97316 0%, #fb923c 50%, #fbbf24 100%); padding: 40px; text-align: center;">
                        <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: bold;">
                          Cloud <span style="color: #ffffff;">9</span> Cafe
                        </h1>
                        <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 16px;">Order Confirmation</p>
                      </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                      <td style="padding: 40px;">
                        <h2 style="margin: 0 0 10px 0; color: #1f2937; font-size: 24px;">Thank you for your order!</h2>
                        <p style="margin: 0 0 30px 0; color: #6b7280; font-size: 16px;">
                          Hi ${orderDetails.customerName}, your order has been confirmed and is being processed.
                        </p>
                        
                        <!-- Order Info Box -->
                        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fef3c7; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
                          <tr>
                            <td>
                              <p style="margin: 0 0 10px 0; color: #92400e; font-size: 14px; font-weight: 600;">ORDER NUMBER</p>
                              <p style="margin: 0; color: #f97316; font-size: 32px; font-weight: bold;">#${orderDetails.orderId}</p>
                            </td>
                          </tr>
                        </table>
                        
                        <!-- Order Details -->
                        <h3 style="margin: 30px 0 15px 0; color: #1f2937; font-size: 18px; font-weight: 600;">Order Details</h3>
                        <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
                          ${itemsHtml}
                          <tr>
                            <td style="padding: 12px; background-color: #f9fafb;">
                              <strong>Subtotal</strong>
                            </td>
                            <td style="padding: 12px; background-color: #f9fafb; text-align: right;">
                              Rs. ${orderDetails.subtotal}
                            </td>
                          </tr>
                          ${orderDetails.deliveryFee > 0 ? `
                          <tr>
                            <td style="padding: 12px; background-color: #f9fafb;">
                              <strong>Delivery Fee</strong>
                            </td>
                            <td style="padding: 12px; background-color: #f9fafb; text-align: right;">
                              Rs. ${orderDetails.deliveryFee}
                            </td>
                          </tr>
                          ` : ''}
                          <tr>
                            <td style="padding: 15px; background-color: #fef3c7;">
                              <strong style="font-size: 18px;">Total</strong>
                            </td>
                            <td style="padding: 15px; background-color: #fef3c7; text-align: right;">
                              <strong style="font-size: 18px; color: #f97316;">Rs. ${orderDetails.total}</strong>
                            </td>
                          </tr>
                        </table>
                        
                        <!-- Delivery Info -->
                        <h3 style="margin: 30px 0 15px 0; color: #1f2937; font-size: 18px; font-weight: 600;">Delivery Information</h3>
                        <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px;">
                          <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;"><strong>Order Type:</strong> ${orderDetails.orderType === 'delivery' ? 'Delivery' : 'Dine-in'}</p>
                          <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;"><strong>Address:</strong> ${orderDetails.deliveryAddress}</p>
                          <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;"><strong>Phone:</strong> ${orderDetails.phone}</p>
                          <p style="margin: 0; color: #6b7280; font-size: 14px;"><strong>Payment Method:</strong> ${orderDetails.paymentMethod === 'cash' ? 'Cash on Delivery' :
          orderDetails.paymentMethod === 'esewa' ? 'E-Sewa' : 'Khalti'
        }</p>
                        </div>
                        
                        <div style="margin-top: 30px; padding: 20px; background-color: #f0fdf4; border-left: 4px solid #22c55e; border-radius: 4px;">
                          <p style="margin: 0; color: #15803d; font-size: 14px;">
                            <strong>Status:</strong> Your order is being confirmed. You'll receive updates via notifications.
                          </p>
                        </div>
                        
                        <div style="margin-top: 30px; padding-top: 30px; border-top: 1px solid #e5e7eb;">
                          <p style="margin: 0; color: #9ca3af; font-size: 12px; line-height: 1.5;">
                            Questions? Contact us at Devinagar-11, Butwal, Nepal<br>
                            Thank you for choosing Cloud 9 Cafe!
                          </p>
                        </div>
                      </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                      <td style="background-color: #f9fafb; padding: 30px; text-align: center;">
                        <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                          © ${new Date().getFullYear()} Cloud 9 Cafe. All rights reserved.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
      `,
    });

    console.log('✅ Order confirmation email sent successfully:', info.messageId);
    return { success: true, data: info };
  } catch (error) {
    console.error('Order confirmation SMTP error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to send order confirmation email' };
  }
}

export async function sendOrderCancellationEmail(
  email: string,
  orderDetails: {
    orderId: number;
    customerName: string;
    reason?: string;
    items: Array<{ name: string; quantity: number; price: number }>;
    totalAmount: number;
    deliveryAddress: string;
    phone: string;
    orderType: string;
    paymentMethod: string;
  }
) {
  try {
    // Check if SMTP is configured
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('⚠️  SMTP not configured - Order cancellation would be sent to:', email);
      console.log('📧 Order Details:', orderDetails);
      return { success: true, message: 'Development mode - Order cancellation logged to console' };
    }

    const itemsHtml = orderDetails.items
      .map(
        (item) => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
            <strong>${item.name}</strong><br>
            <span style="color: #6b7280; font-size: 14px;">Qty: ${item.quantity}</span>
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
            Rs. ${item.price * item.quantity}
          </td>
        </tr>
      `
      )
      .join('');

    // Send email using nodemailer
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Cloud 9 Cafe" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `Order Cancelled #${orderDetails.orderId} - Cloud 9 Cafe`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f9fafb;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 40px 0;">
              <tr>
                <td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                      <td style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #b91c1c 100%); padding: 40px; text-align: center;">
                        <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: bold;">
                          Cloud <span style="color: #ffffff;">9</span> Cafe
                        </h1>
                        <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 16px;">Order Cancellation</p>
                      </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                      <td style="padding: 40px;">
                        <h2 style="margin: 0 0 10px 0; color: #1f2937; font-size: 24px;">Order Cancelled</h2>
                        <p style="margin: 0 0 30px 0; color: #6b7280; font-size: 16px;">
                          Hi ${orderDetails.customerName}, your order has been cancelled.
                        </p>
                        
                        <!-- Order Info Box -->
                        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fee2e2; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
                          <tr>
                            <td>
                              <p style="margin: 0 0 10px 0; color: #7f1d1d; font-size: 14px; font-weight: 600;">ORDER NUMBER</p>
                              <p style="margin: 0; color: #dc2626; font-size: 32px; font-weight: bold;">#${orderDetails.orderId}</p>
                            </td>
                          </tr>
                        </table>
                        
                        ${orderDetails.reason ? `
                        <!-- Cancellation Reason -->
                        <div style="margin-bottom: 30px; padding: 20px; background-color: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 4px;">
                          <p style="margin: 0 0 8px 0; color: #92400e; font-size: 14px; font-weight: 600;">CANCELLATION REASON</p>
                          <p style="margin: 0; color: #78350f; font-size: 14px; line-height: 1.5;">
                            ${orderDetails.reason}
                          </p>
                        </div>
                        ` : ''}
                        
                        <!-- Order Details -->
                        <h3 style="margin: 30px 0 15px 0; color: #1f2937; font-size: 18px; font-weight: 600;">Order Details</h3>
                        <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
                          ${itemsHtml}
                          <tr>
                            <td style="padding: 15px; background-color: #fee2e2;">
                              <strong style="font-size: 18px;">Total Amount</strong>
                            </td>
                            <td style="padding: 15px; background-color: #fee2e2; text-align: right;">
                              <strong style="font-size: 18px; color: #dc2626;">Rs. ${orderDetails.totalAmount}</strong>
                            </td>
                          </tr>
                        </table>
                        
                        <!-- Delivery Info -->
                        <h3 style="margin: 30px 0 15px 0; color: #1f2937; font-size: 18px; font-weight: 600;">Order Information</h3>
                        <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px;">
                          <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;"><strong>Order Type:</strong> ${orderDetails.orderType === 'delivery' ? 'Delivery' : 'Dine-in'}</p>
                          <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;"><strong>Address:</strong> ${orderDetails.deliveryAddress}</p>
                          <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;"><strong>Phone:</strong> ${orderDetails.phone}</p>
                          <p style="margin: 0; color: #6b7280; font-size: 14px;"><strong>Payment Method:</strong> ${orderDetails.paymentMethod === 'cash' ? 'Cash on Delivery' :
          orderDetails.paymentMethod === 'esewa' ? 'E-Sewa' : 'Khalti'
        }</p>
                        </div>
                        
                        <div style="margin-top: 30px; padding: 20px; background-color: #dbeafe; border-left: 4px solid #3b82f6; border-radius: 4px;">
                          <p style="margin: 0; color: #1e40af; font-size: 14px;">
                            <strong>Need help?</strong> If you have any questions about this cancellation, please contact us at Devinagar-11, Butwal, Nepal or place a new order anytime.
                          </p>
                        </div>
                        
                        <div style="margin-top: 30px; padding-top: 30px; border-top: 1px solid #e5e7eb;">
                          <p style="margin: 0; color: #9ca3af; font-size: 12px; line-height: 1.5;">
                            Thank you for choosing Cloud 9 Cafe. We hope to serve you again soon!
                          </p>
                        </div>
                      </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                      <td style="background-color: #f9fafb; padding: 30px; text-align: center;">
                        <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                          © ${new Date().getFullYear()} Cloud 9 Cafe. All rights reserved.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
      `,
    });

    console.log('✅ Order cancellation email sent successfully:', info.messageId);
    return { success: true, data: info };
  } catch (error) {
    console.error('Order cancellation SMTP error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to send order cancellation email' };
  }
}

export async function sendOrderStatusEmail(
  email: string,
  orderDetails: {
    orderId: number;
    customerName: string;
    status: string;
    items: Array<{ name: string; quantity: number; price: number }>;
    totalAmount: number;
    deliveryAddress: string;
    phone: string;
    orderType: string;
    paymentMethod: string;
  }
) {
  try {
    // Check if SMTP is configured
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('⚠️  SMTP not configured - Order status update would be sent to:', email);
      console.log('📧 Order Details:', orderDetails);
      return { success: true, message: 'Development mode - Order status update logged to console' };
    }

    const statusInfo: Record<string, { title: string; message: string; color: string; bgColor: string }> = {
      'confirming': {
        title: 'Order Confirmed! 🎉',
        message: 'Great news! Your order has been confirmed and will be prepared shortly.',
        color: '#f97316',
        bgColor: '#fef3c7'
      },
      'preparing': {
        title: 'Preparing Your Order 👨‍🍳',
        message: 'Our chefs are preparing your delicious meal right now!',
        color: '#3b82f6',
        bgColor: '#dbeafe'
      },
      'ready': {
        title: 'Order Ready! ✅',
        message: 'Your order is ready for pickup or delivery.',
        color: '#10b981',
        bgColor: '#d1fae5'
      },
      'out for delivery': {
        title: 'Out for Delivery 🚚',
        message: 'Your order is on its way! It will arrive soon.',
        color: '#8b5cf6',
        bgColor: '#ede9fe'
      },
      'delivered': {
        title: 'Order Delivered! 🎊',
        message: 'Your order has been delivered. Enjoy your meal!',
        color: '#22c55e',
        bgColor: '#dcfce7'
      }
    };

    const currentStatus = statusInfo[orderDetails.status] || {
      title: 'Order Status Updated',
      message: `Your order status has been updated to ${orderDetails.status}`,
      color: '#6b7280',
      bgColor: '#f3f4f6'
    };

    const itemsHtml = orderDetails.items
      .map(
        (item) => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
            <strong>${item.name}</strong><br>
            <span style="color: #6b7280; font-size: 14px;">Qty: ${item.quantity}</span>
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
            Rs. ${item.price * item.quantity}
          </td>
        </tr>
      `
      )
      .join('');

    // Send email using nodemailer
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Cloud 9 Cafe" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `${currentStatus.title} - Order #${orderDetails.orderId}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f9fafb;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 40px 0;">
              <tr>
                <td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                      <td style="background: linear-gradient(135deg, #f97316 0%, #fb923c 50%, #fbbf24 100%); padding: 40px; text-align: center;">
                        <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: bold;">
                          Cloud <span style="color: #ffffff;">9</span> Cafe
                        </h1>
                        <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 16px;">Order Status Update</p>
                      </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                      <td style="padding: 40px;">
                        <h2 style="margin: 0 0 10px 0; color: #1f2937; font-size: 24px;">${currentStatus.title}</h2>
                        <p style="margin: 0 0 30px 0; color: #6b7280; font-size: 16px;">
                          Hi ${orderDetails.customerName}, ${currentStatus.message}
                        </p>
                        
                        <!-- Order Info Box -->
                        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: ${currentStatus.bgColor}; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
                          <tr>
                            <td>
                              <p style="margin: 0 0 10px 0; color: #92400e; font-size: 14px; font-weight: 600;">ORDER NUMBER</p>
                              <p style="margin: 0; color: ${currentStatus.color}; font-size: 32px; font-weight: bold;">#${orderDetails.orderId}</p>
                            </td>
                          </tr>
                        </table>
                        
                        <!-- Order Details -->
                        <h3 style="margin: 30px 0 15px 0; color: #1f2937; font-size: 18px; font-weight: 600;">Order Details</h3>
                        <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
                          ${itemsHtml}
                          <tr>
                            <td style="padding: 15px; background-color: #fef3c7;">
                              <strong style="font-size: 18px;">Total Amount</strong>
                            </td>
                            <td style="padding: 15px; background-color: #fef3c7; text-align: right;">
                              <strong style="font-size: 18px; color: #f97316;">Rs. ${orderDetails.totalAmount}</strong>
                            </td>
                          </tr>
                        </table>
                        
                        <!-- Delivery Info -->
                        <h3 style="margin: 30px 0 15px 0; color: #1f2937; font-size: 18px; font-weight: 600;">Delivery Information</h3>
                        <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px;">
                          <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;"><strong>Order Type:</strong> ${orderDetails.orderType === 'delivery' ? 'Delivery' : 'Dine-in'}</p>
                          <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;"><strong>Address:</strong> ${orderDetails.deliveryAddress}</p>
                          <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;"><strong>Phone:</strong> ${orderDetails.phone}</p>
                          <p style="margin: 0; color: #6b7280; font-size: 14px;"><strong>Payment Method:</strong> ${orderDetails.paymentMethod === 'cash' ? 'Cash on Delivery' :
          orderDetails.paymentMethod === 'esewa' ? 'E-Sewa' : 'Khalti'
        }</p>
                        </div>
                        
                        <div style="margin-top: 30px; padding-top: 30px; border-top: 1px solid #e5e7eb;">
                          <p style="margin: 0; color: #9ca3af; font-size: 12px; line-height: 1.5;">
                            Questions? Contact us at Devinagar-11, Butwal, Nepal<br>
                            Thank you for choosing Cloud 9 Cafe!
                          </p>
                        </div>
                      </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                      <td style="background-color: #f9fafb; padding: 30px; text-align: center;">
                        <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                          © ${new Date().getFullYear()} Cloud 9 Cafe. All rights reserved.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
      `,
    });

    console.log('✅ Order status email sent successfully:', info.messageId);
    return { success: true, data: info };
  } catch (error) {
    console.error('Order status SMTP error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to send order status email' };
  }
}

export async function sendAdminOrderNotification(
  orderDetails: {
    orderId: number;
    customerName: string;
    customerEmail?: string;
    items: Array<{ name: string; quantity: number; price: number }>;
    subtotal: number;
    deliveryFee: number;
    total: number;
    deliveryAddress: string;
    phone: string;
    alternatePhone?: string | null;
    orderType: string;
    paymentMethod: string;
    notes?: string | null;
  }
) {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'ordercloud9cafe@gmail.com';

    // Check if SMTP is configured
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('⚠️  SMTP not configured - Admin notification would be sent to:', adminEmail);
      console.log('📧 New Order:', orderDetails);
      return { success: true, message: 'Development mode - Admin notification logged to console' };
    }

    const itemsHtml = orderDetails.items
      .map(
        (item) => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">
            <strong>${item.name}</strong><br>
            <span style="color: #6b7280; font-size: 14px;">Qty: ${item.quantity}</span>
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">
            Rs. ${item.price * item.quantity}
          </td>
        </tr>
      `
      )
      .join('');

    // Send email using nodemailer
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Cloud 9 Cafe" <${process.env.SMTP_USER}>`,
      to: adminEmail,
      subject: `🔔 New Order #${orderDetails.orderId} - ${orderDetails.customerName}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f9fafb;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 40px 0;">
              <tr>
                <td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                    <!-- Header -->
                    <tr>
                      <td style="background: linear-gradient(135deg, #16a34a 0%, #22c55e 50%, #4ade80 100%); padding: 40px; text-align: center;">
                        <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: bold;">
                          🔔 New Order Alert
                        </h1>
                        <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 16px;">Cloud 9 Cafe Admin Panel</p>
                      </td>
                    </tr>
                    
                    <!-- Urgent Banner -->
                    <tr>
                      <td style="background-color: #fef3c7; padding: 20px; text-align: center; border-bottom: 3px solid #f59e0b;">
                        <p style="margin: 0; color: #92400e; font-size: 18px; font-weight: 600;">
                          ⚡ Action Required: New customer order received
                        </p>
                      </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                      <td style="padding: 40px;">
                        <h2 style="margin: 0 0 10px 0; color: #1f2937; font-size: 24px;">Order Details</h2>
                        <p style="margin: 0 0 30px 0; color: #6b7280; font-size: 16px;">
                          A new order has been placed by ${orderDetails.customerName}. Please review and confirm.
                        </p>
                        
                        <!-- Order Info Box -->
                        <table width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%); border-radius: 12px; padding: 25px; margin-bottom: 30px; border: 2px solid #3b82f6;">
                          <tr>
                            <td style="width: 50%;">
                              <p style="margin: 0 0 5px 0; color: #1e40af; font-size: 14px; font-weight: 600;">ORDER NUMBER</p>
                              <p style="margin: 0; color: #1e3a8a; font-size: 32px; font-weight: bold;">#${orderDetails.orderId}</p>
                            </td>
                            <td style="width: 50%; text-align: right;">
                              <p style="margin: 0 0 5px 0; color: #1e40af; font-size: 14px; font-weight: 600;">ORDER TOTAL</p>
                              <p style="margin: 0; color: #16a34a; font-size: 32px; font-weight: bold;">Rs. ${orderDetails.total}</p>
                            </td>
                          </tr>
                        </table>
                        
                        <!-- Customer Information -->
                        <h3 style="margin: 30px 0 15px 0; color: #1f2937; font-size: 18px; font-weight: 600;">Customer Information</h3>
                        <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px; margin-bottom: 30px; border: 1px solid #e5e7eb;">
                          <table width="100%" cellpadding="8" cellspacing="0">
                            <tr>
                              <td style="color: #6b7280; font-size: 14px; width: 35%;"><strong>Name:</strong></td>
                              <td style="color: #1f2937; font-size: 14px; font-weight: 600;">${orderDetails.customerName}</td>
                            </tr>
                            ${orderDetails.customerEmail ? `
                            <tr>
                              <td style="color: #6b7280; font-size: 14px;"><strong>Email:</strong></td>
                              <td style="color: #1f2937; font-size: 14px; font-weight: 600;">${orderDetails.customerEmail}</td>
                            </tr>
                            ` : ''}
                            <tr>
                              <td style="color: #6b7280; font-size: 14px;"><strong>Phone:</strong></td>
                              <td style="color: #1f2937; font-size: 14px; font-weight: 600;">${orderDetails.phone}</td>
                            </tr>
                            ${orderDetails.alternatePhone ? `
                            <tr>
                              <td style="color: #6b7280; font-size: 14px;"><strong>Alt. Phone:</strong></td>
                              <td style="color: #1f2937; font-size: 14px; font-weight: 600;">${orderDetails.alternatePhone}</td>
                            </tr>
                            ` : ''}
                            <tr>
                              <td style="color: #6b7280; font-size: 14px;"><strong>Address:</strong></td>
                              <td style="color: #1f2937; font-size: 14px; font-weight: 600;">${orderDetails.deliveryAddress}</td>
                            </tr>
                            <tr>
                              <td style="color: #6b7280; font-size: 14px;"><strong>Order Type:</strong></td>
                              <td style="color: #1f2937; font-size: 14px; font-weight: 600;">
                                <span style="display: inline-block; background-color: ${orderDetails.orderType === 'delivery' ? '#dbeafe' : '#fef3c7'}; color: ${orderDetails.orderType === 'delivery' ? '#1e40af' : '#92400e'}; padding: 4px 12px; border-radius: 12px; font-size: 12px;">
                                  ${orderDetails.orderType === 'delivery' ? '🚚 Delivery' : '🍽️ Dine-in'}
                                </span>
                              </td>
                            </tr>
                            <tr>
                              <td style="color: #6b7280; font-size: 14px;"><strong>Payment:</strong></td>
                              <td style="color: #1f2937; font-size: 14px; font-weight: 600;">
                                <span style="display: inline-block; background-color: ${orderDetails.paymentMethod === 'cash' ? '#fee2e2' : '#d1fae5'}; color: ${orderDetails.paymentMethod === 'cash' ? '#991b1b' : '#065f46'}; padding: 4px 12px; border-radius: 12px; font-size: 12px;">
                                  ${orderDetails.paymentMethod === 'cash' ? '💵 Cash' : orderDetails.paymentMethod === 'esewa' ? '💳 E-Sewa' : '💳 Khalti'}
                                </span>
                              </td>
                            </tr>
                          </table>
                        </div>
                        
                        <!-- Order Items -->
                        <h3 style="margin: 30px 0 15px 0; color: #1f2937; font-size: 18px; font-weight: 600;">Order Items</h3>
                        <table width="100%" cellpadding="0" cellspacing="0" style="border: 2px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
                          <thead>
                            <tr style="background-color: #f9fafb;">
                              <th style="padding: 12px; text-align: left; color: #374151; font-size: 14px; font-weight: 600; border-bottom: 2px solid #e5e7eb;">Item</th>
                              <th style="padding: 12px; text-align: right; color: #374151; font-size: 14px; font-weight: 600; border-bottom: 2px solid #e5e7eb;">Price</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${itemsHtml}
                          </tbody>
                          <tfoot>
                            <tr>
                              <td style="padding: 12px; background-color: #f9fafb;">
                                <strong>Subtotal</strong>
                              </td>
                              <td style="padding: 12px; background-color: #f9fafb; text-align: right;">
                                Rs. ${orderDetails.subtotal}
                              </td>
                            </tr>
                            ${orderDetails.deliveryFee > 0 ? `
                            <tr>
                              <td style="padding: 12px; background-color: #f9fafb;">
                                <strong>Delivery Fee</strong>
                              </td>
                              <td style="padding: 12px; background-color: #f9fafb; text-align: right;">
                                Rs. ${orderDetails.deliveryFee}
                              </td>
                            </tr>
                            ` : ''}
                            <tr>
                              <td style="padding: 15px; background: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%); border-top: 2px solid #22c55e;">
                                <strong style="font-size: 18px; color: #166534;">TOTAL</strong>
                              </td>
                              <td style="padding: 15px; background: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%); text-align: right; border-top: 2px solid #22c55e;">
                                <strong style="font-size: 20px; color: #16a34a;">Rs. ${orderDetails.total}</strong>
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                        
                        ${orderDetails.notes ? `
                        <!-- Special Notes -->
                        <div style="margin-top: 30px; padding: 20px; background-color: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 4px;">
                          <p style="margin: 0 0 8px 0; color: #92400e; font-size: 14px; font-weight: 600;">📝 SPECIAL INSTRUCTIONS</p>
                          <p style="margin: 0; color: #78350f; font-size: 14px; line-height: 1.6;">
                            "${orderDetails.notes}"
                          </p>
                        </div>
                        ` : ''}
                        
                        <!-- Action Required -->
                        <div style="margin-top: 30px; padding: 25px; background-color: #fee2e2; border: 2px solid #f87171; border-radius: 8px; text-align: center;">
                          <p style="margin: 0 0 15px 0; color: #991b1b; font-size: 16px; font-weight: 600;">
                            ⚠️ PLEASE CONFIRM THIS ORDER IN THE ADMIN PANEL
                          </p>
                          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/admin/orders" 
                             style="display: inline-block; background-color: #16a34a; color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 6px rgba(0,0,0,0.1); margin-top: 10px;">
                            View Order in Admin Panel →
                          </a>
                        </div>
                        
                        <div style="margin-top: 30px; padding-top: 30px; border-top: 2px solid #e5e7eb;">
                          <p style="margin: 0; color: #9ca3af; font-size: 12px; line-height: 1.5; text-align: center;">
                            This is an automated notification from Cloud 9 Cafe Order Management System<br>
                            Order received at: ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Kathmandu', dateStyle: 'full', timeStyle: 'short' })}
                          </p>
                        </div>
                      </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                      <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 3px solid #e5e7eb;">
                        <p style="margin: 0 0 5px 0; color: #1f2937; font-size: 14px; font-weight: 600;">
                          Cloud 9 Cafe
                        </p>
                        <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                          Devinagar-11, Butwal, Nepal
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
      `,
    });

    console.log('✅ Admin order notification email sent successfully:', info.messageId);
    return { success: true, data: info };
  } catch (error) {
    console.error('Admin order notification SMTP error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to send admin notification email' };
  }
}

export async function sendOfferNotificationEmail(
  email: string,
  offerDetails: {
    title: string;
    code: string;
    type: string;
    value: number;
    minOrder: number;
    startDate: string;
    endDate: string;
  }
) {
  try {
    // Check if SMTP is configured
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('⚠️  SMTP not configured - Offer notification would be sent to:', email);
      console.log('📧 Offer Details:', offerDetails);
      return { success: true, message: 'Development mode - Offer notification logged to console' };
    }

    const discountText = offerDetails.type === 'flat' 
      ? `Rs. ${offerDetails.value} OFF` 
      : `${offerDetails.value}% OFF`;

    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Cloud 9 Cafe" <${process.env.SMTP_USER}>`,
      to: email,
      subject: `🎉 New Offer: ${offerDetails.title} - Cloud 9 Cafe`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f9fafb;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 40px 0;">
              <tr>
                <td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                      <td style="background: linear-gradient(135deg, #f97316 0%, #fb923c 50%, #fbbf24 100%); padding: 40px; text-align: center;">
                        <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: bold;">
                          Cloud <span style="color: #ffffff;">9</span> Cafe
                        </h1>
                        <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 16px;">🎉 New Offer Available!</p>
                      </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                      <td style="padding: 40px;">
                        <h2 style="margin: 0 0 20px 0; color: #1f2937; font-size: 28px; text-align: center;">${offerDetails.title}</h2>
                        
                        <!-- Offer Box -->
                        <table width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); border-radius: 12px; padding: 30px; margin-bottom: 30px; border: 2px dashed #f59e0b;">
                          <tr>
                            <td align="center">
                              <div style="background-color: #ffffff; border-radius: 8px; padding: 20px; display: inline-block; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                                <p style="margin: 0 0 10px 0; color: #92400e; font-size: 14px; font-weight: 600;">USE CODE</p>
                                <p style="margin: 0; font-family: 'Courier New', monospace; font-size: 36px; font-weight: bold; color: #f97316; letter-spacing: 4px;">${offerDetails.code}</p>
                              </div>
                              <p style="margin: 20px 0 0 0; color: #78350f; font-size: 24px; font-weight: bold;">${discountText}</p>
                            </td>
                          </tr>
                        </table>
                        
                        <!-- Offer Details -->
                        <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
                          <table width="100%" cellpadding="8" cellspacing="0">
                            <tr>
                              <td style="color: #6b7280; font-size: 14px; border-bottom: 1px solid #e5e7eb;">
                                <strong>Minimum Order:</strong>
                              </td>
                              <td align="right" style="color: #1f2937; font-size: 14px; font-weight: 600; border-bottom: 1px solid #e5e7eb;">
                                Rs. ${offerDetails.minOrder}
                              </td>
                            </tr>
                            <tr>
                              <td style="color: #6b7280; font-size: 14px; border-bottom: 1px solid #e5e7eb;">
                                <strong>Valid From:</strong>
                              </td>
                              <td align="right" style="color: #1f2937; font-size: 14px; font-weight: 600; border-bottom: 1px solid #e5e7eb;">
                                ${new Date(offerDetails.startDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                              </td>
                            </tr>
                            <tr>
                              <td style="color: #6b7280; font-size: 14px;">
                                <strong>Valid Until:</strong>
                              </td>
                              <td align="right" style="color: #1f2937; font-size: 14px; font-weight: 600;">
                                ${new Date(offerDetails.endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                              </td>
                            </tr>
                          </table>
                        </div>
                        
                        <!-- CTA Button -->
                        <div style="text-align: center;">
                          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/menu" 
                             style="display: inline-block; background-color: #f97316; color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                            Order Now
                          </a>
                        </div>
                        
                        <div style="margin-top: 30px; padding: 20px; background-color: #dbeafe; border-left: 4px solid #3b82f6; border-radius: 4px;">
                          <p style="margin: 0; color: #1e40af; font-size: 14px;">
                            <strong>How to use:</strong> Simply add items to your cart and enter code <strong>${offerDetails.code}</strong> at checkout to enjoy your discount!
                          </p>
                        </div>
                        
                        <div style="margin-top: 30px; padding-top: 30px; border-top: 1px solid #e5e7eb;">
                          <p style="margin: 0; color: #9ca3af; font-size: 12px; line-height: 1.5; text-align: center;">
                            Visit us at Devinagar-11, Butwal, Nepal<br>
                            Thank you for choosing Cloud 9 Cafe!
                          </p>
                        </div>
                      </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                      <td style="background-color: #f9fafb; padding: 30px; text-align: center;">
                        <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                          © ${new Date().getFullYear()} Cloud 9 Cafe. All rights reserved.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
      `,
    });

    console.log('✅ Offer notification email sent successfully:', info.messageId);
    return { success: true, data: info };
  } catch (error) {
    console.error('Offer notification SMTP error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to send offer notification email' };
  }
}

export async function sendProfileUpdateEmail(
  email: string,
  userDetails: {
    name: string;
    changedFields: Array<{ field: string; oldValue: string | null; newValue: string | null }>;
  }
) {
  try {
    // Check if SMTP is configured
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('⚠️  SMTP not configured - Profile update notification would be sent to:', email);
      console.log('📧 User Details:', userDetails);
      return { success: true, message: 'Development mode - Profile update notification logged to console' };
    }

    const changesHtml = userDetails.changedFields
      .map(
        (change) => `
        <tr>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #6b7280; font-size: 14px;">
            <strong>${change.field}</strong>
          </td>
          <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #1f2937; font-size: 14px;">
            ${change.oldValue || '<em style="color: #9ca3af;">Not set</em>'} → <strong style="color: #f97316;">${change.newValue || '<em style="color: #9ca3af;">Removed</em>'}</strong>
          </td>
        </tr>
      `
      )
      .join('');

    // Send email using nodemailer
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Cloud 9 Cafe" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Your Profile Has Been Updated - Cloud 9 Cafe',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f9fafb;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 40px 0;">
              <tr>
                <td align="center">
                  <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <!-- Header -->
                    <tr>
                      <td style="background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 50%, #93c5fd 100%); padding: 40px; text-align: center;">
                        <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: bold;">
                          Cloud <span style="color: #ffffff;">9</span> Cafe
                        </h1>
                        <p style="margin: 10px 0 0 0; color: #ffffff; font-size: 16px;">Profile Update Notification</p>
                      </td>
                    </tr>
                    
                    <!-- Content -->
                    <tr>
                      <td style="padding: 40px;">
                        <h2 style="margin: 0 0 10px 0; color: #1f2937; font-size: 24px;">Profile Updated by Administrator</h2>
                        <p style="margin: 0 0 30px 0; color: #6b7280; font-size: 16px;">
                          Hi ${userDetails.name}, an administrator has updated your profile information.
                        </p>
                        
                        <!-- Info Box -->
                        <div style="background-color: #dbeafe; border-left: 4px solid #3b82f6; border-radius: 4px; padding: 20px; margin-bottom: 30px;">
                          <p style="margin: 0; color: #1e40af; font-size: 14px;">
                            <strong>🔔 Important Notice:</strong> Your profile details have been modified by an administrator. Please review the changes below to ensure everything is correct.
                          </p>
                        </div>
                        
                        <!-- Changed Fields -->
                        <h3 style="margin: 30px 0 15px 0; color: #1f2937; font-size: 18px; font-weight: 600;">Changes Made:</h3>
                        <table width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
                          <tr style="background-color: #f9fafb;">
                            <th style="padding: 12px; text-align: left; color: #374151; font-size: 14px; font-weight: 600;">Field</th>
                            <th style="padding: 12px; text-align: left; color: #374151; font-size: 14px; font-weight: 600;">Change</th>
                          </tr>
                          ${changesHtml}
                        </table>
                        
                        <!-- Action Box -->
                        <div style="margin-top: 30px; padding: 20px; background-color: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 4px;">
                          <p style="margin: 0 0 10px 0; color: #92400e; font-size: 14px;">
                            <strong>What to do next:</strong>
                          </p>
                          <ul style="margin: 0; padding-left: 20px; color: #78350f; font-size: 14px; line-height: 1.6;">
                            <li>Review the changes to make sure they're accurate</li>
                            <li>If something looks incorrect, please contact us immediately</li>
                            <li>Update your password if you suspect unauthorized access</li>
                          </ul>
                        </div>
                        
                        <!-- CTA Button -->
                        <div style="text-align: center; margin-top: 30px;">
                          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/profile" 
                             style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                            View My Profile
                          </a>
                        </div>
                        
                        <div style="margin-top: 30px; padding-top: 30px; border-top: 1px solid #e5e7eb;">
                          <p style="margin: 0; color: #9ca3af; font-size: 12px; line-height: 1.5; text-align: center;">
                            If you did not expect this change or have concerns, please contact us immediately at:<br>
                            <strong>Devinagar-11, Butwal, Nepal</strong>
                          </p>
                        </div>
                      </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                      <td style="background-color: #f9fafb; padding: 30px; text-align: center;">
                        <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                          © ${new Date().getFullYear()} Cloud 9 Cafe. All rights reserved.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
      `,
    });

    console.log('✅ Profile update email sent successfully:', info.messageId);
    return { success: true, data: info };
  } catch (error) {
    console.error('Profile update SMTP error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to send profile update email' };
  }
}