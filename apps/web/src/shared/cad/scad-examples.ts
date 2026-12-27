/**
 * Exemple original adapté des concepts des exemples OpenSCAD CC0.
 * La version source complète est conservée dans public/cad-references avec sa licence.
 */
export const OPENSCAD_EXAMPLE = `// Exemple KINETIX LAB inspiré des exemples OpenSCAD CC0.
// Référence : examples/Basics/CSG.scad — CC0 1.0.
// Les booléens difference/intersection/hull sont évalués par le noyau de solides CSG.
width = 12;

color([0.25, 0.65, 1]) {
  translate([-10, 0, 0]) {
    union() {
      cube([width, 8, 8], center = true);
      sphere(5, center = true);
    }
  }
}

translate([10, 0, 0]) {
  color("orange") cylinder(h = 12, r = 4, center = true);
}`;

export const OPENSCAD_REFERENCE = {
  source: 'https://github.com/openscad/openscad/blob/master/examples/Basics/CSG.scad',
  license: 'CC0 1.0 — exemples OpenSCAD',
  note: 'Exemple adapté : primitives, transformations, couleurs, union et booléens CSG exécutés localement.',
} as const;
