import { useSyncExternalStore } from "react";
export type Language = "ro" | "en" | "hu";
const listeners = new Set<() => void>();
let language: Language = "ro";
export function setLanguage(value: string) {
  language = value === "English" || value === "en" ? "en" : value === "Magyar" || value === "hu" ? "hu" : "ro";
  document.documentElement.lang = language;
  listeners.forEach(fn => fn());
}
export const currentLocale = () => language === "en" ? "en-GB" : language === "hu" ? "hu-HU" : "ro-RO";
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

Permisiunea Google Calendar lipsește.|Google Calendar permission is missing.|Hiányzik a Google Naptár engedélye.
Sincronizarea a eșuat.|Sync failed.|A szinkronizálás sikertelen.
Calendar actualizat în Google.|Calendar updated in Google.|A Google Naptár frissült.
Google Calendar conectat.|Google Calendar connected.|Google Naptár csatlakoztatva.
Conectarea la Google a eșuat.|Google connection failed.|Sikertelen csatlakozás a Google-hoz.
Se sincronizează…|Syncing…|Szinkronizálás…
Niciun tratament activ consemnat|No active treatment recorded|Nincs rögzített aktív kezelés
Medicație neverificată|Medication not reviewed|Gyógyszerelés nincs ellenőrizve
ani la consultație · DPN consemnată|years at visit · recorded due date|év a vizitkor · rögzített szülési idő
· VG recalculată|· Recalculated GA|· Újraszámított terhességi kor
TA (mmHg)|BP (mmHg)|Vérnyomás (mmHg)
Următoarea vizită|Next visit|Következő vizit
Exportul a eșuat. Verifică disponibilitatea fontului local.|Export failed. Check the local font is available.|Az exportálás sikertelen. Ellenőrizd a helyi betűkészlet elérhetőségét.
DPN estimată|Estimated due date|Szülés várható ideje
VG la|GA on|Terhességi kor ekkor
Metodă și sursă|Method and source|Módszer és forrás
Medicație activă|Active medication|Aktív gyógyszerelés
Antecedente marcate|Highlighted history|Kiemelt előzmények
· Ciornă|· Draft|· Vázlat
Fără sarcină selectată|No pregnancy selected|Nincs kiválasztott terhesség
Niciun antecedent marcat|No history highlighted|Nincs kiemelt előzmény
Fișa pacientei|Patient record|Páciens adatlapja
Verificare alergii|Review allergies|Allergiák ellenőrzése
Revizuire medicație|Review medication|Gyógyszerelés áttekintése
Grupă și Rh|Blood group and Rh|Vércsoport és Rh
Completează numele și prenumele.|Enter the last and first name.|Add meg a vezetéknevet és a keresztnevet.
Estimare preliminară din DUM ·|Preliminary LMP estimate ·|Előzetes becslés az utolsó menstruáció alapján ·
Pentru confirmarea DPN completează metoda, sursa, medicul și data confirmării.|To confirm the due date, enter the method, source, clinician and confirmation date.|A szülési idő megerősítéséhez add meg a módszert, a forrást, az orvost és a megerősítés dátumát.
Ultima verificare|Last check|Utolsó ellenőrzés
Adaugă|Add|Hozzáadás
Adaugă allergies|Add allergy|Allergia hozzáadása
Editează allergies|Edit allergy|Allergia szerkesztése
Adaugă alergie|Add allergy|Allergia hozzáadása
Editează alergie|Edit allergy|Allergia szerkesztése
Adaugă medicație|Add medication|Gyógyszer hozzáadása
Editează medicație|Edit medication|Gyógyszer szerkesztése
Adaugă antecedent obstetrical|Add obstetric history|Szülészeti előzmény hozzáadása
Editează antecedent obstetrical|Edit obstetric history|Szülészeti előzmény szerkesztése
Data opririi precedă data începerii.|The stop date precedes the start date.|A befejezés dátuma megelőzi a kezdés dátumát.
Ultima revizuire|Last review|Utolsó áttekintés
Starea alergiilor|Allergy status|Allergiás állapot
Data verificării|Review date|Ellenőrzés dátuma
Adaugă mai întâi substanța documentată.|First add the documented substance.|Először add meg a dokumentált anyagot.
Selectează rezultatul sarcinii.|Select the pregnancy outcome.|Válaszd ki a terhesség kimenetelét.
Completează data reală a încheierii.|Enter the actual end date.|Add meg a tényleges befejezési dátumot.
Pacientă și sarcină|Patient and pregnancy|Páciens és terhesség
Data vizitei|Visit date|Vizit dátuma
Ora (București)|Time (Bucharest)|Időpont (Bukarest)
Tipul vizitei|Visit type|Vizit típusa
De reprogramat|To reschedule|Új időpont szükséges
Adaugă mai întâi o sarcină activă.|First add an active pregnancy.|Először adj hozzá egy aktív terhességet.
Vârsta pacientei ·|Patient age ·|Páciens életkora ·
ani VG ·|years GA ·|év Terhességi kor ·
Consultația trebuie să aibă loc până astăzi, la data programată. Pentru mutare, modifică programarea.|The visit must be on or before today, on the scheduled date. Edit the appointment to reschedule.|A vizit dátuma legkésőbb ma lehet, az előjegyzett napon. Átütemezéshez módosítsd az időpontot.
Verifică data și ora vizitei următoare.|Check the next visit date and time.|Ellenőrizd a következő vizit dátumát és időpontját.
Greutatea fetală estimată trebuie să fie un număr pozitiv, în grame.|Estimated fetal weight must be a positive number in grams.|A becsült magzati súlynak pozitív számnak kell lennie, grammban.
Salvarea a eșuat. Verifică sesiunea și conexiunea locală.|Save failed. Check your session and connection.|A mentés sikertelen. Ellenőrizd a munkamenetet és a kapcsolatot.
Sesiunea Google a expirat. Reconectează Google Calendar.|The Google session expired. Reconnect Google Calendar.|A Google-munkamenet lejárt. Csatlakoztasd újra a Google Naptárt.
Google a refuzat cererea. Verifică permisiunile Calendar, activarea API și limita de utilizare.|Google denied the request. Check Calendar permissions, API activation and usage limits.|A Google elutasította a kérést. Ellenőrizd a Naptár engedélyeit, az API aktiválását és a használati korlátokat.
Există deja un cont cu această adresă. Autentifică-te.|An account with this address already exists. Sign in.|Ezzel a címmel már létezik fiók. Jelentkezz be.
Alege o parolă mai puternică.|Choose a stronger password.|Válassz erősebb jelszót.
Crearea contului a eșuat. Verifică datele și conexiunea.|Account creation failed. Check your details and connection.|A fiók létrehozása sikertelen. Ellenőrizd az adatokat és a kapcsolatot.
Autentificarea a eșuat. Verifică adresa de e-mail și parola.|Sign-in failed. Check your email and password.|Sikertelen bejelentkezés. Ellenőrizd az e-mail-címet és a jelszót.
Autentificarea a eșuat. Verifică datele de acces și emulatoarele locale.|Sign-in failed. Check your credentials and local emulators.|Sikertelen bejelentkezés. Ellenőrizd a bejelentkezési adatokat és a helyi emulátorokat.
Afișează sau ascunde parola|Show or hide password|Jelszó megjelenítése vagy elrejtése
Adaugă derselas.github.io în Firebase → Authentication → Settings → Authorized domains.|Add derselas.github.io in Firebase → Authentication → Settings → Authorized domains.|Add hozzá a derselas.github.io domaint itt: Firebase → Authentication → Settings → Authorized domains.
Activează Google în Firebase → Authentication → Sign-in method.|Enable Google in Firebase → Authentication → Sign-in method.|Engedélyezd a Google-t itt: Firebase → Authentication → Sign-in method.
Permite ferestrele pop-up pentru acest site sau deschide aplicația direct în browser.|Allow pop-ups for this site or open the app directly in a browser.|Engedélyezd az előugró ablakokat, vagy nyisd meg az alkalmazást közvetlenül a böngészőben.
Fereastra Google s-a închis înainte de confirmare. Reîncearcă într-o filă de browser.|The Google window closed before confirmation. Try again in a browser tab.|A Google ablaka a megerősítés előtt bezárult. Próbáld újra egy böngészőlapon.
Verifică accesul browserului la Google și reîncearcă.|Check browser access to Google and try again.|Ellenőrizd a böngésző Google-hozzáférését, és próbáld újra.
Intră cu metoda folosită la crearea contului.|Sign in using the method used to create your account.|A fiók létrehozásakor használt módszerrel jelentkezz be.
Autentificarea cu Google a eșuat.|Google sign-in failed.|Sikertelen Google-bejelentkezés.
Cont fictiv · Parola de test se găsește în README.|Fictional account · Test password is in the README.|Fiktív fiók · A tesztjelszó a README-ben található.
Completează fiecare câmp cu cel mult 120 de caractere.|Complete each field using at most 120 characters.|Minden mezőt legfeljebb 120 karakterrel tölts ki.
Tema cabinetului|Practice theme|Rendelő témája
Day shift|Day shift|Nappali mód
Night shift|Night shift|Éjszakai mód
Filtrează fișele|Filter records|Adatlapok szűrése
Ciornă|Draft|Vázlat
Incomplete|Incomplete|Hiányos
Astăzi ai|Today you have|Ma
programări în calendarul cabinetului.|appointments in your practice calendar.|időpontod van a rendelő naptárában.
Astăzi nu ai programări în calendarul cabinetului.|You have no appointments today.|Ma nincs időpontod a rendelő naptárában.
Sarcini active|Active pregnancies|Aktív terhességek
Programări astăzi|Appointments today|Mai időpontok
Fișe incomplete|Incomplete records|Hiányos adatlapok
Paciente recente|Recent patients|Legutóbbi páciensek
Sarcina nr.|Pregnancy no.|Terhesség száma
naștere anterioară|previous birth|korábbi szülés
nașteri anterioare|previous births|korábbi szülés
prin cezariană|by caesarean|császármetszéssel
pierdere de sarcină|pregnancy loss|terhesség elvesztése
pierderi de sarcină|pregnancy losses|terhesség elvesztése
Istoric incomplet|Incomplete history|Hiányos előzmények
Fără sarcini anterioare consemnate|No previous pregnancies recorded|Nincs rögzített korábbi terhesség
Verifică datele calendaristice ale sarcinii.|Check the pregnancy dates.|Ellenőrizd a terhesség dátumait.
DUM nu poate fi în viitor.|LMP cannot be in the future.|Az utolsó menstruáció dátuma nem lehet a jövőben.
Data reală a încheierii nu poate fi în viitor.|The actual end date cannot be in the future.|A tényleges befejezés dátuma nem lehet a jövőben.
Data confirmării nu poate fi în viitor.|The confirmation date cannot be in the future.|A megerősítés dátuma nem lehet a jövőben.
Intervalul dintre DUM și DPN este nevalid. Verifică datarea.|The interval between LMP and the due date is invalid. Check dating.|Érvénytelen az utolsó menstruáció és a várható szülési idő közötti időszak. Ellenőrizd a kormeghatározást.
Datarea plasează începutul sarcinii după data de referință. Verifică DPN.|Dating places the pregnancy start after the reference date. Check the due date.|A terhesség kezdete a viszonyítási dátum utánra esik. Ellenőrizd a várható szülési időt.
Durata depășește 42 săptămâni și 6 zile. Verifică datarea și data reală a încheierii.|Duration exceeds 42 weeks and 6 days. Check dating and the actual end date.|Az időtartam meghaladja a 42 hetet és 6 napot. Ellenőrizd a kormeghatározást és a tényleges befejezési dátumot.
Autentifică-te pentru a deschide cabinetul.|Sign in to open your practice.|A rendelő megnyitásához jelentkezz be.
Modificarea necesită autentificare și motiv.|This change requires authentication and a reason.|A módosításhoz bejelentkezés és indoklás szükséges.
Fișa s-a modificat. Redeschide formularul.|The record has changed. Reopen the form.|Az adatlap módosult. Nyisd meg újra az űrlapot.
CronoBebe · REZUMAT MEDICAL|CronoBebe · MEDICAL SUMMARY|CronoBebe · ORVOSI ÖSSZEFOGLALÓ
Laborator|Laboratory|Labor
Plan|Plan|Terv

