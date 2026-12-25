import { chromium } from "playwright-core";

const BASE = process.env.VERIFY_URL || "https://pivotskimmer.windseed.app";
const mode = process.argv[2] || "verify";
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const checks = [
  [200, "/"],
  [200, "/zh"],
  [200, "/ja"],
  [200, "/de"],
  [200, "/es"],
  [200, "/compare"],
  [200, "/compare/metabase-vs-preset"],
  [200, "/compare/hex-vs-deepnote"],
  [200, "/budget"],
  [200, "/budget/startup-5c-25v"],
  [200, "/guides"],
  [200, "/guides/cloud-bi-and-per-seat-pricing-2026"],
  [200, "/zh/guides/cloud-bi-and-per-seat-pricing-2026"],
  [200, "/guides/open-source-bi-and-visualization-audit-2026"],
  [200, "/tools/metabase"],
  [200, "/tools/preset"],
  [200, "/tools/hex"],
  [200, "/tools/superset-oss"],
  [200, "/pricing"],
  [200, "/export"],
  [200, "/submit"],
  [200, "/account"],
  [200, "/privacy"],
  [200, "/terms"],
  [200, "/refund"],
  [200, "/media-credits"],
  [200, "/api/health"],
  [200, "/api/discovery/items"],
  [200, "/robots.txt"],
  [200, "/llms.txt"],
  [404, "/this-route-does-not-exist-404-check"],
];

let pass = 0;
for (const [exp, p] of checks) {
  const res = await fetch(`${BASE}${p}`, { headers: { "User-Agent": UA }, redirect: "manual" });
  if (res.status !== exp) {
    console.error(`[FAIL] ${res.status} (expected ${exp}) ${p}`);
    process.exit(1);
  }
  pass++;
  console.log(`[PASS] ${exp} ${p}`);
}

if (mode === "verify") {
  console.log(`VERIFY RESULT: ${pass}/${checks.length} PASS`);
  console.log("ALL VERIFY CHECKS PASSED");
  process.exit(0);
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, userAgent: UA });
const page = await ctx.newPage();
await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 30000 });
const h1 = await page.locator("h1").textContent();
if (!h1 || h1.length < 10) throw new Error("Missing H1");
const rows = await page.locator("table tbody tr").count();
if (rows < 20) throw new Error(`Too few default table rows: ${rows}`);
await page.getByRole("button", { name: "Cards" }).click();
const cards = await page.locator(".ps-card").count();
if (cards < 20) throw new Error(`Too few cards: ${cards}`);
const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: UA });
const mPage = await mCtx.newPage();
await mPage.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 30000 });
const overflow = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
if (overflow) throw new Error("Horizontal overflow on 390px");
await browser.close();

const sampleRes = await fetch(`${BASE}/api/export/workbook?mode=sample&creators=5&viewers=25&embeds=5&cycle=annual`);
if (sampleRes.status !== 200) throw new Error(`Sample download failed: ${sampleRes.status}`);
const proRes = await fetch(`${BASE}/api/export/workbook?mode=pro`);
if (proRes.status !== 401) throw new Error(`Pro gate failed: ${proRes.status}`);

console.log("[PASS] SM-08 integration checks (desktop table + cards + 390px + workbook + auth gate)");
