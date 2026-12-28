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
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';

const semanticStyle0 = `col-start-1 row-start-1 flex min-h-0 min-w-0 flex-col border-e border-[#cfd5de] bg-[#f8f8f8] [.nb-source-rtl_&]:col-start-2 [.nb-source-rtl_&]:[direction:rtl]`;

const semanticStyle1 = `grid grid-cols-2 gap-1 border-b border-[#d5dfec] bg-[#edf2f9] p-[0.4rem] [&>button]:flex [&>button]:min-w-0 [&>button]:min-h-8 [&>button]:items-center [&>button]:justify-center [&>button]:gap-[0.35rem] [&>button]:px-[0.4rem] [&>button]:py-1 [&>button]:rounded-[0.35rem] [&>button]:border [&>button]:border-transparent [&>button]:text-[0.7rem] [&>button]:font-bold [&>button]:cursor-pointer [&>button[aria-pressed=true]]:border-[#b9ccea] [&>button[aria-pressed=true]]:bg-white! [&>button[aria-pressed=true]]:text-[#1d5aad]! [&>button[aria-pressed=true]]:shadow-[0_1px_5px_#1c3d6c18]`;

const semanticStyle3 = `h-10 min-h-10 max-h-10 shrink-0 mx-[0.7rem] my-[0.55rem] flex items-center gap-[0.4rem] border border-[#cfd5de] bg-white px-2 [&_input]:min-h-[1.8rem]! [&_input]:p-[0.15rem]! [&_input]:border-0! [&_input]:bg-white! [&_input]:shadow-none! [&_input]:text-[0.8rem]!`;

const semanticStyle4 = `group flex min-h-8 w-full cursor-pointer items-center gap-[0.55rem] border-0 border-b border-[#dce4ef] bg-transparent px-[0.9rem] py-[0.3rem] text-start text-[0.76rem] font-bold text-[#355277] disabled:cursor-not-allowed disabled:opacity-55`;

const semanticStyle5 = `grid size-4 flex-[0_0_1rem] place-items-center rounded-[0.2rem] border border-[#8da7cc] bg-white group-aria-checked:border-[#245cba] group-aria-checked:bg-[#245cba] group-aria-checked:text-white group-aria-pressed:border-[#245cba] group-aria-pressed:bg-[#245cba] group-aria-pressed:text-white`;

const semanticStyle6 = `min-h-16 flex-1 overflow-auto px-2 py-[0.15rem] [&>button]:flex [&>button]:w-full [&>button]:items-center [&>button]:gap-[0.55rem] [&>button]:px-[0.55rem] [&>button]:py-[0.35rem] [&>button]:border-0 [&>button]:bg-transparent [&>button]:text-start [&>button]:cursor-grab [&>button:hover]:bg-[#e7eef7] [&>button[aria-pressed=true]]:bg-[#e4efff]! [&>button[aria-pressed=true]]:text-[#174a9d]! [&_bdi]:truncate`;

const semanticStyle9 = `flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#245cba] bg-[#245cba]! px-[0.65rem] py-[0.45rem] text-[0.84rem] font-bold text-white! hover:bg-[#174a9d]! disabled:cursor-not-allowed disabled:border-[#b6c8e3] disabled:bg-[#e1e9f5]! disabled:text-[#526785]!`;

const semanticStyle13 = `flex w-full min-w-0 cursor-pointer items-start gap-[0.55rem] rounded-[0.35rem] border border-transparent px-2 py-[0.6rem] text-start text-[#274364] aria-pressed:border-[#b6c9e8] aria-pressed:bg-[#eaf2ff]! aria-pressed:text-[#174a9d]! [&>svg]:mt-[0.1rem] [&>svg]:flex-none [&>svg]:text-[#4775b4] [&>span]:grid [&>span]:min-w-0 [&>span]:gap-[0.2rem] [&_bdi]:truncate [&_bdi]:text-[0.78rem] [&_bdi]:font-bold [&_small]:truncate [&_small]:text-[0.69rem] [&_small]:text-[#74839b]`;

