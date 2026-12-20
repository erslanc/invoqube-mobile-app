# Invoqube mobile: funkcionalna specifikacija

| | |
|---|---|
| **Člani** | Erik Slanc |
| **Repozitorij** | https://github.com/erslanc/invoqube-mobile-app |
| **Platforma in orodja** | Android in iOS, React Native 0.88 + Expo SDK 58 (Expo Router, TypeScript); strežnik Django 5 + django-ninja, PostgreSQL 17, Redis |
| **Različica dokumenta** | 0.1, 20. 12. 2026 |

---

## 1. Uvod

### 1.1 Namen

Samostojni podjetniki in mala podjetja izdajajo račune, pa pogosto ne vedo, kateri so še neplačani ali zapadli. Invoqube mobile je izvorna aplikacija za Android in iOS, ki na telefonu omogoča izdajo računa, deljenje računa v PDF, spremljanje plačil in koledar terminov pri strankah. Uporablja isti strežnik in isti uporabniški račun kot spletna aplikacija Invoqube.

### 1.2 Uporabniki

| Vloga | Opis |
|---|---|
| Izdajatelj | Samostojni podjetnik ali zaposleni v malem podjetju, ki na terenu izda račun, ga pošlje stranki in preveri, kdo še ni plačal. |
| Stranka (posredno) | Prejemnik računa. Aplikacije ne uporablja, prejme le PDF, ki mu ga izdajatelj deli prek e-pošte ali sporočila. |

Aplikacija ima eno vlogo z dostopom: izdajatelj vidi in ureja samo svoje račune in termine.

### 1.3 Obseg

**Aplikacija omogoča:**

- registracijo, prijavo in odjavo z e-pošto in geslom;
- nadzorno ploščo s številom in zneski plačanih, odprtih in zapadlih računov;
- seznam računov z iskanjem po številki, stranki ali e-pošti in filtrom po statusu;
- ustvarjanje računa s postavkami, urejanje in brisanje osnutka;
- označitev računa kot plačanega;
- prenos računa v PDF in deljenje prek sistemskega okna za deljenje;
- analitiko prihodkov (skupaj, plačano, odprto, zapadlo, po mesecih, 5 najboljših strank);
- mesečni koledar terminov in rokov plačila ter dodajanje, urejanje in brisanje terminov;
- urejanje profila in poslovnih podatkov ter nalaganje profilne slike iz galerije.

**Izven obsega** (v tej različici aplikacija tega ne dela):

- pošiljanje računa stranki iz aplikacije in prehod statusa *draft* → *sent* (strežnik ga nima);
- samodejni prehod računa v status *overdue* po roku plačila;
- preklic računa (status *cancelled*);
- delo brez povezave: podatki se ne hranijo trajno na napravi;
- potisna obvestila, več valut (vsi zneski so v €), spletna plačila;
- obnovitev pozabljenega gesla in sprememba e-pošte.

### 1.4 Slovar pojmov

| Pojem | Pomen v tej aplikaciji |
|---|---|
| Račun (invoice) | Dokument s stranko, datumom izdaje, rokom plačila in vsaj eno postavko. Številka je oblike `INV-LLLL-NNNN` in jo dodeli strežnik. |
| Postavka | Vrstica računa: opis, količina (celo število > 0) in cena na enoto (> 0 €). |
| Osnutek (draft) | Račun v statusu `draft`. Samo osnutek je mogoče urejati in brisati. |
| Odprt račun (pending) | Račun v statusu `sent`. Na nadzorni plošči se imenuje *Pending*. |
| Zapadel račun (overdue) | Račun v statusu `overdue`. |
| Termin (appointment) | Dogovorjen obisk pri stranki: ime stranke, naslov, opis in začetni čas. |
| Dostopni žeton / osvežitveni žeton | JWT par, ki ga strežnik vrne ob prijavi. Dostopni velja 60 min, osvežitveni 7 dni. |
| Povezava PDF | Enkratni URL za prenos PDF, ki velja 60 s. |

---

## 2. Funkcionalne zahteve

**Prioritete (MoSCoW):** **Must**: brez tega aplikacija nima smisla. **Should**: pomembno. **Could**: dobrodošlo. **Won't**: zavestno izpuščeno.

Besedila sporočil so navedena tako, kot jih aplikacija izpiše (v angleščini).

### US-01: Prijava

**Kot** izdajatelj **želim** se prijaviti z e-pošto in geslom, **da** vidim svoje račune na telefonu.

**Prioriteta:** Must

```gherkin
Scenario: uspešna prijava
  Given uporabnik ima račun test@test.com z geslom testpass123
  When vnese e-pošto in geslo ter pritisne »Log in«
  Then se odpre zavihek Home z nadzorno ploščo
  And ob naslednjem zagonu aplikacije je uporabnik še vedno prijavljen

Scenario: napačno geslo
  Given uporabnik je na zaslonu za prijavo
  When vnese obstoječo e-pošto in napačno geslo ter pritisne »Log in«
  Then pod poljem se izpiše sporočilo strežnika »Unable to log in with provided credentials.«
  And uporabnik ostane na zaslonu za prijavo

Scenario: prazen vnos
  Given polje za e-pošto ali geslo je prazno
  Then gumb »Log in« je onemogočen
```

### US-02: Registracija

**Kot** nov izdajatelj **želim** ustvariti račun v aplikaciji, **da** lahko začnem izdajati račune brez spletne strani.

**Prioriteta:** Should

```gherkin
Scenario: uspešna registracija
  Given uporabnik je na zaslonu »Create account«
  When vnese ime, novo e-pošto, geslo z vsaj 6 znaki dvakrat enako, vklopi soglasje s pogoji in pritisne »Create account«
  Then je uporabnik takoj prijavljen in vidi zavihek Home

Scenario: gesli se ne ujemata
  Given uporabnik je izpolnil obrazec
  When se gesli razlikujeta in pritisne »Create account«
  Then se izpiše »Passwords do not match.« in zahteva se ne pošlje

Scenario: soglasje ni vklopljeno
  When uporabnik pritisne »Create account« brez vklopljenega soglasja
  Then se izpiše »Accept the Terms of Service and Privacy Policy.«

Scenario: e-pošta je že zasedena
  When uporabnik vnese e-pošto obstoječega računa
  Then se izpiše napaka, ki jo vrne strežnik, in uporabnik ostane na obrazcu
```

