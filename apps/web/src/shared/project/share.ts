import {
  type KinetixProject,
  KinetixProjectSchema,
  type ProjectData,
  ProjectDataSchema,
  projectDataOf,
} from './model';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(value: string): string {
  const bytes = encoder.encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return decoder.decode(bytes);
}

/** Le lien transporte seulement l'état courant, pas les snapshots ni les préférences locales. */
export function encodeSharedProject(project: KinetixProject): string {
  return toBase64Url(JSON.stringify(projectDataOf(project)));
}

export function decodeSharedProject(value: string): KinetixProject {
  const parsed = ProjectDataSchema.safeParse(JSON.parse(fromBase64Url(value)));
  if (!parsed.success) throw new Error('Le lien de partage ne contient pas un projet Kinetix valide.');
  return { ...parsed.data, snapshots: [] };
}

export function sharedProjectPath(project: KinetixProject): string {
  return `/workbench?project=${encodeURIComponent(encodeSharedProject(project))}`;
}

export function parseSharedProjectPath(path: string): KinetixProject {
  const url = new URL(path, 'https://kinetix.local');
  const value = url.searchParams.get('project');
  if (!value) throw new Error('Le lien ne contient aucun paramètre project.');
  const parsed = KinetixProjectSchema.safeParse(decodeSharedProject(value));
  if (!parsed.success) throw new Error('Le projet partagé est invalide.');
  return parsed.data;
}

export interface ProjectDiffEntry {
  path: string;
  before: string;
  after: string;
}

const display = (value: unknown): string => {
  if (value === undefined) return 'absent';
  const json = JSON.stringify(value);
  return json === undefined ? String(value) : json;
};

function comparable(data: ProjectData): Record<string, unknown> {
  const { metadata, ...rest } = data;
  const { updatedAt: _updatedAt, ...stableMetadata } = metadata;
  return { ...rest, metadata: stableMetadata };
}

/** Diff déterministe, lisible dans l’interface et utilisable dans les tests. */
export function diffProjects(
  left: KinetixProject | ProjectData,
  right: KinetixProject | ProjectData,
): ProjectDiffEntry[] {
  const a = comparable('snapshots' in left ? projectDataOf(left) : left);
  const b = comparable('snapshots' in right ? projectDataOf(right) : right);
  const entries: ProjectDiffEntry[] = [];
  const walk = (before: unknown, after: unknown, path: string): void => {
    if (Object.is(before, after)) return;
    if (entries.length >= 200) return;
    const object = (value: unknown): value is Record<string, unknown> =>
      typeof value === 'object' && value !== null && !Array.isArray(value);
    if (object(before) && object(after)) {
      const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
      for (const key of keys) walk(before[key], after[key], path ? `${path}.${key}` : key);
      return;
    }
    if (Array.isArray(before) && Array.isArray(after)) {
      const length = Math.max(before.length, after.length);
      for (let index = 0; index < length; index += 1) {
        walk(before[index], after[index], `${path}[${index}]`);
      }
      return;
    }
    entries.push({ path: path || 'racine', before: display(before), after: display(after) });
  };
  walk(a, b, '');
  return entries;
}
