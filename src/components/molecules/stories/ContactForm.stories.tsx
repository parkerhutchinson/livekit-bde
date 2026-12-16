import { expect, mocked, spyOn, waitFor } from 'storybook/test';

import preview from '../../../../.storybook/preview';
import { ContactForm } from '../ContactForm';

/** Everything the form has posted so far, oldest first. */
const posted = () =>
  mocked(globalThis.fetch)
    .mock.calls.filter(([url]) => url === '/api/contact')
    .map(([, init]) => JSON.parse(String(init?.body)));

const meta = preview.meta({
  component: ContactForm,
  // Nothing leaves the story: the endpoint is replaced with one that always succeeds.
  beforeEach: () => {
    sessionStorage.clear();
    spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ ok: true }));
  },
  decorators: [
    (Story) => (
      <div className="w-96 max-w-full">
        <Story />
      </div>
    ),
  ],
});

export const Default = meta.story();

export const Light = meta.story({ globals: { theme: 'light' } });

/** Keyboard only, start to finish. Each step posts every answer so far. */
export const KeyboardToSent = meta.story({
  tags: ['!autodocs'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard('Casper{Tab}casper@example.com{Enter}');
    await expect(canvas.getByRole('textbox', { name: 'Company' })).toHaveFocus();
    await userEvent.keyboard('Ghost Inc{Enter}');
    await expect(canvas.getAllByRole('radio')[0]).toHaveFocus();
    await userEvent.keyboard(' ');
    await userEvent.click(canvas.getByRole('button', { name: 'Send message' }));

    await expect(await canvas.findByText(/Message sent/)).toHaveFocus();
    await expect(posted()).toHaveLength(3);
    await expect(posted()[0]).toMatchObject({ step: 1, isComplete: false, firstName: 'Casper' });
    await expect(posted()[2]).toMatchObject({
      step: 3,
      isComplete: true,
      email: 'casper@example.com',
      company: 'Ghost Inc',
      haunting: 'Disembodied voice',
    });
  },
});

/** Going back keeps what was typed. */
export const Back = meta.story({
  tags: ['!autodocs'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'First name' }), 'Casper');
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Email' }),
      'casper@example.com{Enter}',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await expect(canvas.getByRole('textbox', { name: 'First name' })).toHaveValue('Casper');
  },
});

/** A missing email stops the first step, and nothing is posted. */
export const MissingEmail = meta.story({
  tags: ['!autodocs'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'First name' }), 'Casper{Enter}');
    await expect(canvas.getByRole('textbox', { name: 'Email' })).toBeInvalid();
    await expect(canvas.queryByRole('textbox', { name: 'Company' })).not.toBeInTheDocument();
    await expect(posted()).toHaveLength(0);
  },
});

/** UTM values saved earlier in the visit are sent with the answers. */
export const SendsUtm = meta.story({
  tags: ['!autodocs'],
  beforeEach: () => sessionStorage.setItem('dk-utm', 'utm_source=newsletter'),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'First name' }), 'Casper');
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Email' }),
      'casper@example.com{Enter}',
    );
    await expect(posted()[0]).toMatchObject({ utm_source: 'newsletter' });
  },
});

/** If the last step fails, the form stays put so it can be sent again. */
export const SendFails = meta.story({
  play: async ({ canvas, userEvent }) => {
    // The form logs the failure; keep it out of the test output.
    spyOn(console, 'error').mockImplementation(() => {});
    spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 500 }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'First name' }), 'Casper');
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Email' }),
      'casper@example.com{Enter}',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Send message' }));
    // It may still be fading in with the rest of the form.
    await waitFor(() => expect(canvas.getByText(/didn’t send/)).toBeVisible());
    await expect(canvas.getByRole('button', { name: 'Send message' })).toBeEnabled();
  },
});
