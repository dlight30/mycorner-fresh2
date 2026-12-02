import type { BizTemplate, Cat, Item, Kind } from "./business";
import type { PP, Project } from "./portfolio";
import { scene, type SceneKind } from "./sample-scenes";

/**
 * Sample content for owner-only template previews. It exists so someone with an empty page can still walk through a complete website
 * before choosing a template. It is never written to the database, never shown on a live page, and ordering is off wherever it appears.
 * Images are generated inline (no uploads, no external requests).
 */
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const PAL: [string, string, string][] = [["#f97316", "#7c2d12", "#fde68a"], ["#0ea5e9", "#1e3a8a", "#bae6fd"], ["#a855f7", "#4c1d95", "#fbcfe8"], ["#10b981", "#064e3b", "#d1fae5"], ["#f43f5e", "#881337", "#fecdd3"], ["#eab308", "#422006", "#fef9c3"], ["#64748b", "#0f172a", "#e2e8f0"], ["#14b8a6", "#134e4a", "#ccfbf1"]];
export function art(seed: string, w = 800, h = 600): string {
  const n = hash(seed); const [a, b, c] = PAL[n % PAL.length]; const r = (k: number, m: number) => ((n >>> k) % m);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w * (0.2 + r(3, 60) / 100)}" cy="${h * (0.25 + r(7, 40) / 100)}" r="${h * (0.22 + r(11, 18) / 100)}" fill="${c}" opacity=".85"/><path d="M0 ${h} L0 ${h * 0.7} Q ${w * 0.35} ${h * (0.45 + r(13, 20) / 100)} ${w * 0.62} ${h * 0.72} T ${w} ${h * 0.62} L${w} ${h} Z" fill="${b}" opacity=".55"/><rect x="${w * 0.58}" y="${h * 0.18}" width="${w * 0.26}" height="${h * 0.26}" rx="${r(17, 40)}" fill="${c}" opacity=".28" transform="rotate(${r(19, 30) - 15} ${w * 0.7} ${h * 0.3})"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

