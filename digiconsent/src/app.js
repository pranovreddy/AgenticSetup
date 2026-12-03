/* ------------------------------------------------------------------
   DigiConsent complaints, brief version.

   Flow: choose Message or Call -> add a screenshot -> the screenshot is
   scanned and the messages / calls in it are listed -> pick one (skipped
   when there is only one) -> reason -> optional comment -> optional
   consent revoke -> Submit -> complaint receipt with the agent working
   the case to a decision.

   Reasons and processing labels follow DigiConsent-PWA-Complaint-Brief.md.
   Motion follows "Consent OS - Agent Loaders": blue working, green done,
   amber waiting; the particle blob is the one recurring character.

   The screenshot reading, the record checks and the sender
   acknowledgements are SIMULATED: see ITEMS, buildPlan() and outcome().

   Edit this file or app.css, then run:  python3 build.py
------------------------------------------------------------------- */
const E = React.createElement;
const { useState, useEffect, useRef } = React;
const h = E;
const RM = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

/* ---- icons (stroke set shared with the loaders) ---- */
const ICON = {
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4.500"/><circle cx="12" cy="3.500" r="1.200"/><path d="M9 13.500v1.500M15 13.500v1.500M2 13v3M22 13v3"/>',
  headset: '<path d="M4 13.500V12a8 8 0 0 1 16 0v1.500"/><rect x="2.500" y="13" width="4" height="6" rx="1.500"/><rect x="17.500" y="13" width="4" height="6" rx="1.500"/><path d="M19.500 19v.500a2.500 2.500 0 0 1-2.500 2.500h-3.500"/>',
  voice: '<path d="M22 16.920v3a2 2 0 0 1-2.180 2 19.800 19.800 0 0 1-8.630-3.070 19.500 19.500 0 0 1-6-6A19.800 19.800 0 0 1 2.120 4.180 2 2 0 0 1 4.110 2h3a2 2 0 0 1 2 1.720c.130.960.360 1.900.700 2.810a2 2 0 0 1-.450 2.110L8.090 9.910a16 16 0 0 0 6 6l1.270-1.270a2 2 0 0 1 2.110-.450c.900.340 1.850.570 2.810.700A2 2 0 0 1 22 16.920z"/><path d="M15 3.500a5 5 0 0 1 5 5M15 7a2 2 0 0 1 2 2"/>',
  pencil: '<path d="M12 20h9"/><path d="M16.500 3.500a2.120 2.120 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  calendar: '<rect x="3" y="4.500" width="18" height="16.500" rx="2.500"/><path d="M3 9.500h18M8 2.500v4M16 2.500v4"/>',
  tower: '<path d="M12 12v9"/><path d="m8 21 4-9 4 9"/><circle cx="12" cy="9" r="1.6"/><path d="M8.200 12.800a5.400 5.400 0 0 1 0-7.600M15.800 5.200a5.400 5.400 0 0 1 0 7.600"/><path d="M5.400 15.600a9.400 9.400 0 0 1 0-13.200M18.600 2.400a9.400 9.400 0 0 1 0 13.200"/>',
  funnel: '<path d="M3 4h18l-7 8.500V19l-4 2v-8.500z"/>',
  signature: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 17c1.500-3 2.500-3 3 0 .400 1.500 1.200 1.500 2 0 .500-1 1.200-1 2 0"/>',
  bellOff: '<path d="M8.700 3.800A6 6 0 0 1 18 9c0 2.300.500 4 1.200 5.300"/><path d="M6.300 6.300A6 6 0 0 0 6 9c0 5-2.500 7-2.500 7H17"/><path d="M10 20a2 2 0 0 0 4 0"/><path d="m3 3 18 18"/>',
  route: '<circle cx="6" cy="19" r="2.500"/><circle cx="18" cy="5" r="2.500"/><path d="M8.500 19H15a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h6.500"/>',
  textSearch: '<path d="M4 6h12M4 11h6M4 16h5"/><circle cx="16" cy="15" r="3.500"/><path d="m18.600 17.600 2.400 2.400"/>',
  back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  signal: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  fileCheck: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="m9 15 2 2 4-4"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
  radio: '<path d="M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4"/><circle cx="12" cy="12" r="2"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  scale: '<path d="M12 3v18M7 21h10M5 7h14"/><path d="m5 7-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
  receipt: '<path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2z"/><path d="M8 8h8M8 12h8"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  alert: '<path d="M12 8v5M12 16.5h.01"/><circle cx="12" cy="12" r="9"/>',
};
const ic = (name, size, cls) => E("svg", { className: "ic" + (cls ? " " + cls : ""), width: size || 18, height: size || 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, dangerouslySetInnerHTML: { __html: ICON[name] || "" } });
const MARK = '<path opacity=".95" transform="translate(13 3.094)" d="M0 0L4.952 3.714L0 7.429Z"/><path opacity=".85" transform="translate(16.715 8.047)" d="M4.952 0V6.19L0 4.333Z"/><path opacity=".75" transform="translate(16.715 15.475)" d="M4.952 2.476L0 5.571V0Z"/><path opacity=".95" transform="translate(8.047 15.475)" d="M4.952 7.429L0 3.714L4.952 0Z"/><path opacity=".85" transform="translate(4.334 11.762)" d="M0 6.19V0L4.952 1.857Z"/><path opacity=".75" transform="translate(4.334 4.953)" d="M0 3.095L4.952 0V5.571Z"/>';
const okdot = (tone, size) => h("span", { className: "okdot okdot--" + (tone || "ok"), style: size ? { width: size, height: size } : null }, ic(tone === "warn" ? "arrow" : tone === "bad" ? "alert" : "check", 10));

