# Týmový portál

Mobilní aplikace pro sportovní tým inspirovaná klubovým systémem KIS. Hráči se v ní přihlašují na tréninky a zápasy, trenér vypisuje akce, oznámení, ankety a platby a hráči platí členské příspěvky přes QR kód.

Závěrečný projekt předmětu AP5PM (Programování mobilních aplikací), UTB FAI, 2026.

## Funkce

| Obrazovka | Co umí |
| --- | --- |
| Přihlášení / registrace | E-mail a heslo (Firebase Authentication). Při registraci se volí role hráč nebo trenér. Poslední e-mail se pamatuje v zařízení. |
| Přehled | Dlaždice s nejbližší akcí, stavem plateb a počtem akcí bez odpovědi. Pod nimi nástěnka s oznámeními a anketami. Hráči v anketách hlasují a vidí průběžné výsledky. |
| Nový příspěvek | Trenér přidá oznámení nebo anketu se 2–5 možnostmi. |
| Akce | Nadcházející a proběhlé tréninky, zápasy a týmové akce v reálném čase. Potvrzení účasti Přijdu / Možná / Nepřijdu přímo v seznamu. |
| Detail akce | Místo, čas, poznámka, předpověď počasí pro den akce (REST API), docházka po skupinách včetně hráčů bez odpovědi. Trenér akci upraví nebo smaže. |
| Nová akce / úprava | Formulář trenéra: typ, název, datum a čas, místo, město, poznámka. |
| Platby | Hráč vidí své platby se stavem Zaplaceno / Nezaplaceno / Po splatnosti a celkovou dlužnou částku. Trenér vidí, kolik hráčů zaplatilo. |
| Detail platby | Hráč dostane QR kód pro bankovní aplikaci (česká QR platba). Trenér odškrtává, kdo zaplatil. |
| Nová platba | Trenér zadá název, částku, splatnost, číslo účtu (české nebo IBAN, s kontrolou platnosti) a variabilní symbol. |
| Tým | Soupiska s fotkami, čísly dresů, pozicemi a účastí na proběhlých akcích. |
| Profil | Profilová fotka z fotoaparátu, jméno, číslo dresu, pozice, vlastní statistika docházky, tmavý režim, připomínky akcí, odhlášení. |

Dále aplikace:

- funguje **offline**: zobrazí naposledy načtená data a změny odešle po obnovení připojení (s upozorněním „Jste offline“),
- posílá **připomínky** 2 hodiny před akcí, na kterou hráč potvrdil účast (lokální notifikace),
- chrání data **pravidly Firestore**: hráč nemůže upravit cizí odpověď, hlas ani platbu a akce, příspěvky a platby spravuje jen trenér.

## Splnění požadavků zadání

| Úroveň | Požadavek | Řešení v aplikaci |
| --- | --- | --- |
| E | Funkční aplikace, vlastní ikona | Ikona a úvodní obrazovka v `assets/`, vygenerované nástrojem `@capacitor/assets` |
| E | Více obrazovek s navigací | 5 záložek (Přehled, Akce, Platby, Tým, Profil) a 6 podstránek |
| E | Uživatelský vstup | Registrace, formuláře akce, příspěvku, platby a profilu, hlasování, potvrzování účasti |
| D | Perzistentní ukládání | Cloud Firestore (sdílená data týmu), Capacitor Preferences (nastavení v zařízení) |
| C | REST API | Předpověď počasí z Open-Meteo (`HttpClient`) |
| C | Cloudové služby | Firebase Authentication a Cloud Firestore v reálném čase |
| C | Nativní API zařízení | Fotoaparát (`@capacitor/camera`), lokální notifikace (`@capacitor/local-notifications`) |
| B | Složitější logika | Role a oprávnění, výpočty docházky, výsledky anket, převod čísla účtu na IBAN, QR platba |
| A | Strukturovaný kód | Oddělené modely, služby, stránky a komponenty; signály Angularu |
| A | Robustnost a UX | Stavy načítání a chyb, potvrzovací dialogy, tmavý režim, validace formulářů |
| A | Offline režim | Lokální cache Firestore, zápisy bez čekání na server, upozornění na offline stav |
| A | Automatizované testy | Jednotkové testy (Vitest) a testy v prohlížeči (Playwright) |

## Technologie

- Ionic 9, Angular 22 (standalone komponenty, signály), TypeScript
- Capacitor 8: Preferences, Camera, Local Notifications, Android
- Firebase JS SDK 12: Authentication, Cloud Firestore s offline cache
- Open-Meteo API (předpověď počasí, bez API klíče)
- `qrcode` (vykreslení QR kódu platby)
- Vitest a Playwright (testy), ESLint a Prettier

## Struktura projektu

