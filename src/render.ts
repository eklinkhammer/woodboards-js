import type { BoardCell, BoardModel, CutLine } from "./types.js";

function getCanvas(id: string): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.getElementById(id) as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error(`No 2d context for canvas #${id}`);
  return [canvas, ctx];
}

/** Fill a polygon cell with its color. */
function fillCell(ctx: CanvasRenderingContext2D, cell: BoardCell) {
  ctx.fillStyle = cell.color;
  ctx.beginPath();
  const first = cell.vertices[0]!;
  ctx.moveTo(first.x, first.y);
  for (let i = 1; i < cell.vertices.length; i++) {
    const v = cell.vertices[i]!;
    ctx.lineTo(v.x, v.y);
  }
  ctx.closePath();
  ctx.fill();
}

/** Clip to a cell polygon, then draw grain texture inside. */
function drawClippedGrain(
  ctx: CanvasRenderingContext2D,
  cell: BoardCell,
  grainFn: (ctx: CanvasRenderingContext2D, cell: BoardCell) => void,
) {
  ctx.save();
  ctx.beginPath();
  const first = cell.vertices[0]!;
  ctx.moveTo(first.x, first.y);
  for (let i = 1; i < cell.vertices.length; i++) {
    const v = cell.vertices[i]!;
    ctx.lineTo(v.x, v.y);
  }
  ctx.closePath();
  ctx.clip();
  grainFn(ctx, cell);
  ctx.restore();
}

/** Face grain: horizontal lines across the cell. */
function faceGrain(ctx: CanvasRenderingContext2D, cell: BoardCell) {
  const minY = Math.min(...cell.vertices.map((v) => v.y));
  const maxY = Math.max(...cell.vertices.map((v) => v.y));
  const minX = Math.min(...cell.vertices.map((v) => v.x));
  const maxX = Math.max(...cell.vertices.map((v) => v.x));

  ctx.strokeStyle = "rgba(0,0,0,0.1)";
  ctx.lineWidth = 1;
  for (let gy = minY + 8; gy < maxY; gy += 10) {
    ctx.beginPath();
    ctx.moveTo(minX, gy + Math.random() * 3);
    ctx.lineTo(maxX, gy + Math.random() * 3);
    ctx.stroke();
  }
}

