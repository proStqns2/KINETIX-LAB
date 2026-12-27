/** Matrice dense, stockée par colonnes : `data[c * rows + r]`. */
export class Matrix {
  readonly data: Float64Array;
  constructor(
    readonly rows: number,
    readonly cols: number,
  ) {
    this.data = new Float64Array(rows * cols);
  }
  static fromColumns(rows: number, columns: ArrayLike<number>[]): Matrix {
    const m = new Matrix(rows, columns.length);
    columns.forEach((col, c) => {
      for (let r = 0; r < rows; r++) m.set(r, c, col[r] ?? 0);
    });
    return m;
  }
  get(r: number, c: number): number {
    return this.data[c * this.rows + r] as number;
  }
  set(r: number, c: number, v: number): void {
    this.data[c * this.rows + r] = v;
  }
  column(c: number): Float64Array {
    return this.data.slice(c * this.rows, (c + 1) * this.rows);
  }
  transpose(): Matrix {
    const out = new Matrix(this.cols, this.rows);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) out.set(c, r, this.get(r, c));
    }
    return out;
  }
  multiply(o: Matrix): Matrix {
    const out = new Matrix(this.rows, o.cols);
    for (let c = 0; c < o.cols; c++) {
      for (let k = 0; k < this.cols; k++) {
        const v = o.get(k, c);
        if (v === 0) continue;
        for (let r = 0; r < this.rows; r++) out.set(r, c, out.get(r, c) + this.get(r, k) * v);
      }
    }
    return out;
  }
}

export interface Svd {
  /** Valeurs singulières, triées par ordre décroissant (longueur = nombre de colonnes). */
  sigma: number[];
  /** Vecteurs singuliers à droite, dans le même ordre que `sigma`. */
  v: Matrix;
}

/** SVD par rotations de Jacobi unilatérales : lente mais très précise, adaptée aux petites matrices. */
export function svd(a: Matrix): Svd {
  const { rows, cols } = a;
  const u = new Matrix(rows, cols);
  u.data.set(a.data);
  const v = new Matrix(cols, cols);
  for (let i = 0; i < cols; i++) v.set(i, i, 1);

  for (let sweep = 0; sweep < 60; sweep++) {
    let rotated = false;
    for (let p = 0; p < cols - 1; p++) {
      for (let q = p + 1; q < cols; q++) {
        let alpha = 0;
        let beta = 0;
        let gamma = 0;
        for (let r = 0; r < rows; r++) {
          const x = u.get(r, p);
          const y = u.get(r, q);
          alpha += x * x;
          beta += y * y;
          gamma += x * y;
        }
        if (Math.abs(gamma) <= 1e-15 * Math.sqrt(alpha * beta) || gamma === 0) continue;
        rotated = true;
        const zeta = (beta - alpha) / (2 * gamma);
        const t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t);
        rotateColumns(u, p, q, c, c * t);
        rotateColumns(v, p, q, c, c * t);
      }
    }
    if (!rotated) break;
  }

  const norms = Array.from({ length: cols }, (_, c) => Math.hypot(...u.column(c)));
  const order = norms.map((_, i) => i).sort((i, j) => (norms[j] as number) - (norms[i] as number));
  return {
    sigma: order.map((i) => norms[i] as number),
    v: Matrix.fromColumns(
      cols,
      order.map((i) => v.column(i)),
    ),
  };
}

function rotateColumns(m: Matrix, p: number, q: number, c: number, s: number): void {
  for (let r = 0; r < m.rows; r++) {
    const x = m.get(r, p);
    const y = m.get(r, q);
    m.set(r, p, c * x - s * y);
    m.set(r, q, s * x + c * y);
  }
}

/** Tolérance relative utilisée pour décider qu'une valeur singulière est nulle. */
export const RANK_TOLERANCE = 1e-9;

export function rankFromSigma(sigma: number[]): number {
  const max = sigma[0] ?? 0;
  if (max === 0) return 0;
  return sigma.filter((s) => s > max * RANK_TOLERANCE).length;
}

export const rank = (a: Matrix): number => (a.cols === 0 ? 0 : rankFromSigma(svd(a).sigma));

/** Base orthonormée du noyau de `a` (colonnes). */
export function nullspace(a: Matrix): Matrix {
  const { sigma, v } = svd(a);
  const r = rankFromSigma(sigma);
  const columns: ArrayLike<number>[] = [];
  for (let c = r; c < a.cols; c++) columns.push(v.column(c));
  return Matrix.fromColumns(a.cols, columns);
}
