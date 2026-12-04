import { db } from "@/services/firebaseConfig";
import type { Unsubscribe } from "firebase/firestore";
import {
    addDoc,
    collection,
    doc,
    onSnapshot,
    query,
    setDoc,
    updateDoc,
    where,
} from "firebase/firestore";

export type SupportCategory = "question" | "complaint" | "bug";
export type SupportStatus = "new" | "in_progress" | "answered" | "closed";

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId: string;
  userRole: "client" | "master";
  userName: string;
  category: SupportCategory;
  subject: string;
  description: string;
  bookingId?: string;
  relatedUserId?: string;
  status: SupportStatus;
  createdAt: number;
  updatedAt: number;
}

export interface SupportMessage {
  id: string;
  senderId: string;
  senderRole: "client" | "master" | "support";
  senderName: string;
  text: string;
  createdAt: number;
}

export function subscribeToMySupportTickets(
  userId: string,
  onTickets: (tickets: SupportTicket[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const ticketsQuery = query(
    collection(db, "supportTickets"),
    where("userId", "==", userId),
  );

  return onSnapshot(
    ticketsQuery,
    (snapshot) => {
      const tickets = snapshot.docs
        .map((item) => ({
          id: item.id,
          ...(item.data() as Omit<SupportTicket, "id">),
        }))
        .sort((a, b) => b.createdAt - a.createdAt);

      onTickets(tickets);
    },
    (error) => onError?.(error),
  );
}

export async function createSupportTicket(input: {
  userId: string;
  userRole: "client" | "master";
  userName: string;
  category: SupportCategory;
  subject: string;
  description: string;
  bookingId?: string;
  relatedUserId?: string;
}): Promise<string> {
  const ticketRef = doc(collection(db, "supportTickets"));
  const now = Date.now();
  const bookingId = input.bookingId?.trim();
  const relatedUserId = input.relatedUserId?.trim();
  const ticketNumber = `GL-${ticketRef.id.slice(0, 8).toUpperCase()}`;

  await setDoc(ticketRef, {
    userId: input.userId,
    userRole: input.userRole,
    userName: input.userName,
    category: input.category,
    subject: input.subject,
    description: input.description,
    ...(bookingId ? { bookingId } : {}),
    ...(relatedUserId ? { relatedUserId } : {}),
    ticketNumber,
    status: "new" satisfies SupportStatus,
    createdAt: now,
    updatedAt: now,
  });

  return ticketRef.id;
}

export function subscribeToSupportMessages(
  ticketId: string,
  onMessages: (messages: SupportMessage[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, "supportTickets", ticketId, "messages"),
    (snapshot) => {
      const messages = snapshot.docs
        .map((item) => ({
          id: item.id,
          ...(item.data() as Omit<SupportMessage, "id">),
        }))
        .sort((a, b) => a.createdAt - b.createdAt);

      onMessages(messages);
    },
    (error) => onError?.(error),
  );
}

export async function sendSupportMessage(input: {
  ticketId: string;
  senderId: string;
  senderRole: "client" | "master" | "support";
  senderName: string;
  text: string;
}): Promise<void> {
  const messageText = input.text.trim();
  if (!messageText) return;

  await addDoc(
    collection(db, "supportTickets", input.ticketId, "messages"),
    {
      senderId: input.senderId,
      senderRole: input.senderRole,
      senderName: input.senderName,
      text: messageText,
      createdAt: Date.now(),
    },
  );
}

// Intended for a future trusted support/admin interface.
// Firestore rules must verify the Firebase Custom Claim `admin` before allowing this update.
export async function updateSupportTicketStatus(
  ticketId: string,
  status: SupportStatus,
): Promise<void> {
  await updateDoc(doc(db, "supportTickets", ticketId), {
    status,
    updatedAt: Date.now(),
  });
}
