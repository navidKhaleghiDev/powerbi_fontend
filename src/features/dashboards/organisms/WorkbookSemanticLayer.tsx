import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Braces,
  Check,
  Code2,
  GitBranch,
  Layers3,
  LoaderCircle,
  Search,
  Table2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocale } from 'use-intl';

import {
  createSemanticModel,
  getSavedSemanticModelPreview,
  listSemanticModels,
} from '@/features/dashboards/api/saved-semantic-models';
import {
  previewSemanticModel,
  type PreviewFormat,
} from '@/features/dashboards/api/semantic-preview';
import { discoverTableRelations } from '@/features/dashboards/api/table-relations';
import { savedSemanticRelations } from '@/features/dashboards/lib/saved-semantic-relations';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { SemanticCodeView } from '@/features/dashboards/molecules/SemanticCodeView';
import {
  SemanticRelationshipGraph,
  type SemanticRelation,
} from '@/features/dashboards/molecules/SemanticRelationshipGraph';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { Input } from '@/shared/ui/atoms/input/input';

const name = (value: unknown) => (typeof value === 'string' ? value : '');
const parseRelations = (response: unknown): SemanticRelation[] => {
  const root =
    response && typeof response === 'object' ? (response as Record<string, unknown>) : {};
  const data =
    root.data && typeof root.data === 'object' && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : {};
  const rows = Array.isArray(response)
    ? response
    : ([
        root.relationships,
        root.relations,
        root.data,
        root.results,
        data.relationships,
        data.relations,
        data.results,
      ].find(Array.isArray) ?? []);
  return (rows as unknown[]).flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Record<string, unknown>;
    const from = name(row.target_table || row.from || row.source_table);
    const to = name(row.related_target_table || row.to || row.target_table);
    if (!from || !to) return [];
    return [
      {
        from,
        to,
        fromColumn: name(row.target_column || row.from_column),
        toColumn: name(row.related_target_column || row.to_column),
        type: name(row.relation_type || row.type),
      },
    ];
  });
};

