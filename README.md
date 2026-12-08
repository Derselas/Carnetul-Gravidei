# CronoBebe

Demo local pentru un cabinet de obstetrică și ginecologie, în limba română. Folosește React, TypeScript, Firebase Authentication și Firestore din Firebase Emulator Suite. Include un medic și opt paciente fictive. Toate fonturile și ilustrațiile sunt locale.

## Instalare și pornire

Ai nevoie de Node.js 24, npm și Java 21 în PATH. La prima instalare este necesar acces la internet pentru pachete și pentru descărcarea emulatorului Firestore. Din directorul proiectului, în primul terminal:

```sh
npm ci
npm run emulators
```

Așteaptă mesajul „All emulators ready”. În al doilea terminal, din același director:

```sh
npm run seed
npm run dev
```

Deschide **http://127.0.0.1:3000** pe calculatorul pe care rulează emulatoarele. Conectează-te cu **medic@cabinet.test** și parola **Cabinet-Demo-2026**. Sesiunea de autentificare se păstrează în browser până la deconectare, inclusiv după reîncărcarea paginii. Navigarea între ecrane permite Înapoi și Înainte în browser. Browserul contactează Firestore pe 127.0.0.1:8180, iar serverul local intermediază autentificarea pe 127.0.0.1:9099.

Seed-ul poate fi rulat din nou și păstrează cabinetul existent. Pentru oprire, folosește Ctrl+C în terminalul serverului și apoi în cel al emulatoarelor. Așteaptă exportul complet. Comanda de pornire importă automat ultimul export din `.demo-state`. O terminare forțată poate pierde modificările de după ultimul export. Exporturile, fișierele PDF și jurnalul conțin date din fișe.

## Parcurs de utilizare

- În **Paciente**, caută după nume și filtrează sarcinile active, încheiate sau fișele incomplete. O ciornă, o stare alergică neverificată, un istoric obstetrical incomplet ori o sarcină fără DPN confirmată apar în filtrul de completare.
- **Adaugă pacientă** permite salvarea cu nume, prenume și data nașterii. În **Fișa pacientei**, completează alergiile, medicația, ultima revizuire, antecedentele și istoricul obstetrical. Marchează explicit dacă istoricul este complet.
- În **Sarcină**, adaugă sau selectează o sarcină. Confirmarea DPN cere metodă, sursă, medic și dată. În lipsa confirmării, DUM produce o estimare provizorie. Informează-te din sursa documentată înainte de a introduce datele FIV. Aplicația nu stabilește automat termenul FIV sau praguri de redatare.
- Calculatorul folosește zile calendaristice întregi. Referința 0+0 este DPN minus 280 de zile. Pentru date anterioare referinței sau date necunoscute, VG apare ca „—”. DPN este o estimare. Modificările păstrează motivul și valoarea veche. Programările au oră civilă în Europe/Bucharest.
- În **Consultații**, înregistrează consultația direct sau pornind de la programare. Finalizarea unei programări salvează consultația și datarea de moment în aceeași tranzacție. O dată și o oră pentru vizita următoare creează o programare. Modifică explicit data sau starea din calendar. Graficul fetal apare numai la sarcinile documentate cu un singur făt.
- **Încheie sarcina** cere data reală, rezultatul și motivul. Consultațiile și fișa sarcinii încheiate rămân în istoric. Medicul revizuiește separat programările viitoare. O nouă sarcină primește un identificator distinct.
- **Rezumat PDF** prezintă conținutul exportului. **Descarcă PDF** generează în browser un document A4 paginat, cu font românesc încorporat și nume de fișier generic.

Exemplul Ana Ionescu include o naștere prin cezariană și o pierdere de sarcină, alergie documentată, medicație activă și sarcină curentă cu DPN 24.03.2027. Selectează 05.12.2026 pentru a vedea VG 24+3. Programările demonstrative sunt relative la ziua inițializării cabinetului.

## Verificări

```sh
npm run build
npm test
```

Cu emulatoarele pornite și seed-ul aplicat:

```sh
npm run test:rules
```

Cu serverul web pornit, Chromium instalat și utilitarul pdftotext din Poppler în PATH:

```sh
npm run test:ui
```

Chromium este căutat în `/usr/bin/chromium`. Pe alt sistem setează variabila `CHROMIUM_PATH` la executabil. Testul creează o pacientă temporară și curăță numai documentele și PDF-ul propriu. Verifică scenariul obstetrical, alergiile, datarea păstrată la consultație, redatarea unei vizite viitoare, închiderea, conținutul PDF, sarcina ulterioară și calendarul. Testele de reguli folosesc un cont temporar din alt cabinet. Testele unitare acoperă termenul, anul bisect, schimbările orei și datarea necunoscută.

## Organizarea datelor și limitele demo-ului

În `clinics/{cabinet}`, colecțiile `members`, `patients`, `pregnancies`, `obstetric`, `allergies`, `medication`, `visits`, `appointments` și `audit` au responsabilități distincte. Datele de cont sunt în Authentication. Toate ID-urile fișelor sunt opace. Accesul din client cere autentificare și apartenență la cabinet. Mutările de fișe între paciente sunt restricționate. Regulile leagă fiecare scriere clinică de o intrare de audit nouă, în aceeași tranzacție, cu medic, timp de server, motiv și stările completă anterioară și ulterioară. Seed-ul reprezintă starea inițială a datelor fictive. Clientul nu poate modifica jurnalul sau rescrie consultațiile finalizate.

