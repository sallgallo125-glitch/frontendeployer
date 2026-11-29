import type { RefObject } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CaretLeft, CaretRight, Play, X } from "@phosphor-icons/react";
import type { MediaGalerie } from "./GalerieProduit";

interface VisionneuseProduitProps {
  medias: MediaGalerie[];
  nom: string;
  index: number;
  ouverte: boolean;
  onFermer: () => void;
  /** Index demandé (avant ou après les bornes : la galerie le ramène dans la liste). */
  onChanger: (index: number) => void;
  /** Élément qui reprend le focus à la fermeture (sans `Dialog.Trigger`, Radix ne sait pas lequel). */
  elementRetour?: RefObject<HTMLElement | null>;
}

/**
 * Visionneuse plein écran de la galerie : image entière, flèches, miniatures,
 * flèches du clavier et Échap (fermeture gérée par Radix Dialog).
 */
export function VisionneuseProduit({ medias, nom, index, ouverte, onFermer, onChanger, elementRetour }: VisionneuseProduitProps) {
  const media = medias[index];
  const poster = medias.find((item) => item.type !== "video")?.url;

  return (
    <Dialog.Root open={ouverte} onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <Dialog.Portal>
        <Dialog.Overlay className="pd-visio-fond" />
        <Dialog.Content
          className="pd-visio"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (!elementRetour?.current) return;
            event.preventDefault();
            elementRetour.current.focus();
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") onChanger(index + 1);
            if (event.key === "ArrowLeft") onChanger(index - 1);
          }}
        >
          <div className="pd-visio-tete">
            <Dialog.Title className="pd-visio-titre">{nom}</Dialog.Title>
            <span className="pd-visio-compteur">
              {index + 1} / {medias.length}
            </span>
            <Dialog.Close className="pd-visio-fermer" aria-label="Fermer la visionneuse">
              <X size={22} aria-hidden="true" />
            </Dialog.Close>
          </div>

          <div className="pd-visio-scene">
            {medias.length > 1 && (
              <button type="button" className="pd-visio-fleche" onClick={() => onChanger(index - 1)} aria-label="Image précédente">
                <CaretLeft size={26} aria-hidden="true" />
              </button>
            )}
            {media?.type === "video" ? (
              <video key={media.url} src={media.url} poster={media.posterUrl ?? poster} title={media.title} controls playsInline autoPlay />
            ) : (
              <img key={media?.url} src={media?.url} alt={`${nom} — vue ${index + 1}`} />
            )}
            {medias.length > 1 && (
              <button type="button" className="pd-visio-fleche" onClick={() => onChanger(index + 1)} aria-label="Image suivante">
                <CaretRight size={26} aria-hidden="true" />
              </button>
            )}
          </div>

          {medias.length > 1 && (
            <div className="pd-visio-miniatures">
              {medias.map((item, position) => (
                <button
                  key={`${item.url}-${position}`}
                  type="button"
                  className={`pd-miniature${position === index ? " on" : ""}${item.type === "video" ? " video" : ""}`}
                  onClick={() => onChanger(position)}
                  aria-label={item.type === "video" ? "Voir la vidéo" : `Voir l'image ${position + 1}`}
                  aria-pressed={position === index}
                >
                  <img src={item.type === "video" ? (item.posterUrl ?? poster) : item.url} alt="" loading="lazy" />
                  {item.type === "video" && <Play className="pd-miniature-play" size={20} weight="fill" aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