/** End grain: concentric circles at cell center. */
function endGrain(ctx: CanvasRenderingContext2D, cell: BoardCell) {
  ctx.strokeStyle = "rgba(0,0,0,0.15)";
  ctx.lineWidth = 0.5;
  const maxR = Math.min(cell.width, cell.height) / 2;
  for (let r = 3; r < maxR; r += 4) {
    ctx.beginPath();
    ctx.arc(cell.center.x, cell.center.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Draw a cell with face grain (for steps 1-3). */
function renderFaceCell(ctx: CanvasRenderingContext2D, cell: BoardCell) {
  fillCell(ctx, cell);
  drawClippedGrain(ctx, cell, faceGrain);
}

/** Draw a cell with end grain (for steps 4-5). */
function renderEndCell(ctx: CanvasRenderingContext2D, cell: BoardCell) {
  fillCell(ctx, cell);
  drawClippedGrain(ctx, cell, endGrain);
}

/** Draw cut lines on the glued board. */
function drawCutLines(ctx: CanvasRenderingContext2D, lines: CutLine[]) {
  ctx.strokeStyle = "red";
  ctx.lineWidth = 2;
  for (const line of lines) {
    ctx.beginPath();
    ctx.moveTo(line.start.x, line.start.y);
    ctx.lineTo(line.end.x, line.end.y);
    ctx.stroke();
  }
}

// --- Step renderers ---

function renderIndividual(model: BoardModel) {
  const [canvas, ctx] = getCanvas("individual");
  canvas.width = model.individualBounds.width;
  canvas.height = model.individualBounds.height;
  for (const cell of model.individualStrips) {
    renderFaceCell(ctx, cell);
  }
}

function renderGlued(model: BoardModel) {
  const [canvas, ctx] = getCanvas("glued");
  canvas.width = model.gluedBounds.width;
  canvas.height = model.gluedBounds.height;
  for (const cell of model.gluedStrips) {
    renderFaceCell(ctx, cell);
  }
}

function renderCuts(model: BoardModel) {
  const [canvas, ctx] = getCanvas("cuts");
  canvas.width = model.cutsBounds.width;
  canvas.height = model.cutsBounds.height;
  for (const cell of model.gluedStrips) {
    renderFaceCell(ctx, cell);
  }
  drawCutLines(ctx, model.cutLines);
}

function renderSlices(model: BoardModel) {
  const [canvas, ctx] = getCanvas("slices");
  // Extra width for transform labels on the right
  const labelMargin = 50;
  canvas.width = model.slicesBounds.width + labelMargin;
  canvas.height = model.slicesBounds.height;

  for (const slice of model.slices) {
    for (const cell of slice.cells) {
      renderFaceCell(ctx, cell);
    }
  }

  // Transform indicators to the right of each slice
  ctx.font = "12px system-ui";
  ctx.textAlign = "left";
  for (const slice of model.slices) {
    const firstCell = slice.cells[0];
    if (!firstCell) continue;
    const rightX = Math.max(...slice.cells.flatMap((c) => c.vertices.map((v) => v.x)));
    const midY =
      (Math.min(...slice.cells.map((c) => Math.min(...c.vertices.map((v) => v.y)))) +
        Math.max(...slice.cells.map((c) => Math.max(...c.vertices.map((v) => v.y))))) /
      2;

    let label = "";
    switch (slice.transform.kind) {
      case "flip":
        label = "\u21D4 flip";
        ctx.fillStyle = "#ff6666";
        break;
      case "offset":
        label = `\u2192 ${slice.transform.amount}`;
        ctx.fillStyle = "#66aaff";
        break;
      case "shift":
        label = `\u21E8 shift ${slice.transform.degrees}\u00B0`;
        ctx.fillStyle = "#66ff66";
        break;
      default:
        continue;
    }
    ctx.fillText(label, rightX + 6, midY + 4);
  }
}

function renderArranged(model: BoardModel) {
  const [canvas, ctx] = getCanvas("arranged");
  const labelMargin = 50;
  canvas.width = model.arrangedBounds.width + labelMargin;
  canvas.height = model.arrangedBounds.height;

  for (const slice of model.arrangedSlices) {
    for (const cell of slice.cells) {
      renderFaceCell(ctx, cell);
    }
  }

  // Transform indicators to the right of each slice
  ctx.font = "12px system-ui";
  ctx.textAlign = "left";
  for (const slice of model.arrangedSlices) {
    if (slice.transform.kind === "none") continue;
    const rightX = Math.max(...slice.cells.flatMap((c) => c.vertices.map((v) => v.x)));
    const midY =
      (Math.min(...slice.cells.map((c) => Math.min(...c.vertices.map((v) => v.y)))) +
        Math.max(...slice.cells.map((c) => Math.max(...c.vertices.map((v) => v.y))))) /
      2;

    let label = "";
    switch (slice.transform.kind) {
      case "flip":
        label = "\u21D4 flip";
        ctx.fillStyle = "#ff6666";
        break;
      case "offset":
        label = `\u2192 ${slice.transform.amount}`;
        ctx.fillStyle = "#66aaff";
        break;
      case "shift":
        label = `\u21E8 shift ${slice.transform.degrees}\u00B0`;
        ctx.fillStyle = "#66ff66";
        break;
    }
    ctx.fillText(label, rightX + 6, midY + 4);
  }
}

function renderFinal(model: BoardModel) {
  const [canvas, ctx] = getCanvas("board");
  canvas.width = model.finalBounds.width;
  canvas.height = model.finalBounds.height;
  for (const cell of model.finalBoard) {
    renderEndCell(ctx, cell);
  }
}

/** Render all 6 steps from a board model. */
export function renderAll(model: BoardModel) {
  renderIndividual(model);
  renderGlued(model);
  renderCuts(model);
  renderSlices(model);
  renderArranged(model);
  renderFinal(model);
}
