import type { Meta, StoryObj } from '@storybook/react-vite';
import { ShortcutHelpDialog } from './ShortcutHelpDialog';
import { useShortcut } from './use-shortcut';

function WithRegisteredShortcuts() {
  useShortcut({ id: 'demo.save', combo: 'mod+s', description: 'Save the current form', allowInInputs: true }, () => undefined);
  useShortcut({ id: 'demo.new', combo: 'n', description: 'New case' }, () => undefined);
  useShortcut({ id: 'demo.add', combo: 'alt+n', description: 'Add a party row' }, () => undefined);
  return <ShortcutHelpDialog open onClose={() => undefined} />;
}

const meta = {
  title: 'Foundations/ShortcutHelpDialog',
  component: WithRegisteredShortcuts,
} satisfies Meta<typeof WithRegisteredShortcuts>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Registry: Story = {};
