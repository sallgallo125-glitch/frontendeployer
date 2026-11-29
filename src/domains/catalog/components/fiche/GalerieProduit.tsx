import { useEffect, useRef, useState } from "react";
import { CaretLeft, CaretRight, ImageSquare, MagnifyingGlassPlus, Play } from "@phosphor-icons/react";
import type { ProductMedia } from "@/types/catalog";
import { VisionneuseProduit } from "./VisionneuseProduit";

export type MediaGalerie = Pick<ProductMedia, "type" | "url" | "posterUrl" | "title" | "durationSeconds">;

/** Photos montrées en colonne ; au-delà, la dernière devient « +N » et ouvre la visionneuse. */
const PHOTOS_VISIBLES = 5;

/** Durée d'une vidéo au format « 2:48 ». */
export const dureeVideo = (secondes: number) => `${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, "0")}`;

interface GalerieProduitProps {
  medias: MediaGalerie[];
  nom: string;
  /** Étiquette posée sur la photo (Promo, Nouveau), seulement si la donnée l'indique. */
  etiquette?: string | undefined;
}

/**
 * Galerie de la fiche produit : miniatures en colonne à gauche, image entière
 * (jamais coupée) avec flèches, défilement au doigt sur mobile, agrandissement dans
 * une visionneuse plein écran.
 */
