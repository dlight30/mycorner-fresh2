import Motion from "../templates/Motion";
import { Consult } from "./PremiumFx";
import { Catalogue, type Piece } from "./StudioFx";
import { Brandmark, Buy, ContactLinks, Empty, Footer, TryBar, brandImg, groupItems, imgOf, primaryContact, sortItems, type BizTplProps } from "./shared";
import { money } from "@/lib/business";

/** Premium · interior designers and furniture makers. A gallery-style collection in a masonry wall: open any piece for finishes, dimensions and an enquiry. Design services sit in the same wall, and the page closes with a consultation request. */
const d = (v: string) => ({ "--d": v }) as React.CSSProperties;
const TONES = ["#b9a58a", "#7d8a7a", "#4a4036", "#c4b6a2", "#8a6a3d", "#9aa3a8", "#6b4f3a", "#d8cfc0"];
const tone = (t: string) => { let h = 7; for (const c of t.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TONES[h % TONES.length]; };
const SWATCH = /finish|colou?r|material|fabric|wood|upholstery/i;
const PRINCIPLES: [string, string][] = [["Made to last", "Solid materials, honest joinery and finishes that improve with use."], ["Drawn to fit", "Every piece and every room is proportioned for the people and the space it serves."], ["Finished by hand", "Small runs, made locally, and checked by the person who drew them."]];
const STEPS: [string, string][] = [["Brief", "We visit, measure and listen."], ["Concept", "Drawings, materials and a clear budget."], ["Make", "Pieces built in our workshop and partner studios."], ["Install", "Delivered, placed and styled in your home."]];
export default function Forma({ biz, items, cats, ordering, branding, trying, sample }: BizTplProps) {
  const groups = groupItems(items, cats, "The collection"); const pc = primaryContact(biz); const cover = brandImg(biz.cover_path); const ext = pc?.ext ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const withImg = sortItems(items).filter((i) => imgOf(i).length > 0); const a = cover ?? (withImg[0] ? imgOf(withImg[0])[0] : null); const b = withImg[1] ? imgOf(withImg[1])[0] : withImg[0] && imgOf(withImg[0])[1] ? imgOf(withImg[0])[1] : null;
  const pieces: Piece[] = groups.flatMap((g) => g.list.map((i) => {
    const bySpec: Record<string, string[]> = {}; i.business_item_variants.forEach((v) => (bySpec[v.group_name] ??= []).push(v.label));
    return { id: i.id, name: i.name, cat: g.name, price: i.price != null ? money(i.price, biz.currency) : "On request", note: i.unit_note, desc: i.description ?? "", imgs: imgOf(i), tag: i.featured ? "Signature" : null,
      specs: Object.entries(bySpec).map(([group, labels]) => ({ group, items: labels.map((label) => ({ label, tone: SWATCH.test(group) ? tone(label) : undefined })) })),
      action: <Buy i={i} biz={biz} ordering={ordering} label={i.kind === "service" ? "Book a consultation" : "Ask about this piece"} className="bz-btn !w-full !px-7 !py-3.5" /> };
  }));
  const hours = (biz.opening_hours ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <div id="top" className="overflow-x-clip">
      <Motion /><TryBar name={trying} sample={sample} />
      <header className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-6 sm:px-8"><a href="#top" className="flex min-w-0 items-center gap-3"><Brandmark b={biz} className="h-10 w-10 shrink-0 rounded-full text-base" /><span className="truncate text-lg font-medium tracking-tight">{biz.name}</span></a>
        <nav aria-label="Sections" className="ml-auto flex items-center gap-6 text-sm font-medium">{items.length > 0 && <a href="#collection" className="hidden hover:underline sm:block">Collection</a>}<a href="#process" className="hidden hover:underline sm:block">Process</a>{pc ? <a href={pc.href} {...ext} className="bz-btn !py-2">Enquire</a> : <a href="#studio" className="bz-btn !py-2">Enquire</a>}</nav></header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-8 sm:px-8 md:grid-cols-12 md:pb-32 md:pt-14">
        <div className="md:col-span-6">
          <p className="tpl-rise bz-eyebrow">{biz.category}{biz.location ? ` · ${biz.location}` : ""}</p>
          <h1 className="tpl-rise mt-6 break-words text-[clamp(3rem,8.5vw,7rem)] font-light leading-[.94] tracking-[-.035em]" style={d(".08s")}>{biz.name}</h1>
          {biz.description && <p className="tpl-rise bz-muted mt-8 max-w-md whitespace-pre-line text-lg leading-relaxed" style={d(".16s")}>{biz.description}</p>}
          <div className="tpl-rise mt-10 flex flex-wrap gap-3" style={d(".24s")}>{items.length > 0 && <a href="#collection" className="bz-btn !px-8 !py-3.5">Explore the collection</a>}<a href="#studio" className="bz-btn-line !px-8 !py-3.5">Book a consultation</a></div>
        </div>
        <div className="tpl-rise relative md:col-span-6" style={d(".2s")}>
          <div className="bz-soft ml-auto aspect-[4/5] w-[82%] overflow-hidden [border-radius:var(--r)]">{a ? <img data-parallax="1" src={a} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center"><Brandmark b={biz} className="h-28 w-28 rounded-full text-5xl" /></div>}</div>
          {b && <img src={b} alt="" className="absolute -bottom-8 left-0 aspect-square w-[44%] border-[10px] border-[var(--bg)] object-cover [border-radius:var(--r)]" />}
        </div>
      </section>

      <section className="border-y"><div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 sm:px-8 md:grid-cols-3 md:py-20">{PRINCIPLES.map(([t, x]) => <div key={t} data-reveal><h2 className="text-2xl font-light tracking-tight">{t}</h2><p className="bz-muted mt-3 leading-relaxed">{x}</p></div>)}</div></section>

      <section id="collection" className="mx-auto max-w-7xl scroll-mt-4 px-5 py-16 sm:px-8 md:py-28">
        <h2 data-reveal className="text-[clamp(2rem,5vw,4rem)] font-light tracking-[-.03em]">The collection</h2>
        <p data-reveal className="bz-muted mt-3 max-w-lg text-lg">Open any piece to see its finishes, dimensions and price.</p>
        <div className="mt-10">{items.length === 0 ? <Empty text="The collection is coming soon." /> : <Catalogue pieces={pieces} cats={groups.map((g) => g.name).filter(Boolean)} />}</div>
      </section>

      <section id="process" className="bz-soft scroll-mt-4 border-y"><div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:py-24">
        <h2 data-reveal className="text-[clamp(1.75rem,4vw,3rem)] font-light tracking-[-.025em]">From brief to home</h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{STEPS.map(([t, x], n) => <li key={t} data-reveal className="border-t pt-5"><span className="bz-accent-text text-sm font-medium tabular-nums">0{n + 1}</span><h3 className="mt-2 text-2xl font-light">{t}</h3><p className="bz-muted mt-2 leading-relaxed">{x}</p></li>)}</ol>
      </div></section>

      <section id="studio" className="mx-auto grid max-w-7xl scroll-mt-4 gap-12 px-5 py-16 sm:px-8 md:grid-cols-12 md:py-28">
        <div className="md:col-span-5"><h2 data-reveal className="text-[clamp(2rem,4.5vw,3.5rem)] font-light leading-[1.02] tracking-[-.03em]">Visit the studio</h2>{biz.location && <p className="mt-6 text-lg"><span className="bz-eyebrow mb-2 block">Find us</span>{biz.location}</p>}{hours.length > 0 && <p className="mt-6 whitespace-pre-line text-base"><span className="bz-eyebrow mb-2 block">By appointment</span>{hours.join("\n")}</p>}<div className="mt-8 flex flex-wrap gap-2"><ContactLinks b={biz} /></div></div>
        <div data-reveal className="bz-surface bz-border p-6 sm:p-9 md:col-span-7"><Consult name={biz.name} options={items.map((i) => i.name)} c={{ wa: biz.whatsapp || null, email: biz.contact_email, phone: biz.phone, subject: "Design consultation" }} /></div>
      </section>
      <Footer branding={branding} />
    </div>
  );
}
