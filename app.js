(function () {
  "use strict";

  // Путь к фоновой рельефной карте в корне репозитория (если файл не найден, включится SVG-рельеф)
  var BG_IMAGE_URL = "./map-bg.jpg";

  // Временный режим калибровки координат:
  // true  — сетка 100x100/50x50 и окошко координат включены сразу; любой клик по карте пишет (x, y)
  // false — сетка скрыта, но можно временно зажать Shift (или Alt) и кликнуть по карте, либо нажать клавишу D
  var DEBUG_GRID = true;

  var SVG_NS = "http://www.w3.org/2000/svg";
  var STORAGE_SOUND_KEY = "ent_atlas_sound_enabled";
  var STORAGE_PROGRESS_KEY = "ent_atlas_progress_v1";
  var WORLD_W = 1200;
  var WORLD_H = 700;
  var MIN_CAM_W = 280;
  var MAX_CAM_W = 1480;
  var AUTOPLAY_INTERVAL_MS = 3600;
  var DEFAULT_CAMERA = { x: 0, y: 0, w: 1200, h: 700 };
  var OPTION_LETTERS = ["A", "B", "C", "D"];

  var state = {
    eraIndex: 0,
    keyframeIndex: 0,
    currentProgress: 0,
    displayedYear: 0,
    soundEnabled: true,
    dropdownOpen: false,
    sheetExpanded: false,
    isPlaying: false,
    autoplayTimer: null,
    isScrubbing: false,
    scrubPointerId: null,
    yearAnimFrame: null,
    toastTimer: null,
    camera: { x: DEFAULT_CAMERA.x, y: DEFAULT_CAMERA.y, w: DEFAULT_CAMERA.w, h: DEFAULT_CAMERA.h },
    camAnimFrame: null,
    morphAnimFrame: null,
    activePointers: new Map(),
    isDragging: false,
    dragStartScreen: null,
    dragMoved: false,
    lastPinchDist: null,
    lastPinchMid: null,
    territoryNodes: {},
    territoryCurrent: {},
    markerNodes: {},
    selectedMarker: null,
    progress: createEmptyProgress(),
    cardQuizSessionAnswers: {},
    audioCtx: null,
    audioUnlocked: false,
    audioWarmedUp: false,
    noiseBuffer: null,
    lastWhooshAt: 0,
    lastTickedIdx: -1,
    debugCalib: {
      panelVisible: DEBUG_GRID,
      showGrid: DEBUG_GRID,
      captureClicks: DEBUG_GRID,
      showWater: true,
      territoryOpacityMode: 0, // 0 = 100%, 1 = 35%, 2 = 0%
      points: [],
      lastPoint: null,
      hoverPoint: null,
      modifierHeld: false
    },
    entModal: {
      isOpen: false,
      view: "setup",
      mode: "all",
      count: 0,
      shuffle: true,
      timerSeconds: 0,
      timerRemaining: 0,
      timerInterval: null,
      questions: [],
      index: 0,
      answered: false,
      selectedIndex: -1,
      timedOut: false,
      sessionCorrect: 0,
      sessionMistakes: [],
      confirmReset: false
    }
  };

  var dom = {};

  function createEmptyProgress() {
    return {
      completedIds: {},
      attemptedIds: {},
      wrongIds: [],
      totalAnswered: 0,
      totalCorrect: 0
    };
  }

  function getQuestionId(eraId, year) {
    return String(eraId) + ":" + String(year);
  }

  function loadProgress() {
    try {
      var raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
      if (!raw) {
        state.progress = createEmptyProgress();
        return;
      }
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        state.progress = createEmptyProgress();
        return;
      }
      state.progress = {
        completedIds: parsed.completedIds && typeof parsed.completedIds === "object" ? parsed.completedIds : {},
        attemptedIds: parsed.attemptedIds && typeof parsed.attemptedIds === "object" ? parsed.attemptedIds : {},
        wrongIds: Array.isArray(parsed.wrongIds) ? parsed.wrongIds.slice() : [],
        totalAnswered: Number(parsed.totalAnswered) > 0 ? Math.floor(Number(parsed.totalAnswered)) : 0,
        totalCorrect: Number(parsed.totalCorrect) >= 0 ? Math.floor(Number(parsed.totalCorrect)) : 0
      };
    } catch (err) {
      state.progress = createEmptyProgress();
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(state.progress));
    } catch (err) {
      return;
    }
  }

  function resetAllProgress() {
    state.progress = createEmptyProgress();
    state.cardQuizSessionAnswers = {};
    saveProgress();
    updateEntBadge();
    updateQuizStatusPill();
    updateTimelineCompletionMarks();
    var era = getCurrentEra();
    var kf = era.keyframes[state.keyframeIndex];
    if (kf) renderCardQuiz(kf, era.id, true);
    showToast("Прогресс очищен");
  }

  function recordAnswer(questionId, isCorrect) {
    state.progress.totalAnswered += 1;
    state.progress.attemptedIds[questionId] = true;
    var wrongPos = state.progress.wrongIds.indexOf(questionId);
    if (isCorrect) {
      state.progress.totalCorrect += 1;
      state.progress.completedIds[questionId] = true;
      if (wrongPos !== -1) {
        state.progress.wrongIds.splice(wrongPos, 1);
      }
    } else {
      if (wrongPos === -1) {
        state.progress.wrongIds.push(questionId);
      }
    }
    saveProgress();
    updateEntBadge();
    updateQuizStatusPill();
    updateTimelineCompletionMarks();
  }

  function getAccuracyPercent() {
    if (!state.progress.totalAnswered) return 0;
    return Math.round((state.progress.totalCorrect / state.progress.totalAnswered) * 100);
  }

  function collectAllQuestions() {
    var list = [];
    if (!window.ENT_DATA || !Array.isArray(window.ENT_DATA.eras)) return list;
    window.ENT_DATA.eras.forEach(function (era) {
      if (!era.available || !Array.isArray(era.keyframes)) return;
      era.keyframes.forEach(function (kf) {
        if (!kf.quiz || !Array.isArray(kf.quiz.options) || kf.quiz.options.length < 2) return;
        list.push({
          id: getQuestionId(era.id, kf.year),
          eraId: era.id,
          eraTitle: era.title,
          year: kf.year,
          heading: kf.heading,
          question: kf.quiz.question,
          options: kf.quiz.options.slice(),
          correctIndex: kf.quiz.correctIndex,
          explanation: kf.quiz.explanation || ""
        });
      });
    });
    return list;
  }

  function getAvailableWrongQuestions() {
    var all = collectAllQuestions();
    return all.filter(function (q) {
      return state.progress.wrongIds.indexOf(q.id) !== -1;
    });
  }

  function countCompletedInCurrentEra() {
    var era = getCurrentEra();
    var count = 0;
    (era.keyframes || []).forEach(function (kf) {
      if (state.progress.completedIds[getQuestionId(era.id, kf.year)]) {
        count += 1;
      }
    });
    return count;
  }

  function countCompletedTotal(allQuestions) {
    var count = 0;
    allQuestions.forEach(function (q) {
      if (state.progress.completedIds[q.id]) count += 1;
    });
    return count;
  }

  function shuffleArray(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function prepareQuizItem(q, shouldShuffle) {
    var indexed = q.options.map(function (text, idx) {
      return { text: text, isCorrect: idx === q.correctIndex };
    });
    if (shouldShuffle) {
      shuffleArray(indexed);
    }
    var newCorrectIndex = 0;
    for (var i = 0; i < indexed.length; i++) {
      if (indexed[i].isCorrect) {
        newCorrectIndex = i;
        break;
      }
    }
    return {
      id: q.id,
      eraId: q.eraId,
      eraTitle: q.eraTitle,
      year: q.year,
      heading: q.heading,
      question: q.question,
      options: indexed.map(function (o) { return o.text; }),
      correctIndex: newCorrectIndex,
      explanation: q.explanation
    };
  }

  function updateEntBadge() {
    if (!dom.entMistakesBadge) return;
    var wrongCount = getAvailableWrongQuestions().length;
    if (wrongCount > 0) {
      dom.entMistakesBadge.textContent = String(wrongCount);
      dom.entMistakesBadge.hidden = false;
    } else {
      dom.entMistakesBadge.hidden = true;
    }
  }

  function updateQuizStatusPill() {
    if (!dom.quizStatusPill) return;
    var era = getCurrentEra();
    var total = (era.keyframes || []).length;
    var done = countCompletedInCurrentEra();
    if (state.progress.totalAnswered > 0) {
      dom.quizStatusPill.textContent = done + "/" + total + " · " + getAccuracyPercent() + "%";
    } else {
      dom.quizStatusPill.textContent = done + "/" + total;
    }
    dom.quizStatusPill.classList.toggle("is-done", total > 0 && done === total);
  }

  function updateTimelineCompletionMarks() {
    if (!dom.timelineDots) return;
    var era = getCurrentEra();
    var keyframes = era.keyframes || [];
    var buttons = dom.timelineDots.querySelectorAll(".timeline-dot-btn");
    buttons.forEach(function (btn, idx) {
      var kf = keyframes[idx];
      if (!kf) return;
      var qid = getQuestionId(era.id, kf.year);
      var isCompleted = Boolean(state.progress.completedIds[qid]);
      var isMistake = !isCompleted && state.progress.wrongIds.indexOf(qid) !== -1;
      btn.classList.toggle("is-completed", isCompleted);
      btn.classList.toggle("is-mistake", isMistake);
      var baseLabel = kf.year + " год: " + kf.heading;
      if (isCompleted) {
        btn.setAttribute("aria-label", baseLabel + " (пройдено)");
      } else if (isMistake) {
        btn.setAttribute("aria-label", baseLabel + " (была ошибка)");
      } else {
        btn.setAttribute("aria-label", baseLabel);
      }
    });
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function clonePoints(pts) {
    return pts.map(function (p) { return [p[0], p[1]]; });
  }

  function pointsToString(pts) {
    return pts.map(function (p) {
      return p[0].toFixed(1) + "," + p[1].toFixed(1);
    }).join(" ");
  }

  // Приводит два полигона к одинаковому числу вершин по периметру, если вдруг длины не совпадут
  function resamplePolygon(pts, targetCount) {
    if (!Array.isArray(pts) || pts.length === 0) return [];
    if (pts.length === targetCount) return clonePoints(pts);
    var segLengths = [];
    var total = 0;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i];
      var b = pts[(i + 1) % pts.length];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segLengths.push(len);
      total += len;
    }
    if (total === 0) {
      var fallback = [];
      for (var k = 0; k < targetCount; k++) fallback.push([pts[0][0], pts[0][1]]);
      return fallback;
    }
    var result = [];
    var step = total / targetCount;
    var segIdx = 0;
    var segStartDist = 0;
    for (var n = 0; n < targetCount; n++) {
      var targetDist = n * step;
      while (segIdx < segLengths.length - 1 && segStartDist + segLengths[segIdx] < targetDist) {
        segStartDist += segLengths[segIdx];
        segIdx++;
      }
      var segLen = segLengths[segIdx] || 1;
      var localT = clamp((targetDist - segStartDist) / segLen, 0, 1);
      var p1 = pts[segIdx];
      var p2 = pts[(segIdx + 1) % pts.length];
      result.push([lerp(p1[0], p2[0], localT), lerp(p1[1], p2[1], localT)]);
    }
    return result;
  }

  function hexToRgb(hex) {
    if (typeof hex !== "string") return { r: 100, g: 116, b: 139 };
    var clean = hex.replace("#", "").trim();
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var num = parseInt(clean, 16);
    if (isNaN(num)) return { r: 100, g: 116, b: 139 };
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function rgbToHex(r, g, b) {
    function toHex(c) {
      var s = Math.round(clamp(c, 0, 255)).toString(16);
      return s.length === 1 ? "0" + s : s;
    }
    return "#" + toHex(r) + toHex(g) + toHex(b);
  }

  function lerpColor(hexA, hexB, t) {
    if (hexA === hexB) return hexA;
    var a = hexToRgb(hexA);
    var b = hexToRgb(hexB);
    return rgbToHex(lerp(a.r, b.r, t), lerp(a.g, b.g, t), lerp(a.b, b.b, t));
  }

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, String(attrs[k]));
      });
    }
    return el;
  }

  function loadSoundPreference() {
    try {
      var saved = window.localStorage.getItem(STORAGE_SOUND_KEY);
      if (saved === "false") {
        state.soundEnabled = false;
      } else if (saved === "true") {
        state.soundEnabled = true;
      }
    } catch (err) {
      state.soundEnabled = true;
    }
  }

  function saveSoundPreference() {
    try {
      window.localStorage.setItem(STORAGE_SOUND_KEY, String(state.soundEnabled));
    } catch (err) {
      return;
    }
  }

  // Создаёт или возвращает единый AudioContext без внешних файлов
  function ensureAudioContext() {
    if (state.audioCtx) return state.audioCtx;
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      state.audioCtx = new AudioCtx();
    } catch (err) {
      state.audioCtx = null;
      return null;
    }
    return state.audioCtx;
  }

  // Разблокирует звук строго после первого действия пользователя (требование браузеров)
  function unlockAudio() {
    if (!state.soundEnabled) return;
    var ctx = ensureAudioContext();
    if (!ctx) return;
    state.audioUnlocked = true;
    try {
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        var resumePromise = ctx.resume();
        if (resumePromise && typeof resumePromise.catch === "function") {
          resumePromise.catch(function () { return; });
        }
      }
      // Короткий беззвучный импульс помогает iOS Safari сразу перевести контекст в running
      if (!state.audioWarmedUp) {
        state.audioWarmedUp = true;
        var silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        var src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      }
    } catch (err) {
      return;
    }
  }

  // Возвращает готовый к воспроизведению контекст, если звук включён и разблокирован
  function getReadyAudioContext() {
    if (!state.soundEnabled || !state.audioUnlocked) return null;
    var ctx = ensureAudioContext();
    if (!ctx || ctx.state === "closed") return null;
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      try {
        var resumePromise = ctx.resume();
        if (resumePromise && typeof resumePromise.catch === "function") {
          resumePromise.catch(function () { return; });
        }
      } catch (err) {
        return null;
      }
    }
    return ctx;
  }

  // Кэширует буфер белого шума для мягкого «вуша» камеры
  function getNoiseBuffer(ctx) {
    if (state.noiseBuffer) return state.noiseBuffer;
    try {
      var durationSec = 0.44;
      var length = Math.floor(ctx.sampleRate * durationSec);
      var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      state.noiseBuffer = buffer;
      return buffer;
    } catch (err) {
      return null;
    }
  }

  // 1. Тихий мягкий щелчок/щипок при смене года (чуть выше вперёд, чуть ниже назад)
  function playYearTick(direction) {
    var ctx = getReadyAudioContext();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var baseFreq = direction < 0 ? 460 : 540;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, now + 0.065);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    } catch (err) {
      return;
    }
  }

  // 2. Короткий ненавязчивый «вуш» через полосовой фильтр шума при перелёте камеры
  function playCameraWhoosh() {
    var ctx = getReadyAudioContext();
    if (!ctx) return;
    var perfNow = window.performance.now();
    if (perfNow - state.lastWhooshAt < 220) return;
    state.lastWhooshAt = perfNow;
    try {
      var buffer = getNoiseBuffer(ctx);
      if (!buffer) return;
      var now = ctx.currentTime;
      var src = ctx.createBufferSource();
      src.buffer = buffer;

      var filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(1.5, now);
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.exponentialRampToValueAtTime(920, now + 0.14);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.38);

      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.07);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.39);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.41);
    } catch (err) {
      return;
    }
  }

  // 3а. Приятный двухнотный мажорный аккорд (C5 + E5) при правильном ответе
  function playCorrectSound() {
    var ctx = getReadyAudioContext();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var notes = [
        { freq: 523.25, delay: 0, dur: 0.34, peak: 0.07 },
        { freq: 659.25, delay: 0.075, dur: 0.42, peak: 0.075 }
      ];
      notes.forEach(function (n) {
        var t = now + n.delay;
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(n.freq, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(n.peak, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + n.dur + 0.02);
      });
    } catch (err) {
      return;
    }
  }

  // 3б. Мягкий приглушённый низкий тон при ошибке или окончании времени
  function playWrongSound() {
    var ctx = getReadyAudioContext();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var filter = ctx.createBiquadFilter();
      var gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(155, now + 0.24);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(460, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch (err) {
      return;
    }
  }

  function showToast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      dom.toast.hidden = true;
    }, 2600);
  }

  function getCurrentEra() {
    return window.ENT_DATA.eras[state.eraIndex];
  }

  function isMobileViewport() {
    return window.matchMedia("(max-width: 767px)").matches;
  }

  function getDotPercent(index, total) {
    if (total <= 1) return 50;
    return (index / (total - 1)) * 100;
  }

  // ===== ВРЕМЕННЫЙ РЕЖИМ КАЛИБРОВКИ КООРДИНАТ (DEBUG_GRID) =====

  function injectDebugStyles() {
    if (document.getElementById("debug-calib-styles")) return;
    var style = document.createElement("style");
    style.id = "debug-calib-styles";
    style.textContent =
      ".history-map.is-calib-mode { cursor: crosshair; }" +
      ".history-map.is-calib-mode.is-dragging { cursor: grabbing; }" +
      ".debug-calib-panel {" +
      "  position: fixed; top: calc(max(18px, env(safe-area-inset-top)) + 64px);" +
      "  left: max(18px, env(safe-area-inset-left)); z-index: 48;" +
      "  width: 282px; max-width: calc(100vw - 36px);" +
      "  padding: 11px 12px 12px; border-radius: 14px;" +
      "  background: rgba(6, 15, 29, 0.92);" +
      "  border: 1px solid rgba(56, 189, 248, 0.55);" +
      "  backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);" +
      "  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.6);" +
      "  color: #f8fafc; font-size: 12px; line-height: 1.4;" +
      "  display: flex; flex-direction: column; gap: 8px;" +
      "}" +
      ".debug-calib-panel[hidden] { display: none; }" +
      ".debug-calib-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }" +
      ".debug-calib-title { font-size: 11px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #38bdf8; }" +
      ".debug-calib-close { width: 22px; height: 22px; border-radius: 50%; background: rgba(148,197,255,0.12); color: #cbd5e1; font-size: 15px; line-height: 1; display: inline-flex; align-items: center; justify-content: center; }" +
      ".debug-calib-close:hover { background: rgba(239,68,68,0.28); color: #fff; }" +
      ".debug-calib-readout { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; background: rgba(2,8,20,0.7); border: 1px solid rgba(148,197,255,0.18); border-radius: 9px; padding: 7px 9px; color: #e2e8f0; display: flex; flex-direction: column; gap: 3px; }" +
      ".debug-calib-highlight { color: #ffb35c; font-weight: 700; }" +
      ".debug-calib-buffer { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; line-height: 1.35; max-height: 76px; overflow-y: auto; word-break: break-word; background: rgba(2,8,20,0.78); border: 1px solid rgba(255,179,92,0.28); border-radius: 9px; padding: 6px 8px; color: #5eead4; user-select: text; -webkit-user-select: text; }" +
      ".debug-calib-buffer[hidden] { display: none; }" +
      ".debug-calib-btns { display: flex; flex-wrap: wrap; gap: 5px; }" +
      ".debug-calib-btn { padding: 5px 8px; border-radius: 8px; font-size: 11px; font-weight: 600; background: rgba(148,197,255,0.12); border: 1px solid rgba(148,197,255,0.24); color: #e2e8f0; transition: background 150ms ease, border-color 150ms ease; }" +
      ".debug-calib-btn:hover { background: rgba(148,197,255,0.22); }" +
      ".debug-calib-btn.is-on { background: rgba(56,189,248,0.22); border-color: #38bdf8; color: #e0f2fe; }" +
      ".debug-calib-btn.is-accent { background: rgba(255,138,43,0.22); border-color: rgba(255,179,92,0.6); color: #fff7ed; }" +
      ".debug-calib-hint { font-size: 10px; color: #8fa3bf; }" +
      ".debug-grid-text { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; font-weight: 700; fill: #38bdf8; paint-order: stroke; stroke: rgba(2,8,20,0.9); stroke-width: 2.5px; }" +
      ".debug-grid-pin-text { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; font-weight: 800; fill: #fff7ed; paint-order: stroke; stroke: rgba(2,8,20,0.95); stroke-width: 3px; }" +
      "@media (max-width: 767px) {" +
      "  .debug-calib-panel { top: calc(max(12px, env(safe-area-inset-top)) + 54px); left: max(12px, env(safe-area-inset-left)); width: min(246px, calc(100vw - 68px)); padding: 9px 10px; gap: 6px; }" +
      "  .debug-calib-hint { display: none; }" +
      "}";
    document.head.appendChild(style);
  }

  function buildDebugGridLayer() {
    if (!dom.svg || document.getElementById("layer-debug-grid")) return;
    var layer = createSvgEl("g", {
      id: "layer-debug-grid",
      "pointer-events": "none"
    });

    var gridGroup = createSvgEl("g", { id: "debug-grid-lines" });
    var x, y;
    // Тонкая вспомогательная сетка каждые 50 px
    for (x = 50; x < WORLD_W; x += 100) {
      gridGroup.appendChild(createSvgEl("line", {
        x1: x, y1: 0, x2: x, y2: WORLD_H,
        stroke: "rgba(56, 189, 248, 0.22)", "stroke-width": 0.7, "stroke-dasharray": "4 6"
      }));
    }
    for (y = 50; y < WORLD_H; y += 100) {
      gridGroup.appendChild(createSvgEl("line", {
        x1: 0, y1: y, x2: WORLD_W, y2: y,
        stroke: "rgba(56, 189, 248, 0.22)", "stroke-width": 0.7, "stroke-dasharray": "4 6"
      }));
    }
    // Основная сетка каждые 100 px с подписями осей
    for (x = 0; x <= WORLD_W; x += 100) {
      gridGroup.appendChild(createSvgEl("line", {
        x1: x, y1: 0, x2: x, y2: WORLD_H,
        stroke: "rgba(56, 189, 248, 0.48)", "stroke-width": 1
      }));
      if (x > 0 && x < WORLD_W) {
        var txTop = createSvgEl("text", { x: x, y: 14, "text-anchor": "middle", class: "debug-grid-text" });
        txTop.textContent = String(x);
        var txBot = createSvgEl("text", { x: x, y: WORLD_H - 6, "text-anchor": "middle", class: "debug-grid-text" });
        txBot.textContent = String(x);
        gridGroup.appendChild(txTop);
        gridGroup.appendChild(txBot);
      }
    }
    for (y = 0; y <= WORLD_H; y += 100) {
      gridGroup.appendChild(createSvgEl("line", {
        x1: 0, y1: y, x2: WORLD_W, y2: y,
        stroke: "rgba(56, 189, 248, 0.48)", "stroke-width": 1
      }));
      if (y > 0 && y < WORLD_H) {
        var tyLeft = createSvgEl("text", { x: 6, y: y - 4, "text-anchor": "start", class: "debug-grid-text" });
        tyLeft.textContent = String(y);
        var tyRight = createSvgEl("text", { x: WORLD_W - 6, y: y - 4, "text-anchor": "end", class: "debug-grid-text" });
        tyRight.textContent = String(y);
        gridGroup.appendChild(tyLeft);
        gridGroup.appendChild(tyRight);
      }
    }
    // Яркая рамка 1200x700 для точного совпадения границ картинки
    gridGroup.appendChild(createSvgEl("rect", {
      x: 0, y: 0, width: WORLD_W, height: WORLD_H,
      fill: "none", stroke: "#ff8a2b", "stroke-width": 2.4, "stroke-dasharray": "10 6"
    }));
    // Подписи на пересечениях каждые 200 px
    for (x = 200; x < WORLD_W; x += 200) {
      for (y = 200; y < WORLD_H; y += 200) {
        var cross = createSvgEl("text", {
          x: x + 4, y: y - 4, "text-anchor": "start", class: "debug-grid-text", opacity: 0.72
        });
        cross.textContent = x + "," + y;
        gridGroup.appendChild(cross);
      }
    }

    var pointsGroup = createSvgEl("g", { id: "debug-calib-points" });
    layer.appendChild(gridGroup);
    layer.appendChild(pointsGroup);
    dom.svg.appendChild(layer);

    dom.debugLayer = layer;
    dom.debugGridLines = gridGroup;
    dom.debugPointsLayer = pointsGroup;
  }

  function buildDebugPanel() {
    var shell = document.getElementById("app-shell");
    if (!shell || document.getElementById("debug-calib-panel")) return;
    var panel = document.createElement("div");
    panel.id = "debug-calib-panel";
    panel.className = "debug-calib-panel";
    panel.innerHTML =
      "<div class=\"debug-calib-head\">" +
      "  <span class=\"debug-calib-title\">Калибровка 1200×700</span>" +
      "  <button type=\"button\" class=\"debug-calib-close\" id=\"dbg-close-btn\" title=\"Скрыть панель (клавиша D)\">&times;</button>" +
      "</div>" +
      "<div class=\"debug-calib-readout\">" +
      "  <span id=\"dbg-hover-coords\">Курсор: x=—, y=—</span>" +
      "  <span id=\"dbg-last-coords\" class=\"debug-calib-highlight\">Клик: —</span>" +
      "</div>" +
      "<div class=\"debug-calib-buffer\" id=\"dbg-buffer\" hidden></div>" +
      "<div class=\"debug-calib-btns\">" +
      "  <button type=\"button\" class=\"debug-calib-btn\" id=\"dbg-capture-btn\" title=\"Перехватывать обычные клики\">Пипетка</button>" +
      "  <button type=\"button\" class=\"debug-calib-btn\" id=\"dbg-grid-btn\" title=\"Показать/скрыть сетку\">Сетка</button>" +
      "  <button type=\"button\" class=\"debug-calib-btn\" id=\"dbg-opacity-btn\" title=\"Прозрачность полигонов\">Заливка: 100%</button>" +
      "  <button type=\"button\" class=\"debug-calib-btn\" id=\"dbg-water-btn\" title=\"Показать/скрыть SVG-воду\">Вода: вкл</button>" +
      "  <button type=\"button\" class=\"debug-calib-btn is-accent\" id=\"dbg-copy-btn\" title=\"Скопировать последнюю точку или массив\">Копировать</button>" +
      "  <button type=\"button\" class=\"debug-calib-btn\" id=\"dbg-clear-btn\" title=\"Очистить метки\">Очистить</button>" +
      "</div>" +
      "<span class=\"debug-calib-hint\">Shift/Alt + клик работает всегда · D — показать/скрыть</span>";
    shell.appendChild(panel);

    dom.debugPanel = panel;
    dom.dbgHover = document.getElementById("dbg-hover-coords");
    dom.dbgLast = document.getElementById("dbg-last-coords");
    dom.dbgBuffer = document.getElementById("dbg-buffer");
    dom.dbgCaptureBtn = document.getElementById("dbg-capture-btn");
    dom.dbgGridBtn = document.getElementById("dbg-grid-btn");
    dom.dbgOpacityBtn = document.getElementById("dbg-opacity-btn");
    dom.dbgWaterBtn = document.getElementById("dbg-water-btn");
    dom.dbgCopyBtn = document.getElementById("dbg-copy-btn");
    dom.dbgClearBtn = document.getElementById("dbg-clear-btn");
    dom.dbgCloseBtn = document.getElementById("dbg-close-btn");

    dom.dbgCaptureBtn.addEventListener("click", function () {
      state.debugCalib.captureClicks = !state.debugCalib.captureClicks;
      syncDebugUI();
    });
    dom.dbgGridBtn.addEventListener("click", function () {
      state.debugCalib.showGrid = !state.debugCalib.showGrid;
      syncDebugUI();
    });
    dom.dbgOpacityBtn.addEventListener("click", function () {
      state.debugCalib.territoryOpacityMode = (state.debugCalib.territoryOpacityMode + 1) % 3;
      syncDebugUI();
    });
    dom.dbgWaterBtn.addEventListener("click", function () {
      state.debugCalib.showWater = !state.debugCalib.showWater;
      syncDebugUI();
    });
    dom.dbgCopyBtn.addEventListener("click", copyDebugCoords);
    dom.dbgClearBtn.addEventListener("click", function () {
      state.debugCalib.points = [];
      state.debugCalib.lastPoint = null;
      renderDebugPoints();
      syncDebugUI();
    });
    dom.dbgCloseBtn.addEventListener("click", function () {
      state.debugCalib.panelVisible = false;
      state.debugCalib.showGrid = false;
      state.debugCalib.captureClicks = false;
      syncDebugUI();
    });
  }

  function isCalibrationClick(event) {
    return Boolean(
      state.debugCalib.captureClicks ||
      (event && (event.shiftKey || event.altKey)) ||
      state.debugCalib.modifierHeld
    );
  }

  function syncDebugUI() {
    var d = state.debugCalib;
    if (dom.debugPanel) {
      dom.debugPanel.hidden = !d.panelVisible;
    }
    if (dom.debugGridLines) {
      dom.debugGridLines.style.display = d.showGrid ? "" : "none";
    }
    if (dom.svg) {
      dom.svg.classList.toggle("is-calib-mode", d.captureClicks || d.modifierHeld);
    }
    if (dom.territoryLayer) {
      var opacities = ["", "0.35", "0"];
      dom.territoryLayer.style.opacity = opacities[d.territoryOpacityMode] || "";
    }
    if (dom.waterLayer) {
      dom.waterLayer.style.display = d.showWater ? "" : "none";
    }
    if (dom.dbgCaptureBtn) {
      dom.dbgCaptureBtn.classList.toggle("is-on", d.captureClicks);
    }
    if (dom.dbgGridBtn) {
      dom.dbgGridBtn.classList.toggle("is-on", d.showGrid);
    }
    if (dom.dbgOpacityBtn) {
      var labels = ["100%", "35%", "0%"];
      dom.dbgOpacityBtn.textContent = "Заливка: " + labels[d.territoryOpacityMode];
      dom.dbgOpacityBtn.classList.toggle("is-on", d.territoryOpacityMode !== 0);
    }
    if (dom.dbgWaterBtn) {
      dom.dbgWaterBtn.textContent = d.showWater ? "Вода: вкл" : "Вода: выкл";
      dom.dbgWaterBtn.classList.toggle("is-on", !d.showWater);
    }
    if (dom.dbgLast) {
      if (d.lastPoint) {
        dom.dbgLast.textContent = "Клик: [" + d.lastPoint[0] + ", " + d.lastPoint[1] + "]";
      } else {
        dom.dbgLast.textContent = "Клик: —";
      }
    }
    if (dom.dbgBuffer) {
      if (d.points.length > 0) {
        dom.dbgBuffer.hidden = false;
        dom.dbgBuffer.textContent = formatDebugPointsArray();
      } else {
        dom.dbgBuffer.hidden = true;
        dom.dbgBuffer.textContent = "";
      }
    }
  }

  function formatDebugPointsArray() {
    return "[" + state.debugCalib.points.map(function (p) {
      return "[" + p[0] + ", " + p[1] + "]";
    }).join(", ") + "]";
  }

  function renderDebugPoints() {
    if (!dom.debugPointsLayer) return;
    dom.debugPointsLayer.innerHTML = "";
    var pts = state.debugCalib.points;
    if (!pts.length) return;

    if (pts.length >= 2) {
      dom.debugPointsLayer.appendChild(createSvgEl("polyline", {
        points: pts.map(function (p) { return p[0] + "," + p[1]; }).join(" "),
        fill: pts.length >= 3 ? "rgba(255, 138, 43, 0.14)" : "none",
        stroke: "#ffb35c",
        "stroke-width": 1.6,
        "stroke-dasharray": "5 4"
      }));
    }

    pts.forEach(function (p, i) {
      dom.debugPointsLayer.appendChild(createSvgEl("circle", {
        cx: p[0], cy: p[1], r: 4,
        fill: "#ff8a2b", stroke: "#fff7ed", "stroke-width": 1.4
      }));
      var txt = createSvgEl("text", {
        x: p[0] + 6, y: p[1] - 6, class: "debug-grid-pin-text"
      });
      txt.textContent = (i + 1) + ": " + p[0] + "," + p[1];
      dom.debugPointsLayer.appendChild(txt);
    });
  }

  function recordDebugPoint(clientX, clientY) {
    var pt = clientToSvgPoint(clientX, clientY);
    var rx = Math.round(pt.x);
    var ry = Math.round(pt.y);
    var pair = [rx, ry];
    state.debugCalib.lastPoint = pair;
    state.debugCalib.points.push(pair);
    if (!state.debugCalib.panelVisible) {
      state.debugCalib.panelVisible = true;
    }
    renderDebugPoints();
    syncDebugUI();

    console.log(
      "[CALIB #" + state.debugCalib.points.length + "] [" + rx + ", " + ry + "]  |  x: " + rx + ", y: " + ry
    );
    if (state.debugCalib.points.length > 1) {
      console.log("[CALIB POLYGON]", formatDebugPointsArray());
    }
  }

  function copyDebugCoords() {
    var d = state.debugCalib;
    if (!d.lastPoint && !d.points.length) {
      showToast("Сначала кликни по карте");
      return;
    }
    var text = d.points.length > 1
      ? formatDebugPointsArray()
      : "[" + d.lastPoint[0] + ", " + d.lastPoint[1] + "]";
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(function () {
        showToast(d.points.length > 1 ? "Полигон скопирован (" + d.points.length + " т.)" : "Скопировано: " + text);
      }).catch(function () {
        fallbackCopyText(text);
      });
    } else {
      fallbackCopyText(text);
    }
  }

  function fallbackCopyText(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("Скопировано в буфер");
    } catch (err) {
      showToast("Не удалось скопировать — возьми из консоли");
    }
  }

  function initDebugCalibration() {
    injectDebugStyles();
    buildDebugGridLayer();
    buildDebugPanel();
    syncDebugUI();

    dom.svg.addEventListener("pointermove", function (event) {
      if (!state.debugCalib.panelVisible && !state.debugCalib.modifierHeld) return;
      var pt = clientToSvgPoint(event.clientX, event.clientY);
      var rx = Math.round(pt.x);
      var ry = Math.round(pt.y);
      state.debugCalib.hoverPoint = [rx, ry];
      if (dom.dbgHover) {
        dom.dbgHover.textContent = "Курсор: x=" + rx + ", y=" + ry;
      }
    });

    dom.svg.addEventListener("pointerleave", function () {
      if (dom.dbgHover) dom.dbgHover.textContent = "Курсор: x=—, y=—";
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Shift" || event.key === "Alt") {
        state.debugCalib.modifierHeld = true;
        if (dom.svg) dom.svg.classList.add("is-calib-mode");
      }
    });
    document.addEventListener("keyup", function (event) {
      if (event.key === "Shift" || event.key === "Alt") {
        state.debugCalib.modifierHeld = Boolean(event.shiftKey || event.altKey);
        if (dom.svg) dom.svg.classList.toggle("is-calib-mode", state.debugCalib.captureClicks || state.debugCalib.modifierHeld);
      }
    });
    window.addEventListener("blur", function () {
      state.debugCalib.modifierHeld = false;
      if (dom.svg) dom.svg.classList.toggle("is-calib-mode", state.debugCalib.captureClicks);
    });
  }

  // ===== КОНЕЦ БЛОКА КАЛИБРОВКИ =====

  function ensureDynamicControls() {
    var yearRow = document.querySelector(".timeline-year-row");
    if (yearRow && !document.getElementById("play-toggle-btn")) {
      var playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.id = "play-toggle-btn";
      playBtn.className = "play-toggle-btn";
      playBtn.setAttribute("aria-label", "Автопроигрывание эпохи");
      playBtn.setAttribute("aria-pressed", "false");
      playBtn.title = "Автопроигрывание (Пробел)";
      playBtn.innerHTML =
        "<svg class=\"icon-play\" viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\">" +
        "<polygon points=\"7 4 20 12 7 20 7 4\"></polygon></svg>" +
        "<svg class=\"icon-pause\" viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\">" +
        "<rect x=\"6\" y=\"5\" width=\"4\" height=\"14\" rx=\"1\"></rect>" +
        "<rect x=\"14\" y=\"5\" width=\"4\" height=\"14\" rx=\"1\"></rect></svg>";
      yearRow.appendChild(playBtn);
    }

    var trackInner = document.getElementById("timeline-track-inner");
    if (trackInner && !document.getElementById("timeline-scrubber-thumb")) {
      var thumb = document.createElement("div");
      thumb.id = "timeline-scrubber-thumb";
      thumb.className = "timeline-scrubber-thumb";
      thumb.setAttribute("role", "slider");
      thumb.setAttribute("tabindex", "0");
      thumb.setAttribute("aria-label", "Ползунок хронологии");
      trackInner.appendChild(thumb);
    }

    var mapStage = document.getElementById("map-stage");
    if (mapStage && !document.getElementById("marker-popover")) {
      var pop = document.createElement("div");
      pop.id = "marker-popover";
      pop.className = "marker-popover";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-live", "polite");
      pop.hidden = true;
      pop.innerHTML =
        "<div class=\"marker-popover-top\">" +
        "<div class=\"marker-popover-badges\">" +
        "<span class=\"marker-popover-type\" id=\"popover-type\">Событие</span>" +
        "<span class=\"marker-popover-date\" id=\"popover-date\"></span>" +
        "</div>" +
        "<button type=\"button\" class=\"marker-popover-close\" id=\"popover-close-btn\" aria-label=\"Закрыть подсказку\">&times;</button>" +
        "</div>" +
        "<div class=\"marker-popover-title\" id=\"popover-title\"></div>" +
        "<p class=\"marker-popover-desc\" id=\"popover-desc\"></p>";
      mapStage.appendChild(pop);
    }
  }

  function initBackgroundSource() {
    if (!dom.customBgImage || !dom.proceduralRelief) return;
    if (BG_IMAGE_URL && BG_IMAGE_URL.trim() !== "") {
      dom.customBgImage.addEventListener("error", function () {
        dom.customBgImage.setAttribute("hidden", "hidden");
        dom.customBgImage.style.display = "none";
        dom.proceduralRelief.removeAttribute("hidden");
        dom.proceduralRelief.style.display = "";
        showToast("Файл map-bg.jpg не найден, включён SVG-рельеф");
      }, { once: true });
      dom.customBgImage.addEventListener("load", function () {
        dom.customBgImage.removeAttribute("hidden");
        dom.customBgImage.style.display = "";
        dom.proceduralRelief.setAttribute("hidden", "hidden");
        dom.proceduralRelief.style.display = "none";
      }, { once: true });
      dom.customBgImage.setAttribute("href", BG_IMAGE_URL.trim());
    } else {
      dom.customBgImage.setAttribute("hidden", "hidden");
      dom.customBgImage.style.display = "none";
      dom.proceduralRelief.removeAttribute("hidden");
      dom.proceduralRelief.style.display = "";
    }
  }

  function resolveTerritoryState(meta, kf) {
    var overrides = (kf && kf.territories && kf.territories[meta.id]) || {};
    return {
      points: clonePoints(overrides.points || meta.defaultPoints),
      fill: overrides.fill || meta.defaultFill,
      fillOpacity: overrides.fillOpacity !== undefined ? overrides.fillOpacity : meta.defaultFillOpacity,
      strokeOpacity: overrides.strokeOpacity !== undefined ? overrides.strokeOpacity : meta.defaultStrokeOpacity,
      opacity: overrides.opacity !== undefined ? overrides.opacity : 1,
      labelX: overrides.labelX !== undefined ? overrides.labelX : meta.defaultLabelX,
      labelY: overrides.labelY !== undefined ? overrides.labelY : meta.defaultLabelY
    };
  }

  function applyTerritoryState(id, st) {
    var node = state.territoryNodes[id];
    if (!node) return;
    state.territoryCurrent[id] = {
      points: clonePoints(st.points),
      fill: st.fill,
      fillOpacity: st.fillOpacity,
      strokeOpacity: st.strokeOpacity,
      opacity: st.opacity,
      labelX: st.labelX,
      labelY: st.labelY
    };
    node.poly.setAttribute("points", pointsToString(st.points));
    node.poly.setAttribute("fill", st.fill);
    node.poly.setAttribute("fill-opacity", String(st.fillOpacity));
    node.poly.setAttribute("stroke-opacity", String(st.strokeOpacity));
    node.poly.setAttribute("opacity", String(st.opacity));
    node.labelGroup.setAttribute("transform", "translate(" + st.labelX.toFixed(1) + " " + st.labelY.toFixed(1) + ")");
    node.labelGroup.setAttribute("opacity", String(st.opacity));
  }

  function interpolateTerritoryState(fromSt, toSt, t) {
    var fromPts = fromSt.points;
    var toPts = toSt.points;
    if (fromPts.length !== toPts.length) {
      var targetLen = Math.max(fromPts.length, toPts.length);
      fromPts = resamplePolygon(fromPts, targetLen);
      toPts = resamplePolygon(toPts, targetLen);
    }
    var morphed = [];
    for (var i = 0; i < fromPts.length; i++) {
      morphed.push([
        lerp(fromPts[i][0], toPts[i][0], t),
        lerp(fromPts[i][1], toPts[i][1], t)
      ]);
    }
    return {
      points: morphed,
      fill: lerpColor(fromSt.fill, toSt.fill, t),
      fillOpacity: lerp(fromSt.fillOpacity, toSt.fillOpacity, t),
      strokeOpacity: lerp(fromSt.strokeOpacity, toSt.strokeOpacity, t),
      opacity: lerp(fromSt.opacity, toSt.opacity, t),
      labelX: lerp(fromSt.labelX, toSt.labelX, t),
      labelY: lerp(fromSt.labelY, toSt.labelY, t)
    };
  }

  function buildMapLayers() {
    var era = getCurrentEra();
    var metaList = era.territoriesMeta || [];
    dom.territoryLayer.innerHTML = "";
    dom.labelLayer.innerHTML = "";
    dom.markerLayer.innerHTML = "";
    state.territoryNodes = {};
    state.territoryCurrent = {};
    state.markerNodes = {};
    closeMarkerPopover();

    metaList.forEach(function (t) {
      var poly = createSvgEl("polygon", {
        class: "territory-poly",
        "data-territory": t.id,
        points: pointsToString(t.defaultPoints),
        fill: t.defaultFill,
        "fill-opacity": t.defaultFillOpacity,
        "stroke-opacity": t.defaultStrokeOpacity,
        opacity: 1
      });
      dom.territoryLayer.appendChild(poly);

      var labelGroup = createSvgEl("g", {
        class: "territory-label-group",
        "data-label-for": t.id,
        transform: "translate(" + t.defaultLabelX + " " + t.defaultLabelY + ")",
        opacity: 1
      });
      var lines = t.label.split("\n");
      lines.forEach(function (lineText, i) {
        var offset = (i - (lines.length - 1) / 2) * 15;
        var textEl = createSvgEl("text", {
          x: 0,
          y: offset,
          "text-anchor": "middle",
          "dominant-baseline": "middle",
          class: t.labelClass
        });
        textEl.textContent = lineText;
        labelGroup.appendChild(textEl);
      });
      dom.labelLayer.appendChild(labelGroup);

      state.territoryNodes[t.id] = { poly: poly, labelGroup: labelGroup, meta: t };
      state.territoryCurrent[t.id] = {
        points: clonePoints(t.defaultPoints),
        fill: t.defaultFill,
        fillOpacity: t.defaultFillOpacity,
        strokeOpacity: t.defaultStrokeOpacity,
        opacity: 1,
        labelX: t.defaultLabelX,
        labelY: t.defaultLabelY
      };
    });
  }

  function ensureMarkerNode(m) {
    if (state.markerNodes[m.id]) return state.markerNodes[m.id];

    var g = createSvgEl("g", {
      class: "map-marker",
      "data-marker-id": m.id,
      transform: "translate(" + m.x + " " + m.y + ")"
    });
    var pulse = createSvgEl("circle", {
      class: "marker-pulse-ring",
      cx: 0,
      cy: 0,
      r: m.type === "battle" ? 13 : 9,
      opacity: 0
    });
    g.appendChild(pulse);

    var iconWrap = createSvgEl("g", {
      class: "marker-icon-wrap",
      filter: "url(#marker-glow)"
    });
    if (m.type === "battle") {
      iconWrap.appendChild(createSvgEl("use", {
        href: "#icon-swords",
        x: -15,
        y: -15,
        width: 30,
        height: 30
      }));
    } else {
      iconWrap.appendChild(createSvgEl("use", {
        href: "#icon-city",
        x: -10,
        y: -10,
        width: 20,
        height: 20
      }));
    }
    g.appendChild(iconWrap);

    var label = createSvgEl("text", {
      x: 0,
      y: m.type === "battle" ? 26 : 19,
      "text-anchor": "middle",
      class: m.type === "battle" ? "marker-label" : "marker-label marker-label-city"
    });
    label.textContent = m.name;
    g.appendChild(label);

    var entry = { root: g, pulse: pulse, label: label, data: m };
    g.addEventListener("click", function (event) {
      if (isCalibrationClick(event)) {
        if (!state.dragMoved) {
          event.stopPropagation();
          recordDebugPoint(event.clientX, event.clientY);
        }
        return;
      }
      event.stopPropagation();
      if (state.dragMoved) return;
      openMarkerPopover(entry.data);
    });

    dom.markerLayer.appendChild(g);
    state.markerNodes[m.id] = entry;
    return entry;
  }

  function updateMarkersForKeyframe(kf) {
    var activeList = (kf && Array.isArray(kf.markers)) ? kf.markers : [];
    var visibleMap = {};

    activeList.forEach(function (m) {
      visibleMap[m.id] = m;
      var entry = ensureMarkerNode(m);
      entry.data = m;
      entry.root.setAttribute("transform", "translate(" + m.x + " " + m.y + ")");
      entry.label.textContent = m.name;
      entry.root.classList.add("is-visible");
      entry.pulse.setAttribute("opacity", m.isActive ? "0.95" : "0");
    });

    Object.keys(state.markerNodes).forEach(function (id) {
      if (!visibleMap[id]) {
        state.markerNodes[id].root.classList.remove("is-visible");
        state.markerNodes[id].pulse.setAttribute("opacity", "0");
      }
    });

    if (state.selectedMarker && !visibleMap[state.selectedMarker.id]) {
      closeMarkerPopover();
    } else if (state.selectedMarker && visibleMap[state.selectedMarker.id]) {
      state.selectedMarker = visibleMap[state.selectedMarker.id];
      populateMarkerPopover(state.selectedMarker);
      positionMarkerPopover();
    }
  }

  function svgPointToScreen(svgX, svgY) {
    var ctm = dom.svg.getScreenCTM();
    if (!ctm) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    var pt = dom.svg.createSVGPoint();
    pt.x = svgX;
    pt.y = svgY;
    var res = pt.matrixTransform(ctm);
    return { x: res.x, y: res.y };
  }

  function populateMarkerPopover(marker) {
    var isCity = marker.type === "city";
    dom.popoverType.textContent = isCity ? "Город" : "Сражение";
    dom.popoverType.classList.toggle("is-city", isCity);
    dom.popoverDate.textContent = marker.dateLabel || "";
    dom.popoverTitle.textContent = marker.name;
    dom.popoverDesc.textContent = marker.note || "";
  }

  function positionMarkerPopover() {
    if (!state.selectedMarker || dom.popover.hidden) return;
    var pos = svgPointToScreen(state.selectedMarker.x, state.selectedMarker.y);
    var popW = dom.popover.offsetWidth || 276;
    var popH = dom.popover.offsetHeight || 132;
    var mobile = isMobileViewport();

    var left = pos.x - popW / 2;
    var top = pos.y - popH - 22;

    var minTop = mobile ? 66 : 82;
    var maxRight = mobile ? window.innerWidth - 14 : window.innerWidth - 408;
    if (maxRight < popW + 24) {
      maxRight = window.innerWidth - 14;
    }
    var maxBottom = mobile ? window.innerHeight - 236 : window.innerHeight - 166;

    if (top < minTop) {
      top = pos.y + 24;
    }
    left = clamp(left, 14, Math.max(14, maxRight - popW));
    top = clamp(top, minTop, Math.max(minTop, maxBottom - popH));

    dom.popover.style.left = left.toFixed(0) + "px";
    dom.popover.style.top = top.toFixed(0) + "px";
  }

  function openMarkerPopover(marker) {
    state.selectedMarker = marker;
    populateMarkerPopover(marker);
    dom.popover.hidden = false;
    positionMarkerPopover();
  }

  function closeMarkerPopover() {
    state.selectedMarker = null;
    if (dom.popover) dom.popover.hidden = true;
  }

  function clampCamera(cam) {
    var aspect = WORLD_W / WORLD_H;
    var w = clamp(cam.w, MIN_CAM_W, MAX_CAM_W);
    var h = w / aspect;
    var minX = -320;
    var maxX = WORLD_W + 320 - w;
    var minY = -200;
    var maxY = WORLD_H + 200 - h;
    return {
      x: clamp(cam.x, minX, maxX),
      y: clamp(cam.y, minY, maxY),
      w: w,
      h: h
    };
  }

  function applyCamera(cam) {
    var clamped = clampCamera(cam);
    state.camera = clamped;
    dom.svg.setAttribute(
      "viewBox",
      clamped.x.toFixed(2) + " " + clamped.y.toFixed(2) + " " + clamped.w.toFixed(2) + " " + clamped.h.toFixed(2)
    );
    positionMarkerPopover();
  }

  function cancelCameraAnimation() {
    if (state.camAnimFrame) {
      window.cancelAnimationFrame(state.camAnimFrame);
      state.camAnimFrame = null;
    }
  }

  function cancelMorphAnimation() {
    if (state.morphAnimFrame) {
      window.cancelAnimationFrame(state.morphAnimFrame);
      state.morphAnimFrame = null;
    }
  }

  function animateCameraTo(targetCam, instant) {
    cancelCameraAnimation();
    var goal = clampCamera(targetCam);
    if (instant) {
      applyCamera(goal);
      return;
    }
    var start = {
      x: state.camera.x,
      y: state.camera.y,
      w: state.camera.w,
      h: state.camera.h
    };
    var distance = Math.hypot(goal.x - start.x, goal.y - start.y) + Math.abs(goal.w - start.w);
    if (distance > 18) {
      playCameraWhoosh();
    }
    var duration = 820;
    var startTime = window.performance.now();
    function step(now) {
      var t = Math.min((now - startTime) / duration, 1);
      var eased = easeInOutCubic(t);
      applyCamera({
        x: lerp(start.x, goal.x, eased),
        y: lerp(start.y, goal.y, eased),
        w: lerp(start.w, goal.w, eased),
        h: lerp(start.h, goal.h, eased)
      });
      if (t < 1) {
        state.camAnimFrame = window.requestAnimationFrame(step);
      } else {
        state.camAnimFrame = null;
      }
    }
    state.camAnimFrame = window.requestAnimationFrame(step);
  }

  function morphTerritoriesToKeyframe(kf, instant) {
    cancelMorphAnimation();
    var metaList = getCurrentEra().territoriesMeta || [];
    if (!metaList.length) return;

    if (instant) {
      metaList.forEach(function (meta) {
        applyTerritoryState(meta.id, resolveTerritoryState(meta, kf));
      });
      return;
    }

    var jobs = metaList.map(function (meta) {
      var fromSt = state.territoryCurrent[meta.id] || resolveTerritoryState(meta, kf);
      var toSt = resolveTerritoryState(meta, kf);
      return { id: meta.id, from: fromSt, to: toSt };
    });

    var duration = 740;
    var startTime = window.performance.now();
    function step(now) {
      var t = Math.min((now - startTime) / duration, 1);
      var eased = easeInOutCubic(t);
      jobs.forEach(function (job) {
        applyTerritoryState(job.id, interpolateTerritoryState(job.from, job.to, eased));
      });
      if (t < 1) {
        state.morphAnimFrame = window.requestAnimationFrame(step);
      } else {
        state.morphAnimFrame = null;
      }
    }
    state.morphAnimFrame = window.requestAnimationFrame(step);
  }

  function renderInterpolatedScene(ratio) {
    var era = getCurrentEra();
    var keyframes = era.keyframes;
    if (!keyframes.length) return;

    var maxIdx = keyframes.length - 1;
    var clampedRatio = clamp(ratio, 0, 1);
    var floatIdx = clampedRatio * maxIdx;
    var idxA = Math.floor(floatIdx);
    var idxB = Math.min(maxIdx, idxA + 1);
    var localT = floatIdx - idxA;

    var kfA = keyframes[idxA];
    var kfB = keyframes[idxB];
    var metaList = era.territoriesMeta || [];

    cancelCameraAnimation();
    cancelMorphAnimation();

    metaList.forEach(function (meta) {
      var stA = resolveTerritoryState(meta, kfA);
      var stB = resolveTerritoryState(meta, kfB);
      applyTerritoryState(meta.id, interpolateTerritoryState(stA, stB, localT));
    });

    var camA = kfA.camera || era.cameraDefault || DEFAULT_CAMERA;
    var camB = kfB.camera || era.cameraDefault || DEFAULT_CAMERA;
    applyCamera({
      x: lerp(camA.x, camB.x, localT),
      y: lerp(camA.y, camB.y, localT),
      w: lerp(camA.w, camB.w, localT),
      h: lerp(camA.h, camB.h, localT)
    });

    var interpYear = Math.round(lerp(kfA.year, kfB.year, localT));
    state.displayedYear = interpYear;
    state.currentProgress = clampedRatio;
    dom.currentYear.textContent = String(interpYear);

    var percent = clampedRatio * 100;
    dom.timelineProgress.style.width = percent.toFixed(2) + "%";
    dom.scrubberThumb.style.left = percent.toFixed(2) + "%";
    dom.scrubberThumb.setAttribute("aria-valuenow", String(interpYear));

    var nearestIdx = Math.round(floatIdx);
    // Мягкий щелчок при прохождении через каждый год во время перетягивания ползунка
    if (state.isScrubbing && state.lastTickedIdx !== nearestIdx) {
      var scrubDir = nearestIdx >= state.lastTickedIdx ? 1 : -1;
      state.lastTickedIdx = nearestIdx;
      playYearTick(scrubDir);
    }

    var buttons = dom.timelineDots.querySelectorAll(".timeline-dot-btn");
    buttons.forEach(function (btn, idx) {
      var isActive = idx === nearestIdx;
      var isPassed = idx < nearestIdx;
      btn.classList.toggle("is-active", isActive);
      btn.classList.toggle("is-passed", isPassed);
      btn.setAttribute("aria-selected", String(isActive));
    });

    if (dom.prevYearBtn) dom.prevYearBtn.disabled = nearestIdx === 0;
    if (dom.nextYearBtn) dom.nextYearBtn.disabled = nearestIdx === maxIdx;

    var activeKf = keyframes[nearestIdx];
    if (activeKf) {
      dom.cardBadge.textContent = activeKf.badge;
      dom.cardTitle.textContent = activeKf.heading;
      dom.cardText.textContent = activeKf.text;
      renderCardQuiz(activeKf, era.id, false, nearestIdx);
      updateMarkersForKeyframe(activeKf);
    }
  }

  // Единая обработка ответа в карточке справа (для клика и горячих клавиш 1–4)
  function answerCardQuizOption(kf, eraId, kfIdx, optIdx) {
    if (!kf || !kf.quiz || !Array.isArray(kf.quiz.options)) return;
    if (optIdx < 0 || optIdx >= kf.quiz.options.length) return;
    var qid = getQuestionId(eraId, kf.year);
    if (state.cardQuizSessionAnswers[qid]) return;
    stopAutoplay();
    var ok = optIdx === kf.quiz.correctIndex;
    state.cardQuizSessionAnswers[qid] = { selectedIndex: optIdx, isCorrect: ok };
    recordAnswer(qid, ok);
    if (ok) {
      playCorrectSound();
    } else {
      playWrongSound();
    }
    renderCardQuiz(kf, eraId, true, kfIdx);
    if (dom.infoCardBody) {
      window.setTimeout(function () {
        dom.infoCardBody.scrollTo({ top: dom.infoCardBody.scrollHeight, behavior: "smooth" });
      }, 60);
    }
  }

  function renderCardQuiz(kf, eraId, forceRender, indexOverride) {
    if (!dom.quizSlot) return;
    var era = getCurrentEra();
    var kfIdx = indexOverride !== undefined ? indexOverride : state.keyframeIndex;
    var qid = getQuestionId(eraId, kf.year);
    if (!forceRender && dom.quizSlot.getAttribute("data-qid") === qid) {
      return;
    }
    dom.quizSlot.setAttribute("data-qid", qid);
    dom.quizSlot.innerHTML = "";

    var quiz = kf.quiz;
    if (!quiz || !Array.isArray(quiz.options) || !quiz.options.length) {
      var emptyMsg = document.createElement("p");
      emptyMsg.className = "quiz-question-text";
      emptyMsg.textContent = "Для этого года вопрос скоро появится.";
      dom.quizSlot.appendChild(emptyMsg);
      return;
    }

    var sessionAns = state.cardQuizSessionAnswers[qid] || null;
    var isCompletedEver = Boolean(state.progress.completedIds[qid]);
    var isWrongEver = !isCompletedEver && state.progress.wrongIds.indexOf(qid) !== -1;

    var metaRow = document.createElement("div");
    metaRow.className = "quiz-meta-row";
    var yearChip = document.createElement("span");
    yearChip.className = "quiz-tag-chip";
    yearChip.textContent = kf.year + " г.";
    metaRow.appendChild(yearChip);

    if (isCompletedEver) {
      var doneChip = document.createElement("span");
      doneChip.className = "quiz-tag-chip is-done";
      doneChip.textContent = "✓ Пройдено";
      metaRow.appendChild(doneChip);
    } else if (isWrongEver) {
      var wrongChip = document.createElement("span");
      wrongChip.className = "quiz-tag-chip is-wrong";
      wrongChip.textContent = "Повторить ошибку";
      metaRow.appendChild(wrongChip);
    }
    dom.quizSlot.appendChild(metaRow);

    var qText = document.createElement("p");
    qText.className = "quiz-question-text";
    qText.textContent = quiz.question;
    dom.quizSlot.appendChild(qText);

    var grid = document.createElement("div");
    grid.className = "quiz-options-grid";

    quiz.options.forEach(function (optText, optIdx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option-btn";

      var letter = document.createElement("span");
      letter.className = "quiz-opt-letter";
      letter.textContent = OPTION_LETTERS[optIdx] || String(optIdx + 1);
      var label = document.createElement("span");
      label.className = "quiz-opt-text";
      label.textContent = optText;
      btn.appendChild(letter);
      btn.appendChild(label);

      if (sessionAns) {
        btn.disabled = true;
        if (optIdx === quiz.correctIndex) {
          btn.classList.add("is-correct");
        } else if (optIdx === sessionAns.selectedIndex && !sessionAns.isCorrect) {
          btn.classList.add("is-wrong");
        } else {
          btn.classList.add("is-dimmed");
        }
      } else {
        btn.addEventListener("click", function () {
          answerCardQuizOption(kf, eraId, kfIdx, optIdx);
        });
      }
      grid.appendChild(btn);
    });
    dom.quizSlot.appendChild(grid);

    if (sessionAns) {
      var fb = document.createElement("div");
      fb.className = "quiz-feedback " + (sessionAns.isCorrect ? "is-correct" : "is-wrong");
      var fbHead = document.createElement("div");
      fbHead.className = "quiz-feedback-head";
      var fbTitle = document.createElement("span");
      fbTitle.className = "quiz-feedback-title";
      fbTitle.textContent = sessionAns.isCorrect ? "Верно!" : "Неверно";
      fbHead.appendChild(fbTitle);

      var retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "quiz-retry-link";
      retryBtn.textContent = "Ещё раз";
      retryBtn.addEventListener("click", function () {
        delete state.cardQuizSessionAnswers[qid];
        renderCardQuiz(kf, eraId, true, kfIdx);
      });
      fbHead.appendChild(retryBtn);

      var fbText = document.createElement("p");
      fbText.className = "quiz-feedback-text";
      fbText.textContent = quiz.explanation || "";
      fb.appendChild(fbHead);
      fb.appendChild(fbText);
      dom.quizSlot.appendChild(fb);
    }

    var navRow = document.createElement("div");
    navRow.className = "quiz-nav-row";

    var restartBtn = document.createElement("button");
    restartBtn.type = "button";
    restartBtn.className = "quiz-nav-btn quiz-nav-btn-secondary";
    restartBtn.textContent = "Сначала";
    restartBtn.addEventListener("click", function () {
      stopAutoplay();
      state.cardQuizSessionAnswers = {};
      selectKeyframe(0);
      var firstKf = era.keyframes[0];
      if (firstKf) renderCardQuiz(firstKf, era.id, true, 0);
      if (dom.infoCardBody) dom.infoCardBody.scrollTo({ top: 0, behavior: "smooth" });
    });

    var isLast = kfIdx >= era.keyframes.length - 1;
    var nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "quiz-nav-btn quiz-nav-btn-primary" + (sessionAns ? " is-ready" : "");
    nextBtn.textContent = isLast ? "Тест ЕНТ →" : "Дальше →";
    nextBtn.addEventListener("click", function () {
      stopAutoplay();
      if (isLast) {
        openEntModal("setup");
      } else {
        selectKeyframe(kfIdx + 1);
        if (dom.infoCardBody) dom.infoCardBody.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    navRow.appendChild(restartBtn);
    navRow.appendChild(nextBtn);
    dom.quizSlot.appendChild(navRow);
  }

  function clearEntTimer() {
    if (state.entModal.timerInterval) {
      window.clearInterval(state.entModal.timerInterval);
      state.entModal.timerInterval = null;
    }
  }

  function openEntModal(initialView, forceMode) {
    stopAutoplay();
    setDropdownOpen(false);
    closeMarkerPopover();
    clearEntTimer();

    var allCount = collectAllQuestions().length;
    var wrongCount = getAvailableWrongQuestions().length;

    state.entModal.isOpen = true;
    state.entModal.view = initialView || "setup";
    state.entModal.confirmReset = false;
    if (forceMode === "wrong" && wrongCount > 0) {
      state.entModal.mode = "wrong";
    } else if (state.entModal.mode === "wrong" && wrongCount === 0) {
      state.entModal.mode = "all";
    }
    var poolLen = state.entModal.mode === "wrong" ? wrongCount : allCount;
    if (!state.entModal.count || state.entModal.count > poolLen) {
      state.entModal.count = poolLen;
    }

    dom.entModal.hidden = false;
    renderEntModal();
    if (dom.entModalBody) dom.entModalBody.scrollTop = 0;
  }

  function closeEntModal() {
    clearEntTimer();
    state.entModal.isOpen = false;
    state.entModal.confirmReset = false;
    dom.entModal.hidden = true;
    updateTimelineCompletionMarks();
    updateQuizStatusPill();
    updateEntBadge();
    var era = getCurrentEra();
    var kf = era.keyframes[state.keyframeIndex];
    if (kf) renderCardQuiz(kf, era.id, true, state.keyframeIndex);
  }

  function startEntSession(modeOverride) {
    clearEntTimer();
    if (modeOverride) {
      state.entModal.mode = modeOverride;
    }
    var pool = state.entModal.mode === "wrong" ? getAvailableWrongQuestions() : collectAllQuestions();
    if (!pool.length) {
      showToast("Нет вопросов для выбранного режима");
      return;
    }
    var working = pool.slice();
    if (state.entModal.shuffle) {
      shuffleArray(working);
    }
    var limit = state.entModal.count > 0 ? Math.min(state.entModal.count, working.length) : working.length;
    var selected = working.slice(0, limit).map(function (q) {
      return prepareQuizItem(q, state.entModal.shuffle);
    });

    state.entModal.questions = selected;
    state.entModal.index = 0;
    state.entModal.answered = false;
    state.entModal.selectedIndex = -1;
    state.entModal.timedOut = false;
    state.entModal.sessionCorrect = 0;
    state.entModal.sessionMistakes = [];
    state.entModal.view = "play";
    renderEntModal();
    startQuestionTimer();
  }

  function startQuestionTimer() {
    clearEntTimer();
    if (!state.entModal.timerSeconds || state.entModal.view !== "play" || state.entModal.answered) {
      return;
    }
    state.entModal.timerRemaining = state.entModal.timerSeconds;
    updateTimerDisplay();
    state.entModal.timerInterval = window.setInterval(function () {
      if (!state.entModal.isOpen || state.entModal.view !== "play" || state.entModal.answered) {
        clearEntTimer();
        return;
      }
      state.entModal.timerRemaining -= 1;
      updateTimerDisplay();
      if (state.entModal.timerRemaining <= 0) {
        clearEntTimer();
        submitEntAnswer(-1, true);
      }
    }, 1000);
  }

  function updateTimerDisplay() {
    var timerEl = document.getElementById("ent-timer-pill");
    if (!timerEl) return;
    timerEl.textContent = "⏱ " + state.entModal.timerRemaining + " с";
    timerEl.classList.toggle("is-urgent", state.entModal.timerRemaining <= 5);
  }

  function submitEntAnswer(optIdx, timedOut) {
    if (state.entModal.answered) return;
    clearEntTimer();
    var q = state.entModal.questions[state.entModal.index];
    if (!q) return;

    var isCorrect = !timedOut && optIdx === q.correctIndex;
    state.entModal.answered = true;
    state.entModal.selectedIndex = optIdx;
    state.entModal.timedOut = Boolean(timedOut);

    if (isCorrect) {
      state.entModal.sessionCorrect += 1;
      playCorrectSound();
    } else {
      playWrongSound();
      state.entModal.sessionMistakes.push({
        year: q.year,
        eraTitle: q.eraTitle,
        question: q.question,
        correctText: q.options[q.correctIndex],
        explanation: q.explanation,
        timedOut: Boolean(timedOut)
      });
    }
    recordAnswer(q.id, isCorrect);
    renderEntModal();
  }

  function nextEntQuestion() {
    clearEntTimer();
    if (state.entModal.index >= state.entModal.questions.length - 1) {
      state.entModal.view = "result";
      renderEntModal();
    } else {
      state.entModal.index += 1;
      state.entModal.answered = false;
      state.entModal.selectedIndex = -1;
      state.entModal.timedOut = false;
      renderEntModal();
      startQuestionTimer();
    }
    if (dom.entModalBody) dom.entModalBody.scrollTop = 0;
  }

  function getCountChoices(poolLen) {
    if (poolLen <= 3) return [poolLen];
    var choices = [];
    if (poolLen > 3 && poolLen <= 5) {
      choices.push(3);
    } else {
      choices.push(5);
      if (poolLen > 10) choices.push(10);
      if (poolLen > 15) choices.push(15);
    }
    choices.push(poolLen);
    return choices;
  }

  function renderEntModal() {
    if (!dom.entModalBody) return;
    dom.entModalBody.innerHTML = "";
    if (state.entModal.view === "setup") {
      renderEntSetup();
    } else if (state.entModal.view === "play") {
      renderEntPlay();
    } else {
      renderEntResults();
    }
  }

  function renderEntSetup() {
    var allQuestions = collectAllQuestions();
    var wrongQuestions = getAvailableWrongQuestions();
    var completedCount = countCompletedTotal(allQuestions);
    var accuracy = getAccuracyPercent();

    var statsGrid = document.createElement("div");
    statsGrid.className = "ent-stats-grid";

    var c1 = document.createElement("div");
    c1.className = "ent-stat-card";
    c1.innerHTML = "<span class=\"ent-stat-value\">" + completedCount + " / " + allQuestions.length + "</span><span class=\"ent-stat-label\">Пройдено лет</span>";

    var c2 = document.createElement("div");
    c2.className = "ent-stat-card";
    c2.innerHTML =
      "<span class=\"ent-stat-value is-teal\">" + accuracy + "%</span>" +
      "<span class=\"ent-stat-label\">Точность ответов</span>" +
      "<div class=\"ent-stat-bar\"><div class=\"ent-stat-bar-fill\" style=\"width:" + accuracy + "%\"></div></div>";

    var c3 = document.createElement("div");
    c3.className = "ent-stat-card";
    c3.innerHTML = "<span class=\"ent-stat-value" + (wrongQuestions.length > 0 ? " is-red" : "") + "\">" + wrongQuestions.length + "</span><span class=\"ent-stat-label\">Ошибок в базе</span>";

    statsGrid.appendChild(c1);
    statsGrid.appendChild(c2);
    statsGrid.appendChild(c3);
    dom.entModalBody.appendChild(statsGrid);

    var modeSec = document.createElement("div");
    modeSec.className = "ent-section";
    var modeLabel = document.createElement("span");
    modeLabel.className = "ent-section-label";
    modeLabel.textContent = "Какие вопросы взять";
    var modePills = document.createElement("div");
    modePills.className = "ent-pill-group";

    var allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "ent-pill-btn" + (state.entModal.mode === "all" ? " is-selected" : "");
    allBtn.textContent = "Все вопросы (" + allQuestions.length + ")";
    allBtn.addEventListener("click", function () {
      state.entModal.mode = "all";
      state.entModal.count = allQuestions.length;
      renderEntModal();
    });

    var wrongBtn = document.createElement("button");
    wrongBtn.type = "button";
    wrongBtn.className = "ent-pill-btn is-error-filter" + (state.entModal.mode === "wrong" ? " is-selected" : "");
    wrongBtn.disabled = wrongQuestions.length === 0;
    wrongBtn.textContent = "Повторить ошибки (" + wrongQuestions.length + ")";
    wrongBtn.addEventListener("click", function () {
      if (!wrongQuestions.length) return;
      state.entModal.mode = "wrong";
      state.entModal.count = wrongQuestions.length;
      renderEntModal();
    });

    modePills.appendChild(allBtn);
    modePills.appendChild(wrongBtn);
    modeSec.appendChild(modeLabel);
    modeSec.appendChild(modePills);
    dom.entModalBody.appendChild(modeSec);

    var poolLen = state.entModal.mode === "wrong" ? wrongQuestions.length : allQuestions.length;
    if (poolLen > 0) {
      if (!state.entModal.count || state.entModal.count > poolLen) {
        state.entModal.count = poolLen;
      }
      var countSec = document.createElement("div");
      countSec.className = "ent-section";
      var countLabel = document.createElement("span");
      countLabel.className = "ent-section-label";
      countLabel.textContent = "Количество вопросов";
      var countPills = document.createElement("div");
      countPills.className = "ent-pill-group";

      getCountChoices(poolLen).forEach(function (val) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ent-pill-btn" + (state.entModal.count === val ? " is-selected" : "");
        btn.textContent = val === poolLen ? "Все (" + val + ")" : String(val);
        btn.addEventListener("click", function () {
          state.entModal.count = val;
          renderEntModal();
        });
        countPills.appendChild(btn);
      });
      countSec.appendChild(countLabel);
      countSec.appendChild(countPills);
      dom.entModalBody.appendChild(countSec);
    }

    var timerSec = document.createElement("div");
    timerSec.className = "ent-section";
    var timerLabel = document.createElement("span");
    timerLabel.className = "ent-section-label";
    timerLabel.textContent = "Таймер на вопрос";
    var timerPills = document.createElement("div");
    timerPills.className = "ent-pill-group";

    [
      { value: 0, label: "Без таймера" },
      { value: 15, label: "15 сек" },
      { value: 30, label: "30 сек" },
      { value: 45, label: "45 сек" }
    ].forEach(function (item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ent-pill-btn" + (state.entModal.timerSeconds === item.value ? " is-selected" : "");
      btn.textContent = item.label;
      btn.addEventListener("click", function () {
        state.entModal.timerSeconds = item.value;
        renderEntModal();
      });
      timerPills.appendChild(btn);
    });
    timerSec.appendChild(timerLabel);
    timerSec.appendChild(timerPills);
    dom.entModalBody.appendChild(timerSec);

    var shuffleRow = document.createElement("button");
    shuffleRow.type = "button";
    shuffleRow.className = "ent-toggle-row";
    shuffleRow.setAttribute("aria-pressed", String(state.entModal.shuffle));
    var shText = document.createElement("span");
    shText.className = "ent-toggle-text";
    shText.textContent = "Перемешивать вопросы и варианты ответов";
    var shSwitch = document.createElement("span");
    shSwitch.className = "ent-switch" + (state.entModal.shuffle ? " is-on" : "");
    shSwitch.setAttribute("aria-hidden", "true");
    shuffleRow.appendChild(shText);
    shuffleRow.appendChild(shSwitch);
    shuffleRow.addEventListener("click", function () {
      state.entModal.shuffle = !state.entModal.shuffle;
      renderEntModal();
    });
    dom.entModalBody.appendChild(shuffleRow);

    var actions = document.createElement("div");
    actions.className = "ent-modal-actions";

    var startBtn = document.createElement("button");
    startBtn.type = "button";
    startBtn.className = "ent-primary-btn";
    startBtn.disabled = poolLen === 0;
    startBtn.textContent = "Начать тренировку";
    startBtn.addEventListener("click", function () {
      startEntSession();
    });
    actions.appendChild(startBtn);

    if (state.progress.totalAnswered > 0 || completedCount > 0 || wrongQuestions.length > 0) {
      var resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "ent-danger-link" + (state.entModal.confirmReset ? " is-confirm" : "");
      resetBtn.textContent = state.entModal.confirmReset ? "Точно сбросить?" : "Сбросить прогресс";
      resetBtn.addEventListener("click", function () {
        if (!state.entModal.confirmReset) {
          state.entModal.confirmReset = true;
          renderEntModal();
        } else {
          state.entModal.confirmReset = false;
          state.entModal.mode = "all";
          resetAllProgress();
          renderEntModal();
        }
      });
      actions.appendChild(resetBtn);
    }

    dom.entModalBody.appendChild(actions);
  }

  function renderEntPlay() {
    var q = state.entModal.questions[state.entModal.index];
    var total = state.entModal.questions.length;
    if (!q) return;

    var top = document.createElement("div");
    top.className = "ent-play-top";

    var meta = document.createElement("div");
    meta.className = "ent-play-meta";
    var leftBadges = document.createElement("div");
    leftBadges.className = "ent-meta-badges";

    var counter = document.createElement("span");
    counter.className = "ent-counter-pill";
    counter.textContent = "Вопрос " + (state.entModal.index + 1) + " из " + total;

    var score = document.createElement("span");
    score.className = "ent-score-pill";
    score.textContent = "Верно: " + state.entModal.sessionCorrect;

    leftBadges.appendChild(counter);
    leftBadges.appendChild(score);
    meta.appendChild(leftBadges);

    if (state.entModal.timerSeconds > 0) {
      var timerPill = document.createElement("span");
      timerPill.id = "ent-timer-pill";
      timerPill.className = "ent-timer-pill" + (state.entModal.timerRemaining <= 5 ? " is-urgent" : "");
      timerPill.textContent = "⏱ " + state.entModal.timerRemaining + " с";
      meta.appendChild(timerPill);
    }

    var track = document.createElement("div");
    track.className = "ent-progress-track";
    var fill = document.createElement("div");
    fill.className = "ent-progress-fill";
    var pct = ((state.entModal.index + (state.entModal.answered ? 1 : 0)) / total) * 100;
    fill.style.width = pct.toFixed(1) + "%";
    track.appendChild(fill);

    top.appendChild(meta);
    top.appendChild(track);
    dom.entModalBody.appendChild(top);

    var qMeta = document.createElement("div");
    qMeta.className = "ent-question-meta";
    qMeta.textContent = q.eraTitle + " · " + q.year + " г. — " + q.heading;
    dom.entModalBody.appendChild(qMeta);

    var qText = document.createElement("p");
    qText.className = "ent-question-text";
    qText.textContent = q.question;
    dom.entModalBody.appendChild(qText);

    var grid = document.createElement("div");
    grid.className = "ent-modal-options";

    q.options.forEach(function (optText, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option-btn";

      var letter = document.createElement("span");
      letter.className = "quiz-opt-letter";
      letter.textContent = OPTION_LETTERS[idx] || String(idx + 1);
      var txt = document.createElement("span");
      txt.className = "quiz-opt-text";
      txt.textContent = optText;
      btn.appendChild(letter);
      btn.appendChild(txt);

      if (state.entModal.answered) {
        btn.disabled = true;
        if (idx === q.correctIndex) {
          btn.classList.add("is-correct");
        } else if (idx === state.entModal.selectedIndex && idx !== q.correctIndex) {
          btn.classList.add("is-wrong");
        } else {
          btn.classList.add("is-dimmed");
        }
      } else {
        btn.addEventListener("click", function () {
          submitEntAnswer(idx, false);
        });
      }
      grid.appendChild(btn);
    });
    dom.entModalBody.appendChild(grid);

    if (state.entModal.answered) {
      var isOk = !state.entModal.timedOut && state.entModal.selectedIndex === q.correctIndex;
      var fb = document.createElement("div");
      fb.className = "quiz-feedback " + (isOk ? "is-correct" : "is-wrong");
      var fbHead = document.createElement("div");
      fbHead.className = "quiz-feedback-head";
      var fbTitle = document.createElement("span");
      fbTitle.className = "quiz-feedback-title";
      fbTitle.textContent = state.entModal.timedOut ? "Время вышло!" : (isOk ? "Верно!" : "Неверно");
      fbHead.appendChild(fbTitle);

      var fbText = document.createElement("p");
      fbText.className = "quiz-feedback-text";
      fbText.textContent = q.explanation || "";
      fb.appendChild(fbHead);
      fb.appendChild(fbText);
      dom.entModalBody.appendChild(fb);
    }

    var actions = document.createElement("div");
    actions.className = "ent-modal-actions";

    var backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "ent-ghost-btn";
    backBtn.textContent = "← К настройкам";
    backBtn.addEventListener("click", function () {
      clearEntTimer();
      state.entModal.view = "setup";
      renderEntModal();
    });

    var nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "ent-primary-btn";
    nextBtn.disabled = !state.entModal.answered;
    nextBtn.textContent = state.entModal.index >= total - 1 ? "Показать итоги →" : "Следующий вопрос →";
    nextBtn.addEventListener("click", nextEntQuestion);

    actions.appendChild(backBtn);
    actions.appendChild(nextBtn);
    dom.entModalBody.appendChild(actions);
  }

  function renderEntResults() {
    var total = state.entModal.questions.length || 1;
    var ok = state.entModal.sessionCorrect;
    var pct = Math.round((ok / total) * 100);
    var remainingWrongs = getAvailableWrongQuestions().length;

    var hero = document.createElement("div");
    hero.className = "ent-result-hero";
    var ring = document.createElement("div");
    ring.className = "ent-result-ring" + (pct >= 80 ? "" : (pct >= 50 ? " is-mid" : " is-low"));
    ring.textContent = pct + "%";

    var verdict = document.createElement("div");
    verdict.className = "ent-result-verdict";
    if (pct === 100) verdict.textContent = "Безупречно!";
    else if (pct >= 80) verdict.textContent = "Отличный результат!";
    else if (pct >= 50) verdict.textContent = "Неплохо, закрепи сложные даты";
    else verdict.textContent = "Стоит повторить материал на карте";

    var sub = document.createElement("p");
    sub.className = "ent-result-sub";
    sub.textContent = "Верно " + ok + " из " + total + " · Общая точность: " + getAccuracyPercent() + "%";

    hero.appendChild(ring);
    hero.appendChild(verdict);
    hero.appendChild(sub);
    dom.entModalBody.appendChild(hero);

    if (state.entModal.sessionMistakes.length > 0) {
      var listSec = document.createElement("div");
      listSec.className = "ent-section";
      var label = document.createElement("span");
      label.className = "ent-section-label";
      label.textContent = "Разбор ошибок (" + state.entModal.sessionMistakes.length + ")";
      listSec.appendChild(label);

      var list = document.createElement("div");
      list.className = "ent-mistakes-list";
      state.entModal.sessionMistakes.forEach(function (m) {
        var card = document.createElement("div");
        card.className = "ent-mistake-item";

        var head = document.createElement("div");
        head.className = "ent-mistake-head";
        head.textContent = m.eraTitle + " · " + m.year + " г." + (m.timedOut ? " (время вышло)" : "");

        var qEl = document.createElement("div");
        qEl.className = "ent-mistake-q";
        qEl.textContent = m.question;

        var aEl = document.createElement("div");
        aEl.className = "ent-mistake-ans";
        aEl.textContent = "Верный ответ: " + m.correctText;

        var eEl = document.createElement("div");
        eEl.className = "ent-mistake-exp";
        eEl.textContent = m.explanation;

        card.appendChild(head);
        card.appendChild(qEl);
        card.appendChild(aEl);
        card.appendChild(eEl);
        list.appendChild(card);
      });
      listSec.appendChild(list);
      dom.entModalBody.appendChild(listSec);
    }

    var actions = document.createElement("div");
    actions.className = "ent-modal-actions";

    if (remainingWrongs > 0) {
      var fixBtn = document.createElement("button");
      fixBtn.type = "button";
      fixBtn.className = "ent-primary-btn";
      fixBtn.textContent = "Повторить ошибки (" + remainingWrongs + ")";
      fixBtn.addEventListener("click", function () {
        state.entModal.count = remainingWrongs;
        startEntSession("wrong");
      });
      actions.appendChild(fixBtn);
    } else {
      var againBtn = document.createElement("button");
      againBtn.type = "button";
      againBtn.className = "ent-primary-btn";
      againBtn.textContent = "Пройти ещё раз";
      againBtn.addEventListener("click", function () {
        state.entModal.view = "setup";
        state.entModal.mode = "all";
        renderEntModal();
      });
      actions.appendChild(againBtn);
    }

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ent-ghost-btn";
    closeBtn.textContent = "На карту";
    closeBtn.addEventListener("click", closeEntModal);
    actions.appendChild(closeBtn);

    dom.entModalBody.appendChild(actions);
  }

  function zoomAtSvgPoint(svgX, svgY, scaleFactor, instant) {
    var cur = state.camera;
    var targetW = clamp(cur.w / scaleFactor, MIN_CAM_W, MAX_CAM_W);
    var ratio = targetW / cur.w;
    var targetH = cur.h * ratio;
    var nextX = svgX - (svgX - cur.x) * ratio;
    var nextY = svgY - (svgY - cur.y) * ratio;
    if (instant) {
      cancelCameraAnimation();
      applyCamera({ x: nextX, y: nextY, w: targetW, h: targetH });
    } else {
      animateCameraTo({ x: nextX, y: nextY, w: targetW, h: targetH }, false);
    }
  }

  function clientToSvgPoint(clientX, clientY) {
    var ctm = dom.svg.getScreenCTM();
    if (!ctm) {
      return { x: state.camera.x + state.camera.w / 2, y: state.camera.y + state.camera.h / 2 };
    }
    var pt = dom.svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    var transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  }

  function screenDeltaToSvgDelta(dx, dy) {
    var ctm = dom.svg.getScreenCTM();
    if (!ctm || ctm.a === 0 || ctm.d === 0) return { x: dx, y: dy };
    return { x: dx / ctm.a, y: dy / ctm.d };
  }

  function stopAutoplay() {
    state.isPlaying = false;
    if (state.autoplayTimer) {
      window.clearInterval(state.autoplayTimer);
      state.autoplayTimer = null;
    }
    if (dom.playBtn) {
      dom.playBtn.classList.remove("is-playing");
      dom.playBtn.setAttribute("aria-pressed", "false");
      dom.playBtn.setAttribute("aria-label", "Запустить автопроигрывание");
    }
  }

  function startAutoplay() {
    var keyframes = getCurrentEra().keyframes;
    if (keyframes.length < 2) return;
    stopAutoplay();
    state.isPlaying = true;
    dom.playBtn.classList.add("is-playing");
    dom.playBtn.setAttribute("aria-pressed", "true");
    dom.playBtn.setAttribute("aria-label", "Пауза");

    if (state.keyframeIndex >= keyframes.length - 1) {
      selectKeyframe(0, { fromAutoplay: true });
    }

    state.autoplayTimer = window.setInterval(function () {
      var list = getCurrentEra().keyframes;
      if (state.keyframeIndex >= list.length - 1) {
        stopAutoplay();
        showToast("Эпоха проиграна до конца");
        return;
      }
      selectKeyframe(state.keyframeIndex + 1, { fromAutoplay: true });
    }, AUTOPLAY_INTERVAL_MS);
  }

  function toggleAutoplay() {
    if (state.isPlaying) {
      stopAutoplay();
    } else {
      startAutoplay();
    }
  }

  function bindTimelineScrubber() {
    function clientXToRatio(clientX) {
      var rect = dom.timelineTrackInner.getBoundingClientRect();
      if (rect.width <= 0) return 0;
      return clamp((clientX - rect.left) / rect.width, 0, 1);
    }

    dom.timelineTrackInner.addEventListener("pointerdown", function (event) {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      var hitDot = event.target.closest && event.target.closest(".timeline-dot-btn");
      if (hitDot && event.target !== dom.scrubberThumb) return;

      stopAutoplay();
      state.isScrubbing = true;
      state.scrubPointerId = event.pointerId;
      dom.timelineTrackInner.classList.add("is-scrubbing");
      dom.svg.classList.add("is-scrubbing");
      if (dom.timelineTrackInner.setPointerCapture) {
        try {
          dom.timelineTrackInner.setPointerCapture(event.pointerId);
        } catch (err) {
          return;
        }
      }
      renderInterpolatedScene(clientXToRatio(event.clientX));
    });

    dom.timelineTrackInner.addEventListener("pointermove", function (event) {
      if (!state.isScrubbing || event.pointerId !== state.scrubPointerId) return;
      renderInterpolatedScene(clientXToRatio(event.clientX));
    });

    function finishScrub(event) {
      if (!state.isScrubbing || (event && event.pointerId !== state.scrubPointerId)) return;
      var ratio = clientXToRatio(event.clientX);
      state.isScrubbing = false;
      state.scrubPointerId = null;
      dom.timelineTrackInner.classList.remove("is-scrubbing");
      dom.svg.classList.remove("is-scrubbing");
      var keyframes = getCurrentEra().keyframes;
      if (keyframes.length) {
        var nearest = Math.round(ratio * (keyframes.length - 1));
        selectKeyframe(nearest);
      }
    }

    dom.timelineTrackInner.addEventListener("pointerup", finishScrub);
    dom.timelineTrackInner.addEventListener("pointercancel", finishScrub);
  }

  function bindMapInteractions() {
    dom.svg.addEventListener("pointerdown", function (event) {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      cancelCameraAnimation();
      state.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (state.activePointers.size === 1) {
        state.isDragging = true;
        state.dragMoved = false;
        state.dragStartScreen = { x: event.clientX, y: event.clientY };
        state.lastPinchDist = null;
        state.lastPinchMid = null;
        dom.svg.classList.add("is-dragging");
      } else if (state.activePointers.size === 2) {
        state.isDragging = false;
        state.dragMoved = true;
        var pts = Array.from(state.activePointers.values());
        state.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        state.lastPinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      }
      if (dom.svg.setPointerCapture) {
        try {
          dom.svg.setPointerCapture(event.pointerId);
        } catch (err) {
          return;
        }
      }
    });

    dom.svg.addEventListener("pointermove", function (event) {
      if (!state.activePointers.has(event.pointerId)) return;
      var prev = state.activePointers.get(event.pointerId);
      state.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (state.activePointers.size === 1 && state.isDragging && prev) {
        var dx = event.clientX - prev.x;
        var dy = event.clientY - prev.y;
        if (!state.dragMoved && state.dragStartScreen) {
          if (Math.hypot(event.clientX - state.dragStartScreen.x, event.clientY - state.dragStartScreen.y) > 6) {
            state.dragMoved = true;
          }
        }
        var svgDelta = screenDeltaToSvgDelta(dx, dy);
        applyCamera({
          x: state.camera.x - svgDelta.x,
          y: state.camera.y - svgDelta.y,
          w: state.camera.w,
          h: state.camera.h
        });
      } else if (state.activePointers.size === 2) {
        var pts = Array.from(state.activePointers.values());
        var dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        var mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        if (state.lastPinchMid) {
          var panDelta = screenDeltaToSvgDelta(mid.x - state.lastPinchMid.x, mid.y - state.lastPinchMid.y);
          applyCamera({
            x: state.camera.x - panDelta.x,
            y: state.camera.y - panDelta.y,
            w: state.camera.w,
            h: state.camera.h
          });
        }
        if (state.lastPinchDist && dist > 10) {
          var pinchFactor = dist / state.lastPinchDist;
          var svgMid = clientToSvgPoint(mid.x, mid.y);
          zoomAtSvgPoint(svgMid.x, svgMid.y, pinchFactor, true);
        }
        state.lastPinchDist = dist;
        state.lastPinchMid = mid;
      }
    });

    function releasePointer(event) {
      state.activePointers.delete(event.pointerId);
      if (state.activePointers.size < 2) {
        state.lastPinchDist = null;
        state.lastPinchMid = null;
      }
      if (state.activePointers.size === 1) {
        state.isDragging = true;
      } else if (state.activePointers.size === 0) {
        state.isDragging = false;
        dom.svg.classList.remove("is-dragging");
      }
    }

    dom.svg.addEventListener("pointerup", releasePointer);
    dom.svg.addEventListener("pointercancel", releasePointer);

    dom.svg.addEventListener("click", function (event) {
      if (state.dragMoved) return;
      if (isCalibrationClick(event)) {
        recordDebugPoint(event.clientX, event.clientY);
        return;
      }
      closeMarkerPopover();
    });

    dom.svg.addEventListener("wheel", function (event) {
      event.preventDefault();
      var svgPt = clientToSvgPoint(event.clientX, event.clientY);
      var factor = event.deltaY < 0 ? 1.18 : 1 / 1.18;
      zoomAtSvgPoint(svgPt.x, svgPt.y, factor, true);
    }, { passive: false });

    dom.zoomInBtn.addEventListener("click", function () {
      zoomAtSvgPoint(state.camera.x + state.camera.w / 2, state.camera.y + state.camera.h / 2, 1.32, false);
    });
    dom.zoomOutBtn.addEventListener("click", function () {
      zoomAtSvgPoint(state.camera.x + state.camera.w / 2, state.camera.y + state.camera.h / 2, 1 / 1.32, false);
    });
    dom.resetViewBtn.addEventListener("click", function () {
      var era = getCurrentEra();
      animateCameraTo(era.cameraDefault || DEFAULT_CAMERA, false);
    });
  }

  function renderSoundButton() {
    if (!dom.soundBtn) return;
    dom.soundBtn.setAttribute("aria-pressed", String(state.soundEnabled));
    dom.soundBtn.setAttribute("aria-label", state.soundEnabled ? "Выключить звук" : "Включить звук");
  }

  function renderHeader() {
    var era = getCurrentEra();
    dom.epochTitle.textContent = era.title;
    dom.epochSubtitle.textContent = era.periodLabel || era.subtitle || "";
  }

  function renderEpochDropdown() {
    dom.dropdownList.innerHTML = "";
    window.ENT_DATA.eras.forEach(function (era, idx) {
      var isEntShortcut = era.id === "ent-quiz-mode";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dropdown-item" + (idx === state.eraIndex ? " is-active" : "") + (isEntShortcut ? " is-ent-shortcut" : "");
      btn.setAttribute("role", "menuitem");
      var info = document.createElement("div");
      info.className = "dropdown-item-info";
      var title = document.createElement("span");
      title.className = "dropdown-item-title";
      title.textContent = era.title;
      var sub = document.createElement("span");
      sub.className = "dropdown-item-sub";
      sub.textContent = era.periodLabel || era.subtitle || "";
      info.appendChild(title);
      info.appendChild(sub);
      var tag = document.createElement("span");
      tag.className = "dropdown-tag";
      tag.textContent = isEntShortcut ? "Открыть" : era.tag;
      btn.appendChild(info);
      btn.appendChild(tag);
      btn.addEventListener("click", function () {
        setDropdownOpen(false);
        if (isEntShortcut) {
          openEntModal("setup");
          return;
        }
        if (!era.available || !era.keyframes || !era.keyframes.length) {
          showToast("«" + era.title + "» подключится на следующих шагах");
          return;
        }
        if (idx !== state.eraIndex) {
          stopAutoplay();
          state.eraIndex = idx;
          state.keyframeIndex = era.defaultKeyframeIndex || 0;
          buildMapLayers();
          renderHeader();
          renderEpochDropdown();
          renderTimeline();
          updateQuizStatusPill();
          selectKeyframe(state.keyframeIndex, { instantYear: true });
        }
      });
      dom.dropdownList.appendChild(btn);
    });
  }

  function setDropdownOpen(isOpen) {
    state.dropdownOpen = Boolean(isOpen);
    dom.dropdown.hidden = !state.dropdownOpen;
    dom.epochMenuBtn.setAttribute("aria-expanded", String(state.dropdownOpen));
  }

  function renderTimeline() {
    var keyframes = getCurrentEra().keyframes;
    dom.timelineDots.innerHTML = "";
    if (!keyframes.length) return;

    dom.scrubberThumb.setAttribute("aria-valuemin", String(keyframes[0].year));
    dom.scrubberThumb.setAttribute("aria-valuemax", String(keyframes[keyframes.length - 1].year));

    keyframes.forEach(function (kf, idx) {
      var percent = getDotPercent(idx, keyframes.length);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "timeline-dot-btn";
      btn.style.left = percent + "%";
      btn.setAttribute("role", "tab");
      btn.setAttribute("data-index", String(idx));
      btn.setAttribute("aria-label", kf.year + " год: " + kf.heading);

      var marker = document.createElement("span");
      marker.className = "dot-marker";
      marker.innerHTML =
        "<svg class=\"dot-check\" viewBox=\"0 0 12 12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">" +
        "<polyline points=\"2.5 6.3 5 8.8 9.6 3.4\"></polyline></svg>";
      var yearLabel = document.createElement("span");
      yearLabel.className = "dot-year-label";
      yearLabel.textContent = String(kf.year);
      var spanLabel = document.createElement("span");
      spanLabel.className = "dot-span-label";
      spanLabel.textContent = kf.spanNote || "";

      btn.appendChild(marker);
      btn.appendChild(yearLabel);
      btn.appendChild(spanLabel);
      btn.addEventListener("click", function () {
        stopAutoplay();
        selectKeyframe(idx);
      });
      dom.timelineDots.appendChild(btn);
    });
    updateTimelineCompletionMarks();
  }

  function animateYearCounter(targetYear, instant) {
    if (state.yearAnimFrame) {
      window.cancelAnimationFrame(state.yearAnimFrame);
      state.yearAnimFrame = null;
    }
    if (instant || state.displayedYear === targetYear) {
      state.displayedYear = targetYear;
      dom.currentYear.textContent = String(targetYear);
      return;
    }
    var startYear = state.displayedYear;
    var diff = targetYear - startYear;
    var duration = 420;
    var startTime = window.performance.now();
    function step(now) {
      var progress = Math.min((now - startTime) / duration, 1);
      var eased = easeOutCubic(progress);
      var current = Math.round(startYear + diff * eased);
      dom.currentYear.textContent = String(current);
      if (progress < 1) {
        state.yearAnimFrame = window.requestAnimationFrame(step);
      } else {
        state.displayedYear = targetYear;
        state.yearAnimFrame = null;
      }
    }
    state.yearAnimFrame = window.requestAnimationFrame(step);
  }

  function renderInfoCard(kf, instant, kfIdx) {
    var era = getCurrentEra();
    if (instant) {
      dom.cardBadge.textContent = kf.badge;
      dom.cardTitle.textContent = kf.heading;
      dom.cardText.textContent = kf.text;
      renderCardQuiz(kf, era.id, true, kfIdx);
      return;
    }
    dom.infoCard.classList.add("is-updating");
    window.setTimeout(function () {
      dom.cardBadge.textContent = kf.badge;
      dom.cardTitle.textContent = kf.heading;
      dom.cardText.textContent = kf.text;
      renderCardQuiz(kf, era.id, true, kfIdx);
      dom.infoCard.classList.remove("is-updating");
    }, 110);
  }

  function selectKeyframe(index, options) {
    var opts = options || {};
    var era = getCurrentEra();
    var keyframes = era.keyframes;
    if (!keyframes.length) return;

    var prevIdx = state.keyframeIndex;
    var clamped = clamp(index, 0, keyframes.length - 1);
    state.keyframeIndex = clamped;
    if (!opts.instantYear && prevIdx !== clamped && state.lastTickedIdx !== clamped) {
      playYearTick(clamped > prevIdx ? 1 : -1);
    }
    state.lastTickedIdx = clamped;
    var kf = keyframes[clamped];
    var percent = getDotPercent(clamped, keyframes.length);
    state.currentProgress = percent / 100;

    dom.timelineProgress.style.width = percent + "%";
    dom.scrubberThumb.style.left = percent + "%";
    dom.scrubberThumb.setAttribute("aria-valuenow", String(kf.year));

    var buttons = dom.timelineDots.querySelectorAll(".timeline-dot-btn");
    buttons.forEach(function (btn, idx) {
      var isActive = idx === clamped;
      var isPassed = idx < clamped;
      btn.classList.toggle("is-active", isActive);
      btn.classList.toggle("is-passed", isPassed);
      btn.setAttribute("aria-selected", String(isActive));
    });

    dom.prevYearBtn.disabled = clamped === 0;
    dom.nextYearBtn.disabled = clamped === keyframes.length - 1;

    animateYearCounter(kf.year, Boolean(opts.instantYear));
    renderInfoCard(kf, Boolean(opts.instantYear), clamped);
    morphTerritoriesToKeyframe(kf, Boolean(opts.instantYear));
    updateMarkersForKeyframe(kf);
    animateCameraTo(kf.camera || era.cameraDefault || DEFAULT_CAMERA, Boolean(opts.instantYear));
  }

  function setSheetExpanded(expanded) {
    state.sheetExpanded = Boolean(expanded);
    dom.infoCard.setAttribute("data-expanded", String(state.sheetExpanded));
    dom.sheetToggleBtn.setAttribute("aria-expanded", String(state.sheetExpanded));
  }

  function bindMobileSheetGestures() {
    var touchStartY = null;
    function handleStart(event) {
      if (!isMobileViewport() || !event.touches || !event.touches.length) return;
      touchStartY = event.touches[0].clientY;
    }
    function handleEnd(event) {
      if (!isMobileViewport() || touchStartY === null || !event.changedTouches.length) return;
      var deltaY = event.changedTouches[0].clientY - touchStartY;
      touchStartY = null;
      if (deltaY < -35) setSheetExpanded(true);
      else if (deltaY > 35) setSheetExpanded(false);
    }
    dom.sheetToggleBtn.addEventListener("touchstart", handleStart, { passive: true });
    dom.sheetToggleBtn.addEventListener("touchend", handleEnd, { passive: true });
    dom.infoCardHeader.addEventListener("touchstart", handleStart, { passive: true });
    dom.infoCardHeader.addEventListener("touchend", handleEnd, { passive: true });
  }

  function bindEvents() {
    // Разблокировка Web Audio при первом любом взаимодействии
    ["pointerdown", "click", "touchend", "keydown"].forEach(function (evName) {
      document.addEventListener(evName, unlockAudio, { capture: true, passive: true });
    });

    dom.epochMenuBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      setDropdownOpen(!state.dropdownOpen);
    });
    document.addEventListener("click", function (event) {
      if (state.dropdownOpen && !dom.dropdown.contains(event.target) && event.target !== dom.epochMenuBtn) {
        setDropdownOpen(false);
      }
    });
    dom.entQuizBtn.addEventListener("click", function () {
      openEntModal("setup");
    });
    dom.entModalCloseBtn.addEventListener("click", closeEntModal);
    dom.entModal.addEventListener("click", function (event) {
      if (event.target === dom.entModal) {
        closeEntModal();
      }
    });
    dom.soundBtn.addEventListener("click", function () {
      state.soundEnabled = !state.soundEnabled;
      saveSoundPreference();
      renderSoundButton();
      if (state.soundEnabled) {
        unlockAudio();
        playYearTick(1);
        showToast("Звук включён");
      } else {
        showToast("Звук выключен");
      }
    });

    if (dom.prevYearBtn) {
      dom.prevYearBtn.addEventListener("click", function () {
        stopAutoplay();
        selectKeyframe(state.keyframeIndex - 1);
      });
    }
    if (dom.nextYearBtn) {
      dom.nextYearBtn.addEventListener("click", function () {
        stopAutoplay();
        selectKeyframe(state.keyframeIndex + 1);
      });
    }
    if (dom.playBtn) {
      dom.playBtn.addEventListener("click", function () {
        toggleAutoplay();
      });
    }
    if (dom.popoverCloseBtn) {
      dom.popoverCloseBtn.addEventListener("click", function (event) {
        event.stopPropagation();
        closeMarkerPopover();
      });
    }
    if (dom.sheetToggleBtn) {
      dom.sheetToggleBtn.addEventListener("click", function () {
        if (isMobileViewport()) {
          setSheetExpanded(!state.sheetExpanded);
        }
      });
    }
    if (dom.infoCardHeader) {
      dom.infoCardHeader.addEventListener("click", function () {
        if (isMobileViewport()) {
          setSheetExpanded(!state.sheetExpanded);
        }
      });
    }

    window.addEventListener("resize", function () {
      positionMarkerPopover();
      if (!isMobileViewport() && state.sheetExpanded) {
        setSheetExpanded(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      var tag = event.target && event.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (event.target && event.target.isContentEditable)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      var key = event.key;
      if (key === "Escape") {
        if (state.entModal.isOpen) {
          closeEntModal();
        } else if (state.dropdownOpen) {
          setDropdownOpen(false);
        } else if (state.selectedMarker) {
          closeMarkerPopover();
        }
        return;
      }

      if (state.entModal.isOpen) {
        if (state.entModal.view === "play") {
          var q = state.entModal.questions[state.entModal.index];
          if (!state.entModal.answered && q && ["1", "2", "3", "4"].indexOf(key) !== -1) {
            var opt = parseInt(key, 10) - 1;
            if (opt < q.options.length) {
              event.preventDefault();
              submitEntAnswer(opt, false);
            }
          } else if (state.entModal.answered && key === "Enter") {
            event.preventDefault();
            nextEntQuestion();
          }
        }
        return;
      }

      // Клавиша D — быстро показать/скрыть панель и сетку калибровки (рус. «В»)
      if (key === "d" || key === "D" || key === "в" || key === "В") {
        var nextShow = !state.debugCalib.panelVisible;
        state.debugCalib.panelVisible = nextShow;
        state.debugCalib.showGrid = nextShow;
        state.debugCalib.captureClicks = nextShow;
        syncDebugUI();
        return;
      }

      // Клавиши 1–4 выбирают ответ в мини-тесте справа
      if (["1", "2", "3", "4"].indexOf(key) !== -1) {
        var curEra = getCurrentEra();
        var curKf = curEra && curEra.keyframes ? curEra.keyframes[state.keyframeIndex] : null;
        if (curKf && curKf.quiz && Array.isArray(curKf.quiz.options)) {
          var cardOpt = parseInt(key, 10) - 1;
          if (cardOpt < curKf.quiz.options.length) {
            event.preventDefault();
            answerCardQuizOption(curKf, curEra.id, state.keyframeIndex, cardOpt);
          }
        }
        return;
      }

      // Enter после ответа в мини-тесте сразу переводит к следующему году (или в тест ЕНТ)
      if (key === "Enter") {
        var activeEl = document.activeElement;
        var isOtherBtn = activeEl && activeEl.tagName === "BUTTON" && dom.quizSlot && !dom.quizSlot.contains(activeEl);
        if (!isOtherBtn) {
          var eraNow = getCurrentEra();
          var kfNow = eraNow && eraNow.keyframes ? eraNow.keyframes[state.keyframeIndex] : null;
          if (kfNow && state.cardQuizSessionAnswers[getQuestionId(eraNow.id, kfNow.year)]) {
            event.preventDefault();
            stopAutoplay();
            if (state.keyframeIndex >= eraNow.keyframes.length - 1) {
              openEntModal("setup");
            } else {
              selectKeyframe(state.keyframeIndex + 1);
              if (dom.infoCardBody) dom.infoCardBody.scrollTo({ top: 0, behavior: "smooth" });
            }
          }
        }
        return;
      }

      if (key === "ArrowLeft") {
        event.preventDefault();
        stopAutoplay();
        selectKeyframe(state.keyframeIndex - 1);
      } else if (key === "ArrowRight") {
        event.preventDefault();
        stopAutoplay();
        selectKeyframe(state.keyframeIndex + 1);
      } else if (key === " " || event.code === "Space") {
        event.preventDefault();
        toggleAutoplay();
      }
    });
    bindMobileSheetGestures();
    bindTimelineScrubber();
    bindMapInteractions();
  }

  function init() {
    if (!window.ENT_DATA || !Array.isArray(window.ENT_DATA.eras) || !window.ENT_DATA.eras.length) {
      console.error("Ошибка: не найден объект window.ENT_DATA из файла data.js");
      return;
    }
    ensureDynamicControls();

    dom = {
      svg: document.getElementById("history-map"),
      proceduralRelief: document.getElementById("procedural-relief"),
      customBgImage: document.getElementById("custom-bg-image"),
      territoryLayer: document.getElementById("layer-territories"),
      waterLayer: document.getElementById("layer-water"),
      labelLayer: document.getElementById("layer-territory-labels"),
      markerLayer: document.getElementById("layer-markers"),
      zoomInBtn: document.getElementById("zoom-in-btn"),
      zoomOutBtn: document.getElementById("zoom-out-btn"),
      resetViewBtn: document.getElementById("reset-view-btn"),
      epochTitle: document.getElementById("epoch-title"),
      epochSubtitle: document.getElementById("epoch-subtitle"),
      epochMenuBtn: document.getElementById("epoch-menu-btn"),
      dropdown: document.getElementById("epoch-dropdown"),
      dropdownList: document.getElementById("epoch-dropdown-list"),
      entQuizBtn: document.getElementById("ent-quiz-btn"),
      entMistakesBadge: document.getElementById("ent-mistakes-badge"),
      entModal: document.getElementById("ent-modal"),
      entModalCloseBtn: document.getElementById("ent-modal-close-btn"),
      entModalBody: document.getElementById("ent-modal-body"),
      soundBtn: document.getElementById("sound-toggle-btn"),
      infoCard: document.getElementById("info-card"),
      infoCardHeader: document.getElementById("info-card-header"),
      infoCardBody: document.getElementById("info-card-body"),
      sheetToggleBtn: document.getElementById("sheet-toggle-btn"),
      cardBadge: document.getElementById("card-badge"),
      cardTitle: document.getElementById("card-title"),
      cardText: document.getElementById("card-text"),
      quizStatusPill: document.getElementById("quiz-status-pill"),
      quizSlot: document.getElementById("quiz-slot"),
      currentYear: document.getElementById("current-year"),
      prevYearBtn: document.getElementById("prev-year-btn"),
      nextYearBtn: document.getElementById("next-year-btn"),
      playBtn: document.getElementById("play-toggle-btn"),
      timelineTrackInner: document.getElementById("timeline-track-inner"),
      timelineProgress: document.getElementById("timeline-track-progress"),
      scrubberThumb: document.getElementById("timeline-scrubber-thumb"),
      timelineDots: document.getElementById("timeline-dots"),
      popover: document.getElementById("marker-popover"),
      popoverType: document.getElementById("popover-type"),
      popoverDate: document.getElementById("popover-date"),
      popoverTitle: document.getElementById("popover-title"),
      popoverDesc: document.getElementById("popover-desc"),
      popoverCloseBtn: document.getElementById("popover-close-btn"),
      toast: document.getElementById("app-toast")
    };

    var activeEra = getCurrentEra();
    state.keyframeIndex = activeEra.defaultKeyframeIndex || 0;
    loadProgress();
    initBackgroundSource();
    buildMapLayers();
    loadSoundPreference();
    renderSoundButton();
    renderHeader();
    renderEpochDropdown();
    renderTimeline();
    updateEntBadge();
    updateQuizStatusPill();
    setSheetExpanded(false);
    selectKeyframe(state.keyframeIndex, { instantYear: true });
    bindEvents();
    initDebugCalibration();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
