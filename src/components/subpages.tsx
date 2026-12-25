import { useEffect, useState } from "react";
import { BUDGET_SCENARIOS, COMPARE_PAIRS, GUIDES } from "../data/collections";
import { bySlug, estimateMonthly, formatMoney, items, logoPath, middleRange, previewPath } from "../lib/catalog";
import { loadGuideDoc, type GuideDoc } from "../lib/guides";
import { localizePath, type SiteLocale } from "../lib/i18n-prefix-seo";
import { fmt } from "../lib/i18n";
import type { Messages } from "../lib/i18n/en";
import { categoryLabel, modelLabel, unitLabel } from "../lib/labels";
import { trackEvent } from "../lib/telemetry";
import { usePivotSkimmerAccount } from "./shell";

export function ToolDetailView(props: { slug: string; locale: SiteLocale; m: Messages }) {
  const { slug, locale, m } = props;
  const item = bySlug.get(slug);
  const href = (p: string) => localizePath(p, locale);
  if (!item) {
    return (
      <main className="ps-main"><div className="ps-panel"><h1>404</h1><a href={href("/")}>{m.backHome}</a></div></main>
    );
  }
  const input = { creators: 5, viewers: 25, embeds: 5, cycle: "annual" as const };
  const est = estimateMonthly(item, input);
  const related = items.filter((x) => x.cat === item.cat && x.slug !== item.slug).slice(0, 6);

  return (
    <main className="ps-main">
      <div style={{ marginBottom: 14 }}><a href={href("/")}>← {m.toolBack}</a></div>
      <div className="ps-panel" style={{ marginBottom: 22 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 18, alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <img src={logoPath(item.slug)} alt="" style={{ width: 48, height: 48, borderRadius: 9, border: "1px solid var(--ps-border)", background: "#fff", objectFit: "contain" }} />
            <div>
              <h1 style={{ fontSize: 30, color: "var(--ps-navy)" }}>{item.name}</h1>
              <div style={{ fontSize: 14, color: "var(--ps-ink-muted)" }}>{categoryLabel(item.cat, m)} · {modelLabel(item.model, m)}</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="ps-btn ps-btn-secondary">{m.toolVisitSite}</a>
            <a href={item.pricingUrl} target="_blank" rel="noopener noreferrer" className="ps-btn ps-btn-vermilion">{m.toolVisitPricing}</a>
          </div>
        </div>
        <div className="ps-two-col">
          <div>
            <img src={previewPath(item.slug)} alt={`${item.name} preview`} style={{ width: "100%", borderRadius: 8, border: "1px solid var(--ps-border)", aspectRatio: "16/9", objectFit: "cover" }} />
            <p style={{ marginTop: 14, color: "var(--ps-ink-muted)" }}>{item.desc}</p>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ps-ink-muted)" }}>
              {fmt(m.toolEstAtCurrent, { cre: 5, vie: 25, emb: 5, cycle: m.cycleAnnual })}
            </div>
            <div className="ps-mono" style={{ fontSize: 32, fontWeight: 600, color: "var(--ps-navy)", margin: "6px 0 12px" }}>
              {est === null ? m.modelQuote : est === 0 ? m.freeLabel : `${formatMoney(est)}${m.perMoSuffix}`}
            </div>
            {item.rate ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
                <div><strong>{m.colUnit}:</strong> {unitLabel(item.rate.unit, m)}</div>
                <div><strong>{m.cycleAnnual}:</strong> <span className="ps-mono">{formatMoney(item.rate.annualMonthly)}</span></div>
                <div><strong>{m.cycleMonthly}:</strong> <span className="ps-mono">{formatMoney(item.rate.monthlyRate)}</span></div>
                <div><strong>{m.toolPricingNote}:</strong> {item.rate.note}</div>
                <div><strong>{m.toolVerifiedDate}:</strong> {item.rate.verifiedDate}</div>
              </div>
            ) : item.oss ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
                <div><strong>{m.toolOssLicense}:</strong> {item.oss.license}</div>
                <div><strong>{m.toolOssStars}:</strong> <span className="ps-mono">{item.oss.stars.toLocaleString("en-US")}</span></div>
                <div><strong>{m.updatedLabel}:</strong> {item.oss.pushedAt}</div>
                <div><a href={item.url} target="_blank" rel="noopener noreferrer">{item.oss.repo} →</a></div>
              </div>
            ) : (
              <p style={{ color: "var(--ps-ink-muted)" }}>Vendor requires a custom quote. Confirm seat counts, warehouse compute, and embed tenant limits directly before signing.</p>
            )}
          </div>
        </div>
      </div>

      <section>
        <h2 style={{ fontSize: 20, color: "var(--ps-navy)", marginBottom: 12 }}>{m.toolRelated}</h2>
        <div className="ps-three-col">
          {related.map((r) => (
            <a key={r.slug} href={href(`/tools/${r.slug}`)} className="ps-oss-card" style={{ color: "inherit", textDecoration: "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <img src={logoPath(r.slug)} alt="" className="ps-logo" />
                <strong style={{ color: "var(--ps-navy)" }}>{r.name}</strong>
              </div>
              <span style={{ fontSize: 13, color: "var(--ps-ink-muted)" }}>{modelLabel(r.model, m)}</span>
            </a>
          ))}
        </div>
      </section>
      <aside className="ps-disclaimer"><strong>{m.disclaimerTitle}:</strong> {m.disclaimerBody}</aside>
    </main>
  );
}

export function CompareListView(props: { locale: SiteLocale; m: Messages }) {
  const { locale, m } = props;
  const href = (p: string) => localizePath(p, locale);
  return (
    <main className="ps-main">
      <section className="ps-head">
        <h1 className="ps-title">{m.compareTitle}</h1>
        <p className="ps-subtitle">{m.compareSub}</p>
      </section>
      <div className="ps-three-col">
        {COMPARE_PAIRS.map((p) => {
          const a = bySlug.get(p.a);
          const b = bySlug.get(p.b);
          return (
            <a key={p.slug} href={href(`/compare/${p.slug}`)} className="ps-oss-card" style={{ color: "inherit", textDecoration: "none" }}>
              <strong style={{ color: "var(--ps-navy)" }}>{a?.name || p.a} vs {b?.name || p.b}</strong>
              <span style={{ fontSize: 13, color: "var(--ps-ink-muted)" }}>{p.title}</span>
            </a>
          );
        })}
      </div>
    </main>
  );
}

export function CompareDetailView(props: { slug: string; locale: SiteLocale; m: Messages }) {
  const { slug, locale, m } = props;
  const href = (p: string) => localizePath(p, locale);
  const [slugA, slugB] = slug.split("-vs-");
  const a = bySlug.get(slugA || "");
  const b = bySlug.get(slugB || "");
  const input = { creators: 5, viewers: 25, embeds: 5, cycle: "annual" as const };
  if (!a || !b) return <CompareListView locale={locale} m={m} />;
  const ea = estimateMonthly(a, input);
  const eb = estimateMonthly(b, input);
  return (
    <main className="ps-main">
      <div style={{ marginBottom: 14 }}><a href={href("/compare")}>← {m.compareTitle}</a></div>
      <h1 className="ps-title" style={{ marginBottom: 18 }}>{a.name} vs {b.name}</h1>
      <div className="ps-table-wrap">
        <table className="ps-table">
          <thead><tr><th>Field</th><th>{a.name}</th><th>{b.name}</th></tr></thead>
          <tbody>
            <tr><td>{m.colCategory}</td><td>{categoryLabel(a.cat, m)}</td><td>{categoryLabel(b.cat, m)}</td></tr>
            <tr><td>{m.colModel}</td><td>{modelLabel(a.model, m)}</td><td>{modelLabel(b.model, m)}</td></tr>
            <tr><td>{m.colUnit}</td><td>{unitLabel(a.model === "oss" ? "oss" : a.rate?.unit || "quote", m)}</td><td>{unitLabel(b.model === "oss" ? "oss" : b.rate?.unit || "quote", m)}</td></tr>
            <tr><td>{m.colEstMo} (5c / 25v / 5e)</td><td className="ps-mono">{ea === null ? m.modelQuote : ea === 0 ? m.freeLabel : formatMoney(ea)}</td><td className="ps-mono">{eb === null ? m.modelQuote : eb === 0 ? m.freeLabel : formatMoney(eb)}</td></tr>
            <tr><td>{m.toolPricingNote}</td><td>{a.rate?.note || a.oss?.license || "Custom quote"}</td><td>{b.rate?.note || b.oss?.license || "Custom quote"}</td></tr>
            <tr><td>{m.toolVisitPricing}</td><td><a href={a.pricingUrl} target="_blank" rel="noopener noreferrer">{a.name} →</a></td><td><a href={b.pricingUrl} target="_blank" rel="noopener noreferrer">{b.name} →</a></td></tr>
          </tbody>
        </table>
      </div>
      <aside className="ps-disclaimer"><strong>{m.disclaimerTitle}:</strong> {m.disclaimerBody}</aside>
    </main>
  );
}

export function BudgetListView(props: { locale: SiteLocale; m: Messages }) {
  const { locale, m } = props;
  const href = (p: string) => localizePath(p, locale);
  return (
    <main className="ps-main">
      <section className="ps-head">
        <h1 className="ps-title">{m.budgetTitle}</h1>
        <p className="ps-subtitle">{m.budgetSub}</p>
      </section>
      <div className="ps-three-col">
        {BUDGET_SCENARIOS.map((s) => {
          const r = middleRange({ creators: s.creators, viewers: s.viewers, embeds: s.embeds, cycle: s.cycle });
          return (
            <a key={s.slug} href={href(`/budget/${s.slug}`)} className="ps-oss-card" style={{ color: "inherit", textDecoration: "none" }}>
              <strong style={{ color: "var(--ps-navy)" }}>{s.title}</strong>
              <span style={{ fontSize: 13, color: "var(--ps-ink-muted)" }}>{s.summary}</span>
              <span className="ps-mono" style={{ marginTop: "auto", fontWeight: 600, color: "var(--ps-cobalt)" }}>
                {formatMoney(r.low)} – {formatMoney(r.high)}{m.perMoSuffix}
              </span>
            </a>
          );
        })}
      </div>
    </main>
  );
}

export function BudgetDetailView(props: { slug: string; locale: SiteLocale; m: Messages }) {
  const { slug, locale, m } = props;
  const href = (p: string) => localizePath(p, locale);
  const s = BUDGET_SCENARIOS.find((x) => x.slug === slug);
  if (!s) return <BudgetListView locale={locale} m={m} />;
  const inp = { creators: s.creators, viewers: s.viewers, embeds: s.embeds, cycle: s.cycle };
  const rows = items.filter((i) => i.rate !== null || i.model === "oss")
    .map((i) => ({ item: i, est: estimateMonthly(i, inp) ?? 0 }))
    .sort((a, b) => a.est - b.est);
  return (
    <main className="ps-main">
      <div style={{ marginBottom: 14 }}><a href={href("/budget")}>← {m.budgetTitle}</a></div>
      <section className="ps-head">
        <h1 className="ps-title">{s.title}</h1>
        <p className="ps-subtitle">{s.summary}</p>
        <p className="ps-head-meta">{fmt(m.toolEstAtCurrent, { cre: s.creators, vie: s.viewers, emb: s.embeds, cycle: s.cycle === "annual" ? m.cycleAnnual : m.cycleMonthly })}</p>
      </section>
      <div className="ps-table-wrap">
        <table className="ps-table">
          <thead><tr><th>{m.colPlatform}</th><th>{m.colCategory}</th><th>{m.colUnit}</th><th>{m.colEstMo}</th></tr></thead>
          <tbody>
            {rows.map(({ item, est }) => (
              <tr key={item.slug}>
                <td><a href={href(`/tools/${item.slug}`)} style={{ fontWeight: 600 }}>{item.name}</a></td>
                <td>{categoryLabel(item.cat, m)}</td>
                <td>{unitLabel(item.model === "oss" ? "oss" : item.rate?.unit || "quote", m)}</td>
                <td className="ps-mono">{est === 0 ? m.freeLabel : formatMoney(est)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <aside className="ps-disclaimer"><strong>{m.disclaimerTitle}:</strong> {m.disclaimerBody}</aside>
    </main>
  );
}

export function GuidesListView(props: { locale: SiteLocale; m: Messages }) {
  const { locale, m } = props;
  const href = (p: string) => localizePath(p, locale);
  const isZh = locale === "zh" || locale === "zh-tw";
  return (
    <main className="ps-main">
      <section className="ps-head">
        <h1 className="ps-title">{m.guidesTitle}</h1>
        <p className="ps-subtitle">{m.guidesSub}</p>
      </section>
      <div className="ps-two-col">
        {GUIDES.map((g) => (
          <a key={g.slug} href={href(`/guides/${g.slug}`)} className="ps-panel" style={{ color: "inherit", textDecoration: "none" }}>
            <h2 style={{ fontSize: 20, color: "var(--ps-navy)", marginBottom: 8 }}>{isZh ? g.titleZh : g.titleEn}</h2>
            <p style={{ margin: 0, color: "var(--ps-ink-muted)" }}>{isZh ? g.summaryZh : g.summaryEn}</p>
          </a>
        ))}
      </div>
    </main>
  );
}

export function GuideDetailView(props: { slug: string; locale: SiteLocale; m: Messages }) {
  const { slug, locale, m } = props;
  const href = (p: string) => localizePath(p, locale);
  const [doc, setDoc] = useState<GuideDoc | null>(null);
  useEffect(() => {
    void loadGuideDoc(slug, locale).then(setDoc);
  }, [slug, locale]);

  if (!doc) {
    return <main className="ps-main"><div className="ps-panel">{m.loadingText}</div></main>;
  }
  return (
    <main className="ps-main">
      <div style={{ marginBottom: 14 }}><a href={href("/guides")}>← {m.guidesTitle}</a></div>
      <article className="ps-guide-article ps-panel">
        <h1 style={{ fontSize: 30, color: "var(--ps-navy)", marginBottom: 10 }}>{doc.title}</h1>
        {doc.subtitle ? <p style={{ fontSize: 16, color: "var(--ps-ink-muted)", marginBottom: 16 }}>{doc.subtitle}</p> : null}
        {doc.disclaimer ? <div className="ps-disclaimer" style={{ marginTop: 0, marginBottom: 22 }}>{doc.disclaimer}</div> : null}
        {doc.sections.map((sec, idx) => (
          <section key={idx}>
            <h2>{sec.heading}</h2>
            {(sec.paragraphs || []).map((p, pi) => <p key={pi}>{p}</p>)}
            {sec.bullets && sec.bullets.length > 0 ? <ul>{sec.bullets.map((b, bi) => <li key={bi}>{b}</li>)}</ul> : null}
            {sec.table ? (
              <div className="ps-table-wrap" style={{ marginTop: 12 }}>
                <table className="ps-table">
                  <thead><tr>{sec.table.headers.map((h, hi) => <th key={hi}>{h}</th>)}</tr></thead>
                  <tbody>{sec.table.rows.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci}>{c}</td>)}</tr>)}</tbody>
                </table>
              </div>
            ) : null}
          </section>
        ))}
        {doc.faqs && doc.faqs.length > 0 ? (
          <section>
            <h2>{m.guideFaq}</h2>
            {doc.faqs.map((f, fi) => (
              <div key={fi} style={{ marginBottom: 14 }}>
                <strong style={{ color: "var(--ps-navy)" }}>{f.q}</strong>
                <p style={{ marginTop: 4 }}>{f.a}</p>
              </div>
            ))}
          </section>
        ) : null}
        {doc.sources && doc.sources.length > 0 ? (
          <section>
            <h2>{m.guideSources}</h2>
            <ul>{doc.sources.map((s, si) => <li key={si}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>)}</ul>
          </section>
        ) : null}
      </article>
    </main>
  );
}

export function PricingView(props: { locale: SiteLocale; m: Messages }) {
  const { locale, m } = props;
  const { account, startCheckout, startGoogleSignIn } = usePivotSkimmerAccount();
  const [msg, setMsg] = useState("");
  const href = (p: string) => localizePath(p, locale);

  const buyPro = async () => {
    trackEvent("checkout_started", "/pricing", locale, { plan: "pro" });
    const res = await startCheckout("pro");
    if (!res.ok) setMsg(m.buyCheckoutErr);
  };

  return (
    <main className="ps-main">
      <section className="ps-head">
        <h1 className="ps-title">{m.pricingTitle}</h1>
        <p className="ps-subtitle">{m.pricingSub}</p>
      </section>
      <div className="ps-two-col">
        <div className="ps-panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ fontSize: 22, color: "var(--ps-navy)" }}>{m.proTitle}</h2>
          <div className="ps-mono" style={{ fontSize: 34, fontWeight: 600, color: "var(--ps-navy)" }}>{m.proPrice}</div>
          <div style={{ fontSize: 13.5, color: "var(--ps-ink-muted)" }}>{m.proPeriod}</div>
          <p style={{ margin: 0, color: "var(--ps-ink-muted)" }}>{m.proDesc}</p>
          <ul style={{ margin: "4px 0 12px", paddingLeft: 20 }}>
            <li>{m.proF1}</li><li>{m.proF2}</li><li>{m.proF3}</li><li>{m.proF4}</li>
          </ul>
          <button type="button" className="ps-btn ps-btn-vermilion" onClick={buyPro}>
            {account.active ? m.proOwned : m.proCta}
          </button>
          {!account.loggedIn ? (
            <button type="button" className="ps-btn ps-btn-secondary" onClick={() => startGoogleSignIn()}>
              {m.accountSignIn}
            </button>
          ) : null}
        </div>
        <div className="ps-panel" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ fontSize: 22, color: "var(--ps-navy)" }}>{m.featTitle}</h2>
          <div className="ps-mono" style={{ fontSize: 34, fontWeight: 600, color: "var(--ps-navy)" }}>{m.featPrice}</div>
          <div style={{ fontSize: 13.5, color: "var(--ps-ink-muted)" }}>{m.featPeriod}</div>
          <p style={{ margin: 0, color: "var(--ps-ink-muted)" }}>{m.featDesc}</p>
          <ul style={{ margin: "4px 0 12px", paddingLeft: 20 }}>
            <li>{m.featF1}</li><li>{m.featF2}</li><li>{m.featF3}</li><li>{m.featF4}</li>
          </ul>
          <a href={href("/submit")} className="ps-btn ps-btn-navy">{m.featCta}</a>
        </div>
      </div>
      {msg ? <p style={{ color: "var(--ps-vermilion)", marginTop: 14, fontWeight: 600 }}>{msg}</p> : null}
    </main>
  );
}

