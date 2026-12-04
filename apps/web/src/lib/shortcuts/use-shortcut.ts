import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react';
import type { ShortcutRegistry, ShortcutSpec } from './registry';

export const ShortcutContext = createContext<ShortcutRegistry | null>(null);

function useRegistry(): ShortcutRegistry {
  const registry = useContext(ShortcutContext);
  if (registry === null) throw new Error('useShortcut must be used inside <ShortcutProvider>');
  return registry;
}

export function useShortcut(spec: ShortcutSpec, handler: (event: KeyboardEvent) => void): void {
  const registry = useRegistry();
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });
  const { id, combo, description, group, allowInInputs, enabled } = spec;
  useEffect(
    () =>
      registry.register({
        id,
        combo,
        description,
        group,
        allowInInputs,
        enabled,
        handler: (event) => handlerRef.current(event),
      }),
    [registry, id, combo, description, group, allowInInputs, enabled],
  );
}

export function useShortcutList(): readonly ShortcutSpec[] {
  const registry = useRegistry();
  return useSyncExternalStore(registry.subscribe, registry.list, registry.list);
}
