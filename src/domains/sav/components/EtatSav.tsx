// État partagé du portail SAV pendant la visite (aucun module SAV côté ERP avant
// le lot 3) : appareils, dossiers, livraisons, notifications, factures et
// panneaux ouverts. Tout part de zéro : le client saisit ses données, et rien
// n'est enregistré, un rechargement les efface.

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/domains/auth";
import { clientDepuisCompte } from "../utils/client";
import type {
  AppareilSav,
  ClientSav,
  DossierSav,
  FactureSav,
  LivraisonSav,
  NotificationSav,
  VueSav,
} from "../types";

/** Panneau latéral ouvert : suivi d'un dossier, rapport ou facture. */
export type PanneauSav =
  | { type: "dossier"; id: string }
  | { type: "rapport"; id: string; complet: boolean }
  | { type: "facture"; numero: string }
  | null;

/** Appareil à pré-sélectionner dans la déclaration de panne. */
export interface DemandeDeclaration {
  serie: string | null;
  marque: string | null;
  /** Change à chaque nouvelle déclaration : le formulaire repart de zéro. */
  essai: number;
}

/** Intérêt exprimé pour LM CARE pendant la visite. */
export interface InscriptionLmCare {
  niveau: string;
  serie: string | null;
}

interface EtatSav {
  allerA: (vue: VueSav, marque?: string) => void;
  client: ClientSav;
  appareils: AppareilSav[];
  dossiers: DossierSav[];
  livraisons: LivraisonSav[];
  notifications: NotificationSav[];
  factures: FactureSav[];
  panneau: PanneauSav;
  declaration: DemandeDeclaration;
  /** Dossiers ouverts depuis le début de la visite, annulés compris : un numéro ne ressert jamais. */
  dossiersOuverts: number;
  /** La dernière déclaration est envoyée : le menu ouvre un formulaire neuf. */
  demandeEnvoyee: boolean;
  ajoutDemande: boolean;
  inscriptionLmCare: InscriptionLmCare | null;
  ajouterAppareil: (appareil: AppareilSav) => void;
  retirerAppareil: (serie: string) => void;
  /** Ouvre « Mes appareils » avec le formulaire d'ajout déplié. */
  ouvrirAjoutAppareil: () => void;
  effacerDemandeAjout: () => void;
  enregistrerDemande: (dossier: DossierSav, livraison: LivraisonSav | null) => void;
  annulerDossier: (id: string) => void;
  modifierDossier: (id: string, champs: Partial<DossierSav>) => void;
  marquerToutLu: () => void;
  ouvrirPanneau: (panneau: PanneauSav) => void;
  declarerPanne: (demande: Partial<Pick<DemandeDeclaration, "serie" | "marque">>) => void;
  inscrireLmCare: (inscription: InscriptionLmCare) => void;
}

interface MemoireVisite {
  compte: string;
  appareils: AppareilSav[];
  dossiers: DossierSav[];
  livraisons: LivraisonSav[];
  notifications: NotificationSav[];
  dossiersOuverts: number;
  inscriptionLmCare: InscriptionLmCare | null;
}

/**
 * Données de la visite, rattachées au compte : elles survivent à un passage par la
 * boutique, pas à un rechargement. Écrites dans un effet, donc jamais côté serveur.
 */
let memoire: MemoireVisite | null = null;

const ContexteSav = createContext<EtatSav | null>(null);

export function useEtatSav(): EtatSav {
  const etat = useContext(ContexteSav);
  if (!etat) throw new Error("useEtatSav doit être utilisé dans <FournisseurEtatSav>.");
  return etat;
}

