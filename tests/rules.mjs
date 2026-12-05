import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  getDoc,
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
const foreignMember = adminStore().doc(
  "clinics/test-external/members/" + foreign,
);
const sample = (
  await adminStore().collection("clinics/cabinet/patients").limit(1).get()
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
  await adminAuth().createUser({ uid: foreign, email, password });
  await foreignMember.set({ role: "medic" });
  await signInWithEmailAndPassword(auth, email, password);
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
    setDoc(doc(db, "clinics/cabinet/audit/test"), { reason: "fals" }),
    { code: "permission-denied" },
  );
  console.log(
    "Acces anonim și între cabinete refuzat. Acces medic confirmat. Scrieri fără audit refuzate.",
  );
} finally {
  await foreignMember.delete();
  await adminAuth().deleteUser(foreign);
  await terminate(db);
  await deleteApp(app);
}
