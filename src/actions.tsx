import { t } from "./i18n";
import { defaultCalendarColor, validatePregnancy, bloodPressure } from "./model";
import {
  today,
  dating,
  ga,
  certainty,
  age,
  fmt,
  shift,
  full,
  type Data,
  type Row,
} from "./model";
import { id, save, type Change } from "./store";
import {
  background,
  clinicalProfile,
  morphologyFields,
  demographics,
  datingFields,
  obstFields,
  drugFields,
  visitFields,
  choices,
  type FormSpec,
  type Field,
} from "./forms";
export function actions(
  data: Data,
  show: (s: FormSpec) => void,
  open: (p: string, g?: string) => void,
  saveChanges: typeof save = save,
) {
  const write = (k: Change["k"], v: Row, old?: Row): Change => ({
    k,
    old,
    value: { ...old, ...v, id: old?.id ?? v.id ?? id() },
  });
  function clean(v: Row) {
    const { auditReason, ...fields } = v;
    return fields as Row;
  }
  const patientForm = (p?: Row) =>
    show({
      title: p ? "Editează pacienta" : "Adaugă pacientă",
      fields: demographics,
      initial: { calendarColor: defaultCalendarColor, ...(p ?? { draft: "Da" }) },
      reason: !!p,
      submit: async (v, r) => {
        if (!v.first.trim() || !v.last.trim())
          throw Error("Completează numele și prenumele.");
        const c = write(
          "patients",
          {
            allergy: "Neverificat",
            ...p,
            ...clean(v),
            updated: today(),
          } as Row,
          p,
        );
        await saveChanges([c], r);
        open(c.value.id);
      },
    });
  function preg(p: Row, g?: Row) {
    show({
      title: g ? "Editează datarea" : "Adaugă sarcină",
      fields: datingFields,
      initial: g,
      reason: !!g,
      render: (v) => (
        <div className="formNote">
          {v.lmp && (
            <p>{t("Estimare preliminară din DUM · ")}{fmt(shift(v.lmp, 280))}</p>
          )}
          {g &&
            data.appointments
              .filter(
                (a) =>
                  a.pregnancy === g.id &&
                  a.date >= today() &&
                  a.status === "Programată",
              )
              .map((a) => (
                <p key={a.id}>
                  {fmt(a.date)}{t(" · ")}{a.time}{t(" · VG ")}{ga(dating(v), a.date)}{t(" (")}{t(certainty(v))}{t(")")}</p>
              ))}
        </div>
      ),
      submit: async (v, r) => {
        if (
          v.due &&
          (!v.doctor.trim() || !v.confirmed || !v.source.trim() || !v.method)
        )
          throw Error(
            "Pentru confirmarea DPN completează metoda, sursa, medicul și data confirmării.",
          );
        validatePregnancy({ ...g, ...clean(v), status: g?.status ?? "Activă" } as Row);
        const revisions = [...(g?.revisions ?? [])];
        if (g && g.due !== v.due)
          revisions.push({
            old: g.due || "",
            next: v.due || "",
            reason: r,
            date: today(),
          });
        const c = write(
          "pregnancies",
          {
            ...clean(v),
            revisions,
            patient: p.id,
            status: g?.status ?? "Activă",
          } as Row,
          g,
        );
        await saveChanges([c], r);
        open(p.id, c.value.id);
      },
    });
  }
  function detail(
    p: Row,
    kind: "allergies" | "medication" | "obstetric",
    old?: Row,
  ) {
    const fields: Field[] =
      kind === "allergies"
        ? [
            ["name", "Substanță", "text!"],
            ["reaction", "Reacție"],
            choices(
              "severity",
              "Severitate",
              "Nedocumentată",
              "Ușoară",
              "Moderată",
              "Severă",
            ),
            ["checked", "Ultima verificare", "date"],
          ]
        : kind === "medication"
          ? drugFields
          : obstFields;
    show({
      title:
        (old ? "Editează" : "Adaugă") +
        " " +
        {
          allergies: "alergie",
          medication: "medicație",
          obstetric: "antecedent obstetrical",
        }[kind],
      fields,
      initial: old,
      reason: !!old,
      submit: async (v, r) => {
        if (v.start && v.stop && v.stop < v.start)
          throw Error("Data opririi precedă data începerii.");
        const edits = [write(kind, { ...clean(v), patient: p.id } as Row, old)];
        if (kind === "allergies")
          edits.push(
            write(
              "patients",
              { ...p, allergy: "Alergii documentate", checked: v.checked },
              p,
            ),
          );
        await saveChanges(edits, r);
      },
    });
  }
  function profile(p: Row, which: string) {
    const fields: Field[] =
      which === "Profil clinic"
        ? clinicalProfile
        : which === "Antecedente"
        ? background
        : which === "Revizuire medicație"
          ? [["reviewed", "Ultima revizuire", "date!"]]
          : [
              choices(
                "allergy",
                "Starea alergiilor",
                "Neverificat",
                "Fără alergii cunoscute",
                "Alergii documentate",
              ),
              ["checked", "Data verificării", "date"],
            ];
    show({
      title: which,
      fields,
      initial: p,
      reason: true,
      submit: async (v, r) => {
        if (
          which === "Verificare alergii" &&
          v.allergy === "Alergii documentate" &&
          !data.allergies.some((a) => a.patient === p.id)
        )
          throw Error("Adaugă mai întâi substanța documentată.");
        if (which === "Profil clinic") {
          if (v.ogttDate > today()) throw Error("Data testului nu poate fi în viitor.");
          const glucose = [v.ogttFasting, v.ogttOneHour, v.ogttTwoHours].filter(value => value !== "");
          if (glucose.some(value => !Number.isFinite(Number(value)) || Number(value) <= 0))
            throw Error("Valorile glicemiei trebuie să fie numere pozitive.");
          if (glucose.length && !v.ogttUnit) throw Error("Selectează unitatea valorilor glicemiei.");
        }
        await saveChanges([write("patients", clean(v), p)], r);
      },
    });
  }
  function morphology(v: Row) {
    show({
      title: "Completează morfologia fetală",
      fields: morphologyFields,
      initial: v,
      reason: true,
      submit: async (value, reason) => {
        if (value.morphologyDate > today()) throw Error("Data morfologiei nu poate fi în viitor.");
        await saveChanges([write("visits", { ...v, morphology: value.morphology, morphologyDate: value.morphologyDate }, v)], reason);
      },
    });
  }
  function closePreg(p: Row, g: Row) {
    show({
      title: "Încheie sarcina",
      fields: [
        ["end", "Data reală a încheierii", "date!"],
        ...obstFields.filter((f) => f[0] !== "year"),
      ],
      reason: true,
      submit: async (v, r) => {
        if (!v.result) throw Error("Selectează rezultatul sarcinii.");
        if (!v.end) throw Error("Completează data reală a încheierii.");
        validatePregnancy({ ...g, ...clean(v), status: "Încheiată" } as Row);
        await saveChanges(
          [
            write(
              "pregnancies",
              { ...g, ...clean(v), status: "Încheiată", patient: p.id },
              g,
            ),
          ],
          r,
        );
      },
    });
  }
  function deletePreg(p: Row, g: Row) {
    show({
      title: "Șterge sarcina",
      fields: [["confirmation", "Scrie STERGE pentru confirmare", "text!"]],
      reason: true,
      render: () => <p className="formNote">{t("Sarcina, consultațiile și programările ei vor fi ascunse din aplicație. Documentele și jurnalul se păstrează pentru recuperare.")}</p>,
      submit: async (v, reason) => {
        if (v.confirmation.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase() !== "STERGE") throw Error("Scrie STERGE pentru confirmare.");
        await saveChanges([write("pregnancies", { ...g, deleted: true, deletedAt: today() }, g)], reason);
        open(p.id);
      },
    });
  }
  function appointment(g?: Row, a?: Row) {
    const options = data.pregnancies.filter(
      (x) => x.status === "Activă" || x.id === a?.pregnancy,
    );
    const label = (x: Row) =>
      full(data.patients.find((p) => p.id === x.patient)!) +
      " · " +
      fmt(dating(x)) +
      " · " +
      x.id.slice(0, 6);
    const closed = g?.status === "Încheiată";
    const fields: Field[] = closed
      ? [choices("status", "Stare", "Anulată")]
      : [
          ...(!g && !a
            ? [
                choices(
                  "selected",
                  "Pacientă și sarcină",
                  ...options.map(label),
                ),
              ]
            : []),
          ["date", "Data vizitei", "date!"],
          ["time", "Ora (București)", "time!"],
          choices("type", "Tipul vizitei", "Control", "Ecografie", "Analiză"),
          choices("status", "Stare", "Programată", "De reprogramat", "Anulată"),
        ];
    show({
      title: a ? "Modifică programarea" : "Adaugă programare",
      fields,
      initial: a
        ? { ...a, status: closed ? "Anulată" : a.status }
        : { date: today() },
      reason: !!a,
      submit: async (v, r) => {
        const pregnancy =
          g ??
          (a
            ? options.find((x) => x.id === a.pregnancy)
            : options.find((x) => label(x) === v.selected));
        if (!pregnancy) throw Error("Adaugă mai întâi o sarcină activă.");
        const { selected, ...values } = clean(v);
        await saveChanges(
          [
            write(
              "appointments",
              {
                ...values,
                pregnancy: pregnancy.id,
                patient: pregnancy.patient,
              } as Row,
              a,
            ),
          ],
          r,
          [{ k: "pregnancies", row: pregnancy }],
        );
      },
    });
  }
  function consult(g: Row, p: Row, a?: Row) {
    const fields: Field[] = [
      ["date", "Data consultației", "date!"],
      ...visitFields.filter((f) => f[0] !== "fetal" || !g.fetuses || g.fetuses === "1"),
    ];
    show({
      title: "Înregistrează consultația",
      consultation: true,
      fields,
      initial: { date: a?.date ?? today() },
      render: (v) => (
        <div className="formNote">{t("Vârsta pacientei · ")}{age(p.birth, v.date)}{t(" ani　 VG ·")}{" "}
          {ga(dating(g), v.date)}{t(" (")}{t(certainty(g))}{t(")")}</div>
      ),
      submit: async (v, r) => {
        if (v.date > today() || (a && v.date !== a.date))
          throw Error(
            "Consultația trebuie să aibă loc până astăzi, la data programată. Pentru mutare, modifică programarea.",
          );
        if (
          (v.next && !v.nextTime) ||
          (!v.next && v.nextTime) ||
          (v.next && v.next < v.date)
        )
          throw Error("Verifică data și ora vizitei următoare.");
        for (const key of ["hc", "ac", "fl"]) {
          if (v[key] && (!Number.isFinite(Number(v[key])) || Number(v[key]) <= 0))
            throw Error("Măsurătorile biometrice trebuie să fie pozitive, în milimetri.");
        }
        if (v.fetal && (!Number.isFinite(Number(v.fetal)) || Number(v.fetal) <= 0))
          throw Error("Greutatea fetală estimată trebuie să fie un număr pozitiv, în grame.");
        if (v.bp && !bloodPressure(v.bp)) throw Error("Introdu tensiunea în format sistolică/diastolică, de exemplu 120/80.");
        if (v.morphologyDate > today()) throw Error("Data morfologiei nu poate fi în viitor.");
        const snapshot = {
          date: v.date,
          pregnancy: g.id,
          patient: p.id,
          due: dating(g),
          ga: ga(dating(g), v.date),
          certainty: certainty(g),
        };
        const edits = [
          write("visits", {
            ...clean(v),
            ...snapshot,
            appointment: a?.id ?? "",
          } as Row),
        ];
        if (a)
          edits.push(
            write(
              "appointments",
              { ...a, ...snapshot, status: "Efectuată" },
              a,
            ),
          );
        if (v.next)
          edits.push(
            write("appointments", {
              id: id(),
              date: v.next,
              time: v.nextTime,
              type: "Control",
              status: "Programată",
              pregnancy: g.id,
              patient: p.id,
            }),
          );
        await saveChanges(edits, r, [
          { k: "pregnancies", row: g },
          { k: "patients", row: p },
        ]);
      },
    });
  }
  return {
    patientForm,
    preg,
    detail,
    profile,
    closePreg,
    morphology,
    deletePreg,
    appointment,
    consult,
  };
}
export type Actions = ReturnType<typeof actions>;
