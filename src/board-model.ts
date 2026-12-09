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

  const totalStripWidth = stripWidths.reduce((a, b) => a + b, 0);

  // Compute max offset across all transforms in the pattern
  const maxOffset = design.sliceTransformPattern.reduce((max, t) => {
    const off = computeOffsetPx(t, stripWidths[0] ?? 30);
    return Math.max(max, Math.abs(off));
  }, 0);

  // --- Step 4: Slices (same orientation as step 3, separated with gaps) ---
  const slices: Slice[] = [];
  const sliceEdgeSkew = computeSkew(angle, sliceHeights[0] ?? 30);
  let sliceOffsetY = 0;
  for (let s = 0; s < design.numSlices; s++) {
    const transform = getTransformForSlice(design.sliceTransformPattern, s);
    const sliceH = sliceHeights[s]!;
    const cells: BoardCell[] = [];

    let cx = 0;
    for (let i = 0; i < stripCount; i++) {
      const w = stripWidths[i]!;
      const color = speciesColor(design.stripSpeciesPattern[i] ?? "");
      const vertices = computeCellVertices(cx, sliceOffsetY, w, sliceH, angle);
      cells.push({
        vertices,
        center: polygonCenter(vertices),
        width: w,
        height: sliceH,
        color,
      });
      cx += w;
    }

    slices.push({ cells, transform, offsetX: 0 });
    sliceOffsetY += sliceH + SLICE_GAP;
  }
  const slicesTotalHeight = sliceOffsetY - SLICE_GAP;
  const slicesBounds = {
    width: totalStripWidth + Math.abs(sliceEdgeSkew),
    height: slicesTotalHeight + 20,
  };

  // --- Step 5: Arranged slices (transforms applied, same face-grain orientation) ---
  const arrangedSlices: Slice[] = [];
  let arrangedY = 0;
  for (let s = 0; s < design.numSlices; s++) {
    const transform = getTransformForSlice(design.sliceTransformPattern, s);
    const transformedSpecies = applyTransform(
      design.stripSpeciesPattern,
      transform,
    );
    const sliceH = sliceHeights[s]!;
    const cells: BoardCell[] = [];

    // For flip: also reverse the widths so they match the reversed species
    const transformedWidths =
      transform.kind === "flip" ? [...stripWidths].reverse() : stripWidths;

    // Horizontal shift shows offset/rotate stagger (becomes vertical after 90° turn)
    const hOffset = computeOffsetPx(transform, stripWidths[0] ?? 30);

    // Match step 6 skew direction so the visual transition is consistent
    const direction = getSkewSign(transform);
    const sliceSkew =
      angle === 90
        ? 0
        : sliceH / Math.tan((angle * Math.PI) / 180);
    const topSkew = direction > 0 ? sliceSkew : 0;
    const botSkew = direction < 0 ? sliceSkew : 0;

    let cx = hOffset;
    for (let i = 0; i < stripCount; i++) {
      const w = transformedWidths[i]!;
      const color = speciesColor(transformedSpecies[i] ?? "");
      const vertices: Point[] = [
        { x: cx + topSkew, y: arrangedY },
        { x: cx + w + topSkew, y: arrangedY },
        { x: cx + w + botSkew, y: arrangedY + sliceH },
        { x: cx + botSkew, y: arrangedY + sliceH },
      ];
      cells.push({
        vertices,
        center: polygonCenter(vertices),
        width: w,
        height: sliceH,
        color,
      });
      cx += w;
    }

    arrangedSlices.push({ cells, transform, offsetX: 0 });
    arrangedY += sliceH + SLICE_GAP;
  }
  const arrangedTotalHeight = arrangedY - SLICE_GAP;
  const arrangedBounds = {
    width: totalStripWidth + Math.abs(sliceEdgeSkew) + maxOffset,
    height: arrangedTotalHeight + 20,
  };

  // --- Step 6: Final board (slices joined, each turned 90° for end grain) ---
  // Same horizontal row layout as steps 4-5, but no gaps and end grain visible.
  // Each slice is still a horizontal row; the 90° turn is per-slice (end grain up).
  const finalBoard: BoardCell[] = [];
  const boardSkew =
    angle === 90
      ? 0
      : (sliceHeights[0] ?? 30) / Math.tan((angle * Math.PI) / 180);
  let boardY = 0;
  for (let s = 0; s < design.numSlices; s++) {
    const transform = getTransformForSlice(design.sliceTransformPattern, s);
    const transformedSpecies = applyTransform(
      design.stripSpeciesPattern,
      transform,
    );
    const transformedWidths =
      transform.kind === "flip" ? [...stripWidths].reverse() : stripWidths;
    const sliceH = sliceHeights[s]!;
    const hOffset = computeOffsetPx(transform, stripWidths[0] ?? 30);

    // For angled geometry, skew direction depends on transform
    const direction = getSkewSign(transform);
    const skew =
      angle === 90
        ? 0
        : sliceH / Math.tan((angle * Math.PI) / 180);
    const topSkew = direction > 0 ? skew : 0;
    const botSkew = direction < 0 ? skew : 0;

    let bx = hOffset;
    for (let i = 0; i < stripCount; i++) {
      const w = transformedWidths[i]!;
      const color = speciesColor(transformedSpecies[i] ?? "");
      const vertices: Point[] = [
        { x: bx + topSkew, y: boardY },
        { x: bx + w + topSkew, y: boardY },
        { x: bx + w + botSkew, y: boardY + sliceH },
        { x: bx + botSkew, y: boardY + sliceH },
      ];
      finalBoard.push({
        vertices,
        center: polygonCenter(vertices),
        width: w,
        height: sliceH,
        color,
      });
      bx += w;
    }
    boardY += sliceH; // no gaps — slices are glued
  }
  const finalWidth = totalStripWidth + Math.abs(boardSkew) + maxOffset;
  const finalHeight = boardY;
  const finalBounds = { width: finalWidth, height: finalHeight };

  return {
    individualStrips,
    gluedStrips,
    cutLines,
    slices,
    arrangedSlices,
    finalBoard,
    individualBounds,
    gluedBounds,
    cutsBounds,
    slicesBounds,
    arrangedBounds,
    finalBounds,
  };
}
