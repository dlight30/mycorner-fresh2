import type { Metadata } from "next";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import ReviewsSection from "@/components/ReviewsSection";
import PreviewFrame from "@/components/home/PreviewFrame";
import ExamplesRail from "@/components/home/ExamplesRail";
import { BusinessShot, PortfolioShot } from "@/components/home/Previews";
import { BIZ_TEMPLATES, type BizTemplate } from "@/lib/business";
import { TEMPLATES, type Template } from "@/lib/portfolio";
import { BRAND_STYLES } from "@/lib/brand";
import { shortHost } from "@/components/home/PreviewFrame";
import { LANDING_PAGES, landingPath } from "@/lib/landing-pages";
import { jsonLd, pageMeta } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-url";

/** Public marketing page: nothing here depends on who is signed in, so it is built once and refreshed every 5 minutes instead of rendering on every visit. */
export const revalidate = 300;

const HOME = { title: "My Corner: Create a Portfolio or Online Business Page", description: "Create a professional portfolio or online business page. Showcase your work, display products, receive orders and share everything through one link." };
/* Canonical, Open Graph and Twitter tags come from pageMeta; the relative path resolves against metadataBase (NEXT_PUBLIC_SITE_URL), so the canonical here is https://mycorner.sbs/. */
export const metadata: Metadata = pageMeta({ title: HOME.title, description: HOME.description, path: "/" });
/** Structured data: only facts that are true and visible on the site (name, address, logo). No ratings, reviews, prices or contact details are invented. */
const HOME_LD = { "@context": "https://schema.org", "@graph": [
  { "@type": "Organization", "@id": `${absoluteUrl("/")}#organization`, name: "My Corner", alternateName: "MyCorner", url: absoluteUrl("/"), logo: absoluteUrl("/icon-512.png") },
  { "@type": "WebSite", "@id": `${absoluteUrl("/")}#website`, name: "My Corner", url: absoluteUrl("/"), inLanguage: "en-NG", publisher: { "@id": `${absoluteUrl("/")}#organization` } },
] };

const ptpl = (id: Template) => TEMPLATES.find((t) => t.id === id)!;
const btpl = (id: BizTemplate) => BIZ_TEMPLATES.find((t) => t.id === id)!;
const first2 = (best: string) => best.split(",").slice(0, 2).map((s) => s.trim()).join(", ");
const tick = <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

/** The link people share. Uses the real site address with a plain placeholder name. */
function LinkChip({ className = "" }: { className?: string }) {
  return (
    <div className={`glass-solid inline-flex items-center gap-2.5 !rounded-full py-2 pl-3 pr-4 text-sm ${className}`}>
      <span className="grid h-7 w-7 place-items-center rounded-full bg-steel/15 text-steel"><svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg></span>
      <span className="font-medium">{shortHost()}/<span className="text-steel">yourname</span></span>
    </div>
  );
}

function Caption({ name, tier, best }: { name: string; tier: string; best: string }) {
  return (
    <div className="mt-3 px-1">
      <p className="flex items-center gap-2 font-medium">{name}<span className="rounded-full bg-steel/10 px-2 py-0.5 text-xs font-normal text-steel">{tier === "free" ? "Free" : "Premium"}</span></p>
      <p className="mt-0.5 text-sm text-mist">{best}</p>
    </div>
  );
}

const STEPS: { title: string; text: string; visual: React.ReactNode }[] = [
  { title: "Choose Portfolio or Business", text: "Start with the kind of page that fits what you do.", visual: <div className="flex gap-2"><span className="rounded-full bg-[#c9ccf5] px-3.5 py-1.5 text-sm font-medium text-[#262a6b] dark:bg-[#2b3163] dark:text-[#d4d7ff]">Portfolio</span><span className="rounded-full bg-[#f6d3b0] px-3.5 py-1.5 text-sm font-medium text-[#6b3a10] dark:bg-[#5a3a1d] dark:text-[#ffd9b3]">Business</span></div> },
  { title: "Customise with your content", text: "Add your work or products, pick a template and make it yours.", visual: <div className="flex items-center gap-2"><span className="h-7 w-7 rounded-full bg-steel" /><span className="h-7 w-7 rounded-full bg-[#8b8cf0]" /><span className="h-7 w-7 rounded-full bg-[#f0a35e]" /><span className="h-7 w-7 rounded-full bg-[#3fae8c]" /><span className="ml-1 h-2 w-14 rounded bg-mist/30" /></div> },
  { title: "Publish and share your link", text: "Your page goes live on its own address. Send it anywhere.", visual: <LinkChip className="!py-1.5 text-xs" /> },
];

