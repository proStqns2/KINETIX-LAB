/**
 * Presets OpenCAD exécutables avec le parseur sûr KINETIX LAB.
 * Les opérations difference / intersection / hull sont évaluées par le noyau de solides CSG ;
 * les fichiers importés restent refusés.
 */
export const CAD_PRESETS = [
  {
    id: 'engineering-bracket',
    name: 'Bâti ingénierie',
    description: 'Châssis paramétrique avec deux montants et quatre fixations.',
    license: 'Original KINETIX LAB',
    source: `color([0.32, 0.42, 0.52]) {
  translate([0, -20, 0]) cube([80, 12, 50], center = true);
  translate([-34, 10, 0]) cube([12, 60, 50], center = true);
  translate([34, 10, 0]) cube([12, 60, 50], center = true);
  translate([0, 40, 0]) cube([80, 12, 50], center = true);
}
color("orange") {
  translate([-34, 10, 28]) rotate([90, 0, 0]) cylinder(h = 4, r = 5, center = true);
  translate([34, 10, 28]) rotate([90, 0, 0]) cylinder(h = 4, r = 5, center = true);
  translate([-34, 10, -28]) rotate([90, 0, 0]) cylinder(h = 4, r = 5, center = true);
  translate([34, 10, -28]) rotate([90, 0, 0]) cylinder(h = 4, r = 5, center = true);
}`,
  },
  {
    id: 'build123d-faces',
    name: 'Boîtes sur faces',
    description: 'Adaptation de boxes_on_faces_algebra.py : une base et six renforts.',
    license: 'Apache-2.0 · build123d',
    reference: 'https://github.com/build123d/build123d/blob/master/examples/boxes_on_faces_algebra.py',
    source: `color([0.25, 0.65, 1]) cube([30, 30, 30], center = true);
color("orange") {
  translate([20, 0, 0]) cube([8, 8, 8], center = true);
  translate([-20, 0, 0]) cube([8, 8, 8], center = true);
  translate([0, 20, 0]) cube([8, 8, 8], center = true);
  translate([0, -20, 0]) cube([8, 8, 8], center = true);
  translate([0, 0, 20]) cube([8, 8, 8], center = true);
  translate([0, 0, -20]) cube([8, 8, 8], center = true);
}`,
  },
  {
    id: 'threads-scad-rod',
    name: 'Tige filetée',
    description: 'Visualisation paramétrique inspirée des pas métriques de threads-scad.',
    license: 'CC0-1.0 · threads-scad',
    reference: 'https://github.com/rcolyer/threads-scad/blob/master/threads.scad',
    note: 'Approximation visuelle des filets, pas une validation d’usinage.',
    source: `color([0.62, 0.68, 0.74]) rotate([90, 0, 0]) cylinder(h = 80, r = 8, center = true);
color("orange") {
  translate([0, -35, 0]) rotate([90, 0, 0]) cylinder(h = 2, r = 10, center = true);
  translate([0, -25, 0]) rotate([90, 0, 0]) cylinder(h = 2, r = 10, center = true);
  translate([0, -15, 0]) rotate([90, 0, 0]) cylinder(h = 2, r = 10, center = true);
  translate([0, -5, 0]) rotate([90, 0, 0]) cylinder(h = 2, r = 10, center = true);
  translate([0, 5, 0]) rotate([90, 0, 0]) cylinder(h = 2, r = 10, center = true);
  translate([0, 15, 0]) rotate([90, 0, 0]) cylinder(h = 2, r = 10, center = true);
  translate([0, 25, 0]) rotate([90, 0, 0]) cylinder(h = 2, r = 10, center = true);
  translate([0, 35, 0]) rotate([90, 0, 0]) cylinder(h = 2, r = 10, center = true);
}`,
  },
  {
    id: 'machined-plate-csg',
    name: 'Plaque usinée (CSG)',
    description:
      'Vraie soustraction de solides : quatre perçages traversants et une poche fraisée dans une plaque.',
    license: 'Original KINETIX LAB · noyau manifold-3d (Apache-2.0)',
    note: 'Volume réel du solide percé : ce n’est pas une validation d’usinage.',
    source: `// difference() est évaluée par le noyau CSG : le volume est celui du solide réel.
difference() {
  union() {
    color([0.55, 0.62, 0.70]) cube([90, 60, 10], center = true);
    translate([0, 0, 14]) color([0.40, 0.55, 0.72]) cube([90, 10, 18], center = true);
  }
  // Quatre perçages Ø9 traversant la plaque.
  translate([-32, -18, 0]) cylinder(h = 60, r = 4.5, center = true);
  translate([32, -18, 0]) cylinder(h = 60, r = 4.5, center = true);
  translate([-32, 18, 0]) cylinder(h = 60, r = 4.5, center = true);
  translate([32, 18, 0]) cylinder(h = 60, r = 4.5, center = true);
  // Poche centrale de 50 × 26 × 6.
  translate([0, 0, 3]) cube([50, 26, 6], center = true);
}`,
  },
] as const;

export type CadPreset = (typeof CAD_PRESETS)[number];