export function GalerieProduit({ medias, nom, etiquette }: GalerieProduitProps) {
  const [actif, setActif] = useState(0);
  const [visionneuse, setVisionneuse] = useState(false);
  const piste = useRef<HTMLDivElement>(null);
  // Bouton qui a ouvert la visionneuse : il reprend le focus à sa fermeture.
  const declencheur = useRef<HTMLElement | null>(null);
  const index = Math.min(actif, medias.length - 1);
  const poster = medias.find((item) => item.type !== "video")?.url;
  const premiereUrl = medias[0]?.url;

  // Autre produit : retour à la première image.
  useEffect(() => {
    setActif(0);
    piste.current?.scrollTo({ left: 0 });
  }, [premiereUrl]);

  // Produit sans photo : un cadre neutre, jamais l'image d'un autre produit.
  if (medias.length === 0) {
    return (
      <div className="pd-carte pd-galerie">
        <div className="pd-galerie-vide" role="img" aria-label={`${nom} : photo bientôt disponible`}>
          <ImageSquare size={56} aria-hidden="true" />
          <span>Photo bientôt disponible</span>
        </div>
      </div>
    );
  }

  // Un clic (miniature, flèche, visionneuse) fait défiler la piste ;
  // le défilement (doigt sur mobile) met à jour l'image active.
  const allerA = (cible: number) => {
    const position = (cible + medias.length) % medias.length;
    setActif(position);
    const element = piste.current;
    if (element) element.scrollTo({ left: position * element.clientWidth, behavior: "smooth" });
  };
  const surDefilement = () => {
    const element = piste.current;
    if (element && element.clientWidth > 0) setActif(Math.round(element.scrollLeft / element.clientWidth));
  };
  const ouvrir = (position: number) => {
    declencheur.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    allerA(position);
    setVisionneuse(true);
  };

  // Colonne de gauche : 5 photos (la 5e en « +N » s'il y en a plus), puis la vidéo en pastille ronde.
  const photos = medias.map((item, position) => ({ item, position })).filter(({ item }) => item.type !== "video");
  const premiereVideo = medias.map((item, position) => ({ item, position })).find(({ item }) => item.type === "video");
  const photosEnTrop = photos.length > PHOTOS_VISIBLES;
  const photosVisibles = photosEnTrop ? photos.slice(0, PHOTOS_VISIBLES - 1) : photos;
  const photoPlus = photosEnTrop ? photos[PHOTOS_VISIBLES - 1] : undefined;
  const photosCachees = photos.length - photosVisibles.length;

  return (
    <div className="pd-carte pd-galerie">
      <div className="pd-galerie-corps">
        {medias.length > 1 && (
          <div className="pd-miniatures" aria-label="Images et vidéo du produit">
            {photosVisibles.map(({ item, position }) => (
              <button
                key={`${item.url}-${position}`}
                type="button"
                className={`pd-miniature${position === index ? " on" : ""}`}
                onClick={() => allerA(position)}
                aria-label={`Voir l'image ${position + 1}`}
                aria-pressed={position === index}
              >
                <img src={item.url} alt="" loading="lazy" />
              </button>
            ))}
            {photoPlus && (
              <button
                type="button"
                className={`pd-miniature plus${index >= photoPlus.position && medias[index]?.type !== "video" ? " on" : ""}`}
                onClick={() => ouvrir(photoPlus.position)}
                aria-label={`Voir les ${photosCachees} autres images`}
              >
                <img src={photoPlus.item.url} alt="" loading="lazy" />
                <span>+{photosCachees}</span>
              </button>
            )}
            {premiereVideo && (
              <button
                type="button"
                className={`pd-pastille-video${medias[index]?.type === "video" ? " on" : ""}`}
                onClick={() => allerA(premiereVideo.position)}
                aria-label={`Voir la vidéo${premiereVideo.item.title ? ` « ${premiereVideo.item.title} »` : " de présentation"}${premiereVideo.item.durationSeconds ? ` (${dureeVideo(premiereVideo.item.durationSeconds)})` : ""}`}
                aria-pressed={medias[index]?.type === "video"}
              >
                <Play size={26} weight="fill" aria-hidden="true" />
                {premiereVideo.item.durationSeconds && <span>{dureeVideo(premiereVideo.item.durationSeconds)}</span>}
              </button>
            )}
          </div>
        )}

        <div className="pd-scene">
          <div ref={piste} className="pd-piste" onScroll={surDefilement}>
            {medias.map((item, position) => (
              <div key={`${item.url}-${position}`} className="pd-diapo" aria-hidden={position !== index}>
                {item.type === "video" ? (
                  <video
                    src={item.url}
                    poster={item.posterUrl ?? poster}
                    title={item.title}
                    controls
                    playsInline
                    preload="metadata"
                    tabIndex={position === index ? 0 : -1}
                  />
                ) : (
                  <button
                    type="button"
                    className="pd-diapo-zoom"
                    onClick={() => ouvrir(position)}
                    tabIndex={position === index ? 0 : -1}
                    aria-label={`Agrandir l'image ${position + 1}`}
                  >
                    <img src={item.url} alt={position === 0 ? nom : `${nom} — vue ${position + 1}`} loading={position === 0 ? "eager" : "lazy"} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {etiquette && <span className="pd-etiquette">{etiquette}</span>}
          <button type="button" className="pd-agrandir" onClick={() => ouvrir(index)} aria-label="Agrandir l'image">
            <MagnifyingGlassPlus size={20} aria-hidden="true" />
          </button>
          {medias.length > 1 && (
            <>
              <button type="button" className="pd-fleche precedente" onClick={() => allerA(index - 1)} aria-label="Image précédente">
                <CaretLeft size={18} aria-hidden="true" />
              </button>
              <button type="button" className="pd-fleche suivante" onClick={() => allerA(index + 1)} aria-label="Image suivante">
                <CaretRight size={18} aria-hidden="true" />
              </button>
              <span className="pd-compteur">
                {index + 1}/{medias.length}
              </span>
            </>
          )}
        </div>
      </div>

      {medias.length > 1 && (
        <div className="pd-points" aria-hidden="true">
          {medias.map((item, position) => (
            <i key={`${item.url}-${position}`} className={position === index ? "on" : ""} />
          ))}
        </div>
      )}

      <VisionneuseProduit
        medias={medias}
        nom={nom}
        index={index}
        ouverte={visionneuse}
        onFermer={() => setVisionneuse(false)}
        onChanger={allerA}
        elementRetour={declencheur}
      />
    </div>
  );
}
