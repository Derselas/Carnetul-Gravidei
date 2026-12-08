import { useState } from "react";
import { t } from "./i18n";
import { parseBackup, type Backup } from "./backupFormat";
import { exportBackup, restoreBackup } from "./backupStore";
import { entities } from "./model";

export function BackupTools({ patient }: { patient?: string }) {
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [error, setError] = useState("");
  const [file, setFile] = useState<{ backup: Backup; raw: string } | null>(null);
  const [profile, setProfile] = useState(false);
  function failed(e: unknown) {
    const code = (e as { code?: string })?.code;
    setError(code === "permission-denied" ? "Pentru backup, publică regulile Firestore actualizate." : e instanceof Error ? e.message : "Operația a eșuat. Reîncearcă.");
  }
  async function download() {
    setBusy(true); setError(""); setMessage("");
    try {
      const backup = await exportBackup(patient);
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url;
      a.download = `cronobebe-backup-${patient ? "pacienta" : "total"}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Backup exportat.");
    } catch (e) { failed(e); } finally { setBusy(false); }
  }
  return <section className="panel details careTools backupTools">
    <h2>{t(patient ? "Backup pacientă" : "Backup total")}</h2>
    <p>{t("Exportă fișele și istoricul în format JSON. Păstrează fișierul într-un loc sigur: conține date medicale.")}</p>
    <div className="backupActions">
      <button className="secondary" disabled={busy} onClick={download}>{t(patient ? "Exportă backup pacientă" : "Exportă backup total")}</button>
      <label className="backupFile">{t(patient ? "Încarcă backup pacientă" : "Încarcă backup total sau individual")}
        <input type="file" accept=".json,application/json" disabled={busy} onChange={async e => {
          const selected = e.target.files?.[0]; e.target.value = "";
          setFile(null); setError(""); setMessage(""); setProfile(false);
          if (!selected) return;
          try {
            if (selected.size > 20 * 1024 * 1024) throw Error("Backupul depășește 20 MB.");
            const raw = await selected.text(), backup = parseBackup(raw);
            if (patient && backup.scope !== "patient") throw Error("Alege un backup individual pentru această pagină.");
            setFile({ raw, backup });
          } catch (err) { failed(err); }
        }} />
      </label>
    </div>
    {file && <div className="backupPreview">
      <h3>{t("Verifică înainte de import")}</h3>
      <p>{t("Paciente")}: {file.backup.data.patients.length} · {t("Sarcini")}: {file.backup.data.pregnancies.length} · {t("Consultații")}: {file.backup.data.visits.length}</p>
      <p>{t("Înregistrări")}: {entities.reduce((n, k) => n + file.backup.data[k].length, 0)} · {t("Șabloane personale")}: {file.backup.templates.length}</p>
      <p>{t("Importul creează copii separate și păstrează datele existente. Partajările importate rămân inactive.")}</p>
      {file.backup.profile && <label><input type="checkbox" checked={profile} disabled={busy} onChange={e => setProfile(e.target.checked)} /> {t("Înlocuiește și profilul meu din acest backup")}</label>}
      <div className="backupActions"><button className="primary" disabled={busy} onClick={async () => {
        setBusy(true); setError(""); setMessage("");
        try {
          await restoreBackup(file.backup, file.raw, profile, (done, total) => setMessage(t("Se importă…") + ` ${done}/${total}`));
          setFile(null); setMessage("Import finalizat. Copiile sunt disponibile în lista de paciente.");
          if (profile) window.location.reload();
        } catch (e) { setMessage("Importul nu este finalizat. Reîncarcă același fișier pentru a continua."); failed(e); }
        finally { setBusy(false); }
      }}>{t(busy ? "Se importă…" : "Importă copii din backup")}</button>
      <button className="secondary" disabled={busy} onClick={() => setFile(null)}>{t("Anulează")}</button></div>
    </div>}
    {message && <p role="status">{t(message)}</p>}
    {error && <p className="error" role="alert">{t(error)}</p>}
  </section>;
}
