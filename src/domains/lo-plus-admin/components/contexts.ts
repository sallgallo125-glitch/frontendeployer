import { createContext, useContext, useState } from "react";

import type { LoPlusProfile } from "../schemas";

/* ---------- Profil actif du back-office ---------- */

export interface StaffContextValue {
  profile: LoPlusProfile;
  can: (action: string) => boolean;
  /** Raison du refus, pour les infobulles des boutons grisés. */
  why: (action: string) => string;
}

export const StaffContext = createContext<StaffContextValue | null>(null);

export function useStaff(): StaffContextValue {
  const value = useContext(StaffContext);
  if (!value) throw new Error("useStaff doit être utilisé dans le back-office LO+");
  return value;
}

/* ---------- Notifications éphémères ---------- */

export type ToastKind = "good" | "warning" | "bad";

export const ToastContext = createContext<(message: string, kind?: ToastKind) => void>(
  () => undefined,
);

export const useToast = () => useContext(ToastContext);

/* ---------- Modale liée à une valeur ---------- */

export function useDialog<T>() {
  const [value, setValue] = useState<T | null>(null);
  return { value, open: (v: T) => setValue(v), close: () => setValue(null) };
}
