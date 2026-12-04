import { Button, Stack } from '@mui/material';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { ConfirmDialog } from './ConfirmDialog';
import { PageHeader } from './PageHeader';
import { StatusChip } from './StatusChip';

const meta = {
  title: 'Primitives/Overview',
  component: PageHeader,
  args: { title: 'Cases', subtitle: 'Every case you can see.' },
} satisfies Meta<typeof PageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Header: Story = {
  args: { actions: <Button variant="contained">New case</Button> },
};

export const StatusChips: Story = {
  render: () => (
    <Stack direction="row" spacing={1}>
      <StatusChip tone="open" label="Open" />
      <StatusChip tone="pending" label="Pending" />
      <StatusChip tone="closed" label="Closed" />
    </Stack>
  ),
};

function ConfirmDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>
        Leave page
      </Button>
      <ConfirmDialog
        open={open}
        title="Discard unsaved changes?"
        confirmLabel="Discard and leave"
        cancelLabel="Keep editing"
        tone="danger"
        onCancel={() => setOpen(false)}
        onConfirm={() => setOpen(false)}
      >
        You have changes on this page that have not been saved.
      </ConfirmDialog>
    </>
  );
}

export const Confirm: Story = {
  render: () => <ConfirmDemo />,
};
