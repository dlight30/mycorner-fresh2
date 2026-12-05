import type { Metadata } from "next";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import PreviewFrame from "@/components/home/PreviewFrame";
import { BusinessShot, PortfolioShot } from "@/components/home/Previews";
import { BIZ_TEMPLATES } from "@/lib/business";
import { TEMPLATES } from "@/lib/portfolio";
import { LANDING_PAGES, landingBySlug, landingPath, type Preview } from "@/lib/landing-pages";
import { jsonLd, pageMeta } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";

export const landingMetadata = (slug: string): Metadata => { const p = landingBySlug(slug); return pageMeta({ title: p.title, description: p.description, path: landingPath(slug) }); };

/** Name, tier and "best for" for a preview come straight from the template catalogue, so the page can never describe a template that does not exist. */
function Shot({ p }: { p: Preview }) {
  const t = p.kind === "business" ? BIZ_TEMPLATES.find((x) => x.id === p.id) : TEMPLATES.find((x) => x.id === p.id);
  if (!t) return null;
  return (
    <li className="min-w-0">
      {p.kind === "business"
        ? <div className="flex justify-center"><PreviewFrame w={390} h={780} chrome="phone" scaleClass="[--s:.5]"><BusinessShot id={p.id} /></PreviewFrame></div>
        : <PreviewFrame w={1280} h={840} scaleClass="[--s:.22] sm:[--s:.25] lg:[--s:.27]"><PortfolioShot id={p.id} /></PreviewFrame>}
      <div className="mt-3 px-1 text-center sm:text-left">
        <p className="flex items-center justify-center gap-2 font-medium sm:justify-start">{t.name}<span className="rounded-full bg-steel/10 px-2 py-0.5 text-xs font-normal text-steel">{t.tier === "free" ? "Free" : "Premium"}</span></p>
        <p className="mt-0.5 text-sm text-mist">{t.best}</p>
      </div>
    </li>
  );
}

