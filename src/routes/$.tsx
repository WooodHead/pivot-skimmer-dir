import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "../components/pages";
import { BUDGET_SCENARIOS, COMPARE_PAIRS } from "../data/collections";
import { bySlug } from "../lib/catalog";
import { PROD_ORIGIN } from "../lib/constants";
import { loadGuideDoc, type GuideDoc } from "../lib/guides";
import { loadMessages } from "../lib/i18n";
import { BILINGUAL_ONLY_LOCALES, buildMultilingualSeoHead, extractLocaleFromPathname, stripLocalePrefix, type SiteLocale } from "../lib/i18n-prefix-seo";

export const Route = createFileRoute("/$")({
  loader: async ({ params }) => {
    const raw = `/${params._splat || ""}`;
    const locale = extractLocaleFromPathname(raw);
    const barePath = stripLocalePrefix(raw);
    const m = await loadMessages(locale);
    let guideDoc: GuideDoc | null = null;
    if (barePath.startsWith("/guides/")) {
      guideDoc = await loadGuideDoc(barePath.slice("/guides/".length), locale);
    }
    return { locale, barePath, m, guideDoc };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { locale, barePath, m, guideDoc } = loaderData;
    let title = m.metaTitle;
    let description = m.metaDesc;
    let enabledLocales: readonly SiteLocale[] | undefined;
    if (barePath.startsWith("/tools/")) {
      const t = bySlug.get(barePath.slice("/tools/".length));
      if (t) { title = `${t.name} Pricing & License | PivotSkimmer`; description = t.desc; }
    } else if (barePath === "/compare") title = `${m.navCompare} | PivotSkimmer`;
    else if (barePath.startsWith("/compare/")) {
      const pair = COMPARE_PAIRS.find((p) => `/compare/${p.slug}` === barePath);
      if (pair) title = `${pair.title} | PivotSkimmer`;
    } else if (barePath === "/budget") title = `${m.navBudget} | PivotSkimmer`;
    else if (barePath.startsWith("/budget/")) {
      const sc = BUDGET_SCENARIOS.find((s) => `/budget/${s.slug}` === barePath);
      if (sc) title = `${sc.title} | PivotSkimmer`;
    } else if (barePath === "/guides") {
      title = `${m.navGuides} | PivotSkimmer`;
      enabledLocales = BILINGUAL_ONLY_LOCALES;
    } else if (barePath.startsWith("/guides/")) {
      title = guideDoc ? `${guideDoc.title} | PivotSkimmer` : `${m.navGuides} | PivotSkimmer`;
      description = guideDoc?.subtitle || m.metaDesc;
      enabledLocales = BILINGUAL_ONLY_LOCALES;
    } else if (barePath === "/pricing") title = `${m.navPricing} | PivotSkimmer`;
    else if (barePath === "/export") title = `${m.exportTitle} | PivotSkimmer`;
    else if (barePath === "/submit") title = `${m.navSubmit} | PivotSkimmer`;
    else if (barePath === "/account") title = `${m.navAccount} | PivotSkimmer`;
    else if (barePath === "/privacy") title = `${m.footerPrivacy} | PivotSkimmer`;
    else if (barePath === "/terms") title = `${m.footerTerms} | PivotSkimmer`;
    else if (barePath === "/refund") title = `${m.footerRefund} | PivotSkimmer`;
    else if (barePath === "/media-credits") title = `${m.creditsTitle} | PivotSkimmer`;
    const seo = buildMultilingualSeoHead({
      origin: PROD_ORIGIN,
      pathname: barePath,
      locale,
      title,
      description,
      enabledLocales,
    });
    const meta = seo.meta
      .filter((entry) => entry.property !== "og:image" && entry.name !== "twitter:image")
      .map((entry) => (entry.name === "twitter:card" ? { ...entry, content: "summary" } : entry));
    return { meta, links: seo.links };
  },
  component: () => {
    const { locale, barePath, m } = Route.useLoaderData();
    return <RoutePage barePath={barePath} locale={locale} m={m} />;
  },
});
