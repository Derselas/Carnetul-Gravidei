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
import { CalendarConnection } from "./CalendarConnection";
import { RecordView, byDate } from "./Record";
import { Calendar } from "./Calendar";
import { Brand, Botanical } from "./Brand";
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
        <div className="cover">
          <div className="coverFrame">
            <div className="coverLabel">
              <span>OBSTETRICĂ</span>
              <i>✧</i>
              <span>GINECOLOGIE</span>
            </div>
            <div className="coverTitle">
              Carnetul
              <br />
              <em>gravidei</em>
            </div>
            <div className="ornament">✧</div>
            <Botanical />
            <div className="coverFoot">CABINET MEDICAL PRIVAT</div>
          </div>
        </div>
        <div className="artFoot">
          <span>Medicină maternală</span>
          <i />
          Fișă digitală
        </div>
      </div>
      <section className="loginContent">
        <div className="loginForm">
          <header className="loginHeading">
            <span className="loginIcon" aria-hidden="true"><LockKeyhole /></span>
          <h1>{register ? "Creează cont" : "Autentificare"}</h1>
          </header>
          <p>{register ? "Creează un cont pentru fișele pacientelor și calendarul tău." : "Intră în cabinetul tău pentru a accesa fișele pacientelor și calendarul consultațiilor."}</p>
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
            <label>
              Adresă de e-mail
              <div className="inputIcon">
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
            <label>
              Parolă
              <div className="inputIcon">
                <LockKeyhole />
                <input
                  autoComplete={register ? "new-password" : "current-password"}
                  minLength={register ? 6 : undefined}
                  type={visible ? "text" : "password"}
                  placeholder="Introdu parola"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label="Afișează sau ascunde parola"
                  onClick={() => see(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button disabled={busy} className="primary loginSubmit">
              {busy ? "Se verifică…" : register ? "Creează cont" : "Intră în cabinet"}
              <ArrowRight size={17} />
            </button>
          </form>
          {online && <div className="loginAlternatives">
            <div className="loginDivider">sau</div>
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
              fail([guidance[code] || "Autentificarea cu Google a eșuat.", code].filter(Boolean).join(" · "));
            }
            finally { wait(false); }
          }}>Continuă cu Google</button>
            <div className="loginSwitch">
              <span>{register ? "Ai deja un cont?" : "Nu ai cont?"}</span>
              <button type="button" className="link" disabled={busy} onClick={() => {
            setRegister(!register);
            setPassword("");
            fail("");
          }}>{register ? "Autentifică-te" : "Creează cont"}</button>
            </div>
          </div>}
          {!online && <div className="demoHint">
            <ShieldCheck size={19} />
            <span>
              <b>Demo local</b>Cont fictiv · Parola de test se găsește în
              README.
            </span>
          </div>}
        </div>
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
  const [member, setMember] = useState({ name: "", last: "", first: "", role: "" });
  const accountName = [member.last, member.first].filter(Boolean).join(" ") || member.name || user.displayName || user.email || "Utilizator";
  const initials = accountName.replace(/^Dr\.\s+/i, "").split(/\s+/).slice(0, 2)
    .map((word) => word.charAt(0)).join("").toLocaleUpperCase("ro");
  const [rawData, setData] = useState<Data>(empty),
    [loaded, load] = useState(false),
    [error, fail] = useState(false),
    [page, setPage] = useState("Panou general"),
    [pid, setP] = useState(""),
    [gid, setG] = useState(""),
    [form, show] = useState<FormSpec | null>(null),
    [filter, setFilter] = useState("Toate"),
    [query, search] = useState(""),
    [menu, toggle] = useState(false);
  useEffect(() => {
    let alive = true;
    const subs: (() => void)[] = [];
    const seen = new Set<string>();
    getDoc(doc(group("members"), user.uid))
      .then(s => online && !s.exists() ? getDoc(doc(db, "clinics", "cabinet", "members", user.uid)) : s)
      .then((s) => {
        if (!alive) return;
        const profile = s.data() ?? {};
        setMember({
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
              () => fail(true),
            ),
          );
      })
      .catch(() => fail(true));
    return () => {
      alive = false;
      subs.forEach((u) => u());
    };
  }, [user]);
  const deletedPregnancies = new Set(rawData.pregnancies.filter(g => g.deleted).map(g => g.id));
  const data: Data = {
    ...rawData,
    pregnancies: rawData.pregnancies.filter(g => !g.deleted),
    visits: rawData.visits.filter(v => !deletedPregnancies.has(v.pregnancy)),
    appointments: rawData.appointments.filter(a => !deletedPregnancies.has(a.pregnancy)),
  };
  function editProfile() {
    show({
      title: "Editează profilul",
      profile: true,
      fields: [
        ["last", "Nume", "text!"],
        ["first", "Prenume", "text!"],
        ["role", "Funcție", "text!"],
      ],
      initial: member,
      submit: async (v) => {
        const profile = { last: v.last.trim(), first: v.first.trim(), role: v.role.trim() };
        if (Object.values(profile).some(value => !value || value.length > 120))
          throw Error("Completează fiecare câmp cu cel mult 120 de caractere.");
        await setDoc(doc(group("members"), user.uid), profile);
        setMember({ ...profile, name: "" });
      },
    });
    toggle(false);
  }
  function nav(v: string) {
    setPage(v);
    toggle(false);
  }
  function open(p: string, g?: string) {
    setP(p);
    setG(g || "");
    nav("Fișă");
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
        {title}
      </h2>
      <button className="link" onClick={fn}>
        Vezi toate <ChevronRight size={15} />
      </button>
    </header>
  );
  return (
    <div className="shell" data-shift={night ? "night" : "day"}>
      <aside className={menu ? "open" : ""}>
        <Brand />
        <div className="navLabel">CABINET</div>
        <nav>
          {pages.map((l, i) => {
            const I = navIcons[i];
            return (
              <button
                key={l}
                className={
                  page === l || (page === "Fișă" && i === 1) ? "active" : ""
                }
                onClick={() => nav(l)}
              >
                <I size={19} />
                {l}
              </button>
            );
          })}
        </nav>
        <div className="shiftControl" role="group" aria-label="Tema cabinetului">
          <button aria-pressed={!night} onClick={() => chooseShift(false)}><Sun size={15} />Day shift</button>
          <button aria-pressed={night} onClick={() => chooseShift(true)}><Moon size={15} />Night shift</button>
        </div>
        <div className="sideFoot">
          <span className="doctorAvatar">{initials}</span>
          <div>
            <b>{accountName}</b>
            {member.role && <small>{member.role}</small>}
          </div>
          <button className="icon profileGear" aria-label="Editează profilul" title="Editează profilul" disabled={!loaded} onClick={editProfile}>
            <Settings size={18} />
          </button>
          <button
            className="icon"
            aria-label="Deconectare"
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
            aria-label="Meniu"
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
          <span>
            Cabinet medical <ChevronRight size={14} /> <b>{page}</b>
          </span>
          <small>
            <span className="greenDot" /> {online ? "Cabinet online" : "Demo local"}
          </small>
        </div>
        <div className="content">
          {error ? (
            <div className="panel details">
              Acces refuzat sau conexiune indisponibilă.
            </div>
          ) : !loaded ? (
            <p>Se încarcă fișele…</p>
          ) : page === "Calendar" ? (
            <Calendar data={data} act={act} open={open} />
          ) : page === "Fișă" && p ? (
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
                  <div className="eyebrow">REGISTRU MEDICAL</div>
                  <h1>Paciente</h1>
                  <p>{data.patients.length} paciente în cabinet</p>
                </div>
                <button className="primary" onClick={() => act.patientForm()}>
                  <Plus size={16} />
                  Adaugă pacientă
                </button>
              </div>
              <div className="panel details">
                <div className="toolbar">
                  <div className="inputIcon">
                    <Search />
                    <input
                      placeholder="Caută după nume"
                      aria-label="Caută după nume"
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                  </div>
                  <select
                    aria-label="Filtrează fișele"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {["Toate", "Active", "Încheiate", "Incomplete"].map((x) => (
                      <option key={x}>{x}</option>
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
                        {age(p.birth, date)} ani ·{" "}
                        {p.draft === "Da" ? "Ciornă" : "Fișă medicală"}
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
                {!matches.length && (
                  <p>Nicio pacientă pentru această căutare.</p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="pageTitle">
                <div>
                  <div className="eyebrow">CABINETUL MEU</div>
                  <h1>Panou general</h1>
                </div>
                <button className="primary" onClick={() => act.patientForm()}>
                  <Plus size={17} />
                  Adaugă pacientă
                </button>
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
                  <h2>
                    Bun venit, <em>{accountName}</em>
                  </h2>
                  <p>
                    {agenda.length
                      ? "Astăzi ai " +
                        agenda.length +
                        " programări în calendarul cabinetului."
                      : "Astăzi nu ai programări în calendarul cabinetului."}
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
                    key={l}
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
                    <small>{l}</small>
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
                            {a.type} · VG {visitGA(a, g)}
                            {certainty(g) !== "Confirmată"
                              ? " · " + certainty(g)
                              : ""}
                          </small>
                        </span>
                        <span className="badge">{a.status}</span>
                      </button>
                    );
                  })}
                  {!agenda.length && (
                    <p className="empty">Nicio programare astăzi.</p>
                  )}
                  <button
                    className="panelAction"
                    onClick={() => act.appointment()}
                  >
                    <Plus size={15} />
                    Adaugă programare
                  </button>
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
                        <small>{age(p.birth, date)} ani</small>
                      </span>
                      <ChevronRight size={15} />
                    </button>
                  ))}
                </section>
              </div>
            </>
          )}
          {online && loaded && !error && <CalendarConnection uid={user.uid} data={data} selected={page === "Fișă" ? g : undefined} />}
        </div>
      </main>
      {form && <Form spec={form} close={() => show(null)} />}
    </div>
  );
}
function App() {
  const [user, set] = useState<User | null | undefined>();
  useEffect(() => onAuthStateChanged(auth, set), []);
  return user === undefined ? (
    <p>Se deschide cabinetul…</p>
  ) : user ? (
    <Clinic key={user.uid} user={user} />
  ) : (
    <Login />
  );
}
createRoot(document.getElementById("root")!).render(<App />);
