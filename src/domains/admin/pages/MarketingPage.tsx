import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { AdminChargement, AdminEnTete, AdminErreur, AdminVide } from "../components/AdminStates";
import { BANNER_POSITION_LABELS, formatDate } from "../format";
import { useAdminBanners, useCreateBanner, useToggleBanner } from "../hooks";
import {
  ADMIN_BANNER_POSITIONS,
  adminBannerFormSchema,
  type AdminBannerFormValues,
} from "../schemas";

export function AdminMarketingPage() {
  const bannieres = useAdminBanners();
  const creation = useCreateBanner();
  const bascule = useToggleBanner();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminBannerFormValues>({
    resolver: zodResolver(adminBannerFormSchema),
    defaultValues: {
      title: "",
      imageUrl: "",
      linkUrl: "/",
      position: "HOME_HERO",
      active: true,
    },
  });

  const serveur = apiErrorFields(creation.error);
  const erreur = (champ: keyof AdminBannerFormValues) =>
    errors[champ]?.message ?? serveur?.[champ as string];

  return (
    <div className="admin-pile">
      <AdminEnTete
        titre="Marketing"
        intro="Bannières affichées sur la boutique : activation, position et période."
      />

      <section className="carte-lo">
        <h2 className="admin-sous-titre">Bannières</h2>

        {bannieres.isPending && <AdminChargement />}
        {bannieres.isError && (
          <AdminErreur error={bannieres.error} onRetry={() => void bannieres.refetch()} />
        )}
        {bannieres.isSuccess && bannieres.data.length === 0 && (
          <AdminVide>Aucune bannière enregistrée.</AdminVide>
        )}
        {bascule.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(bascule.error, "Le changement d'état a échoué.")}
          </p>
        )}

        {bannieres.isSuccess && bannieres.data.length > 0 && (
          <div className="liste-lo">
            {bannieres.data.map((banniere) => (
              <article key={banniere.id} className="ligne-lo">
                <div className="principal">
                  <b>{banniere.title}</b>
                  <small>
                    {BANNER_POSITION_LABELS[banniere.position] ?? banniere.position} ·{" "}
                    {banniere.linkUrl} · du {formatDate(banniere.startsAt)} au{" "}
                    {formatDate(banniere.endsAt)}
                  </small>
                </div>
                <span className={`etiquette ${banniere.active ? "vert" : "gris"}`}>
                  {banniere.active ? "Active" : "Inactive"}
                </span>
                <button
                  type="button"
                  className="admin-lien-inline"
                  disabled={bascule.isPending}
                  onClick={() => bascule.mutate({ id: banniere.id, active: !banniere.active })}
                >
                  {banniere.active ? "Désactiver" : "Activer"}
                </button>
              </article>
            ))}
          </div>
        )}

        <h3 className="admin-sous-titre admin-sous-titre-mini">Nouvelle bannière</h3>

        {creation.isSuccess && (
          <p className="msg succes" role="status">
            Bannière « {creation.data.title} » créée.
          </p>
        )}
        {creation.isError && (
          <p className="msg erreur" role="alert">
            {apiErrorMessage(creation.error, "La création a échoué.")}
          </p>
        )}

        <form
          noValidate
          onSubmit={handleSubmit((values) =>
            creation
              .mutateAsync(values)
              .then(() => reset())
              .catch(() => undefined),
          )}
        >
          <div className="form-grille-lo">
            <div className="champ pleine">
              <label htmlFor="bn-title">Titre</label>
              <input id="bn-title" {...register("title")} aria-invalid={Boolean(erreur("title"))} />
              {erreur("title") && <span className="champ-erreur">{erreur("title")}</span>}
            </div>
            <div className="champ">
              <label htmlFor="bn-img">URL de l'image</label>
              <input
                id="bn-img"
                placeholder="https://…"
                {...register("imageUrl")}
                aria-invalid={Boolean(erreur("imageUrl"))}
              />
              {erreur("imageUrl") && <span className="champ-erreur">{erreur("imageUrl")}</span>}
            </div>
            <div className="champ">
              <label htmlFor="bn-link">Lien interne</label>
              <input
                id="bn-link"
                placeholder="/fidelite"
                {...register("linkUrl")}
                aria-invalid={Boolean(erreur("linkUrl"))}
              />
              {erreur("linkUrl") && <span className="champ-erreur">{erreur("linkUrl")}</span>}
            </div>
            <div className="champ">
              <label htmlFor="bn-pos">Position</label>
              <select id="bn-pos" {...register("position")}>
                {ADMIN_BANNER_POSITIONS.map((position) => (
                  <option key={position} value={position}>
                    {BANNER_POSITION_LABELS[position] ?? position}
                  </option>
                ))}
              </select>
            </div>
            <div className="champ admin-cases">
              <label>
                <input type="checkbox" {...register("active")} /> Activer immédiatement
              </label>
            </div>
          </div>
          <button type="submit" className="btn-lo" disabled={creation.isPending}>
            {creation.isPending ? "Enregistrement…" : "Créer la bannière"}
          </button>
        </form>
      </section>
    </div>
  );
}
