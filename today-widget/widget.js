// 오늘 할 일: 3개의 업무를 체크하는 위젯. 할 일 목록을 바꾸려면 Claude에게 말하면 TASKS가 바뀝니다.
const TASKS = ["카드뉴스", "유튜브 영상 올리기", "쇼핑릴스"];

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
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
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const NOTE = "#FFE9A8", NOTE_INK = "#3A3020", PIN = "#F2A0A8", DONE = { light: "#6E5BD0", dark: "#C3B8FF" }, TRACK = { light: "#2E2A4F26", dark: "#F2EFFF2E" };
const { t, second, hero, main, quiet, root: base, muted } = system({ ground: { light: "#EEEAFB", dark: "#26233A" }, well: { light: "#E2DCF7", dark: "#322E4A" }, ink: { light: "#2E2A4F", dark: "#F2EFFF" }, gray: { light: "#2E2A4FB3", dark: "#F2EFFFB8" }, accent: DONE, muted: { light: "#2E2A4F99", dark: "#F2EFFF94" } });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, WIDE = { maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } };

const today = ctx => dayOf(ctx.now, ctx.timeZone);
const doneOf = (ctx, day = today(ctx)) => (ctx.state.log[day] || []).filter(n => TASKS.includes(n));

widget = {
  layout: 2,
  initialState: { log: {} },   // 날짜(일 번호)마다 끝낸 할 일 이름
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    toggle(ctx, a) {
      const d = today(ctx), g = doneOf(ctx, d);
      const log = { ...ctx.state.log, [d]: g.includes(a.name) ? g.filter(n => n !== a.name) : [...g, a.name] };
      for (const k of Object.keys(log)) if (+k < d - 40) delete log[k];
      ctx.state.log = log;
    },
    reset(ctx) { ctx.state.log = { ...ctx.state.log, [today(ctx)]: [] }; },
  },
  render(ctx) {
    const f = ctx.family, H = ctx.height, done = doneOf(ctx), left = TASKS.length - done.length, all = left === 0;
    const open = TASKS.filter(n => !done.includes(n));
    const countText = all ? "완료" : left + "개 남음";
    const root = { ...base, align: "leading", spacing: 0 };
    // 모티프: 노란 메모지. 남은 개수를 담는다.
    const note = (w, h, big) => ZStack({ align: "topLeading", width: w, height: h, background: NOTE, cornerRadius: "concentric", label: "오늘 할 일 " + countText },
      Circle({ fill: PIN, width: 12, height: 12, offset: { x: w / 2 - 6, y: 8 } }),
      VStack({ align: "leading", spacing: 2, padding: 12, ...FULL, frameAlign: "bottomLeading" },
        t(all ? "오늘 할 일" : "남은 할 일", 15, "regular", { color: { color: NOTE_INK, opacity: 0.8 } }),
        t(all ? "완료" : left + "개", big, "bold", { color: NOTE_INK, contentTransition: "numericText", accentable: true })));
    const bar = () => HStack({ spacing: 6, height: 10, maxWidth: "infinity", label: done.length + " / " + TASKS.length + " 완료" },
      TASKS.map(n => Capsule({ fill: done.includes(n) ? DONE : TRACK, height: 10, maxWidth: "infinity" })));
    const tick = (on, name) => Icon(on ? "check-square" : "square", { style: on ? "fill" : "regular", label: (on ? "완료, " : "안 함, ") + name, font: 20, color: on ? DONE : muted });
    const row = (h, font = 15, state = false) => name => { const on = done.includes(name);
      return Button({ action: "toggle", args: { name } }, HStack({ spacing: 8, height: h, maxWidth: "infinity" }, tick(on, name),
        t(name, font, on ? "regular" : "semibold", { color: on ? muted : base.color, strikethrough: on, lineLimit: 2, padding: { trailing: 4 }, ...LEFT }),
        state ? t(on ? "완료" : "남음", font, "semibold", { color: on ? DONE : muted, fixedSize: true }) : null)); };
    const again = main("다시 시작", "reset", undefined, WIDE);
    const resetQuiet = quiet("다시 시작", "reset", undefined, { hidden: done.length === 0 });

    if (f === "small") return VStack(root,
      hero("오늘 할 일", countText, 28),
      Spacer({ minLength: 0 }),
      all ? again : row(40, 13)(open[0]));

    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 },
      note(120, H - 40, 28),
      all ? VStack({ ...FULL, spacing: 8 }, Spacer({ minLength: 0 }), t("모두 끝냈어요", 15, "semibold", LEFT), again)
        : VStack(FULL, List({ id: "tasks", spacing: 0 }, TASKS.map(row((H - 40) / 3, 13)))));

    const head = VStack({ align: "leading", spacing: 12 },
      HStack({ align: "top", spacing: 8 }, hero(sayDay(today(ctx), ctx.locale, { month: "long", day: "numeric", weekday: "short" }), countText, 34), Spacer({ minLength: 0 }), resetQuiet),
      bar());
    const week = daysFrom(today(ctx) - 6, 7), hasPast = week.slice(0, 6).some(d => doneOf(ctx, d).length);
    const history = (w, h) => VStack({ align: "leading", spacing: 8, maxWidth: "infinity" },
      t("최근 7일", 15, "semibold"),
      HStack({ spacing: 8, maxWidth: "infinity" }, week.map(d => { const n = doneOf(ctx, d).length, me = d === today(ctx);
        return VStack({ spacing: 6, maxWidth: "infinity" },
          ZStack({ align: "bottom", width: w, height: h, label: sayDay(d, ctx.locale, { weekday: "short" }) + " " + n + "개" },
            Capsule({ fill: n > 0 || me ? DONE : TRACK, width: w, height: Math.max(w, h * n / TASKS.length) })),
          t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, me ? "semibold" : "regular", { color: me ? base.color : muted })); })));
    const nextBox = () => ZStack({ align: "topLeading", ...FULL, background: NOTE, cornerRadius: "concentric" },
      Circle({ fill: PIN, width: 12, height: 12, offset: { x: 16, y: 12 } }),
      VStack({ align: "leading", spacing: 4, padding: 16, ...FULL, frameAlign: "bottomLeading" },
        t(all ? "오늘" : "다음 할 일", 15, "regular", { color: { color: NOTE_INK, opacity: 0.8 } }),
        t(all ? "모두 끝냈어요" : open[0], 28, "bold", { color: NOTE_INK, lineLimit: 2 })));
    const rowH = 52, list = List({ id: "tasks", spacing: 0 }, TASKS.map(row(rowH, 15, true)));
    if (f === "large") return VStack({ ...root, spacing: 16 }, head, list);
    if (f === "extraLarge") return VStack({ ...root, spacing: 16 }, head, VStack({ height: TASKS.length * rowH }, list), hasPast ? history(28, 72) : null, nextBox());
    return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 16, ...FULL }, head, hasPast ? history(22, 48) : null, nextBox()),
      VStack(FULL, List({ id: "tasks", spacing: 0 }, TASKS.map(row(56, 15, true)))));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const n = doneOf(ctx).length; return Gauge({ value: n, min: 0, max: TASKS.length, valueLabel: String(TASKS.length - n), label: "남음", style: "circularCapacity" }); },
    rectangular: ctx => { const n = doneOf(ctx).length, open = TASKS.filter(x => !doneOf(ctx).includes(x));
      return VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" },
        Text("오늘 할 일", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(open.length ? "다음: " + open[0] : "모두 끝냈어요", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Progress({ value: n, total: TASKS.length })); },
    inline: ctx => Text("할 일 " + (TASKS.length - doneOf(ctx).length) + "개 남음"),
  },
};
