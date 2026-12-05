# Validare înainte de utilizarea în cabinet

Demo-ul folosește exclusiv date fictive. Testele tehnice nu constituie validare clinică sau o constatare de conformitate GDPR.

| Domeniu | Decizie și verificare cu clinica |
| --- | --- |
| Flux clinic | Medicul verifică anamneza, istoricul incomplet, medicația, afișarea alergiilor, metoda de datare, FIV, sarcinile multiple, rezultatele la închidere și rezumatul tipărit. Se stabilesc persoana care poate confirma DPN și procedura de corecție a unei consultații încheiate. |
| Acces | Se stabilesc titularii de cont, rolurile, autentificarea multifactor, expirarea sesiunilor, deconectarea pe dispozitive comune și revocarea accesului. Se verifică izolarea între cabinete și dezactivarea înscrierii publice la furnizorul de identitate de producție. |
| Găzduire | Se aleg regiunea, furnizorul, contractele și responsabilitățile. Se validează TLS, criptarea, secretele, accesul administrativ, separarea mediilor și procedura de incident. Emulatoarele locale nu sunt un mediu pentru fișe reale. |
| Retenție și audit | Clinica stabilește temeiurile de prelucrare, destinatarii, termenele pentru fișe, copii, exporturi și audit, precum și procedurile de acces, rectificare și ștergere. Se verifică logurile și protecția copiilor anterioare ale datelor din audit. |
| Backup | Se aleg frecvența, criptarea, separarea accesului, perioada de păstrare și pierderea maximă acceptată. Exportul local la oprirea emulatorului nu asigură singur o strategie de backup. |
| Restaurare | Se face un exercițiu documentat într-un mediu separat. Se verifică relațiile dintre paciente, sarcini, consultații și audit, regulile de acces, integritatea și timpul de recuperare. |
| PDF | Se verifică lizibilitatea pe imprimanta cabinetului, câmpurile necesare, accesul la descărcări și eliminarea copiilor temporare de pe dispozitive comune. |

## Referințe pentru discuția cu medicul

- NICE NG201, *Antenatal care*, recomandări privind anamneza și îngrijirea antenatală. [NICE](https://www.nice.org.uk/guidance/ng201/chapter/Recommendations)
- ACOG, AIUM și SMFM, *Methods for Estimating the Due Date*, Committee Opinion No. 700. [ACOG](https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2017/05/methods-for-estimating-the-due-date)
