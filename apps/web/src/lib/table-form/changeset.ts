export type RowState = 'new' | 'modified' | 'unchanged';

export interface Changeset<Row> {
  created: Row[];
  updated: Row[];
  deleted: string[];
}

type AnyRow = Record<string, unknown>;

export function rowKeyOf(row: AnyRow, rowKey: string): string | undefined {
  const value = row[rowKey];
  return typeof value === 'string' && value !== '' ? value : undefined;
}

export function rowsEqual(a: AnyRow, b: AnyRow, keys: readonly string[]): boolean {
  return keys.every((key) => Object.is(a[key], b[key]));
}

export function indexBaseline<Row extends AnyRow>(rows: readonly Row[], rowKey: string): Map<string, Row> {
  const map = new Map<string, Row>();
  for (const row of rows) {
    const key = rowKeyOf(row, rowKey);
    if (key !== undefined) map.set(key, row);
  }
  return map;
}

export function rowStateOf<Row extends AnyRow>(
  row: Row,
  baseline: ReadonlyMap<string, Row>,
  rowKey: string,
  keys: readonly string[],
): RowState {
  const key = rowKeyOf(row, rowKey);
  const original = key === undefined ? undefined : baseline.get(key);
  if (original === undefined) return 'new';
  return rowsEqual(row, original, keys) ? 'unchanged' : 'modified';
}

export function computeChangeset<Row extends AnyRow>(
  rows: readonly Row[],
  baseline: ReadonlyMap<string, Row>,
  rowKey: string,
  keys: readonly string[],
): Changeset<Row> {
  const created: Row[] = [];
  const updated: Row[] = [];
  const present = new Set<string>();
  for (const row of rows) {
    const key = rowKeyOf(row, rowKey);
    if (key !== undefined) present.add(key);
    const state = rowStateOf(row, baseline, rowKey, keys);
    if (state === 'new') {
      const { [rowKey]: _omitted, ...rest } = row;
      created.push(rest as Row);
    } else if (state === 'modified') {
      updated.push(row);
    }
  }
  const deleted = [...baseline.keys()].filter((key) => !present.has(key));
  return { created, updated, deleted };
}

export function isChangesetEmpty(changeset: Changeset<unknown>): boolean {
  return changeset.created.length === 0 && changeset.updated.length === 0 && changeset.deleted.length === 0;
}
