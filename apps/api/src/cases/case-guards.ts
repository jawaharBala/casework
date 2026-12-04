import { lockResource, type Case } from '@casework/contracts';
import { ApiException } from '../common/api-exception.js';
import type { LockService } from '../locks/lock.service.js';
import type { CaseStore } from '../store/case.store.js';

export const CASE_LOCK_KIND = 'case';

export function requireCase(store: CaseStore, id: string): Case {
  const found = store.get(id);
  if (!found) throw ApiException.notFound(`Case ${id}`);
  return found;
}

export function requireEditableCase(
  store: CaseStore,
  locks: LockService,
  id: string,
  token: string | undefined,
  version: number,
): Case {
  const found = requireCase(store, id);
  if (!locks.verify(lockResource(CASE_LOCK_KIND, id), token)) throw ApiException.lockRequired();
  if (found.version !== version) throw ApiException.versionConflict();
  return found;
}
