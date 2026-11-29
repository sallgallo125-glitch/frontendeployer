/**
 * Encodeur QR Code (mode octet, correction d'erreur M, versions 1 à 20).
 *
 * Repris du prototype LMIH « Fidélité LO+ et cartes cadeaux » (QRLIB). C'est
 * un outil de rendu : il dessine le jeton qu'il reçoit, il ne le fabrique pas.
 * Le jeton du QR dynamique est émis et signé par le serveur (cahier des
 * charges §9.3), jamais calculé dans le navigateur.
 */

export interface QrMatrix {
  size: number;
  version: number;
  mask: number;
  /** `true` = module noir. Lecture : `isDark(matrix, x, y)`. */
  modules: Uint8Array;
}

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 256) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255] ?? 0;
}

const exp = (i: number) => EXP[i] ?? 0;
const log = (i: number) => LOG[i] ?? 0;
const gmul = (a: number, b: number) => (a && b ? exp(log(a) + log(b)) : 0);

function rsGenerator(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      const coef = poly[j] ?? 0;
      next[j] = (next[j] ?? 0) ^ coef;
      next[j + 1] = (next[j + 1] ?? 0) ^ gmul(coef, exp(i));
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: number[], degree: number): number[] {
  const gen = rsGenerator(degree);
  const res = new Array<number>(degree).fill(0);
  for (const byte of data) {
    const factor = byte ^ (res.shift() ?? 0);
    res.push(0);
    if (factor)
      for (let i = 0; i < degree; i++) res[i] = (res[i] ?? 0) ^ gmul(gen[i + 1] ?? 0, factor);
  }
  return res;
}

const ECC_PER_BLOCK = [
  -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26,
];
const NUM_BLOCKS = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];

function rawModules(version: number): number {
  let r = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const n = Math.floor(version / 7) + 2;
    r -= (25 * n - 10) * n - 55;
    if (version >= 7) r -= 36;
  }
  return r;
}

const eccPerBlock = (v: number) => ECC_PER_BLOCK[v] ?? 0;
const numBlocks = (v: number) => NUM_BLOCKS[v] ?? 1;
const dataCodewords = (v: number) => Math.floor(rawModules(v) / 8) - eccPerBlock(v) * numBlocks(v);

function alignmentPositions(version: number): number[] {
  if (version === 1) return [];
  const n = Math.floor(version / 7) + 2;
  const size = version * 4 + 17;
  const step = Math.ceil((version * 4 + 4) / (n * 2 - 2)) * 2;
  const result = [6];
  for (let p = size - 7; result.length < n; p -= step) result.splice(1, 0, p);
  return result;
}

const bit = (x: number, i: number) => ((x >>> i) & 1) !== 0;

