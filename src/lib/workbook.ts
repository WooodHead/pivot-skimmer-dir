import { items, type BiTool, type EstimateInputs } from "./catalog";
import { buildXlsxBytes, type Cell, type Sheet } from "./xlsx";

const cellStr = (v: string, style?: number): Cell => ({ v, s: style });
const cellNum = (v: number, style?: number): Cell => ({ v, s: style });
const cellFormula = (f: string, style?: number): Cell => ({ f, s: style });

function bandFormula(qtyRef: string, bands: NonNullable<NonNullable<BiTool["rate"]>["bands"]>): string {
  const last = bands[bands.length - 1];
  const bandVal = (b: typeof last) =>
    b.annualMonthly === b.monthlyRate
      ? String(b.annualMonthly)
      : `IF(Inputs!$B$6="annual",${b.annualMonthly},${b.monthlyRate})`;
  let expr = bandVal(last);
  for (let i = bands.length - 2; i >= 0; i--) {
    const b = bands[i];
    expr = `IF(${qtyRef}<=${b.upTo},${bandVal(b)},${expr})`;
  }
  return expr;
}

function rowFormulaForTool(t: BiTool, row: number): string | null {
  if (t.model === "oss") return "0";
  const r = t.rate;
  if (!r) return null;
  if (r.unit === "per_creator") {
    const base = `Inputs!$B$3*IF(Inputs!$B$6="annual",D${row},E${row})`;
    return (r.includedOrFree ?? 0) > 0 ? `IF(Inputs!$B$3<=F${row},0,${base})` : base;
  }
  if (r.unit === "per_user") {
    const users = `(Inputs!$B$3+Inputs!$B$4)`;
    const base = `${users}*IF(Inputs!$B$6="annual",D${row},E${row})`;
    return (r.includedOrFree ?? 0) > 0 ? `IF(${users}<=F${row},0,${base})` : base;
  }
  if (r.unit === "base_plus_user") {
    return `IF(Inputs!$B$6="annual",D${row},E${row})+MAX(0,(Inputs!$B$3+Inputs!$B$4)-F${row})*IF(Inputs!$B$6="annual",G${row},H${row})`;
  }
  if (r.unit === "base_plus_embed") {
    return `IF(Inputs!$B$6="annual",D${row},E${row})+MAX(0,Inputs!$B$5-F${row})*IF(Inputs!$B$6="annual",G${row},H${row})`;
  }
  if (r.bands && r.bands.length > 0) {
    return bandFormula("(Inputs!$B$3+Inputs!$B$4)", r.bands);
  }
  return `IF(Inputs!$B$6="annual",D${row},E${row})`;
}