/* ---- toast + navigation shell ---- */
const toast = (() => {
  let t;
  return m => {
    let el = document.getElementById("sa-toast");
    if (!el) { el = document.createElement("div"); el.id = "sa-toast"; el.className = "sa-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = m; clearTimeout(t); t = setTimeout(() => el.remove(), 2600);
  };
})();
const nav = to => window.__nav(to);
const BRANDS = {};
/* the demo senders: the brands with the most complaints on DLT */
const BRAND_TINT = { "bajaj-finserv": "#0072BC", flipkart: "#2874F0", nykaa: "#FC2779" };
[["bajaj-finserv", "Bajaj Finserv"], ["flipkart", "Flipkart"], ["nykaa", "Nykaa"]].forEach(([id, name]) => { BRANDS[id] = { id, name }; });

/* complaints filed in this session, shown on the history page */
const C = (icon, name, text, tone) => ({ icon, name, text, tone: tone || "ok" });
const SEED = [
  { id: "CMP-X8K2M9PL", state: "under_review", mode: "SMS", date: "10 Mar 2026", desc: "Received unauthorized promotional SMS from unknown sender.",
    head: "We’re still checking this.", res: "We’ve asked the sender’s operator for the consent record behind this SMS. The result will appear here.",
    wait: "Taking longer than expected", sender: "Unknown sender", reason: "I never signed up for this",
    checks: [C("receipt", "Complaint registered", "Case opened and your screenshot saved."), C("tower", "Network record", "Delivered to your number on 10 Mar 2026 at 4:18 PM."), C("funnel", "Delivery rules", "Sent as promotional under a header registered with another operator.", "warn")],
    pending: { icon: "signature", name: "Consent record", text: "Waiting for the sender’s operator to share the consent record. They have up to 7 days to reply." } },
  { id: "CMP-R4JN7YBQ", state: "resolved", mode: "Robo Call", date: "28 Feb 2026", desc: "Automated call received despite consent revocation.",
    head: "Your complaint was upheld.", res: "Your opt-out was in force when this call was made. We raised a violation with the operator that placed it.", sender: "Robo call · 1409 series", reason: "I already opted out",
    checks: [C("receipt", "Complaint registered", "Case opened from your call log."), C("tower", "Network record", "Call reached your number on 28 Feb 2026 at 11:02 AM."), C("funnel", "Delivery rules", "Placed as a promotional call from a registered telemarketer line."), C("bellOff", "Opt-out register", "You opted out on 20 Feb 2026. This call was made 8 days later.", "bad"), C("scale", "Decision: Upheld", "Violation raised with the operator that placed the call.")] },
  { id: "CMP-W1DF5GHT", state: "rejected", mode: "Voice Call", date: "15 Feb 2026", desc: "Unwanted sales call during late hours.",
    head: "Complaint not upheld.", res: "The caller held your consent for sales calls when this was made. You can revoke it any time from My Wallet.", sender: "Voice call · 1409 series", reason: "I never signed up for this",
    checks: [C("receipt", "Complaint registered", "Case opened from your call log."), C("tower", "Network record", "Call reached your number on 15 Feb 2026 at 8:47 PM."), C("signature", "Consent record", "You agreed on 3 Jan 2026 to receive sales calls from this caller."), C("sliders", "Your preferences", "Your preferences allowed calls until 9 PM when this was made."), C("scale", "Decision: Not upheld", "The call was within your consent and your preferred hours.", "warn")] },
];
let FILED = [];
const fileCase = c => {
  const i = FILED.findIndex(x => x.id === c.id);
  if (i >= 0) FILED[i] = { ...FILED[i], ...c };
  else FILED.unshift({ date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }), isNew: true, ...c });
  window.dispatchEvent(new Event("sa-filed"));
};
const newId = () => "CMP-" + Array.from({ length: 8 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

/* ==================================================================
   Demo data: what the screenshot "reading" finds
   ================================================================== */
/* Message headers follow the DLT format as phones show it: a six-letter header, then a suffix for the kind of
   message: -P promotional, -S service, -T transactional. Numbers: 140 series = registered telemarketer,
   1600 series = service line. */
const ITEMS = {
  m1: { id: "m1", type: "message", cls: "promo", sender: "BAJFIN-P", brandId: "bajaj-finserv", time: "10:42 AM",
    text: "Bajaj Finserv: Pre-approved Personal Loan of Rs.5,00,000 at 10.49% p.a. Apply now: bajajfin.in/pl",
    permission: { purpose: "personal loan offers", channels: ["SMS"] }, consent: "valid",
    record: "You agreed on 14 Mar 2024, in the Bajaj Finserv app, to receive personal loan offers by SMS." },
  m2: { id: "m2", type: "message", cls: "promo", sender: "FLPKRT-P", brandId: "flipkart", time: "12:05 PM",
    text: "Flipkart: Big Billion Days are live. Extra 10% off on your wishlist with code BBD10. Shop now: fkrt.it/bbd",
    permission: { purpose: "sale and offer alerts", channels: ["SMS", "call"] }, consent: "mismatch",
    record: "Your original permission covered order updates only.", used: "sale offer" },
  m3: { id: "m3", type: "message", cls: "service", sender: "BAJFIN-S", brandId: "bajaj-finserv", time: "2:30 PM",
    text: "Bajaj Finserv: Your EMI of Rs.12,450 is due on 5 Dec. Pay now and get 10% off a top-up loan: bajajfin.in/emi" },
  m4: { id: "m4", type: "message", cls: "otp", sender: "NYKAAS-T", brandId: "nykaa", time: "4:10 PM",
    text: "428193 is your OTP for Nykaa login. Do not share this code with anyone. Valid for 10 minutes." },
  c1: { id: "c1", type: "call", cls: "unknown", sender: "+91 73960 51842", brandId: null, time: "6:30 PM",
    text: "Incoming call · 1 min 05 sec", sub: "Mobile · Not in your contacts" },
  c2: { id: "c2", type: "call", cls: "promo", sender: "1401 356 780", brandId: "bajaj-finserv", time: "11:20 AM",
    text: "Incoming call · 2 min 12 sec", sub: "Registered telemarketer (140 series)",
    permission: { purpose: "personal loan offers", channels: ["call"] }, consent: "valid",
    record: "You agreed on 2 Aug 2025, on bajajfinserv.in, to receive personal loan offers by call." },
  c3: { id: "c3", type: "call", cls: "service", sender: "1600 258 303", brandId: "flipkart", time: "3:05 PM",
    text: "Incoming call · 0 min 48 sec", sub: "Service line (1600 series)" },
};
/* Masking is off: messages are shown exactly as received. Set MASK to true to hide one-time codes, amounts,
   rates, offer codes and links again (in the list and on the demo screenshots). */
const MASK = false;
const SENSITIVE = /^\d{4,8}\b|Rs\.?\s?[\d,]+|\d+(?:\.\d+)?%|(?<=\bcode )(?=[A-Z0-9]*\d)[A-Z0-9]{4,}|\b[a-z0-9-]+\.(?:in|it|co|com)\/\S*/gi;
const maskWord = m => (/^Rs/i.test(m) ? "Rs.•••••" : /%$/.test(m) ? "••%" : /\//.test(m) ? "[link hidden]" : "•".repeat(Math.min(6, m.length)));
const rows = (n, of) => Array.from({ length: n }, (_, i) => ({ x: 0, y: +(i * 100 / of).toFixed(2), w: 100, h: +(100 / of).toFixed(2) }));
/* the demo screenshots: which events each one shows */
const SAMPLES = {
  message: [
    { key: "inbox", label: "Inbox, 4 messages", ids: ["m1", "m2", "m3", "m4"] },
    { key: "loan", label: "One loan offer", ids: ["m1"] },
    { key: "emi", label: "EMI reminder", ids: ["m3"] },
    { key: "otp", label: "One-time code", ids: ["m4"] },
    { key: "notime", label: "Inbox, time cut off", ids: ["m1", "m2", "m3", "m4"], noTime: true },
  ],
  call: [
    { key: "calls", label: "Call log, 3 calls", ids: ["c2", "c3", "c1"] },
    { key: "call", label: "One unknown call", ids: ["c1"] },
  ],
};
/* a demo screenshot is drawn from its items, the way the phone's own list would show them. Returns the image
   and where each sensitive detail sits (in percent), so those can be blacked out before anything is shared. */
const drawShot = (ids, noTime) => {
  const list = ids.map(id => ITEMS[id]), RH = 190, W = 1080, cv = document.createElement("canvas");
  cv.width = W; cv.height = RH * list.length;
  const g = cv.getContext("2d"), F = (w, s) => w + " " + s + 'px Inter, -apple-system, "Segoe UI", Roboto, sans-serif', masks = [];
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, cv.height);
  const line = (txt, x, y, size) => {
    g.font = F(400, size); g.fillStyle = "#334155"; g.fillText(txt, x, y);
    if (MASK) for (const m of txt.matchAll(SENSITIVE)) {
      const x0 = x + g.measureText(txt.slice(0, m.index)).width, w = g.measureText(m[0]).width;
      masks.push({ x: (x0 - 6) / W * 100, y: (y - size) / cv.height * 100, w: (w + 12) / W * 100, h: (size * 1.35) / cv.height * 100 });
    }
  };
  list.forEach((it, i) => {
    const y = i * RH, br = it.brandId && BRANDS[it.brandId];
    g.fillStyle = br ? BRAND_TINT[br.id] : "#64748b"; g.beginPath(); g.arc(86, y + 62, 38, 0, 6.2832); g.fill();
    g.fillStyle = "#fff"; g.font = F(700, 34); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(br ? br.name.charAt(0) : "#", 86, y + 64);
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.fillStyle = "#0f172a"; g.font = F(700, 38); g.fillText(it.sender, 150, y + 66);
    if (it.type === "call") { line(it.text, 150, y + 114, 28); g.fillStyle = "#64748b"; g.font = F(400, 25); g.fillText(it.sub, 150, y + 154); }
    else {
      g.font = F(400, 28);
      const words = it.text.split(" "), lines = [""];
      words.forEach(w => { const t = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w; if (g.measureText(t).width > 880 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; });
      lines.slice(0, 2).forEach((t, k) => line(t, 150, y + 114 + k * 40, 28));
    }
    if (!noTime) { g.fillStyle = "#64748b"; g.textAlign = "right"; g.font = F(400, 27); g.fillText(it.time, 1030, y + 62); g.textAlign = "left"; }
    if (i < list.length - 1) { g.fillStyle = "#e2e8f0"; g.fillRect(150, y + RH - 2, 930, 2); }
  });
  return { url: cv.toDataURL("image/png"), masks };
};
/* the upload-only variant (complaints-upload.html): no demo chips; any uploaded image is read as the first demo screenshot */
const NO_DEMOS = !!window.__CX_NO_DEMOS;
/* V2 (complaints-v2.html): step 2 asks you to choose one way, screenshot or details, and shows only that one */
const V2 = !!window.__CX_V2;
/* V3 (complaints-v3.html): V2 without the "date and time not found" scenario; every upload is read in full */
const NO_MISS = !!window.__CX_NO_MISS;
/* any other upload: one placeholder event, since real screenshots are not read in this prototype */
const generic = type => ({ id: "g1", type, cls: "unknown", sender: type === "call" ? "Unknown number" : "Unknown sender", brandId: null, time: "Today", generic: true,
  text: type === "call" ? "Call found in your screenshot" : "Message found in your screenshot" });
/* details typed in instead of a screenshot. A known header is matched to its sender; otherwise the
   number series decides the kind: 140 = registered telemarketer, 1600 = service line, anything else unregistered. */
/* for a call, the subscriber says what kind it was before sharing it */
const CALL_KINDS = [["voice", "Voice Call", "voice", "A person spoke to you"], ["robo", "Robo Call", "bot", "A recorded or automated voice"], ["auto", "Auto Dial Agent", "headset", "Auto-dialled, then put through to an agent"]];
/* an approximate time for typed-in details: a date and one of four six-hour periods */
const PERIODS = [["am", "6am to 12pm"], ["pm", "12pm to 6pm"], ["eve", "6pm to 12am"], ["night", "12am to 6am"]];
const isoDay = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const whenOf = (day, period) => {
  const d = new Date(day + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const p = (PERIODS.find(x => x[0] === period) || [])[1] || "";
  return { time: d + ", " + p, when: "on " + d + " between " + p.replace(" to ", " and ") };
};
/* a screenshot where the date and time could not be read: the events are found, but without a time */
const withoutTime = items => items.map(i => ({ ...i, time: "", noTime: true }));
const manualItem = (type, raw, day, period) => {
  const dayLabel = new Date(day + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const periodLabel = (PERIODS.find(x => x[0] === period) || [])[1] || "";
  const v = raw.trim().replace(/\s+/g, " "), key = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const known = Object.values(ITEMS).find(i => i.type === type && i.sender.toUpperCase().replace(/[^A-Z0-9]/g, "") === key);
  const digits = v.replace(/\D/g, "");
  const cls = known ? known.cls : /^(91)?140/.test(digits) ? "promo" : /^(91)?1600/.test(digits) ? "service" : "unknown";
  return { ...(known || {}), id: "manual", type, cls, sender: known ? known.sender : v, brandId: known ? known.brandId : null, time: dayLabel + ", " + periodLabel, when: "on " + dayLabel + " between " + periodLabel.replace(" to ", " and "), manual: true,
    text: "Entered manually" + (known ? "" : type === "call" ? " · number" : /[A-Za-z]/.test(v) ? " · sender header" : " · number") };
};
/* hide a one-time code (box in percent of the image) before the image is shared */
const maskImage = (url, boxes) => new Promise(res => {
  const im = new Image();
  im.onload = () => {
    const cv = document.createElement("canvas"), W = im.naturalWidth, H = im.naturalHeight;
    cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    g.drawImage(im, 0, 0);
    g.fillStyle = "#0f172a";
    boxes.forEach(box => {
      const x = box.x / 100 * W, y = box.y / 100 * H, w = box.w / 100 * W, hh = box.h / 100 * H, r = Math.min(10, hh / 3);
      g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill();
    });
    res(cv.toDataURL("image/png"));
  };
  im.onerror = () => res(url);
  im.src = url;
});

/* ==================================================================
   Reasons per kind of event (brief: "Reason choices")
   ================================================================== */
const reasonsFor = (cls, type) => {
  const R = (id, label) => ({ id, label });
  const scam = R("scam", "This looks like a scam"), other = R("else", "Something else");
  const T = {
    promo: { main: [R("never", "I never signed up for this"), R("agreed", "I agreed before, but want it to stop"), R("optedout", "I already opted out")],
             more: [R("scope", "I only agreed to other offers"), R("often", "These offers come too often")] },
    service: { main: [type === "call" ? R("offer", "They tried to sell me something") : R("offer", "There’s an offer in my service update"), R("dontuse", "I don’t use this service"), R("reminder", "I keep getting the same reminder")], more: [] },
    transactional: { main: [R("notstart", "I didn’t start this transaction"), R("someone", "This transaction belongs to someone else"), R("many", "I received this more than once")], more: [] },
    otp: { main: [R("noreq", "I didn’t request this code"), R("keep", "The codes keep coming"), R("asked", "Someone asked me for the code")], more: [] },
    unknown: { main: [R("sales", "An unknown number made a sales pitch"), scam, R("keep", "They keep contacting me")], more: [] },
  }[cls] || null;
  const t = T || { main: [], more: [] };
  const main = t.main.concat(t.main.some(r => r.id === "scam") ? [] : [scam]);
  return { main: main.concat([other]), more: t.more };
};
const CLS_TAG = { promo: ["Promotional", "blue"], service: ["Service", "violet"], transactional: ["Transactional", "violet"], otp: ["One-time code", "amber"], unknown: ["Unregistered sender", "rose"] };

/* ==================================================================
   After Submit (all simulated): the checks, the decision, the answer
   ================================================================== */
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const chan = ch => (ch.length > 1 ? "SMS and call" : ch[0]);
const OPT_OUT_DATE = "23 Nov 2026";

/* the answer, written to answer the reason */
const outcome = c => {
  const { item, cls, reasonId, revoke, brandName } = c;
  const call = item.type === "call", p = item.permission, what = call ? "call" : "SMS", who = brandName || "the sender", sent = call ? "made" : "sent";
  const O = (state, verdict, head, body, actions, next) => ({ state, verdict, head, body, actions, next });
  const track = { label: "Track in history", go: "history" };
  const revoked = p ? ["Consent revoked for " + p.purpose + " by " + chan(p.channels), who + "’s system confirmed the change"] : [];

  /* every complaint ends in a decision DigiConsent can make and act on by itself, so every outcome is resolved */
  if (reasonId === "scam") return O("resolved", "Flagged as fraud", "Sender blocked and reported.",
    "We matched the " + what + " and flagged this sender for fraud. It can no longer reach your number. Don’t tap links or share codes from it.",
    ["Sender flagged for fraud", "Sender blocked from contacting you"].concat(revoke ? revoked : []), track);

  if (cls === "promo" && p) {
    if (reasonId === "agreed") return revoke
      ? O("resolved", "Consent was valid", cap(p.purpose) + " stopped.", "Your consent covered this " + what + " when it was " + sent + ". We’ve withdrawn it, so " + who + " can no longer " + (call ? "call you with " : "send you ") + p.purpose + " by " + chan(p.channels) + ".", revoked, { label: "View consent change", go: "wallet" })
      : O("resolved", "Consent was valid", "Complaint recorded.", "Your consent covered this " + what + " when it was " + sent + ", and it is still active. You can revoke it any time from My Wallet.", ["Complaint logged against " + item.sender], { label: "Review your consent", go: "wallet" });
    if (reasonId === "never" || reasonId === "scope") {
      if (item.consent === "mismatch") return O("resolved", "Upheld", "Your complaint was upheld.", item.record + " It was used for a " + item.used + ". We’ve told " + who + " to correct its records.",
        ["Violation recorded against " + item.sender, "Correction notice sent to " + who].concat(revoke ? revoked : []), track);
      return O("resolved", "Consent receipt found", "We found your consent receipt.", item.record + (revoke ? " We’ve revoked it, so these offers stop now." : " It is still active."),
        (revoke ? revoked : ["Consent receipt attached to this case"]), { label: "I don’t recognise this consent", go: "review" });
    }
    if (reasonId === "optedout") return O("resolved", "Upheld", "This should not have reached you.", "You opted out on " + OPT_OUT_DATE + ". This " + what + " was " + sent + " 2 days later, so it broke the rules. We’ve raised a violation with the operator that delivered it.",
      ["Violation raised with the delivering operator", "Your opt-out re-applied and confirmed"], track);
    if (reasonId === "often") return O("resolved", "Feedback recorded", "We’ve recorded your feedback.", "We matched 3 offers from this sender in the last 7 days. A lower frequency isn’t available for this permission, so we’ve noted it for " + who + (revoke ? " and stopped these offers." : " and kept your consent as it is."),
      ["Frequency feedback sent to " + who].concat(revoke ? revoked : []), { label: revoke ? "View consent change" : "Review your consent", go: "wallet" });
  }
  if (cls === "service") {
    if (reasonId === "offer") return O("resolved", "Upheld", call ? "We’ve flagged the sales pitch." : "We found an offer in your reminder.", "This " + (call ? "call" : "message") + " carried a promotion under a service purpose. We’ve asked " + who + " to correct it. Genuine reminders can continue.",
      ["Violation recorded against " + item.sender, (call ? "Call script" : "Template") + " correction requested from " + who], track);
    return O("resolved", "Upheld", "We’ve stopped these for your number.", "We matched the " + (call ? "call" : "message") + " and found no active service linking " + who + " to your number. We’ve told " + who + " to stop " + (call ? "calling" : "messaging") + " you about it.",
      ["Violation recorded against " + item.sender, "Your number removed from this service’s contact list"], track);
  }
  if (cls === "transactional") return O("resolved", "Upheld", "We’ve stopped these for your number.", "We matched the message and found no transaction of yours behind it. We’ve told " + who + " to stop sending these to your number.", ["Violation recorded against " + item.sender, "Your number removed from this sender’s contact list"], track);
  if (cls === "otp") {
    if (reasonId === "asked") return O("resolved", "Impersonation reported", "Don’t share that code.", "We’ve recorded this as an impersonation attempt and told " + who + " to secure your account. Never give a code to anyone who asks, including someone claiming to be from " + who + ".",
      ["Impersonation attempt recorded", who + " alerted to secure your account"], { label: "Report to security", go: "security" });
    return O("resolved", "Upheld", "We’ve stopped these codes.", "We matched the message and found you didn’t request it. We’ve told " + who + " to stop sending codes to your number until you ask for one. If you think someone is trying to get into your account, report it to security.",
      ["Violation recorded against " + item.sender, "Unrequested codes blocked for your number"], { label: "Report to security", go: "security" });
  }
  if (cls === "unknown" && reasonId !== "else") return O("resolved", "Upheld", "Number blocked and reported.", "This " + what + " came from a number that isn’t registered for business use. We’ve blocked it from contacting you and reported it to its operator.",
    ["Number blocked from contacting you", "Reported to its operator"], track);
  return O("resolved", "Complaint recorded", "Complaint recorded.", "We matched the " + what + " and logged your complaint against the sender.", ["Complaint logged against " + item.sender], track);
};

/* the checks the agent runs, in order. Labels are the brief's short labels. */
const buildPlan = c => {
  const { item, cls, reasonId, revoke, brandName } = c;
  const call = item.type === "call", p = item.permission, what = call ? "call" : "message", who = brandName || "the sender";
  const S = (key, icon, name, label, finding, tone) => ({ key, icon, name, label, finding, tone: tone || "ok" });
  const src = [];
  src.push(S("cdr", "tower", "Network record", call ? "Matching your call" : "Matching your message",
    item.when ? "Found a " + (call ? "call" : "message") + " from " + item.sender + " to your number " + item.when + "."
      : call ? "Call from " + item.sender + " reached your number at " + item.time + "." : "Delivered to your number at " + item.time + " from " + item.sender + "."));
  src.push(cls === "unknown"
    ? S("scrub", "funnel", "Delivery rules", "Checking delivery rules", "No scrub record. This came from a number that isn’t registered for business use.", "bad")
    : S("scrub", "funnel", "Delivery rules", "Checking delivery rules",
        cls === "promo" ? (call ? "Placed as a promotional call from a registered telemarketer line." : "Sent as promotional under a registered header and template.")
        : cls === "otp" ? "Sent as an authentication message under a registered template." : "Sent under a registered " + (cls === "transactional" ? "transactional" : "service") + (call ? " line." : " template.")));
  if (cls === "promo" && p) src.push(S("consent", "signature", "Consent record", "Checking your consent",
    item.consent === "mismatch" ? item.record + " It was used for a " + item.used + "." : item.record, item.consent === "mismatch" ? "bad" : "ok"));
  else if (cls === "unknown") src.push(S("route", "route", "Originating route", "Checking the trigger", "Traced to the originating operator. The number is not a registered telemarketer.", "bad"));
  else src.push(S("content", cls === "service" && reasonId === "offer" ? "textSearch" : "bolt", cls === "service" && reasonId === "offer" ? "Content check" : "Sender trigger", cls === "service" && reasonId === "offer" ? "Checking the offer" : "Checking the trigger",
    cls === "service" && reasonId === "offer" ? (call ? "You reported a sales pitch on a service call. That is outside its registered purpose." : "The reminder carries a top-up loan offer, which is outside its service purpose.")
    : "No request or active service of yours triggered this " + what + ".", "bad"));
  src.push(S("prefs", "sliders", "Your preferences", "Checking your preferences",
    cls === "promo" ? "Your preferences allowed " + who + " offers by " + (call ? "call" : "SMS") + " when this was " + (call ? "made." : "sent.")
    : cls === "unknown" ? "Your preferences block promotional " + (call ? "calls" : "messages") + " from unregistered numbers."
    : "Service and security " + (call ? "calls" : "messages") + " are not limited by your promotional preferences."));
  if (cls === "promo") src.push(S("optout", "bellOff", "Opt-out register", "Checking your opt-out",
    reasonId === "optedout" ? "You opted out on " + OPT_OUT_DATE + ". This was " + (call ? "made" : "sent") + " 2 days later." : "No opt-out on record before this was " + (call ? "made." : "sent."), reasonId === "optedout" ? "bad" : "ok"));

  const out = outcome(c);
  const acts = revoke && p && reasonId !== "optedout" ? [
    { key: "stop", icon: "lock", name: "Consent revoke", label: "Stopping these offers", finding: "Withdrew your consent for " + p.purpose + " by " + chan(p.channels) + "." },
    { key: "ack", icon: "shieldCheck", name: "Sender confirmation", label: "Confirming your change", finding: who + "’s system confirmed the change." },
  ] : [];
  return { src, acts, out, srcMs: src.length >= 5 ? 4400 : 5400 };
};

/* ==================================================================
   The agent blob: the rotating particle sphere from the loaders.
   Palette and spin follow the agent state.
   ================================================================== */
const PAL = { blue: [24, 58, 214, 102, 156, 255], amber: [168, 98, 6, 246, 192, 92], green: [5, 118, 80, 92, 214, 160] };
const SPEED = { think: 1, tool: 2.3, verify: 1.6, wait: .45, done: .35 };
function Blob({ size, state, kick, bare, mark }) {
  const ref = useRef(null), st = useRef(state), inst = useRef(null);
  st.current = state;
  useEffect(() => { if (inst.current && kick) inst.current.kick = 1; }, [kick]);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const s = size, C = Math.round(s * 1.3), dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = C * dpr; cv.height = C * dpr;
    const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = Math.min(1.5, Math.max(.85, s / 76)), count = s < 60 ? 200 : s < 90 ? 340 : 480, pts = [];
    for (let i = 0; i < count; i++) {
      const yy = 1 - (i / (count - 1)) * 2, r = Math.sqrt(Math.max(0, 1 - yy * yy)), th = i * 2.399963;
      pts.push({ x: Math.cos(th) * r, y: yy, z: Math.sin(th) * r, s: (.72 + (i % 7) * .06) * k });
    }
    const b = { R: s * .37, rotY: Math.random() * 6, rotX: .55, kick: 0 };
    inst.current = b;
    const pal = PAL.blue.slice();
    let speed = 1, raf = 0;
    const frame = () => {
      const kind = st.current, target = kind === "wait" ? PAL.amber : kind === "done" ? PAL.green : PAL.blue;
      for (let i = 0; i < 6; i++) pal[i] += (target[i] - pal[i]) * .06;
      speed += ((SPEED[kind] || 1) - speed) * .05;
      const cx = C / 2, cy = C / 2, R = b.R * (1 + b.kick * .1);
      if (!RM) { b.rotY += .016 * speed * (1 + b.kick * 2); b.rotX += .0044 * speed; }
      b.kick *= .93;
      const cY = Math.cos(b.rotY), sY = Math.sin(b.rotY), cX = Math.cos(b.rotX), sX = Math.sin(b.rotX);
      const [r0, g0, b0, r1, g1, b1] = pal;
      g.clearRect(0, 0, C, C);
      const glow = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.4);
      glow.addColorStop(0, "rgba(" + (r1 | 0) + "," + (g1 | 0) + "," + (b1 | 0) + "," + (.24 + b.kick * .2) + ")");
      glow.addColorStop(.55, "rgba(" + ((r0 + r1) / 2 | 0) + "," + ((g0 + g1) / 2 | 0) + "," + ((b0 + b1) / 2 | 0) + ",.1)");
      glow.addColorStop(1, "rgba(" + (r0 | 0) + "," + (g0 | 0) + "," + (b0 | 0) + ",0)");
      g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, R * 1.4, 0, 6.283); g.fill();
      const P = pts.map(p => { const x1 = p.x * cY - p.z * sY, z1 = p.x * sY + p.z * cY; return { x: x1, y: p.y * cX - z1 * sX, z: p.y * sX + z1 * cX, s: p.s }; });
      P.sort((a, c2) => a.z - c2.z);
      for (const p of P) {
        const depth = (p.z + 1) / 2, r = (.3 + depth * .86) * p.s, f = .24 + depth * depth * .76, a = .14 + f * .82;
        g.beginPath(); g.arc(cx + p.x * R, cy + p.y * R, r, 0, 6.283);
        g.fillStyle = "rgba(" + (r0 + f * (r1 - r0) | 0) + "," + (g0 + f * (g1 - g0) | 0) + "," + (b0 + f * (b1 - b0) | 0) + "," + a + ")";
        g.fill();
        if (depth > .88) {
          g.fillStyle = "rgba(230,240,255," + ((depth - .88) / .12 * .5) + ")";
          g.beginPath(); g.arc(cx + p.x * R - r * .28, cy + p.y * R - r * .3, r * .42, 0, 6.283); g.fill();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [size]);
  return h("div", { className: "core", style: { width: size, height: size } },
    h("canvas", { ref, "aria-hidden": true }),
    !bare && h("span", { className: "core__mark" + (mark ? " has-icon" : "") },
      h("svg", { className: "m-logo", viewBox: "0 0 26 26", fill: "#fff", "aria-hidden": true, dangerouslySetInnerHTML: { __html: MARK } }),
      mark && h("span", { className: "m-stage", key: mark }, ic(mark, 15)),
      ic(state === "wait" ? "arrow" : "check", 14, "m-check")));
}
const Spin = () => h("svg", { className: "spin", viewBox: "0 0 16 16", "aria-hidden": true }, h("circle", { className: "t", cx: 8, cy: 8, r: 6 }), h("circle", { className: "a", cx: 8, cy: 8, r: 6, pathLength: 100 }));
const SpinOn = () => h("svg", { className: "spin spin--on", viewBox: "0 0 16 16", "aria-hidden": true }, h("circle", { className: "t", cx: 8, cy: 8, r: 6 }), h("circle", { className: "a", cx: 8, cy: 8, r: 6, pathLength: 100 }));
/* placeholder rows shown while the next step's content is being fetched */
const Skel = ({ rows, kind }) => h("div", { className: "skel skel--" + (kind || "rows"), "aria-hidden": true },
  Array.from({ length: rows }, (_, i) => h("div", { key: i, className: "skel__row" }, kind === "cards" && h("span", { className: "skel__sq" }), h("span", { className: "skel__dot" }), h("span", { className: "sk", style: { width: 46 + ((i * 17) % 38) + "%" } }))));
/* how long each wait takes in the prototype (ms). A real app would wait on the network instead. */
const WAIT = RM ? { upload: 200, read: 300, find: 300, lookup: 250, reasons: 200, when: 150, more: 200, submit: 300, page: 150 }
  : { upload: 1800, read: 1200, find: 1200, lookup: 900, reasons: 650, when: 450, more: 600, submit: 1200, page: 550 };
const TrailHead = ({ count, canFold, open, onToggle }) => canFold
  ? h("button", { type: "button", className: "trail__head trail__toggle", "aria-expanded": open, onClick: onToggle },
      h("h3", null, "What we checked"), h("span", { className: "num" }, count), ic("chevron", 16, "trail__chev"))
  : h("div", { className: "trail__head" }, h("h3", null, "What we checked"), h("span", { className: "num" }, count));
const svgPlus = () => h("svg", { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", "aria-hidden": true }, h("path", { d: "M12 5v14M5 12h14" }));
const Roll = ({ text, cls }) => h("span", { className: "roll " + (cls || "") }, h("span", { key: text }, text));

/* ==================================================================
   Shared pieces
   ================================================================== */
const maskedText = it => (!MASK || it.type === "call" ? it.text : it.text.replace(SENSITIVE, maskWord));
function Avatar({ it }) {
  const br = it.brandId && BRANDS[it.brandId];
  if (br) return h("span", { className: "ev__av ev__av--brand", style: { background: BRAND_TINT[br.id] || "var(--blue)" } }, br.name.charAt(0));
  return h("span", { className: "ev__av" }, ic(it.type === "call" ? "phone" : "message", 17));
}
function EventCard({ it, onPick, on, idx, compact }) {
  const br = it.brandId && BRANDS[it.brandId], tag = CLS_TAG[it.cls];
  return h(onPick ? "button" : "div", {
    type: onPick ? "button" : undefined, role: onPick ? "radio" : undefined, "aria-checked": onPick ? !!on : undefined, onClick: onPick,
    className: "ev" + (onPick ? " is-pick" : "") + (on ? " is-on" : "") + (compact ? " ev--compact" : ""), style: idx != null ? { animationDelay: idx * 70 + "ms" } : null },
    h(Avatar, { it }),
    h("span", { className: "ev__body" },
      h("span", { className: "ev__top" }, h("span", { className: "ev__sender" }, it.sender), h("span", { className: "ev__time" }, it.time)),
      h("span", { className: "ev__text" }, maskedText(it)),
      !compact && h("span", { className: "ev__tags" },
        br && h("span", { className: "tag" }, br.name),
        !it.generic && tag && h("span", { className: "tag tag--" + tag[1] }, tag[0]),
        maskedText(it) !== it.text && h("span", { className: "tag tag--green" }, ic("lock", 11), "Details hidden"),
        it.noTime && h("span", { className: "tag tag--amber" }, ic("clock", 11), "Time not found"))),
    onPick && h("span", { className: "radio" + (on ? " is-on" : "") }, on ? ic("check", 12) : null));
}
function Header({ title, sub, back, right }) {
  return h("div", { className: "page-hero pb-6 sticky top-0 z-50 bg-background" },
    h("div", { className: "flex items-center justify-between" },
      h("div", { className: "flex items-center gap-3" },
        back !== false && h("button", { type: "button", onClick: () => nav(-1), "aria-label": "Go back", className: "header-icon-btn" }, ic("back", 16)),
        h("div", { className: "flex-1 min-w-0" },
          h("h1", { className: "text-xl font-display font-bold" }, title),
          sub && h("p", { className: "text-xs text-muted-foreground mt-0.5 truncate" }, sub))),
      right !== false && h("button", { type: "button", onClick: () => nav("/complaint-history"), "aria-label": "Complaint history", className: "header-icon-btn" }, ic("history", 16))));
}
function Step({ n, done, title, label, hint, children, id, summary, onChange, changeLabel }) {
  if (summary) return h("section", { className: "step step--sum is-done", id },
    h("span", { className: "step__n" }, ic("check", 12)),
    h("div", { className: "sum" }, h("span", { className: "sum__l" }, label), h("div", { className: "sum__v" }, summary)),
    onChange && h("button", { type: "button", className: "link sum__chg", onClick: onChange, "aria-label": (changeLabel || "Change") + " " + label.toLowerCase(), title: changeLabel || "Change" }, ic("pencil", 16)));
  return h("section", { className: "step" + (done ? " is-done" : ""), id },
    h("div", { className: "step__head" },
      /* open steps carry no number: which steps appear depends on the path taken */
      done && h("span", { className: "step__n" }, ic("check", 12)),
      h("div", { className: "step__ttl" }, h("h2", null, title), hint && h("p", null, hint))),
    children);
}

/* ==================================================================
   Page 1: the complaint form
   ================================================================== */
function ComplaintForm({ onSubmit, fast, setFast }) {
  const [evType, setEvType] = useState(null);            // "message" | "call"
  const [shot, setShot] = useState(null);                // { url, shared, items, boxes, masked }
  const [scan, setScan] = useState("idle");              // idle | reading | finding | ready
  const [selId, setSelId] = useState(null);
  const [reasonId, setReasonId] = useState(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [note, setNote] = useState("");
  const [revoke, setRevoke] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [edit, setEdit] = useState(null);                // a finished step reopened with "Change"
  const [manual, setManual] = useState("");              // number or header typed in, instead of a screenshot
  const [day, setDay] = useState(() => isoDay(new Date()));   // approximate time for a typed-in entry
  const [period, setPeriod] = useState(null);
  const [whenOk, setWhenOk] = useState(false);           // date and time added by hand because the screenshot had none
  const [callKind, setCallKind] = useState(null);        // voice | robo | auto, asked only for calls
  const [otherText, setOtherText] = useState("");        // what "Something else" means, in the subscriber's words
  const [otherOk, setOtherOk] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);       // the comment box is opened on request
  const [busy, setBusy] = useState(null);                // a button is working: manual | when | submit
  const [loading, setLoading] = useState(null);          // a step is fetching its content: reasons | more
  const [upPct, setUpPct] = useState(0);                 // upload progress
  const stepsRef = useRef(null);
  const [how, setHow] = useState("shot");                // V2: which of the two ways is open
  const uploads = useRef(0);
  const fileRef = useRef(null), timers = useRef([]), listRef = useRef(null), locked = useRef(false);
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); };
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clearTimers, []);

  const noun = evType === "call" ? "call" : "message";
  const items = shot && scan === "ready" ? shot.items : [];
  const sel = items.find(i => i.id === selId) || null;
  const reasons = sel ? reasonsFor(sel.cls, sel.type) : null;
  const reason = reasons ? reasons.main.concat(reasons.more).find(r => r.id === reasonId) : null;
  const br = sel && sel.brandId ? BRANDS[sel.brandId] : null;
  const canRevoke = !!sel && !!sel.permission && !!reason;
  /* "Something else" needs a few words before it counts as answered */
  const reasonOk = !!reason && (reasonId !== "else" || otherOk);
  const canSubmit = !!sel && reasonOk;
  /* with "Something else" the typed reason is the comment, so the last step only offers the consent option, or is skipped */
  const isOther = reasonId === "else", hasLast = !isOther || (!!sel && !!sel.permission);

  const loadThen = (what, ms) => { setLoading(what); later(() => setLoading(l => (l === what ? null : l)), ms); };
  const resetChoices = () => { setBusy(null); setLoading(null); setEdit(null); setSelId(null); setReasonId(null); setMoreOpen(false); setRevoke(false); };
  const pickType = t => {
    setEdit(null);
    if (t === evType) return;
    clearTimers(); setEvType(t); setCallKind(null); setShot(null); setScan("idle"); resetChoices();
  };
  const kindLabel = (CALL_KINDS.find(k => k[0] === callKind) || [])[1] || "";
  const kindOk = evType === "message" || (evType === "call" && !!callKind);
  /* the screenshot is read, the events in it are found, then they are listed below */
  const begin = (url, det) => {
    clearTimers(); resetChoices();
    setShot({ url, shared: null, items: det.items, boxes: null, masked: det.items.some(i => maskedText(i) !== i.text), noTime: !!det.noTime });
    setWhenOk(false);
    setScan("uploading"); setUpPct(0); setAnnounce("Uploading your screenshot");
    [8, 19, 31, 44, 56, 67, 78, 88, 96, 100].forEach((v, k) => later(() => setUpPct(v), WAIT.upload * (k + 1) / 11));   // 100% holds briefly before processing starts
    later(() => { setScan("reading"); setAnnounce("Processing your screenshot"); }, WAIT.upload);
    (det.masks && det.masks.length ? maskImage(url, det.masks) : Promise.resolve(url)).then(shared => setShot(s => (s && s.url === url ? { ...s, shared } : s)));
    later(() => setScan("finding"), WAIT.upload + WAIT.read);
    later(() => {
      setScan("ready");
      if (det.items.length === 1) { setSelId(det.items[0].id); if (!det.noTime) loadThen("reasons", WAIT.reasons); }
      setAnnounce(det.items.length === 1 ? "Found the " + noun + ". Choose what bothered you." : det.items.length + " " + noun + "s found. Choose the one you want to report.");
    }, WAIT.upload + WAIT.read + WAIT.find);
  };
  const useSample = s => { const its = s.ids.map(id => ITEMS[id]), sh = drawShot(s.ids, s.noTime); begin(sh.url, { items: s.noTime ? withoutTime(its) : its, masks: sh.masks, noTime: !!s.noTime }); };
  const onFile = ev => {
    const file = ev.target.files && ev.target.files[0]; ev.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Please choose an image file");
    if (file.size > 10 * 1024 * 1024) return toast("The file must be under 10MB");
    const rd = new FileReader();
    rd.onload = e2 => {
      if (!NO_DEMOS) return begin(e2.target.result, { items: [generic(evType)] });
      /* mock: uploads alternate. The first is read in full; the next has no readable date and time; and so on. */
      const its = SAMPLES[evType][0].ids.map(id => ITEMS[id]), miss = !NO_MISS && uploads.current++ % 2 === 1;
      begin(e2.target.result, { items: miss ? withoutTime(its) : its, noTime: miss });
    };
    rd.readAsDataURL(file);
  };
  useEffect(() => {
    if (loading || !stepsRef.current) return;
    const open = stepsRef.current.querySelectorAll(".step:not(.step--sum)"), el = open[open.length - 1];
    if (el && (selId || scan === "ready")) { const r = el.getBoundingClientRect(); if (r.bottom > window.innerHeight || r.top < 90) el.scrollIntoView({ block: "nearest", behavior: RM ? "auto" : "smooth" }); }
  }, [loading, selId, reasonId, whenOk, scan]);
  const today = isoDay(new Date());
  const manualOk = manual.trim().replace(/[^A-Za-z0-9]/g, "").length >= 4 && !!period && !!day && day <= today;
  const useManual = ev => {
    if (ev) ev.preventDefault();
    if (!manualOk) return;
    const it = manualItem(evType, manual, day, period);
    if (busy) return;
    clearTimers(); setBusy("manual"); setAnnounce("Checking the sender");
    later(() => {
      resetChoices();
      setShot({ url: null, shared: null, items: [it], boxes: null, masked: false, manual: true });
      setScan("ready"); setSelId(it.id); loadThen("reasons", WAIT.reasons);
      setAnnounce("Details added. Choose what bothered you.");
    }, WAIT.lookup);
  };
  const pickItem = id => { setEdit(null); setSelId(id); setReasonId(null); setMoreOpen(false); setRevoke(false); const it = items.find(i => i.id === id); if (!(it && it.noTime && !whenOk)) loadThen("reasons", WAIT.reasons); };
  const pickReason = id => {
    const first = !reasonOk;
    setReasonId(id); setRevoke(true); setOtherOk(false);   // the consent box starts ticked; the subscriber can untick it
    if (id === "else") return;                               // stays open: the text box appears under it
    setEdit(null); if (first) loadThen("more", WAIT.more);
  };
  const otherReady = otherText.trim().length >= 3;
  const confirmOther = () => { if (!otherReady) return; const first = !reasonOk; setOtherOk(true); setEdit(null); if (first && hasLast) loadThen("more", WAIT.more); };
  const submit = () => {
    if (!canSubmit || locked.current) return;
    locked.current = true;                                 // a double tap can't file twice
    const item = sel.noTime ? { ...sel, ...whenOf(day, period) } : sel;
    setBusy("submit"); setAnnounce("Submitting your complaint");
    later(() => onSubmit({ id: newId(), filedAt: new Date(), item, cls: sel.cls, reasonId, reasonLabel: reason.label, reasonDetail: reasonId === "else" ? otherText.trim() : "", note: reasonId === "else" ? "" : note.trim(), revoke: canRevoke && revoke, brandName: br ? br.name : "", callKind: evType === "call" ? kindLabel : "" }), WAIT.submit);
  };

  const stepsDone = [!!evType, scan === "ready" && !!sel, reasonOk];
  const isManual = !!(shot && shot.manual), off = isManual ? 1 : 0;   // typed-in details skip the "which one" step
  const needWhen = !!(sel && sel.noTime), plus = needWhen ? 1 : 0, timeOk = !needWhen || whenOk;
  const progress = [!!evType].concat(evType === "call" ? [!!callKind] : [], [scan === "ready"]).concat(isManual ? [] : [!!sel], needWhen ? [whenOk] : [], [reasonOk], hasLast ? [reasonOk && ((!isOther && note.trim().length > 0) || revoke)] : []);   // one bar per step
  const found = items.length === 1 ? "1 " + noun + " found" : items.length + " " + noun + "s found";
  const thumb = shot ? (shot.masked ? shot.shared : shot.url) : null;
  const clearShot = () => { clearTimers(); setShot(null); setScan("idle"); resetChoices(); };
  const multi = items.length > 1;

  const whenRow = h("div", { className: "whenrow" },
                h("div", { className: "daysel daysel--date" },
                  h("span", { className: "input daysel__val" }, new Date(day + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })),
                  ic("calendar", 17),
                  h("input", { id: "cx-day", type: "date", className: "daysel__native", value: day, max: today, "aria-label": "Date",
                    onChange: ev => { if (ev.target.value) setDay(ev.target.value); },
                    onClick: ev => { try { if (ev.target.showPicker) ev.target.showPicker(); } catch (e) {} } })),
                h("div", { className: "daysel" },
                  h("select", { id: "cx-period", className: "input" + (period ? "" : " is-empty"), value: period || "", onChange: ev => setPeriod(ev.target.value || null), "aria-label": "Time period" },
                    h("option", { value: "" }, "Time period"),
                    PERIODS.map(([id, t]) => h("option", { key: id, value: id }, t))),
                  ic("chevron", 17)));

  return h("div", { className: "cx min-h-screen bg-background" },
    h(Header, { title: "Raise a complaint", sub: "Report an unwanted message or call" }),
    h("div", { className: "bf-sr", role: "status", "aria-live": "polite", "aria-atomic": true }, announce),
    h("div", { className: "app-page px-5 md:px-8 cx-body" },
      h("div", { className: "segs", style: { gridTemplateColumns: "repeat(" + progress.length + ",1fr)" }, "aria-hidden": true }, progress.map((d, i) => h("div", { key: i, className: "seg" + (d ? " done" : "") }, h("i", null)))),
      h("input", { ref: fileRef, id: "cx-file", type: "file", accept: "image/*", onChange: onFile, className: "hidden" }),

      /* one card; each step is a section in it that folds once answered */
      h("div", { className: "steps", ref: stepsRef, "aria-busy": !!(busy || loading) },
      /* 1. message or call */
      h(Step, { n: 1, done: stepsDone[0], title: "What do you want to report?", label: "Reporting",
        summary: evType && edit !== 1 ? h("span", { className: "sum__row" }, ic(evType === "call" ? "phone" : "message", 15), evType === "call" ? "A call" : "A message") : null, onChange: () => setEdit(1) },
        h("div", { className: "kinds", role: "radiogroup", "aria-label": "What do you want to report?" },
          [["message", "Message", "SMS offers, reminders, codes", "message"], ["call", "Call", "Sales, service or unknown calls", "phone"]].map(([id, t, s, icn]) =>
            h("button", { key: id, type: "button", role: "radio", "aria-checked": evType === id, onClick: () => pickType(id), className: "kind" + (evType === id ? " is-on" : "") },
              h("span", { className: "kind__ic" }, ic(icn, 20)),
              h("span", { className: "kind__t" }, t), h("span", { className: "kind__s" }, s),
              h("span", { className: "kind__ck" }, ic("check", 11)))))),

      /* 2. the screenshot: upload, then a short "processing" state */
      /* calls only: what kind of call it was, before the screenshot or details */
      evType === "call" && h(Step, { n: 2, done: !!callKind, key: "kind", title: "What type of call was it?", label: "Type of call",
        summary: callKind && edit !== "kind" ? h("span", { className: "sum__row" }, ic((CALL_KINDS.find(k => k[0] === callKind) || [])[2], 15), kindLabel) : null, onChange: () => setEdit("kind") },
        h("div", { className: "reasons", role: "radiogroup", "aria-label": "What type of call was it?" },
          CALL_KINDS.map(([id, t, icn, d]) => h("button", { key: id, type: "button", role: "radio", "aria-checked": callKind === id, className: "reason ckind" + (callKind === id ? " is-on" : ""), onClick: () => { setCallKind(id); setEdit(null); } },
            h("span", { className: "ckind__ic" }, ic(icn, 18)),
            h("span", { className: "ckind__b" }, h("span", { className: "ckind__t" }, t), h("span", { className: "ckind__s" }, d)),
            h("span", { className: "radio" + (callKind === id ? " is-on" : "") }, callKind === id ? ic("check", 12) : null))))),

      kindOk && h(Step, { n: 2, done: stepsDone[1], key: "shot-" + evType, title: V2 ? "How do you want to share it?" : evType === "call" ? "Which call is it?" : "Which message is it?", label: shot && shot.manual ? "Entered manually" : "Screenshot",
        hint: V2 ? "Choose one way to tell us which " + (evType === "call" ? "call" : "message") + " it is." : evType === "call" ? "Add a screenshot of the call, or enter the number." : "Add a screenshot of the message, or enter the sender.",
        summary: scan === "ready" && shot.manual ? h("span", { className: "sum__col" }, h("span", { className: "sum__row" }, ic(evType === "call" ? "phone" : "message", 15), shot.items[0].sender),
            h("span", { className: "sum__sub" }, (CLS_TAG[shot.items[0].cls] ? CLS_TAG[shot.items[0].cls][0] + " · " : "") + shot.items[0].time))
          : scan === "ready" ? h("span", { className: "sum__row" },
          h("img", { src: thumb || shot.url, alt: "", className: "sum__thumb" }),
          h("span", { className: "sum__col" }, found, shot.masked && h("span", { className: "sum__sub" }, ic("lock", 11), "Sensitive details hidden"),
            shot.noTime && h("span", { className: "sum__sub sum__sub--warn" }, ic("clock", 11), "Date and time not found"))) : null,
        onChange: clearShot, changeLabel: shot && shot.manual ? "Change" : "Replace" },
        !shot
          ? h("div", { className: "up" },
              /* V2: a two-tab switcher; only the chosen tab's fields are shown below it */
              V2 && h("div", { className: "tabsw", role: "tablist", "aria-label": "How do you want to share it?", "data-on": how },
                h("span", { className: "tabsw__ind", "aria-hidden": true }),
                [["shot", "upload", "Upload screenshot"], ["manual", "textSearch", "Enter details"]].map(([id, icn, t]) =>
                  h("button", { key: id, type: "button", role: "tab", "aria-selected": how === id, className: "tabsw__tab" + (how === id ? " is-on" : ""), onClick: () => setHow(id) }, ic(icn, 16), t))),
              (!V2 || how === "shot") && h("p", { className: "fine" }, ic("image", 12), evType === "call" ? "Include the number and the date or time of the call." : "Include the sender, time and the message you want to report."),
              (!V2 || how === "shot") && h("button", { type: "button", className: "drop", onClick: () => fileRef.current && fileRef.current.click() },
                h("span", { className: "drop__ic" }, ic("upload", 22)),
                h("span", { className: "drop__t" }, "Upload a screenshot"),
                h("span", { className: "drop__s" }, "PNG or JPG, up to 10MB")),
              !NO_DEMOS && (!V2 || how === "shot") && h("div", { className: "samples" },
                h("span", { className: "samples__l" }, "No screenshot handy? Try a demo one"),
                h("div", { className: "samples__row" }, SAMPLES[evType].filter(s => !(NO_MISS && s.noTime)).map(s =>
                  h("button", { key: s.key, type: "button", className: "chipbtn", onClick: () => useSample(s) }, ic("image", 13), s.label)))),
              !V2 && h("div", { className: "or" }, h("span", null, "or enter the details")),
              (!V2 || how === "manual") && h("form", { className: "manual" + (V2 ? " manual--v2" : ""), onSubmit: useManual },
                h("label", { htmlFor: "cx-manual" }, evType === "call" ? "Phone number" : "Sender header or phone number"),
                h("input", { id: "cx-manual", type: "text", inputMode: evType === "call" ? "tel" : "text", autoComplete: "off", className: "input", value: manual, maxLength: 24,
                    onChange: ev => setManual(ev.target.value), placeholder: evType === "call" ? "+91 98765 43210" : "VM-ABCDEF/140-1234567" }),
                h("span", { className: "manual__lbl", id: "cx-when-l" }, evType === "call" ? "When did they call?" : "When did you get it?"),
                /* the phone's own calendar opens on tap. The real date input sits invisibly over a styled row,
                   so the row looks the same on every device and only the picker itself is native. */
                whenRow,
                h("button", { type: "submit", className: "btn btn--primary manual__go" + (busy === "manual" ? " is-busy" : ""), disabled: !manualOk || !!busy }, busy === "manual" ? [h(SpinOn, { key: "s" }), "Checking the sender"] : "Continue")))
          : h("div", { className: "proc" },
              h("span", { className: "proc__thumb" }, thumb && h("img", { src: thumb, alt: "" })),
              h("div", { className: "proc__b" },
                h(Roll, { text: scan === "uploading" ? "Uploading your screenshot" : "Processing your screenshot", cls: "proc__t" }),
                /* the percentage is plain text that just counts up; only the processing lines roll in */
                scan === "uploading" ? h("span", { className: "proc__s proc__pct" }, h("b", null, upPct + "%"), " uploaded")
                  : h(Roll, { text: scan === "reading" ? "Reading the image" : "Finding the " + noun + "s in it", cls: "proc__s" }),
                h("span", { className: "proc__bar" + (scan === "uploading" ? " is-det" : "") }, h("i", { style: scan === "uploading" ? { width: upPct + "%" } : null }))),
              scan === "uploading" ? h("button", { type: "button", className: "link proc__x", onClick: clearShot }, "Cancel") : h(Blob, { size: 54, state: "tool", bare: true }))),

      /* 3. the messages / calls found in it */
      /* typed-in details are already the one thing being reported, so this step is skipped for them */
      scan === "ready" && !shot.manual && h(Step, { n: 3, done: !!sel, key: "found", id: "cx-found",
        title: "Which " + noun + " do you want to report?", label: sel && sel.type === "call" ? "Call" : "Message",
        hint: "We found " + items.length + " in your screenshot. Pick one.",
        summary: sel && (!multi || edit !== 3) ? h("span", { className: "sum__col" },
          h("span", { className: "sum__row" }, sel.sender, sel.time && h("span", { className: "sum__time" }, sel.time)),
          h("span", { className: "sum__sub sum__sub--clip" }, sel.generic ? "Placeholder: this prototype can’t read your own screenshots yet." : sel.manual ? (CLS_TAG[sel.cls] ? CLS_TAG[sel.cls][0] + " · entered manually" : "Entered manually") : maskedText(sel))) : null,
        onChange: multi ? () => setEdit(3) : null },
        h("div", { className: "evs", role: "radiogroup", ref: listRef },
          items.map((it, i) => h(EventCard, { key: it.id, it, idx: i, on: selId === it.id, onPick: () => pickItem(it.id) })))),

      /* 4. reason */
      /* the screenshot had no readable date and time: ask for an approximate one before the reasons */
      needWhen && h(Step, { n: 4, done: whenOk, key: "when-" + sel.id, title: sel.type === "call" ? "When did they call?" : "When did you get it?", label: "Date and time",
        summary: whenOk && edit !== "when" ? whenOf(day, period).time : null, onChange: () => { setWhenOk(false); setEdit("when"); } },
        h("p", { className: "notice" }, ic("alert", 15), h("span", null, h("b", null, "We couldn’t find the date and time in your screenshot."), " Add them here. An approximate time is fine.")),
        whenRow,
        h("button", { type: "button", className: "btn btn--primary" + (busy === "when" ? " is-busy" : ""), disabled: !period || !day || day > today || !!busy,
          onClick: () => { setBusy("when"); later(() => { setBusy(null); setWhenOk(true); setEdit(null); loadThen("reasons", WAIT.reasons); }, WAIT.when); } }, busy === "when" ? [h(SpinOn, { key: "s" }), "Saving"] : "Continue")),

      sel && timeOk && h(Step, { n: 4 - off + plus, done: reasonOk, key: "why-" + sel.id, title: "What bothered you?", label: "Reason",
        summary: reasonOk && edit !== 4 ? (reasonId === "else" ? h("span", { className: "sum__col" }, "Something else", h("span", { className: "sum__sub sum__sub--clip" }, otherText.trim())) : reason.label) : null, onChange: () => setEdit(4) },
        loading === "reasons" ? h(Skel, { rows: 4 }) : h("div", { className: "reasons", role: "radiogroup", "aria-label": "What bothered you?" },
          /* every reason is listed up front, with "Something else" last */
          reasons.main.filter(r => r.id !== "scam" && r.id !== "else").concat(reasons.more, reasons.main.filter(r => r.id === "scam"), reasons.main.filter(r => r.id === "else")).map((r, i) =>
            h("button", { key: r.id, type: "button", role: "radio", "aria-checked": reasonId === r.id, onClick: () => pickReason(r.id), className: "reason" + (reasonId === r.id ? " is-on" : ""), style: { animationDelay: i * 45 + "ms" } },
              h("span", { className: "radio" + (reasonId === r.id ? " is-on" : "") }, reasonId === r.id ? ic("check", 12) : null),
              h("span", null, r.label)))),
        /* "Something else": a text box opens under the list, and the step waits for it */
        loading !== "reasons" && reasonId === "else" && h("div", { className: "field other" },
          h("label", { htmlFor: "cx-other" }, "Tell us what bothered you"),
          h("textarea", { id: "cx-other", autoFocus: true, value: otherText, onChange: ev => setOtherText(ev.target.value.slice(0, 300)), rows: 3, className: "textarea",
            placeholder: sel.type === "call" ? "Describe what happened on the call" : "Describe what was wrong with this message" }),
          h("span", { className: "field__count field__count--up" }, otherText.length + "/300"),
          h("button", { type: "button", className: "btn btn--primary", disabled: !otherReady, onClick: confirmOther }, "Continue"))),

      /* 5. comment and consent, both optional */
      reasonOk && timeOk && hasLast && h(Step, { n: 5 - off + plus, key: "more-" + sel.id, title: isOther ? "Take action against this consent?" : "Anything to add?", hint: isOther ? null : canRevoke ? "Both are optional." : "This is optional." },
        loading === "more" && h(Skel, { rows: isOther ? 1 : 2, kind: "blocks" }),
        /* the comment starts as a small "Add a comment" button and opens into a box on tap */
        loading !== "more" && !isOther && !noteOpen && !note && h("button", { type: "button", id: "cx-note-add", className: "addnote", onClick: () => setNoteOpen(true) },
          h("span", { className: "addnote__ic" }, svgPlus()), "Add a comment"),
        loading !== "more" && !isOther && (noteOpen || !!note) && h("div", { className: "field field--open" },
          h("div", { className: "field__top" }, h("label", { htmlFor: "cx-note" }, "Comment"),
            h("button", { type: "button", className: "link field__rm", onClick: () => { setNote(""); setNoteOpen(false); } }, "Remove")),
          h("textarea", { id: "cx-note", autoFocus: true, value: note, onChange: ev => setNote(ev.target.value.slice(0, 300)), rows: 3, className: "textarea",
            placeholder: sel.type === "call" ? "What the caller said or offered" : "Anything else we should know" }),
          h("span", { className: "field__count" }, note.length + "/300")),
        loading !== "more" && canRevoke && h("label", { className: "revoke" + (revoke ? " is-on" : ""), htmlFor: "cx-revoke" },
          h("input", { id: "cx-revoke", type: "checkbox", checked: revoke, onChange: ev => setRevoke(ev.target.checked) }),
          h("span", { className: "revoke__box" }, ic("check", 12)),
          h("span", { className: "revoke__txt" },
            h("span", { className: "revoke__t" }, "Also revoke my consent"),
            h("span", { className: "revoke__s" }, "Stop " + sel.permission.purpose + " from " + (br ? br.name : "this sender") + " by " + chan(sel.permission.channels) + ". You can give it again from My Wallet."))))),

      /* submit */
      reasonOk && timeOk && h("div", { className: "submit" },
        h("button", { type: "button", onClick: submit, disabled: !canSubmit || loading === "more" || busy === "submit", className: "cta" + (busy === "submit" ? " is-busy" : "") }, busy === "submit" ? [h(SpinOn, { key: "s" }), "Submitting your complaint"] : ["Submit complaint", ic("arrow", 17)]),
        h("p", { className: "fine fine--center" }, ic("bolt", 12), "We start investigating straight away. Most complaints close in under a minute.")),

      h(Proto, { fast, setFast })));
}
/* prototype controls (fast preview, reset) are switched off in both versions; set true to bring them back */
const SHOW_PROTO = false;
function Proto({ fast, setFast, onReset }) {
  if (!SHOW_PROTO) return null;
  return h("details", { className: "proto" },
    h("summary", null, "Prototype controls"),
    h("div", { className: "proto__body" },
      h("label", { className: "toggle", htmlFor: "cx-fast" }, h("input", { id: "cx-fast", type: "checkbox", checked: fast, onChange: ev => setFast(ev.target.checked) }), "Fast preview: play the investigation 5× faster"),
      h("p", null, "Screenshot reading, record checks and sender confirmations are simulated."),
      onReset && h("button", { type: "button", className: "btn btn--ghost btn--sm", onClick: onReset }, "Start a new complaint")));
}

/* ==================================================================
   Page 2: the complaint receipt, with the agent working the case
   ================================================================== */
const STG = 300, CX0 = 150, CY0 = 150, RING = 108;
function AgentStage({ plan, src, active, stage, kick, tone }) {
  const n = plan.src.length;
  const pos = i => { const a = (-90 + i * 360 / n) * Math.PI / 180; return { x: CX0 + Math.cos(a) * RING, y: CY0 + Math.sin(a) * RING, deg: -90 + i * 360 / n }; };
  const blobState = stage === "done" ? (tone === "escalated" ? "wait" : "done") : stage === "decide" ? "verify" : stage === "evidence" || stage === "act" ? "tool" : "think";
  const a = active >= 0 ? pos(active) : null;
  return h("div", { className: "stage", "data-stage": stage, "data-tone": tone, "aria-hidden": true },
    h("svg", { className: "stage__ring", viewBox: "0 0 " + STG + " " + STG },
      h("circle", { className: "glow", cx: CX0, cy: CY0, r: RING - 8 }),
      h("circle", { className: "trk", cx: CX0, cy: CY0, r: RING }),
      h("circle", { className: "hl" + (a ? " on" : ""), cx: CX0, cy: CY0, r: RING, pathLength: 100, style: { transform: "rotate(" + ((a ? a.deg : -90) - 21.6) + "deg)" } }),
      plan.src.map((s, i) => { const p = pos(i); return h("line", { key: s.key, className: "wire" + (src[i] === "run" || src[i] === "send" ? " hot" : src[i] === "done" ? " ok" : ""), x1: p.x, y1: p.y, x2: CX0, y2: CY0 }); })),
    h("span", { className: "stage__wave", key: "w" + (stage === "done") }),
    plan.src.map((s, i) => {
      const p = pos(i), st = src[i], top = p.y < CY0 - 10;
      return h("div", { key: s.key, className: "nd", "data-s": st, style: { left: p.x - 20, top: p.y - 20 } },
        ic(s.icon, 19),
        h("span", { className: "nd__tasks" }, h("i", null), h("i", null)),
        h("span", { className: "nd__badge nd__badge--" + s.tone }, ic(s.tone === "ok" ? "check" : "alert", 9)),
        st === "send" && h("span", { className: "pk", style: { "--dx": (CX0 - p.x) + "px", "--dy": (CY0 - p.y) + "px" } }));
    }),
    h("div", { className: "stage__core" },
      h("span", { className: "ripple", key: "r" + kick }),
      h(Blob, { size: 96, state: blobState, kick, mark: stage === "decide" ? "scale" : stage === "act" ? "lock" : stage === "wrap" ? "receipt" : null })));
}
const fmtClock = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0");
function Receipt({ c, fast, setFast, onNew }) {
  const plan = useRef(buildPlan(c)).current, out = plan.out;
  const [s, setS] = useState({ stage: "register", label: "Registering your complaint", src: plan.src.map(() => "queued"), active: -1, kick: 0, log: [], running: null });
  const [secs, setSecs] = useState(0);
  const [took, setTook] = useState(null);
  const [trailOpen, setTrailOpen] = useState(false);     // once the result is out, the checks fold away until asked for
  const [settled, setSettled] = useState(false);        // the animation has given way to the resolution
  const [review, setReview] = useState(false);
  const [owned, setOwned] = useState(false);            // "Yes, I gave this consent"
  const speed = useRef(fast ? 5 : 1).current;
  const verdictRef = useRef(null), logRef = useRef([]);

  useEffect(() => { window.__liveId = c.id; return () => { if (window.__liveId === c.id) window.__liveId = null; }; }, []);
  useEffect(() => {
    const ids = [], t0 = performance.now(), now = () => (performance.now() - t0) / 1000 * speed;
    const at = (ms, fn) => ids.push(setTimeout(fn, ms / speed));
    const up = fn => setS(p => ({ ...p, ...fn(p) }));
    const logRow = (p, row) => { const r = { ...row, at: Math.round(now()) }; if (!logRef.current.some(x => x.name === r.name)) logRef.current.push(r); return p.log.concat([r]); };
    fileCase({ id: c.id, state: "under_review", mode: c.item.type === "call" ? (c.callKind || "Call") : "SMS", desc: c.reasonLabel, brand: c.brandName, sender: c.item.sender, reason: c.reasonLabel, note: c.note, live: "Registering your complaint" });
    const tick = setInterval(() => setSecs(now()), 250);
    let t = 0;
    at(500, () => up(p => ({ log: logRow(p, { icon: "receipt", name: "Complaint registered", text: "Case " + c.id + (c.source === "dialer" ? " opened from your call log." : c.source === "messages" ? " opened from your messages." : c.item.manual ? " opened with the details you entered." : " opened and your screenshot saved."), tone: "ok" }) })));
    t += 2200;
    plan.src.forEach((x, i) => {
      at(t, () => up(p => ({ stage: "evidence", label: x.label, active: i, running: x, src: p.src.map((v, j) => (j === i ? "run" : v)) })));
      at(t + plan.srcMs - 800, () => up(p => ({ src: p.src.map((v, j) => (j === i ? "send" : v)) })));
      at(t + plan.srcMs - 200, () => up(p => ({ kick: p.kick + 1, running: null, src: p.src.map((v, j) => (j === i ? "done" : v)), log: logRow(p, { icon: x.icon, name: x.name, text: x.finding, tone: x.tone }) })));
      t += plan.srcMs + 300;
    });
    const dec = { icon: "scale", name: "Decision", label: "Weighing the evidence" };
    at(t, () => up(() => ({ stage: "decide", label: dec.label, active: -1, running: dec })));
    t += 3800;
    at(t - 200, () => up(p => ({ kick: p.kick + 1, running: null, log: logRow(p, { icon: "scale", name: "Decision: " + out.verdict, text: out.head, tone: out.state === "resolved" ? "ok" : "warn", strong: true }) })));
    plan.acts.forEach(x => {
      at(t, () => up(() => ({ stage: "act", label: x.label, running: x })));
      t += 3200;
      at(t - 200, () => up(p => ({ kick: p.kick + 1, running: null, log: logRow(p, { icon: x.icon, name: x.name, text: x.finding, tone: "ok" }) })));
    });
    at(t, () => up(() => ({ stage: "wrap", label: "Preparing your update" })));
    t += 1800;
    at(t, () => {
      clearInterval(tick);
      const sec = Math.round(t / 1000);
      setSecs(sec); setTook(sec);
      up(p => ({ stage: "done", kick: p.kick + 1, label: out.state === "resolved" ? "Complaint closed" : "Handed over with evidence" }));
      fileCase({ id: c.id, state: out.state === "resolved" ? "resolved" : "under_review", desc: c.reasonLabel + " · " + out.head, live: null, head: out.head, res: out.body, verdict: out.verdict,
        wait: out.state === "resolved" ? null : "Waiting for the sender to respond",
        checks: logRef.current.map(r => C(r.icon, r.name, r.text, r.tone)) });
      ids.push(setTimeout(() => setSettled(true), RM ? 0 : 1700));   // let the blob turn green, then show the resolution in its place
    });
    return () => { ids.forEach(clearTimeout); clearInterval(tick); };
  }, []);

  const done = s.stage === "done", tone = done ? out.state : "work";
  useEffect(() => { if (!done) fileCase({ id: c.id, live: s.label }); }, [s.label, done]);   // history shows the stage it is in
  const nDone = s.src.filter(v => v === "done").length;
  const order = ["register", "evidence", "decide", "act", "wrap", "done"], si = order.indexOf(s.stage);
  const track = [["Registered", 1], ["Evidence", 2], ["Decision", 3], [out.state === "resolved" ? "Closed" : "Handed over", 5]];
  const segState = (k, to) => (si >= to ? "done" : (k === 0 ? si === 0 : si >= track[k - 1][1]) ? "run" : "");
  const filed = c.filedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + ", " + c.filedAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  const copyId = () => {
    const ok = () => toast("Complaint ID copied");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.id).then(ok, () => toast("Press and hold the ID to copy it")); else toast("Press and hold the ID to copy it");
  };
  const doNext = n => {
    if (n.go === "wallet") nav("/wallet");
    else if (n.go === "history") nav("/complaint-history");
    else if (n.go === "review") { setReview(true); toast("Review opened on " + c.id); }
    else if (n.go === "security") toast("Security reporting opened for " + c.id);
  };
  const title = done ? (out.state === "resolved" ? "Complaint resolved" : "Complaint handed over") : s.stage === "decide" ? "Reaching a decision" : s.stage === "act" ? "Acting on the decision" : "Investigating your complaint";
  const p = c.item.permission;

  const trackEl = h("ol", { className: "track" }, track.map(([lb, to], k) => h("li", { key: lb, className: "track__s " + segState(k, to) }, h("span", { className: "seg " + segState(k, to) }, h("i", null)), lb)));
  return h("div", { className: "cx min-h-screen bg-background" },
    h(Header, { title: "Complaint receipt", sub: done ? (out.state === "resolved" ? "Resolved in " + took + " seconds" : "Handed over in " + took + " seconds") : "We’re working on it now" }),
    h("div", { className: "bf-sr", role: "status", "aria-live": "polite", "aria-atomic": true }, done ? out.head + " " + out.body : s.label),
    h("div", { className: "app-page px-5 md:px-8 cx-body" },

      /* the receipt: ID, time, live status and the agent */
      h("section", { className: "rc", "data-tone": tone },
        h("div", { className: "rc__ok", role: "status" },
          h("svg", { className: "rc__okmark", viewBox: "0 0 44 44", "aria-hidden": true }, h("circle", { cx: 22, cy: 22, r: 20 }), h("path", { d: "M13 22.500l6.200 6.200L31.500 16" })),
          h("div", null, h("p", { className: "rc__okt" }, "Complaint submitted"), h("p", { className: "rc__oks" }, "We’ve registered it. Keep this ID for your records."))),
        h("div", { className: "rc__top" },
          h("div", { className: "rc__idw" },
            h("span", { className: "eyebrow" }, "Complaint ID"),
            h("button", { type: "button", className: "rc__id", onClick: copyId, "aria-label": "Copy complaint ID " + c.id }, c.id, ic("copy", 14))),
          h("span", { className: "pillst pillst--" + tone }, done ? okdot(out.state === "resolved" ? "ok" : "warn", 14) : h("i", { className: "pillst__dot" }), done ? (out.state === "resolved" ? "Resolved" : "Handed over") : "Investigating")),
        h("dl", { className: "rc__meta" },
          h("div", null, h("dt", null, "Filed"), h("dd", null, filed)),
          h("div", null, h("dt", null, c.item.type === "call" ? "Call from" : "Message from"), h("dd", null, c.item.sender + (c.brandName ? " · " + c.brandName : ""))),
          h("div", null, h("dt", null, "Time taken"), h("dd", { className: "num" }, done ? took + " seconds" : fmtClock(secs)))),
        h("div", { className: "rc__perf" }),

        settled
          /* resolved: the animation folds away and the resolution takes its place */
          ? h("div", { className: "rc__agent rc__agent--done", ref: verdictRef },
              h("div", { className: "verdict verdict--in verdict--" + out.state },
        h("span", { className: "eyebrow eyebrow--tone" }, out.verdict),
        h("h3", null, out.head),
        h("p", null, out.body),
        h("ul", { className: "verdict__acts" }, out.actions.map(a => h("li", { key: a }, okdot(out.state === "resolved" ? "ok" : "warn"), a))),
        review && h("p", { className: "banner" }, "We’ve opened a review on this case. You’ll see it in your complaint history."),
        owned && h("p", { className: "banner banner--ok" }, "Thanks for confirming. This consent stays on record as yours and the case is closed."),
        /* once the subscriber answers, only the matching message stays */
        !(review || owned) && h("div", { className: "btns" + (out.next.go === "review" ? " btns--stack" : "") },
          h("button", { type: "button", className: "btn btn--primary", onClick: () => { setOwned(false); doNext(out.next); } }, out.next.label),
          out.next.go === "review" && h("button", { type: "button", className: "btn btn--ghost", onClick: () => { setReview(false); setOwned(true); } }, "Yes, I gave this consent"),
          out.next.go !== "review" && h("button", { type: "button", className: "btn btn--ghost", onClick: onNew }, "Report another"))))
          : h("div", { className: "rc__agent" },
          h("h2", { className: "rc__title" }, h(Roll, { text: title, cls: "roll--title" })),
          h("p", { className: "rc__sub" }, done ? (out.state === "resolved" ? "Every check below ran against your records." : "We’ve done all we can without the sender.") : "Usually 30 to 60 seconds. You can leave this page."),
          h(AgentStage, { plan, src: s.src, active: s.active, stage: s.stage, kick: s.kick, tone }),
          h("div", { className: "status status--lg", "data-state": done ? (out.state === "resolved" ? "done" : "wait") : "work" },
            done ? okdot(out.state === "resolved" ? "ok" : "warn") : h(Spin),
            h(Roll, { text: s.label }),
            s.stage === "evidence" && h("span", { className: "pcount" }, h("b", null, Math.min(nDone + 1, plan.src.length)), "/", plan.src.length)),
          trackEl)),

      /* what the agent checked, as it happens */
      h("section", { className: "trail" + (settled && !trailOpen ? " is-folded" : "") },
        h(TrailHead, { count: s.log.length + (done ? " steps" : " so far"), canFold: settled, open: trailOpen, onToggle: () => setTrailOpen(o => !o) }),
        (!settled || trailOpen) && h("ol", { className: "trail__list" },
          s.log.map((r, i) => h("li", { key: i, className: "tr" + (r.strong ? " tr--strong" : "") },
            h("span", { className: "tr__ic tr__ic--" + r.tone }, ic(r.icon, 15)),
            h("div", { className: "tr__b" }, h("span", { className: "tr__n" }, r.name), h("span", { className: "tr__t" }, r.text)))),
          s.running && h("li", { key: "run-" + s.running.name, className: "tr tr--run" },
            h("span", { className: "tr__ic tr__ic--run" }, ic(s.running.icon, 15)),
            h("div", { className: "tr__b" }, h("span", { className: "tr__n" }, s.running.name), h("span", { className: "sk", style: { width: "82%" } }), h("span", { className: "sk", style: { width: "54%" } })),
            h(Spin)))),

      /* what was reported */
      h("section", { className: "details" },
        h("h3", null, "What you reported"),
        h(EventCard, { it: c.item, compact: true }),
        h("dl", { className: "facts" },
          c.sim && h("div", null, h("dt", null, "Received on"), h("dd", null, c.sim.slot + " · " + c.sim.number + " (" + c.sim.operator + ")")),
          c.callKind && h("div", null, h("dt", null, "Type of call"), h("dd", null, c.callKind)),
          h("div", null, h("dt", null, "Reason"), h("dd", null, c.reasonLabel)),
          c.reasonDetail && h("div", null, h("dt", null, "In your words"), h("dd", null, c.reasonDetail)),
          c.note && h("div", null, h("dt", null, "Your comment"), h("dd", null, c.note)),
          p && h("div", null, h("dt", null, "Consent"), h("dd", null, c.revoke ? "Revoke " + p.purpose + " by " + chan(p.channels) : "Keep as it is")))),

      h(Proto, { fast, setFast, onReset: onNew })));
}

/* ==================================================================
   History + shell
   ================================================================== */
const SA_LABEL = { under_review: "Under review", resolved: "Resolved", rejected: "Rejected" };
function History() {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump(n => n + 1); window.addEventListener("sa-filed", f); return () => window.removeEventListener("sa-filed", f); }, []);
  const all = FILED.concat(SEED);
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), WAIT.page); return () => clearTimeout(t); }, []);
  if (!ready) return h("div", { className: "cx min-h-screen bg-background" },
    h(Header, { title: "Complaint history", sub: "Track your complaints", right: false }),
    h("div", { className: "app-page px-5 md:px-8 cx-body", "aria-busy": true }, h(Skel, { rows: 4, kind: "cards" })));
  return h("div", { className: "cx min-h-screen bg-background" },
    h(Header, { title: "Complaint history", sub: "Track your complaints", right: false }),
    h("div", { className: "app-page px-5 md:px-8 cx-body" },
      all.map(c => h("button", { key: c.id, type: "button", className: "hc hc--" + c.state, "aria-label": "Open receipt for " + c.id,
        onClick: () => (c.id === window.__liveId ? nav(-1) : nav("/past/" + c.id)) },
        h("span", { className: "hc__ic" }, ic(/call/i.test(c.mode) ? "phone" : "message", 18)),
        h("div", { className: "hc__b" },
          h("div", { className: "hc__top" },
            h("span", { className: "hc__t" }, (c.brand ? c.brand + " · " : "") + c.mode),
            h("span", { className: "sa-chip sa-chip--" + (c.live ? "live" : c.state) }, c.live ? "Investigating" : SA_LABEL[c.state])),
          h("span", { className: "hc__d" }, c.desc),
          c.live ? h("span", { className: "hc__live" }, h(Spin), c.live)
            : c.wait && c.state === "under_review" ? h("span", { className: "hc__wait" }, ic("clock", 13), c.wait) : null,
          h("span", { className: "hc__m" }, h("span", { className: "hc__id" }, c.id), h("span", null, c.date), c.isNew && h("span", { className: "sa-new" }, "New"))),
        h("span", { className: "hc__go" }, ic("chevron", 16)))),
      h("button", { type: "button", className: "btn btn--primary", onClick: () => nav("/complaint") }, "Raise a complaint")));
}
/* the receipt of an earlier complaint, opened from history: same card, no live investigation */
function PastReceipt({ id }) {
  const c = FILED.concat(SEED).find(x => x.id === id);
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), WAIT.page); return () => clearTimeout(t); }, []);
  const [trailOpen, setTrailOpen] = useState(false);
  if (!c) return h(History);
  if (!ready) return h("div", { className: "cx min-h-screen bg-background" },
    h(Header, { title: "Complaint receipt", sub: "Loading " + c.id, right: false }),
    h("div", { className: "app-page px-5 md:px-8 cx-body", "aria-busy": true }, h(Skel, { rows: 3, kind: "blocks" }), h(Skel, { rows: 4, kind: "cards" })));
  const tone = c.state === "resolved" ? "resolved" : c.state === "rejected" ? "rejected" : "escalated";
  const parts = (c.desc || "").split(" · "), reason = parts[0];
  const head = c.head || (c.state === "resolved" ? parts[1] || "Complaint resolved." : "We’re still checking this.");
  const res = c.res || (c.state === "resolved" ? "We checked your records, reached a decision and closed this complaint." : "We’ve handed this over with the evidence. The result will appear here when the sender responds.");
  const copyId = () => {
    const ok = () => toast("Complaint ID copied");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c.id).then(ok, () => toast("Press and hold the ID to copy it")); else toast("Press and hold the ID to copy it");
  };
  return h("div", { className: "cx min-h-screen bg-background" },
    h(Header, { title: "Complaint receipt", sub: SA_LABEL[c.state] + " · " + c.date, right: false }),
    h("div", { className: "app-page px-5 md:px-8 cx-body" },
      h("section", { className: "rc", "data-tone": tone },
        h("div", { className: "rc__top" },
          h("div", { className: "rc__idw" },
            h("span", { className: "eyebrow" }, "Complaint ID"),
            h("button", { type: "button", className: "rc__id", onClick: copyId, "aria-label": "Copy complaint ID " + c.id }, c.id, ic("copy", 14))),
          h("span", { className: "sa-chip sa-chip--" + c.state }, SA_LABEL[c.state])),
        h("dl", { className: "rc__meta rc__meta--2" },
          h("div", null, h("dt", null, "Filed"), h("dd", null, c.date)),
          h("div", null, h("dt", null, "Type"), h("dd", null, (c.brand ? c.brand + " · " : "") + c.mode))),
        h("div", { className: "rc__perf" }),
        h("div", { className: "rc__agent rc__agent--done" },
          h("div", { className: "verdict verdict--in verdict--" + tone },
            h("span", { className: "eyebrow eyebrow--tone" }, c.state === "under_review" ? (c.wait || "In progress") : c.verdict || "Resolution"),
            h("h3", null, head),
            h("p", null, res),
            c.state === "under_review" && h("div", { className: "status status--lg", "data-state": "wait" }, h(Spin), h("span", null, c.pending ? "Waiting on: " + c.pending.name : "Waiting for the sender")),
            c.state === "under_review" && h("p", { className: "fine" }, ic("clock", 12), "Most complaints close in under a minute. This one needs a reply from outside DigiConsent, so it is taking longer. We’ll notify you when it closes.")))),
      (c.checks || c.pending) && h("section", { className: "trail" + (c.state !== "under_review" && !trailOpen ? " is-folded" : "") },
        h(TrailHead, { count: (c.checks || []).length + (c.state === "under_review" ? " so far" : " steps"), canFold: c.state !== "under_review", open: trailOpen, onToggle: () => setTrailOpen(o => !o) }),
        (c.state === "under_review" || trailOpen) && h("ol", { className: "trail__list" },
          (c.checks || []).map((r, k) => h("li", { key: k, className: "tr" + (/^Decision/.test(r.name) ? " tr--strong" : "") },
            h("span", { className: "tr__ic tr__ic--" + r.tone }, ic(r.icon, 15)),
            h("div", { className: "tr__b" }, h("span", { className: "tr__n" }, r.name), h("span", { className: "tr__t" }, r.text)))),
          c.pending && h("li", { className: "tr tr--run" },
            h("span", { className: "tr__ic tr__ic--wait" }, ic(c.pending.icon, 15)),
            h("div", { className: "tr__b" }, h("span", { className: "tr__n" }, c.pending.name), h("span", { className: "tr__t" }, c.pending.text)),
            h(Spin)))),
      h("section", { className: "details" },
        h("h3", null, "What you reported"),
        h("dl", { className: "facts" },
          c.sender && h("div", null, h("dt", null, /call/i.test(c.mode) ? "Call from" : "Message from"), h("dd", null, c.sender + (c.brand ? " · " + c.brand : ""))),
          h("div", null, h("dt", null, "Reason"), h("dd", null, c.reason || reason)),
          c.head && !c.reason && h("div", null, h("dt", null, "Details"), h("dd", null, c.desc)),
          c.note && h("div", null, h("dt", null, "Your comment"), h("dd", null, c.note)))),
      h("button", { type: "button", className: "btn btn--ghost", onClick: () => nav(-1) }, "Back to history")));
}
function Complaint() {
  const [filed, setFiled] = useState(null);
  const [fast, setFast] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => { window.scrollTo(0, 0); }, [filed, n]);
  return filed
    ? h(Receipt, { key: filed.id, c: filed, fast, setFast, onNew: () => { setFiled(null); setN(x => x + 1); } })
    : h(ComplaintForm, { key: n, onSubmit: setFiled, fast, setFast });
}
function App() {
  const [st, setSt] = useState({ stack: ["/"], n: 0 });   // opens on the home screen
  window.__nav = to => setSt(s => {
    if (typeof to === "number") return s.stack.length > 1 ? { ...s, stack: s.stack.slice(0, -1) } : { ...s, stack: ["/"] };
    if (to === "/wallet") { toast("My Wallet isn’t part of this prototype"); return s; }
    if (to === "/") return { ...s, stack: ["/"] };
    if (to === "/complaint") return { stack: ["/complaint"], n: s.n + 1 };
    return { ...s, stack: s.stack.concat(to) };
  });
  const r = st.stack[st.stack.length - 1], inFlow = st.stack.includes("/complaint");
  useEffect(() => { if (r !== "/complaint") window.scrollTo(0, 0); }, [r]);
  /* the complaint stays mounted under History, so an investigation keeps running while you look away */
  return h(React.Fragment, null,
    inFlow && h("div", { hidden: r !== "/complaint" }, h(Complaint, { key: st.n })),
    r === "/complaint-history" ? h(History) : r.indexOf("/past/") === 0 ? h(PastReceipt, { key: r, id: r.slice(6) }) : r === "/" ? h(Home) : null);
}