function maskInverts(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0:
      return (x + y) % 2 === 0;
    case 1:
      return y % 2 === 0;
    case 2:
      return x % 3 === 0;
    case 3:
      return (x + y) % 3 === 0;
    case 4:
      return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5:
      return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6:
      return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default:
      return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

export function encodeQr(text: string): QrMatrix {
  const bytes = Array.from(new TextEncoder().encode(text));
  let version = 1;
  for (; version <= 20; version++) {
    const countBits = version <= 9 ? 8 : 16;
    if (4 + countBits + bytes.length * 8 <= dataCodewords(version) * 8) break;
  }
  if (version > 20) throw new Error("QR : texte trop long");

  // Flux de bits : mode octet, longueur, données, terminateur, remplissage.
  const bits: number[] = [];
  const put = (value: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  put(4, 4);
  put(bytes.length, version <= 9 ? 8 : 16);
  bytes.forEach((b) => put(b, 8));
  const capacity = dataCodewords(version) * 8;
  put(0, Math.min(4, capacity - bits.length));
  while (bits.length % 8) bits.push(0);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8);

  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | (bits[i + j] ?? 0);
    data.push(b);
  }

  // Blocs et correction d'erreur Reed-Solomon, puis entrelacement.
  const nb = numBlocks(version);
  const eccLen = eccPerBlock(version);
  const raw = Math.floor(rawModules(version) / 8);
  const nShort = nb - (raw % nb);
  const shortLen = Math.floor(raw / nb);
  const blocks: number[][] = [];
  let k = 0;
  for (let i = 0; i < nb; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1));
    k += dat.length;
    const ecc = rsRemainder(dat, eccLen);
    if (i < nShort) dat.push(0);
    blocks.push(dat.concat(ecc));
  }
  const all: number[] = [];
  const blockLength = blocks[0]?.length ?? 0;
  for (let i = 0; i < blockLength; i++) {
    blocks.forEach((b, j) => {
      if (i !== shortLen - eccLen || j >= nShort) all.push(b[i] ?? 0);
    });
  }

  const size = version * 4 + 17;
  const modules = new Uint8Array(size * size);
  const fixed = new Uint8Array(size * size);
  const setFixed = (x: number, y: number, dark: boolean) => {
    modules[y * size + x] = dark ? 1 : 0;
    fixed[y * size + x] = 1;
  };

  for (let i = 0; i < size; i++) {
    setFixed(6, i, i % 2 === 0);
    setFixed(i, 6, i % 2 === 0);
  }
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const xx = cx + dx;
        const yy = cy + dy;
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) setFixed(xx, yy, d !== 2 && d !== 4);
      }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);

  const ap = alignmentPositions(version);
  const na = ap.length;
  for (let i = 0; i < na; i++)
    for (let j = 0; j < na; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++)
          setFixed(
            (ap[i] ?? 0) + dx,
            (ap[j] ?? 0) + dy,
            Math.max(Math.abs(dx), Math.abs(dy)) !== 1,
          );
    }

  const drawFormat = (mask: number) => {
    const d = (0 << 3) | mask; // niveau M
    let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const b = ((d << 10) | rem) ^ 0x5412;
    for (let i = 0; i <= 5; i++) setFixed(8, i, bit(b, i));
    setFixed(8, 7, bit(b, 6));
    setFixed(8, 8, bit(b, 7));
    setFixed(7, 8, bit(b, 8));
    for (let i = 9; i < 15; i++) setFixed(14 - i, 8, bit(b, i));
    for (let i = 0; i < 8; i++) setFixed(size - 1 - i, 8, bit(b, i));
    for (let i = 8; i < 15; i++) setFixed(8, size - 15 + i, bit(b, i));
    setFixed(8, size - 8, true);
  };
  drawFormat(0);

  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const b = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const c = bit(b, i);
      const a = size - 11 + (i % 3);
      const bb = Math.floor(i / 3);
      setFixed(a, bb, c);
      setFixed(bb, a, c);
    }
  }

  // Placement en zigzag des données.
  let index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!fixed[y * size + x] && index < all.length * 8) {
          modules[y * size + x] = bit(all[index >>> 3] ?? 0, 7 - (index & 7)) ? 1 : 0;
          index++;
        }
      }
  }

  const applyMask = (mask: number) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        if (!fixed[y * size + x] && maskInverts(mask, x, y))
          modules[y * size + x] = modules[y * size + x] ? 0 : 1;
  };

  const at = (x: number, y: number) => modules[y * size + x] ?? 0;
  const penalty = () => {
    let p = 0;
    const runs = (line: number[]) => {
      let q = 0;
      let run = 1;
      for (let i = 1; i < line.length; i++) {
        if (line[i] === line[i - 1]) {
          run++;
          if (run === 5) q += 3;
          else if (run > 5) q++;
        } else run = 1;
      }
      const s = line.join("");
      q += 40 * ((s.match(/00001011101/g) ?? []).length + (s.match(/10111010000/g) ?? []).length);
      return q;
    };
    for (let y = 0; y < size; y++) p += runs(Array.from({ length: size }, (_, x) => at(x, y)));
    for (let x = 0; x < size; x++) p += runs(Array.from({ length: size }, (_, y) => at(x, y)));
    for (let y = 0; y < size - 1; y++)
      for (let x = 0; x < size - 1; x++) {
        const c = at(x, y);
        if (c === at(x + 1, y) && c === at(x, y + 1) && c === at(x + 1, y + 1)) p += 3;
      }
    let dark = 0;
    modules.forEach((v) => (dark += v));
    const total = size * size;
    p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
    return p;
  };

  let best = 0;
  let bestPenalty = Infinity;
  for (let m = 0; m < 8; m++) {
    applyMask(m);
    drawFormat(m);
    const p = penalty();
    if (p < bestPenalty) {
      bestPenalty = p;
      best = m;
    }
    applyMask(m);
  }
  applyMask(best);
  drawFormat(best);

  return { size, version, mask: best, modules };
}

export function isDark(matrix: QrMatrix, x: number, y: number): boolean {
  return (matrix.modules[y * matrix.size + x] ?? 0) === 1;
}

/** Tracé SVG compact : une ligne de modules noirs consécutifs = un rectangle. */
export function qrPath(matrix: QrMatrix, margin = 2): string {
  let d = "";
  for (let y = 0; y < matrix.size; y++) {
    let x = 0;
    while (x < matrix.size) {
      if (isDark(matrix, x, y)) {
        let x2 = x;
        while (x2 < matrix.size && isDark(matrix, x2, y)) x2++;
        d += `M${x + margin} ${y + margin}h${x2 - x}v1h-${x2 - x}z`;
        x = x2;
      } else x++;
    }
  }
  return d;
}
