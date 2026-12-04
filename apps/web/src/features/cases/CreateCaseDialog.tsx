import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material';
import { createCaseSchema, type Case, type CreateCase } from '@casework/contracts';
import { applyServerErrors, useEntityForm } from '../../lib/forms';
import { FormSelectField, FormTextField } from '../../ui';
import { casePriorityOptions, caseStatusOptions } from './case.constants';
import { useCreateCase } from './cases.api';

const emptyCase: CreateCase = { title: '', status: 'open', priority: 'medium', assignee: '', description: '' };

export interface CreateCaseDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (created: Case) => void;
}

export function CreateCaseDialog({ open, onClose, onCreated }: CreateCaseDialogProps) {
  const form = useEntityForm(createCaseSchema, emptyCase);
  const create = useCreateCase();
  const close = () => {
    form.reset(emptyCase);
    onClose();
  };
  const submit = form.handleSubmit(async (values) => {
    try {
      const created = await create.mutateAsync(values);
      close();
      onCreated(created);
    } catch (error) {
      applyServerErrors(form, error);
    }
  });

  return (
    <Dialog open={open} onClose={close} aria-labelledby="create-case-title" fullWidth maxWidth="sm">
      <form onSubmit={submit} noValidate>
        <DialogTitle id="create-case-title">New case</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <FormTextField control={form.control} name="title" label="Title" required />
            <Stack direction="row" spacing={2}>
              <FormSelectField control={form.control} name="status" label="Status" options={caseStatusOptions} />
              <FormSelectField control={form.control} name="priority" label="Priority" options={casePriorityOptions} />
            </Stack>
            <FormTextField control={form.control} name="assignee" label="Assignee" required />
            <FormTextField control={form.control} name="description" label="Description" multiline minRows={3} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>Cancel</Button>
          <Button type="submit" variant="contained" loading={create.isPending}>
            Create case
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
