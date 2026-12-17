import { Eyebrow } from '@/components/atoms/Eyebrow';
import { Heading } from '@/components/atoms/Heading';
import { Text } from '@/components/atoms/Text';
import { CtaGroup, type Cta } from '@/components/molecules/CtaGroup';
import { cn } from '@/lib/cn';

type HeroProps = {
  /** Short label above the headline. */
  eyebrow: string;
  headline: string;
  subhead: string;
  primaryCta: Cta;
  secondaryCta?: Cta;
  className?: string;
};

/**
 * Opening section of a page. Holds the page's only `h1`. Its copy fades out while a dialog
 * in the same `SmokeStage` is open.
 */
export function Hero({
  eyebrow,
  headline,
  subhead,
  primaryCta,
  secondaryCta,
  className,
}: HeroProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className={cn('flex flex-1 flex-col justify-center', className)}
    >
      <header
        data-smoke-copy
        className="mx-auto flex w-full max-w-5xl flex-col items-start gap-6 px-6 py-24 transition-opacity duration-500 group-has-[dialog[open]]/stage:opacity-0 group-has-[dialog[open]]/stage:duration-200"
      >
        <Eyebrow>{eyebrow}</Eyebrow>
        <Heading as="h1" id="hero-heading">
          {headline}
        </Heading>
        <Text>{subhead}</Text>
        <CtaGroup primary={primaryCta} secondary={secondaryCta} />
      </header>
    </section>
  );
}