### US-03: Nadzorna plošča

**Kot** izdajatelj **želim** na enem zaslonu videti, koliko računov je plačanih, odprtih in zapadlih, **da** vem, koga moram opomniti.

**Prioriteta:** Must

```gherkin
Scenario: pregled stanja
  Given uporabnik ima 2 plačana, 2 odprta in 2 zapadla računa
  When odpre zavihek Home
  Then kartice kažejo »Total invoices« 6, »Paid« 2, »Pending« 2 in »Overdue« 2, vsaka z vsoto zneskov v €
  And pod naslovom »Recent invoices« so prvi 4 računi seznama

Scenario: prehod na filtriran seznam
  When uporabnik pritisne kartico »Overdue«
  Then se odpre zavihek Invoices s filtrom »overdue«

Scenario: ni povezave
  Given naprava nima povezave s strežnikom
  When uporabnik odpre zavihek Home
  Then se izpiše »Network request failed«
  And podatki, naloženi pred izgubo povezave, ostanejo prikazani
```

### US-04: Iskanje in filtriranje računov

**Kot** izdajatelj **želim** poiskati račun po številki, stranki ali e-pošti in filtrirati po statusu, **da** hitro najdem račun, o katerem me sprašuje stranka.

**Prioriteta:** Must

```gherkin
Scenario: iskanje po stranki
  Given seznam vsebuje račune za stranki »Acme« in »Beta«
  When uporabnik v iskalno polje vpiše »acme«
  Then so prikazani samo računi stranke Acme (iskanje ne loči velikih in malih črk)

Scenario: filter po statusu
  When uporabnik izbere filter »paid«
  Then so prikazani samo računi s statusom paid

Scenario: ni zadetkov
  When iskalni niz ne ustreza nobenemu računu
  Then se izpiše »Showing 0 of ‹N› invoices« in »No invoices match.«
```

### US-05: Ustvarjanje računa

**Kot** izdajatelj **želim** na terenu ustvariti račun s postavkami, **da** stranki račun izdam takoj po opravljenem delu.

**Prioriteta:** Must

```gherkin
Scenario: uspešno ustvarjanje
  Given uporabnik je na zaslonu »New invoice«
  And datum izdaje je danes, rok plačila je samodejno danes + 7 dni
  When vnese ime stranke, veljavno e-pošto, naslov in postavko »Consulting Services«, količina 2, cena 50
  Then je skupni znesek »€100.00«
  When pritisne gumb za shranjevanje
  Then strežnik vrne račun s številko INV-2026-NNNN v statusu draft
  And odpre se zaslon s podrobnostmi tega računa

Scenario: neveljavna e-pošta
  When uporabnik vnese e-pošto »ana@« in shrani
  Then se odpre opozorilo »Check the invoice« z besedilom »Enter a valid client email.«

Scenario: ni veljavne postavke
  When nobena postavka nima opisa, količine > 0 in cene > 0
  Then se izpiše »Add at least one item with a description, quantity and price.«

Scenario: napaka strežnika
  Given strežnik ni dosegljiv
  When uporabnik shrani veljaven račun
  Then se odpre opozorilo »Could not save invoice« in vnos ostane na zaslonu
```

### US-06: Podrobnosti računa

**Kot** izdajatelj **želim** videti vse podatke računa in njegov časovni potek, **da** stranki povem, kaj in do kdaj mora plačati.

**Prioriteta:** Must

```gherkin
Scenario: prikaz računa
  When uporabnik na seznamu pritisne račun
  Then vidi status, skupni znesek, stranko, postavke in časovnico »Invoice created«, »Invoice sent« in »Payment received« (pri zapadlem »Payment overdue«)

Scenario: račun drugega uporabnika
  Given račun z id 99 pripada drugemu uporabniku
  When aplikacija zahteva /api/invoices/99
  Then strežnik vrne 404 in na zaslonu se izpiše napaka
```

### US-07: Urejanje osnutka

**Kot** izdajatelj **želim** popraviti datume in postavke osnutka, **da** pred pošiljanjem odpravim napako.

**Prioriteta:** Should

```gherkin
Scenario: urejanje osnutka
  Given račun je v statusu draft
  When uporabnik pritisne »Edit invoice«, spremeni ceno postavke in shrani
  Then podrobnosti kažejo novi skupni znesek
  And podatki o stranki so pri urejanju samo za branje

Scenario: račun ni osnutek
  Given račun je v statusu sent
  Then gumba »Edit invoice« ni
  And če uporabnik odpre urejanje neposredno, se izpiše »Only draft invoices can be edited. This invoice is sent.«
```

### US-08: Brisanje osnutka

**Kot** izdajatelj **želim** izbrisati osnutek, ki ga ne potrebujem, **da** seznam ostane pregleden.

**Prioriteta:** Should

```gherkin
Scenario: brisanje s potrditvijo
  Given račun INV-2026-0007 je v statusu draft
  When uporabnik pritisne »Delete invoice«
  Then se odpre opozorilo »Delete invoice?« z besedilom »INV-2026-0007 will be deleted. This cannot be undone.«
  When potrdi
  Then se vrne na prejšnji zaslon in računa ni več na seznamu

Scenario: preklic
  When uporabnik v opozorilu izbere preklic
  Then račun ostane nespremenjen
```

### US-09: Označitev plačila

**Kot** izdajatelj **želim** označiti račun kot plačan, ko dobim denar, **da** nadzorna plošča in analitika kažeta pravo stanje.

**Prioriteta:** Must

```gherkin
Scenario: označitev plačila
  Given račun je v statusu sent ali overdue
  When uporabnik pritisne »Mark as paid«
  Then status računa je paid in časovnica kaže »Payment received«

Scenario: že plačan račun
  Given račun je v statusu paid
  Then gumba »Mark as paid« ni
```

### US-10: Deljenje računa v PDF

