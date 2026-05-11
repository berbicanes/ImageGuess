/* JLVT — game logic */
(() => {
  const LEVELS = window.LEVELS;
  const ROLES = ["target", "phon", "sem", "unsorted"];
  const RING_CIRC = 326.7; // 2π · 52

  const state = {
    levelId: 1,
    level: LEVELS[1],
    index: 0,
    items: [],
    results: [],
    audioStartedAt: 0,
    locked: false,
    startedAt: null,
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    screens: {
      welcome: $("screen-welcome"),
      upute:   $("screen-upute"),
      game:    $("screen-game"),
      halfway: $("screen-halfway"),
      results: $("screen-results"),
    },
    levelCards:      Array.from(document.querySelectorAll(".level-card")),
    btnBackWelcome:  $("btn-back-welcome"),
    btnStart:        $("btn-start"),
    btnReplay:       $("btn-replay"),
    btnContinue:     $("btn-continue"),
    btnRestart:      $("btn-restart"),
    btnExport:       $("btn-export"),

    tiles:           Array.from(document.querySelectorAll(".tile")),

    counterCurrent:  $("counter-current"),
    counterTotal:    $("counter-total"),
    progressFill:    $("progress-fill"),
    progressLabel:   $("progress-label"),
    topbarLevel:     $("topbar-level"),
    uputeEyebrow:    $("upute-eyebrow"),
    reportEyebrow:   $("report-eyebrow"),
    midpointDone:    $("midpoint-done"),
    midpointTotal:   $("midpoint-total"),

    audio:           $("audio-player"),

    rCorrect:   $("r-correct"),
    rPhon:      $("r-phon"),
    rSem:       $("r-sem"),
    rUnsorted:  $("r-unsorted"),
    rRT:        $("r-rt"),
    rDate:      $("r-date"),
    barCorrect: $("bar-correct"),
    barPhon:    $("bar-phon"),
    barSem:     $("bar-sem"),
    barUnsorted:$("bar-unsorted"),
    scorePct:   $("score-percent"),
    scoreSub:   $("score-sub"),
    scoreFrac:  $("score-fraction"),
    scoreRing:  $("score-ring-fill"),
    detail:     $("results-detail").querySelector("tbody"),
  };

  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const pad2 = (n) => String(n).padStart(2, "0");

  const fmtDate = (d) => {
    const dd = pad2(d.getDate());
    const mm = pad2(d.getMonth() + 1);
    const yy = d.getFullYear();
    const hh = pad2(d.getHours());
    const mn = pad2(d.getMinutes());
    return `${dd}.${mm}.${yy}. · ${hh}:${mn}`;
  };

  const showScreen = (name) => {
    Object.values(els.screens).forEach((s) => s.classList.remove("active"));
    els.screens[name].classList.add("active");

    if (name === "game" || name === "halfway" || name === "results") {
      const L = state.level;
      els.topbarLevel.textContent = `Nivo ${L.id} · ${prettyTheme(L.theme)}`;
    } else {
      els.topbarLevel.textContent = "";
    }
  };

  const prettyTheme = (t) => t.charAt(0) + t.slice(1).toLowerCase();

  const selectLevel = (id) => {
    state.levelId = id;
    state.level = LEVELS[id];
    const themeNice = prettyTheme(state.level.theme);
    els.uputeEyebrow.textContent = `Upute · Nivo ${id}`;
    els.reportEyebrow.textContent = `Izvještaj · Nivo ${id} · ${themeNice}`;
  };

  const buildLevel = () => {
    state.index = 0;
    state.results = [];
    state.startedAt = new Date();
    state.items = state.level.order.map((word) => ({
      word,
      layout: shuffle(ROLES),
    }));
    els.counterTotal.textContent = pad2(state.items.length);
    // midpoint dynamic
    const half = Math.floor(state.items.length / 2);
    els.midpointDone.textContent = String(half);
    els.midpointTotal.textContent = String(state.items.length);
  };

  const renderItem = () => {
    const L = state.level;
    const item = state.items[state.index];
    const imgs = L.images[item.word];
    const total = state.items.length;
    const idx = state.index + 1;

    els.counterCurrent.textContent = pad2(idx);
    els.progressLabel.textContent = `Pojam ${idx} od ${total}`;
    els.progressFill.style.width = `${((state.index) / total) * 100}%`;

    els.tiles.forEach((tile, i) => {
      const role = item.layout[i];
      const fname = imgs[role];
      const img = tile.querySelector("img");
      img.src = `assets/images/${fname}`;
      img.alt = role;
      tile.dataset.role = role;
      tile.classList.remove("selected", "locked", "dimmed");
      tile.style.animation = "none";
      void tile.offsetWidth;
      tile.style.animation = "";
    });

    state.locked = false;
    playAudio(item.word);
  };

  const playAudio = (word) => {
    const prefix = state.level.audioPrefix || "";
    els.audio.src = `assets/audio/${prefix}${word}.m4a`;
    els.audio.currentTime = 0;
    state.audioStartedAt = 0;
    const onEnded = () => {
      state.audioStartedAt = performance.now();
      els.audio.removeEventListener("ended", onEnded);
    };
    els.audio.addEventListener("ended", onEnded);
    const p = els.audio.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => { state.audioStartedAt = performance.now(); });
    }
    setTimeout(() => {
      if (state.audioStartedAt === 0) state.audioStartedAt = performance.now();
    }, 2500);
  };

  const handleTileClick = (e) => {
    if (state.locked) return;
    const tile = e.currentTarget;
    const role = tile.dataset.role;
    const item = state.items[state.index];
    const L = state.level;

    state.locked = true;
    tile.classList.add("selected");
    els.tiles.forEach((t) => {
      t.classList.add("locked");
      if (t !== tile) t.classList.add("dimmed");
    });

    const now = performance.now();
    const rtMs = state.audioStartedAt > 0 ? Math.max(0, now - state.audioStartedAt) : null;

    state.results.push({
      word: item.word,
      display: L.display[item.word],
      chosenRole: role,
      correct: role === "target",
      rtMs,
    });

    setTimeout(advance, 700);
  };

  const advance = () => {
    state.index += 1;
    const half = Math.floor(state.items.length / 2);
    if (state.index === half) {
      els.progressFill.style.width = `${(half / state.items.length) * 100}%`;
      showScreen("halfway");
      return;
    }
    if (state.index >= state.items.length) {
      finalize();
      return;
    }
    renderItem();
  };

  const tweenNumber = (el, to, suffix = "", durMs = 900) => {
    if (!el) return;
    const start = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - start) / durMs);
      const eased = 1 - Math.pow(1 - k, 3);
      el.textContent = `${Math.round(to * eased)}${suffix}`;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const finalize = () => {
    const counts = { target: 0, phon: 0, sem: 0, unsorted: 0 };
    let rtSum = 0, rtN = 0;
    state.results.forEach((r) => {
      counts[r.chosenRole] += 1;
      if (r.rtMs != null) { rtSum += r.rtMs; rtN += 1; }
    });
    const total = state.results.length || 1;
    const pct = Math.round((counts.target / total) * 100);

    showScreen("results");

    tweenNumber(els.rCorrect,  counts.target);
    tweenNumber(els.rPhon,     counts.phon);
    tweenNumber(els.rSem,      counts.sem);
    tweenNumber(els.rUnsorted, counts.unsorted);
    tweenNumber(els.scorePct,  pct, "%", 1100);
    els.scoreFrac.textContent = `${counts.target} / ${total}`;
    els.rRT.textContent = rtN ? `${(rtSum / rtN / 1000).toFixed(2)} s` : "–";
    els.rDate.textContent = fmtDate(state.startedAt || new Date());

    requestAnimationFrame(() => {
      els.scoreRing.style.strokeDashoffset = String(RING_CIRC * (1 - counts.target / total));
      const pctOf = (n) => `${(n / total) * 100}%`;
      els.barCorrect.style.width  = pctOf(counts.target);
      els.barPhon.style.width     = pctOf(counts.phon);
      els.barSem.style.width      = pctOf(counts.sem);
      els.barUnsorted.style.width = pctOf(counts.unsorted);
    });

    const rows = state.results.map((r, i) => {
      let tag, cls;
      if (r.correct)                    { tag = "tačno";       cls = "tag-correct"; }
      else if (r.chosenRole === "phon") { tag = "fonološka";   cls = "tag-phon"; }
      else if (r.chosenRole === "sem")  { tag = "semantička";  cls = "tag-sem"; }
      else                              { tag = "nesvrstana";  cls = "tag-unsorted"; }
      const rt = r.rtMs == null ? "–" : `${(r.rtMs / 1000).toFixed(2)} s`;
      return `<tr>
        <td class="row-num">${pad2(i + 1)}</td>
        <td class="item-name">${r.display}</td>
        <td><span class="tag ${cls}">${tag}</span></td>
        <td class="num">${rt}</td>
      </tr>`;
    }).join("");
    els.detail.innerHTML = rows;
  };

  const exportCSV = () => {
    const counts = { target: 0, phon: 0, sem: 0, unsorted: 0 };
    state.results.forEach((r) => counts[r.chosenRole] += 1);
    const total = state.results.length;
    const date = fmtDate(state.startedAt || new Date());
    const L = state.level;

    const meta = [
      `# JLVT izvještaj`,
      `# Nivo: ${L.id} (${prettyTheme(L.theme)})`,
      `# Datum: ${date}`,
      `# Tačni: ${counts.target}/${total}`,
      `# Fonološke greške: ${counts.phon}`,
      `# Semantičke greške: ${counts.sem}`,
      `# Nesvrstane greške: ${counts.unsorted}`,
      ``,
    ].join("\n");

    const header = "redni_broj,pojam,izabrani_tip,tacno,vrijeme_reakcije_ms\n";
    const lines = state.results.map((r, i) =>
      [i + 1, r.display, r.chosenRole, r.correct ? 1 : 0, r.rtMs == null ? "" : Math.round(r.rtMs)].join(",")
    );
    const csv = meta + header + lines.join("\n") + "\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    a.href = url;
    a.download = `JLVT_nivo${L.id}_${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // --- Wire up ---
  els.levelCards.forEach((card) => {
    card.addEventListener("click", () => {
      const id = parseInt(card.dataset.level, 10);
      selectLevel(id);
      showScreen("upute");
    });
  });
  els.btnBackWelcome.addEventListener("click", () => showScreen("welcome"));
  els.btnStart.addEventListener("click", () => {
    buildLevel();
    showScreen("game");
    renderItem();
  });
  els.btnReplay.addEventListener("click", () => {
    const item = state.items[state.index];
    if (item) playAudio(item.word);
  });
  els.btnContinue.addEventListener("click", () => {
    showScreen("game");
    renderItem();
  });
  els.btnRestart.addEventListener("click", () => {
    els.scoreRing.style.strokeDashoffset = String(RING_CIRC);
    [els.barCorrect, els.barPhon, els.barSem, els.barUnsorted].forEach((b) => b.style.width = "0%");
    showScreen("welcome");
  });
  els.btnExport.addEventListener("click", exportCSV);
  els.tiles.forEach((t) => t.addEventListener("click", handleTileClick));
})();
