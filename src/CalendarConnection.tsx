import { t } from "./i18n";
import { useEffect, useRef, useState } from "react";
import { initializeApp } from "firebase/app";
import { browserPopupRedirectResolver, GoogleAuthProvider, initializeAuth, inMemoryPersistence, signInWithPopup, signOut } from "firebase/auth";
import { auth } from "./store";
import { dating, defaultCalendarColor, type Data, type Row } from "./model";
import { CalendarSession, calendarMarker } from "./googleCalendar";

let calendarAuth: ReturnType<typeof initializeAuth>;
async function authorize() {
  // A separate in-memory session lets a password user choose a calendar account.
  calendarAuth ??= initializeAuth(initializeApp(auth.app.options, "calendar"), {
    persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver,
  });
  const provider = new GoogleAuthProvider();
  provider.addScope("https://www.googleapis.com/auth/calendar.app.created");
  provider.addScope("https://www.googleapis.com/auth/calendar.calendarlist");
  provider.setCustomParameters({ prompt: "select_account consent" });
  const result = await signInWithPopup(calendarAuth, provider);
  const token = GoogleAuthProvider.credentialFromResult(result)?.accessToken;
  await signOut(calendarAuth);
  if (!token) throw Error("Permisiunea Google Calendar lipsește.");
  return new CalendarSession(token);
}

export function CalendarConnection({ uid, data, selected }: { uid: string; data: Data; selected?: Row }) {
  const [session, setSession] = useState<CalendarSession>();
  const [alias, setAlias] = useState("");
  const [marker, setMarker] = useState("");
  const [revision, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, report] = useState("");
  const done = useRef(new Map<string, string>());
  const queue = useRef(Promise.resolve());
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  useEffect(() => () => session?.controller.abort(), [session]);
  useEffect(() => {
    let current = true;
    setMarker("");
    if (selected) calendarMarker(uid, selected.id).then(key => {
      if (!current) return;
      setMarker(key);
      setAlias(session?.calendars.get(key)?.summary || "Sarcină " + key.slice(-6).toUpperCase());
    });
    return () => { current = false; };
  }, [selected?.id, uid, session]);

  function enqueue(task: () => Promise<void>) {
    queue.current = queue.current.then(task).catch(error => {
      if (live.current && error.name !== "AbortError") report(error.message || "Sincronizarea a eșuat.");
    });
    return queue.current;
  }
  async function synchronize(client: CalendarSession, g: Row, key: string, title: string) {
    const patient = data.patients.find(p => p.id === g.patient);
    if (!patient) return;
    const color = patient.calendarColor || defaultCalendarColor;
    const signature = JSON.stringify([dating(g), g.end, color, title]);
    if (done.current.get(key) === signature) return;
    await client.sync(key, g, title, color);
    done.current.set(key, signature);
    if (live.current) report("Calendar actualizat în Google.");
  }
  useEffect(() => {
    if (!session) return;
    let current = true;
    enqueue(async () => {
      for (const g of data.pregnancies) {
        const key = await calendarMarker(uid, g.id);
        const linked = session.calendars.get(key);
        if (!current) return;
        if (linked) await synchronize(session, g, key, linked.summary);
      }
    });
    return () => { current = false; };
  }, [data, uid, session, revision]);

  if (!selected) return null;
  async function connect() {
    setBusy(true);
    report("");
    try {
      const client = await authorize();
      await client.discover();
      if (!live.current) { client.controller.abort(); return; }
      done.current.clear();
      setSession(client);
      report("Google Calendar conectat.");
    } catch (error) {
      report(error instanceof Error ? error.message : "Conectarea la Google a eșuat.");
    } finally { if (live.current) setBusy(false); }
  }
  return <section className="panel details calendarConnection">
    <h2>{t("Google Calendar")}</h2>
    <p>{t("Trimite aliasul, culoarea și reperele săptămânale într-un calendar separat pentru această sarcină.")}</p>
    <button className="secondary" disabled={busy} onClick={connect}>{t(session ? "Reconectează Google Calendar" : "Conectează Google Calendar")}</button>
    {session && <form onSubmit={async e => {
      e.preventDefault();
      if (!marker || !alias.trim() || !selected) return;
      setBusy(true);
      report("Se sincronizează…");
      await enqueue(async () => {
        done.current.delete(marker);
        await synchronize(session, selected, marker, alias.trim());
        refresh(n => n + 1);
      });
      setBusy(false);
    }}>
      <label>{t("Denumirea calendarului (alias)")}<input required maxLength={100} value={alias} onChange={e => setAlias(e.target.value)} /></label>
      <button className="primary" disabled={busy || !marker || !dating(selected) || !alias.trim()}>{t("Sincronizează această sarcină")}</button>
      {!dating(selected) && <small>{t("Completează mai întâi datarea sarcinii.")}</small>}
    </form>}
    <p role="status">{t(message)}</p>
  </section>;
}
