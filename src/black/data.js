/**
 * HILORA BLACK (client side, J15) sample data.
 * "Today" is Wed 2 Dec 2026, 4:30pm: the CFO brief was paid Mon 30 Nov, so it is Day 3 of 7,
 * its shortlist is due Wed 9 Dec, and the Ghana quote is valid until Fri 4 Dec.
 * The signed-in client is Kemi Adeyinka, Okafor Logistics (as in Figma).
 */
export const TODAY = new Date(2026, 11, 2, 16, 30);
export const CLIENT = { name: "Kemi Adeyinka", initials: "KA", company: "Okafor Logistics" };

export const LEADS = {
  DE: { initials: "DE", name: "Damilola Ekwueme", first: "Damilola", title: "Search lead", photo: "/assets/black/f1/lead-damilola.jpg" },
  AO: { initials: "AO", name: "Abena Osei", first: "Abena", title: "Search lead" },
};

/**
 * step: which of the five stages is current (0 Brief, 1 Quote, 2 Payment, 3 Search, 4 Shortlist);
 * 5 = every stage done (closed). card.* is what the list shows.
 */
export const STEPS = ["Brief", "Quote", "Payment", "Search", "Shortlist"];

export const BRIEFS = [
  {
    id: "BLK-2611-011", title: "Country Manager, Ghana", level: "Standard", location: "Accra",
    step: 1, needs: true, lead: "AO",
    card: {
      meta: ["BLK-2611-011", "Standard search", "Accra"],
      side: "US$9,800 quote",
      note: "Abena sent a fixed quote. It’s valid until Friday 4 December.",
      primary: { label: "Review quote", href: "/black/quote.html?id=BLK-2611-011" },
      decline: { href: "/black/quote.html?id=BLK-2611-011&decline" },
    },
  },
  {
    id: "BLK-2610-019", title: "Head of Procurement", level: "Discreet", location: "Lagos",
    step: 4, needs: true, lead: "DE",
    card: {
      meta: ["BLK-2610-019", "Discreet search", "Delivered Thu 22 Oct"],
      side: "4 candidates",
      note: "2 candidates are waiting for your review. 2 interviews booked.",
      primary: { label: "Review shortlist", href: "/black/shortlist.html?id=BLK-2610-019" },
    },
  },
  {
    id: "BLK-2611-007", title: "Chief Financial Officer", level: "Discreet", location: "Apapa, Lagos",
    step: 3, lead: "DE",
    card: {
      meta: ["BLK-2611-007", "Discreet search", "Paid Mon 30 Nov"],
      side: "Day 3 of 7",
      note: "11 candidates approached, 4 interested. Shortlist due Wednesday 9 December.",
      primary: { label: "View brief", href: "/black/brief.html?id=BLK-2611-007", ghost: true },
    },
  },
  {
    id: "BLK-2608-004", title: "Chief People Officer", level: "Standard", location: "Lagos",
    step: 5, closed: true, lead: "DE",
    card: {
      meta: ["BLK-2608-004", "Standard search", "Closed Thu 1 Oct"],
      side: "Hired",
      note: "You hired Toyin Alade from a shortlist of 5.",
      primary: { label: "View brief", href: "/black/brief.html?id=BLK-2608-004", ghost: true },
    },
  },
];

/** The draft Figma shows on J15-05b. Last edited Mon 30 Nov (Figma says Mon 7 Dec, which is after "today"). */
export const SAMPLE_DRAFT = {
  title: "Head of Treasury",
  edited: "2026-11-30",
  fields: { title: "Head of Treasury" },
};

/** What Figma's J15-01 form shows filled in (used only by the ?fill preview flag). */
export const SAMPLE_FORM = {
  title: "Chief Financial Officer",
  seniority: "C-suite",
  reportsTo: "Group Managing Director",
  location: "Apapa, Lagos",
  salary: "₦120m to ₦160m plus bonus",
  deadline: "2027-03-01",
  bring: "Group CFO experience in logistics or manufacturing, ideally with a listed company. Has led a debt refinancing. ICAN or ACCA.",
  confidentiality: "discreet",
  replacement: "yes",
  jd: { name: "cfo-job-description-2026.pdf", size: "240 KB", sample: true },
};

export const SENIORITY = ["C-suite", "Executive director", "Managing director", "Director", "Head of function"];
export const CONFIDENTIALITY = [
  { id: "standard", label: "Standard", hint: "Company named to candidates once they show interest" },
  { id: "discreet", label: "Discreet", hint: "Company described by sector and size until the shortlist" },
  { id: "strict", label: "Strictly confidential", hint: "NDA required before any detail is shared" },
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const fmtLong = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const fmtDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
export const fmtBy = (iso) => { const d = fmtDate(iso); return `By ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
export const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* ---------- quotes and payment (F2) ---------- */
export const RATE = 1450; // ₦ per US$1, "today's rate"
export const CREDIT_NGN = 2900000; // account credit (US$2,000) on Figma J15-04f

export const QUOTES = {
  "BLK-2611-011": {
    ref: "BLK-2611-011-Q1", id: "BLK-2611-011", title: "Country Manager, Ghana", location: "Accra",
    salary: "US$120k to US$150k", conf: "Standard", cur: "USD", fee: 9800, vat: 0, validUntil: "2026-12-04", lead: "AO",
  },
  "BLK-2611-007": {
    ref: "BLK-2611-007-Q1", id: "BLK-2611-007", title: "Chief Financial Officer", location: "Apapa, Lagos",
    salary: "₦120m to ₦160m", conf: "Discreet", cur: "NGN", fee: 14500000, vat: 0.075, validUntil: "2026-12-04", lead: "DE",
  },
};

const nf = new Intl.NumberFormat("en-NG");
const nf2 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const ngn = (n) => `₦${nf.format(Math.round(n))}`;
export const usd = (n) => `US$${nf2.format(n)}`;
export const usd0 = (n) => `US$${nf.format(Math.round(n))}`;

/** Amounts of a quote in a currency: { fee, vat, total } in that currency's units. */
export function amounts(q, cur) {
  const feeN = q.cur === "NGN" ? q.fee : q.fee * RATE;
  const feeX = cur === "NGN" ? feeN : feeN / RATE;
  const vatX = feeX * q.vat;
  return { fee: feeX, vat: vatX, total: feeX + vatX };
}
export const money = (n, cur) => (cur === "NGN" ? ngn(n) : usd0(n));
export const money2 = (n, cur) => (cur === "NGN" ? ngn(n) : usd(n));

/** What is due in the quote's own currency, with or without the account credit. */
export function due(q, useCredit) {
  const a = amounts(q, q.cur);
  const credit = useCredit ? (q.cur === "NGN" ? CREDIT_NGN : CREDIT_NGN / RATE) : 0;
  return { ...a, credit, due: a.total - credit };
}

export const expiredOn = (q, today) => fmtDate(q.validUntil) < new Date(today.getFullYear(), today.getMonth(), today.getDate());
