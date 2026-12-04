import { Alert, Button, Stack } from '@mui/material';
import { caseFieldsSchema, type CaseFields } from '@casework/contracts';
import { useEffect, useMemo } from 'react';
import { applyServerErrors, useEntityForm } from '../../lib/forms';
import { useShortcut } from '../../lib/shortcuts';
import { UnsavedChangesPrompt } from '../../lib/unsaved-changes';
import { FormSelectField, FormTextField } from '../../ui';
import { casePriorityOptions, caseStatusOptions } from './case.constants';
import { useCaseContext, useReportDirty } from './case-context';
import { useUpdateCase } from './cases.api';

export function CaseDetailsTab() {
  const { caseRecord, lock, editing } = useCaseContext();
  const values = useMemo<CaseFields>(
    () => ({
      title: caseRecord.title,
      status: caseRecord.status,
      priority: caseRecord.priority,
      assignee: caseRecord.assignee,
      description: caseRecord.description,
    }),
    [caseRecord],
  );
  const form = useEntityForm(caseFieldsSchema, values);
  const update = useUpdateCase(caseRecord.id, lock.token);
  const isDirty = form.formState.isDirty;
  const readOnly = !editing;
  const rootError = form.formState.errors.root?.server?.message;

  useReportDirty('details', isDirty);

  useEffect(() => {
    if (!editing) form.reset(values);
  }, [editing, form, values]);

  const save = form.handleSubmit(async (fields) => {
    try {
      await update.mutateAsync({ ...fields, version: caseRecord.version });
    } catch (error) {
      applyServerErrors(form, error);
    }
  });

  useShortcut(
    { id: 'case.details.save', combo: 'mod+s', description: 'Save case details', group: 'Case', allowInInputs: true, enabled: editing },
    () => void save(),
  );

  return (
    <form onSubmit={save} noValidate aria-label="Case details">
      <UnsavedChangesPrompt when={isDirty} />
      {rootError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {rootError}
        </Alert>
      ) : null}
      <Stack spacing={2} sx={{ maxWidth: 720 }}>
        <FormTextField control={form.control} name="title" label="Title" required readOnly={readOnly} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <FormSelectField control={form.control} name="status" label="Status" options={caseStatusOptions} readOnly={readOnly} />
          <FormSelectField control={form.control} name="priority" label="Priority" options={casePriorityOptions} readOnly={readOnly} />
          <FormTextField control={form.control} name="assignee" label="Assignee" required readOnly={readOnly} />
        </Stack>
        <FormTextField control={form.control} name="description" label="Description" multiline minRows={4} readOnly={readOnly} />
        {editing ? (
          <Stack direction="row" spacing={1}>
            <Button type="submit" variant="contained" disabled={!isDirty} loading={update.isPending}>
              Save details
            </Button>
            <Button onClick={() => form.reset(values)} disabled={!isDirty}>
              Discard
            </Button>
          </Stack>
        ) : null}
      </Stack>
    </form>
  );
}