const semanticStyle15 = `grid w-full flex-none grid-cols-3 gap-[0.45rem] border-b border-[#cbd9ed] bg-[#eaf0f8] px-[0.6rem] py-[0.45rem] [&>button]:flex [&>button]:min-h-[2.45rem] [&>button]:items-center [&>button]:justify-center [&>button]:gap-[0.45rem] [&>button]:rounded-[0.45rem] [&>button]:border [&>button]:border-transparent [&>button]:text-[0.82rem] [&>button]:font-bold [&>button]:cursor-pointer [&>button[aria-selected=true]]:border-[#b6c9e8] [&>button[aria-selected=true]]:bg-white! [&>button[aria-selected=true]]:text-[#174a9d]! [&>button[aria-selected=true]]:shadow-[0_2px_6px_#16396718]`;

const semanticStyle16 = `flex min-h-0 flex-1 flex-col items-center justify-center gap-[0.8rem] text-center font-semibold text-[#245cba] [&>svg]:animate-[nb-semantic-loading-spin_0.9s_linear_infinite]`;

const semanticStyle17 = `m-auto grid w-[min(100%,28rem)] max-w-[28rem] justify-items-center gap-[0.7rem] p-[clamp(1.5rem,3vw,2.25rem)] text-center text-[#64758e] [&>strong]:text-base [&>strong]:text-[#203450] [&>p]:m-0 [&>p]:max-w-88 [&>p]:leading-[1.75] [&_.app-empty-illustration]:mb-2 [&_.app-empty-illustration]:w-[min(100%,260px)]`;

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

