import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { apiClient, type ApiResponse } from "@/lib/api-client";
import type {
  OnlinePaymentMethod,
  Order,
  PaymentMethods,
  PaymentSession,
  PaymentSessionRequest,
} from "@/types/order";

/**
 * Domaine payment — paiement en ligne d'une commande EN_LIGNE. Le front ouvre
 * la session pour le moyen choisi et redirige vers la page du prestataire (QR
 * code) ; la preuve du paiement vient du webhook du prestataire, reçu par le
 * BFF, et se lit dans le statut de la commande (ERP).
 */
export const paymentApi = {
  methods: () =>
    apiClient.get<ApiResponse<PaymentMethods>>("/v1/payments/methods").then((r) => r.data),
  openSession: (reference: string, method: OnlinePaymentMethod) =>
    apiClient
      .post<ApiResponse<PaymentSession>>(
        `/v1/orders/${encodeURIComponent(reference)}/payment-session`,
        { method } satisfies PaymentSessionRequest,
      )
      .then((r) => r.data),
};

/** Moyens que le site sait encaisser (pour relancer un paiement). */
export function usePaymentMethods(enabled = true) {
  return useQuery({
    queryKey: ["payment", "methods"],
    queryFn: paymentApi.methods,
    enabled,
    staleTime: 5 * 60_000,
  });
}

/** Une commande EN_LIGNE encore payable : en attente de paiement et avant l'échéance de l'ERP. */
export function estPayableEnLigne(commande: Order): boolean {
  return (
    commande.paymentMode === "EN_LIGNE" &&
    commande.status === "EN_ATTENTE_PAIEMENT" &&
    commande.onlinePaymentDeadline !== null &&
    Date.parse(commande.onlinePaymentDeadline) > Date.now()
  );
}

/** Page de la commande à payer : là où ramène le bouton « retour » du navigateur. */
export const pagePaiementCommande = (reference: string) =>
  `/commande/${encodeURIComponent(reference)}/paiement`;

/**
 * Ouvre la session de paiement puis envoie le client chez le prestataire du moyen choisi.
 *
 * Avant de partir, l'entrée courante de l'historique est remplacée par la page de
 * la commande : la commande est créée et le panier vidé, donc un « retour » depuis
 * Wave ou Orange Money doit ramener à la commande à payer, pas au tunnel vide.
 */
export function useStartPayment() {
  // Page restaurée depuis le cache du navigateur (bfcache) après un retour : son
  // état (« Redirection… ») est périmé ; on recharge l'adresse remplacée.
  useEffect(() => {
    const auRetour = (evenement: PageTransitionEvent) => {
      if (evenement.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", auRetour);
    return () => window.removeEventListener("pageshow", auRetour);
  }, []);

  return useMutation({
    mutationFn: ({ reference, method }: { reference: string; method: OnlinePaymentMethod }) =>
      paymentApi.openSession(reference, method),
    onSuccess: ({ paymentUrl }, { reference }) => {
      window.history.replaceState(window.history.state, "", pagePaiementCommande(reference));
      window.location.assign(paymentUrl);
    },
  });
}

/* ---------- Prestataire de démonstration (PAIEMENT_MOYENS=…:demo) ---------- */

export interface DemoPaymentSession {
  orderReference: string;
  method: OnlinePaymentMethod;
  amountXof: number;
  expiresAt: string;
  status: "OUVERTE" | "PAYEE" | "ECHOUEE";
}

export interface DemoPaymentResult {
  returnUrl: string;
  webhookStatus: number;
  webhookResponse: unknown;
}

export function useDemoPaymentSession(sessionId: string) {
  return useQuery({
    queryKey: ["payment", "demo", sessionId],
    queryFn: () =>
      apiClient
        .get<ApiResponse<DemoPaymentSession>>(`/v1/payments/demo/${encodeURIComponent(sessionId)}`)
        .then((r) => r.data),
    retry: false,
  });
}

export function useCompleteDemoPayment(sessionId: string) {
  return useMutation({
    mutationFn: (choix: { outcome: "PAID" | "FAILED"; amountXof?: number }) =>
      apiClient
        .post<ApiResponse<DemoPaymentResult>>(
          `/v1/payments/demo/${encodeURIComponent(sessionId)}`,
          choix,
        )
        .then((r) => r.data),
    // Comme un vrai prestataire : retour du client sur le site après le webhook.
    // Webhook refusé par le site : la page de démonstration l'affiche (diagnostic).
    onSuccess: ({ returnUrl, webhookStatus }) => {
      if (webhookStatus < 300) window.location.assign(returnUrl);
    },
  });
}
