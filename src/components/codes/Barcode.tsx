import { useMemo } from "react";

import { code128Bars } from "@/lib/codes/code128";

/** Code-barres Code 128 en SVG, étiré à la largeur et à la hauteur demandées. */
export function Barcode({
  value,
  width = 300,
  height = 70,
}: {
  value: string;
  width?: number;
  height?: number;
}) {
  const { width: total, bars } = useMemo(() => code128Bars(value), [value]);

  return (
    <svg
      className="bc-svg"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${total} 1`}
      preserveAspectRatio="none"
      width={width}
      height={height}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Code-barres ${value}`}
    >
      <rect x="0" y="0" width={total} height="1" fill="#fff" />
      <g fill="#000">
        {bars.map((bar) => (
          <rect key={bar.x} x={bar.x} y="0" width={bar.width} height="1" />
        ))}
      </g>
    </svg>
  );
}
