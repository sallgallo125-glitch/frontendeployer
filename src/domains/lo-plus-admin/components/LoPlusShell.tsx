import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import { useAdminSession } from "@/domains/admin/hooks";
import { useAuth } from "@/domains/auth";
import { apiErrorMessage } from "@/lib/api-client";

import {
  useLoPlusProfile,
  useSwitchProfile,
  useLoPlusVirtualTime,
  useAdvanceVirtualTime,
  useResetVirtualTime,
} from "../hooks";
import type { LoPlusProfile } from "../schemas";
import { StaffContext, useToast, type StaffContextValue } from "./contexts";
import { ToastProvider } from "./toast";
import { Icon, Modal } from "./ui";

import "../lmih.css";
import "../lmih-site.css";

/* ---------- Menu (groupes du prototype) ---------- */

type NavTo =
  | "/admin/lo-plus"
  | "/admin/lo-plus/mobile"
  | "/admin/lo-plus/caisse"
  | "/admin/lo-plus/clients"
  | "/admin/lo-plus/paiements"
  | "/admin/lo-plus/livraisons"
  | "/admin/lo-plus/litiges"
  | "/admin/lo-plus/catalogue"
  | "/admin/lo-plus/cartes-cadeaux"
  | "/admin/lo-plus/parrainage"
  | "/admin/lo-plus/badges"
  | "/admin/lo-plus/regles"
  | "/admin/lo-plus/rapports"
  | "/admin/lo-plus/audit"
  | "/admin/lo-plus/configuration";

const NAV: {
  group: string;
  items: { to: NavTo; label: string; icon: string; badge?: "clients" | "litiges" | "cadeaux" }[];
}[] = [
  {
    group: "Vue d'ensemble",
    items: [
      { to: "/admin/lo-plus", label: "Tableau de bord", icon: "grid" },
      { to: "/admin/lo-plus/mobile", label: "Simulation mobile", icon: "smartphone" },
    ],
  },
  {
    group: "Opérations et ventes",
    items: [
      { to: "/admin/lo-plus/caisse", label: "Caisse et points", icon: "cart" },
      { to: "/admin/lo-plus/clients", label: "Clients et cartes", icon: "users", badge: "clients" },
      { to: "/admin/lo-plus/paiements", label: "Paiements en ligne", icon: "wallet" },
      { to: "/admin/lo-plus/livraisons", label: "Livraisons à confirmer", icon: "truck" },
      {
        to: "/admin/lo-plus/litiges",
        label: "Litiges et blocages",
        icon: "gavel",
        badge: "litiges",
      },
    ],
  },
  {
    group: "Récompenses",
    items: [
      { to: "/admin/lo-plus/catalogue", label: "Catalogue d'échange", icon: "swap" },
      {
        to: "/admin/lo-plus/cartes-cadeaux",
        label: "Cartes cadeaux",
        icon: "gift",
        badge: "cadeaux",
      },
      { to: "/admin/lo-plus/parrainage", label: "Parrainage", icon: "heart" },
      { to: "/admin/lo-plus/badges", label: "Badges et défis", icon: "trophy" },
    ],
  },
  {
    group: "Règles du programme",
    items: [{ to: "/admin/lo-plus/regles", label: "Paliers et règles", icon: "crown" }],
  },
  {
    group: "Pilotage & Sécurité",
    items: [
      { to: "/admin/lo-plus/rapports", label: "Rapports et passif", icon: "trend" },
      { to: "/admin/lo-plus/audit", label: "Journal d'audit chaîné", icon: "shield" },
      { to: "/admin/lo-plus/configuration", label: "Configuration", icon: "cols" },
    ],
  },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.slice(0, 1))
    .join("")
    .slice(0, 2)
    .toUpperCase();