export function FournisseurEtatSav({
  allerA,
  children,
}: {
  allerA: (vue: VueSav, marque?: string) => void;
  children: ReactNode;
}) {
  const { user } = useAuth();
  const compte = user?.id ?? "";
  const client = useMemo(() => clientDepuisCompte(user), [user]);
  // Un autre compte sur le même navigateur ne retrouve jamais les données du précédent.
  const depart = memoire?.compte === compte ? memoire : null;
  const [appareils, setAppareils] = useState<AppareilSav[]>(depart?.appareils ?? []);
  const [dossiers, setDossiers] = useState<DossierSav[]>(depart?.dossiers ?? []);
  const [livraisons, setLivraisons] = useState<LivraisonSav[]>(depart?.livraisons ?? []);
  const [notifications, setNotifications] = useState<NotificationSav[]>(depart?.notifications ?? []);
  const [dossiersOuverts, setDossiersOuverts] = useState(depart?.dossiersOuverts ?? 0);
  const [inscriptionLmCare, setInscriptionLmCare] = useState(depart?.inscriptionLmCare ?? null);
  const [factures] = useState<FactureSav[]>([]);
  const [panneau, setPanneau] = useState<PanneauSav>(null);
  const [declaration, setDeclaration] = useState<DemandeDeclaration>({ serie: null, marque: null, essai: 0 });
  const [demandeEnvoyee, setDemandeEnvoyee] = useState(false);
  const [ajoutDemande, setAjoutDemande] = useState(false);

  useEffect(() => {
    memoire = { compte, appareils, dossiers, livraisons, notifications, dossiersOuverts, inscriptionLmCare };
  }, [compte, appareils, dossiers, livraisons, notifications, dossiersOuverts, inscriptionLmCare]);

  const etat = useMemo<EtatSav>(
    () => ({
      allerA,
      client,
      appareils,
      dossiers,
      livraisons,
      notifications,
      factures,
      panneau,
      declaration,
      dossiersOuverts,
      demandeEnvoyee,
      ajoutDemande,
      inscriptionLmCare,
      ajouterAppareil: (a) => setAppareils((liste) => [a, ...liste]),
      retirerAppareil: (serie) => setAppareils((liste) => liste.filter((a) => a.serie !== serie)),
      ouvrirAjoutAppareil: () => {
        setAjoutDemande(true);
        allerA("appareils");
      },
      effacerDemandeAjout: () => setAjoutDemande(false),
      enregistrerDemande: (dossier, livraison) => {
        setDossiers((liste) => [dossier, ...liste]);
        setDossiersOuverts((n) => n + 1);
        setDemandeEnvoyee(true);
        if (livraison) setLivraisons((liste) => [...liste, livraison]);
        setNotifications((liste) => [
          {
            le: Date.now(),
            message: `Demande ${dossier.id} enregistrée pour votre ${dossier.marque} ${dossier.modele}.`,
            dossierId: dossier.id,
            lue: false,
          },
          ...liste,
        ]);
      },
      annulerDossier: (id) => {
        setDossiers((liste) => liste.filter((d) => d.id !== id));
        setLivraisons((liste) => liste.filter((l) => l.dossierId !== id));
        setPanneau(null);
        setNotifications((liste) => [
          { le: Date.now(), message: `Demande ${id} annulée.`, dossierId: id, lue: true },
          ...liste.filter((n) => n.dossierId !== id),
        ]);
      },
      modifierDossier: (id, champs) =>
        setDossiers((liste) => liste.map((d) => (d.id === id ? { ...d, ...champs } : d))),
      marquerToutLu: () => setNotifications((liste) => liste.map((n) => ({ ...n, lue: true }))),
      ouvrirPanneau: (p) => {
        setPanneau(p);
        // Ouvrir un dossier marque ses notifications comme lues.
        if (p?.type === "dossier")
          setNotifications((liste) => liste.map((n) => (n.dossierId === p.id ? { ...n, lue: true } : n)));
      },
      declarerPanne: (demande) => {
        setDemandeEnvoyee(false);
        setDeclaration((d) => ({ serie: demande.serie ?? null, marque: demande.marque ?? null, essai: d.essai + 1 }));
        allerA("declarer");
      },
      inscrireLmCare: setInscriptionLmCare,
    }),
    [
      allerA,
      client,
      appareils,
      dossiers,
      livraisons,
      notifications,
      factures,
      panneau,
      declaration,
      dossiersOuverts,
      demandeEnvoyee,
      ajoutDemande,
      inscriptionLmCare,
    ],
  );

  return <ContexteSav.Provider value={etat}>{children}</ContexteSav.Provider>;
}
