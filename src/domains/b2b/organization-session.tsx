import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

/**
 * SESSION ENTREPRISE — SIMULATION ASSUMÉE.
 *
 * Les contrats actuels (02_API_CONTRACTS.md, 12_OUT_OF_SCOPE_DOMAINS.md §3) ne
 * définissent AUCUN endpoint pour : validation d'organisation, création de
 * credentials entreprise, connexion liée à une organisation, passage
 * PENDING → APPROVED. Rien de tout cela n'est inventé ici.
 *
 * Ce contexte ne fait qu'une chose : mémoriser, côté React et en mémoire
 * seulement, l'organisation « active » pour la démonstration du parcours. Il ne
 * duplique pas l'authentification : l'AuthProvider reste le seul système de
 * session utilisateur, et cette couche s'y ajoute pour distinguer le type de
 * compte (particulier ou entreprise) une fois le contrat de connexion défini.
 */

export interface OrganizationSession {
  id: string;
  name: string;
  /** Statut tel que retourné par le contrat (PENDING à la création). */
  status: string;
  /** Toujours vrai : rappel explicite qu'il s'agit d'une simulation. */
  simulated: true;
}

interface OrganizationSessionValue {
  organization: OrganizationSession | null;
  /** "CUSTOMER" par défaut, "ORGANIZATION" quand une session entreprise est active. */
  accountType: "CUSTOMER" | "ORGANIZATION";
  openOrganizationSession: (session: Omit<OrganizationSession, "simulated">) => void;
  closeOrganizationSession: () => void;
}

const OrganizationSessionContext = createContext<OrganizationSessionValue | null>(null);

export function OrganizationSessionProvider({ children }: { children: ReactNode }) {
  const [organization, setOrganization] = useState<OrganizationSession | null>(null);

  const openOrganizationSession = useCallback(
    (session: Omit<OrganizationSession, "simulated">) =>
      setOrganization({ ...session, simulated: true }),
    [],
  );

  const closeOrganizationSession = useCallback(() => setOrganization(null), []);

  const value = useMemo<OrganizationSessionValue>(
    () => ({
      organization,
      accountType: organization ? "ORGANIZATION" : "CUSTOMER",
      openOrganizationSession,
      closeOrganizationSession,
    }),
    [organization, openOrganizationSession, closeOrganizationSession],
  );

  return (
    <OrganizationSessionContext.Provider value={value}>
      {children}
    </OrganizationSessionContext.Provider>
  );
}

export function useOrganizationSession() {
  const context = useContext(OrganizationSessionContext);
  if (!context) {
    throw new Error(
      "useOrganizationSession doit être utilisé dans un <OrganizationSessionProvider>.",
    );
  }
  return context;
}
