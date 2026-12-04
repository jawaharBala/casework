import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined';
import { Box, Breadcrumbs, Button, Link, Paper, Tab, Tabs, Typography } from '@mui/material';
import { lockResource } from '@casework/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useParams } from 'react-router';
import { LockBanner, useRecordLock } from '../../lib/locks';
import { useShortcut } from '../../lib/shortcuts';
import { ConfirmDialog, PageHeader, QueryBoundary, StatusChip } from '../../ui';
import { CASE_LOCK_KIND, caseStatusLabels } from './case.constants';
import type { CaseOutletContext } from './case-context';
import { caseKeys, useCase } from './cases.api';

export function CaseLayout() {
  const { caseId = '' } = useParams();
  const caseQuery = useCase(caseId);
  const lock = useRecordLock(lockResource(CASE_LOCK_KIND, caseId));
  const [dirtySections, setDirtySections] = useState<ReadonlySet<string>>(new Set());
  const [confirmingRelease, setConfirmingRelease] = useState(false);
  const location = useLocation();
  const activeTab = location.pathname.endsWith('/parties') ? 'parties' : 'details';
  const editing = lock.isHeld;
  const hasDirty = dirtySections.size > 0;
  const queryClient = useQueryClient();
  const wasHeldByOther = useRef(false);

  useEffect(() => {
    if (wasHeldByOther.current && !lock.heldByOther) {
      void queryClient.invalidateQueries({ queryKey: caseKeys.detail(caseId) });
    }
    wasHeldByOther.current = lock.heldByOther;
  }, [lock.heldByOther, queryClient, caseId]);

  const reportDirty = useCallback((section: string, dirty: boolean) => {
    setDirtySections((previous) => {
      if (previous.has(section) === dirty) return previous;
      const next = new Set(previous);
      if (dirty) next.add(section);
      else next.delete(section);
      return next;
    });
  }, []);

  const finishEditing = () => {
    if (hasDirty) setConfirmingRelease(true);
    else lock.release();
  };

  const toggleEditing = () => {
    if (editing) finishEditing();
    else void lock.acquire();
  };

  useShortcut(
    { id: 'case.edit', combo: 'mod+e', description: 'Start or finish editing this case', group: 'Case', allowInInputs: true },
    toggleEditing,
  );

  const editButton = editing ? (
    <Button variant="outlined" startIcon={<LockOpenOutlinedIcon />} onClick={finishEditing}>
      Done editing
    </Button>
  ) : (
    <Button
      variant="contained"
      startIcon={<EditOutlinedIcon />}
      onClick={() => void lock.acquire()}
      disabled={lock.status === 'acquiring' || lock.heldByOther}
    >
      Edit
    </Button>
  );

  return (
    <QueryBoundary query={caseQuery} loadingLabel="Loading case">
      {(caseRecord) => {
        const context: CaseOutletContext = { caseRecord, lock, editing, reportDirty };
        return (
          <>
            <PageHeader
              eyebrow={
                <Breadcrumbs aria-label="Breadcrumb">
                  <Link component={RouterLink} to="/cases">
                    Cases
                  </Link>
                  <Typography color="text.primary">{caseRecord.id}</Typography>
                </Breadcrumbs>
              }
              title={caseRecord.title}
              subtitle={
                <Box component="span" sx={{ display: 'inline-flex', gap: 1, alignItems: 'center' }}>
                  <StatusChip tone={caseRecord.status} label={caseStatusLabels[caseRecord.status]} />
                  Assigned to {caseRecord.assignee} · opened {caseRecord.openedOn}
                </Box>
              }
              actions={editButton}
            />
            <LockBanner lock={lock} recordLabel={caseRecord.id} />
            <Paper>
              <Tabs value={activeTab} aria-label="Case sections" sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
                <Tab label="Details" value="details" component={RouterLink} to={`/cases/${caseRecord.id}`} />
                <Tab label="Parties" value="parties" component={RouterLink} to={`/cases/${caseRecord.id}/parties`} />
              </Tabs>
              <Box sx={{ p: 3 }}>
                <Outlet context={context} />
              </Box>
            </Paper>
            <ConfirmDialog
              open={confirmingRelease}
              title="Stop editing with unsaved changes?"
              confirmLabel="Discard changes"
              cancelLabel="Keep editing"
              tone="danger"
              onCancel={() => setConfirmingRelease(false)}
              onConfirm={() => {
                setConfirmingRelease(false);
                lock.release();
              }}
            >
              Finishing now releases your lock and discards changes that have not been saved.
            </ConfirmDialog>
          </>
        );
      }}
    </QueryBoundary>
  );
}
