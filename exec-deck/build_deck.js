/**
 * H&L Weekly Executive Deck — stop-gap generator (Creatio → HubSpot cutover period).
 *
 * Reads a weekly data file (data/wc-YYYY-MM-DD.json) and renders the 4-chapter deck
 * (SELL / DELIVER / KEEP / BUILD) in the established H&L house style:
 * Poppins · navy #12293A · teal #2C8394 · terracotta #B4552D · gold #C88A2E · green #3D8F5F.
 *
 * Design ethos (per HANDOFF.md §7): pace against the clock, no number without provenance,
 * and honest "not set up / not working / as at <date>" states — never a fabricated number.
 *
 * Usage:  node build_deck.js [data/wc-2026-09-14.json]
 */

const fs = require("fs");
const path = require("path");
const PptxGenJS = require("pptxgenjs");

const dataPath = process.argv[2] || path.join(__dirname, "data", "wc-2026-09-14.json");
const D = JSON.parse(fs.readFileSync(dataPath, "utf-8"));

// ---- tokens -----------------------------------------------------------------
const NAVY = "12293A", TEAL = "2C8394", TERRA = "B4552D", GOLD = "C88A2E", GREEN = "3D8F5F";
const BG = "F2F6F8", CARD = "FFFFFF", MUTED = "5E7280", FAINT = "8FA1AC", TRACK = "E2EAEE";
const TEAL_DK = "1C5765", TEAL_LT = "6FAEBB", TEAL_PALE = "E4F1F4", NA_GRAY = "C7D3DA";
const FONT = "Poppins";
const QTR = (D.week && D.week.quarter) || "Q3";
const PAGEW = 13.33, PAGEH = 7.5;
const CHAPTER = { 1: TEAL, 2: GREEN, 3: GOLD, 4: NAVY };
const CHAPTER_LABEL = { 1: "DID WE SELL?", 2: "DID WE DELIVER?", 3: "DID WE KEEP THEM?", 4: "BUILDING THE FUTURE?" };

const pres = new PptxGenJS();

// --only=N renders just slide N (1-based) into a standalone file; everything
// else is drawn into a sink that swallows the calls, so no slide code changes.
// Slides passed a name are "extra": they are left out of the main deck and
// rendered only by --only=<name>, which emits that one slide to its own file.
const ONLY = (() => { const a = process.argv.find((x) => x.startsWith("--only=")); return a ? a.split("=")[1] : null; })();
const SINK = new Proxy({}, { get: () => () => SINK });
function addSlide(name, extra) {
  if (ONLY) return name === ONLY ? pres.addSlide() : SINK;
  return extra ? SINK : pres.addSlide();
}
pres.defineLayout({ name: "WIDE", width: PAGEW, height: PAGEH });
pres.layout = "WIDE";
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };

const fmtK = (n) => (n == null ? "—" : "$" + Math.round(n / 1000) + "k");
const fmt$ = (n) => (n == null ? "—" : "$" + Math.round(n).toLocaleString("en-AU"));
const pct = (a, b) => Math.round((a / b) * 100);

function shadow() { return { type: "outer", color: "9AAAB5", blur: 6, offset: 2, angle: 90, opacity: 0.35 }; }

function card(s, x, y, w, h, fill = CARD) {
  s.addShape("roundRect", { x, y, w, h, rectRadius: 0.07, fill: { color: fill }, line: { type: "none" }, shadow: shadow() });
}

function motif(s, cx, cy, scale = 1) {
  const rings = [[0.46, TEAL_DK], [0.355, TEAL], [0.25, TEAL_LT], [0.145, TEAL_PALE]];
  rings.forEach(([r, c]) => {
    const rr = r * scale;
    s.addShape("ellipse", { x: cx - rr, y: cy - rr, w: rr * 2, h: rr * 2, fill: { color: c }, line: { type: "none" } });
  });
}

function header(s, title, dept, chapter, opts = {}) {
  s.background = { color: BG };
  s.addShape("rect", { x: 0, y: 0, w: PAGEW, h: 0.92, fill: { color: NAVY }, line: { type: "none" } });
  s.addShape("roundRect", { x: 0.42, y: 0.17, w: 0.8, h: 0.58, rectRadius: 0.09, fill: { color: CARD }, line: { type: "none" } });
  s.addText("H&L", { x: 0.42, y: 0.17, w: 0.8, h: 0.58, align: "center", valign: "middle", fontFace: FONT, fontSize: 15, bold: true, color: NAVY, isTextBox: true, margin: 0 });
  s.addText(title, { x: 1.42, y: 0.06, w: 7.9, h: 0.52, fontFace: FONT, fontSize: 23, bold: true, color: "FFFFFF", isTextBox: true, margin: 0, valign: "middle" });
  if (dept) s.addText(dept, { x: 1.44, y: 0.56, w: 7.7, h: 0.28, fontFace: FONT, fontSize: 10.5, color: TEAL_LT, isTextBox: true, margin: 0 });
  const pillY = opts.cutover ? 0.09 : 0.27;
  if (chapter) {
    const pillFill = chapter === 4 ? "24435C" : CHAPTER[chapter];
    s.addShape("roundRect", { x: 9.5, y: pillY, w: 2.15, h: 0.38, rectRadius: 0.19, fill: { color: pillFill }, line: { color: "FFFFFF", width: 0.75, transparency: 55 } });
    s.addText(`${chapter}  ·  ${CHAPTER_LABEL[chapter]}`, { x: 9.5, y: pillY, w: 2.15, h: 0.38, align: "center", valign: "middle", fontFace: FONT, fontSize: 8.5, bold: true, color: "FFFFFF", isTextBox: true, margin: 0 });
  }
  if (opts.cutover) {
    s.addShape("roundRect", { x: 9.5, y: 0.53, w: 2.15, h: 0.34, rectRadius: 0.17, fill: { color: TERRA }, line: { type: "none" } });
    s.addText("CUTOVER · NOW HUBSPOT", { x: 9.5, y: 0.53, w: 2.15, h: 0.34, align: "center", valign: "middle", fontFace: FONT, fontSize: 7.5, bold: true, color: "FFFFFF", isTextBox: true, margin: 0 });
  }
  motif(s, 12.35, 0.46, 1);
}

function sourcePill(s, text) {
  const full = "Source: " + text;
  const w = Math.min(0.3 + full.length * 0.068, 6.4);
  s.addShape("roundRect", { x: PAGEW - 0.45 - w, y: 7.12, w, h: 0.28, rectRadius: 0.13, fill: { color: NAVY }, line: { type: "none" } });
  s.addText(full, { x: PAGEW - 0.45 - w, y: 7.12, w, h: 0.28, align: "center", valign: "middle", fontFace: FONT, fontSize: 7, bold: true, color: "FFFFFF", isTextBox: true, margin: 0 });
}

function footnote(s, text, y = 7.12) {
  s.addText(text, { x: 0.45, y, w: 8.3, h: 0.28, fontFace: FONT, fontSize: 7.5, color: FAINT, isTextBox: true, margin: 0, valign: "middle" });
}

