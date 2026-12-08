import { useState } from "react";
import { save } from "./store";
import { fmt, full, type Data, type Row } from "./model";
import type { FormSpec } from "./forms";
import { t } from "./i18n";
export function RecoveryBin({ data, show }: { data: Data; show: (form: FormSpec) => void }) {
  const [expanded, expand] = useState(false);
  const rows = data.pregnancies.filter(g => g.deleted);
  function restore(g: Row) {
    show({
      title: "Recuperează sarcina", fields: [], reason: true,
      submit: async (_, reason) => {
        await save([{ k: "pregnancies", old: g, value: { ...g, deleted: false, deletedAt: "" } }], reason);
      },
    });
  }
  return <section className="panel details careTools">
    <button className="link" aria-expanded={expanded} onClick={() => expand(!expanded)}>{t("Coș de recuperare")} ({rows.length})</button>
    {expanded && rows.map(g => {
      const p = data.patients.find(p => p.id === g.patient);
      return <div className="entry" key={g.id}>
        <b>{p ? full(p) : g.patient}</b><p>{t(g.status)} · {fmt(g.due || g.lmp)} · {fmt(g.deletedAt)}</p>
        <button className="secondary" onClick={() => restore(g)}>{t("Recuperează sarcina")}</button>
      </div>;
    })}
  </section>;
}
