import Link from "next/link";

/** The My Corner mark: a rounded corner bracket. Draws in the surrounding text colour (border-current), so it can sit on any tile. */
export function LogoGlyph({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block h-4 w-4 rounded-tl-lg border-l-[3px] border-t-[3px] border-current ${className}`} />;
}

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="My Corner home">
      <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/80 bg-white/70 text-steel shadow-glass">
        <LogoGlyph />
      </span>
      <span className="text-lg font-semibold tracking-tight text-ink">My Corner</span>
    </Link>
  );
}
