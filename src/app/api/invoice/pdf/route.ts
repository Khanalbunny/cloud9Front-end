import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders, orderItems, menuItems, user } from "@/db/schema";
import { eq } from "drizzle-orm";
import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";

// PDF Styles
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 9,
    fontFamily: "Helvetica",
    backgroundColor: "#000000",
  },
  header: {
    marginBottom: 15,
    borderBottom: "2px solid #D4AF37",
    paddingBottom: 12,
    alignItems: "center",
  },
  logo: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#D4AF37",
    marginBottom: 5,
    letterSpacing: 2,
  },
  restaurantInfo: {
    fontSize: 8,
    color: "#E5C962",
    marginBottom: 2,
    textAlign: "center",
  },
  invoiceTitle: {
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 6,
    marginBottom: 10,
    color: "#D4AF37",
    letterSpacing: 2,
    borderBottom: "1px solid #D4AF37",
    paddingBottom: 6,
  },
  section: {
    marginBottom: 12,
    padding: 8,
    backgroundColor: "#1a1a1a",
    borderRadius: 5,
    border: "1px solid #333333",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#D4AF37",
    textTransform: "uppercase",
    letterSpacing: 1,
    borderBottom: "1px solid #D4AF37",
    paddingBottom: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
    paddingVertical: 1,
  },
  label: {
    fontSize: 9,
    color: "#B8941F",
    fontWeight: "bold",
  },
  value: {
    fontSize: 9,
    color: "#E5C962",
  },
  table: {
    marginTop: 8,
    marginBottom: 10,
    border: "1px solid #333333",
    borderRadius: 5,
    overflow: "hidden",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#D4AF37",
    padding: 8,
    fontWeight: "bold",
    color: "#000000",
  },
  tableHeaderCell: {
    fontSize: 9,
    color: "#000000",
    fontWeight: "bold",
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "1px solid #333333",
    padding: 8,
    alignItems: "center",
    backgroundColor: "#1a1a1a",
  },
  tableCell: {
    fontSize: 9,
    color: "#D4AF37",
  },
  itemNameCell: {
    fontSize: 9,
    color: "#D4AF37",
  },
  col1: { width: "50%" },
  col2: { width: "15%", textAlign: "center" },
  col3: { width: "20%", textAlign: "right" },
  col4: { width: "15%", textAlign: "right" },
  totalsInBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTop: "1px solid #333333",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  totalLabel: {
    fontSize: 10,
    color: "#B8941F",
    fontWeight: "bold",
  },
  totalValue: {
    fontSize: 10,
    color: "#E5C962",
    fontWeight: "bold",
  },
  grandTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 10,
    paddingHorizontal: 8,
    borderTop: "2px solid #D4AF37",
    backgroundColor: "#D4AF37",
    padding: 10,
    borderRadius: 5,
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#000000",
    letterSpacing: 1,
  },
  grandTotalValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#000000",
    letterSpacing: 1,
  },
  footer: {
    marginTop: 20,
    paddingTop: 12,
    borderTop: "1px solid #333333",
    textAlign: "center",
  },
  footerText: {
    fontSize: 8,
    color: "#B8941F",
    marginBottom: 3,
    textAlign: "center",
  },
  loyaltyBox: {
    marginTop: 12,
    padding: 10,
    backgroundColor: "#1a1a1a",
    borderRadius: 5,
    border: "2px solid #D4AF37",
  },
  loyaltyText: {
    fontSize: 10,
    color: "#D4AF37",
    textAlign: "center",
    fontWeight: "bold",
  },
  decorativeLine: {
    height: 2,
    backgroundColor: "#D4AF37",
    marginVertical: 8,
  },
});

