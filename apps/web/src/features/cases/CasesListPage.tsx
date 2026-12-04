import AddIcon from '@mui/icons-material/Add';
import { Button, InputAdornment, Link, Paper, Stack, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { caseStatusSchema, type Case, type CaseListQuery } from '@casework/contracts';
import { useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import { useShortcut } from '../../lib/shortcuts';
import { DataTable, PageHeader, QueryBoundary, StatusChip, type DataTableColumn } from '../../ui';
import { casePriorityLabels, caseStatusLabels, caseStatusOptions } from './case.constants';
import { useCases } from './cases.api';
import { CreateCaseDialog } from './CreateCaseDialog';

const columns: DataTableColumn<Case>[] = [
  {
    id: 'id',
    accessorKey: 'id',
    header: 'Case',
    sortFn: 'alphanumeric',
    cell: ({ row }) => (
      <Link component={RouterLink} to={`/cases/${row.original.id}`} onClick={(event) => event.stopPropagation()}>
        {row.original.id}
      </Link>
    ),
  },
  { id: 'title', accessorKey: 'title', header: 'Title', sortFn: 'text' },
  {
    id: 'status',
    accessorKey: 'status',
    header: 'Status',
    sortFn: 'text',
    cell: ({ row }) => <StatusChip tone={row.original.status} label={caseStatusLabels[row.original.status]} />,
  },
  {
    id: 'priority',
    accessorKey: 'priority',
    header: 'Priority',
    sortFn: 'text',
    cell: ({ row }) => casePriorityLabels[row.original.priority],
  },
  { id: 'assignee', accessorKey: 'assignee', header: 'Assignee', sortFn: 'text' },
  { id: 'openedOn', accessorKey: 'openedOn', header: 'Opened', sortFn: 'alphanumeric' },
];

function readQuery(params: URLSearchParams): CaseListQuery {
  const status = caseStatusSchema.safeParse(params.get('status'));
  const q = params.get('q') ?? '';
  return { status: status.success ? status.data : undefined, q: q === '' ? undefined : q };
}

export function CasesListPage() {
  const [params, setParams] = useSearchParams();
  const query = readQuery(params);
  const cases = useCases(query);
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useShortcut({ id: 'cases.new', combo: 'n', description: 'New case', group: 'Cases' }, () => setCreating(true));
  useShortcut({ id: 'cases.search', combo: '/', description: 'Search cases', group: 'Cases' }, () => searchRef.current?.focus());

  const updateParam = (key: 'status' | 'q', value: string) => {
    const next = new URLSearchParams(params);
    if (value === '') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageHeader
        title="Cases"
        subtitle="Every case you can see. Select one to view or edit it."
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>
            New case
          </Button>
        }
      />
      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
          <TextField
            label="Search"
            value={query.q ?? ''}
            onChange={(event) => updateParam('q', event.target.value)}
            inputRef={searchRef}
            placeholder="Title, case or assignee"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            select
            label="Status"
            value={query.status ?? ''}
            onChange={(event) => updateParam('status', event.target.value)}
            sx={{ minWidth: 180 }}
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
          >
            <option value="">All statuses</option>
            {caseStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </TextField>
        </Stack>
        <QueryBoundary query={cases} loadingLabel="Loading cases" isEmpty={(rows) => rows.length === 0} empty="No cases match these filters.">
          {(rows) => (
            <DataTable
              caption="Cases"
              rows={rows}
              columns={columns}
              getRowId={(row) => row.id}
              initialSort={[{ id: 'id', desc: false }]}
              onRowActivate={(row) => navigate(`/cases/${row.id}`)}
            />
          )}
        </QueryBoundary>
      </Paper>
      <CreateCaseDialog open={creating} onClose={() => setCreating(false)} onCreated={(created) => navigate(`/cases/${created.id}`)} />
    </>
  );
}
