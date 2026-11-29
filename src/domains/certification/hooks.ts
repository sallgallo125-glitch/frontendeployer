import { useMutation, useQuery } from "@tanstack/react-query";

import { certificationApi } from "./api";

export const certificationKeys = {
  list: ["certifications"] as const,
};

/** Métadonnées publiques des agréments. */
export function useCertifications() {
  return useQuery({ queryKey: certificationKeys.list, queryFn: certificationApi.list });
}

/**
 * Demande d'aperçu. Mutation et non requête : l'adresse obtenue est à usage
 * unique, elle ne doit donc jamais être mise en cache ni rejouée.
 */
export function useCertificationPreview() {
  return useMutation({ mutationFn: (id: string) => certificationApi.requestPreview(id) });
}

/** Vérification publique d'un numéro d'agrément. */
export function useVerifyCertification() {
  return useMutation({ mutationFn: (number: string) => certificationApi.verify(number) });
}
