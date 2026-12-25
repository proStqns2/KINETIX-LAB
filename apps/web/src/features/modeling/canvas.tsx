import {
  type Diagnostic,
  type LabEdgeKind,
  type LabProject,
  type LabView,
  projectForView,
} from '@kinetix/modeling-core';
import {
  Background,
  BackgroundVariant,
  type Connection,
  Controls,
  type Edge,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
} from '@xyflow/react';
import { memo, useEffect, useMemo } from 'react';
import '@xyflow/react/dist/style.css';
import { canConnect, type ModelingFlowNode, toFlowEdges, toFlowNodes } from './graph';
import { NODE_TYPES } from './nodes';

export interface ModelingCanvasProps {
  project: LabProject;
  view: LabView;
  diagnostics: readonly Diagnostic[];
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  connectionKind: LabEdgeKind;
  onChange: (project: LabProject) => void;
  onSelectNode: (id: string | null) => void;
  onSelectEdge: (id: string | null) => void;
  onConnect: (kind: LabEdgeKind, source: string, target: string) => void;
  onRejected: () => void;
}

/** Canvas lazy et mémoïsé ; les nœuds et arêtes ne sont recalculés que si leur source change. */
export const ModelingCanvas = memo(function ModelingCanvas(props: ModelingCanvasProps) {
  return (
    <ReactFlowProvider>
      <Graph {...props} />
    </ReactFlowProvider>
  );
});

function Graph({
  project,
  view,
  diagnostics,
  selectedNodeId,
  selectedEdgeId,
  connectionKind,
  onChange,
  onSelectNode,
  onSelectEdge,
  onConnect,
  onRejected,
}: ModelingCanvasProps) {
  const displayed = useMemo(() => projectForView(project, view), [project, view]);
  const initial = useMemo(
    () => toFlowNodes(displayed, diagnostics, selectedNodeId),
    [displayed, diagnostics, selectedNodeId],
  );
  const [nodes, setNodes, onNodesChange] = useNodesState<ModelingFlowNode>(initial);
  useEffect(
    () => setNodes(toFlowNodes(displayed, diagnostics, selectedNodeId)),
    [displayed, diagnostics, selectedNodeId, setNodes],
  );
  const edges = useMemo(() => toFlowEdges(displayed, selectedEdgeId), [displayed, selectedEdgeId]);

  const commitPositions = (_: unknown, __: unknown, moved: ModelingFlowNode[]) => {
    const positions = new Map(moved.map((node) => [node.id, node.position]));
    onChange({
      ...project,
      nodes: project.nodes.map((node) => ({ ...node, position: positions.get(node.id) ?? node.position })),
    });
  };

  const remove = ({ nodes: gone, edges: cut }: { nodes: ModelingFlowNode[]; edges: Edge[] }) => {
    const nodeIds = new Set(gone.map((node) => node.id));
    const edgeIds = new Set(cut.map((edge) => edge.id));
    onChange({
      ...project,
      nodes: project.nodes.filter((node) => !nodeIds.has(node.id)),
      edges: project.edges.filter(
        (edge) => !edgeIds.has(edge.id) && !nodeIds.has(edge.source) && !nodeIds.has(edge.target),
      ),
    });
    onSelectNode(null);
    onSelectEdge(null);
  };

  const connect = (connection: Connection) => {
    if (!canConnect(project, connection) || !connection.source || !connection.target) {
      onRejected();
      return;
    }
    onConnect(connectionKind, connection.source, connection.target);
  };

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onlyRenderVisibleElements
      nodeTypes={NODE_TYPES}
      onNodesChange={onNodesChange}
      onNodeDragStop={commitPositions}
      onDelete={remove}
      onConnect={connect}
      isValidConnection={(connection) => canConnect(project, connection)}
      onNodeClick={(_, node) => {
        onSelectEdge(null);
        onSelectNode(node.id);
      }}
      onEdgeClick={(_, edge) => {
        onSelectNode(null);
        onSelectEdge(edge.id);
      }}
      onPaneClick={() => {
        onSelectNode(null);
        onSelectEdge(null);
      }}
      deleteKeyCode={['Delete', 'Backspace']}
      minZoom={0.2}
      maxZoom={1.8}
      fitView
      fitViewOptions={{ padding: 0.12 }}
      ariaLabelConfig={{
        'controls.ariaLabel': 'Affichage du canevas SysML ou UML',
        'controls.zoomIn.ariaLabel': 'Zoomer',
        'controls.zoomOut.ariaLabel': 'Dézoomer',
        'controls.fitView.ariaLabel': 'Tout afficher',
      }}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.3} color="var(--k-line-strong)" />
      <Controls showInteractive={false} position="bottom-left" />
    </ReactFlow>
  );
}
