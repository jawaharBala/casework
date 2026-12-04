import { Alert, Button, Stack, Typography } from '@mui/material';
import type { PartiesResponse, PartyDraft } from '@casework/contracts';
import { useEffect, useMemo } from 'react';
import { errorMessage } from '../../lib/api';
import { useShortcut } from '../../lib/shortcuts';
import { TableFormGrid, useTableForm } from '../../lib/table-form';
import { UnsavedChangesPrompt } from '../../lib/unsaved-changes';
import { QueryBoundary } from '../../ui';
import { useCaseContext, useReportDirty } from '../cases/case-context';
import { useParties, useSaveParties } from './parties.api';
import { partiesTable } from './parties.table';

interface PartiesGridProps {
  data: PartiesResponse;
}

function PartiesGrid({ data }: PartiesGridProps) {
  const { caseRecord, lock, editing } = useCaseContext();
  const rows = useMemo<PartyDraft[]>(
    () => data.parties.map(({ id, name, role, email, sharePct }) => ({ id, name, role, email, sharePct })),
    [data.parties],
  );
  const tableForm = useTableForm(partiesTable, { rows });
  const save = useSaveParties(caseRecord.id, lock.token);
  const { isDirty, changeset } = tableForm;
  const pendingSummary = `${changeset.created.length} added · ${changeset.updated.length} changed · ${changeset.deleted.length} removed`;

  useReportDirty('parties', isDirty);

  const { reset } = tableForm;
  useEffect(() => {
    if (!editing) reset();
  }, [editing, reset]);

  const submit = tableForm.submit((next) =>
    save.mutateAsync({
      version: data.caseVersion,
      created: next.created.map(({ name, role, email, sharePct }) => ({ name, role, email, sharePct })),
      updated: next.updated.map(({ id, name, role, email, sharePct }) => ({ id: id ?? '', name, role, email, sharePct })),
      deleted: next.deleted,
    }).catch(() => undefined),
  );

  useShortcut(
    { id: 'parties.save', combo: 'mod+s', description: 'Save parties', group: 'Parties', allowInInputs: true, enabled: editing },
    () => void submit(),
  );
  useShortcut(
    { id: 'parties.add', combo: 'alt+n', description: 'Add a party row', group: 'Parties', allowInInputs: true, enabled: editing },
    () => tableForm.addRow(),
  );

  return (
    <form
      noValidate
      aria-label="Parties"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <UnsavedChangesPrompt when={isDirty} />
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Shares across all parties must total 100%.
      </Typography>
      {save.isError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMessage(save.error)}
        </Alert>
      ) : null}
      <TableFormGrid tableForm={tableForm} caption={`Parties for ${caseRecord.id}`} readOnly={!editing} addLabel="Add party" />
      {editing ? (
        <Stack direction="row" spacing={1} sx={{ mt: 2, alignItems: 'center' }}>
          <Button type="submit" variant="contained" disabled={!isDirty} loading={save.isPending}>
            Save parties
          </Button>
          <Button onClick={tableForm.reset} disabled={!isDirty}>
            Discard
          </Button>
          {isDirty ? (
            <Typography variant="body2" color="text.secondary" role="status">
              {pendingSummary}
            </Typography>
          ) : null}
        </Stack>
      ) : null}
    </form>
  );
}

export function PartiesTab() {
  const { caseRecord } = useCaseContext();
  const parties = useParties(caseRecord.id);
  return (
    <QueryBoundary query={parties} loadingLabel="Loading parties">
      {(data) => <PartiesGrid data={data} />}
    </QueryBoundary>
  );
}