export function ExportView(props: { locale: SiteLocale; m: Messages }) {
  const { locale, m } = props;
  const { account, startCheckout, startGoogleSignIn } = usePivotSkimmerAccount();
  const [msg, setMsg] = useState("");
  const buyPro = async () => {
    trackEvent("checkout_started", "/export", locale, { plan: "pro" });
    const res = await startCheckout("pro");
    if (!res.ok) setMsg(m.buyCheckoutErr);
  };
  return (
    <main className="ps-main">
      <section className="ps-head">
        <h1 className="ps-title">{m.exportTitle}</h1>
        <p className="ps-subtitle">{m.exportSub}</p>
      </section>
      <div className="ps-panel" style={{ maxWidth: 620, display: "flex", flexDirection: "column", gap: 12 }}>
        <a href="/api/export/workbook?mode=sample&creators=5&viewers=25&embeds=5&cycle=annual" className="ps-btn ps-btn-secondary">{m.exportSampleBtn}</a>
        {account.active ? (
          <a href="/api/export/workbook?mode=pro&creators=5&viewers=25&embeds=5&cycle=annual" className="ps-btn ps-btn-vermilion">{m.exportProBtn}</a>
        ) : (
          <button type="button" className="ps-btn ps-btn-vermilion" onClick={buyPro}>{m.exportBuyBtn}</button>
        )}
        {!account.loggedIn ? (
          <>
            <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--ps-ink-muted)" }}>{m.exportSignInHint}</p>
            <button type="button" className="ps-btn ps-btn-navy" onClick={() => startGoogleSignIn()}>{m.accountSignIn}</button>
          </>
        ) : null}
        {msg ? <p style={{ color: "var(--ps-vermilion)", margin: 0 }}>{msg}</p> : null}
      </div>
    </main>
  );
}

