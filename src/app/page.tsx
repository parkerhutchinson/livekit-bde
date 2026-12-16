import { ContactDialog } from '@/components/organisms/ContactDialog';
import { Hero } from '@/components/organisms/Hero';
import { SiteHeader } from '@/components/organisms/SiteHeader';
import { SmokeStage } from '@/components/organisms/SmokeStage';
import { contact } from '@/content/contact';
import { launch } from '@/content/launch';
import { navigation } from '@/content/navigation';

export default function Home() {
  return (
    <>
      <SiteHeader links={navigation} />
      <main className="flex flex-1 flex-col">
        <SmokeStage className="flex flex-1 flex-col">
          <Hero
            eyebrow={launch.eyebrow}
            headline={launch.headline}
            subhead={launch.subhead}
            primaryCta={{ label: launch.primaryCta.label, dialogId: 'contact' }}
            secondaryCta={launch.secondaryCta}
          />
          <ContactDialog
            id="contact"
            eyebrow={contact.eyebrow}
            headline={contact.headline}
            subhead={contact.subhead}
          />
        </SmokeStage>
      </main>
    </>
  );
}
