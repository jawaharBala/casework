import { useEffect, useState, type ReactNode } from 'react';
import { createShortcutRegistry, type ShortcutRegistry } from './registry';
import { ShortcutContext } from './use-shortcut';

export interface ShortcutProviderProps {
  children: ReactNode;
  registry?: ShortcutRegistry;
}

export function ShortcutProvider({ children, registry: provided }: ShortcutProviderProps) {
  const [registry] = useState(() => provided ?? createShortcutRegistry());
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => registry.handleKeyDown(event);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [registry]);
  return <ShortcutContext.Provider value={registry}>{children}</ShortcutContext.Provider>;
}