const FEATURES: { title: string; text: string; tint: string; art: React.ReactNode; span?: string }[] = [
  { title: "Your own shareable page", text: "One address for everything you do. Put it in your bio, your messages or on a card.", tint: "bg-[#dce6f7] dark:bg-[#1c2c47]", span: "lg:col-span-2", art: <LinkChip /> },
  { title: "Portfolio and project showcase", text: "Projects with images, roles and tags, plus links to your work elsewhere.", tint: "bg-[#dedfff] dark:bg-[#26294f]", art: <div className="grid grid-cols-3 gap-1.5">{["bg-[#8b8cf0]", "bg-steel/70", "bg-[#b9bbf7]", "bg-steel/40", "bg-[#8b8cf0]/60", "bg-steel"].map((c, i) => <span key={i} className={`h-9 rounded-lg ${c}`} />)}</div> },
  { title: "Business product catalogue", text: "List products, menu items or services, with options, add-ons and stock.", tint: "bg-[#fbe3cb] dark:bg-[#4a3220]", art: <div className="space-y-1.5">{[["w-24", "w-10"], ["w-20", "w-12"], ["w-28", "w-8"]].map(([a, b], i) => <div key={i} className="flex items-center gap-2"><span className="h-6 w-6 rounded-md bg-[#f0a35e]" /><span className={`h-2 ${a} rounded bg-ink/60`} /><span className={`ml-auto h-2 ${b} rounded bg-ink/30`} /></div>)}</div> },
  { title: "Customer ordering", text: "Customers add to a cart and check out. You manage every order from your dashboard, with delivery or collection.", tint: "bg-[#d5efe6] dark:bg-[#18372f]", art: <div className="flex items-center gap-2"><span className="rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-white">Add to cart</span><span className="grid h-7 w-7 place-items-center rounded-full bg-[#3fae8c] text-xs font-semibold text-white">3</span></div> },
  { title: "Online payments", text: "Customers can pay online at checkout. Payments are processed by Flutterwave.", tint: "bg-[#fbdde3] dark:bg-[#47212b]", art: <div className="flex items-center gap-2"><span className="h-7 w-11 rounded-md bg-gradient-to-br from-[#f43f5e] to-[#9f1239]" /><span className="h-2 w-16 rounded bg-ink/40" /></div> },
  { title: "Templates and customisation", text: `${TEMPLATES.length} portfolio and ${BIZ_TEMPLATES.length} business templates. Business pages also switch between ${BRAND_STYLES.length} colour styles and change accent, font and corners.`, tint: "bg-[#d8ecf5] dark:bg-[#1a3340]", span: "lg:col-span-2", art: <div className="flex gap-1.5">{["#0e7490", "#c2410c", "#3f6b45", "#d4af37", "#7a3b69", "#3d5a80"].map((c) => <span key={c} className="h-7 w-7 rounded-full ring-2 ring-white/70 dark:ring-white/20" style={{ background: c }} />)}</div> },
];

