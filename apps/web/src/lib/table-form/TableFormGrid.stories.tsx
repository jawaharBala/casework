import type { Meta, StoryObj } from '@storybook/react-vite';
import { z } from 'zod';
import { defineTable } from './define-table';
import { TableFormGrid } from './TableFormGrid';
import { useTableForm } from './use-table-form';

const feeSchema = z.object({
  id: z.string().optional(),
  item: z.string().min(1, 'Item is required'),
  kind: z.enum(['fee', 'cost']),
  amount: z.number({ error: 'Amount is required' }).min(0, 'Amount cannot be negative'),
});

type Fee = z.infer<typeof feeSchema>;

const feesTable = defineTable({
  name: 'fees',
  rowSchema: feeSchema,
  rowKey: 'id',
  columns: {
    item: { header: 'Item', editor: { kind: 'text', placeholder: 'Description' }, summary: 'count' },
    kind: {
      header: 'Kind',
      width: 140,
      editor: { kind: 'select', options: [{ value: 'fee', label: 'Fee' }, { value: 'cost', label: 'Cost' }] },
      format: (kind) => (kind === 'fee' ? 'Fee' : 'Cost'),
    },
    amount: { header: 'Amount', width: 140, align: 'right', editor: { kind: 'number', min: 0 }, summary: 'sum' },
  },
  createRow: () => ({ id: undefined, item: '', kind: 'fee' as const, amount: 0 }),
  collectionRule: (rows, ctx) => {
    if (rows.reduce((sum, row) => sum + row.amount, 0) > 1000) ctx.addIssue({ code: 'custom', message: 'Total cannot exceed 1000' });
  },
});

const rows: Fee[] = [
  { id: 'F1', item: 'Filing fee', kind: 'fee', amount: 250 },
  { id: 'F2', item: 'Courier', kind: 'cost', amount: 40 },
  { id: 'F3', item: 'Translation', kind: 'cost', amount: 310 },
];

interface GridDemoProps {
  readOnly: boolean;
  initialRows: Fee[];
}

function GridDemo({ readOnly, initialRows }: GridDemoProps) {
  const tableForm = useTableForm(feesTable, { rows: initialRows });
  return <TableFormGrid tableForm={tableForm} caption="Fees" readOnly={readOnly} addLabel="Add fee" />;
}

const meta = {
  title: 'Foundations/TableFormGrid',
  component: GridDemo,
  args: { readOnly: false, initialRows: rows },
} satisfies Meta<typeof GridDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Editable: Story = {};

export const ReadOnly: Story = { args: { readOnly: true } };

export const Empty: Story = { args: { initialRows: [] } };