**Kot** izdajatelj **želim** račun v PDF deliti prek e-pošte ali sporočila, **da** ga stranka prejme takoj.

**Prioriteta:** Must

```gherkin
Scenario: deljenje PDF
  Given uporabnik je na podrobnostih računa INV-2026-0007
  When pritisne »Share PDF«
  Then aplikacija prenese datoteko INV-2026-0007.pdf in odpre sistemsko okno za deljenje

Scenario: prenos ne uspe
  Given strežnik ni dosegljiv ali je povezava potekla (več kot 60 s)
  When uporabnik pritisne »Share PDF«
  Then se odpre opozorilo z opisom napake in okno za deljenje se ne odpre
```

### US-11: Analitika

**Kot** izdajatelj **želim** videti prihodke po mesecih in najboljše stranke, **da** ocenim, kako posluje moje podjetje.

**Prioriteta:** Should

```gherkin
Scenario: prikaz analitike
  When uporabnik odpre zavihek Analytics
  Then vidi »Total revenue«, »Paid revenue«, »Pending revenue«, »Overdue revenue«,
       porazdelitev statusov, 5 strank z največ plačanimi zneski in mesečne plačane prihodke

Scenario: uporabnik še nima računov
  Given uporabnik nima nobenega računa
  When odpre zavihek Analytics
  Then so vsi zneski »€0.00« in seznama strank in mesecev sta prazna
```

### US-12: Koledar terminov in rokov

**Kot** izdajatelj **želim** na mesečnem koledarju videti termine in roke plačil, **da** načrtujem teden.

**Prioriteta:** Should

```gherkin
Scenario: izbira dneva
  Given 15. dan v mesecu ima en termin ob 10:00 in en račun z rokom plačila
  When uporabnik na koledarju pritisne 15
  Then pod koledarjem sta prikazana termin z uro 10:00 in račun s tem rokom
  And dan na koledarju ima dve barvni piki

Scenario: menjava meseca
  When uporabnik pritisne puščico naprej
  Then koledar prikaže naslednji mesec

Scenario: ni povezave
  When nalaganje terminov ne uspe
  Then se nad koledarjem izpiše napaka, koledar pa ostane uporaben za izbiro dni
```

### US-13: Dodajanje termina

**Kot** izdajatelj **želim** dodati termin pri stranki za izbrani dan, **da** ne pozabim na obisk.

**Prioriteta:** Should

```gherkin
Scenario: nov termin
  Given uporabnik je na koledarju izbral 15. 1. 2027
  When pritisne »+ New«
  Then obrazec ima privzeti čas 15. 1. 2027 ob 9:00
  When vnese ime stranke in shrani
  Then se termin prikaže na koledarju na izbrani dan

Scenario: napaka pri shranjevanju
  Given strežnik vrne napako
  When uporabnik shrani termin
  Then se odpre opozorilo z opisom napake in vnos ostane na zaslonu
```

### US-14: Urejanje in brisanje termina

**Kot** izdajatelj **želim** prestaviti ali izbrisati termin, **da** koledar ustreza dogovoru s stranko.

**Prioriteta:** Should

```gherkin
Scenario: prestavitev termina
  When uporabnik odpre termin, spremeni čas in shrani
  Then je termin na koledarju na novem dnevu

Scenario: brisanje termina
  When uporabnik pritisne brisanje
  Then se odpre opozorilo »Delete appointment?« z besedilom »The appointment with ‹stranka› will be deleted.«
  When potrdi
  Then termina ni več na koledarju
```

### US-15: Profil in profilna slika

**Kot** izdajatelj **želim** urediti osebne in poslovne podatke ter dodati profilno sliko, **da** so podatki na računih pravilni.

**Prioriteta:** Could

```gherkin
Scenario: sprememba podatkov in slike
  Given uporabnik je na zavihku Account
  When pritisne »Edit«, spremeni »VAT number«, izbere sliko z »Change photo« in pritisne »Save changes«
  Then so prikazani novi podatki in nova slika

Scenario: uporabnik prekliče izbiro slike
  When v izbirniku slik pritisne preklic
  Then slika ostane nespremenjena

Scenario: shranjevanje ne uspe
  When strežnik vrne napako
  Then se odpre opozorilo »Could not update profile« in vneseni podatki ostanejo v obrazcu
```

### US-16: Odjava in potek seje

**Kot** izdajatelj **želim** se odjaviti, **da** na deljeni napravi nihče ne vidi mojih računov.

**Prioriteta:** Must

```gherkin
Scenario: odjava
  When uporabnik na zavihku Account pritisne »Log out«
  Then se žetona izbrišeta z naprave in odpre se zaslon za prijavo

Scenario: potek osvežitvenega žetona
  Given osvežitveni žeton je potekel (po 7 dneh)
  When aplikacija pošlje katerokoli zahtevo
  Then se žetona izbrišeta, odpre se zaslon za prijavo in izpiše se »Session expired. Please log in again.«
```

### Won't (zavestno izpuščeno)

- Pošiljanje računa stranki iz aplikacije (*draft* → *sent*): strežnik nima te končne točke. Stranki račun pošljemo s US-10.
- Samodejni prehod v *overdue*: zahteva periodično opravilo na strežniku (Celery je nameščen, a ni v uporabi).
- Preklic računa: strežnik ga ne omogoča.
- Delo brez povezave in sinhronizacija: podatki so na strežniku, lokalna baza bi zahtevala reševanje konfliktov.
- Potisna obvestila o zapadlih računih: odvisno od samodejnega prehoda v *overdue*.

---

## 3. Nefunkcionalne zahteve

