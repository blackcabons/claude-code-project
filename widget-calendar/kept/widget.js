// 콘텐츠 달력: 구글 시트 '달력' 탭의 할 일을 보여 주고, 체크하면 시트에도 체크한다.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const SHEET = "1eFQGYV0bQI0d-PTzpex7t-pZnifjRumz6dMsPQ1vpww", TAB = "'달력'", GID = 1001, COLS = "ABCDEFGHIJKLMN";
const RED = { light: "#C4281C", dark: "#FF9C8A" }, ACC = { light: "#6E5BD0", dark: "#B9AEFF" }, ON = { light: "#FFFFFF", dark: "#17151F" };
const S = system({ ground: { light: "#F7F5FF", dark: "#17151F" }, well: { light: "#EEEAFB", dark: "#262236" }, ink: { light: "#2E2A4F", dark: "#EEEAFB" },
  gray: { light: "#2E2A4FB3", dark: "#EEEAFBB3" }, muted: { light: "#2E2A4F8C", dark: "#EEEAFB8C" }, accent: ACC });
const { t, second, round, main, quiet, root, gray, ink } = S;
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WEEK = "일월화수목금토", EVERY = 30;
const link = id => "https://docs.google.com/spreadsheets/d/" + SHEET + "/edit#gid=" + GID + "&range=" + id;
const bool = v => v === true || v === "TRUE" ? true : v === false || v === "FALSE" ? false : null;

// 시트의 값을 할 일 목록으로: 날짜 줄(12/21 ...) 아래 칸은 그 날짜, '날짜 미정' 아래는 날짜 없음.
const parse = (values, today) => { const items = [], year = partsOf(today).year; let dates = null;
  values.forEach((row, i) => { if (!Array.isArray(row)) return; const r = i + 3, c0 = String(row[0] ?? "").trim();
    if (/^\d{1,2}\/\d{1,2}$/.test(c0)) { dates = []; for (let c = 0; c < 14; c += 2) { const m = /^(\d{1,2})\/(\d{1,2})$/.exec(String(row[c] ?? "").trim());
        if (!m) { dates[c] = null; continue; } let d = dayAt(year, +m[1], +m[2]); if (d - today > 180) d = dayAt(year - 1, +m[1], +m[2]); else if (today - d > 180) d = dayAt(year + 1, +m[1], +m[2]); dates[c] = d; } return; }
    if (c0 === "날짜 미정") { dates = []; return; }
    for (let c = 0; c < 14; c += 2) { const done = bool(row[c]), name = String(row[c + 1] ?? "").trim();
      if (done === null || !name) continue; items.push({ id: COLS[c] + r, day: dates?.[c] ?? null, name: name.slice(0, 120), done, ord: items.length }); } });
  return items; };

widget = {
  layout: 2,
  initialState: { items: [], at: 0, armed: null, last: null }, refreshMinutes: EVERY,
  leftOut: { small: ["refresh", "undo"] },
  async load(ctx) {
    const r = await connector.call("get_values", { spreadsheetId: SHEET, range: TAB + "!A3:N40" }), d = r.data?.content ?? r.data;
    if (!d || typeof d !== "object") throw new Error("get_values gave another shape");
    const values = d.values ?? [];
    if (!Array.isArray(values)) throw new Error("get_values gave no rows");
    ctx.state.items = parse(values, dayOf(ctx.now, ctx.timeZone)); ctx.state.at = ctx.now;
  },
  timeline(ctx) { const a = ctx.state.armed?.until; return [...(a > ctx.now ? [{ at: a, state: { armed: null } }] : []), ...midnights(ctx.now)]; },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    async done(ctx, a) { await mark(ctx, a.id, true); },
    async undo(ctx) { if (ctx.state.last) await mark(ctx, ctx.state.last, false); },
  },
  render(ctx) { return draw(ctx); },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const { todo, total } = today(ctx); return Gauge({ value: total - todo, min: 0, max: Math.max(1, total), valueLabel: String(todo), label: "오늘", style: "circularCapacity" }); },
    rectangular: ctx => { const { todo, first } = today(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT },
      Text("오늘 할 일", { font: 15, weight: "semibold", lineLimit: 1 }), Text(first ? first.name : "모두 끝났어요", { font: 15, lineLimit: 1 }),
      Text(todo + "개 남음", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => Text("오늘 할 일 " + today(ctx).todo + "개"),
  },
};