Serviciile ascultă pe loopback. Interfața locală acceptă numai autentificarea, citirea sesiunii și reînnoirea tokenului. Emulatoarele brute și SDK-ul Admin sunt unelte de dezvoltare de încredere care trebuie să rămână pe mașina locală. Nu expune porturile Firebase sau serverul Vite în rețea. Nu există flux de înscriere publică, analytics, notificări sau integrare cu un calendar extern. Fișele rămân în memoria clientului pe durata sesiunii. Exportul pe disc aparține utilizatorului.

## Înainte de folosirea cu date reale

Validările clinice și operaționale sunt descrise separat în [VALIDARE-CABINET.md](VALIDARE-CABINET.md).

## GitHub Pages cu Firebase online

Folosește un proiect Firebase dedicat. Activează Authentication cu Email/Password și creează baza Firestore implicită. Adaugă derselas.github.io în lista de domenii autorizate din Authentication. Verifică și publică regulile din firestore.rules pentru proiectul ales înainte de folosire. După publicarea regulilor, utilizatorii își creează contul pe pagina de autentificare. Fiecare cont folosește exclusiv clinics/user-{UID} pentru fișe, calendar și audit. Profilul anterior rămâne lizibil numai de către titular. Fișele vechi din clinics/cabinet necesită atribuire explicită de către administrator înainte de migrare. Seed-ul este destinat emulatorului local.

Pentru build, furnizează configurația publică web prin VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_AUTH_DOMAIN și VITE_FIREBASE_API_KEY. Rulează `npm ci` și `npm run build -- --mode pages`, apoi publică fișierele generate din dist la rădăcina site-ului GitHub Pages. Verifică autentificarea și regăsirea unei fișe fictive în două sesiuni separate înainte de utilizare. Pentru date reale consultă VALIDARE-CABINET.md.

## Conectare Google Calendar

În proiectul Firebase activează furnizorul Google din Authentication și adaugă derselas.github.io în Authorized domains. În același proiect Google Cloud activează Google Calendar API. Configurează Google Auth Platform (branding, audience și data access) pentru calendar.app.created și calendar.calendarlist. În modul Testing adaugă utilizatorii de test. Pentru distribuție publică urmează cerințele Google de verificare OAuth.

În fișa pacientei selectează sarcina, conectează contul Google dorit și confirmă aliasul înainte de prima sincronizare. În timpul sesiunii conectate modificările de datare, culoare și încheiere actualizează calendarele asociate. După reautentificare reconectează Calendar pentru a prelua modificările restante. Doar evenimentele create de aplicație sunt actualizate. Tokenul Calendar este păstrat în memorie.

## Documente, colaborare și instrumente prenatale

Fișa pacientei include un checklist configurabil pe sarcină și planul de naștere. La consultații sunt disponibile HC, AC și FL în milimetri, cu identificator opțional al fătului. Șabloanele personale preiau observațiile, laboratorul, ecografia și planul. Coșul de recuperare din Paciente restaurează sarcina și afișarea consultațiilor și programărilor ei.

Publică firestore.rules după actualizare. Noile colecții sunt checklist și documents în cabinetul utilizatorului, templates pentru șabloane și shares la rădăcină pentru permisiunile individuale. Partajarea cere UID-ul exact al colegului (afișat în profil), o dată de expirare și dreptul read sau edit. Colegul deschide fișa din Paciente → Fișe primite de la colegi. Accesul expiră conform timpului serverului și poate fi revocat de proprietar. Ștergerea și recuperarea sunt rezervate proprietarului.

Stocarea documentelor este pusă pe pauză. Încărcarea, descărcarea și citirea metadatelor documentelor sunt scoase din aplicație. Configurația Storage rămâne disponibilă în istoricul proiectului pentru o eventuală reactivare. Datele deja existente în servicii rămân păstrate.

Validare locală cu Node 24, Java 21 și Chromium: npm run emulators (auth, firestore), npm run seed, npm run dev, apoi npm run test:care. Testele folosesc exclusiv emulatoarele și conturi/fișe fictive și verifică inclusiv accesul read/edit, expirarea și revocarea. Fișierele create anterior publicării Storage și datele serviciului real nu sunt accesate de aceste teste.

## Backup JSON

În Paciente → Backup total poți exporta sau importa întregul cont. În fișa pacientei → Backup pacientă exportul și importul sunt individuale. Fișierul include fișele, sarcinile (inclusiv cele șterse), consultațiile, programările, checklisturile și auditul. Backupul total include și profilul și șabloanele. Nu include parolele Authentication sau documentele din Storage, funcție pusă pe pauză.

Importul validează formatul CronoBebe v1, dimensiunea (maximum 20 MB și 10.000 înregistrări) și legăturile. Creează copii cu ID-uri noi, fără să înlocuiască fișele existente. Profilul poate fi înlocuit opțional. Partajările sunt copiate inactive și se reactivează explicit. Istoricul original este arhivat separat de auditul nou al importului. Fișierele conțin date medicale necriptate și trebuie păstrate în siguranță de utilizator.

Publică regulile din firestore.rules pentru colecția privată backupImports și subcolecția originalAudit. Un import întrerupt rămâne ascuns din lista de paciente; reîncărcarea aceluiași fișier îl reia, fără duplicarea rândurilor deja scrise. Același fișier finalizat nu poate fi importat din nou. Exportul este blocat cât timp există un import nefinalizat.

Testare: npm test, npm run test:rules și npm run test:backup (ultimele două cu emulatoarele pornite; testul de backup necesită și Vite la portul 3000).

© 2026 Negrea Danut. Toate drepturile rezervate.
