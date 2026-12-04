import { zodResolver } from '@hookform/resolvers/zod';
import { tableFeatures, useTable, type ColumnDef, type ReactTable, type TableState } from '@tanstack/react-table';
import { useCallback, useEffect, useMemo } from 'react';
import {
  useFieldArray,
  useForm,
  useWatch,
  type Resolver,
  type UseFormReturn,
} from 'react-hook-form';
import type { z } from 'zod';
import {
  computeChangeset,
  indexBaseline,
  isChangesetEmpty,
  rowStateOf,
  type Changeset,
  type RowState,
} from './changeset';
import type { ColumnSpec, TableDefinition } from './define-table';
import { computeSummaries, type Summaries } from './summaries';

export const ROW_FIELD_KEY = '_key';

export interface FormShape<Row> {
  rows: Row[];
}

export type GridRow<Row> = Row & { [ROW_FIELD_KEY]: string };

export interface TableColumnMeta {
  key: string;
  spec: ColumnSpec<Record<string, unknown>, string>;
}

export const tableFormFeatures = tableFeatures({ columnMeta: {} as TableColumnMeta });

type Features = typeof tableFormFeatures;

export interface TableForm<Row extends Record<string, unknown>> {
  definition: TableDefinition<z.ZodObject>;
  form: UseFormReturn<FormShape<Row>>;
  table: ReactTable<Features, GridRow<Row>, TableState<Features>>;
  rows: Row[];
  rowStates: RowState[];
  deletedCount: number;
  summaries: Summaries<Row>;
  changeset: Changeset<Row>;
  isDirty: boolean;
  collectionError: string | undefined;
  addRow: () => void;
  removeRow: (index: number) => void;
  reset: () => void;
  submit: (onValid: (changeset: Changeset<Row>, rows: Row[]) => unknown) => () => Promise<void>;
}

export interface UseTableFormOptions<Row> {
  rows: readonly Row[];
}

export function useTableForm<S extends z.ZodObject, Row extends z.infer<S> & Record<string, unknown> = z.infer<S> & Record<string, unknown>>(
  definition: TableDefinition<S>,
  { rows: initialRows }: UseTableFormOptions<Row>,
): TableForm<Row> {
  const { rowKey, columnKeys, columns } = definition;

  const form = useForm<FormShape<Row>>({
    resolver: zodResolver(definition.formSchema as never) as unknown as Resolver<FormShape<Row>>,
    defaultValues: { rows: [...initialRows] } as never,
    mode: 'onChange',
  });

  useEffect(() => {
    form.reset({ rows: [...initialRows] } as never);
  }, [form, initialRows]);

  const fieldArray = useFieldArray({ control: form.control, name: 'rows' as never, keyName: ROW_FIELD_KEY });
  const watched = (useWatch({ control: form.control, name: 'rows' as never }) ?? []) as Row[];

  const baseline = useMemo(() => indexBaseline(initialRows, rowKey), [initialRows, rowKey]);
  const rowStates = watched.map((row) => rowStateOf(row, baseline, rowKey, columnKeys));
  const changeset = computeChangeset(watched, baseline, rowKey, columnKeys);
  const summaries = computeSummaries(watched, columns as never) as Summaries<Row>;

  const columnDefs = useMemo<ColumnDef<Features, GridRow<Row>>[]>(
    () =>
      columnKeys.map((key) => ({
        id: key,
        header: columns[key]?.header ?? key,
        meta: { key, spec: columns[key] as unknown as TableColumnMeta['spec'] },
      })),
    [columnKeys, columns],
  );

  const table = useTable({
    features: tableFormFeatures,
    data: fieldArray.fields as GridRow<Row>[],
    columns: columnDefs,
    getRowId: (row) => row[ROW_FIELD_KEY],
  });

  const { append, remove } = fieldArray;
  const addRow = useCallback(() => append(definition.createRow() as never), [append, definition]);
  const removeRow = useCallback((index: number) => remove(index), [remove]);
  const reset = useCallback(() => form.reset({ rows: [...initialRows] } as never), [form, initialRows]);

  const rowsError = form.formState.errors.rows as { root?: { message?: string }; message?: string } | undefined;

  return {
    definition: definition as unknown as TableDefinition<z.ZodObject>,
    form,
    table,
    rows: watched,
    rowStates,
    deletedCount: changeset.deleted.length,
    summaries,
    changeset,
    isDirty: !isChangesetEmpty(changeset),
    collectionError: rowsError?.root?.message ?? rowsError?.message,
    addRow,
    removeRow,
    reset,
    submit: (onValid) => async () => {
      await form.handleSubmit(async (values) => {
        await onValid(computeChangeset(values.rows, baseline, rowKey, columnKeys), values.rows);
      })();
    },
  };
}
