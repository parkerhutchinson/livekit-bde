import { Logo } from '@/components/atoms/Logo';
import { NavLink } from '@/components/atoms/NavLink';
import { ThemeToggle } from '@/components/atoms/ThemeToggle';

type SiteHeaderProps = {
  /** Pages to list in the navigation, in order. */
  links: readonly { label: string; href: string }[];
};

/** Site-wide header: logo, navigation and the theme toggle. */
export function SiteHeader({ links }: SiteHeaderProps) {
  return (
    <header className="flex items-center gap-6 border-b px-6 py-4">
      <Logo variant="lockup" className="mr-auto" />
      <nav aria-label="Main">
        <ul role="list" className="flex items-center gap-6">
          {links.map((link) => (
            <li key={link.href} className="flex">
              <NavLink href={link.href}>{link.label}</NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <ThemeToggle />
    </header>
  );
}
