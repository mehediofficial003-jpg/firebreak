export function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h >>> 0;
}

export const DIM = 1 << 16; // 65,536 slots
export const MASK = DIM - 1;

// One bit picks the bucket, another picks the sign, so collisions cancel on average.
export function bucket(feature) {
  const h = fnv1a(feature);
  const sign = (h & 0x80000000) ? -1 : 1;
  return [h & MASK, sign];
}
