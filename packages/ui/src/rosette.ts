export const BRAND_COLOURS = {
  navy: "#1B2A4A",
  gold: "#C9A84C",
  teal: "#0D5C63",
  background: "#FAFAF8",
  surface: "#EEEAE4",
} as const;

export const PHASE_COLOURS = {
  0: "#7B9ED9",
  1: "#C9A84C",
  2: "#5BAF8A",
  3: "#C97A5B",
  4: "#9B6CC9",
} as const;

export type PhaseIndex = keyof typeof PHASE_COLOURS;

export interface RosetteOptions {
  size: number;
  phase: PhaseIndex;
  locked?: boolean;
}

const LOCKED_PETAL = "#B8BCC4";
const LOCKED_RING = "#9AA0AA";
const LOCKED_CENTRE = "#6B7280";

export function drawFlowerRosette(
  ctx: CanvasRenderingContext2D,
  { size, phase, locked = false }: RosetteOptions,
): void {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.44;
  const petalColour = locked ? LOCKED_PETAL : PHASE_COLOURS[phase];
  const ringColour = locked ? LOCKED_RING : BRAND_COLOURS.gold;
  const centreColour = locked ? LOCKED_CENTRE : BRAND_COLOURS.navy;

  ctx.save();
  ctx.clearRect(0, 0, size, size);

  // Gold outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.96, 0, Math.PI * 2);
  ctx.strokeStyle = ringColour;
  ctx.lineWidth = Math.max(1.5, size * 0.022);
  ctx.stroke();

  // 12 cubic-bezier petals fanning from the centre
  const petalCount = 12;
  const innerR = radius * 0.28;
  const outerR = radius * 0.88;
  const spread = (Math.PI * 2) / petalCount;

  for (let i = 0; i < petalCount; i += 1) {
    const angle = i * spread - Math.PI / 2;
    const leftAngle = angle - spread * 0.36;
    const rightAngle = angle + spread * 0.36;

    const sx = cx + Math.cos(angle) * innerR;
    const sy = cy + Math.sin(angle) * innerR;
    const tipX = cx + Math.cos(angle) * outerR;
    const tipY = cy + Math.sin(angle) * outerR;

    const c1x = cx + Math.cos(leftAngle) * (outerR * 0.72);
    const c1y = cy + Math.sin(leftAngle) * (outerR * 0.72);
    const c2x = cx + Math.cos(leftAngle) * (outerR * 0.98);
    const c2y = cy + Math.sin(leftAngle) * (outerR * 0.98);

    const c3x = cx + Math.cos(rightAngle) * (outerR * 0.98);
    const c3y = cy + Math.sin(rightAngle) * (outerR * 0.98);
    const c4x = cx + Math.cos(rightAngle) * (outerR * 0.72);
    const c4y = cy + Math.sin(rightAngle) * (outerR * 0.72);

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY);
    ctx.bezierCurveTo(c3x, c3y, c4x, c4y, sx, sy);
    ctx.closePath();
    ctx.fillStyle = petalColour;
    ctx.fill();
  }

  // Navy centre disc
  const centreR = radius * 0.32;
  ctx.beginPath();
  ctx.arc(cx, cy, centreR, 0, Math.PI * 2);
  ctx.fillStyle = centreColour;
  ctx.fill();
  ctx.strokeStyle = ringColour;
  ctx.lineWidth = Math.max(1, size * 0.014);
  ctx.stroke();

  if (locked) {
    drawLockIcon(ctx, cx, cy, centreR * 0.55, BRAND_COLOURS.background);
  } else {
    drawStar(ctx, cx, cy, centreR * 0.52, BRAND_COLOURS.gold);
  }

  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  fill: string,
): void {
  const innerRadius = outerRadius * 0.44;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawLockIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  stroke: string,
): void {
  ctx.strokeStyle = stroke;
  ctx.fillStyle = stroke;
  ctx.lineWidth = Math.max(1.2, unit * 0.22);

  // Shackle
  ctx.beginPath();
  ctx.arc(cx, cy - unit * 0.22, unit * 0.42, Math.PI, 0);
  ctx.stroke();

  // Body
  ctx.fillRect(cx - unit * 0.6, cy - unit * 0.12, unit * 1.2, unit * 0.92);
}
