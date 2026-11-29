import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { LegalPage } from "@/domains/content/pages/LegalPage";
import { LEGAL_LINKS } from "@/domains/content/types";

export const Route = createFileRoute("/legal/$slug")({
  head: ({ params }) => {
    const lien = LEGAL_LINKS.find((item) => item.slug === params.slug);
    const titre = `${lien?.label ?? "Informations légales"} | LO Multimédia Dakar`;
    const description =
      "Informations légales et conformité de LO Multimédia SARL : confidentialité, cookies, retours, livraison, garantie et conditions de vente.";
    return {
      meta: [
        { title: titre },
        { name: "description", content: description },
        { property: "og:title", content: titre },
        { property: "og:description", content: description },
      ],
    };
  },
  component: PageLegale,
});

function PageLegale() {
  const { slug } = Route.useParams();
  return (
    <SiteChrome>
      <LegalPage slug={slug} />
    </SiteChrome>
  );
}
