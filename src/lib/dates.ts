export const TZ = process.env.RESTAURANT_TZ || "Asia/Kolkata";

export type RangeKey = "today" | "yesterday" | "7d" | "30d" | "90d" | "6m" | "12m" | "custom";

function partsIn(d: Date, tz = TZ) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(d)
      .map((x) => [x.type, x.value])
  ) as Record<string, string>;
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute, s: +p.second };
}

/** Offset (ms) of `tz` from UTC at instant `d`. */
function tzOffset(d: Date, tz = TZ) {
  const p = partsIn(d, tz);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(+d / 1000) * 1000;
}

/** The UTC instant of local midnight for y-m-d in the restaurant timezone (month is 1-based, overflow allowed). */
export function zonedMidnight(y: number, m: number, d: number, tz = TZ) {
  const guess = new Date(Date.UTC(y, m - 1, d));
  return new Date(+guess - tzOffset(guess, tz));
}

/** Today's date as YYYY-MM-DD in the restaurant timezone. */
export function todayStr(offsetDays = 0) {
  const p = partsIn(new Date());
  const dt = new Date(Date.UTC(p.y, p.m - 1, p.d + offsetDays));
  return dt.toISOString().slice(0, 10);
}

/** Resolve a named range (or custom from/to YYYY-MM-DD) into [from, to) bounds in the restaurant timezone. */
export function resolveRange(range: string | null, from?: string | null, to?: string | null) {
  const p = partsIn(new Date());
  const day = (offset: number) => zonedMidnight(p.y, p.m, p.d + offset);
  const tomorrow = day(1);

  switch (range as RangeKey) {
    case "today":
      return { from: day(0), to: tomorrow, bucket: "hour" as const };
    case "yesterday":
      return { from: day(-1), to: day(0), bucket: "hour" as const };
    case "7d":
      return { from: day(-6), to: tomorrow, bucket: "day" as const };
    case "90d":
      return { from: day(-89), to: tomorrow, bucket: "day" as const };
    case "6m":
      return { from: zonedMidnight(p.y, p.m - 5, 1), to: tomorrow, bucket: "month" as const };
    case "12m":
      return { from: zonedMidnight(p.y, p.m - 11, 1), to: tomorrow, bucket: "month" as const };
    case "custom": {
      const ok = (s?: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
      if (ok(from) && ok(to)) {
        const [fy, fm, fd] = from!.split("-").map(Number);
        const [ty, tm, td] = to!.split("-").map(Number);
        const f = zonedMidnight(fy, fm, fd);
        const t = zonedMidnight(ty, tm, td + 1);
        if (f < t) {
          const days = (+t - +f) / 86400000;
          return { from: f, to: t, bucket: days > 120 ? ("month" as const) : days <= 2 ? ("hour" as const) : ("day" as const) };
        }
      }
      return { from: day(-29), to: tomorrow, bucket: "day" as const };
    }
    case "30d":
    default:
      return { from: day(-29), to: tomorrow, bucket: "day" as const };
  }
}

export const bucketFormat = (b: "hour" | "day" | "month") => (b === "hour" ? "%Y-%m-%d %H:00" : b === "day" ? "%Y-%m-%d" : "%Y-%m");

export function startOfMonth() {
  const p = partsIn(new Date());
  return zonedMidnight(p.y, p.m, 1);
}
export function startOfToday() {
  const p = partsIn(new Date());
  return zonedMidnight(p.y, p.m, p.d);
}
