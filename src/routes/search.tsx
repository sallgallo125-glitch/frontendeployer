import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

// Ancienne page de résultats : la recherche se fait maintenant dans la boutique
// (mêmes filtres, mêmes cartes). Les anciens liens `/search?q=…` y sont redirigés ;
// une valeur illisible est ignorée champ par champ, jamais une page d'erreur.
const texte = () =>
  z
    .preprocess((valeur) => (typeof valeur === "number" || typeof valeur === "boolean" ? String(valeur) : valeur), z.string().optional())
    .catch(undefined);
const searchRouteSchema = z.object({
  q: texte(),
  category: texte(),
  brand: texte(),
  maxPrice: z.coerce.number().int().positive().optional().catch(undefined),
  availability: texte(),
  // « Mieux notés » n'existe plus (le contrat ERP ne trie pas par note) : ?sort=rating est ignoré.
  sort: z.enum(["price_asc", "price_desc", "newest"]).optional().catch(undefined),
});

export const Route = createFileRoute("/search")({
  validateSearch: (search) => searchRouteSchema.parse(search),
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/shop",
      replace: true,
      search: {
        q: search.q || undefined,
        category: search.category || undefined,
        brand: search.brand || undefined,
        maxPrice: search.maxPrice,
        inStock: search.availability === "IN_STOCK" ? true : undefined,
        sort: search.sort,
      },
    });
  },
});
