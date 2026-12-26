import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { DEFAULT_MATERIAL_ID, materialPreset } from './materials';
import { type CadModel, type CadPart, type PrimitiveKind, parseCadModel, type Vec3 } from './model';

type ScadValue = number | number[] | string | boolean;

type Token = {
  type: 'number' | 'identifier' | 'string' | 'punctuation';
  value: string;
  position: number;
};

type Argument = { name?: string; value: ScadValue };

type Context = {
  matrix: Matrix4;
  color: string;
};

const MAX_SOURCE_LENGTH = 100_000;
const MAX_PARTS = 60;
const DEFAULT_COLOR = '#38bdf8';

const NAMED_COLORS: Readonly<Record<string, string>> = {
  black: '#000000',
  blue: '#0000ff',
  cyan: '#00ffff',
  gray: '#808080',
  green: '#00ff00',
  grey: '#808080',
  magenta: '#ff00ff',
  orange: '#ffa500',
  purple: '#800080',
  red: '#ff0000',
  white: '#ffffff',
  yellow: '#ffff00',
};

const UNSUPPORTED_MODULES = new Set([
  'difference',
  'intersection',
  'hull',
  'minkowski',
  'linear_extrude',
  'rotate_extrude',
  'import',
  'include',
  'use',
  'for',
  'if',
  'module',
  'function',
]);

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    if (char === undefined) break;
    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    if (char === '/' && source[index + 1] === '/') {
      const end = source.indexOf('\n', index + 2);
      index = end === -1 ? source.length : end + 1;
      continue;
    }
    if (char === '/' && source[index + 1] === '*') {
      const end = source.indexOf('*/', index + 2);
      if (end === -1) throw new Error('Commentaire OpenSCAD non terminé.');
      index = end + 2;
      continue;
    }
    const rest = source.slice(index);
    const number = rest.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
    if (number) {
      tokens.push({ type: 'number', value: number[0], position: index });
      index += number[0].length;
      continue;
    }
    const identifier = rest.match(/^[A-Za-z_$][A-Za-z0-9_$]*/);
    if (identifier) {
      tokens.push({ type: 'identifier', value: identifier[0], position: index });
      index += identifier[0].length;
      continue;
    }
    if (char === '"' || char === "'") {
      const quote = char;
      let cursor = index + 1;
      let value = '';
      let closed = false;
      while (cursor < source.length) {
        const current = source[cursor];
        if (current === '\\') {
          value += source[cursor + 1] ?? '';
          cursor += 2;
          continue;
        }
        if (current === quote) {
          closed = true;
          cursor += 1;
          break;
        }
        value += current;
        cursor += 1;
      }
      if (!closed) throw new Error('Chaîne OpenSCAD non terminée.');
      tokens.push({ type: 'string', value, position: index });
      index = cursor;
      continue;
    }
    if ('[](){},;=+-*/'.includes(char)) {
      tokens.push({ type: 'punctuation', value: char, position: index });
      index += 1;
      continue;
    }
    throw new Error(`Caractère non supporté dans OpenSCAD : « ${char} ».`);
  }
  return tokens;
}

