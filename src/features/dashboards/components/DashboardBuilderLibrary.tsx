import { ChartNoAxesCombined, LineChart, Plus, Search } from 'lucide-react';
import { memo, useMemo, useState, type Ref } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useGetIndicators } from '@/features/kpis/api/indicator-api';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';

import { useGetBuilderCatalog } from '../api/dashboard-builder-api';

interface DashboardBuilderLibraryProps {
  activeTab: 'sheets' | 'indicators';
  onTabChange: (tab: 'sheets' | 'indicators') => void;
  libraryRef?: Ref<HTMLElement>;
  disabled: boolean;
  selectedIds: number[];
  selectedIndicatorIds: number[];
  onAddChart: (id: number) => void;
  onAddIndicator: (id: number) => void;
}

function DashboardBuilderLibraryContent({
  activeTab,
  onTabChange,
  libraryRef,
  disabled,
  selectedIds,
  selectedIndicatorIds,
  onAddChart,
  onAddIndicator,
}: DashboardBuilderLibraryProps) {
  const [search, setSearch] = useState('');
  const locale = useLocale();
  const builder = useTranslations('dashboardBuilder');
  const catalog = useGetBuilderCatalog();
  const indicators = useGetIndicators(0, activeTab === 'indicators', 100);
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const matchingCharts = useMemo(
    () =>
      (catalog.data ?? []).filter((chart) =>
        chart.title.toLocaleLowerCase().includes(normalizedSearch),
      ),
    [catalog.data, normalizedSearch],
  );
  const availableIndicators = useMemo(
    () =>
      (indicators.data?.results ?? []).filter((indicator) =>
        indicator.title.toLocaleLowerCase().includes(normalizedSearch),
      ),
    [indicators.data, normalizedSearch],
  );
  const selectedChartIds = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedIndicators = useMemo(() => new Set(selectedIndicatorIds), [selectedIndicatorIds]);
  return (
    <aside
      ref={libraryRef}
      inert={disabled}
      className="flex min-h-0 min-w-0 flex-col gap-3 overflow-auto rounded-[4px] border border-[#e5e7eb] bg-white p-4 [@media(max-width:720px)]:row-start-2 [@media(max-width:720px)]:max-h-112"
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
      aria-label={builder('library')}
    >
      <div
        className="flex min-h-10 gap-1 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-1 [&>button]:flex-1 [&>button]:cursor-pointer [&>button]:rounded-md [&>button]:border-0 [&>button]:bg-transparent [&>button]:text-xs [&>button]:text-[#4b5563] [&>button[aria-selected=true]]:bg-[#dbeafe] [&>button[aria-selected=true]]:font-medium [&>button[aria-selected=true]]:text-[#1d4ed8]"
        role="tablist"
        aria-label={builder('libraryTypes')}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sheets'}
          onClick={() => onTabChange('sheets')}
        >
          {builder('sheets')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'indicators'}
          onClick={() => onTabChange('indicators')}
        >
          {builder('indicators')}
        </button>
      </div>
      <label className="flex h-10 max-h-10 min-h-10 shrink-0 items-center gap-2 rounded-lg border border-[#d1d5db] px-3 text-[#64748b] [&>input]:w-full [&>input]:min-w-0 [&>input]:border-0 [&>input]:bg-transparent [&>input]:text-[13px] [&>input]:text-[#172033] [&>input]:[outline:0]">
        <Search size={16} aria-hidden />
        <SearchInput
          className="h-full! max-h-full! min-h-0!"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={builder('search')}
          aria-label={builder('search')}
        />
      </label>
      {activeTab === 'sheets' ? (
        <>
          {catalog.isPending && (
            <div className="[&>div]:grid-cols-1">
              <LoadingSkeleton isPending count={3} />
            </div>
          )}
          {catalog.isError && (
            <p className="m-0 text-xs leading-normal text-[#b42332]" role="alert">
              {catalog.error.message}
            </p>
          )}
          {catalog.data?.length === 0 && <p>{builder('emptyLibrary')}</p>}
          <ul className="m-0 grid list-none content-start gap-2 p-0 [&>li>button]:flex [&>li>button]:min-h-15 [&>li>button]:w-full [&>li>button]:cursor-pointer [&>li>button]:items-center [&>li>button]:gap-2 [&>li>button]:rounded-md [&>li>button]:border [&>li>button]:border-[#d1d5db] [&>li>button]:bg-white [&>li>button]:px-2.5 [&>li>button]:py-2 [&>li>button]:text-start [&>li>button]:text-[#111827] [&>li>button:disabled]:cursor-not-allowed [&>li>button:disabled]:opacity-55 [&>li>button:hover]:border-[#9db6ed] [&>li>button:hover]:bg-[#f3f7ff] [&>li>button[aria-pressed=true]]:border-[#9db6ed] [&>li>button[aria-pressed=true]]:bg-[#f3f7ff]">
            {matchingCharts.map((chart) => {
              const selected = selectedChartIds.has(chart.id);
              return (
                <li key={chart.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    aria-label={builder(selected ? 'widgetSelected' : 'addWidget', {
                      name: chart.title,
                    })}
                    aria-disabled={selected}
                    onClick={() => {
                      if (!selected) onAddChart(chart.id);
                    }}
                  >
                    <span className="grid flex-none place-items-center text-[#64748b]" aria-hidden>
                      <LineChart size={17} />
                    </span>
                    <span className="grid min-w-0 flex-1 gap-[3px] [&>small]:truncate [&>small]:text-[11px] [&>small]:text-[#64748b] [&>strong]:truncate [&>strong]:text-[13px] [&>strong]:font-semibold">
                      <strong>{chart.title}</strong>
                      <small>{chart.description || builder('chartDescription')}</small>
                    </span>
                    {!selected && (
                      <span
                        className="grid size-8 flex-none place-items-center text-[#2647b1]"
                        aria-hidden
                      >
                        <Plus size={18} />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <>
          {indicators.isPending && (
            <div className="[&>div]:grid-cols-1">
              <LoadingSkeleton isPending count={3} />
            </div>
          )}
          {indicators.isError && (
            <p role="alert" className="text-xs text-(--text-danger)">
              {builder('indicatorLoadError')}
            </p>
          )}
          <ul className="m-0 grid list-none content-start gap-2 p-0">
            {availableIndicators.map((indicator) => {
              const selected = selectedIndicators.has(indicator.id);
              return (
                <li key={indicator.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    aria-label={builder(selected ? 'widgetSelected' : 'addWidget', {
                      name: indicator.title,
                    })}
                    onClick={() => onAddIndicator(indicator.id)}
                    className="flex w-full items-center gap-3 rounded-md border border-(--border-default) bg-(--surface-default) p-3 text-start hover:bg-(--surface-neutral-hover) aria-pressed:bg-(--surface-info-subtle)"
                  >
                    <ChartNoAxesCombined
                      size={17}
                      className="shrink-0 text-(--text-tertiary)"
                      aria-hidden
                    />
                    <span className="grid min-w-0 flex-1 gap-1">
                      <strong className="truncate text-sm">{indicator.title}</strong>
                      {indicator.description && (
                        <span className="text-xs text-(--text-tertiary)">
                          {indicator.description}
                        </span>
                      )}
                    </span>
                    {!selected && <Plus size={18} aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ul>
          {!indicators.isPending && !indicators.isError && availableIndicators.length === 0 && (
            <p>{builder('emptyIndicators')}</p>
          )}
        </>
      )}
    </aside>
  );
}

export const DashboardBuilderLibrary = memo(DashboardBuilderLibraryContent);