| Oznaka | Kategorija | Zahteva | Kako preverimo |
|---|---|---|---|
| NFR-01 | Zmogljivost | Seznam 200 računov se prikaže v manj kot 2 s od odprtja zavihka Invoices (simulator iPhone 17 (iOS 26.4) na MacBook Pro M1 Pro, strežnik v Dockerju na istem računalniku, aplikacija v Expo Go (razvojna gradnja)). Seznam uporablja `FlatList`, odgovor `GET /api/invoices/` z 200 računi traja manj kot 100 ms. | Merjeno 20. 12. 2026: uporabnik z 200 računi, zavihek odprt z deep linkom, posnetki zaslona vsakih ~180 ms. Napis »Showing 200 of 200 invoices« je bil viden po največ 0,53 s. API: 10 zahtev s `curl`, povprečje 0,02 s (88 KB). |
| NFR-02 | Zmogljivost | Filter po statusu ali iskanje ne pošlje zahteve na strežnik, saj filtriranje poteka na napravi. Ob menjavi filtra iz »Overdue« v »All« pri 200 računih se seznam posodobi v manj kot 1 s (enake naprave in pogoji kot NFR-01). | Pregled kode (`(tabs)/invoices.tsx`). Merjeno 20. 12. 2026, 3 ponovitve s posnetki zaslona: seznam posodobljen po največ 0,35 s, 0,55 s in 0,49 s. Odziva iskalnega polja na posamezen znak nismo merili. |
| NFR-03 | Varnost (MASVS-STORAGE) | Dostopni in osvežitveni žeton sta shranjena samo v `expo-secure-store` (iOS Keychain, Android Keystore), nikoli v `AsyncStorage` ali datotekah. | Pregled kode `mobile/src/lib/api.ts`. |
| NFR-04 | Varnost (MASVS-AUTH) | Vsaka zahteva na poslovni API ima glavo `Authorization: Bearer`. Ob odgovoru 401 aplikacija žeton osveži največ enkrat; če osvežitev ne uspe, uporabnika odjavi. Strežnik vrne 404 za račune in termine drugih uporabnikov. | Pregled kode, testi `billing/tests.py` in `scheduling/tests.py`. |
| NFR-05 | Varnost (MASVS-NETWORK) | V produkciji vsa komunikacija s strežnikom poteka prek HTTPS (nginx). V razvoju je dovoljen HTTP samo do naslova v lokalnem omrežju. | `EXPO_PUBLIC_API_URL` produkcijske gradnje se začne s `https://`. |
| NFR-06 | Varnost (MASVS-PLATFORM) | Povezava za PDF je enkratna in velja 60 s; prenos s porabljenim ali poteklim žetonom vrne 403. | Ponoven prenos istega URL vrne 403. |
| NFR-07 | Dostopnost | Dotikalne površine so velike vsaj 44 × 44 pt (iOS) oziroma 48 × 48 dp (Android); dnevi v koledarju imajo višino najmanj 44, gumbi v glavi `hitSlop` 8. Gumbi imajo `accessibilityRole="button"`, slike `accessibilityLabel`. | Pregled kode, Accessibility Inspector (iOS) in Accessibility Scanner (Android). |
| NFR-08 | Združljivost | Aplikacija deluje na najnižjih različicah Androida in iOS, ki ju podpira Expo SDK 58, in na telefonih s širino zaslona od 360 dp. Usmeritev je samo pokončna. | Ročni test v simulatorju iPhone 17 (iOS 26.4) in na telefonu z Androidom prek Expo Go. |
| NFR-09 | Zanesljivost | Brez povezave aplikacija ne preneha delovati: prikaže napako (npr. »Network request failed«), podatki, naloženi pred izgubo povezave, pa ostanejo na zaslonu. Ob vrnitvi na zaslon in s potegom navzdol se podatki naložijo znova. | Ročni test z vklopljenim letalskim načinom. |
| NFR-10 | Zanesljivost | Vnos v obrazcu računa ali termina se ob napaki strežnika ne izgubi. | Ročni test: ustavimo strežnik in shranimo obrazec. |
| NFR-11 | Vzdrževanje | `npm run typecheck` se izvede brez napak. | Ukaz v mapi `mobile/`. |

### 3.1 Osebni podatki in dovoljenja

| Podatek ali dovoljenje | Zakaj ga potrebujemo | Kdaj ga zahtevamo | Kje je shranjen |
|---|---|---|---|
| E-pošta, ime, telefon in poslovni podatki uporabnika | Prijava in podatki izdajatelja na računu | Ob registraciji in urejanju profila | Strežnik (PostgreSQL) |
| Ime, e-pošta in naslov stranke | Podatki prejemnika na računu in terminu | Ob ustvarjanju računa ali termina | Strežnik (PostgreSQL) |
| Profilna slika (dostop do fotografij) | Profilna slika uporabnika | Ko uporabnik pri urejanju profila pritisne »Change photo«. Aplikacija uporablja sistemski izbirnik slik; besedilo za iOS: »Invoqube uses your photos to set your profile picture.« | Strežnik (`uploads/avatars`) |
| JWT žetona | Ohranjanje prijave | Ob prijavi ali registraciji | Naprava, `expo-secure-store` |
| PDF računa | Deljenje stranki | Ob pritisku »Share PDF« | Začasni predpomnilnik aplikacije (`Paths.cache`), sistem ga lahko izbriše |

Aplikacija ne uporablja lokacije, kamere, mikrofona (`microphonePermission: false`) ali stikov.

---

## 4. Uporabniški vmesnik

### 4.1 Tok zaslonov

```mermaid
flowchart LR
    L[Prijava] -->|Create one| R[Registracija]
    R -->|Sign in| L
    L -->|uspešna prijava| T
    R -->|uspešna registracija| T
    subgraph T[Zavihki]
        H[Home]
        I[Invoices]
        A[Analytics]
        S[Schedule]
        AC[Account]
    end
    H -->|Create invoice| N[Nov račun]
    H -->|kartica Pending / Overdue| I
    H -->|račun| D[Podrobnosti računa]
    I -->|+ New| N
    I -->|račun| D
    N -->|shrani| D
    D -->|Edit invoice| E[Urejanje računa]
    E -->|shrani| D
    D -->|Delete invoice| I
    S -->|+ New| NA[Nov termin]
    S -->|termin| EA[Urejanje termina]
    S -->|račun| D
    NA -->|shrani| S
    EA -->|shrani / izbriši| S
    AC -->|Log out| L
```

### 4.2 Zasloni

