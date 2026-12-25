import rawCatalog from "../data/catalog.json";

export type CategoryId =
  | "bi-dashboards"
  | "embedded-analytics"
  | "semantic-layer"
  | "sql-notebooks"
  | "kpi-reporting";

export type PricingModel = "commercial" | "freemium" | "oss" | "quote";
export type BillingCycle = "annual" | "monthly";

export interface RateBand {
  upTo: number;
  annualMonthly: number;
  monthlyRate: number;
}

export interface RateCard {
  unit: "per_creator" | "per_user" | "base_plus_user" | "base_plus_embed" | "flat_tier";
  planName: string;
  annualMonthly: number;
  monthlyRate: number;
  includedOrFree?: number;
  extraAnnual?: number;
  extraMonthly?: number;
  freeTier?: boolean;
  bands?: RateBand[];
  note: string;
  sourceUrl: string;
  verifiedDate: string;
}

export interface OssInfo {
  repo: string;
  license: string;
  stars: number;
  pushedAt: string;
}

export interface BiTool {
  slug: string;
  name: string;
  cat: CategoryId;
  model: PricingModel;
  desc: string;
  url: string;
  pricingUrl: string;
  rate: RateCard | null;
  oss?: OssInfo | null;
}

export interface EstimateInputs {
  creators: number;
  viewers: number;
  embeds: number;
  cycle: BillingCycle;
}

export const CATEGORIES: CategoryId[] = [
  "bi-dashboards",
  "embedded-analytics",
  "semantic-layer",
  "sql-notebooks",
  "kpi-reporting",
];

const catalogData = rawCatalog as { verifiedDate: string; items: BiTool[] };
export const CATALOG_VERIFIED_DATE = catalogData.verifiedDate;
export const items: BiTool[] = catalogData.items;
export const pricedItems: BiTool[] = items.filter((it) => it.rate !== null || it.model === "oss");
export const bySlug = new Map<string, BiTool>(items.map((it) => [it.slug, it]));

export function estimateMonthly(item: BiTool, input: EstimateInputs): number | null {
  if (item.model === "oss") return 0;
  const r = item.rate;
  if (!r) return null;
  const baseOrUnit = input.cycle === "annual" ? r.annualMonthly : r.monthlyRate;
  const extraRate = input.cycle === "annual" ? (r.extraAnnual ?? 0) : (r.extraMonthly ?? 0);
  const totalUsers = input.creators + input.viewers;
  const freeOrIncl = r.includedOrFree ?? 0;

  if (r.unit === "per_creator") {
    if (freeOrIncl > 0 && input.creators <= freeOrIncl) return 0;
    return Math.round(input.creators * baseOrUnit * 100) / 100;
  }
  if (r.unit === "per_user") {
    if (freeOrIncl > 0 && totalUsers <= freeOrIncl) return 0;
    return Math.round(totalUsers * baseOrUnit * 100) / 100;
  }
  if (r.unit === "base_plus_user") {
    const extra = Math.max(0, totalUsers - freeOrIncl);
    return Math.round((baseOrUnit + extra * extraRate) * 100) / 100;
  }
  if (r.unit === "base_plus_embed") {
    const extra = Math.max(0, input.embeds - freeOrIncl);
    return Math.round((baseOrUnit + extra * extraRate) * 100) / 100;
  }
  if (r.bands && r.bands.length > 0) {
    const band = r.bands.find((b) => totalUsers <= b.upTo) || r.bands[r.bands.length - 1];
    return input.cycle === "annual" ? band.annualMonthly : band.monthlyRate;
  }
  return Math.round(baseOrUnit * 100) / 100;
}

export function formatMoney(n: number): string {
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: n % 1 === 0 ? 0 : 2 })}`;
}

export function middleRange(input: EstimateInputs): { low: number; high: number; sampleCount: number } {
  const vals = items
    .filter((it) => it.rate !== null && it.model !== "oss")
    .map((it) => estimateMonthly(it, input))
    .filter((v): v is number => v !== null && v > 0)
    .sort((a, b) => a - b);
  if (vals.length < 4) return { low: 0, high: 0, sampleCount: vals.length };
  const lo = vals[Math.floor(vals.length * 0.2)];
  const hi = vals[Math.floor(vals.length * 0.8)];
  return { low: Math.round(lo), high: Math.round(hi), sampleCount: vals.length };
}

export function logoPath(slug: string): string {
  return `/media/items/logos/${slug}.png`;
}

export function previewPath(slug: string): string {
  return `/media/items/previews/${slug}.jpg`;
}
