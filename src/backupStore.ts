import { collection, doc, getDocsFromServer, getDocFromServer, runTransaction, serverTimestamp, setDoc, query, where, Timestamp } from "firebase/firestore";
import { auth, db, save } from "./store";
import { entities, type Data, type Row } from "./model";
import { backupDigest, importRows, parseBackup, type Backup } from "./backupFormat";

function clinic(uid: string) { return collection(db, "clinics", "user-" + uid, "backupImports"); }
function authenticated(uid: string) {
  if (auth.currentUser?.uid !== uid) throw Error("Sesiunea s-a schimbat. Reîncearcă după autentificare.");
}
const normalize = (value: any): any => {
  if (value?.toDate && typeof value.toDate === "function") return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalize(v)]));
  return value;
};
export async function exportBackup(patient?: string): Promise<Backup> {
  const uid = auth.currentUser!.uid;
  const root = "clinics/user-" + uid;
  const names = [...entities, "templates", "audit", "backupImports"];
  const snapshots = await Promise.all(names.map(name => getDocsFromServer(collection(db, root, name))));
  authenticated(uid);
  const collected = Object.fromEntries(names.map((name, i) => [name, snapshots[i].docs.map(d => ({ ...normalize(d.data()), id: d.id } as Row))]));
  if (collected.backupImports.some(row => row.status !== "complete")) throw Error("Finalizează importul în curs înainte de export.");
  const data = Object.fromEntries(entities.map(entity => [entity, collected[entity].filter(row => !patient || (entity === "patients" ? row.id === patient : row.patient === patient))])) as Data;
  if (patient && data.patients.length !== 1) throw Error("Pacienta nu mai există.");
  const targets = new Set(entities.flatMap(k => data[k].map(row => row.id)));
  const profile = patient ? null : await getDocFromServer(doc(db, root, "members", uid));
  const shares = await getDocsFromServer(query(collection(db, "shares"), where("clinic", "==", "user-" + uid)));
  const audit = collected.audit.filter(row => targets.has(row.target));
  for (const job of collected.backupImports) {
    const original = await getDocsFromServer(collection(db, root, "backupImports", job.id, "originalAudit"));
    const archived = await Promise.all(original.docs.map(async d => ({ ...normalize(d.data()), id: await backupDigest(job.id + "/" + d.id) } as Row)));
    audit.push(...archived.filter(row => !patient || targets.has(row.restoredTarget)));
  }
  authenticated(uid);
  return parseBackup(JSON.stringify({
    format: "CronoBebe", version: 1, scope: patient ? "patient" : "account", exportedAt: new Date().toISOString(),
    data, profile: profile && profile.exists() ? normalize(profile.data()) : null,
    templates: patient ? [] : collected.templates, audit,
    shares: shares.docs.map(d => ({ ...normalize(d.data()), id: d.id } as Row)).filter(row => !patient || row.patient === patient),
  }));
}

export async function restoreBackup(backup: Backup, raw: string, restoreProfile: boolean, progress: (done: number, total: number) => void) {
  const uid = auth.currentUser!.uid, root = "clinics/user-" + uid;
  const job = await backupDigest(raw);
  const jobRef = doc(clinic(uid), job);
  const imported = await importRows(backup, job);
  let alreadyComplete = false;
  await runTransaction(db, async tx => {
    const current = await tx.get(jobRef);
    if (current.data()?.status === "complete") { alreadyComplete = true; return; }
    tx.set(jobRef, { status: "pending", scope: backup.scope, total: imported.rows.length, sourceDate: backup.exportedAt });
  });
  if (alreadyComplete) throw Error("Acest backup a fost deja importat.");
  let done = 0;
  for (const item of imported.rows) {
    authenticated(uid);
    const target = doc(db, root, item.entity, item.value.id);
    const previous = await getDocFromServer(target);
    if (!previous.exists()) await save([{ k: item.entity, value: item.value }], "Import backup CronoBebe", [], "user-" + uid);
    done++;
    progress(done, imported.rows.length);
  }
  for (const original of backup.audit) {
    authenticated(uid);
    const archived = { ...original, restoredTarget: imported.ids.get(original.entity + "/" + (original.restoredTarget || original.target)) || original.restoredTarget || "" };
    await runTransaction(db, async tx => {
      const target = doc(jobRef, "originalAudit", original.id);
      const old = await tx.get(target);
      if (!old.exists()) tx.set(target, archived);
    });
  }
  for (const template of backup.templates) {
    authenticated(uid);
    const target = doc(db, root, "templates", "b" + await backupDigest(job + "/template/" + template.id));
    await runTransaction(db, async tx => {
      const existing = await tx.get(target);
      if (!existing.exists()) tx.set(target, { name: template.name, notes: template.notes || "", labs: template.labs || "", ultrasound: template.ultrasound || "", plan: template.plan || "" });
    });
  }
  const existingShares = await getDocsFromServer(query(collection(db, "shares"), where("clinic", "==", "user-" + uid)));
  const existingShareIds = new Set(existingShares.docs.map(d => d.id));
  for (const grant of backup.shares) {
    authenticated(uid);
    const targetPatient = imported.ids.get("patients/" + grant.patient)!;
    const id = "user-" + uid + "_" + targetPatient + "_" + grant.recipient;
    if (!existingShareIds.has(id)) await setDoc(doc(db, "shares", id), { clinic: "user-" + uid, patient: targetPatient, recipient: grant.recipient, access: grant.access, active: false, expires: Timestamp.fromMillis(0) });
  }
  authenticated(uid);
  await runTransaction(db, async tx => {
    const jobSnap = await tx.get(jobRef);
    const profileRef = doc(db, root, "members", uid);
    const profile = restoreProfile && backup.profile ? await tx.get(profileRef) : null;
    if (jobSnap.data()?.status === "complete") return;
    if (restoreProfile && backup.profile) {
      const previous = profile?.data() || {};
      const source = backup.profile;
      const value = { last: source.last || previous.last || source.name || "Utilizator", first: source.first || previous.first || " ", role: source.role || previous.role || "Utilizator", language: source.language || previous.language || "Română" };
      tx.set(profileRef, value);
    }
    tx.set(jobRef, { ...jobSnap.data(), status: "complete", completedAt: serverTimestamp() });
  });
  return imported.rows.filter(item => item.entity === "patients").map(item => item.value.id);
}
