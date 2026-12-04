import { render, screen, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { createMemoryRouter, Link, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { UnsavedChangesPrompt } from './UnsavedChangesPrompt';

function EditPage() {
  const [value, setValue] = useState('');
  return (
    <>
      <UnsavedChangesPrompt when={value !== ''} />
      <label>
        Notes
        <input value={value} onChange={(event) => setValue(event.target.value)} />
      </label>
      <Link to="/elsewhere">Leave</Link>
    </>
  );
}

function setup() {
  const router = createMemoryRouter(
    [
      { path: '/edit', element: <EditPage /> },
      { path: '/elsewhere', element: <h1>Elsewhere</h1> },
    ],
    { initialEntries: ['/edit'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('UnsavedChangesPrompt', () => {
  it('lets clean pages navigate freely', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('link', { name: 'Leave' }));
    expect(screen.getByRole('heading', { name: 'Elsewhere' })).toBeInTheDocument();
  });

  it('blocks navigation from a dirty page until the user decides', async () => {
    const user = userEvent.setup();
    const router = setup();
    await user.type(screen.getByLabelText('Notes'), 'draft');
    await user.click(screen.getByRole('link', { name: 'Leave' }));

    const dialog = await screen.findByRole('dialog', { name: 'Discard unsaved changes?' });
    expect(router.state.location.pathname).toBe('/edit');

    await user.click(screen.getByRole('button', { name: 'Keep editing' }));
    await waitForElementToBeRemoved(dialog);
    expect(router.state.location.pathname).toBe('/edit');
    expect(screen.getByLabelText('Notes')).toHaveValue('draft');

    await user.click(screen.getByRole('link', { name: 'Leave' }));
    await user.click(await screen.findByRole('button', { name: 'Discard and leave' }));
    expect(await screen.findByRole('heading', { name: 'Elsewhere' })).toBeInTheDocument();
  });

  it('registers a beforeunload guard only while dirty', async () => {
    const user = userEvent.setup();
    setup();
    const clean = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(clean);
    expect(clean.defaultPrevented).toBe(false);

    await user.type(screen.getByLabelText('Notes'), 'draft');
    const dirty = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirty);
    expect(dirty.defaultPrevented).toBe(true);
  });
});
