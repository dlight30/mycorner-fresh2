// Server-renders every portfolio and business template (sample, empty and no-contact data; ordering on/off; brand overrides) and checks anchors, empty states and brand sanitising.
// Run: npx tsx --tsconfig tsconfig.test.json tests/render-templates.test.tsx   (tsconfig.test.json = base tsconfig with "jsx": "react-jsx")
import { renderToStaticMarkup } from "react-dom/server";
import PublicBusiness from "@/components/PublicBusiness";
import PublicPortfolio from "@/components/PublicPortfolio";
import { BIZ_TEMPLATES, type BP } from "@/lib/business";
import { TEMPLATES, type PP } from "@/lib/portfolio";
import { cleanBrand, BRAND_STYLES } from "@/lib/brand";
import { sampleBusiness, sampleProjects, samplePF } from "@/lib/samples";
let fails = 0; const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("FAIL", m); } };
const biz: BP = { user_id: "u", username: "demo", name: "Demo Studio", category: "Food and restaurants", description: "We cook honest food.\nCome hungry.", logo_path: null, cover_path: null, location: "12 Allen Avenue, Ikeja", contact_email: "hi@demo.com", phone: "+2348012345678", whatsapp: "2348012345678", socials: { instagram: "https://instagram.com/demo" }, opening_hours: "Mon-Fri 9am-6pm\nSat 10am-4pm", currency: "NGN" };
const pf: PP = { user_id: "u", display_name: "Ada Obi", title: "Brand designer", bio: "", category: "Graphic designer", location: null, avatar_path: null, contact_email: "ada@x.com", phone: null, website: null, socials: {}, template: "folio" };
function anchors(html: string, label: string) { const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])); for (const m of html.matchAll(/href="#([^"]+)"/g)) ok(ids.has(m[1]), `${label}: dangling anchor #${m[1]}`); }
function clean(html: string, label: string) { for (const bad of ["undefined", "NaN", "[object Object]", "null</"]) ok(!html.includes(bad), `${label}: contains "${bad}"`); }
for (const t of BIZ_TEMPLATES) {
  const sb = sampleBusiness(t.id);
  for (const [name, items, cats, b] of [["sample", sb.items, sb.cats, { ...biz, template: t.id }], ["empty", [], [], { ...biz, template: t.id, description: "", opening_hours: null, location: null, whatsapp: null, phone: null }], ["noContact", sb.items, sb.cats, { ...biz, template: t.id, whatsapp: null, phone: null, contact_email: null, socials: {} }]] as const) {
    for (const ordering of [false, true]) {
      const label = `biz:${t.id}:${name}:order=${ordering}`;
      const html = renderToStaticMarkup(<PublicBusiness biz={b as BP} items={items as any} cats={cats as any} settings={ordering ? ({ orders_enabled: true } as any) : null} preview={false} trying={undefined} />);
      ok(html.length > 800, `${label}: tiny output`); clean(html, label); anchors(html, label);
      if (t.id !== "classic") { ok(html.includes("data-biz"), `${label}: no data-biz`); ok(html.includes("--accent"), `${label}: no brand vars`); }
      if (name === "sample" && t.id !== "classic") { ok(html.includes(sb.items[0].name), `${label}: first item missing`); ok(/₦|NGN/.test(html), `${label}: no price`); if (ordering) ok(html.includes("Add to cart") || sb.items.every((i) => i.kind === "service"), `${label}: cart missing`); }
      if (name === "empty") ok(/coming soon|Nothing has been added/i.test(html), `${label}: no empty state`);
    }
  }
  const tried = renderToStaticMarkup(<PublicBusiness biz={{ ...biz, template: t.id, brand: { style: "midnight", accent: "#ff0066", font: "serif", radius: "round" } }} items={sb.items} cats={sb.cats} settings={{ orders_enabled: true } as any} preview trying={t.name} sample />);
  ok(!tried.includes("Add to cart"), `${t.id}: ordering must be off while trying`); ok(tried.includes("Trying the"), `${t.id}: missing trying bar`);
  if (t.id !== "classic") { ok(tried.includes("#ff0066") && tried.includes("#0b1020"), `${t.id}: brand override not applied`); ok(tried.includes("Georgia") || tried.includes("Palatino"), `${t.id}: font override`); ok(tried.includes("32px"), `${t.id}: radius override`); }
}
for (const t of TEMPLATES) {
  const label = `pf:${t.id}`;
  for (const sample of [false, true]) for (const empty of [true, false]) {
    const projects = sample ? sampleProjects(t.id) : empty ? [] : sampleProjects(t.id).map((p) => ({ ...p, portfolio_media: [] }));
    const html = renderToStaticMarkup(<PublicPortfolio pf={sample ? samplePF({ ...pf, template: t.id }) : { ...pf, template: t.id }} projects={projects} preview={false} trying={sample ? t.name : undefined} sample={sample} embeds branding />);
    const l = `${label}:sample=${sample}:empty=${empty}`; ok(html.length > 600, `${l}: tiny`); clean(html, l); anchors(html, l);
    ok(html.includes("Ada Obi"), `${l}: name missing`); if (sample) ok(html.includes(sampleProjects(t.id)[0].title), `${l}: sample project missing`);
  }
}
// brand sanitising
const evil = cleanBrand({ style: "x", accent: "red;background:url(//e.com)", font: "comic", radius: "<script>", extra: 1 }); ok(Object.keys(evil).length === 0, "cleanBrand must drop invalid values");
ok(cleanBrand({ accent: "#AABBCC" }).accent === "#aabbcc", "cleanBrand lowercases hex"); ok(BRAND_STYLES.length === 8, "8 styles");
console.log(fails ? `${fails} FAILURES` : "ALL RENDER CHECKS PASSED");
process.exit(fails ? 1 : 0);
