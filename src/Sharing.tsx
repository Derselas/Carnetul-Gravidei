import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, where, setDoc, Timestamp } from "firebase/firestore";
import { auth, db, save } from "./store";
import { empty, entities, fmt, full, today, type Data, type Row } from "./model";
import { actions } from "./actions";
import { Form, type FormSpec } from "./forms";
import { CareTools } from "./CareTools";
import { t } from "./i18n";

export function SharePatient({ patient }: { patient: Row }) {
  const [recipient, setRecipient] = useState("");
  const [access, choose] = useState("read");
  const [expires, setExpires] = useState("");
  const [grants, setGrants] = useState<Row[]>([]);
  const [message, report] = useState("");
  const [busy, wait] = useState(false);
  const clinic = "user-" + auth.currentUser!.uid;
  useEffect(() => onSnapshot(query(collection(db, "shares"), where("clinic", "==", clinic)), snap => {
    setGrants(snap.docs.map(d => ({ ...d.data(), id: d.id } as Row)).filter(d => d.patient === patient.id));
  }, () => report("Lista partajărilor nu poate fi încărcată. Verifică regulile Firestore.")), [clinic, patient.id]);
  return <section className="panel details careTools">
    <h2>{t("Acces acordat unui coleg")}</h2>
    <p>{t("Introdu identificatorul UID al colegului, dreptul de acces și expirarea. Colegul găsește UID-ul în profilul său.")}</p>
    <form onSubmit={async e => {
      e.preventDefault(); wait(true); report("");
      try {
        const uid = recipient.trim();
        const end = new Date(expires);
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || uid === auth.currentUser!.uid) throw Error("Introdu un UID valid al altui utilizator.");
        if (!Number.isFinite(end.getTime()) || end.getTime() <= Date.now()) throw Error("Alege o expirare în viitor.");
        const id = clinic + "_" + patient.id + "_" + uid;
        await setDoc(doc(db, "shares", id), { clinic, patient: patient.id, recipient: uid, access, expires: Timestamp.fromDate(end), active: true });
        report("Acces acordat.");
      } catch (error) { report(error instanceof Error && !("code" in error) ? error.message : "Partajarea a eșuat. Verifică regulile Firestore."); }
      finally { wait(false); }
    }}>
      <label>{t("UID coleg")}<input required value={recipient} onChange={e => setRecipient(e.target.value)} /></label>
      <label>{t("Drept de acces")}<select value={access} onChange={e => choose(e.target.value)}>
        <option value="read">{t("Doar citire")}</option><option value="edit">{t("Citire și completare")}</option>
      </select></label>
      <label>{t("Acces până la (ora locală)")}<input required type="datetime-local" value={expires} onChange={e => setExpires(e.target.value)} /></label>
      <button className="primary" disabled={busy}>{t("Acordă acces")}</button>
    </form>
    {grants.map(grant => <div className="entry" key={grant.id}>
      <p>{grant.recipient} · {t(grant.access === "edit" ? "Citire și completare" : "Doar citire")} · {grant.expires?.toDate().toLocaleString()} · {t(grant.active ? "Activ" : "Revocat")}</p>
      {grant.active && <button className="link" disabled={busy} onClick={async () => {
        wait(true);
        try { await setDoc(doc(db, "shares", grant.id), { active: false }, { merge: true }); report("Acces revocat."); }
        catch { report("Revocarea a eșuat. Reîncearcă."); }
        finally { wait(false); }
      }}>{t("Revocă accesul")}</button>}
    </div>)}
    <p role="status">{t(message)}</p>
  </section>;
}

