import type { Case } from '@casework/contracts';
import { useEffect } from 'react';
import { useOutletContext } from 'react-router';
import type { RecordLock } from '../../lib/locks';

export interface CaseOutletContext {
  caseRecord: Case;
  lock: RecordLock;
  editing: boolean;
  reportDirty: (section: string, dirty: boolean) => void;
}

export function useCaseContext(): CaseOutletContext {
  return useOutletContext<CaseOutletContext>();
}

export function useReportDirty(section: string, dirty: boolean): void {
  const { reportDirty } = useCaseContext();
  useEffect(() => {
    reportDirty(section, dirty);
    return () => reportDirty(section, false);
  }, [reportDirty, section, dirty]);
}
