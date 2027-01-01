// Invented sample records for the mockups. Every figure on both screens comes from these deals.
const TODAY = "2027-01-14";
const STAGES = [
  { name: "New", color: "#06D6A0", ink: "#073B4C", usual: 5 },
  { name: "Qualified", color: "#FFC145", ink: "#073B4C", usual: 20 },
  { name: "Proposal", color: "#F78C6B", ink: "#073B4C", usual: 40 },
  { name: "Negotiation", color: "#0F789B", ink: "#FFFFFF", usual: 70 },
  { name: "Won", color: "#073B4C", ink: "#FFFFFF", usual: 100 },
  { name: "Lost", color: "#CDD8DB", ink: "#073B4C", usual: 0 },
];
// name, organization, value, close date, then the probability set by hand or the last stage before Lost
const ROWS = {
  New: [
    ["Phone system upgrade", "Copper Kettle Cafes", 12500, "2027-03-12"],
    ["Laptop rollout", "Larkspur School", 24000, "2027-04-02"],
    ["Backup service", "Amber Valley Farm", 5200, "2027-02-26"],
    ["Website rebuild", "Lantern Theatre", 18000, "2027-03-30"],
    ["Security review", "Maple Street Pharmacy", 6900, "2027-03-05"],
    ["Booking system setup", "Thistle & Rye Hotel", 9600, "2027-03-19"],
    ["Staff training", "Brightwater Pools", 8400, "2027-02-19"],
  ],
  Qualified: [
    ["Office network refresh", "Stonebridge Estates", 31500, "2027-03-10"],
    ["Backup service", "Hollis Print Works", 7500, "2027-01-06"],
    ["Annual support contract", "Juniper Veterinary", 16800, "2027-02-24"],
    ["Warehouse wireless", "Meridian Freight", 22000, "2027-03-24"],
    ["Stock tracking setup", "Redwood Cycles", 13200, "2027-03-03"],
    ["Phone system upgrade", "Willow Lane Clinic", 11400, "2027-02-12"],
  ],
  Proposal: [
    ["Order system link", "Fenwick Textiles", 23400, "2027-02-25"],
    ["Fleet tablets", "Kestrel Logistics", 42000, "2027-02-18"],
    ["Clinic move", "Harbor Dental", 19500, "2027-01-08"],
    ["Annual support contract", "Marlow & Finch Law", 27800, "2027-01-29"],
    ["Site office setup", "Granite Peak Surveying", 14600, "2027-02-09"],
    ["Security review", "Bluebird Travel", 9900, "2027-02-04"],
  ],
  Negotiation: [
    ["Support contract renewal", "Saffron Kitchen Co", 18700, "2027-01-22", 90],
    ["Three-site network", "Pinecrest Builders", 52000, "2027-02-05"],
    ["Server replacement", "Cobalt Engineering", 36000, "2027-01-11", 80],
    ["Shop tills and network", "Oakhill Garden Center", 21300, "2027-01-27"],
    ["Workshop wireless", "Tidewater Marine", 15800, "2027-02-02"],
  ],
  Won: [
    ["Phone system upgrade", "Fenwick Textiles", 19500, "2027-01-12"],
    ["Security review", "Stonebridge Estates", 9100, "2027-01-06"],
    ["Guest wireless", "Thistle & Rye Hotel", 26700, "2026-12-17"],
    ["Laptop rollout", "Bluebird Travel", 14600, "2026-12-03"],
    ["Laptop rollout", "Cobalt Engineering", 29500, "2026-11-20"],
    ["Annual support contract", "Copper Kettle Cafes", 18000, "2026-11-05"],
    ["Yard network", "Tidewater Marine", 34200, "2026-10-14"],
    ["Phone system upgrade", "Meridian Freight", 24300, "2026-09-25"],
    ["Annual support contract", "Saffron Kitchen Co", 14400, "2026-09-09"],
    ["Server replacement", "Hollis Print Works", 19600, "2026-08-19"],
    ["Security review", "Willow Lane Clinic", 12900, "2026-07-22"],
    ["Document system", "Marlow & Finch Law", 17600, "2026-06-24"],
    ["Website rebuild", "Oakhill Garden Center", 8800, "2026-06-10"],
    ["Laptop rollout", "Juniper Veterinary", 11200, "2026-05-27"],
    ["Site office setup", "Pinecrest Builders", 19800, "2026-05-08"],
    ["Route planning setup", "Kestrel Logistics", 18500, "2026-04-15"],
    ["Office network refresh", "Harbor Dental", 22800, "2026-03-24"],
    ["Website rebuild", "Northside Bakery", 14200, "2026-02-17"],
  ],
  Lost: [
    ["Annual support contract", "Granite Peak Surveying", 12000, "2026-12-10", "Negotiation"],
    ["Phone system upgrade", "Lantern Theatre", 17500, "2026-11-18", "Proposal"],
    ["Backup service", "Larkspur School", 15400, "2026-10-21", "Qualified"],
    ["Security review", "Amber Valley Farm", 8900, "2026-09-16", "Proposal"],
    ["Website rebuild", "Brightwater Pools", 6500, "2026-08-12", "New"],
    ["Office network refresh", "Maple Street Pharmacy", 28000, "2026-07-15", "Negotiation"],
    ["Laptop rollout", "Redwood Cycles", 21000, "2026-06-17", "Proposal"],
    ["Staff training", "Northside Bakery", 9800, "2026-05-20", "Qualified"],
  ],
};
// description, contact or deal, its organization, follow-up date
const FOLLOW_UPS = [
  ["Send the revised clinic move quote", "Clinic move", "Harbor Dental", "2027-01-08"],
  ["Call about the server delivery date", "Server replacement", "Cobalt Engineering", "2027-01-11"],
  ["Ask whether the backup quote is approved", "Backup service", "Hollis Print Works", "2027-01-12"],
  ["Email the references", "Jonah Reyes", "Larkspur School", "2027-01-13"],
  ["Call to agree the renewal price", "Support contract renewal", "Saffron Kitchen Co", "2027-01-14"],
  ["Confirm the time of the site visit", "Three-site network", "Pinecrest Builders", "2027-01-14"],
  ["Send the contract to Priya Shah", "Annual support contract", "Marlow & Finch Law", "2027-01-15"],
  ["Check the till count", "Shop tills and network", "Oakhill Garden Center", "2027-01-18"],
  ["Call about the tablet trial", "Fleet tablets", "Kestrel Logistics", "2027-01-20"],
  ["Share two training dates", "Staff training", "Brightwater Pools", "2027-01-26"],
  ["Ask about the budget decision", "Mei Tanaka", "Stonebridge Estates", "2027-02-02"],
];
// type, text, contact or deal, its organization, date, time
const ACTIVITY = [
  ["Call", "Talked through the renewal terms", "Support contract renewal", "Saffron Kitchen Co", "2027-01-14", "9:40 AM"],
  ["Email", "Sent the updated floor plan", "Three-site network", "Pinecrest Builders", "2027-01-14", "8:55 AM"],
  ["Stage", "Moved from Qualified to Proposal", "Order system link", "Fenwick Textiles", "2027-01-13", "4:20 PM"],
  ["Note", "Budget is signed off for February", "Annual support contract", "Marlow & Finch Law", "2027-01-13", "11:05 AM"],
  ["Stage", "Moved from Negotiation to Won", "Phone system upgrade", "Fenwick Textiles", "2027-01-12", "3:30 PM"],
  ["Call", "Agreed the final price", "Phone system upgrade", "Fenwick Textiles", "2027-01-12", "10:15 AM"],
  ["Email", "Asked for the delivery address", "Server replacement", "Cobalt Engineering", "2027-01-11", "2:00 PM"],
  ["Stage", "Moved from New to Qualified", "Warehouse wireless", "Meridian Freight", "2027-01-08", "1:45 PM"],
  ["Note", "Prefers calls before 10 AM", "Jonah Reyes", "Larkspur School", "2027-01-07", "9:30 AM"],
  ["Stage", "Moved from Negotiation to Won", "Security review", "Stonebridge Estates", "2027-01-06", "4:50 PM"],
];

