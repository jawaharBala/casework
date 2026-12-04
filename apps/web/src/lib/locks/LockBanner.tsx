import { Alert } from '@mui/material';
import type { RecordLock } from './use-record-lock';

export interface LockBannerProps {
  lock: Pick<RecordLock, 'status' | 'holder' | 'heldByOther'>;
  recordLabel: string;
}

export function LockBanner({ lock, recordLabel }: LockBannerProps) {
  if (lock.status === 'held') {
    return (
      <Alert severity="info" sx={{ mb: 2 }}>
        You are editing {recordLabel}. Others see it as read-only until you finish.
      </Alert>
    );
  }
  if (lock.status === 'lost') {
    return (
      <Alert severity="error" role="alert" sx={{ mb: 2 }}>
        Your edit lock on {recordLabel} expired{lock.holder ? ` and ${lock.holder.name} is now editing` : ''}. Unsaved changes cannot be
        saved.
      </Alert>
    );
  }
  if (lock.status === 'denied' && lock.holder === null) {
    return (
      <Alert severity="error" role="alert" sx={{ mb: 2 }}>
        Could not get an edit lock on {recordLabel}. The lock service may be unavailable; try again.
      </Alert>
    );
  }
  if (lock.heldByOther && lock.holder) {
    return (
      <Alert severity="warning" role="status" sx={{ mb: 2 }}>
        {lock.holder.name} is editing {recordLabel}. It is read-only until they finish.
      </Alert>
    );
  }
  return null;
}
