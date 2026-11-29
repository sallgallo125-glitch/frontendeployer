import { useState } from "react";
import { isImageSource } from "@/lib/categoryImages";

interface ImageProduitCatalogueProps {
  imagePrincipaleUrl: string;
  imageSecondaireUrl?: string | undefined;
  alt: string;
}

export function ImageProduitCatalogue({
  imagePrincipaleUrl,
  imageSecondaireUrl,
  alt,
}: ImageProduitCatalogueProps) {
  const [imagePrincipaleEnErreur, setImagePrincipaleEnErreur] = useState<string | null>(null);
  const [imageSecondaireEnErreur, setImageSecondaireEnErreur] = useState<string | null>(null);
  const principaleDisponible =
    isImageSource(imagePrincipaleUrl) && imagePrincipaleEnErreur !== imagePrincipaleUrl;
  const secondaireDisponible =
    principaleDisponible &&
    imageSecondaireUrl !== undefined &&
    isImageSource(imageSecondaireUrl) &&
    imageSecondaireEnErreur !== imageSecondaireUrl;

  if (!principaleDisponible) {
    return (
      <div className="catalogue-placeholder" role="img" aria-label={`Visuel indisponible : ${alt}`}>
        <svg viewBox="0 0 180 100" aria-hidden="true">
          <rect x="14" y="12" width="152" height="66" rx="14" fill="#123456" />
          <path d="M30 68V32h9l11 16 11-16h9v36h-10V48L50 62 40 48v20z" fill="#fff" />
          <path
            d="M79 32h10v36H79zM97 32h29c11 0 18 7 18 18s-7 18-18 18H97zm10 9v18h17c6 0 10-3 10-9s-4-9-10-9z"
            fill="#fff"
          />
          <path d="M147 12h19v19h-19z" fill="#e54646" />
        </svg>
        <span>LO MULTIMEDIA</span>
      </div>
    );
  }

  return (
    <span className="catalogue-image-stack">
      <img
        className="catalogue-image-principale"
        src={imagePrincipaleUrl}
        alt={alt}
        loading="lazy"
        onError={() => setImagePrincipaleEnErreur(imagePrincipaleUrl)}
      />
      {secondaireDisponible && (
        <img
          className="catalogue-image-secondaire"
          src={imageSecondaireUrl}
          alt=""
          aria-hidden="true"
          loading="lazy"
          onError={() => setImageSecondaireEnErreur(imageSecondaireUrl)}
        />
      )}
    </span>
  );
}