export function SharedInbox() {
  const [grants, setGrants] = useState<Row[]>([]);
  const [selected, select] = useState("");
  const [clock, tick] = useState(Date.now());
  const [error, fail] = useState(false);
  const uid = auth.currentUser!.uid;
  useEffect(() => {
    const interval = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => onSnapshot(query(collection(db, "shares"), where("recipient", "==", uid)), snap => {
    fail(false); setGrants(snap.docs.map(d => ({ ...d.data(), id: d.id })));
  }, () => { fail(true); setGrants([]); }), [uid]);
  const active = grants.filter(g => g.active && g.expires?.toMillis() > clock);
  const grant = active.find(g => g.id === selected);
  return <section className="panel details careTools">
    <h2>{t("Fișe primite de la colegi")}</h2>
    <p>{t("UID-ul tău")}: <code>{uid}</code></p>
    {error && <p role="alert">{t("Lista partajărilor nu poate fi încărcată. Verifică regulile Firestore.")}</p>}
    <select aria-label={t("Selectează fișa partajată")} value={grant?.id || ""} onChange={e => select(e.target.value)}>
      <option value="">{t("Selectează fișa partajată")}</option>
      {active.map(g => <option key={g.id} value={g.id}>{g.clinic} · {g.patient} · {t(g.access === "edit" ? "Citire și completare" : "Doar citire")}</option>)}
    </select>
    {grant && <SharedRecord key={grant.id + grant.access} grant={grant} />}
  </section>;
}

function SharedRecord({ grant }: { grant: Row }) {
  const [data, setData] = useState<Data>(empty);
  const [ready, loaded] = useState(false);
  const [error, fail] = useState(false);
  const [selected, select] = useState("");
  const [form, show] = useState<FormSpec | null>(null);
  useEffect(() => {
    const seen = new Set<string>();
    const subscriptions: (() => void)[] = [];
    function failed() { fail(true); setData(empty); }
    subscriptions.push(onSnapshot(doc(db, "clinics", grant.clinic, "patients", grant.patient), snap => {
      if (!snap.exists()) return failed();
      setData(d => ({ ...d, patients: [{ ...snap.data(), id: snap.id }] }));
      seen.add("patients"); if (seen.size === entities.length) loaded(true);
    }, failed));
    for (const entity of entities.filter(e => e !== "patients"))
      subscriptions.push(onSnapshot(query(collection(db, "clinics", grant.clinic, entity), where("patient", "==", grant.patient)), snap => {
        setData(d => ({ ...d, [entity]: snap.docs.map(row => ({ ...row.data(), id: row.id })) }));
        seen.add(entity); if (seen.size === entities.length) loaded(true);
      }, failed));
    return () => subscriptions.forEach(stop => stop());
  }, [grant.clinic, grant.patient]);
  const scopedSave: typeof save = (changes, reason, expected) => save(changes, reason, expected, grant.clinic);
  const act = actions(data, show, () => {}, scopedSave);
  if (error) return <p role="alert">{t("Acces refuzat sau conexiune indisponibilă.")}</p>;
  if (!ready) return <p>{t("Se încarcă fișele…")}</p>;
  const patient = data.patients[0], pregnancies = data.pregnancies.filter(g => !g.deleted);
  const g = pregnancies.find(g => g.id === selected) || pregnancies[0];
  const editable = grant.access === "edit";
  const visits = data.visits.filter(v => v.pregnancy === g?.id).sort((a,b) => a.date.localeCompare(b.date));
  return <div>
    <h3>{full(patient)}</h3>
    <p>{fmt(patient.birth)} · {patient.blood} {patient.rh} · {patient.thrombophilia}</p>
    <p>{patient.medical}</p><p>{patient.surgical}</p><p>{patient.gyn}</p><p>{patient.family}</p>
    <p>{patient.allergy} · {patient.ogttDate} · {patient.ogttFasting} / {patient.ogttOneHour} / {patient.ogttTwoHours} {patient.ogttUnit}</p>
    <p>{patient.ogttNotes}</p>
    <h4>{t("Alergii")}</h4>
    {data.allergies.map(row => <p key={row.id}>{row.name} · {row.reaction} · {t(row.severity || "")}</p>)}
    <h4>{t("Medicație și suplimente")}</h4>
    {data.medication.map(row => <p key={row.id}>{row.name} · {row.dose} {row.unit} · {row.freq} · {t(row.status || "")}</p>)}
    <h4>{t("Istoric obstetrical")}</h4>
    {data.obstetric.map(row => <p key={row.id}>{row.year} · {t(row.result || "")} · {t(row.mode || "")} · {row.complications}</p>)}
    {editable && <button className="link" onClick={() => act.patientForm(patient)}>{t("Editează pacienta")}</button>}
    <select aria-label={t("Selectează sarcina")} value={g?.id || ""} onChange={e => select(e.target.value)}>
      {pregnancies.map(row => <option key={row.id} value={row.id}>{t(row.status)} · {fmt(row.due || row.lmp)}</option>)}
    </select>
    {g && <>
      {editable && g.status === "Activă" && <button className="secondary" onClick={() => act.consult(g, patient)}>{t("Înregistrează consultația")}</button>}
      {visits.map(v => <article className="entry" key={v.id}>
        <b>{fmt(v.date)} · {v.ga}</b>
        <p>{v.notes}</p><p>{v.bp} · {v.weight} kg · {v.fetal} g</p>
        <p>{v.hc} mm · {v.ac} mm · {v.fl} mm · {v.fetusLabel}</p><p>{v.labs}</p><p>{v.ultrasound}</p><p>{v.morphology}</p><p>{v.plan}</p>
        {editable && <button className="link" onClick={() => act.morphology(v)}>{t("Completează morfologia fetală")}</button>}
      </article>)}
    </>}
    <CareTools patient={patient} pregnancy={g} data={data} show={show} saveChanges={scopedSave} clinic={grant.clinic} readOnly={!editable} />
    {form && <Form spec={form} close={() => show(null)} />}
  </div>;
}
