import type { KpiResult } from '@/features/kpis/api/kpi-api';

interface DashboardExportSection {
  title: string;
  query: Pick<KpiResult, 'x' | 'y'>;
}

function csvCell(value: unknown): string {
  const text =
    value === null || value === undefined
      ? ''
      : typeof value === 'string'
        ? value
        : (JSON.stringify(value) ?? '');
  const safe = typeof value !== 'number' && /^\s*[-=+@]/u.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function dashboardCsv(sections: DashboardExportSection[], headings: string[]): string {
  const rows: unknown[][] = [headings];
  for (const { title, query } of sections) {
    query.y.forEach((value, index) => {
      rows.push([title, query.x[index] ?? '', value]);
    });
  }
  return `\ufeff${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
}
