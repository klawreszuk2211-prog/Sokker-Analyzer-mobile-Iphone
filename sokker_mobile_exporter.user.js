// ==UserScript==
// @name         Sokker Mobile JSON Exporter (iOS & Android)
// @namespace    https://sokker.org/
// @version      1.2.0
// @description  Exports Sokker squad (own team or any team page you are on), training reports and head coach skills to JSON for Sokker Mobile PWA.
// @author       Sokker Analyzer
// @match        https://sokker.org/*
// @match        https://*.sokker.org/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";

  const BTN_ID = "sokker-mobile-export-btn";
  let busy = false;

  // ID Twojej drużyny (Legia Gołdap). Używane na stronach, które nie są stroną drużyny
  // (API nie przyjmuje filter[team]=my). Zmień, jeśli zmienisz drużynę.
  const OWN_TEAM_ID = "98258";

  // Lista /api/player?filter[team]=… zwraca tylko pierwsze 20 zawodników i nie da się jej
  // stronicować. Dlatego do listy z API dokładamy: zawodników widocznych jako linki na
  // otwartej stronie, zawodników zapamiętanych z poprzednich eksportów oraz tę listę
  // startową (ID z wersji PC). Każdy ID jest sprawdzany w API, a zawodnicy, którzy nie są
  // już w drużynie (sprzedani), są pomijani.
  const SEED_PLAYER_IDS = [
    40344749, 40416469, 40396447, 38516577, 40345020, 40363941, 38585091,
    40371689, 39685410, 38888275, 39140505, 40416608, 39657995, 40351953,
    40425809, 40350995, 40296007, 39317007, 38760340, 39922381, 38510324,
    40357304, 39142665, 38423564, 38123266, 39629653, 38863542
  ];

  const COACH_STORAGE_KEY = "sokker_coach_history_v1";
  const KNOWN_IDS_KEY = "sokker_known_player_ids_v1";

  const SKILL_MAP = {
    pace: "Sz",
    speed: "Sz",
    stamina: "Kon",
    keeper: "Br",
    goalkeeping: "Br",
    playmaking: "Roz",
    passing: "Pod",
    defending: "Obr",
    defender: "Obr",
    technique: "Tech",
    striker: "Str",
    scoring: "Str"
  };

  const POLISH_COACH_SKILL_MAP = [
    { token: "kondycyjn", skill: "Kon" },
    { token: "bramkarz", skill: "Br" },
    { token: "szybkościo", skill: "Sz" },
    { token: "obrońc", skill: "Obr" },
    { token: "technik", skill: "Tech" },
    { token: "rozgrywan", skill: "Roz" },
    { token: "podań", skill: "Pod" },
    { token: "strzałów", skill: "Str" }
  ];

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function lsGet(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function lsSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  // ID drużyny z adresu strony, np. https://sokker.org/pl/app/team/140462/
  // Liczone przy kliknięciu (sokker.org to SPA, adres zmienia się bez przeładowania).
  function detectTeamId() {
    const m = location.pathname.match(/\/team\/(\d+)/);
    return m ? m[1] : null;
  }

  function buttonLabel() {
    const id = detectTeamId();
    return id ? `📥 Export JSON (drużyna ${id})` : "📥 Export JSON (moja drużyna)";
  }

  // Rzuca błędy z prawdziwą przyczyną (kod HTTP), zamiast je połykać.
  async function fetchJson(url) {
    let res;
    try {
      res = await fetch(url, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json, text/plain, */*" }
      });
    } catch (e) {
      const err = new Error(`Błąd sieci (${url}): ${e && e.message ? e.message : e}`);
      err.status = 0;
      throw err;
    }
    if (res.status === 401) {
      const err = new Error("Brak dostępu (HTTP 401). Zaloguj się ponownie na sokker.org.");
      err.status = 401;
      throw err;
    }
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status} dla ${url}`);
      err.status = res.status;
      throw err;
    }
    try {
      return await res.json();
    } catch (e) {
      const err = new Error(`Odpowiedź nie jest JSON-em (${url}). Możliwe, że sesja wygasła.`);
      err.status = -1;
      throw err;
    }
  }

  function extractPlayersList(raw) {
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray(raw.players)) return raw.players;
    if (raw && Array.isArray(raw.data)) return raw.data;
    return [];
  }

  function playerId(p) {
    return p && (p.id || p.sokker_id || p.playerId);
  }

  // ---------- treningi (logika z wersji PC: /api/training/{id}/report) ----------

  function mapSkill(rawSkill) {
    if (!rawSkill) return "Sz";
    const key = String(rawSkill).trim().toLowerCase();
    return SKILL_MAP[key] || "Sz";
  }

  function detectAdvancedTraining(rep) {
    if (!rep || typeof rep !== "object") return false;
    if (typeof rep.advanced === "boolean") return rep.advanced;
    if (typeof rep.isAdvanced === "boolean") return rep.isAdvanced;
    const typeName = rep.type && typeof rep.type.name === "string" ? rep.type.name.toLowerCase() : "";
    return typeName.includes("advanced") || typeName.includes("zaawans");
  }

  function parseIntensityEfe(rawIntensity) {
    if (rawIntensity === undefined || rawIntensity === null || rawIntensity === "") return null;
    const num = Number(String(rawIntensity).replace("%", "").trim());
    if (Number.isNaN(num) || num < 0) return null;
    return num > 2 ? Number((num / 100).toFixed(4)) : Number(num.toFixed(4));
  }

  function buildTrainingEntry(rep, fallbackAge, coachSkills) {
    const safeRep = rep && typeof rep === "object" ? rep : {};
    const day = safeRep.day && typeof safeRep.day === "object" ? safeRep.day : {};
    const dateObj = day.date && typeof day.date === "object" ? day.date : {};
    const trainingDate = typeof dateObj.value === "string" ? dateObj.value : "";

    const rawTypeName = safeRep.type && typeof safeRep.type.name === "string" ? safeRep.type.name.trim() : "";
    const typeName = rawTypeName.toLowerCase();
    const mainSkill = mapSkill(typeName);

    const skills = safeRep.skills && typeof safeRep.skills === "object" ? safeRep.skills : {};
    const changes = safeRep.skillsChange && typeof safeRep.skillsChange === "object" ? safeRep.skillsChange : {};

    const apiKey =
      Object.keys(SKILL_MAP).find(
        (k) => SKILL_MAP[k] === mainSkill && skills[k] !== undefined && skills[k] !== null
      ) || typeName;

    const rawCurrent =
      apiKey && skills[apiKey] !== undefined && skills[apiKey] !== null ? Number(skills[apiKey]) : 1;
    const mainDelta =
      apiKey && changes[apiKey] !== undefined && changes[apiKey] !== null ? Number(changes[apiKey]) : 0;

    const jumped = !Number.isNaN(mainDelta) && mainDelta > 0;
    const safeCurrent = Number.isNaN(rawCurrent) ? 1 : rawCurrent;
    const startLevel = jumped ? Math.max(0, safeCurrent - mainDelta) : safeCurrent;
    const newLevel = jumped ? safeCurrent : startLevel;

    const sideJumps = {};
    Object.keys(SKILL_MAP).forEach((engKey) => {
      const plShort = SKILL_MAP[engKey];
      if (plShort === mainSkill) return;
      const chVal = changes[engKey] !== undefined && changes[engKey] !== null ? Number(changes[engKey]) : 0;
      if (!Number.isNaN(chVal) && chVal > 0) {
        sideJumps[plShort] = (sideJumps[plShort] || 0) + chVal;
      }
    });

    const rawAge = safeRep.age !== undefined && safeRep.age !== null ? safeRep.age : fallbackAge;
    const parsedAge = Number(rawAge);
    const age = Number.isNaN(parsedAge) ? 17 : parsedAge;
    const isAdvanced = detectAdvancedTraining(safeRep);

    const parsedEfe = parseIntensityEfe(safeRep.intensity);
    const efeVerified = parsedEfe !== null;
    const efeVal = efeVerified ? parsedEfe : 0.96;

    const coachSkillLevel =
      coachSkills && typeof coachSkills === "object" && coachSkills[mainSkill] !== undefined
        ? Number(coachSkills[mainSkill])
        : null;

    return {
      training_date: trainingDate,
      age,
      main_skill: mainSkill,
      start_level: startLevel,
      efe: efeVal,
      efe_verified: efeVerified,
      raw_intensity: safeRep.intensity ?? null,
      jumped,
      new_level: newLevel,
      side_jumps: sideJumps,
      is_partial_general: false,
      is_advanced: isAdvanced,
      coach_skill_level: coachSkillLevel,
      raw_type: rawTypeName || null,
      skills_snapshot: skills,
      skills_change_raw: changes
    };
  }

  // ---------- trener (logika z wersji PC: scraping strony /training) ----------

  function parseCoachSkillsFromHtml(htmlText) {
    const doc = new DOMParser().parseFromString(htmlText, "text/html");
    const skills = {};
    doc.querySelectorAll("table.table-skills td").forEach((td) => {
      const numEl = td.querySelector(".skillNameNumber");
      if (!numEl) return;
      const match = (numEl.textContent || "").match(/\d+/);
      if (!match) return;
      const lvl = Number(match[0]);
      if (Number.isNaN(lvl)) return;
      const cellText = (td.textContent || "").toLowerCase();
      for (const item of POLISH_COACH_SKILL_MAP) {
        if (cellText.includes(item.token)) {
          skills[item.skill] = lvl;
          break;
        }
      }
    });
    return skills;
  }

  async function fetchMainCoachData() {
    try {
      const trRes = await fetch("/training", { credentials: "include" });
      if (!trRes.ok) return null;
      const trDoc = new DOMParser().parseFromString(await trRes.text(), "text/html");
      const coachLink = trDoc.querySelector('a[href*="trainer/trainerID/"]');
      if (!coachLink) return null;

      const href = coachLink.getAttribute("href") || "";
      const idMatch = href.match(/trainerID\/(\d+)/);
      const trainerId = idMatch ? Number(idMatch[1]) : null;
      const trainerName = (coachLink.textContent || "").trim() || null;
      const fullUrl = href.startsWith("http") ? href : `${location.origin}/${href.replace(/^\/+/, "")}`;

      const coachRes = await fetch(fullUrl, { credentials: "include" });
      if (!coachRes.ok) return null;
      const skills = parseCoachSkillsFromHtml(await coachRes.text());
      return { trainer_id: trainerId, trainer_name: trainerName, fetched_at: new Date().toISOString(), skills };
    } catch (err) {
      return null;
    }
  }

  function diffCoachSkills(prev, next) {
    const a0 = prev || {};
    const b0 = next || {};
    const keys = Array.from(new Set([...Object.keys(a0), ...Object.keys(b0)]));
    const changes = {};
    for (const k of keys) {
      const a = a0[k] ?? null;
      const b = b0[k] ?? null;
      if (a !== b) changes[k] = { from: a, to: b };
    }
    return changes;
  }

  function recordCoachSnapshotAndHistory(mainCoach) {
    const store = lsGet(COACH_STORAGE_KEY, { entries: [] });
    if (!Array.isArray(store.entries)) store.entries = [];
    if (!mainCoach || !mainCoach.skills || Object.keys(mainCoach.skills).length === 0) {
      return { current: mainCoach, changed: false, history: store.entries };
    }
    const last = store.entries.length ? store.entries[store.entries.length - 1] : null;
    let changed = false;
    let changes = {};
    if (!last) {
      changed = true;
      store.entries.push({
        recorded_at: mainCoach.fetched_at,
        reason: "initial_snapshot",
        trainer_id: mainCoach.trainer_id,
        trainer_name: mainCoach.trainer_name,
        skills: mainCoach.skills,
        changes: {}
      });
    } else {
      const skillDiff = diffCoachSkills(last.skills, mainCoach.skills);
      const trainerChanged = last.trainer_id !== mainCoach.trainer_id;
      if (Object.keys(skillDiff).length > 0 || trainerChanged) {
        changed = true;
        changes = skillDiff;
        store.entries.push({
          recorded_at: mainCoach.fetched_at,
          reason: trainerChanged ? "trainer_changed" : "skills_changed",
          trainer_id: mainCoach.trainer_id,
          trainer_name: mainCoach.trainer_name,
          skills: mainCoach.skills,
          changes: skillDiff
        });
      }
    }
    if (changed) lsSet(COACH_STORAGE_KEY, store);
    return {
      current: { ...mainCoach, changed_since_last_export: changed, changes_since_last_export: changes },
      changed,
      history: store.entries
    };
  }

  // ---------- lista zawodników ----------

  // ID zawodników widoczne jako linki na otwartej stronie (np. na stronie Skład).
  function collectDomPlayerIds() {
    const ids = new Set();
    document.querySelectorAll("a[href]").forEach((a) => {
      const m = (a.getAttribute("href") || "").match(/player\/(?:PID\/|playerID\/)?(\d{5,})/i);
      if (m) ids.add(Number(m[1]));
    });
    return Array.from(ids);
  }

  async function buildExportPayload(statusCb, pageTeamId) {
    const warnings = [];
    const team = String(pageTeamId || OWN_TEAM_ID);
    const isOwnTeam = team === String(OWN_TEAM_ID);

    statusCb(`Pobieranie kadry (${isOwnTeam ? "moja drużyna" : "drużyna " + team})...`);
    const first = await fetchJson(`/api/player?filter[team]=${team}&limit=100`);
    const apiPlayers = extractPlayersList(first);
    const total = first && typeof first.total === "number" ? first.total : null;

    const fromApi = new Map();
    for (const p of apiPlayers) {
      const id = Number(playerId(p));
      if (id) fromApi.set(id, p);
    }

    // Kandydaci: API (20) + linki ze strony + zapamiętani + lista startowa (tylko własna drużyna).
    const known = lsGet(KNOWN_IDS_KEY, {});
    const candidates = [];
    const seen = new Set();
    const addCandidate = (raw) => {
      const id = Number(raw);
      if (id > 0 && !seen.has(id)) {
        seen.add(id);
        candidates.push(id);
      }
    };
    Array.from(fromApi.keys()).forEach(addCandidate);
    collectDomPlayerIds().forEach(addCandidate);
    (Array.isArray(known[team]) ? known[team] : []).forEach(addCandidate);
    if (isOwnTeam) SEED_PLAYER_IDS.forEach(addCandidate);

    const squad = [];
    let checked = 0;
    for (const id of candidates) {
      let base = fromApi.get(id);
      if (!base) {
        checked++;
        statusCb(`Sprawdzanie zawodnika ${id}...`);
        try {
          base = await fetchJson(`/api/player/${id}`);
        } catch (e) {
          if (e.status === 401) throw e;
          continue; // zawodnik nie istnieje albo brak dostępu
        }
        await sleep(120);
      }
      const info = base && base.info;
      const tid = info && info.team && info.team.id;
      if (!info || String(tid) !== team) continue; // sprzedany albo z innej drużyny
      squad.push({ id, base });
    }

    if (!squad.length) {
      throw new Error(
        isOwnTeam
          ? "Lista zawodników jest pusta. Sprawdź, czy jesteś zalogowany na sokker.org."
          : `Lista zawodników drużyny ${team} jest pusta (brak zawodników lub brak dostępu).`
      );
    }

    known[team] = squad.map((s) => s.id);
    lsSet(KNOWN_IDS_KEY, known);

    if (total !== null && squad.length < total) {
      warnings.push(
        `Znaleziono ${squad.length} z ${total} zawodników. Otwórz stronę Skład (z pełną listą zawodników) i wyeksportuj ponownie.`
      );
    }

    // Trener tylko dla własnej drużyny.
    let coachBundle = { current: null, history: [] };
    if (isOwnTeam) {
      statusCb("Pobieranie danych trenera głównego...");
      const rawCoach = await fetchMainCoachData();
      coachBundle = recordCoachSnapshotAndHistory(rawCoach);
      if (!rawCoach || !rawCoach.skills || !Object.keys(rawCoach.skills).length) {
        warnings.push("Nie udało się odczytać skilli trenera (strona /training).");
      }
    }
    const coachSkills =
      coachBundle.current && coachBundle.current.skills ? coachBundle.current.skills : null;

    const players = [];
    let reportErrors = 0;
    let firstReportError = "";
    let reportsBlocked = false;

    for (let i = 0; i < squad.length; i++) {
      const { id: pid, base } = squad[i];
      const info = base.info;
      statusCb(`Zawodnik ${i + 1}/${squad.length} (ID ${pid})...`);

      const nm = info.name && typeof info.name === "object" ? info.name : {};
      const fullName = nm.full || [nm.name, nm.surname].filter(Boolean).join(" ") || `Zawodnik ${pid}`;
      const ageRaw = (info.characteristics && info.characteristics.age) ?? info.age;
      const age = ageRaw !== undefined && ageRaw !== null && !Number.isNaN(Number(ageRaw)) ? Number(ageRaw) : 17;

      let trainings = [];
      if (!reportsBlocked) {
        try {
          const rData = await fetchJson(`/api/training/${pid}/report`);
          const reports = Array.isArray(rData && rData.reports) ? rData.reports : [];
          trainings = reports.map((rep) => buildTrainingEntry(rep, age, coachSkills));
        } catch (e) {
          if (e.status === 401) throw e;
          reportErrors++;
          if (!firstReportError) firstReportError = e.message;
          // Cudzą drużynę sprawdzamy na pierwszym zawodniku; jeśli nie ma dostępu, nie spamujemy serwera.
          if (!isOwnTeam) reportsBlocked = true;
        }
        await sleep(150);
      }

      players.push({
        name: fullName,
        notes: `Sokker ID: ${pid}`,
        sokker_id: pid,
        age: age,
        player_info: info,
        trainings: trainings
      });
    }

    if (reportErrors > 0 || reportsBlocked) {
      warnings.push(
        `Historia treningów: nie pobrano dla ${reportsBlocked ? "żadnego zawodnika" : reportErrors + " zawodników"} (${firstReportError}).`
      );
    }

    return {
      payload: {
        exported_at: new Date().toISOString(),
        source: "sokker-mobile-userscript",
        coach: coachBundle.current,
        coach_history: coachBundle.history,
        players: players
      },
      warnings: warnings
    };
  }

  function downloadJson(payload, teamLabel) {
    const count = payload.players.length;
    const filename = `sokker_mobile_${teamLabel}_${count}.json`;
    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 4000);
  }

  function injectButton() {
    const existing = document.getElementById(BTN_ID);
    if (existing) {
      if (!busy) existing.textContent = buttonLabel();
      return;
    }
    const btn = document.createElement("button");
    btn.id = BTN_ID;
    btn.type = "button";
    btn.textContent = buttonLabel();
    Object.assign(btn.style, {
      position: "fixed",
      right: "12px",
      bottom: "14px",
      zIndex: "999999",
      background: "#0284c7",
      color: "#ffffff",
      border: "1px solid #38bdf8",
      borderRadius: "999px",
      padding: "9px 14px",
      fontSize: "12px",
      fontWeight: "700",
      fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
      boxShadow: "0 4px 14px rgba(0,0,0,0.45)",
      cursor: "pointer"
    });

    btn.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      btn.disabled = true;
      const teamId = detectTeamId();
      try {
        const { payload, warnings } = await buildExportPayload((msg) => {
          btn.textContent = msg;
        }, teamId);
        downloadJson(payload, teamId || OWN_TEAM_ID);
        btn.textContent = `✅ Zapisano (${payload.players.length})`;
        if (warnings.length) {
          setTimeout(() => alert("Sokker Exporter – uwagi:\n\n" + warnings.join("\n")), 300);
        }
      } catch (err) {
        alert("Sokker Exporter Error:\n" + (err && err.message ? err.message : String(err)));
        btn.textContent = "❌ Błąd eksportu";
      } finally {
        setTimeout(() => {
          busy = false;
          btn.disabled = false;
          btn.textContent = buttonLabel();
        }, 3000);
      }
    });

    document.body.appendChild(btn);
  }

  injectButton();
  setInterval(injectButton, 2500);
})();
