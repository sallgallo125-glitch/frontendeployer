import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useDeliveryOptions } from "@/domains/delivery/queries/useDeliveryOptions";
import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";
import type { DeliveryOptions, RegionCode } from "@/types/delivery";

import { useAddAddress, useAddresses, useDeleteAddress, useUpdateAddress } from "../hooks";
import type { CustomerAddress } from "../types";
import { EtatChargement, EtatErreur, EtatVide } from "./EtatsRequete";

/** Limite du contrat ERP ; l'ERP reste juge (LIMITE_ADRESSES_ATTEINTE). */
const ADRESSES_MAX = 10;

const formatFrais = (frais: number | null) =>
  frais === null
    ? "frais à confirmer par téléphone"
    : `${new Intl.NumberFormat("fr-FR").format(frais)} FCFA`;

const schemaAdresse = z.object({
  region: z.string().min(1, "Région requise"),
  deliveryZoneCode: z.string(),
  city: z.string().trim().min(1, "Ville requise"),
  district: z.string().trim().min(1, "Commune ou quartier requis"),
  street: z.string().trim().min(1, "Adresse requise"),
  instructions: z.string().trim(),
  label: z.string().trim(),
  recipient: z.string().trim(),
  phone: z.string().trim(),
  isDefault: z.boolean(),
});

type ValeursAdresse = z.infer<typeof schemaAdresse>;

function valeursInitiales(
  adresse: CustomerAddress | null,
  options: DeliveryOptions,
): ValeursAdresse {
  const regionParDefaut = options.regions.find((r) => r.isDefault) ?? options.regions[0];
  return {
    region: adresse?.region ?? regionParDefaut?.code ?? "",
    deliveryZoneCode: adresse?.deliveryZone?.code ?? "",
    city: adresse?.city ?? "",
    district: adresse?.district ?? "",
    street: adresse?.street ?? "",
    instructions: adresse?.instructions ?? "",
    label: adresse?.label ?? "",
    recipient: adresse?.recipient ?? "",
    phone: adresse?.phone ?? "",
    isDefault: false,
  };
}

/**
 * Saisie en trois temps (contrat §7.1) : région (Dakar présélectionnée), zone
 * facultative filtrée sur la région, puis adresse tapée librement.
 */
