import { entities, type Data, type Entity, type Row } from "./model.ts";

export type Backup = {
  format: "CronoBebe";
  version: 1;
  scope: "account" | "patient";
  exportedAt: string;
  data: Data;
  profile: Record<string, string> | null;
  templates: Row[];
  audit: Row[];
  shares: Row[];
};
const validId = (id: unknown): id is string => typeof id === "string" && /^[a-zA-Z0-9_-]{1,512}$/.test(id);
function reject(message: string): never { throw Error(message); }
export function parseBackup(text: string): Backup {
  if (new TextEncoder().encode(text).length > 20 * 1024 * 1024) reject("Backupul depășește 20 MB.");
  let input: any;
  try { input = JSON.parse(text); } catch { reject("Fișierul nu conține JSON valid."); }
  function inspect(value: unknown, depth = 0) {
    if (depth > 40) reject("Structura backupului este prea complexă.");
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) {
      if (["__proto__", "prototype", "constructor"].includes(key)) reject("Backupul conține câmpuri nepermise.");
      inspect(child, depth + 1);
    }
  }
  inspect(input);
  if (!input || input.format !== "CronoBebe" || input.version !== 1 || !["account", "patient"].includes(input.scope))
    reject("Format de backup necunoscut.");
  if (!input.data || typeof input.exportedAt !== "string") reject("Backup incomplet.");
  const sets: Record<string, Set<string>> = {};
  let count = 0;
  for (const entity of entities) {
    const rows = input.data[entity];
    if (!Array.isArray(rows)) reject("Lipsesc colecții din backup.");
    sets[entity] = new Set();
    for (const row of rows) {
      if (!row || Array.isArray(row) || !validId(row.id) || sets[entity].has(row.id)) reject("Identificatori lipsă sau duplicați în backup.");
      if (new TextEncoder().encode(JSON.stringify(row)).length > 350000) reject("O fișă din backup este prea mare.");
      if (Object.values(row).some(value => value !== null && typeof value === "object")) reject("Format de backup necunoscut.");
      sets[entity].add(row.id); count++;
    }
  }
  if (input.scope === "patient" && input.data.patients.length !== 1) reject("Backupul individual trebuie să conțină o singură pacientă.");
  for (const entity of entities.filter(k => k !== "patients"))
    for (const row of input.data[entity]) {
      if (!sets.patients.has(row.patient)) reject("Backupul conține legături către paciente inexistente.");
      if (["visits", "appointments", "checklist"].includes(entity)) {
        const pregnancy = input.data.pregnancies.find((g: Row) => g.id === row.pregnancy);
        if (!pregnancy || pregnancy.patient !== row.patient) reject("Legătură invalidă între sarcină și pacientă.");
      }
    }
  for (const p of input.data.patients)
    if (typeof p.first !== "string" || typeof p.last !== "string" || !p.first.trim() || !p.last.trim()) reject("Datele pacientei sunt incomplete.");
  for (const key of ["templates", "audit", "shares"]) {
    if (!Array.isArray(input[key])) reject("Backup incomplet.");
    const ids = new Set();
    for (const row of input[key]) {
      if (!row || !validId(row.id) || ids.has(row.id)) reject("Identificatori lipsă sau duplicați în backup.");
      ids.add(row.id);
      if (new TextEncoder().encode(JSON.stringify(row)).length > 700000) reject("O înregistrare din backup este prea mare.");
      count++;
    }
  }
  if (count > 10000) reject("Backupul conține prea multe înregistrări (maximum 10000).");
  for (const row of input.templates)
    if (typeof row.name !== "string" || !row.name.trim() || row.name.length > 120
      || ["notes","labs","ultrasound","plan"].some(k => row[k] !== undefined && typeof row[k] !== "string"))
      reject("Șablon invalid în backup.");
  for (const grant of input.shares)
    if (!sets.patients.has(grant.patient) || !validId(grant.recipient) || !["read","edit"].includes(grant.access))
      reject("Partajare invalidă în backup.");
  if (input.profile !== null && (typeof input.profile !== "object" || Array.isArray(input.profile)
    || ["first","last","role","language"].some(k => input.profile[k] !== undefined && (typeof input.profile[k] !== "string" || input.profile[k].length > 120))))
    reject("Profil invalid în backup.");
  if (input.profile?.language && !["Română", "English", "Magyar"].includes(input.profile.language)) reject("Profil invalid în backup.");
  if (input.scope === "patient" && (input.profile || input.templates.length)) reject("Backupul pacientei conține setări de cont.");
  return input as Backup;
}

export async function backupDigest(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
export async function importRows(backup: Backup, job: string) {
  const ids = new Map<string, string>();
  for (const entity of entities)
    for (const row of backup.data[entity]) ids.set(entity + "/" + row.id, "b" + await backupDigest(job + "/" + entity + "/" + row.id));
  const result: { entity: Entity; value: Row }[] = [];
  for (const entity of entities) {
    for (const row of backup.data[entity]) {
      const { version, auditId, importJob, ...fields } = row;
      const value: Row = { ...fields, id: ids.get(entity + "/" + row.id)!, importJob: job };
      if (entity !== "patients") value.patient = ids.get("patients/" + row.patient)!;
      if (row.pregnancy) value.pregnancy = ids.get("pregnancies/" + row.pregnancy) || "";
      if (row.appointment) value.appointment = ids.get("appointments/" + row.appointment) || "";
      result.push({ entity, value });
    }
  }
  return { rows: result, ids };
}