let k = 0; const id = (p: string) => `sample-${p}-${++k}`;
type Gen = (seed: string, i: number) => string;
const proj = (title: string, description: string, category: string, role: string, year: number, tags: string[], imgs: number, featured = false, gen?: Gen, links: [string, string, string][] = []): Project => {
  const pid = id("proj");
  return { id: pid, user_id: "sample", title, description, category, role, project_date: `${year}-06-01`, tags, featured, sort_order: k,
    portfolio_external_links: links.map(([label, url, kind], i) => ({ id: `${pid}-l${i}`, project_id: pid, label, url, kind })),
    portfolio_media: Array.from({ length: imgs }, (_, i) => ({ id: `${pid}-m${i}`, project_id: pid, path: gen ? gen(`${title}-${i}`, i) : art(`${title}-${i}`, i % 2 ? 640 : 900, i % 2 ? 800 : 600), is_cover: i === 0, sort_order: i })) };
};
/** Cycles through scene kinds at a fixed size, so every sample project in a profession's set looks like that profession's work. */
const gen = (kinds: SceneKind[], w: number, h: number): Gen => (seed, i) => scene(kinds[i % kinds.length], seed, w, h);
const L = (label: string): [string, string, string][] => [[label, "https://example.com", "Website"]];
/** Realistic sample work for the profession a template is built for. Other templates (and no template) keep the general sample set below. */
function sampleFor(t: string): Project[] | null {
  const A = gen(["arch", "interior", "arch", "interior"], 960, 640), I = gen(["interior", "interior", "arch"], 960, 640);
  const S = gen(["cover", "stage", "portrait", "cover"], 800, 800), P = gen(["portrait", "editorial", "portrait", "editorial"], 720, 960), F = gen(["garment", "editorial", "garment", "beauty"], 720, 960);
  if (t === "blueprint") return [
    proj("Courtyard House, Ikoyi", "A four-bedroom family home organised around a shaded courtyard. Deep verandas, timber screens and cross-ventilation keep the interior cool without relying on air conditioning.", "Residential", "Lead architect", 2025, ["Residential", "Passive cooling", "Timber screens"], 4, true, A),
    proj("Lekki Community Library", "A single-storey public library with a folded roof, reading terraces and a children's wing, built with locally made brick and designed to stay open through power cuts.", "Civic", "Project architect", 2025, ["Civic", "Daylighting", "Local materials"], 3, false, A),
    proj("Marina Rooftop Pavilion", "A lightweight steel and glass pavilion on an existing roof, with a planted edge, wind-sheltered seating and a service core hidden behind a slatted wall.", "Hospitality", "Design architect", 2024, ["Hospitality", "Steel frame", "Landscape"], 3, false, A),
    proj("Kano Heritage Market Study", "Measured drawings and a conservation plan for a historic market street, with proposals for shade, drainage and safer stall layouts that keep trading patterns intact.", "Urban study", "Researcher and designer", 2024, ["Heritage", "Urban design", "Conservation"], 3, false, A),
    proj("Terrace Apartment Interior", "A full interior for a compact terrace apartment: built-in storage, a flexible dining nook and a warm palette of oak, lime plaster and woven cane.", "Interior design", "Interior designer", 2023, ["Interior", "Joinery", "Small spaces"], 4, false, I),
    proj("Ajah Co-working Fit-out", "A 600 sqm workspace fit-out with acoustic zones, a central social stair and furniture designed with a local workshop.", "Commercial interior", "Interior architect", 2023, ["Workplace", "Acoustics", "Furniture"], 3, false, I)];
  if (t === "stage") return [
    proj("Midnight Frequencies", "The debut album: twelve tracks of Afrobeats, house and live percussion, recorded between Lagos and London with a six-piece band.", "Album", "Artist and producer", 2025, ["Afrobeats", "Album", "Live band"], 4, true, S, L("Listen on streaming")),
    proj("Lagos After Dark: Live Mix", "A two-hour deep-house and amapiano mix recorded live from a rooftop set, now with over 200k plays.", "DJ mix", "DJ", 2025, ["DJ set", "Amapiano", "House"], 3, false, S, L("Play the mix")),
    proj("Harmattan EP", "Five late-night, low-tempo songs written over one dry-season month. Soft keys, warm bass and big harmonies.", "EP", "Songwriter and vocalist", 2024, ["EP", "Soul", "Songwriting"], 3, false, S, L("Listen on streaming")),
    proj("Rooftop Sessions Vol. 2", "A live video series filmed at sunset with guest vocalists, shot on three cameras and mixed straight from the desk.", "Live session", "Performer and director", 2024, ["Live", "Video", "Collaboration"], 3, false, S, L("Watch the session")),
    proj("Rhythm of the Coast", "A collaboration single with a highlife guitarist, built on a sampled fishermen's chant and a four-on-the-floor kick.", "Single", "Producer", 2024, ["Highlife", "Single", "Sampling"], 3, false, S, L("Listen on streaming")),
    proj("Festival Run 2023", "Fourteen shows in four countries, including two main-stage slots and a sold-out closing night at a city arts festival.", "Tour", "Headline performer", 2023, ["Festival", "Tour", "Live"], 3, false, S)];
  if (t === "casting") return [
    proj("Adire Spring Campaign", "Lead model for a national spring campaign across print, billboards and digital, shot over four days on location in Lagos.", "Commercial campaign", "Lead model", 2025, ["Fashion", "Campaign", "Print"], 4, true, P),
    proj("Harbour Lights", "A supporting role in a feature drama about three families on a fishing island, screened at two regional film festivals.", "Feature film", "Supporting actor", 2025, ["Film", "Drama", "Festival"], 3, false, P),
    proj("Golden Hour Editorial", "A twelve-page editorial for a lifestyle magazine, styled around warm light, tailoring and bold jewellery.", "Editorial", "Model", 2024, ["Editorial", "Magazine", "Styling"], 4, false, P),
    proj("Glow Skincare Commercial", "Principal talent in a 30-second television and social commercial for a skincare range, with a full week of shooting.", "TV commercial", "Principal", 2024, ["Commercial", "Beauty", "Television"], 3, false, P),
    proj("Lagos Runway Showcase", "Opened and closed the show for an emerging label, walking nineteen looks in front of a full house.", "Runway", "Runway model", 2023, ["Runway", "Fashion week", "Live"], 3, false, P),
    proj("The Weight of Water", "Lead role in a stage production about migration and memory, with a six-week run and a national tour.", "Theatre", "Lead actor", 2023, ["Theatre", "Lead role", "Touring"], 3, false, P)];
  if (t === "lookbook") return [
    proj("Indigo Season", "A twelve-piece ready-to-wear collection built around hand-dyed adire cotton, relaxed tailoring and bold hand-stitched finishing.", "Ready-to-wear collection", "Creative director", 2025, ["Adire", "Ready-to-wear", "Hand-dyed"], 4, true, F),
    proj("Bridal Atelier 2025", "Six made-to-measure wedding gowns with sculpted bodices, hand-beaded lace and silk crepe skirts, each fitted over three sessions.", "Bridal couture", "Designer", 2025, ["Bridal", "Couture", "Beadwork"], 4, false, F),
    proj("Soft Glam Editorial", "A beauty editorial of luminous skin, soft bronzed eyes and glossy lips, created for a magazine cover story.", "Makeup editorial", "Makeup artist", 2025, ["Editorial", "Beauty", "Glam"], 3, false, gen(["beauty", "editorial", "beauty"], 720, 960)),
    proj("Resort Capsule", "A small capsule of breathable linen and printed silk pieces made for warm-weather travel and weekends away.", "Capsule collection", "Designer and stylist", 2024, ["Resort", "Linen", "Capsule"], 3, false, F),
    proj("Bridal Beauty Diaries", "Bridal makeup for ten weddings, from the trial to the final touch-up, with a skin-first approach that lasts all day.", "Bridal makeup", "Lead makeup artist", 2024, ["Bridal", "Makeup", "Skin prep"], 3, false, gen(["beauty", "editorial", "beauty"], 720, 960)),
    proj("The Menswear Edit", "Tailored co-ords, relaxed agbada and statement shirts, shot in a studio with a cast of local models.", "Menswear", "Creative director", 2023, ["Menswear", "Tailoring", "Studio"], 3, false, F)];
  const R = gen(["film"], 1280, 720);
  const V: Gen = (seed, i) => scene("wedding", seed, i % 3 === 1 ? 720 : 960, i % 3 === 1 ? 960 : 640), G: Gen = (seed, i) => scene("gouache", seed, i % 2 ? 800 : 960, i % 2 ? 1000 : 720), H = gen(["social"], 720, 900);
  if (t === "reel") return [
    proj("Salt Road", "A documentary short following three salt traders across the Lagos lagoon at dawn, shot handheld on anamorphic lenses and graded for long shadows and warm skin.", "Documentary short", "Director and cinematographer", 2025, ["Documentary", "Anamorphic", "Colour grade"], 4, true, R, L("Watch the film")),
    proj("Eko Atlantic: City in Motion", "A ninety-second brand film for a waterfront development, built from drone passes, timelapse and a single continuous gimbal move through the lobby.", "Brand film", "Director of photography", 2025, ["Commercial", "Drone", "Timelapse"], 3, false, R, L("Watch the film")),
    proj("Harmattan", "A music video shot in one night in a half-built stadium, with practical lights, haze and a cast of thirty dancers.", "Music video", "Director", 2024, ["Music video", "Choreography", "Practical lighting"], 3, false, R, L("Watch the video")),
    proj("The Last Weaver", "A portrait of a master weaver in Kano and the apprentices keeping his loom running, edited around the sound of the shuttle.", "Documentary", "Director and editor", 2024, ["Documentary", "Craft", "Sound design"], 3, false, R, L("Watch the film")),
    proj("Afolabi and Imani: The Film", "A six-minute wedding film across two days and two ceremonies, cut to the speeches rather than the song.", "Wedding film", "Filmmaker", 2024, ["Wedding", "Highlight film", "Documentary style"], 3, false, R),
    proj("Night Shift", "A nine-minute fiction short about a taxi driver and his last fare of the night, shot over four nights on the island.", "Short film", "Director", 2023, ["Short film", "Fiction", "Night exterior"], 4, false, R, L("Festival page"))];
  if (t === "vows") return [
    proj("Adaeze and Tunde", "A lakeside wedding with a traditional ceremony in the morning and a white wedding at sunset. Two hundred guests, one long table and a very late first dance.", "Lagos, lakeside wedding", "Lead photographer", 2025, ["Wedding", "Traditional ceremony", "Golden hour"], 6, true, V),
    proj("Zainab and Musa", "A two-day Kano wedding: henna night, a ceremony in the old city and a reception under strings of lights in a family courtyard.", "Kano, courtyard wedding", "Lead photographer", 2025, ["Wedding", "Henna night", "Family portraits"], 6, false, V),
    proj("Chioma and David", "An intimate church ceremony followed by a garden lunch for forty, photographed in soft overcast light with almost no flash.", "Abuja, garden wedding", "Photographer", 2025, ["Intimate wedding", "Natural light", "Garden"], 5, false, V),
    proj("Amara and Kelechi", "A destination wedding at a hillside lodge, with a sunrise couple session and a procession down through the tea fields.", "Enugu, destination wedding", "Lead photographer", 2024, ["Destination", "Sunrise session", "Landscape"], 6, false, V),
    proj("Hauwa and Ibrahim", "A morning nikkah and a long family lunch, quietly photographed with an eye for hands, fabric and the people who held the day together.", "Kaduna, nikkah and lunch", "Photographer", 2024, ["Nikkah", "Family", "Details"], 4, false, V),
    proj("Ngozi and Femi", "A city hall ceremony, a rooftop dinner and a night walk through Lagos Island with the bride's whole family.", "Lagos Island, city wedding", "Lead photographer", 2023, ["City wedding", "Night portraits", "Rooftop"], 5, false, V)];
  if (t === "gouache") return [
    proj("Market Day, Balogun", "A series of twelve illustrations of a Lagos market, painted in gouache and finished digitally. Stacked fabric, tilted umbrellas and a lot of shouting.", "Editorial illustration", "Illustrator", 2025, ["Gouache", "Editorial", "Series"], 5, true, G),
    proj("The Moon Keeper", "A forty-page picture book about a girl who looks after the moon for a night, with hand-painted spreads and a printed endpaper pattern.", "Children's book", "Author and illustrator", 2025, ["Picture book", "Children", "Printed"], 5, false, G),
    proj("Palm Wine Poster Series", "Three screen-printed posters for a music night, in four colours with deliberate misregistration.", "Poster series", "Illustrator", 2024, ["Poster", "Screen print", "Music"], 4, false, G),
    proj("Lagos in Twelve Plates", "A wall calendar of twelve plates, one for each month, drawn from the street where the artist grew up.", "Calendar and prints", "Illustrator", 2024, ["Calendar", "Prints", "Lagos"], 4, false, G),
    proj("Seed and Soil", "Packaging illustration for a small-batch seed company: nine packets, one hand-lettered logotype and a shelf-ready display.", "Packaging illustration", "Illustrator", 2024, ["Packaging", "Lettering", "Brand"], 4, false, G),
    proj("Harmattan Mornings", "A personal sketchbook project: a month of quick gouache studies of morning light through dust.", "Personal project", "Artist", 2023, ["Sketchbook", "Gouache", "Personal"], 4, false, G)];
  if (t === "handle") return [
    proj("30 Days of Jollof", "A thirty-day short-form series that tested one jollof recipe a day. Scripted, shot and edited on a phone, with a recipe card for every post.", "Content series", "Creator", 2025, ["Short-form", "Food", "Series"], 4, true, H),
    proj("Glow Up for Zuri Skin", "A six-week social campaign for a skincare brand: creator partnerships, a launch reel and a user-generated content push.", "Social campaign", "Social media manager", 2025, ["Campaign", "Beauty", "UGC"], 4, false, H, L("See the campaign")),
    proj("Ads That Sell", "A paid social case study: new creative, tighter audiences and a landing page rewrite that cut cost per sale by almost half.", "Paid social", "Digital marketer", 2025, ["Paid social", "Creative testing", "Conversion"], 3, false, H),
    proj("Behind the Brand: Podcast Clips", "Forty vertical clips cut from a founder podcast, captioned and scheduled across three platforms.", "Repurposed content", "Producer and editor", 2024, ["Podcast", "Clips", "Captions"], 4, false, H),
    proj("Launch Week Reels", "A seven-day reel plan for a product launch, from teaser to sold-out announcement, with daily stories and a countdown.", "Product launch", "Content lead", 2024, ["Launch", "Reels", "Stories"], 4, false, H),
    proj("Newsletter: 0 to 20k", "A newsletter growth project: a weekly format, a lead magnet and a referral loop, built over nine months.", "Audience growth", "Strategist", 2023, ["Newsletter", "Growth", "Email"], 3, false, H)];
  const BK = gen(["book"], 640, 960), CP = gen(["campaign"], 1280, 960);
  const FL: Gen = (seed, i) => { const base = seed.replace(/-\d+$/, ""); return i === 0 ? scene("ui", base, 1280, 800) : i === 1 ? scene("wire", base, 1280, 800) : scene("ui", `${base}-m${i}`, 540, 1100); };
  const DW: Gen = (seed, i) => i % 3 === 0 ? scene(i % 2 ? "arch" : "interior", seed, 1280, 800) : scene(i % 2 ? "arch" : "interior", seed, 960, 1200);
  if (t === "byline") return [
    proj("The Daughter of Salt", "A novel about three generations of a trading family on the Lagos lagoon, and the daughter who inherits the ledgers but not the silence. Longlisted for a national fiction prize.", "Novel", "Author", 2025, ["Fiction", "Family saga", "Longlisted"], 2, true, BK, L("Read an excerpt")),
    proj("Harmattan Letters", "Twelve essays on dust, distance and the people who write to each other across it. Part memoir, part field notes from a decade of travelling by road.", "Essay collection", "Author", 2024, ["Essays", "Memoir", "Travel"], 2, false, BK, L("Buy the book")),
    proj("What the River Keeps", "A long-form investigation into the fishing communities displaced by a dredging project, reported over fourteen months and published as a six-part series.", "Long-form journalism", "Reporter and writer", 2024, ["Reportage", "Investigation", "Environment"], 1, false, BK, L("Read the series")),
    proj("A House With Many Doors", "A short story about a landlord, a tenant and a door that is never locked. Shortlisted for an international short story award.", "Short story", "Author", 2023, ["Short fiction", "Shortlisted"], 1, false, BK, L("Read the story")),
    proj("The Lagos Notebook", "A weekly column on city life, transport, food and small acts of nerve, now in its fourth year and read by forty thousand people.", "Weekly column", "Columnist", 2023, ["Column", "City life", "Weekly"], 1, false, BK, L("Subscribe")),
    proj("Small Fires", "Poems from a year of night shifts: kitchens, clinics and the quiet between buses. Published as a pocket-sized chapbook.", "Poetry chapbook", "Poet", 2022, ["Poetry", "Chapbook"], 1, false, BK)];
  if (t === "pitch") return [
    proj("Kora Bank: Pay Like You Talk", "A full rebrand for a challenger bank: a voice that sounds like a person, a bright identity system and a launch campaign that took the app to 200,000 sign-ups in eight weeks.", "Brand and campaign", "Strategy, identity and creative", 2025, ["Branding", "Strategy", "Campaign"], 4, true, CP, L("See the case")),
    proj("Zuri Skin: The Glow Shift", "Packaging, film and a creator programme for a skincare brand moving from market stalls to national shelves.", "Packaging and social", "Creative and production", 2025, ["Packaging", "Social", "Film"], 4, false, CP, L("See the case")),
    proj("Atlas Logistics: Moving Differently", "A new name, a calm visual language and a fleet livery for a freight company that wanted to look like the future without losing its drivers.", "Naming and identity", "Naming and identity", 2024, ["Naming", "Identity", "Livery"], 3, false, CP),
    proj("Harbour Festival", "Art direction, wayfinding and a ticketing site for a three-day waterfront festival with sixty artists and forty thousand visitors.", "Event identity", "Art direction", 2024, ["Event", "Wayfinding", "Web"], 4, false, CP),
    proj("Sunday Table", "A food magazine and its newsletter, redesigned from the masthead down, with a typeface drawn for the project.", "Editorial design", "Design and typography", 2023, ["Editorial", "Typography", "Print"], 3, false, CP),
    proj("Lumen Power: Switch On", "A national outdoor and radio campaign for a solar company, built around one question and a thousand answers.", "Advertising campaign", "Concept and copy", 2023, ["Advertising", "Outdoor", "Radio"], 3, false, CP)];
  if (t === "flow") return [
    proj("Northline: Booking in Two Taps", "Redesigned a clinic booking app from first research to release. Fewer screens, one clear next step and a calendar that works with one thumb.", "Mobile app", "Lead product designer", 2025, ["Mobile", "Research", "Design system"], 5, true, FL),
    proj("Atlas Analytics Dashboard", "A dashboard for logistics managers: a new information hierarchy, saved views and charts that explain themselves.", "Web dashboard", "Product designer", 2025, ["Dashboard", "Data visualisation", "B2B"], 4, false, FL),
    proj("Swift Rider Onboarding", "Cut onboarding for delivery riders from eleven steps to four, with document capture and clearer rules, and lifted completion from 41% to 78%.", "Onboarding flow", "UX designer", 2024, ["Onboarding", "Conversion", "Mobile"], 5, false, FL),
    proj("Lumo Smart Home", "Controls for lights, heating and locks that make sense to someone who never read a manual, tested with forty households.", "IoT app", "Product designer", 2024, ["IoT", "Prototyping", "Testing"], 4, false, FL),
    proj("Kora Savings", "A savings product for first-time savers: goals, round-ups and a playful progress view that rewards habits rather than balances.", "Fintech product", "UX and UI designer", 2024, ["Fintech", "Behaviour", "Visual design"], 5, false, FL),
    proj("Pulse Clinic Portal", "A patient portal that turns results, prescriptions and appointments into a single, readable timeline.", "Web portal", "UX designer", 2023, ["Healthcare", "Accessibility", "Portal"], 4, false, FL)];
  if (t === "dwelling") return [
    proj("House of Seven Doors, Maitama", "A family home arranged around a long axis of doors that open one onto the next, so the whole ground floor can become a single room for a wedding or a quiet Sunday.", "Residence", "Architect and interior designer", 2025, ["Lime plaster", "Iroko", "Terrazzo"], 6, true, DW),
    proj("Okra Studio Apartment", "A forty-two square metre apartment where every wall works twice: storage, a folding table and a bed that lives inside the joinery.", "Apartment interior", "Interior designer", 2025, ["Oak", "Rattan", "Brass"], 5, false, DW),
    proj("Kano Courtyard Villa", "A villa built around a shaded courtyard, with brick screens that throw patterned light across the floors from late morning.", "Villa", "Lead architect", 2024, ["Brick", "Basalt", "Cedar"], 6, false, DW),
    proj("The Reading Room", "A private library and study in a restored colonial house, lined in dark timber with one long window facing the garden.", "Library and study", "Interior architect", 2024, ["Walnut", "Brass", "Wool"], 5, false, DW),
    proj("Lagoon Pavilion", "A lightweight timber and glass pavilion for guests at the water's edge, raised on slender steel posts above the tide line.", "Pavilion", "Design architect", 2023, ["Timber", "Glass", "Steel"], 5, false, DW),
    proj("Terrace Loft, Victoria Island", "A top-floor loft opened up into one volume, with a sculpted stair, polished plaster walls and a planted terrace beyond.", "Loft interior", "Interior designer", 2023, ["Polished plaster", "Terrazzo", "Linen"], 6, false, DW)];
  return null;
}
export function sampleProjects(template?: string): Project[] {
  k = 0;
  const own = template ? sampleFor(template) : null; if (own) return own;
  return [
    proj("Harbour Coffee Roasters", "A full identity for a neighbourhood roaster: wordmark, packaging system and a launch campaign across print and social.", "Brand identity", "Lead designer", 2025, ["Branding", "Packaging", "Campaign"], 4, true),
    proj("Northline Mobile App", "Designed and built a booking app from first sketches to the store release, including the design system.", "Product design", "Design and front-end", 2025, ["UI/UX", "React Native", "Design system"], 3),
    proj("Atlas Annual Report", "A 64-page report turning dense financial data into a calm, readable story with custom charts.", "Editorial", "Art direction", 2024, ["Editorial", "Data visualisation"], 3),
    proj("Seaside Wedding Film", "A two-day coastal wedding told in a six-minute film and a gallery of 120 stills.", "Photography and film", "Director and photographer", 2024, ["Wedding", "Film", "Colour grade"], 4),
    proj("Kora Studio Website", "A fast, accessible marketing site with a headless CMS so the team can publish without a developer.", "Web development", "Full-stack developer", 2024, ["Next.js", "CMS", "Performance"], 3),
    proj("Lumen Packaging Range", "Packaging for a skincare line with a soft tactile finish and a refill-friendly structure.", "Packaging", "Designer", 2023, ["Packaging", "Print"], 2),
  ];
}
export const SAMPLE_BIO = "I design and build things people enjoy using. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.";

