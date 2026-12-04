import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import AddIcon from '@mui/icons-material/Add';
import {
  Alert,
  Box,
  Button,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { visuallyHidden } from '@mui/utils';
import { Controller, type FieldValues, type Path } from 'react-hook-form';
import type { RowState } from './changeset';
import type { ColumnSpec } from './define-table';
import type { TableColumnMeta, TableForm } from './use-table-form';

export interface TableFormGridProps<Row extends Record<string, unknown>> {
  tableForm: TableForm<Row>;
  caption: string;
  readOnly?: boolean;
  addLabel?: string;
}

const stateLabel: Record<RowState, string> = { new: 'New row', modified: 'Modified row', unchanged: '' };

interface CellEditorProps {
  name: string;
  label: string;
  spec: ColumnSpec<Record<string, unknown>, string>;
  readOnly: boolean;
  tableForm: TableForm<Record<string, unknown>>;
}

function CellEditor({ name, label, spec, readOnly, tableForm }: CellEditorProps) {
  const editor = spec.editor;
  return (
    <Controller
      control={tableForm.form.control as never}
      name={name as Path<FieldValues>}
      render={({ field, fieldState }) => {
        if (editor === undefined || readOnly) {
          const display = spec.format ? spec.format(field.value) : String(field.value ?? '');
          return <span>{display}</span>;
        }
        const common = {
          name: field.name,
          inputRef: field.ref,
          onBlur: field.onBlur,
          error: fieldState.invalid,
          helperText: fieldState.error?.message,
          variant: 'outlined' as const,
          size: 'small' as const,
          fullWidth: true,
        };
        if (editor.kind === 'select') {
          return (
            <TextField
              {...common}
              select
              value={field.value ?? ''}
              onChange={(event) => field.onChange(event.target.value)}
              slotProps={{ select: { native: true }, htmlInput: { 'aria-label': label } }}
            >
              {editor.options.map((option) => (
                <option key={String(option.value)} value={String(option.value)}>
                  {option.label}
                </option>
              ))}
            </TextField>
          );
        }
        if (editor.kind === 'number') {
          return (
            <TextField
              {...common}
              type="number"
              value={Number.isFinite(field.value) ? field.value : ''}
              onChange={(event) => field.onChange(event.target.value === '' ? Number.NaN : Number(event.target.value))}
              slotProps={{
                htmlInput: { 'aria-label': label, min: editor.min, max: editor.max, step: editor.step, inputMode: 'decimal' },
              }}
            />
          );
        }
        return (
          <TextField
            {...common}
            value={field.value ?? ''}
            onChange={(event) => field.onChange(event.target.value)}
            placeholder={editor.placeholder}
            slotProps={{ htmlInput: { 'aria-label': label } }}
          />
        );
      }}
    />
  );
}

export function TableFormGrid<Row extends Record<string, unknown>>({
  tableForm,
  caption,
  readOnly = false,
  addLabel = 'Add row',
}: TableFormGridProps<Row>) {
  const theme = useTheme();
  const anyForm = tableForm as unknown as TableForm<Record<string, unknown>>;
  const { table, rowStates, summaries, collectionError, definition } = tableForm;
  const headerGroups = table.getHeaderGroups();
  const rows = table.getRowModel().rows;
  const leafColumns = table.getAllLeafColumns();
  const dirtyBackground = theme.palette.mode === 'light' ? theme.tokens.color.dirty : theme.tokens.color.dirtyDark;
  const newBackground = alpha(theme.palette.primary.main, 0.08);
  const summaryLabel = definition.summaryLabel ?? 'Total';
  const summaryEntries = leafColumns.map((column, index) => {
    const meta = column.columnDef.meta as TableColumnMeta;
    const value = summaries[meta.key as keyof Row & string];
    return { id: column.id, align: meta.spec.align, value, label: index === 0 && value === undefined ? summaryLabel : undefined };
  });

  return (
    <Box>
      <TableContainer>
        <Table size="small" aria-label={caption}>
          <caption style={{ captionSide: 'top', textAlign: 'left', padding: 0 }}>
            <Box component="span" sx={visuallyHidden}>
              {caption}
            </Box>
          </caption>
          <TableHead>
            {headerGroups.map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const meta = header.column.columnDef.meta as TableColumnMeta;
                  return (
                    <TableCell key={header.id} align={meta.spec.align} sx={{ width: meta.spec.width }}>
                      <table.FlexRender header={header} />
                    </TableCell>
                  );
                })}
                {readOnly ? null : (
                  <TableCell sx={{ width: 56 }}>
                    <Box component="span" sx={visuallyHidden}>
                      Actions
                    </Box>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableHead>
          <TableBody>
            {rows.map((row) => {
              const state = rowStates[row.index] ?? 'unchanged';
              const background = state === 'modified' ? dirtyBackground : state === 'new' ? newBackground : undefined;
              const rowNumber = row.index + 1;
              return (
                <TableRow key={row.id} data-row-state={state} sx={{ backgroundColor: background, verticalAlign: 'top' }} aria-label={stateLabel[state] || undefined}>
                  {row.getAllCells().map((cell) => {
                    const meta = cell.column.columnDef.meta as TableColumnMeta;
                    return (
                      <TableCell key={cell.id} align={meta.spec.align}>
                        <CellEditor
                          name={`rows.${row.index}.${meta.key}`}
                          label={`${meta.spec.header}, row ${rowNumber}`}
                          spec={meta.spec}
                          readOnly={readOnly}
                          tableForm={anyForm}
                        />
                      </TableCell>
                    );
                  })}
                  {readOnly ? null : (
                    <TableCell>
                      <Tooltip title={`Remove row ${rowNumber}`}>
                        <IconButton aria-label={`Remove row ${rowNumber}`} onClick={() => tableForm.removeRow(row.index)} size="small">
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter>
            <TableRow data-testid="summary-row">
              {summaryEntries.map((entry) => (
                <TableCell key={entry.id} align={entry.align} sx={{ fontWeight: 600, color: 'text.primary' }}>
                  {entry.label ?? entry.value ?? ''}
                </TableCell>
              ))}
              {readOnly ? null : <TableCell />}
            </TableRow>
          </TableFooter>
        </Table>
      </TableContainer>
      {collectionError ? (
        <Alert severity="error" role="alert" sx={{ mt: 1 }}>
          {collectionError}
        </Alert>
      ) : null}
      {readOnly ? null : (
        <Button startIcon={<AddIcon />} onClick={tableForm.addRow} sx={{ mt: 1 }}>
          {addLabel}
        </Button>
      )}
    </Box>
  );
}
