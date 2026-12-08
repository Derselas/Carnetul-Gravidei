import test from "node:test";
import assert from "node:assert/strict";
import {
  ga,
  shift,
  dating,
  certainty,
  visitGA,
  age,
  historySummary,
} from "../src/model.ts";
test("DPN, depășirea termenului, an bisect și ora de vară/iarnă", () => {
  for (const [d, expected] of [
    ["2026-12-05", "24+3"],
    ["2027-03-24", "40+0"],
    ["2027-03-25", "40+1"],
  ])
    assert.equal(ga("2027-03-24", d), expected);
  for (const d of ["2024-02-29", "2026-03-29", "2026-10-25"])
    assert.equal(ga(shift(d, 280), shift(d, 1)), "0+1");
  assert.equal(age("1990-12-06", "2026-12-05"), 35);
  assert.equal(ga("", "2026-12-05"), "—");
  assert.equal(certainty(undefined), "Datare necunoscută");
  assert.equal(certainty({ id: "a", lmp: "2026-06-17" }), "Provizorie");
  assert.equal(dating({ id: "a", lmp: "2026-06-17" }), "2027-03-24");
});
test("istoric și număr de nașteri independente de numărul copiilor", () => {
  assert.equal(
    historySummary(
      [
        { id: "1", result: "Naștere", mode: "Cezariană", children: "2" },
        { id: "2", result: "Pierdere de sarcină" },
      ],
      true,
      true,
    ),
    "Sarcina nr. 3 · 1 naștere anterioară prin cezariană · 1 pierdere de sarcină",
  );
  assert.match(historySummary([], false, true), /Istoric incomplet/);
});
test("consultația efectuată păstrează VG, programarea se recalculează", () => {
  const a = { id: "a", date: "2026-12-05", status: "Programată" },
    g = { id: "p", due: "2027-03-24" };
  assert.equal(visitGA(a, g), "24+3");
  g.due = "2027-03-31";
  assert.equal(visitGA(a, g), "23+3");
  assert.equal(a.date, "2026-12-05");
  assert.equal(visitGA({ ...a, status: "Efectuată", ga: "24+3" }, g), "24+3");
});

test("Perioada în calendar urmărește datarea și încheierea reală", async () => {
  const { pregnancyPeriod } = await import("../src/model.ts");
  const g = { id: "g", lmp: "2026-01-01", status: "Activă" };
  assert.deepEqual(pregnancyPeriod(g, "2026-03-01"), { start: g.lmp, end: "2026-10-08" });
  assert.equal(pregnancyPeriod(g, "2026-10-10")?.end, "2026-10-10");
  assert.deepEqual(pregnancyPeriod({ ...g, due: "2026-10-09", end: "2026-09-20", status: "Încheiată" }, "2026-10-10"), { start: "2026-01-02", end: "2026-09-20" });
  assert.equal(pregnancyPeriod({ id: "g" }, "2026-03-01"), undefined);
});

test("Validarea datării respinge intervalele imposibile și păstrează sarcina încheiată", async () => {
  const { validatePregnancy, shift } = await import("../src/model.ts");
  const current = "2026-12-08";
  const lmp = shift(current, -300);
  assert.doesNotThrow(() => validatePregnancy({ id: "g", lmp }, current));
  assert.throws(() => validatePregnancy({ id: "g", lmp: shift(current, -301) }, current), /42/);
  assert.throws(() => validatePregnancy({ id: "g", lmp: "2026-02-30" }, current), /calendaristice/);
  assert.throws(() => validatePregnancy({ id: "g", lmp: "2027-01-01" }, current), /viitor/);
  assert.throws(() => validatePregnancy({ id: "g", due: "2028-01-01" }, current), /DPN/);
  assert.doesNotThrow(() => validatePregnancy({ id: "g", lmp: "2025-01-01", end: "2025-09-01", status: "Încheiată" }, current));
  assert.throws(() => validatePregnancy({ id: "g", lmp: "2025-01-01", end: "2025-12-01" }, current), /42/);
});

test("Tensiunea arterială separă valorile și tolerează formatul anterior", async () => {
  const { bloodPressure } = await import("../src/model.ts");
  assert.deepEqual(bloodPressure("120/80"), { systolic: 120, diastolic: 80 });
  assert.deepEqual(bloodPressure(" 130 / 85 "), { systolic: 130, diastolic: 85 });
  for (const value of ["", "120", "80/120", "abc", "0/0"]) assert.equal(bloodPressure(value), undefined);
});
