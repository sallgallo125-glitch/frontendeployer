import { useState } from "react";

import { apiErrorFields, apiErrorMessage } from "@/lib/api-client";

import { useToast } from "../components/contexts";
import { Banner, ErrorBox, Icon, Kpi, Loading, Pill, ViewHead } from "../components/ui";
import { F, N } from "../format";
import { useLoPlusCatalogue, useUpdateCatalogueItem } from "../hooks";
import type { Catalogue } from "../schemas";

const CATEGORY_ICONS: Record<string, string> = {
  VOUCHER: "ticket",
  DELIVERY: "truck",
  SAV: "wrench",
  ACCESSORY: "box",
  LMCARE: "shield",
  WARRANTY: "shield",
};

const CATEGORY_LABELS: Record<string, string> = {
  VOUCHER: "Bon d'achat",
  DELIVERY: "Livraison",
  SAV: "SAV",
  ACCESSORY: "Accessoire",
  LMCARE: "LMCARE",
  WARRANTY: "Garantie",
};

type Item = Catalogue["items"][number];

function Row({ item, canEdit, why }: { item: Item; canEdit: boolean; why: string | null }) {
  const update = useUpdateCatalogueItem();
  const toast = useToast();
  const [points, setPoints] = useState(String(item.points));
  const [stock, setStock] = useState(item.stock === null ? "" : String(item.stock));
  const dirty =
    points !== String(item.points) || stock !== (item.stock === null ? "" : String(item.stock));
  const fields = apiErrorFields(update.error);
  const stockTone =
    item.stock === null
      ? "neutral"
      : item.stock <= 0
        ? "critical"
        : item.stock <= 5
          ? "warning"
          : "good";

  const save = (values: { points?: number; stock?: number | null; active?: boolean }) =>
    update.mutate(
      { id: item.id, values },
      {
        onSuccess: () => toast(`« ${item.title} » mis à jour`),
        onError: (error) => toast(apiErrorMessage(error, "Enregistrement impossible."), "bad"),
      },
    );

  return (
    <tr className={item.active ? "" : "cdx-off"}>
      <td>
        <div className="cli-id">
          <span className="dsh-ic info">
            <Icon name={CATEGORY_ICONS[item.category] ?? "gift"} size={15} />
          </span>
          <div>
            <div className="cell-main">{item.title}</div>
            <div className="cell-sub">{item.description}</div>
          </div>
        </div>
      </td>
      <td>
        <span className="tag">{CATEGORY_LABELS[item.category] ?? item.category}</span>
        {item.freeValue && <div className="cell-sub">Valeur libre</div>}
      </td>
      <td className="num">
        <input
          className={`tbl-input${fields?.["points"] ? " bad" : ""}`}
          aria-label={`Coût en points de ${item.title}`}
          inputMode="numeric"
          disabled={!canEdit}
          value={points}
          onChange={(e) => setPoints(e.target.value)}
        />
        <div className="cell-sub">
          {item.freeValue ? "minimum · " : ""}
          {F(item.valueXof)}
        </div>
      </td>
      <td className="num">
        <input
          className={`tbl-input${fields?.["stock"] ? " bad" : ""}`}
          aria-label={`Stock de ${item.title}`}
          inputMode="numeric"
          placeholder="illimité"
          disabled={!canEdit}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
        />
        <div className="cell-sub">
          <Pill tone={stockTone}>
            {item.stock === null
              ? "Illimité"
              : item.stock <= 0
                ? "Épuisé"
                : `${item.stock} en stock`}
          </Pill>
        </div>
      </td>
      <td>
        <Pill tone={item.active ? "good" : "neutral"}>{item.active ? "Proposé" : "Suspendu"}</Pill>
      </td>
      <td>
        <div className="flex gap-6">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={!canEdit || !dirty || update.isPending}
            title={canEdit ? undefined : (why ?? undefined)}
            onClick={() =>
              save({ points: Number(points), stock: stock.trim() === "" ? null : Number(stock) })
            }
          >
            <Icon name="save" size={12} /> Enregistrer
          </button>
          <button
            type="button"
            className="btn btn-sm"
            disabled={!canEdit || update.isPending}
            title={canEdit ? undefined : (why ?? undefined)}
            onClick={() => save({ active: !item.active })}
          >
            {item.active ? "Suspendre" : "Réactiver"}
          </button>
        </div>
      </td>
    </tr>
  );
}

/** Catalogue d'échange (prototype : renderCatalogue). */
export function CataloguePage() {
  const catalogue = useLoPlusCatalogue();
  if (catalogue.isPending) return <Loading />;
  if (catalogue.isError)
    return <ErrorBox error={catalogue.error} onRetry={() => void catalogue.refetch()} />;
  const c = catalogue.data;
  const low = c.items.filter((i) => i.active && i.stock !== null && i.stock <= 5);

  return (
    <>
      <ViewHead
        title="Catalogue d'échange"
        sub={`Les avantages que les clients obtiennent en échange de leurs points. 1 point = ${F(c.pointValueXof)}.`}
      />
      <div className="grid grid-4">
        <Kpi
          label="Avantages proposés"
          value={
            <>
              {c.activeCount} <small>sur {c.items.length}</small>
            </>
          }
          foot={`${c.items.length - c.activeCount} suspendu(s)`}
          icon="gift"
        />
        <Kpi
          label="Moins cher"
          value={
            <>
              {N(Math.min(...c.items.map((i) => i.points)))} <small>pts</small>
            </>
          }
          foot="Coût le plus bas du catalogue"
          icon="swap"
          tone="good"
        />
        <Kpi
          label="Stock limité"
          value={String(c.items.filter((i) => i.stock !== null).length)}
          foot="Accessoires à retirer en boutique"
          icon="box"
        />
        <Kpi
          label="Alertes stock"
          value={String(low.length)}
          foot={low.length ? "à réapprovisionner" : "aucun stock bas"}
          icon="alert"
          tone={low.length ? "warn" : "good"}
        />
      </div>
      {low.length > 0 && (
        <Banner tone="warning" title={`${low.length} avantage(s) à réapprovisionner`}>
          {low
            .map(
              (i) =>
                `${i.title} (${i.stock !== null && i.stock <= 0 ? "épuisé" : `${i.stock} restant(s)`})`,
            )
            .join(" · ")}
        </Banner>
      )}
      {!c.canEdit && (
        <Banner tone="info" icon="lock" title="Lecture seule">
          {c.why}
        </Banner>
      )}
      <div className="card">
        <div className="card-title">
          <h3>Avantages</h3>
          <span className="sub">
            Un article suspendu disparaît de l'espace client ; les bons déjà émis restent valables.
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Avantage</th>
                <th>Catégorie</th>
                <th className="num">Coût (points)</th>
                <th className="num">Stock</th>
                <th>Statut</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {c.items.map((item) => (
                <Row
                  key={`${item.id}-${item.points}-${item.stock}-${item.active}`}
                  item={item}
                  canEdit={c.canEdit}
                  why={c.why}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