Slike so posnetki zaslona aplikacije v simulatorju iPhone 17 (iOS) s testnimi podatki ukaza `seed`. Modri gumb z zobnikom zgoraj desno je razvojni meni Expo Go in ni del aplikacije. Posnetek kaže vrh zaslona; elementi, ki so nižje, so našteti v opisu. Zaslona Prijava in Registracija sta za zdaj žična skica (SVG), ker sta vidna samo odjavljenemu uporabniku.

#### Prijava

![Prijava](img/prijava.svg)

E-pošta, geslo, gumb »Log in« in povezava na registracijo. **Pokriva:** US-01

#### Registracija

![Registracija](img/registracija.svg)

Ime, e-pošta, ime podjetja in telefon (neobvezno), geslo dvakrat, stikalo za soglasje, gumb »Create account«. **Pokriva:** US-02

#### Home (nadzorna plošča)

![Home](img/home.png)

Hitra dejanja (Create invoice, All invoices, Analytics), štiri kartice s številom in vsoto računov po statusu, prvi 4 računi seznama pod »Recent invoices«. Poteg navzdol osveži. **Pokriva:** US-03

#### Invoices (seznam računov)

![Invoices](img/invoices.png)

Iskalno polje, filtri all / draft / sent / paid / overdue, seznam kartic računov (številka, stranka, znesek, status v barvi), »+ New« v glavi. **Pokriva:** US-04

#### Nov račun in urejanje računa

![Nov račun](img/nov-racun.png)

Kartice Client, Dates in Items, predlogi opisov postavk, sprotni skupni znesek. Pri urejanju so podatki stranke samo za branje. **Pokriva:** US-05, US-07

#### Podrobnosti računa

![Podrobnosti računa](img/podrobnosti-racuna.png)

Status, skupni znesek, stranka, postavke, časovnica, gumbi (nižje na zaslonu) »Share PDF«, »Mark as paid«, pri osnutku še »Edit invoice« in »Delete invoice«. **Pokriva:** US-06, US-08, US-09, US-10

#### Analytics

![Analytics](img/analytics.png)

Štiri kartice prihodkov, porazdelitev statusov, 5 najboljših strank in mesečni prihodki v obliki vodoravnih stolpcev. **Pokriva:** US-11

#### Schedule (koledar)

![Schedule](img/schedule.png)

Mesečni koledar s pikami (vijolična: termin, barva statusa: rok računa), puščici za mesec, seznam terminov in računov izbranega dne, »+ New« v glavi. **Pokriva:** US-12

#### Nov termin in urejanje termina

![Termin](img/termin.png)

Ime stranke, naslov, opis, izbirnik datuma in ure, gumb za shranjevanje, pri urejanju še brisanje. **Pokriva:** US-13, US-14

#### Account

![Account](img/account.png)

Profilna slika ali začetnica, e-pošta, kartici »Personal information« in »Business details«, »Edit« v glavi, »Save changes« in »Log out«. **Pokriva:** US-15, US-16

---

## 5. Arhitektura

### 5.1 Kontekst (C4, raven 1)

```mermaid
flowchart TB
    U([Izdajatelj]) -->|izda račune, deli PDF, ureja termine| APP[Invoqube mobile<br/>mobilna aplikacija]
    U -->|isti račun| WEB[Invoqube splet<br/>Next.js]
    APP -->|HTTPS / JSON + JWT| API[Invoqube strežnik<br/>Django API]
    WEB -->|HTTPS / JSON + JWT| API
    APP -->|sistemsko okno za deljenje| SHARE[E-pošta / sporočila na napravi]
    SHARE -->|PDF računa| K([Stranka])
```

### 5.2 Vsebniki (C4, raven 2)

```mermaid
flowchart LR
    APP[Invoqube mobile<br/>Expo / React Native] -->|HTTPS / JSON| NGX[nginx<br/>obratni posrednik]
    WEB[Spletna aplikacija<br/>Next.js :3000] --> NGX
    NGX -->|/api/, /uploads/| BE[Django + gunicorn :8000<br/>DRF auth + django-ninja]
    BE --> DB[(PostgreSQL 17)]
    BE --> RD[(Redis<br/>predpomnilnik analitike)]
    BE -->|WeasyPrint| PDF[Izris PDF]
    APP --> SS[(expo-secure-store<br/>JWT žetona)]
    APP --> FC[(Predpomnilnik datotek<br/>PDF za deljenje)]
```

Aplikacija ne uporablja zunanjih storitev tretjih oseb. Vsi podatki gredo prek lastnega strežnika.

### 5.3 Plasti aplikacije

```mermaid
flowchart LR
    UI[Zasloni<br/>src/app/** + src/components] --> ST[Stanje<br/>useApi, useState, SessionProvider]
    ST --> R[Odjemalec API<br/>src/lib/api.ts]
    R --> L[(expo-secure-store)]
    R --> N[REST API<br/>fetch]
```

Zasloni so datoteke v `src/app/` (Expo Router: sklad za prijavo in podrobnosti, spodnji zavihki v `(tabs)/`), skupni gradniki (`ui.tsx`, `InvoiceForm`, `AppointmentForm`, `DateField`, `DateTimeField`) so v `src/components/`. Stanje zaslona hranijo React hooki: `useApi` naloži končno točko GET ob vsakem prihodu na zaslon in ob potegu navzdol, `SessionProvider` (`src/lib/session.tsx`) hrani stanje prijave in z `Stack.Protected` preklaplja med zasloni za prijavo in aplikacijo. Vlogo repozitorija ima `src/lib/api.ts`: shrani žetona v `expo-secure-store`, doda glavo `Bearer`, ob 401 enkrat osveži žeton in napake strežnika pretvori v `ApiError` z berljivim sporočilom. Oddaljeni vir je `fetch` na `EXPO_PUBLIC_API_URL`. Lokalne baze ni. Za PDF in deljenje se uporabljata `expo-file-system` in `expo-sharing`, za sliko `expo-image-picker`, za izbiro datuma `@react-native-community/datetimepicker`, za ikone `expo-symbols` (SF Symbols / Material Symbols).

---

## 6. Podatkovni model

Podatki so v relacijski bazi PostgreSQL na strežniku. Spodaj so entitete, ki jih uporablja mobilna aplikacija.

