import { useEffect, useRef, useState } from "react";

import { apiErrorMessage } from "@/lib/api-client";

import { useCertificationPreview } from "../hooks";
import type { Certification, CertificationMaskedArea } from "../types";

/** Largeur de rendu : la vignette et l'aperçu restent sous la définition du document. */
const LARGEUR = { thumbnail: 460, full: 1400 } as const;

const dateFr = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" });

/**
 * Couvre une zone en la pixellisant : la région est réduite à quelques pixels
 * puis réagrandie sans lissage. Contrairement à un flou, l'opération détruit
 * l'information — elle ne peut pas être inversée par traitement d'image.
 */
function pixelliser(
  ctx: CanvasRenderingContext2D,
  zone: { x: number; y: number; w: number; h: number },
) {
  const { x, y, w, h } = zone;
  if (w < 2 || h < 2) return;
  const grain = Math.max(3, Math.round(Math.min(w, h) / 8));
  const petit = document.createElement("canvas");
  petit.width = Math.max(1, Math.round(w / grain));
  petit.height = Math.max(1, Math.round(h / grain));
  const petitCtx = petit.getContext("2d");
  if (!petitCtx) return;

  petitCtx.drawImage(ctx.canvas, x, y, w, h, 0, 0, petit.width, petit.height);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(petit, 0, 0, petit.width, petit.height, x, y, w, h);
  // Voile clair et liseré : la zone se lit comme volontairement couverte.
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(27, 58, 140, 0.35)";
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.restore();
}

/**
 * Dessine le document dans le canevas : zones sensibles couvertes, puis
 * filigrane en bandes diagonales et bandeau daté. Ce qui est copié, capturé ou
 * photographié porte donc toujours la marque et la référence de consultation,
 * et ne contient ni signature ni numéro de référence exploitable.
 */
function dessiner(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  options: {
    largeur: number;
    landscape: boolean;
    filigrane: string;
    zones: CertificationMaskedArea[];
  },
) {
  const { largeur, landscape, filigrane, zones } = options;
  // Un document en paysage est stocké pivoté : on le redresse au dessin.
  const sourceL = landscape ? image.naturalHeight : image.naturalWidth;
  const sourceH = landscape ? image.naturalWidth : image.naturalHeight;
  const echelle = Math.min(1, largeur / sourceL);
  const l = Math.round(sourceL * echelle);
  const h = Math.round(sourceH * echelle);

  canvas.width = l;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, l, h);
  ctx.save();
  if (landscape) {
    ctx.translate(0, h);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(image, 0, 0, h, l);
  } else {
    ctx.drawImage(image, 0, 0, l, h);
  }
  ctx.restore();

  // Signatures, numéros et identifiants : couverts avec une pixellisation plus forte.
  for (const zone of zones) {
    pixelliser(ctx, {
      x: Math.round(zone.x * l),
      y: Math.round(zone.y * h),
      w: Math.round(zone.w * l),
      h: Math.round(zone.h * h),
    });
  }

  // Filigrane diagonal, répété sur toute la surface.
  const pas = Math.max(140, Math.round(l / 3));
  ctx.save();
  ctx.translate(l / 2, h / 2);
  ctx.rotate(-Math.PI / 6);
  ctx.font = `600 ${Math.max(13, Math.round(l / 34))}px Inter, system-ui, sans-serif`;
  ctx.fillStyle = "rgba(27, 58, 140, 0.16)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const portee = Math.ceil(Math.hypot(l, h) / 2);
  for (let y = -portee; y <= portee; y += Math.round(pas / 2)) {
    for (let x = -portee; x <= portee; x += pas * 2) {
      ctx.fillText(filigrane, x, y);
    }
  }
  ctx.restore();

  // Bandeau daté en bas du document.
  const hauteurBandeau = Math.max(22, Math.round(l / 28));
  ctx.fillStyle = "rgba(15, 23, 46, 0.72)";
  ctx.fillRect(0, h - hauteurBandeau, l, hauteurBandeau);
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.font = `500 ${Math.max(10, Math.round(hauteurBandeau * 0.52))}px Inter, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `${filigrane} · consulté le ${dateFr.format(new Date())} · reproduction interdite`,
    l / 2,
    h - hauteurBandeau / 2,
  );
}

interface Props {
  certification: Pick<Certification, "id" | "landscape" | "alt" | "name">;
  variant?: "thumbnail" | "full";
  className?: string;
}

/**
 * Aperçu protégé d'un document d'agrément : adresse à usage unique obtenue à
 * la demande, image dessinée dans un canevas filigrané, copie par clic droit
 * et glisser-déposer neutralisée.
 */
export function CertificatePreview({ certification, variant = "thumbnail", className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [erreur, setErreur] = useState("");
  const [pret, setPret] = useState(false);
  const preview = useCertificationPreview();
  const demander = preview.mutateAsync;

  useEffect(() => {
    let annule = false;
    let objet: HTMLImageElement | null = null;
    setPret(false);
    setErreur("");

    demander(certification.id)
      .then((autorisation) => {
        if (annule) return;
        const image = new Image();
        objet = image;
        image.decoding = "async";
        image.onload = () => {
          const canvas = canvasRef.current;
          if (annule || !canvas) return;
          dessiner(canvas, image, {
            largeur: LARGEUR[variant],
            landscape: autorisation.landscape,
            filigrane: autorisation.watermark,
            zones: autorisation.maskedAreas,
          });
          setPret(true);
        };
        image.onerror = () => {
          if (!annule) setErreur("Le document n'a pas pu être affiché.");
        };
        image.src = autorisation.url;
      })
      .catch((e: unknown) => {
        if (!annule) setErreur(apiErrorMessage(e, "Le document n'a pas pu être affiché."));
      });

    return () => {
      annule = true;
      if (objet) objet.src = "";
    };
  }, [certification.id, variant, demander]);

  return (
    <div className={`cert-protege${className ? ` ${className}` : ""}`}>
      <canvas
        ref={canvasRef}
        className="cert-protege-canvas"
        role="img"
        aria-label={`${certification.alt} — document filigrané, signatures et numéros masqués, reproduction interdite`}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      />
      {/* Calque transparent : un clic droit ou un appui long vise ce calque, jamais l'image. */}
      <span className="cert-protege-voile" aria-hidden="true" />
      {!pret && !erreur && <span className="cert-protege-etat">Chargement du document…</span>}
      {erreur && (
        <span className="cert-protege-etat cert-protege-erreur" role="alert">
          {erreur}
        </span>
      )}
    </div>
  );
}
