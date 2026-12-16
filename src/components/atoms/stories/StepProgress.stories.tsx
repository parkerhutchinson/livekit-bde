import preview from '../../../../.storybook/preview';
import { StepProgress } from '../StepProgress';

const meta = preview.meta({
  component: StepProgress,
  args: { step: 1, total: 3 },
  argTypes: {
    step: { control: { type: 'range', min: 1, max: 6 } },
    total: { control: { type: 'range', min: 1, max: 6 } },
  },
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
});

export const FirstStep = meta.story();

export const LastStep = meta.story({ args: { step: 3 } });
