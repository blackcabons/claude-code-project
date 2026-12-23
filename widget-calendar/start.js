// ICONS. `Icon(name, {style, fill})` draws Phosphor Icons by their names ("arrow-up-right"), in a square of 1.2 x the font. No SF Symbols, no logos. The drawing is smaller than its square: font 17 beside words and in buttons, 20 in a tile. Find a name: `check.mjs --icons coffee rain`.
// STYLES. No `style`: lines, for controls and beside words; bold at weight semibold or more, also an inherited one ("bold" and "regular" force it). "fill": solid, for the on state, tiny sizes and busy ground. "duotone": thin lines over a pale shape, for things (sun, cup, pet) from font 17 on: take it where icons tell rows or cells apart, and for an empty state. The prop `fill` gives that shape a second color: the thing's own or the accent. Keep it far from the lines' color in both modes, as in `Icon("sun", {font: 28, style: "duotone", color: "#3A2A00", fill: "#FFC53D"})`; under white lines take a middle or deep tone. A tinted or clear Home Screen drops that color: never show a state by it. 1 style for the things of a widget, plus "fill" for on. plus, minus, x, check, checks and dots-three keep lines: fill and duotone put them in a box. fill does so with waves, chart-line and list-checks too, and puts snowflake on a disc.
// AN IDEA that you may use, not a rule: if the widget is about 1 thing that an icon shows well (a cat, a plant, a coffee, a race, a target), 1 duotone icon of it in 2 colors, font 40 to 56, can name the subject in the FIRST picture. Pick its place by the direction: beside the title, beside the number, in a corner, in a ring, on a badge or a stamp. Look the thing up with `--icons`. Leave it out where you draw the thing, or where the number or the manner needs the room.
// Actions: plus minus x check checks plus-circle x-circle check-circle circle play pause stop shuffle arrow-clockwise (refresh) arrow-counter-clockwise (reset) arrow-bend-up-left (undo) arrows-clockwise pencil-simple trash copy export (share) magnifying-glass gear-six dots-three
// Arrows: arrow-up arrow-down arrow-left arrow-right arrow-up-right arrow-square-out caret-up caret-down caret-left caret-right trend-up trend-down
// State: warning warning-circle info question prohibit seal-check lock lock-open eye eye-slash bell bell-slash cloud-slash (offline) star heart flag push-pin thumbs-up smiley crown target trophy lightning lightbulb fire sparkle
// Time, sky, place: clock timer alarm hourglass calendar sun sun-horizon moon moon-stars cloud cloud-sun cloud-rain cloud-snow cloud-fog cloud-lightning drop wind snowflake umbrella thermometer globe map-pin house buildings tree leaf mountains waves
// Things: envelope chat phone user users book-open note file folder list-checks gift ticket key coffee fork-knife pill barbell bed bicycle car train airplane person-simple-run paw-print plant credit-card wallet coins chart-bar chart-line gauge camera music-note headphones game-controller dice-five cake wrench broom brain
// 4 names draw another thing than in Phosphor: memory a brain, notification a bell, share an arrow out of a box, book an open book. Names in older widgets (add, starFilled) still work. Weather in 2 or 3 colors: `skyGlyph` of parts.js, not mixed with the cloud icons. If no icon shows the thing: draw it, say it in a word, or leave it out: no icon of another meaning, no emoji in its place. A thin icon over 40 pt is no hero: take duotone or fill, or draw it.

