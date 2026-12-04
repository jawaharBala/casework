import { z } from 'zod';

export type EditorSpec<V> =
  | { kind: 'text'; placeholder?: string }
  | { kind: 'number'; min?: number; max?: number; step?: number }
  | { kind: 'select'; options: readonly { value: V; label: string }[] };

export type SummaryFn<V, Row> = (values: V[], rows: Row[]) => string | number;

export type SummarySpec<V, Row> = 'sum' | 'count' | 'avg' | SummaryFn<V, Row>;

export interface ColumnSpec<Row, K extends keyof Row> {
  header: string;
  editor?: EditorSpec<Row[K]>;
  width?: number;
  align?: 'left' | 'right';
  summary?: SummarySpec<Row[K], Row>;
  format?: (value: Row[K]) => string;
}

export type ColumnsSpec<Row> = { [K in keyof Row]?: ColumnSpec<Row, K> };

export type CollectionRule<Row> = (rows: Row[], ctx: z.RefinementCtx) => void;

export interface TableDefinitionInput<S extends z.ZodObject> {
  name: string;
  rowSchema: S;
  rowKey: keyof z.infer<S> & string;
  columns: ColumnsSpec<z.infer<S>>;
  createRow: () => z.infer<S>;
  collectionRule?: CollectionRule<z.infer<S>>;
  summaryLabel?: string;
}

export interface TableDefinition<S extends z.ZodObject> extends TableDefinitionInput<S> {
  formSchema: z.ZodType<{ rows: z.infer<S>[] }>;
  columnKeys: (keyof z.infer<S> & string)[];
}

export type RowOf<D> = D extends TableDefinition<infer S> ? z.infer<S> : never;

export function defineTable<S extends z.ZodObject>(input: TableDefinitionInput<S>): TableDefinition<S> {
  const rows = z.array(input.rowSchema);
  const collectionRule = input.collectionRule;
  const rowsWithRules = collectionRule ? rows.superRefine((value, ctx) => collectionRule(value, ctx)) : rows;
  return {
    ...input,
    formSchema: z.object({ rows: rowsWithRules }) as unknown as z.ZodType<{ rows: z.infer<S>[] }>,
    columnKeys: Object.keys(input.columns) as (keyof z.infer<S> & string)[],
  };
}
