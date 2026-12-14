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
  dimensionGranularities,
  granularityLabels,
  isDateColumn,
  type Chart,
  type Sheet,
  type WorkbookFilter,
} from '@/features/dashboards/lib/local-workbook';
import { Button } from '@/shared/ui/atoms/button/button';
import { Checkbox } from '@/shared/ui/atoms/checkbox/checkbox';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';

import type { CatalogField } from '@/features/dashboards/lib/workbook-drag';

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
    <div className="nb-workbook-sheet-settings">
      <div className="nb-chart-type-picker" role="group" aria-label={t('marks')}>
        <div className="nb-chart-type-grid">
          {chartPickerTypes.map((chart) => {
            const Icon = chartIcons[chart];
            return (
              <button
                key={chart}
                type="button"
                title={t(chart)}
                aria-label={t(chart)}
                aria-pressed={sheet.chart === chart}
                onClick={() => onEdit({ chart })}
              >
                <Icon size={17} aria-hidden />
                <span>{t(chart)}</span>
              </button>
            );
          })}
        </div>
      </div>
      {displayChart !== 'text' && dimensionType && isDateColumn(dimensionType) && (
        <label>
          {t('dateGrouping')}
          <SelectField
            value={sheet.dimensionGranularity}
            onValueChange={(value) => {
              const dimensionGranularity = dimensionGranularities.find((item) => item === value);
              if (dimensionGranularity) onEdit({ dimensionGranularity });
            }}
          >
            {dimensionGranularities.map((value) => (
              <SelectOption key={value} value={value}>
                {t(granularityLabels[value])}
              </SelectOption>
            ))}
          </SelectField>
          {['month', 'quarter', 'year'].includes(sheet.dimensionGranularity) && (
            <small>{t('gregorianGroupingHint')}</small>
          )}
        </label>
      )}
      <fieldset
        className="nb-workbook-appearance nb-workbook-chart-config"
        aria-label={t('chartAppearance')}
        disabled={appearanceDisabled}
      >
        <legend>{t('chartAppearance')}</legend>
        {appearanceDisabled && (
          <p className="nb-chart-config-disabled-hint">{t('chartConfigRequiresPlot')}</p>
        )}
        {recommendation &&
          recommendationVisible &&
          createPortal(
            <div className="nb-chart-recommendation" role="status">
              <button
                type="button"
                className="nb-chart-recommendation-close"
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
                  className="mt-2"
                  onClick={() => onEdit({ chart: recommendation.chart })}
                >
                  {t('useRecommendedChart')}
                </Button>
              ) : null}
            </div>,
            document.body,
          )}
        <div className="nb-chart-colors" role="group" aria-label={t('color')}>
          <span className="nb-chart-control-label">{t('color')}</span>
          <div className="nb-chart-color-list">
            {['#3656c6', '#0d9488', '#0284c7', '#8b5cf6', '#db6b45', '#e3a32f'].map((color) => (
              <button
                key={color}
                type="button"
                className="nb-chart-color-swatch"
                style={{ backgroundColor: color }}
                aria-label={color}
                aria-pressed={sheet.color.toLowerCase() === color}
                onClick={() => onEdit({ color })}
              />
            ))}
            <label className="nb-custom-color" title={t('color')}>
              <span aria-hidden="true">+</span>
              <Input
                type="color"
                className="nb-workbook-color"
                aria-label={t('color')}
                value={sheet.color}
                onInput={(event) => onEdit({ color: event.currentTarget.value })}
              />
            </label>
          </div>
        </div>
        {['pie', 'donut'].includes(displayChart ?? '') && (
          <label>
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
          <div className="nb-workbook-pie-slice-color-setting">
            <span className="nb-chart-control-label">{t('pieSliceColor')}</span>
            {sheet.selectedPieSlice ? (
              <>
                <bdi className="nb-workbook-pie-slice-selected">{sheet.selectedPieSlice}</bdi>
                <div className="nb-workbook-pie-slice-color-actions">
                  <Input
                    type="color"
                    className="nb-workbook-color"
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
              <p className="nb-workbook-pie-slice-hint">{t('selectPieSlice')}</p>
            )}
          </div>
        )}
        {supportsAxes && (
          <>
            <label>
              {t('xAxisTitle')}
              <Input
                value={sheet.xAxisTitle}
                onChange={(event) => onEdit({ xAxisTitle: event.currentTarget.value })}
              />
            </label>
            <label>
              {t('yAxisTitle')}
              <Input
                value={sheet.yAxisTitle}
                onChange={(event) => onEdit({ yAxisTitle: event.currentTarget.value })}
              />
            </label>
          </>
        )}
        {displayChart !== 'text' && (
          <div className="nb-workbook-advanced-settings">
            {supportsAxes && (
              <label className="nb-workbook-setting-check">
                <Checkbox
                  checked={sheet.showGrid}
                  onCheckedChange={(checked) => onEdit({ showGrid: checked === true })}
                />
                <span>{t('showGrid')}</span>
              </label>
            )}
            <label className="nb-workbook-setting-check">
              <Checkbox
                checked={sheet.showLegend}
                onCheckedChange={(checked) => onEdit({ showLegend: checked === true })}
              />
              <span>{t('showLegend')}</span>
            </label>
            {displayChart !== 'table' && (
              <label className="nb-workbook-setting-check">
                <Checkbox
                  checked={sheet.showTooltip}
                  onCheckedChange={(checked) => onEdit({ showTooltip: checked === true })}
                />
                <span>{t('showTooltip')}</span>
              </label>
            )}
            {['pie', 'donut'].includes(displayChart ?? '') && (
              <label className="nb-workbook-setting-check">
                <Checkbox
                  checked={sheet.showValues}
                  onCheckedChange={(checked) => onEdit({ showValues: checked === true })}
                />
                <span>{t('showPercentLabels')}</span>
              </label>
            )}
            {supportsAxes && (
              <>
                {(isLineOrAreaChart || (isBarChart && sheet.barChartVariant !== 'standard')) && (
                  <label className="nb-workbook-setting-check">
                    <Checkbox
                      checked={sheet.showValues}
                      onCheckedChange={(checked) => onEdit({ showValues: checked === true })}
                    />
                    <span>{t('showValues')}</span>
                  </label>
                )}
                {isBarChart || isLineOrAreaChart ? (
                  <>
                    <label className="nb-workbook-setting-check">
                      <Checkbox
                        checked={sheet.showXAxis}
                        onCheckedChange={(checked) => onEdit({ showXAxis: checked === true })}
                      />
                      <span>{t('showXAxis')}</span>
                    </label>
                    <label className="nb-workbook-setting-check">
                      <Checkbox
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
              <label>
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
                <label className="nb-workbook-setting-check">
                  <Checkbox
                    checked={sheet.showMaxIndicator}
                    onCheckedChange={(checked) => onEdit({ showMaxIndicator: checked === true })}
                  />
                  <span>{t('showMaxIndicator')}</span>
                </label>
                <label className="nb-workbook-setting-check">
                  <Checkbox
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
                  <label className="nb-workbook-setting-check">
                    <Checkbox
                      checked={sheet.showMaxIndicator}
                      onCheckedChange={(checked) => onEdit({ showMaxIndicator: checked === true })}
                    />
                    <span>{t('showMaxIndicator')}</span>
                  </label>
                )}
                <label>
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
                    <label>
                      {t('barMinLine')}
                      <Input
                        type="number"
                        value={sheet.barMinLine}
                        onChange={(event) => onEdit({ barMinLine: event.currentTarget.value })}
                      />
                    </label>
                    <label>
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
              <label>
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
              <label>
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
        <fieldset
          className="nb-workbook-appearance nb-workbook-chart-config nb-bar-layout"
          disabled={appearanceDisabled}
        >
          <legend>{t('barLayout')}</legend>
          <label>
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
            <p className="nb-bar-layout-hint">{t('barLayoutHint')}</p>
          )}
        </fieldset>
      )}
    </div>
  );
}