```mermaid
erDiagram
    USER ||--o{ INVOICE : "ustvari"
    USER ||--o{ APPOINTMENT : "ima"
    INVOICE ||--|{ INVOICE_ITEM : "vsebuje"
    INVOICE ||--o{ INVOICE_PDF_TOKEN : "ima"
    USER {
        uuid id PK
        string email UK
        string name
        string avatar
        string business_name
        string vat_number
    }
    INVOICE {
        int id PK
        string invoice_number UK
        string client_name
        string client_email
        string client_address
        date issue_date
        date due_date
        string status
        uuid created_by FK
    }
    INVOICE_ITEM {
        int id PK
        int invoice FK
        string description
        int quantity
        decimal unit_price
    }
    APPOINTMENT {
        int id PK
        uuid owner FK
        string client_name
        text client_address
        text description
        datetime starts_at
    }
    INVOICE_PDF_TOKEN {
        int id PK
        uuid token UK
        int invoice FK
        datetime expires_at
        datetime used_at
    }
```

### User

| Atribut | Tip | Obvezen | Opis |
|---|---|---|---|
| id | UUID | da | Primarni ključ, v JWT kot trditev `user_id` |
| email | string | da | Enolična, uporablja se za prijavo, ni je mogoče spremeniti |
| name | string(255) | ne | Polno ime |
| description | string(255) | ne | Kratek opis |
| avatar | slika | ne | Profilna slika v `uploads/avatars`, aplikacija dobi `avatar_url` |
| business_name | string(255) | ne | Ime podjetja |
| vat_number | string(50) | ne | Davčna številka |
| registration_number | string(50) | ne | Matična številka |
| address, city, postal_code, country | string | ne | Naslov podjetja |
| phone | string(50) | ne | Telefon |

### Invoice

| Atribut | Tip | Obvezen | Opis |
|---|---|---|---|
| id | int | da | Primarni ključ |
| invoice_number | string(50) | da | `INV-LLLL-NNNN`, dodeli strežnik, ni urejljiva |
| client_name | string(50) | da | Ime stranke |
| client_email | e-pošta | da | E-pošta stranke |
| client_address | string(50) | da | Naslov stranke |
| issue_date | date | da | Datum izdaje, privzeto danes |
| due_date | date | da | Rok plačila, ne prej kot `issue_date` |
| status | enum | da | `draft`, `sent`, `paid`, `overdue`, `cancelled`; privzeto `draft` |
| created_by | UUID (FK) | da | Lastnik; strežnik vrača samo lastnikove račune |
| total_amount | decimal | izračunan | Vsota `quantity × unit_price` postavk, ni shranjen |
| created_at, updated_at | datetime | da | Časovna žiga |

### InvoiceItem

| Atribut | Tip | Obvezen | Opis |
|---|---|---|---|
| id | int | da | Primarni ključ |
| invoice | int (FK) | da | Račun; ob brisanju računa se izbriše |
| description | string(255) | da | Opis storitve |
| quantity | int > 0 | da | Količina |
| unit_price | decimal(10, 2) | da | Cena na enoto v €; API jo vrača kot niz |

### Appointment

| Atribut | Tip | Obvezen | Opis |
|---|---|---|---|
| id | int | da | Primarni ključ |
| owner | UUID (FK) | da | Lastnik |
| client_name | string(255) | da | Ime stranke |
| client_address | text | ne | Naslov obiska |
| description | text | ne | Opis dela |
| starts_at | datetime | da | ISO 8601 z odmikom od UTC |

### InvoicePDFToken

| Atribut | Tip | Obvezen | Opis |
|---|---|---|---|
| token | UUID | da | Enkratni žeton v URL za prenos |
| invoice | int (FK) | da | Račun |
| expires_at | datetime | da | Čas nastanka + 60 s |
| used_at | datetime | ne | Nastavi se ob prvem prenosu |

### Podatki na napravi

| Ključ / datoteka | Shramba | Vsebina |
|---|---|---|
| `access_token` | `expo-secure-store` | Dostopni JWT (60 min) |
| `refresh_token` | `expo-secure-store` | Osvežitveni JWT (7 dni) |
| `‹invoice_number›.pdf` | `Paths.cache` | Zadnji preneseni PDF računa, prepiše se ob naslednjem prenosu |

**Hramba:** Glavni vir vseh poslovnih podatkov je strežnik. Aplikacija hrani na napravi samo žetona in začasni PDF, podatki na zaslonih so le v pomnilniku. Konfliktov zato ni; ob hkratnem urejanju na spletu in telefonu velja zadnji zapis. Urejati je mogoče samo osnutke.

---

## 7. Zunanji vmesniki

Aplikacija ne uporablja API-jev tretjih oseb, samo lasten strežnik Invoqube. Poslovne končne točke (django-ninja) so samodejno opisane v OpenAPI na `/api/openapi.json`, z interaktivno dokumentacijo na `/api/docs`. Končne točke za prijavo (dj-rest-auth) so opisane spodaj.

### 7.1 Invoqube API

| | |
|---|---|
| **Namen** | Prijava, računi, analitika, termini, profil |
| **Dokumentacija** | `/api/docs` na strežniku; `CLAUDE.md` v repozitoriju |
| **Avtentikacija** | JWT (simplejwt) v glavi `Authorization: Bearer ‹access›`; brez avtentikacije samo prijava, registracija, osvežitev in prenos PDF z enkratnim žetonom |
| **Omejitve** | Dostopni žeton 60 min, osvežitveni 7 dni (ni rotacije); povezava PDF 60 s, enkratna; analitika je v predpomnilniku 5 min in se počisti ob vsaki spremembi računa |

