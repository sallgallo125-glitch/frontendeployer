import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { LoIcon } from "@/components/ui/lo-icon";

import type { DeliveryStore } from "../types";

type StoreKind = "SHOWROOM" | "SIEGE";

// Client-only map component
function InteractiveMap() {
  const [isClient, setIsClient] = useState(false);
  const [MapContainer, setMapContainer] = useState<any>(null);
  const [TileLayer, setTileLayer] = useState<any>(null);
  const [Marker, setMarker] = useState<any>(null);
  const [Popup, setPopup] = useState<any>(null);
  const [L, setL] = useState<any>(null);

  useEffect(() => {
    setIsClient(true);
    
    // Dynamic imports for client-side only
    Promise.all([
      import("react-leaflet"),
      import("leaflet"),
      import("leaflet/dist/leaflet.css"),
    ]).then(([reactLeaflet, leaflet]) => {
      setMapContainer(reactLeaflet.MapContainer);
      setTileLayer(reactLeaflet.TileLayer);
      setMarker(reactLeaflet.Marker);
      setPopup(reactLeaflet.Popup);
      setL(leaflet.default);
    });
  }, []);

  if (!isClient || !MapContainer || !L) {
    return (
      <div style={{ 
        height: "350px", 
        width: "100%", 
        borderRadius: "12px", 
        display: "flex", 
        alignItems: "center", 
        justifyContent: "center",
        backgroundColor: "#f1f5f9",
        border: "1px solid #e2e8f0"
      }}>
        <span>Chargement de la carte...</span>
      </div>
    );
  }

  // Custom icons for markers
  const createCustomIcon = (color: string) => {
    return L.divIcon({
      className: "custom-marker",
      html: `<div style="
        background-color: ${color};
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
      ">🏪</div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16],
    });
  };

  const storeIcon = createCustomIcon("#1B3A8C"); // Bleu LO
  const siegIcon = createCustomIcon("#DE2E26"); // Rouge LO

  // Coordinates for Dakar center
  const DAKAR_CENTER = [14.7167, -17.4677] as [number, number];

  // Store locations with coordinates
  const STORE_LOCATIONS = [
    {
      id: "sandaga",
      name: "Showroom Sandaga",
      kind: "SHOWROOM" as StoreKind,
      address: "Marché Sandaga, Dakar",
      phone: "+221 77 998 04 04",
      hours: "Lun-Sam: 9h-19h",
      note: "Showroom principal",
      position: [14.6685, -17.4451] as [number, number], // Approximate Sandaga coordinates
    },
    {
      id: "medina",
      name: "Showroom Médina Rue 15",
      kind: "SHOWROOM" as StoreKind,
      address: "Rue 15, Médina, Dakar",
      phone: "+221 77 998 04 04",
      hours: "Lun-Sam: 9h-19h",
      note: "Showroom secondaire",
      position: [14.6910, -17.4650] as [number, number], // Approximate Medina Rue 15 coordinates
    },
  ];

  return (
    <MapContainer
      center={DAKAR_CENTER}
      zoom={13}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {STORE_LOCATIONS.map((store) => (
        <Marker
          key={store.id}
          position={store.position}
          icon={store.kind === "SIEGE" ? siegIcon : storeIcon}
        >
          <Popup>
            <div style={{ fontFamily: "Inter, sans-serif", fontSize: "14px" }}>
              <strong>{store.name}</strong>
              <br />
              <small>{store.address}</small>
              <br />
              <small>📞 {store.phone}</small>
              <br />
              <small>🕒 {store.hours}</small>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

interface Props {
  stores: DeliveryStore[];
}

const STORE_LOCATIONS = [
  {
    id: "sandaga",
    name: "Showroom Sandaga",
    kind: "SHOWROOM" as StoreKind,
    address: "Marché Sandaga, Dakar",
    phone: "+221 77 998 04 04",
    hours: "Lun-Sam: 9h-19h",
    note: "Showroom principal",
  },
  {
    id: "medina",
    name: "Showroom Médina Rue 15",
    kind: "SHOWROOM" as StoreKind,
    address: "Rue 15, Médina, Dakar",
    phone: "+221 77 998 04 04",
    hours: "Lun-Sam: 9h-19h",
    note: "Showroom secondaire",
  },
];

/**
 * Carte interactive des boutiques et points de retrait avec Leaflet.
 * Affiche une vraie carte de Dakar avec les positions de Sandaga et Médina Rue 15.
 */
export function StoreMap({ stores }: Props) {
  const showrooms = STORE_LOCATIONS.filter((store) => store.kind === "SHOWROOM").length;
  const sieges = STORE_LOCATIONS.filter((store) => store.kind === "SIEGE").length;

  return (
    <div className="mapbox-lo">
      <div className="mapbox-tete">
        <h3>
          <LoIcon name="🗺️" size={21} weight="duotone" aria-hidden="true" /> Nos boutiques et points
          de retrait
        </h3>
        <small>
          {showrooms} showrooms · {sieges} atelier SAV agréé
        </small>
      </div>

      <div className="carte-interactive" style={{ height: "350px", width: "100%", borderRadius: "12px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
        <InteractiveMap />
      </div>

      <div className="legende-lo">
        <span>
          <i className="b" aria-hidden="true" /> Showroom / point retrait
        </span>
        <span>
          <i className="r" aria-hidden="true" /> Siège et atelier SAV
        </span>
      </div>

      <ul className="boutiques-liste">
        {STORE_LOCATIONS.map((store) => (
          <li key={store.id} className="boutique-fiche">
            <span className="bic" aria-hidden="true">
              <LoIcon name="🏪" size={20} weight="duotone" />
            </span>
            <span>
              <b>{store.name}</b>
              <small>
                {store.address}
                <br />
                {store.phone}
                <br />
                {store.hours} · {store.note}
              </small>
              <span className="ouvert">● {store.hours}</span>
            </span>
          </li>
        ))}
      </ul>

      <Link to="/contact" className="btn-lo secondaire" style={{ marginTop: 6 }}>
        <LoIcon name="📦" size={17} aria-hidden="true" /> Besoin d'un itinéraire ou d'un conseil ?
      </Link>
    </div>
  );
}
