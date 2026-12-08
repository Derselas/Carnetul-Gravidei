import { BackupTools } from "./BackupTools";
import { CareTools } from "./CareTools";
import { SharePatient, SharedInbox } from "./Sharing";
import { RecoveryBin } from "./RecoveryBin";
import { t, setLanguage, useLanguage } from "./i18n";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { onSnapshot, doc, getDoc, setDoc } from "firebase/firestore";
import {
  Settings,
  Sun,
  Moon,
  LayoutDashboard,
  CalendarDays,
  UsersRound,
  FolderHeart,
  CalendarCheck2,
  ArrowRight,
  Plus,
  ChevronRight,
  Search,
  ShieldCheck,
  LogOut,
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  ClipboardList,
  Stethoscope,
  Menu,
  BookOpen,
  HeartPulse,
  Clock3,
} from "lucide-react";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "./style.css";
import { auth, ready, group, online, db } from "./store";
import {
  age,
  dating,
  ga,
  certainty,
  entities,
  empty,
  full,
  nice,
  today,
  visitGA,
  type Data,
  type Row,
} from "./model";
import { actions } from "./actions";
import { Form, type FormSpec } from "./forms";
import { RecordView, byDate } from "./Record";
import { Calendar } from "./Calendar";
import { Brand, Botanical, Copyright } from "./Brand";
function Login() {
  const [email, setEmail] = useState(online ? "" : "medic@cabinet.test"),
    [password, setPassword] = useState(""),
    [register, setRegister] = useState(false),
    [visible, see] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  return (
    <main className="login">
      <div className="loginArt">
        <Brand />
      </div>
      <section className="loginContent">
        <div className="loginForm">
          <header className="loginHeading">
            <span className="loginIcon" aria-hidden="true"><LockKeyhole /></span>
          <h1>{t(register ? "Creează cont" : "Autentificare")}</h1>
          </header>
          <p>{t(register ? "Creează un cont pentru fișele pacientelor și calendarul tău." : "Intră în cabinetul tău pentru a accesa fișele pacientelor și calendarul consultațiilor.")}</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              wait(true);
              fail("");
              try {
                await ready;
                if (register) await createUserWithEmailAndPassword(auth, email.trim(), password);
                else await signInWithEmailAndPassword(auth, email.trim(), password);
              } catch (err) {
                if (register) {
                  const code = (err as { code?: string }).code;
                  fail(code === "auth/email-already-in-use" ? "Există deja un cont cu această adresă. Autentifică-te." :
                    code === "auth/weak-password" || code === "auth/password-does-not-meet-requirements" ? "Alege o parolă mai puternică." : "Crearea contului a eșuat. Verifică datele și conexiunea.");
                } else fail(
                  online ? "Autentificarea a eșuat. Verifică adresa de e-mail și parola." : "Autentificarea a eșuat. Verifică datele de acces și emulatoarele locale.",
                );
              } finally {
                wait(false);
              }
            }}
          >
            <label>{t("Adresă de e-mail")}<div className="inputIcon">
                <Mail />
                <input
                  autoComplete="username"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </label>
            <label>{t("Parolă")}<div className="inputIcon">
                <LockKeyhole />
                <input
                  autoComplete={register ? "new-password" : "current-password"}
                  minLength={register ? 6 : undefined}
                  type={visible ? "text" : "password"}
                  placeholder={t("Introdu parola")}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={t("Afișează sau ascunde parola")}
                  onClick={() => see(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {error && (
              <p className="error" role="alert">
                {t(error)}
              </p>
            )}
            <button disabled={busy} className="primary loginSubmit">
              {t(busy ? "Se verifică…" : register ? "Creează cont" : "Intră în cabinet")}
              <ArrowRight size={17} />
            </button>
          </form>
          {online && <div className="loginAlternatives">
            <div className="loginDivider">{t("sau")}</div>
            <button type="button" className="secondary googleLogin" disabled={busy} onClick={async () => {
            wait(true);
            fail("");
            try { await ready; await signInWithPopup(auth, new GoogleAuthProvider()); }
            catch (error) {
              const code = error instanceof Error && "code" in error ? String(error.code) : "";
              const guidance: Record<string, string> = {
                "auth/unauthorized-domain": "Adaugă derselas.github.io în Firebase → Authentication → Settings → Authorized domains.",
                "auth/operation-not-allowed": "Activează Google în Firebase → Authentication → Sign-in method.",
                "auth/popup-blocked": "Permite ferestrele pop-up pentru acest site sau deschide aplicația direct în browser.",
                "auth/popup-closed-by-user": "Fereastra Google s-a închis înainte de confirmare. Reîncearcă într-o filă de browser.",
                "auth/network-request-failed": "Verifică accesul browserului la Google și reîncearcă.",
                "auth/account-exists-with-different-credential": "Intră cu metoda folosită la crearea contului.",
              };
              fail([t(guidance[code] || "Autentificarea cu Google a eșuat."), code].filter(Boolean).join(" · "));
            }
            finally { wait(false); }
          }}>{t("Continuă cu Google")}</button>
            <div className="loginSwitch">
              <span>{t(register ? "Ai deja un cont?" : "Nu ai cont?")}</span>
              <button type="button" className="link" disabled={busy} onClick={() => {
            setRegister(!register);
            setPassword("");
            fail("");
          }}>{t(register ? "Autentifică-te" : "Creează cont")}</button>
            </div>
          </div>}
          {!online && <div className="demoHint">
            <ShieldCheck size={19} />
            <span>
              <b>{t("Demo local")}</b>{t("Cont fictiv · Parola de test se găsește în README.")}</span>
          </div>}
        </div>
        <Copyright />
      </section>
    </main>
  );
}
const pages = ["Panou general", "Paciente", "Calendar"];
const navIcons = [LayoutDashboard, UsersRound, CalendarDays];
function avatar(p: Row) {
  const n = p.first.charCodeAt(0) % 4;
  return (
    <span className={"avatar a" + n}>
      {p.first[0]}
      {p.last[0]}
    </span>
  );
}
type Navigation = { uid: string; page: string; pid: string; gid: string };
function navigationFor(uid: string): Navigation {
  const saved = window.history.state?.carnet;
  return saved?.uid === uid && ["Panou general", "Paciente", "Calendar", "Fișă"].includes(saved.page)
    && typeof saved.pid === "string" && typeof saved.gid === "string"
    ? saved : { uid, page: "Panou general", pid: "", gid: "" };
}
function Clinic({ user }: { user: User }) {
  const shiftKey = "carnet-shift-" + user.uid;
  const [night, setNight] = useState(() => {
    try { return localStorage.getItem(shiftKey) === "night"; }
    catch { return false; }
  });
  function chooseShift(value: boolean) {
    setNight(value);
    try { localStorage.setItem(shiftKey, value ? "night" : "day"); }
    catch { /* The theme still works for the current session. */ }
  }
  const [member, setMember] = useState({ name: "", last: "", first: "", role: "", language: "Română" });
  const accountName = [member.last, member.first].filter(Boolean).join(" ") || member.name || user.displayName || user.email || "Utilizator";
  const initials = accountName.replace(/^Dr\.\s+/i, "").split(/\s+/).slice(0, 2)
    .map((word) => word.charAt(0)).join("").toLocaleUpperCase("ro");
  const [completedImports, setCompletedImports] = useState<Set<string>>(new Set());
  useEffect(() => onSnapshot(group("backupImports"), snap => setCompletedImports(new Set(snap.docs.filter(d => d.data().status === "complete").map(d => d.id))), () => setCompletedImports(new Set())), [user.uid]);
  const [rawData, setData] = useState<Data>(empty),
    [loaded, load] = useState(false),
    [careAvailable, setCareAvailable] = useState(true),
    [error, fail] = useState(false),
    [form, show] = useState<FormSpec | null>(null),
    [filter, setFilter] = useState("Toate"),
    [query, search] = useState(""),
    [menu, toggle] = useState(false);
  const [calendarView, setCalendarView] = useState({ date: today(), month: false, selected: today() });
  const [navigation, setNavigation] = useState(() => navigationFor(user.uid));
  const { page, pid, gid } = navigation;
  function navigate(next: Navigation) {
    if (JSON.stringify(next) === JSON.stringify(navigation)) return;
    const routes: Record<string, string> = { "Panou general": "dashboard", Paciente: "patients", Calendar: "calendar", "Fișă": "record" };
    window.history.pushState({ ...window.history.state, carnet: next }, "", "#" + routes[next.page]);
    setNavigation(next);
    show(null);
    toggle(false);
  }
  function setG(id: string) { navigate({ ...navigation, gid: id }); }
  useEffect(() => {
    window.history.replaceState({ ...window.history.state, carnet: navigationFor(user.uid) }, "");
    const restore = () => {
      setNavigation(navigationFor(user.uid));
      show(null);
      toggle(false);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [user.uid]);
  useEffect(() => {
    let alive = true;
    const subs: (() => void)[] = [];
    const seen = new Set<string>();
    getDoc(doc(group("members"), user.uid))
      .then(s => online && !s.exists() ? getDoc(doc(db, "clinics", "cabinet", "members", user.uid)) : s)
      .then((s) => {
        if (!alive) return;
        const profile = s.data() ?? {};
        setLanguage(profile.language || "ro");
        setMember({
          language: profile.language || "Română",
          first: typeof profile.first === "string" ? profile.first : "",
          last: typeof profile.last === "string" ? profile.last : "",
          name: typeof profile.name === "string" ? profile.name.trim() : "",
          role: typeof profile.role === "string" ? profile.role.trim() : "",
        });
        for (const k of entities)
          subs.push(
            onSnapshot(
              group(k),
              (snap) => {
                setData((d) => ({
                  ...d,
                  [k]: snap.docs.map((x) => ({ ...x.data(), id: x.id })),
                }));
                seen.add(k);
                if (seen.size === entities.length) load(true);
              },
              error => {
                if (k === "checklist" && error.code === "permission-denied") {
                  setCareAvailable(false);
                  seen.add(k);
                  if (seen.size === entities.length) load(true);
                } else fail(true);
              },
            ),
          );
      })
      .catch(() => fail(true));
    return () => {
      alive = false;
      subs.forEach((u) => u());
    };
  }, [user]);
  const visibleRawData = Object.fromEntries(entities.map(k => [k, rawData[k].filter(row => !row.importJob || completedImports.has(row.importJob))])) as Data;
  const deletedPregnancies = new Set(visibleRawData.pregnancies.filter(g => g.deleted).map(g => g.id));
  const data: Data = {
    ...visibleRawData,
    pregnancies: visibleRawData.pregnancies.filter(g => !g.deleted),
    visits: visibleRawData.visits.filter(v => !deletedPregnancies.has(v.pregnancy)),
    appointments: visibleRawData.appointments.filter(a => !deletedPregnancies.has(a.pregnancy)),
  };
  function editProfile() {
    show({
      title: "Editează profilul",
      profile: true,
      render: () => <p>{t("UID-ul tău")}: <code>{user.uid}</code></p>,
      fields: [
        ["last", "Nume", "text!"],
        ["first", "Prenume", "text!"],
        ["role", "Funcție", "text!"],
        ["language", "Limba aplicației", "select", ["Română", "English", "Magyar"]],
      ],
      initial: member,
      submit: async (v) => {
        const profile = { last: v.last.trim(), first: v.first.trim(), role: v.role.trim(), language: v.language };
        if (Object.values(profile).some(value => !value || value.length > 120))
          throw Error("Completează fiecare câmp cu cel mult 120 de caractere.");
        await setDoc(doc(group("members"), user.uid), profile);
        setMember({ ...profile, name: "" });
        setLanguage(profile.language);
      },
    });
    toggle(false);
  }
  function nav(v: string) {
    navigate({ ...navigation, page: v });
    toggle(false);
  }
  function open(p: string, g?: string) {
    navigate({ ...navigation, page: "Fișă", pid: p, gid: g || "" });
  }
  const act = actions(data, show, open),
    p = data.patients.find((x) => x.id === pid),
    pregs = data.pregnancies.filter((x) => x.patient === pid),
    g =
      pregs.find((x) => x.id === gid) ||
      pregs.find((x) => x.status === "Activă") ||
      pregs[0];
  const date = today(),
    agenda = data.appointments
      .filter((x) => x.date === date && x.status !== "Anulată")
      .sort(byDate),
    active = data.pregnancies.filter((x) => x.status === "Activă"),
    draft = data.patients.filter(
      (x) =>
        x.draft === "Da" ||
        x.allergy === "Neverificat" ||
        x.historyComplete !== "Da" ||
        data.pregnancies.some((g) => g.patient === x.id && !g.due),
    );
  const sorted = [...data.patients].sort(
    (a, b) =>
      (b.updated || "").localeCompare(a.updated || "") ||
      full(a).localeCompare(full(b), "ro"),
  );
  const recent = sorted.slice(0, 4);
  const matches = sorted
    .filter(
      (x) =>
        full(x)
          .toLocaleLowerCase("ro")
          .includes(query.toLocaleLowerCase("ro")) ||
        (x.last + " " + x.first)
          .toLocaleLowerCase("ro")
          .includes(query.toLocaleLowerCase("ro")),
    )
    .filter(
      (x) =>
        filter === "Toate" ||
        (filter === "Incomplete"
          ? draft.includes(x)
          : data.pregnancies.some(
              (g) =>
                g.patient === x.id &&
                g.status === (filter === "Active" ? "Activă" : "Încheiată"),
            )),
    );
  const section = (title: string, icon: React.ReactNode, fn: () => void) => (
    <header className="sectionHead">
      <h2>
        {icon}
        {t(title)}
      </h2>
      <button className="link" onClick={fn}>{t("Vezi toate ")}<ChevronRight size={15} />
      </button>
    </header>
  );
  return (
    <div className="shell" data-shift={night ? "night" : "day"}>
      <aside className={menu ? "open" : ""}>
        <Brand />
        <div className="navLabel">{t("CABINET")}</div>
        <nav>
          {pages.map((l, i) => {
            const I = navIcons[i];
            return (
              <button
                key={t(l)}
                className={
                  page === l || (page === "Fișă" && i === 1) ? "active" : ""
                }
                onClick={() => nav(l)}
              >
                <I size={19} />
                {t(l)}
              </button>
            );
          })}
        </nav>
        <div className="shiftControl" role="group" aria-label={t("Tema cabinetului")}>
          <button aria-pressed={!night} onClick={() => chooseShift(false)}><Sun size={15} />{t("Day shift")}</button>
          <button aria-pressed={night} onClick={() => chooseShift(true)}><Moon size={15} />{t("Night shift")}</button>
        </div>
        <div className="sideFoot">
          <span className="doctorAvatar">{initials}</span>
          <div>
            <b>{accountName}</b>
            {member.role && <small>{member.role}</small>}
          </div>
          <button className="icon profileGear" aria-label={t("Editează profilul")} title={t("Editează profilul")} disabled={!loaded} onClick={editProfile}>
            <Settings size={18} />
          </button>
          <button
            className="icon"
            aria-label={t("Deconectare")}
            onClick={() => signOut(auth)}
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="workspace">
        <div className="topbar">
          <button
            className="mobile icon"
            aria-label={t("Meniu")}
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
          <span>{t("Cabinet medical ")}<ChevronRight size={14} /> <b>{t(page)}</b>
          </span>
          <small>
            <span className="greenDot" /> {t(online ? "Cabinet online" : "Demo local")}
          </small>
        </div>
        <div className="content">
          {error ? (
            <div className="panel details">{t("Acces refuzat sau conexiune indisponibilă.")}</div>
          ) : !loaded ? (
            <p>{t("Se încarcă fișele…")}</p>
          ) : page === "Calendar" ? <Calendar data={data} act={act} open={open} view={calendarView} onChange={setCalendarView} /> : page === "Fișă" && p ? (
            <RecordView
              key={p.id}
              p={p}
              g={g}
              data={data}
              act={act}
              select={setG}
              back={() => nav("Paciente")}
            />
          ) : page === "Paciente" ? (
            <>
              <div className="pageTitle">
                <div>
                  <div className="eyebrow">{t("REGISTRU MEDICAL")}</div>
                  <h1>{t("Paciente")}</h1>
                  <p>{data.patients.length}{t(" paciente în cabinet")}</p>
                </div>
                <button className="primary" onClick={() => act.patientForm()}>
                  <Plus size={16} />{t("Adaugă pacientă")}</button>
              </div>
              <div className="panel details">
                <div className="toolbar">
                  <div className="inputIcon">
                    <Search />
                    <input
                      placeholder={t("Caută după nume")}
                      aria-label={t("Caută după nume")}
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                  </div>
                  <select
                    aria-label={t("Filtrează fișele")}
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {["Toate", "Active", "Încheiate", "Incomplete"].map((x) => (
                      <option key={x} value={x}>{t(x)}</option>
                    ))}
                  </select>
                </div>
                {matches.map((p) => (
                  <button
                    key={p.id}
                    className="person"
                    onClick={() => open(p.id)}
                  >
                    {avatar(p)}
                    <span>
                      <b>{full(p)}</b>
                      <small>
                        {age(p.birth, date)}{t(" ani ·")}{" "}
                        {t(p.draft === "Da" ? "Ciornă" : "Fișă medicală")}
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
                {!matches.length && (
                  <p>{t("Nicio pacientă pentru această căutare.")}</p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="pageTitle">
                <div>
                  <div className="eyebrow">{t("CABINETUL MEU")}</div>
                  <h1>{t("Panou general")}</h1>
                </div>
                <button className="primary" onClick={() => act.patientForm()}>
                  <Plus size={17} />{t("Adaugă pacientă")}</button>
              </div>
              <div className="welcome">
                <div>
                  <span className="heroDate">
                    <CalendarDays size={14} />
                    {nice(date, {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                  <h2>{t("Bun venit, ")}<em>{accountName}</em>
                  </h2>
                  <p>
                    {agenda.length
                      ? t("Astăzi ai ") +
                        agenda.length +
                        t(" programări în calendarul cabinetului.")
                      : t("Astăzi nu ai programări în calendarul cabinetului.")}
                  </p>
                </div>
                <Botanical />
              </div>
              <div className="stats">
                {[
                  [UsersRound, "Paciente", data.patients.length, "Toate"],
                  [FolderHeart, "Sarcini active", active.length, "Active"],
                  [
                    CalendarCheck2,
                    "Programări astăzi",
                    agenda.length,
                    "calendar",
                  ],
                  [
                    ClipboardList,
                    "Fișe incomplete",
                    draft.length,
                    "Incomplete",
                  ],
                ].map(([I, l, n, f]: any, i) => (
                  <button
                    key={t(l)}
                    onClick={() => {
                      if (f === "calendar") nav("Calendar");
                      else {
                        setFilter(f);
                        nav("Paciente");
                      }
                    }}
                  >
                    <span className={"statIcon tone" + i}>
                      <I size={19} />
                    </span>
                    <strong>{n}</strong>
                    <small>{t(l)}</small>
                  </button>
                ))}
              </div>
              <div className="dashboardGrid">
                <section className="panel">
                  {section("Agenda de astăzi", <CalendarDays />, () =>
                    nav("Calendar"),
                  )}
                  {agenda.map((a) => {
                    const pat = data.patients.find((p) => p.id === a.patient)!,
                      g = data.pregnancies.find((x) => x.id === a.pregnancy);
                    return (
                      <button
                        className="agendaItem"
                        key={a.id}
                        onClick={() => open(a.patient, a.pregnancy)}
                      >
                        <time>{a.time}</time>
                        <i />
                        <span>
                          <b>{full(pat)}</b>
                          <small>
                            {t(a.type)}{t(" · VG ")}{visitGA(a, g)}
                            {certainty(g) !== "Confirmată"
                              ? " · " + t(certainty(g))
                              : ""}
                          </small>
                        </span>
                        <span className="badge">{t(a.status)}</span>
                      </button>
                    );
                  })}
                  {!agenda.length && (
                    <p className="empty">{t("Nicio programare astăzi.")}</p>
                  )}
                  <button
                    className="panelAction"
                    onClick={() => act.appointment()}
                  >
                    <Plus size={15} />{t("Adaugă programare")}</button>
                </section>
                <section className="panel">
                  {section("Paciente recente", <BookOpen />, () =>
                    nav("Paciente"),
                  )}
                  {recent.map((p) => (
                    <button
                      className="person"
                      key={p.id}
                      onClick={() => open(p.id)}
                    >
                      {avatar(p)}
                      <span>
                        <b>{full(p)}</b>
                        <small>{age(p.birth, date)}{t(" ani")}</small>
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  ))}
                </section>
              </div>
            </>
          )}
          {loaded && !error && !careAvailable && <p role="status">{t("Pentru funcțiile noi, publică regulile Firestore actualizate.")}</p>}
          {loaded && !error && careAvailable && page === "Fișă" && p && <>
            <CareTools patient={p} pregnancy={g} data={data} show={show} />
            <SharePatient patient={p} />
          </>}
          {loaded && !error && page === "Fișă" && p && <BackupTools key={p.id} patient={p.id} />}
          {loaded && !error && page === "Paciente" && <>
            <BackupTools />
            <RecoveryBin data={visibleRawData} show={show} />
            <SharedInbox />
          </>}
          <Copyright />
        </div>
      </main>
      {form && <Form spec={form} close={() => show(null)} />}
    </div>
  );
}
function App() {
  useLanguage();
  const [user, set] = useState<User | null | undefined>();
  useEffect(() => {
    let alive = true;
    let unsubscribe = () => {};
    ready.then(() => {
      if (!alive) return;
      unsubscribe = onAuthStateChanged(auth, value => {
        if (!value) window.history.replaceState(null, "", window.location.pathname + window.location.search);
        set(value);
      });
    }).catch(() => { if (alive) set(null); });
    return () => { alive = false; unsubscribe(); };
  }, []);
  return user === undefined ? (
    <p>{t("Se deschide cabinetul…")}</p>
  ) : user ? (
    <Clinic key={user.uid} user={user} />
  ) : (
    <Login />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