const DEALS = Object.entries(ROWS).flatMap(([stage, rows]) => rows.map(([name, org, value, close, extra]) => ({
  name, org, value, close, stage,
  probability: typeof extra === "number" ? extra : STAGES.find(s => s.name === stage).usual,
  lostFrom: stage === "Lost" ? extra : null,
  late: !["Won", "Lost"].includes(stage) && close < TODAY,
})));

const sum = (deals, f = d => d.value) => deals.reduce((t, d) => t + f(d), 0);
const inStage = name => DEALS.filter(d => d.stage === name);
const expected = deals => Math.round(sum(deals, d => d.value * d.probability) / 100);
const OPEN = DEALS.filter(d => !["Won", "Lost"].includes(d.stage));
const money = n => "$" + n.toLocaleString("en-US");
const moneyK = n => "$" + Math.round(n / 1000) + "K";
const day = iso => new Date(iso + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const order = STAGES.slice(0, 5).map(s => s.name);
const FUNNEL = STAGES.slice(0, 5).map((s, i) => ({
  ...s,
  value: sum(DEALS.filter(d => order.indexOf(d.lostFrom ?? d.stage) >= i)),
  open: i < 4 ? sum(inStage(s.name)) : 0,
  lost: sum(DEALS.filter(d => d.lostFrom === s.name)),
}));
const MONTHS = Array.from({ length: 12 }, (_, i) => {
  const key = new Date(Date.UTC(2026, 1 + i, 1)).toISOString().slice(0, 7);
  const won = inStage("Won").filter(d => d.close.startsWith(key));
  return { key, label: new Date(key + "-15T12:00").toLocaleDateString("en-US", { month: "short" }), count: won.length, value: sum(won) };
});
const [LAST, NOW] = MONTHS.slice(-2);

const PATHS = {
  Dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  Organizations: '<path d="M10 12h4M10 8h4M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>',
  Contacts: '<path d="M14 22v-1a3 3 0 0 0-3-3H5a3 3 0 0 0-3 3v1"/><path d="M22 16v-1a3 3 0 0 0-3-3h-4"/><circle cx="16" cy="5" r="3"/><circle cx="8" cy="11" r="3"/>',
  Deals: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3M3 4h8"/>',
  Pipeline: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 7v7M12 7v4M16 7v9"/>',
  Call: '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
  Email: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
  Note: '<path d="M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z"/><path d="M15 3v5a1 1 0 0 0 1 1h5"/>',
  Stage: '<path d="m16 3 4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16"/>',
  Add: '<path d="M5 12h14M12 5v14"/>',
  Done: '<path d="M20 6 9 17l-5-5"/>',
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`;
const esc = s => s.replace(/&/g, "&amp;");
const $ = selector => document.querySelector(selector);

// Draws into an element at its real size, so chart text never shrinks, and draws again when the size changes.
// A height of 0 means the height of the element.
function draw(selector, height, paint) {
  const el = $(selector);
  new ResizeObserver(() => {
    const w = el.clientWidth, h = height || el.clientHeight;
    if (w && h) el.innerHTML = `<svg width="${w}" height="${h}" role="img" aria-label="${el.dataset.label}">${paint(w, h)}</svg>`;
  }).observe(el);
}

// In a narrow chart, a month shows its first letter.
const month = (m, step) => step < 25 ? m.label[0] : m.label;

// Line of revenue won. The values stand under the months, so nobody needs the mouse to read one.
// In a narrow chart, every second value stands one row lower.
function line(w, h) {
  const step = w / 12, drop = step < 32 ? 15 : 0, top = 12, bottom = 46 + drop, max = Math.max(...MONTHS.map(m => m.value)), base = h - bottom;
  const pts = MONTHS.map((m, i) => [step * (i + .5), base - (base - top) * m.value / max]);
  const path = p => p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return `<path d="${path(pts)}L${pts[11][0]} ${base}L${pts[0][0]} ${base}Z" fill="#073B4C" opacity=".07"/>
    <path d="${path(pts.slice(0, 11))}" fill="none" stroke="#073B4C" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${path(pts.slice(10))}" fill="none" stroke="#073B4C" stroke-width="2.5" stroke-dasharray="2 6" stroke-linecap="round"/>
    ${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" fill="${i === 11 ? "#fff" : "#073B4C"}" stroke="${i === 11 ? "#073B4C" : "#fff"}" stroke-width="2"/>`).join("")}
    ${MONTHS.map((m, i) => `<text x="${pts[i][0]}" y="${base + 22}" text-anchor="middle" class="quiet">${month(m, step)}</text>
      <text x="${pts[i][0]}" y="${base + 41 + (i % 2) * drop}" text-anchor="middle" class="mono">${moneyK(m.value)}</text>`).join("")}`;
}

// Shows the dashboard or the pipeline. The other links do nothing in a mockup.
function start() {
  const show = () => {
    const board = location.hash === "#pipeline";
    $("#dashboard").hidden = board;
    $("#pipeline").hidden = !board;
    document.querySelectorAll("nav a").forEach(a =>
      a.dataset.to === (board ? "Pipeline" : "Dashboard") ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  };
  addEventListener("hashchange", show);
  show();
}
const navLinks = withIcon => ["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"].map(n =>
  `<a data-to="${n}" href="${n === "Pipeline" ? "#pipeline" : "#dashboard"}">${withIcon ? icon(n) : ""}<span>${n}</span></a>`).join("");
const groups = [
  ["Overdue", FOLLOW_UPS.filter(f => f[3] < TODAY)],
  ["Today", FOLLOW_UPS.filter(f => f[3] === TODAY)],
  ["Upcoming", FOLLOW_UPS.filter(f => f[3] > TODAY)],
];
const tick = text => `<button class="tick" aria-label="Mark done: ${esc(text)}">${icon("Done")}</button>`;