function kpi(s, x, y, w, h, label, value, sub, valColor = NAVY, valSize = 26) {
  card(s, x, y, w, h);
  s.addText(label, { x: x + 0.18, y: y + 0.1, w: w - 0.36, h: 0.3, fontFace: FONT, fontSize: 9.5, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  const subH = sub ? Math.min(0.46, h - 0.72) : 0;
  s.addText(value, { x: x + 0.16, y: y + 0.3, w: w - 0.32, h: Math.max(0.32, h - 0.34 - subH - 0.06), fontFace: FONT, fontSize: valSize, bold: true, color: valColor, isTextBox: true, margin: 0, valign: "middle" });
  if (sub) s.addText(sub, { x: x + 0.18, y: y + h - subH - 0.06, w: w - 0.36, h: subH, fontFace: FONT, fontSize: 7.8, color: MUTED, isTextBox: true, margin: 0, valign: "top" });
}

function cardTitle(s, x, y, text, w = 5) {
  s.addText(text, { x: x + 0.22, y: y + 0.12, w, h: 0.3, fontFace: FONT, fontSize: 12, bold: true, color: TEAL, isTextBox: true, margin: 0 });
}

function aiSummary(s, x, y, w, h, bullets, title = "AI SUMMARY") {
  card(s, x, y, w, h);
  cardTitle(s, x, y, title, w - 0.4);
  const runs = [];
  bullets.forEach((b, i) => {
    runs.push({ text: "•  ", options: { color: b.dot || TERRA, bold: true, fontSize: 9 } });
    if (b.lead) runs.push({ text: b.lead + (b.block ? "" : " "), options: { color: NAVY, bold: true, fontSize: 9, breakLine: !!b.block } });
    runs.push({ text: b.text, options: { color: b.muted ? FAINT : "3A4B57", fontSize: 9, breakLine: true, paraSpaceAfter: 8 } });
  });
  s.addText(runs, { x: x + 0.22, y: y + 0.46, w: w - 0.45, h: h - 0.6, fontFace: FONT, isTextBox: true, margin: 0, valign: "top" });
}

function progressBar(s, x, y, w, attainPct, pacePct, fillColor = TERRA) {
  s.addShape("roundRect", { x, y, w, h: 0.11, rectRadius: 0.05, fill: { color: TRACK }, line: { type: "none" } });
  const fw = Math.max(0.06, Math.min(1, attainPct / 100) * w);
  s.addShape("roundRect", { x, y, w: fw, h: 0.11, rectRadius: 0.05, fill: { color: fillColor }, line: { type: "none" } });
  if (pacePct != null) {
    const px = x + Math.min(1, pacePct / 100) * w;
    s.addShape("rect", { x: px - 0.011, y: y - 0.05, w: 0.022, h: 0.21, fill: { color: NAVY }, line: { type: "none" } });
  }
}

function statusChip(s, x, y, w, text, color, textColor = "FFFFFF") {
  s.addShape("roundRect", { x, y, w, h: 0.32, rectRadius: 0.16, fill: { color }, line: { type: "none" }, shadow: shadow() });
  s.addText(text, { x, y, w, h: 0.32, align: "center", valign: "middle", fontFace: FONT, fontSize: 8.5, bold: true, color: textColor, isTextBox: true, margin: 0 });
}

// =============================================================================
// 1 · COVER
// =============================================================================
{
  const s = addSlide();
  s.background = { color: NAVY };
  motif(s, 12.55, 0.55, 4.2);
  s.addShape("roundRect", { x: 0.95, y: 0.85, w: 1.15, h: 1.15, rectRadius: 0.16, fill: { color: CARD }, line: { type: "none" }, shadow: shadow() });
  s.addText("H&L", { x: 0.95, y: 0.85, w: 1.15, h: 1.15, align: "center", valign: "middle", fontFace: FONT, fontSize: 24, bold: true, color: NAVY, isTextBox: true, margin: 0 });
  s.addText("H&L Weekly Update", { x: 0.95, y: 3.0, w: 11.4, h: 1.15, fontFace: FONT, fontSize: 54, bold: true, color: "FFFFFF", isTextBox: true, margin: 0 });
  s.addText(D.week.label, { x: 0.98, y: 4.35, w: 9, h: 0.45, fontFace: FONT, fontSize: 18, bold: true, color: "FFFFFF", isTextBox: true, margin: 0 });
  s.addText("Generated: " + D.week.generated, { x: 0.98, y: 4.85, w: 9, h: 0.35, fontFace: FONT, fontSize: 11, color: TEAL_LT, isTextBox: true, margin: 0 });
  s.addShape("roundRect", { x: 0.98, y: 5.5, w: 5.0, h: 0.44, rectRadius: 0.22, fill: { color: TERRA }, line: { type: "none" } });
  s.addText(D.cutover.coverChip, { x: 0.98, y: 5.5, w: 5.0, h: 0.44, align: "center", valign: "middle", fontFace: FONT, fontSize: 9, bold: true, color: "FFFFFF", isTextBox: true, margin: 0 });
  s.addNotes("First weekly deck produced after the Creatio → HubSpot migration (live 8 Sep 2026). Slide 3 carries the cutover register; per-slide source pills carry the provenance.");
}

// =============================================================================
// 2 · AGENDA
// =============================================================================
{
  const s = addSlide();
  header(s, "Agenda", null, null);
  const cards = [
    { n: 1, c: TEAL, t: "DID WE SELL?", st: "Sales & partner motion", items: ["Target vs Invoiced — sales team roll-up", "AI-Infused Products — pipeline & conversion", "H&L Pay — partner motion"] },
    { n: 2, c: GREEN, t: "DID WE DELIVER?", st: "From signed to billed", items: ["Utilisation & Delivery Hours", "Won vs Invoiced & Retention"] },
    { n: 3, c: GOLD, t: "DID WE KEEP THEM?", st: "Support health", items: D.aiAgent.showSlide ? ["Backlog, ageing & first response", "AI Support Agent"] : ["Backlog, ageing & first response"] },
    { n: 4, c: NAVY, t: "BUILDING THE FUTURE?", st: "Product, AI & projects", items: [(D.roadmap.title || "Q3 Roadmap") + " · GTM Readiness", "AI Usage — adoption & activity", "Projects — portfolio status"] },
  ];
  cards.forEach((cfg, i) => {
    const x = 0.45 + i * 3.17, y = 1.5, w = 2.92, h = 4.9;
    s.addShape("rect", { x, y, w, h: 0.09, fill: { color: cfg.c }, line: { type: "none" } });
    card(s, x, y + 0.09, w, h - 0.09);
    s.addShape("ellipse", { x: x + w / 2 - 0.34, y: y + 0.55, w: 0.68, h: 0.68, fill: { color: cfg.c }, line: { type: "none" }, shadow: shadow() });
    s.addText(String(cfg.n), { x: x + w / 2 - 0.34, y: y + 0.55, w: 0.68, h: 0.68, align: "center", valign: "middle", fontFace: FONT, fontSize: 22, bold: true, color: "FFFFFF", isTextBox: true, margin: 0 });
    s.addText(cfg.t, { x: x + 0.1, y: y + 1.4, w: w - 0.2, h: 0.35, align: "center", fontFace: FONT, fontSize: 13.5, bold: true, color: NAVY, isTextBox: true, margin: 0 });
    s.addText(cfg.st, { x: x + 0.1, y: y + 1.75, w: w - 0.2, h: 0.3, align: "center", fontFace: FONT, fontSize: 10, bold: true, color: cfg.c === NAVY ? FAINT : cfg.c, isTextBox: true, margin: 0 });
    s.addShape("roundRect", { x: x + w / 2 - 0.35, y: y + 2.12, w: 0.7, h: 0.055, rectRadius: 0.02, fill: { color: TRACK }, line: { type: "none" } });
    s.addText(cfg.items.map((it, j) => ({ text: it, options: { bullet: j >= 0 ? { code: "2022" } : false, color: "3A4B57", fontSize: 9.5, breakLine: true, paraSpaceAfter: 10 } })),
      { x: x + 0.22, y: y + 2.35, w: w - 0.44, h: h - 2.6, fontFace: FONT, isTextBox: true, margin: 0, valign: "top" });
  });
}

// =============================================================================
// 3 · REPORTING CUTOVER (one-week special · shown only when D.cutover.showSlide)
// =============================================================================
if (D.cutover.showSlide) {
  const s = addSlide();
  header(s, "Reporting Cutover — Creatio → HubSpot", "All teams · this week's deck reads from the new sources", null);
  const kY = 1.08, kH = 1.12;
  kpi(s, 0.45, kY, 3.9, kH, "CREATIO EXTRACTS ENDED", "4 Sep", "last case / task / work-order export — history frozen", NAVY, 22);
  kpi(s, 4.55, kY, 3.9, kH, "HUBSPOT LIVE", "8 Sep", "support, sales & PS now read live from the portal", TEAL, 22);
  kpi(s, 8.65, kY, 4.23, kH, "THIS DECK", D.cutover.deckSeq, D.cutover.deckSeqNote, TERRA, 14);

  const tY = 2.36, rowH = 0.61;
  card(s, 0.45, tY, 12.43, rowH * D.cutover.register.length + 0.42);
  s.addText([
    { text: "AREA", options: { color: TEAL, bold: true, fontSize: 8.5 } },
  ], { x: 0.67, y: tY + 0.08, w: 2.5, h: 0.25, fontFace: FONT, isTextBox: true, margin: 0 });
  s.addText("OLD → NEW", { x: 3.25, y: tY + 0.08, w: 3.4, h: 0.25, fontFace: FONT, fontSize: 8.5, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  s.addText("STATUS", { x: 6.75, y: tY + 0.08, w: 1.3, h: 0.25, fontFace: FONT, fontSize: 8.5, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  s.addText("WHAT IT MEANS FOR THE NUMBERS", { x: 8.2, y: tY + 0.08, w: 4.4, h: 0.25, fontFace: FONT, fontSize: 8.5, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  const chipColor = { "LIVE": GREEN, "UPGRADE": TEAL, "BASIS CHANGE": GOLD, "LAGGED": GOLD, "NOT SET UP": TERRA, "AS BEFORE": "8CA0AC" };
  D.cutover.register.forEach((r, i) => {
    const y = tY + 0.38 + i * rowH;
    if (i > 0) s.addShape("rect", { x: 0.67, y: y - 0.03, w: 12.0, h: 0.008, fill: { color: TRACK }, line: { type: "none" } });
    s.addText(r.area, { x: 0.67, y, w: 2.5, h: rowH - 0.06, fontFace: FONT, fontSize: 9, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addText([{ text: r.old + "  ", options: { color: FAINT, fontSize: 8 } }, { text: "→  " + r.new, options: { color: NAVY, fontSize: 8, bold: true } }],
      { x: 3.25, y, w: 3.4, h: rowH - 0.06, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
    statusChip(s, 6.75, y + rowH / 2 - 0.19, 1.32, r.status, chipColor[r.status] || MUTED);
    s.addText(r.note, { x: 8.2, y, w: 4.45, h: rowH - 0.04, fontFace: FONT, fontSize: 7.3, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
  });
  footnote(s, "Week-on-week comparisons that cross the cutover are basis changes, not performance moves — treat levels as a new baseline where flagged.", 7.14);
  sourcePill(s, "cutover register · HANDOFF.md");
}

// =============================================================================
// 4 · EXECUTIVE SUMMARY
// =============================================================================
{
  const s = addSlide();
  header(s, "Executive Summary", null, null);
  const cells = [
    ["OVERALL PERFORMANCE & FINANCE SUMMARY", D.execSummary.finance],
    ["SALES & ACCOUNT MANAGEMENT SUMMARY", D.execSummary.sales],
    ["PROFESSIONAL SERVICES SUMMARY", D.execSummary.ps],
    ["SUPPORT SUMMARY", D.execSummary.support],
    ["PRODUCT", D.execSummary.product],
    ["AI USAGE SUMMARY", D.execSummary.aiUsage],
  ];
  cells.forEach(([title, line], i) => {
    const x = 0.45 + (i % 3) * 4.23, y = 1.25 + Math.floor(i / 3) * 2.75, w = 3.98, h = 2.55;
    card(s, x, y, w, h);
    s.addText(title, { x: x + 0.2, y: y + 0.14, w: w - 0.4, h: 0.42, fontFace: FONT, fontSize: 10.5, bold: true, color: TEAL, isTextBox: true, margin: 0 });
    s.addText([
      { text: "Team on track to target and why? ", options: { color: TEAL, fontSize: 9 } },
      { text: line, options: { color: "3A4B57", fontSize: 9, breakLine: true, paraSpaceAfter: 10 } },
      { text: "What's working well? ", options: { color: TEAL, fontSize: 9 } },
      { text: "xx", options: { color: "3A4B57", fontSize: 9, breakLine: true, paraSpaceAfter: 10 } },
      { text: "What's not? ", options: { color: TEAL, fontSize: 9 } },
      { text: "xx", options: { color: "3A4B57", fontSize: 9 } },
    ], { x: x + 0.2, y: y + 0.6, w: w - 0.4, h: h - 0.75, fontFace: FONT, isTextBox: true, margin: 0, valign: "top" });
  });
  footnote(s, "Commentary is leadership-editable — pre-filled lines are computed from this week's sources; 'xx' needs an owner's input");
}

// =============================================================================
// 5 · TARGET VS INVOICED (Finance file drop)
// =============================================================================
{
  const s = addSlide();
  const t = D.targetVsInvoiced;
  header(s, "Target vs Invoiced — Sales Team Roll-up", "Finance", 1);
  const pace = D.week.quarterPacePct;

  // headline cards
  card(s, 0.45, 1.1, 6.05, 1.28);
  s.addText(`NEW MRR — ${QTR} · OKR2 ${fmtK(t.mrr.okr2)} · team ${fmtK(t.mrr.team)}`, { x: 0.65, y: 1.2, w: 5.6, h: 0.26, fontFace: FONT, fontSize: 9.5, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  s.addText([{ text: fmtK(t.mrr.qtd), options: { fontSize: 24, bold: true, color: TERRA } }, { text: `  of ${fmtK(t.mrr.okr2)} target · register ${t.mrr.live ? "live" : "as at " + t.mrr.asAt}`, options: { fontSize: 9.5, color: MUTED } }],
    { x: 0.65, y: 1.46, w: 3.9, h: 0.42, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(t.mrr.netDeltaWk == null ? "refresh pending" : (t.mrr.netDeltaWk === 0 ? "nil net this wk" : `${t.mrr.netDeltaWk > 0 ? "▲ +" : "▼ −"}${fmt$(Math.abs(t.mrr.netDeltaWk))} net this wk`), { x: 3.95, y: 1.5, w: 2.45, h: 0.34, align: "right", fontFace: FONT, fontSize: 9.5, bold: true, color: t.mrr.netDeltaWk > 0 ? GREEN : (t.mrr.netDeltaWk < 0 ? TERRA : GOLD), isTextBox: true, margin: 0 });
  progressBar(s, 0.65, 2.08, 4.6, pct(t.mrr.qtd, t.mrr.okr2), pace);
  s.addText([{ text: `${pct(t.mrr.qtd, t.mrr.okr2)}%`, options: { bold: true, color: TERRA, fontSize: 10 } }, { text: ` · pace ${pace}%`, options: { color: FAINT, fontSize: 8 } }],
    { x: 5.35, y: 1.97, w: 1.1, h: 0.3, align: "right", fontFace: FONT, isTextBox: true, margin: 0 });

  card(s, 6.83, 1.1, 6.05, 1.28);
  s.addText(`HARDWARE — ${QTR} · OKR2 ${fmtK(t.hardware.okr2)} · team ${fmtK(t.hardware.team)}`, { x: 7.03, y: 1.2, w: 5.6, h: 0.26, fontFace: FONT, fontSize: 9.5, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  s.addText([{ text: fmtK(t.hardware.qtd), options: { fontSize: 24, bold: true, color: TERRA } }, { text: `  of ${fmtK(t.hardware.okr2)} target`, options: { fontSize: 9.5, color: MUTED } }],
    { x: 7.03, y: 1.46, w: 3.9, h: 0.42, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(t.hardware.deltaWk == null ? "refresh pending" : `▲ +${fmtK(t.hardware.deltaWk)} this wk`, { x: 10.4, y: 1.5, w: 2.25, h: 0.34, align: "right", fontFace: FONT, fontSize: 9.5, bold: true, color: t.hardware.deltaWk == null ? GOLD : GREEN, isTextBox: true, margin: 0 });
  progressBar(s, 7.03, 2.08, 4.6, pct(t.hardware.qtd, t.hardware.okr2), pace);
  s.addText([{ text: `${pct(t.hardware.qtd, t.hardware.okr2)}%`, options: { bold: true, color: TERRA, fontSize: 10 } }, { text: ` · pace ${pace}%`, options: { color: FAINT, fontSize: 8 } }],
    { x: 11.73, y: 1.97, w: 1.1, h: 0.3, align: "right", fontFace: FONT, isTextBox: true, margin: 0 });

  // member table
  const TX = 0.45, TW = 8.35, TY = 2.56, TH = 4.42;
  card(s, TX, TY, TW, TH);
  s.addText([{ text: `${QTR} BY MEMBER   `, options: { fontSize: 12, bold: true, color: TEAL } }, { text: `▮ pace mark = share of quarter elapsed (${pace}%)`, options: { fontSize: 8, color: FAINT } }],
    { x: TX + 0.22, y: TY + 0.12, w: TW - 0.44, h: 0.3, fontFace: FONT, isTextBox: true, margin: 0 });
  const cols = [
    { label: "MEMBER", x: 0.22, w: 1.5, align: "left" },
    { label: "TGT", x: 1.74, w: 0.52, align: "right" }, { label: "QTD", x: 2.30, w: 0.52, align: "right" },
    { label: "ATTAIN", x: 2.88, w: 1.00, align: "left" }, { label: "NET Δ WK", x: 3.82, w: 0.70, align: "right" },
    { label: "TGT", x: 4.58, w: 0.60, align: "right" }, { label: "QTD", x: 5.22, w: 0.66, align: "right" },
    { label: "ATTAIN", x: 5.94, w: 1.02, align: "left" }, { label: "Δ WK", x: 7.02, w: 1.08, align: "right" },
  ];
  s.addText(`NEW MRR ($/qtr) · register ${t.mrr.live ? "live" : t.mrr.asAt}`, { x: TX + 1.74, y: TY + 0.42, w: 2.78, h: 0.22, fontFace: FONT, fontSize: 8, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  s.addText(`HARDWARE ($/qtr) · extracts to ${t.extractTo}`, { x: TX + 4.58, y: TY + 0.42, w: 3.5, h: 0.22, fontFace: FONT, fontSize: 8, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  cols.forEach((c) => s.addText(c.label, { x: TX + c.x, y: TY + 0.66, w: c.w, h: 0.2, align: c.align, fontFace: FONT, fontSize: 7.5, bold: true, color: FAINT, isTextBox: true, margin: 0 }));
  const rows = t.members;
  const rH = 0.345;
  rows.forEach((m, i) => {
    const y = TY + 0.92 + i * rH;
    s.addShape("rect", { x: TX + 0.22, y: y + rH - 0.04, w: TW - 0.44, h: 0.007, fill: { color: TRACK }, line: { type: "none" } });
    const nameColor = m.name === "Unassigned" ? GOLD : NAVY;
    s.addText(m.name, { x: TX + 0.22, y, w: 1.5, h: rH, fontFace: FONT, fontSize: 9, color: nameColor, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(fmtK(m.mrrTgt), { x: TX + 1.74, y, w: 0.52, h: rH, align: "right", fontFace: FONT, fontSize: 8.5, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(m.mrrQtd >= 1000 ? fmtK(m.mrrQtd) : fmt$(m.mrrQtd), { x: TX + 2.30, y, w: 0.52, h: rH, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: TERRA, isTextBox: true, margin: 0, valign: "middle" });
    progressBar(s, TX + 2.92, y + rH / 2 - 0.05, 0.60, m.mrrTgt ? pct(m.mrrQtd, m.mrrTgt) : 0, pace);
    s.addText(m.mrrTgt ? `${pct(m.mrrQtd, m.mrrTgt)}%` : "—", { x: TX + 3.52, y, w: 0.36, h: rH, align: "right", fontFace: FONT, fontSize: 8, bold: true, color: TERRA, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(m.mrrDelta == null ? "—" : (m.mrrDelta === 0 ? "—" : (m.mrrDelta > 0 ? "+" : "−") + fmt$(Math.abs(m.mrrDelta)).slice(1)), { x: TX + 3.82, y, w: 0.70, h: rH, align: "right", fontFace: FONT, fontSize: 8.5, bold: !!m.mrrDelta, color: m.mrrDelta > 0 ? GREEN : (m.mrrDelta < 0 ? TERRA : FAINT), isTextBox: true, margin: 0, valign: "middle" });
    s.addText(m.hwTgt ? fmtK(m.hwTgt) : "—", { x: TX + 4.58, y, w: 0.60, h: rH, align: "right", fontFace: FONT, fontSize: 8.5, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(m.hwQtd != null ? fmtK(m.hwQtd) : "—", { x: TX + 5.22, y, w: 0.66, h: rH, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: TERRA, isTextBox: true, margin: 0, valign: "middle" });
    if (m.hwQtd != null && m.hwTgt) {
      progressBar(s, TX + 5.98, y + rH / 2 - 0.05, 0.62, pct(m.hwQtd, m.hwTgt), pace);
      s.addText(`${pct(m.hwQtd, m.hwTgt)}%`, { x: TX + 6.62, y, w: 0.36, h: rH, align: "right", fontFace: FONT, fontSize: 8, bold: true, color: TERRA, isTextBox: true, margin: 0, valign: "middle" });
    } else {
      s.addText("—", { x: TX + 5.94, y, w: 1.02, h: rH, align: "center", fontFace: FONT, fontSize: 8, color: FAINT, isTextBox: true, margin: 0, valign: "middle" });
    }
    s.addText((m.hwDelta == null || m.hwDelta === 0) ? "—" : (m.hwDelta < 0 ? "−" : "+") + (Math.abs(m.hwDelta) < 1000 ? fmt$(Math.abs(m.hwDelta)).slice(1) : fmtK(Math.abs(m.hwDelta)).slice(1)), { x: TX + 7.02, y, w: 1.08, h: rH, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: m.hwDelta > 0 ? GREEN : (m.hwDelta < 0 ? TERRA : FAINT), isTextBox: true, margin: 0, valign: "middle" });
  });
  const totY = TY + 0.92 + rows.length * rH + 0.04;
  s.addShape("rect", { x: TX + 0.22, y: totY - 0.05, w: TW - 0.44, h: 0.016, fill: { color: NAVY }, line: { type: "none" } });
  s.addText("SALES TEAM TOTAL", { x: TX + 0.22, y: totY, w: 1.5, h: 0.3, fontFace: FONT, fontSize: 9, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(fmtK(t.mrr.team), { x: TX + 1.74, y: totY, w: 0.52, h: 0.3, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(fmtK(t.mrr.qtd), { x: TX + 2.30, y: totY, w: 0.52, h: 0.3, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: TERRA, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(t.mrr.netDeltaWk == null ? "—" : (t.mrr.netDeltaWk > 0 ? "+" : "−") + fmt$(Math.abs(t.mrr.netDeltaWk)).slice(1), { x: TX + 3.82, y: totY, w: 0.70, h: 0.3, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: t.mrr.netDeltaWk >= 0 ? GREEN : TERRA, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(fmtK(t.hardware.team), { x: TX + 4.58, y: totY, w: 0.60, h: 0.3, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(fmtK(t.hardware.qtd), { x: TX + 5.22, y: totY, w: 0.66, h: 0.3, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: TERRA, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(`${pct(t.hardware.qtd, t.hardware.team)}%`, { x: TX + 5.94, y: totY, w: 1.02, h: 0.3, align: "center", fontFace: FONT, fontSize: 8.5, bold: true, color: TERRA, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(t.hardware.deltaWk == null ? "\u2014" : (t.hardware.deltaWk < 0 ? "\u2212" : "+") + fmtK(Math.abs(t.hardware.deltaWk)).slice(1), { x: TX + 7.02, y: totY, w: 1.08, h: 0.3, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: GREEN, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(`MRR = net new + expansion invoiced in ${QTR} (movement register, ${t.mrr.live ? "live" : "as at"} ${t.mrr.asAt}) · H&L Pay net new $` + t.hlPayNetNewMrr.toLocaleString() + "/mo is tracked separately and never sits inside core MRR", { x: TX + 0.22, y: totY + 0.32, w: TW - 0.44, h: 0.24, fontFace: FONT, fontSize: 7, color: FAINT, isTextBox: true, margin: 0 });

  const DOTS = { terra: TERRA, gold: GOLD, teal: TEAL, green: GREEN, faint: FAINT };
  const salesBullets = (t.bullets || []).map(([lead, text, c]) => ({ lead, text, dot: DOTS[c] || TERRA }));
  if (!salesBullets.length) {
    salesBullets.push(
      { lead: `${QTR} hardware stands at ${fmtK(t.hardware.qtd)} (${pct(t.hardware.qtd, t.hardware.okr2)}%)`, text: `against the ${fmtK(t.hardware.okr2)} OKR2 at a ${pace}% pace mark. ${t.hardwareNote}`, dot: TERRA },
      { lead: t.mrr.netDeltaWk ? `Net new MRR moved ${(t.mrr.netDeltaWk > 0 ? "+" : "−") + fmt$(Math.abs(t.mrr.netDeltaWk))} in the week.` : "Net new MRR did not move this week.", text: `${QTR} stands at ${fmt$(t.mrr.qtd)} — ${pct(t.mrr.qtd, t.mrr.okr2)}% of the ${fmtK(t.mrr.okr2)} OKR2 against a ${pace}% pace mark. ${t.mrr.deltaNote}`, dot: t.mrr.netDeltaWk > 0 ? TEAL : TERRA },
    );
  }
  salesBullets.push({ text: `HW = commissionable only, gross of discounts · attainment = invoiced, never closed-won · pace = ${D.week.quarterPaceNote}.`, muted: true, dot: FAINT });
  aiSummary(s, 9.0, 2.56, 3.88, 4.42, salesBullets);
  sourcePill(s, t.source);
}

// =============================================================================
// 6 · AI-INFUSED PRODUCTS — PIPELINE & CONVERSION
// =============================================================================
{
  const s = addSlide();
  const A = D.aiProducts;
  const usd = (a) => Math.round(a * A.fx);
  const US = (a) => "US$" + usd(a).toLocaleString();
  const AU = (a) => "A$" + Math.round(a).toLocaleString();
  header(s, "AI-Infused Products — Pipeline", "Sales & Product", 1, { cutover: true });

  kpi(s, 0.45, 1.08, 2.95, 1.2, "OPEN PIPELINE", US(A.openAud), `${AU(A.openAud)} · ${A.openDeals} deals not yet ordered`, NAVY, 24);
  kpi(s, 3.6, 1.08, 2.95, 1.2, "ORDER PLACED", US(A.placedAud), `${AU(A.placedAud)} · ${A.placedDeals} deals since 1 Jul`, GREEN, 24);
  kpi(s, 6.75, 1.08, 2.95, 1.2, "CLOSED LOST", US(A.lostAud), `${AU(A.lostAud)} · ${A.lostDeals} deals since 1 Jul`, TERRA, 24);
  kpi(s, 9.9, 1.08, 2.98, 1.2, "CONVERSION — OF CLOSED", `${A.convCount}%`, `${A.placedDeals} placed / ${A.lostDeals} lost by count · ${A.convValue}% by value`, TEAL, 24);

  // ---- stage flow, split order placed vs not -------------------------------
  const CX = 0.45, CY = 2.42, CW = 7.5, CH = 3.5;
  card(s, CX, CY, CW, CH);
  s.addText([{ text: "PIPELINE BY STAGE   ", options: { fontSize: 11.5, bold: true, color: TEAL } },
             { text: "converted at " + A.fx + " AUD→USD", options: { fontSize: 6.8, color: FAINT } }],
    { x: CX + 0.22, y: CY + 0.1, w: CW - 0.44, h: 0.24, fontFace: FONT, isTextBox: true, margin: 0 });
  const allV = A.stages.map((st) => st.aud), maxV = Math.max(...allV);
  const bx = CX + 1.55, bw = 4.1, rowH2 = Math.min(0.38, 1.9 / A.stages.length);
  A.stages.forEach((st, i) => {
    const y = CY + 0.46 + i * rowH2;
    const col = st.placed ? GREEN : st.lost ? TERRA : TEAL;
    s.addText(st.name, { x: CX + 0.28, y, w: 1.2, h: rowH2, fontFace: FONT, fontSize: 8.5, bold: true, color: st.lost ? MUTED : NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addShape("roundRect", { x: bx, y: y + 0.11, w: Math.max(0.06, (st.aud / maxV) * bw), h: 0.2, rectRadius: 0.08, fill: { color: col }, line: { type: "none" } });
    s.addText(US(st.aud), { x: bx + bw + 0.1, y, w: 0.95, h: rowH2, align: "right", fontFace: FONT, fontSize: 9, bold: true, color: col, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(`${st.deals} ${st.deals === 1 ? "deal" : "deals"}`, { x: bx + bw + 1.1, y, w: 0.72, h: rowH2, align: "right", fontFace: FONT, fontSize: 7.5, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
  });
  // divider between "not order placed" and "order placed"
  const opY = CY + 0.46 + A.stages.findIndex((st) => st.placed) * rowH2;
  s.addShape("rect", { x: CX + 0.28, y: opY - 0.025, w: CW - 0.56, h: 0.014, fill: { color: GREEN }, line: { type: "none" } });
  s.addText("▲  NOT ORDER PLACED", { x: CX + 3.9, y: opY - 0.2, w: 1.75, h: 0.17, align: "right", fontFace: FONT, fontSize: 6, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  s.addText("▼  ORDER PLACED", { x: CX + 3.9, y: opY + 0.03, w: 1.75, h: 0.17, align: "right", fontFace: FONT, fontSize: 6, bold: true, color: GREEN, isTextBox: true, margin: 0 });

  // ---- share bars: value and count -----------------------------------------
  const sbY = CY + 0.46 + A.stages.length * rowH2 + 0.16;
  s.addText("ORDER PLACED VS NOT — SHARE", { x: CX + 0.28, y: sbY, w: 3.0, h: 0.2, fontFace: FONT, fontSize: 8, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  const segs = [["Order placed", A.placedAud, A.placedDeals, GREEN], ["Still open", A.openAud, A.openDeals, TEAL], ["Closed lost", A.lostAud, A.lostDeals, TERRA]];
  const totV = A.placedAud + A.openAud + A.lostAud, totN = A.placedDeals + A.openDeals + A.lostDeals;
  [["BY VALUE", segs.map((x) => x[1]), totV], ["BY DEALS", segs.map((x) => x[2]), totN]].forEach(([lbl, vals, tot], ri) => {
    const y = sbY + 0.26 + ri * 0.34, x0 = CX + 1.55, w0 = 5.2;
    s.addText(lbl, { x: CX + 0.28, y, w: 1.2, h: 0.26, fontFace: FONT, fontSize: 7, bold: true, color: FAINT, isTextBox: true, margin: 0, valign: "middle" });
    let cx2 = x0;
    vals.forEach((v, i) => {
      const seg = Math.max(0.03, (v / tot) * w0);
      s.addShape("rect", { x: cx2, y: y + 0.05, w: seg, h: 0.18, fill: { color: segs[i][3] }, line: { type: "none" } });
      if (seg > 0.34) s.addText(Math.round((v / tot) * 100) + "%", { x: cx2, y: y + 0.03, w: seg, h: 0.22, align: "center", valign: "middle", fontFace: FONT, fontSize: 6.5, bold: true, color: "FFFFFF", isTextBox: true, margin: 0 });
      cx2 += seg + 0.02;
    });
  });
  let lx2 = CX + 3.55;
  segs.forEach((sg) => {
    s.addShape("rect", { x: lx2, y: sbY + 0.05, w: 0.1, h: 0.1, fill: { color: sg[3] }, line: { type: "none" } });
    s.addText(sg[0], { x: lx2 + 0.14, y: sbY, w: 1.0, h: 0.2, fontFace: FONT, fontSize: 6.3, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    lx2 += 1.2;
  });

  // ---- by product ----------------------------------------------------------
  const PX = 8.15, PW = 4.73;
  card(s, PX, CY, PW, 2.0);
  cardTitle(s, PX, CY, "BY PRODUCT", 4.2);
  ["PRODUCT", "OPEN", "PLACED", "LOST"].forEach((h2, i) => {
    const xs = [0.22, 2.35, 3.15, 3.95], ws = [2.05, 0.72, 0.72, 0.6];
    s.addText(h2, { x: PX + xs[i], y: CY + 0.42, w: ws[i], h: 0.18, align: i === 0 ? "left" : "right", fontFace: FONT, fontSize: 6.5, bold: true, color: FAINT, isTextBox: true, margin: 0 });
  });
  A.byProduct.forEach((p, i) => {
    const y = CY + 0.64 + i * 0.33;
    s.addText(p.name, { x: PX + 0.22, y, w: 2.05, h: 0.2, fontFace: FONT, fontSize: 7.5, bold: true, color: p.openAud || p.placedAud ? NAVY : FAINT, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(p.note, { x: PX + 0.22, y: y + 0.15, w: 2.1, h: 0.15, fontFace: FONT, fontSize: 5.3, color: FAINT, isTextBox: true, margin: 0 });
    [[p.openAud, 2.35, 0.72, TEAL], [p.placedAud, 3.15, 0.72, GREEN], [p.lostAud, 3.95, 0.6, TERRA]].forEach(([v, x, w2, c]) =>
      s.addText(v ? US(v) : "—", { x: PX + x, y, w: w2, h: 0.2, align: "right", fontFace: FONT, fontSize: 7.5, bold: !!v, color: v ? c : FAINT, isTextBox: true, margin: 0, valign: "middle" }));
  });

  card(s, PX, CY + 2.14, PW, 1.18);
  s.addText([{ text: "ANNUALISED VIEW", options: { fontSize: 9, bold: true, color: TEAL } }],
    { x: PX + 0.22, y: CY + 2.22, w: PW - 0.44, h: 0.22, fontFace: FONT, isTextBox: true, margin: 0 });
  s.addText(US(A.roamAnnualAud), { x: PX + 0.22, y: CY + 2.46, w: 1.75, h: 0.42, fontFace: FONT, fontSize: 18, bold: true, color: TEAL, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(`open ROAM pipeline at ×12 (${AU(A.roamAnnualAud)}) — the contract value behind the ${US(A.openAud)} of monthly lines`,
    { x: PX + 2.05, y: CY + 2.44, w: PW - 2.3, h: 0.5, fontFace: FONT, fontSize: 7, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(A.fxNote, { x: PX + 0.22, y: CY + 2.94, w: PW - 0.44, h: 0.3, fontFace: FONT, fontSize: 5.8, color: FAINT, isTextBox: true, margin: 0, valign: "top" });

  aiSummary(s, 0.45, 5.92, 12.43, 1.14, A.bullets ? A.bullets.map(([lead, text], k) => ({ lead, text, dot: [GREEN, TEAL, FAINT][k % 3], muted: k === 2 })) : [
    { lead: "Conversion is real but tiny.", text: `${A.placedDeals} orders placed since 1 Jul (${US(A.placedAud)}) against ${A.lostDeals} lost — ${A.convCount}% by count, ${A.convValue}% by value. All of it is ROAM; Sentinel has ${US(A.byProduct[1].openAud)} in play and no order yet.`, dot: GREEN },
    { lead: "The book is stuck mid-funnel:", text: `${US(A.stages[1].aud + A.stages[2].aud)} of the ${US(A.openAud)} open sits in Quote Sent and Negotiation across ${A.stages[1].deals + A.stages[2].deals} deals — the movement to chase is quote-to-order, not top-of-funnel.`, dot: TEAL },
    { text: A.caveats, muted: true, dot: FAINT },
  ]);
  sourcePill(s, A.source);
}


// =============================================================================
// 7 · H&L PAY — REFERRALS TO VALPAY
// =============================================================================
{
  const s = addSlide();
  const hp = D.hlPay, F = hp.flow;
  header(s, "H&L Pay", D.hlPay.deptLine, 1);
  kpi(s, 0.45, 1.06, 4.1, 1.12, "REFERRALS GIVEN — ALL-TIME", String(hp.referred), "tagged referred deals in the partner pipeline", NAVY);
  s.addText(hp.qtrNote, { x: 2.6, y: 1.14, w: 1.75, h: 0.2, align: "right", fontFace: FONT, fontSize: 7.5, bold: true, color: GOLD, isTextBox: true, margin: 0 });
  kpi(s, 4.7, 1.06, 4.1, 1.12, "REFERRED GMV — SIGNED", hp.signedGmv, `${hp.won} deals won · 2 venues live & billing`, TEAL);
  s.addText(`${hp.shareOfWins} of all wins`, { x: 6.85, y: 1.14, w: 1.75, h: 0.2, align: "right", fontFace: FONT, fontSize: 7.5, bold: true, color: GREEN, isTextBox: true, margin: 0 });
  kpi(s, 8.95, 1.06, 3.93, 1.12, "REFERRED — OPEN PIPELINE", hp.openPipe, `${hp.openDeals} referred deals in negotiation`, TEAL);

  const CX = 0.45, CY = 2.34, CW = 7.6, CH = 3.34;
  card(s, CX, CY, CW, CH);
  cardTitle(s, CX, CY, "IDENTIFIED BY H&L → REFERRED → SIGNED", 7.1);
  const fw = 1.5, fx0 = CX + 0.22, fy = CY + 0.44, fh = 0.62;
  hp.funnel.forEach((f, i) => {
    const x = fx0 + i * 1.38;
    s.addShape(i === 0 ? "homePlate" : "chevron", { x, y: fy, w: fw, h: fh, fill: { color: f.col }, line: { type: "none" } });
    s.addText(f.label, { x: x + (i === 0 ? 0.12 : 0.26), y: fy + 0.05, w: fw - 0.42, h: 0.16, fontFace: FONT, fontSize: 5.5, bold: true, color: "FFFFFF", isTextBox: true, margin: 0 });
    s.addText(f.value, { x: x + (i === 0 ? 0.12 : 0.26), y: fy + 0.2, w: fw - 0.42, h: 0.36, fontFace: FONT, fontSize: 16, bold: true, color: "FFFFFF", isTextBox: true, margin: 0, valign: "middle" });
    s.addText(f.cap, { x: x + (i === 0 ? 0.04 : 0.18), y: fy + fh + 0.02, w: fw - 0.2, h: 0.22, fontFace: FONT, fontSize: 5.5, color: FAINT, isTextBox: true, margin: 0, valign: "top" });
  });
  s.addText("REFERRAL FLOW — WHEN REFERRALS WERE GIVEN", { x: CX + 0.22, y: CY + 1.36, w: 3.6, h: 0.2, fontFace: FONT, fontSize: 8.5, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  s.addText(F.note, { x: CX + 3.8, y: CY + 1.36, w: 3.5, h: 0.2, align: "right", fontFace: FONT, fontSize: 5.8, color: FAINT, isTextBox: true, margin: 0 });
  s.addChart([
    { type: pres.ChartType.bar, data: [
        { name: "identified", labels: F.labels, values: F.identified },
        { name: "referred", labels: F.labels, values: F.referred }],
      options: { chartColors: ["24435C", TEAL], barGrouping: "clustered", barGapWidthPct: 45, barOverlapPct: -10 } },
    { type: pres.ChartType.line, data: [
        { name: "cumulative referred", labels: F.labels, values: F.cumulative }],
      options: { chartColors: [GOLD], lineSize: 2, lineSmooth: false, lineDataSymbolSize: 5 } },
  ], {
    x: CX + 0.18, y: CY + 1.58, w: CW - 0.42, h: CH - 1.82,
    catAxisLabelColor: NAVY, catAxisLabelFontSize: 7, catAxisLabelFontFace: FONT,
    valAxisLabelColor: FAINT, valAxisLabelFontSize: 6, valAxisLabelFontFace: FONT,
    valGridLine: { color: TRACK, size: 0.5 }, catGridLine: { style: "none" },
    showLegend: true, legendPos: "t", legendColor: MUTED, legendFontSize: 6.5, legendFontFace: FONT, showTitle: false,
  });

  const RX = 8.2, RW = 4.68;
  card(s, RX, CY, RW, CH);
  cardTitle(s, RX, CY, "WHO IS GIVING THE REFERRALS", 4.2);
  const rx = [0.22, 2.65, 3.35, 4.0], rw = [2.3, 0.6, 0.55, 0.5];
  ["REFERRER", "GIVEN", "WON", "GMV"].forEach((h2, i) => s.addText(h2, { x: RX + rx[i], y: CY + 0.44, w: rw[i], h: 0.18, align: i === 0 ? "left" : "right", fontFace: FONT, fontSize: 6.5, bold: true, color: FAINT, isTextBox: true, margin: 0 }));
  const maxGiven = Math.max(...hp.referrers.map((r) => r[1]));
  hp.referrers.forEach((r, i) => {
    const y = CY + 0.66 + i * 0.40;
    s.addText(r[0], { x: RX + rx[0], y, w: rw[0], h: 0.24, fontFace: FONT, fontSize: 8.5, bold: true, color: r[0] === "Unattributed" ? FAINT : NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addShape("rect", { x: RX + rx[0], y: y + 0.25, w: Math.max(0.06, (r[1] / maxGiven) * 2.2), h: 0.045, fill: { color: TEAL }, line: { type: "none" } });
    s.addText(String(r[1]), { x: RX + rx[1], y, w: rw[1], h: 0.24, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(String(r[2]), { x: RX + rx[2], y, w: rw[2], h: 0.24, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: r[2] ? GREEN : FAINT, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(String(r[3]), { x: RX + rx[3], y, w: rw[3], h: 0.24, align: "right", fontFace: FONT, fontSize: 8.5, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
  });
  s.addText(hp.footnote, { x: RX + 0.22, y: CY + CH - 0.26, w: RW - 0.44, h: 0.22, fontFace: FONT, fontSize: 5.8, color: FAINT, isTextBox: true, margin: 0, valign: "top" });

  aiSummary(s, 0.45, 5.78, 12.43, 1.24, [
    { lead: "Our referrals convert:", text: `${hp.referred} referred deals have produced ${hp.won} wins worth ${hp.signedGmv} GMV — ${hp.shareOfWins} of everything H&L Pay has signed — with ${hp.openPipe} more in negotiation. Flow: 6 (Jun) → 2 (Jul) → 5 (Aug), 27 YTD.`, dot: TERRA },
    { lead: "Identification is now tracked ahead of referral:", text: `${hp.identified} accounts flagged (${hp.identifiedDeals} unique venues) but only ${hp.identReferred} carry a referral date — converting identified into referred is the gap. Ho (13) and Bradford (11) identify; Bjorn has flagged 4 and referred none.`, dot: TEAL },
  ]);
  sourcePill(s, hp.source);
}



// =============================================================================
// 8 · UTILISATION & DELIVERY HOURS (billable utilisation + week-on-week restatement)
// =============================================================================
if (!D.psEconomics) {
  const s = addSlide();
  const u = D.utilisation;
  header(s, "Utilisation & Delivery Hours", "Professional Services", 2, { cutover: true });

  kpi(s, 0.45, 1.12, 3.98, 1.25, "BILLABLE UTILISATION", u.utilPct + "%",
      `${u.billedHours}h billed of ${u.availableHours}h available · target ${u.targetPct}% · ${u.restateNote}`, GOLD);
  kpi(s, 4.63, 1.12, 3.98, 1.25, "AVAILABLE HOURS — THIS WEEK", u.availableHours + "h",
      u.availableNote || (u.onLeave && u.onLeave.length ? `${u.staffCount} available × ${u.weekHours}h · ${u.onLeave.join(" and ")} on leave` : `${u.staffCount} people assigned to PS-pipeline tickets × ${u.weekHours}h standard week`), NAVY);
  kpi(s, 8.81, 1.12, 4.07, 1.25, "TIME-LOGGING COVERAGE", u.coveragePct + "%",
      `${u.itemsWithHours} of ${u.itemsCreated} PS items raised this week carry hours — utilisation reads low because logging is ramping, not because delivery stopped`, GOLD);

  const CY = 2.62;

  // ---- left: billable by employee -------------------------------------------
  const CX = 0.45, CW = 7.2, CH = 3.24;
  card(s, CX, CY, CW, CH);
  s.addText([{ text: "BILLABLE BY EMPLOYEE  ", options: { fontSize: 12, bold: true, color: TEAL } },
             { text: `hours logged against ${u.weekHours}h available each`, options: { fontSize: 7, color: FAINT } }],
    { x: CX + 0.22, y: CY + 0.12, w: CW - 0.44, h: 0.3, fontFace: FONT, isTextBox: true, margin: 0 });

  const EX = { name: 0.25, bar: 2.25, hrs: 5.05, pct: 6.05 };
  const BARW = 2.6;
  [["PS TEAM MEMBER", EX.name, 1.9, "left"], ["HOURS", EX.hrs, 0.9, "right"], ["UTIL %", EX.pct, 0.9, "right"]]
   .forEach(([t, x, w, al]) => s.addText(t, { x: CX + x, y: CY + 0.48, w, h: 0.2, align: al, fontFace: FONT, fontSize: 7, bold: true, color: FAINT, isTextBox: true, margin: 0 }));

  const ROWP = Math.min(0.26, (CH - 1.12) / (u.byEmployee.length + 1)), BARY = (ROWP - 0.065) / 2;
  const GRIDH = u.byEmployee.length * ROWP;
  [0, 20, 40, 60, 80, 100].forEach((t, i, arr) => {
    const tx = CX + EX.bar + (t / 100) * BARW, first = i === 0, last = i === arr.length - 1;
    s.addText(t + "%", { x: first ? tx : (last ? tx - 0.44 : tx - 0.22), y: CY + 0.46, w: 0.44, h: 0.2,
      align: first ? "left" : (last ? "right" : "center"), fontFace: FONT, fontSize: 6.5, bold: true, color: FAINT, isTextBox: true, margin: 0 });
    if (!first) s.addShape("rect", { x: tx, y: CY + 0.68, w: 0.006, h: GRIDH, fill: { color: TRACK }, line: { type: "none" } });
  });

  u.byEmployee.forEach((r, i) => {
    const y = CY + 0.72 + i * ROWP, zero = r[1] === 0;
    s.addText(r[0], { x: CX + EX.name, y, w: 1.95, h: ROWP, fontFace: FONT, fontSize: 8, bold: !zero, color: zero ? MUTED : NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addShape("roundRect", { x: CX + EX.bar, y: y + BARY, w: BARW, h: 0.065, rectRadius: 0.032, fill: { color: TRACK }, line: { type: "none" } });
    if (!zero) s.addShape("roundRect", { x: CX + EX.bar, y: y + BARY, w: Math.max(0.05, Math.min(1, r[3] / 100) * BARW), h: 0.065, rectRadius: 0.032, fill: { color: TEAL }, line: { type: "none" } });
    s.addText(zero ? "—" : r[1].toFixed(2) + "h", { x: CX + EX.hrs, y, w: 0.9, h: ROWP, align: "right", fontFace: FONT, fontSize: 8, bold: !zero, color: zero ? FAINT : TEAL, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(zero ? "no time logged" : r[3].toFixed(1) + "%", { x: CX + EX.pct, y, w: 0.9, h: ROWP, align: "right", fontFace: FONT, fontSize: zero ? 6 : 8, bold: !zero, color: zero ? FAINT : NAVY, isTextBox: true, margin: 0, valign: "middle" });
  });
  {
    const ty = CY + 0.72 + u.byEmployee.length * ROWP + 0.02;
    s.addShape("rect", { x: CX + EX.name, y: ty, w: CW - 0.5, h: 0.012, fill: { color: NAVY }, line: { type: "none" } });
    s.addText("TOTAL", { x: CX + EX.name, y: ty + 0.03, w: 1.95, h: ROWP, fontFace: FONT, fontSize: 8.5, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(u.availableCalc || `${u.staffCount} PS people × ${u.weekHours}h = ${u.availableHours}h available`, { x: CX + EX.bar, y: ty + 0.03, w: BARW, h: ROWP, fontFace: FONT, fontSize: 7, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(u.billedHours.toFixed(2) + "h", { x: CX + EX.hrs, y: ty + 0.03, w: 0.9, h: ROWP, align: "right", fontFace: FONT, fontSize: 9.5, bold: true, color: TEAL, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(u.utilPct.toFixed(1) + "%", { x: CX + EX.pct, y: ty + 0.03, w: 0.9, h: ROWP, align: "right", fontFace: FONT, fontSize: 9.5, bold: true, color: GOLD, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(u.staffBasis, { x: CX + 0.25, y: CY + CH - 0.36, w: CW - 0.5, h: 0.34, fontFace: FONT, fontSize: 5.8, color: FAINT, isTextBox: true, margin: 0, valign: "top" });
  }

  // ---- right top: billable by PS work ---------------------------------------
  const RX = 7.85, RW = 5.03, RH = 1.62;
  card(s, RX, CY, RW, RH);
  s.addText([{ text: "BILLABLE BY PS WORK  ", options: { fontSize: 11, bold: true, color: TEAL } },
             { text: "share of hours logged", options: { fontSize: 6.5, color: FAINT } }],
    { x: RX + 0.22, y: CY + 0.08, w: RW - 0.44, h: 0.24, fontFace: FONT, isTextBox: true, margin: 0 });
  [["SERVICE TYPE", 0.22, 1.5, "left"], ["HOURS", 3.4, 0.7, "right"], ["SHARE", 4.15, 0.66, "right"]]
    .forEach(([t, x, w, al]) => s.addText(t, { x: RX + x, y: CY + 0.34, w, h: 0.18, align: al, fontFace: FONT, fontSize: 6.8, bold: true, color: FAINT, isTextBox: true, margin: 0 }));
  const wMax = Math.max(...u.byWork.map((r) => r[1])) || 1;
  const ROWW = Math.min(0.19, (RH - 0.53 - 0.26) / u.byWork.length);
  u.byWork.forEach((r, i) => {
    const y = CY + 0.53 + i * ROWW, zero = r[1] === 0;
    s.addText(r[0], { x: RX + 0.22, y, w: 1.5, h: ROWW, fontFace: FONT, fontSize: 7, bold: !zero, color: zero ? MUTED : NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addShape("roundRect", { x: RX + 1.8, y: y + (ROWW - 0.06) / 2, w: 1.5, h: 0.06, rectRadius: 0.03, fill: { color: TRACK }, line: { type: "none" } });
    if (!zero) s.addShape("roundRect", { x: RX + 1.8, y: y + (ROWW - 0.06) / 2, w: Math.max(0.05, (r[1] / wMax) * 1.5), h: 0.06, rectRadius: 0.03, fill: { color: TEAL }, line: { type: "none" } });
    s.addText(zero ? "—" : r[1].toFixed(2) + "h", { x: RX + 3.4, y, w: 0.7, h: ROWW, align: "right", fontFace: FONT, fontSize: 7.5, bold: !zero, color: zero ? FAINT : TEAL, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(zero ? "none" : r[3].toFixed(1) + "%", { x: RX + 4.15, y, w: 0.66, h: ROWW, align: "right", fontFace: FONT, fontSize: zero ? 6 : 7.5, color: zero ? FAINT : MUTED, isTextBox: true, margin: 0, valign: "middle" });
  });
  {
    const ty = CY + 0.53 + u.byWork.length * ROWW + 0.02;
    s.addShape("rect", { x: RX + 0.22, y: ty, w: RW - 0.44, h: 0.012, fill: { color: NAVY }, line: { type: "none" } });
    s.addText("TOTAL", { x: RX + 0.22, y: ty + 0.02, w: 1.5, h: 0.2, fontFace: FONT, fontSize: 8, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(`${u.itemsWithHours} PS items carry time`, { x: RX + 1.8, y: ty + 0.02, w: 1.5, h: 0.2, fontFace: FONT, fontSize: 6.3, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(u.billedHours.toFixed(2) + "h", { x: RX + 3.4, y: ty + 0.02, w: 0.7, h: 0.2, align: "right", fontFace: FONT, fontSize: 8.5, bold: true, color: TEAL, isTextBox: true, margin: 0, valign: "middle" });
    s.addText("100%", { x: RX + 4.15, y: ty + 0.02, w: 0.66, h: 0.2, align: "right", fontFace: FONT, fontSize: 7.5, bold: true, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
  }

  // ---- right bottom: week on week -------------------------------------------
  const WY = CY + RH + 0.10, WH = 1.52, W = u.weekOnWeek;
  card(s, RX, WY, RW, WH);
  s.addText([{ text: "WEEK ON WEEK  ", options: { fontSize: 11, bold: true, color: TEAL } },
             { text: "as the weeks stand today", options: { fontSize: 6.5, color: FAINT } }],
    { x: RX + 0.22, y: WY + 0.07, w: RW - 0.44, h: 0.24, fontFace: FONT, isTextBox: true, margin: 0 });
  [["WEEK", 0.22, 1.05, "left"], ["ITEMS", 1.32, 0.5, "right"], ["HOURS NOW", 1.88, 0.85, "right"],
   ["UTIL", 2.79, 0.5, "right"], ["AS FIRST REPORTED", 3.35, 1.46, "right"]]
    .forEach(([t, x, w, al]) => s.addText(t, { x: RX + x, y: WY + 0.32, w, h: 0.18, align: al, fontFace: FONT, fontSize: 6.3, bold: true, color: FAINT, isTextBox: true, margin: 0 }));
  const WROW = Math.min(0.215, (WH - 0.86) / W.rows.length), WFS = WROW < 0.19 ? 7 : 7.5;
  W.rows.forEach((r, i) => {
    const y = WY + 0.52 + i * WROW;
    const restated = r.firstHours != null && Math.abs(r.hours - r.firstHours) > 0.01;
    s.addShape("rect", { x: RX + 0.22, y: y + WROW - 0.01, w: RW - 0.44, h: 0.006, fill: { color: TRACK }, line: { type: "none" } });
    s.addText(r.label + (r.current ? "  ●" : ""), { x: RX + 0.22, y, w: 1.05, h: WROW, fontFace: FONT, fontSize: WFS, bold: true, color: r.current ? TEAL : NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(String(r.items), { x: RX + 1.32, y, w: 0.5, h: WROW, align: "right", fontFace: FONT, fontSize: WFS, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(r.hours.toFixed(2) + "h", { x: RX + 1.88, y, w: 0.85, h: WROW, align: "right", fontFace: FONT, fontSize: WFS + 0.5, bold: true, color: TEAL, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(r.util.toFixed(1) + "%", { x: RX + 2.79, y, w: 0.5, h: WROW, align: "right", fontFace: FONT, fontSize: WFS + 0.5, bold: true, color: GOLD, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(r.firstHours == null ? "not reported" : (restated
        ? `${r.firstHours.toFixed(2)}h · ${r.firstUtil.toFixed(1)}%   ${r.hours > r.firstHours ? "▲ +" : "▼ −"}${Math.abs(r.hours - r.firstHours).toFixed(2)}h`
        : "first report"),
      { x: RX + 3.35, y, w: 1.46, h: WROW, align: "right", fontFace: FONT, fontSize: restated ? 6.1 : 6.3,
        bold: restated, color: restated ? (r.hours >= r.firstHours ? TERRA : GOLD) : FAINT, isTextBox: true, margin: 0, valign: "middle" });
  });
  s.addText(W.note, { x: RX + 0.22, y: WY + WH - 0.30, w: RW - 0.44, h: 0.26, fontFace: FONT, fontSize: 5.8, color: FAINT, isTextBox: true, margin: 0, valign: "top" });

  // ---- full-width summary ----------------------------------------------------
  aiSummary(s, 0.45, 5.94, 12.43, 1.12, [
    { lead: W.lead || "Every closed week keeps restating upward.", text: W.text || (() => { const pr = W.rows.filter((r) => !r.current); const p0 = pr[pr.length - 1]; return `${p0.label} went out at ${p0.firstHours.toFixed(2)}h (${p0.firstUtil}%) and now stands at ${p0.hours.toFixed(2)}h (${p0.util}%). This week's ${u.utilPct}% is a floor, not a result.`; })(), dot: TERRA },
    { lead: u.concLead || `Two people carry ${Math.round(((u.byEmployee[0][1] + u.byEmployee[1][1]) / u.billedHours) * 100)}% of the logged total — and one record carries the week.`, text: u.concText || `${u.byEmployee[0][0]} ${u.byEmployee[0][1].toFixed(2)}h; ${u.byEmployee[1][0]} ${u.byEmployee[1][1].toFixed(2)}h; ${u.byEmployee.filter((r) => r[1] === 0).length} logged nothing. Strip the largest record and utilisation is ${u.strippedPct}%.`, dot: GOLD },
  ]);
  sourcePill(s, u.source);
}






// =============================================================================
// 8b · PS TIME — where every hour sits (candidate replacement for the
// utilisation slide; emitted standalone with --only=ps-time)
// Structure per the PS time session: all time → utilised / non-utilised →
// billable / non-billable → chargeable / non-chargeable.
// =============================================================================
if (D.psTime) {
  const s = addSlide("ps-time", true);
  const P = D.psTime;
  header(s, "Utilisation & Delivery Hours", "Professional Services", 2);
  const PT_NAVY = "15233F", PT_BLUE = "2B4170", PT_GREY = "DCE3EC", PT_MINT = "D9F2EC", PT_CHIP = "17B3A0";
  const hrs = (v) => (v == null ? "—" : (Math.round(v * 10) / 10).toFixed(1) + "h");

  // ---- KPI row -------------------------------------------------------------
  const KN = P.kpis.length, KG = 0.2, KW = (12.43 - KG * (KN - 1)) / KN, KY = 1.08, KH = 1.05;
  P.kpis.forEach((k, i) => {
    const x = 0.45 + i * (KW + KG);
    card(s, x, KY, KW, KH);
    s.addShape("rect", { x: x + 0.18, y: KY + 0.13, w: 0.32, h: 0.045, fill: { color: PT_CHIP }, line: { type: "none" } });
    s.addText(k.label, { x: x + 0.18, y: KY + 0.2, w: KW - 0.3, h: 0.22, fontFace: FONT, fontSize: 8.5, bold: true, color: MUTED, isTextBox: true, margin: 0 });
    s.addText(k.value, { x: x + 0.16, y: KY + 0.42, w: KW - 0.3, h: 0.38, fontFace: FONT, fontSize: 22, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(k.sub, { x: x + 0.18, y: KY + 0.8, w: KW - 0.3, h: 0.2, fontFace: FONT, fontSize: 7.3, bold: !!k.tone, color: { good: GREEN, bad: TERRA }[k.tone] || FAINT, isTextBox: true, margin: 0, valign: "middle" });
  });

  // ---- the structure -------------------------------------------------------
  const X0 = 0.45, W = 12.43, Y0 = 2.3, GAP = 0.1, BAR = 0.36;
  const colW = (W - GAP * 3) / 4, colX = (i) => X0 + i * (colW + GAP);
  const bar = (x, y, w, name, note, val) => {
    s.addShape("roundRect", { x, y, w, h: BAR, rectRadius: 0.05, fill: { color: CARD }, line: { color: TRACK, width: 0.75 } });
    s.addText([{ text: name + "   ", options: { bold: true, color: NAVY, fontSize: 10 } }, { text: note, options: { color: FAINT, fontSize: 7.5 } }],
      { x: x + 0.14, y, w: w - 1.9, h: BAR, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(val, { x: x + w - 1.85, y, w: 1.72, h: BAR, align: "right", fontFace: FONT, fontSize: 9.5, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
  };
  const pct = (v, of) => (of ? Math.round((v / of) * 1000) / 10 + "%" : "");
  bar(X0, Y0, W, "All PS time", P.footnote, `${hrs(P.all.q)} of ${Math.round(P.availableQ).toLocaleString()}h available`);
  const Y1 = Y0 + BAR + GAP;
  bar(X0, Y1, colW * 3 + GAP * 2, "Utilised", "productive PS work", `${hrs(P.utilised.q)} · ${pct(P.utilised.q, P.availableQ)}`);
  const Y2 = Y1 + BAR + GAP;
  bar(X0, Y2, colW * 2 + GAP, "Billable", "for a client or partner", `${hrs(P.billable.q)} · ${pct(P.billable.q, P.availableQ)}`);

  const leafY = Y2 + BAR + GAP, leafH = 1.95;
  const leaf = (x, y, w, h, fill, chip, chipFill, chipText, name, desc, v, wk, dark) => {
    s.addShape("roundRect", { x, y, w, h, rectRadius: 0.06, fill: { color: fill }, line: { type: "none" }, shadow: dark ? shadow() : undefined });
    s.addShape("roundRect", { x: x + 0.14, y: y + 0.13, w: 1.0, h: 0.24, rectRadius: 0.12, fill: { color: chipFill }, line: { type: "none" } });
    s.addText(chip, { x: x + 0.14, y: y + 0.13, w: 1.0, h: 0.24, align: "center", valign: "middle", fontFace: FONT, fontSize: 6.5, bold: true, charSpacing: 2, color: chipText, isTextBox: true, margin: 0 });
    s.addText(name, { x: x + 0.14, y: y + 0.44, w: w - 0.28, h: 0.26, fontFace: FONT, fontSize: 11.5, bold: true, color: dark ? "FFFFFF" : NAVY, isTextBox: true, margin: 0 });
    s.addText(desc, { x: x + 0.14, y: y + 0.7, w: w - 0.28, h: 0.2, fontFace: FONT, fontSize: 7, italic: true, color: dark ? "C9D3E2" : MUTED, isTextBox: true, margin: 0 });
    s.addText(v, { x: x + 0.14, y: y + 0.88, w: w - 0.28, h: 0.36, fontFace: FONT, fontSize: v.length > 8 ? 12 : 20, bold: true, color: dark ? "FFFFFF" : NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(wk, { x: x + 0.14, y: y + 1.2, w: w - 0.28, h: 0.2, fontFace: FONT, fontSize: 7, color: dark ? "C9D3E2" : FAINT, isTextBox: true, margin: 0, valign: "middle" });
  };
  const flagH = 0.42, chH = leafH - flagH - GAP;
  leaf(colX(0), leafY, colW, chH, PT_NAVY, "REVENUE", PT_CHIP, "FFFFFF", "Chargeable", "Customer is invoiced", hrs(P.chargeable.q), `this week ${hrs(P.chargeable.wk)}`, true);
  leaf(colX(1), leafY, colW, chH, PT_BLUE, "COST", GOLD, NAVY, "Non-chargeable", "Logged, not invoiced", hrs(P.nonChargeable.q), `this week ${hrs(P.nonChargeable.wk)}`, true);
  // the billable hours with no chargeable flag yet, across both billable columns
  {
    const fx = colX(0), fy = leafY + chH + GAP, fw = colW * 2 + GAP;
    s.addShape("roundRect", { x: fx, y: fy, w: fw, h: flagH, rectRadius: 0.05, fill: { color: "F7EEDF" }, line: { color: GOLD, width: 0.75, dashType: "dash" } });
    s.addText([{ text: "Not yet flagged   ", options: { bold: true, color: NAVY, fontSize: 9.5 } },
               { text: P.unflaggedNote || "billable, chargeable flag still blank", options: { color: MUTED, fontSize: 7.3 } }],
      { x: fx + 0.14, y: fy, w: fw - 2.4, h: flagH, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(`${hrs(P.unflagged.q)} · ${P.unflagged.pct}% of billable`, { x: fx + fw - 2.35, y: fy, w: 2.22, h: flagH, align: "right", fontFace: FONT, fontSize: 9.5, bold: true, color: GOLD, isTextBox: true, margin: 0, valign: "middle" });
  }
  // non-billable: spans the billable bar row down
  {
    const nx = colX(2), ny = Y2, nh = leafY + leafH - Y2;
    s.addShape("roundRect", { x: nx, y: ny, w: colW, h: nh, rectRadius: 0.06, fill: { color: CARD }, line: { color: TRACK, width: 0.75 } });
    leaf(nx, ny, colW, nh, CARD, "INVESTMENT", PT_MINT, "0E8A79", "Non-billable", "Approved, no single client", hrs(P.nonBillable.q), P.nonBillable.note, false);
  }
  // non-utilised: spans from the utilised row down
  {
    const ux = colX(3), uy = Y1, uh = leafY + leafH - Y1;
    leaf(ux, uy, colW, uh, PT_GREY, "OVERHEAD", CARD, MUTED, "Non-utilised", "Not productive PS work", "Not logged yet", P.nonUtilised.note, false);
  }

  // ---- summary ---------------------------------------------------------------
  const SY = leafY + leafH + 0.14;
  aiSummary(s, 0.45, SY, 12.43, 7.04 - SY, P.bullets.map(([lead, text], k) => ({ lead, text, dot: [GOLD, TEAL, NAVY][k % 3] })));
  sourcePill(s, P.source);
}

// =============================================================================
// 8c · PS ECONOMICS — the P&L shortfall against partner commission and the
// hidden (billable, non-chargeable) work behind it. Emitted with --only=ps-economics.
// =============================================================================
if (D.psEconomics) {
  const s = addSlide("ps-economics");
  const E = D.psEconomics;
  header(s, E.title || "Utilisation & Delivery Hours", "Professional Services & Finance", 2);
  const C_REV = "1B8DA6", C_COST = "E0A458", C_NET = "C2562A";
  const k$ = (v) => (v == null ? "—" : v >= 1e6 ? "$" + (v / 1e6).toFixed(2) + "M" : "$" + Math.round(v / 1000) + "k");

  // ---- KPI row: this week, change from last week underneath -----------------
  const KN = E.kpis.length, KG = 0.15, KW = (12.43 - KG * (KN - 1)) / KN, KY = 1.08, KH = 1.0;
  // billable utilisation is the umbrella over the chargeable / non-chargeable
  // boxes: a pale panel ties the three together, the children carry a lighter accent
  const grp = E.kpis.map((k, i) => (k.group ? i : -1)).filter((i) => i >= 0);
  if (grp.length) {
    const gx = 0.45 + grp[0] * (KW + KG) - 0.05, gw = grp.length * KW + (grp.length - 1) * KG + 0.1;
    s.addShape("roundRect", { x: gx, y: KY - 0.05, w: gw, h: KH + 0.1, rectRadius: 0.09, fill: { color: TEAL_PALE }, line: { color: TEAL_LT, width: 0.75 } });
  }
  E.kpis.forEach((k, i) => {
    const x = 0.45 + i * (KW + KG);
    card(s, x, KY, KW, KH);
    s.addShape("rect", { x: x + 0.15, y: KY + 0.12, w: 0.3, h: 0.045, fill: { color: k.notSetUp ? NA_GRAY : k.group === "child" ? TEAL_LT : C_REV }, line: { type: "none" } });
    s.addText(k.label, { x: x + 0.15, y: KY + 0.18, w: KW - 0.25, h: 0.22, fontFace: FONT, fontSize: 7, bold: true, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    const runs = [{ text: k.value, options: { fontSize: k.notSetUp ? 13 : 20, bold: true, color: k.notSetUp ? FAINT : NAVY } }];
    if (k.side) runs.push({ text: "  " + k.side, options: { fontSize: k.side.length > 10 ? 7 : 9, bold: true, color: MUTED } });
    s.addText(runs, { x: x + 0.13, y: KY + 0.4, w: KW - 0.22, h: 0.36, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(k.sub, { x: x + 0.15, y: KY + 0.76, w: KW - 0.25, h: 0.18, fontFace: FONT, fontSize: 6.5, bold: !!k.tone, color: { good: GREEN, bad: TERRA, flat: MUTED }[k.tone] || FAINT, isTextBox: true, margin: 0, valign: "middle" });
  });

  // ---- left: PS P&L by month --------------------------------------------------
  const CX = 0.45, CY = 2.2, CW = 5.6, CH = 3.15;
  card(s, CX, CY, CW, CH);
  cardTitle(s, CX, CY, "PS P&L BY MONTH — 2026", 5.2);
  const net = E.revenue.map((r, i) => r - E.cost[i]);
  s.addChart([
    { type: pres.ChartType.bar, data: [
        { name: "Revenue", labels: E.months, values: E.revenue },
        { name: "Cost", labels: E.months, values: E.cost }],
      options: { chartColors: [C_REV, C_COST], barGrouping: "clustered", barGapWidthPct: 45 } },
    { type: pres.ChartType.line, data: [{ name: "Contribution", labels: E.months, values: net }],
      options: { chartColors: [C_NET], lineSize: 2.25, lineDataSymbol: "circle", lineDataSymbolSize: 6 } },
  ], {
    x: CX + 0.12, y: CY + 0.38, w: CW - 0.24, h: CH - 0.46,
    valAxisMinVal: E.valMin ?? -60000, valAxisMaxVal: E.valMax ?? 80000, valAxisMajorUnit: 20000, valAxisLabelFormatCode: '$#,##0,"k"',
    valAxisLabelColor: FAINT, valAxisLabelFontSize: 6.5, valAxisLabelFontFace: FONT, valGridLine: { color: TRACK, size: 0.5 },
    catAxisLabelColor: NAVY, catAxisLabelFontSize: 7.5, catAxisLabelFontFace: FONT, catAxisLabelPos: "low", catGridLine: { style: "none" },
    showLegend: true, legendPos: "t", legendColor: "3A4B57", legendFontSize: 7.5, legendFontFace: FONT, showTitle: false,
  });

  // ---- left lower: week on week by the Is Chargeable split ------------------
  {
    const W = E.wow, WX = CX, WY = CY + CH + 0.12, WW = CW, WH = 7.02 - WY;
    card(s, WX, WY, WW, WH);
    s.addText([{ text: "WEEK ON WEEK  ", options: { fontSize: 10, bold: true, color: TEAL } }, { text: "billable hours as the weeks stand today", options: { fontSize: 6.5, color: FAINT } }],
      { x: WX + 0.2, y: WY + 0.06, w: WW - 0.4, h: 0.24, fontFace: FONT, isTextBox: true, margin: 0 });
    const cols = [["WEEK", 0.2, 0.9, "left"], ["BILLABLE", 1.15, 0.7, "right"], ["CHARGEABLE", 1.95, 0.8, "right"], ["NON-CHARGEABLE", 2.85, 0.95, "right"], ["UTIL", 3.85, 0.5, "right"], ["FIRST REPORTED", 4.4, 1.0, "right"]];
    cols.forEach(([t, x, w, al]) => s.addText(t, { x: WX + x, y: WY + 0.32, w, h: 0.16, align: al, fontFace: FONT, fontSize: 5.8, bold: true, color: FAINT, isTextBox: true, margin: 0 }));
    const RW = Math.min(0.26, (WH - 0.55) / W.rows.length);
    W.rows.forEach((r, i) => {
      const y = WY + 0.5 + i * RW, d = r.billable - r.first, restated = Math.abs(d) > 0.01;
      if (i) s.addShape("rect", { x: WX + 0.2, y, w: WW - 0.4, h: 0.006, fill: { color: TRACK }, line: { type: "none" } });
      const cell = (t, x, w, al, o = {}) => s.addText(t, Object.assign({ x: WX + x, y, w, h: RW, align: al, fontFace: FONT, fontSize: 7.8, color: NAVY, isTextBox: true, margin: 0, valign: "middle" }, o));
      cell(r.label + (r.current ? " ●" : ""), 0.2, 0.9, "left", { bold: true, color: r.current ? TEAL : NAVY });
      cell(r.billable.toFixed(1) + "h", 1.15, 0.7, "right", { bold: true, color: TEAL });
      cell(r.yes ? r.yes.toFixed(1) + "h" : "—", 1.95, 0.8, "right", { color: r.yes ? NAVY : FAINT });
      cell(r.no ? r.no.toFixed(1) + "h" : "—", 2.85, 0.95, "right", { bold: !!r.no, color: r.no ? TERRA : FAINT });
      cell(r.util.toFixed(1) + "%", 3.85, 0.5, "right", { bold: true, color: GOLD });
      cell(restated ? `${r.first.toFixed(1)}h  ${d > 0 ? "▲ +" : "▼ −"}${Math.abs(d).toFixed(1)}h` : "first report", 4.4, 1.0, "right", { fontSize: 6.8, bold: restated, color: restated ? TERRA : FAINT });
    });
  }

  // ---- right: two compact tables side by side --------------------------------
  const RX = 6.25, RY = CY, TW = (6.63 - 0.12) / 2, TH = 2.85, RP = 0.165;
  const table = (x, title, heads, xs, ws, rows, note, total) => {
    card(s, x, RY, TW, TH);
    s.addText(title, { x: x + 0.18, y: RY + 0.1, w: TW - 0.36, h: 0.28, fontFace: FONT, fontSize: 9.5, bold: true, color: TEAL, isTextBox: true, margin: 0, valign: "middle" });
    heads.forEach((t, i) => s.addText(t, { x: x + xs[i], y: RY + 0.42, w: ws[i], h: 0.16, align: i ? "right" : "left", fontFace: FONT, fontSize: 5.6, bold: true, color: FAINT, isTextBox: true, margin: 0 }));
    rows.forEach((cells, ri) => {
      const y = RY + 0.6 + ri * RP;
      if (ri % 2 === 1) s.addShape("rect", { x: x + 0.1, y, w: TW - 0.2, h: RP, fill: { color: BG }, line: { type: "none" } });
      cells.forEach(([txt, col, bold], ci) => s.addText(txt, { x: x + xs[ci], y, w: ws[ci], h: RP, align: ci ? "right" : "left", fontFace: FONT, fontSize: 6.8, bold: !!bold, color: col || NAVY, isTextBox: true, margin: 0, valign: "middle" }));
    });
    if (total) {
      const y = RY + 0.6 + rows.length * RP + 0.03;
      s.addShape("rect", { x: x + 0.1, y: y - 0.015, w: TW - 0.2, h: 0.012, fill: { color: NAVY }, line: { type: "none" } });
      total.forEach(([txt, col], ci) => s.addText(txt, { x: x + xs[ci], y, w: ws[ci], h: RP, align: ci ? "right" : "left", fontFace: FONT, fontSize: 6.8, bold: true, color: col || NAVY, isTextBox: true, margin: 0, valign: "middle" }));
    }
    if (note) s.addText(note, { x: x + 0.18, y: RY + TH - 0.42, w: TW - 0.36, h: 0.38, fontFace: FONT, fontSize: 5.4, color: FAINT, isTextBox: true, margin: 0, valign: "top" });
  };
  // unrecognised PS revenue = non-chargeable hours (Is Chargeable = No) × the PS rate;
  // hours with no flag count as chargeable, so they are recognised
  const unrec = (h) => (h == null || h <= 0 ? "—" : "$" + Math.round(h * E.psRate).toLocaleString());
  table(RX, "PARTNERS — COMMISSION vs PS WORK", ["PARTNER", "COMM. JAN–SEP", "HRS Q4", "UNREC. REV"], [0.18, 1.0, 1.95, 2.45], [1.05, 0.85, 0.45, 0.62],
    // partner work is never charged to the customer (rev-share), so every partner hour is unrecognised
    E.partners.map(([n, c, h]) => [[n, c === 0 ? TERRA : NAVY, true], [c === 0 ? "$0" : k$(c), c === 0 ? FAINT : NAVY, true], [h == null ? "—" : h.toFixed(1) + "h", h == null ? FAINT : NAVY], [unrec(h == null ? h : Math.round(h * 10) / 10), h ? TERRA : FAINT, !!h]]),
    E.partnerNote,
    (() => { const c = E.partners.reduce((a, p) => a + (p[1] || 0), 0), h = E.partners.reduce((a, p) => a + (p[2] ? Math.round(p[2] * 10) / 10 : 0), 0);
      return [["TOTAL"], [k$(c)], [h.toFixed(1) + "h"], ["$" + Math.round(h * E.psRate).toLocaleString(), TERRA]]; })());
  table(RX + TW + 0.12, "KEY ACCOUNTS — PS WORK BUILT IN", ["ACCOUNT", "HRS Q4", "CHG.", "NON-CHG.", "UNREC. REV"], [0.18, 1.15, 1.6, 2.1, 2.5], [1.0, 0.45, 0.5, 0.42, 0.58],
    E.accounts.map(([n, h, y, nc]) => [[n, NAVY, true], [h.toFixed(1) + "h", NAVY, true], [y ? y.toFixed(1) + "h" : "—", y ? NAVY : FAINT], [nc ? nc.toFixed(1) + "h" : "—", nc ? TERRA : FAINT, !!nc], [unrec(nc), nc ? TERRA : FAINT, !!nc]]),
    E.accountNote,
    (() => { const sum = (i) => E.accounts.reduce((a, r) => a + (r[i] || 0), 0), nc = sum(3);
      return [["TOTAL"], [sum(1).toFixed(1) + "h"], [sum(2).toFixed(1) + "h"], [nc.toFixed(1) + "h", TERRA], [unrec(nc), TERRA]]; })());

  // ---- right lower: summary --------------------------------------------------
  const AY = RY + TH + 0.12;
  aiSummary(s, RX, AY, 6.63, 7.02 - AY, E.bullets.map(([lead, text], k) => ({ lead, text, dot: [TERRA, GOLD, TEAL][k % 3] })));
  sourcePill(s, E.source);
}

// =============================================================================
// 9 · CLOSED WON — NOT YET LIVE (PS delivery backlog; also emitted standalone)
// =============================================================================
if (D.notYetLive) {
  const s = addSlide("ps-not-yet-live", true);
  const N = D.notYetLive;
  header(s, "Closed Won — Not Yet Live", "Professional Services", 2);

  kpi(s, 0.45, 1.08, 3.05, 1.2, "WON, NOT YET BILLING", String(N.deals),
      `of the ${N.wonDeals} deals won with recurring revenue in 2026`, TERRA);
  kpi(s, 3.7, 1.08, 3.05, 1.2, "ARR AT STAKE", `$${Math.round(N.arr / 1000)}k`,
      `$${Math.round(N.mrr).toLocaleString("en-AU")}/mo signed and not invoiced`, TERRA);
  if (N.kpi3) kpi(s, 6.95, 1.08, 3.05, 1.2, N.kpi3[0], N.kpi3[1], N.kpi3[2], TERRA);
  else kpi(s, 6.95, 1.08, 3.05, 1.2, "OLDEST", `${N.oldestDays} Days`, N.oldestName, TERRA);
  if (N.kpi4) kpi(s, 10.2, 1.08, 2.68, 1.2, N.kpi4[0], N.kpi4[1], N.kpi4[2], GOLD);
  else kpi(s, 10.2, 1.08, 2.68, 1.2, "MEDIAN AGE", `${N.medianDays} Days`, "since close", NAVY);
  if (N.notes) s.addNotes(N.notes);

  // ---- the list --------------------------------------------------------------
  const LX = 0.45, LY = 2.42, LW = 7.3, LH = 4.48;
  card(s, LX, LY, LW, LH);
  s.addText([{ text: "WON WITH RECURRING REVENUE, NO INVOICE RAISED   ", options: { fontSize: 11, bold: true, color: TEAL } },
             { text: "matched on debtor ID and venue name", options: { fontSize: 6.5, color: FAINT } }],
    { x: LX + 0.22, y: LY + 0.12, w: LW - 0.44, h: 0.26, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
  const hasSt = N.rows.some((r) => r[5] !== undefined);
  // with a status column: venue, AM, closed, days, MRR, then the PS status
  const CP = hasSt ? { v: [0.22, 2.25], am: [2.5, 0.75], cl: [3.27, 0.5], dy: [3.77, 0.38], mr: [4.17, 0.68], st: [4.98, 2.15] }
                   : { v: [0.22, 3.0], am: [3.24, 1.5], cl: [4.78, 0.8], dy: [5.6, 0.5], mr: [6.14, 0.84] };
  const cols = [["VENUE", ...CP.v, "left"], [hasSt ? "AM" : "ACCOUNT MANAGER", ...CP.am, "left"], ["CLOSED", ...CP.cl, "left"],
                ["DAYS", ...CP.dy, "right"], ["MRR/MO", ...CP.mr, "right"]];
  if (hasSt) cols.push([N.statusHead || "STATUS", ...CP.st, "left"]);
  cols.forEach(([t2, dx, w, al]) => s.addText(t2, { x: LX + dx, y: LY + 0.44, w, h: 0.2, align: al, fontFace: FONT, fontSize: 6.8, bold: true, color: MUTED, isTextBox: true, margin: 0 }));
  const RP = Math.min(0.178, (LH - (N.restNote ? 1.3 : 1.1)) / N.rows.length);
  N.rows.forEach((r, i) => {
    const y = LY + 0.68 + i * RP;
    if (i % 2 === 1) s.addShape("rect", { x: LX + 0.14, y, w: LW - 0.28, h: RP, fill: { color: BG }, line: { type: "none" } });
    const old = r[3] > 90;
    s.addText(r[0], { x: LX + CP.v[0], y, w: CP.v[1], h: RP, fontFace: FONT, fontSize: 7.2, bold: old, color: old ? NAVY : MUTED, isTextBox: true, margin: 0, valign: "middle", fit: "shrink" });
    s.addText(r[1], { x: LX + CP.am[0], y, w: CP.am[1], h: RP, fontFace: FONT, fontSize: 7, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(r[2], { x: LX + CP.cl[0], y, w: CP.cl[1], h: RP, fontFace: FONT, fontSize: 7, color: FAINT, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(String(r[3]), { x: LX + CP.dy[0], y, w: CP.dy[1], h: RP, align: "right", fontFace: FONT, fontSize: 7.2, bold: true,
      color: r[3] > 180 ? TERRA : r[3] > 90 ? GOLD : MUTED, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(fmt$(r[4]), { x: LX + CP.mr[0], y, w: CP.mr[1], h: RP, align: "right", fontFace: FONT, fontSize: 7.2, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    if (hasSt) s.addText(r[5] || "—", { x: LX + CP.st[0], y, w: CP.st[1], h: RP, fontFace: FONT, fontSize: 6.6, color: r[5] ? NAVY : FAINT, isTextBox: true, margin: 0, valign: "middle", fit: "shrink" });
  });
  let tY = LY + 0.68 + N.rows.length * RP + 0.04;
  if (N.restNote) { s.addText(N.restNote, { x: LX + 0.22, y: tY, w: LW - 0.44, h: 0.2, fontFace: FONT, fontSize: 6.8, italic: true, color: MUTED, isTextBox: true, margin: 0, valign: "middle" }); tY += 0.22; }
  s.addShape("rect", { x: LX + 0.22, y: tY, w: LW - 0.44, h: 0.012, fill: { color: NAVY }, line: { type: "none" } });
  s.addText("TOTAL", { x: LX + 0.22, y: tY + 0.04, w: 2.0, h: 0.24, fontFace: FONT, fontSize: 8, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
  s.addText(fmt$(N.mrr) + "/mo", { x: LX + CP.mr[0] + CP.mr[1] - 1.68, y: tY + 0.04, w: 1.68, h: 0.24, align: "right", fontFace: FONT, fontSize: 8, bold: true, color: TERRA, isTextBox: true, margin: 0, valign: "middle" });

  // ---- ageing ---------------------------------------------------------------
  const RX = 7.95, RW = 4.93;
  card(s, RX, 2.42, RW, 1.45);
  cardTitle(s, RX, 2.42, "AGEING — DAYS SINCE CLOSE", 4.4);
  const maxB = Math.max(...N.ageing.map((b) => b[1]));
  N.ageing.forEach(([label, n2, v], i) => {
    const y = 2.42 + 0.46 + i * 0.22;
    s.addText(label, { x: RX + 0.22, y, w: 1.0, h: 0.2, fontFace: FONT, fontSize: 6.8, bold: true, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    const bw = Math.max(0.03, (n2 / maxB) * 1.75);
    s.addShape("rect", { x: RX + 1.3, y: y + 0.045, w: bw, h: 0.11, fill: { color: [GREEN, GOLD, TERRA, "7A3B21"][i] }, line: { type: "none" } });
    s.addText(`${n2} deal${n2 === 1 ? "" : "s"}`, { x: RX + 3.12, y, w: 0.76, h: 0.2, align: "right", fontFace: FONT, fontSize: 6.8, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(fmt$(v) + "/mo", { x: RX + 3.9, y, w: 0.81, h: 0.2, align: "right", fontFace: FONT, fontSize: 7, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
  });

  // ---- onboarding pipeline ---------------------------------------------------
  card(s, RX, 4.00, RW, 1.42);
  cardTitle(s, RX, 4.00, "ONBOARDING PIPELINE — OPEN", 4.4);
  const totO = N.onboarding.reduce((a, b) => a + b[1], 0);
  let ox = RX + 0.22;
  N.onboarding.forEach(([label, n2], i) => {
    const w = ((RW - 0.44) * n2) / totO;
    s.addShape("rect", { x: ox, y: 4.00 + 0.46, w: w - 0.04, h: 0.34, fill: { color: [TEAL_DK, TEAL, TEAL_LT][i] }, line: { type: "none" } });
    s.addText(String(n2), { x: ox, y: 4.00 + 0.46, w: w - 0.04, h: 0.34, align: "center", fontFace: FONT, fontSize: 11, bold: true, color: "FFFFFF", isTextBox: true, margin: 0, valign: "middle" });
    s.addText(label, { x: ox - 0.14, y: 4.00 + 0.84, w: w + 0.24, h: 0.2, align: "center", fontFace: FONT, fontSize: 5.5, bold: true, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    ox += w;
  });
  s.addText(N.onboardingNote, { x: RX + 0.22, y: 4.00 + 1.08, w: RW - 0.44, h: 0.28, fontFace: FONT, fontSize: 6.2, color: FAINT, isTextBox: true, margin: 0, valign: "top" });

  aiSummary(s, RX, 5.55, RW, 1.35, N.bullets.map(([lead, text], k) => ({ lead, text, dot: [TERRA, GOLD, TEAL][k % 3] })));
  footnote(s, N.footnote);
  sourcePill(s, N.source);
}

// =============================================================================
// 10 · WON VS INVOICED & RETENTION
// =============================================================================
{
  const s = addSlide("won-vs-invoiced");
  const w = D.wonVsInvoiced, M = w.monthly;
  header(s, "Won vs Invoiced & Retention", "Sales, Professional Services & Finance", 2);
  const WX = 0.45, WY = 1.1, WW = 7.35, WH = 3.15;
  card(s, WX, WY, WW, WH);
  s.addText([{ text: "NEW MRR — WON VS INVOICED BY MONTH · 2026   ", options: { fontSize: 11.5, bold: true, color: TEAL } },
             { text: M.seriesNote || "both series live", options: { fontSize: 6.8, color: M.seriesNote ? GOLD : GREEN } }],
    { x: WX + 0.22, y: WY + 0.1, w: WW - 0.44, h: 0.24, fontFace: FONT, isTextBox: true, margin: 0 });
  s.addChart(pres.ChartType.bar, [
    { name: "Won (HubSpot)", labels: M.labels, values: M.won },
    { name: "Invoiced (register)", labels: M.labels, values: M.invoiced },
  ], {
    x: WX + 0.2, y: WY + 0.36, w: WW - 0.44, h: WH - 0.78,
    barDir: "col", chartColors: [TEAL, GREEN], barGapWidthPct: 45, barOverlapPct: -10,
    catAxisLabelColor: NAVY, catAxisLabelFontSize: 8, catAxisLabelFontFace: FONT,
    valAxisLabelColor: FAINT, valAxisLabelFontSize: 6.5, valAxisLabelFontFace: FONT, valAxisFormatCode: '$#,##0',
    valGridLine: { color: TRACK, size: 0.5 }, catGridLine: { style: "none" },
    showLegend: true, legendPos: "t", legendColor: MUTED, legendFontSize: 7.5, legendFontFace: FONT, showTitle: false,
  });
  s.addText(M.note, { x: WX + 0.22, y: WY + WH - 0.38, w: WW - 0.44, h: 0.32, fontFace: FONT, fontSize: 6.2, color: FAINT, isTextBox: true, margin: 0, valign: "top" });

  const KX = 7.95, KW = 4.93;
  kpi(s, KX, 1.1, KW, 0.98, "AWAITING INVOICE — ARR", `$${w.awaitingArrK}k`, w.awaitingNote || `${w.awaitingDeals} of the ${w.wonDeals2026} deals won with software MRR in 2026 have no row on the register · Oscars Group is $155k of it`, GOLD, 20);
  kpi(s, KX, 2.18, KW, 0.98, `CHURNED ARR · ${w.churnFrom}`, w.churnedArrLabel, `${w.logosLost} logos · ${w.churnNote}`, TERRA, 20);
  kpi(s, KX, 3.26, KW, 0.99, `NET MRR MOVEMENT · ${QTR}`, `${w.netMrrQ3K < 0 ? "-" : "+"}$${Math.abs(w.netMrrQ3K)}k`, w.netMrrNote, TERRA, 20);

  const TX = 6.9, TY = 4.4, TW = 5.98, TH = 2.56;
  card(s, TX, TY, TW, TH);
  s.addText([{ text: "TOP 10 NOT INVOICED   ", options: { fontSize: 11, bold: true, color: TEAL } }, { text: "ARR — sums to the awaiting figure", options: { fontSize: 6.5, color: FAINT } }],
    { x: TX + 0.22, y: TY + 0.09, w: TW - 0.44, h: 0.26, fontFace: FONT, isTextBox: true, margin: 0 });
  const hasStatus = w.topNotInvoiced.some(r => r[5]);
  const cx2 = hasStatus ? [0.48, 2.0, 2.62, 3.25, 5.62] : [0.48, 3.0, 3.95, 4.75, 5.3];
  const cw2 = hasStatus ? [1.5, 0.6, 0.6, 0.4, 0.2] : [2.5, 0.9, 0.75, 0.5, 0.42];
  if (hasStatus) s.addText(w.statusHead || "STATUS", { x: TX + 3.78, y: TY + 0.36, w: 1.82, h: 0.18, fontFace: FONT, fontSize: 7, bold: true, color: FAINT, isTextBox: true, margin: 0 });
  ["CLIENT", "ARR", "MRR/mo", "WON", ""].forEach((h2, i) => s.addText(h2, { x: TX + cx2[i], y: TY + 0.36, w: cw2[i], h: 0.18, align: i === 0 ? "left" : "right", fontFace: FONT, fontSize: 7, bold: true, color: FAINT, isTextBox: true, margin: 0 }));
  w.topNotInvoiced.forEach((r, i) => {
    const y = TY + 0.56 + i * 0.192;
    s.addText(String(i + 1), { x: TX + 0.22, y, w: 0.22, h: 0.19, fontFace: FONT, fontSize: 7, color: FAINT, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(r[0], { x: TX + cx2[0], y, w: cw2[0], h: 0.19, fontFace: FONT, fontSize: 7.5, bold: i < 3, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(r[1], { x: TX + cx2[1], y, w: cw2[1], h: 0.19, align: "right", fontFace: FONT, fontSize: 7.5, bold: true, color: TERRA, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(r[2], { x: TX + cx2[2], y, w: cw2[2], h: 0.19, align: "right", fontFace: FONT, fontSize: 7.5, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(r[3], { x: TX + cx2[3], y, w: cw2[3], h: 0.19, align: "right", fontFace: FONT, fontSize: 7.5, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    if (hasStatus) s.addText(r[5] || "—", { x: TX + 3.78, y, w: 1.82, h: 0.19, fontFace: FONT, fontSize: 6.8, color: r[5] ? NAVY : FAINT, isTextBox: true, margin: 0, valign: "middle", fit: "shrink" });
    s.addText(r[4] ? "" : "◆", { x: TX + cx2[4], y, w: cw2[4], h: 0.19, align: "right", fontFace: FONT, fontSize: 7.5, bold: true, color: GOLD, isTextBox: true, margin: 0, valign: "middle" });
  });

  const AX = 0.45, AW = 6.3;
  card(s, AX, TY, AW, TH);
  cardTitle(s, AX, TY, "AI SUMMARY", 5.8);
  {
    const dots = [TERRA, GOLD, TEAL, TERRA];
    const runs = [];
    w.bullets.forEach(([lead, text], i) => {
      runs.push({ text: "•  ", options: { color: dots[i % dots.length], bold: true, fontSize: 8.5 } });
      runs.push({ text: lead + " ", options: { color: NAVY, bold: true, fontSize: 8.5 } });
      runs.push({ text, options: { color: "3A4B57", fontSize: 8.5, breakLine: true, paraSpaceAfter: 6 } });
    });
    runs.push({ text: w.listNote, options: { color: FAINT, fontSize: 7, breakLine: true } });
    s.addText(runs, { x: AX + 0.22, y: TY + 0.44, w: AW - 0.45, h: TH - 0.58, fontFace: FONT, isTextBox: true, margin: 0, valign: "top" });
  }
  footnote(s, "ARR = monthly MRR × 12 · matched on debtor ID and venue name", 7.06);
  sourcePill(s, w.source);
}



// =============================================================================
// 11 · BACKLOG (Creatio frozen at cutover · HubSpot after)
// =============================================================================
if (!D.supportFlow) {
  const s = addSlide();
  const b = D.backlog, AS = b.ageSeries;
  header(s, "Backlog", "Support", 3, { cutover: true });
  kpi(s, 0.45, 1.12, 2.95, 1.25, "OPEN BACKLOG", String(b.open), `as at ${b.asAt}`, TERRA);
  kpi(s, 3.6, 1.12, 2.95, 1.25, "OPEN PAST 30 DAYS", String(b.past30), "resolution overdue", TERRA);
  kpi(s, 6.75, 1.12, 2.95, 1.25, "MEDIAN TICKET AGE", `${b.medianAgeDays} Days`, "All open tickets", TERRA);
  kpi(s, 9.9, 1.12, 2.98, 1.25, "TOTAL CASES", b.totalCases.toLocaleString(), b.totalCasesNote, NAVY);

  const BANDS = ["0–7 days", "8–30 days", "31–90 days", "90+ days"];
  const BCOL = ["3D8F5F", "6FAEBB", "C88A2E", "7A3B21"];
  const CLOSEDCOL = "1C5765";
  const CX = 0.45, CY = 2.62, CW = 7.2, CH = 4.28;
  card(s, CX, CY, CW, CH);
  cardTitle(s, CX, CY, "OPEN BACKLOG BY AGE BAND vs CLOSED — WEEKLY", 6.4);

  // legend
  let lx = CX + 0.24;
  BANDS.forEach((bn, i) => {
    s.addShape("rect", { x: lx, y: CY + 0.45, w: 0.12, h: 0.12, fill: { color: BCOL[i] }, line: { type: "none" } });
    s.addText(bn, { x: lx + 0.15, y: CY + 0.4, w: 0.78, h: 0.22, fontFace: FONT, fontSize: 6.8, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
    lx += 0.9;
  });
  s.addShape("rect", { x: lx, y: CY + 0.45, w: 0.12, h: 0.12, fill: { color: CLOSEDCOL }, line: { type: "none" } });
  s.addText("closed in week", { x: lx + 0.15, y: CY + 0.4, w: 1.0, h: 0.22, fontFace: FONT, fontSize: 6.8, bold: true, color: CLOSEDCOL, isTextBox: true, margin: 0, valign: "middle" });

  // plot geometry
  const weeks = AS.creatio.map((r) => Object.assign({ grp: "c" }, r)).concat(AS.hubspot.map((r) => Object.assign({ grp: "h" }, r)));
  const nC = AS.creatio.length, nH = AS.hubspot.length, nW = weeks.length;
  const PX = CX + 0.62, PW = CW - 0.86, PY = CY + 0.95, PH = 2.42;
  const DIVW = 0.16, SLOT = (PW - DIVW) / nW;
  const BARW = Math.min(0.26, SLOT * 0.36), BGAP = 0.035;
  const MAXV = 800, base = PY + PH;
  const slotX = (i) => PX + i * SLOT + (i >= nC ? DIVW : 0);

  // gridlines + value axis
  [0, 200, 400, 600, 800].forEach((v) => {
    const y = base - (v / MAXV) * PH;
    s.addShape("rect", { x: PX - 0.06, y, w: PW + 0.06, h: 0.006, fill: { color: TRACK }, line: { type: "none" } });
    s.addText(String(v), { x: CX + 0.14, y: y - 0.08, w: 0.44, h: 0.16, align: "right", fontFace: FONT, fontSize: 6.2, color: FAINT, isTextBox: true, margin: 0 });
  });

  weeks.forEach((r, i) => {
    const x0 = slotX(i) + (SLOT - (BARW * 2 + BGAP)) / 2;
    // stacked open bars
    let yTop = base;
    r.bands.forEach((v, bi) => {
      const h = (v / MAXV) * PH;
      yTop -= h;
      s.addShape("rect", { x: x0, y: yTop, w: BARW, h, fill: { color: BCOL[bi] }, line: { type: "none" } });
      if (h > 0.13) s.addText(String(v), { x: x0, y: yTop + h / 2 - 0.07, w: BARW, h: 0.15, align: "center", fontFace: FONT, fontSize: 6, color: "FFFFFF", isTextBox: true, margin: 0 });
    });
    const tot = r.bands.reduce((a, c) => a + c, 0);
    s.addText(String(tot), { x: x0 - 0.05, y: yTop - 0.17, w: BARW + 0.1, h: 0.16, align: "center", fontFace: FONT, fontSize: 6.2, bold: true, color: NAVY, isTextBox: true, margin: 0 });
    // closed bar
    const cx2 = x0 + BARW + BGAP;
    if (r.closed == null) {
      s.addText("—", { x: cx2, y: base - 0.18, w: BARW, h: 0.16, align: "center", fontFace: FONT, fontSize: 7, color: FAINT, isTextBox: true, margin: 0 });
    } else {
      const h = (r.closed / MAXV) * PH;
      s.addShape("rect", { x: cx2, y: base - h, w: BARW, h, fill: { color: CLOSEDCOL }, line: { type: "none" } });
      s.addText(String(r.closed), { x: cx2 - 0.05, y: base - h - 0.17, w: BARW + 0.1, h: 0.16, align: "center", fontFace: FONT, fontSize: 6.2, bold: true, color: CLOSEDCOL, isTextBox: true, margin: 0 });
    }
    s.addText(r.wk, { x: slotX(i), y: base + 0.04, w: SLOT, h: 0.18, align: "center", fontFace: FONT, fontSize: 6.5, color: NAVY, isTextBox: true, margin: 0 });
  });
  s.addShape("rect", { x: PX - 0.06, y: base, w: PW + 0.06, h: 0.012, fill: { color: NAVY }, line: { type: "none" } });

  // cutover divider
  const dX = PX + nC * SLOT + DIVW / 2 - 0.011;
  s.addShape("rect", { x: dX, y: PY - 0.06, w: 0.022, h: PH + 0.06, fill: { color: TERRA }, line: { type: "none" } });
  s.addShape("roundRect", { x: dX - 0.5, y: CY + 0.68, w: 1.05, h: 0.22, rectRadius: 0.11, fill: { color: TERRA }, line: { type: "none" } });
  s.addText("CUTOVER 8 SEP", { x: dX - 0.5, y: CY + 0.68, w: 1.05, h: 0.22, align: "center", valign: "middle", fontFace: FONT, fontSize: 6, bold: true, color: "FFFFFF", isTextBox: true, margin: 0 });
  s.addText("CREATIO — FROZEN", { x: PX, y: base + 0.23, w: nC * SLOT, h: 0.2, align: "center", fontFace: FONT, fontSize: 6.5, bold: true, color: GOLD, isTextBox: true, margin: 0 });
  s.addText("HUBSPOT — LIVE", { x: PX + nC * SLOT + DIVW, y: base + 0.23, w: nH * SLOT, h: 0.2, align: "center", fontFace: FONT, fontSize: 6.5, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  s.addText(AS.note, { x: CX + 0.22, y: CY + CH - 0.46, w: CW - 0.44, h: 0.42, fontFace: FONT, fontSize: 6.2, color: FAINT, isTextBox: true, margin: 0, valign: "top" });

  const stg = b.stages || [];
  const SUMH = stg.length ? 3.05 : CH;
  aiSummary(s, 7.85, CY, 5.03, SUMH, b.bullets.map(([lead, text], k) => ({ lead, text, dot: [TERRA, GOLD, GREEN, TEAL][k % 4] })).concat([
    { text: b.footnote, muted: true, dot: FAINT },
  ]));

  // ---- open backlog by stage: the two pending states called out ----------------
  if (stg.length) {
    const SX = 7.85, SY = CY + SUMH + 0.13, SW = 5.03, SH = CY + CH - (CY + SUMH + 0.13);
    card(s, SX, SY, SW, SH);
    s.addText([{ text: `WHERE THE ${b.open} OPEN SIT   `, options: { fontSize: 9.5, bold: true, color: TEAL } },
               { text: "the two pending states are counted in", options: { fontSize: 6.3, color: FAINT } }],
      { x: SX + 0.22, y: SY + 0.1, w: SW - 0.44, h: 0.22, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
    const pad = 0.22, gap = 0.07, tw = (SW - pad * 2 - gap * 3) / 4, ty = SY + 0.36, th = 0.46;
    stg.forEach(([label, n, pend], i) => {
      const x = SX + pad + i * (tw + gap);
      s.addShape("rect", { x, y: ty, w: tw, h: th, fill: { color: pend ? "F7EEDF" : BG }, line: { type: "none" } });
      if (pend) s.addShape("rect", { x, y: ty, w: 0.035, h: th, fill: { color: GOLD }, line: { type: "none" } });
      s.addText(String(n), { x: x + 0.1, y: ty + 0.03, w: tw - 0.2, h: 0.24, align: "center", fontFace: FONT, fontSize: 14, bold: true,
        color: pend ? GOLD : NAVY, isTextBox: true, margin: 0, valign: "middle" });
      s.addText(label, { x: x + 0.03, y: ty + 0.27, w: tw - 0.06, h: 0.17, align: "center", fontFace: FONT, fontSize: label.length > 12 ? 5.4 : 6.2, bold: true,
        color: pend ? GOLD : MUTED, isTextBox: true, margin: 0, valign: "middle" });
    });
    s.addText(b.stagesNote, { x: SX + 0.22, y: ty + th + 0.05, w: SW - 0.44, h: 0.3, fontFace: FONT, fontSize: 6.4, color: MUTED, isTextBox: true, margin: 0, valign: "top" });
  }
  sourcePill(s, b.source);
}


// =============================================================================
// 11b · SUPPORT FLOW — new vs closed with net movement (candidate replacement
// for the backlog slide; emitted standalone with --only=support-flow)
// =============================================================================
if (D.supportFlow) {
  const s = addSlide("support-flow");
  const F = D.supportFlow;
  // chart palette, validated for colour-blind separation (dataviz validator)
  const SF_NEW = "1B8DA6", SF_CLOSED = "E0A458", SF_NET = "C2562A";
  const SF_STAGE = { "NEW": SF_NEW, "IN PROGRESS": "5B7C8A", "PENDING INTERNAL": SF_CLOSED, "PENDING EXTERNAL": SF_NET, "CUSTOMER REPLIED": GOLD };
  header(s, "Backlog", "Support", 3);

  // ---- KPI row: number first, one short line under it -----------------------
  const KN = F.kpis.length, KG = 0.2, KW = (12.43 - KG * (KN - 1)) / KN, KY = 1.12, KH = 1.15;
  F.kpis.forEach((k, i) => {
    const x = 0.45 + i * (KW + KG);
    card(s, x, KY, KW, KH);
    s.addShape("rect", { x: x + 0.18, y: KY + 0.14, w: 0.32, h: 0.045, fill: { color: k.notSetUp ? NA_GRAY : SF_NEW }, line: { type: "none" } });
    s.addText(k.label, { x: x + 0.18, y: KY + 0.22, w: KW - 0.3, h: 0.24, fontFace: FONT, fontSize: 8.5, bold: true, color: MUTED, isTextBox: true, margin: 0 });
    s.addText(k.value, { x: x + 0.16, y: KY + 0.46, w: KW - 0.3, h: 0.42, fontFace: FONT, fontSize: k.notSetUp ? 16 : 24, bold: true, color: k.notSetUp ? FAINT : NAVY, isTextBox: true, margin: 0, valign: "middle" });
    const tone = { good: GREEN, bad: TERRA, flat: MUTED }[k.tone] || FAINT;
    s.addText(k.sub, { x: x + 0.18, y: KY + 0.86, w: KW - 0.3, h: 0.22, fontFace: FONT, fontSize: 7.5, bold: !!k.tone, color: tone, isTextBox: true, margin: 0, valign: "middle" });
  });

  // ---- main chart: new vs closed bars, net movement line, one axis ---------
  const CX = 0.45, CY = 2.45, CW = 7.2, CH = 4.5;
  card(s, CX, CY, CW, CH);
  cardTitle(s, CX, CY, "NEW vs CLOSED — WEEKLY, WITH NET MOVEMENT", 6.6);
  const labels = F.weeks.map((w) => w.label);
  const net = F.weeks.map((w) => w.new - w.closed);
  const lo = Math.floor((Math.min(0, ...net) - 20) / 100) * 100;
  s.addChart([
    { type: pres.ChartType.bar, data: [
        { name: "New", labels, values: F.weeks.map((w) => w.new) },
        { name: "Closed", labels, values: F.weeks.map((w) => w.closed) }],
      options: { chartColors: [SF_NEW, SF_CLOSED], barGrouping: "clustered", barGapWidthPct: labels.length > 12 ? 35 : 60, barOverlapPct: labels.length > 12 ? 0 : -8 } },
    { type: pres.ChartType.line, data: [
        { name: "Net movement (new − closed)", labels, values: net }],
      options: { chartColors: [SF_NET], lineSize: 2.5, lineSmooth: false, lineDataSymbol: "circle", lineDataSymbolSize: labels.length > 12 ? 5 : 8 } },
  ], {
    x: CX + 0.15, y: CY + 0.42, w: CW - 0.3, h: CH - 0.82,
    valAxisMinVal: lo, valAxisMaxVal: 800, valAxisMajorUnit: 100,
    valAxisLabelColor: FAINT, valAxisLabelFontSize: 7, valAxisLabelFontFace: FONT, valGridLine: { color: TRACK, size: 0.5 },
    catAxisLabelColor: NAVY, catAxisLabelFontSize: 8, catAxisLabelFontFace: FONT, catAxisLabelPos: "low", catGridLine: { style: "none" },
    catAxisLabelFrequency: labels.length > 12 ? 2 : 1,
    showValue: labels.length <= 12, dataLabelFontSize: 7, dataLabelFontFace: FONT, dataLabelColor: "3A4B57",
    showLegend: true, legendPos: "t", legendColor: "3A4B57", legendFontSize: 8, legendFontFace: FONT, showTitle: false,
  });
  if (F.chartNote) s.addText(F.chartNote, { x: CX + 0.22, y: CY + CH - 0.36, w: CW - 0.44, h: 0.3, fontFace: FONT, fontSize: 6.3, color: FAINT, isTextBox: true, margin: 0, valign: "top" });

  // ---- right: where the open tickets sit, then the summary ------------------
  const SX = 7.85, SW = 5.03, SY = CY, SH = 1.55;
  card(s, SX, SY, SW, SH);
  s.addText([{ text: `WHERE THE ${F.stagesOpen ?? F.open} OPEN SIT`, options: { fontSize: 10, bold: true, color: TEAL } },
             ...(F.stagesAsAt ? [{ text: `   ${F.stagesAsAt}`, options: { fontSize: 6.5, color: FAINT } }] : [])],
    { x: SX + 0.22, y: SY + 0.1, w: SW - 0.44, h: 0.24, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
  const tot = F.stages.reduce((a, st) => a + st[1], 0);
  let bx = SX + 0.22;
  const BW = SW - 0.44;
  F.stages.forEach(([label, n]) => {
    const w = (n / tot) * BW;
    s.addShape("rect", { x: bx, y: SY + 0.42, w: Math.max(0.02, w - 0.02), h: 0.12, fill: { color: SF_STAGE[label] || MUTED }, line: { type: "none" } });
    bx += w;
  });
  const pad = 0.22, gap = 0.08, NS = Math.max(4, F.stages.length), tw = (SW - pad * 2 - gap * (NS - 1)) / NS, ty = SY + 0.66, th = 0.74;
  F.stages.forEach(([label, n], i) => {
    const x = SX + pad + i * (tw + gap), col = SF_STAGE[label] || MUTED;
    s.addShape("rect", { x, y: ty, w: tw, h: th, fill: { color: BG }, line: { type: "none" } });
    s.addShape("rect", { x, y: ty, w: tw, h: 0.05, fill: { color: col }, line: { type: "none" } });
    s.addText(String(n), { x, y: ty + 0.1, w: tw, h: 0.32, align: "center", fontFace: FONT, fontSize: 16, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    s.addText([{ text: label, options: { bold: true, color: MUTED, breakLine: true } }, { text: `${Math.round((n / tot) * 100)}%`, options: { color: FAINT } }],
      { x: x + 0.03, y: ty + 0.42, w: tw - 0.06, h: 0.28, align: "center", fontFace: FONT, fontSize: 5.8, isTextBox: true, margin: 0, valign: "middle" });
  });

  const AY = SY + SH + 0.13;
  aiSummary(s, SX, AY, SW, CY + CH - AY, F.bullets.map(([lead, text], k) => ({ lead, text, dot: [SF_NEW, SF_NET, NAVY][k % 3] })).concat([
    { text: F.footnote, muted: true, dot: FAINT },
  ]));
  sourcePill(s, F.source);
}

// =============================================================================
// 12 · AI SUPPORT AGENT (shown only when D.aiAgent.showSlide)
// =============================================================================
if (D.aiAgent.showSlide) {
  const s = addSlide();
  const a = D.aiAgent;
  header(s, "AI Support Agent", "Support", 3, { cutover: true });
  s.addText([
    { text: "Adoption basis: ", options: { color: FAINT, fontSize: 7.5 } },
    { text: `tickets closed this week (${D.week.range.replace(/^Mon /, "").replace(/ \d{4}$/, "").replace(" – Sun ", "–")}) with an AI draft in scope · voicemail/junk excluded · `, options: { color: MUTED, fontSize: 7.5, bold: true } },
    { text: "now read live from the HubSpot draft state machine (ai_draft_status) — Creatio all-time history frozen at cutover", options: { color: TEAL, fontSize: 7.5 } },
  ], { x: 0.45, y: 0.96, w: 12.4, h: 0.24, fontFace: FONT, isTextBox: true, margin: 0 });

  kpi(s, 0.45, 1.26, 2.95, 1.2, "APPROVED & SENT — THIS WEEK", String(a.week.sent), `${a.week.asIs} as-is · ${a.week.edited} edited`, GREEN);
  kpi(s, 3.6, 1.26, 2.95, 1.2, "REJECTED — THIS WEEK", String(a.week.rejected), "now measurable — separable from auto-clear for the first time", GOLD);
  kpi(s, 6.75, 1.26, 2.95, 1.2, "DRAFTED (IN SCOPE)", String(a.week.drafted), "on tickets closed this week", NAVY);
  kpi(s, 9.9, 1.26, 2.98, 1.2, "DECISION RATE — NEW", `${a.week.decisionRatePct}%`, `approved / (approved + rejected) = ${a.week.sent}/${a.week.sent + a.week.rejected} — the metric Creatio couldn't measure`, TEAL);

  kpi(s, 0.45, 2.62, 4.05, 1.2, "ADOPTION — APPROVED OF ALL DRAFTS", `${a.week.adoptionPct}%`, `${a.week.sent} of ${a.week.drafted} drafts in scope · since cutover (8 Sep): ${a.sinceCutover.adoptionPct}% (${a.sinceCutover.sent}/${a.sinceCutover.drafted}) · human-approved throughout`, TERRA);
  kpi(s, 4.7, 2.62, 4.05, 1.2, "CONFIDENCE — RIGHT FIRST TIME", `${a.week.confidencePct}%`, `${a.week.asIs} as-is of ${a.week.sent} approved · target 95% · small base this week`, GOLD);
  kpi(s, 8.95, 2.62, 3.93, 1.2, "OPEN QUEUE — NOT YET DECIDED", String(a.openQueue.pendingReview), `pending review on open tickets · +${a.openQueue.needsHuman} flagged needs-human`, TERRA);

  card(s, 0.45, 4.0, 12.43, 2.62);
  cardTitle(s, 0.45, 4.0, "HOW TO READ ADOPTION — POST-CUTOVER", 8);
  s.addText([
    { text: "•  ", options: { color: TEAL, bold: true, fontSize: 9 } },
    { text: `This week: ${a.week.drafted} in-scope drafts on closed tickets, ${a.week.sent} approved & sent (${a.week.asIs} as-is, ${a.week.edited} edited) = ${a.week.adoptionPct}% adoption. Every approved reply is human-reviewed — assisted resolution, not autonomous deflection.`, options: { color: "3A4B57", fontSize: 9, breakLine: true, paraSpaceAfter: 8 } },
    { text: "•  ", options: { color: GOLD, bold: true, fontSize: 9 } },
    { text: "The cutover upgrade: ", options: { color: NAVY, bold: true, fontSize: 9 } },
    { text: `ai_draft_status now distinguishes sent as-is / sent edited / rejected / pending review / needs human. Rejects are separable from auto-clears for the first time, so the true decision rate (${a.week.decisionRatePct}% this week, ${a.week.sent} of ${a.week.sent + a.week.rejected} decided drafts approved) is finally measurable — the number the old CRM export could never produce.`, options: { color: "3A4B57", fontSize: 9, breakLine: true, paraSpaceAfter: 8 } },
    { text: "•  ", options: { color: TERRA, bold: true, fontSize: 9 } },
    { text: "Comparisons: ", options: { color: NAVY, bold: true, fontSize: 9 } },
    { text: `Creatio all-time (${a.creatioAllTime.adoptionPct}% adoption, ${a.creatioAllTime.sent}/${a.creatioAllTime.drafted}) is frozen as the pre-cutover baseline — don't chain it with HubSpot weeks. ${a.week.needsHuman} closed tickets this week ended needs-human (drafts weak on complex technical fixes — knowledge-base gaps, not tone) and ${a.week.pendingOnClosed} closed with a draft still pending review: the review-queue habit is the adoption lever.`, options: { color: "3A4B57", fontSize: 9 } },
  ], { x: 0.67, y: 4.42, w: 12.0, h: 2.1, fontFace: FONT, isTextBox: true, margin: 0, valign: "top" });
  footnote(s, "Adoption = approved & sent / drafts in scope on closed tickets · confidence = sent as-is / approved · decision rate = approved / (approved + rejected)", 6.74);
  sourcePill(s, a.source);
}

// =============================================================================
// 13 · Q3 ROADMAP
// =============================================================================
{
  const s = addSlide();
  const r = D.roadmap;
  header(s, r.title || "Q3 Roadmap", "Product", 4);
  const legend = [[`${r.counts.done} Done`, GREEN], [`${r.counts.onTrack} On Track`, GOLD], [`${r.counts.notStarted} Not Started`, NA_GRAY], [`${r.counts.atRisk} At risk`, TERRA]];
  let lx = 0.45;
  legend.forEach(([t2, c]) => {
    s.addShape("ellipse", { x: lx, y: 1.08, w: 0.18, h: 0.18, fill: { color: c }, line: { type: "none" } });
    s.addText(t2, { x: lx + 0.24, y: 1.0, w: 1.6, h: 0.32, fontFace: FONT, fontSize: 11, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    lx += 0.35 + t2.length * 0.085 + 0.35;
  });
  s.addText("· 27 items across 6 sprints", { x: lx, y: 1.0, w: 2.6, h: 0.32, fontFace: FONT, fontSize: 9.5, color: FAINT, isTextBox: true, margin: 0, valign: "middle" });

  const gridX = 4.15, gridW = 8.73, colW2 = gridW / 6, rowY0 = 1.72, rowH2 = 0.192;
  r.sprints.forEach((sp2, i) => s.addText(sp2, { x: gridX + i * colW2, y: 1.38, w: colW2, h: 0.26, align: "center", fontFace: FONT, fontSize: 9, bold: true, color: TEAL, isTextBox: true, margin: 0 }));
  const STATUS_COLOR = { done: GREEN, ontrack: GOLD, notstarted: NA_GRAY, atrisk: TERRA };
  r.items.forEach((it, i) => {
    const [name, owner, st, s0, s1] = it;
    const y = rowY0 + i * rowH2;
    if (i % 2 === 0) s.addShape("rect", { x: 0.45, y, w: 12.43, h: rowH2, fill: { color: "FFFFFF" }, line: { type: "none" } });
    s.addText(name, { x: 0.5, y, w: 3.6, h: rowH2, fontFace: FONT, fontSize: 7.3, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    for (let c = 0; c < 6; c++) s.addShape("rect", { x: gridX + c * colW2, y: y + 0.02, w: 0.012, h: rowH2 - 0.03, fill: { color: TRACK }, line: { type: "none" } });
    const bx = gridX + s0 * colW2 + 0.03, bw = (s1 - s0 + 1) * colW2 - 0.06;
    s.addShape("roundRect", { x: bx, y: y + 0.022, w: bw, h: rowH2 - 0.05, rectRadius: 0.065, fill: { color: STATUS_COLOR[st], transparency: st === "notstarted" ? 25 : 0 }, line: { type: "none" } });
    s.addText(owner, { x: bx + 0.08, y: y + 0.008, w: bw - 0.12, h: rowH2 - 0.02, fontFace: FONT, fontSize: 6.5, bold: true, color: st === "notstarted" ? MUTED : "FFFFFF", isTextBox: true, margin: 0, valign: "middle" });
  });
  sourcePill(s, r.source);
}

// =============================================================================
// 14 · GTM READINESS
// =============================================================================
{
  const s = addSlide();
  const g = D.gtm;
  header(s, "GTM Readiness", "Product", 4);
  const RAG = { green: GREEN, amber: GOLD, red: TERRA, na: NA_GRAY };
  const hdrY = 1.1;
  s.addShape("roundRect", { x: 0.45, y: hdrY, w: 12.43, h: 0.5, rectRadius: 0.06, fill: { color: NAVY }, line: { type: "none" } });
  s.addText("PRODUCT", { x: 0.65, y: hdrY, w: 1.9, h: 0.5, fontFace: FONT, fontSize: 9, bold: true, color: "FFFFFF", isTextBox: true, margin: 0, valign: "middle" });
  const pillW = 1.06, pill0 = 2.75, pillGap = 1.13;
  g.dims.forEach((d2, i) => s.addText(d2, { x: pill0 + i * pillGap, y: hdrY + 0.04, w: pillW + 0.04, h: 0.44, align: "center", fontFace: FONT, fontSize: 5.8, bold: true, color: "FFFFFF", isTextBox: true, margin: 0, valign: "middle" }));
  g.rows.forEach((row, ri) => {
    const y = 1.78 + ri * 0.78;
    card(s, 0.45, y, 12.43, 0.66);
    s.addText(row.product, { x: 0.65, y, w: 2.0, h: 0.66, fontFace: FONT, fontSize: 11, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    row.pills.forEach(([owner, rag], i) => {
      statusChip(s, pill0 + i * pillGap, y + 0.17, pillW, owner, RAG[rag], rag === "na" ? MUTED : "FFFFFF");
    });
  });

  aiSummary(s, 0.45, 4.3, 6.6, 2.62, [
    { lead: "Launch scoreboard —", text: g.summary.scoreboard, dot: TEAL },
    { lead: "Red gates —", text: g.summary.redGates, dot: TERRA },
    { lead: "Who owns it —", text: g.summary.owners, dot: TEAL },
    { text: g.summary.footnote, muted: true, dot: FAINT },
  ], "GTM READINESS — AI SUMMARY");
  aiSummary(s, 7.25, 4.3, 5.63, 2.62, D.roadmap.notes.map(([lead, text]) => ({ lead, text, dot: GOLD })), "ROADMAP — AI SUMMARY");
  sourcePill(s, g.source);
}

// =============================================================================
// 15 · AI USAGE
// =============================================================================
{
  const s = addSlide();
  const ai = D.aiUsage, CM = ai.codeMatrix, BW = ai.byWeek, CO = ai.cowork;
  header(s, "AI Usage — Adoption & Activity", "IT", 4);
  kpi(s, 0.45, 1.08, 2.95, 1.2, "ACTIVE MEMBERS", `${ai.activeWeekly} of ${ai.allMembers}`, ai.activeSub || `weekly active · ${ai.daily} daily · ${ai.monthly} monthly`, NAVY);
  kpi(s, 3.6, 1.08, 2.95, 1.2, ai.locLabel || "LINES OF CODE — LAST WEEK", ai.locLastWeek.toLocaleString() + (ai.locWoWPct == null ? "" : " ▲"),
      ai.locWoWPct == null ? `${ai.locWeekEnding} · ${ai.locNote}` : `+${ai.locWoWPct}% WoW · ${ai.locWeekEnding}`, TEAL, 24);
  {
    const x = 6.75, y = 1.08, w2 = 6.13, h = 1.2;
    card(s, x, y, w2, h);
    s.addText("PLATFORM STICKINESS — SHARE OF MONTHLY USERS ACTIVE DAILY", { x: x + 0.18, y: y + 0.08, w: w2 - 0.36, h: 0.22, fontFace: FONT, fontSize: 8.5, bold: true, color: TEAL, isTextBox: true, margin: 0 });
    ai.stickiness.forEach(([name, v], i) => {
      const ry = y + 0.34 + i * 0.2;
      s.addText(name, { x: x + 0.18, y: ry, w: 1.15, h: 0.18, fontFace: FONT, fontSize: 7.5, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
      s.addShape("roundRect", { x: x + 1.45, y: ry + 0.04, w: 3.6, h: 0.1, rectRadius: 0.04, fill: { color: TRACK }, line: { type: "none" } });
      s.addShape("roundRect", { x: x + 1.45, y: ry + 0.04, w: Math.max(0.05, 3.6 * v / 100), h: 0.1, rectRadius: 0.04, fill: { color: TEAL }, line: { type: "none" } });
      s.addText(v + "%", { x: x + 5.15, y: ry, w: 0.75, h: 0.18, align: "right", fontFace: FONT, fontSize: 8, bold: true, color: TEAL, isTextBox: true, margin: 0, valign: "middle" });
    });
  }

  const CX = 0.45, CY = 2.42, CW = 8.2, CH = 3.7;
  card(s, CX, CY, CW, CH);
  cardTitle(s, CX, CY, "THE CODE PICTURE — WHO, BY MONTH · AND THE WEEKLY RHYTHM BENEATH IT", 7.6);
  const nameX = CX + 0.2, nameW = 1.55, colX = [CX + 1.8, CX + 2.98, CX + 4.16, CX + 5.34], colW = 1.15, totX = CX + 6.55, totW = 1.4;
  CM.months.forEach((mo, i) => s.addText(mo, { x: colX[i], y: CY + 0.42, w: colW, h: 0.2, align: "center", fontFace: FONT, fontSize: 8, bold: true, color: NAVY, isTextBox: true, margin: 0 }));
  s.addText("TOTAL", { x: totX, y: CY + 0.42, w: totW, h: 0.2, align: "right", fontFace: FONT, fontSize: 8, bold: true, color: NAVY, isTextBox: true, margin: 0 });
  const CMRP = Math.min(0.19, 1.92 / CM.rows.length);
  const maxC = Math.max(...CM.rows.flatMap((r) => r[1]));
  const tintC = (v) => { const f = v / maxC; return f > 0.7 ? "8FC3CC" : f > 0.45 ? "B5D9E0" : f > 0.2 ? "D4E9ED" : f > 0 ? "EDF5F7" : "FFFFFF"; };
  CM.rows.forEach((row, ri) => {
    const y = CY + 0.66 + ri * CMRP;
    s.addText(row[0], { x: nameX, y, w: nameW, h: CMRP - 0.01, fontFace: FONT, fontSize: 7.2, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
    row[1].forEach((v, i) => {
      if (v > 0) s.addShape("rect", { x: colX[i] + 0.03, y: y + 0.008, w: colW - 0.06, h: CMRP - 0.025, fill: { color: tintC(v) }, line: { type: "none" } });
      s.addText(v > 0 ? v.toLocaleString() : "—", { x: colX[i], y, w: colW, h: CMRP - 0.01, align: "center", valign: "middle", fontFace: FONT, fontSize: 6.8, color: v > 0 ? NAVY : FAINT, isTextBox: true, margin: 0 });
    });
    s.addText(row[1].reduce((a, b) => a + b, 0).toLocaleString(), { x: totX, y, w: totW, h: CMRP - 0.01, align: "right", fontFace: FONT, fontSize: 7, bold: true, color: MUTED, isTextBox: true, margin: 0, valign: "middle" });
  });
  const adY = CY + 0.66 + CM.rows.length * CMRP + 0.03;
  s.addShape("rect", { x: nameX, y: adY - 0.03, w: CW - 0.4, h: 0.012, fill: { color: NAVY }, line: { type: "none" } });
  s.addText("ALL DEVELOPERS", { x: nameX, y: adY, w: nameW, h: 0.22, fontFace: FONT, fontSize: 7.5, bold: true, color: NAVY, isTextBox: true, margin: 0, valign: "middle" });
  CM.allDevelopers.forEach((v, i) => s.addText(v.toLocaleString(), { x: colX[i], y: adY, w: colW, h: 0.22, align: "center", fontFace: FONT, fontSize: 7.5, bold: true, color: TEAL, isTextBox: true, margin: 0, valign: "middle" }));
  s.addText(CM.allDevelopers.reduce((a, b) => a + b, 0).toLocaleString(), { x: totX, y: adY, w: totW, h: 0.22, align: "right", fontFace: FONT, fontSize: 7.5, bold: true, color: TEAL, isTextBox: true, margin: 0, valign: "middle" });

  // BY WEEK strip
  const bwY = adY + 0.34;
  s.addText([{ text: "BY WEEK  ", options: { fontSize: 7.5, bold: true, color: NAVY } }, { text: "cell = one week", options: { fontSize: 6, color: FAINT } }],
    { x: nameX, y: bwY, w: nameW, h: 0.22, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
  const n = BW.valuesK.length, cellW = 6.15 / n, bx0 = CX + 1.8, maxW = Math.max(...BW.valuesK);
  BW.valuesK.forEach((v, i) => {
    const x = bx0 + i * cellW, f = v / maxW;
    const col = f > 0.85 ? TEAL : f > 0.6 ? "8FC3CC" : f > 0.4 ? "B5D9E0" : "D4E9ED";
    s.addShape("rect", { x: x + 0.02, y: bwY, w: cellW - 0.04, h: 0.24, fill: { color: col }, line: { type: "none" } });
    s.addText(v + "k", { x, y: bwY, w: cellW, h: 0.24, align: "center", valign: "middle", fontFace: FONT, fontSize: 6.2, bold: f > 0.85, color: f > 0.85 ? "FFFFFF" : NAVY, isTextBox: true, margin: 0 });
    s.addText(BW.labels[i], { x, y: bwY + 0.25, w: cellW, h: 0.16, align: "center", fontFace: FONT, fontSize: 5.5, color: FAINT, isTextBox: true, margin: 0 });
  });
  s.addText(BW.note, { x: nameX, y: CY + CH - 0.28, w: CW - 0.4, h: 0.22, fontFace: FONT, fontSize: 6, color: FAINT, isTextBox: true, margin: 0 });

  // Cowork panel
  const RX = 8.85, RW = 4.03;
  card(s, RX, CY, RW, CH);
  cardTitle(s, RX, CY, "COWORK — SESSIONS PER WEEK", 3.6);
  s.addText(`~${CO.perWkTotal}`, { x: RX + 0.2, y: CY + 0.42, w: 1.62, h: 0.6, fontFace: FONT, fontSize: String(CO.perWkTotal).length > 3 ? 26 : 30, bold: true, color: TEAL, isTextBox: true, margin: 0, valign: "middle" });
  s.addText([{ text: "team total / wk\n", options: { fontSize: 7.5, color: MUTED } }, { text: `~${CO.baseline} baseline`, options: { fontSize: 7, color: FAINT } }],
    { x: RX + 1.88, y: CY + 0.45, w: 1.95, h: 0.55, fontFace: FONT, isTextBox: true, margin: 0, valign: "middle" });
  CO.members.forEach((m, i) => {
    const y = CY + 1.12 + i * 0.21;
    s.addText(m[0], { x: RX + 0.2, y, w: 1.9, h: 0.22, fontFace: FONT, fontSize: 7.5, bold: i < 5, color: i < 5 ? NAVY : MUTED, isTextBox: true, margin: 0, valign: "middle" });
    const d = m[2];
    const arrow = d == null ? "new" : d > 0 ? `▲ +${d}` : d < 0 ? `▼ ${d}` : "—";
    s.addText(arrow, { x: RX + 2.15, y, w: 0.75, h: 0.22, align: "right", fontFace: FONT, fontSize: 6.8, bold: true, color: d == null ? FAINT : d > 0 ? GREEN : d < 0 ? TERRA : FAINT, isTextBox: true, margin: 0, valign: "middle" });
    s.addText(`~${m[1]}/wk`, { x: RX + 3.0, y, w: 0.83, h: 0.22, align: "right", fontFace: FONT, fontSize: 7.5, bold: true, color: TEAL, isTextBox: true, margin: 0, valign: "middle" });
  });
  s.addText(CO.note, { x: RX + 0.2, y: CY + CH - 0.3, w: RW - 0.4, h: 0.26, fontFace: FONT, fontSize: 6, color: FAINT, isTextBox: true, margin: 0, valign: "top" });

  aiSummary(s, 0.45, 6.2, 12.43, 0.86, [
    { lead: ai.summaryLead || `${ai.activeWeekly} of ${ai.allMembers} active weekly (${ai.daily} daily)`, text: ai.summaryText || `Cowork is the stickiest surface at ${ai.stickiness[1][1]}% DAU/MAU. Code output is ${ai.sepTotal.toLocaleString()} lines, ${ai.sepToDate[0][1].toLocaleString()} of them ${ai.sepToDate[0][0]}. ${ai.coworkNote}`, dot: TEAL },
  ]);
  sourcePill(s, ai.source);
}


// =============================================================================
// 16 · PROJECTS — PORTFOLIO STATUS
// =============================================================================
if (D.projects.showSlide !== false) {
  const s = addSlide();
  const p = D.projects;
  header(s, "Projects — Portfolio Status", null, 4);
  ["PROJECT", "STATUS", "CURRENT STATE", "ROADBLOCK"].forEach((h2, i) => {
    const xs = [0.85, 4.95, 6.35, 9.75];
    s.addText(h2, { x: xs[i], y: 1.05, w: 3, h: 0.26, fontFace: FONT, fontSize: 9, bold: true, color: TEAL, isTextBox: true, margin: 0 });
  });
  const STATUS = { "DONE": TEAL, "WATCH": GOLD, "ON TRACK": GREEN };
  p.rows.forEach((r, i) => {
    const y = 1.42 + i * 1.36;
    card(s, 0.6, y, 12.13, 1.22);
    s.addText(r.name, { x: 0.85, y: y + 0.12, w: 3.9, h: 0.34, fontFace: FONT, fontSize: 13, bold: true, color: NAVY, isTextBox: true, margin: 0 });
    s.addText(r.phase, { x: 0.85, y: y + 0.5, w: 3.9, h: 0.26, fontFace: FONT, fontSize: 8.5, color: FAINT, isTextBox: true, margin: 0 });
    s.addText("Owner " + r.owner, { x: 0.85, y: y + 0.82, w: 3.9, h: 0.26, fontFace: FONT, fontSize: 8, color: FAINT, isTextBox: true, margin: 0 });
    statusChip(s, 4.95, y + 0.32, 1.25, r.status, STATUS[r.status] || MUTED);
    s.addText(r.state, { x: 6.35, y: y + 0.12, w: 3.25, h: 1.0, fontFace: FONT, fontSize: 8.5, color: "3A4B57", isTextBox: true, margin: 0, valign: "top" });
    s.addText(r.roadblock, { x: 9.75, y: y + 0.12, w: 2.85, h: 1.0, fontFace: FONT, fontSize: 8, color: TERRA, isTextBox: true, margin: 0, valign: "top" });
  });
  footnote(s, "Current state = next action from the weekly meeting record · roadblock = flagged risks · Operating Model Update not yet a tracked project — add it to the record to appear here.", 7.0);
}

// -----------------------------------------------------------------------------
const wcDate = new Date(D.week.wc + "T00:00:00Z");
const outName = `H&L Weekly Update - WC ${wcDate.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][wcDate.getUTCMonth()]} ${wcDate.getUTCFullYear()}.pptx`;
const ONLY_NAME = { "ps-not-yet-live": "PS - Closed Won Not Yet Live", "ps-time": "PS Utilisation - Where Every Hour Sits", "ps-economics": "PS Utilisation & Delivery Hours", "won-vs-invoiced": "Won vs Invoiced", "support-flow": "Support Backlog" };
const outFile = ONLY
  ? `H&L ${ONLY_NAME[ONLY] || ONLY} - WC ${wcDate.getUTCDate()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][wcDate.getUTCMonth()]} ${wcDate.getUTCFullYear()}.pptx`
  : outName;
const outPath = path.join(__dirname, "output", outFile);
pres.writeFile({ fileName: outPath }).then(() => console.log("written:", outPath));
