import { chromium } from "playwright-core";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import assert from "node:assert/strict";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8180";
initializeApp({ projectId: "demo-carnet" });
const clinic = getFirestore().doc("clinics/user-medic-demo"),
  tag = "Test" + randomUUID().slice(0, 8),
  temp = await mkdtemp(join(tmpdir(), "carnet-"));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({
  viewport: { width: 1280, height: 840 },
  timezoneId: "Europe/Bucharest",
});
page.setDefaultTimeout(10000);
const button = (name, root = page) =>
  root.getByRole("button", { name, exact: true });
const click = async (n) => button(n).first().click();
const dialog = page.locator("dialog");
const fill = (key, val) => dialog.getByLabel(key, { exact: true }).fill(val);
const pick = (key, val) =>
  dialog.getByLabel(key, { exact: true }).selectOption(val);
const submit = async () => {
  await button("Salvează", dialog).click();
  await dialog.waitFor({ state: "hidden" });
};
const expectText = (t) => page.getByText(t, { exact: false }).first().waitFor();
const dateshift = (iso, n) =>
  new Date(Date.parse(iso + "T00:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
const now = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Bucharest",
}).format(new Date());
const due = dateshift(now, 109),
  future = dateshift(now, 7);
try {
  const denied = await page.request.post(
    "http://127.0.0.1:3000/identitytoolkit.googleapis.com/v1/accounts:signUp",
    { data: {} },
  );
  assert.equal(denied.status(), 403);
  await page.goto("http://127.0.0.1:3000");
  await page.getByPlaceholder("Introdu parola").fill("Cabinet-Demo-2026");
  await click("Intră în cabinet");
  await expectText("Agenda de astăzi");
  await click("Adaugă pacientă");
  await fill("Nume *", tag);
  await fill("Prenume *", "Pacienta");
  await fill("Data nașterii *", "1990-05-01");
  await submit();
  await expectText("Neverificat");
  await click("Fișa pacientei");
  await page.locator("header").filter({ has: page.getByRole("heading", { name: "Profil clinic", exact: true }) }).getByRole("button").click();
  await pick("Grupă documentată", "AB");
  await pick("Rh documentat", "Pozitiv");
  await fill("Trombofilie asociată", "Trombofilie fictivă");
  await fill("Data testului de toleranță la glucoză", now);
  await pick("Unitate glucoză", "mg/dL");
  await fill("Glicemie à jeun", "80");
  await fill("Glicemie la 1 oră", "120");
  await fill("Glicemie la 2 ore", "100");
  await fill("Motivul modificării *", "Profil clinic fictiv");
  await submit();
  await expectText("Trombofilie fictivă");
  await page.getByRole("button", { name: /Neverificat · verificat/ }).click();
  await pick("Starea alergiilor", "Fără alergii cunoscute");
  await fill("Motivul modificării *", "Anamneză fictivă");
  await submit();
  await expectText("Fără alergii cunoscute");
  await click("Alergie");
  await fill("Substanță *", "Substanță fictivă");
  await fill("Reacție", "Reacție fictivă");
  await submit();
  await click("Medicație");
  await fill("Denumire *", "Supliment fictiv");
  await fill("Doză", "1");
  await submit();
  await page
    .locator("header")
    .filter({
      has: page.getByRole("heading", { name: "Antecedente", exact: true }),
    })
    .getByRole("button")
    .click();
  await pick("Istoric obstetrical complet", "Da");
  await fill("Motivul modificării *", "Istoric verificat");
  await submit();
  for (const [year, result] of [
    ["2020", "Naștere"],
    ["2022", "Pierdere de sarcină"],
  ]) {
    await click("Antecedent");
    await fill("An", year);
    await pick("Rezultat", result);
    if (result === "Naștere") {
      await pick("Modul nașterii", "Cezariană");
      await fill("Număr de copii", "2");
    }
    await submit();
  }
  await click("Sarcină");
  await click("Adaugă sarcină");
  await fill("DPN confirmată clinic", due);
  await fill("Număr de feți", "1");
  await pick("Metoda de datare", "Ecografie de datare");
  await fill("Sursa datării", "Raport fictiv");
  await fill("Medic care confirmă", "Medic fictiv");
  await fill("Data confirmării", now);
  await submit();
  await expectText(
    "Sarcina nr. 3 · 1 naștere anterioară prin cezariană · 1 pierdere de sarcină",
  );
  await click("Consultații");
  await click("Consultație");
  // A second authenticated session changes the patient while the consultation is open.
  const second = await browser.newPage();
  await second.goto("http://127.0.0.1:3000");
  await second.getByPlaceholder("Introdu parola").fill("Cabinet-Demo-2026");
  await button("Intră în cabinet", second).click();
  await button("Paciente", second).click();
  await second.getByLabel("Caută după nume").fill(tag);
  await second.locator(".person").click();
  await button("Fișa pacientei", second).click();
  await second
    .locator("header")
    .filter({ has: second.getByRole("heading", { name: "Date personale" }) })
    .getByRole("button")
    .click();
  await second
    .locator("dialog")
    .getByLabel("Telefon", { exact: true })
    .fill("0700000000");
  await second
    .locator("dialog")
    .getByLabel("Motivul modificării *")
    .fill("Actualizare fictivă simultană");
  await button("Salvează", second.locator("dialog")).click();
  await second.locator("dialog").waitFor({ state: "hidden" });
  await second.close();
  await button("Salvează", dialog).click();
  await dialog
    .getByText("Fișa s-a modificat. Redeschide formularul.")
    .waitFor();
  await button("Renunță", dialog).click();
  await click("Consultație");
  await fill("Planul medicului", "Plan fictiv verificat");
  await fill("Tensiune arterială (mmHg, ex. 120/80)", "120/80");
  await fill("Greutate maternă (kg)", "64");
  await fill("Greutate fetală estimată (g)", "610");
  await fill("Data următoarei vizite", future);
  await fill("Ora următoarei vizite", "09:45");
  await submit();
  await expectText("25+3");
  await click("Sarcină");
  await click("Editează datarea");
  await fill("DPN confirmată clinic", dateshift(due, 7));
  await fill("Motivul modificării *", "Corecție fictivă documentată");
  await dialog.getByText(/09:45 · VG 24\+3/).waitFor();
  await submit();
  await click("Consultații");
  await expectText("VG recalculată 23+3");
  await expectText("VG 24+3 (Confirmată)");
  await click("Completează morfologia fetală");
  await fill("Data morfologiei fetale", now);
  await fill("Morfologie fetală (rezultat și sursă)", "Morfologie fictivă documentată");
  await fill("Motivul modificării *", "Rezultat primit ulterior");
  await submit();
  await expectText("Morfologie fictivă documentată");
  await page.getByRole("img", { name: "Evoluția tensiunii arteriale (mmHg)" }).waitFor();
  await click("Sarcină");
  await click("Încheie sarcina");
  await fill("Data reală a încheierii *", now);
  await pick("Rezultat", "Pierdere de sarcină");
  await fill("Motivul modificării *", "Încheiere fictivă");
  await submit();
  const revision = await clinic
    .collection("audit")
    .where("reason", "==", "Corecție fictivă documentată")
    .get();
  assert.ok(
    revision.docs.some(
      (d) =>
        d.data().before.due === due &&
        d.data().after.due === dateshift(due, 7) &&
        d.data().actor === "medic-demo" &&
        d.data().at,
    ),
  );
  await click("Rezumat PDF");
  await expectText("Plan fictiv verificat");
  const download = page.waitForEvent("download");
  await click("Descarcă PDF");
  const file = join(temp, "test.pdf");
  await (await download).saveAs(file);
  assert.equal((await readFile(file)).subarray(0, 4).toString(), "%PDF");
  const extracted = execFileSync("pdftotext", [file, "-"], {
    encoding: "utf8",
  });
  for (const t of [
    "Plan fictiv verificat",
    "Pierdere de sarcină",
    "Substanță fictivă",
    "VG recalculată",
  ])
    assert.ok(extracted.includes(t));
  await click("Înapoi la fișă");
  await click("Adaugă sarcină");
  await submit();
  await expectText("Datare necunoscută");
  assert.equal(
    await page.getByLabel("Selectează sarcina").locator("option").count(),
    2,
  );
  await click("Șterge sarcina");
  await fill("Scrie STERGE pentru confirmare *", "sterge");
  await fill("Motivul modificării *", "Test ștergere sarcină");
  await submit();
  const testPatient = (await clinic.collection("patients").where("last", "==", tag).get()).docs[0];
  const deleted = await clinic.collection("pregnancies").where("patient", "==", testPatient.id).get();
  assert.ok(deleted.docs.some(d => d.get("deleted") === true));
  await click("Calendar");
  await click("Lună");
  await click("Săptămână");
  await click("Paciente");
  await page.getByLabel("Caută după nume").fill(tag);
  await expectText("Pacienta " + tag);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Meniu");
  await click("Deconectare");
  await expectText("Autentificare");
  console.log(
    "Fluxul prin interfață, istoricul, redatarea, calendarul, PDF-ul și lățimea mobilă au trecut.",
  );
} finally {
  await browser.close();
  await rm(temp, { recursive: true, force: true });
  const patients = await clinic
    .collection("patients")
    .where("last", "==", tag)
    .get();
  for (const patient of patients.docs) {
    const refs = [patient.ref];
    for (const key of [
      "obstetric",
      "allergies",
      "medication",
      "visits",
      "appointments",
      "pregnancies",
      "checklist",
      "documents",
    ]) {
      const snap = await clinic
        .collection(key)
        .where("patient", "==", patient.id)
        .get();
      refs.push(...snap.docs.map((d) => d.ref));
    }
    const batch = getFirestore().batch();
    for (const ref of refs) {
      const audits = await clinic
        .collection("audit")
        .where("target", "==", ref.id)
        .get();
      audits.forEach((d) => batch.delete(d.ref));
      batch.delete(ref);
    }
    await batch.commit();
  }
}
