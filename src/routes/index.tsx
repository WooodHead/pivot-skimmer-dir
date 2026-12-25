import { createFileRoute } from "@tanstack/react-router";
import { RoutePage } from "../components/pages";
import { PROD_ORIGIN } from "../lib/constants";
import { loadMessages } from "../lib/i18n";
import { buildMultilingualSeoHead } from "../lib/i18n-prefix-seo";

export const Route = createFileRoute("/")({
  loader: async () => {
    const m = await loadMessages("en");
    return { m };
  },
  head: ({ loaderData }) => {
    const m = loaderData?.m;
    const seo = buildMultilingualSeoHead({
      origin: PROD_ORIGIN,
      pathname: "/",
      locale: "en",
      title: m?.metaTitle || "PivotSkimmer",
      description: m?.metaDesc || "",
    });
    const meta = seo.meta
      .filter((entry) => entry.property !== "og:image" && entry.name !== "twitter:image")
      .map((entry) => (entry.name === "twitter:card" ? { ...entry, content: "summary" } : entry));
    return { meta, links: seo.links };
  },
  component: () => {
    const { m } = Route.useLoaderData();
    return <RoutePage barePath="/" locale="en" m={m} />;
  },
});
