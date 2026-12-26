export interface BracketParameters {
  width: number;
  height: number;
  depth: number;
}

export const DEFAULT_BRACKET_PARAMETERS: BracketParameters = {
  width: 80,
  height: 60,
  depth: 50,
};

const format = (value: number): string => String(Number(value.toFixed(4)));

function assertDimensions(parameters: BracketParameters): void {
  for (const [name, value] of Object.entries(parameters)) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(`La dimension ${name} doit être un nombre strictement positif.`);
    }
  }
}

/**
 * Génère un source OpenSCAD sûr pour un bâti à quatre fixations.
 * Les nombres sont calculés côté TypeScript : le parser n'a pas à évaluer de
 * fonctions, de boucles ou d'opérations CSG.
 */
export function bracketSource(parameters: BracketParameters): string {
  assertDimensions(parameters);
  const { width, height, depth } = parameters;
  const wall = Math.min(12, Math.max(6, width * 0.12));
  const base = Math.min(16, Math.max(8, height * 0.18));
  const uprightHeight = Math.max(1, height - 2 * base);
  const x = Math.max(0, width / 2 - wall / 2);
  const z = depth / 2 + 2;
  const holeRadius = Math.max(2, Math.min(6, wall * 0.35));
  const baseY = -height / 2 + base / 2;
  const topY = height / 2 - base / 2;
  const fixation = (xPosition: number, zPosition: number) =>
    `  translate([${format(xPosition)}, 0, ${format(zPosition)}]) rotate([90, 0, 0]) cylinder(h = 4, r = ${format(holeRadius)}, center = true);`;

  return `// Bâti paramétrique KINETIX LAB — dimensions en mm.
color([0.32, 0.42, 0.52]) {
  translate([0, ${format(baseY)}, 0]) cube([${format(width)}, ${format(base)}, ${format(depth)}], center = true);
  translate([${format(-x)}, 0, 0]) cube([${format(wall)}, ${format(uprightHeight)}, ${format(depth)}], center = true);
  translate([${format(x)}, 0, 0]) cube([${format(wall)}, ${format(uprightHeight)}, ${format(depth)}], center = true);
  translate([0, ${format(topY)}, 0]) cube([${format(width)}, ${format(base)}, ${format(depth)}], center = true);
}
color("orange") {
${fixation(-x, z)}
${fixation(x, z)}
${fixation(-x, -z)}
${fixation(x, -z)}
}`;
}
