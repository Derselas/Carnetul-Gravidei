import { useSyncExternalStore } from "react";
export type Language = "ro" | "en" | "hu";
const listeners = new Set<() => void>();
let language: Language = "ro";
export function setLanguage(value: string) {
  language = value === "English" || value === "en" ? "en" : value === "Magyar" || value === "hu" ? "hu" : "ro";
  document.documentElement.lang = language;
  listeners.forEach(fn => fn());
}
export function useLanguage() {
  return useSyncExternalStore(fn => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => language);
}
const dictionary: Record<string, [string, string]> = {};
export function t(text: string): string {
  if (language === "ro") return text;
  const key = text.trim().replace(/\s+/g, " ");
  const translated = dictionary[key]?.[language === "en" ? 0 : 1];
  return translated ? text.replace(text.trim(), translated) : text;
}
const entries = `
Autentificare|Sign in|Bejelentkezés
Creează cont|Create account|Fiók létrehozása
Intră în cabinet|Sign in|Bejelentkezés
Creează utilizator nou|Create new user|Új felhasználó létrehozása
Autentifică-te|Sign in|Bejelentkezés
Nu ai cont?|No account yet?|Még nincs fiókod?
Ai deja un cont?|Already have an account?|Már van fiókod?
Continuă cu Google|Continue with Google|Folytatás Google-fiókkal
Adresă de e-mail|Email address|E-mail-cím
Parolă|Password|Jelszó
Introdu parola|Enter your password|Add meg a jelszavad
sau|or|vagy
Se verifică…|Checking…|Ellenőrzés…
Editează profilul|Edit profile|Profil szerkesztése
Nume|Last name|Vezetéknév
Prenume|First name|Keresztnév
Funcție|Job title|Beosztás
Limba aplicației|Application language|Alkalmazás nyelve
Salvează|Save|Mentés
Se salvează…|Saving…|Mentés…
Renunță|Cancel|Mégse
Închide|Close|Bezárás
Deconectare|Sign out|Kijelentkezés
Meniu|Menu|Menü
CABINET|PRACTICE|RENDELŐ
Cabinet medical|Medical practice|Orvosi rendelő
Cabinet online|Online practice|Online rendelő
Demo local|Local demo|Helyi bemutató
Panou general|Dashboard|Áttekintés
Paciente|Patients|Páciensek
Calendar|Calendar|Naptár
Fișă|Record|Adatlap
Fișă medicală|Medical record|Orvosi adatlap
CABINETUL MEU|MY PRACTICE|RENDELŐM
Bun venit,|Welcome,|Üdvözlünk,
Se încarcă fișele…|Loading records…|Adatlapok betöltése…
Se deschide cabinetul…|Opening practice…|Rendelő megnyitása…
Acces refuzat sau conexiune indisponibilă.|Access denied or connection unavailable.|Hozzáférés megtagadva vagy a kapcsolat nem érhető el.
REGISTRU MEDICAL|PATIENT REGISTER|PÁCIENSNYILVÁNTARTÁS
paciente în cabinet|patients in practice|páciens a rendelőben
Adaugă pacientă|Add patient|Páciens hozzáadása
Editează pacienta|Edit patient|Páciens szerkesztése
Caută după nume|Search by name|Keresés név szerint
Nicio pacientă pentru această căutare.|No patients match this search.|Nincs találat.
Toate|All|Összes
Active|Active|Aktív
Încheiate|Completed|Lezárt
De completat|Incomplete|Hiányos
Calendarul cabinetului|Practice calendar|Rendelői naptár
Programări și consultații · Europe/Bucharest|Appointments and visits · Europe/Bucharest|Időpontok és vizitek · Europe/Bucharest
Adaugă programare|Add appointment|Időpont hozzáadása
Săptămână|Week|Hét
Lună|Month|Hónap
Anterior|Previous|Előző
Următor|Next|Következő
Deschide fișa|Open record|Adatlap megnyitása
Modifică programarea|Edit appointment|Időpont módosítása
Înregistrează consultația|Record visit|Vizit rögzítése
Nicio programare în această zi.|No appointments on this day.|Ezen a napon nincs időpont.
Nicio programare astăzi.|No appointments today.|Ma nincs időpont.
Agenda de astăzi|Today's appointments|Mai időpontok
Vezi toate|View all|Összes megtekintése
Date personale|Personal details|Személyes adatok
Editează|Edit|Szerkesztés
Data nașterii|Date of birth|Születési dátum
Telefon|Phone|Telefonszám
E-mail|Email|E-mail
Culoare în calendar|Calendar colour|Naptár színe
Fișă în ciornă|Draft record|Adatlapvázlat
Alergii|Allergies|Allergiák
Medicație și suplimente|Medication and supplements|Gyógyszerek és étrend-kiegészítők
Ultima revizuire ·|Last reviewed ·|Utolsó áttekintés ·
Antecedente|Medical history|Kórelőzmény
Istoric obstetrical|Obstetric history|Szülészeti előzmények
Adaugă sarcină|Add pregnancy|Terhesség hozzáadása
Sarcină|Pregnancy|Terhesség
Sarcină ·|Pregnancy ·|Terhesség ·
Fără sarcină|No pregnancy|Nincs terhesség
Selectează sarcina|Select pregnancy|Terhesség kiválasztása
Șterge sarcina|Delete pregnancy|Terhesség törlése
Scrie STERGE pentru confirmare|Type STERGE to confirm|Megerősítéshez írd be: STERGE
Sarcina, consultațiile și programările ei vor fi ascunse din aplicație. Documentele și jurnalul se păstrează pentru recuperare.|The pregnancy, visits and appointments will be hidden. Documents and the audit log are retained for recovery.|A terhesség, a vizitek és az időpontok rejtve lesznek. A dokumentumok és a napló megmaradnak a helyreállításhoz.
Datarea sarcinii|Pregnancy dating|Terhességi kor meghatározása
Editează datarea|Edit dating|Kormeghatározás szerkesztése
VG|GA|Terhességi kor
· VG|· GA|· Terhességi kor
VG la data de|Gestational age on|Terhességi kor ezen a napon
DPN|EDD|Szülés várható ideje
· DPN|· EDD|· Szülés várható ideje
DPN estimată ·|Estimated due date ·|Szülés várható ideje ·
Istoricul DPN|Due date history|Várható szülési idő előzményei
Evoluția sarcinii|Pregnancy progress|Terhesség alakulása
Trimestrul|Trimester|Trimeszter
Încheie sarcina|Complete pregnancy|Terhesség lezárása
Consultații|Visits|Vizitek
Consultație|Visit|Vizit
Programări|Appointments|Időpontok
Programare|Appointment|Időpont
Data consultației|Visit date|Vizit dátuma
Fără consultații înregistrate.|No visits recorded.|Nincs rögzített vizit.
Fără măsurători înregistrate.|No measurements recorded.|Nincs rögzített mérés.
Greutate maternă (kg)|Maternal weight (kg)|Anyai testsúly (kg)
Greutate fetală estimată (g)|Estimated fetal weight (g)|Becsült magzati súly (g)
· Greutate fetală estimată|· Estimated fetal weight|· Becsült magzati súly
Observații|Notes|Megjegyzések
Tensiune arterială (mmHg)|Blood pressure (mmHg)|Vérnyomás (mmHg)
Rezultate de laborator|Laboratory results|Laboreredmények
Ecografie|Ultrasound|Ultrahang
Planul medicului|Care plan|Gondozási terv
Data următoarei vizite|Next visit date|Következő vizit dátuma
Ora următoarei vizite|Next visit time|Következő vizit időpontja
Prima zi a ultimei menstruații|First day of last menstrual period|Utolsó menstruáció első napja
Certitudinea DUM|LMP certainty|Utolsó menstruáció bizonyossága
Data ecografiei de datare|Dating ultrasound date|Kormeghatározó ultrahang dátuma
VG ecografică (săpt. + zile)|Ultrasound gestational age (weeks + days)|Ultrahangos terhességi kor (hét + nap)
Date FIV consemnate|Documented IVF details|Rögzített IVF-adatok
Număr de feți|Number of fetuses|Magzatok száma
DPN confirmată clinic|Clinically confirmed due date|Klinikailag megerősített szülési idő
Metoda de datare|Dating method|Kormeghatározás módszere
Sursa datării|Dating source|Kormeghatározás forrása
Medic care confirmă|Confirming clinician|Megerősítő orvos
Data confirmării|Confirmation date|Megerősítés dátuma
Motivul modificării|Reason for change|Módosítás indoka
Data reală a încheierii|Actual end date|Tényleges befejezési dátum
Rezultat|Outcome|Kimenetel
Naștere|Birth|Szülés
Pierdere de sarcină|Pregnancy loss|Terhesség elvesztése
Întrerupere de sarcină|Termination|Terhességmegszakítás
Alt rezultat|Other outcome|Egyéb kimenetel
Activă|Active|Aktív
Încheiată|Completed|Lezárt
Programată|Scheduled|Előjegyzett
Anulată|Cancelled|Lemondott
Efectuată|Completed|Megtörtént
Confirmată|Confirmed|Megerősített
Provizorie|Provisional|Ideiglenes
Datare necunoscută|Unknown dating|Ismeretlen terhességi kor
Necunoscută|Unknown|Ismeretlen
Sigură|Certain|Biztos
Nesigură|Uncertain|Bizonytalan
Nedocumentat|Undocumented|Nincs dokumentálva
Nu|No|Nem
Da|Yes|Igen
Rezumat PDF|PDF summary|PDF-összefoglaló
Descarcă PDF|Download PDF|PDF letöltése
Înapoi la fișă|Back to record|Vissza az adatlaphoz
Sarcină și datare|Pregnancy and dating|Terhesség és kormeghatározás
Istoric și siguranță|History and safety|Előzmények és biztonság
Consultații și plan|Visits and plan|Vizitek és terv
Data exportului|Export date|Exportálás dátuma
SARCINA SELECTATĂ|SELECTED PREGNANCY|KIVÁLASZTOTT TERHESSÉG
URMĂTORUL CONTROL|NEXT VISIT|KÖVETKEZŐ VIZIT
ani|years|év
ani ·|years ·|év ·
ani · Data nașterii|years · Date of birth|év · Születési dátum
· Născută la|· Born on|· Született
· verificat|· verified|· ellenőrizve
· Deschide sarcina încheiată|· Open completed pregnancy|· Lezárt terhesség megnyitása
OBSTETRICĂ|OBSTETRICS|SZÜLÉSZET
GINECOLOGIE|GYNAECOLOGY|NŐGYÓGYÁSZAT
CABINET MEDICAL PRIVAT|PRIVATE MEDICAL PRACTICE|MAGÁNRENDELŐ
Medicină maternală|Maternal medicine|Anyai medicina
Fișă digitală|Digital record|Digitális adatlap
Conectează Google Calendar|Connect Google Calendar|Google Naptár csatlakoztatása
Reconectează Google Calendar|Reconnect Google Calendar|Google Naptár újracsatlakoztatása
Denumirea calendarului (alias)|Calendar name (alias)|Naptár neve (álnév)
Sincronizează această sarcină|Sync this pregnancy|Terhesség szinkronizálása
Completează mai întâi datarea sarcinii.|Complete pregnancy dating first.|Először add meg a terhesség koradatait.
Trimite aliasul, culoarea și reperele săptămânale într-un calendar separat pentru această sarcină.|Send the alias, colour and weekly milestones to a separate calendar for this pregnancy.|Az álnév, a szín és a heti mérföldkövek külön naptárba kerülnek ehhez a terhességhez.
Antecedente medicale|Medical history|Orvosi kórelőzmény
Afișează antecedentele medicale în rezumat|Show medical history in summary|Orvosi kórelőzmény az összefoglalóban
Antecedente chirurgicale|Surgical history|Műtéti előzmények
Afișează antecedentele chirurgicale în rezumat|Show surgical history in summary|Műtéti előzmények az összefoglalóban
Antecedente ginecologice|Gynaecological history|Nőgyógyászati előzmények
Afișează antecedentele ginecologice în rezumat|Show gynaecological history in summary|Nőgyógyászati előzmények az összefoglalóban
Antecedente familiale|Family history|Családi kórelőzmény
Afișează antecedentele familiale în rezumat|Show family history in summary|Családi kórelőzmény az összefoglalóban
Grupă documentată|Documented blood group|Dokumentált vércsoport
Rh documentat|Documented Rh factor|Dokumentált Rh-faktor
Istoric obstetrical complet|Complete obstetric history|Teljes szülészeti előzmény
Pozitiv|Positive|Pozitív
Negativ|Negative|Negatív
DUM|LMP|Utolsó menstruáció
Ecografie de datare|Dating ultrasound|Kormeghatározó ultrahang
FIV|IVF|IVF
Evaluare clinică|Clinical assessment|Klinikai értékelés
An|Year|Év
VG la încheiere|Gestational age at completion|Terhességi kor lezáráskor
Număr de copii|Number of children|Gyermekek száma
Modul nașterii|Mode of birth|Szülés módja
Vaginală|Vaginal|Hüvelyi
Cezariană|Caesarean|Császármetszés
Mixt|Mixed|Vegyes
Complicații|Complications|Szövődmények
Denumire|Name|Megnevezés
Doză|Dose|Adag
Unitate|Unit|Mértékegység
Cale de administrare|Route of administration|Beadás módja
Frecvență|Frequency|Gyakoriság
Motivul administrării|Reason for medication|Alkalmazás indoka
Data începerii|Start date|Kezdés dátuma
Data opririi|Stop date|Befejezés dátuma
Stare|Status|Állapot
Oprită|Stopped|Leállított
Substanță|Substance|Anyag
Reacție|Reaction|Reakció
Severitate|Severity|Súlyosság
Nedocumentată|Undocumented|Nincs dokumentálva
Ușoară|Mild|Enyhe
Moderată|Moderate|Mérsékelt
Severă|Severe|Súlyos
Control|Follow-up|Kontroll
Analiză|Laboratory test|Laborvizsgálat
Data|Date|Dátum
Ora|Time|Időpont
Tip|Type|Típus
Antecedent|Past pregnancy|Korábbi terhesség
Medicație|Medication|Gyógyszerek
Alergie|Allergy|Allergia
Confirmată clinic|Clinically confirmed|Klinikailag megerősített
Fără alergii cunoscute|No known allergies|Nincs ismert allergia
Alergii documentate|Documented allergies|Dokumentált allergiák
Neverificat|Unverified|Nem ellenőrzött
La încheiere|At completion|Lezáráskor
Astăzi|Today|Ma
Fără confirmare|Unconfirmed|Nincs megerősítve
Datare fără confirmare|Unconfirmed dating|Nem megerősített kormeghatározás
Lun|Mon|H
Mar|Tue|K
Mie|Wed|Sze
Joi|Thu|Cs
Vin|Fri|P
Sâm|Sat|Szo
Dum|Sun|V
Scrie STERGE pentru confirmare.|Type STERGE to confirm.|Megerősítéshez írd be: STERGE.
Creează un cont pentru fișele pacientelor și calendarul tău.|Create an account for your patient records and calendar.|Hozz létre fiókot a páciensek adatlapjaihoz és a naptáradhoz.
Intră în cabinetul tău pentru a accesa fișele pacientelor și calendarul consultațiilor.|Sign in to access your patient records and appointments.|Jelentkezz be a páciensadatlapok és a vizitnaptár eléréséhez.

`;
for (const line of entries.trim().split("\n")) {
  const [ro, en, hu] = line.split("|");
  dictionary[ro] = [en, hu];
}