// 1. FUNCTIONS. Copy into widget.js only those that you use, as they are, with those that they call. x, y, w, h, d, r are points from the top left. A part with x and y goes into pin(...).
// PARTS. Copy the ones that you need, as they are. x, y, w, h, d are points from the top left of the widget. A part with x and y goes into pin(...).
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const pin = (...kids) => ZStack({ align: "topLeading", ...FULL, frameAlign: "topLeading" }, kids);
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);   // a part with its own 0...1 room for Paths
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;                                       // the same chance at each render
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
// system(): the parts of TYPE AND GRID in 1 palette, each color a {light, dark} pair or 1 value. With no argument: the white card. root: the props of the root. t: a text in the ink, second: in gray. hero: a value under its label. pair: a title over its gray line. chip: a value on a flat sign. tile: an icon on a plate. box: a group on the well color. main and quiet take o.icon and o.font. round: a button with only an icon. Its code is in the example.
// DATES AND COUNTS. Do not work out a date, a count of days, a streak or the moon anew: copy these, as they are. The first 5 (DAY, dayAt, FORMATS and formatOf, dayOf, partsOf) go with each of the others.
// A day is a whole number here: the count of calendar days since Jan 1 1970. Days add and subtract as numbers, with no hours, no zone and no change of the clocks between them. dayAt, dayOf, nextOccurrence and nextWeekday give such a day.
// now is ctx.now and zone is ctx.timeZone, each time. when: ms, seconds (as many APIs send them), a Date, a day, or a text of an API ("2026-11-30", "2026-11-30T18:00": the day as it stands there. With "Z" or "+01:00" at its end: that moment, in the zone).
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const daysUntil = (when, now, zone) => dayOf(when, zone) - dayOf(now, zone);                                        // calendar days: 0 is today, 1 is tomorrow, below 0 is past
const sayIn = n => (n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? "in " + n + " days" : -n + " days ago");
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);                                       // "1 day", "2 days", "0 days"
const nextOccurrence = (month, n, now, zone) => { const today = dayOf(now, zone), year = partsOf(today).year; for (let y = year; y <= year + 8; y++) { const day = dayAt(y, +month, +n); if (day >= today && partsOf(day).n === +n) return day; } return undefined; };   // a birthday, a holiday: today counts. Feb 29 waits for a leap year. Feb 30: undefined
const nextWeekday = (weekday, now, zone) => { const today = dayOf(now, zone); return today + (weekday - partsOf(today).weekday + 7) % 7; };   // today counts
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
// For `timeline`: 1 picture ahead at the start of each of the next n days, by the iPhone's own clock and zone. No code runs by itself at midnight. With `refreshMinutes: 720` the list is made anew long before it ends, and each entry costs memory and time, so 3 are enough: timeline(ctx) { return midnights(ctx.now); }
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);         // the 7 days of the week that holds the day. firstWeekday: 0 Sunday, 1 Monday
const weekNumber = day => { const thursday = day - (partsOf(day).weekday + 6) % 7 + 3; return 1 + Math.floor((thursday - dayAt(partsOf(thursday).year, 1, 1)) / 7); };   // ISO 8601
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };   // rows of 7 cells. Leave a cell empty, or faint, when inMonth is false
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));   // the head of the grid, in the same order
// markOf(day): true (or 1, or a time) when the day is done, false when it has failed, undefined when it has no mark. Today with no mark is still open and does not end the streak. Today failed gives 0. The count stops at the first day that is not done, and after 10 years.
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const bestStreak = (markOf, first, today) => { let best = 0, run = 0; for (let day = first; day <= today; day++) { run = markOf(day) ? run + 1 : 0; best = Math.max(best, run); } return best; };
const share = (part, whole) => (!(whole > 0) || !(part > 0) ? 0 : part >= whole ? 100 : Math.min(Math.max(Math.round(part / whole * 100), 1), 99));   // the % for the words, rounded. 100 only when all is done, 0 only when nothing is. The bar takes part / whole
// hard: a box with an outline of 3 pt and a hard shadow, all as shapes, so that no stroke runs round the words. face, edge, drop: its 3 colors. off: how far the shadow stands out, to the right and down. r: corner radius. kids stand centered on the face.
const hard = (x, y, w, h, face, edge, drop, off = 5, r = 0, ...kids) => box(x, y, w + off, h + off, RoundedRectangle({ radius: r, fill: drop, width: w, height: h, offset: { x: off, y: off } }), RoundedRectangle({ radius: r, fill: edge, width: w, height: h }),
  RoundedRectangle({ radius: Math.max(0, r - 3), fill: face, width: Math.max(1, w - 6), height: Math.max(1, h - 6), offset: { x: 3, y: 3 } }), ZStack({ width: w, height: h }, kids));
// perforation: a dotted line to tear along, len pt long, as ONE Path.
const perforation = (len, vertical, color, t = 2.5) => Path({ d: vertical ? [["M", 0.5, 0], ["L", 0.5, 1]] : [["M", 0, 0.5], ["L", 1, 0.5]], stroke: color, lineWidth: t, dash: [t * 0.8, t * 2.4], lineCap: "round", width: vertical ? t + 2 : len, height: vertical ? len : t + 2 });
// tear: the perforation with a round notch at each end, across a card. x, y: where the line meets the card's first rim, len: the card's width (or height, if vertical). ground: the color behind the card.
const tear = (x, y, len, vertical, ink, ground, n = 12) => box(vertical ? x - n / 2 : x - n / 2, vertical ? y - n / 2 : y - n / 2, vertical ? n : len + n, vertical ? len + n : n, Circle({ fill: ground, width: n, height: n }),
  Circle({ fill: ground, width: n, height: n, offset: vertical ? { x: 0, y: len } : { x: len, y: 0 } }), Group({ offset: vertical ? { x: n / 2 - 2.25, y: n * 1.4 } : { x: n * 1.4, y: n / 2 - 2.25 } }, perforation(Math.max(4, len - n * 1.8), vertical, ink)));