export function AdresseFormulaire({
  adresse,
  options,
  onTermine,
}: {
  adresse: CustomerAddress | null;
  options: DeliveryOptions;
  onTermine: () => void;
}) {
  const ajout = useAddAddress();
  const modification = useUpdateAddress();
  const envoi = adresse ? modification : ajout;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ValeursAdresse>({
    resolver: zodResolver(schemaAdresse),
    defaultValues: valeursInitiales(adresse, options),
  });

  const region = watch("region");
  const regionChoisie = options.regions.find((r) => r.code === region);
  const zones = options.zones.filter((zone) => zone.region === region);

  // Une zone appartient à une seule région : changer de région la retire.
  useEffect(() => {
    const zone = getValues("deliveryZoneCode");
    if (zone && !options.zones.some((z) => z.code === zone && z.region === region)) {
      setValue("deliveryZoneCode", "");
    }
  }, [region, options.zones, getValues, setValue]);

  const serveur = apiErrorFields(envoi.error);
  const erreur = (champ: keyof ValeursAdresse) => errors[champ]?.message ?? serveur?.[champ];
  const enCours = envoi.isPending || isSubmitting;

  const envoyer = handleSubmit((valeurs) => {
    const payload = {
      region: valeurs.region as RegionCode,
      // Vide : aucune zone (tarif de la région) ; null retire une zone existante.
      deliveryZoneCode: valeurs.deliveryZoneCode || null,
      city: valeurs.city,
      district: valeurs.district,
      street: valeurs.street,
      instructions: valeurs.instructions,
      label: valeurs.label,
      recipient: valeurs.recipient,
      phone: valeurs.phone,
      ...(valeurs.isDefault ? { isDefault: true } : {}),
    };
    const action = adresse
      ? modification.mutateAsync({ id: adresse.id, payload })
      : ajout.mutateAsync(payload);
    return action.then(onTermine).catch(() => undefined);
  });

  return (
    <form noValidate onSubmit={envoyer} style={{ marginTop: 12 }}>
      {envoi.isError && (
        <p className="msg erreur" role="alert">
          {apiErrorMessage(envoi.error, "Enregistrement impossible.")}
        </p>
      )}

      <div className="champ-duo">
        <div className="champ">
          <label htmlFor="adr-region">Région</label>
          <select id="adr-region" aria-invalid={Boolean(erreur("region"))} {...register("region")}>
            {options.regions.map((r) => (
              <option key={r.code} value={r.code}>
                {r.name}
              </option>
            ))}
          </select>
          {erreur("region") && <span className="champ-erreur">{erreur("region")}</span>}
        </div>

        {zones.length > 0 && (
          <div className="champ">
            <label htmlFor="adr-zone">Zone de livraison (facultatif)</label>
            <select
              id="adr-zone"
              aria-invalid={Boolean(erreur("deliveryZoneCode"))}
              {...register("deliveryZoneCode")}
            >
              <option value="">
                Pas de zone précise — {formatFrais(regionChoisie?.feeXof ?? null)}
              </option>
              {zones.map((zone) => (
                <option key={zone.code} value={zone.code}>
                  {zone.name} — {formatFrais(zone.feeXof)}
                </option>
              ))}
            </select>
            {erreur("deliveryZoneCode") && (
              <span className="champ-erreur">{erreur("deliveryZoneCode")}</span>
            )}
          </div>
        )}
      </div>
      {zones.length === 0 && regionChoisie && (
        <small>Livraison dans cette région : {formatFrais(regionChoisie.feeXof)}.</small>
      )}

      <div className="champ-duo">
        <div className="champ">
          <label htmlFor="adr-city">Ville ou localité</label>
          <input id="adr-city" aria-invalid={Boolean(erreur("city"))} {...register("city")} />
          {erreur("city") && <span className="champ-erreur">{erreur("city")}</span>}
        </div>
        <div className="champ">
          <label htmlFor="adr-district">Commune ou quartier</label>
          <input
            id="adr-district"
            aria-invalid={Boolean(erreur("district"))}
            {...register("district")}
          />
          {erreur("district") && <span className="champ-erreur">{erreur("district")}</span>}
        </div>
      </div>

      <div className="champ">
        <label htmlFor="adr-street">Adresse (rue, numéro, bâtiment)</label>
        <input id="adr-street" aria-invalid={Boolean(erreur("street"))} {...register("street")} />
        {erreur("street") && <span className="champ-erreur">{erreur("street")}</span>}
      </div>

      <div className="champ">
        <label htmlFor="adr-instructions">Indications pour le livreur (facultatif)</label>
        <input
          id="adr-instructions"
          placeholder="Derrière la pharmacie, portail bleu…"
          {...register("instructions")}
        />
      </div>

      <div className="champ-duo">
        <div className="champ">
          <label htmlFor="adr-label">Nom de l'adresse (facultatif)</label>
          <input id="adr-label" placeholder="Maison, Bureau…" {...register("label")} />
        </div>
        <div className="champ">
          <label htmlFor="adr-recipient">Destinataire (facultatif)</label>
          <input
            id="adr-recipient"
            placeholder="Vous, par défaut"
            aria-invalid={Boolean(erreur("recipient"))}
            {...register("recipient")}
          />
          {erreur("recipient") && <span className="champ-erreur">{erreur("recipient")}</span>}
        </div>
      </div>

      <div className="champ">
        <label htmlFor="adr-phone">Téléphone à la livraison (facultatif)</label>
        <input
          id="adr-phone"
          type="tel"
          placeholder="Celui du compte, par défaut"
          aria-invalid={Boolean(erreur("phone"))}
          {...register("phone")}
        />
        {erreur("phone") && <span className="champ-erreur">{erreur("phone")}</span>}
      </div>

      {!adresse?.isDefault && (
        <label style={{ display: "flex", gap: 6, alignItems: "center", margin: "4px 0 10px" }}>
          <input type="checkbox" {...register("isDefault")} />
          Utiliser comme adresse par défaut
        </label>
      )}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          type="submit"
          className="btn-lo"
          disabled={enCours}
          style={{ width: "auto", paddingInline: 24 }}
        >
          {enCours ? "Enregistrement…" : adresse ? "Enregistrer l'adresse" : "Ajouter l'adresse"}
        </button>
        <button
          type="button"
          className="btn-lo secondaire"
          style={{ width: "auto", paddingInline: 24 }}
          onClick={onTermine}
        >
          Annuler
        </button>
      </div>
    </form>
  );
}

