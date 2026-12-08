import type { Point } from "./types.js";

/**
 * Compute the 4 vertices of a parallelogram cell.
 * For angle=90 this produces a rectangle. For other angles,
 * the top edge is shifted right by skew = h / tan(angle).
 *
 * Vertices are ordered: top-left, top-right, bottom-right, bottom-left.
 */
export function computeCellVertices(
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number,
): Point[] {
  const skew = angleDeg === 90 ? 0 : h / Math.tan((angleDeg * Math.PI) / 180);
  return [
    { x: x + skew, y },
    { x: x + w + skew, y },
    { x: x + w, y: y + h },
    { x: x, y: y + h },
  ];
}

/** Center point of a polygon (average of vertices). */
export function polygonCenter(vertices: Point[]): Point {
  let sx = 0;
  let sy = 0;
  for (const v of vertices) {
    sx += v.x;
    sy += v.y;
  }
  return { x: sx / vertices.length, y: sy / vertices.length };
}

/** Compute the skew offset for a given angle and height. */
export function computeSkew(angleDeg: number, h: number): number {
  return angleDeg === 90 ? 0 : h / Math.tan((angleDeg * Math.PI) / 180);
}
