export interface StackedBarRow {
  values: string[];
  value: number;
}

/** Pivot the ordered query tuples into categories and aligned Highcharts series. */
export const pivotStackedBar = (rows: StackedBarRow[]) => {
  const categories: string[] = [];
  const categoryIndexes = new Map<string, number>();
  const seriesByKey = new Map<string, { name: string; values: Map<number, number> }>();

  for (const row of rows) {
    const category = row.values[0] ?? '';
    let index = categoryIndexes.get(category);
    if (index === undefined) {
      index = categories.length;
      categoryIndexes.set(category, index);
      categories.push(category);
    }
    const seriesValues = row.values.slice(1);
    const key = JSON.stringify(seriesValues);
    let series = seriesByKey.get(key);
    if (!series) {
      series = { name: seriesValues.join(' / '), values: new Map() };
      seriesByKey.set(key, series);
    }
    series.values.set(index, (series.values.get(index) ?? 0) + row.value);
  }

  return {
    categories,
    series: [...seriesByKey.values()].map(({ name, values }) => ({
      name,
      data: categories.map((_, index) => values.get(index) ?? null),
    })),
  };
};
