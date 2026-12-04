import { auth, db } from "@/services/firebaseConfig";
import { clearPushToken, setSessionsValidFrom } from "@/services/profileApi";
import { UserProfile, UserRole } from "@/types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  signOut as firebaseSignOut,
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  isLoading: boolean;
  // Why the user was signed out automatically (shown on the login screen)
  authNotice: string | null;
  clearAuthNotice: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
    role: UserRole,
  ) => Promise<void>;
  signOut: () => Promise<void>;
  // Closes every other session of this account (this phone stays signed in)
  signOutEverywhere: () => Promise<void>;
  setProfile: (profile: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// When did THIS phone sign in? Remembered per account, so a restart keeps it.
const sessionKey = (uid: string) => `glowup_session_started_${uid}`;

async function readSessionStart(uid: string): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(sessionKey(uid));
    return raw ? Number(raw) || 0 : 0;
  } catch {
    return 0;
  }
}

async function saveSessionStart(uid: string, value: number): Promise<void> {
  try {
    await AsyncStorage.setItem(sessionKey(uid), String(value));
  } catch {
    // Not critical: the session then counts as an old one
  }
}

const SIGNED_OUT_EVERYWHERE_NOTICE =
  "You were signed out because this account was signed out of all devices. Please sign in again.";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // True while signUp is creating the account and writing the profile.
  // Firebase reports "signed in" before the profile document exists, so
  // without this flag we would sign the new user out by mistake.
  const isSigningUp = useRef(false);

  // Set by signIn just before Firebase reports the new session
  const pendingSessionStart = useRef<number | null>(null);
  // When the session on this phone started (0 = before this feature existed)
  const sessionStart = useRef(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);

      if (!user) {
        setProfile(null);
        sessionStart.current = 0;
        setIsLoading(false);
        return;
      }

      // signUp sets the profile itself
      if (isSigningUp.current) {
        setIsLoading(false);
        return;
      }

      let started: number;
      if (pendingSessionStart.current !== null) {
        // A fresh sign-in on this phone
        started = pendingSessionStart.current;
        pendingSessionStart.current = null;
        await saveSessionStart(user.uid, started);
      } else {
        // The app was reopened with a saved session
        started = await readSessionStart(user.uid);
      }
      sessionStart.current = started;

      try {
        const snap = await getDoc(doc(db, "users", user.uid));

        if (snap.exists()) {
          const data = snap.data() as UserProfile;

          // "Sign out of all devices" was used after this session started
          if ((data.sessionsValidFrom ?? 0) > started) {
            setProfile(null);
            setAuthNotice(SIGNED_OUT_EVERYWHERE_NOTICE);
            await firebaseSignOut(auth);
            return;
          }

          setProfile(data);
          setAuthNotice(null);
        } else {
          // Signed in, but there is no profile (e.g. it was deleted from
          // Firestore). Without one the app can't pick client or master
          // screens, so explain it and sign out instead of hanging silently.
          setProfile(null);
          setAuthNotice(
            "This account has no profile any more. Please create a new account with Sign up.",
          );
          await firebaseSignOut(auth);
        }
      } catch (error: any) {
        setProfile(null);
        setAuthNotice(
          error?.message ?? "Could not load your profile. Please try again.",
        );
        await firebaseSignOut(auth);
      } finally {
        setIsLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  // Another phone may have used "Sign out of all devices" while this app was
  // in the background: check again every time the app comes back.
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid) return;

    const subscription = AppState.addEventListener("change", async (state) => {
      if (state !== "active") return;
      try {
        const snap = await getDoc(doc(db, "users", uid));
        const validFrom = snap.exists()
          ? ((snap.data().sessionsValidFrom as number | undefined) ?? 0)
          : 0;
        if (validFrom > sessionStart.current) {
          setAuthNotice(SIGNED_OUT_EVERYWHERE_NOTICE);
          await firebaseSignOut(auth);
        }
      } catch {
        // Offline or a temporary error: try again next time
      }
    });

    return () => subscription.remove();
  }, [firebaseUser?.uid]);

  const clearAuthNotice = () => setAuthNotice(null);

  const signIn = async (email: string, password: string) => {
    setAuthNotice(null);
    pendingSessionStart.current = Date.now();
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      pendingSessionStart.current = null;
      throw error;
    }
  };

  const signUp = async (
    email: string,
    password: string,
    displayName: string,
    role: UserRole,
  ) => {
    setAuthNotice(null);
    isSigningUp.current = true;
    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );

      const newProfile: UserProfile = {
        uid: credential.user.uid,
        email,
        role,
        displayName,
        createdAt: Date.now(),
      };

      try {
        await setDoc(doc(db, "users", credential.user.uid), newProfile);
      } catch (error) {
        // Don't leave a half-created account behind: it could sign in but
        // would have no profile.
        try {
          await deleteUser(credential.user);
        } catch {
          await firebaseSignOut(auth);
        }
        throw error;
      }

      const started = Date.now();
      await saveSessionStart(credential.user.uid, started);
      sessionStart.current = started;

      setProfile(newProfile);
    } finally {
      isSigningUp.current = false;
    }
  };

  const signOut = async () => {
    // Detach this phone from the account first, while we are still signed in
    if (firebaseUser) {
      try {
        await clearPushToken(firebaseUser.uid);
      } catch {}
    }
    await firebaseSignOut(auth);
  };

  // Real token revocation needs a server (Firebase Admin SDK). This works
  // without one: the account remembers the moment, and every other phone
  // signs itself out the next time the app is opened or comes to the front.
  const signOutEverywhere = async () => {
    if (!firebaseUser) return;
    const now = Date.now();
    await setSessionsValidFrom(firebaseUser.uid, now);
    await saveSessionStart(firebaseUser.uid, now);
    sessionStart.current = now;
    setProfile((current) =>
      current ? { ...current, sessionsValidFrom: now } : current,
    );
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        isLoading,
        authNotice,
        clearAuthNotice,
        signIn,
        signUp,
        signOut,
        signOutEverywhere,
        setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
