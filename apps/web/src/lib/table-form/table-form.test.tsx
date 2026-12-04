import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { renderWithProviders } from '../../test/render';
import { defineTable } from './define-table';
import type { Changeset } from './changeset';
import { TableFormGrid } from './TableFormGrid';
import { useTableForm } from './use-table-form';

const lineSchema = z.object({
  id: z.string().optional(),
  item: z.string().min(1, 'Item is required'),
  kind: z.enum(['fee', 'cost']),
  amount: z.number({ error: 'Amount is required' }).min(0),
});

type Line = z.infer<typeof lineSchema>;

const linesTable = defineTable({
  name: 'lines',
  rowSchema: lineSchema,
  rowKey: 'id',
  columns: {
    item: { header: 'Item', editor: { kind: 'text' } },
    kind: {
      header: 'Kind',
      editor: { kind: 'select', options: [{ value: 'fee', label: 'Fee' }, { value: 'cost', label: 'Cost' }] },
    },
    amount: { header: 'Amount', align: 'right', editor: { kind: 'number' }, summary: 'sum' },
  },
  createRow: () => ({ id: undefined, item: '', kind: 'fee' as const, amount: 0 }),
  collectionRule: (rows, ctx) => {
    if (rows.reduce((sum, row) => sum + row.amount, 0) > 1000) {
      ctx.addIssue({ code: 'custom', message: 'Total cannot exceed 1000' });
    }
  },
});

const initial: Line[] = [
  { id: 'L1', item: 'Filing', kind: 'fee', amount: 100 },
  { id: 'L2', item: 'Courier', kind: 'cost', amount: 50 },
];

function Harness({ onSave }: { onSave: (changeset: Changeset<Line>) => void }) {
  const [rows] = useState(initial);
  const tableForm = useTableForm(linesTable, { rows });
  const submit = tableForm.submit((changeset) => onSave(changeset));
  return (
    <>
      <TableFormGrid tableForm={tableForm} caption="Lines" />
      <output data-testid="dirty">{String(tableForm.isDirty)}</output>
      <button type="button" onClick={() => void submit()}>
        Save
      </button>
    </>
  );
}

const summaryCells = () => within(screen.getByTestId('summary-row')).getAllByRole('cell');

describe('defineTable + useTableForm', () => {
  it('renders every row with accessible editors and a summary row', () => {
    renderWithProviders(<Harness onSave={vi.fn()} />);
    expect(screen.getByRole('textbox', { name: 'Item, row 1' })).toHaveValue('Filing');
    expect(screen.getByRole('combobox', { name: 'Kind, row 2' })).toHaveValue('cost');
    expect(summaryCells()[2]).toHaveTextContent('150');
    expect(screen.getByTestId('dirty')).toHaveTextContent('false');
  });

  it('tracks modified, new and deleted rows and emits a minimal changeset', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderWithProviders(<Harness onSave={onSave} />);

    const amount = screen.getByRole('spinbutton', { name: 'Amount, row 1' });
    await user.clear(amount);
    await user.type(amount, '120');
    expect(amount.closest('tr')).toHaveAttribute('data-row-state', 'modified');
    expect(summaryCells()[2]).toHaveTextContent('170');

    await user.click(screen.getByRole('button', { name: 'Remove row 2' }));
    await user.click(screen.getByRole('button', { name: 'Add row' }));
    await user.type(screen.getByRole('textbox', { name: 'Item, row 2' }), 'Translation');
    expect(screen.getByRole('textbox', { name: 'Item, row 2' }).closest('tr')).toHaveAttribute('data-row-state', 'new');
    expect(screen.getByTestId('dirty')).toHaveTextContent('true');

    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0]).toEqual({
      created: [{ item: 'Translation', kind: 'fee', amount: 0 }],
      updated: [{ id: 'L1', item: 'Filing', kind: 'fee', amount: 120 }],
      deleted: ['L2'],
    });
  });

  it('returns a row to unchanged when the edit is reverted', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Harness onSave={vi.fn()} />);
    const item = screen.getByRole('textbox', { name: 'Item, row 1' });
    await user.type(item, 'x');
    expect(screen.getByTestId('dirty')).toHaveTextContent('true');
    await user.type(item, '{Backspace}');
    expect(item.closest('tr')).toHaveAttribute('data-row-state', 'unchanged');
    expect(screen.getByTestId('dirty')).toHaveTextContent('false');
  });

  it('blocks submit on cell and collection errors', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    renderWithProviders(<Harness onSave={onSave} />);

    await user.clear(screen.getByRole('textbox', { name: 'Item, row 1' }));
    const amount = screen.getByRole('spinbutton', { name: 'Amount, row 2' });
    await user.clear(amount);
    await user.type(amount, '2000');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Item is required')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Total cannot exceed 1000');
    expect(onSave).not.toHaveBeenCalled();
  });
});
