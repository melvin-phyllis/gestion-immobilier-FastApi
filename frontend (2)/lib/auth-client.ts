import { firebaseApp } from "../firebase/config";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendEmailVerification,
  updateProfile,
  getAuth,
  type User,
} from "firebase/auth";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
};

export type AuthResponse = {
  token: string;
  user: AuthUser;
};

type LoginPayload = {
  email: string;
  password: string;
};

type RegisterPayload = {
  name: string;
  email: string;
  password: string;
};

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL?.toLowerCase();
const databaseBaseUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL?.replace(/\/$/, "");

const auth = getAuth(firebaseApp);
const googleProvider = new GoogleAuthProvider();

const mapFirebaseUser = (user: User): AuthUser => ({
  id: user.uid,
  name: user.displayName || user.email?.split("@")[0] || "Utilisateur",
  email: user.email ?? "",
  role: user.email && ADMIN_EMAIL && user.email.toLowerCase() === ADMIN_EMAIL ? "admin" : "user",
  phone: user.phoneNumber ?? undefined,
});

const buildSession = async (user: User): Promise<AuthResponse> => {
  const token = await user.getIdToken();
  const mapped = mapFirebaseUser(user);
  return { token, user: mapped };
};

const writeUserProfile = async (uid: string, payload: Record<string, unknown>) => {
  if (!databaseBaseUrl) return;
  await fetch(`${databaseBaseUrl}/utilisateurs/${uid}.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
};

export const authStorage = {
  setSession: (session: AuthResponse) => {
    if (typeof window === "undefined") return;
    localStorage.setItem("immosphere_token", session.token);
    localStorage.setItem("immosphere_user", JSON.stringify(session.user));
  },
  clearSession: () => {
    if (typeof window === "undefined") return;
    localStorage.removeItem("immosphere_token");
    localStorage.removeItem("immosphere_user");
  },
  getToken: () => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("immosphere_token");
  },
  getUser: (): AuthUser | null => {
    if (typeof window === "undefined") return null;
    const raw = localStorage.getItem("immosphere_user");
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  },
};

export const loginRequest = async ({ email, password }: LoginPayload) => {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  if (!credential.user.emailVerified) {
    await sendEmailVerification(credential.user);
    await signOut(auth);
    throw new Error("Veuillez verifier votre email. Un nouveau lien vient de vous etre envoye.");
  }
  const session = await buildSession(credential.user);
  await writeUserProfile(credential.user.uid, {
    ...session.user,
    emailVerified: true,
    lastLoginAt: new Date().toISOString(),
  });
  return session;
};

export const registerRequest = async ({ name, email, password }: RegisterPayload) => {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (name) {
    await updateProfile(credential.user, { displayName: name });
  }
  await sendEmailVerification(credential.user);
  const session = await buildSession(credential.user);
  await writeUserProfile(credential.user.uid, {
    ...session.user,
    emailVerified: false,
    createdAt: new Date().toISOString(),
  });
  await signOut(auth);
  return session;
};

export const loginWithGoogle = async () => {
  const credential = await signInWithPopup(auth, googleProvider);
  if (!credential.user.emailVerified) {
    await sendEmailVerification(credential.user);
    await signOut(auth);
    throw new Error("Veuillez verifier votre email Google avant de continuer.");
  }
  const session = await buildSession(credential.user);
  await writeUserProfile(credential.user.uid, {
    ...session.user,
    emailVerified: true,
    lastLoginAt: new Date().toISOString(),
  });
  return session;
};

export const logoutFirebase = async () => {
  await signOut(auth);
  authStorage.clearSession();
};

export const persistFirebaseSession = async (user: User) => {
  const session = await buildSession(user);
  authStorage.setSession(session);
  await writeUserProfile(user.uid, {
    ...session.user,
    emailVerified: user.emailVerified,
    lastLoginAt: new Date().toISOString(),
  });
  return session;
};

export { mapFirebaseUser };
