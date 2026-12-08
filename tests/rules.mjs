import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  connectAuthEmulator,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  terminate,
} from "firebase/firestore";
import { initializeApp as initAdmin } from "firebase-admin/app";
import { getAuth as adminAuth } from "firebase-admin/auth";
import { getFirestore as adminStore } from "firebase-admin/firestore";
import { randomUUID } from "node:crypto";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8180";
initAdmin({ projectId: "demo-carnet" });
const foreign = randomUUID(),
  email = foreign + "@cabinet.test",
  password = randomUUID();
let createdUid;
const sample = (
  await adminStore().collection("clinics/user-medic-demo/patients").limit(1).get()
).docs[0];
assert.ok(sample, "Rulează npm run seed înainte de teste.");
const app = initializeApp({
    projectId: "demo-carnet",
    apiKey: "local-demo-only",
  }),
  auth = getAuth(app),
  db = getFirestore(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
connectFirestoreEmulator(db, "127.0.0.1", 8180);
try {
  await assert.rejects(getDoc(doc(db, sample.ref.path)), {
    code: "permission-denied",
  });
  const account = await createUserWithEmailAndPassword(auth, email, password);
  createdUid = account.user.uid;
  const profile = { last: "Test", first: "Ana", role: "Asistent" };
  const profileDoc = doc(db, "clinics", "user-" + createdUid, "members", createdUid);
  await setDoc(profileDoc, profile);
  await setDoc(profileDoc, { ...profile, first: "Maria" });
  assert.equal((await getDoc(profileDoc)).get("first"), "Maria");
  await assert.rejects(setDoc(doc(db, "clinics/user-medic-demo/members/medic-demo"), profile), { code: "permission-denied" });
  await setDoc(profileDoc, { ...profile, language: "English" });
  assert.equal((await getDoc(profileDoc)).get("language"), "English");
  await assert.rejects(setDoc(profileDoc, { ...profile, language: "invalid" }), { code: "permission-denied" });
  const importRef = doc(db, "clinics", "user-" + createdUid, "backupImports", "job");
  await setDoc(importRef, {status:"pending"});
  assert.equal((await getDoc(importRef)).get("status"), "pending");
  await assert.rejects(getDoc(doc(db, "clinics/user-medic-demo/backupImports/job")), {code:"permission-denied"});
  await assert.rejects(setDoc(doc(db, "clinics/user-medic-demo/backupImports/job"), {status:"complete"}), {code:"permission-denied"});
  const personalPatients = collection(db, "clinics", "user-" + createdUid, "patients");
  assert.ok((await getDocs(personalPatients)).empty);
  assert.equal((await getDoc(doc(db, "clinics", "cabinet", "members", createdUid))).exists(), false);
  await assert.rejects(getDocs(collection(db, "clinics/cabinet/patients")), { code: "permission-denied" });
  await assert.rejects(setDoc(doc(db, sample.ref.path), { version: 2 }), { code: "permission-denied" });
  await assert.rejects(getDoc(doc(db, sample.ref.path)), {
    code: "permission-denied",
  });
  await signInWithEmailAndPassword(
    auth,
    "medic@cabinet.test",
    "Cabinet-Demo-2026",
  );
  assert.ok((await getDoc(doc(db, sample.ref.path))).exists());
  await assert.rejects(setDoc(doc(db, sample.ref.path), { version: 2 }), {
    code: "permission-denied",
  });
  await assert.rejects(
    setDoc(doc(db, "clinics/user-medic-demo/audit/test"), { reason: "fals" }),
    { code: "permission-denied" },
  );
  console.log(
    "Acces anonim și între cabinete refuzat. Acces medic confirmat. Scrieri fără audit refuzate.",
  );
} finally {
  if (createdUid) {
    await adminStore().recursiveDelete(adminStore().doc("clinics/user-" + createdUid));
    await adminAuth().deleteUser(createdUid);
  }
  await terminate(db);
  await deleteApp(app);
}
