"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Auth } from "@firebase/auth";
import type { TokenGetter } from "@/lib/client/api";

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
}

interface AuthContextValue {
  enabled: boolean;
  ready: boolean;
  email: string | null;
  configError: string | null;
  getToken: TokenGetter;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const noToken: TokenGetter = async () => null;

/**
 * Optional Firebase Auth (email/password). When AUTH_ENABLED is false nothing is
 * loaded and getToken() returns null. When true, the Firebase SDK is loaded on
 * demand and every API call carries the user's ID token.
 */
export function AuthProvider({ enabled, firebase, children }: { enabled: boolean; firebase: FirebaseWebConfig; children: React.ReactNode }) {
  const authRef = useRef<Auth | null>(null);
  const [ready, setReady] = useState(!enabled);
  const [email, setEmail] = useState<string | null>(null);
  const configError = enabled && (!firebase.apiKey || !firebase.projectId) ? "Sign-in is enabled but the Firebase web config is missing." : null;

  useEffect(() => {
    if (!enabled || configError) return;
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    void (async () => {
      const { initializeApp, getApps } = await import("@firebase/app");
      const { getAuth, onAuthStateChanged } = await import("@firebase/auth");
      if (cancelled) return;
      const app = getApps()[0] ?? initializeApp(firebase);
      const auth = getAuth(app);
      authRef.current = auth;
      unsubscribe = onAuthStateChanged(auth, (user) => {
        setEmail(user?.email ?? null);
        setReady(true);
      });
    })();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [enabled, configError, firebase]);

  const getToken = useCallback<TokenGetter>(async () => (await authRef.current?.currentUser?.getIdToken()) ?? null, []);

  const signIn = useCallback(async (mail: string, password: string) => {
    const auth = authRef.current;
    if (!auth) throw new Error("Sign-in is still loading. Try again in a second.");
    const { signInWithEmailAndPassword } = await import("@firebase/auth");
    await signInWithEmailAndPassword(auth, mail, password);
  }, []);

  const signOut = useCallback(async () => {
    const auth = authRef.current;
    if (!auth) return;
    const { signOut: fbSignOut } = await import("@firebase/auth");
    await fbSignOut(auth);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ enabled, ready, email, configError, getToken: enabled ? getToken : noToken, signIn, signOut }),
    [enabled, ready, email, configError, getToken, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
