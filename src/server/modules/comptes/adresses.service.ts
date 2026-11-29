/**
 * Carnet d'adresses du client connecté (contrat §7.1) : 10 adresses au plus,
 * une par défaut. L'ERP juge la zone (ZONE_LIVRAISON_INTROUVABLE si elle
 * n'appartient pas à la région), la limite et l'existence de l'adresse.
 */
import type { AccountAddress, AddressRequest } from "@/types/account";

import { renommerChampsErreur } from "../../common/errors/erreur-api";
import { sessionsClient, type SessionsClient } from "../../core/session/sessions-client";
import {
  CHAMPS_ADRESSE_ERP_VERS_FRONT,
  convertirAdresse,
  versAdresseErp,
  type AdresseClientErp,
} from "./convertir-adresses";

async function relayer<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (erreur) {
    throw renommerChampsErreur(erreur, CHAMPS_ADRESSE_ERP_VERS_FRONT);
  }
}

const cheminAdresse = (idAdresse: string) =>
  `/clients/moi/adresses/${encodeURIComponent(idAdresse)}`;

export function creerServiceAdresses(dependances: { sessions: SessionsClient }) {
  const { sessions } = dependances;

  return {
    async lister(idSession: string, requestId: string): Promise<AccountAddress[]> {
      const reponse = await sessions.appeler<AdresseClientErp[]>(idSession, {
        chemin: "/clients/moi/adresses",
        requestId,
      });
      return reponse.data.map(convertirAdresse);
    },

    async ajouter(
      idSession: string,
      demande: AddressRequest,
      requestId: string,
    ): Promise<AccountAddress> {
      const reponse = await relayer(() =>
        sessions.appeler<AdresseClientErp>(idSession, {
          methode: "POST",
          chemin: "/clients/moi/adresses",
          corps: versAdresseErp(demande),
          requestId,
        }),
      );
      return convertirAdresse(reponse.data);
    },

    async modifier(
      idSession: string,
      idAdresse: string,
      demande: AddressRequest,
      requestId: string,
    ): Promise<AccountAddress> {
      const reponse = await relayer(() =>
        sessions.appeler<AdresseClientErp>(idSession, {
          methode: "PATCH",
          chemin: cheminAdresse(idAdresse),
          corps: versAdresseErp(demande),
          requestId,
        }),
      );
      return convertirAdresse(reponse.data);
    },

    async supprimer(idSession: string, idAdresse: string, requestId: string): Promise<void> {
      await relayer(() =>
        sessions.appeler<null>(idSession, {
          methode: "DELETE",
          chemin: cheminAdresse(idAdresse),
          requestId,
        }),
      );
    },
  };
}

export type ServiceAdresses = ReturnType<typeof creerServiceAdresses>;

let serviceParDefaut: ServiceAdresses | undefined;

export function serviceAdresses(): ServiceAdresses {
  serviceParDefaut ??= creerServiceAdresses({ sessions: sessionsClient() });
  return serviceParDefaut;
}
