import { Eyebrow } from '@/components/atoms/Eyebrow';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { ContactForm } from '@/components/molecules/ContactForm';
import { SmokeDialog } from '@/components/organisms/SmokeStage';

type ContactDialogProps = {
  /** Pass the same id to the `DialogButton` that opens it. */
  id: string;
  eyebrow: string;
  headline: string;
  subhead: string;
};

/** The contact form, rising out of the smoke. Use inside a `SmokeStage`. */
export function ContactDialog({ id, eyebrow, headline, subhead }: ContactDialogProps) {
  const headingId = `${id}-heading`;

  return (
    <SmokeDialog id={id} aria-labelledby={headingId}>
      <header className="flex stagger-rise flex-col gap-4 [--stagger-start:250ms]">
        <Eyebrow>{eyebrow}</Eyebrow>
        <Heading id={headingId} className="text-4xl">
          {headline}
        </Heading>
        <Text className="text-base">{subhead}</Text>
      </header>
      <ContactForm />
    </SmokeDialog>
  );
}
