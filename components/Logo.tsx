import { LOGO_MARK_PATH, LOGO_TEXT_PATH } from '@/lib/logo-paths';

/** The full club logo, traced from the original artwork. Colours follow the theme. */
export function FullLogo({ className, title = 'SMUCT Competitive Programming Community' }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 734 220" className={className} role="img" aria-label={title}>
      <path fill="var(--logo-text)" fillRule="evenodd" d={LOGO_TEXT_PATH} />
      <path fill="var(--logo-mark)" fillRule="evenodd" d={LOGO_MARK_PATH} />
    </svg>
  );
}

/** The brain, puzzle and semicolon mark on its own. */
export function LogoMark({ className, color = 'var(--logo-mark)' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="484 2 248 220" className={className} aria-hidden="true">
      <path fill={color} fillRule="evenodd" d={LOGO_MARK_PATH} />
    </svg>
  );
}