// Function to create Invoice PDF Document
function createInvoicePDF(order: any, customer: any, items: any[]) {
  const createElement = React.createElement;

  // Calculate subtotal from items
  const subtotal = items.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
  
  // Calculate delivery charge based on subtotal
  const deliveryCharge = order.orderType === 'delivery' 
    ? (subtotal >= 500 ? 0 : 50) 
    : 0;
  
  // Calculate grand total (subtotal + delivery - discounts)
  const promoDiscount = order.promoDiscount ? parseFloat(order.promoDiscount) : 0;
  const loyaltyDiscount = order.loyaltyAmountRedeemed ? parseFloat(order.loyaltyAmountRedeemed) : 0;
  const grandTotal = subtotal + deliveryCharge - promoDiscount - loyaltyDiscount;
  
  // Calculate loyalty points earned
  const loyaltyPointsEarned = order.loyaltyPointsEarned || Math.floor(grandTotal / 10);

  return createElement(
    Document,
    null,
    createElement(
      Page,
      { size: "A4", style: styles.page },
      // Header
      createElement(
        View,
        { style: styles.header },
        createElement(Text, { style: styles.logo }, "Cloud 9 Cafe"),
        createElement(Text, { style: styles.restaurantInfo }, "Devinagar-11, Butwal, Nepal"),
        createElement(Text, { style: styles.restaurantInfo }, "Phone: +977 9867463988"),
        createElement(Text, { style: styles.restaurantInfo }, "Email: cloud9cafebutwal@gmail.com")
      ),
      // Invoice Title
      createElement(Text, { style: styles.invoiceTitle }, "INVOICE"),
      // Invoice Details
      createElement(
        View,
        { style: styles.section },
        createElement(
          View,
          { style: styles.row },
          createElement(Text, { style: styles.label }, "Invoice Number:"),
          createElement(Text, { style: styles.value }, order.id)
        ),
        createElement(
          View,
          { style: styles.row },
          createElement(Text, { style: styles.label }, "Date:"),
          createElement(
            Text,
            { style: styles.value },
            new Date(order.createdAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          )
        ),
        createElement(
          View,
          { style: styles.row },
          createElement(Text, { style: styles.label }, "Payment Status:"),
          createElement(Text, { style: styles.value }, order.paymentStatus?.toUpperCase())
        ),
        createElement(
          View,
          { style: styles.row },
          createElement(Text, { style: styles.label }, "Payment Method:"),
          createElement(Text, { style: styles.value }, order.paymentMethod?.toUpperCase())
        )
      ),
      // Customer Information
      createElement(
        View,
        { style: styles.section },
        createElement(Text, { style: styles.sectionTitle }, "Customer Information"),
        createElement(
          View,
          { style: styles.row },
          createElement(Text, { style: styles.label }, "Name:"),
          createElement(Text, { style: styles.value }, customer.name)
        ),
        createElement(
          View,
          { style: styles.row },
          createElement(Text, { style: styles.label }, "Email:"),
          createElement(Text, { style: styles.value }, customer.email)
        ),
        customer.phone
          ? createElement(
              View,
              { style: styles.row },
              createElement(Text, { style: styles.label }, "Phone:"),
              createElement(Text, { style: styles.value }, customer.phone)
            )
          : null,
        order.deliveryAddress
          ? createElement(
              View,
              { style: styles.row },
              createElement(Text, { style: styles.label }, "Delivery Address:"),
              createElement(Text, { style: styles.value }, order.deliveryAddress)
            )
          : null
      ),
      // Order Items Table and Totals - Combined in same box
      createElement(
        View,
        { style: styles.section },
        createElement(Text, { style: styles.sectionTitle }, "Order Details"),
        createElement(
          View,
          { style: styles.table },
          createElement(
            View,
            { style: styles.tableHeader },
            createElement(Text, { style: [styles.tableHeaderCell, styles.col1] }, "Item"),
            createElement(Text, { style: [styles.tableHeaderCell, styles.col2] }, "Qty"),
            createElement(Text, { style: [styles.tableHeaderCell, styles.col3] }, "Price"),
            createElement(Text, { style: [styles.tableHeaderCell, styles.col4] }, "Total")
          ),
          ...items.map((item: any, index: number) =>
            createElement(
              View,
              { key: index, style: styles.tableRow },
              createElement(Text, { style: [styles.itemNameCell, styles.col1] }, item.name),
              createElement(Text, { style: [styles.tableCell, styles.col2] }, `×${item.quantity}`),
              createElement(
                Text,
                { style: [styles.tableCell, styles.col3] },
                `Rs. ${parseFloat(item.price).toFixed(2)}`
              ),
              createElement(
                Text,
                { style: [styles.tableCell, styles.col4] },
                `Rs. ${(parseFloat(item.price) * item.quantity).toFixed(2)}`
              )
            )
          )
        ),
        // Totals inside the same section
        createElement(
          View,
          { style: styles.totalsInBox },
          createElement(
            View,
            { style: styles.totalRow },
            createElement(Text, { style: styles.totalLabel }, "Subtotal:"),
            createElement(Text, { style: styles.totalValue }, `Rs. ${subtotal.toFixed(2)}`)
          ),
          deliveryCharge > 0
            ? createElement(
                View,
                { style: styles.totalRow },
                createElement(Text, { style: styles.totalLabel }, "Delivery Charge:"),
                createElement(Text, { style: styles.totalValue }, `Rs. ${deliveryCharge.toFixed(2)}`)
              )
            : null,
          promoDiscount > 0
            ? createElement(
                View,
                { style: styles.totalRow },
                createElement(Text, { style: styles.totalLabel }, "Promo Discount:"),
                createElement(Text, { style: styles.totalValue }, `- Rs. ${promoDiscount.toFixed(2)}`)
              )
            : null,
          loyaltyDiscount > 0
            ? createElement(
                View,
                { style: styles.totalRow },
                createElement(Text, { style: styles.totalLabel }, "Loyalty Points Used:"),
                createElement(Text, { style: styles.totalValue }, `- Rs. ${loyaltyDiscount.toFixed(2)}`)
              )
            : null,
          createElement(
            View,
            { style: styles.grandTotal },
            createElement(Text, { style: styles.grandTotalLabel }, "Grand Total:"),
            createElement(Text, { style: styles.grandTotalValue }, `Rs. ${grandTotal.toFixed(2)}`)
          )
        )
      ),
      // Loyalty Points
      loyaltyPointsEarned > 0
        ? createElement(
            View,
            { style: styles.loyaltyBox },
            createElement(
              Text,
              { style: styles.loyaltyText },
              `🎁You earned ${loyaltyPointsEarned} loyalty points with this order!`
            )
          )
        : null,
      // Footer
      createElement(
        View,
        { style: styles.footer },
        createElement(Text, { style: styles.footerText }, "Thank you for ordering with Cloud 9 Cafe!"),
        createElement(Text, { style: styles.footerText }, "Visit us again soon!"),
        createElement(
          Text,
          { style: styles.footerText },
          "For any queries, contact us at cloud9cafebutwal@gmail.com or +977 9867463988"
        )
      )
    )
  );
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get("orderId");

    if (!orderId) {
      return NextResponse.json({ error: "Order ID is required" }, { status: 400 });
    }

    // Fetch order details
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Fetch customer details from auth user table
    const [customer] = await db
      .select()
      .from(user)
      .where(eq(user.id, order.userId))
      .limit(1);

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    // Fetch order items with menu details
    const items = await db
      .select({
        name: menuItems.name,
        quantity: orderItems.quantity,
        price: orderItems.price,
      })
      .from(orderItems)
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(eq(orderItems.orderId, order.id));

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "No items found for this order" }, { status: 404 });
    }

    // Generate PDF
    const pdfDoc = createInvoicePDF(order, customer, items);
    const pdfBuffer = await renderToBuffer(pdfDoc);

    // Return PDF as downloadable file
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="invoice-${orderId}.pdf"`,
      },
    });
  } catch (error) {
    console.error("Error generating PDF:", error);
    return NextResponse.json(
      {
        error: "Failed to generate PDF",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}