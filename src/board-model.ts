import type {
  BoardCell,
  BoardDesign,
  BoardModel,
  CutLine,
  Point,
  Slice,
} from "./types.js";
import { computeCellVertices, computeSkew, polygonCenter } from "./geometry.js";
import { speciesColor } from "./species.js";
import {
  applyTransform,
  computeOffsetPx,
  getSkewSign,
  getTransformForSlice,
} from "./transform.js";

const STRIP_GAP = 8;
const SLICE_GAP = 6;

/** Cycle through an array: arr[i % arr.length] */
function cycle<T>(arr: T[], i: number): T {
  return arr[i % arr.length]!;
}

export function computeBoardModel(design: BoardDesign): BoardModel {
  const stripCount = design.stripSpeciesPattern.length;

  // Resolve strip widths (cycle if shorter)
  const stripWidths: number[] = [];
  for (let i = 0; i < stripCount; i++) {
    stripWidths.push(cycle(design.stripWidths, i));
  }

  // Resolve crosscut spacings
  const sliceHeights: number[] = [];
  for (let i = 0; i < design.numSlices; i++) {
    sliceHeights.push(cycle(design.crosscutSpacings, i));
  }

  const totalStripHeight = sliceHeights.reduce((a, b) => a + b, 0);
  const angle = design.stripEdgeAngle;
  const skew = computeSkew(angle, totalStripHeight);

  // --- Step 1: Individual strips (with gaps) ---
  const individualStrips: BoardCell[] = [];
  let ix = 0;
  for (let i = 0; i < stripCount; i++) {
    const w = stripWidths[i]!;
    const color = speciesColor(design.stripSpeciesPattern[i] ?? "");
    const vertices = computeCellVertices(ix, 0, w, totalStripHeight, angle);
    individualStrips.push({
      vertices,
      center: polygonCenter(vertices),
      width: w,
      height: totalStripHeight,
      color,
    });
    ix += w + STRIP_GAP;
  }
  const individualWidth = ix - STRIP_GAP + Math.abs(skew);
  const individualBounds = { width: individualWidth, height: totalStripHeight };

  // --- Step 2: Glued strips (no gaps) ---
  const gluedStrips: BoardCell[] = [];
  let gx = 0;
  for (let i = 0; i < stripCount; i++) {
    const w = stripWidths[i]!;
    const color = speciesColor(design.stripSpeciesPattern[i] ?? "");
    const vertices = computeCellVertices(gx, 0, w, totalStripHeight, angle);
    gluedStrips.push({
      vertices,
      center: polygonCenter(vertices),
      width: w,
      height: totalStripHeight,
      color,
    });
    gx += w;
  }
  const gluedWidth = gx + Math.abs(skew);
  const gluedBounds = { width: gluedWidth, height: totalStripHeight };

  // --- Step 3: Cut lines ---
  const cutLines: CutLine[] = [];
  let cutY = 0;
  for (let s = 0; s < design.numSlices - 1; s++) {
    cutY += sliceHeights[s]!;
    const lineStart: Point = { x: 0, y: cutY };
    const lineEnd: Point = { x: gluedWidth, y: cutY };
    cutLines.push({ start: lineStart, end: lineEnd });
  }
  const cutsBounds = { width: gluedWidth, height: totalStripHeight };

  // --- Shared: crosscut skew for steps 4-5 ---
  const crosscutAngle = design.crosscutAngle;
  const totalStripWidth = stripWidths.reduce((a, b) => a + b, 0);

  // Compute max offset across all transforms in the pattern
  const maxOffset = design.sliceTransformPattern.reduce((max, t) => {
    const off = computeOffsetPx(t, stripWidths[0] ?? 30);
    return Math.max(max, Math.abs(off));
  }, 0);

  // Base skew for a single cell column (based on first slice width for consistency)
  const refSliceW = sliceHeights[0] ?? 30;
  const baseSkew =
    crosscutAngle === 90
      ? 0
      : refSliceW / Math.tan((crosscutAngle * Math.PI) / 180);

  // --- Step 4: Slices (each is a column of cells, turned 90°) ---
  const slices: Slice[] = [];
  let sliceOffsetX = 0;
  for (let s = 0; s < design.numSlices; s++) {
    const transform = getTransformForSlice(design.sliceTransformPattern, s);
    const transformedSpecies = applyTransform(
      design.stripSpeciesPattern,
      transform,
    );
    const offsetPx = computeOffsetPx(transform, stripWidths[0] ?? 30);
    const sliceW = sliceHeights[s]!;
    const cells: BoardCell[] = [];

    // Determine skew direction for this slice
    const direction = getSkewSign(transform);
    const cellSkew =
      crosscutAngle === 90
        ? 0
        : sliceW / Math.tan((crosscutAngle * Math.PI) / 180);
    const ySkewLeft = direction < 0 ? Math.abs(cellSkew) : 0;
    const ySkewRight = direction > 0 ? Math.abs(cellSkew) : 0;

    let cy = 0;
    for (let i = 0; i < stripCount; i++) {
      const cellH = stripWidths[i]!;
      const color = speciesColor(transformedSpecies[i] ?? "");
      const vertices: Point[] = [
        { x: sliceOffsetX, y: cy + offsetPx + ySkewLeft },
        { x: sliceOffsetX + sliceW, y: cy + offsetPx + ySkewRight },
        { x: sliceOffsetX + sliceW, y: cy + cellH + offsetPx + ySkewRight },
        { x: sliceOffsetX, y: cy + cellH + offsetPx + ySkewLeft },
      ];
      cells.push({
        vertices,
        center: polygonCenter(vertices),
        width: sliceW,
        height: cellH,
        color,
      });
      cy += cellH;
    }

    slices.push({ cells, transform, offsetX: sliceOffsetX });
    sliceOffsetX += sliceW + SLICE_GAP;
  }
  const totalSliceWidth = sliceOffsetX - SLICE_GAP;
  const slicesBounds = {
    width: totalSliceWidth,
    height: totalStripWidth + Math.abs(baseSkew) + maxOffset + 20,
  };

  // --- Step 5: Final board (slices joined, with skewed cells) ---
  const finalBoard: BoardCell[] = [];
  let fx = 0;
  for (let s = 0; s < design.numSlices; s++) {
    const transform = getTransformForSlice(design.sliceTransformPattern, s);
    const transformedSpecies = applyTransform(
      design.stripSpeciesPattern,
      transform,
    );
    const offsetPx = computeOffsetPx(transform, stripWidths[0] ?? 30);
    const sliceW = sliceHeights[s]!;

    const direction = getSkewSign(transform);
    const cellSkew =
      crosscutAngle === 90
        ? 0
        : sliceW / Math.tan((crosscutAngle * Math.PI) / 180);
    const ySkewLeft = direction < 0 ? Math.abs(cellSkew) : 0;
    const ySkewRight = direction > 0 ? Math.abs(cellSkew) : 0;

    let fy = 0;
    for (let i = 0; i < stripCount; i++) {
      const cellH = stripWidths[i]!;
      const color = speciesColor(transformedSpecies[i] ?? "");
      const vertices: Point[] = [
        { x: fx, y: fy + offsetPx + ySkewLeft },
        { x: fx + sliceW, y: fy + offsetPx + ySkewRight },
        { x: fx + sliceW, y: fy + cellH + offsetPx + ySkewRight },
        { x: fx, y: fy + cellH + offsetPx + ySkewLeft },
      ];
      finalBoard.push({
        vertices,
        center: polygonCenter(vertices),
        width: sliceW,
        height: cellH,
        color,
      });
      fy += cellH;
    }
    fx += sliceW;
  }
  const finalWidth = fx;
  const finalHeight = totalStripWidth + Math.abs(baseSkew) + maxOffset;
  const finalBounds = { width: finalWidth, height: finalHeight };

  return {
    individualStrips,
    gluedStrips,
    cutLines,
    slices,
    finalBoard,
    individualBounds,
    gluedBounds,
    cutsBounds,
    slicesBounds,
    finalBounds,
  };
}
