import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { setAuthToken, setSessionActive, setUnauthorizedHandler } from "@/lib/api-client";

import { authApi } from "./api";
import type { AuthSession, AuthUser } from "./types";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  /**
   * Vrai une fois la session vérifiée au chargement. Une page protégée attend
   * ce signal avant de rediriger vers /auth, sinon un client connecté serait
   * renvoyé à la connexion à chaque rechargement.
   */
  isReady: boolean;
  /** Ouvre une session (appelé après login/register réussis). */
  setSession: (session: AuthSession) => void;
  /** Ferme la session côté client (le POST /auth/logout est fait par le hook). */
  clearSession: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Aucun jeton n'est stocké dans le navigateur : avec le BFF, la session vit
 * côté serveur et voyage dans un cookie httpOnly ; au chargement, on demande
 * au BFF qui est connecté. Les mocks MSW, eux, renvoient un jeton gardé en
 * mémoire (perdu au rechargement, comme prévu en phase mock).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReady, setIsReady] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const setSession = useCallback((session: AuthSession) => {
    if (session.token) setAuthToken(session.token);
    setSessionActive(session.user !== null);
    setUser(session.user);
  }, []);

  const clearSession = useCallback(() => {
    setAuthToken(null);
    setSessionActive(false);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  // Restaure la session existante (cookie BFF) au premier rendu côté navigateur.
  useEffect(() => {
    let annule = false;
    authApi
      .session()
      .then((session) => {
        if (!annule && session.user) setSession(session);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!annule) setIsReady(true);
      });
    return () => {
      annule = true;
    };
  }, [setSession]);

  // Une session perdue (401 du BFF) déconnecte et renvoie vers la page d'authentification.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthToken(null);
      setSessionActive(false);
      setUser(null);
      queryClient.clear();
      if (window.location.pathname !== "/auth") {
        void navigate({ to: "/auth", search: { redirect: window.location.pathname } });
      }
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate, queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: user !== null, isReady, setSession, clearSession }),
    [user, isReady, setSession, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth doit être utilisé dans un <AuthProvider>.");
  return context;
}
