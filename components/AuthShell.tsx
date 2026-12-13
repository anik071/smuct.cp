import { LogoMark } from './Logo';

export function AuthShell({ title, lede, children, wide = false }: { title: string; lede?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="wrap py-12 md:py-20">
      <div className={`mx-auto ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
        <LogoMark className="h-12 w-auto" />
        <h1 className="mt-6 text-[2rem]">{title}</h1>
        {lede && <p className="mt-2 text-muted">{lede}</p>}
        <div className="card mt-8 p-6 sm:p-8">{children}</div>
      </div>
    </div>
  );
}
