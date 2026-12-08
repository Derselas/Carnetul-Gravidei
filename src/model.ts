import { t, currentLocale } from "./i18n.ts";
export type Row = { id: string; version?: number; [key: string]: any };
export const entities = [
  "patients",
  "pregnancies",
  "obstetric",
  "allergies",
  "medication",
  "visits",
  "appointments",
  "checklist",
  "documents",
] as const;
export type Entity = (typeof entities)[number];
export type Data = Record<Entity, Row[]>;
export const empty: Data = {
  patients: [],
  pregnancies: [],
  obstetric: [],
  allergies: [],
  medication: [],
  visits: [],
  appointments: [],
  checklist: [],
  documents: [],
};
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Bucharest" }).format(
    new Date(),
  );
const day = (s: string) => Date.parse(s + "T00:00:00Z") / 86400000;
export const shift = (s: string, n: number) =>
  new Date((day(s) + n) * 86400000).toISOString().slice(0, 10);
export const ga = (due: string, date: string) => {
  const n = 280 + day(date) - day(due);
  return !Number.isFinite(n) || n < 0 ? "—" : Math.floor(n / 7) + "+" + (n % 7);
};
export function dating(p: Row | undefined) {
  return p?.due || (p?.lmp ? shift(p.lmp, 280) : "");
}
export const defaultCalendarColor = "#785988";
export function pregnancyPeriod(g: Row, currentDate: string) {
  const due = dating(g);
  if (!due) return;
  const start = shift(due, -280);
  const end = g.end || (g.status === "Activă" && currentDate > due ? currentDate : due);
  if (end >= start) return { start, end };
}
export function certainty(p: Row | undefined) {
  return p?.due ? "Confirmată" : p?.lmp ? "Provizorie" : "Datare necunoscută";
}
export function age(birth: string, date: string) {
  return (
    Number(date.slice(0, 4)) -
    Number(birth.slice(0, 4)) -
    (date.slice(5) < birth.slice(5) ? 1 : 0)
  );
}
export const fmt = (s: string) => (s ? s.split("-").reverse().join(".") : "—");
export const nice = (
  s: string,
  opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" },
) =>
  new Intl.DateTimeFormat(currentLocale(), { ...opts, timeZone: "UTC" }).format(
    new Date(s + "T12:00:00Z"),
  );
export const full = (p: Row) => p.first + " " + p.last;
export const outcome = [
  "Naștere",
  "Pierdere de sarcină",
  "Întrerupere de sarcină",
  "Alt rezultat",
];
export function historySummary(
  rows: Row[],
  complete: boolean,
  current: boolean,
) {
  const births = rows.filter((r) => r.result === "Naștere"),
    losses = rows.filter((r) => r.result === "Pierdere de sarcină");
  return (
    [
      current && complete ? t("Sarcina nr. ") + (rows.length + 1) : "",
      births.length
        ? births.length +
          " " +
          (births.length === 1 ? t("naștere anterioară") : t("nașteri anterioare")) +
          (births.every((r) => r.mode === "Cezariană") ? t(" prin cezariană") : "")
        : "",
      losses.length
        ? losses.length +
          " " +
          (losses.length === 1 ? t("pierdere de sarcină") : t("pierderi de sarcină"))
        : "",
      !complete ? t("Istoric incomplet") : "",
    ]
      .filter(Boolean)
      .join(" · ") || t("Fără sarcini anterioare consemnate")
  );
}
export function visitGA(v: Row, p: Row | undefined) {
  return v.status === "Efectuată" ? v.ga || "—" : ga(dating(p), v.date);
}


// Upper input bound for reviewing dating, expressed in gestational days.
export const maxPregnancyDays = 42 * 7 + 6;
export function validatePregnancy(g: Row, currentDate = today()) {
  const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(day(value)) && shift(value, 0) === value;
  for (const key of ["lmp", "due", "end", "confirmed", "scan"]) {
    if (g[key] && !validDate(g[key])) throw Error("Verifică datele calendaristice ale sarcinii.");
  }
  if (g.lmp && g.lmp > currentDate) throw Error("DUM nu poate fi în viitor.");
  if (g.end && g.end > currentDate) throw Error("Data reală a încheierii nu poate fi în viitor.");
  if (g.confirmed && g.confirmed > currentDate) throw Error("Data confirmării nu poate fi în viitor.");
  if (g.due && g.lmp && (day(g.due) <= day(g.lmp) || day(g.due) - day(g.lmp) > maxPregnancyDays))
    throw Error("Intervalul dintre DUM și DPN este nevalid. Verifică datarea.");
  const due = dating(g);
  if (!due) return;
  const start = shift(due, -280);
  const end = g.end || currentDate;
  if (end < start) throw Error("Datarea plasează începutul sarcinii după data de referință. Verifică DPN.");
  if (day(end) - day(start) > maxPregnancyDays)
    throw Error("Durata depășește 42 săptămâni și 6 zile. Verifică datarea și data reală a încheierii.");
}

export function bloodPressure(value: string) {
  const match = /^(\d{2,3})\s*[/]\s*(\d{2,3})$/.exec(value.trim());
  if (!match) return;
  const systolic = Number(match[1]), diastolic = Number(match[2]);
  if (systolic <= diastolic || diastolic <= 0) return;
  return { systolic, diastolic };
}
