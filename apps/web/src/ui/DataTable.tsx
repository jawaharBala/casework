import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel } from '@mui/material';
import { useTable, type RowData, type SortingState } from '@tanstack/react-table';
import { dataTableFeatures, type DataTableColumn } from './data-table-features';

export interface DataTableProps<Row extends RowData> {
  caption: string;
  rows: Row[];
  columns: DataTableColumn<Row>[];
  getRowId: (row: Row) => string;
  initialSort?: SortingState;
  onRowActivate?: (row: Row) => void;
}

export function DataTable<Row extends RowData>({ caption, rows, columns, getRowId, initialSort = [], onRowActivate }: DataTableProps<Row>) {
  const table = useTable({
    features: dataTableFeatures,
    columns,
    data: rows,
    getRowId,
    initialState: { sorting: initialSort },
  });
  const headerGroups = table.getHeaderGroups();
  const bodyRows = table.getRowModel().rows;

  return (
    <TableContainer>
      <Table size="small" aria-label={caption}>
        <TableHead>
          {headerGroups.map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                const canSort = header.column.getCanSort();
                const ariaSort = sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined;
                return (
                  <TableCell key={header.id} aria-sort={ariaSort}>
                    {canSort ? (
                      <TableSortLabel
                        active={sorted !== false}
                        direction={sorted === false ? 'asc' : sorted}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        <table.FlexRender header={header} />
                      </TableSortLabel>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableHead>
        <TableBody>
          {bodyRows.map((row) => (
            <TableRow
              key={row.id}
              hover={onRowActivate !== undefined}
              onClick={onRowActivate ? () => onRowActivate(row.original) : undefined}
              sx={onRowActivate ? { cursor: 'pointer' } : undefined}
            >
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id}>
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