function AdresseLigne({
  adresse,
  options,
  onModifier,
}: {
  adresse: CustomerAddress;
  options: DeliveryOptions | undefined;
  onModifier: () => void;
}) {
  const suppression = useDeleteAddress();
  const parDefaut = useUpdateAddress();
  const nomRegion = options?.regions.find((r) => r.code === adresse.region)?.name ?? adresse.region;
  const erreur = suppression.error ?? parDefaut.error;

  return (
    <div className="ligne-lo">
      <div className="principal">
        <b>{adresse.label ?? "Adresse"}</b>
        <small>
          {adresse.recipient} · {adresse.phone}
        </small>
        <small>
          {adresse.street}, {adresse.district}, {adresse.city}
        </small>
        <small>
          {nomRegion}
          {adresse.deliveryZone ? ` — zone ${adresse.deliveryZone.name}` : ""}
        </small>
        {adresse.instructions && <small>{adresse.instructions}</small>}
        {erreur && (
          <span className="champ-erreur" role="alert">
            {apiErrorMessage(erreur)}
          </span>
        )}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
          <button type="button" className="btn-lo-mini" onClick={onModifier}>
            Modifier
          </button>
          {!adresse.isDefault && (
            <button
              type="button"
              className="btn-lo-mini"
              disabled={parDefaut.isPending}
              onClick={() => parDefaut.mutate({ id: adresse.id, payload: { isDefault: true } })}
            >
              Définir par défaut
            </button>
          )}
          <button
            type="button"
            className="btn-lo-mini"
            disabled={suppression.isPending}
            onClick={() => {
              if (window.confirm("Supprimer cette adresse de votre carnet ?")) {
                suppression.mutate(adresse.id);
              }
            }}
          >
            {suppression.isPending ? "Suppression…" : "Supprimer"}
          </button>
        </div>
      </div>
      {adresse.isDefault && <span className="etiquette bleu">Par défaut</span>}
    </div>
  );
}

export function CarnetAdresses() {
  const adresses = useAddresses();
  const options = useDeliveryOptions();
  /** `"nouvelle"` : ajout ; un identifiant : modification de cette adresse. */
  const [edition, setEdition] = useState<string | null>(null);

  const nombre = adresses.data?.length ?? 0;
  const adresseEditee = adresses.data?.find((a) => a.id === edition) ?? null;

  return (
    <div className="carte-lo">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <b style={{ fontSize: 15 }}>
          Mes adresses {adresses.isSuccess && `(${nombre}/${ADRESSES_MAX})`}
        </b>
        {adresses.isSuccess && options.isSuccess && edition === null && (
          <button
            type="button"
            className="btn-lo-mini"
            disabled={nombre >= ADRESSES_MAX}
            title={nombre >= ADRESSES_MAX ? "10 adresses au maximum" : undefined}
            onClick={() => setEdition("nouvelle")}
          >
            + Ajouter une adresse
          </button>
        )}
      </div>

      <div style={{ marginTop: 12 }}>
        {(adresses.isPending || options.isPending) && <EtatChargement lignes={2} />}
        {adresses.isError && (
          <EtatErreur error={adresses.error} onRetry={() => void adresses.refetch()} />
        )}
        {options.isError && (
          <EtatErreur error={options.error} onRetry={() => void options.refetch()} />
        )}

        {options.isSuccess && edition !== null && (edition === "nouvelle" || adresseEditee) && (
          <AdresseFormulaire
            key={edition}
            adresse={adresseEditee}
            options={options.data}
            onTermine={() => setEdition(null)}
          />
        )}

        {adresses.isSuccess && edition === null && nombre === 0 && (
          <EtatVide>Aucune adresse enregistrée.</EtatVide>
        )}
        {adresses.isSuccess && edition === null && nombre > 0 && (
          <div className="liste-lo">
            {adresses.data.map((adresse) => (
              <AdresseLigne
                key={adresse.id}
                adresse={adresse}
                options={options.data}
                onModifier={() => setEdition(adresse.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