function ProfileSwitcher({ profile, onClose }: { profile: LoPlusProfile; onClose: () => void }) {
  const change = useSwitchProfile();
  const toast = useToast();
  return (
    <Modal
      title="Changer d'utilisateur (démo)"
      sub="Chaque rôle a des droits différents. L'administrateur système gère la plateforme mais ne peut ni ajuster des points ni convertir. Le comptable consulte et exporte."
      onClose={onClose}
      footer={
        <button type="button" className="btn" onClick={onClose}>
          Annuler
        </button>
      }
    >
      <div className="flex" style={{ flexDirection: "column", gap: 6 }}>
        {profile.profiles.map((member) => {
          const current = member.id === profile.current.id;
          const acts = profile.matrix.find((m) => m.id === member.id)?.acts.length ?? 0;
          return (
            <button
              key={member.id}
              type="button"
              className={`chk lmih-chk-btn${current ? " ok" : ""}`}
              disabled={change.isPending}
              onClick={() =>
                change.mutate(member.id, {
                  onSuccess: () => {
                    toast(`Vous agissez comme ${member.name}`);
                    onClose();
                  },
                  onError: (error) =>
                    toast(apiErrorMessage(error, "Changement impossible."), "bad"),
                })
              }
            >
              <span className="ic">
                <Icon name={current ? "check" : "user"} size={13} />
              </span>
              <div>
                {member.name} <span className="muted">· {member.role}</span>
                <small>{acts} action(s) autorisée(s)</small>
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

function TimeTravelModal({ onClose }: { onClose: () => void }) {
  const virtualTime = useLoPlusVirtualTime();
  const advanceMutation = useAdvanceVirtualTime();
  const resetMutation = useResetVirtualTime();
  const toast = useToast();

  const handleAdvance = (hours: number) => {
    advanceMutation.mutate(hours, {
      onSuccess: (res) => {
        toast(res.message, "good");
        onClose();
      },
      onError: () => toast("Impossible d'avancer le temps", "bad"),
    });
  };

  const handleReset = () => {
    resetMutation.mutate(undefined, {
      onSuccess: () => {
        toast("Horloge réinitialisée", "good");
        onClose();
      },
    });
  };

  const timeData = virtualTime.data;

  return (
    <Modal
      title="Horloge de simulation (Time Travel)"
      sub="Avancez artificiellement le temps pour tester le déclenchement des crédits de points différés (livraisons), les expirations et les anniversaires."
      onClose={onClose}
      footer={
        <button type="button" className="btn" onClick={onClose}>
          Fermer
        </button>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="card" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
          <div className="card-body" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 11, color: "var(--text-3)" }}>Date et heure virtuelles actives :</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: "var(--accent)", marginTop: 2 }}>
                {timeData ? timeData.display : "25 Sept 2026, 13:00"}
              </div>
            </div>
            {timeData && timeData.offsetHours > 0 && (
              <span className="pill pill-warning" style={{ fontSize: 11 }}>
                +{timeData.offsetHours} h d'avance
              </span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <button
            type="button"
            className="chk lmih-chk-btn"
            disabled={advanceMutation.isPending}
            onClick={() => handleAdvance(24)}
          >
            <span className="ic">
              <Icon name="fastfwd" size={14} />
            </span>
            <div>
              <b>Avancer de +24 heures</b>
              <small>Déclenche immédiatement le crédit différé des livraisons confirmées hier</small>
            </div>
          </button>

          <button
            type="button"
            className="chk lmih-chk-btn"
            disabled={advanceMutation.isPending}
            onClick={() => handleAdvance(72)}
          >
            <span className="ic">
              <Icon name="fastfwd" size={14} />
            </span>
            <div>
              <b>Avancer de +3 jours (+72 h)</b>
              <small>Simule un week-end complet et l'échéance des blocages temporaires</small>
            </div>
          </button>

          <button
            type="button"
            className="chk lmih-chk-btn"
            disabled={advanceMutation.isPending}
            onClick={() => handleAdvance(720)}
          >
            <span className="ic">
              <Icon name="cal" size={14} />
            </span>
            <div>
              <b>Avancer de +1 mois (+720 h)</b>
              <small>Simule le cycle mensuel et l'expiration des points de plus de 12 mois</small>
            </div>
          </button>
        </div>

        {timeData && timeData.offsetHours > 0 && (
          <button
            type="button"
            className="btn btn-sm"
            style={{ width: "100%", justifyContent: "center" }}
            onClick={handleReset}
          >
            <Icon name="refresh" size={13} /> Revenir à l'heure normale
          </button>
        )}
      </div>
    </Modal>
  );
}

function Frame({
  children,
  theme,
  onToggleTheme,
}: {
  children: ReactNode;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const profile = useLoPlusProfile();
  const virtualTime = useLoPlusVirtualTime();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  const isActive = (to: NavTo) =>
    to === "/admin/lo-plus" ? pathname === to || pathname === `${to}/` : pathname.startsWith(to);

  const data = profile.data;
  const context: StaffContextValue | null = data
    ? {
        profile: data,
        can: (action) => data.rights.includes(action),
        why: (action) =>
          `Votre rôle (${data.current.role}) ne permet pas de ${data.actionLabels[action] ?? action}.`,
      }
    : null;

  return (
    <>
      <div className="app">
        <aside className={`sidebar${menuOpen ? " open" : ""}`} aria-label="Menu du back-office LO+">
          <div className="brand">
            <div className="brand-mark">LO+</div>
            <div className="brand-text">
              <h1>Fidélité LO+</h1>
              <span>LMIH · Cartes fidélité et cadeaux</span>
            </div>
          </div>
          <nav>
            {NAV.map((group) => (
              <div key={group.group} className="nav-group">
                <div className="nav-group-label">{group.group}</div>
                {group.items.map((item) => {
                  const count = item.badge && data ? data.badges[item.badge] : null;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`nav-item${isActive(item.to) ? " active" : ""}`}
                      activeProps={{}}
                      aria-current={isActive(item.to) ? "page" : undefined}
                    >
                      <Icon name={item.icon} size={17} />
                      {item.label}
                      {count !== null && count !== undefined && (
                        <span className="nav-badge">{count}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          <div className="sidebar-foot">
            <Link to="/admin" className="nav-item" activeProps={{}}>
              <Icon name="home" size={17} /> Administration du site
            </Link>
          </div>
        </aside>
        <div className="main">
          <header className="topbar">
            <button
              type="button"
              className="burger"
              aria-label="Ouvrir le menu"
              onClick={() => setMenuOpen(true)}
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                aria-hidden="true"
                style={{ stroke: "currentColor", fill: "none", strokeWidth: 2 }}
              >
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            </button>
            <div className="lmih-topbar-title">Back-office LO+</div>
            <div className="topbar-actions" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {/* Horloge Time Travel */}
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setTimeOpen(true)}
                title="Horloge de simulation (Time Travel) — Avancer le temps pour tester les livraisons et expirations"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "4px 8px",
                  background: virtualTime.data?.offsetHours ? "var(--warning-soft)" : undefined,
                  borderColor: virtualTime.data?.offsetHours ? "var(--warning)" : undefined,
                }}
              >
                <Icon name="clock" size={14} />
                <span style={{ fontSize: 11.5 }}>
                  {virtualTime.data?.offsetHours ? `+${virtualTime.data.offsetHours} h démo` : "Horloge démo"}
                </span>
              </button>

              {/* Bascule Dark / Light Mode */}
              <button
                type="button"
                className="btn btn-sm lmih-theme-btn"
                onClick={onToggleTheme}
                title={theme === "dark" ? "Passer au mode clair" : "Passer au mode sombre"}
                aria-label={theme === "dark" ? "Passer au mode clair" : "Passer au mode sombre"}
              >
                <Icon name={theme === "dark" ? "sun" : "moon"} size={14} />
                <span className="lmih-theme-text">{theme === "dark" ? "Clair" : "Sombre"}</span>
              </button>

              {data && (
                <>
                  <span
                    className="pill pill-neutral"
                    id="role-pill"
                    title="Cliquer sur l'avatar pour changer de rôle"
                  >
                    {data.current.name} · {data.current.role}
                  </span>
                  <button
                    type="button"
                    className="avatar lmih-avatar-btn"
                    title="Changer d'utilisateur (démo)"
                    aria-label={`Profil actif : ${data.current.name}, ${data.current.role}. Changer d'utilisateur`}
                    onClick={() => setSwitching(true)}
                  >
                    {initials(data.current.name)}
                  </button>
                </>
              )}
            </div>
          </header>
          <main className="content">
            <div className="view">
              {profile.isPending && (
                <div className="card lmih-loading">
                  <span className="spin" /> Chargement du profil…
                </div>
              )}
              {profile.isError && (
                <div className="banner banner-critical" role="alert">
                  <Icon name="alert" size={17} />
                  <div>
                    <b>{apiErrorMessage(profile.error, "Accès au back-office refusé.")}</b>
                  </div>
                </div>
              )}
              {context && <StaffContext.Provider value={context}>{children}</StaffContext.Provider>}
            </div>
          </main>
        </div>
      </div>
      {/* Hors de la grille, comme dans le prototype : sinon il occupe une colonne. */}
      <div
        className={`scrim${menuOpen ? " show" : ""}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      {switching && data && <ProfileSwitcher profile={data} onClose={() => setSwitching(false)} />}
      {timeOpen && <TimeTravelModal onClose={() => setTimeOpen(false)} />}
    </>
  );
}

/**
 * Back-office LO+ : habillage complet du prototype LMIH (barre latérale,
 * barre du haut, sélecteur de profil, thème clair/sombre, horloge de simulation).
 */
export function LoPlusShell({ children }: { children: ReactNode }) {
  const { isAuthenticated, isReady } = useAuth();
  const navigate = useNavigate();
  const session = useAdminSession();
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("lo_theme") as "light" | "dark") || "light";
    }
    return "light";
  });

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("lo_theme", next);
    }
  };

  useEffect(() => {
    if (typeof document !== "undefined") {
      if (theme === "dark") {
        document.documentElement.classList.add("dark");
        document.documentElement.setAttribute("data-theme", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        document.documentElement.setAttribute("data-theme", "light");
      }
    }
  }, [theme]);

  useEffect(() => {
    if (isReady && !isAuthenticated)
      void navigate({ to: "/auth", search: { redirect: "/admin/lo-plus" }, replace: true });
  }, [isAuthenticated, isReady, navigate]);

  return (
    <div className={`lmih ${theme === "dark" ? "dark" : ""}`} data-theme={theme}>
      <ToastProvider>
        {!isAuthenticated || session.isPending ? (
          <div className="lmih-gate">
            <span className="spin" /> Vérification de votre accès…
          </div>
        ) : session.isError ? (
          <div className="lmih-gate">
            <div className="banner banner-critical" role="alert">
              <Icon name="alert" size={17} />
              <div>
                <b>{apiErrorMessage(session.error, "Accès au back-office refusé.")}</b>
                <p>
                  <Link to="/auth" search={{ redirect: "/admin/lo-plus" }}>
                    Se connecter avec un compte administrateur
                  </Link>
                </p>
              </div>
            </div>
          </div>
        ) : (
          <Frame theme={theme} onToggleTheme={toggleTheme}>
            {children}
          </Frame>
        )}
      </ToastProvider>
    </div>
  );
}
