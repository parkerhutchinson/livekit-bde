import { useRef } from 'react';

import preview from '../../../../.storybook/preview';
import { SmokeCanvas } from '../SmokeCanvas';

/** Stands in for `SmokeStage`, which normally provides the box and the obstacle. */
function SmokeBox() {
  const obstacleRef = useRef<HTMLDivElement>(null);
  return (
    <div className="relative isolate h-96">
      <SmokeCanvas obstacleRef={obstacleRef} />
    </div>
  );
}

const meta = preview.meta({
  component: SmokeCanvas,
  args: { obstacleRef: { current: null } },
  argTypes: { obstacleRef: { control: false } },
  parameters: { layout: 'fullscreen' },
  render: () => <SmokeBox />,
});

/** Move the pointer over it to push the smoke around. */
export const Default = meta.story();

export const Light = meta.story({ globals: { theme: 'light' } });
