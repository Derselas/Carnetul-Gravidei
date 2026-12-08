import test from "node:test";
import assert from "node:assert/strict";
import { parseBackup, importRows } from "../src/backupFormat.ts";
import { empty } from "../src/model.ts";
function fixture() { return { format:"CronoBebe", version:1, scope:"patient", exportedAt:"2026-12-08T00:00:00Z", data:{...empty, patients:[{id:"p",first:"Ana",last:"Test"}], pregnancies:[{id:"g",patient:"p",status:"Încheiată",deleted:true}], visits:[{id:"v",patient:"p",pregnancy:"g",version:3,auditId:"old",weight:"2000"}]}, profile:null,templates:[],audit:[],shares:[] }; }
test("backup rejects invalid JSON, broken references, duplicate patients and profile in patient backup", () => {
  assert.throws(() => parseBackup("wrong"));
  const b=fixture(); b.data.visits[0].patient="missing"; assert.throws(()=>parseBackup(JSON.stringify(b)));
  const c=fixture(); c.data.patients.push(c.data.patients[0]); assert.throws(()=>parseBackup(JSON.stringify(c)));
  assert.throws(()=>parseBackup(JSON.stringify({...fixture(),profile:{last:"Name"}})));
  assert.throws(()=>parseBackup('{"format":"CronoBebe","__proto__":{}}'));
});
test("backup remaps relationships consistently, preserves history and resumes with deterministic IDs", async () => {
  const b=parseBackup(JSON.stringify(fixture()));
  const first=await importRows(b,"job"), again=await importRows(b,"job"), other=await importRows(b,"other");
  assert.deepEqual(first,again); assert.notEqual(first.rows[0].value.id,other.rows[0].value.id);
  const [patient,pregnancy,visit]=first.rows.map(r=>r.value);
  assert.equal(pregnancy.patient,patient.id); assert.equal(visit.pregnancy,pregnancy.id);
  assert.equal(pregnancy.deleted,true); assert.equal(visit.weight,"2000");
  assert.equal(visit.version,undefined); assert.equal(visit.auditId,undefined); assert.equal(visit.importJob,"job");
});
