import {
  BarChart3,
  ChartArea,
  ChartLine,
  ChartPie,
  Grid3X3,
  Radar,
  Spline,
  CircleDot,
  Circle,
  Play,
  Shapes,
  Square,
  Table2,
  Type,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'use-intl';

import { recommendChart } from '@/features/charts/lib/chart-design';
import {
  barChartVariants,
  chartPickerTypes,
  circularChartVariants,
  chartGridStyles,
  chartLineStyles,
  chartMarkerShapes,
  type Chart,
  type Sheet,
  type WorkbookFilter,
} from '@/features/dashboards/lib/local-workbook';
import { Button } from '@/shared/ui/atoms/button/button';
import { Checkbox } from '@/shared/ui/atoms/checkbox/checkbox';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';

import type { CatalogField } from '@/features/dashboards/lib/workbook-drag';

const chartConfigClassName = `relative m-0 grid min-h-0 min-w-0 max-h-[min(38rem,calc(100dvh-13rem))] gap-[0.4rem] overflow-auto overscroll-contain [scrollbar-width:thin] rounded-[12px] border border-(--nb-border) bg-[#f6f8fb] p-[0.4rem] [.nb-workbook-sheet_&]:max-h-none [.nb-workbook-sheet_&]:overflow-visible [.nb-workbook-sheet_&]:gap-3.5 [.nb-workbook-sheet_&]:rounded-lg [.nb-workbook-sheet_&]:border-[#d5e0ef] [.nb-workbook-sheet_&]:bg-white [.nb-workbook-sheet_&]:p-3.5 [.nb-workbook-sheet_&]:shadow-[0_4px_18px_rgba(40,67,110,0.04)] [.nb-workbook-sheet_&]:disabled:opacity-[0.56] [&>legend]:px-[0.2rem] [&>legend]:text-[0.83rem] [&>legend]:font-semibold`;

const settingLabelClassName = `grid gap-1 text-[0.82rem] text-(--nb-muted) [.nb-workbook-sheet_&]:gap-1.5 [.nb-workbook-sheet_&]:font-semibold [.nb-workbook-sheet_&]:text-[#475b78] [.nb-workbook-sheet_&]:[.advanced-settings_&]:mt-3`;

const settingCheckClassName = `flex min-h-[1.65rem] cursor-pointer items-center gap-2 rounded-[0.35rem] border border-(--nb-border) bg-[#f6f8fb] px-[0.45rem] py-[0.3rem] text-[0.82rem] text-(--nb-muted) transition-colors duration-120 hover:border-[#aebbd0] hover:bg-[#eef2f8] [&>span]:min-w-0 [&>span]:text-[0.76rem] [&>span]:font-medium [&>span]:text-(--nb-text) [.nb-workbook-sheet_&]:min-h-[42px] [.nb-workbook-sheet_&]:justify-between [.nb-workbook-sheet_&]:gap-3 [.nb-workbook-sheet_&]:rounded-none [.nb-workbook-sheet_&]:border-0 [.nb-workbook-sheet_&]:border-b [.nb-workbook-sheet_&]:border-[#eef2f7] [.nb-workbook-sheet_&]:bg-transparent [.nb-workbook-sheet_&]:px-0.5 [.nb-workbook-sheet_&]:py-2 [.nb-workbook-sheet_&]:hover:bg-[#f7f9fd] [.nb-workbook-sheet_&]:[&>span]:flex-1 [.nb-workbook-sheet_&]:[&>span]:text-[0.78rem]`;

const checkboxClassName = `[.nb-workbook-sheet_&]:relative [.nb-workbook-sheet_&]:h-[18px]! [.nb-workbook-sheet_&]:w-8! [.nb-workbook-sheet_&]:flex-none [.nb-workbook-sheet_&]:rounded-full! [.nb-workbook-sheet_&]:border-0! [.nb-workbook-sheet_&]:bg-[#cbd5e1]! [.nb-workbook-sheet_&]:shadow-none! [.nb-workbook-sheet_&]:data-[state=checked]:bg-[#4566cf]! [.nb-workbook-sheet_&]:after:absolute [.nb-workbook-sheet_&]:after:top-0.5 [.nb-workbook-sheet_&]:after:left-0.5 [.nb-workbook-sheet_&]:after:size-3.5 [.nb-workbook-sheet_&]:after:rounded-full [.nb-workbook-sheet_&]:after:bg-white [.nb-workbook-sheet_&]:after:shadow-[0_1px_3px_#0003] [.nb-workbook-sheet_&]:after:content-[''] [.nb-workbook-sheet_&]:after:transition-transform [.nb-workbook-sheet_&]:after:duration-120 [.nb-workbook-sheet_&]:data-[state=checked]:after:translate-x-3.5 [.nb-workbook-sheet_&]:[&>span]:hidden motion-reduce:transition-none motion-reduce:after:transition-none`;

const colorInputClassName = `h-[1.95rem]! cursor-pointer p-[0.2rem]! [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border [&::-webkit-color-swatch]:border-black/13 [&::-moz-color-swatch]:rounded [&::-moz-color-swatch]:border [&::-moz-color-swatch]:border-black/13`;

const chartTypeButtonClassName = `grid min-h-12 min-w-0 cursor-pointer place-items-center gap-0.75 rounded-[7px] border border-[#e1e9f4] bg-white px-0.5 py-1.25 text-[#516782] aria-pressed:border-[#9fbbed] aria-pressed:bg-[#edf3ff] aria-pressed:text-[#3158be] [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:min-h-13 [.nb-workbook-sheet_&]:flex-col [.nb-workbook-sheet_&]:items-center [.nb-workbook-sheet_&]:justify-center`;

const chartIcons: Record<Chart, LucideIcon> = {
  automatic: Play,
  bar: BarChart3,
  line: ChartLine,
  area: ChartArea,
  square: Square,
  circle: Circle,
  shape: Shapes,
  text: Type,
  table: Table2,
  pie: ChartPie,
  heatmap: Grid3X3,
  radar: Radar,
  spline: Spline,
  donut: CircleDot,
};

export type FilterEditorState = {
  field: CatalogField;
  type: string;
  condition?: WorkbookFilter;
  error?: string;
};

export function WorkbookSheetSettings({
  sheet,
  dimensionType,
  onEdit,
}: {
  sheet: Sheet;
  dimensionType?: string;
  onEdit: (patch: Partial<Sheet>) => void;
}) {
  const t = useTranslations('localWorkbook');
  const [dismissedRecommendation, setDismissedRecommendation] = useState('');
  const appearanceDisabled =
    sheet.chart === 'automatic' || !sheet.table || (!sheet.dimension && !sheet.measure);
  const recommendation = sheet.table ? recommendChart(sheet.dimension, dimensionType) : null;
  const displayChart = sheet.chart === 'automatic' ? recommendation?.chart : sheet.chart;
  const isBarChart = displayChart === 'bar';
  const isLineChart = displayChart === 'line' || displayChart === 'spline';
  const isAreaChart = displayChart === 'area';
  const isLineOrAreaChart = isLineChart || isAreaChart;
  const supportsAxes = !['pie', 'donut', 'table', 'text'].includes(displayChart ?? '');
  const recommendationKey = recommendation
    ? `${sheet.table}:${sheet.dimension}:${recommendation.chart}`
    : '';
  const recommendationVisible = Boolean(
    recommendation &&
    sheet.chart !== recommendation.chart &&
    dismissedRecommendation !== recommendationKey,
  );
  useEffect(() => {
    if (!recommendationVisible) return;
    const timer = window.setTimeout(() => setDismissedRecommendation(recommendationKey), 10000);
    return () => window.clearTimeout(timer);
  }, [recommendationKey, recommendationVisible]);

  return (
    <div className="grid max-h-full min-w-0 gap-2 self-start overflow-y-auto [grid-area:appearance] [.nb-workbook-sheet_&]:h-full [.nb-workbook-sheet_&]:content-start [.nb-workbook-sheet_&]:self-stretch [.nb-workbook-sheet_&]:overflow-auto max-[760px]:[.nb-workbook-sheet_&]:h-auto">
      <div
        className="[.nb-workbook-sheet_&]:rounded-lg [.nb-workbook-sheet_&]:border [.nb-workbook-sheet_&]:border-[#d5e0ef] [.nb-workbook-sheet_&]:bg-white [.nb-workbook-sheet_&]:p-3.5 [.nb-workbook-sheet_&]:shadow-[0_4px_18px_rgba(40,67,110,0.04)]"
        role="group"
        aria-label={t('marks')}
      >
        <div className="grid grid-cols-4 gap-1.25 [.nb-workbook-sheet_&]:grid-cols-3">
          {chartPickerTypes.map((chart) => {
            const Icon = chartIcons[chart];
            return (
              <button
                key={chart}
                className={chartTypeButtonClassName}
                type="button"
                title={t(chart)}
                aria-label={t(chart)}
                aria-pressed={sheet.chart === chart}
                onClick={() => onEdit({ chart })}
              >
                <Icon size={17} aria-hidden />
                <span className="max-w-full overflow-hidden text-[10px] text-ellipsis [.nb-workbook-sheet_&]:text-center [.nb-workbook-sheet_&]:text-[11px] [.nb-workbook-sheet_&]:leading-[1.3] [.nb-workbook-sheet_&]:whitespace-normal">
                  {t(chart)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <fieldset
        className={chartConfigClassName}
        aria-label={t('chartAppearance')}
        disabled={appearanceDisabled}
      >
        <legend>{t('chartAppearance')}</legend>
        {appearanceDisabled && (
          <p className="text-xs text-(--nb-muted)">{t('chartConfigRequiresPlot')}</p>
        )}
        {recommendation &&
          recommendationVisible &&
          createPortal(
            <div
              className="fixed top-[76px] left-6 z-[1000] w-[min(380px,calc(100vw-32px))] rounded-[12px] border border-[#cbdcf5] bg-white py-4 pr-[42px] pl-4 text-[#23395f] shadow-[0_12px_32px_rgb(15_23_42/18%)] max-[600px]:top-18 max-[600px]:left-4 [&_p]:text-[#344d70]"
              role="status"
            >
              <button
                type="button"
                className="absolute end-3 top-2.5 cursor-pointer border-0 bg-transparent text-[22px] text-[#52647e]"
                aria-label={t('close')}
                onClick={() =>
                  setDismissedRecommendation(
                    `${sheet.table}:${sheet.dimension}:${recommendation.chart}`,
                  )
                }
              >
                ×
              </button>
              <p className="font-semibold">
                {t('chartRecommendation', { chart: t(recommendation.chart) })}
              </p>
              <p className="mt-1 text-slate-600">{t(`chartReason.${recommendation.reason}`)}</p>
              {sheet.chart === 'automatic' ? (
                <p className="mt-2 text-blue-800">{t('automaticChartHint')}</p>
              ) : sheet.chart !== recommendation.chart ? (
                <Button
                  type="button"
                  variant="outline"
                  size="auto"
                  className="mt-2 rounded-[6px]! border-[#b9cdec]! bg-[#edf3ff]! px-3! py-1.75! font-semibold! text-[#234a9b]! hover:bg-[#dce9ff]! hover:text-[#173c87]! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3158be]"
                  onClick={() => onEdit({ chart: recommendation.chart })}
                >
                  {t('useRecommendedChart')}
                </Button>
              ) : null}
            </div>,
            document.body,
          )}
        <div className="min-w-0" role="group" aria-label={t('color')}>
          <span className="mb-2 block text-[0.82rem] font-semibold text-[#475b78]">
            {t('color')}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {['#3656c6', '#0d9488', '#0284c7', '#8b5cf6', '#db6b45', '#e3a32f'].map((color) => (
              <button
                key={color}
                type="button"
                className="size-6 cursor-pointer rounded-full border-2 border-white shadow-[0_0_0_1px_#cad6e5] aria-pressed:shadow-[0_0_0_2px_#3158be]"
                style={{ backgroundColor: color }}
                aria-label={color}
                aria-pressed={sheet.color.toLowerCase() === color}
                onClick={() => onEdit({ color })}
              />
            ))}
            <label
              className="relative grid! size-7 cursor-pointer place-items-center rounded-full border border-dashed border-[#91a5c2] text-[#405b80] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#3158be] [&>span]:pointer-events-none [&>span]:text-xl [&>span]:leading-none"
              title={t('color')}
            >
              <span aria-hidden="true">+</span>
              <Input
                type="color"
                className={`${colorInputClassName} absolute! inset-0 h-full! w-full! opacity-0`}
                aria-label={t('color')}
                value={sheet.color}
                onInput={(event) => onEdit({ color: event.currentTarget.value })}
              />
            </label>
          </div>
        </div>
        {['pie', 'donut'].includes(displayChart ?? '') && (
          <label className={settingLabelClassName}>
            {t('circularChartStyle')}
            <SelectField
              value={sheet.circularChartVariant}
              onValueChange={(value) => {
                const circularChartVariant = circularChartVariants.find((item) => item === value);
                if (circularChartVariant) onEdit({ circularChartVariant });
              }}
            >
              <SelectOption value="standard">{t('circularChartStandard')}</SelectOption>
              <SelectOption value="semicircle">{t('circularChartSemicircle')}</SelectOption>
              <SelectOption value="multiRing">{t('circularChartMultiRing')}</SelectOption>
            </SelectField>
          </label>
        )}
        {['pie', 'donut'].includes(displayChart ?? '') && (
          <div className="grid gap-[0.35rem] border-b border-(--nb-border) py-2">
            <span className="mb-2 block text-[0.82rem] font-semibold text-[#475b78]">
              {t('pieSliceColor')}
            </span>
            {sheet.selectedPieSlice ? (
              <>
                <bdi className="truncate text-xs text-(--nb-text)">{sheet.selectedPieSlice}</bdi>
                <div className="flex items-center gap-2">
                  <Input
                    type="color"
                    className={colorInputClassName}
                    aria-label={t('pieSliceColor')}
                    value={sheet.pieSliceColors[sheet.selectedPieSlice] ?? sheet.color}
                    onInput={(event) =>
                      onEdit({
                        pieSliceColors: {
                          ...sheet.pieSliceColors,
                          [sheet.selectedPieSlice ?? '']: event.currentTarget.value,
                        },
                      })
                    }
                  />
                </div>
              </>
            ) : (
              <p className="m-0 text-[0.72rem] text-(--nb-muted)">{t('selectPieSlice')}</p>
            )}
          </div>
        )}
        {supportsAxes && (
          <>
            <label className={settingLabelClassName}>
              {t('xAxisTitle')}
              <Input
                value={sheet.xAxisTitle}
                onChange={(event) => onEdit({ xAxisTitle: event.currentTarget.value })}
              />
            </label>
            <label className={settingLabelClassName}>
              {t('yAxisTitle')}
              <Input
                value={sheet.yAxisTitle}
                onChange={(event) => onEdit({ yAxisTitle: event.currentTarget.value })}
              />
            </label>
          </>
        )}
        {displayChart !== 'text' && (
          <div className="advanced-settings grid max-h-[calc(100dvh-11rem)] gap-[0.6rem] overflow-y-auto pe-1 [&_input[type=number]]:min-h-8 [&_input[type=number]]:rounded-[0.35rem] [&_input[type=number]]:tabular-nums [.nb-workbook-sheet_&]:gap-0 [.nb-workbook-sheet_&]:border-t [.nb-workbook-sheet_&]:border-[#e5ecf5] [.nb-workbook-sheet_&]:pt-2">
            {supportsAxes && (
              <label className={settingCheckClassName}>
                <Checkbox
                  className={checkboxClassName}
                  checked={sheet.showGrid}
                  onCheckedChange={(checked) => onEdit({ showGrid: checked === true })}
                />
                <span>{t('showGrid')}</span>
              </label>
            )}
            {supportsAxes && sheet.showGrid && (
              <label className={settingLabelClassName}>
                {t('gridStyle')}
                <SelectField
                  value={sheet.gridStyle}
                  onValueChange={(value) => {
                    const gridStyle = chartGridStyles.find((style) => style === value);
                    if (gridStyle) onEdit({ gridStyle });
                  }}
                >
                  <SelectOption value="Solid">{t('strokeSolid')}</SelectOption>
                  <SelectOption value="ShortDash">{t('strokeDashed')}</SelectOption>
                  <SelectOption value="ShortDot">{t('strokeDotted')}</SelectOption>
                </SelectField>
              </label>
            )}
            <label className={settingCheckClassName}>
              <Checkbox
                className={checkboxClassName}
                checked={sheet.showLegend}
                onCheckedChange={(checked) => onEdit({ showLegend: checked === true })}
              />
              <span>{t('showLegend')}</span>
            </label>
            {displayChart !== 'table' && (
              <label className={settingCheckClassName}>
                <Checkbox
                  className={checkboxClassName}
                  checked={sheet.showTooltip}
                  onCheckedChange={(checked) => onEdit({ showTooltip: checked === true })}
                />
                <span>{t('showTooltip')}</span>
              </label>
            )}
            {['pie', 'donut'].includes(displayChart ?? '') && (
              <label className={settingCheckClassName}>
                <Checkbox
                  className={checkboxClassName}
                  checked={sheet.showValues}
                  onCheckedChange={(checked) => onEdit({ showValues: checked === true })}
                />
                <span>{t('showPercentLabels')}</span>
              </label>
            )}
            {supportsAxes && (
              <>
                {(isLineOrAreaChart || isBarChart) && (
                  <label className={settingCheckClassName}>
                    <Checkbox
                      className={checkboxClassName}
                      checked={sheet.showValues}
                      onCheckedChange={(checked) => onEdit({ showValues: checked === true })}
                    />
                    <span>{t('showValues')}</span>
                  </label>
                )}
                {isBarChart || isLineOrAreaChart ? (
                  <>
                    <label className={settingCheckClassName}>
                      <Checkbox
                        className={checkboxClassName}
                        checked={sheet.showXAxis}
                        onCheckedChange={(checked) => onEdit({ showXAxis: checked === true })}
                      />
                      <span>{t('showXAxis')}</span>
                    </label>
                    <label className={settingCheckClassName}>
                      <Checkbox
                        className={checkboxClassName}
                        checked={sheet.showYAxis}
                        onCheckedChange={(checked) => onEdit({ showYAxis: checked === true })}
                      />
                      <span>{t('showYAxis')}</span>
                    </label>
                  </>
                ) : null}
              </>
            )}
            {isLineOrAreaChart && (
              <label className={settingLabelClassName}>
                {t('lineTension')}
                <Input
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.05}
                  value={sheet.lineTension}
                  onChange={(event) => onEdit({ lineTension: event.currentTarget.valueAsNumber })}
                />
              </label>
            )}
            {isLineOrAreaChart && (
              <>
                <label className={settingLabelClassName}>
                  {t('lineStyle')}
                  <SelectField
                    value={sheet.lineStyle}
                    onValueChange={(value) => {
                      const lineStyle = chartLineStyles.find((style) => style === value);
                      if (lineStyle) onEdit({ lineStyle });
                    }}
                  >
                    <SelectOption value="Solid">{t('strokeSolid')}</SelectOption>
                    <SelectOption value="ShortDash">{t('strokeDashed')}</SelectOption>
                    <SelectOption value="ShortDot">{t('strokeDotted')}</SelectOption>
                  </SelectField>
                </label>
                <label className={settingLabelClassName}>
                  {t('markerShape')}
                  <SelectField
                    value={sheet.markerShape}
                    onValueChange={(value) => {
                      const markerShape = chartMarkerShapes.find((shape) => shape === value);
                      if (markerShape) onEdit({ markerShape });
                    }}
                  >
                    <SelectOption value="circle">{t('markerCircle')}</SelectOption>
                    <SelectOption value="square">{t('markerSquare')}</SelectOption>
                    <SelectOption value="diamond">{t('markerDiamond')}</SelectOption>
                    <SelectOption value="triangle">{t('markerTriangle')}</SelectOption>
                  </SelectField>
                </label>
                <label className={settingCheckClassName}>
                  <Checkbox
                    className={checkboxClassName}
                    checked={sheet.showMaxIndicator}
                    onCheckedChange={(checked) => onEdit({ showMaxIndicator: checked === true })}
                  />
                  <span>{t('showMaxIndicator')}</span>
                </label>
                <label className={settingCheckClassName}>
                  <Checkbox
                    className={checkboxClassName}
                    checked={sheet.showMinIndicator}
                    onCheckedChange={(checked) => onEdit({ showMinIndicator: checked === true })}
                  />
                  <span>{t('showMinIndicator')}</span>
                </label>
              </>
            )}
            {isBarChart && (
              <>
                {sheet.barChartVariant === 'standard' && (
                  <label className={settingCheckClassName}>
                    <Checkbox
                      className={checkboxClassName}
                      checked={sheet.showMaxIndicator}
                      onCheckedChange={(checked) => onEdit({ showMaxIndicator: checked === true })}
                    />
                    <span>{t('showMaxIndicator')}</span>
                  </label>
                )}
                <label className={settingLabelClassName}>
                  {t('barRadius')}
                  <Input
                    type="range"
                    min={0}
                    max={24}
                    step={1}
                    value={sheet.barRadius}
                    onChange={(event) => onEdit({ barRadius: event.currentTarget.valueAsNumber })}
                  />
                </label>
                {sheet.barChartVariant === 'standard' && (
                  <>
                    <label className={settingLabelClassName}>
                      {t('barMinLine')}
                      <Input
                        type="number"
                        value={sheet.barMinLine}
                        onChange={(event) => onEdit({ barMinLine: event.currentTarget.value })}
                      />
                    </label>
                    <label className={settingLabelClassName}>
                      {t('barMaxLine')}
                      <Input
                        type="number"
                        value={sheet.barMaxLine}
                        onChange={(event) => onEdit({ barMaxLine: event.currentTarget.value })}
                      />
                    </label>
                  </>
                )}
              </>
            )}
            {(isLineOrAreaChart || ['square', 'circle', 'shape'].includes(displayChart ?? '')) && (
              <label className={settingLabelClassName}>
                {t('pointRadius')}
                <Input
                  type="number"
                  min={0}
                  max={12}
                  step={1}
                  value={sheet.pointRadius}
                  onChange={(event) => {
                    const pointRadius = event.currentTarget.valueAsNumber;
                    if (Number.isFinite(pointRadius)) {
                      onEdit({ pointRadius: Math.max(0, Math.min(12, pointRadius)) });
                    }
                  }}
                />
              </label>
            )}
            {isLineOrAreaChart && (
              <label className={settingLabelClassName}>
                {t('lineWidth')}
                <Input
                  type="number"
                  min={1}
                  max={5}
                  step={0.5}
                  value={sheet.lineWidth}
                  onChange={(event) => {
                    const lineWidth = event.currentTarget.valueAsNumber;
                    if (Number.isFinite(lineWidth)) {
                      onEdit({ lineWidth: Math.max(1, Math.min(5, lineWidth)) });
                    }
                  }}
                />
              </label>
            )}
          </div>
        )}
      </fieldset>
      {isBarChart && (
        <fieldset className={chartConfigClassName} disabled={appearanceDisabled}>
          <legend>{t('barLayout')}</legend>
          <label className={settingLabelClassName}>
            {t('barLayoutStyle')}
            <SelectField
              value={sheet.barChartVariant}
              onValueChange={(value) => {
                const barChartVariant = barChartVariants.find((item) => item === value);
                if (barChartVariant) onEdit({ barChartVariant });
              }}
            >
              <SelectOption value="standard">{t('barLayoutStandard')}</SelectOption>
              <SelectOption value="stacked">{t('barLayoutStacked')}</SelectOption>
              <SelectOption value="percent">{t('barLayoutPercent')}</SelectOption>
            </SelectField>
          </label>
          {sheet.barChartVariant !== 'standard' && (
            <p className="m-0 text-xs leading-normal text-[#64748b]">{t('barLayoutHint')}</p>
          )}
        </fieldset>
      )}
    </div>
  );
}
