import { db } from "@/services/firebaseConfig";
import {
    CreateDemoPaymentInput,
    DemoPayment,
} from "@/types/payment";
import {
    addDoc,
    collection,
} from "firebase/firestore";

const PAYMENTS_COLLECTION = "payments";

/**
 * Records a simulated payment for a booking.
 * This is a UI/demo flow only: it does not contact Vipps, a card network,
 * Apple Pay, Google Pay, or a bank, and it must never collect card details.
 */

export async function createDemoPayment(
  input: CreateDemoPaymentInput,
): Promise<DemoPayment> {
  const totalAmount = Math.max(0, Math.round(Number(input.totalAmount) || 0));
  const amountPaid = Math.min(
    totalAmount,
    Math.max(0, Math.round(Number(input.amountPaid) || 0)),
  );
  const isOnsite = input.method === "onsite";
  const paidNow = isOnsite ? 0 : amountPaid;

  const payment: Omit<DemoPayment, "id"> = {
    bookingId: input.bookingId,
    clientId: input.clientId,
    masterId: input.masterId,
    method: input.method,
    totalAmount,
    amountPaid: paidNow,
    remainingAmount: totalAmount - paidNow,
    currency: "EUR",
    status: paidNow > 0 ? "succeeded" : "pending",
    mode: "demo",
    createdAt: Date.now(),
  };

  const ref = await addDoc(collection(db, PAYMENTS_COLLECTION), payment);
  return { id: ref.id, ...payment };
}
