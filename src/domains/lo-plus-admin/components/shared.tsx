import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { apiErrorMessage } from "@/lib/api-client";

import { Icon, Modal, Pill } from "./ui";

/** Lien vers la fiche Client 360°. */
export function ClientLink({ id, name }: { id: string; name: string }) {
  return (
    <Link to="/admin/lo-plus/clients/$id" params={{ id }} className="cli-link">
      {name}
    </Link>
  );
}

export function GiftLink({ id, code }: { id: string; code: string }) {
  return (
    <Link to="/admin/lo-plus/cartes-cadeaux" search={{ id }} className="cli-link">
      {code}
    </Link>
  );
}

export function DisputeLink({ id }: { id: string }) {
  return (
    <Link to="/admin/lo-plus/litiges" search={{ id }} className="cli-link">
      {id}
    </Link>
  );
}

/* ---------- Blocs « À traiter » du tableau de bord (dshSec, dshRow) ---------- */

export function DshSec({
  icon,
  tone,
  title,
  sub,
  count,
  children,
  foot,
}: {
  icon: string;
  tone: "crit" | "warn" | "info";
  title: string;
  sub: string;
  count: number;
  children: ReactNode[];
  foot?: ReactNode;
}) {
  const pillTone = count
    ? tone === "crit"
      ? "critical"
      : tone === "warn"
        ? "warning"
        : "info"
    : "neutral";
  return (
    <div className="dsh-sec">
      <div className="dsh-sec-h">
        <span className={`dsh-ic ${tone}`}>
          <Icon name={icon} size={15} />
        </span>
        <div className="dsh-sec-t">
          <b>{title}</b>
          <small>{sub}</small>
        </div>
        <Pill tone={pillTone}>{count}</Pill>
      </div>
      <div className="dsh-sec-b">
        {children.length ? (
          children
        ) : (
          <div className="dsh-empty">
            <Icon name="check" size={14} /> Rien à traiter
          </div>
        )}
      </div>
      {foot && <div className="dsh-sec-f">{foot}</div>}
    </div>
  );
}

export function DshRow({
  main,
  sub,
  right,
}: {
  main: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="dsh-row">
      <div className="dsh-row-m">
        {main}
        {sub && <div className="dsh-row-s">{sub}</div>}
      </div>
      {right && <div className="dsh-row-r">{right}</div>}
    </div>
  );
}

export function LockedPill({ label, why }: { label: string; why: string | null }) {
  return (
    <span className="pill pill-neutral" title={why ?? undefined}>
      <Icon name="lock" size={11} /> {label}
    </span>
  );
}

/** Boîte de confirmation du prototype (confirmBox). */
export function ConfirmModal({
  title,
  children,
  confirmLabel,
  danger = false,
  pending = false,
  error,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  pending?: boolean;
  error?: unknown;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      width="min(460px,94vw)"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
            disabled={pending}
            onClick={onConfirm}
          >
            {pending ? "En cours…" : confirmLabel}
          </button>
        </>
      }
    >
      <p>{children}</p>
      {error ? <FormError error={error} /> : null}
    </Modal>
  );
}

export function FormError({
  error,
  fallback = "L'opération a échoué.",
}: {
  error: unknown;
  fallback?: string;
}) {
  return (
    <div className="banner banner-critical" role="alert">
      <Icon name="alert" size={17} />
      <div>
        <b>{apiErrorMessage(error, fallback)}</b>
      </div>
    </div>
  );
}
