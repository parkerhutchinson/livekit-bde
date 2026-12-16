import { expect } from 'storybook/test';

import { contact } from '@/content/contact';

import preview from '../../../../.storybook/preview';
import { Field } from '../Field';

const meta = preview.meta({
  component: Field,
  args: { label: 'Company', name: 'company' },
  argTypes: { as: { control: false } },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
});

export const Input = meta.story({});

export const Textarea = meta.story({
  render: () => <Field as="textarea" label="Message" name="message" />,
});

export const Select = meta.story({
  render: () => (
    <Field as="select" label="How did you hear about us?" name="source">
      <option value="">Choose one</option>
      {contact.sources.map((source) => (
        <option key={source}>{source}</option>
      ))}
    </Field>
  ),
  play: async ({ canvas, userEvent }) => {
    const select = canvas.getByRole('combobox', { name: 'How did you hear about us?' });
    await userEvent.selectOptions(select, 'GitHub');
    await expect(select).toHaveValue('GitHub');
  },
});

export const Light = meta.story({ globals: { theme: 'light' } });

export const LongLabel = meta.story({
  args: { label: 'The full name of the building, ship or battlefield you are haunting' },
});

/** The label is tied to the control: clicking it starts typing. */
export const LabelFocusesInput = meta.story({
  tags: ['!autodocs'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Company'));
    await userEvent.keyboard('Ghost Inc');
    await expect(canvas.getByRole('textbox', { name: 'Company' })).toHaveValue('Ghost Inc');
  },
});
