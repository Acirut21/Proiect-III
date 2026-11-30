import { DeliveryMethodName } from './cart.models';

export type PaymentMethodName = 'Card' | 'OnDelivery';

export interface CheckoutRequest {
  items: { productId: number; quantity: number }[];
  deliveryMethod: DeliveryMethodName;
  bonusCode: string | null;
  fullName: string;
  address: string | null;
  phone: string;
  paymentMethod: PaymentMethodName;
  cardNumber: string | null;
  cardExpiry: string | null;
  cardCvv: string | null;
}

export interface OrderItem {
  productId: number | null;
  name: string;
  slug: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: number;
  createdAt: string;
  status: string;
  fullName: string;
  address: string;
  phone: string;
  deliveryMethod: DeliveryMethodName;
  paymentMethod: PaymentMethodName;
  cardBrand: string | null;
  cardLast4: string | null;
  subtotal: number;
  discount: number;
  bonusCode: string | null;
  shippingCost: number;
  total: number;
  items: OrderItem[];
}

export interface OrderSummary {
  id: number;
  createdAt: string;
  status: string;
  deliveryMethod: DeliveryMethodName;
  itemCount: number;
  total: number;
}
