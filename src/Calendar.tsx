import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import {
  defaultCalendarColor,
  pregnancyPeriod,
  shift,
  today,
  nice,
  full,
  visitGA,
  type Data,
  type Row,
} from "./model";
import type { Actions } from "./actions";
export function Calendar({
  data,
  act,
  open,
}: {
  data: Data;
  act: Actions;
  open: (p: string, g: string) => void;
}) {
  const [date, go] = useState(today()),
    [month, setMonth] = useState(false),
    [selected, select] = useState(today());
  const first = month ? date.slice(0, 7) + "-01" : date,
    offset = (new Date(first + "T12:00Z").getUTCDay() + 6) % 7,
    start = shift(first, -offset);
  const move = (n: number) => {
    if (!month) return go(shift(date, 7 * n));
    let d = new Date(first + "T12:00Z");
    d.setUTCMonth(d.getUTCMonth() + n);
    go(d.toISOString().slice(0, 10));
  };
  const forDay = (d: string) =>
    data.appointments
      .filter((a) => a.date === d)
      .sort((a, b) => a.time.localeCompare(b.time));
  const patient = (a: Row) => data.patients.find((p) => p.id === a.patient)!;
  const pregnancy = (a: Row) =>
    data.pregnancies.find((g) => g.id === a.pregnancy);
  const currentDate = today();
  const patientsById = new Map(data.patients.map(p => [p.id, p]));
  const periods = data.pregnancies.flatMap(g => {
    const p = patientsById.get(g.patient);
    const period = pregnancyPeriod(g, currentDate);
    return p && period ? [{ g, p, ...period }] : [];
  });
  const periodsOn = (day: string) => periods.filter(({ start, end }) => start <= day && day <= end);
  return (
    <>
      <div className="pageTitle">
        <div>
          <h1>Calendarul cabinetului</h1>
          <p>Programări și consultații · Europe/Bucharest</p>
        </div>
        <button className="primary" onClick={() => act.appointment()}>
          <Plus size={16} />
          Adaugă programare
        </button>
      </div>
      <div className="panel calendar">
        <header>
          <div className="controls">
            <button
              className="icon"
              aria-label="Anterior"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            <b>
              {month
                ? nice(date, { month: "long", year: "numeric" })
                : nice(start) + " – " + nice(shift(start, 6))}
            </b>
            <button
              className="icon"
              aria-label="Următor"
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="toggle">
            <button
              className={!month ? "on" : ""}
              onClick={() => setMonth(false)}
            >
              Săptămână
            </button>
            <button
              className={month ? "on" : ""}
              onClick={() => setMonth(true)}
            >
              Lună
            </button>
          </div>
        </header>
        <div className="calScroll">
          <div className="calGrid">
            {["Lun", "Mar", "Mie", "Joi", "Vin", "Sâm", "Dum"].map((l) => (
              <b className="weekday" key={l}>
                {l}
              </b>
            ))}
            {Array.from({ length: month ? 42 : 7 }, (_, i) => {
              const d = shift(start, i);
              return (
                <button
                  key={d}
                  className={
                    "day " +
                    (selected === d ? "chosen " : "") +
                    (d === today() ? "now" : "")
                  }
                  onClick={() => select(d)}
                >
                  <strong>{Number(d.slice(-2))}</strong>
                  {periodsOn(d).map(({ g, p }) => (
                    <span className="pregnancyMarker" key={g.id} title={full(p)}>
                      <i style={{ backgroundColor: p.calendarColor || defaultCalendarColor }} />
                      {full(p)}
                    </span>
                  ))}
                  {forDay(d).map((a) => (
                    <small key={a.id}>
                      {a.time} · {patient(a).first}
                      <br />
                      VG {visitGA(a, pregnancy(a))}
                    </small>
                  ))}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="panel details">
        <header>
          <h2>
            {nice(selected, { weekday: "long", day: "numeric", month: "long" })}
          </h2>
        </header>
        {periodsOn(selected).map(({ g, p, start, end }) => (
          <div className="entry" key={g.id}>
            <b className="pregnancyMarker">
              <i style={{ backgroundColor: p.calendarColor || defaultCalendarColor }} />
              {full(p)}
            </b>
            <p>Sarcină · {start} – {end}</p>
            <button className="link" onClick={() => open(p.id, g.id)}>Deschide fișa</button>
          </div>
        ))}
        {forDay(selected).map((a) => (
          <div className="entry" key={a.id}>
            <b>
              {a.time} · {full(patient(a))}
            </b>
            <p>
              {a.type} · {a.status} · VG {visitGA(a, pregnancy(a))} ·{" "}
              {a.certainty ||
                (pregnancy(a)?.due
                  ? "Confirmată"
                  : pregnancy(a)?.lmp
                    ? "Provizorie"
                    : "Datare necunoscută")}
            </p>
            <button
              className="link"
              onClick={() => open(a.patient, a.pregnancy)}
            >
              Deschide fișa
            </button>
            {a.status !== "Efectuată" && (
              <>
                <button
                  className="link"
                  onClick={() => act.appointment(pregnancy(a), a)}
                >
                  Modifică programarea
                </button>
                {a.status === "Programată" &&
                  pregnancy(a)?.status === "Activă" && (
                    <button
                      className="link"
                      onClick={() => act.consult(pregnancy(a)!, patient(a), a)}
                    >
                      Înregistrează consultația
                    </button>
                  )}
              </>
            )}
          </div>
        ))}
        {!forDay(selected).length && <p>Nicio programare în această zi.</p>}
      </div>
    </>
  );
}
