import { t } from "./i18n";
import { useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  FileDown,
  HeartPulse,
  Plus,
  Pencil,
  ShieldPlus,
  Pill,
  ClipboardList,
  Check,
  Activity,
} from "lucide-react";
import {
  bloodPressure,
  age,
  dating,
  certainty,
  full,
  ga,
  fmt,
  today,
  historySummary,
  type Data,
  type Row,
} from "./model";
import type { Actions } from "./actions";
export const byDate = (a: Row, b: Row) =>
  (a.date + " " + (a.time || "")).localeCompare(b.date + " " + (b.time || ""));
const pins = ["medical", "surgical", "gyn", "family"];
const marked = (p: Row) =>
  pins
    .filter((k) => p["pin" + k[0].toUpperCase() + k.slice(1)] === "Da" && p[k])
    .map((k) => p[k])
    .join(" · ");
const med = (m: Row) =>
  [m.name, [m.dose, m.unit].filter(Boolean).join(" "), m.route, m.freq]
    .filter(Boolean)
    .join(" · ");
function Chart({
  visits,
  field,
  title,
}: {
  visits: Row[];
  field: string;
  title: string;
}) {
  const points = visits
    .filter((v) => v[field] && Number(v[field]) > 0)
    .sort(byDate);
  const values = points.map((v) => +v[field]),
    min = Math.min(...values),
    range = Math.max(...values) - min || 1;
  const stamp = (v: Row) => Date.parse(v.date),
    first = points.length ? stamp(points[0]) : 0,
    span = points.length ? stamp(points.at(-1)!) - first || 1 : 1;
  const coords = points.map((v) => [
    18 + (264 * (stamp(v) - first)) / span,
    60 - (45 * (+v[field] - min)) / range,
  ]);
  return (
    <div className="chart">
      <h4>{t(title)}</h4>
      {points.length ? (
        <>
          <svg viewBox="0 0 300 75" role="img" aria-label={t(title)}>
            <path d="M12 15H290 M12 38H290 M12 61H290" stroke="#e5dfea" />
            <polyline
              fill="none"
              stroke="#865b98"
              strokeWidth="2"
              points={coords.map((a) => a.join(",")).join(" ")}
            />
            {coords.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="3" fill="#795287" />
            ))}
          </svg>
          <small>
            {points.map((v) => fmt(v.date) + " · " + v[field]).join("　|　")}
          </small>
        </>
      ) : (
        <small>{t("Fără măsurători înregistrate.")}</small>
      )}
    </div>
  );
}
function BloodPressureChart({ visits }: { visits: Row[] }) {
  const readings = visits.slice().sort(byDate).flatMap(v => {
    const pressure = bloodPressure(String(v.bp || ""));
    return pressure ? [{ ...pressure, date: v.date, id: v.id }] : [];
  });
  const title = "Evoluția tensiunii arteriale (mmHg)";
  if (!readings.length) return <section className="chart"><h4>{t(title)}</h4><p>{t("Fără măsurători înregistrate.")}</p></section>;
  const values = readings.flatMap(r => [r.systolic, r.diastolic]);
  const min = Math.min(...values) - 5, max = Math.max(...values) + 5;
  const first = Date.parse(readings[0].date), span = Date.parse(readings.at(-1)!.date) - first || 1;
  const x = (date: string) => 35 + (Date.parse(date) - first) / span * 290;
  const y = (value: number) => 110 - (value - min) / (max - min) * 90;
  return <section className="chart">
    <h4>{t(title)}</h4>
    <svg viewBox="0 0 350 145" role="img" aria-label={t(title)}>
      {[min, (min + max) / 2, max].map(v => <g key={v}><text x="0" y={y(v) + 3} fontSize="10" fill="currentColor">{Math.round(v)}</text><path d={`M30 ${y(v)} H335`} stroke="#b0a4b4" strokeWidth=".5" /></g>)}
      {(["systolic", "diastolic"] as const).map((field, i) => <g key={field}>
        <polyline fill="none" stroke={i ? "#488c9b" : "#b96e88"} strokeWidth="2" points={readings.map(r => [x(r.date), y(r[field])].join(",")).join(" ")} />
        {readings.map(r => <circle key={r.id} cx={x(r.date)} cy={y(r[field])} r="3" fill={i ? "#488c9b" : "#b96e88"} />)}
      </g>)}
      <text x="30" y="137" fontSize="10" fill="currentColor">{fmt(readings[0].date)}</text>
      {readings.length > 1 && <text x="335" y="137" textAnchor="end" fontSize="10" fill="currentColor">{fmt(readings.at(-1)!.date)}</text>}
    </svg>
    <p>{t("Sistolică")} · <span style={{color:"#b96e88"}}>━</span>　{t("Diastolică")} · <span style={{color:"#488c9b"}}>━</span></p>
    {readings.map(r => <p key={r.id}>{fmt(r.date)} · {r.systolic}/{r.diastolic} mmHg</p>)}
  </section>;
}
export function RecordView({
  p,
  g,
  data,
  act,
  select,
  back,
}: {
  p: Row;
  g?: Row;
  data: Data;
  act: Actions;
  select: (id: string) => void;
  back: () => void;
}) {
  const [exportError, setExportError] = useState(false);
  const [tab, setTab] = useState("Sarcină"),
    [selectedDate, setDate] = useState(""),
    [pdf, preview] = useState(false);
  const date = selectedDate || g?.end || today();
  const pregnancies = data.pregnancies.filter((x) => x.patient === p.id),
    ob = data.obstetric.filter((x) => x.patient === p.id),
    all = data.allergies.filter((x) => x.patient === p.id),
    drugs = data.medication.filter((x) => x.patient === p.id),
    visits = data.visits.filter((x) => x.pregnancy === g?.id).sort(byDate),
    apps = data.appointments.filter((x) => x.pregnancy === g?.id).sort(byDate);
  const reference = g?.end || g?.confirmed || g?.lmp || today(),
    prior = [
      ...ob.filter(
        (x) => !x.year || Number(x.year) <= Number(reference.slice(0, 4)),
      ),
      ...pregnancies.filter(
        (x) => x.id !== g?.id && x.end && x.end <= reference,
      ),
    ];
  const history = historySummary(prior, p.historyComplete === "Da", !!g),
    next =
      !g?.end &&
      apps.find((x) => x.status === "Programată" && x.date >= today()),
    due = dating(g),
    days = ga(due, date);
  const row = (k: string, v: string) => (
    <p key={t(k)}>
      <strong>{t(k)}</strong>　{v || "—"}
    </p>
  );
  const add = (l: string, fn: () => void) => (
    <button className="secondary small" onClick={fn}>
      <Plus size={15} />
      {t(l)}
    </button>
  );
  const allergyText = [
    t(p.allergy || "Neverificat"),
    ...(p.allergy === "Alergii documentate"
      ? all.map((x) =>
          [x.name, x.reaction, x.severity].filter(Boolean).join(" · "),
        )
      : []),
  ].join(" · ");
  const active =
    drugs
      .filter((d) => d.status === "Activă")
      .map(med)
      .join(" / ") ||
    (p.reviewed
      ? t("Niciun tratament activ consemnat")
      : t("Medicație neverificată"));
  const vcard = (v: Row) => (
    <article className="entry" key={v.id}>
      <b>
        {fmt(v.date)}{t(" · VG ")}{v.ga}{t(" (")}{t(v.certainty || "")}{t(")")}</b>
      <small>
        {age(p.birth, v.date)}{t(" ani la consultație · DPN consemnată ")}{fmt(v.due)}
        {due !== v.due ? t(" · VG recalculată ") + ga(due, v.date) : ""}
      </small>
      {[
        ["Observații", v.notes],
        ["TA (mmHg)", v.bp],
        ["Greutate maternă (kg)", v.weight],
        ["Greutate fetală estimată (g)", v.fetal],
        ["Circumferință craniană (mm)", v.hc],
        ["Circumferință abdominală (mm)", v.ac],
        ["Lungimea femurului (mm)", v.fl],
        ["Identificator făt (pentru sarcini multiple)", v.fetusLabel],
        ["Morfologie fetală (rezultat și sursă)", v.morphology],
        ["Data morfologiei fetale", v.morphologyDate && fmt(v.morphologyDate)],
        ["Laborator", v.labs],
        ["Ecografie", v.ultrasound],
        ["Plan", v.plan],
        ["Următoarea vizită", v.next ? fmt(v.next) + " " + v.nextTime : ""],
      ]
        .filter((x) => x[1])
        .map(([k, val]) => row(k, val))}
      {!pdf && <button className="link" onClick={() => act.morphology(v)}>{t("Completează morfologia fetală")}</button>}
    </article>
  );
  if (pdf)
    return (
      <div className="export">
        <div className="toolbar noPrint">
          <button className="secondary" onClick={() => preview(false)}>{t("Înapoi la fișă")}</button>
          <button
            className="primary"
            onClick={async () => {
              try {
                setExportError(false);
                await (
                  await import("./pdf")
                ).makePdf(document.querySelector(".paper")!);
              } catch {
                setExportError(true);
              }
            }}
          >
            <FileDown size={16} />{t("Descarcă PDF")}</button>
        </div>
        {exportError && (
          <p role="alert">{t("Exportul a eșuat. Verifică disponibilitatea fontului local.")}</p>
        )}
        <article className="paper">
          <small>{t("CARNETUL GRAVIDEI　 /　REZUMAT MEDICAL")}</small>
          <h1>{full(p)}</h1>
          <p>{t("Data exportului ")}{fmt(today())}{t(" · Născută la ")}{fmt(p.birth)}
          </p>
          <h2>{t("Sarcină și datare")}</h2>
          {row("DPN estimată", fmt(due) + " · " + certainty(g))}
          {row("VG la " + fmt(date), days)}
          {g &&
            row(
              "Metodă și sursă",
              [g.method, g.source, g.doctor, fmt(g.confirmed)]
                .filter(Boolean)
                .join(" · "),
            )}
          {g?.end && row("Rezultat", fmt(g.end) + " · " + t(g.result || ""))}
          <h2>{t("Profil clinic")}</h2>
          {row("Grupă și Rh", [p.blood, t(p.rh || "")].filter(Boolean).join(" "))}
          {row("Trombofilie asociată", p.thrombophilia)}
          {row("Data testului de toleranță la glucoză", p.ogttDate && fmt(p.ogttDate))}
          {row("Glicemie à jeun", [p.ogttFasting, p.ogttFasting && p.ogttUnit].filter(Boolean).join(" "))}
          {row("Glicemie la 1 oră", [p.ogttOneHour, p.ogttOneHour && p.ogttUnit].filter(Boolean).join(" "))}
          {row("Glicemie la 2 ore", [p.ogttTwoHours, p.ogttTwoHours && p.ogttUnit].filter(Boolean).join(" "))}
          {row("Rezultat și sursa testului de toleranță la glucoză", p.ogttNotes)}
          <h2>{t("Istoric și siguranță")}</h2>
          <p>{history}</p>
          {prior.map((x) => (
            <p key={x.id}>
              {x.year || fmt(x.end)}{t(" · ")}{t(x.result || "")}{t(" · ")}{t(x.mode || "")} {x.complications}
            </p>
          ))}
          {row("Alergii", allergyText)}
          {row("Medicație activă", active)}
          {row("Antecedente marcate", marked(p))}
          <h2>{t("Consultații și plan")}</h2>
          {visits.length ? (
            visits.map(vcard)
          ) : (
            <p>{t("Fără consultații înregistrate.")}</p>
          )}
          {apps
            .filter((a) => a.status !== "Efectuată")
            .map((a) => (
              <p key={a.id}>
                {fmt(a.date)}{t(" · ")}{a.time}{t(" · ")}{t(a.type)}{t(" · ")}{t(a.status)}{t(" · VG")}{" "}
                {ga(due, a.date)}
              </p>
            ))}
        </article>
      </div>
    );
  return (
    <>
      <button className="link" onClick={back}>{t("Paciente ")}<ChevronRight size={14} />{t(" Fișă medicală")}</button>
      <div className="pageTitle">
        <div>
          <h1>{full(p)}</h1>
          <p>
            {age(p.birth, date)}{t(" ani · Data nașterii ")}{fmt(p.birth)}{" "}
            {p.draft === "Da" ? t(" · Ciornă") : ""}
          </p>
        </div>
        <button className="secondary" onClick={() => preview(true)}>
          <FileDown size={16} />{t("Rezumat PDF")}</button>
      </div>
      <div className="recordHero">
        <div>
          <small>{t("SARCINA SELECTATĂ")}</small>
          <h2>{g ? t("VG ") + days : t("Fără sarcină selectată")}</h2>
          <p>{t("DPN ")}{fmt(due)}{t(" · ")}{t(certainty(g))}
          </p>
        </div>
        <div>
          <small>{t("URMĂTORUL CONTROL")}</small>
          <h3>{next ? fmt(next.date) + " · " + next.time : t("Neprogramat")}</h3>
          <span>{history}</span>
        </div>
      </div>
      <div className="safety">
        {[
          [ShieldPlus, "Alergii", allergyText],
          [Pill, "Medicație activă", active],
          [
            ClipboardList,
            "Antecedente marcate",
            marked(p) || t("Niciun antecedent marcat"),
          ],
        ].map(([I, label, val]: any) => (
          <div key={t(label)}>
            <I size={18} />
            <span>
              <b>{t(label)}</b>
              {val}
            </span>
          </div>
        ))}
      </div>
      <div className="tabs">
        {["Sarcină", "Fișa pacientei", "Consultații"].map((x) => (
          <button
            className={x === tab ? "sel" : ""}
            key={t(x)}
            onClick={() => setTab(x)}
          >
            {t(x)}
          </button>
        ))}
      </div>
      {tab === "Fișa pacientei" ? (
        <div className="panel details">
          <header>
            <h2>{t("Date personale")}</h2>
            <button className="link" onClick={() => act.patientForm(p)}>
              <Pencil size={14} />{t("Editează")}</button>
          </header>
          {row("Telefon", p.phone)}
          {row("E-mail", p.email)}
          <header>
            <h2>{t("Profil clinic")}</h2>
            <button className="link" onClick={() => act.profile(p, "Profil clinic")}>{t("Editează")}</button>
          </header>
          {row("Grupă și Rh", [p.blood, t(p.rh || "")].filter(Boolean).join(" "))}
          {row("Trombofilie asociată", p.thrombophilia)}
          {row("Data testului de toleranță la glucoză", p.ogttDate && fmt(p.ogttDate))}
          {row("Glicemie à jeun", [p.ogttFasting, p.ogttFasting && p.ogttUnit].filter(Boolean).join(" "))}
          {row("Glicemie la 1 oră", [p.ogttOneHour, p.ogttOneHour && p.ogttUnit].filter(Boolean).join(" "))}
          {row("Glicemie la 2 ore", [p.ogttTwoHours, p.ogttTwoHours && p.ogttUnit].filter(Boolean).join(" "))}
          {row("Rezultat și sursa testului de toleranță la glucoză", p.ogttNotes)}
          <header>
            <h2>{t("Alergii")}</h2>
            {add("Alergie", () => act.detail(p, "allergies"))}
          </header>
          <button
            className="link"
            onClick={() => act.profile(p, "Verificare alergii")}
          >
            {p.allergy}{t(" · verificat ")}{fmt(p.checked)} <Pencil size={13} />
          </button>
          {all.map((x) => (
            <button
              className="lineBtn"
              key={x.id}
              onClick={() => act.detail(p, "allergies", x)}
            >
              {[x.name, x.reaction, t(x.severity || ""), fmt(x.checked)].join(" · ")}
              <Pencil size={14} />
            </button>
          ))}
          <header>
            <h2>{t("Medicație și suplimente")}</h2>
            {add("Medicație", () => act.detail(p, "medication"))}
          </header>
          <button
            className="link"
            onClick={() => act.profile(p, "Revizuire medicație")}
          >{t("Ultima revizuire · ")}{fmt(p.reviewed)} <Pencil size={13} />
          </button>
          {["Activă", "Oprită"].map((s) => (
            <section key={s}>
              <h4>{s}</h4>
              {drugs
                .filter((x) => x.status === s)
                .map((x) => (
                  <button
                    className="lineBtn"
                    key={x.id}
                    onClick={() => act.detail(p, "medication", x)}
                  >
                    {[med(x), x.reason, fmt(x.start), fmt(x.stop)].join(" · ")}
                    <Pencil size={14} />
                  </button>
                ))}
            </section>
          ))}
          <header>
            <h2>{t("Antecedente")}</h2>
            <button
              className="link"
              onClick={() => act.profile(p, "Antecedente")}
            >{t("Editează")}</button>
          </header>
          {[
            ["Medicale", p.medical],
            ["Chirurgicale", p.surgical],
            ["Ginecologice", p.gyn],
            ["Familiale", p.family],
            ["Grupă și Rh", [p.blood, p.rh].filter(Boolean).join(" ")],
          ].map(([k, v]) => row(k, v))}
          <header>
            <h2>{t("Istoric obstetrical")}</h2>
            {add("Antecedent", () => act.detail(p, "obstetric"))}
          </header>
          <p>{history}</p>
          {ob.map((x) => (
            <button
              className="lineBtn"
              key={x.id}
              onClick={() => act.detail(p, "obstetric", x)}
            >
              {[
                x.year,
                t(x.result || ""),
                t(x.mode || ""),
                x.weeks,
                x.children && x.children + " copii",
                x.complications,
              ]
                .filter(Boolean)
                .join(" · ")}
              <Pencil size={14} />
            </button>
          ))}
          {pregnancies
            .filter((x) => x.end)
            .map((x) => (
              <button className="lineBtn" key={x.id} onClick={() => { select(x.id); setTab("Sarcină"); }}>
                {fmt(x.end)}{t(" · ")}{t(x.result || "")}{t(" · ")}{t(x.mode || "")}{t(" · Deschide sarcina încheiată")}</button>
            ))}
        </div>
      ) : (
        <>
          <div className="toolbar">
            <select
              aria-label={t("Selectează sarcina")}
              value={g?.id || ""}
              onChange={(e) => select(e.target.value)}
            >
              {!g && <option>{t("Fără sarcină")}</option>}
              {pregnancies.map((x) => (
                <option key={x.id} value={x.id}>
                  {t(x.status)}{t(" · DPN ")}{fmt(dating(x))}{t(" · ")}{x.id.slice(0, 6)}
                </option>
              ))}
            </select>
            {add("Adaugă sarcină", () => act.preg(p))}
            {g && <button className="link" onClick={() => act.deletePreg(p, g)}>{t("Șterge sarcina")}</button>}
          </div>
          {g && (
            <>
              {tab === "Sarcină" ? (
                <div className="panel details">
                  <header>
                    <h2>
                      <HeartPulse />{t("Datarea sarcinii")}</h2>
                    {g.status === "Activă" && (
                      <button className="link" onClick={() => act.preg(p, g)}>{t("Editează datarea")}</button>
                    )}
                  </header>
                  <label className="inlineLabel">{t("VG la data de")}{" "}
                    <input
                      type="date"
                      value={date}
                      onChange={(e) =>
                        e.target.value && setDate(e.target.value)
                      }
                    />
                    <b>{days}</b>
                  </label>
                  <p>
                    {[
                      g.method,
                      g.source,
                      g.doctor,
                      g.confirmed && fmt(g.confirmed),
                    ]
                      .filter(Boolean)
                      .join(" · ") || t("Datare fără confirmare")}
                  </p>
                  {row("DUM", fmt(g.lmp) + " · " + t(g.sure || "Necunoscută"))}
                  {row(
                    "Ecografie de datare",
                    [g.scan && fmt(g.scan), g.scanGA]
                      .filter(Boolean)
                      .join(" · "),
                  )}
                  {row("FIV", g.ivf)}
                  {row("Număr de feți", g.fetuses)}
                  {g.revisions?.length > 0 && (
                    <section>
                      <h4>{t("Istoricul DPN")}</h4>
                      {g.revisions.map((rev: any, i: number) => (
                        <p key={i}>
                          {fmt(rev.date)}{t(" · ")}{fmt(rev.old)}{t(" → ")}{fmt(rev.next)}{t(" ·")}{" "}
                          {rev.reason}
                        </p>
                      ))}
                    </section>
                  )}
                  <header>
                    <h2>
                      <Activity />{t("Evoluția sarcinii")}</h2>
                  </header>
                  <div className="trimesters">
                    {["I", "II", "III"].map((x, i) => (
                      <span
                        className={
                          days !== "—" &&
                          (parseInt(days) < 14
                            ? 0
                            : parseInt(days) < 28
                              ? 1
                              : 2) === i
                            ? "current"
                            : ""
                        }
                        key={t(x)}
                      >{t("Trimestrul ")}{t(x)}
                      </span>
                    ))}
                  </div>
                  <p>
                    {t(g.end ? "La încheiere" : "Astăzi")}{t(" · VG")}{" "}
                    {ga(due, g.end || today())}{t(" · ")}{t(certainty(g))}
                  </p>
                  <BloodPressureChart visits={visits} />
                  <div className="charts">
                    {(!g.fetuses || g.fetuses === "1") && <Chart visits={visits} field="fetal" title={t("Greutate fetală estimată (g)")} />}
                    <Chart visits={visits} field="weight" title={t("Greutate maternă (kg)")} />
                  </div>
                  {[
                    ...apps.filter((a) => a.status !== "Efectuată"),
                    ...visits.map(
                      (v) =>
                        ({
                          ...v,
                          type: "Consultație",
                          status: "Efectuată",
                        }) as Row,
                    ),
                  ]
                    .sort(byDate)
                    .map((a) => (
                      <p className="timeline" key={a.id}>
                        {fmt(a.date)}{t(" · ")}{t(a.type)}{t(" · ")}{t(a.status)}{t(" · VG")}{" "}
                        {a.status === "Efectuată" ? a.ga : ga(due, a.date)}
                        {a.fetal && <>{t(" · Greutate fetală estimată ")}{a.fetal}{t(" g")}</>}
                        {a.notes && <>{t(" · ")}{a.notes}</>}
                      </p>
                    ))}
                  <p>{t("DPN estimată · ")}{fmt(due)}</p>
                  {g.end ? (
                    <p>
                      <Check size={16} /> {fmt(g.end)}{t(" · ")}{t(g.result || "")}{t(" · ")}{t(g.mode || "")}
                    </p>
                  ) : (
                    <button
                      className="secondary"
                      onClick={() => act.closePreg(p, g)}
                    >{t("Încheie sarcina")}</button>
                  )}
                </div>
              ) : (
                <div className="panel details">
                  <header>
                    <h2>
                      <CalendarDays />{t("Consultații")}</h2>
                    {g.status === "Activă" &&
                      add("Consultație", () => act.consult(g, p))}
                  </header>
                  {visits.map(vcard)}
                  {!visits.length && <p>{t("Fără consultații înregistrate.")}</p>}
                  <BloodPressureChart visits={visits} />
                  <div className="charts">
                    <Chart
                      visits={visits}
                      field="weight"
                      title={t("Greutate maternă (kg)")}
                    />
                    {(!g.fetuses || g.fetuses === "1") && (
                      <Chart
                        visits={visits}
                        field="fetal"
                        title={t("Greutate fetală estimată (g)")}
                      />
                    )}
                  </div>
                  <header>
                    <h2>{t("Programări")}</h2>
                    {g.status === "Activă" &&
                      add("Programare", () => act.appointment(g))}
                  </header>
                  {apps.map((a) => (
                    <div className="entry" key={a.id}>
                      <p>
                        {fmt(a.date)}{t(" · ")}{a.time}{t(" · ")}{t(a.type)}{t(" · ")}{t(a.status)}{t(" · VG")}{" "}
                        {a.status === "Efectuată" ? a.ga : ga(due, a.date)}
                        {a.fetal && <>{t(" · Greutate fetală estimată ")}{a.fetal}{t(" g")}</>}
                        {a.notes && <>{t(" · ")}{a.notes}</>}
                      </p>
                      {a.status !== "Efectuată" && (
                        <>
                          <button
                            className="link"
                            onClick={() => act.appointment(g, a)}
                          >{t("Modifică programarea")}</button>
                          {a.status === "Programată" &&
                            g.status === "Activă" && (
                              <button
                                className="link"
                                onClick={() => act.consult(g, p, a)}
                              >{t("Înregistrează consultația")}</button>
                            )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
