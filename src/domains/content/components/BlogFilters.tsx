/** Filtres de catégories du blog. Compacts et défilables horizontalement sur mobile. */
export function BlogFilters({
  categories,
  active,
  onChange,
}: {
  categories: string[];
  active?: string | undefined;
  onChange: (category?: string) => void;
}) {
  return (
    <div className="filtres-lo" role="group" aria-label="Filtrer les articles par catégorie">
      <button
        type="button"
        className={active ? undefined : "on"}
        aria-pressed={!active}
        onClick={() => onChange(undefined)}
      >
        Tous
      </button>
      {categories.map((category) => (
        <button
          key={category}
          type="button"
          className={active === category ? "on" : undefined}
          aria-pressed={active === category}
          onClick={() => onChange(category)}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
