import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { BlogPage } from "@/domains/content/pages/BlogPage";

const TITRE = "Blog tech — guides et actualités | LO Multimédia Dakar";
const DESCRIPTION =
  "Guides d'achat, tests et actualités high-tech au Sénégal : PC portables, smartphones, réseau et solutions pro par LO Multimédia.";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: TITRE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITRE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: BlogIndexPage,
});

function BlogIndexPage() {
  return (
    <SiteChrome>
      <BlogPage />
    </SiteChrome>
  );
}
