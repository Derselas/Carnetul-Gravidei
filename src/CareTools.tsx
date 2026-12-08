import { doc, getDocFromServer } from "firebase/firestore";
import { useState } from "react";
import { getStorage, ref, uploadBytes, getBlob, deleteObject, connectStorageEmulator } from "firebase/storage";
import { app, auth, db, online, save, id } from "./store";
import { t } from "./i18n";
import { today, fmt, type Data, type Row } from "./model";
import type { FormSpec } from "./forms";

let storage: ReturnType<typeof getStorage>;
function files() {
  if (!storage) {
    const bucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || app.options.projectId + ".firebasestorage.app";
    storage = getStorage(app, "gs://" + bucket);
    if (!online) connectStorageEmulator(storage, "127.0.0.1", 9199);
  }
  return storage;
}
const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
async function validateFile(file: File) {
  if (!allowedTypes.includes(file.type) || file.size > 15 * 1024 * 1024 || !file.size)
    throw Error("Alege un PDF sau o imagine JPG, PNG, WebP de maximum 15 MB.");
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const text = new TextDecoder().decode(bytes);
  const valid = file.type === "application/pdf" ? text.startsWith("%PDF-")
    : file.type === "image/jpeg" ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    : file.type === "image/png" ? bytes[0] === 137 && text.slice(1, 4) === "PNG"
    : text.startsWith("RIFF") && text.slice(8, 12) === "WEBP";
  if (!valid) throw Error("Conținutul fișierului nu corespunde tipului declarat.");
}

export function CareTools({ patient, pregnancy, data, show, saveChanges = save, clinic, readOnly = false }: {
  patient: Row; pregnancy?: Row; data: Data; show: (form: FormSpec) => void;
  saveChanges?: typeof save; clinic?: string; readOnly?: boolean;
}) {
  const [message, report] = useState("");
  const [busy, wait] = useState(false);
  const [visit, selectVisit] = useState("");
  const targetClinic = clinic || "user-" + auth.currentUser!.uid;
  const g = pregnancy;
  const checks = data.checklist.filter(row => row.pregnancy === g?.id && !row.deleted);
  const documents = data.documents.filter(row => row.patient === patient.id && !row.deleted && (!g || row.pregnancy === g.id));
  const visits = data.visits.filter(row => row.pregnancy === g?.id);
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
  async function upload(file: File, input: HTMLInputElement) {
    if (busy) return;
    wait(true); report("");
    let uploaded: ReturnType<typeof ref> | undefined;
    try {
      await validateFile(file);
      if (!g) throw Error("Selectează sarcina.");
      const selectedVisit = visits.find(v => v.id === visit);
      if (visit && !selectedVisit) throw Error("Selectează o consultație validă.");
      const key = id(), path = "clinics/" + targetClinic + "/patients/" + patient.id + "/" + key;
      const location = ref(files(), path);
      await uploadBytes(location, file, { contentType: file.type });
      uploaded = location;
      await saveChanges([{ k: "documents", value: { id: key, patient: patient.id, pregnancy: g.id, visit: selectedVisit?.id || "", name: file.name, size: file.size, type: file.type, path, uploadedAt: today() } }], "Încărcare document");
      uploaded = undefined;
      report("Document încărcat.");
    } catch (error) {
      if (uploaded) {
        try {
          const metadata = await getDocFromServer(doc(db, "clinics", targetClinic, "documents", uploaded.name));
          if (!metadata.exists()) await deleteObject(uploaded);
        } catch { /* Keep the private file if the metadata commit cannot be verified. */ }
      }
      report(error instanceof Error && !("code" in error) ? error.message : "Încărcarea a eșuat. Verifică activarea Firebase Storage, bucketul și regulile.");
    } finally { wait(false); input.value = ""; }
  }
  async function download(row: Row) {
    wait(true); report("");
    try {
      const expected = "clinics/" + targetClinic + "/patients/" + patient.id + "/" + row.id;
      if (row.path !== expected) throw Error("Cale de document invalidă.");
      const blob = await getBlob(ref(files(), expected), 15 * 1024 * 1024);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = row.name; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch { report("Descărcarea a eșuat. Verifică accesul, regulile Storage și configurația CORS."); }
    finally { wait(false); }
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
    <header><h2>{t("Dosar de documente")}</h2></header>
    {!readOnly && g && <>
      <label>{t("Asociază documentul")}
        <select value={visit} onChange={event => selectVisit(event.target.value)}>
          <option value="">{t("Sarcina selectată")}</option>
          {visits.map(v => <option key={v.id} value={v.id}>{fmt(v.date)}</option>)}
        </select>
      </label>
      <label>{t("Încarcă PDF sau imagine (maximum 15 MB)")}
        <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" disabled={busy} onChange={event => {
          const input = event.currentTarget, file = input.files?.[0];
          if (file) void upload(file, input);
        }} />
      </label>
    </>}
    {documents.map(row => <div className="entry" key={row.id}>
      <button className="link" disabled={busy} onClick={() => download(row)}>{row.name}</button>
      <p>{fmt(row.uploadedAt)} · {Math.ceil(row.size / 1024)} KB {row.visit && " · " + fmt(visits.find(v => v.id === row.visit)?.date)}</p>
    </div>)}
    <p role="status">{t(message)}</p>
  </section>;
}