export function WorkbookSemanticLayer({
  modelId,
  onSelectModel,
  onCreateNew,
}: {
  modelId?: number;
  onSelectModel?: (id: number) => void;
  onCreateNew?: () => void;
}) {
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
      className={`nb-source nb-semantic grid h-full min-h-0 bg-white text-[0.82rem] text-[#223047] [direction:ltr] ${fa ? 'nb-source-rtl grid-cols-[minmax(0,1fr)_17rem] [@media(max-width:800px)]:grid-cols-[minmax(0,1fr)_11rem]' : 'grid-cols-[17rem_minmax(0,1fr)] [@media(max-width:800px)]:grid-cols-[11rem_minmax(0,1fr)]'}`}
      dir={fa ? 'rtl' : 'ltr'}
    >
      <aside className={semanticStyle0}>
        <div className={semanticStyle1}>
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
            <div className="flex min-h-10 items-center justify-between border-b border-[#d4d8df] px-[0.8rem] py-[0.45rem] text-[0.87rem]">
              <strong>{fa ? 'جدول‌ها' : 'Tables'}</strong>
              <Search size={15} aria-hidden />
            </div>
            <label className={semanticStyle3}>
              <Search size={15} aria-hidden />
              <SearchInput
                className="h-full! max-h-full! min-h-0!"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder={fa ? 'جست‌وجوی جدول' : 'Search tables'}
                aria-label={fa ? 'جست‌وجوی جدول' : 'Search tables'}
              />
            </label>
            <button
              type="button"
              className={semanticStyle4}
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
              <span className={semanticStyle5} aria-hidden>
                {tables.length > 0 && selected.length === tables.length && <Check size={12} />}
              </span>
              <span>{fa ? 'انتخاب همهٔ جدول‌ها' : 'Select all tables'}</span>
            </button>
            <div className={semanticStyle6}>
              {!signedIn && (
                <p className="p-[0.6rem]">
                  {fa ? 'برای بارگذاری جدول‌ها وارد شوید.' : 'Sign in to load tables.'}
                </p>
              )}
              {catalog.isLoading && (
                <p className="p-[0.6rem]">{fa ? 'در حال بارگذاری جدول‌ها…' : 'Loading tables…'}</p>
              )}
              {catalog.isError && (
                <p className="p-[0.6rem]" role="alert">
                  {fa ? 'بارگذاری جدول‌ها انجام نشد.' : 'Could not load tables.'}{' '}
                  <button type="button" onClick={() => void catalog.refetch()}>
                    {fa ? 'تلاش دوباره' : 'Retry'}
                  </button>
                </p>
              )}
              {visible.map((table) => (
                <button
                  key={table.name}
                  className="group"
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
                  <span className={semanticStyle5} aria-hidden>
                    {selected.includes(table.name) && <Check size={12} />}
                  </span>
                  <Table2 size={14} />
                  <bdi>{table.name}</bdi>
                </button>
              ))}
            </div>
            <div className="mt-auto grid gap-[0.45rem] border-t border-[#dce4ef] bg-[#f8fafd] px-[0.7rem] pt-[0.55rem] pb-4">
              <button
                type="button"
                className={semanticStyle9}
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
                    className={semanticStyle9}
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
                <p role="alert" className="mx-auto mb-4 text-[#ad3030]">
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
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-10 items-center justify-between border-b border-[#d4d8df] px-[0.8rem] py-[0.45rem] text-[0.87rem]">
              <strong>{fa ? 'لایه‌های معنایی' : 'Semantic layers'}</strong>
              <Layers3 size={15} aria-hidden />
            </div>
            <div className="min-h-0 flex-1 overflow-auto p-[0.4rem]">
              {models.isLoading && (
                <p className="p-[0.6rem]">{fa ? 'در حال بارگذاری…' : 'Loading…'}</p>
              )}
              {models.isError && (
                <p className="p-[0.6rem]" role="alert">
                  {fa ? 'دریافت مدل‌ها انجام نشد.' : 'Could not load models.'}{' '}
                  <button type="button" onClick={() => void models.refetch()}>
                    {fa ? 'تلاش دوباره' : 'Retry'}
                  </button>
                </p>
              )}
              {models.data?.length === 0 && (
                <p className="p-[0.6rem]">
                  {fa ? 'هنوز مدلی ذخیره نشده است.' : 'No saved models yet.'}
                </p>
              )}
              {models.data?.map((model) => (
                <button
                  key={model.id}
                  type="button"
                  className={semanticStyle13}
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
        className="col-start-2 row-start-1 flex min-h-0 min-w-0 flex-col overflow-auto bg-[#f7faff] [.nb-source-rtl_&]:col-start-1"
        aria-label={fa ? 'لایه معنایی' : 'Semantic layer'}
      >
        <div
          className={semanticStyle15}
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
                ? 'min-h-0 w-full flex-1 overflow-auto px-[clamp(1rem,2vw,2rem)] py-5 has-[.nb-semantic-graph-layout]:p-0'
                : 'flex min-h-0 w-full flex-1 flex-col overflow-auto px-[clamp(1rem,2vw,2rem)] py-5'
            }
            role="tabpanel"
            aria-busy={discovery.isPending || (selectedModel !== null && savedJson.isLoading)}
          >
            {selectedModel === null && discovery.isError && (
              <p role="alert" className="mx-auto mb-4 text-[#ad3030]">
                {discovery.error instanceof Error
                  ? discovery.error.message
                  : fa
                    ? 'دریافت ارتباط‌ها انجام نشد.'
                    : 'Could not discover relationships.'}
              </p>
            )}
            {selectedModel !== null && savedJson.isError && (
              <p role="alert" className="mx-auto mb-4 text-[#ad3030]">
                {fa ? 'دریافت مدل ذخیره‌شده انجام نشد.' : 'Could not load saved model.'}{' '}
                <button type="button" onClick={() => void savedJson.refetch()}>
                  {fa ? 'تلاش دوباره' : 'Retry'}
                </button>
              </p>
            )}
            {discovery.isPending || (selectedModel !== null && savedJson.isLoading) ? (
              <div className={semanticStyle16} role="status">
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
              <div className={semanticStyle17} role="status">
                <EmptyStateIllustration />
                <strong>{emptyTitle}</strong>
                <p>{emptyHint}</p>
              </div>
            )}
          </div>
        )}
        {activeTab !== 'relationships' && (
          <section
            className="flex min-h-0 w-full flex-1 flex-col overflow-auto bg-white p-0"
            role="tabpanel"
            aria-label={activeTab.toUpperCase()}
          >
            {selectedModel === null && previewMutation.isError && (
              <p role="alert" className="mx-auto mb-4 text-[#ad3030]">
                {previewMutation.error instanceof Error
                  ? previewMutation.error.message
                  : fa
                    ? 'پیش‌نمایش ساخته نشد.'
                    : 'Could not generate preview.'}
              </p>
            )}
            {selectedModel !== null &&
              (activeTab === 'yaml' ? savedYaml.isError : savedJson.isError) && (
                <p role="alert" className="mx-auto mb-4 text-[#ad3030]">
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
}
