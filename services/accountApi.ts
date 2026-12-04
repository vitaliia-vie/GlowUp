import {
  cancelBooking,
  getBookingsByClient,
  getBookingsForMaster,
} from "@/services/bookingsApi";
import { auth, db } from "@/services/firebaseConfig";
import {
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
} from "firebase/firestore";

// Turns Firebase error codes into sentences a person can act on
export function friendlyAuthError(error: any): string {
  switch (error?.code) {
    case "auth/wrong-password":
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
      return "The password is not correct.";
    case "auth/weak-password":
      return "The new password is too weak. Use at least 6 characters.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "No connection. Check your internet and try again.";
    case "auth/requires-recent-login":
      return "For your security, please sign in again and retry.";
    default:
      return error?.message ?? "Something went wrong. Please try again.";
  }
}

// Firebase asks for a fresh sign-in before sensitive changes
async function reauthenticate(password: string) {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error("You are not signed in.");
  await reauthenticateWithCredential(
    user,
    EmailAuthProvider.credential(user.email, password),
  );
  return user;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await reauthenticate(currentPassword);
  await updatePassword(user, newPassword);
}

async function deleteWhere(
  collectionName: string,
  field: string,
  value: string,
): Promise<void> {
  const snapshot = await getDocs(
    query(collection(db, collectionName), where(field, "==", value)),
  );
  await Promise.all(snapshot.docs.map((item) => deleteDoc(item.ref)));
}

// Open appointments are cancelled first, so the other side is told
async function cancelOpenBookings(uid: string, actorName: string) {
  const [asClient, asMaster] = await Promise.all([
    getBookingsByClient(uid),
    getBookingsForMaster(uid),
  ]);
  const isOpen = (status: string) =>
    status === "pending" || status === "confirmed";

  await Promise.allSettled([
    ...asClient
      .filter((b) => isOpen(b.status))
      .map((b) => cancelBooking(b.id, "client", "Account deleted", actorName)),
    ...asMaster
      .filter((b) => isOpen(b.status))
      .map((b) => cancelBooking(b.id, "master", "Account deleted", actorName)),
  ]);
}

// Deletes the account and the data that belongs only to this person.
// Chats, reviews and payment records are shared with other people and stay.
//
// NOTE: doing this from the app is fine for a portfolio project. In production
// it belongs in a Cloud Function, so the cleanup also covers chats and reviews
// and can't be interrupted halfway.
export async function deleteAccount(
  password: string,
  displayName: string,
): Promise<void> {
  const user = await reauthenticate(password);
  const uid = user.uid;

  // Best effort: a failure in one of these must not block the deletion itself
  await cancelOpenBookings(uid, displayName);
  await Promise.allSettled([
    deleteWhere("services", "masterId", uid),
    deleteWhere("portfolio", "masterId", uid),
    deleteWhere("notifications", "userId", uid),
    deleteDoc(doc(db, "availability", uid)),
  ]);

  // These two must succeed
  await deleteDoc(doc(db, "users", uid));
  await deleteUser(user);
}