export function SubmitView(props: { locale: SiteLocale; m: Messages }) {
  const { locale, m } = props;
  const { startCheckout } = usePivotSkimmerAccount();
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("https://");
  const [category, setCategory] = useState("bi-dashboards");
  const [pricingModel, setPricingModel] = useState("commercial");
  const [startingPrice, setStartingPrice] = useState("");
  const [email, setEmail] = useState("");
  const [summary, setSummary] = useState("");
  const [tier, setTier] = useState<"free" | "featured">("free");
  const [status, setStatus] = useState("");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ toolName: name, website, category, pricingModel, startingPrice, contactEmail: email, summary, tier }),
    });
    const d = (await res.json().catch(() => ({}))) as { ok?: boolean; id?: string };
    if (!res.ok || !d.ok || !d.id) { setStatus(m.submitErr); return; }
    trackEvent("vendor_submitted", "/submit", locale, { tier });
    if (tier === "featured") {
      const ck = await startCheckout("featured", d.id);
      if (!ck.ok) setStatus(m.buyCheckoutErr);
      return;
    }
    setStatus(fmt(m.submitOk, { id: d.id }));
  };

  return (
    <main className="ps-main">
      <section className="ps-head">
        <h1 className="ps-title">{m.submitTitle}</h1>
        <p className="ps-subtitle">{m.submitSub}</p>
      </section>
      <form className="ps-panel ps-form" onSubmit={onSubmit}>
        <label className="ps-field"><span className="ps-field-label">{m.submitName}</span><input required className="ps-input" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="ps-field"><span className="ps-field-label">{m.submitWebsite}</span><input required type="url" className="ps-input" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
        <label className="ps-field"><span className="ps-field-label">{m.submitCategory}</span>
          <select className="ps-select" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="bi-dashboards">{m.catBi}</option>
            <option value="embedded-analytics">{m.catEmbedded}</option>
            <option value="semantic-layer">{m.catSemantic}</option>
            <option value="sql-notebooks">{m.catNotebooks}</option>
            <option value="kpi-reporting">{m.catKpi}</option>
          </select>
        </label>
        <label className="ps-field"><span className="ps-field-label">{m.submitModel}</span>
          <select className="ps-select" value={pricingModel} onChange={(e) => setPricingModel(e.target.value)}>
            <option value="commercial">{m.modelCommercial}</option>
            <option value="freemium">{m.modelFreemium}</option>
            <option value="oss">{m.modelOss}</option>
            <option value="quote">{m.modelQuote}</option>
          </select>
        </label>
        <label className="ps-field"><span className="ps-field-label">{m.submitStarting}</span><input className="ps-input" value={startingPrice} onChange={(e) => setStartingPrice(e.target.value)} /></label>
        <label className="ps-field"><span className="ps-field-label">{m.submitEmail}</span><input required type="email" className="ps-input" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="ps-field"><span className="ps-field-label">{m.submitSummary}</span><textarea required className="ps-textarea" value={summary} onChange={(e) => setSummary(e.target.value)} /></label>
        <label className="ps-field"><span className="ps-field-label">Tier</span>
          <select className="ps-select" value={tier} onChange={(e) => setTier(e.target.value as "free" | "featured")}>
            <option value="free">{m.submitTierFree}</option>
            <option value="featured">{m.submitTierFeat}</option>
          </select>
        </label>
        <button type="submit" className="ps-btn ps-btn-vermilion">{m.submitBtn}</button>
        {status ? <p style={{ margin: 0, color: "var(--ps-navy)", fontWeight: 600 }}>{status}</p> : null}
      </form>
    </main>
  );
}

