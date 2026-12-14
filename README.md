# Sokker Mobile

Full english interface soon

## Instrukcja obsługi (PL)

1. **Uruchomienie aplikacji:**
   - **Przeglądarka / PWA:** otwórz stronę aplikacji pod adresem HTTPS i dodaj ją do ekranu początkowego (**Do ekranu początkowego** w Safari na iOS lub **Dodaj do ekranu głównego** w Chrome na Androidzie), aby korzystać z trybu pełnoekranowego i pamięci podręcznej offline.
   - **Skrót na iPhonie (tryb lokalny):** w aplikacji *Skróty* połącz akcję pobrania pliku HTML z krokiem **Pokaż widok www**, a następnie dodaj skrót na ekran początkowy.
2. **Import danych składu:**
   - Kliknij **📥 Import JSON** w prawym górnym rogu.
   - Wybierz plik `.json` (np. wyeksportowany skład z rozszerzenia/skryptów Sokkera lub z komputera) albo wklej zawartość JSON w pole tekstowe i zatwierdź.
   - Dane zapisują się lokalnie w pamięci przeglądarki (`localStorage`) na urządzeniu.
3. **Przeglądanie zawodników i zakładek:**
   - Wybierz zawodnika z listy rozwijanej na górze.
   - Przełączaj widoki między zakładkami: **1. Profil**, **2. Prognoza**, **3. Skille**, **4. Historia** oraz **5. Trener**.
4. **Edycja historii treningów i eksport:**
   - W zakładce **4. Historia** stuknij wpis treningowy, aby rozwinąć edycję skilla, efektywności (%) lub oznaczenia skoku, a następnie kliknij **Zapisz zmianę**.
   - Kliknij **Zapisz JSON**, aby pobrać zmodyfikowany zestaw danych w formacie JSON.

---

## User Guide (EN)

1. **Launching the app:**
   - **Browser / PWA:** open the app over HTTPS and add it to your Home Screen (**Add to Home Screen** in Safari on iOS or **Add to Home screen** in Chrome on Android) for standalone mode and offline asset caching.
   - **iOS Shortcut (local mode):** in Apple *Shortcuts*, chain a file-fetch step for the HTML file with **Show Web View**, then add the shortcut to your Home Screen.
2. **Importing squad data:**
   - Tap **📥 Import JSON** in the top-right corner.
   - Pick a `.json` file (such as an exported squad file or a JSON file from your desktop) or paste raw JSON text into the text area and load it.
   - Data is stored locally in the device browser's `localStorage`.
3. **Browsing players and tabs:**
   - Select a player from the dropdown list at the top.
   - Switch between **1. Profil** (Profile), **2. Prognoza** (Forecast), **3. Skille** (Skills), **4. Historia** (History), and **5. Trener** (Coach).
4. **Editing training history and exporting:**
   - In **4. Historia**, tap a training row to edit the trained skill, efficiency (%), or jump flag, then tap **Zapisz zmianę**.
   - Tap **Zapisz JSON** to download the updated squad data as a JSON file.

---

## Informacje o aplikacji (PL)

**Sokker Mobile** to lekka aplikacja webowa (PWA) działająca po stronie klienta (offline-first), zaprojektowana do analizy zawodników i prognozowania rozwoju w menedżerze piłkarskim Sokker na urządzeniach mobilnych.

* **Model obliczeniowy:** wykorzystuje symulację Monte Carlo / filtr cząsteczkowy oparty na kosztach skoku (`jump_cost`) uwzględniających poziom umiejętności, wiek, współczynniki tempa trenowania (`SKILL_TEMPO`), mnożniki trenera (`COACH_FACTOR`), trening zaawansowany/ogólny oraz rozkład a priori talentu.
* **Karty i dane:** prezentuje dane biometryczne i meczowe zawodnika, estymowany talent (w tygodniach na skok), przedział ufności, szansę na skok w kolejnym tygodniu, 8-tygodniową prognozę, pełny zestaw umiejętności ze zmianami, edytowalną historię treningów oraz statystyki trenera.
* **Prywatność i architektura:** brak zewnętrznego serwera bazodanowego — wczytane pliki JSON pozostają lokalnie na urządzeniu użytkownika, a pliki statyczne (`index.html`, `manifest.json`, `sw.js`, ikony) mogą być hostowane na dowolnym serwerze statycznym HTTPS (np. GitHub Pages).

---

## About the App (EN)

**Sokker Mobile** is a lightweight, offline-first client-side web application (PWA) built for inspecting players and projecting skill progression in the Sokker football management game on mobile devices.

* **Calculation engine:** uses a Monte Carlo / particle-filtering approach driven by jump cost calculations (`jump_cost`) factoring in skill level, age, skill training tempo (`SKILL_TEMPO`), coach multipliers (`COACH_FACTOR`), advanced/general training modifiers, and talent priors.
* **Views and metrics:** displays player bio and match stats, estimated talent (weeks per jump), confidence range, next-week jump probability, an 8-week forecast, full skill levels with deltas, editable training history entries, and coach skill data.
* **Privacy and architecture:** runs without a backend database — imported JSON data stays local in device storage, while static app files (`index.html`, `manifest.json`, `sw.js`, icons) can be served from any static HTTPS host such as GitHub Pages.