| Metoda in pot | Uporaba v aplikaciji |
|---|---|
| `POST /api/auth/login/`, `POST /api/auth/register/` | US-01, US-02: vrne `{access, refresh}` |
| `POST /api/auth/token/refresh/` | Osvežitev dostopnega žetona ob 401 |
| `GET /api/auth/{id}/`, `POST /api/auth/edit/` (multipart) | US-15 |
| `GET /api/invoices/` | US-03, US-04, US-12 |
| `POST /api/invoices/new/` | US-05 |
| `GET` / `PUT` / `DELETE /api/invoices/{id}` | US-06, US-07, US-08 |
| `POST /api/invoices/{id}/mark-paid` | US-09 |
| `GET /api/invoices/{id}/pdf-link`, `GET /api/invoices/{id}/pdf/download?token=…` | US-10 |
| `GET /api/analytics/` | US-11 |
| `GET` / `POST /api/appointments/`, `GET` / `PUT` / `DELETE /api/appointments/{id}` | US-12, US-13, US-14 |

**Zahteva (ustvarjanje računa):**

```http
POST /api/invoices/new/
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{
  "client_name": "Acme d.o.o.",
  "client_email": "racuni@acme.si",
  "client_address": "Tržaška 25, Ljubljana",
  "issue_date": "2026-12-20",
  "due_date": "2026-12-27",
  "items": [{ "description": "Consulting Services", "quantity": 2, "unit_price": 50 }]
}
```

**Odgovor** (samo polja, ki jih uporabljamo):

```json
{
  "id": 42,
  "invoice_number": "INV-2026-0042",
  "client_name": "Acme d.o.o.",
  "client_email": "racuni@acme.si",
  "client_address": "Tržaška 25, Ljubljana",
  "issue_date": "2026-12-20",
  "due_date": "2026-12-27",
  "status": "draft",
  "total_amount": "100.00",
  "items": [{ "id": 77, "description": "Consulting Services", "quantity": 2, "unit_price": "50.00", "total": "100.00" }]
}
```

**Zahteva (povezava PDF):**

```http
GET /api/invoices/42/pdf-link
Authorization: Bearer eyJhbGciOi...
```

```json
{ "url": "https://‹strežnik›/api/invoices/42/pdf/download?token=6f1c…" }
```

**Napake:**

- **401**: aplikacija enkrat osveži žeton in ponovi zahtevo. Če osvežitev ne uspe, izbriše žetona, odpre prijavo in izpiše »Session expired. Please log in again.«
- **400** (npr. »Only draft invoices can be edited«, »Invoice is already marked as paid«) in **404**: aplikacija izpiše polje `detail` iz odgovora; pri napakah polj (dj-rest-auth) prvo sporočilo polja.
- **403** pri prenosu PDF (»Token expired or used«): opozorilo, uporabnik znova pritisne »Share PDF«.
- **5xx** ali odgovor, ki ni JSON: »Request failed (‹status›)«.
- **Brez povezave**: `fetch` vrže napako »Network request failed«, ki jo zaslon izpiše; prej naloženi podatki ostanejo prikazani.

### API-ji naprave

| API | Dovoljenje | Za kaj |
|---|---|---|
| Varna shramba (Keychain / Keystore) prek `expo-secure-store` | brez | Shranjevanje JWT žetonov |
| Sistemski izbirnik slik prek `expo-image-picker` | dostop do fotografij (`NSPhotoLibraryUsageDescription` na iOS); na Androidu sistemski izbirnik brez dovoljenja | Profilna slika |
| Datotečni sistem prek `expo-file-system` | brez (predpomnilnik aplikacije) | Začasna datoteka PDF |
| Okno za deljenje prek `expo-sharing` | brez | Deljenje PDF |
| Izbirnik datuma in ure (`@react-native-community/datetimepicker`) | brez | Datumi računa, čas termina |

---

## 8. Dinamika

### 8.1 Prijava in osvežitev žetona

```mermaid
sequenceDiagram
    actor U as Izdajatelj
    participant A as Aplikacija
    participant SS as SecureStore
    participant S as Strežnik
    U->>A: e-pošta + geslo, »Log in«
    A->>S: POST /api/auth/login/
    alt uspeh
        S-->>A: 200 {access, refresh}
        A->>SS: shrani žetona
        A-->>U: zavihek Home
    else napačni podatki
        S-->>A: 400 {non_field_errors}
        A-->>U: sporočilo pod obrazcem
    else ni povezave
        A-->>U: »Network request failed«
    end
    Note over A,S: Pozneje, ko dostopni žeton poteče
    A->>S: GET /api/invoices/ (Bearer access)
    S-->>A: 401
    A->>S: POST /api/auth/token/refresh/
    alt osvežitev uspe
        S-->>A: 200 {access}
        A->>SS: shrani nov access
        A->>S: GET /api/invoices/ (nov access)
        S-->>A: 200 [računi]
        A-->>U: seznam računov
    else osvežitveni žeton potekel
        S-->>A: 401
        A->>SS: izbriši žetona
        A-->>U: zaslon za prijavo, »Session expired. Please log in again.«
    end
```

### 8.2 Ustvarjanje računa

```mermaid
sequenceDiagram
    actor U as Izdajatelj
    participant A as Aplikacija
    participant S as Strežnik
    participant DB as PostgreSQL
    U->>A: izpolni obrazec, shrani
    A->>A: preveri stranko, e-pošto, datume, postavke
    alt vnos neveljaven
        A-->>U: »Check the invoice« + razlog
    else vnos veljaven
        A->>S: POST /api/invoices/new/
        alt uspeh
            S->>DB: Invoice (številka INV-LLLL-NNNN) + postavke
            S->>S: počisti predpomnilnik analitike
            S-->>A: 200 Invoice
            A-->>U: podrobnosti novega računa
        else napaka ali ni povezave
            S-->>A: 4xx / 5xx / napaka omrežja
            A-->>U: »Could not save invoice« + razlog, vnos ostane
        end
    end
```

### 8.3 Deljenje računa v PDF

```mermaid
sequenceDiagram
    actor U as Izdajatelj
    participant A as Aplikacija
    participant S as Strežnik
    participant OS as Okno za deljenje
    U->>A: »Share PDF«
    A->>S: GET /api/invoices/{id}/pdf-link (Bearer)
    S-->>A: {url} z enkratnim žetonom (60 s)
    A->>S: GET /api/invoices/{id}/pdf/download?token=…
    alt žeton veljaven
        S->>S: označi žeton kot porabljen, izriši PDF (WeasyPrint)
        S-->>A: application/pdf
        A->>A: shrani INV-….pdf v predpomnilnik
        A->>OS: shareAsync(pdf)
        OS-->>U: izbira aplikacije (e-pošta, sporočila …)
    else žeton potekel ali porabljen
        S-->>A: 403 »Token expired or used«
        A-->>U: opozorilo z napako
    end
```

