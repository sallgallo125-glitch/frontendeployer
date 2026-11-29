import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import {
  formatCount,
  formatPercent,
  NOTIFICATION_CHANNEL_LABELS,
  NOTIFICATION_STATUS_LABELS,
  NOTIFICATION_STATUS_TONES,
} from "../format-ops";
import { useAdminNotifications, useCreateNotification } from "../hooks-ops";
import {
  ADMIN_NOTIFICATION_CHANNELS,
  adminNotificationFormSchema,
  type AdminNotificationFormValues,
} from "../schemas-ops";

/** Campagnes de notification client : WhatsApp, SMS, e-mail et push. */
export function AdminNotificationsPage() {
  const notifications = useAdminNotifications();
  const creation = useCreateNotification();
  const meta = notifications.data?.meta;
  const segments = notifications.data?.data.segments ?? [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminNotificationFormValues>({
    resolver: zodResolver(adminNotificationFormSchema),
    defaultValues: { name: "", channel: "WHATSAPP", segment: "", scheduledAt: "", message: "" },
  });

  const serveur = apiErrorFields(creation.error);
  const erreur = (champ: keyof AdminNotificationFormValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Notifications"
        intro="Messages envoyés aux clients : confirmations automatiques, relances et campagnes programmées."
      />

      {meta && (
        <div className="admin-kpis">
          <article className="admin-kpi">
            <small>Destinataires touchés</small>
            <b>{formatCount(meta.sentRecipients)}</b>
          </article>
          <article className="admin-kpi">
            <small>Campagnes programmées</small>
            <b>{meta.scheduled}</b>
          </article>
          <article className="admin-kpi">
            <small>Messages automatiques</small>
            <b>{meta.automatic}</b>
          </article>
        </div>
      )}

      <section className="carte-lo">
        <h2 className="admin-sous-titre">Campagnes</h2>

        {notifications.isPending && <AdminChargement lignes={4} />}
        {notifications.isError && (
          <AdminErreur error={notifications.error} onRetry={() => void notifications.refetch()} />
        )}
        {notifications.isSuccess && notifications.data.data.campaigns.length === 0 && (
          <AdminVide>Aucune campagne enregistrée.</AdminVide>
        )}

        {notifications.isSuccess && notifications.data.data.campaigns.length > 0 && (
          <div className="admin-tbl-wrap">
            <table className="tbl-lo">
              <thead>
                <tr>
                  <th>Campagne</th>
                  <th>Canal</th>
                  <th>Segment</th>
                  <th>Envoi</th>
                  <th>Destinataires</th>
                  <th>Lecture</th>
                  <th>Clics</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {notifications.data.data.campaigns.map((campagne) => (
                  <tr key={campagne.id}>
                    <td>
                      <b>{campagne.name}</b>
                    </td>
                    <td>{NOTIFICATION_CHANNEL_LABELS[campagne.channel]}</td>
                    <td>{campagne.segment}</td>
                    <td>{campagne.scheduledAt}</td>
                    <td>{formatCount(campagne.recipients)}</td>
                    <td>{campagne.readRate === null ? "—" : formatPercent(campagne.readRate)}</td>
                    <td>{campagne.clickRate === null ? "—" : formatPercent(campagne.clickRate)}</td>
                    <td>
                      <span className={`pill ${NOTIFICATION_STATUS_TONES[campagne.status]}`}>
                        {NOTIFICATION_STATUS_LABELS[campagne.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="carte-lo">
        <h2 className="admin-sous-titre">Programmer une campagne</h2>

        {creation.isSuccess && (
          <p className="msg succes" role="status">
            Campagne enregistrée.
          </p>
        )}
        {creation.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(creation.error, "L’enregistrement a échoué.")}
          </p>
        )}

        <form
          noValidate
          onSubmit={handleSubmit((values) =>
            creation
              .mutateAsync(values)
              .then(() => reset({ ...values, name: "", message: "" }))
              .catch(() => undefined),
          )}
        >
          <div className="form-grille-lo">
            <div className="champ">
              <label htmlFor="notif-nom">Nom de la campagne</label>
              <input
                id="notif-nom"
                type="text"
                {...register("name")}
                aria-invalid={Boolean(erreur("name"))}
              />
              {erreur("name") && <span className="champ-erreur">{erreur("name")}</span>}
            </div>
            <div className="champ">
              <label htmlFor="notif-canal">Canal</label>
              <select id="notif-canal" {...register("channel")}>
                {ADMIN_NOTIFICATION_CHANNELS.map((code) => (
                  <option key={code} value={code}>
                    {NOTIFICATION_CHANNEL_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>
            <div className="champ">
              <label htmlFor="notif-segment">Segment</label>
              <select
                id="notif-segment"
                {...register("segment")}
                aria-invalid={Boolean(erreur("segment"))}
              >
                <option value="">Choisir un segment</option>
                {segments.map((segment) => (
                  <option key={segment} value={segment}>
                    {segment}
                  </option>
                ))}
              </select>
              {erreur("segment") && <span className="champ-erreur">{erreur("segment")}</span>}
            </div>
            <div className="champ">
              <label htmlFor="notif-date">Date d’envoi</label>
              <input id="notif-date" type="date" {...register("scheduledAt")} />
            </div>
            <div className="champ pleine">
              <label htmlFor="notif-msg">Message</label>
              <textarea
                id="notif-msg"
                rows={3}
                {...register("message")}
                aria-invalid={Boolean(erreur("message"))}
              />
              {erreur("message") && <span className="champ-erreur">{erreur("message")}</span>}
            </div>
          </div>
          <button type="submit" className="btn-lo" disabled={creation.isPending}>
            {creation.isPending ? "Enregistrement…" : "Programmer la campagne"}
          </button>
        </form>
      </section>
    </div>
  );
}
