import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  browserLocalPersistence,
  setPersistence,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  collection,
  doc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import type { Entity, Row } from "./model";
export const online = import.meta.env.MODE === "pages";
export const app = initializeApp(online ? {
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
} : {
  projectId: "demo-carnet",
  apiKey: "local-demo-only",
  authDomain: "localhost",
});
export const auth = getAuth(app);
if (!online) connectAuthEmulator(auth, window.location.origin, { disableWarnings: true });
export const ready = setPersistence(auth, browserLocalPersistence);
export const db = getFirestore(app);
if (!online) connectFirestoreEmulator(db, "127.0.0.1", 8180);
export function group(k: string) {
  const user = auth.currentUser;
  if (!user) throw Error("Autentifică-te pentru a deschide cabinetul.");
  return collection(db, "clinics", "user-" + user.uid, k);
}
export type Change = { k: Entity; old?: Row; value: Row };
export const id = () => crypto.randomUUID();
export async function save(
  changes: Change[],
  reason: string,
  expected: { k: Entity; row: Row }[] = [],
  clinic = "user-" + auth.currentUser?.uid,
) {
  if (!auth.currentUser || !reason.trim())
    throw Error("Modificarea necesită autentificare și motiv.");
  const actor = auth.currentUser.uid;
  const targetGroup = (k: string) => collection(db, "clinics", clinic, k);
  await runTransaction(db, async (tx) => {
    const refs = changes.map((c) => doc(targetGroup(c.k), c.value.id));
    const snapshots = await Promise.all(refs.map((ref, index) => changes[index].old ? tx.get(ref) : Promise.resolve(null)));
    for (const { k, row } of expected) {
      const snap = await tx.get(doc(targetGroup(k), row.id));
      if (snap.data()?.version !== row.version)
        throw Error("Fișa s-a modificat. Redeschide formularul.");
    }
    changes.forEach((c, i) => {
      const before = snapshots[i]?.data() ?? null;
      if ((before?.version ?? 0) !== (c.old?.version ?? 0))
        throw Error("Fișa s-a modificat. Redeschide formularul.");
      const auditId = id(),
        after = { ...c.value, version: (before?.version ?? 0) + 1, auditId };
      tx.set(refs[i], after);
      tx.set(doc(targetGroup("audit"), auditId), {
        actor,
        at: serverTimestamp(),
        entity: c.k,
        target: c.value.id,
        reason: reason.trim(),
        before,
        after,
      });
    });
  });
}
