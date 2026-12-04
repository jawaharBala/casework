import type { Meta, StoryObj } from '@storybook/react-vite';
import { LockBanner } from './LockBanner';

const meta = {
  title: 'Foundations/LockBanner',
  component: LockBanner,
  args: { recordLabel: 'CASE-1008', lock: { status: 'held', holder: { name: 'Ada', expiresAt: 0 }, heldByOther: false } },
} satisfies Meta<typeof LockBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Held: Story = {};

export const HeldByOther: Story = {
  args: { lock: { status: 'denied', holder: { name: 'Grace', expiresAt: 0 }, heldByOther: true } },
};

export const Lost: Story = {
  args: { lock: { status: 'lost', holder: { name: 'Grace', expiresAt: 0 }, heldByOther: true } },
};

export const Unavailable: Story = {
  args: { lock: { status: 'denied', holder: null, heldByOther: false } },
};
