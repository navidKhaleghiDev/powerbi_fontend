import '@xyflow/react/dist/style.css';

import {
  Background,
  BaseEdge,
  Controls,
  Handle,
  Position,
  ReactFlow,
  getBezierPath,
  useNodesState,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import { KeyRound, Table2 } from 'lucide-react';
import { useMemo } from 'react';
import { useLocale } from 'use-intl';

import type { SemanticRelation } from './SemanticRelationshipGraph';

type TableInfo = { name: string; columns: { name: string; type: string }[] };
type KeyField = { name: string; type: string; foreign: boolean; referenced: boolean };
type EntityNode = Node<
  { label: string; fields: KeyField[]; focus: boolean; muted: boolean; showTypes: boolean },
  'entity'
>;
type RelationEdge = Edge<
  { relation: SemanticRelation; focus: boolean; muted: boolean; showCardinality: boolean },
  'relation'
>;
const NODE_WIDTH = 242;
const HEADER_HEIGHT = 38;
const FIELD_HEIGHT = 30;
const ROW_GAP = 62;
const COLUMN_GAP = 140;

function Entity({ data }: NodeProps<EntityNode>) {
  return (
    <div
      className="relative w-[242px] overflow-visible rounded-lg border border-[#aec5e4] bg-white text-[#233e64] shadow-[0_5px_16px_#173a6918] transition-[opacity,box-shadow] duration-200 ease-[ease] data-[focus=true]:border-[#1d67c5] data-[focus=true]:shadow-[0_0_0_2px_#78aeef66,0_6px_16px_#173a6924] data-[muted=true]:opacity-35"
      data-focus={data.focus}
      data-muted={data.muted}
    >
      <div className="flex h-9.5 items-center gap-[0.55rem] rounded-t-lg border-b border-[#dce5f1] bg-[#eaf3ff] px-3 text-[0.79rem] font-bold [&_bdi]:min-w-0 [&_bdi]:truncate [&_svg]:flex-none [&_svg]:text-[#3974bd]">
        <Table2 size={15} aria-hidden />
        <bdi title={data.label}>{data.label}</bdi>
      </div>
      {data.fields.map((field, index) => (
        <div
          className="flex h-7.5 items-center gap-[0.45rem] border-b border-[#edf1f7] px-[0.65rem] text-[0.73rem] last:border-b-0 [&_bdi]:min-w-0 [&_bdi]:flex-1 [&_bdi]:truncate [&_small]:max-w-[5.2rem] [&_small]:truncate [&_small]:text-[#77869a]"
          key={field.name}
        >
          <Handle
            type="target"
            position={Position.Left}
            id={`in:${field.name}`}
            isConnectable={false}
            style={{ top: HEADER_HEIGHT + index * FIELD_HEIGHT + FIELD_HEIGHT / 2 }}
          />
          <span className="grid w-[1.15rem] flex-none place-items-center text-[0.58rem] font-extrabold text-[#2f70bd]">
            {field.foreign ? (
              'FK'
            ) : field.referenced ? (
              <KeyRound size={12} aria-label="Referenced key" />
            ) : (
              ''
            )}
          </span>
          <bdi title={field.name}>{field.name}</bdi>
          {data.showTypes && <small title={field.type}>{field.type}</small>}
          <Handle
            type="source"
            position={Position.Right}
            id={`out:${field.name}`}
            isConnectable={false}
            style={{ top: HEADER_HEIGHT + index * FIELD_HEIGHT + FIELD_HEIGHT / 2 }}
          />
        </div>
      ))}
    </div>
  );
}

function Relation({
  id,
  data,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
}: EdgeProps<RelationEdge>) {
  const self = data?.relation.from === data?.relation.to;
  const [normalPath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    curvature: 0.32,
  });
  const path = self
    ? `M ${sourceX} ${sourceY} C ${sourceX + 75} ${sourceY - 105}, ${targetX - 75} ${targetY - 105}, ${targetX} ${targetY}`
    : normalPath;
  const x = self ? (sourceX + targetX) / 2 : labelX;
  const y = self ? Math.min(sourceY, targetY) - 74 : labelY;
  return (
    <g
      className="group/edge transition-opacity duration-200 ease-[ease] data-[muted=true]:opacity-[0.22]"
      data-focus={data?.focus}
      data-muted={data?.muted}
    >
      <BaseEdge id={id} path={path} className="stroke-[#2e68bc]! stroke-2!" interactionWidth={22} />
      <path
        d={path}
        className="pointer-events-none animate-[nb-semantic-flow_3.2s_linear_infinite] fill-none stroke-[#65d3f5] stroke-[3] opacity-[0.58] [filter:drop-shadow(0_0_3px_#40bce7)] [stroke-dasharray:16_180] [stroke-linecap:round] group-hover/edge:stroke-[4] group-hover/edge:opacity-100 group-data-[focus=true]/edge:stroke-[4] group-data-[focus=true]/edge:opacity-100 motion-reduce:animate-none motion-reduce:opacity-25! motion-reduce:filter-none motion-reduce:[stroke-dasharray:none]"
        aria-hidden="true"
      />
      <circle cx={x} cy={y} r={13} className="fill-white stroke-[#2e68bc] stroke-2" />
      <text
        x={x}
        y={y + 3}
        textAnchor="middle"
        className="pointer-events-none fill-[#245cba] text-[8px] font-extrabold"
      >
        FK
      </text>
      {data?.showCardinality && (
        <>
          <text
            x={sourceX + 16}
            y={sourceY - 9}
            className="pointer-events-none fill-[#255a9c] text-[10px] font-extrabold"
          >
            1?
          </text>
          <text
            x={targetX - 20}
            y={targetY - 9}
            className="pointer-events-none fill-[#255a9c] text-[10px] font-extrabold"
          >
            N?
          </text>
        </>
      )}
    </g>
  );
}

