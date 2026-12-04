import { ConfirmDialog } from '../../ui';
import { useUnsavedChangesBlocker } from './use-unsaved-changes-blocker';

export interface UnsavedChangesPromptProps {
  when: boolean;
}

export function UnsavedChangesPrompt({ when }: UnsavedChangesPromptProps) {
  const { isBlocked, proceed, stay } = useUnsavedChangesBlocker(when);
  return (
    <ConfirmDialog
      open={isBlocked}
      title="Discard unsaved changes?"
      confirmLabel="Discard and leave"
      cancelLabel="Keep editing"
      tone="danger"
      onConfirm={proceed}
      onCancel={stay}
    >
      You have changes on this page that have not been saved. Leaving will discard them.
    </ConfirmDialog>
  );
}
