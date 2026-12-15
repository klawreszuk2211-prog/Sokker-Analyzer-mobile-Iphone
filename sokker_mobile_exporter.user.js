// ==UserScript==
// @name         Sokker Mobile JSON Exporter (iOS & Android)
// @namespace    https://sokker.org/
// @version      1.1.0
// @description  Exports Sokker squad (first team + juniors), player stats, training history and head coach skills to JSON for Sokker Mobile PWA.
// @author       Sokker Analyzer
// @match        https://sokker.org/*
// @match        https://*.sokker.org/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";

  const BTN_ID = "sokker-mobile-export-btn";

  const SKILL_NAME_TO_CODE = {
    // Polish
    "szybkość": "Sz",
    "szybkosc": "Sz",
    "kondycja": "Kon",
    "technika": "Tech",
    "rozgrywanie": "Roz",
    "podania": "Pod",
    "obrona": "Obr",
    "strzały": "Str",
    "strzaly": "Str",
    "bramkarz": "Br",
    "bramkarstwo": "Br",
    // English
    "pace": "Sz",
    "stamina": "Kon",
    "technique": "Tech",
    "playmaking": "Roz",
    "passing": "Pod",
    "defending": "Obr",
    "striker": "Str",
    "keeper": "Br"
  };

  const SKILL_KEY_TO_CODE = {
    pace: "Sz",
    stamina: "Kon",
    technique: "Tech",
    playmaking: "Roz",
    passing: "Pod",
    defending: "Obr",
    striker: "Str",
    keeper: "Br"
  };

  function mapSkillToCode(raw) {
    if (!raw) return "Sz";
    const s = String(raw).trim();
    if (["Sz", "Kon", "Tech", "Roz", "Pod", "Obr", "Str", "Br"].includes(s)) return s;
    if (SKILL_KEY_TO_CODE[s]) return SKILL_KEY_TO_CODE[s];
    const low = s.toLowerCase();
    for (const [k, v] of Object.entries(SKILL_NAME_TO_CODE)) {
      if (low.includes(k)) return v;
    }
    return "Sz";
  }

  function detectTeamIdFromPage() {
    // 1. Szukanie w URL / query / hash
    const urlStr = window.location.href || "";
    const mUrl = urlStr.match(/(?:team|club|id)[=/](\d{2,8})/i);
    if (mUrl) return mUrl[1];

    // 2. Szukanie w tekście strony (np. "ID DRUŻYNY: 140462" lub "Team ID: 140462")
    const bodyText = (document.body && (document.body.innerText || document.body.textContent)) || "";
    const mText = bodyText.match(/(?:ID\s*DRU[ŻZ]YNY|TEAM\s*ID|DRU[ŻZ]YNA\s*ID)\s*[:#]?\s*(\d{2,8})/i);
    if (mText) return mText[1];

    // 3. Szukanie w linkach / atrybutach na stronie
    const links = Array.from(document.querySelectorAll("a[href], [data-team-id], [teamid]"));
    for (const el of links) {
      const attrId = el.getAttribute("data-team-id") || el.getAttribute("teamid");
      if (attrId && /^\d{2,8}$/.test(attrId.trim())) return attrId.trim();
      const href = el.getAttribute("href") || "";
      const mh = href.match(/\/team\/(\d{2,8})/i);
      if (mh) return mh[1];
    }

    return null;
  }

  async function tryFetchJson(url) {
    const res = await fetch(url, {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json, text/plain, */*",
        "X-Requested-With": "XMLHttpRequest"
      }
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    const txt = await res.text();
    if (!txt || !txt.trim()) {
      throw new Error("Empty response");
    }
    const trimmed = txt.trim();
    if (trimmed.startsWith("<") && !contentType.includes("json")) {
      throw new Error("HTML instead of JSON");
    }
    return JSON.parse(trimmed);
  }

  function extractPlayersList(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw.players)) return raw.players;
    if (Array.isArray(raw.data)) return raw.data;
    if (Array.isArray(raw.items)) return raw.items;
    if (raw.team && Array.isArray(raw.team.players)) return raw.team.players;
    if (raw.result && Array.isArray(raw.result.players)) return raw.result.players;
    return [];
  }

  function getPlayerId(p) {
    if (!p || typeof p !== "object") return null;
    return p.id || p.sokker_id || p.playerId || p.player_id || (p.info && p.info.id) || null;
  }

  function normalizeTrainingEntry(t, playerAge) {
    const dateStr = String(
      t.training_date || t.date || t.day || t.createdAt || new Date().toISOString().slice(0, 10)
    ).slice(0, 10);

    const mainCode = mapSkillToCode(t.main_skill || t.skill || t.type || t.trainingType);
    const startLvl = Number(t.start_level ?? t.oldLevel ?? t.levelBefore ?? t.level ?? 0);
    const newLvl = Number(t.new_level ?? t.newLevel ?? t.levelAfter ?? startLvl);
    const jumped = Boolean(t.jumped ?? (newLvl > startLvl));

    let efe = 0.96;
    if (typeof t.efe === "number") {
      efe = t.efe > 1.5 ? Number((t.efe / 100).toFixed(4)) : t.efe;
    } else if (typeof t.efficiency === "number") {
      efe = t.efficiency > 1.5 ? Number((t.efficiency / 100).toFixed(4)) : t.efficiency;
    } else if (typeof t.intensity === "number") {
      efe = t.intensity > 1.5 ? Number((t.intensity / 100).toFixed(4)) : t.intensity;
    }

    const rawType = String(t.raw_type || t.trainingType || t.type || "advanced").toLowerCase();
    const isAdvanced = t.is_advanced !== undefined
      ? Boolean(t.is_advanced)
      : !rawType.includes("general") && !rawType.includes("ogól");

    return {
      training_date: dateStr,
      main_skill: mainCode,
      start_level: startLvl,
      new_level: newLvl,
      jumped: jumped,
      efe: efe,
      raw_intensity: Math.round(efe * 100),
      age: Number(t.age ?? playerAge ?? 17),
      is_advanced: isAdvanced,
      raw_type: rawType,
      side_jumps: (t.side_jumps && typeof t.side_jumps === "object") ? t.side_jumps : {}
    };
  }

  function extractCoach(staffRaw) {
    const list = Array.isArray(staffRaw)
      ? staffRaw
      : (staffRaw && (staffRaw.trainers || staffRaw.coaches || staffRaw.staff || staffRaw.data)) || [];
    if (!Array.isArray(list) || !list.length) return null;

    const head = list.find((c) => {
      const role = String(c.role || c.job || c.assignment || c.type || "").toLowerCase();
      return role.includes("head") || role.includes("główn") || role === "1" || role === "main";
    }) || list[0];

    const sk = head.skills || head;
    return {
      trainer_id: head.id || head.trainer_id || null,
      trainer_name: (head.name && head.name.full) || head.fullName || head.name || "Head Coach",
      skills: {
        Sz: Number(sk.pace ?? sk.Sz ?? 0),
        Kon: Number(sk.stamina ?? sk.Kon ?? 0),
        Tech: Number(sk.technique ?? sk.Tech ?? 0),
        Roz: Number(sk.playmaking ?? sk.Roz ?? 0),
        Pod: Number(sk.passing ?? sk.Pod ?? 0),
        Obr: Number(sk.defending ?? sk.Obr ?? 0),
        Str: Number(sk.striker ?? sk.Str ?? 0),
        Br: Number(sk.keeper ?? sk.Br ?? 0)
      }
    };
  }

  function scrapeSquadFromDom() {
    const results = [];
    const seenIds = new Set();

    // Szukamy linków do zawodników lub wierszy z zawodnikami
    const candidateLinks = Array.from(document.querySelectorAll('a[href*="/player/"], a[href*="player="], a[href*="/junior/"]'));
    for (const a of candidateLinks) {
      const href = a.getAttribute("href") || "";
      const mId = href.match(/(?:player|junior)[=/](\d{2,9})/i);
      if (!mId) continue;
      const pid = Number(mId[1]);
      if (!pid || seenIds.has(pid)) continue;

      const row = a.closest("tr, .player-row, .list-item, li, .card, div");
      const rowText = row ? (row.innerText || "").replace(/\s+/g, " ").trim() : "";
      const linkText = (a.innerText || "").replace(/\s+/g, " ").trim();
      const name = linkText || `Player ${pid}`;

      const ageMatch = rowText.match(/\b(1[5-9]|2\d|3\d|4\d)\b/);
      const age = ageMatch ? Number(ageMatch[1]) : 18;

      seenIds.add(pid);
      results.push({
        id: pid,
        name: name,
        age: age,
        rawRowText: rowText
      });
    }

    return results;
  }

  async function buildExportPayload(statusCb) {
    const teamId = detectTeamIdFromPage();
    statusCb(teamId ? `Pobieranie kadry (ID ${teamId})...` : "Pobieranie kadry...");

    const squadEndpoints = [
      "/api/player?filter[team]=my&limit=100",
      "/api/player?limit=100",
      "/api/players",
      "/api/team/players",
      "/api/current-user",
      "/api/user",
      "/api/me"
    ];
    if (teamId) {
      squadEndpoints.unshift(`/api/team/${teamId}/players`);
      squadEndpoints.unshift(`/api/player?filter[team]=${teamId}&limit=100`);
      squadEndpoints.unshift(`/api/team/${teamId}`);
    }

    let rawPlayers = [];
    const errorsLog = [];

    for (const ep of squadEndpoints) {
      try {
        const data = await tryFetchJson(ep);
        let list = extractPlayersList(data);
        if (!list.length && data && data.user && data.user.teamId) {
          const tid = data.user.teamId;
          for (const subEp of [`/api/player?filter[team]=${tid}&limit=100`, `/api/team/${tid}/players`]) {
            try {
              const subData = await tryFetchJson(subEp);
              list = extractPlayersList(subData);
              if (list.length) break;
            } catch (_) {}
          }
        }
        if (list.length > 0) {
          rawPlayers = list;
          break;
        }
      } catch (e) {
        errorsLog.push(`${ep}: ${e.message}`);
      }
    }

    // Fallback: jeśli API zwróciło HTML lub inny format, spróbuj odczytać widoczną kadrę ze strony (DOM)
    if (!rawPlayers.length) {
      statusCb("Odczyt kadry ze strony...");
      rawPlayers = scrapeSquadFromDom();
    }

    if (!rawPlayers.length) {
      const hint = errorsLog.length ? `\nSzczegóły: ${errorsLog.slice(0, 3).join(" | ")}` : "";
      throw new Error(
        "Nie udało się pobrać listy zawodników. Wejdź na stronę swojego składu na sokker.org i upewnij się, że jesteś zalogowany." + hint
      );
    }

    let coach = null;
    const coachEndpoints = ["/api/trainer", "/api/trainers", "/api/team/trainers"];
    if (teamId) {
      coachEndpoints.unshift(`/api/team/${teamId}/trainers`);
    }
    for (const ep of coachEndpoints) {
      try {
        const st = await tryFetchJson(ep);
        coach = extractCoach(st);
        if (coach) break;
      } catch (_) {}
    }

    const players = [];
    for (let i = 0; i < rawPlayers.length; i++) {
      const base = rawPlayers[i];
      const pid = getPlayerId(base);
      if (!pid) continue;

      statusCb(`Zawodnik ${i + 1}/${rawPlayers.length} (ID ${pid})...`);

      let detail = base;
      try {
        const d = await tryFetchJson(`/api/player/${pid}`);
        if (d && typeof d === "object") detail = d.player || d.data || d;
      } catch (_) {}

      const info = detail.info || detail;
      const age = (info.characteristics && info.characteristics.age) ?? info.age ?? base.age ?? 18;
      const fullName =
        (info.name && info.name.full) ||
        [info.name, info.surname].filter(Boolean).join(" ") ||
        base.name ||
        `Player ${pid}`;

      let rawTrainings = Array.isArray(detail.trainings) ? detail.trainings : [];
      if (!rawTrainings.length) {
        for (const tep of [`/api/player/${pid}/training`, `/api/training/player/${pid}`]) {
          try {
            const trRes = await tryFetchJson(tep);
            const arr = Array.isArray(trRes) ? trRes : (trRes && (trRes.trainings || trRes.data)) || [];
            if (arr.length) {
              rawTrainings = arr;
              break;
            }
          } catch (_) {}
        }
      }

      const trainings = rawTrainings.map((t) => normalizeTrainingEntry(t, age));

      players.push({
        sokker_id: Number(pid),
        name: fullName,
        age: Number(age),
        team_id: teamId ? Number(teamId) : null,
        player_info: {
          name: { full: fullName },
          characteristics: info.characteristics || { age: Number(age) },
          country: info.country || {},
          formation: info.formation || {},
          value: info.value || {},
          wage: info.wage || {},
          stats: info.stats || {},
          injury: info.injury || {},
          skills: info.skills || base.skills || {},
          skillsChange: info.skillsChange || base.skillsChange || {}
        },
        trainings: trainings
      });
    }

    if (!players.length) {
      throw new Error("Znaleziono wpisy, ale nie udało się odczytać ID żadnego zawodnika.");
    }

    return {
      exported_at: new Date().toISOString(),
      source: "sokker-mobile-userscript",
      team_id: teamId ? Number(teamId) : null,
      coach: coach,
      players: players
    };
  }

  function downloadJson(payload) {
    const count = payload.players.length;
    const filename = `sokker_mobile_${count}.json`;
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
    if (document.getElementById(BTN_ID)) return;
    if (!document.body) return;
    const btn = document.createElement("button");
    btn.id = BTN_ID;
    btn.type = "button";
    btn.textContent = "📥 Export JSON (Mobile)";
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
      if (btn.disabled) return;
      btn.disabled = true;
      const orig = btn.textContent;
      try {
        const payload = await buildExportPayload((msg) => {
          btn.textContent = msg;
        });
        downloadJson(payload);
        btn.textContent = `✅ Zapisano (${payload.players.length})`;
      } catch (err) {
        alert("Sokker Exporter Error:\n" + (err && err.message ? err.message : String(err)));
        btn.textContent = "❌ Błąd eksportu";
      } finally {
        setTimeout(() => {
          btn.textContent = orig;
          btn.disabled = false;
        }, 3000);
      }
    });

    document.body.appendChild(btn);
  }

  injectButton();
  setInterval(injectButton, 2500);
})();
