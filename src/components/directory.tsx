import { useEffect, useMemo, useState } from "react";
import {
  CATEGORIES,
  estimateMonthly,
  formatMoney,
  items,
  logoPath,
  middleRange,
  previewPath,
  pricedItems,
  type BillingCycle,
  type CategoryId,
} from "../lib/catalog";
import { localizePath, type SiteLocale } from "../lib/i18n-prefix-seo";
import { fmt } from "../lib/i18n";
import type { Messages } from "../lib/i18n/en";
import { categoryLabel, modelLabel, unitLabel } from "../lib/labels";
import { trackEvent } from "../lib/telemetry";
import type { DiscoveredRepo } from "../worker/discovery";
import { usePivotSkimmerAccount } from "./shell";

const CREATOR_PRESETS = [2, 5, 15, 30, 50];
const VIEWER_PRESETS = [10, 25, 100, 250, 1000];

export function DirectoryView(props: { locale: SiteLocale; m: Messages }) {
  const { locale, m } = props;
  const { account, startCheckout } = usePivotSkimmerAccount();
  const [cat, setCat] = useState<"all" | CategoryId>("all");
  const [search, setSearch] = useState("");
  const [modelFilter, setModelFilter] = useState<"all" | "usd" | "freemium" | "oss" | "quote">("all");
  const [sort, setSort] = useState<"rec" | "low" | "high" | "name">("rec");
  const [view, setView] = useState<"table" | "cards">("table");
  const [visible, setVisible] = useState(48);
  const [creators, setCreators] = useState(5);
  const [viewers, setViewers] = useState(25);
  const [embeds, setEmbeds] = useState(5);
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  const [selected, setSelected] = useState<string[]>([]);
  const [ossRepos, setOssRepos] = useState<DiscoveredRepo[]>([]);
  const [presetMsg, setPresetMsg] = useState("");

  useEffect(() => {
    trackEvent("directory_visit", localizePath("/", locale), locale);
    fetch("/api/discovery/items")
      .then((r) => r.json())
      .then((d: unknown) => {
        const payload = d as { items?: DiscoveredRepo[] };
        if (Array.isArray(payload.items)) setOssRepos(payload.items);
      })
      .catch(() => {});
  }, [locale]);

  const input = useMemo(() => ({ creators, viewers, embeds, cycle }), [creators, viewers, embeds, cycle]);
  const range = useMemo(() => middleRange(input), [input]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((it) => {
      if (cat !== "all" && it.cat !== cat) return false;
      if (modelFilter === "usd" && (!it.rate || it.model === "oss")) return false;
      if (modelFilter === "freemium" && it.model !== "freemium") return false;
      if (modelFilter === "oss" && it.model !== "oss") return false;
      if (modelFilter === "quote" && it.model !== "quote") return false;
      if (q) {
        const hay = `${it.name} ${it.slug} ${it.desc} ${it.cat} ${it.oss?.license || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const ranked = [...list];
    if (sort === "low") ranked.sort((a, b) => (estimateMonthly(a, input) ?? 9e9) - (estimateMonthly(b, input) ?? 9e9));
    else if (sort === "high") ranked.sort((a, b) => (estimateMonthly(b, input) ?? -1) - (estimateMonthly(a, input) ?? -1));
    else if (sort === "name") ranked.sort((a, b) => a.name.localeCompare(b.name));
    else {
      ranked.sort((a, b) => {
        const pa = a.rate ? 0 : a.model === "oss" ? 1 : 2;
        const pb = b.rate ? 0 : b.model === "oss" ? 1 : 2;
        return pa !== pb ? pa - pb : a.name.localeCompare(b.name);
      });
    }
    return ranked;
  }, [cat, modelFilter, search, sort, input]);

  const pageItems = filtered.slice(0, visible);
  const href = (p: string) => localizePath(p, locale);

  const toggleSelect = (slug: string) => {
    setSelected((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length < 2 ? [...prev, slug] : [prev[1], slug],
    );
  };

  const handleSavePreset = async () => {
    if (!account.loggedIn) { setPresetMsg(m.signInRequiredPreset); return; }
    const label = `${creators}c · ${viewers}v · ${embeds}e (${cycle})`;
    const res = await fetch("/api/presets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ label, creators, viewers, embeds, cycle }),
    });
    setPresetMsg(res.ok ? m.ctaSavedPreset : m.signInRequiredPreset);
    if (res.ok) trackEvent("budget_saved", "/", locale, { creators, viewers, embeds });
    setTimeout(() => setPresetMsg(""), 3500);
  };

  const handleWorkbook = async () => {
    if (account.active) {
      window.location.href = `/api/export/workbook?mode=pro&creators=${creators}&viewers=${viewers}&embeds=${embeds}&cycle=${cycle}`;
      return;
    }
    trackEvent("checkout_started", "/", locale, { plan: "pro" });
    const res = await startCheckout("pro");
    if (!res.ok) setPresetMsg(m.buyCheckoutErr);
  };

  const badgeClass = (model: string) =>
    model === "commercial" ? "ps-badge-cobalt" : model === "freemium" ? "ps-badge-navy" : model === "oss" ? "ps-badge-amber" : "ps-badge-muted";

  return (
    <main className="ps-main">
      <section className="ps-head">
        <h1 className="ps-title">{m.heroTitle}</h1>
        <p className="ps-subtitle">{m.heroSubtitle}</p>
        <p className="ps-head-meta">
          <i className="ri-bar-chart-box-line" aria-hidden="true" />
          <span>{fmt(m.badgeCount, { count: items.length })}</span>
        </p>
      </section>

      <div className="ps-cat-row" role="tablist" aria-label="Categories">
        <button type="button" role="tab" aria-selected={cat === "all"} className={`ps-cat-card ${cat === "all" ? "is-active" : ""}`} onClick={() => { setCat("all"); setVisible(48); }}>
          <span className="ps-cat-name">{m.catAll}</span>
          <span className="ps-cat-count">{items.length}</span>
        </button>
        {CATEGORIES.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={cat === c} className={`ps-cat-card ${cat === c ? "is-active" : ""}`} onClick={() => { setCat(c); setVisible(48); }}>
            <span className="ps-cat-name">{categoryLabel(c, m)}</span>
            <span className="ps-cat-count">{items.filter((x) => x.cat === c).length}</span>
          </button>
        ))}
      </div>

      <div className="ps-workbench">
        <aside className="ps-rail" aria-label="BI budget calculator">
          <div className="ps-rail-section">
            <span className="ps-label">{m.cycleLabel}</span>
            <div className="ps-seg">
              <button type="button" className={cycle === "annual" ? "is-active" : ""} onClick={() => setCycle("annual")}>{m.cycleAnnual}</button>
              <button type="button" className={cycle === "monthly" ? "is-active" : ""} onClick={() => setCycle("monthly")}>{m.cycleMonthly}</button>
            </div>
          </div>

          <div className="ps-rail-section">
            <div className="ps-label-row">
              <label htmlFor="ps-cre-range" className="ps-label">{m.creatorsLabel}</label>
              <span className="ps-val-lg">{creators}</span>
            </div>
            <input id="ps-cre-range" type="range" className="ps-range" min={1} max={100} value={Math.min(100, creators)} onChange={(e) => setCreators(Number(e.target.value))} />
            <div className="ps-chips">
              {CREATOR_PRESETS.map((n) => (
                <button key={n} type="button" className={`ps-chip ${creators === n ? "is-active" : ""}`} onClick={() => setCreators(n)}>{n}</button>
              ))}
            </div>
          </div>

          <div className="ps-rail-section">
            <div className="ps-label-row">
              <label htmlFor="ps-vie-range" className="ps-label">{m.viewersLabel}</label>
              <span className="ps-val-lg">{viewers.toLocaleString("en-US")}</span>
            </div>
            <input id="ps-vie-range" type="range" className="ps-range" min={0} max={1000} step={5} value={Math.min(1000, viewers)} onChange={(e) => setViewers(Number(e.target.value))} />
            <div className="ps-chips">
              {VIEWER_PRESETS.map((n) => (
                <button key={n} type="button" className={`ps-chip ${viewers === n ? "is-active" : ""}`} onClick={() => setViewers(n)}>{n}</button>
              ))}
            </div>
          </div>

          <div className="ps-rail-section">
            <label htmlFor="ps-emb-input" className="ps-label">{m.embedsLabel}</label>
            <input id="ps-emb-input" type="number" min={0} max={10000} className="ps-num" value={embeds} onChange={(e) => setEmbeds(Math.max(0, Math.min(10000, Number(e.target.value) || 0)))} />
          </div>

          <hr className="ps-rail-divider" />

          <div className="ps-est-block">
            <span className="ps-est-caption">{m.estLabel} ({fmt(m.estRangeNote, { n: range.sampleCount })})</span>
            <div className="ps-est-range">{formatMoney(range.low)} – {formatMoney(range.high)}</div>
          </div>

          <div className="ps-rail-cta">
            <button type="button" className="ps-btn ps-btn-vermilion" onClick={handleWorkbook}>
              <i className="ri-file-excel-2-line" aria-hidden="true" />
              <span>{account.active ? m.exportProBtn : m.ctaWorkbook}</span>
            </button>
            <button type="button" className="ps-btn ps-btn-secondary" onClick={handleSavePreset}>
              <i className="ri-bookmark-line" aria-hidden="true" />
              <span>{m.ctaSavePreset}</span>
            </button>
            <a className="ps-sample-link" href={`/api/export/workbook?mode=sample&creators=${creators}&viewers=${viewers}&embeds=${embeds}&cycle=${cycle}`}>
              {m.ctaSample} →
            </a>
            {presetMsg ? <div style={{ fontSize: 12.5, color: "var(--ps-vermilion)", textAlign: "center", fontWeight: 600 }}>{presetMsg}</div> : null}
          </div>

          <hr className="ps-rail-divider" />

          <div className="ps-rail-section">
            <span className="ps-label">{m.filterTitle}</span>
            <div className="ps-radio-list">
              {(
                [
                  ["all", m.filterAllPricing, items.length],
                  ["usd", m.filterVerifiedUsd, items.filter((x) => x.rate && x.model !== "oss").length],
                  ["freemium", m.filterFreemium, items.filter((x) => x.model === "freemium").length],
                  ["oss", m.filterOss, items.filter((x) => x.model === "oss").length],
                  ["quote", m.filterQuote, items.filter((x) => x.model === "quote").length],
                ] as const
              ).map(([key, label, cnt]) => (
                <button
                  key={key}
                  type="button"
                  className={`ps-radio-btn ${modelFilter === key ? "is-active" : ""}`}
                  onClick={() => { setModelFilter(key); setVisible(48); }}
                >
                  <span>{label}</span>
                  <span className="ps-mono" style={{ fontSize: 12 }}>{cnt}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="ps-workspace">
          <div className="ps-toolbar">
            <div className="ps-search-wrap">
              <i className="ri-search-line" aria-hidden="true" />
              <input
                type="search"
                className="ps-search"
                placeholder={m.searchPlaceholder}
                value={search}
                onChange={(e) => { setSearch(e.target.value); setVisible(48); }}
              />
            </div>
            <div className="ps-toolbar-right">
              <select aria-label={m.sortRecommended} className="ps-select" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                <option value="rec">{m.sortRecommended}</option>
                <option value="low">{m.sortLowest}</option>
                <option value="high">{m.sortHighest}</option>
                <option value="name">{m.sortName}</option>
              </select>
              <div className="ps-view-toggle">
                <button type="button" className={view === "table" ? "is-active" : ""} onClick={() => setView("table")}>{m.viewTable}</button>
                <button type="button" className={view === "cards" ? "is-active" : ""} onClick={() => setView("cards")}>{m.viewCards}</button>
              </div>
            </div>
          </div>

          <p className="ps-count-line">
            {fmt(m.showingCount, { shown: pageItems.length, total: filtered.length })} · {fmt(m.estRangeNote, { n: pricedItems.length })}
          </p>

          {pageItems.length === 0 ? (
            <div className="ps-panel" style={{ textAlign: "center" }}>
              <p style={{ color: "var(--ps-ink-muted)", marginBottom: 14 }}>{m.noResults}</p>
              <button type="button" className="ps-btn ps-btn-secondary" onClick={() => { setCat("all"); setModelFilter("all"); setSearch(""); }}>{m.resetFilters}</button>
            </div>
          ) : view === "table" ? (
            <div className="ps-table-wrap">
              <table className="ps-table">
                <thead>
                  <tr>
                    <th>{m.colPlatform}</th>
                    <th>{m.colModel}</th>
                    <th>{m.colUnit}</th>
                    <th>{m.colRate}</th>
                    <th>{m.colEstMo}</th>
                    <th>{m.colAction}</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((it) => {
                    const est = estimateMonthly(it, input);
                    const rateTxt = it.rate
                      ? `${formatMoney(cycle === "annual" ? it.rate.annualMonthly : it.rate.monthlyRate)}`
                      : it.oss
                        ? `${it.oss.license}`
                        : "—";
                    return (
                      <tr key={it.slug}>
                        <td>
                          <div className="ps-plat-cell">
                            <img src={previewPath(it.slug)} alt="" className="ps-thumb" loading="lazy" />
                            <img src={logoPath(it.slug)} alt="" className="ps-logo" loading="lazy" />
                            <div>
                              <a href={href(`/tools/${it.slug}`)} className="ps-plat-name">{it.name}</a>
                              <span className="ps-plat-sub">{categoryLabel(it.cat, m)}</span>
                            </div>
                          </div>
                        </td>
                        <td><span className={`ps-badge ${badgeClass(it.model)}`}>{modelLabel(it.model, m)}</span></td>
                        <td style={{ whiteSpace: "nowrap" }}>{unitLabel(it.model === "oss" ? "oss" : it.rate?.unit || "quote", m)}</td>
                        <td className="ps-mono" style={{ whiteSpace: "nowrap" }}>{rateTxt}</td>
                        <td className="ps-mono" style={{ fontWeight: 600, color: "var(--ps-navy)", whiteSpace: "nowrap" }}>
                          {est === null ? m.modelQuote : est === 0 ? m.freeLabel : `${formatMoney(est)}${m.perMoSuffix}`}
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <label className="ps-check-label">
                              <input type="checkbox" checked={selected.includes(it.slug)} onChange={() => toggleSelect(it.slug)} />
                              <span>{m.btnCompare}</span>
                            </label>
                            <a href={href(`/tools/${it.slug}`)} style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{m.btnDetails}</a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="ps-card-grid">
              {pageItems.map((it) => {
                const est = estimateMonthly(it, input);
                return (
                  <article key={it.slug} className="ps-card">
                    <img src={previewPath(it.slug)} alt={`${it.name} preview`} className="ps-card-img" loading="lazy" />
                    <div className="ps-card-body">
                      <div className="ps-card-top">
                        <img src={logoPath(it.slug)} alt="" className="ps-logo" loading="lazy" />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <a href={href(`/tools/${it.slug}`)} className="ps-plat-name">{it.name}</a>
                          <span className="ps-plat-sub">{categoryLabel(it.cat, m)}</span>
                        </div>
                        <span className={`ps-badge ${badgeClass(it.model)}`}>{modelLabel(it.model, m)}</span>
                      </div>
                      <p className="ps-card-desc">{it.desc}</p>
                      <div className="ps-mono" style={{ fontSize: 16, fontWeight: 600, color: "var(--ps-navy)" }}>
                        {est === null ? m.modelQuote : est === 0 ? m.freeLabel : `${formatMoney(est)}${m.perMoSuffix}`}
                      </div>
                      <div className="ps-card-foot">
                        <label className="ps-check-label">
                          <input type="checkbox" checked={selected.includes(it.slug)} onChange={() => toggleSelect(it.slug)} />
                          <span>{m.btnCompare}</span>
                        </label>
                        <a href={href(`/tools/${it.slug}`)}>{m.btnDetails} →</a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {filtered.length > visible ? (
            <div className="ps-load-more">
              <button type="button" className="ps-btn ps-btn-secondary" onClick={() => setVisible((v) => v + 48)}>
                {fmt(m.loadMore, { remaining: filtered.length - visible })}
              </button>
            </div>
          ) : null}
        </section>
      </div>

      {ossRepos.length > 0 ? (
        <section className="ps-oss-section">
          <div className="ps-section-head">
            <h2>{m.ossSectionTitle}</h2>
            <p>{m.ossSectionSub}</p>
          </div>
          <div className="ps-three-col">
            {ossRepos.map((repo) => (
              <div key={repo.slug} className="ps-oss-card">
                <div className="ps-oss-top">
                  <strong style={{ color: "var(--ps-navy)" }}>{repo.name}</strong>
                  <span className="ps-badge ps-badge-amber">{repo.license}</span>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: "var(--ps-ink-muted)" }}>{repo.description}</p>
                <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--ps-ink-muted)" }}>
                  <span className="ps-mono">{repo.stars.toLocaleString("en-US")} {m.starsLabel}</span>
                  <a href={repo.githubUrl} target="_blank" rel="noopener noreferrer">{m.openRepo} →</a>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <aside className="ps-disclaimer">
        <strong>{m.disclaimerTitle}:</strong> {m.disclaimerBody}
      </aside>

      {selected.length > 0 ? (
        <div className="ps-compare-bar" role="status">
          <span>{fmt(m.compareBarSelected, { n: selected.length })}</span>
          {selected.length === 2 ? (
            <a href={href(`/compare/${selected[0]}-vs-${selected[1]}`)} className="ps-btn ps-btn-vermilion" style={{ padding: "6px 12px" }}>
              {m.compareBarOpen}
            </a>
          ) : null}
          <button type="button" className="ps-btn ps-btn-secondary" style={{ padding: "6px 12px" }} onClick={() => setSelected([])}>
            {m.compareBarClear}
          </button>
        </div>
      ) : null}
    </main>
  );
}
