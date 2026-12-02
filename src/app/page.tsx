import type { Metadata } from "next";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import ReviewsSection from "@/components/ReviewsSection";

/** Public marketing page: nothing here depends on who is signed in, so it is built once and refreshed every 5 minutes instead of rendering on every visit. */
export const revalidate = 300;

function PortfolioPreview() {
  return (
    <div className="glass-solid w-full max-w-[300px] p-4" aria-label="Portfolio page preview">
      <div className="flex items-center gap-3"><div className="h-11 w-11 rounded-full bg-gradient-to-br from-steel/70 to-white" /><div><div className="h-2.5 w-24 rounded bg-ink/80" /><div className="mt-1.5 h-2 w-16 rounded bg-mist/40" /></div></div>
      <div className="mt-4 grid grid-cols-3 gap-2"><div className="col-span-2 row-span-2 h-28 rounded-2xl bg-steel/20" /><div className="h-[52px] rounded-2xl bg-white" /><div className="h-[52px] rounded-2xl bg-steel/35" /></div>
      <div className="mt-3 flex gap-2"><div className="h-6 w-16 rounded-full bg-white" /><div className="h-6 w-20 rounded-full bg-white/70" /></div>
    </div>
  );
}
function BusinessPreview() {
  return (
    <div className="glass-solid w-full max-w-[300px] p-4" aria-label="Business page preview">
      <div className="h-20 rounded-2xl bg-gradient-to-r from-steel/30 to-white" />
      <div className="mt-3 h-2.5 w-28 rounded bg-ink/80" /><div className="mt-1.5 h-2 w-40 rounded bg-mist/40" />
      <div className="mt-4 grid grid-cols-2 gap-2"><div className="h-16 rounded-2xl bg-white" /><div className="h-16 rounded-2xl bg-white" /></div>
      <div className="mt-3 h-8 w-full rounded-full bg-ink/85" />
    </div>
  );
}

const HOME = { title: "My Corner", description: "Your work. Your business. Your space." };
/* Relative paths resolve against metadataBase (NEXT_PUBLIC_SITE_URL), so the canonical here is https://mycorner.sbs/. */
export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: { ...HOME, url: "/", siteName: "My Corner", type: "website" }, twitter: { card: "summary", ...HOME } };
export default function Home() {
  return (
    <>
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-3 px-5 py-5">
        <Logo />
        <nav className="hidden gap-8 text-sm text-mist sm:flex" aria-label="Main"><a href="#choose" className="hover:text-ink">Choose</a><a href="#previews" className="hover:text-ink">Previews</a><a href="#reviews" className="hover:text-ink">Reviews</a><Link href="/pricing" className="hover:text-ink">Pricing</Link></nav>
        <div className="flex items-center gap-2"><ThemeToggle /><Link href="/login" className="btn-ghost !px-4 !py-2.5 sm:!px-5">Sign in</Link><Link href="/signup" className="btn !px-4 !py-2.5 sm:!px-5">Get started</Link></div>
      </header>
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 lg:grid-cols-2 lg:pt-20">
          <div>
            <h1 className="text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">Your work. Your business. Your space.</h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-mist">My Corner gives you one clean page of your own, for your portfolio or your business, with a link you can share anywhere.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/signup" className="btn">Get started</Link><a href="#previews" className="btn-ghost">See the two experiences</a></div>
          </div>
          <div className="relative mx-auto h-[420px] w-full max-w-md" aria-hidden>
            <div className="glass absolute left-0 top-6 h-72 w-64 rotate-[-6deg] p-4"><div className="h-full rounded-2xl bg-gradient-to-br from-white/80 to-steel/20" /></div>
            <div className="absolute right-0 top-0 rotate-[4deg]"><PortfolioPreview /></div>
            <div className="absolute bottom-0 left-6 rotate-[-2deg]"><BusinessPreview /></div>
          </div>
        </section>
        <section id="choose" className="mx-auto grid max-w-6xl gap-5 px-5 pb-20 md:grid-cols-2">
          <Link href="/signup" className="glass group p-8 transition hover:bg-white/75"><h2 className="text-2xl font-semibold">Create a Portfolio</h2><p className="mt-2 text-mist">For photographers, videographers, programmers, designers and other creatives.</p></Link>
          <Link href="/signup" className="glass group p-8 transition hover:bg-white/75"><h2 className="text-2xl font-semibold">Create a Business Page</h2><p className="mt-2 text-mist">For food vendors, fashion brands, retailers and service providers.</p></Link>
        </section>
        <section id="previews" className="mx-auto max-w-6xl px-5 pb-24">
          <h2 className="text-3xl font-semibold tracking-tight">Two ways to show up</h2>
          <p className="mt-2 max-w-lg text-mist">Illustrations of the page styles you will be able to build.</p>
          <div className="glass mt-8 grid items-center justify-items-center gap-10 p-8 md:grid-cols-2"><PortfolioPreview /><BusinessPreview /></div>
        </section>
        <ReviewsSection />
      </main>
      <footer className="border-t border-white/70 py-8"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 text-sm text-mist"><Logo /><span>© {new Date().getFullYear()} My Corner</span></div></footer>
    </>
  );
}
