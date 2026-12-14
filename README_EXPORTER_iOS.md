# Sokker Mobile JSON Exporter — iPhone (iOS Safari + Userscripts)

## Instrukcja instalacji i obsługi (PL)

### 1. Instalacja rozszerzenia Userscripts na iPhonie
1. Otwórz **App Store** na iPhonie i zainstaluj darmową aplikację **Userscripts** (autor: Justin Wasack).
2. Otwórz aplikację **Userscripts**, wskaż folder roboczy dla skryptów (np. w aplikacji *Pliki* -> *Na moim iPhonie* -> `Userscripts`).
3. Wejdź w **Ustawienia** na iPhonie -> **Aplikacje** -> **Safari** -> **Rozszerzenia** -> **Userscripts**:
   - Włącz **Zezwól na rozszerzenie**.
   - Poniżej w sekcji uprawnień witryn ustaw **sokker.org** na **Zezwól** (lub **Wszystkie witryny** -> **Zezwól**).

### 2. Dodanie skryptu eksportującego
1. Zapisz plik `sokker_mobile_exporter.user.js` w folderze przypisanym do aplikacji **Userscripts** (możesz też otworzyć aplikację *Userscripts*, stuknąć **+** -> **New Javascript**, wkleić kod skryptu i zapisać).
2. Upewnij się, że przełącznik obok skryptu **Sokker Mobile JSON Exporter** w aplikacji/panelu Userscripts jest włączony.

### 3. Eksport składu i wczytanie do aplikacji Sokker Mobile
1. Otwórz **Safari** na iPhonie, wejdź na `https://sokker.org` i zaloguj się na swoje konto.
2. W prawym dolnym rogu strony pojawi się niebieski przycisk **📥 Export JSON (Mobile)**.
3. Stuknij przycisk i poczekaj kilka sekund na pobranie pliku `sokker_mobile_XX.json` do folderu *Pobrane* w aplikacji **Pliki**.
4. Otwórz aplikację **Sokker Mobile** z ekranu głównego, kliknij **📥 Import JSON** w prawym górnym rogu i wybierz pobrany plik `sokker_mobile_XX.json`.

---

## Installation & Usage Guide (EN)

### 1. Installing the Userscripts extension on iPhone
1. Open the **App Store** on your iPhone and install the free **Userscripts** app (by Justin Wasack).
2. Launch **Userscripts** and select a directory for your scripts (for example, in the **Files** app -> *On My iPhone* -> `Userscripts`).
3. Open iPhone **Settings** -> **Apps** -> **Safari** -> **Extensions** -> **Userscripts**:
   - Turn on **Allow Extension**.
   - Under website permissions below, set **sokker.org** to **Allow** (or **All Websites** -> **Allow**).

### 2. Adding the exporter script
1. Place `sokker_mobile_exporter.user.js` into the folder configured in **Userscripts** (alternatively, open **Userscripts**, tap **+** -> **New Javascript**, paste the script code, and save).
2. Make sure the toggle next to **Sokker Mobile JSON Exporter** is enabled.

### 3. Exporting your squad and importing into Sokker Mobile
1. Open **Safari** on your iPhone, go to `https://sokker.org`, and log in to your account.
2. A blue **📥 Export JSON (Mobile)** button will appear in the bottom-right corner of the page.
3. Tap the button and wait a few seconds until `sokker_mobile_XX.json` is downloaded to your **Downloads** folder in the **Files** app.
4. Open **Sokker Mobile** from your Home Screen, tap **📥 Import JSON** in the top-right corner, and select the downloaded `sokker_mobile_XX.json` file.
