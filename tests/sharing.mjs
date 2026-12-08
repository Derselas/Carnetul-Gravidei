import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, doc, collection, query, where, getDocFromServer, getDocs, setDoc, runTransaction, serverTimestamp, Timestamp, terminate } from "firebase/firestore";
import { getStorage, connectStorageEmulator, ref, uploadBytes, getBytes, deleteObject } from "firebase/storage";
import { initializeApp as adminApp } from "firebase-admin/app";
import { getAuth as adminAuth } from "firebase-admin/auth";
import { getFirestore as adminFirestore } from "firebase-admin/firestore";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8180";
adminApp({ projectId: "demo-carnet" });
const admin = adminFirestore(), accounts = [], apps = [], databases = [];
const owner = randomUUID(), peer = randomUUID(), clinic = "user-" + owner;
const patient = randomUUID(), other = randomUUID(), pregnancy = randomUUID();
const grantId = clinic + "_" + patient + "_" + peer;
async function client(uid) {
  const email = uid + "@test.invalid", password = randomUUID();
  await adminAuth().createUser({ uid, email, password }); accounts.push(uid);
  const app = initializeApp({ projectId: "demo-carnet", apiKey: "local-demo-only" }, uid); apps.push(app);
  const auth = getAuth(app); connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = getFirestore(app); databases.push(db); connectFirestoreEmulator(db, "127.0.0.1", 8180);
  await signInWithEmailAndPassword(auth, email, password);
  const storage = getStorage(app, "gs://demo-carnet.firebasestorage.app"); connectStorageEmulator(storage, "127.0.0.1", 9199);
  return { db, storage, uid };
}
async function audited(client, kind, value) {
  await runTransaction(client.db, async tx => {
    const target = doc(client.db, "clinics", clinic, kind, value.id);
    const previous = kind === "pregnancies" ? await tx.get(target) : null;
    const before = previous?.exists() ? previous.data() : null, auditId = randomUUID();
    const after = { ...value, version: (before?.version || 0) + 1, auditId };
    tx.set(target, after);
    tx.set(doc(client.db, "clinics", clinic, "audit", auditId), { actor: client.uid, at: serverTimestamp(), entity: kind, target: value.id, reason: "Test", before, after });
  });
}
try {
  const a = await client(owner), b = await client(peer);
  await admin.doc("clinics/" + clinic + "/patients/" + patient).set({ id: patient, first: "Fictiv", last: "Test", version: 1 });
  await admin.doc("clinics/" + clinic + "/patients/" + other).set({ id: other, version: 1 });
  await admin.doc("clinics/" + clinic + "/pregnancies/" + pregnancy).set({ id: pregnancy, patient, status: "Încheiată", version: 1, deleted: true });
  const grant = { clinic, patient, recipient: peer, access: "read", active: true, expires: Timestamp.fromMillis(Date.now() + 60000) };
  await setDoc(doc(a.db, "shares", grantId), grant);
  const path = "clinics/" + clinic + "/patients/" + patient;
  assert.ok((await getDocFromServer(doc(b.db, path))).exists());
  await assert.rejects(getDocFromServer(doc(b.db, "clinics/" + clinic + "/patients/" + other)));
  await assert.rejects(getDocs(collection(b.db, "clinics", clinic, "patients")));
  await assert.rejects(audited(b, "checklist", { id: randomUUID(), patient, pregnancy, title: "Test" }));
  await assert.rejects(setDoc(doc(b.db, "shares", grantId), { ...grant, access: "edit" }));
  await setDoc(doc(a.db, "shares", grantId), { ...grant, access: "edit" });
  await audited(b, "checklist", { id: randomUUID(), patient, pregnancy, title: "Test", completed: "" });
  assert.equal((await getDocs(query(collection(b.db, "clinics", clinic, "checklist"), where("patient", "==", patient)))).size, 1);
  await audited(a, "pregnancies", { id: pregnancy, patient, status: "Încheiată", deleted: false, deletedAt: "" });
  await audited(b, "pregnancies", { id: pregnancy, patient, status: "Încheiată", deleted: false, deletedAt: "", birthHospital: "Test" });
  const fileId = randomUUID(), filePath = path + "/" + fileId;
  await uploadBytes(ref(a.storage, filePath), new TextEncoder().encode("%PDF-1.4\n%%EOF"), { contentType: "application/pdf" });
  assert.ok((await getBytes(ref(b.storage, filePath))).byteLength > 0);
  await assert.rejects(uploadBytes(ref(b.storage, filePath), new Uint8Array([1]), { contentType: "application/pdf" }));
  await setDoc(doc(a.db, "shares", grantId), { ...grant, active: false });
  await assert.rejects(getDocFromServer(doc(b.db, path)));
  await assert.rejects(getBytes(ref(b.storage, filePath)));
  await admin.doc("shares/" + grantId).set({ ...grant, expires: new Date(Date.now() - 1000) });
  await assert.rejects(getDocFromServer(doc(b.db, path)));
  await deleteObject(ref(a.storage, filePath));
  const template = doc(a.db, "clinics", clinic, "templates", "test");
  await setDoc(template, { name: "Test", notes: "", labs: "", ultrasound: "", plan: "" });
  await assert.rejects(getDocFromServer(doc(b.db, template.path)));
  console.log("Patient-scoped sharing, read/edit permissions, revocation, expiry, Storage and recovery passed.");
} finally {
  await admin.recursiveDelete(admin.doc("clinics/" + clinic));
  await admin.doc("shares/" + grantId).delete();
  for (const uid of accounts) await adminAuth().deleteUser(uid);
  for (const db of databases) await terminate(db);
  for (const app of apps) await deleteApp(app);
}
