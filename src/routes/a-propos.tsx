import { createFileRoute } from "@tanstack/react-router";

import { SiteChrome } from "@/components/layout/SiteChrome";
import { AboutPage } from "@/domains/content/pages/AboutPage";

const TITRE = "À propos — LO Multimédia SARL, Dakar depuis 2011";
const DESCRIPTION =
  "LO Multimédia SARL : deux showrooms à Dakar, un atelier SAV agréé et une équipe spécialisée en informatique, multimédia et réseaux au Sénégal.";

export const Route = createFileRoute("/a-propos")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: AboutRoutePage,
});

function AboutRoutePage() {
  return (
    <SiteChrome>
      <AboutPage />
    </SiteChrome>
  );
}