### 8.4 Stanja: račun

```mermaid
stateDiagram-v2
    [*] --> draft : ustvari (US-05)
    draft --> draft : uredi (US-07)
    draft --> [*] : izbriši (US-08)
    draft --> sent : pošlji (ni v aplikaciji, le seed ali Django admin)
    sent --> overdue : rok potekel (ni samodejno)
    draft --> paid : Mark as paid (US-09)
    sent --> paid : Mark as paid (US-09)
    overdue --> paid : Mark as paid (US-09)
    paid --> [*]
    cancelled --> [*]
```

Urejati in brisati je mogoče samo `draft`. »Mark as paid« je na voljo v vseh stanjih razen `paid` in `cancelled`. Prehodov v `sent`, `overdue` in `cancelled` mobilna aplikacija ne sproži (glej Won't).

### 8.5 Algoritem: skupni znesek in privzeti rok računa

- **Vhod:** seznam postavk `{opis: niz, količina: niz, cena: niz}`, datum izdaje `LLLL-MM-DD`.
- **Izhod:** skupni znesek v € (število, prikaz z 2 decimalkama), privzeti rok plačila `LLLL-MM-DD`, seznam veljavnih postavk za pošiljanje.
- **Pravilo:**
  ```
  vrstica(p)   = (parseInt(p.količina) ali 0) × (parseFloat(p.cena) ali 0)
  skupaj       = Σ vrstica(p) po vseh postavkah
  veljavne     = postavke, kjer opis.trim() ≠ "" in količina > 0 in cena > 0
  rok          = datum_izdaje + 7 dni (ob vsaki spremembi datuma izdaje)
  ```
  Strežnik izračuna `total_amount` neodvisno iz shranjenih postavk; na zaslonu podrobnosti se prikaže strežniška vrednost.
- **Robni primeri:** prazna količina ali cena šteje kot 0; neveljavne postavke se ne pošljejo; brez veljavne postavke se račun ne shrani; rok pred datumom izdaje ni dovoljen (izbirnik ima `minimumDate`, obrazec preveri še enkrat); datum se obravnava kot lokalni koledarski dan, ne kot UTC.
- **Primer:** postavki 2 × 50 in 3 × 19,90 ter prazna vrstica: skupaj = 100,00 + 59,70 + 0 = **€159.70**, pošljeta se 2 postavki. Datum izdaje 2026-12-28 da rok **2027-01-04**.

### 8.6 Algoritem: zneski v analitiki

- **Vhod:** vsi računi uporabnika s statusi in postavkami.
- **Izhod:** `paid_revenue`, `pending_revenue`, `overdue_revenue`, `total_revenue` (€, število), mesečni prihodki in 5 najboljših strank.
- **Pravilo:**
  ```
  paid_revenue    = Σ total_amount računov s statusom paid
  overdue_revenue = Σ total_amount računov s statusom overdue
  pending_revenue = Σ total_amount računov s statusom sent ali overdue
  total_revenue   = paid_revenue + pending_revenue
  po mesecih      = plačani računi, združeni po mesecu datuma izdaje
  top_clients     = plačani računi, združeni po imenu stranke, padajoče, prvih 5
  ```
  Osnutki in preklicani računi niso všteti. Rezultat je na strežniku v predpomnilniku 5 min in se počisti ob vsaki spremembi računa ali postavke.
- **Robni primeri:** brez računov so vsi zneski 0 in seznama prazna.
- **Primer:** plačan 100 €, odprt 50 €, zapadel 30 €, osnutek 999 €: paid = 100, overdue = 30, pending = 80, total = **180 €**.

---

## 9. Sledljivost

| Zgodba | Prioriteta | Zasloni | Preverjanje | Stanje |
|---|---|---|---|---|
| US-01 Prijava | Must | Prijava | ročni test po scenarijih | narejeno |
| US-02 Registracija | Should | Registracija | ročni test po scenarijih | narejeno |
| US-03 Nadzorna plošča | Must | Home | ročni test po scenarijih | narejeno |
| US-04 Iskanje in filter | Must | Invoices | ročni test po scenarijih | narejeno |
| US-05 Ustvarjanje računa | Must | Nov račun | ročni test po scenarijih | narejeno |
| US-06 Podrobnosti računa | Must | Podrobnosti računa | ročni test; avtomatski test dostopa v `billing/tests.py` | narejeno |
| US-07 Urejanje osnutka | Should | Podrobnosti, Urejanje računa | ročni test; avtomatski test v `billing/tests.py` | narejeno |
| US-08 Brisanje osnutka | Should | Podrobnosti računa | ročni test po scenarijih | narejeno |
| US-09 Označitev plačila | Must | Podrobnosti računa | ročni test po scenarijih | narejeno |
| US-10 Deljenje PDF | Must | Podrobnosti računa | demonstracija na zagovoru (fizična naprava) | narejeno |
| US-11 Analitika | Should | Analytics | ročni test; avtomatski test predpomnilnika v `billing/tests.py` | narejeno |
| US-12 Koledar | Should | Schedule | ročni test po scenarijih | narejeno |
| US-13 Dodajanje termina | Should | Schedule, Nov termin | ročni test; avtomatski test v `scheduling/tests.py` | narejeno |
| US-14 Urejanje in brisanje termina | Should | Urejanje termina | ročni test; avtomatski test v `scheduling/tests.py` | narejeno |
| US-15 Profil in slika | Could | Account | ročni test po scenarijih | narejeno |
| US-16 Odjava in potek seje | Must | Account, Prijava | ročni test po scenarijih | narejeno |

---

## 10. Zgodovina sprememb

| Različica | Datum | Spremembe |
|---|---|---|
| 0.1 | 20. 12. 2026 | Prva različica |

