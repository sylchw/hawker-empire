export function assertInt(value: number, name: string): void {
  if (!Number.isSafeInteger(value)) throw new RangeError(`${name} must be a safe integer, got ${value}`);
}

/** Integer division rounded half away from zero. */
export function divRound(numerator: number, denominator: number): number {
  assertInt(numerator, 'numerator');
  assertInt(denominator, 'denominator');
  if (denominator === 0) throw new RangeError('division by zero');
  const remainder = numerator % denominator;
  const quotient = (numerator - remainder) / denominator;
  if (remainder === 0) return quotient;
  const sameSign = (numerator < 0) === (denominator < 0);
  if (Math.abs(remainder) * 2 >= Math.abs(denominator)) return sameSign ? quotient + 1 : quotient - 1;
  return quotient;
}

/** value × pct ÷ 100, rounded half away from zero. */
export function mulPct(value: number, pct: number): number {
  return divRound(value * pct, 100);
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export type Curve = readonly (readonly [x: number, y: number])[];

/** Piecewise-linear lookup over integer points sorted by x, clamped at both ends. */
export function lookup(curve: Curve, x: number): number {
  const first = curve[0];
  const last = curve[curve.length - 1];
  if (!first || !last) throw new RangeError('empty curve');
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  for (let i = 1; i < curve.length; i++) {
    const right = curve[i]!;
    if (x <= right[0]) {
      const left = curve[i - 1]!;
      return left[1] + divRound((right[1] - left[1]) * (x - left[0]), right[0] - left[0]);
    }
  }
  return last[1];
}

/** FNV-1a: a fixed number from a string, for rolls that must not draw from a stream. */
export function hashText(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}
