import type { SliceTransform } from "./types.js";

/** Get the transform for slice index i from a repeating pattern. */
export function getTransformForSlice(
  pattern: SliceTransform[],
  i: number,
): SliceTransform {
  return pattern[i % pattern.length] ?? { kind: "none" };
}

/**
 * Apply a transform to a strip species pattern, returning the new order.
 * - none: identity
 * - flip: reverse the array
 * - offset(n): identity (pixel offset handled separately)
 * - rotate(deg): shift by deg-based amount (for tumbling blocks)
 */
export function applyTransform(
  speciesIds: string[],
  transform: SliceTransform,
): string[] {
  const n = speciesIds.length;
  switch (transform.kind) {
    case "none":
      return [...speciesIds];
    case "flip":
      return [...speciesIds].reverse();
    case "offset":
      return [...speciesIds];
    case "rotate": {
      // Shift species by a rotation-dependent amount based on unique species count
      const uniqueCount = new Set(speciesIds).size;
      const shift = Math.round((transform.degrees * uniqueCount) / 360) % n;
      const result = Array.from<string>({ length: n });
      for (let i = 0; i < n; i++) {
        result[i] = speciesIds[(i + shift + n) % n] ?? speciesIds[0]!;
      }
      return result;
    }
  }
}

/**
 * Compute the vertical pixel offset for offset/rotate transforms.
 */
export function computeOffsetPx(
  transform: SliceTransform,
  stripWidth: number,
): number {
  if (transform.kind === "offset") {
    return transform.amount * stripWidth;
  }
  if (transform.kind === "rotate") {
    const uniquePhase = transform.degrees / 360;
    return uniquePhase * stripWidth;
  }
  return 0;
}

/**
 * Get the skew direction for a transform.
 * +1 = skew right (top edge shifts right relative to bottom)
 * -1 = skew left (reversed for chevron V-pattern, etc.)
 */
export function getSkewSign(transform: SliceTransform): number {
  switch (transform.kind) {
    case "none":
      return 1;
    case "flip":
      return -1;
    case "offset":
      return 1;
    case "rotate":
      return -1;
  }
}
