import { useOrders } from "@/domains/orders";

import { useProfile } from "../hooks";
import { formatDate, formatXof } from "../format";
import { ACCOUNT_SECTIONS, type AccountSectionId } from "../sections";
import { EtatChargement, EtatErreur, EtatVide } from "./EtatsRequete";
import { LoIcon } from "@/components/ui/lo-icon";

export function MonEspaceSection({ onSelect }: { onSelect: (s: AccountSectionId) => void }) {
  const profil = useProfile();
  const commandes = useOrders();
  const derniere = commandes.data?.[0];

  return (
    <>
      <div className="carte-lo">
        <h1 className="compte-titre">
          {profil.data ? `Bonjour ${profil.data.firstName}` : "Mon espace"}
        </h1>
        <p className="compte-intro">
          Retrouvez ici votre carte LO+, vos cartes cadeaux, vos commandes, vos avis, vos favoris et
          vos dossiers de service après-vente.
        </p>

        <div className="raccourcis">
          {ACCOUNT_SECTIONS.filter((s) => s.id !== "mon-espace").map((section) => (
            <button
              key={section.id}
              type="button"
              className="raccourci"
              onClick={() => onSelect(section.id)}
            >
              <b>
                <LoIcon name={section.icone} size={18} aria-hidden="true" /> {section.label}
              </b>
              <span>Ouvrir la section</span>
            </button>
          ))}
        </div>
      </div>

      <div className="carte-lo">
        <b style={{ fontSize: 15 }}>Dernière commande</b>
        <div style={{ marginTop: 12 }}>
          {commandes.isPending && <EtatChargement lignes={1} />}
          {commandes.isError && (
            <EtatErreur error={commandes.error} onRetry={() => void commandes.refetch()} />
          )}
          {commandes.isSuccess && !derniere && (
            <EtatVide>Vous n'avez pas encore passé de commande.</EtatVide>
          )}
          {derniere && (
            <div className="ligne-lo">
              <div className="principal">
                <b>{derniere.reference}</b>
                <small>Passée le {formatDate(derniere.createdAt)}</small>
              </div>
              <span className="prix-lo">{formatXof(derniere.totalXof)}</span>
              <button type="button" className="auth-lien" onClick={() => onSelect("commandes")}>
                Voir toutes mes commandes
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
