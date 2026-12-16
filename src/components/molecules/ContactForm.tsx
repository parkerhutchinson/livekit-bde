'use client';

import { useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';

import { Button } from '@/components/atoms/Button';
import { Field } from '@/components/atoms/Field';
import { StepProgress } from '@/components/atoms/StepProgress';
import { ChoiceGroup } from '@/components/molecules/ChoiceGroup';
import { contact } from '@/content/contact';
import { cn } from '@/lib/cn';
import { useUtm } from '@/lib/useUtm';

const LAST_STEP = 3;

/** Posts one flat object. `keepalive` lets it finish even if the visitor leaves. */
async function send(payload: Record<string, unknown>) {
  const response = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  });
  if (!response.ok) throw new Error(`Contact request failed: ${response.status}`);
}

/**
 * Three short steps. Every step sends all the answers so far, with any UTM values from
 * the URL, so someone who leaves after the first step can still be answered. Going back
 * keeps what was typed. Posts to `/api/contact`.
 */
export function ContactForm() {
  const [step, setStep] = useState(1);
  const [hasAdvanced, setHasAdvanced] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const formRef = useRef<HTMLFormElement>(null);
  const sentRef = useRef<HTMLParagraphElement>(null);
  const utm = useUtm();

  /** Shows a step and moves focus into it, because the focused control may be gone. */
  function goTo(next: number) {
    flushSync(() => {
      setStep(next);
      setStatus('idle');
    });
    formRef.current
      ?.querySelector<HTMLElement>(`[data-step="${next}"] :is(input, select, textarea)`)
      ?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    const answers = Object.fromEntries(new FormData(event.currentTarget));
    const payload = { step, isComplete: step === LAST_STEP, ...answers, ...utm };

    if (step < LAST_STEP) {
      // Don't hold anyone up: the next step sends these answers again.
      send(payload).catch(console.error);
      setHasAdvanced(true);
      goTo(step + 1);
      return;
    }

    setStatus('sending');
    try {
      await send(payload);
      flushSync(() => setStatus('sent'));
      sentRef.current?.focus();
    } catch (error) {
      console.error(error);
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <p ref={sentRef} tabIndex={-1} role="status" className="text-fgSuccess outline-none">
        Message sent. We’ll be in touch.
      </p>
    );
  }

  // Every step stays mounted, so its answers are kept and sent with the others.
  const stepProps = (number: number) => ({
    'data-step': number,
    className: cn('flex min-w-0 flex-col gap-5', number !== step && 'hidden'),
  });
  const legend = (
    <legend className="mb-5 w-full">
      <StepProgress step={step} total={LAST_STEP} />
    </legend>
  );

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      // Wait for the dialog's heading at first, but show later steps straight away.
      className={cn('flex stagger-rise flex-col gap-5', !hasAdvanced && '[--stagger-start:400ms]')}
    >
      <fieldset {...stepProps(1)}>
        {legend}
        <Field
          label="First name"
          name="firstName"
          autoComplete="given-name"
          maxLength={200}
          required
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={320}
          required
        />
      </fieldset>

      <fieldset {...stepProps(2)}>
        {legend}
        <Field label="Company" name="company" autoComplete="organization" maxLength={200} />
        <Field
          label="Location"
          name="location"
          placeholder="City, country"
          maxLength={200}
          className="placeholder:text-fg3"
        />
      </fieldset>

      <fieldset {...stepProps(3)}>
        {legend}
        <ChoiceGroup
          label="How do you prefer to be haunted?"
          name="haunting"
          options={contact.hauntings}
        />
        <Field as="select" label="How did you hear about us?" name="source">
          <option value="">Choose one</option>
          {contact.sources.map((source) => (
            <option key={source}>{source}</option>
          ))}
        </Field>
        <Field as="textarea" label="Message" name="message" rows={3} maxLength={5000} />
      </fieldset>

      <p className="text-sm text-fg2">
        {step === 1
          ? 'We save each step as you go, so we can reply even if you don’t finish.'
          : 'Everything on this step is optional.'}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={status === 'sending'}>
          {step < LAST_STEP ? 'Next' : status === 'sending' ? 'Sending…' : 'Send message'}
        </Button>
        {step > 1 && (
          <Button
            variant="secondary"
            disabled={status === 'sending'}
            onClick={() => goTo(step - 1)}
          >
            Back
          </Button>
        )}
        <p role="status" className="text-sm text-fgSerious">
          {status === 'error' && 'That didn’t send. Please try again.'}
        </p>
      </div>
    </form>
  );
}