```text
src/app/
  components/      login, attendance-buttons, player-avatar
  models/          datové typy a čisté funkce (akce, hráč, příspěvek, platba, připomínka) + testy
  services/        Firebase (auth, hráči, akce, nástěnka, platby), počasí, nastavení,
                   připomínky, profilová fotka, stav sítě, upozornění
  overview/        přehled a nástěnka        post-form/       nový příspěvek
  events/          seznam akcí               event-detail/    detail akce
  event-form/      nová akce / úprava        payments/        seznam plateb
  payment-detail/  detail platby a QR        payment-form/    nová platba
  team/            soupiska                  profile/         profil a nastavení
  tabs/            spodní navigace
  firebase.client.ts  inicializace Firebase (offline cache, nativní přihlášení)
assets/            zdrojové obrázky ikony a úvodní obrazovky
firestore.rules    bezpečnostní pravidla databáze
e2e/               testy v prohlížeči
```

## Data ve Firestore

```text
players/{uid}       jméno, e-mail, číslo dresu, pozice, role (player | coach), fotka
events/{eventId}    typ, název, místo, město, začátek, poznámka,
                    responses: { uid: { status, name, updatedAt } }
posts/{postId}      typ (announcement | poll), nadpis, text, možnosti, votes: { uid: index }
payments/{id}       název, částka, splatnost, IBAN, variabilní symbol, poznámka,
                    paid: { uid: { name, paidAt } }
```

Odpovědi, hlasy a platby jsou mapy přímo v dokumentu, takže každý seznam obslouží jediný posluchač `onSnapshot`. Profilová fotka je zmenšená na 256 × 256 px a uložená přímo v dokumentu hráče, protože Firebase Storage vyžaduje placený tarif.

## Sestavení a spuštění

### Požadavky

- Node.js 26 a Ionic CLI 7 (`npm install --global @ionic/cli@7.2.1`)
- Firebase projekt (bezplatný tarif Spark)
- pro Android: Android Studio s SDK API 36

### 1. Instalace

```bash
git clone https://github.com/PavelJ04/team-portal.git
cd team-portal
npm install
```

### 2. Firebase

1. **Authentication → Sign-in method:** zapněte Email/Password.
2. **Firestore Database:** vytvořte databázi v produkčním režimu.
3. **Firestore Database → Rules:** vložte obsah `firestore.rules` a publikujte.
4. **Project settings → Your apps:** hodnoty `firebaseConfig` webové aplikace zapište do `src/environments/environment.ts` a `environment.prod.ts`.

### 3. Spuštění v prohlížeči

```bash
ionic serve
```

První účet zaregistrujte jako trenér, druhý (například v anonymním okně) jako hráč.

### 4. Android APK

```bash
npx @capacitor/assets generate --android
ionic build
npx cap add android
npx cap sync android
npx cap open android
```

Příkaz `npx cap add android` se spouští jen jednou, po dalších změnách stačí `ionic build` a `npx cap sync android`.

V Android Studiu zvolte **Build → Build App Bundle(s) / APK(s) → Build APK(s)**. Hotové APK je v `android/app/build/outputs/apk/debug/app-debug.apk`.

## Testy a kontrola kódu

```bash
npm test -- --watch=false   # jednotkové testy (Vitest)
npm run lint                # ESLint
npm run e2e                 # testy v prohlížeči (Playwright), pokud je skript v package.json
```

Jednotkové testy pokrývají výpočty docházky, převod data a času, výsledky anket, převod čísla účtu na IBAN, text QR platby, stav platby, plánování připomínek, iniciály a převod kódů počasí.

## Rozdělení práce

| Člen týmu | Práce |
| --- | --- |
| Pavel Jurák | Konfigurace Firebase (offline režim, nativní přihlášení), knihovny projektu, datové modely a pomocné funkce s jednotkovými testy, služby (nastavení a tmavý režim, upozornění, stav sítě, počasí přes REST API Open-Meteo, Firebase přihlášení, hráči, akce, nástěnka, platby, připomínky, profilová fotka), přihlašovací a registrační obrazovka, obrazovky akcí s potvrzováním účasti a počasím |
| David Šťastný | Přehled s nástěnkou, oznámeními a anketami, soupiska týmu a profil s fotkou a nastavením, platby s QR kódem a evidencí zaplacení, navigace se záložkami, bezpečnostní pravidla Firestore, ikona, úvodní obrazovka a název aplikace, testy v prohlížeči (Playwright), README |

## Známá omezení

- Roli trenéra si uživatel volí sám při registraci a později ji změnit nejde. V ostrém provozu by roli přiděloval správce.
- Aplikace je určená pro jeden tým; více týmů by vyžadovalo další úroveň dat.
- Předpověď počasí je dostupná nejvýše 16 dní dopředu a jen při vyplněném městě.
- Zaplacení potvrzuje trenér ručně; aplikace není napojená na bankovní účet.
- Jméno u odpovědi a hlasu se ukládá v okamžiku odpovědi a po přejmenování se u starších záznamů nemění.
