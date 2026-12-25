import type { CategoryId, PricingModel, RateCard } from "./catalog";
import type { Messages } from "./i18n/en";

export function categoryLabel(cat: CategoryId, m: Messages): string {
  if (cat === "bi-dashboards") return m.catBi;
  if (cat === "embedded-analytics") return m.catEmbedded;
  if (cat === "semantic-layer") return m.catSemantic;
  if (cat === "sql-notebooks") return m.catNotebooks;
  return m.catKpi;
}

export function modelLabel(model: PricingModel, m: Messages): string {
  if (model === "commercial") return m.modelCommercial;
  if (model === "freemium") return m.modelFreemium;
  if (model === "oss") return m.modelOss;
  return m.modelQuote;
}

export function unitLabel(unit: RateCard["unit"] | "oss" | "quote", m: Messages): string {
  if (unit === "per_creator") return m.unitPerCreator;
  if (unit === "per_user") return m.unitPerUser;
  if (unit === "base_plus_user") return m.unitBasePlusUser;
  if (unit === "base_plus_embed") return m.unitBasePlusEmbed;
  if (unit === "flat_tier") return m.unitFlatTier;
  if (unit === "oss") return m.modelOss;
  return m.unitQuote;
}
