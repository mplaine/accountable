/** The height of one row, and of the step in it. The rest is the thin line between two steps. */
export const ROW = 40;
const TALL = 37;
// A round stroke of this radius makes the soft corners.
export const CORNER = 2;

export type Step = {
  /** Half the width of the step at its top edge, and at its bottom edge. */
  top: number;
  low: number;
  /** The shape, or null for a step with no value. */
  path: string | null;
  /** True if the name fits in the step. If it does not fit, it stands to the right. */
  inside: boolean;
  nameX: number;
  /** The dotted line starts here. */
  lineX: number;
};

/** The shape of each funnel step in a drawing of some width. The top edge is in proportion to the value. */
export function funnelSteps(steps: { stage: string; value: number }[], width: number): Step[] {
  const middle = width * 0.31;
  const most = steps[0].value;
  const half = (index: number) => (most > 0 ? (middle * steps[index].value) / most : 0);
  return steps.map(({ stage, value }, index) => {
    const top = half(index);
    // The last step becomes narrower too, but only for the shape.
    const next = index < steps.length - 1 ? half(index + 1) : top * 0.7;
    const low = top + ((next - top) * TALL) / ROW;
    const [x1, x2] = [top, low].map((side) => Math.max(side - CORNER, 0));
    const y = index * ROW;
    // One letter of the name is about 8.5 px wide.
    const name = stage.length * 8.5;
    const side = (top + low) / 2;
    // The step is this wide at the lower edge of the name.
    const wide = 2 * (top + (low - top) * 0.65);
    const inside = wide > name + 12;
    return {
      top,
      low,
      path:
        value > 0
          ? `M${middle - x1} ${y + CORNER}H${middle + x1}L${middle + x2} ${y + TALL - CORNER}H${middle - x2}Z`
          : null,
      inside,
      nameX: inside ? middle : middle + top + 12,
      lineX: inside ? middle + side + 16 : middle + top + 12 + name + 12,
    };
  });
}
