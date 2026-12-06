// Wood species with approximate colors
const WOODS: Record<string, string> = {
  walnut: "#3b2314",
  maple: "#e8d0a9",
  cherry: "#8b4513",
  purpleheart: "#6b3074",
  padauk: "#a33a1c",
};

// Starting strip pattern (each entry is a wood species)
const strips: string[] = [
  "walnut",
  "maple",
  "cherry",
  "maple",
  "walnut",
  "maple",
  "cherry",
  "maple",
  "walnut",
];

const STRIP_WIDTH = 30;
const STRIP_HEIGHT = 240;
const SLICE_THICKNESS = 30;
const NUM_SLICES = 8;
const STRIP_GAP = 8;

function woodColor(species: string): string {
  return WOODS[species] ?? "#888888";
}

function getCanvas(id: string): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.getElementById(id) as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error(`No 2d context for canvas #${id}`);
  return [canvas, ctx];
}

function drawFaceGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.strokeStyle = "rgba(0,0,0,0.1)";
  ctx.lineWidth = 1;
  for (let gy = y + 8; gy < y + h; gy += 10) {
    ctx.beginPath();
    ctx.moveTo(x, gy + Math.random() * 3);
    ctx.lineTo(x + w, gy + Math.random() * 3);
    ctx.stroke();
  }
}

function drawEndGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.strokeStyle = "rgba(0,0,0,0.15)";
  ctx.lineWidth = 0.5;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const maxR = Math.min(w, h) / 2;
  for (let r = 3; r < maxR; r += 4) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Step 1: Individual strips with glue edges highlighted
function drawIndividual() {
  const [canvas, ctx] = getCanvas("individual");
  const totalW = strips.length * STRIP_WIDTH + (strips.length - 1) * STRIP_GAP;
  canvas.width = totalW;
  canvas.height = STRIP_HEIGHT;

  for (let i = 0; i < strips.length; i++) {
    const x = i * (STRIP_WIDTH + STRIP_GAP);
    ctx.fillStyle = woodColor(strips[i] ?? "");
    ctx.fillRect(x, 0, STRIP_WIDTH, STRIP_HEIGHT);
    drawFaceGrain(ctx, x, 0, STRIP_WIDTH, STRIP_HEIGHT);

    // Highlight glue edges in yellow
    ctx.strokeStyle = "#ffcc00";
    ctx.lineWidth = 3;

    // Right edge (glues to next strip)
    if (i < strips.length - 1) {
      ctx.beginPath();
      ctx.moveTo(x + STRIP_WIDTH, 0);
      ctx.lineTo(x + STRIP_WIDTH, STRIP_HEIGHT);
      ctx.stroke();
    }

    // Left edge (glues to previous strip)
    if (i > 0) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, STRIP_HEIGHT);
      ctx.stroke();
    }
  }
}

// Step 2: Glued board (strips joined, no gaps)
function drawGlued() {
  const [canvas, ctx] = getCanvas("glued");
  canvas.width = strips.length * STRIP_WIDTH;
  canvas.height = STRIP_HEIGHT;

  for (let i = 0; i < strips.length; i++) {
    ctx.fillStyle = woodColor(strips[i] ?? "");
    ctx.fillRect(i * STRIP_WIDTH, 0, STRIP_WIDTH, STRIP_HEIGHT);
    drawFaceGrain(ctx, i * STRIP_WIDTH, 0, STRIP_WIDTH, STRIP_HEIGHT);
  }
}

// Step 3: Glued board with red crosscut lines
function drawCuts() {
  const [canvas, ctx] = getCanvas("cuts");
  canvas.width = strips.length * STRIP_WIDTH;
  canvas.height = STRIP_HEIGHT;

  for (let i = 0; i < strips.length; i++) {
    ctx.fillStyle = woodColor(strips[i] ?? "");
    ctx.fillRect(i * STRIP_WIDTH, 0, STRIP_WIDTH, STRIP_HEIGHT);
    drawFaceGrain(ctx, i * STRIP_WIDTH, 0, STRIP_WIDTH, STRIP_HEIGHT);
  }

  // Red cut lines
  ctx.strokeStyle = "red";
  ctx.lineWidth = 2;
  for (let s = 1; s <= NUM_SLICES; s++) {
    const y = s * SLICE_THICKNESS;
    if (y >= STRIP_HEIGHT) break;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

// Step 4: The cut slices shown as end grain, with flip arrows on alternating
function drawSlices() {
  const [canvas, ctx] = getCanvas("slices");
  const cellH = STRIP_WIDTH;
  const gap = 6;
  canvas.width = NUM_SLICES * (SLICE_THICKNESS + gap) - gap;
  canvas.height = strips.length * cellH + 20;

  for (let slice = 0; slice < NUM_SLICES; slice++) {
    const flipped = slice % 2 !== 0;
    const pattern = flipped ? [...strips].reverse() : strips;
    const sx = slice * (SLICE_THICKNESS + gap);

    for (let i = 0; i < pattern.length; i++) {
      ctx.fillStyle = woodColor(pattern[i] ?? "");
      ctx.fillRect(sx, i * cellH, SLICE_THICKNESS, cellH);
      drawEndGrain(ctx, sx, i * cellH, SLICE_THICKNESS, cellH);
    }

    // Flip indicator
    if (flipped) {
      ctx.fillStyle = "#ff6666";
      ctx.font = "14px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("\u21C5", sx + SLICE_THICKNESS / 2, strips.length * cellH + 14);
    }
  }
}

// Step 5: Final board (slices glued together)
function drawBoard() {
  const [canvas, ctx] = getCanvas("board");
  const cellH = STRIP_WIDTH;
  canvas.width = NUM_SLICES * SLICE_THICKNESS;
  canvas.height = strips.length * cellH;

  for (let slice = 0; slice < NUM_SLICES; slice++) {
    const pattern = slice % 2 === 0 ? strips : [...strips].reverse();

    for (let i = 0; i < pattern.length; i++) {
      ctx.fillStyle = woodColor(pattern[i] ?? "");
      ctx.fillRect(slice * SLICE_THICKNESS, i * cellH, SLICE_THICKNESS, cellH);
      drawEndGrain(
        ctx,
        slice * SLICE_THICKNESS,
        i * cellH,
        SLICE_THICKNESS,
        cellH
      );
    }
  }
}

drawIndividual();
drawGlued();
drawCuts();
drawSlices();
drawBoard();
