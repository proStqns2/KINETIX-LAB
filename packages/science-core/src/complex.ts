export interface Complex {
  re: number;
  im: number;
}

export const makeComplex = (re: number, im = 0): Complex => ({ re, im });
export const addComplex = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const subComplex = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
export const mulComplex = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const divComplex = (a: Complex, b: Complex): Complex => {
  const denominator = b.re * b.re + b.im * b.im;
  if (denominator === 0) throw new Error('Division par une impédance nulle.');
  return {
    re: (a.re * b.re + a.im * b.im) / denominator,
    im: (a.im * b.re - a.re * b.im) / denominator,
  };
};
export const scaleComplex = (value: Complex, scale: number): Complex => ({
  re: value.re * scale,
  im: value.im * scale,
});
export const absComplex = (value: Complex): number => Math.hypot(value.re, value.im);
export const argComplex = (value: Complex): number => Math.atan2(value.im, value.re);
export const conjugateComplex = (value: Complex): Complex => ({ re: value.re, im: -value.im });