Neprogramat|Not scheduled|Nincs előjegyezve
Profil clinic|Clinical profile|Klinikai profil
Trombofilie asociată|Associated thrombophilia|Társuló trombofília
Data testului de toleranță la glucoză|Glucose tolerance test date|Glükózterheléses vizsgálat dátuma
Unitate glucoză|Glucose unit|Vércukor mértékegysége
Glicemie à jeun|Fasting glucose|Éhomi vércukor
Glicemie la 1 oră|Glucose at 1 hour|Vércukor 1 óra után
Glicemie la 2 ore|Glucose at 2 hours|Vércukor 2 óra után
Rezultat și sursa testului de toleranță la glucoză|Glucose tolerance test result and source|Glükózterhelés eredménye és forrása
Data morfologiei fetale|Fetal anatomy scan date|Magzati morfológiai vizsgálat dátuma
Morfologie fetală (rezultat și sursă)|Fetal anatomy scan (result and source)|Magzati morfológia (eredmény és forrás)
Completează morfologia fetală|Add fetal anatomy scan details|Magzati morfológia kiegészítése
Tensiune arterială (mmHg, ex. 120/80)|Blood pressure (mmHg, e.g. 120/80)|Vérnyomás (mmHg, pl. 120/80)
Evoluția tensiunii arteriale (mmHg)|Blood pressure over time (mmHg)|Vérnyomás alakulása (mmHg)
Sistolică|Systolic|Szisztolés
Diastolică|Diastolic|Diasztolés
Data testului nu poate fi în viitor.|The test date cannot be in the future.|A vizsgálat dátuma nem lehet a jövőben.
Valorile glicemiei trebuie să fie numere pozitive.|Glucose values must be positive numbers.|A vércukorértékeknek pozitív számoknak kell lenniük.
Selectează unitatea valorilor glicemiei.|Select the glucose unit.|Válaszd ki a vércukor mértékegységét.
Data morfologiei nu poate fi în viitor.|The scan date cannot be in the future.|A vizsgálat dátuma nem lehet a jövőben.
Introdu tensiunea în format sistolică/diastolică, de exemplu 120/80.|Enter blood pressure as systolic/diastolic, e.g. 120/80.|Add meg a vérnyomást szisztolés/diasztolés formában, pl. 120/80.
Checklist prenatal|Prenatal checklist|Várandósgondozási ellenőrzőlista
Configurează investigațiile și perioadele urmărite la prima prezentare.|Configure investigations and time windows at the first visit.|Az első viziten állítsd be a vizsgálatokat és az időszakokat.
Adaugă investigație|Add investigation|Vizsgálat hozzáadása
Editează investigația|Edit investigation|Vizsgálat szerkesztése
Investigație|Investigation|Vizsgálat
De la săptămâna|From week|Ettől a héttől
Până la săptămâna|Through week|Eddig a hétig
Data planificată|Planned date|Tervezett dátum
Data efectuării|Completion date|Elvégzés dátuma
săptămâni|weeks|hét
Neefectuată|Pending|Még nem történt meg
Editează / marchează efectuarea|Edit / mark completed|Szerkesztés / elvégzés jelölése
Plan de naștere|Birth plan|Szülési terv
Maternitate|Maternity hospital|Szülészeti intézmény
Preferințele pacientei|Patient preferences|Páciens kívánságai
Aspecte discutate cu echipa medicală|Topics discussed with the care team|Az ellátó csapattal megbeszélt szempontok
Data discuției|Discussion date|Megbeszélés dátuma
Dosar de documente|Document folder|Dokumentumtár
Asociază documentul|Associate document with|Dokumentum hozzárendelése
Sarcina selectată|Selected pregnancy|Kiválasztott terhesség
Încarcă PDF sau imagine (maximum 15 MB)|Upload PDF or image (maximum 15 MB)|PDF vagy kép feltöltése (legfeljebb 15 MB)
Document încărcat.|Document uploaded.|Dokumentum feltöltve.
Acces acordat unui coleg|Colleague access|Hozzáférés kollégának
Introdu identificatorul UID al colegului, dreptul de acces și expirarea. Colegul găsește UID-ul în profilul său.|Enter your colleague's UID, access level and expiry. Their UID is shown in their profile.|Add meg a kolléga UID-azonosítóját, a jogosultságot és a lejáratot. Az UID a profiljában látható.
UID coleg|Colleague UID|Kolléga UID-azonosítója
Drept de acces|Access level|Hozzáférési szint
Doar citire|Read only|Csak olvasás
Citire și completare|Read and contribute|Olvasás és kiegészítés
Acces până la (ora locală)|Access until (local time)|Hozzáférés eddig (helyi idő)
Acordă acces|Grant access|Hozzáférés engedélyezése
Revocă accesul|Revoke access|Hozzáférés visszavonása
Activ|Active|Aktív
Revocat|Revoked|Visszavonva
Acces acordat.|Access granted.|Hozzáférés engedélyezve.
Acces revocat.|Access revoked.|Hozzáférés visszavonva.
Fișe primite de la colegi|Records shared by colleagues|Kollégák által megosztott adatlapok
UID-ul tău|Your UID|Saját UID-azonosítód
Selectează fișa partajată|Select shared record|Megosztott adatlap kiválasztása
Coș de recuperare|Recovery bin|Visszaállítási tár
Recuperează sarcina|Restore pregnancy|Terhesség visszaállítása
Șablon personal|Personal template|Személyes sablon
Fără șablon|No template|Nincs sablon
Numele șablonului|Template name|Sablon neve
Salvează conținutul ca șablon nou|Save content as new template|Tartalom mentése új sablonként
Șterge șablonul|Delete template|Sablon törlése
Șablon salvat.|Template saved.|Sablon mentve.
Șablon șters.|Template deleted.|Sablon törölve.
Circumferință craniană (mm)|Head circumference (mm)|Fejkörfogat (mm)
Circumferință abdominală (mm)|Abdominal circumference (mm)|Haskörfogat (mm)
Lungimea femurului (mm)|Femur length (mm)|Combcsont hossza (mm)
Identificator făt (pentru sarcini multiple)|Fetus identifier (multiple pregnancy)|Magzat azonosítója (többes terhesség)
Completează denumirea investigației.|Enter the investigation name.|Add meg a vizsgálat nevét.
Verifică intervalul de săptămâni (0–42).|Check the week range (0–42).|Ellenőrizd a hetek tartományát (0–42).
Data efectuării nu poate fi în viitor.|The completion date cannot be in the future.|Az elvégzés dátuma nem lehet a jövőben.
Data discuției nu poate fi în viitor.|The discussion date cannot be in the future.|A megbeszélés dátuma nem lehet a jövőben.
Măsurătorile biometrice trebuie să fie pozitive, în milimetri.|Biometric measurements must be positive, in millimetres.|A biometriai adatoknak pozitívnak kell lenniük, milliméterben.
Introdu un UID valid al altui utilizator.|Enter another user's valid UID.|Add meg egy másik felhasználó érvényes UID-azonosítóját.
Alege o expirare în viitor.|Choose a future expiry.|Válassz jövőbeli lejáratot.
Șabloanele nu pot fi încărcate. Verifică regulile Firestore.|Templates could not be loaded. Check Firestore rules.|A sablonok nem tölthetők be. Ellenőrizd a Firestore-szabályokat.
Salvarea șablonului a eșuat.|Template saving failed.|A sablon mentése sikertelen.
Ștergerea șablonului a eșuat.|Template deletion failed.|A sablon törlése sikertelen.
Lista partajărilor nu poate fi încărcată. Verifică regulile Firestore.|Sharing list could not be loaded. Check Firestore rules.|A megosztások nem tölthetők be. Ellenőrizd a Firestore-szabályokat.
Partajarea a eșuat. Verifică regulile Firestore.|Sharing failed. Check Firestore rules.|A megosztás sikertelen. Ellenőrizd a Firestore-szabályokat.
Revocarea a eșuat. Reîncearcă.|Revocation failed. Try again.|A visszavonás sikertelen. Próbáld újra.
Alege un PDF sau o imagine JPG, PNG, WebP de maximum 15 MB.|Choose a PDF, JPG, PNG or WebP file up to 15 MB.|Válassz legfeljebb 15 MB-os PDF-, JPG-, PNG- vagy WebP-fájlt.
Conținutul fișierului nu corespunde tipului declarat.|File content does not match the declared type.|A fájl tartalma nem felel meg a megadott típusnak.
Selectează sarcina.|Select a pregnancy.|Válassz terhességet.
Selectează o consultație validă.|Select a valid visit.|Válassz érvényes vizitet.
Încărcarea a eșuat. Verifică activarea Firebase Storage, bucketul și regulile.|Upload failed. Check Firebase Storage activation, bucket and rules.|Sikertelen feltöltés. Ellenőrizd a Firebase Storage aktiválását, a tárhelyet és a szabályokat.
Descărcarea a eșuat. Verifică accesul, regulile Storage și configurația CORS.|Download failed. Check access, Storage rules and CORS configuration.|Sikertelen letöltés. Ellenőrizd a hozzáférést, a Storage-szabályokat és a CORS-beállításokat.