const nodeTypes = { entity: Entity };
const edgeTypes = { relation: Relation };

function buildGraph(relations: SemanticRelation[], tables: TableInfo[]) {
  const names = [...new Set(relations.flatMap(({ from, to }) => [from, to]))];
  const metadata = new Map(tables.map((table) => [table.name, table]));
  const fields = new Map<string, KeyField[]>();
  const neighbours = new Map(names.map((name) => [name, new Set<string>()]));
  const children = new Map(names.map((name) => [name, new Set<string>()]));
  const addField = (tableName: string, fieldName: string, role: 'foreign' | 'referenced') => {
    if (!fieldName) return;
    const list = fields.get(tableName) ?? [];
    const existing = list.find((field) => field.name === fieldName);
    if (existing) existing[role] = true;
    else
      list.push({
        name: fieldName,
        type:
          metadata.get(tableName)?.columns.find((column) => column.name === fieldName)?.type ?? '',
        foreign: role === 'foreign',
        referenced: role === 'referenced',
      });
    fields.set(tableName, list);
  };
  relations.forEach((relation) => {
    addField(relation.from, relation.fromColumn, 'foreign');
    addField(relation.to, relation.toColumn, 'referenced');
    if (relation.from === relation.to) return;
    neighbours.get(relation.from)?.add(relation.to);
    neighbours.get(relation.to)?.add(relation.from);
    children.get(relation.to)?.add(relation.from);
  });
  const positions = new Map<string, { x: number; y: number }>();
  const remaining = new Set(names);
  let verticalOffset = 100;
  while (remaining.size) {
    const first = remaining.values().next().value as string;
    const component: string[] = [];
    const pending = [first];
    remaining.delete(first);
    while (pending.length) {
      const current = pending.shift();
      if (!current) break;
      component.push(current);
      for (const next of neighbours.get(current) ?? [])
        if (remaining.delete(next)) pending.push(next);
    }
    const root = [...component].sort(
      (a, b) => (children.get(b)?.size ?? 0) - (children.get(a)?.size ?? 0) || a.localeCompare(b),
    )[0];
    const depths = new Map([[root, 0]]);
    const queue = [root];
    while (queue.length) {
      const current = queue.shift();
      if (!current) break;
      for (const next of [...(neighbours.get(current) ?? [])].sort()) {
        if (depths.has(next)) continue;
        depths.set(next, (depths.get(current) ?? 0) + 1);
        queue.push(next);
      }
    }
    const layers = new Map<number, string[]>();
    component.forEach((name) => {
      const depth = depths.get(name) ?? 0;
      layers.set(depth, [...(layers.get(depth) ?? []), name]);
    });
    const nodeHeight = (name: string) =>
      HEADER_HEIGHT + Math.max(1, fields.get(name)?.length ?? 0) * FIELD_HEIGHT;
    const layerHeight = (layer: string[]) =>
      layer.reduce((sum, name) => sum + nodeHeight(name), 0) + (layer.length - 1) * ROW_GAP;
    const height = Math.max(...[...layers.values()].map(layerHeight));
    layers.forEach((layer, depth) => {
      layer.sort((a, b) => a.localeCompare(b));
      let y = verticalOffset + (height - layerHeight(layer)) / 2;
      layer.forEach((name) => {
        positions.set(name, { x: 40 + depth * (NODE_WIDTH + COLUMN_GAP), y });
        y += nodeHeight(name) + ROW_GAP;
      });
    });
    verticalOffset += height + 130;
  }
  const nodes: EntityNode[] = names.map((name) => ({
    id: name,
    type: 'entity',
    position: positions.get(name) ?? { x: 40, y: 100 },
    data: {
      label: name,
      fields: fields.get(name) ?? [],
      focus: false,
      muted: false,
      showTypes: true,
    },
    draggable: true,
  }));
  const edges: RelationEdge[] = relations.map((relation, index) => ({
    id: `${relation.from}:${relation.fromColumn}:${relation.to}:${relation.toColumn}:${index}`,
    type: 'relation',
    source: relation.to,
    target: relation.from,
    sourceHandle: `out:${relation.toColumn}`,
    targetHandle: `in:${relation.fromColumn}`,
    data: { relation, focus: false, muted: false, showCardinality: false },
  }));
  return { nodes, edges };
}