export const WorkbookSemanticLayer = ({
  modelId,
  onSelectModel,
  onCreateNew,
}: {
  modelId?: number;
  onSelectModel?: (id: number) => void;
  onCreateNew?: () => void;
}) => {
  const fa = useLocale() === 'fa';
  const { signedIn, catalog } = useWorkbookCatalog();
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);
  const [response, setResponse] = useState<unknown>(null);
  const [activeTab, setActiveTab] = useState<'relationships' | PreviewFormat>('relationships');
  const [previews, setPreviews] = useState<Partial<Record<PreviewFormat, unknown>>>({});
  const [selectedModel, setSelectedModel] = useState<number | null>(modelId ?? null);
  const [sidebarView, setSidebarView] = useState<'new' | 'saved'>(
    modelId === undefined ? 'new' : 'saved',
  );
  const models = useQuery({
    queryKey: ['semantic-models'],
    queryFn: ({ signal }) => listSemanticModels(signal),
    enabled: signedIn,
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
  const savedJson = useQuery({
    queryKey: ['semantic-model-preview', selectedModel, 'json'],
    queryFn: ({ signal }) => getSavedSemanticModelPreview(selectedModel ?? 0, 'json', signal),
    enabled: signedIn && selectedModel !== null,
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
  const savedYaml = useQuery({
    queryKey: ['semantic-model-preview', selectedModel, 'yaml'],
    queryFn: ({ signal }) => getSavedSemanticModelPreview(selectedModel ?? 0, 'yaml', signal),
    enabled: signedIn && selectedModel !== null && activeTab === 'yaml',
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
  const discovery = useMutation({ mutationFn: discoverTableRelations });
  const creation = useMutation({
    mutationFn: async ({
      name,
      details,
      tableNames,
      discovered,
    }: {
      name: string;
      details: string;
      tableNames: string[];
      discovered: SemanticRelation[];
    }) => {
      const preview = await previewSemanticModel(tableNames, 'json');
      const suggestions =
        preview && typeof preview === 'object' && 'suggestions' in preview
          ? (preview as { suggestions?: unknown }).suggestions
          : undefined;
      const plans = Array.isArray(suggestions)
        ? suggestions.filter(
            (item): item is Record<string, unknown> =>
              Boolean(item) && typeof item === 'object' && !Array.isArray(item),
          )
        : [];
      const plan = [...plans].sort(
        (a, b) =>
          (Array.isArray(b.joins) ? b.joins.length : 0) -
          (Array.isArray(a.joins) ? a.joins.length : 0),
      )[0];
      if (!plan || !plan.source || !Array.isArray(plan.joins))
        throw new Error(
          fa ? 'برنامهٔ ارتباط معتبر دریافت نشد.' : 'No valid join plan was returned.',
        );
      return createSemanticModel({
        title: name,
        description: details,
        definition: {
          ...plan,
          relationships: discovered.map(({ from, to, fromColumn, toColumn, type }) => ({
            from,
            to,
            from_column: fromColumn,
            to_column: toColumn,
            relation_type: type,
          })),
        },
      });
    },
  });
  const previewMutation = useMutation({
    mutationFn: ({ tables, output }: { tables: string[]; output: PreviewFormat }) =>
      previewSemanticModel(tables, output),
  });
  const tables = useMemo(
    () =>
      (catalog.data ?? []).filter(
        (table) => table.name.endsWith('_current') && /ReplacingMergeTree/i.test(table.engine),
      ),
    [catalog.data],
  );
  const visible = tables.filter((table) => table.name.toLowerCase().includes(query.toLowerCase()));
  const relations = useMemo(
    () =>
      selectedModel === null ? parseRelations(response) : savedSemanticRelations(savedJson.data),
    [response, savedJson.data, selectedModel],
  );
  const find = () => {
    if (selected.length < 2) return;
    setActiveTab('relationships');
    setResponse(null);
    void discovery
      .mutateAsync(selected)
      .then(setResponse)
      .catch(() => undefined);
  };
  const create = () => {
    if (!title.trim() || !relations.length || creation.isPending) return;
    void creation
      .mutateAsync({
        name: title.trim(),
        details: description.trim(),
        tableNames: selected,
        discovered: relations,
      })
      .then((model) => {
        void queryClient.invalidateQueries({ queryKey: ['semantic-models'] });
        selectModel(model.id);
        setTitle('');
        setDescription('');
      })
      .catch(() => undefined);
  };
  const loadPreview = (output: PreviewFormat) => {
    setActiveTab(output);
    if (selectedModel !== null) return;
    if (!selected.length || previews[output] !== undefined) return;
    void previewMutation
      .mutateAsync({ tables: selected, output })
      .then((result) => setPreviews((current) => ({ ...current, [output]: result })))
      .catch(() => undefined);
  };
  const preview =
    activeTab === 'relationships'
      ? undefined
      : selectedModel === null
        ? previews[activeTab]
        : activeTab === 'yaml'
          ? savedYaml.data
          : savedJson.data;
  const previewText =
    preview === undefined
      ? ''
      : typeof preview === 'string'
        ? preview
        : JSON.stringify(preview, null, 2);
  const clearResults = () => {
    setResponse(null);
    setPreviews({});
  };
  const selectModel = (id: number, navigate = true) => {
    setSidebarView('saved');
    setSelectedModel(id);
    setSelected([]);
    clearResults();
    setActiveTab('relationships');
    if (navigate) onSelectModel?.(id);
  };
  const selectDraft = (navigate = true) => {
    setSidebarView('new');
    setSelectedModel(null);
    clearResults();
    setActiveTab('relationships');
    if (navigate) onCreateNew?.();
  };
  const emptyTitle =
    selectedModel !== null
      ? savedJson.isLoading
        ? fa
          ? 'در حال بارگذاری مدل…'
          : 'Loading model…'
        : fa
          ? 'ارتباطی در این مدل ثبت نشده است'
          : 'No relationships in this model'
      : sidebarView === 'saved'
        ? fa
          ? 'لایهٔ معنایی را انتخاب کنید'
          : 'Choose a semantic layer'
        : response !== null
          ? fa
            ? 'ارتباطی پیدا نشد'
            : 'No relationships found'
          : fa
            ? 'ارتباط‌های جدول‌ها را کشف کنید'
            : 'Discover table relationships';
  const emptyHint =
    selectedModel !== null || sidebarView === 'saved'
      ? fa
        ? 'یک لایهٔ معنایی از فهرست کناری انتخاب کنید.'
        : 'Select a semantic layer from the sidebar.'
      : response !== null
        ? fa
          ? 'جدول‌های دیگری انتخاب کنید و دوباره جست‌وجو کنید.'
          : 'Select different tables and try again.'
        : fa
          ? 'حداقل دو جدول از فهرست کناری انتخاب کنید، سپس «یافتن ارتباط‌ها» را بزنید.'
          : 'Select at least two tables in the sidebar, then find their relationships.';
  return (
    <div
      className={fa ? 'nb-source nb-source-rtl nb-semantic' : 'nb-source nb-semantic'}
      dir={fa ? 'rtl' : 'ltr'}
    >
      <aside className="nb-source-sidebar">
        <div className="nb-semantic-sidebar-sections">
          <button type="button" aria-pressed={sidebarView === 'new'} onClick={() => selectDraft()}>
            <Table2 size={14} aria-hidden />
            {fa ? 'مدل جدید' : 'New model'}
          </button>
          <button
            type="button"
            aria-pressed={sidebarView === 'saved'}
            onClick={() => {
              setSidebarView('saved');
              setSelectedModel(null);
              clearResults();
              setActiveTab('relationships');
              onCreateNew?.();
            }}
          >
            <Layers3 size={14} aria-hidden />
            {fa ? 'مدل‌های ذخیره‌شده' : 'Saved models'}
          </button>
        </div>
        {sidebarView === 'new' ? (
          <>
            <div className="nb-source-section-title">
              <strong>{fa ? 'جدول‌ها' : 'Tables'}</strong>
              <Search size={15} aria-hidden />
            </div>
            <label className="nb-source-search">
              <Search size={15} aria-hidden />
              <Input
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder={fa ? 'جست‌وجوی جدول' : 'Search tables'}
                aria-label={fa ? 'جست‌وجوی جدول' : 'Search tables'}
              />
            </label>
            <button
              type="button"
              className="nb-semantic-select-all"
              role="checkbox"
              aria-checked={tables.length > 0 && selected.length === tables.length}
              disabled={!tables.length}
              onClick={() => {
                setSelected(
                  selected.length === tables.length ? [] : tables.map((table) => table.name),
                );
                clearResults();
              }}
            >
              <span className="nb-source-discovery-checkbox" aria-hidden>
                {tables.length > 0 && selected.length === tables.length && <Check size={12} />}
              </span>
              <span>{fa ? 'انتخاب همهٔ جدول‌ها' : 'Select all tables'}</span>
            </button>
            <div className="nb-source-table-list">
              {!signedIn && (
                <p className="nb-source-message">
                  {fa ? 'برای بارگذاری جدول‌ها وارد شوید.' : 'Sign in to load tables.'}
                </p>
              )}
              {catalog.isLoading && (
                <p className="nb-source-message">
                  {fa ? 'در حال بارگذاری جدول‌ها…' : 'Loading tables…'}
                </p>
              )}
              {catalog.isError && (
                <p className="nb-source-message" role="alert">
                  {fa ? 'بارگذاری جدول‌ها انجام نشد.' : 'Could not load tables.'}{' '}
                  <button type="button" onClick={() => void catalog.refetch()}>
                    {fa ? 'تلاش دوباره' : 'Retry'}
                  </button>
                </p>
              )}
              {visible.map((table) => (
                <button
                  key={table.name}
                  type="button"
                  aria-pressed={selected.includes(table.name)}
                  onClick={() => {
                    setSelected((current) =>
                      current.includes(table.name)
                        ? current.filter((value) => value !== table.name)
                        : [...current, table.name],
                    );
                    clearResults();
                  }}
                  title={table.name}
                >
                  <span className="nb-source-discovery-checkbox" aria-hidden>
                    {selected.includes(table.name) && <Check size={12} />}
                  </span>
                  <Table2 size={14} />
                  <bdi>{table.name}</bdi>
                </button>
              ))}
            </div>
            <div className="nb-source-discovery-controls nb-semantic-sidebar-footer">
              <button
                type="button"
                className="nb-source-discovery-run"
                disabled={selected.length < 2 || discovery.isPending}
                onClick={find}
              >
                {discovery.isPending
                  ? fa
                    ? 'در حال بررسی…'
                    : 'Finding relationships…'
                  : fa
                    ? `یافتن ارتباط‌ها (${selected.length})`
                    : `Find relationships (${selected.length})`}
              </button>
              {response !== null && relations.length > 0 && (
                <>
                  <Input
                    value={title}
                    onChange={(event) => setTitle(event.currentTarget.value)}
                    placeholder={fa ? 'نام لایهٔ معنایی' : 'Semantic layer name'}
                    aria-label={fa ? 'نام لایهٔ معنایی' : 'Semantic layer name'}
                  />
                  <Input
                    value={description}
                    onChange={(event) => setDescription(event.currentTarget.value)}
                    placeholder={fa ? 'توضیحات لایهٔ معنایی' : 'Semantic layer description'}
                    aria-label={fa ? 'توضیحات لایهٔ معنایی' : 'Semantic layer description'}
                  />
                  <button
                    type="button"
                    className="nb-source-discovery-run"
                    disabled={!title.trim() || creation.isPending}
                    onClick={create}
                  >
                    {creation.isPending
                      ? fa
                        ? 'در حال ذخیره…'
                        : 'Creating…'
                      : fa
                        ? 'ایجاد لایهٔ معنایی'
                        : 'Create semantic layer'}
                  </button>
                </>
              )}
              {creation.isError && (
                <p role="alert" className="nb-source-discovery-error">
                  {creation.error instanceof Error
                    ? creation.error.message
                    : fa
                      ? 'ایجاد لایهٔ معنایی انجام نشد.'
                      : 'Could not create semantic layer.'}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="nb-semantic-saved-section">
            <div className="nb-source-section-title">
              <strong>{fa ? 'لایه‌های معنایی' : 'Semantic layers'}</strong>
              <Layers3 size={15} aria-hidden />
            </div>
            <div className="nb-semantic-saved-list">
              {models.isLoading && (
                <p className="nb-source-message">{fa ? 'در حال بارگذاری…' : 'Loading…'}</p>
              )}
              {models.isError && (
                <p className="nb-source-message" role="alert">
                  {fa ? 'دریافت مدل‌ها انجام نشد.' : 'Could not load models.'}{' '}
                  <button type="button" onClick={() => void models.refetch()}>
                    {fa ? 'تلاش دوباره' : 'Retry'}
                  </button>
                </p>
              )}
              {models.data?.length === 0 && (
                <p className="nb-source-message">
                  {fa ? 'هنوز مدلی ذخیره نشده است.' : 'No saved models yet.'}
                </p>
              )}
              {models.data?.map((model) => (
                <button
                  key={model.id}
                  type="button"
                  className="nb-semantic-saved-item"
                  aria-pressed={selectedModel === model.id}
                  onClick={() => selectModel(model.id)}
                  title={model.title}
                >
                  <Layers3 size={15} aria-hidden />
                  <span>
                    <bdi>{model.title}</bdi>
                    {model.description && <small>{model.description}</small>}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
      <main
        className="nb-source-discovery-panel"
        aria-label={fa ? 'لایه معنایی' : 'Semantic layer'}
      >
        <div
          className="nb-semantic-tabs"
          role="tablist"
          aria-label={fa ? 'نمای لایه معنایی' : 'Semantic layer views'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'relationships'}
            onClick={() => setActiveTab('relationships')}
          >
            <GitBranch size={15} aria-hidden />
            {fa ? 'ارتباط‌ها' : 'Relationships'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'yaml'}
            onClick={() => loadPreview('yaml')}
          >
            <Code2 size={15} aria-hidden />
            YAML
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'json'}
            onClick={() => loadPreview('json')}
          >
            <Braces size={15} aria-hidden />
            JSON
          </button>
        </div>
        {activeTab === 'relationships' && (
          <div
            className={
              relations.length
                ? 'nb-semantic-tab-content'
                : 'nb-semantic-tab-content nb-semantic-empty-panel'
            }
            role="tabpanel"
            aria-busy={discovery.isPending || (selectedModel !== null && savedJson.isLoading)}
          >
            {selectedModel === null && discovery.isError && (
              <p role="alert" className="nb-source-discovery-error">
                {discovery.error instanceof Error
                  ? discovery.error.message
                  : fa
                    ? 'دریافت ارتباط‌ها انجام نشد.'
                    : 'Could not discover relationships.'}
              </p>
            )}
            {selectedModel !== null && savedJson.isError && (
              <p role="alert" className="nb-source-discovery-error">
                {fa ? 'دریافت مدل ذخیره‌شده انجام نشد.' : 'Could not load saved model.'}{' '}
                <button type="button" onClick={() => void savedJson.refetch()}>
                  {fa ? 'تلاش دوباره' : 'Retry'}
                </button>
              </p>
            )}
            {discovery.isPending || (selectedModel !== null && savedJson.isLoading) ? (
              <div className="nb-semantic-discovery-loading" role="status">
                <LoaderCircle size={30} aria-hidden />
                <span>
                  {selectedModel !== null
                    ? fa
                      ? 'در حال بارگذاری مدل…'
                      : 'Loading model…'
                    : fa
                      ? 'در حال یافتن ارتباط‌ها…'
                      : 'Finding relationships…'}
                </span>
              </div>
            ) : relations.length ? (
              <SemanticRelationshipGraph
                key={selectedModel ?? 'new'}
                relations={relations}
                tables={tables}
              />
            ) : (
              <div className="nb-source-discovery-empty nb-semantic-empty-state" role="status">
                <EmptyStateIllustration />
                <strong>{emptyTitle}</strong>
                <p>{emptyHint}</p>
              </div>
            )}
          </div>
        )}
        {activeTab !== 'relationships' && (
          <section
            className="nb-semantic-tab-content nb-semantic-preview"
            role="tabpanel"
            aria-label={activeTab.toUpperCase()}
          >
            {selectedModel === null && previewMutation.isError && (
              <p role="alert" className="nb-source-discovery-error">
                {previewMutation.error instanceof Error
                  ? previewMutation.error.message
                  : fa
                    ? 'پیش‌نمایش ساخته نشد.'
                    : 'Could not generate preview.'}
              </p>
            )}
            {selectedModel !== null &&
              (activeTab === 'yaml' ? savedYaml.isError : savedJson.isError) && (
                <p role="alert" className="nb-source-discovery-error">
                  {fa ? 'دریافت پیش‌نمایش انجام نشد.' : 'Could not load preview.'}{' '}
                  <button
                    type="button"
                    onClick={() =>
                      void (activeTab === 'yaml' ? savedYaml.refetch() : savedJson.refetch())
                    }
                  >
                    {fa ? 'تلاش دوباره' : 'Retry'}
                  </button>
                </p>
              )}
            <SemanticCodeView
              value={previewText}
              format={activeTab}
              showEmptyIllustration={
                selectedModel === null &&
                !previewMutation.isPending &&
                !previewMutation.isError &&
                selected.length === 0
              }
              emptyMessage={
                selectedModel !== null
                  ? fa
                    ? 'در حال بارگذاری مدل…'
                    : 'Loading model…'
                  : previewMutation.isPending
                    ? fa
                      ? 'در حال تولید پیش‌نمایش…'
                      : 'Generating preview…'
                    : fa
                      ? 'حداقل یک جدول انتخاب کنید تا پیش‌نمایش نمایش داده شود.'
                      : 'Select at least one table to generate a preview.'
              }
            />
          </section>
        )}
      </main>
    </div>
  );
};
