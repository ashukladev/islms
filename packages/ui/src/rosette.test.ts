import { describe, expect, it, vi } from "vitest";
import { BRAND_COLOURS, drawFlowerRosette, PHASE_COLOURS } from "./rosette.js";

describe("drawFlowerRosette", () => {
  it("draws 12 cubic bezier petals with phase colour and navy centre", () => {
    const fills: string[] = [];
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(() => {
        fills.push(String(ctx.fillStyle));
      }),
      fillRect: vi.fn(),
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 0,
    } as unknown as CanvasRenderingContext2D;

    drawFlowerRosette(ctx, { size: 120, phase: 2 });

    expect(ctx.bezierCurveTo).toHaveBeenCalledTimes(24);
    expect(fills.filter((c) => c === PHASE_COLOURS[2])).toHaveLength(12);
    expect(fills).toContain(BRAND_COLOURS.navy);
    expect(fills).toContain(BRAND_COLOURS.gold);
  });
});
