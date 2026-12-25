import { type SiteLocale } from "../lib/i18n-prefix-seo";
import type { Messages } from "../lib/i18n/en";
import { DirectoryView } from "./directory";
import { MissingPage } from "./missing";
import { Shell } from "./shell";
import {
  AccountView,
  BudgetDetailView,
  BudgetListView,
  CompareDetailView,
  CompareListView,
  ExportView,
  GuideDetailView,
  GuidesListView,
  PricingView,
  StaticLegalView,
  SubmitView,
  ToolDetailView,
} from "./subpages";

export function RoutePage(props: { barePath: string; locale: SiteLocale; m: Messages }) {
  const { barePath, locale, m } = props;
  const norm = barePath.length > 1 ? barePath.replace(/\/+$/, "") : "/";

  if (norm === "/") return <Shell locale={locale} m={m} activeNav="dir"><DirectoryView locale={locale} m={m} /></Shell>;
  if (norm === "/compare") return <Shell locale={locale} m={m} activeNav="compare"><CompareListView locale={locale} m={m} /></Shell>;
  if (norm.startsWith("/compare/")) return <Shell locale={locale} m={m} activeNav="compare"><CompareDetailView slug={norm.slice(9)} locale={locale} m={m} /></Shell>;
  if (norm === "/budget") return <Shell locale={locale} m={m} activeNav="budget"><BudgetListView locale={locale} m={m} /></Shell>;
  if (norm.startsWith("/budget/")) return <Shell locale={locale} m={m} activeNav="budget"><BudgetDetailView slug={norm.slice(8)} locale={locale} m={m} /></Shell>;
  if (norm === "/guides") return <Shell locale={locale} m={m} activeNav="guides"><GuidesListView locale={locale} m={m} /></Shell>;
  if (norm.startsWith("/guides/")) return <Shell locale={locale} m={m} activeNav="guides"><GuideDetailView slug={norm.slice(8)} locale={locale} m={m} /></Shell>;
  if (norm.startsWith("/tools/")) return <Shell locale={locale} m={m} activeNav="dir"><ToolDetailView slug={norm.slice(7)} locale={locale} m={m} /></Shell>;
  if (norm === "/pricing") return <Shell locale={locale} m={m} activeNav="pricing"><PricingView locale={locale} m={m} /></Shell>;
  if (norm === "/export") return <Shell locale={locale} m={m} activeNav="pricing"><ExportView locale={locale} m={m} /></Shell>;
  if (norm === "/submit") return <Shell locale={locale} m={m} activeNav="submit"><SubmitView locale={locale} m={m} /></Shell>;
  if (norm === "/account") return <Shell locale={locale} m={m} activeNav="account"><AccountView locale={locale} m={m} /></Shell>;
  if (norm === "/privacy") return <Shell locale={locale} m={m} activeNav="dir"><StaticLegalView kind="privacy" locale={locale} m={m} /></Shell>;
  if (norm === "/terms") return <Shell locale={locale} m={m} activeNav="dir"><StaticLegalView kind="terms" locale={locale} m={m} /></Shell>;
  if (norm === "/refund") return <Shell locale={locale} m={m} activeNav="dir"><StaticLegalView kind="refund" locale={locale} m={m} /></Shell>;
  if (norm === "/media-credits") return <Shell locale={locale} m={m} activeNav="dir"><StaticLegalView kind="credits" locale={locale} m={m} /></Shell>;
  return <Shell locale={locale} m={m} activeNav="dir"><MissingPage /></Shell>;
}