Pentru funcțiile noi, publică regulile Firestore actualizate.|Publish the updated Firestore rules to enable the new features.|Az új funkciókhoz tedd közzé a frissített Firestore-szabályokat.
Backup pacientă|Patient backup|Páciens biztonsági mentése
Backup total|Full backup|Teljes biztonsági mentés
Exportă fișele și istoricul în format JSON. Păstrează fișierul într-un loc sigur: conține date medicale.|Export records and history as JSON. Keep the file secure: it contains medical data.|Adatlapok és előzmények exportálása JSON formátumban. Őrizze biztonságos helyen: egészségügyi adatokat tartalmaz.
Exportă backup pacientă|Export patient backup|Páciens mentésének exportálása
Exportă backup total|Export full backup|Teljes mentés exportálása
Încarcă backup pacientă|Upload patient backup|Páciens mentésének betöltése
Încarcă backup total sau individual|Upload full or patient backup|Teljes vagy páciensmentés betöltése
Verifică înainte de import|Review before importing|Ellenőrzés importálás előtt
Înregistrări|Records|Bejegyzések
Importul creează copii separate și păstrează datele existente. Partajările importate rămân inactive.|Import creates separate copies and keeps existing data. Imported shares remain inactive.|Az importálás külön másolatokat hoz létre, a meglévő adatokat megőrzi. Az importált megosztások inaktívak maradnak.
Înlocuiește și profilul meu din acest backup|Also replace my profile from this backup|A profilom cseréje is ebből a mentésből
Importă copii din backup|Import copies from backup|Másolatok importálása a mentésből
Se importă…|Importing…|Importálás…
Backup exportat.|Backup exported.|Biztonsági mentés exportálva.
Import finalizat. Copiile sunt disponibile în lista de paciente.|Import complete. Copies are available in the patient list.|Az importálás kész. A másolatok a pácienslistában találhatók.
Importul nu este finalizat. Reîncarcă același fișier pentru a continua.|Import is incomplete. Upload the same file to resume.|Az importálás nem fejeződött be. A folytatáshoz töltse be ugyanazt a fájlt.
Pentru backup, publică regulile Firestore actualizate.|Publish the updated Firestore rules to use backups.|A mentések használatához tegye közzé a frissített Firestore-szabályokat.
Operația a eșuat. Reîncearcă.|Operation failed. Try again.|A művelet sikertelen. Próbálja újra.
Backupul depășește 20 MB.|Backup exceeds 20 MB.|A mentés nagyobb mint 20 MB.
Alege un backup individual pentru această pagină.|Choose a patient backup for this page.|Ehhez az oldalhoz válasszon páciensmentést.
Toate drepturile rezervate.|All rights reserved.|Minden jog fenntartva.
Sesiunea s-a schimbat. Reîncearcă după autentificare.|Session changed. Sign in and try again.|A munkamenet megváltozott. Jelentkezzen be újra.
Finalizează importul în curs înainte de export.|Complete the pending import before exporting.|Exportálás előtt fejezze be a folyamatban lévő importálást.
Pacienta nu mai există.|Patient no longer exists.|A páciens már nem létezik.
Acest backup a fost deja importat.|This backup has already been imported.|Ez a mentés már importálva lett.
Fișierul nu conține JSON valid.|File does not contain valid JSON.|A fájl nem tartalmaz érvényes JSON-adatokat.
Structura backupului este prea complexă.|Backup structure is too complex.|A mentés szerkezete túl összetett.
Backupul conține câmpuri nepermise.|Backup contains disallowed fields.|A mentés nem engedélyezett mezőket tartalmaz.
Format de backup necunoscut.|Unknown backup format.|Ismeretlen mentési formátum.
Backup incomplet.|Incomplete backup.|Hiányos mentés.
Lipsesc colecții din backup.|Collections are missing from the backup.|Gyűjtemények hiányoznak a mentésből.
Identificatori lipsă sau duplicați în backup.|Missing or duplicate identifiers in backup.|Hiányzó vagy ismétlődő azonosítók a mentésben.
O fișă din backup este prea mare.|A backup record is too large.|A mentés egyik adatlapja túl nagy.
Backupul individual trebuie să conțină o singură pacientă.|Patient backup must contain exactly one patient.|A páciensmentésnek pontosan egy pácienst kell tartalmaznia.
Backupul conține legături către paciente inexistente.|Backup references missing patients.|A mentés nem létező páciensekre hivatkozik.
Legătură invalidă între sarcină și pacientă.|Invalid pregnancy and patient link.|Érvénytelen kapcsolat a várandósság és a páciens között.
Datele pacientei sunt incomplete.|Patient details are incomplete.|A páciens adatai hiányosak.
O înregistrare din backup este prea mare.|A backup entry is too large.|A mentés egyik bejegyzése túl nagy.
Backupul conține prea multe înregistrări (maximum 10000).|Backup contains too many records (maximum 10000).|A mentés túl sok bejegyzést tartalmaz (legfeljebb 10000).
Șablon invalid în backup.|Invalid template in backup.|Érvénytelen sablon a mentésben.
Partajare invalidă în backup.|Invalid share in backup.|Érvénytelen megosztás a mentésben.
Profil invalid în backup.|Invalid profile in backup.|Érvénytelen profil a mentésben.
Backupul pacientei conține setări de cont.|Patient backup contains account settings.|A páciensmentés fiókbeállításokat tartalmaz.
`;
for (const line of entries.trim().split("\n")) {
  const [ro, en, hu] = line.split("|");
  dictionary[ro] = [en, hu];
}
