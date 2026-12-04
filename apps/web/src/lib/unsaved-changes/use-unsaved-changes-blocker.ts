import { useEffect } from 'react';
import { useBlocker, type Blocker } from 'react-router';

export interface UnsavedChangesBlocker {
  isBlocked: boolean;
  proceed: () => void;
  stay: () => void;
}

function toResult(blocker: Blocker): UnsavedChangesBlocker {
  return {
    isBlocked: blocker.state === 'blocked',
    proceed: () => blocker.proceed?.(),
    stay: () => blocker.reset?.(),
  };
}

export function useUnsavedChangesBlocker(when: boolean): UnsavedChangesBlocker {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (!when) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [when]);

  useEffect(() => {
    if (!when && blocker.state === 'blocked') blocker.reset();
  }, [when, blocker]);

  return toResult(blocker);
}
