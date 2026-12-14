'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from './Avatar';

export type NavLink = { href: string; label: string };
type Account = { username: string; name: string; avatar: string | null; admin: boolean; member: boolean } | null;

export function HeaderMenu({ links, account }: { links: NavLink[]; account: Account }) {
  const [open, setOpen] = useState(false);
  const [acctOpen, setAcctOpen] = useState(false);
  const pathname = usePathname();
  const acctRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
    setAcctOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setAcctOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (acctRef.current && !acctRef.current.contains(e.target as Node)) setAcctOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const accountLinks = account
    ? [
        { href: `/u/${account.username}`, label: 'Your profile' },
        { href: '/settings', label: 'Settings and accounts' },
        ...(account.member ? [{ href: '/write', label: 'Write a post' }] : []),
        ...(account.admin ? [{ href: '/admin', label: 'Admin panel' }] : []),
      ]
    : [];

  return (
    <>
      {account ? (
        <div className="relative hidden lg:block" ref={acctRef}>
          <button
            type="button"
            className="flex items-center gap-2 rounded-full p-1 pr-3 hover:bg-surface-2 transition-colors min-h-11"
            aria-expanded={acctOpen}
            aria-haspopup="menu"
            onClick={() => setAcctOpen((v) => !v)}
          >
            <Avatar name={account.name} url={account.avatar} size={32} />
            <span className="text-sm font-medium max-w-32 truncate">{account.name}</span>
          </button>
          {acctOpen && (
            <div role="menu" className="absolute right-0 mt-2 w-56 card p-1.5 shadow-[var(--shadow)]">
              {accountLinks.map((l) => (
                <Link key={l.href} role="menuitem" href={l.href} className="block rounded-md px-3 py-2.5 text-sm hover:bg-surface-2">
                  {l.label}
                </Link>
              ))}
              <form action="/auth/signout" method="post">
                <button role="menuitem" className="w-full text-left rounded-md px-3 py-2.5 text-sm hover:bg-surface-2 text-bad">
                  Sign out
                </button>
              </form>
            </div>
          )}
        </div>
      ) : (
        <div className="hidden lg:flex items-center gap-2">
          <Link href="/login" className="btn btn-ghost btn-sm">Sign in</Link>
          <Link href="/signup" className="btn btn-primary btn-sm">Join the club</Link>
        </div>
      )}

      <button
        type="button"
        className="btn btn-ghost lg:hidden !px-0 w-11"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
      </button>

      {/* Rendered into <body>: the header's backdrop blur would otherwise trap this fixed panel inside the 64px header. */}
      {open && createPortal(
        <div id="mobile-menu" className="fixed inset-x-0 top-16 bottom-0 z-50 bg-surface overflow-y-auto border-t border-line lg:hidden">
          <nav aria-label="Mobile" className="wrap py-6 flex flex-col gap-1">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="font-display text-2xl font-semibold py-3 border-b border-line">
                {l.label}
              </Link>
            ))}
            <div className="mt-6 flex flex-col gap-2">
              {account ? (
                <>
                  {accountLinks.map((l) => (
                    <Link key={l.href} href={l.href} className="btn btn-secondary w-full">
                      {l.label}
                    </Link>
                  ))}
                  <form action="/auth/signout" method="post">
                    <button className="btn btn-ghost w-full text-bad">Sign out</button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/signup" className="btn btn-primary w-full">Join the club</Link>
                  <Link href="/login" className="btn btn-secondary w-full">Sign in</Link>
                </>
              )}
            </div>
          </nav>
        </div>,
        document.body,
      )}
    </>
  );
}