export function AccountView(props: { locale: SiteLocale; m: Messages }) {
  const { m } = props;
  const { account, startGoogleSignIn, signOut } = usePivotSkimmerAccount();
  const [presets, setPresets] = useState<Array<{ id: string; label: string; creators: number; viewers: number; embeds: number; cycle: string }>>([]);

  useEffect(() => {
    if (!account.loggedIn) return;
    fetch("/api/presets", { credentials: "include" })
      .then((r) => r.json())
      .then((d: unknown) => {
        const p = d as { presets?: typeof presets };
        if (Array.isArray(p.presets)) setPresets(p.presets);
      })
      .catch(() => {});
  }, [account.loggedIn]);

  return (
    <main className="ps-main">
      <section className="ps-head">
        <h1 className="ps-title">{m.accountTitle}</h1>
        <p className="ps-subtitle">{m.accountSub}</p>
      </section>
      <div className="ps-panel" style={{ maxWidth: 640, display: "flex", flexDirection: "column", gap: 14 }}>
        {account.loggedIn ? (
          <>
            <div><strong>{m.accountSignedInAs}:</strong> {account.email}</div>
            <div><strong>{m.accountPlan}:</strong> {account.plan}</div>
            <button type="button" className="ps-btn ps-btn-secondary" onClick={signOut}>{m.accountSignOut}</button>
            <h2 style={{ fontSize: 18, color: "var(--ps-navy)", marginTop: 10 }}>{m.accountPresets}</h2>
            {presets.length === 0 ? <p style={{ margin: 0, color: "var(--ps-ink-muted)" }}>{m.accountNoPresets}</p> : (
              <ul>{presets.map((p) => <li key={p.id}>{p.label} — {p.creators}c / {p.viewers}v / {p.embeds}e ({p.cycle})</li>)}</ul>
            )}
          </>
        ) : (
          <button type="button" className="ps-btn ps-btn-vermilion" onClick={() => startGoogleSignIn()}>{m.accountSignIn}</button>
        )}
      </div>
    </main>
  );
}

export function StaticLegalView(props: { kind: "privacy" | "terms" | "refund" | "credits"; locale: SiteLocale; m: Messages }) {
  const { kind, locale, m } = props;
  const href = (p: string) => localizePath(p, locale);
  const title = kind === "privacy" ? m.footerPrivacy : kind === "terms" ? m.footerTerms : kind === "refund" ? m.footerRefund : m.creditsTitle;
  const body = kind === "privacy" ? m.privacyBody : kind === "terms" ? m.termsBody : kind === "refund" ? m.refundBody : m.creditsSub;
  return (
    <main className="ps-main">
      <div style={{ marginBottom: 14 }}><a href={href("/")}>← {m.backHome}</a></div>
      <div className="ps-panel" style={{ maxWidth: 760 }}>
        <h1 style={{ fontSize: 28, color: "var(--ps-navy)", marginBottom: 12 }}>{title}</h1>
        <p style={{ margin: 0, lineHeight: 1.7, color: "var(--ps-ink-muted)" }}>{body}</p>
      </div>
    </main>
  );
}
