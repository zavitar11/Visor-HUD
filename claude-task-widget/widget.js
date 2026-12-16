// from start.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };

const P = (light, dark) => ({ light, dark }), PINK = "#FFC9E1", WHITE = "#FFFFFF", INK25 = { color: WHITE, opacity: 0.25 };
const { t, second, ink, gray, root } = system({ ground: P("#6B2AA0", "#451B69"), well: P("#571F84", "#331150"), ink: WHITE, gray: P("#FFFFFFC7", "#FFFFFFB8"), accent: PINK, muted: P("#FFFFFFBF", "#FFFFFF9E") });
const LEFT = { textAlign: "leading", maxWidth: "infinity", frameAlign: "leading" };
const MIN = 60000, SLOT = 10 * MIN;   // the mascot does something else every 10 minutes
const text = v => (typeof v === "string" ? v.trim() : "");

// What the mascot does on standby: icon, words (13 letters at most), eyes
const ACTS = [["coffee", "Tomando café", "open"], ["moon-stars", "De siesta", "shut"], ["book-open", "Leyendo algo", "down"], ["headphones", "Con música", "shut"],
  ["game-controller", "Jugando", "open"], ["barbell", "En el gym", "open"], ["plant", "Riega plantas", "side"], ["lightbulb", "Pensando", "up"],
  ["dice-five", "Tirando dados", "wink"], ["cloud", "Mirando nubes", "up"], ["camera", "Sacando fotos", "wink"], ["cake", "Con pastel", "open"]];
const actAt = (slot, poke) => ACTS[(slot * 7 + poke * 5) % ACTS.length];

// The critter: 1 Path for the body with its 2 eyes cut out, 2 feet, a cursor as its tail, and what it holds
const EYES = { open: [[0.22, 0.3, 0.14, 0.3], [0.64, 0.3, 0.14, 0.3]], shut: [[0.19, 0.42, 0.2, 0.09], [0.61, 0.42, 0.2, 0.09]], side: [[0.32, 0.3, 0.14, 0.3], [0.74, 0.3, 0.14, 0.3]],
  up: [[0.22, 0.18, 0.14, 0.3], [0.64, 0.18, 0.14, 0.3]], down: [[0.22, 0.46, 0.14, 0.22], [0.64, 0.46, 0.14, 0.22]], wink: [[0.22, 0.3, 0.14, 0.3], [0.61, 0.42, 0.2, 0.09]] };
const BODY = [["M", 0.2, 0], ["L", 0.8, 0], ["Q", 1, 0, 1, 0.2], ["L", 1, 0.8], ["Q", 1, 1, 0.8, 1], ["L", 0.2, 1], ["Q", 0, 1, 0, 0.8], ["L", 0, 0.2], ["Q", 0, 0, 0.2, 0], ["Z"]];
const hole = ([x, y, w, h]) => [["M", x, y], ["L", x, y + h], ["L", x + w, y + h], ["L", x + w, y], ["Z"]];
const critter = (s, eyes, prop) => ZStack({ align: "topLeading", width: s, height: s, frameAlign: "topLeading" },
  Path({ d: [...BODY, ...EYES[eyes].flatMap(hole)], fill: PINK, width: s * 0.66, height: s * 0.56, offset: { x: s * 0.04, y: s * 0.3 }, accentable: true }),
  Rectangle({ fill: PINK, width: s * 0.16, height: s * 0.1, offset: { x: s * 0.12, y: s * 0.86 } }),
  Rectangle({ fill: PINK, width: s * 0.16, height: s * 0.1, offset: { x: s * 0.46, y: s * 0.86 } }),
  Rectangle({ fill: WHITE, width: s * 0.09, height: s * 0.28, offset: { x: s * 0.78, y: s * 0.58 } }),
  prop ? Icon(prop, { font: s * 0.26, style: "fill", color: WHITE, width: s * 0.34, height: s * 0.34, offset: { x: s * 0.66, y: 0 } }) : null);

