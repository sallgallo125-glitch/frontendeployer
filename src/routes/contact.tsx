import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { ContactPage } from "@/domains/content/pages/ContactPage";

const TITRE = "Contact — showrooms et SAV à Dakar | LO Multimédia";
const DESCRIPTION =
  "Contactez LO Multimédia : showrooms Médina et Sandaga, WhatsApp, e-mail et formulaire pour devis, SAV ou partenariat revendeur.";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: ContactRoutePage,
});

function ContactRoutePage() {
  return (
    <SiteChrome>
      <ContactPage />
    </SiteChrome>
  );
}