// scallop: the d of a round seal with n bumps on its rim. depth: how deep the valleys are, as a share of the box.
const scallop = (n = 24, depth = 0.035) => { const m = Math.max(6, Math.min(90, Math.round(n))), v = 0.5 - depth, c = 1 - v * Math.cos(Math.PI / m), at = (a, q) => [0.5 + Math.cos(a) * q, 0.5 + Math.sin(a) * q], d = [["M", ...at(0, v)]];
  for (let i = 0; i < m; i++) d.push(["Q", ...at(Math.PI * (2 * i + 1) / m, Math.min(0.5 / Math.cos(Math.PI / m), c)), ...at(Math.PI * (2 * i + 2) / m, v)]); return [...d, ["Z"]]; };

// 2. THE EXAMPLE for your build. Take its build and its finish (type, gaps, parts, calm), not its colors. For the very same subject keep its motif too.
// EXAMPLE, level 2. Build: to-dos from a connector, with Done on each. The request: "a widget with my open Asana tasks, and a button to mark one done"
// Medium: 2 rows, or 1 task a page if titles are long. Large: rows. No box. Learn: "Done" and its second tap; late in 1 color; a Link only after the test of its host. Take the tool's names, inputs and shape from the real call.
// widget.json: "connector": {"name": "Asana", "tools": ["get_my_tasks", "update_tasks"]}, "hosts": ["app.asana.com"]
// widget.json: "updates": [{"kind": "poll", "origin": "inferred", "minutes": 30}, {"kind": "clock", "origin": "inferred", "every": 1440}]
// look: {"level":2,"idea":"Which task is due first","hero":"The most urgent task, with Done","verdict":"1 day late / All done","archetype":"color-coded list","palette":"white card, ink, red for late","type":"default, rows 13 over 13"}
// from parts.js, as it is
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
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

const { gray, t, second, hero, tile, round, main, quiet, box, root } = system();
const RED = { light: "#C4281C", dark: "#FF9C8A" };
const EVERY = 30, LATE = (EVERY - 1) * 60000, KEEP = 20, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, P = { privacy: true };
const str = v => (typeof v === "string" ? v.trim() : ""), safe = u => (/^https:\/\/app\.asana\.com\/\d+\/[^\\\s]*$/.test(u) ? String(u) : "");
// Another shape throws: an empty list would say "All done".
const rowsOf = ({ data: d }) => { if (!d || !Array.isArray(d.data)) throw new Error("get_my_tasks gave another shape");
  return d.data.filter(x => x && x.gid && !x.completed).map(x => ({ id: String(x.gid), name: str(x.name) || "Untitled", project: str(x.projects?.[0]?.name), due: str(x.due_on), open: safe(x.permalink_url) }))
    .sort((x, y) => (x.due || "9").localeCompare(y.due || "9")); };