export function buildBiWorkbook(opts: { mode: "sample" | "pro"; inputs: EstimateInputs }): Uint8Array {
  const { mode, inputs } = opts;
  const priced = items.filter((it) => it.rate !== null);
  const oss = items.filter((it) => it.model === "oss");
  const modelRows = mode === "pro" ? [...priced, ...oss] : priced.slice(0, 12);

  const inputsSheet: Sheet = {
    name: "Inputs",
    widths: [30, 20, 50],
    rows: [
      [cellStr("PivotSkimmer 2026 BI & Analytics Budget Model", 1), cellStr("", 1), cellStr("", 1)],
      [cellStr("Parameter", 2), cellStr("Value", 2), cellStr("Notes", 2)],
      [cellStr("Creators / editors"), cellNum(inputs.creators), cellStr("SQL builders, analysts, and dashboard authors")],
      [cellStr("Viewers / readers"), cellNum(inputs.viewers), cellStr("Internal stakeholders viewing dashboards")],
      [cellStr("Client / embed tenants"), cellNum(inputs.embeds), cellStr("External SaaS tenants or agency client accounts")],
      [cellStr("Billing cycle"), cellStr(inputs.cycle), cellStr("annual or monthly")],
      [cellStr("Modeled platforms"), cellFormula(`COUNTA('Model'!A3:A${modelRows.length + 2})`), cellStr(mode === "pro" ? "Full verified catalog" : "Sample preview (12 rate cards)")],
      [cellStr("Median monthly estimate"), cellFormula(`MEDIAN('Model'!I3:I${modelRows.length + 2})`, 3), cellStr("USD per month across modeled platforms")],
      [cellStr("Lowest monthly estimate"), cellFormula(`MIN('Model'!I3:I${modelRows.length + 2})`, 3), cellStr("USD per month (includes $0 OSS if Pro)")],
      [cellStr("Highest monthly estimate"), cellFormula(`MAX('Model'!I3:I${modelRows.length + 2})`, 3), cellStr("USD per month")],
      [cellStr("Notice"), cellStr("Informational only"), cellStr("Not financial audit certification, security compliance attestation, or statutory reporting advice.")],
    ],
  };

  const mRows: Cell[][] = [
    [cellStr(`Modeled BI & Analytics Rate Cards (${mode === "pro" ? "Pro Full" : "Free Sample"})`, 1)],
    [
      cellStr("Platform", 2), cellStr("Category", 2), cellStr("Unit", 2),
      cellStr("Annual $/base", 2), cellStr("Monthly $/base", 2), cellStr("Free / Incl.", 2),
      cellStr("Extra Ann $/u", 2), cellStr("Extra Mon $/u", 2), cellStr("Est. Monthly ($)", 2),
      cellStr("Est. Annual ($)", 2), cellStr("Verified URL", 2),
    ],
  ];
  modelRows.forEach((t, idx) => {
    const r = idx + 3;
    const f = rowFormulaForTool(t, r) ?? "0";
    mRows.push([
      cellStr(t.name),
      cellStr(t.cat),
      cellStr(t.model === "oss" ? "oss" : t.rate?.unit || "quote"),
      cellNum(t.rate?.annualMonthly ?? 0, 3),
      cellNum(t.rate?.monthlyRate ?? 0, 3),
      cellNum(t.rate?.includedOrFree ?? 0),
      cellNum(t.rate?.extraAnnual ?? 0, 3),
      cellNum(t.rate?.extraMonthly ?? 0, 3),
      cellFormula(f, 3),
      cellFormula(`I${r}*12`, 3),
      cellStr(t.pricingUrl),
    ]);
  });
  const modelSheet: Sheet = { name: "Model", widths: [24, 18, 17, 13, 13, 12, 13, 13, 16, 16, 40], rows: mRows };

  const catSummaryRows: Cell[][] = [
    [cellStr("Category Pricing Summary", 1)],
    [cellStr("Category", 2), cellStr("Total catalog", 2), cellStr("Priced / OSS", 2), cellStr("Quote only", 2)],
  ];
  for (const cat of ["bi-dashboards", "embedded-analytics", "semantic-layer", "sql-notebooks", "kpi-reporting"] as const) {
    const all = items.filter((i) => i.cat === cat).length;
    const pr = items.filter((i) => i.cat === cat && (i.rate !== null || i.model === "oss")).length;
    catSummaryRows.push([cellStr(cat), cellNum(all), cellNum(pr), cellFormula(`B${catSummaryRows.length + 1}-C${catSummaryRows.length + 1}`)]);
  }
  const totalsRow = catSummaryRows.length + 1;
  catSummaryRows.push([
    cellStr("Total", 2),
    cellFormula(`SUM(B3:B${totalsRow - 1})`, 2),
    cellFormula(`SUM(C3:C${totalsRow - 1})`, 2),
    cellFormula(`SUM(D3:D${totalsRow - 1})`, 2),
  ]);
  const summarySheet: Sheet = { name: "Categories", widths: [22, 15, 15, 15], rows: catSummaryRows };

  const ossRows: Cell[][] = [
    [cellStr("Verified Open-Source BI, Visualization & Notebook Repositories", 1)],
    [cellStr("Project", 2), cellStr("Category", 2), cellStr("SPDX License", 2), cellStr("Stars", 2), cellStr("Last Push", 2), cellStr("GitHub URL", 2)],
    ...oss.map((t) => [
      cellStr(t.name),
      cellStr(t.cat),
      cellStr(t.oss?.license || ""),
      cellNum(t.oss?.stars || 0),
      cellStr(t.oss?.pushedAt || ""),
      cellStr(t.url),
    ]),
  ];
  const ossSheet: Sheet = { name: "OpenSource", widths: [24, 18, 14, 10, 12, 46], rows: ossRows };

  const catList = mode === "pro" ? items : items.slice(0, 20);
  const fullCatalogRows: Cell[][] = [
    [cellStr(`Directory Catalog (${mode === "pro" ? `All ${items.length}` : "First 20 Preview"})`, 1)],
    [cellStr("Platform", 2), cellStr("Category", 2), cellStr("Model", 2), cellStr("Plan / Note", 2), cellStr("Official URL", 2), cellStr("Pricing URL", 2)],
    ...catList.map((t) => [
      cellStr(t.name),
      cellStr(t.cat),
      cellStr(t.model),
      cellStr(t.rate ? t.rate.planName : t.oss ? `${t.oss.license} · ${t.oss.stars} stars` : "Custom quote"),
      cellStr(t.url),
      cellStr(t.pricingUrl),
    ]),
  ];
  const catalogSheet: Sheet = { name: "Catalog", widths: [24, 18, 12, 26, 36, 40], rows: fullCatalogRows };

  return buildXlsxBytes([inputsSheet, modelSheet, summarySheet, ossSheet, catalogSheet]);
}
