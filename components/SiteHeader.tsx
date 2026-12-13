import Link from 'next/link';
import { getSession, isAdmin, isApproved } from '@/lib/auth';
import { displayName } from '@/lib/format';
import { LogoMark } from './Logo';
import { HeaderMenu, type NavLink } from './HeaderMenu';
import { ThemeToggle } from './ThemeToggle';

const LINKS: NavLink[] = [
  { href: '/leaderboard', label: 'Leaderboard' },
  { href: '/contests', label: 'Contests' },
  { href: '/blog', label: 'Blog' },
  { href: '/events', label: 'Events' },
  { href: '/hall-of-fame', label: 'Hall of fame' },
  { href: '/about', label: 'About' },
];

export async function SiteHeader() {
  const { profile } = await getSession();
  const account = profile
    ? {
        username: profile.username,
        name: displayName(profile),
        avatar: profile.avatar_url,
        admin: isAdmin(profile),
        member: isApproved(profile),
      }
    : null;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="wrap flex h-16 items-center gap-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0 rounded-md" aria-label="SMUCT CP Community, home">
          <LogoMark className="h-9 w-auto" />
          <span className="font-display font-bold text-[1.05rem] leading-none tracking-tight">
            SMUCT <span className="text-primary">CP</span>
          </span>
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="px-3 py-2 rounded-md text-[0.94rem] font-medium text-muted hover:text-ink hover:bg-surface-2 transition-colors">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <HeaderMenu links={LINKS} account={account} />
        </div>
      </div>
    </header>
  );
}