export default function Home() {
  const bz = "mt-4 space-y-2 text-sm";
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(HOME_LD) }} />
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-3 px-5 py-5">
        <Logo />
        <nav className="hidden gap-8 text-sm text-mist md:flex" aria-label="Main"><a href="#examples" className="hover:text-ink">Examples</a><a href="#how-it-works" className="hover:text-ink">How it works</a><a href="#features" className="hover:text-ink">Features</a><a href="#reviews" className="hover:text-ink">Reviews</a><Link href="/pricing" className="hover:text-ink">Pricing</Link></nav>
        <div className="flex items-center gap-2 max-md:ml-auto"><ThemeToggle /><Link href="/login" className="btn-ghost !px-4 !py-2.5 sm:!px-5">Sign in</Link><Link href="/signup" className="btn !px-4 !py-2.5 sm:!px-5">Get started</Link></div>
      </header>

      <main className="home">
        {/* Hero: says what My Corner is, and shows real pages people can create. */}
        <div className="relative">
          <div className="home-glow" aria-hidden />
        <section className="relative mx-auto grid max-w-6xl items-center gap-8 px-5 pb-12 pt-6 sm:pb-16 lg:grid-cols-[1fr_1.05fr] lg:gap-6 lg:pb-24 lg:pt-14">
          <div className="relative">
            <h1 className="display text-[2.4rem] sm:text-6xl lg:text-[3.9rem]">
              <span className="block">Your portfolio.</span><span className="block">Your business.</span><span className="block text-steel">Your own corner online.</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-mist sm:text-lg">Create a professional portfolio or online business page. Showcase your work, display products, receive orders and share everything through one link.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/signup" className="btn">Create your MyCorner</Link><a href="#examples" className="btn-ghost">Explore examples</a></div>
            <p className="mt-4 text-sm text-mist">Free to start. No coding needed.</p>
          </div>
          <div className="relative mx-auto h-[300px] w-full max-w-[340px] sm:h-[390px] sm:max-w-[520px] lg:h-[480px] lg:max-w-none" role="img" aria-label="Examples of a portfolio page and a business page made with My Corner">
            <div className="home-float absolute left-0 top-0 hidden -rotate-[5deg] opacity-90 sm:block" style={{ ["--fd" as string]: "-1.4s" }}>
              <PreviewFrame w={1280} h={840} scaleClass="[--s:.17] sm:[--s:.2] lg:[--s:.27]"><PortfolioShot id="aperture" /></PreviewFrame>
            </div>
            <div className="home-float absolute right-0 top-3 rotate-[2deg] sm:top-8 lg:top-10">
              <PreviewFrame w={1280} h={840} scaleClass="[--s:.17] sm:[--s:.25] lg:[--s:.33]"><PortfolioShot id="folio" /></PreviewFrame>
            </div>
            <div className="home-float absolute bottom-0 left-0 -rotate-[3deg] sm:left-6 lg:left-4" style={{ ["--fd" as string]: "-3.2s" }}>
              <PreviewFrame w={390} h={800} chrome="phone" scaleClass="[--s:.26] sm:[--s:.34] lg:[--s:.42]"><BusinessShot id="glow" /></PreviewFrame>
            </div>
            <div className="home-float absolute -bottom-2 right-0 sm:bottom-2 lg:bottom-6" style={{ ["--fd" as string]: "-5s" }}><LinkChip /></div>
          </div>
        </section>
        </div>

        {/* Portfolio or Business */}
        <section id="choose" className="mx-auto grid max-w-6xl gap-5 px-5 pb-16 md:grid-cols-2 sm:pb-20" aria-label="Choose your kind of page">
          <article className="home-reveal flex flex-col overflow-hidden rounded-[32px] border border-white/70 bg-[#dedfff] p-6 shadow-glass dark:border-white/10 dark:bg-[#26294f] sm:p-8">
            <h2 className="display text-3xl">Portfolio</h2>
            <p className="mt-2 max-w-sm text-mist">For photographers, videographers, designers, developers, freelancers and other creatives.</p>
            <ul className={bz}><li className="flex gap-2">{tick}Projects with images, roles and tags</li><li className="flex gap-2">{tick}Links to your work on other sites</li><li className="flex gap-2">{tick}An enquiry form so people can reach you</li></ul>
            <Link href="/signup" className="btn mt-6 self-start">Create a Portfolio</Link>
            <div className="mt-7 h-[150px] overflow-hidden sm:h-[220px] lg:h-[250px]" aria-hidden>
              <PreviewFrame w={1280} h={840} scaleClass="[--s:.23] sm:[--s:.38] md:[--s:.23] lg:[--s:.36]"><PortfolioShot id="stage" /></PreviewFrame>
            </div>
          </article>
          <article className="home-reveal flex flex-col overflow-hidden rounded-[32px] border border-white/70 bg-[#fbe3cb] p-6 shadow-glass dark:border-white/10 dark:bg-[#4a3220] sm:p-8">
            <h2 className="display text-3xl">Business</h2>
            <p className="mt-2 max-w-sm text-mist">For shops, food vendors, fashion brands, beauty businesses and other sellers.</p>
            <ul className={bz}><li className="flex gap-2">{tick}A catalogue of products, menu items or services</li><li className="flex gap-2">{tick}A cart and checkout for customer orders</li><li className="flex gap-2">{tick}Orders and details in your dashboard</li></ul>
            <Link href="/signup" className="btn mt-6 self-start">Create a Business page</Link>
            <div className="mt-7 flex h-[150px] justify-center overflow-hidden sm:h-[220px] lg:h-[250px]" aria-hidden>
              <PreviewFrame w={390} h={800} chrome="phone" scaleClass="[--s:.5] lg:[--s:.55]"><BusinessShot id="atelier" /></PreviewFrame>
            </div>
          </article>
        </section>

        {/* Real example pages */}
        <section id="examples" className="mx-auto max-w-6xl scroll-mt-6 px-5 pb-16 sm:pb-24" aria-labelledby="examples-h">
          <h2 id="examples-h" className="display text-3xl sm:text-4xl">Pages you can create</h2>
          <p className="mt-3 max-w-lg text-mist">These are the actual My Corner templates, shown with sample content. Your own work replaces it.</p>

          <h3 className="mt-10 text-lg font-semibold">Portfolio templates</h3>
          <div className="mt-3">
            <ExamplesRail label="portfolio examples">
              {(["index", "lookbook", "byline", "blueprint"] as Template[]).map((id) => (
                <li key={id} className="w-[282px] shrink-0 snap-start sm:w-[333px] lg:w-[384px]">
                  <PreviewFrame w={1280} h={900} scaleClass="[--s:.22] sm:[--s:.26] lg:[--s:.3]"><PortfolioShot id={id} /></PreviewFrame>
                  <Caption name={ptpl(id).name} tier={ptpl(id).tier} best={first2(ptpl(id).best)} />
                </li>))}
            </ExamplesRail>
          </div>

          <h3 className="mt-8 text-lg font-semibold">Business templates</h3>
          <div className="mt-3">
            <ExamplesRail label="business examples">
              {(["savour", "carte", "ritual", "fade"] as BizTemplate[]).map((id) => (
                <li key={id} className="w-[187px] shrink-0 snap-start sm:w-[203px] lg:w-[223px]">
                  <PreviewFrame w={390} h={780} chrome="phone" scaleClass="[--s:.46] sm:[--s:.5] lg:[--s:.55]"><BusinessShot id={id} /></PreviewFrame>
                  <Caption name={btpl(id).name} tier={btpl(id).tier} best={first2(btpl(id).best)} />
                </li>))}
            </ExamplesRail>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-6 px-5 pb-16 sm:pb-24" aria-labelledby="how-h">
          <h2 id="how-h" className="display text-3xl sm:text-4xl">Three steps to your page</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="home-reveal glass-solid flex flex-col p-6">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-sm font-semibold text-white">{i + 1}</span>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-mist">{s.text}</p>
                <div className="mt-5 flex min-h-[44px] items-center" aria-hidden>{s.visual}</div>
              </li>))}
          </ol>
        </section>

        {/* Features that exist today */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-6 px-5 pb-16 sm:pb-24" aria-labelledby="features-h">
          <h2 id="features-h" className="display text-3xl sm:text-4xl">Everything on your page</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <li key={f.title} className={`home-reveal flex flex-col justify-between gap-6 rounded-[28px] border border-white/70 p-6 shadow-glass dark:border-white/10 ${f.tint} ${f.span ?? ""}`}>
                <div><h3 className="text-lg font-semibold">{f.title}</h3><p className="mt-1.5 max-w-md text-sm leading-relaxed text-mist">{f.text}</p></div>
                <div aria-hidden>{f.art}</div>
              </li>))}
          </ul>
        </section>

        <ReviewsSection />

        {/* Who it is for: plain crawlable links to the audience pages. */}
        <section className="mx-auto max-w-6xl px-5 pb-16 sm:pb-20" aria-labelledby="for-h">
          <h2 id="for-h" className="display text-3xl sm:text-4xl">Made for businesses and creatives</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{LANDING_PAGES.map((x) => <li key={x.slug}><Link href={landingPath(x.slug)} className="glass-solid block p-5 hover:bg-white"><span className="font-medium">{x.short}</span><span className="mt-1 block text-sm text-mist">{x.h1}</span></Link></li>)}</ul>
        </section>

        {/* Final call to action */}
        <section className="mx-auto max-w-6xl px-5 pb-20" aria-labelledby="cta-h">
          <div className="glass relative overflow-hidden px-6 py-12 text-center sm:px-12 sm:py-16">
            <h2 id="cta-h" className="display relative mx-auto max-w-2xl text-3xl sm:text-5xl">Create your MyCorner</h2>
            <p className="relative mx-auto mt-4 max-w-md text-mist">Choose Portfolio or Business, add your content and share one link.</p>
            <div className="relative mt-7 flex flex-wrap justify-center gap-3"><Link href="/signup" className="btn">Create your MyCorner</Link><Link href="/pricing" className="btn-ghost">See pricing</Link></div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/70 py-8 dark:border-white/10"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 text-sm text-mist"><Logo /><nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Footer">{LANDING_PAGES.map((x) => <Link key={x.slug} href={landingPath(x.slug)} className="hover:text-ink">{x.short}</Link>)}<Link href="/pricing" className="hover:text-ink">Pricing</Link><Link href="/login" className="hover:text-ink">Sign in</Link><Link href="/signup" className="hover:text-ink">Create an account</Link></nav><span>© {new Date().getFullYear()} My Corner</span></div></footer>
    </>
  );
}