// 체크 1번 = 시트에 1번 쓰기. 처음 쓰기가 확인을 원하면 '한 번 더'를 보인다.
async function mark(ctx, id, value) { const s = ctx.state, it = s.items.find(x => x.id === id); if (!it || it.done === value) return;
  try { await connector.call("update_values", { spreadsheetId: SHEET, range: TAB + "!" + id, values: [[value]] }); }
  catch (e) { if (!e.confirm) throw e; s.armed = { id: value ? id : "undo", until: ctx.now + 20000 }; return; }
  it.done = value; s.armed = null; s.last = value ? id : null; }

function today(ctx) { const d = dayOf(ctx.now, ctx.timeZone), all = ctx.state.items.filter(x => x.day === d), open = all.filter(x => !x.done);
  return { todo: open.length, total: all.length, first: open[0] }; }

function draw(ctx) {
  const f = ctx.family, s = ctx.state, small = f === "small", medium = f === "medium", wide = f === "extraWide", xl = f === "extraLarge" || wide;
  const now = dayOf(ctx.now, ctx.timeZone), armed = id => s.armed?.id === id && s.armed.until > ctx.now;
  const list = s.items.filter(x => !x.done && x.day === now).sort((a, b) => a.ord - b.ord), tomorrow = s.items.filter(x => !x.done && x.day === now + 1).length, todayAll = s.items.filter(x => x.day === now).length;
  const doneN = s.items.filter(x => x.done).length, total = s.items.length;
  const size = 13, cols = wide ? (ctx.width - 32 - 32) / 2 : ctx.width - 40;
  const tools = HStack({ spacing: 4, frameAlign: "topTrailing", maxWidth: "infinity" }, Spacer(),
    round("arrow-bend-up-left", armed("undo") ? "한 번 더 누르면 되돌리기" : "되돌리기", "undo", {}, { hidden: !s.last }),
    round("arrow-clockwise", "새로고침", "refresh", {}, { width: 36, padding: { trailing: 4 }, frameAlign: "trailing" }));

  const strip = w => { const cw = Math.floor((w - 44) / 7);
    return HStack({ spacing: 6, padding: { horizontal: 4 } }, weekOf(now, 1).map(d => { const all = s.items.filter(x => x.day === d), open = all.filter(x => !x.done).length, isT = d === now, fg = isT ? ON : ink;
      return VStack({ spacing: 2, width: cw, height: 52, background: isT ? ACC : S.well, cornerRadius: 12 },
        t(WEEK[partsOf(d).weekday], 13, "regular", { color: isT ? ON : gray }), t(partsOf(d).n, 15, "bold", { color: fg }),
        HStack({ spacing: 3, height: 8 }, open ? daysFrom(0, Math.min(open, 3)).map(() => Circle({ fill: fg, width: 5, height: 5 }))
          : all.length ? Icon("check", { font: 13, weight: "bold", color: fg, label: "다 했어요" }) : Circle({ fill: { color: fg, opacity: 0.2 }, width: 5, height: 5 }))); })); };
  const bar = w => VStack({ align: "leading", spacing: 6, height: 44, padding: { horizontal: 4 } },
    HStack({ maxWidth: "infinity" }, t("전체 진행", 13, "semibold"), Spacer(), second(doneN + " / " + total + " 완료", 13, { monospacedDigit: true })),
    ZStack({ align: "leading", width: w - 8, height: 10 }, Capsule({ fill: { color: ink, opacity: 0.15 }, width: w - 8, height: 10 }),
      Capsule({ fill: ACC, width: Math.max(10, (w - 8) * (total ? doneN / total : 0)), height: 10, hidden: !doneN })));
  if (!list.length) { const big = !s.at ? "불러오는 중" : todayAll ? "모두 완료" : "할 일 없음", icon = todayAll ? "check-circle" : "calendar", gap = n => Spacer({ minLength: n, maxHeight: n });
    const next = s.items.filter(x => !x.done && x.day === now + 1).sort((a, b) => a.ord - b.ord), tm = "내일 할 일 " + next.length + "개";
    const again = round("arrow-clockwise", "새로고침", "refresh", {}, { frameAlign: "trailing" });
    if (small) return VStack({ ...root, align: "leading", spacing: 4 }, S.tile(icon), Spacer(), S.hero("오늘", big, 17), second(tm, 15));
    if (medium) return VStack({ ...root, align: "leading", spacing: 0 }, strip(cols), gap(12), HStack({ maxWidth: "infinity", align: "bottom" },
      VStack({ align: "leading", spacing: 0, ...LEFT }, second("오늘 · " + tm, 15), t(big, 28, "bold", { accentable: true })), round("arrow-clockwise", "새로고침", "refresh", {}, { frameAlign: "bottomTrailing" })));
    const up = s.items.filter(x => !x.done && x.day > now).sort((a, b) => a.day - b.day || a.ord - b.ord), avail = ctx.height - 40 - (wide ? 0 : 52 + 16) - 52 - 16 - 18 - 8 - 12 - (xl && !wide ? 60 : 0);
    const k = Math.max(1, Math.floor(avail / 32)), rh = Math.floor(avail / k), dl = d => d === now + 1 ? "내일" : partsOf(d).month + "/" + partsOf(d).n;
    const names = up.slice(0, k).map(x => Link(link(x.id), HStack({ spacing: 8, height: rh, ...LEFT }, second(dl(x.day), 15, { width: 44 }), t(x.name, 15, "regular", LEFT))));
    const body = w => VStack({ align: "leading", spacing: 0, width: w }, HStack({ align: "center", spacing: 12, maxWidth: "infinity" }, S.tile(icon), S.hero("오늘", big, 28), Spacer(), again),
      gap(16), t(up.length ? "다음 할 일 · " + tm : "다음 할 일 없음", 15, "semibold"), gap(8), VStack({ align: "leading", spacing: 0, ...LEFT }, names));
    if (wide) return HStack({ ...root, spacing: 32, align: "top" }, VStack({ spacing: 16, width: cols - 4, align: "leading", maxHeight: "infinity" }, strip(cols - 4), bar(cols - 4), Spacer()), VStack({ width: cols - 4, maxHeight: "infinity" }, body(cols - 4), Spacer()));
    return VStack({ ...root, align: "leading", spacing: 0 }, strip(cols), gap(16), body(cols), Spacer(), xl ? gap(16) : null, xl ? bar(cols) : null); }

  const key = x => { const word = armed(x.id) ? "한 번 더" : "완료";
    if (!small && !medium) return Toggle({ isOn: false, style: "check", action: "done", args: { id: x.id }, font: 17, width: 96, height: 44, frameAlign: "trailing", padding: { trailing: 4 } }, t(word, size, "semibold"));
    return (armed(x.id) ? main : quiet)(word, "done", { id: x.id }, { width: small ? 64 : 76, height: 32, padding: 0, font: size }); };
  const words = (x, h) => Link(link(x.id), HStack({ height: h, ...LEFT }, t(x.name, medium ? size : 15, "semibold", { lineLimit: 2, textAlign: "leading", ...LEFT })));
  const top = xl ? 52 + 8 + 44 + 12 : f === "large" ? 52 + 8 : 0;
  const n = small || medium ? 1 : wide ? 5 : xl ? 6 : 4, h = Math.floor((ctx.height - 40 - (wide ? 0 : top) - 32) / (medium ? 2 : n));
  const row = x => small ? VStack({ align: "leading", spacing: 4, height: h, ...LEFT }, Link(link(x.id), t(x.name, size, "semibold", { lineLimit: 3, textAlign: "leading", ...LEFT })),
      Spacer({ minLength: 0 }), HStack({ spacing: 4 }, Spacer(), key(x)))
    : HStack({ spacing: 12, align: "center", maxWidth: "infinity" }, words(x, h), key(x));
  const head = small ? "오늘 " + list.length + "개" : "오늘 할 일 " + list.length + "개";
  const pages = List({ id: "todo", spacing: 0, padding: { leading: 4 } }, Header({ height: 32, padding: { trailing: small ? 0 : 76 } },
    t(head, small || medium ? 15 : 17, "semibold", { contentTransition: "numericText", accentable: true, minScale: 0.8, ...LEFT })), list.slice(0, 30).map(row));
  const listBlock = ZStack({ align: "topTrailing", ...FULL }, pages, small ? null : HStack({ height: 32 }, tools));
  if (small || medium) return VStack({ ...root, padding: 0 }, listBlock);

  if (wide) return HStack({ ...root, padding: 0, spacing: 32, align: "top" },
    VStack({ spacing: 16, width: cols, maxHeight: "infinity", align: "leading" }, strip(cols), bar(cols), Spacer()), VStack({ width: cols, maxHeight: "infinity" }, listBlock));
  return VStack({ ...root, padding: 0, spacing: 0 }, strip(cols + 8), Spacer({ minLength: 8, maxHeight: 8 }), xl ? bar(cols + 8) : null, xl ? Spacer({ minLength: 12, maxHeight: 12 }) : null, listBlock);
}
