import { useMutation } from "@tanstack/react-query";

import { authApi } from "./api";
import { useAuth } from "./auth-context";
import type { ForgotPasswordPayload, LoginPayload, RegisterPayload } from "./types";

export function useLogin() {
  const { setSession } = useAuth();
  return useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    onSuccess: (session) => setSession(session),
  });
}

export function useRegister() {
  const { setSession } = useAuth();
  return useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload),
    onSuccess: (session) => setSession(session),
  });
}

export function useLogout() {
  const { clearSession } = useAuth();
  return useMutation({
    mutationFn: () => authApi.logout(),
    // Même si l'appel échoue, la session frontend doit être fermée.
    onSettled: () => clearSession(),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (payload: ForgotPasswordPayload) => authApi.forgotPassword(payload),
  });
}
