import type { BizTemplate } from "@/lib/business";
import type { Template } from "@/lib/portfolio";

/**
 * Content for My Corner's public landing pages. Every statement here describes something the product does today (checked against the code:
 * catalogue, categories, options and add-ons, cart and checkout, delivery or collection, cash / bank transfer / Flutterwave payment choices, orders dashboard,
 * portfolio projects, enquiry form, video embeds, templates, custom domains). Anything that depends on the plan says so and points to /pricing instead of
 * quoting a number that lives in the database. There are no testimonials, ratings, statistics or customer names.
 */
export type Faq = { q: string; a: string };
export type Preview = { kind: "business"; id: BizTemplate } | { kind: "portfolio"; id: Template };
export type LandingPage = {
  slug: string;
  audience: "business" | "portfolio" | "both";
  /** Document <title> (about 60 characters) and meta description (about 155). */
  title: string; description: string;
  /** Visible short name, used in breadcrumbs and link lists. */
  short: string;
  h1: string; lead: string;
  problemTitle: string; problems: string[];
  solutionTitle: string; solution: string;
  features: { title: string; text: string }[];
  previewsTitle: string; previewsIntro: string; previews: Preview[];
  steps: { title: string; text: string }[];
  goodToKnow: string[];
  faqs: Faq[];
  related: string[];
  cta: string;
};

