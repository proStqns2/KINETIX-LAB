import { findMechanism } from '@kinetix/domain-kinematics';
import { describe, expect, it } from 'vitest';
import {
  createDefaultProject,
  normalizeProjectMechanism,
  parseKinetixProject,
  resolveProjectModel,
  serializeKinetixProject,
} from './model';
import { decodeSharedProject, diffProjects, encodeSharedProject } from './share';

const NOW = '2026-12-23T12:00:00.000Z';

describe('KinetixProject', () => {
  it('valide et sérialise un projet complet', () => {
    const project = createDefaultProject(() => NOW);
    const parsed = parseKinetixProject(JSON.parse(serializeKinetixProject(project)));
    expect(parsed.metadata.title).toBe(project.metadata.title);
    expect(parsed.models.mechanism).toEqual(project.models.mechanism);
    expect(parsed.snapshots).toEqual([]);
  });

  it('partage uniquement l’état courant, sans snapshots', () => {
    const project = createDefaultProject(() => NOW);
    const withSnapshot = {
      ...project,
      snapshots: [{ id: 's1', name: 'Avant', createdAt: NOW, data: { ...project, snapshots: [] } }],
    };
    const decoded = decodeSharedProject(encodeSharedProject(withSnapshot));
    expect(decoded.snapshots).toEqual([]);
    expect(decoded.models.circuit).toEqual(project.models.circuit);
  });

  it('calcule un diff stable en ignorant la date de mise à jour', () => {
    const project = createDefaultProject(() => NOW);
    const later = {
      ...project,
      metadata: { ...project.metadata, updatedAt: '2026-12-23T13:00:00.000Z' },
    };
    expect(diffProjects(project, later)).toEqual([]);
    const renamed = {
      ...later,
      metadata: { ...later.metadata, title: 'Nouveau titre' },
    };
    expect(diffProjects(project, renamed)).toEqual([
      { path: 'metadata.title', before: '"Système mécatronique · Work & Build"', after: '"Nouveau titre"' },
    ]);
  });

  it('conserve la compatibilité de l’ancien identifiant sans masquer un mécanisme inconnu', () => {
    expect(findMechanism('plateforme-guillesee')?.id).toBe('plateforme-double-glissiere');
    const normalized = normalizeProjectMechanism({ id: 'plateforme-guillesee', params: {} });
    expect('id' in normalized && normalized.id).toBe('plateforme-double-glissiere');
    expect(() => resolveProjectModel({ id: 'mecanisme-inconnu', params: {} })).toThrow(/inconnu/);
  });

  it('rejette un document malformé avec un message exploitable', () => {
    expect(() => parseKinetixProject({ format: 'autre' })).toThrow(/KinetixProject invalide/);
    expect(() => decodeSharedProject('not-base64')).toThrow();
  });
});
