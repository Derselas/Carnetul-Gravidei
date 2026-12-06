import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { randomUUID } from "node:crypto";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8180";
initializeApp({ projectId: "demo-carnet" });
const auth = getAuth(),
  db = getFirestore(),
  clinic = db.doc("clinics/user-medic-demo");
const uid = "medic-demo";
try {
  await auth.getUser(uid);
} catch (e) {
  if (e.code !== "auth/user-not-found") throw e;
  await auth.createUser({
    uid,
    email: "medic@cabinet.test",
    password: "Cabinet-Demo-2026",
    displayName: "Elena Marin",
  });
}
if (!(await clinic.get()).exists) {
  const batch = db.batch();
  batch.set(clinic, { name: "Cabinet de obstetrică și ginecologie" });
  batch.set(clinic.collection("members").doc(uid), {
    name: "Dr. Elena Marin",
    role: "medic",
  });
  const put = (k, id, v) =>
    batch.set(clinic.collection(k).doc(id), { ...v, id, version: 1 });
  const date = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Bucharest",
  }).format(new Date());
  const shift = (d, n) =>
    new Date(Date.parse(d + "T00:00:00Z") + n * 86400000)
      .toISOString()
      .slice(0, 10);
  const names = [
    ["Ana", "Ionescu"],
    ["Ioana", "Dumitrescu"],
    ["Maria", "Popa"],
    ["Elena", "Stan"],
    ["Andreea", "Radu"],
    ["Irina", "Matei"],
    ["Daria", "Petrescu"],
    ["Laura", "Dinu"],
  ];
  for (let i = 0; i < names.length; i++) {
    const patient = randomUUID(),
      pregnancy = randomUUID(),
      anchor = i === 0 ? "2026-12-05" : date,
      due = i === 0 ? "2027-03-24" : shift(date, 45 + i * 13);
    put("patients", patient, {
      first: names[i][0],
      last: names[i][1],
      birth: 1994 - i + "-04-15",
      allergy:
        i === 0
          ? "Alergii documentate"
          : i % 3 === 0
            ? "Neverificat"
            : "Fără alergii cunoscute",
      checked: i % 3 === 0 && i !== 0 ? "" : anchor,
      reviewed: i === 0 ? anchor : "",
      historyComplete: i === 0 ? "Da" : "Nu",
      draft: i === 3 || i === 6 ? "Da" : "Nu",
      updated: shift(date, -i),
      ...(i === 0
        ? { surgical: "Cezariană în antecedente", pinSurgical: "Da" }
        : {}),
    });
    put("pregnancies", pregnancy, {
      patient,
      due,
      method: "Ecografie de datare",
      source: "Raport ecografic fictiv",
      doctor: "Dr. Elena Marin",
      confirmed: shift(anchor, -70),
      fetuses: "1",
      status: i === 7 ? "Încheiată" : "Activă",
      ...(i === 7
        ? {
            end: shift(date, -10),
            result: "Naștere",
            mode: "Vaginală",
            children: "1",
          }
        : {}),
    });
    if (i === 0) {
      put("obstetric", randomUUID(), {
        patient,
        year: "2021",
        result: "Naștere",
        mode: "Cezariană",
        weeks: "39+2",
        children: "1",
      });
      put("obstetric", randomUUID(), {
        patient,
        year: "2023",
        result: "Pierdere de sarcină",
        weeks: "8+1",
      });
      put("allergies", randomUUID(), {
        patient,
        name: "Penicilină",
        reaction: "Urticarie",
        severity: "Moderată",
        checked: anchor,
      });
      put("medication", randomUUID(), {
        patient,
        name: "Supliment prenatal fictiv",
        dose: "1",
        unit: "comprimat",
        route: "Orală",
        freq: "Zilnic",
        reason: "Consemnat în fișa fictivă",
        start: shift(anchor, -60),
        status: "Activă",
      });
      for (const [n, w, f] of [
        [-28, 62, 330],
        [-7, 63.5, 540],
      ]) {
        const d = shift(anchor, n),
          a = randomUUID(),
          days = 280 + (Date.parse(d) - Date.parse(due)) / 86400000,
          g = Math.floor(days / 7) + "+" + (days % 7);
        put("appointments", a, {
          patient,
          pregnancy,
          date: d,
          time: "09:00",
          type: "Control",
          status: "Efectuată",
          ga: g,
          certainty: "Confirmată",
          due,
        });
        put("visits", randomUUID(), {
          patient,
          pregnancy,
          appointment: a,
          date: d,
          ga: g,
          due,
          certainty: "Confirmată",
          weight: String(w),
          fetal: String(f),
          bp: "115/75",
          notes: "Consultație fictivă de urmărire.",
          plan: "Reevaluare la următoarea vizită.",
        });
      }
    }
    if (i < 7)
      put("appointments", randomUUID(), {
        patient,
        pregnancy,
        date: shift(date, i < 4 ? 0 : i - 3),
        time: ["09:00", "10:30", "11:15", "14:00", "09:30", "11:00", "12:00"][
          i
        ],
        type: ["Control", "Ecografie", "Analiză"][i % 3],
        status: "Programată",
      });
  }
  await batch.commit();
}
console.log("Cabinetul fictiv este pregătit.");
