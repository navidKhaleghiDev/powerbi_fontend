import '@xyflow/react/dist/style.css';

import {
  Background,
  BaseEdge,
  Controls,
  EdgeLabelRenderer,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  getBezierPath,
  useReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
  type OnNodesChange,
  type XYPosition,
} from '@xyflow/react';
import { Table2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocale } from 'use-intl';

import { tableType } from '@/features/dashboards/lib/workbook-drag';

type Join = {
  table: string;
  sourceTable: string;
};

type MartNode = Node<
  {
    label: string;
    selected: boolean;
    onSelect: (name: string) => void;
    onRemove: (name: string) => void;
  },
  'martTable'
>;

type MartEdge = Edge<
  {
    invalid: boolean;
    description: string;
    onSelect: (name: string) => void;
  },
  'martJoin'
>;

const handleClassName = `
  size-[7px]!
  border! border-[#2e68bc]!
  bg-white!
`;

function MartTable({ id, data }: NodeProps<MartNode>) {
  return (
    <div
      className="flex h-9.5 w-55 items-center rounded-[0.4rem] border border-[#adc3e0] bg-white shadow-[0_3px_11px_#1b3d6914] data-[selected=true]:border-[#3376ce] data-[selected=true]:bg-[#eaf3ff] data-[selected=true]:shadow-[0_0_0_2px_#4a8ee326]"
      data-selected={data.selected}
    >
      <Handle
        type="target"
        position={Position.Left}
        isConnectable={false}
        className={handleClassName}
      />

      <button
        type="button"
        className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-[0.45rem] border-0 px-[0.55rem] py-0 text-start text-[0.74rem] font-bold text-[#1d416e]"
        onClick={() => data.onSelect(id)}
        title={id}
      >
        <Table2 size={14} className="flex-none text-[#3e78bd]" aria-hidden />

        <bdi className="truncate">{data.label}</bdi>
      </button>

      <button
        type="button"
        className="me-[0.3rem] grid size-[1.65rem] flex-none cursor-pointer place-items-center rounded-sm border-0 text-[#607995]"
        onClick={() => data.onRemove(id)}
        aria-label={`Remove ${id}`}
        title={`Remove ${id}`}
      >
        <X size={13} aria-hidden />
      </button>

      <Handle
        type="source"
        position={Position.Right}
        isConnectable={false}
        className={handleClassName}
      />
    </div>
  );
}

function MartJoin({
  id,
  data,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
}: EdgeProps<MartEdge>) {
  const [path, x, y] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        className={data?.invalid ? 'stroke-[#ce3e46]! stroke-2!' : 'stroke-[#2e68bc]! stroke-2!'}
        interactionWidth={20}
      />

      <EdgeLabelRenderer>
        <button
          type="button"
          className="nodrag nopan pointer-events-auto absolute grid size-[23px] cursor-pointer place-items-center rounded-full border border-[#2e68bc] bg-white p-0 text-[0.61rem] font-extrabold text-[#245cba] data-[invalid=true]:border-[#ce3e46] data-[invalid=true]:bg-[#ce3e46]! data-[invalid=true]:text-white!"
          data-invalid={data?.invalid}
          style={{
            transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`,
          }}
          title={data?.description}
          aria-label={`${data?.description} ${id}`}
          onClick={() => data?.onSelect(id)}
        >
          {data?.invalid ? '!' : 'FK'}
        </button>
      </EdgeLabelRenderer>
    </>
  );
}

const nodeTypes = {
  martTable: MartTable,
};

const edgeTypes = {
  martJoin: MartJoin,
};

function layout(base: string, joins: Join[]): Map<string, XYPosition> {
  const children = new Map<string, string[]>();

  joins.forEach((join) => {
    children.set(join.sourceTable || base, [
      ...(children.get(join.sourceTable || base) ?? []),
      join.table,
    ]);
  });

  const positions = new Map<string, XYPosition>();

  let leaf = 0;

  function visit(name: string, depth: number): number {
    const descendants = children.get(name) ?? [];

    const row = descendants.length
      ? descendants.map((child) => visit(child, depth + 1)).reduce((sum, value) => sum + value, 0) /
        descendants.length
      : leaf++;

    positions.set(name, {
      x: 70 + depth * 325,
      y: 80 + row * 115,
    });

    return row;
  }

  if (base) visit(base, 0);

  return positions;
}

interface MartFlowInnerProps {
  base: string;
  joins: Join[];
  selected: string;
  names: Record<string, string>;
  invalid: boolean[];
  descriptions: string[];
  onAdd: (name: string, source?: string) => void;
  onSelectTable: (name: string) => void;
  onSelectJoin: (name: string) => void;
  onRemove: (name: string) => void;
}

function MartFlowInner({
  base,
  joins,
  selected,
  names,
  invalid,
  descriptions,
  onAdd,
  onSelectTable,
  onSelectJoin,
  onRemove,
}: MartFlowInnerProps) {
  const [moved, setMoved] = useState<Record<string, XYPosition>>({});

  const planned = useMemo(() => layout(base, joins), [base, joins]);

  const fa = useLocale() === 'fa';

  const { screenToFlowPosition } = useReactFlow<MartNode, MartEdge>();

  const nodes: MartNode[] = [base, ...joins.map((join) => join.table)]
    .filter(Boolean)
    .map((name) => ({
      id: name,
      type: 'martTable',
      position: moved[name] ??
        planned.get(name) ?? {
          x: 70,
          y: 80,
        },
      data: {
        label: names[name]?.trim() || name,
        selected: selected === name,
        onSelect: onSelectTable,
        onRemove,
      },
    }));

  const edges: MartEdge[] = joins.map((join, index) => ({
    id: join.table,
    type: 'martJoin',
    source: join.sourceTable || base,
    target: join.table,
    data: {
      invalid: invalid[index] ?? true,
      description: descriptions[index] ?? '',
      onSelect: onSelectJoin,
    },
  }));

  const onNodesChange: OnNodesChange<MartNode> = (changes) => {
    const positions = Array.from(changes).flatMap((change) =>
      change.type === 'position' && change.position
        ? [{ id: change.id, position: change.position }]
        : [],
    );

    if (positions.length) {
      setMoved((current) => {
        const next = { ...current };

        positions.forEach(({ id, position }) => {
          next[id] = position;
        });

        return next;
      });
    }
  };

  return (
    <div
      className="relative col-start-1 row-start-1 min-h-0 min-w-0 overflow-hidden bg-[#f8fbff]"
      aria-label={fa ? 'بوم مدل داده' : 'Data model canvas'}
      onDragOver={(event) => {
        event.preventDefault();
      }}
      onDrop={(event) => {
        event.preventDefault();

        const name =
          event.dataTransfer.getData(tableType) || event.dataTransfer.getData('text/plain');

        if (!name) return;

        const point = screenToFlowPosition({
          x: event.clientX,
          y: event.clientY,
        });

        if (name !== base && !joins.some((join) => join.table === name)) {
          setMoved((current) => ({
            ...Object.fromEntries(nodes.map((node) => [node.id, node.position])),
            ...current,
            [name]: point,
          }));
        }

        const nearest = nodes
          .filter((node) => node.id !== name)
          .map((node) => ({
            id: node.id,
            distance: Math.hypot(node.position.x + 105 - point.x, node.position.y + 18 - point.y),
          }))
          .sort((a, b) => a.distance - b.distance)[0];

        onAdd(name, nearest?.id);
      }}
    >
      <ReactFlow<MartNode, MartEdge>
        className="light size-full bg-[#f8fbff] [&_.react-flow__controls-button]:bg-white! [&_.react-flow__controls-button]:text-[#284f85]! [&_.react-flow__node-martTable]:w-55 [&_.react-flow__node-martTable]:border-0 [&_.react-flow__node-martTable]:bg-transparent"
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        nodesConnectable={false}
        panOnDrag={false}
        fitView
        fitViewOptions={{
          padding: 0.2,
          maxZoom: 1.15,
        }}
        minZoom={0.25}
        maxZoom={2}
      >
        <Background color="#d9e3f0" gap={20} size={1} />

        <Controls showInteractive={false} />
      </ReactFlow>

      {!base && (
        <p className="pointer-events-none absolute inset-0 grid place-items-center text-[#6b7890]">
          {fa ? 'جدول پایه را از فهرست به اینجا بکشید.' : 'Drag a base table here.'}
        </p>
      )}
    </div>
  );
}

export function MartFlowCanvas(props: MartFlowInnerProps) {
  return (
    <ReactFlowProvider>
      <MartFlowInner {...props} />
    </ReactFlowProvider>
  );
}
