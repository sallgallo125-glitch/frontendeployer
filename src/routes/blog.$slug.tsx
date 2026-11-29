import { createFileRoute } from "@tanstack/react-router";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { BlogArticlePage } from "@/domains/content/pages/BlogArticlePage";

export const Route = createFileRoute("/blog/$slug")({
  head: () => {
    const titre = "Article du blog | LO Multimédia Dakar";
    const description =
      "Guides d'achat, tests produits et actualités high-tech au Sénégal par LO Multimédia.";
    return {
      meta: [
        { title: titre },
        { name: "description", content: description },
        { property: "og:title", content: titre },
        { property: "og:description", content: description },
      ],
    };
  },
  component: PageArticle,
});

function PageArticle() {
  const { slug } = Route.useParams();
  return (
    <SiteChrome>
      <BlogArticlePage slug={slug} />
    </SiteChrome>
  );
}
