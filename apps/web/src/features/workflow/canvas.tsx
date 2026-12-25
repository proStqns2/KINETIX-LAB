import type { Workflow } from '@kinetix/agents-core';
import {
  Background,
  BackgroundVariant,
  type Connection,
  Controls,
  type Edge,
  ReactFlow,
  ReactFlowProvider,
  type Rect,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
  type Viewport,
} from '@xyflow/react';
import { type Ref, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import '@xyflow/react/dist/style.css';
import './canvas.css';
import { connect, type FlowNode, type NodeStatus, toFlowEdges, toFlowNodes } from './graph';
import { NODE_TYPES } from './nodes';

export interface CanvasHandle {
  /** Point du graphe situé au bas de la zone visible, où déposer un nouveau nœud. */
  dropPoint: () => { x: number; y: number };
}

interface CanvasProps {
  ref: Ref<CanvasHandle>;
  workflow: Workflow;
  /** Nœud ouvert dans l'inspecteur : il reste visible quand le panneau réduit le canevas. */
  selected: string | null;
  status: ReadonlyMap<string, NodeStatus>;
  onChange: (workflow: Workflow) => void;
  onSelect: (nodeId: string | null) => void;
  onRejected: () => void;
}

/** À ce zoom, le plus petit texte du canevas (14 px) en mesure 12. */
const READABLE = 12 / 14;
const MARGIN = 20;

/** Cadre tout le flux s'il reste lisible, sinon son début : le reste s'atteint en déplaçant le canevas. */
function framing(bounds: Rect, view: { width: number; height: number }): Viewport {
  const fit = Math.min((view.width - 2 * MARGIN) / bounds.width, (view.height - 2 * MARGIN) / bounds.height);
  const zoom = Math.min(1, Math.max(READABLE, fit));
  const place = (start: number, size: number, room: number) =>
    Math.max(MARGIN, (room - size * zoom) / 2) - start * zoom;
  return {
    x: place(bounds.x, bounds.width, view.width),
    y: place(bounds.y, bounds.height, view.height),
    zoom,
  };
}

/** Chargé à la demande : React Flow pèse plus que tout le reste de la page. */
export default function Canvas(props: CanvasProps) {
  return (
    <ReactFlowProvider>
      <Graph {...props} />
    </ReactFlowProvider>
  );
}

/** Vue du workflow. Le magasin reste la source ; seuls les déplacements en cours vivent ici. */
function Graph({ ref, workflow, selected, status, onChange, onSelect, onRejected }: CanvasProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(toFlowNodes(workflow, status, []));
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const { screenToFlowPosition, flowToScreenPosition, getNode, getNodesBounds, getViewport, setViewport } =
    useReactFlow();
  const measured = useNodesInitialized();
  const frame = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => ({
    dropPoint: () => {
      const box = frame.current?.getBoundingClientRect() ?? new DOMRect();
      return screenToFlowPosition({ x: box.x + box.width / 2 - 80, y: box.y + box.height * 0.7 });
    },
  }));

  useEffect(
    () => setNodes((previous) => toFlowNodes(workflow, status, previous)),
    [workflow, status, setNodes],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: recadrer seulement quand on change de workflow
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const box = frame.current?.getBoundingClientRect();
      if (measured && box) void setViewport(framing(getNodesBounds(workflow.nodes.map((n) => n.id)), box));
    });
    return () => cancelAnimationFrame(id);
  }, [workflow.id, measured, setViewport]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const node = selected && getNode(selected);
      const box = frame.current?.getBoundingClientRect();
      if (!node || !box) return;
      const right = flowToScreenPosition({ x: node.position.x + (node.measured?.width ?? 208), y: 0 }).x;
      const hidden = right + 24 - box.right;
      const view = getViewport();
      if (hidden > 0) void setViewport({ ...view, x: view.x - hidden });
    });
    return () => cancelAnimationFrame(id);
  }, [selected, getNode, getViewport, setViewport, flowToScreenPosition]);

  const edges = useMemo(
    () => toFlowEdges(workflow, status).map((e) => ({ ...e, selected: e.id === selectedEdge })),
    [workflow, status, selectedEdge],
  );
  const commitPositions = (_: unknown, __: unknown, moved: FlowNode[]) => {
    const at = new Map(
      moved.map((n) => [n.id, { x: Math.round(n.position.x), y: Math.round(n.position.y) }]),
    );
    onChange({
      ...workflow,
      nodes: workflow.nodes.map((n) => ({ ...n, position: at.get(n.id) ?? n.position })),
    });
  };
  const remove = ({ nodes: gone, edges: cut }: { nodes: FlowNode[]; edges: Edge[] }) => {
    const ids = new Set(gone.map((n) => n.id));
    const edgeIds = new Set(cut.map((e) => e.id));
    onChange({
      ...workflow,
      nodes: workflow.nodes.filter((n) => !ids.has(n.id)),
      edges: workflow.edges.filter((e) => !edgeIds.has(e.id) && !ids.has(e.source) && !ids.has(e.target)),
    });
  };

  return (
    <ReactFlow
      ref={frame}
      nodes={nodes}
      edges={edges}
      onlyRenderVisibleElements
      nodeTypes={NODE_TYPES}
      onNodesChange={onNodesChange}
      onNodeDragStop={commitPositions}
      onDelete={remove}
      onConnect={(c: Connection) => {
        const next = connect(workflow, c);
        if (next) onChange(next);
        else onRejected();
      }}
      isValidConnection={(c) => connect(workflow, c) !== null}
      onNodeClick={(_, node) => {
        setSelectedEdge(null);
        onSelect(node.id);
      }}
      onEdgeClick={(_, edge) => setSelectedEdge(edge.id)}
      onPaneClick={() => {
        setSelectedEdge(null);
        onSelect(null);
      }}
      deleteKeyCode={['Delete', 'Backspace']}
      minZoom={0.2}
      maxZoom={1.6}
      ariaLabelConfig={{
        'controls.ariaLabel': 'Affichage du canevas',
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