interface SemanticErdFlowProps {
  relations: SemanticRelation[];
  tables: TableInfo[];
  selectedEdge: number | null;
  selectedTable: string;
  onSelectEdge: (index: number) => void;
  onSelectTable: (name: string) => void;
}

export function SemanticErdFlow({
  relations,
  tables,
  selectedEdge,
  selectedTable,
  onSelectEdge,
  onSelectTable,
}: SemanticErdFlowProps) {
  const graph = useMemo(() => buildGraph(relations, tables), [relations, tables]);
  const fa = useLocale() === 'fa';
  const [nodes, , onNodesChange] = useNodesState<EntityNode>(graph.nodes);
  const activeEdge = selectedEdge === null ? null : graph.edges[selectedEdge];
  const displayNodes = nodes.map((node) => ({
    ...node,
    data: {
      ...node.data,
      focus:
        node.id === selectedTable ||
        (activeEdge !== null && (activeEdge.source === node.id || activeEdge.target === node.id)),
      muted: activeEdge !== null && activeEdge.source !== node.id && activeEdge.target !== node.id,
      showTypes: true,
    },
  }));
  const displayEdges = graph.edges.map((edge, index) => ({
    ...edge,
    data: {
      ...edge.data,
      relation: relations[index],
      focus: index === selectedEdge,
      muted: selectedEdge !== null && index !== selectedEdge,
      showCardinality: false,
    },
  }));
  return (
    <div
      className="relative min-h-0 w-full flex-1 bg-[#f8fbff]"
      role="region"
      aria-label={fa ? 'نمودار ارتباط جدول‌ها' : 'Table relationship diagram'}
    >
      <ReactFlow<EntityNode, RelationEdge>
        className="light size-full bg-[#f8fbff] [&_.react-flow__controls]:overflow-hidden [&_.react-flow__controls]:rounded-[0.45rem] [&_.react-flow__controls]:border [&_.react-flow__controls]:border-[#cbd9ed] [&_.react-flow__controls]:shadow-[0_3px_12px_#16396720] [&_.react-flow__controls-button]:border-b-[#e1e9f4]! [&_.react-flow__controls-button]:bg-white! [&_.react-flow__controls-button]:text-[#284f85]! [&_.react-flow__edge]:cursor-pointer [&_.react-flow__handle]:size-[7px]! [&_.react-flow__handle]:border! [&_.react-flow__handle]:border-[#2e68bc]! [&_.react-flow__handle]:bg-white! [&_.react-flow__node-entity]:w-[242px]! [&_.react-flow__node-entity]:border-0! [&_.react-flow__node-entity]:bg-transparent!"
        nodes={displayNodes}
        edges={displayEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onNodeClick={(_, node) => onSelectTable(node.id)}
        onEdgeClick={(_, edge) => {
          const index = graph.edges.findIndex((item) => item.id === edge.id);
          if (index >= 0) onSelectEdge(index);
        }}
        fitView
        fitViewOptions={{ padding: 0.18, maxZoom: 1.15 }}
        minZoom={0.25}
        maxZoom={2}
        nodesConnectable={false}
        edgesFocusable
      >
        <Background color="#dce6f3" gap={20} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
