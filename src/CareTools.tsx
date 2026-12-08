import { save } from "./store";
import { t } from "./i18n";
import { today, fmt, type Data, type Row } from "./model";
import type { FormSpec } from "./forms";

export function CareTools({ patient, pregnancy, data, show, saveChanges = save, readOnly = false }: {
  patient: Row; pregnancy?: Row; data: Data; show: (form: FormSpec) => void;
  saveChanges?: typeof save; readOnly?: boolean;
}) {
  const g = pregnancy;
  const checks = data.checklist.filter(row => row.pregnancy === g?.id && !row.deleted);
  function checklist(row?: Row) {
    if (!g) return;
    show({
      title: row ? "Editează investigația" : "Adaugă investigație",
      fields: [
        ["title", "Investigație", "text!"],
        ["startWeek", "De la săptămâna", "number"],
        ["endWeek", "Până la săptămâna", "number"],
        ["planned", "Data planificată", "date"],
        ["completed", "Data efectuării", "date"],
        ["notes", "Observații", "area"],
      ],
      initial: row, reason: true,
      submit: async (value, reason) => {
        if (!value.title.trim()) throw Error("Completează denumirea investigației.");
        const weeks = [value.startWeek, value.endWeek].filter(v => v !== "");
        if (weeks.some(v => !Number.isInteger(Number(v)) || Number(v) < 0 || Number(v) > 42)
          || (value.startWeek && value.endWeek && Number(value.startWeek) > Number(value.endWeek)))
          throw Error("Verifică intervalul de săptămâni (0–42).");
        if (value.completed > today()) throw Error("Data efectuării nu poate fi în viitor.");
        const { auditReason, ...fields } = value;
        await saveChanges([{ k: "checklist", old: row, value: { ...fields, id: row?.id || value.id, patient: patient.id, pregnancy: g.id } }], reason);
      },
    });
  }
  function birthPlan() {
    if (!g) return;
    show({
      title: "Plan de naștere", reason: true,
      fields: [
        ["birthHospital", "Maternitate"],
        ["birthPreferences", "Preferințele pacientei", "area"],
        ["birthDiscussion", "Aspecte discutate cu echipa medicală", "area"],
        ["birthReviewed", "Data discuției", "date"],
      ],
      initial: g,
      submit: async (value, reason) => {
        if (value.birthReviewed > today()) throw Error("Data discuției nu poate fi în viitor.");
        await saveChanges([{ k: "pregnancies", old: g, value: { ...g, birthHospital: value.birthHospital, birthPreferences: value.birthPreferences, birthDiscussion: value.birthDiscussion, birthReviewed: value.birthReviewed } }], reason);
      },
    });
  }
  return <section className="panel details careTools">
    {g && <>
      <header><h2>{t("Checklist prenatal")}</h2>{!readOnly && <button className="secondary" onClick={() => checklist()}>{t("Adaugă investigație")}</button>}</header>
      <p>{t("Configurează investigațiile și perioadele urmărite la prima prezentare.")}</p>
      {checks.map(row => <div className="entry" key={row.id}>
        <b>{row.completed ? "✓ " : "○ "}{row.title}</b>
        <p>{row.startWeek || "—"} – {row.endWeek || "—"} {t("săptămâni")} · {fmt(row.planned)} · {row.completed ? fmt(row.completed) : t("Neefectuată")}</p>
        <p>{row.notes}</p>
        {!readOnly && <button className="link" onClick={() => checklist(row)}>{t("Editează / marchează efectuarea")}</button>}
      </div>)}
      <header><h2>{t("Plan de naștere")}</h2>{!readOnly && <button className="link" onClick={birthPlan}>{t("Editează")}</button>}</header>
      <p>{g.birthHospital || "—"}</p><p>{g.birthPreferences}</p><p>{g.birthDiscussion}</p><p>{fmt(g.birthReviewed)}</p>
    </>}
  </section>;
}
