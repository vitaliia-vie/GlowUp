export type DemoPaymentMethod = "vipps" | "card" | "onsite" | "apple" | "google";

export type DemoPaymentStatus = "pending" | "succeeded";

export interface DemoPayment {
  id: string;
  bookingId: string;
  clientId: string;
  masterId: string;
  method: DemoPaymentMethod;
  totalAmount: number;
  amountPaid: number;
  remainingAmount: number;
  currency: "EUR";
  status: DemoPaymentStatus;
  mode: "demo";
  createdAt: number;
}

export interface CreateDemoPaymentInput {
  bookingId: string;
  clientId: string;
  masterId: string;
  totalAmount: number;
  amountPaid: number;
  method: DemoPaymentMethod;
}
