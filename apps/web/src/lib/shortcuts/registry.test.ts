import { describe, expect, it, vi } from 'vitest';
import { createShortcutRegistry, formatCombo, matchesCombo } from './registry';

function key(init: KeyboardEventInit & { target?: EventTarget }): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { cancelable: true, ...init });
  if (init.target) Object.defineProperty(event, 'target', { value: init.target });
  return event;
}

describe('shortcut registry', () => {
  it('matches modifiers exactly, treating mod as Ctrl or Meta', () => {
    expect(matchesCombo(key({ key: 's', ctrlKey: true }), 'mod+s')).toBe(true);
    expect(matchesCombo(key({ key: 's', metaKey: true }), 'mod+s')).toBe(true);
    expect(matchesCombo(key({ key: 's' }), 'mod+s')).toBe(false);
    expect(matchesCombo(key({ key: 's', ctrlKey: true, altKey: true }), 'mod+s')).toBe(false);
    expect(matchesCombo(key({ key: '?', shiftKey: true }), 'shift+?')).toBe(true);
  });

  it('dispatches to the most recently registered handler for a combo', () => {
    const registry = createShortcutRegistry();
    const page = vi.fn();
    const dialog = vi.fn();
    registry.register({ id: 'page.save', combo: 'mod+s', description: 'Save page', handler: page });
    const unregister = registry.register({ id: 'dialog.save', combo: 'mod+s', description: 'Save dialog', handler: dialog });

    registry.handleKeyDown(key({ key: 's', ctrlKey: true }));
    expect(dialog).toHaveBeenCalledTimes(1);
    expect(page).not.toHaveBeenCalled();

    unregister();
    registry.handleKeyDown(key({ key: 's', ctrlKey: true }));
    expect(page).toHaveBeenCalledTimes(1);
  });

  it('ignores typing in inputs unless the shortcut opts in', () => {
    const registry = createShortcutRegistry();
    const plain = vi.fn();
    const save = vi.fn();
    registry.register({ id: 'new', combo: 'n', description: 'New', handler: plain });
    registry.register({ id: 'save', combo: 'mod+s', description: 'Save', allowInInputs: true, handler: save });
    const input = document.createElement('input');

    expect(registry.handleKeyDown(key({ key: 'n', target: input }))).toBe(false);
    expect(registry.handleKeyDown(key({ key: 's', ctrlKey: true, target: input }))).toBe(true);
    expect(plain).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('skips disabled shortcuts and prevents the browser default when handled', () => {
    const registry = createShortcutRegistry();
    registry.register({ id: 'save', combo: 'mod+s', description: 'Save', enabled: false, handler: vi.fn() });
    const ignored = key({ key: 's', ctrlKey: true });
    expect(registry.handleKeyDown(ignored)).toBe(false);
    expect(ignored.defaultPrevented).toBe(false);

    registry.register({ id: 'save', combo: 'mod+s', description: 'Save', handler: vi.fn() });
    const handled = key({ key: 's', ctrlKey: true });
    registry.handleKeyDown(handled);
    expect(handled.defaultPrevented).toBe(true);
  });

  it('publishes a stable list for the help dialog and formats combos', () => {
    const registry = createShortcutRegistry();
    const listener = vi.fn();
    registry.subscribe(listener);
    registry.register({ id: 'save', combo: 'mod+s', description: 'Save', handler: vi.fn() });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(registry.list()).toBe(registry.list());
    expect(registry.list()).toEqual([{ id: 'save', combo: 'mod+s', description: 'Save' }]);
    expect(formatCombo('mod+shift+k')).toBe('Ctrl + Shift + K');
  });
});