// The feed is live while it is younger than 30 minutes; a finished task stays for 10
const view = ctx => { const s = ctx.state, age = ctx.now - s.at, pct = Math.max(0, Math.min(100, Math.round(s.percent))), slot = Math.floor(ctx.now / SLOT);
  const live = s.at > 0 && !!s.task && age < 30 * MIN && (pct < 100 || age < 10 * MIN), act = actAt(slot, s.poke);
  return { live, pct, slot, act, eyes: live ? ["open", "down", "side", "wink"][(slot + s.poke) % 4] : act[2] }; };
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const bar = (pct, h) => HStack({ spacing: 4, height: h, maxWidth: "infinity" }, Array.from({ length: 10 }, (_, i) =>
  RoundedRectangle({ radius: 3, fill: i < (pct > 0 ? Math.max(1, Math.round(pct / 10)) : 0) ? PINK : INK25, maxWidth: "infinity", height: h })));
const whole = v => (typeof v === "number" && isFinite(v) && v > 0 ? Math.min(99, Math.round(v)) : 0);

widget = {
  layout: 2,
  initialState: { at: 0, task: "", percent: 0, step: "", done: 0, total: 0, poke: 0 },
  refreshMinutes: 10,
  // The iPhone puts the newest data.json into the storage under "data", then runs load(). Each level is tested.
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN, s = ctx.state;
    s.at = isNaN(at) ? 0 : at;
    s.task = d ? text(d.task) : "";
    s.percent = d && typeof d.percent === "number" && isFinite(d.percent) ? d.percent : 0;
    s.step = d ? text(d.step) : "";
    s.total = d ? whole(d.total) : 0;
    s.done = d ? Math.min(whole(d.done), s.total) : 0;
  },
  timeline(ctx) { const slot = Math.floor(ctx.now / SLOT); return Array.from({ length: 6 }, (_, i) => ({ at: (slot + i + 1) * SLOT + 1000, state: {} })); },
  actions: { poke(ctx) { ctx.state.poke = (ctx.state.poke + 1) % 1200; } },
  render(ctx) {
    const f = ctx.family, W = ctx.width - 40, H = ctx.height - 40, s = ctx.state, v = view(ctx), xl = f === "extraLarge";
    const base = { ...root, spacing: 0, align: "leading" };
    const pet = size => Button({ action: "poke", style: "plain", label: "Cambiar actividad" }, critter(size, v.eyes, v.live ? null : v.act[0]));
    const busyWords = (hero, title, lines) => [second(v.pct >= 100 ? "Tarea lista" : "Progreso", 15, LEFT),
      t(v.pct + "%", hero, "bold", { ...LEFT, height: Math.ceil(hero * 1.2), accentable: true, contentTransition: "numericText" }),
      t(s.task, title, "semibold", { lineLimit: lines, minScale: lines > 1 ? 1 : 0.87, ...LEFT, privacy: true })];
    const idleWords = hero => [second("En standby", 15, LEFT), t(v.act[1], hero, "bold", { ...LEFT, height: Math.ceil(hero * 1.2), accentable: true }), second("Sin tareas ahora", 15, LEFT)];
    const clock = ms => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", timeZone: ctx.timeZone, hour12: ctx.units?.hours === 12 }).format(new Date(ms));
    // What the mascot does next, by the clock
    const luego = k => VStack({ align: "leading", spacing: 0, ...LEFT }, t("Luego", 15, "semibold", { height: 24, ...LEFT }), Array.from({ length: k }, (_, i) => { const a = actAt(v.slot + i + 1, s.poke);
      return HStack({ spacing: 8, height: 28, ...LEFT }, Icon(a[0], { font: 17, color: PINK }), t(a[1], 15, "regular", LEFT), second(clock((v.slot + i + 1) * SLOT), 15, { fixedSize: true })); }));
    // Which step it is on: short for medium, with the step's name where there is room
    const paso = !s.total ? "Trabajando" : s.done >= s.total ? count(s.total, "paso") + " hechos" : "Paso " + (s.done + 1) + " de " + s.total;
    const stepLine = second(s.step && s.done < s.total ? (s.total ? paso + ": " : "") + s.step : paso, 15, { lineLimit: 2, ...LEFT, privacy: true });
    const tallWords = VStack({ align: "leading", spacing: 6, ...LEFT }, t(s.task, 17, "semibold", { lineLimit: 2, ...LEFT, privacy: true }), stepLine);
    const heroTop = [second(v.pct >= 100 ? "Tarea lista" : "Progreso", 15, LEFT), t(v.pct + "%", 48, "bold", { ...LEFT, height: 58, minScale: 0.8, accentable: true, contentTransition: "numericText" })];

    if (f === "small") return v.live
      ? VStack(base, HStack({ height: 32, spacing: 0 }, second(v.pct >= 100 ? "Tarea lista" : "Progreso", 13, LEFT), pet(32)),
          t(v.pct + "%", 28, "bold", { ...LEFT, height: 34, accentable: true, contentTransition: "numericText" }),
          t(s.task, 13, "semibold", { lineLimit: 2, ...LEFT, privacy: true }), Spacer({ minLength: 4 }), bar(v.pct, 10))
      : VStack(base, pet(80), Spacer({ minLength: 0 }), second("En standby", 13, LEFT), t(v.act[1], 15, "semibold", { ...LEFT, padding: { top: 4 }, accentable: true }));

    if (f === "medium") { const top = busyWords(34, 15, 1);
      return v.live
        ? VStack(base, HStack({ spacing: 12, align: "top" }, VStack({ align: "leading", spacing: 0, ...LEFT }, top[0], top[1], VStack({ align: "leading", spacing: 6, ...LEFT }, top[2], second(paso, 15, LEFT))), pet(72)),
            Spacer({ minLength: 6 }), bar(v.pct, 10))
        : HStack({ ...root, spacing: 16, align: "center" }, pet(104), VStack({ align: "leading", spacing: 6, ...LEFT }, idleWords(20))); }

    if (f === "extraWide") { const cw = (W - 32) / 2, col = (...kids) => VStack({ align: "leading", spacing: 0, width: cw, maxHeight: "infinity" }, kids);
      return HStack({ ...root, spacing: 32, align: "top" }, col(pet(Math.min(cw, H))),
        v.live ? col(Spacer(), heroTop, Spacer({ minLength: 8 }), tallWords, Spacer({ minLength: 16 }), bar(v.pct, 12), Spacer())
          : col(VStack({ align: "leading", spacing: 6, ...LEFT }, idleWords(34)), Spacer({ minLength: 16 }), luego(5))); }

    // large: the hero beside the critter. extraLarge: the critter on top, 1.5 as large
    if (v.live && !xl) return VStack(base, HStack({ spacing: 16, align: "top", height: 160 }, VStack({ align: "leading", spacing: 0, ...LEFT }, heroTop), pet(160)),
      Spacer({ minLength: 12 }), tallWords, Spacer({ minLength: 12 }), bar(v.pct, 12));
    if (v.live) return VStack(base, pet(Math.min(W, H - 216)), Spacer({ minLength: 8 }), heroTop, Spacer({ minLength: 6 }), tallWords, Spacer({ minLength: 12 }), bar(v.pct, 12));
    return VStack(base, pet(Math.min(W, H - 98 - (xl ? 124 : 0))), Spacer({ minLength: 8 }), VStack({ align: "leading", spacing: 6, ...LEFT }, idleWords(28)),
      xl ? Spacer({ minLength: 16 }) : null, xl ? luego(3) : null);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const v = view(ctx); return v.live ? Gauge({ value: v.pct, max: 100, valueLabel: v.pct + "%", label: "Tarea", style: "circularCapacity" }) : Icon(v.act[0], { font: 28, label: "En standby" }); },
    rectangular: ctx => { const v = view(ctx), line = (s, o = {}) => Text(s, { font: 15, lineLimit: 1, ...o });
      return VStack({ align: "leading", spacing: 3, maxWidth: "infinity", frameAlign: "leading" },
        v.live ? [line(ctx.state.task, { weight: "semibold", privacy: true }), line(v.pct + "% hecho"), Progress({ value: v.pct, total: 100 })]
          : [line("En standby", { weight: "semibold" }), line(v.act[1]), line("Sin tareas ahora", { color: "secondary" })]); },
    inline: ctx => { const v = view(ctx); return Text(v.live ? "Tarea " + v.pct + "%" : "Standby: " + v.act[1]); },
  },
};
