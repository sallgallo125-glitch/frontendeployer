import { useMemo } from "react";

import { encodeQr, qrPath } from "@/lib/codes/qr";

const MARGIN = 2;

/** QR Code en SVG (modules noirs sur fond blanc, marge de 2 modules). */
export function QrCode({
  value,
  size = 200,
  label,
}: {
  value: string;
  size?: number;
  label: string;
}) {
  const { total, path } = useMemo(() => {
    const matrix = encodeQr(value);
    return { total: matrix.size + 2 * MARGIN, path: qrPath(matrix, MARGIN) };
  }, [value]);

  return (
    <svg
      className="qr-svg"
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${total} ${total}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
    >
      <rect width={total} height={total} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
