import { CalendarDays, ChevronDown, Hash, Table2, ToggleLeft, Type } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useLocale } from 'use-intl';

const SemanticErdFlow = lazy(() =>
  import('./SemanticErdFlow').then(({ SemanticErdFlow }) => ({
    default: SemanticErdFlow,
  })),
);

export type SemanticRelation = {
  from: string;
  to: string;
  fromColumn: string;
  toColumn: string;
  type: string;
};

interface SemanticRelationshipGraphProps {
  relations: SemanticRelation[];
  tables: {
    name: string;
    columns: {
      name: string;
      type: string;
    }[];
  }[];
}

const connectionCardClassName = `
  grid min-w-0 gap-[0.3rem]
  rounded-lg border border-[#cbd9ed]
  bg-[#f8fbff] px-4 py-[0.8rem]
  [&_small]:text-[#64758e]
  [&_strong]:truncate
  [&_strong]:text-[#244874]
  [&_code]:text-[0.79rem]
  [&_code]:text-[#245cba]
`;

const columnsTableClassName = `
  w-full table-fixed border-collapse
  text-[0.76rem]

  [&_th]:sticky
  [&_th]:top-0
  [&_th]:z-1
  [&_th]:border-b
  [&_th]:border-[#b9c9df]
  [&_th]:bg-[#eaf0f8]
  [&_th]:px-[0.7rem]
  [&_th]:py-[0.55rem]
  [&_th]:text-start
  [&_th]:font-bold
  [&_th]:text-[#355277]

  [&_td]:truncate
  [&_td]:border-b
  [&_td]:border-[#dce5f1]
  [&_td]:px-[0.7rem]
  [&_td]:py-2
  [&_td]:text-start
  [&_td]:text-[#243d60]

  [&_bdi]:truncate
  [&_tbody_tr:nth-child(even)]:bg-[#f8fafd]
`;

function columnIcon(value: string) {
  const type = value.replace(/^Nullable\(/, '').toLowerCase();

  if (type.startsWith('date')) {
    return <CalendarDays size={14} aria-hidden />;
  }

  if (type.startsWith('bool')) {
    return <ToggleLeft size={14} aria-hidden />;
  }

  if (/^(u?int|float|decimal)/.test(type)) {
    return <Hash size={14} aria-hidden />;
  }

  return <Type size={14} aria-hidden />;
}

export function SemanticRelationshipGraph({ relations, tables }: SemanticRelationshipGraphProps) {
  const [selectedEdge, setSelectedEdge] = useState<number | null>(null);
  const [selectedTable, setSelectedTable] = useState('');
  const [collapsed, setCollapsed] = useState(true);

  const fa = useLocale() === 'fa';

  const table = tables.find((item) => item.name === selectedTable);

  const selectedRelation = selectedEdge === null ? null : relations[selectedEdge];

  const selectTable = (name: string) => {
    setSelectedTable(name);
    setSelectedEdge(null);
    setCollapsed(false);
  };

  return (
    <div className="nb-semantic-graph-layout flex size-full min-h-0 flex-col">
      <Suspense fallback={<div className="min-h-0 flex-1 bg-[#f7f9fd]" />}>
        <SemanticErdFlow
          relations={relations}
          tables={tables}
          selectedEdge={selectedEdge}
          selectedTable={selectedTable}
          onSelectEdge={(index) => {
            setSelectedEdge(index);
            setSelectedTable(relations[index].from);
            setCollapsed(false);
          }}
          onSelectTable={selectTable}
        />
      </Suspense>

      <section
        className="group/details flex-none border-t border-[#b9c9df] bg-white"
        data-collapsed={collapsed}
      >
        <button
          type="button"
          className="flex min-h-[2.4rem] w-full cursor-pointer items-center gap-[0.55rem] border-0 bg-[#f0f5fc] px-4 py-2 text-start text-[0.79rem] font-bold text-[#244874] [body.workspace-canvas_.nb-workbook_.nb-source.nb-semantic_&]:bg-[#f0f5fc]! [body.workspace-canvas_.nb-workbook_.nb-source.nb-semantic_&]:text-[#244874]!"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((value) => !value)}
        >
          <Table2 size={15} aria-hidden />

          <bdi className="truncate">
            {selectedRelation
              ? fa
                ? 'جزئیات ارتباط'
                : 'Relationship details'
              : selectedTable || (fa ? 'جزئیات جدول' : 'Table details')}
          </bdi>

          <ChevronDown
            size={16}
            aria-hidden
            className="ms-auto transition-transform duration-240 ease-[ease] group-data-[collapsed=true]/details:rotate-180 motion-reduce:transition-none"
          />
        </button>

        <div
          className="max-h-68 overflow-auto opacity-100 transition-[max-height,opacity] duration-[280ms,200ms] ease-[ease] group-data-[collapsed=true]/details:pointer-events-none group-data-[collapsed=true]/details:max-h-0 group-data-[collapsed=true]/details:overflow-hidden group-data-[collapsed=true]/details:opacity-0 motion-reduce:transition-none"
          aria-hidden={collapsed}
        >
          {selectedRelation ? (
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 p-4 [@media(max-width:700px)]:grid-cols-1">
              <div className={connectionCardClassName}>
                <small>{fa ? 'جدول و ستون مبدأ' : 'Source table and column'}</small>

                <strong>
                  <bdi>{selectedRelation.from}</bdi>
                </strong>

                <code>{selectedRelation.fromColumn}</code>
              </div>

              <span
                aria-hidden="true"
                className="text-2xl text-[#3974bd] [@media(max-width:700px)]:text-center"
              >
                ⟶
              </span>

              <div className={connectionCardClassName}>
                <small>{fa ? 'جدول و ستون مرجع' : 'Referenced table and column'}</small>

                <strong>
                  <bdi>{selectedRelation.to}</bdi>
                </strong>

                <code>{selectedRelation.toColumn}</code>
              </div>

              <small className="col-span-full font-bold text-[#5273a1]">
                {selectedRelation.type === 'foreign_key'
                  ? fa
                    ? 'کلید خارجی'
                    : 'Foreign key'
                  : selectedRelation.type}
              </small>
            </div>
          ) : table ? (
            <table className={columnsTableClassName}>
              <thead>
                <tr>
                  <th scope="col">{fa ? 'نام فیلد در جدول منبع' : 'Source field name'}</th>

                  <th scope="col">{fa ? 'نام نهایی' : 'Final name'}</th>

                  <th scope="col">{fa ? 'نوع داده' : 'Data type'}</th>
                </tr>
              </thead>

              <tbody>
                {table.columns.map((column) => (
                  <tr key={column.name}>
                    <td>
                      <bdi>{column.name}</bdi>
                    </td>

                    <td>
                      <bdi>{column.name}</bdi>
                    </td>

                    <td>
                      <span className="inline-flex items-center gap-[0.35rem] text-[#416ca9] [&_svg]:flex-none">
                        {columnIcon(column.type)}
                        <bdi>{column.type}</bdi>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="m-0 text-[#64758e]">
              {fa
                ? 'برای نمایش ستون‌ها، یک جدول را در نمودار انتخاب کنید.'
                : 'Select a table in the diagram to view its columns.'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