export const LANDING_PAGES: LandingPage[] = [
  {
    slug: "free-website-builder-nigeria", audience: "both",
    title: "Free Website Builder for Nigerian Businesses | My Corner",
    description: "Start free and give your business its own page with products or services, WhatsApp contact buttons and prices in naira. No coding or developer needed.",
    short: "Free website builder", h1: "A free website builder for Nigerian businesses",
    lead: "Give your business a page of its own at mycorner.sbs/yourname: your products or services, your prices in naira and your contact buttons in one tidy link. You can start free, with no code and no developer.",
    problemTitle: "Why a page of your own beats a scattered feed",
    problems: [
      "When your prices and photos live in a feed or a chat status, they scroll away. Customers keep asking the same question: how much is this, and do you still have it?",
      "A traditional website can mean hiring someone, paying for hosting and learning a dashboard before you have made a single sale.",
      "Sending people to several different links makes a real business look less settled than one clear address on your business card or in your bio.",
    ],
    solutionTitle: "One address for everything customers need to know",
    solution: "My Corner turns the details you already share one message at a time into a single published page. You choose Portfolio or Business, add what you do or sell, pick a template and publish. Customers open one link and see your work, your prices and how to reach you.",
    features: [
      { title: "Your own address", text: "Choose a username and your page lives at mycorner.sbs/yourname, ready for your bio, business card or messages." },
      { title: "Products, menu items or services", text: "List what you offer with photos, descriptions and prices shown in naira. Group items into categories so customers find things quickly." },
      { title: "WhatsApp and contact buttons", text: "Business plans include WhatsApp contact buttons, so a customer can message you straight from the page." },
      { title: "Templates that suit your trade", text: "Free templates cover shops, food vendors and service businesses, with more premium designs on paid plans. You can preview any template on your own content before you choose." },
      { title: "Ordering when you need it", text: "Plans with ordering switched on add a cart, a checkout and an orders dashboard. The pricing page lists exactly what each plan includes." },
      { title: "A custom domain on paid plans", text: "Paid plans let you connect your own domain name. You buy the domain separately from a domain registrar." },
    ],
    previewsTitle: "Free templates to start with", previewsIntro: "These are real My Corner templates shown with sample content. Your own photos, items and prices replace it.",
    previews: [{ kind: "business", id: "classic" }, { kind: "business", id: "trade" }, { kind: "portfolio", id: "gallery" }],
    steps: [
      { title: "Create your account", text: "Sign up with your email or continue with Google." },
      { title: "Choose Business or Portfolio", text: "Pick the page type that fits, then enter your name, a username and your category." },
      { title: "Add your content and pick a template", text: "Add items or projects, upload images and choose how the page looks." },
      { title: "Publish and share the link", text: "Publish when you are ready. Until then your page stays private." },
    ],
    goodToKnow: [
      "Each Portfolio or Business gets one public page (plus a checkout page for businesses that take orders). My Corner is not a multi-page website builder and does not support custom code.",
      "Free and paid plans differ in image limits, templates and features such as ordering and custom domains. Check the pricing page before you plan around a specific feature.",
      "A published page has its own title, description and share preview, and is listed in My Corner's sitemap so search engines can find it. How high it appears in search results depends on many factors and is not guaranteed.",
    ],
    faqs: [
      { q: "Is My Corner really free to start?", a: "Yes. You can create an account, set up your page and publish on the free plan. Paid plans add features and higher limits, and their prices are shown in naira on the pricing page." },
      { q: "Do I need to buy a domain name?", a: "No. Your page works at mycorner.sbs/yourname from the start. If you want your own domain later, paid plans let you connect one that you buy from a domain registrar." },
      { q: "Can I sell products on my page?", a: "You can always list products, menu items or services. A cart, checkout and online payments are plan features, so look at the plan details on the pricing page for what is included." },
      { q: "Do I need to know how to code?", a: "No. You fill in forms, upload images and choose a template. There is nothing to install or configure." },
      { q: "I am a creative, not a shop. Is this for me?", a: "Yes. The Portfolio option is built for photographers, designers, developers, writers and other freelancers, with projects, links and an enquiry form." },
    ],
    related: ["create-online-store-nigeria", "website-for-food-business", "website-for-fashion-business"],
    cta: "Create your free page",
  },
  {
    slug: "create-online-store-nigeria", audience: "business",
    title: "Create an Online Store in Nigeria | My Corner",
    description: "Set up a catalogue, cart and checkout, take orders with delivery or collection, and manage everything from one dashboard. Pricing is in naira.",
    short: "Create an online store", h1: "Create an online store in Nigeria",
    lead: "Put your products online with a catalogue, a cart and a checkout, then manage every order from one dashboard. Customers can pay online, by bank transfer or when they receive their order, depending on what you switch on.",
    problemTitle: "What selling through messages costs you",
    problems: [
      "Taking orders in chats means copying names, addresses and items into notes by hand, and one missed message is one lost sale.",
      "You have to confirm who has paid and who has not, often by scrolling back through a conversation.",
      "Stock is hard to track when the same item is promised to several people at once, and every customer asks if it is still available.",
    ],
    solutionTitle: "A real store page with orders that arrive in one place",
    solution: "With a My Corner business page, customers browse your catalogue, add items to a cart and check out with their details. Each order lands in your dashboard with the items, the customer's details and whether it is for delivery or collection, so you stop piecing orders together from chats.",
    features: [
      { title: "Catalogue with categories", text: "Add products with several images, descriptions and prices, and organise them into categories. You can mark items as featured." },
      { title: "Options and add-ons", text: "Offer choices such as sizes or extras on an item. Stock tracking is available on plans that include it." },
      { title: "Cart and checkout", text: "Customers add items to a cart and check out with their contact details, choosing delivery or collection." },
      { title: "Delivery or collection", text: "Set a delivery fee and write your own delivery and collection instructions, such as areas you cover and pick-up hours." },
      { title: "Payment choices you control", text: "Allow payment on delivery or collection (you mark it paid when you receive the cash), bank transfer with your own instructions, or online payment through Flutterwave once you have added a payout account." },
      { title: "Orders dashboard", text: "See and manage every order in one place. Customers get an order page showing their order reference." },
    ],
    previewsTitle: "Store-ready templates", previewsIntro: "Classic is the free storefront. Shelf is a premium retail layout with category chips and sorting.",
    previews: [{ kind: "business", id: "classic" }, { kind: "business", id: "shelf" }],
    steps: [
      { title: "Create a Business page", text: "Sign up, choose Business and enter your business name, username and category." },
      { title: "Add your catalogue", text: "Create categories, add products with images and prices, and set any options or add-ons." },
      { title: "Set up ordering", text: "Choose delivery, collection or both, add your fee and instructions, and pick which payment methods to allow." },
      { title: "Publish and share", text: "Publish your page and share the link wherever you already talk to customers." },
    ],
    goodToKnow: [
      "My Corner is not a marketplace. Customers reach your store through your own link, and you handle packing and delivery yourself.",
      "Cart, checkout, online payments, delivery options and stock tracking depend on your plan. The pricing page lists what each plan includes.",
      "Online payments are processed by Flutterwave, which charges its own processing fees, and your plan may include a transaction fee on online orders. Check both before you switch online payments on.",
      "To receive online payments you add a payout account in your dashboard.",
    ],
    faqs: [
      { q: "How do my customers pay?", a: "You choose. Depending on your plan and setup, customers can pay on delivery or collection, pay by bank transfer using your instructions, or pay online through Flutterwave." },
      { q: "Do I need a bank account?", a: "To receive online payments, yes: you add a payout account in your dashboard. Cash on delivery and bank transfer orders go straight between you and your customer." },
      { q: "Can I deliver to customers?", a: "Yes. You can switch on delivery, collection or both, set a delivery fee and describe the areas you cover. You arrange the delivery yourself." },
      { q: "Can I track my stock?", a: "Stock management is a plan feature. Where your plan includes it, you set stock levels on your items." },
      { q: "Can I try it before I pay?", a: "You can start on the free plan, build your catalogue and preview your page. Check the pricing page to see which ordering features need a paid plan." },
    ],
    related: ["free-website-builder-nigeria", "website-for-fashion-business", "website-for-food-business"],
    cta: "Start your online store",
  },
  {
    slug: "website-for-fashion-business", audience: "business",
    title: "Website for Fashion Businesses in Nigeria | My Corner",
    description: "Show your collections with fashion templates, offer sizes and options, and take orders with delivery or collection. Free to start, priced in naira.",
    short: "Website for fashion businesses", h1: "A website for your fashion business",
    lead: "Fashion sells with pictures. Give your label, boutique or tailoring business a page where every piece gets its own photos, price and options, organised into collections and ready to order.",
    problemTitle: "Why social feeds are hard on fashion sellers",
    problems: [
      "A feed shows your newest post, not your collection. New customers have to scroll for ages to see what you really make.",
      "Sizes, colours and prices end up in replies and direct messages, and the same questions come back with every post.",
      "Drops, restocks and bestsellers are hard to group and highlight when everything sits in one long grid.",
    ],
    solutionTitle: "A lookbook and shop in one link",
    solution: "A My Corner business page gives each piece a place in a catalogue that you control. Group items into collections, feature your best sellers, let customers choose options and send you an order or a message, all from one address you can put in your bio.",
    features: [
      { title: "Fashion-first templates", text: "Thread is a free drop-style page with a spotlight piece and scrolling collection rails. Atelier is a premium editorial lookbook with a filterable grid and hover imagery." },
      { title: "Collections with categories", text: "Organise pieces into categories such as dresses, native wear or accessories, and mark favourites as featured." },
      { title: "Several images per piece", text: "Show front, back and detail shots on each item. The number of images per item depends on your plan." },
      { title: "Options and add-ons", text: "Offer choices like size on an item. Options, add-ons and stock tracking are available on plans that include them." },
      { title: "Cart, checkout and orders", text: "On plans with ordering, customers check out with delivery or collection and you manage the orders from your dashboard." },
      { title: "WhatsApp for custom requests", text: "Add a WhatsApp button so customers can ask about a fitting, a custom design or an out-of-stock size." },
    ],
    previewsTitle: "Templates for fashion businesses", previewsIntro: "Thread is free. Atelier needs a paid plan to use, but you can preview it on your own content first.",
    previews: [{ kind: "business", id: "thread" }, { kind: "business", id: "atelier" }, { kind: "portfolio", id: "lookbook" }],
    steps: [
      { title: "Create a Business page", text: "Choose Business and enter your label or shop name and the Fashion brand category." },
      { title: "Upload your pieces", text: "Add each piece with photos, a description, a price and any options." },
      { title: "Choose Thread or Atelier", text: "Try templates with your own content before you commit." },
      { title: "Publish and share", text: "Put your link in your bio and share it with every drop." },
    ],
    goodToKnow: [
      "Designers and stylists who mainly want to show their work rather than sell it can use the Portfolio option instead. The free Lookbook template presents each project as a collection.",
      "One account can hold both a Portfolio page and a Business page, each with its own address and its own plan.",
      "My Corner does not have a measurement form. For custom sizing, the WhatsApp button lets customers message you directly.",
    ],
    faqs: [
      { q: "Which template is best for a fashion brand?", a: "Thread suits drop-style releases and is free. Atelier is a more editorial lookbook and needs a paid plan. You can preview both on your own items." },
      { q: "Can customers choose a size or colour?", a: "You can add options to an item. Product options and add-ons are available on plans that include them, so check the pricing page." },
      { q: "Can I take orders on the page?", a: "Yes, on plans with ordering. Customers add pieces to a cart and check out for delivery or collection, and you manage orders in your dashboard." },
      { q: "I am a tailor. Does this work for me?", a: "Yes. List your styles and prices as items, and use the WhatsApp button for fittings and custom work." },
      { q: "Can I show a portfolio as well as a shop?", a: "Yes. You can add a Portfolio page to the same account from your dashboard, with its own address." },
    ],
    related: ["create-online-store-nigeria", "free-website-builder-nigeria", "portfolio-website-for-freelancers"],
    cta: "Create your fashion page",
  },
  {
    slug: "website-for-food-business", audience: "business",
    title: "Website for Food Businesses in Nigeria | My Corner",
    description: "Put your menu online with categories, prices in naira and options, then take orders for delivery or collection. Templates for restaurants and food vendors.",
    short: "Website for food businesses", h1: "A website for your food business",
    lead: "Whether you run a restaurant, a bakery, a catering service or a food stall, give hungry customers one page with your menu, your prices and a way to order.",
    problemTitle: "The trouble with menus that live in photos and chats",
    problems: [
      "A menu shared as an image is hard to read on a phone, impossible to search and out of date the moment a price changes.",
      "Customers phone or message to ask what is on, what it costs and whether you deliver, and you answer the same questions every day.",
      "Orders written down from calls and messages invite mistakes with items, extras and addresses.",
    ],
    solutionTitle: "A menu that updates itself in one place",
    solution: "A My Corner business page keeps your menu in one place. Change a price or add a dish in your dashboard and the page shows it. Customers see your categories, choose extras and, on plans with ordering, send you an order for delivery or collection.",
    features: [
      { title: "A real menu", text: "Organise dishes into categories such as starters, mains and drinks, with photos, descriptions and prices in naira." },
      { title: "Sizes and extras", text: "Offer choices like a portion size or an extra side as options and add-ons on plans that include them." },
      { title: "Delivery or collection", text: "Set a delivery fee, write your delivery areas and collection instructions, and let customers choose." },
      { title: "Pay on delivery, transfer or online", text: "Allow cash when the order arrives or is collected, bank transfer with your details, or online payment through Flutterwave after you add a payout account." },
      { title: "Opening hours and contact", text: "Add your opening hours, location, phone and WhatsApp number to your business profile." },
      { title: "Templates built for food", text: "Savour is a free menu-book layout with a sticky category bar. Carte is a premium fine-dining layout with the menu as numbered courses and a reservation request form." },
    ],
    previewsTitle: "Templates for restaurants and food vendors", previewsIntro: "Savour is free and suits cafes, bakeries, caterers and food vendors. Carte suits fine dining and needs a paid plan.",
    previews: [{ kind: "business", id: "savour" }, { kind: "business", id: "carte" }],
    steps: [
      { title: "Create a Business page", text: "Choose Business and select the Food vendor category." },
      { title: "Build your menu", text: "Add categories, then dishes with photos, descriptions and prices." },
      { title: "Switch on ordering", text: "Set up delivery or collection and choose how customers can pay." },
      { title: "Publish and share", text: "Share your link on your social profiles, menus and receipts." },
    ],
    goodToKnow: [
      "Ordering, delivery options and online payments depend on your plan. The pricing page lists what each plan includes.",
      "My Corner takes and organises orders. You prepare and deliver the food yourself.",
      "Online card payments are processed by Flutterwave, which charges its own fees, and your plan may add a transaction fee. Review both before enabling online payment.",
    ],
    faqs: [
      { q: "Can customers order directly from my page?", a: "Yes, on plans with ordering. Customers add dishes to a cart, choose delivery or collection and check out." },
      { q: "Can I accept cash on delivery?", a: "Yes. You can allow payment on delivery or collection and mark the order as paid when you receive the cash." },
      { q: "How do I change my menu or prices?", a: "Edit your items in the dashboard. The public page shows your changes once you save them." },
      { q: "Which template is free?", a: "Savour, the menu-book layout, is free. Carte, the fine-dining layout, needs a paid plan, although you can preview it with your own content first." },
      { q: "Does it work for caterers and bakeries?", a: "Yes. Savour is designed for restaurants, cafes, bakeries, caterers and food vendors." },
    ],
    related: ["create-online-store-nigeria", "free-website-builder-nigeria", "website-for-fashion-business"],
    cta: "Create your food page",
  },
  {
    slug: "photography-portfolio-website", audience: "portfolio",
    title: "Online Portfolio Website for Photographers | My Corner",
    description: "Show your best shoots in a photography portfolio with image-first templates, project pages, video embeds and an enquiry form. Free to start.",
    short: "Portfolio for photographers", h1: "An online portfolio for photographers",
    lead: "Let your photographs do the talking. Build a portfolio with image-first templates, group your shoots into projects and give clients an easy way to enquire.",
    problemTitle: "Why chat apps and feeds undersell your photography",
    problems: [
      "Photos sent through messaging apps are often compressed and arrive without context, so clients never see your work at its best.",
      "A social feed mixes behind-the-scenes posts with your finest shots. A potential client has to dig to find your wedding or portrait work.",
      "Enquiries scatter across comments, direct messages and emails, and it is easy to lose one.",
    ],
    solutionTitle: "A portfolio that frames your work the way you would",
    solution: "A My Corner portfolio lets you group images into projects such as a wedding, a campaign or a portrait series, and show them in a template designed around photography. A clear enquiry form on the page sends potential clients to you in one place.",
    features: [
      { title: "Image-first templates", text: "Gallery is a free masonry wall where photos lead. Aperture is a premium, cinematic full-screen layout. Vows lays out weddings as album spreads with click-to-enlarge photos." },
      { title: "Projects with detail", text: "Give each shoot its own images, role, tags and description, so clients understand the work behind each set." },
      { title: "Video embeds", text: "Add YouTube or Vimeo videos on plans that include video embeds." },
      { title: "Links to work elsewhere", text: "Link to external galleries or Google Drive folders alongside your projects." },
      { title: "An enquiry form", text: "Visitors can send you an enquiry from your page, and plans with enquiry management let you review enquiries in your dashboard." },
      { title: "Your own domain on paid plans", text: "Connect a custom domain that you buy from a registrar, and remove My Corner branding on plans that include it." },
    ],
    previewsTitle: "Templates for photographers", previewsIntro: "Gallery is free. Aperture and Vows are premium, and you can preview them with your own photos before upgrading.",
    previews: [{ kind: "portfolio", id: "gallery" }, { kind: "portfolio", id: "aperture" }, { kind: "portfolio", id: "vows" }],
    steps: [
      { title: "Create a Portfolio page", text: "Choose Portfolio and enter Photographer as your profession." },
      { title: "Add your projects", text: "Upload images and describe each shoot as a project." },
      { title: "Try a template", text: "Preview Gallery, Aperture or Vows with your real photos." },
      { title: "Publish and share", text: "Add your link to your Instagram bio, email signature and quotes." },
    ],
    goodToKnow: [
      "The number of images you can upload depends on your plan. See the pricing page for the limits.",
      "My Corner is a portfolio, not a client proofing, download or print-sales platform.",
      "If you sell session packages and take booking requests, the Exposure business template is designed for photographers and creative studios. It belongs to the Business option and needs a paid plan.",
    ],
    faqs: [
      { q: "Which template is best for wedding photography?", a: "Vows lays weddings out as album spreads, and Aperture gives a cinematic full-screen feel. Both are premium. Gallery is a free alternative." },
      { q: "How many photos can I upload?", a: "The limit depends on your plan and is shown on the pricing page." },
      { q: "Can I include video?", a: "Yes, you can embed YouTube and Vimeo videos on plans that include video embeds." },
      { q: "How do clients contact me?", a: "Your portfolio has an enquiry form, and you can add contact details and social links to your profile." },
      { q: "Can I use my own domain name?", a: "Paid plans can connect a custom domain that you buy from a domain registrar." },
    ],
    related: ["portfolio-website-for-freelancers", "free-website-builder-nigeria", "website-for-fashion-business"],
    cta: "Create your photography portfolio",
  },
  {
    slug: "portfolio-website-for-freelancers", audience: "portfolio",
    title: "Portfolio Website for Creatives and Freelancers | My Corner",
    description: "Present your projects, roles and links in a portfolio built for designers, developers, writers and other freelancers. Start free and share one link.",
    short: "Portfolio for freelancers", h1: "A portfolio website for creatives and freelancers",
    lead: "Designers, developers, writers, illustrators, videographers and consultants: show your best projects, explain your role in each and give clients one link they can trust.",
    problemTitle: "Why a CV and a pile of links are not enough",
    problems: [
      "Clients judge quickly. A PDF or a list of scattered links asks them to do the work of finding your best project.",
      "Your best work is often spread across GitHub, Behance, Google Drive and social profiles, with nothing that ties it together.",
      "Case studies matter, but a bare gallery does not explain what you did, which tools you used or what the project achieved.",
    ],
    solutionTitle: "One page that tells the story of your work",
    solution: "A My Corner portfolio collects your projects with images, your role, tags and descriptions, and links out to the places your work already lives. Choose a template that fits your craft and share a single link with clients and employers.",
    features: [
      { title: "Projects with context", text: "Describe each project with images, your role and tags, so visitors see what you did and how." },
      { title: "Links that look right", text: "Add links to GitHub, Behance, Dribbble, Google Drive, YouTube, Vimeo or any website, each labelled by the site it points to." },
      { title: "Templates by craft", text: "Folio is a free poster-style layout for designers and creatives. Brief is a free, calm layout that puts credibility first. Index is a premium, type-driven project index for developers and UI designers." },
      { title: "An enquiry form", text: "Visitors can contact you from the page, so a new client does not need to hunt for your email." },
      { title: "Video embeds", text: "Embed YouTube or Vimeo on plans that include video embeds, useful for motion work, demos and showreels." },
      { title: "Switch templates freely", text: "Your projects stay the same when you change template. Preview any template with your own content, or with sample content, before you choose." },
    ],
    previewsTitle: "Templates for freelancers and creatives", previewsIntro: "Folio and Brief are free. Index needs a paid plan, but you can preview it on your own projects.",
    previews: [{ kind: "portfolio", id: "folio" }, { kind: "portfolio", id: "brief" }, { kind: "portfolio", id: "index" }],
    steps: [
      { title: "Create a Portfolio page", text: "Choose Portfolio, then enter your name and profession, such as Designer or Programmer." },
      { title: "Add projects", text: "Write a short description, add images and link to the live work." },
      { title: "Pick a template", text: "Choose the layout that fits how you want to be seen." },
      { title: "Publish and share", text: "Add the link to your proposals, CV and social profiles." },
    ],
    goodToKnow: [
      "Limits on uploaded images and some features, such as video embeds and a custom domain, depend on your plan. See the pricing page.",
      "If you sell services with set prices rather than showing projects, the Business option has a services template called Trade. One account can hold both a Portfolio and a Business page.",
    ],
    faqs: [
      { q: "Which template is best for a developer?", a: "Index is a premium layout built for web developers and designers, with case studies and stack tags. Folio and Brief are free alternatives." },
      { q: "Can I link to GitHub or Behance?", a: "Yes. Project links to GitHub, Behance, Dribbble, Google Drive, YouTube, Vimeo and other websites are supported." },
      { q: "I am a writer. Is there a template for me?", a: "Yes. Brief suits writers and consultants, and Byline is a premium layout for writers, authors and journalists." },
      { q: "Can clients contact me through the portfolio?", a: "Yes. The page includes an enquiry form, and you can add your contact details and social links." },
      { q: "Is it free?", a: "You can start free with free templates. Paid plans add more templates, higher image limits and features like a custom domain." },
    ],
    related: ["photography-portfolio-website", "free-website-builder-nigeria", "website-for-fashion-business"],
    cta: "Create your portfolio",
  },
];

export const landingBySlug = (slug: string) => LANDING_PAGES.find((p) => p.slug === slug)!;
export const landingPath = (slug: string) => `/${slug}`;
