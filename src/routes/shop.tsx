import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Header } from "@/components/layout/Header";
import { Boutique, rechercheBoutiqueSchema } from "@/domains/catalog/components/boutique/Boutique";

export const Route = createFileRoute("/shop")({
  component: ShopPage,
  validateSearch: (search) => rechercheBoutiqueSchema.parse(search),
});

function ShopPage() {
  const navigate = useNavigate();
  const recherche = Route.useSearch();

  return (
    <>
      <Header />

      <main className="page on">
        <Boutique
          recherche={recherche}
          naviguer={(maj) => void navigate({ to: "/shop", replace: true, search: maj })}
          filAriane={(etapes) => (
            <>
              <Link to="/">Accueil</Link> &gt; <Link to="/shop">Boutique</Link>
              {etapes.map((etape) => (
                <span key={etape.slug}>
                  {" "}&gt;{" "}
                  <Link to="/shop" search={{ category: etape.slug }}>{etape.nom}</Link>
                </span>
              ))}
            </>
          )}
          entete={(titre) => (
            <div className="boutique-tete">
              <h1>{titre}</h1>
            </div>
          )}
        />
      </main>
    </>
  );
}