export default function LandingPageView({ slug }: { slug: string }) {
  const p = landingBySlug(slug); const url = absoluteUrl(landingPath(slug));
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": `${url}#webpage`, url, name: p.title, description: p.description, inLanguage: "en-NG", isPartOf: { "@type": "WebSite", name: "My Corner", url: absoluteUrl("/") } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") }, { "@type": "ListItem", position: 2, name: p.short, item: url }] },
      { "@type": "FAQPage", mainEntity: p.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
  const related = p.related.map(landingBySlug);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(graph) }} />
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-3 px-5 py-5">
        <Logo />
        <nav className="hidden gap-8 text-sm text-mist md:flex" aria-label="Main"><Link href="/#examples" className="hover:text-ink">Examples</Link><Link href="/#features" className="hover:text-ink">Features</Link><Link href="/pricing" className="hover:text-ink">Pricing</Link></nav>
        <div className="flex items-center gap-2 max-md:ml-auto"><ThemeToggle /><Link href="/login" className="btn-ghost !px-4 !py-2.5 sm:!px-5">Sign in</Link><Link href="/signup" className="btn !px-4 !py-2.5 sm:!px-5">Get started</Link></div>
      </header>

      <main className="home mx-auto max-w-6xl px-5 pb-20">
        <nav aria-label="Breadcrumb" className="pt-2 text-sm text-mist"><ol className="flex flex-wrap items-center gap-2"><li><Link href="/" className="underline underline-offset-4 hover:text-ink">Home</Link></li><li aria-hidden>/</li><li aria-current="page" className="text-ink">{p.short}</li></ol></nav>

        <section className="grid gap-6 pb-14 pt-8 sm:pt-12" aria-labelledby="hero-h">
          <h1 id="hero-h" className="display max-w-3xl text-[2.2rem] leading-[1.05] sm:text-5xl lg:text-6xl">{p.h1}</h1>
          <p className="max-w-2xl text-base leading-relaxed text-mist sm:text-lg">{p.lead}</p>
          <div className="flex flex-wrap gap-3"><Link href="/signup" className="btn">{p.cta}</Link><Link href="/pricing" className="btn-ghost">See pricing in naira</Link></div>
          <p className="text-sm text-mist">Free to start. No coding needed.</p>
        </section>

        <section className="grid gap-8 border-t border-ink/10 py-12 lg:grid-cols-2 lg:gap-14" aria-labelledby="problem-h">
          <div><h2 id="problem-h" className="display text-3xl sm:text-4xl">{p.problemTitle}</h2></div>
          <ul className="space-y-4 text-mist">{p.problems.map((x) => <li key={x} className="leading-relaxed">{x}</li>)}</ul>
        </section>

        <section className="grid gap-6 border-t border-ink/10 py-12 lg:grid-cols-2 lg:gap-14" aria-labelledby="solution-h">
          <h2 id="solution-h" className="display text-3xl sm:text-4xl">{p.solutionTitle}</h2>
          <p className="leading-relaxed text-mist">{p.solution}</p>
        </section>

        <section className="border-t border-ink/10 py-12" aria-labelledby="features-h">
          <h2 id="features-h" className="display text-3xl sm:text-4xl">What you can do with My Corner</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{p.features.map((f) => <li key={f.title} className="glass-solid p-6"><h3 className="text-lg font-semibold">{f.title}</h3><p className="mt-1.5 text-sm leading-relaxed text-mist">{f.text}</p></li>)}</ul>
        </section>

        <section className="border-t border-ink/10 py-12" aria-labelledby="previews-h">
          <h2 id="previews-h" className="display text-3xl sm:text-4xl">{p.previewsTitle}</h2>
          <p className="mt-3 max-w-xl text-mist">{p.previewsIntro}</p>
          <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{p.previews.map((x) => <Shot key={`${x.kind}-${x.id}`} p={x} />)}</ul>
        </section>

        <section className="border-t border-ink/10 py-12" aria-labelledby="steps-h">
          <h2 id="steps-h" className="display text-3xl sm:text-4xl">How to get started</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">{p.steps.map((s, i) => <li key={s.title} className="glass-solid flex flex-col p-6"><span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-sm font-semibold text-white">{i + 1}</span><h3 className="mt-4 text-lg font-semibold">{s.title}</h3><p className="mt-1 text-sm text-mist">{s.text}</p></li>)}</ol>
        </section>

        <section className="grid gap-6 border-t border-ink/10 py-12 lg:grid-cols-2 lg:gap-14" aria-labelledby="know-h">
          <h2 id="know-h" className="display text-3xl sm:text-4xl">Good to know</h2>
          <ul className="space-y-4 text-mist">{p.goodToKnow.map((x) => <li key={x} className="leading-relaxed">{x}</li>)}</ul>
        </section>

        <section className="border-t border-ink/10 py-12" aria-labelledby="faq-h">
          <h2 id="faq-h" className="display text-3xl sm:text-4xl">Frequently asked questions</h2>
          <div className="mt-8 grid gap-x-14 gap-y-8 lg:grid-cols-2">{p.faqs.map((f) => <div key={f.q}><h3 className="text-lg font-semibold">{f.q}</h3><p className="mt-1.5 leading-relaxed text-mist">{f.a}</p></div>)}</div>
        </section>

        <section className="glass relative overflow-hidden px-6 py-12 text-center sm:px-12 sm:py-16" aria-labelledby="cta-h">
          <h2 id="cta-h" className="display mx-auto max-w-2xl text-3xl sm:text-5xl">Ready to create your page?</h2>
          <p className="mx-auto mt-4 max-w-md text-mist">Choose Portfolio or Business, add your content and share one link.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3"><Link href="/signup" className="btn">{p.cta}</Link><Link href="/pricing" className="btn-ghost">See pricing</Link></div>
        </section>

        <section className="pt-14" aria-labelledby="related-h">
          <h2 id="related-h" className="text-xl font-semibold">More ways to use My Corner</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">{related.map((r) => <li key={r.slug}><Link href={landingPath(r.slug)} className="glass-solid block p-5 hover:bg-white"><span className="font-medium">{r.short}</span><span className="mt-1 block text-sm text-mist">{r.h1}</span></Link></li>)}</ul>
        </section>
      </main>

      <footer className="border-t border-white/70 py-8 dark:border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-x-6 gap-y-6 px-5 text-sm text-mist">
          <Logo />
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Who My Corner is for">{LANDING_PAGES.map((x) => <Link key={x.slug} href={landingPath(x.slug)} className="hover:text-ink">{x.short}</Link>)}</nav>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Footer"><Link href="/pricing" className="hover:text-ink">Pricing</Link><Link href="/login" className="hover:text-ink">Sign in</Link><Link href="/signup" className="hover:text-ink">Create an account</Link></nav>
          <span>© {new Date().getFullYear()} My Corner</span>
        </div>
      </footer>
    </>
  );
}