widget = {
  layout: 2,
  initialState: { tasks: [], rest: [], cut: false, more: false, at: 0, armed: null }, refreshMinutes: EVERY,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await connector.call("get_my_tasks", { completed_since: "now", opt_fields: "name,completed,due_on,permalink_url,projects.name", limit: 100 }), all = rowsOf(r);
    ctx.state.tasks = all.slice(0, KEEP); ctx.state.rest = all.slice(KEEP).map(x => ({ due: x.due })); ctx.state.cut = !!r.data.next_page;   // rest: only for the counts
    ctx.state.more = all.length > KEEP || ctx.state.cut; ctx.state.at = ctx.now;
  },
  timeline(ctx) { return [ctx.state.armed?.until, ctx.loadError && ctx.state.at + LATE + 1000, new Date(ctx.now).setHours(24, 0, 1)].filter(x => x > ctx.now).sort((x, y) => x - y).map(at => ({ at, state: { armed: null } })); },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    // The first call can send nothing and throw with confirm: true.
    async done(ctx, a) { const s = ctx.state;
      if (!s.tasks.some(x => x.id === a.id)) return;
      try { await connector.call("update_tasks", { tasks: [{ task: a.id, completed: true }] }); } catch (e) { if (!e.confirm) throw e; s.armed = { id: a.id, until: ctx.now + 20000 }; return; }
      if (s.more) await widget.load(ctx).catch(() => {});   // the change went through: a failed load must not undo it
      s.tasks = s.tasks.filter(x => x.id !== a.id); s.armed = null;
    },
  },
  render(ctx) {
    const f = ctx.family, s = ctx.state, list = s.tasks, small = f === "small", two = f === "medium" && list.every(x => x.name.length < 34), medium = f === "medium" && !two, xl = f === "extraLarge", today = dayOf(ctx.now, ctx.timeZone);
    const again = o => round("arrow-clockwise", "Refresh", "refresh", {}, o);
    if (!list.length) { const [big, note, icon] = s.more || (ctx.loadError && ctx.now - s.at > LATE) ? ["No tasks now", "Not loaded", "cloud-slash"] : !s.at ? ["Opening", "One moment", "list-checks"] : ["All done", "No open tasks", "check-circle"];
      return VStack({ ...root, align: "leading", spacing: 2 }, HStack({ align: "top", maxWidth: "infinity" }, tile(icon), Spacer(), again({ frameAlign: "topTrailing" })), Spacer(), hero(note, big, small ? 17 : 28)); }
    const left = x => dayOf(x.due, ctx.timeZone) - today, date = (x, o) => sayDay(today + left(x), ctx.locale, o);
    const when = x => { const n = left(x); return isNaN(n) ? (small ? "Later" : "No date") : n < 0 ? (small ? "Late" : count(-n, "day") + " late") : !n ? "Today" : small && n < 7 ? date(x, { weekday: "short" }) : n === 1 ? "Tomorrow" : date(x, { month: "short", day: "numeric" }); };
    const size = medium ? 15 : 13, due = (x, o) => second(when(x), size, { ...P, color: left(x) < 0 ? RED : gray, ...o });
    const key = x => { const on = s.armed?.id === x.id && s.armed.until > ctx.now; const word = on ? "Tap again" : "Done";
      // From large on a Toggle: a Button on each row runs the iPhone out of memory.
      if (!small && f !== "medium") return Toggle({ isOn: false, style: "check", action: "done", args: { id: x.id }, font: 17, width: 108, height: 44, frameAlign: "trailing", padding: { trailing: 4 } }, t(word, size, "semibold"));
      return (on || medium ? main : quiet)(word, "done", { id: x.id }, { width: medium ? 88 : 80, height: medium ? 36 : 32, padding: 0, font: size }); };
    const title = (x, o) => t(x.name, size, "semibold", { ...P, lineLimit: 2, textAlign: "leading", ...LEFT, ...o });
    // A long project gives way, the date stays whole.
    const words = (x, height) => (x.open ? kid => Link(x.open, kid) : kid => kid)(VStack({ align: "leading", spacing: medium ? 6 : 4, height, ...LEFT }, title(x),
      HStack({ spacing: 4, ...LEFT }, x.project ? [second(x.project, size, P), second("·", size, { fixedSize: true })] : null, due(x, { fixedSize: true }))));
    const room = ctx.height - (xl ? 156 : 64), h = small || medium ? room : Math.min(96, Math.floor(room / Math.min(xl ? 5 : two ? 2 : 4, list.length)));
    const row = x => small ? VStack({ align: "leading", spacing: 0, height: h, ...LEFT }, title(x, { lineLimit: 3, padding: { trailing: 4 } }), Spacer({ minLength: 0 }), HStack({ spacing: 2 }, due(x, LEFT), key(x)))
      : HStack({ spacing: 12, align: medium ? "bottom" : "center" }, words(x, h), key(x));
    const n = list.length + (s.more ? "+" : "");
    const pages = List({ id: "tasks", spacing: 0, padding: { leading: 4 } }, Header({ height: 32, padding: { trailing: small ? 0 : 36 } }, t(small ? n + " open" : count(n, "open task"), small || medium || two ? 15 : 17, "semibold", { contentTransition: "numericText", accentable: true, ...LEFT })), list.map(row));
    const all = ZStack({ align: "topTrailing", ...FULL }, pages, small ? null : again({ width: 36, padding: { trailing: 4 }, frameAlign: "trailing" }));
    const split = [["Late", n => n < 0], ["Today", n => n === 0], ["Later", n => !(n <= 0)]].map(([word, test], i) => { const k = [...list, ...s.rest].filter(x => test(left(x))).length;
      return box({ height: 80, ...LEFT }, hero(word, k + (s.cut ? "+" : ""), 28, !i && k ? { color: RED } : {})); });
    return VStack({ ...root, padding: 0, spacing: 12 }, xl ? HStack({ spacing: 8 }, split) : null, all);
  },
};
