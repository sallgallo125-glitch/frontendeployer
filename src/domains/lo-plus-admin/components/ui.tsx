import { useEffect, useRef, type ReactNode } from "react";

import { apiErrorMessage } from "@/lib/api-client";

import { LMIH_ICONS } from "../icons";

/**
 * Briques d'interface du prototype LMIH (svg, pill, kpi, viewHead, modales…),
 * reprises à l'identique. Les classes viennent de lmih.css.
 */

/** Icône du prototype : tracés statiques (jamais de contenu utilisateur). */
export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      style={{
        stroke: "currentColor",
        fill: "none",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      }}
      dangerouslySetInnerHTML={{ __html: LMIH_ICONS[name] ?? "" }}
    />
  );
}

export type Tone = "good" | "warning" | "critical" | "info" | "neutral" | string;

export function Pill({
  tone = "neutral",
  children,
  title,
}: {
  tone?: Tone;
  children: ReactNode;
  title?: string;
}) {
  return (
    <span className={`pill pill-${tone}`} title={title}>
      <span className="pill-dot" style={{ background: "currentColor" }} />
      {children}
    </span>
  );
}

export function TierPill({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="pill"
      style={{
        background: `color-mix(in srgb, ${color} 16%, transparent)`,
        color,
        fontWeight: 800,
      }}
    >
      <span className="pill-dot" style={{ background: "currentColor" }} />
      {name}
    </span>
  );
}

export function ViewHead({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="view-head">
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      <div className="view-actions">{actions}</div>
    </div>
  );
}

const TONE_COLORS: Record<string, string> = {
  bad: "var(--critical)",
  warn: "var(--warning)",
  good: "var(--good)",
};

export function Kpi({
  label,
  value,
  foot,
  icon,
  tone = "",
  onClick,
}: {
  label: string;
  value: ReactNode;
  foot?: ReactNode;
  icon: string;
  tone?: "bad" | "warn" | "good" | "";
  onClick?: () => void;
}) {
  const color = TONE_COLORS[tone] ?? "var(--accent)";
  const content = (
    <>
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span
          className="kpi-icon"
          style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}
        >
          <Icon name={icon} size={15} />
        </span>
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-foot">{foot}</div>
    </>
  );
  return onClick ? (
    <button type="button" className="kpi lmih-kpi-btn" onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className="kpi">{content}</div>
  );
}

export function Banner({
  tone,
  icon,
  title,
  children,
}: {
  tone: "info" | "warning" | "critical" | "good";
  icon?: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  const fallback = tone === "good" ? "check" : tone === "info" ? "info" : "alert";
  return (
    <div className={`banner banner-${tone}`}>
      <Icon name={icon ?? fallback} size={17} />
      <div>
        <b>{title}</b>
        {children && <p>{children}</p>}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="list-note" style={{ padding: 28 }}>
      <Icon name="info" size={18} />
      <div style={{ marginTop: 6, fontWeight: 700, color: "var(--text-2)" }}>{title}</div>
      {sub && <div>{sub}</div>}
      {children && <div style={{ marginTop: 10 }}>{children}</div>}
    </div>
  );
}

export function Loading({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="card lmih-loading" aria-busy="true" aria-live="polite">
      <span className="spin" /> {label}
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="banner banner-critical" role="alert">
      <Icon name="alert" size={17} />
      <div>
        <b>{apiErrorMessage(error, "Ces informations n'ont pas pu être chargées.")}</b>
        {onRetry && (
          <p>
            <button type="button" className="btn btn-sm" onClick={onRetry}>
              Réessayer
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

/** Bouton soumis à un droit : grisé avec la raison du refus en infobulle. */
export function RightButton({
  allowed,
  why,
  className = "btn",
  icon,
  children,
  onClick,
  disabled,
}: {
  allowed: boolean;
  why?: string | null;
  className?: string;
  icon?: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={className}
      disabled={!allowed || disabled}
      title={!allowed ? (why ?? undefined) : undefined}
      onClick={onClick}
    >
      {icon && <Icon name={icon} size={14} />} {children}
    </button>
  );
}

/* ---------- Modales et tiroir (overlay du prototype) ---------- */

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
}

export function Modal({
  title,
  sub,
  onClose,
  children,
  footer,
  width = "min(560px,94vw)",
}: {
  title: ReactNode;
  sub?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useEscape(onClose);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus();
  }, []);
  return (
    <div
      className="overlay center show"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        style={{ width }}
        ref={box}
      >
        <div className="panel-head">
          <div>
            <h3>{title}</h3>
            {sub && <div className="sub">{sub}</div>}
          </div>
          <button type="button" className="x-btn" aria-label="Fermer" onClick={onClose}>
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="panel-body">{children}</div>
        {footer && <div className="panel-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({
  title,
  sub,
  onClose,
  children,
  footer,
  width = "min(560px,100%)",
}: {
  title: ReactNode;
  sub?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useEscape(onClose);
  return (
    <div
      className="overlay show"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        style={{ width }}
      >
        <div className="panel-head">
          <div>
            <h3>{title}</h3>
            {sub && <div className="sub">{sub}</div>}
          </div>
          <button type="button" className="x-btn" aria-label="Fermer" onClick={onClose}>
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="panel-body">{children}</div>
        {footer && <div className="panel-foot">{footer}</div>}
      </div>
    </div>
  );
}

/** Champ de formulaire du prototype (.field) avec message d'erreur. */
export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && (
        <span className="hint" style={{ color: "var(--critical)" }} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
