# Sokker Mobile JSON Exporter — Android (Tampermonkey / Violentmonkey)

## Instrukcja instalacji i obsługi (PL)

### 1. Instalacja przeglądarki z obsługą Userscripts na Androidzie
Standardowy Chrome na Androidzie nie obsługuje rozszerzeń, dlatego do eksportu bezpośrednio z telefonu użyj jednej z poniższych przeglądarek:
- **Firefox na Androida** (ze sklepu Google Play) + dodatek **Tampermonkey** lub **Violentmonkey**, **albo**
- **Microsoft Edge Canary / Kiwi Browser** + rozszerzenie **Tampermonkey**.

### 2. Dodanie skryptu eksportującego
1. W wybranej przeglądarce zainstaluj dodatek **Tampermonkey** (lub **Violentmonkey**).
2. Otwórz panel zarządzania Tampermonkey -> zakładka **+** (Utwórz nowy skrypt / Narzędzia -> Importuj z pliku).
3. Wklej zawartość pliku `sokker_mobile_exporter.user.js` (lub zaimportuj plik z pamięci telefonu) i zapisz (**Plik -> Zapisz**).
4. Upewnij się, że skrypt **Sokker Mobile JSON Exporter** ma status **Włączony**.

### 3. Eksport składu i wczytanie do aplikacji Sokker Mobile
1. W tej samej przeglądarce wejdź na `https://sokker.org` i zaloguj się do gry.
2. W prawym dolnym rogu strony zobaczysz niebieski przycisk **📥 Export JSON (Mobile)**.
3. Stuknij przycisk i poczekaj na pobranie pliku `sokker_mobile_XX.json` do folderu *Pobrane* (*Downloads*) na telefonie.
4. Otwórz aplikację **Sokker Mobile** (PWA na ekranie głównym lub w Chrome), kliknij **📥 Import JSON** i wybierz pobrany plik `sokker_mobile_XX.json`.

---

## Installation & Usage Guide (EN)

### 1. Installing a Userscript-capable browser on Android
Standard Chrome on Android does not support browser extensions. To export squad data directly on Android, use one of the following browsers:
- **Firefox for Android** (Google Play) + **Tampermonkey** or **Violentmonkey** add-on, **or**
- **Microsoft Edge Canary / Kiwi Browser** + **Tampermonkey** extension.

### 2. Adding the exporter script
1. Install **Tampermonkey** (or **Violentmonkey**) in your chosen browser.
2. Open the Tampermonkey Dashboard -> **+** tab (Create a new script) or **Utilities -> Import from file**.
3. Paste the contents of `sokker_mobile_exporter.user.js` (or import the file from phone storage) and save (**File -> Save**).
4. Verify that **Sokker Mobile JSON Exporter** is enabled.

### 3. Exporting your squad and importing into Sokker Mobile
1. In the same browser, navigate to `https://sokker.org` and sign in to your account.
2. A blue **📥 Export JSON (Mobile)** button will appear in the bottom-right corner of the page.
3. Tap the button and wait for `sokker_mobile_XX.json` to finish downloading to your device's **Downloads** folder.
4. Launch **Sokker Mobile** (from your Home Screen PWA or Chrome), tap **📥 Import JSON**, and pick the downloaded `sokker_mobile_XX.json` file.
