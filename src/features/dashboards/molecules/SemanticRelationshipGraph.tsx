import { CalendarDays, ChevronDown, Hash, Table2, ToggleLeft, Type } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useLocale } from 'use-intl';

const SemanticErdFlow = lazy(() =>
  import('./SemanticErdFlow').then(({ SemanticErdFlow }) => ({ default: SemanticErdFlow })),
);

export type SemanticRelation = {
  from: string;
  to: string;
  fromColumn: string;
  toColumn: string;
  type: string;
};

const columnIcon = (value: string) => {
  const type = value.replace(/^Nullable\(/, '').toLowerCase();
  if (type.startsWith('date')) return <CalendarDays size={14} aria-hidden />;
  if (type.startsWith('bool')) return <ToggleLeft size={14} aria-hidden />;
  if (/^(u?int|float|decimal)/.test(type)) return <Hash size={14} aria-hidden />;
  return <Type size={14} aria-hidden />;
};

export const SemanticRelationshipGraph = ({
  relations,
  tables,
}: {
  relations: SemanticRelation[];
  tables: { name: string; columns: { name: string; type: string }[] }[];
}) => {
  const fa = useLocale() === 'fa';
  const [selectedEdge, setSelectedEdge] = useState<number | null>(null);
  const [selectedTable, setSelectedTable] = useState('');
  const [collapsed, setCollapsed] = useState(true);
  const table = tables.find((item) => item.name === selectedTable);
  const selectedRelation = selectedEdge === null ? null : relations[selectedEdge];
  const selectTable = (name: string) => {
    setSelectedTable(name);
    setSelectedEdge(null);
    setCollapsed(false);
  };
  return (
    <div className="nb-semantic-graph-layout">
      <Suspense fallback={<div className="nb-semantic-flow-loading" />}>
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
      <section className="nb-semantic-graph-details" data-collapsed={collapsed}>
        <button
          type="button"
          className="nb-semantic-graph-details-toggle"
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((value) => !value)}
        >
          <Table2 size={15} aria-hidden />
          <bdi>
            {selectedRelation
              ? fa
                ? 'جزئیات ارتباط'
                : 'Relationship details'
              : selectedTable || (fa ? 'جزئیات جدول' : 'Table details')}
          </bdi>
          <ChevronDown size={16} aria-hidden className="nb-semantic-details-chevron" />
        </button>
        <div className="nb-semantic-graph-details-body" aria-hidden={collapsed}>
          {selectedRelation ? (
            <div className="nb-semantic-connection-details">
              <div>
                <small>{fa ? 'جدول و ستون مبدأ' : 'Source table and column'}</small>
                <strong>
                  <bdi>{selectedRelation.from}</bdi>
                </strong>
                <code>{selectedRelation.fromColumn}</code>
              </div>
              <span aria-hidden="true">⟶</span>
              <div>
                <small>{fa ? 'جدول و ستون مرجع' : 'Referenced table and column'}</small>
                <strong>
                  <bdi>{selectedRelation.to}</bdi>
                </strong>
                <code>{selectedRelation.toColumn}</code>
              </div>
              <small className="nb-semantic-connection-type">
                {selectedRelation.type === 'foreign_key'
                  ? fa
                    ? 'کلید خارجی'
                    : 'Foreign key'
                  : selectedRelation.type}
              </small>
            </div>
          ) : table ? (
            <table className="nb-semantic-graph-columns">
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
                      <span className="nb-semantic-graph-column-type">
                        {columnIcon(column.type)}
                        <bdi>{column.type}</bdi>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>
              {fa
                ? 'برای نمایش ستون‌ها، یک جدول را در نمودار انتخاب کنید.'
                : 'Select a table in the diagram to view its columns.'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
