import { ACCOUNT_SECTIONS, isAccountSection, type AccountSectionId } from "../sections";
import { LoIcon } from "@/components/ui/lo-icon";

interface Props {
  active: AccountSectionId;
  onSelect: (section: AccountSectionId) => void;
  onLogout: () => void;
  logoutPending: boolean;
}

export function AccountNav({ active, onSelect, onLogout, logoutPending }: Props) {
  return (
    <>
      {/* Mobile : le même état métier, une présentation compacte */}
      <div className="compte-menu-mobile">
        <label htmlFor="compte-section" className="sr-only-lo">
          Section de l'espace client
        </label>
        <select
          id="compte-section"
          value={active}
          onChange={(event) => {
            if (isAccountSection(event.target.value)) onSelect(event.target.value);
          }}
        >
          {/* Une <option> ne contient que du texte : l'emoji, jamais l'icône SVG. */}
          {ACCOUNT_SECTIONS.map((section) => (
            <option key={section.id} value={section.id}>
              {section.icone} {section.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn-lo secondaire"
          style={{ marginTop: 10 }}
          onClick={onLogout}
          disabled={logoutPending}
        >
          {logoutPending ? "Déconnexion…" : "Se déconnecter"}
        </button>
      </div>

      {/* Desktop : menu latéral discret */}
      <nav className="compte-menu" aria-label="Sections de l'espace client">
        <h2>Mon compte</h2>
        {ACCOUNT_SECTIONS.map((section) => (
          <button
            key={section.id}
            type="button"
            className={section.id === active ? "actif" : undefined}
            aria-current={section.id === active ? "page" : undefined}
            onClick={() => onSelect(section.id)}
          >
            <LoIcon name={section.icone} size={18} aria-hidden="true" />
            {section.label}
          </button>
        ))}
        <div className="separateur" />
        <button type="button" className="sortie" onClick={onLogout} disabled={logoutPending}>
          <LoIcon name="⎋" size={18} aria-hidden="true" />
          {logoutPending ? "Déconnexion…" : "Se déconnecter"}
        </button>
      </nav>
    </>
  );
}
