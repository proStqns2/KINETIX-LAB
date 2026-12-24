import { emptyProject } from '@kinetix/modeling-core';
import { beforeEach, describe, expect, it } from 'vitest';
import { useModeling } from './modeling';

describe('store du laboratoire', () => {
  beforeEach(() => {
    useModeling.getState().setProject(emptyProject());
    useModeling.temporal.getState().clear();
  });

  it('édite le projet sans dupliquer le store', () => {
    const id = useModeling.getState().addNode('block', { x: 12, y: 24 });
    expect(id).toBeTruthy();
    useModeling.getState().updateNode(id as string, { name: 'Manivelle' });
    expect(useModeling.getState().project.nodes[0]?.name).toBe('Manivelle');
    useModeling.getState().removeNode(id as string);
    expect(useModeling.getState().project.nodes).toHaveLength(0);
  });

  it('annule et rétablit une modification du modèle', () => {
    useModeling.getState().updateProject((project) => {
      project.projectMeta.title = 'Modèle annulable';
    });
    expect(useModeling.getState().project.projectMeta.title).toBe('Modèle annulable');
    useModeling.temporal.getState().undo();
    expect(useModeling.getState().project.projectMeta.title).not.toBe('Modèle annulable');
    useModeling.temporal.getState().redo();
    expect(useModeling.getState().project.projectMeta.title).toBe('Modèle annulable');
  });
});
