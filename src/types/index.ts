export interface MenuItem {
  id: number;
  name: string;
  description: string;
  category: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  createdAt: string;
}

export interface Order {
  id: number;
  userId: number;
  totalAmount: number;
  status: string;
  deliveryAddress: string;
  phone: string;
  notes: string | null;
  orderType?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  promoCode?: string | null;
  promoDiscount?: number | null;
  loyaltyPointsUsed?: number | null;
  loyaltyAmountRedeemed?: number | null;
  cancellationReason?: string | null;
  createdAt: string;
}

export interface OrderItem {
  id: number;
  orderId: number;
  menuItemId: number;
  quantity: number;
  price: number;
  createdAt: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
}