function asNumber(value: ScadValue | undefined, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${label} doit être un nombre.`);
  return value;
}

function asVector(value: ScadValue | undefined, label: string, length = 3): number[] {
  if (typeof value === 'number' && Number.isFinite(value)) return Array.from({ length }, () => value);
  if (!Array.isArray(value) || value.length !== length || value.some((item) => typeof item !== 'number')) {
    throw new Error(`${label} doit être un vecteur de ${length} nombres.`);
  }
  return value as number[];
}

function asBoolean(value: ScadValue | undefined, label: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`${label} doit être true ou false.`);
  return value;
}

function argument(args: readonly Argument[], name: string, index: number): ScadValue | undefined {
  const named = args.find((item) => item.name === name)?.value;
  if (named !== undefined) return named;
  return args.filter((item) => item.name === undefined)[index]?.value;
}

function colorValue(value: ScadValue | undefined): string {
  if (typeof value === 'string') {
    const named = NAMED_COLORS[value.toLowerCase()];
    if (named) return named;
    if (/^#[0-9A-Fa-f]{6}$/.test(value)) return value.toLowerCase();
    throw new Error(`Couleur OpenSCAD non supportée : ${value}.`);
  }
  if (!Array.isArray(value) || value.length < 3)
    throw new Error('color attend une chaîne ou un vecteur RGB.');
  const channels = value.slice(0, 3).map((channel) => asNumber(channel, 'Canal RGB'));
  if (channels.some((channel) => channel < 0 || channel > 1)) {
    throw new Error('Les canaux RGB OpenSCAD doivent être compris entre 0 et 1.');
  }
  return `#${channels
    .map((channel) =>
      Math.round(channel * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

function clean(value: number): number {
  return Math.abs(value) < 1e-10 ? 0 : Number(value.toFixed(10));
}

function cleanVector(vector: Vector3): Vec3 {
  return [clean(vector.x), clean(vector.y), clean(vector.z)];
}

/** Compose les transformations OpenSCAD avec les transformations TRS du modèle CAO. */
function applyMatrix(matrix: Matrix4, part: CadPart): CadPart {
  const local = new Matrix4().compose(
    new Vector3(...part.position),
    new Quaternion().setFromEuler(new Euler(...part.rotation, 'XYZ')),
    new Vector3(...part.scale),
  );
  const world = new Matrix4().multiplyMatrices(matrix, local);
  const position = new Vector3();
  const quaternion = new Quaternion();
  const scale = new Vector3();
  world.decompose(position, quaternion, scale);
  const euler = new Euler().setFromQuaternion(quaternion, 'XYZ');
  return {
    ...part,
    position: cleanVector(position),
    rotation: [clean(euler.x), clean(euler.y), clean(euler.z)],
    scale: cleanVector(scale),
  };
}

class ScadParser {
  private readonly tokens: Token[];
  private index = 0;
  private readonly variables = new Map<string, ScadValue>();
  private partSequence = 0;

  constructor(source: string) {
    if (source.length > MAX_SOURCE_LENGTH) throw new Error('Le script OpenSCAD est trop long.');
    this.tokens = tokenize(source);
  }

  parse(): CadModel {
    const parts = this.parseStatements({ matrix: new Matrix4(), color: DEFAULT_COLOR }, false);
    if (parts.length === 0) throw new Error('Le script OpenSCAD ne contient aucune pièce.');
    return parseCadModel({ name: 'Modèle OpenSCAD', parts });
  }

  private current(): Token | undefined {
    return this.tokens[this.index];
  }

  private peek(value: string): boolean {
    return this.current()?.value === value;
  }

  private next(): Token {
    const token = this.current();
    if (!token) throw new Error('Fin de script OpenSCAD inattendue.');
    this.index += 1;
    return token;
  }

  private expect(value: string): Token {
    const token = this.next();
    if (token.value !== value) throw new Error(`Attendu « ${value} », reçu « ${token.value} ».`);
    return token;
  }

  private parseStatements(context: Context, nested: boolean): CadPart[] {
    const parts: CadPart[] = [];
    while (this.current()) {
      if (nested && this.peek('}')) {
        this.next();
        if (this.peek(';')) this.next();
        return parts;
      }
      if (this.peek(';')) {
        this.next();
        continue;
      }
      parts.push(...this.parseStatement(context));
      if (parts.length > MAX_PARTS) throw new Error(`Un modèle OpenSCAD est limité à ${MAX_PARTS} pièces.`);
    }
    if (nested) throw new Error('Accolade fermante OpenSCAD manquante.');
    return parts;
  }

  private parseStatement(context: Context): CadPart[] {
    const token = this.current();
    if (!token) return [];
    if (token.value === '{') {
      this.next();
      return this.parseStatements(context, true);
    }
    if (token.type !== 'identifier') throw new Error(`Instruction OpenSCAD inattendue : ${token.value}.`);
    const name = token.value;
    const following = this.tokens[this.index + 1]?.value;
    if (following === '=') return this.parseAssignment();
    if (name === 'echo' && following === '(') {
      this.next();
      this.skipCall();
      if (this.peek(';')) this.next();
      return [];
    }
    if (following !== '(') throw new Error(`Instruction OpenSCAD non supportée : ${name}.`);
    return this.parseModule(name, context);
  }

  private parseAssignment(): CadPart[] {
    const name = this.next().value;
    this.expect('=');
    const value = this.parseExpression();
    this.expect(';');
    if (!name.startsWith('$')) this.variables.set(name, value);
    return [];
  }

  private skipCall(): void {
    this.expect('(');
    let depth = 1;
    while (this.current() && depth > 0) {
      const token = this.next();
      if (token.type === 'punctuation' && token.value === '(') depth += 1;
      if (token.type === 'punctuation' && token.value === ')') depth -= 1;
    }
    if (depth !== 0) throw new Error('Appel OpenSCAD non terminé.');
  }

  private parseModule(name: string, context: Context): CadPart[] {
    this.next();
    this.expect('(');
    const args = this.parseArguments();
    this.expect(')');
    if (UNSUPPORTED_MODULES.has(name)) {
      throw new Error(`L’opération OpenSCAD « ${name} » n’est pas supportée par ce sous-ensemble sûr.`);
    }
    if (name === 'union' || name === 'group') {
      if (args.length > 0) throw new Error(`${name} n’accepte aucun argument.`);
      return this.parseChild(context);
    }
    if (name === 'translate' || name === 'rotate' || name === 'scale') {
      const matrix = this.transformation(name, args);
      return this.parseChild({ ...context, matrix: context.matrix.clone().multiply(matrix) });
    }
    if (name === 'color') {
      if (args.length !== 1) throw new Error('color attend exactement une couleur.');
      return this.parseChild({ ...context, color: colorValue(args[0]?.value) });
    }
    if (name === 'cube' || name === 'cylinder' || name === 'sphere') {
      return [this.primitive(name, args, context)];
    }
    throw new Error(`Module OpenSCAD non supporté : ${name}.`);
  }

  private parseChild(context: Context): CadPart[] {
    if (this.peek('{')) {
      this.next();
      return this.parseStatements(context, true);
    }
    if (!this.current()) throw new Error('Bloc OpenSCAD vide ou incomplet.');
    if (this.peek(';')) {
      this.next();
      return [];
    }
    return this.parseStatement(context);
  }

  private transformation(name: string, args: readonly Argument[]): Matrix4 {
    if (name === 'translate') {
      const vector = asVector(argument(args, 'v', 0), 'translate');
      return new Matrix4().makeTranslation(vector[0] ?? 0, vector[1] ?? 0, vector[2] ?? 0);
    }
    if (name === 'rotate') {
      const vector = asVector(argument(args, 'a', 0), 'rotate').map((value) => (value * Math.PI) / 180);
      return new Matrix4().makeRotationFromEuler(
        new Euler(vector[0] ?? 0, vector[1] ?? 0, vector[2] ?? 0, 'XYZ'),
      );
    }
    const vector = asVector(argument(args, 'v', 0), 'scale');
    if (vector.some((value) => value <= 0))
      throw new Error('scale attend des facteurs strictement positifs.');
    return new Matrix4().makeScale(vector[0] ?? 1, vector[1] ?? 1, vector[2] ?? 1);
  }

  private primitive(
    name: 'cube' | 'cylinder' | 'sphere',
    args: readonly Argument[],
    context: Context,
  ): CadPart {
    const material = materialPreset(DEFAULT_MATERIAL_ID);
    const sequence = ++this.partSequence;
    const kind: PrimitiveKind = name === 'cube' ? 'box' : name;
    let dimensions: CadPart['dimensions'];
    let position: Vec3 = [0, 0, 0];
    let rotation: Vec3 = [0, 0, 0];
    if (name === 'cube') {
      const size = asVector(argument(args, 'size', 0) ?? 1, 'cube size');
      const center = asBoolean(argument(args, 'center', 1) ?? false, 'cube center');
      const [width = 1, height = 1, depth = 1] = size;
      dimensions = { width, height, depth, radius: Math.min(width, height, depth) / 2 };
      if (!center) position = [width / 2, height / 2, depth / 2];
    } else if (name === 'cylinder') {
      const height = asNumber(argument(args, 'h', 0) ?? 1, 'cylinder h');
      const r1 = asNumber(argument(args, 'r1', 1) ?? argument(args, 'r', 1) ?? 1, 'cylinder r1');
      const r2 = asNumber(argument(args, 'r2', 2) ?? r1, 'cylinder r2');
      if (height <= 0 || r1 <= 0 || r2 <= 0)
        throw new Error('Les dimensions du cylindre doivent être positives.');
      if (Math.abs(r1 - r2) > 1e-9) throw new Error('Le cylindre conique (r1 ≠ r2) n’est pas supporté.');
      const center = asBoolean(argument(args, 'center', 3) ?? false, 'cylinder center');
      dimensions = { width: 2 * r1, height, depth: 2 * r1, radius: r1 };
      position = center ? [0, 0, 0] : [0, 0, height / 2];
      // Le cylindre CAO est aligné sur Y ; OpenSCAD l’aligne sur Z.
      rotation = [Math.PI / 2, 0, 0];
    } else {
      const radius = asNumber(argument(args, 'r', 0) ?? 1, 'sphere r');
      if (radius <= 0) throw new Error('Le rayon de la sphère doit être positif.');
      const center = asBoolean(argument(args, 'center', 1) ?? false, 'sphere center');
      dimensions = { width: 2 * radius, height: 2 * radius, depth: 2 * radius, radius };
      position = center ? [0, 0, 0] : [0, 0, radius];
    }
    const part: CadPart = {
      id: `scad-${sequence}`,
      name: `${kind === 'box' ? 'Cube' : kind === 'cylinder' ? 'Cylindre' : 'Sphère'} ${sequence}`,
      kind,
      position,
      rotation,
      scale: [1, 1, 1],
      color: context.color,
      dimensions,
      materialId: material.id,
      densityKgM3: material.densityKgM3,
      roughness: material.roughness,
      metalness: material.metalness,
      visible: true,
      suppressed: false,
      explode: 0,
    };
    return applyMatrix(context.matrix, part);
  }

  private parseArguments(): Argument[] {
    const args: Argument[] = [];
    if (this.peek(')')) return args;
    while (this.current()) {
      let name: string | undefined;
      if (this.current()?.type === 'identifier' && this.tokens[this.index + 1]?.value === '=') {
        name = this.next().value;
        this.next();
      }
      args.push({ ...(name ? { name } : {}), value: this.parseExpression() });
      if (this.peek(')')) break;
      this.expect(',');
    }
    return args;
  }

  private parseExpression(): ScadValue {
    return this.parseAdditive();
  }

  private parseAdditive(): ScadValue {
    let left = this.parseMultiplicative();
    while (this.peek('+') || this.peek('-')) {
      const operator = this.next().value;
      const right = this.parseMultiplicative();
      if (typeof left !== 'number' || typeof right !== 'number') {
        throw new Error('Les opérations arithmétiques OpenSCAD sont limitées aux nombres.');
      }
      left = operator === '+' ? left + right : left - right;
    }
    return left;
  }

  private parseMultiplicative(): ScadValue {
    let left = this.parseUnary();
    while (this.peek('*') || this.peek('/')) {
      const operator = this.next().value;
      const right = this.parseUnary();
      if (typeof left !== 'number' || typeof right !== 'number') {
        throw new Error('Les opérations arithmétiques OpenSCAD sont limitées aux nombres.');
      }
      if (operator === '/' && right === 0) throw new Error('Division par zéro dans OpenSCAD.');
      left = operator === '*' ? left * right : left / right;
    }
    return left;
  }

  private parseUnary(): ScadValue {
    if (this.peek('-')) {
      this.next();
      const value = this.parseUnary();
      return typeof value === 'number' ? -value : value;
    }
    if (this.peek('+')) {
      this.next();
      return this.parseUnary();
    }
    return this.parsePrimary();
  }

  private parsePrimary(): ScadValue {
    const token = this.next();
    if (token.type === 'number') return Number(token.value);
    if (token.type === 'string') return token.value;
    if (token.value === '[') {
      const values: number[] = [];
      if (!this.peek(']')) {
        while (this.current()) {
          values.push(asNumber(this.parseExpression(), 'Élément de vecteur'));
          if (this.peek(']')) break;
          this.expect(',');
        }
      }
      this.expect(']');
      return values;
    }
    if (token.value === '(') {
      const value = this.parseExpression();
      this.expect(')');
      return value;
    }
    if (token.type === 'identifier') {
      if (token.value === 'true') return true;
      if (token.value === 'false') return false;
      const value = this.variables.get(token.value);
      if (value !== undefined) return value;
      throw new Error(`Variable ou fonction OpenSCAD non supportée : ${token.value}.`);
    }
    throw new Error(`Expression OpenSCAD inattendue : ${token.value}.`);
  }
}

/** Parse uniquement le sous-ensemble documenté ; aucun code OpenSCAD arbitraire n’est exécuté. */
export function parseScadModel(source: string): CadModel {
  return new ScadParser(source).parse();
}
