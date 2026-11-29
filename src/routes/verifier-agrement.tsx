import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { CertificationVerifyPage } from "@/domains/certification";

const TITRE = "Vérifier un agrément LO Multimédia | authenticité d'un certificat";
const DESCRIPTION =
  "Un certificat vous a été présenté au nom de LO Multimédia ? Saisissez son numéro pour vérifier à qui il a été délivré, sa marque et sa date de validité.";

export const Route = createFileRoute("/verifier-agrement")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: CertificationVerifyRoutePage,
});

function CertificationVerifyRoutePage() {
  return (
    <SiteChrome>
      <CertificationVerifyPage />
    </SiteChrome>
  );
}