const S = (n: string, d: string, price: number | null, o: Partial<Item> & { cat?: string; imgs?: number; variants?: [string, string, number?, (number | null)?][]; addons?: [string, number][] } = {}): Item => {
  const iid = id("item"); const { cat, imgs = 1, variants = [], addons = [], ...rest } = o;
  return { id: iid, user_id: "sample", category_id: cat ?? null, kind: "product" as Kind, name: n, description: d, price, unit_note: null, stock: null, available: true, featured: false, contact_mode: "whatsapp", sort_order: k,
    business_item_images: Array.from({ length: imgs }, (_, i) => ({ id: `${iid}-i${i}`, item_id: iid, path: art(`${n}-${i}`, 800, 900), sort_order: i })),
    business_item_variants: variants.map(([g, l, delta = 0, stock = null], i) => ({ id: `${iid}-v${i}`, item_id: iid, group_name: g, label: l, price_delta: delta, stock: stock as number | null, sort_order: i })),
    business_item_addons: addons.map(([name, price], i) => ({ id: `${iid}-a${i}`, item_id: iid, name, price, sort_order: i })), ...rest };
};
const C = (names: string[]): Cat[] => names.map((name, i) => ({ id: `sample-cat-${i}`, name, sort_order: i }));

/** Swaps the generic placeholder art on a sample catalogue for scenes that look like the business (a barbershop, a house, a reception, a garment). */
const reskin = (items: Item[], kinds: SceneKind[], w: number, h: number, per?: (name: string, i: number) => { kind?: SceneKind; tag?: string } | undefined): Item[] => items.map((it) => ({ ...it, business_item_images: it.business_item_images.map((m, i) => { const o = per?.(it.name, i); return { ...m, path: scene(o?.kind ?? kinds[i % kinds.length], `${o?.tag ? `${o.tag}|` : ""}${it.name}-${i}`, w, h) }; }) }));
/** A believable catalogue for each template's audience. Classic is a general shop layout, so it previews with products. */
export function sampleBusiness(t: BizTemplate): { items: Item[]; cats: Cat[] } {
  k = 0;
  if (t === "savour") { const cats = C(["Starters", "Mains", "Desserts", "Drinks"]); return { cats, items: [
    S("Suya skewers", "Charred beef skewers with yaji spice, onion and tomato.", 3500, { kind: "food", cat: "sample-cat-0", featured: true, addons: [["Extra yaji", 0], ["Side of plantain", 1200]] }),
    S("Pepper soup", "Slow-simmered goat pepper soup with scent leaf.", 4200, { kind: "food", cat: "sample-cat-0", imgs: 0 }),
    S("Jollof rice and grilled chicken", "Smoky party-style jollof with half a grilled chicken.", 6500, { kind: "food", cat: "sample-cat-1", featured: true, variants: [["Size", "Regular"], ["Size", "Large", 1500]], addons: [["Fried plantain", 1000], ["Coleslaw", 800]] }),
    S("Seafood okra", "Okra stew with prawns and crab, served with pounded yam.", 8200, { kind: "food", cat: "sample-cat-1" }),
    S("Grilled catfish", "Whole catfish with peppered sauce and chips.", 9500, { kind: "food", cat: "sample-cat-1", stock: 3 }),
    S("Puff puff and ice cream", "Warm puff puff with vanilla ice cream and caramel.", 3000, { kind: "food", cat: "sample-cat-2" }),
    S("Chapman", "House chapman with citrus and cucumber.", 2200, { kind: "food", cat: "sample-cat-3", imgs: 0 }),
    S("Zobo", "Chilled hibiscus with ginger and pineapple.", 1800, { kind: "food", cat: "sample-cat-3", imgs: 0, available: false }),
  ] }; }
  if (t === "atelier" || t === "classic") { const cats = C(["Women", "Men", "Accessories"]); const sz: [string, string, number?, (number | null)?][] = [["Size", "S"], ["Size", "M"], ["Size", "L"], ["Size", "XL", 0, 0]];
    return { cats, items: [
    S("Adire wrap dress", "Hand-dyed indigo adire cotton with a tie waist.", 48000, { cat: "sample-cat-0", featured: true, imgs: 3, variants: sz }),
    S("Ankara co-ord set", "Two-piece set in a bold geometric print.", 55000, { cat: "sample-cat-0", imgs: 2, variants: sz }),
    S("Linen midi skirt", "Relaxed linen skirt with side pockets.", 28000, { cat: "sample-cat-0", variants: sz, stock: 4 }),
    S("Agbada kaftan", "Lightweight embroidered kaftan for occasions.", 72000, { cat: "sample-cat-1", imgs: 2, variants: [["Size", "M"], ["Size", "L"], ["Size", "XL"]] }),
    S("Cotton senator set", "Tailored two-piece senator in soft cotton.", 38000, { cat: "sample-cat-1", variants: sz }),
    S("Woven leather tote", "Hand-woven tote with a suede lining.", 34000, { cat: "sample-cat-2", imgs: 2 }),
    S("Beaded statement necklace", "Glass beads on a gold-tone chain.", 15000, { cat: "sample-cat-2" }),
    S("Silk head wrap", "Printed silk, one size.", 9000, { cat: "sample-cat-2", available: false }),
  ] }; }
  if (t === "glow") { const cats = C(["Hair", "Barbering", "Nails", "Skin and makeup"]); const sv = (n: string, d: string, p: number | null, cat: number, mins: string, o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: `sample-cat-${cat}`, unit_note: mins, ...o });
    return { cats, items: [
    sv("Silk press", "Wash, deep condition and a smooth heat-protected press.", 18000, 0, "90 min", { featured: true, imgs: 2 }),
    sv("Box braids", "Medium knotless braids, hair included on request.", 35000, 0, "4 hrs", { imgs: 2 }),
    sv("Wash and style", "Shampoo, treatment and blow-dry.", 8000, 0, "60 min", { imgs: 0 }),
    sv("Classic cut", "Scissor or clipper cut with a hot-towel finish.", 5000, 1, "40 min", { featured: true, imgs: 2 }),
    sv("Cut and beard sculpt", "Cut, line-up and beard shaping.", 8000, 1, "60 min"),
    sv("Gel manicure", "Prep, shape and long-wear gel colour.", 9000, 2, "60 min"),
    sv("Acrylic full set", "Custom length and shape with nail art on request.", 16000, 2, "2 hrs", { imgs: 2 }),
    sv("Bridal makeup", "Trial and wedding-day makeup. Price on consultation.", null, 3, "2 hrs", { imgs: 2 }),
    sv("Glow facial", "Cleanse, exfoliate, mask and massage.", 14000, 3, "75 min"),
  ] }; }
  if (t === "fade") { const cats = C(["Cuts", "Beard and shave", "Colour and care", "Kids"]); const sv = (n: string, d: string, p: number | null, cat: number, mins: string, o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: `sample-cat-${cat}`, unit_note: mins, ...o });
    return { cats, items: reskin([
    sv("Skin fade", "A sharp fade blended to the skin with a clean, crisp line-up.", 6000, 0, "40 min", { featured: true, imgs: 2 }),
    sv("Classic scissor cut", "Cut and style with scissors and a comb, finished with a hot towel.", 5500, 0, "45 min", { imgs: 2 }),
    sv("Taper and line-up", "A neat taper with a sharp edge-up around the hairline.", 5000, 0, "35 min", { imgs: 1 }),
    sv("Beard sculpt and hot towel", "Shaped, trimmed and finished with a hot towel and oil.", 4500, 1, "30 min", { imgs: 2 }),
    sv("Full hot-towel shave", "A traditional straight-razor shave with a calming towel finish.", 4000, 1, "30 min"),
    sv("Cut and beard combo", "Our skin fade or taper with a full beard sculpt.", 9000, 1, "70 min", { featured: true, imgs: 2 }),
    sv("Grey blend and colour", "Natural-looking colour that softens grey without a harsh line.", 15000, 2, "60 min", { imgs: 1 }),
    sv("Scalp treatment", "Deep cleanse, exfoliate and massage for a healthier scalp.", 7000, 2, "30 min"),
    sv("Kids cut (under 12)", "A patient, friendly cut for little ones.", 3500, 3, "30 min", { imgs: 1 }),
    sv("Dad and son", "Two cuts back to back at a shared price.", 8500, 3, "60 min", { imgs: 2 }),
  ], ["salon", "portrait"], 800, 1000) }; }
  if (t === "keystone") { const cats = C(["For sale", "For rent", "Land"]); const pr = (n: string, d: string, p: number | null, cat: number, note: string, vs: [string, string][], o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: `sample-cat-${cat}`, unit_note: note, variants: vs, ...o });
    return { cats, items: reskin([
    pr("4-bedroom detached duplex, Lekki Phase 1", "A bright duplex with a double-height lounge, a fitted kitchen, a boys' quarters and parking for three cars in a gated estate.", 185000000, 0, "asking price", [["Beds", "4"], ["Baths", "5"], ["Parking", "3 cars"]], { featured: true, imgs: 4 }),
    pr("3-bedroom terrace, Ikeja GRA", "A well-kept terrace on a quiet street, close to schools and the airport road, with a small garden at the back.", 95000000, 0, "asking price", [["Beds", "3"], ["Baths", "3"], ["Parking", "2 cars"]], { imgs: 3 }),
    pr("5-bedroom smart home, Maitama", "A new build with solar backup, a home cinema, a pool and a self-contained guest wing.", 320000000, 0, "asking price", [["Beds", "5"], ["Baths", "6"], ["Parking", "4 cars"]], { imgs: 4 }),
    pr("2-bedroom serviced apartment, Victoria Island", "A furnished apartment with 24-hour power and water, a gym and a rooftop lounge, five minutes from the beach.", 6500000, 1, "per year", [["Beds", "2"], ["Baths", "2"], ["Furnished", "Yes"]], { featured: true, imgs: 3 }),
    pr("Studio apartment, Yaba", "A compact studio near the tech hub with fast internet, a kitchenette and secure parking.", 2200000, 1, "per year", [["Beds", "Studio"], ["Baths", "1"]], { imgs: 2 }),
    pr("Residential land, Ibeju-Lekki", "Dry, well-drained 600 sqm plot in a growing estate, with a survey and a deed of assignment ready.", 28000000, 2, "per plot", [["Size", "600 sqm"], ["Title", "Deed of assignment"]], { imgs: 2 }),
    pr("Commercial plot, Abuja", "A corner plot on a busy road, ideal for retail or offices. Price on request.", null, 2, "price on request", [["Size", "1,200 sqm"]], { imgs: 2 }),
  ], ["property"], 960, 720) }; }
  if (t === "occasion") { const cats = C(["Weddings", "Corporate", "Celebrations"]); const pk = (n: string, d: string, p: number | null, cat: number, note: string, o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: `sample-cat-${cat}`, unit_note: note, ...o });
    return { cats, items: reskin([
    pk("Intimate Day", "Planning, styling and coordination for a small, personal wedding, with a day-of team of three.", 850000, 0, "up to 50 guests", { imgs: 2 }),
    pk("Signature Wedding", "Full design, vendor management, décor and a rehearsal. Everything handled, from the first call to the last dance.", 2400000, 0, "up to 200 guests", { featured: true, imgs: 3 }),
    pk("Full Planning and Styling", "A bespoke multi-day celebration with travel and guest experiences. Priced after a consultation.", null, 0, "price on consultation", { imgs: 2 }),
    pk("Launch Night", "A branded product or venue launch with staging, lighting, hosting and guest flow.", 1200000, 1, "up to 150 guests", { imgs: 2 }),
    pk("Conference Day", "Registration, staging, catering and a run sheet for a full-day conference.", 1800000, 1, "up to 300 guests", { featured: true, imgs: 3 }),
    pk("Team Retreat", "A two-day offsite with venue, activities, meals and transport arranged.", 950000, 1, "up to 40 guests", { imgs: 2 }),
    pk("Milestone Birthday", "Theme, décor, cake, entertainment and a host for a birthday you will remember.", 600000, 2, "up to 60 guests", { imgs: 2 }),
    pk("Baby Shower", "A soft, joyful set-up with styled tables, games and keepsakes.", 350000, 2, "up to 30 guests", { imgs: 2 }),
    pk("Anniversary Dinner", "An intimate dinner with candlelight, flowers and a private musician.", 480000, 2, "up to 40 guests", { imgs: 2 }),
  ], ["event"], 900, 1000) }; }
  if (t === "thread") { const cats = C(["Dresses", "Co-ords and sets", "Accessories"]); const sz: [string, string, number?, (number | null)?][] = [["Size", "S"], ["Size", "M"], ["Size", "L"], ["Size", "XL", 0, 0]];
    return { cats, items: reskin([
    S("Indigo adire wrap dress", "Hand-dyed indigo adire cotton with a tie waist and a relaxed, flowing skirt.", 48000, { cat: "sample-cat-0", featured: true, imgs: 3, variants: sz }),
    S("Ankara midi dress", "A fitted bodice and a full skirt in a bold, joyful print.", 42000, { cat: "sample-cat-0", imgs: 2, variants: sz }),
    S("Linen shirt dress", "A breathable linen shirt dress with a belt and deep pockets.", 36000, { cat: "sample-cat-0", imgs: 2, variants: sz, stock: 4 }),
    S("Geometric co-ord set", "A cropped top and wide-leg trousers in a graphic print.", 55000, { cat: "sample-cat-1", imgs: 2, variants: sz }),
    S("Senator two-piece", "Tailored senator set in soft cotton with hand-finished buttons.", 38000, { cat: "sample-cat-1", imgs: 2, variants: [["Size", "M"], ["Size", "L"], ["Size", "XL"]] }),
    S("Agbada kaftan set", "A lightweight embroidered kaftan for weddings and festive days.", 72000, { cat: "sample-cat-1", imgs: 2, variants: [["Size", "M"], ["Size", "L"], ["Size", "XL"]] }),
    S("Woven leather tote", "Hand-woven tote with a suede lining and an inside zip pocket.", 34000, { cat: "sample-cat-2", imgs: 2 }),
    S("Beaded statement necklace", "Glass beads on a gold-tone chain, made by hand.", 15000, { cat: "sample-cat-2" }),
    S("Silk head wrap", "Printed silk head wrap, one size.", 9000, { cat: "sample-cat-2", available: false }),
  ], ["garment", "editorial"], 720, 960) }; }
  if (t === "carte") { const cats = C(["Tasting menu", "À la carte", "Wine by the glass"]); const fd = (n: string, d: string, p: number | null, cat: number, o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "food", cat: `sample-cat-${cat}`, ...o });
    return { cats, items: reskin([
    fd("The seven-course journey", "Our full tasting menu, from the first bite to the last sweet note. Wine pairing available.", 65000, 0, { featured: true, unit_note: "per guest", imgs: 2 }),
    fd("Oyster, cucumber, ginger", "A cold Atlantic oyster with pickled cucumber and a whisper of ginger.", null, 0, { imgs: 1 }),
    fd("Charred corn, burnt butter", "Sweet corn velouté, brown butter and crisp corn silk.", null, 0, { imgs: 1 }),
    fd("Lagoon prawn, bisque, plantain", "Seared prawn, a shellfish bisque and a delicate plantain tuile.", null, 0, { imgs: 1 }),
    fd("Aged beef, yam, suya jus", "Slow-roasted beef, whipped yam and a smoky suya reduction.", null, 0, { imgs: 1 }),
    fd("Kola nut, dark chocolate, orange", "A warm chocolate fondant with kola nut cream and burnt orange.", null, 0, { imgs: 1 }),
    fd("Suya-spiced beef tartare", "Hand-cut beef, pepper emulsion, pickled onion and crisp shallot.", 14500, 1, { imgs: 1 }),
    fd("Smoked catfish, pepper emulsion", "Lightly smoked catfish with a sweet pepper emulsion and herbs.", 24000, 1, { imgs: 1 }),
    fd("Short rib, yam purée", "Eighteen-hour short rib, silky yam purée and a glossy jus.", 32000, 1, { featured: true, imgs: 2 }),
    fd("Champagne, brut", "A bright, elegant start to the evening.", 18000, 2, { unit_note: "per glass" }),
    fd("Chenin blanc, Stellenbosch", "Crisp, mineral and generous with fruit.", 9500, 2, { unit_note: "per glass" }),
    fd("Pinotage reserve", "Dark fruit and gentle spice, made for red meat.", 11000, 2, { unit_note: "per glass" }),
  ], ["dish"], 800, 800) }; }
  if (t === "manor") { const cats = C(["Signature homes", "Penthouses and apartments", "Land and estates"]); const pr = (n: string, d: string, p: number | null, cat: number, note: string, vs: [string, string][], o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: `sample-cat-${cat}`, unit_note: note, variants: vs, ...o });
    return { cats, items: reskin([
    pr("The Glass House, Banana Island", "A six-bedroom waterfront residence of glass and stone with a private jetty, an infinity pool and a cinema.", 850000000, 0, "asking price", [["Bedrooms", "6"], ["Bathrooms", "7"], ["Size", "1,200 sqm"]], { featured: true, imgs: 4 }),
    pr("Courtyard Residence, Maitama", "A calm family estate wrapped around a planted courtyard, with a guest wing and a staff lodge.", 480000000, 0, "asking price", [["Bedrooms", "5"], ["Bathrooms", "6"], ["Size", "820 sqm"]], { imgs: 4 }),
    pr("Lagoon-view Duplex, Ikoyi", "A bright duplex with double-height ceilings and a terrace facing the lagoon.", 390000000, 0, "asking price", [["Bedrooms", "4"], ["Bathrooms", "5"], ["Size", "560 sqm"]], { imgs: 3 }),
    pr("Skyline Penthouse, Eko Atlantic", "A full-floor penthouse with wraparound terraces, a private lift and a sky pool.", 620000000, 1, "asking price", [["Bedrooms", "4"], ["Bathrooms", "5"], ["Size", "480 sqm"]], { featured: true, imgs: 4 }),
    pr("Harbour Penthouse, Victoria Island", "A corner penthouse with floor-to-ceiling glass and panoramic views of the harbour.", 540000000, 1, "asking price", [["Bedrooms", "3"], ["Bathrooms", "4"], ["Size", "360 sqm"]], { imgs: 3 }),
    pr("Private Estate, Epe", "Two hectares of landscaped grounds with a lake frontage, ready for a signature build.", 160000000, 2, "per two hectares", [["Size", "2 hectares"], ["Title", "Governor’s consent"]], { imgs: 3 }),
  ], ["property", "interior"], 1200, 900) }; }
  if (t === "ritual") { const cats = C(["Massage", "Facials", "Rituals and packages"]); const sv = (n: string, d: string, p: number | null, cat: number, mins: string, o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: `sample-cat-${cat}`, unit_note: mins, ...o });
    return { cats, items: reskin([
    sv("Deep tissue massage", "Firm, focused pressure to release long-held tension in the back, neck and shoulders.", 28000, 0, "60 min", { imgs: 2 }),
    sv("Hot stone massage", "Warm basalt stones and slow, flowing strokes to melt tension and quiet the mind.", 32000, 0, "75 min", { featured: true, imgs: 2 }),
    sv("Aromatherapy massage", "A gentle full-body massage with oils blended for your mood today.", 26000, 0, "60 min", { imgs: 2 }),
    sv("Couples massage", "Side-by-side treatments in a private room, with tea afterwards.", 58000, 0, "90 min", { imgs: 2 }),
    sv("Signature glow facial", "Deep cleanse, gentle exfoliation, massage and a hydrating mask for lasting radiance.", 24000, 1, "60 min", { imgs: 2 }),
    sv("Hydrating facial", "A quenching treatment for dry or tired skin, finished with a facial massage.", 22000, 1, "45 min", { imgs: 2 }),
    sv("Back and shoulder renewal", "A focused treatment that combines exfoliation, a warm compress and massage.", 18000, 1, "45 min", { imgs: 1 }),
    sv("The half-day retreat", "A massage, a facial, a light lunch and quiet time in our relaxation lounge.", 95000, 2, "4 hrs", { featured: true, imgs: 3 }),
    sv("Bridal calm", "A pre-wedding ritual of massage, facial and a relaxing scalp treatment.", 70000, 2, "3 hrs", { imgs: 2 }),
    sv("Monthly wellness pass", "One 60-minute treatment each week, with priority booking and a guest pass.", 120000, 2, "per month", { imgs: 1 }),
  ], ["spa"], 800, 1000) }; }
  if (t === "counsel") { const cats = C(["Advisory", "Disputes", "Corporate", "Property"]); const sv = (n: string, d: string, p: number | null, cat: number, note: string, o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: `sample-cat-${cat}`, unit_note: note, imgs: 0, ...o });
    return { cats, items: [
    sv("Initial consultation", "A focused hour to understand your situation and agree the best next step. The fee is credited to your matter if you proceed.", 25000, 0, "60 min, fixed fee", { featured: true }),
    sv("Contract review", "A careful read of your agreement, with a short written summary of the risks and our recommended changes.", 85000, 0, "from"),
    sv("Retainer advisory", "Ongoing access to a named adviser for day-to-day questions, with a monthly review call.", 350000, 0, "per month"),
    sv("Dispute assessment", "An honest view of your position, your options and the likely cost, before you commit to anything.", 60000, 1, "fixed fee"),
    sv("Mediation support", "Preparation, representation and drafting support for a negotiated settlement.", null, 1, "price on scoping"),
    sv("Company incorporation", "Name search, registration, shareholder records and your first board resolutions, handled end to end.", 120000, 2, "fixed fee", { featured: true }),
    sv("Shareholder agreements", "Clear terms for ownership, exits and decision-making, drafted for how your business really works.", 280000, 2, "from"),
    sv("Title verification", "Searches, survey checks and a written opinion on a property’s title before you pay.", 150000, 3, "per property"),
    sv("Tenancy documents", "A clear, enforceable tenancy agreement and the notices that go with it.", 75000, 3, "per tenancy"),
  ] }; }
  const FORMA_TAGS = { "Ose lounge chair": "chair", "Adire three-seat sofa": "sofa", "Kano stool": "table", "Iroko dining table": "table", "Terrazzo coffee table": "table", "Walnut side table": "table", "Lagos floor lamp": "lamp", "Rattan pendant": "lamp", "Clay vase set": "table" } as Record<string, string>;
  if (t === "forma") { const cats = C(["Seating", "Tables", "Lighting and objects", "Design services"]); const fn = (n: string, d: string, p: number, cat: number, dims: string, vs: [string, string][], o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "product", cat: `sample-cat-${cat}`, unit_note: dims, variants: vs, ...o }); const ds = (n: string, d: string, p: number | null, note: string, o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: "sample-cat-3", unit_note: note, ...o });
    return { cats, items: reskin([
    fn("Ose lounge chair", "A deep, low lounge chair in solid wood with a hand-stitched cushion. Made to order in six weeks.", 285000, 0, "W 78 x D 80 x H 76 cm", [["Finish", "Walnut"], ["Finish", "Ash"], ["Fabric", "Bouclé"], ["Fabric", "Linen"]], { featured: true, imgs: 3 }),
    fn("Adire three-seat sofa", "A generous sofa upholstered in hand-dyed adire cotton on a hardwood frame.", 640000, 0, "W 210 x D 95 x H 78 cm", [["Fabric", "Indigo adire"], ["Fabric", "Natural linen"], ["Finish", "Oak"]], { imgs: 3 }),
    fn("Kano stool", "A sculpted stool turned from a single block of timber.", 78000, 0, "Ø 38 x H 46 cm", [["Finish", "Iroko"], ["Finish", "Ebony stain"]], { imgs: 2 }),
    fn("Iroko dining table", "A statement table in solid iroko, with a hand-rubbed oil finish and seating for eight.", 520000, 1, "W 220 x D 95 x H 75 cm", [["Finish", "Natural iroko"], ["Finish", "Dark oil"]], { featured: true, imgs: 3 }),
    fn("Terrazzo coffee table", "A low table with a poured terrazzo top and a slim steel base.", 245000, 1, "Ø 90 x H 38 cm", [["Finish", "Sand terrazzo"], ["Finish", "Charcoal terrazzo"]], { imgs: 2 }),
    fn("Walnut side table", "A compact side table with a rounded top and tapered legs.", 98000, 1, "Ø 45 x H 52 cm", [["Finish", "Walnut"], ["Finish", "Oak"]], { imgs: 2 }),
    fn("Lagos floor lamp", "A slender brass floor lamp with a hand-pleated linen shade.", 135000, 2, "H 160 cm", [["Finish", "Brass"], ["Finish", "Black"]], { imgs: 2 }),
    fn("Rattan pendant", "A hand-woven pendant that throws a soft, dappled light.", 88000, 2, "Ø 55 cm", [["Material", "Natural rattan"], ["Material", "Smoked rattan"]], { imgs: 2 }),
    fn("Clay vase set", "Three hand-thrown vases in graduated sizes with a matte glaze.", 42000, 2, "Set of three", [["Colour", "Terracotta"], ["Colour", "Sand"], ["Colour", "Charcoal"]], { imgs: 2 }),
    ds("Room design consultation", "Two hours in your space with a designer: layout, materials and a clear plan for what to do first.", 45000, "2 hrs", { imgs: 2 }),
    ds("Full interior design", "Concept, drawings, sourcing and installation for a whole home. Priced after a site visit.", null, "price on scoping", { featured: true, imgs: 3 }),
    ds("Furniture styling day", "We bring pieces to your home and style them room by room before you decide.", 120000, "per day", { imgs: 2 }),
  ], ["furniture", "interior"], 800, 1000, (n) => FORMA_TAGS[n] ? { kind: "furniture", tag: FORMA_TAGS[n] } : { kind: "interior" }) }; }
  if (t === "exposure") { const cats = C(["Portraits", "Weddings and events", "Commercial"]); const sv = (n: string, d: string, p: number | null, cat: number, note: string, o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: `sample-cat-${cat}`, unit_note: note, ...o });
    return { cats, items: reskin([
    sv("Portrait session", "Relaxed, natural portraits in the studio, with ten edited images in a private gallery.", 45000, 0, "1 hour, studio", { imgs: 3 }),
    sv("Family session", "Candid family portraits, indoors or outside, with twenty edited images.", 65000, 0, "90 minutes", { imgs: 3 }),
    sv("Headshots", "Clean, confident headshots for your team or your profile, with same-day previews.", 30000, 0, "30 minutes", { imgs: 2 }),
    sv("Wedding day coverage", "Eight hours of coverage, a second photographer and a full online gallery within three weeks.", 650000, 1, "8 hours", { featured: true, imgs: 4 }),
    sv("Pre-wedding shoot", "A relaxed session on location, so you feel at ease in front of the camera before the day.", 180000, 1, "2 hours", { imgs: 3 }),
    sv("Event coverage", "Corporate events, launches and celebrations, covered from start to finish.", 220000, 1, "4 hours", { imgs: 3 }),
    sv("Product photography", "Clean, consistent images for your shop or catalogue, on white and in styled scenes.", 120000, 2, "per 10 products", { imgs: 3 }),
    sv("Brand campaign day", "A full production day for your campaign: direction, styling, shooting and retouching.", 450000, 2, "full day", { featured: true, imgs: 4 }),
    sv("Real estate and interiors", "Bright, accurate photography of homes, hotels and commercial spaces.", 90000, 2, "per property", { imgs: 3 }),
  ], ["portrait", "wedding", "film", "editorial", "arch"], 900, 600) }; }
  const SHELF_TAGS = { "Hand-poured soy candle": "candle", "Ceramic bud vase": "vase", "Terracotta planter": "vase", "Scented room spray": "bottle", "Brass candle snuffer": "bottle", "Stoneware mug set": "mug", "Olive wood serving board": "board", "Linen napkins (set of 4)": "stack", "Beaded coaster set": "stack", "Woven market tote": "tote", "Shea body butter": "candle", "The gift hamper": "tote" } as Record<string, string>;
  if (t === "shelf") { const cats = C(["Home", "Kitchen and table", "Gifts"]); const gd = (n: string, d: string, p: number, cat: number, o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "product", cat: `sample-cat-${cat}`, ...o });
    return { cats, items: reskin([
    gd("Hand-poured soy candle", "A slow-burning candle in a reusable ceramic jar. Forty hours of light.", 8500, 0, { imgs: 2, variants: [["Scent", "Palm and fig"], ["Scent", "Amber"], ["Scent", "Sea salt"]] }),
    gd("Ceramic bud vase", "A small hand-thrown vase for a single stem.", 12000, 0, { imgs: 2 }),
    gd("Terracotta planter", "A glazed planter with a drainage dish, made in Ilorin.", 14000, 0, { imgs: 1 }),
    gd("Scented room spray", "A light, long-lasting spray for rooms and linens.", 8000, 0, { imgs: 1 }),
    gd("Brass candle snuffer", "A small brass snuffer with a wooden handle.", 5500, 0, { imgs: 1 }),
    gd("Stoneware mug set", "Two hand-glazed mugs in matching colours, dishwasher safe.", 18500, 1, { imgs: 2, variants: [["Colour", "Sand"], ["Colour", "Sage"], ["Colour", "Charcoal"]] }),
    gd("Olive wood serving board", "A single piece of olive wood, oiled by hand.", 22000, 1, { imgs: 2 }),
    gd("Linen napkins (set of 4)", "Stonewashed linen napkins that soften with every wash.", 9500, 1, { imgs: 1, variants: [["Colour", "Natural"], ["Colour", "Clay"]] }),
    gd("Beaded coaster set", "Six hand-beaded coasters in a woven basket.", 6500, 1, { imgs: 1 }),
    gd("Woven market tote", "A strong, roomy tote woven by a women's co-operative.", 15000, 2, { imgs: 2 }),
    gd("Shea body butter", "A rich, whipped body butter with no added fragrance.", 7000, 2, { imgs: 1 }),
    gd("The gift hamper", "A candle, a mug, napkins and body butter in a reusable basket, wrapped and ready.", 45000, 2, { featured: true, imgs: 3 }),
  ], ["goods"], 800, 800, (n) => ({ tag: SHELF_TAGS[n] })) }; }
  if (t === "stay") { const cats = C(["Rooms and suites", "Dining", "Experiences", "Venue hire"]); const st = (n: string, d: string, p: number, cat: number, note: string, vs: [string, string][], o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: `sample-cat-${cat}`, unit_note: note, variants: vs, ...o });
    return { cats, items: reskin([
    st("Garden room", "A calm room opening onto the garden, with a king bed, a rain shower and a writing desk.", 85000, 0, "per night", [["Bed", "King"], ["Sleeps", "2"], ["Breakfast", "Included"]], { imgs: 4 }),
    st("Lagoon suite", "A spacious suite with a private terrace over the lagoon and a freestanding bath.", 140000, 0, "per night", [["Bed", "King"], ["Sleeps", "3"], ["Breakfast", "Included"]], { featured: true, imgs: 4 }),
    st("Family villa", "A two-bedroom villa with a kitchen, a living room and its own plunge pool.", 220000, 0, "per night", [["Bedrooms", "2"], ["Sleeps", "5"], ["Breakfast", "Included"]], { imgs: 4 }),
    st("Breakfast on the terrace", "A long, slow breakfast of fresh fruit, eggs and pastries overlooking the water.", 12000, 1, "per person", [["Served", "7 to 11 am"]], { imgs: 2 }),
    st("Chef’s dinner", "A four-course dinner built around what the garden and the market offered that day.", 28000, 1, "per person", [["Served", "7 to 10 pm"]], { featured: true, imgs: 2 }),
    st("Sunset boat ride", "A gentle ride across the lagoon with drinks as the sun goes down.", 35000, 2, "per person", [["Duration", "90 minutes"]], { imgs: 3 }),
    st("Spa afternoon", "A massage, a facial and a quiet hour by the pool.", 45000, 2, "per person", [["Duration", "3 hours"]], { imgs: 2 }),
    st("Garden wedding venue", "Lawns, a covered pavilion and rooms for the wedding party, with catering on request.", 1800000, 3, "per day, up to 200 guests", [["Capacity", "200 guests"], ["Rooms", "12"]], { featured: true, imgs: 4 }),
    st("Boardroom", "A bright boardroom with a screen, fast internet and lunch for up to twenty.", 150000, 3, "per day", [["Capacity", "20 guests"]], { imgs: 2 }),
  ], ["bedroom"], 1200, 900, (n, i) => /^(garden room|lagoon suite|family villa)$/i.test(n) ? { kind: i % 4 === 3 ? "property" : "bedroom" } : /breakfast|dinner/i.test(n) ? { kind: "dish" } : /boat/i.test(n) ? { kind: "event" } : /spa/i.test(n) ? { kind: "spa" } : /wedding/i.test(n) ? { kind: i % 2 ? "property" : "event" } : { kind: "interior" }) }; }
  const cats = C(["Advisory", "Property", "Training"]); const sv = (n: string, d: string, p: number | null, cat: number, note: string, o: Parameters<typeof S>[3] = {}) => S(n, d, p, { kind: "service", cat: `sample-cat-${cat}`, unit_note: note, imgs: 0, ...o });
  return { cats, items: [
    sv("Business strategy session", "A focused session to map your goals, numbers and next ninety days.", 45000, 0, "per session", { featured: true }),
    sv("Monthly advisory retainer", "Regular check-ins, reporting and hands-on support.", 250000, 0, "per month"),
    sv("Property search and viewing", "Shortlist, schedule and accompany viewings that fit your brief.", null, 1, "price on request"),
    sv("Tenant onboarding", "Vetting, paperwork and handover for new tenants.", 60000, 1, "per tenant"),
    sv("Team workshop", "A half-day practical workshop for up to 15 people.", 180000, 2, "per workshop"),
  ] };
}
const SAMPLE_BIOS: Record<string, string> = {
  blueprint: "I am an architect who designs calm, climate-aware buildings and interiors. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  stage: "I make music that moves a room: live bands, late-night sets and records built for dancing. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  casting: "I work in front of the camera across fashion, film and theatre, and I am easy to direct and ready on set. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  lookbook: "I design clothes and create beauty looks that feel personal, made with care and finished by hand. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  reel: "I direct and shoot films, from documentaries to brand work, and I care most about light, sound and the quiet moments between scenes. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  vows: "I photograph weddings the way they are lived: unhurried, close and full of the people who made the day. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  gouache: "I paint and draw for books, posters and brands, with bold colour and a lot of small, hand-made detail. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  handle: "I make content and run social for brands that want attention they can measure. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  byline: "I write novels, essays and long reports about family, money and the places people leave. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  pitch: "We are an independent studio that builds brands, campaigns and products for companies that want to be remembered. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  flow: "I design digital products people can use without thinking, from the first research session to the shipped screen. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
  dwelling: "I design homes and interiors shaped by light, local materials and the way a family really lives. This is sample text so you can see how a full page reads. Your own bio replaces it the moment you add one.",
};
export const samplePF = (pf: PP): PP => ({ ...pf, bio: pf.bio || SAMPLE_BIOS[pf.template] || SAMPLE_BIO, location: pf.location || "Lagos, Nigeria" });
