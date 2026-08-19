/* ==========================================================================
   app.js
   Main controller: preloader, navigation between screens, state/progress,
   rewards, confetti, and wiring of Drawing / Coloring / Quiz modules.
   ========================================================================== */

(function () {
  "use strict";

  const ACHIEVEMENTS = [
    { id: "first_drawing", icon: "🌟", name: "First Drawing", desc: "Finish your first drawing", test: (p) => p.completedDrawings.length >= 1 },
    { id: "master_artist", icon: "🎨", name: "Master Artist", desc: "Draw all 12 animals", test: (p) => p.completedDrawings.length >= 12 },
    { id: "animal_explorer", icon: "🐾", name: "Animal Explorer", desc: "Color 6 different animals", test: (p) => p.completedColorings.length >= 6 },
    { id: "quiz_champion", icon: "🏆", name: "Quiz Champion", desc: "Score perfectly on a quiz", test: (p) => p.quizBest >= 10 && p._lastQuizPerfect },
    { id: "super_learner", icon: "💯", name: "Super Learner", desc: "Earn 50 stars", test: (p) => p.stars >= 50 },
  ];

  const ENCOURAGEMENTS = ["Great Job! ⭐", "Awesome Drawing! 🎨", "You Did It! 🥳", "Super Star! 🌟", "Wonderful! 🎉"];

  let progress = loadProgress();
  let currentAnimal = null;
  let currentScreen = "home";

  /* -------------------------------- DOM refs ------------------------------- */
  const el = (id) => document.getElementById(id);
  const app = el("app");
  const preloader = el("preloader");
  const starCountEl = el("star-count");
  const homeProgressPct = el("home-progress-pct");
  const homeProgressFill = el("home-progress-fill");
  const floatHomeBtn = el("btn-float-home");

  const SCREENS = ["home", "animals", "draw", "color", "quiz", "settings", "rewards"];

  /* --------------------------------- Init ---------------------------------- */
  window.addEventListener("load", () => {
    setTimeout(boot, 900); // let the cute preloader breathe for a moment
  });
  // Fallback in case 'load' already fired
  if (document.readyState === "complete") setTimeout(boot, 900);

  function boot() {
    preloader.style.opacity = "0";
    preloader.style.transition = "opacity 0.5s ease";
    setTimeout(() => { preloader.classList.add("hidden"); }, 500);
    app.classList.remove("hidden");

    SoundEngine.setEnabled(progress.soundOn);
    applySettingsUI();
    renderAnimalGrid();
    renderRewards();
    updateStarUI();
    updateHomeProgress();
    setupNav();
    setupHome();
    setupDrawScreen();
    setupColorScreen();
    setupQuizScreen();
    setupSettingsScreen();
    setupConfettiCanvas();

    showScreen("home");
  }

  /* ------------------------------ Navigation -------------------------------- */
  function showScreen(name) {
    currentScreen = name;
    SCREENS.forEach((s) => el("screen-" + s).classList.toggle("hidden", s !== name));
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.nav === name));
    floatHomeBtn.classList.toggle("hidden", name === "home");
    el("main-content").scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    if (name === "draw" && DrawingMode.resize) DrawingMode.resize();
    if (name === "color" && ColoringMode.resize) ColoringMode.resize();
  }

  function setupNav() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        SoundEngine.playClick();
        const target = btn.dataset.nav;
        if (target === "draw" || target === "color") {
          if (!currentAnimal) { showScreen("animals"); return; }
          showScreen(target);
        } else {
          showScreen(target);
        }
      });
    });
    document.querySelectorAll("[data-back]").forEach((btn) => btn.addEventListener("click", () => { SoundEngine.playClick(); showScreen("home"); }));
    floatHomeBtn.addEventListener("click", () => { SoundEngine.playClick(); showScreen("home"); });
    el("btn-home-icon").addEventListener("click", () => showScreen("home"));
    el("btn-sound-toggle").addEventListener("click", toggleSound);
  }

  function setupHome() {
    el("btn-play-now").addEventListener("click", () => {
      SoundEngine.playClick();
      startDrawingFor(ANIMALS[0]);
      showScreen("draw");
    });
    el("btn-go-animals").addEventListener("click", () => { SoundEngine.playClick(); showScreen("animals"); });
    el("btn-go-color").addEventListener("click", () => { SoundEngine.playClick(); showScreen("animals"); });
    el("btn-go-quiz").addEventListener("click", () => { SoundEngine.playClick(); showScreen("quiz"); startQuiz(); });
    el("btn-go-settings").addEventListener("click", () => { SoundEngine.playClick(); showScreen("settings"); });
  }

  function toggleSound() {
    progress.soundOn = !progress.soundOn;
    SoundEngine.setEnabled(progress.soundOn);
    el("btn-sound-toggle").textContent = progress.soundOn ? "🔊" : "🔇";
    saveProgress(progress);
  }

  /* ---------------------------- Animal grid --------------------------------- */
  function renderAnimalGrid() {
    const grid = el("animal-grid");
    grid.innerHTML = "";
    ANIMALS.forEach((a) => {
      const card = document.createElement("div");
      card.className = "animal-card";
      card.setAttribute("role", "listitem");
      const done = progress.completedDrawings.includes(a.id) && progress.completedColorings.includes(a.id);
      card.innerHTML = `
        <div class="animal-card-emoji" aria-hidden="true">${a.emoji}</div>
        <div class="animal-card-name">${a.name}</div>
        ${done ? '<div class="animal-card-badge">✔ Completed</div>' : ""}
        <div class="animal-card-buttons">
          <button type="button" class="animal-mini-btn sound-btn" aria-label="Hear ${a.name} sound">🔊 Sound</button>
          <button type="button" class="animal-mini-btn draw-btn" aria-label="Draw ${a.name}">✏️ Draw</button>
          <button type="button" class="animal-mini-btn color-btn" aria-label="Color ${a.name}">🎨 Color</button>
        </div>
      `;
      card.querySelector(".sound-btn").addEventListener("click", () => playAnimalSound(a));
      card.querySelector(".draw-btn").addEventListener("click", () => { startDrawingFor(a); showScreen("draw"); });
      card.querySelector(".color-btn").addEventListener("click", () => { startColoringFor(a); showScreen("color"); });
      grid.appendChild(card);
    });
  }

  function playAnimalSound(a) {
    SoundEngine.speak(a.speakText);
    announce(`${a.name} says ${a.sound}`);
    toast(`${a.emoji} ${a.name} says "${a.sound}"`);
  }

  /* ------------------------------ Draw screen -------------------------------- */
  function setupDrawScreen() {
    DrawingMode.init({
      container: el("draw-canvas-wrap"),
      guideCanvas: el("guide-canvas"),
      inkCanvas: el("ink-canvas"),
    });

    const colorRow = el("draw-color-row");
    DrawingMode.BRUSH_COLORS.forEach((c, i) => {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = "color-swatch" + (i === 0 ? " selected" : "");
      sw.style.background = c;
      sw.setAttribute("aria-label", "Choose color");
      sw.addEventListener("click", () => {
        DrawingMode.setColor(c);
        el("draw-eraser").setAttribute("aria-pressed", "false");
        [...colorRow.children].forEach((s) => s.classList.remove("selected"));
        sw.classList.add("selected");
      });
      colorRow.appendChild(sw);
    });

    el("draw-brush-size").addEventListener("input", (e) => DrawingMode.setSize(Number(e.target.value)));
    el("draw-eraser").addEventListener("click", (e) => {
      const active = e.target.getAttribute("aria-pressed") === "true";
      e.target.setAttribute("aria-pressed", String(!active));
      DrawingMode.setEraser(!active);
    });
    el("draw-undo").addEventListener("click", () => { SoundEngine.playClick(); DrawingMode.undo(); });
    el("draw-clear").addEventListener("click", () => { SoundEngine.playClick(); DrawingMode.clear(); });
    el("draw-save").addEventListener("click", () => {
      const url = DrawingMode.exportDataURL();
      downloadImage(url, `${currentAnimal ? currentAnimal.id : "drawing"}-drawing.png`);
      toast("Drawing saved! 💾");
    });
    el("draw-next").addEventListener("click", handleDrawNext);
  }

  function startDrawingFor(a) {
    currentAnimal = a;
    el("draw-animal-name").textContent = a.name;
    el("draw-animal-emoji").textContent = a.emoji;
    DrawingMode.startAnimal(a);
    renderDrawStepUI();
  }

  function renderDrawStepUI() {
    const info = DrawingMode.currentStepInfo();
    const dots = el("draw-step-dots");
    dots.innerHTML = "";
    if (!info) return;
    for (let i = 0; i < info.total; i++) {
      const d = document.createElement("span");
      d.className = "step-dot" + (i < info.index ? " done" : i === info.index ? " active" : "");
      dots.appendChild(d);
    }
    if (!info.done) {
      el("draw-step-instruction").textContent = `${currentAnimal.steps[info.index].instruction} (${info.index + 1}/${info.total})`;
      el("draw-next").textContent = info.index === info.total - 1 ? "Finish ✅" : "Next Step ➡️";
    } else {
      el("draw-step-instruction").textContent = "All done! Great tracing! 🎉";
    }
  }

  function handleDrawNext() {
    SoundEngine.playClick();
    const result = DrawingMode.nextStep();
    if (result.done) {
      finishDrawing();
    } else {
      renderDrawStepUI();
      flashEncourage("draw-encourage");
    }
  }

  function finishDrawing() {
    renderDrawStepUI();
    if (!progress.completedDrawings.includes(currentAnimal.id)) {
      progress.completedDrawings.push(currentAnimal.id);
      addStars(3);
    }
    SoundEngine.playSuccess();
    launchConfetti();
    const msg = ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)];
    toast(msg);
    announce(msg);
    checkAchievements();
    saveProgress(progress);
    renderAnimalGrid();
    updateHomeProgress();
  }

  /* ------------------------------ Color screen -------------------------------- */
  function setupColorScreen() {
    ColoringMode.init({
      container: el("color-canvas-wrap"),
      fillCanvas: el("fill-canvas"),
      outlineCanvas: el("outline-canvas"),
    });

    const colorRow = el("color-color-row");
    const palette = ["#FF6B6B", "#4D96FF", "#FFD93D", "#6BCB77", "#845EC2", "#FF9ECD", "#8C6A4B", "#2d2a26", "#FFFFFF", "#FF9F1C"];
    palette.forEach((c, i) => {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.className = "color-swatch" + (i === 0 ? " selected" : "");
      sw.style.background = c;
      sw.style.boxShadow = c === "#FFFFFF" ? "0 0 0 2px #ccc" : "";
      sw.setAttribute("aria-label", "Choose color");
      sw.addEventListener("click", () => {
        ColoringMode.setColor(c);
        [...colorRow.children].forEach((s) => s.classList.remove("selected"));
        sw.classList.add("selected");
      });
      colorRow.appendChild(sw);
    });

    const modeBtns = { fill: el("color-mode-fill"), brush: el("color-mode-brush"), erase: el("color-mode-erase") };
    Object.entries(modeBtns).forEach(([mode, btn]) => {
      btn.addEventListener("click", () => {
        ColoringMode.setMode(mode);
        Object.values(modeBtns).forEach((b) => b.setAttribute("aria-pressed", "false"));
        btn.setAttribute("aria-pressed", "true");
      });
    });

    el("color-undo").addEventListener("click", () => { SoundEngine.playClick(); ColoringMode.undo(); });
    el("color-clear").addEventListener("click", () => { SoundEngine.playClick(); ColoringMode.clear(); });
    el("color-save").addEventListener("click", () => {
      const url = ColoringMode.exportDataURL();
      downloadImage(url, `${currentAnimal ? currentAnimal.id : "coloring"}-colored.png`);
      toast("Coloring saved! 💾");
    });
    el("color-finish").addEventListener("click", finishColoring);
  }

  function startColoringFor(a) {
    currentAnimal = a;
    el("color-animal-name").textContent = a.name;
    el("color-animal-emoji").textContent = a.emoji;
    ColoringMode.startAnimal(a);
  }

  function finishColoring() {
    if (!currentAnimal) return;
    if (!progress.completedColorings.includes(currentAnimal.id)) {
      progress.completedColorings.push(currentAnimal.id);
      addStars(3);
    }
    SoundEngine.playSuccess();
    launchConfetti();
    const msg = ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)];
    toast(msg);
    announce(msg);
    flashEncourage("color-encourage");
    checkAchievements();
    saveProgress(progress);
    renderAnimalGrid();
    updateHomeProgress();
  }

  /* -------------------------------- Quiz --------------------------------------- */
  function setupQuizScreen() {
    QuizMode.init(el("quiz-host"), {
      onAnswer: (correct) => {
        if (correct) { SoundEngine.playCorrect(); addStars(1); } else { SoundEngine.playIncorrect(); }
      },
      onFinish: (score, total) => {
        progress.quizAnswered += total;
        progress.quizScore += score;
        progress.quizBest = Math.max(progress.quizBest, score);
        progress._lastQuizPerfect = score === total;
        saveProgress(progress);
        showQuizResult(score, total);
        checkAchievements();
      },
    });
  }

  function startQuiz() {
    el("quiz-result").classList.add("hidden");
    el("quiz-host").classList.remove("hidden");
    QuizMode.start(10);
  }

  function showQuizResult(score, total) {
    el("quiz-host").classList.add("hidden");
    const box = el("quiz-result");
    box.classList.remove("hidden");
    const pct = Math.round((score / total) * 100);
    box.innerHTML = `
      <h3>${pct >= 70 ? "🏆 Great Quiz!" : "Nice Try! 😊"}</h3>
      <p>You scored <strong>${score} / ${total}</strong></p>
      <button id="quiz-again" class="btn-primary">Play Again 🔁</button>
    `;
    el("quiz-again").addEventListener("click", () => { SoundEngine.playClick(); startQuiz(); });
    if (pct >= 70) launchConfetti();
    updateHomeProgress();
  }

  /* ------------------------------ Settings -------------------------------------- */
  function setupSettingsScreen() {
    el("settings-sound").addEventListener("click", () => {
      progress.soundOn = !progress.soundOn;
      SoundEngine.setEnabled(progress.soundOn);
      applySettingsUI();
      saveProgress(progress);
    });
    el("settings-music").addEventListener("click", () => {
      progress.musicOn = !progress.musicOn;
      applySettingsUI();
      saveProgress(progress);
    });
    el("settings-motion").addEventListener("click", () => {
      const on = document.body.classList.toggle("reduce-motion");
      el("settings-motion").setAttribute("aria-pressed", String(on));
      el("settings-motion").textContent = on ? "ON" : "OFF";
    });
    el("settings-reset").addEventListener("click", () => {
      if (confirm("Reset all stars and progress? This cannot be undone.")) {
        progress = resetProgress();
        applySettingsUI();
        updateStarUI();
        updateHomeProgress();
        renderAnimalGrid();
        renderRewards();
        toast("Progress reset. Fresh start! 🌱");
      }
    });
    renderSettingsStats();
  }

  function applySettingsUI() {
    el("settings-sound").setAttribute("aria-pressed", String(progress.soundOn));
    el("settings-sound").textContent = progress.soundOn ? "ON" : "OFF";
    el("settings-music").setAttribute("aria-pressed", String(progress.musicOn));
    el("settings-music").textContent = progress.musicOn ? "ON" : "OFF";
    el("btn-sound-toggle").textContent = progress.soundOn ? "🔊" : "🔇";
    renderSettingsStats();
  }

  function renderSettingsStats() {
    const box = el("settings-stats");
    if (!box) return;
    box.innerHTML = `
      <div>⭐ Total Stars: <strong>${progress.stars}</strong></div>
      <div>✏️ Drawings Completed: <strong>${progress.completedDrawings.length} / ${ANIMALS.length}</strong></div>
      <div>🎨 Colorings Completed: <strong>${progress.completedColorings.length} / ${ANIMALS.length}</strong></div>
      <div>🧠 Quiz Best Score: <strong>${progress.quizBest}</strong></div>
      <div>🏆 Achievements: <strong>${progress.achievements.length} / ${ACHIEVEMENTS.length}</strong></div>
    `;
  }

  /* ------------------------------ Rewards / achievements --------------------------- */
  function renderRewards() {
    const grid = el("rewards-grid");
    grid.innerHTML = "";
    ACHIEVEMENTS.forEach((ach) => {
      const unlocked = progress.achievements.includes(ach.id);
      const div = document.createElement("div");
      div.className = "reward-badge" + (unlocked ? " unlocked" : "");
      div.innerHTML = `<span class="reward-icon" aria-hidden="true">${ach.icon}</span>
        <div class="reward-name">${ach.name}</div>
        <div class="reward-desc">${ach.desc}</div>`;
      grid.appendChild(div);
    });
  }

  function checkAchievements() {
    let unlockedNew = false;
    ACHIEVEMENTS.forEach((ach) => {
      if (!progress.achievements.includes(ach.id) && ach.test(progress)) {
        progress.achievements.push(ach.id);
        unlockedNew = true;
        setTimeout(() => {
          toast(`${ach.icon} Achievement Unlocked: ${ach.name}!`);
          announce(`Achievement unlocked: ${ach.name}`);
          SoundEngine.playStar();
        }, 400);
      }
    });
    if (unlockedNew) {
      saveProgress(progress);
      renderRewards();
    }
  }

  /* --------------------------------- Stars / progress -------------------------------- */
  function addStars(n) {
    progress.stars += n;
    updateStarUI();
    SoundEngine.playStar();
    saveProgress(progress);
  }

  function updateStarUI() {
    starCountEl.textContent = progress.stars;
  }

  function updateHomeProgress() {
    const drawPct = progress.completedDrawings.length / ANIMALS.length;
    const colorPct = progress.completedColorings.length / ANIMALS.length;
    const quizPct = Math.min(progress.quizBest / 10, 1);
    const pct = Math.round((drawPct * 0.4 + colorPct * 0.4 + quizPct * 0.2) * 100);
    homeProgressPct.textContent = pct + "%";
    homeProgressFill.style.width = pct + "%";
  }

  /* ----------------------------------- Helpers ----------------------------------------- */
  function flashEncourage(id) {
    const badge = el(id);
    const msg = ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)];
    badge.textContent = msg;
    badge.classList.remove("hidden");
    clearTimeout(badge._t);
    badge._t = setTimeout(() => badge.classList.add("hidden"), 1400);
  }

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => {
      t.classList.remove("show");
      setTimeout(() => t.remove(), 400);
    }, 2200);
  }

  function announce(msg) {
    el("sr-announcer").textContent = msg;
  }

  function downloadImage(dataUrl, filename) {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /* ------------------------------------ Confetti --------------------------------------- */
  let confettiCanvas, confettiCtx, confettiParticles = [], confettiRAF = null;
  function setupConfettiCanvas() {
    confettiCanvas = el("confetti-canvas");
    confettiCtx = confettiCanvas.getContext("2d");
    resizeConfetti();
    window.addEventListener("resize", resizeConfetti);
  }
  function resizeConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  function launchConfetti() {
    if (document.body.classList.contains("reduce-motion")) return;
    const colors = ["#FF6B6B", "#4D96FF", "#FFD93D", "#6BCB77", "#845EC2"];
    for (let i = 0; i < 70; i++) {
      confettiParticles.push({
        x: Math.random() * confettiCanvas.width,
        y: -20 - Math.random() * 200,
        vx: (Math.random() - 0.5) * 4,
        vy: 2 + Math.random() * 3,
        size: 6 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        life: 0,
      });
    }
    if (!confettiRAF) confettiRAF = requestAnimationFrame(tickConfetti);
  }
  function tickConfetti() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiParticles.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life++;
      confettiCtx.save();
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rot);
      confettiCtx.fillStyle = p.color;
      confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      confettiCtx.restore();
    });
    confettiParticles = confettiParticles.filter((p) => p.y < confettiCanvas.height + 30 && p.life < 400);
    if (confettiParticles.length > 0) {
      confettiRAF = requestAnimationFrame(tickConfetti);
    } else {
      confettiRAF = null;
    }
  }

  /* Keyboard: allow Escape to go home for keyboard users */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && currentScreen !== "home") showScreen("home");
  });
})();
