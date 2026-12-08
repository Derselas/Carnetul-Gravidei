import { collection, doc, onSnapshot, setDoc, deleteDoc } from "firebase/firestore";
import { db, auth } from "./store";
import { t } from "./i18n";
import React, { useEffect, useRef, useState } from "react";
import { X, Check, Settings, ClipboardPenLine } from "lucide-react";
import { today, type Row } from "./model";
export type Field = [string, string, string?, string[]?];
export const choices = (k: string, l: string, ...o: string[]): Field => [
  k,
  l,
  "select",
  o,
];
export const yes = (k: string, l: string) => choices(k, l, "Nu", "Da");
export const demographics: Field[] = [
  ["last", "Nume", "text!"],
  ["first", "Prenume", "text!"],
  ["birth", "Data nașterii", "date!"],
  ["calendarColor", "Culoare în calendar", "color"],
  ["phone", "Telefon", "tel"],
  ["email", "E-mail", "email"],
  yes("draft", "Fișă în ciornă"),
];
export const clinicalProfile: Field[] = [
  choices("blood", "Grupă documentată", "", "0", "A", "B", "AB"),
  choices("rh", "Rh documentat", "", "Pozitiv", "Negativ"),
  ["thrombophilia", "Trombofilie asociată", "area"],
  ["ogttDate", "Data testului de toleranță la glucoză", "date"],
  choices("ogttUnit", "Unitate glucoză", "", "mg/dL", "mmol/L"),
  ["ogttFasting", "Glicemie à jeun", "decimal"],
  ["ogttOneHour", "Glicemie la 1 oră", "decimal"],
  ["ogttTwoHours", "Glicemie la 2 ore", "decimal"],
  ["ogttNotes", "Rezultat și sursa testului de toleranță la glucoză", "area"],
];
export const morphologyFields: Field[] = [
  ["morphologyDate", "Data morfologiei fetale", "date"],
  ["morphology", "Morfologie fetală (rezultat și sursă)", "area"],
];
export const background: Field[] = [
  ["medical", "Antecedente medicale", "area"],
  yes("pinMedical", "Afișează antecedentele medicale în rezumat"),
  ["surgical", "Antecedente chirurgicale", "area"],
  yes("pinSurgical", "Afișează antecedentele chirurgicale în rezumat"),
  ["gyn", "Antecedente ginecologice", "area"],
  yes("pinGyn", "Afișează antecedentele ginecologice în rezumat"),
  ["family", "Antecedente familiale", "area"],
  yes("pinFamily", "Afișează antecedentele familiale în rezumat"),
  choices("blood", "Grupă documentată", "", "0", "A", "B", "AB"),
  choices("rh", "Rh documentat", "", "Pozitiv", "Negativ"),
  yes("historyComplete", "Istoric obstetrical complet"),
];
export const datingFields: Field[] = [
  ["lmp", "Prima zi a ultimei menstruații", "date"],
  choices("sure", "Certitudinea DUM", "Necunoscută", "Sigură", "Nesigură"),
  ["scan", "Data ecografiei de datare", "date"],
  ["scanGA", "VG ecografică (săpt. + zile)", "ga"],
  ["ivf", "Date FIV consemnate", "area"],
  ["fetuses", "Număr de feți", "integer"],
  ["due", "DPN confirmată clinic", "date"],
  choices(
    "method",
    "Metoda de datare",
    "",
    "DUM",
    "Ecografie de datare",
    "FIV",
    "Evaluare clinică",
  ),
  ["source", "Sursa datării"],
  ["doctor", "Medic care confirmă"],
  ["confirmed", "Data confirmării", "date"],
];
export const obstFields: Field[] = [
  ["year", "An", "year"],
  choices(
    "result",
    "Rezultat",
    "",
    "Naștere",
    "Pierdere de sarcină",
    "Întrerupere de sarcină",
    "Alt rezultat",
  ),
  ["weeks", "VG la încheiere", "ga"],
  ["children", "Număr de copii", "integer"],
  choices("mode", "Modul nașterii", "", "Vaginală", "Cezariană", "Mixt"),
  ["complications", "Complicații", "area"],
];
export const drugFields: Field[] = [
  ["name", "Denumire", "text!"],
  ["dose", "Doză"],
  ["unit", "Unitate"],
  ["route", "Cale de administrare"],
  ["freq", "Frecvență"],
  ["reason", "Motivul administrării"],
  ["start", "Data începerii", "date"],
  ["stop", "Data opririi", "date"],
  choices("status", "Stare", "Activă", "Oprită"),
];
export const visitFields: Field[] = [
  ["notes", "Observații", "area"],
  ["bp", "Tensiune arterială (mmHg, ex. 120/80)"],
  ["weight", "Greutate maternă (kg)", "decimal"],
  ["fetal", "Greutate fetală estimată (g)", "decimal"],
  ["hc", "Circumferință craniană (mm)", "decimal"],
  ["ac", "Circumferință abdominală (mm)", "decimal"],
  ["fl", "Lungimea femurului (mm)", "decimal"],
  ["fetusLabel", "Identificator făt (pentru sarcini multiple)"],
  ["labs", "Rezultate de laborator", "area"],
  ["ultrasound", "Ecografie", "area"],
  ...morphologyFields,
  ["plan", "Planul medicului", "area"],
  ["next", "Data următoarei vizite", "date"],
  ["nextTime", "Ora următoarei vizite", "time"],
];
export type FormSpec = {
  title: string;
  fields: Field[];
  initial?: Record<string, any>;
  profile?: boolean;
  consultation?: boolean;
  reason?: boolean;
  render?: (v: Row) => React.ReactNode;
  submit: (v: Row, reason: string) => Promise<void>;
};
export function Form({ spec, close }: { spec: FormSpec; close: () => void }) {
  const [v, set] = useState<Row>(() =>
      Object.assign(
        { id: crypto.randomUUID() },
        Object.fromEntries(
          spec.fields.map(([k, , , opts]) => [k, opts?.[0] ?? ""]),
        ),
        spec.initial,
      ),
    ),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [templates, setTemplates] = useState<Row[]>([]);
  const [templateName, setTemplateName] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [templateMessage, reportTemplate] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);
  useEffect(() => {
    if (!spec.consultation) return;
    return onSnapshot(collection(db, "clinics", "user-" + auth.currentUser!.uid, "templates"), snapshot => {
      setTemplates(snapshot.docs.map(d => ({ ...d.data(), id: d.id })));
    }, () => reportTemplate("Șabloanele nu pot fi încărcate. Verifică regulile Firestore."));
  }, [spec.consultation]);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog className={spec.profile ? "profileDialog" : undefined}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          fail("");
          try {
            await spec.submit(v, v.auditReason || spec.title);
            close();
          } catch (err) {
            fail(
              err instanceof Error && !("code" in err)
                ? err.message
                : "Salvarea a eșuat. Verifică sesiunea și conexiunea locală.",
            );
          } finally {
            wait(false);
          }
        }}
      >
        <header className="dialogHead">
          <span className="iconTile">
            {spec.profile ? <Settings /> : <ClipboardPenLine />}
          </span>
          <h2>{t(spec.title)}</h2>
          <button
            type="button"
            className="icon"
            aria-label={t("Închide")}
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </header>
        {spec.consultation && <section className="templateTools">
          <label>{t("Șablon personal")}
            <select value={templateId} onChange={event => {
              const key = event.target.value, template = templates.find(item => item.id === key);
              setTemplateId(key);
              setTemplateName(template?.name || "");
              if (template) set(current => ({ ...current, notes: template.notes, labs: template.labs, ultrasound: template.ultrasound, plan: template.plan }));
            }}>
              <option value="">{t("Fără șablon")}</option>
              {templates.map(template => <option key={template.id} value={template.id}>{template.name}</option>)}
            </select>
          </label>
          <label>{t("Numele șablonului")}<input maxLength={120} value={templateName} onChange={event => setTemplateName(event.target.value)} /></label>
          <button type="button" className="secondary" disabled={savingTemplate || !templateName.trim()} onClick={async () => {
            setSavingTemplate(true); reportTemplate("");
            try {
              const key = crypto.randomUUID();
              await setDoc(doc(db, "clinics", "user-" + auth.currentUser!.uid, "templates", key), {
                name: templateName.trim(), notes: v.notes || "", labs: v.labs || "", ultrasound: v.ultrasound || "", plan: v.plan || "",
              });
              setTemplateId(key);
              reportTemplate("Șablon salvat.");
            } catch { reportTemplate("Salvarea șablonului a eșuat."); }
            finally { setSavingTemplate(false); }
          }}>{t("Salvează conținutul ca șablon nou")}</button>
          {templateId && <button type="button" className="link" disabled={savingTemplate} onClick={async () => {
            setSavingTemplate(true);
            try {
              await deleteDoc(doc(db, "clinics", "user-" + auth.currentUser!.uid, "templates", templateId));
              setTemplateId(""); setTemplateName(""); reportTemplate("Șablon șters.");
            } catch { reportTemplate("Ștergerea șablonului a eșuat."); }
            finally { setSavingTemplate(false); }
          }}>{t("Șterge șablonul")}</button>}
          <p role="status">{t(templateMessage)}</p>
        </section>}
        <div className="fields">
          {[
            ...spec.fields,
            ...(spec.reason
              ? [["auditReason", "Motivul modificării", "area!"] as Field]
              : []),
          ].map(([k, l, fieldType = "text", opts]) => {
            const type = fieldType.replace("!", ""),
              required = fieldType.endsWith("!");
            return (
              <label key={k} className={type === "area" ? "wide" : ""}>
                {t(l)}
                {required ? " *" : ""}
                {type === "select" ? (
                  <select
                    aria-label={t(l)}
                    value={v[k] ?? ""}
                    onChange={(e) => set({ ...v, [k]: e.target.value })}
                  >
                    {opts?.map((o) => (
                      <option key={o} value={o}>
                        {t(o || "Nedocumentat")}
                      </option>
                    ))}
                  </select>
                ) : type === "area" ? (
                  <textarea
                    aria-label={t(l) + (required ? " *" : "")}
                    required={required}
                    value={v[k] ?? ""}
                    onChange={(e) => set({ ...v, [k]: e.target.value })}
                  />
                ) : (
                  <input
                    aria-label={t(l) + (required ? " *" : "")}
                    required={required}
                    type={
                      ["decimal", "integer", "year"].includes(type)
                        ? "number"
                        : type === "ga"
                          ? "text"
                          : type
                    }
                    step={type === "decimal" ? "any" : undefined}
                    pattern={type === "ga" ? "[0-9]{1,2}[+][0-6]" : undefined}
                    min={
                      type === "year"
                        ? 1900
                        : ["decimal", "integer"].includes(type)
                          ? 1
                          : undefined
                    }
                    max={k === "birth" || k === "end" ? today() : undefined}
                    value={v[k] ?? ""}
                    onChange={(e) => set({ ...v, [k]: e.target.value })}
                  />
                )}
              </label>
            );
          })}
        </div>
        {spec.render?.(v)}
        {error && (
          <p role="alert" className="error">
            {t(error)}
          </p>
        )}
        <footer>
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={close}
          >{t("Renunță")}</button>
          <button className="primary" disabled={busy}>
            <Check size={16} /> {t(busy ? "Se salvează…" : "Salvează")}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
