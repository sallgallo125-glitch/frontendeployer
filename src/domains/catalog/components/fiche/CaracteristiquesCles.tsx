import {
  AppWindow,
  BatteryCharging,
  Camera,
  Cpu,
  HardDrives,
  Lightning,
  ListBullets,
  Memory,
  Monitor,
  Palette,
  Plug,
  Printer,
  Ruler,
  ShieldCheck,
  SpeakerHigh,
  Tag,
  WifiHigh,
  type Icon,
} from "@phosphor-icons/react";
import type { SpecificationItem } from "@/types/catalog";
import { familleCaracteristique, type FamilleCaracteristique } from "@/domains/catalog/utils/sectionsFiche";

const ICONES: Record<FamilleCaracteristique, Icon> = {
  ecran: Monitor,
  processeur: Cpu,
  memoire: Memory,
  stockage: HardDrives,
  batterie: BatteryCharging,
  systeme: AppWindow,
  photo: Camera,
  connectivite: WifiHigh,
  garantie: ShieldCheck,
  puissance: Lightning,
  connectique: Plug,
  impression: Printer,
  audio: SpeakerHigh,
  type: Tag,
  couleur: Palette,
  dimensions: Ruler,
  autre: ListBullets,
};

/** Caractéristiques essentielles avec leur icône : panneau d'atouts et bloc « Caractéristiques principales ». */
export function CaracteristiquesCles({ items }: { items: SpecificationItem[] }) {
  return (
    <ul className="pd-cles">
      {items.map((item) => {
        const Icone = ICONES[familleCaracteristique(item.label)];
        return (
          <li key={item.label}>
            <Icone size={24} aria-hidden="true" />
            <span>
              <b>{item.label}</b>
              <small>{item.value}</small>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Caractéristiques essentielles près de l'achat : texte aligné, sans icône ni fond. */
export function FicheEssentielle({ items, onVoirTout }: { items: SpecificationItem[]; onVoirTout: () => void }) {
  return (
    <div className="pd-fiche">
      <h2>L'essentiel</h2>
      <dl>
        {items.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="pd-voir-plus" onClick={onVoirTout}>
        Toute la fiche technique
      </button>
    </div>
  );
}
