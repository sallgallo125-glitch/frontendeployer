import { apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { formatPercent } from "../format-ops";
import { useAdminChatbot, useToggleScenario } from "../hooks-ops";

/** Scénarios de l'assistant conversationnel et résultats obtenus. */
export function AdminChatbotPage() {
  const chatbot = useAdminChatbot();
  const bascule = useToggleScenario();
  const kpis = chatbot.data?.kpis;

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Chatbot IA"
        intro="Les réponses automatiques proposées aux visiteurs, et ce qu’elles rapportent en dehors des heures d’ouverture."
      />

      {kpis && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>Conversations hors horaires</small>
            <b>{kpis.conversationsOffHours}</b>
          </article>
          <article className="admin-kpi">
            <small>Contacts qualifiés</small>
            <b>{kpis.qualifiedLeads}</b>
          </article>
          <article className="admin-kpi">
            <small>Résolu sans humain</small>
            <b>{formatPercent(kpis.autoResolutionRate)}</b>
          </article>
          <article className="admin-kpi">
            <small>Temps de réponse moyen</small>
            <b>{kpis.averageResponseSeconds} s</b>
          </article>
        </div>
      )}

      <section className="carte-lo">
        <h2 className="admin-sous-titre">Scénarios</h2>

        {chatbot.isPending && <AdminChargement lignes={4} />}
        {chatbot.isError && (
          <AdminErreur error={chatbot.error} onRetry={() => void chatbot.refetch()} />
        )}
        {chatbot.isSuccess && chatbot.data.scenarios.length === 0 && (
          <AdminVide>Aucun scénario configuré.</AdminVide>
        )}

        {bascule.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(bascule.error, "Le changement n’a pas pu être enregistré.")}
          </p>
        )}

        {chatbot.isSuccess && chatbot.data.scenarios.length > 0 && (
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Intention</th>
                  <th>Déclencheurs</th>
                  <th>Réponse ou action</th>
                  <th>Activé</th>
                </tr>
              </thead>
              <tbody>
                {chatbot.data.scenarios.map((scenario) => (
                  <tr key={scenario.id}>
                    <td>
                      <b>{scenario.intent}</b>
                    </td>
                    <td>{scenario.triggers}</td>
                    <td>{scenario.action}</td>
                    <td>
                      <button
                        type="button"
                        className={`bascule ${scenario.enabled ? "on" : ""}`}
                        role="switch"
                        aria-checked={scenario.enabled}
                        disabled={bascule.isPending}
                        onClick={() =>
                          bascule.mutate({ id: scenario.id, enabled: !scenario.enabled })
                        }
                      >
                        <span className="sr-only-lo">
                          {scenario.enabled ? "Désactiver" : "Activer"} le scénario{" "}
                          {scenario.intent}
                        </span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
