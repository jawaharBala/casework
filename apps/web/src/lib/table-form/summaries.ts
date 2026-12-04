import type { ColumnsSpec } from './define-table';

export type Summaries<Row> = Partial<Record<keyof Row & string, string | number>>;

function numeric(values: unknown[]): number[] {
  return values.map((value) => (typeof value === 'number' && Number.isFinite(value) ? value : 0));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeSummaries<Row extends Record<string, unknown>>(
  rows: Row[],
  columns: ColumnsSpec<Row>,
): Summaries<Row> {
  const result: Summaries<Row> = {};
  for (const key of Object.keys(columns) as (keyof Row & string)[]) {
    const spec = columns[key]?.summary;
    if (spec === undefined) continue;
    const values = rows.map((row) => row[key]);
    if (spec === 'count') result[key] = rows.length;
    else if (spec === 'sum') result[key] = round(numeric(values).reduce((a, b) => a + b, 0));
    else if (spec === 'avg') result[key] = rows.length === 0 ? 0 : round(numeric(values).reduce((a, b) => a + b, 0) / rows.length);
    else result[key] = spec(values, rows);
  }
  return result;
}
