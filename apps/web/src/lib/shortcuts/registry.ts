export interface ShortcutSpec {
  id: string;
  combo: string;
  description: string;
  group?: string;
  allowInInputs?: boolean;
  enabled?: boolean;
}

export interface ShortcutRegistration extends ShortcutSpec {
  handler: (event: KeyboardEvent) => void;
}

interface ParsedCombo {
  key: string;
  mod: boolean;
  alt: boolean;
  shift: boolean;
}

export interface ShortcutRegistry {
  register: (registration: ShortcutRegistration) => () => void;
  list: () => readonly ShortcutSpec[];
  subscribe: (listener: () => void) => () => void;
  handleKeyDown: (event: KeyboardEvent) => boolean;
}

export function parseCombo(combo: string): ParsedCombo {
  const parts = combo.toLowerCase().split('+').map((part) => part.trim());
  const key = parts[parts.length - 1] ?? '';
  return {
    key,
    mod: parts.includes('mod'),
    alt: parts.includes('alt'),
    shift: parts.includes('shift'),
  };
}

export function formatCombo(combo: string): string {
  return combo
    .split('+')
    .map((part) => {
      const lower = part.trim().toLowerCase();
      if (lower === 'mod') return 'Ctrl';
      if (lower === 'alt') return 'Alt';
      if (lower === 'shift') return 'Shift';
      return lower.length === 1 ? lower.toUpperCase() : part.trim();
    })
    .join(' + ');
}

export function matchesCombo(event: KeyboardEvent, combo: string): boolean {
  const parsed = parseCombo(combo);
  const mod = event.ctrlKey || event.metaKey;
  if (parsed.mod !== mod || parsed.alt !== event.altKey) return false;
  if (parsed.shift && !event.shiftKey) return false;
  const eventKey = event.key.toLowerCase();
  if (eventKey === parsed.key) return true;
  return parsed.key.length === 1 && event.code.toLowerCase() === `key${parsed.key}`;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function createShortcutRegistry(): ShortcutRegistry {
  let registrations: ShortcutRegistration[] = [];
  let snapshot: readonly ShortcutSpec[] = [];
  const listeners = new Set<() => void>();

  const publish = () => {
    snapshot = registrations.map(({ handler: _handler, ...spec }) => spec);
    listeners.forEach((listener) => listener());
  };

  return {
    register(registration) {
      registrations = [...registrations.filter((entry) => entry.id !== registration.id), registration];
      publish();
      return () => {
        registrations = registrations.filter((entry) => entry !== registration);
        publish();
      };
    },
    list: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    handleKeyDown(event) {
      if (event.defaultPrevented || event.repeat) return false;
      const editable = isEditableTarget(event.target);
      for (let index = registrations.length - 1; index >= 0; index -= 1) {
        const entry = registrations[index];
        if (entry === undefined || entry.enabled === false) continue;
        if (editable && !entry.allowInInputs) continue;
        if (!matchesCombo(event, entry.combo)) continue;
        event.preventDefault();
        entry.handler(event);
        return true;
      }
      return false;
    },
  };
}
