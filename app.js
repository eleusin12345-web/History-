(function () {
  "use strict";

  // Впиши сюда './map-bg.jpg', чтобы переключить процедурный SVG-рельеф на картинку
  var BG_IMAGE_URL = "";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var STORAGE_SOUND_KEY = "ent_atlas_sound_enabled";
  var WORLD_W = 1200;
  var WORLD_H = 700;
  var MIN_CAM_W = 280;
  var MAX_CAM_W = 1480;
  var AUTOPLAY_INTERVAL_MS = 3600;
  var DEFAULT_CAMERA = { x: 0, y: 0, w: 1200, h: 700 };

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
    selectedMarker: null
  };

  var dom = {};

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

  // Добавляет элементы, которые не меняют исходный index.html:
  // кнопку Play/Pause, ползунок скраббинга и всплывающую подсказку маркеров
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
        dom.proceduralRelief.removeAttribute("hidden");
        showToast("Файл фоновой карты не найден, включён SVG-рельеф");
      }, { once: true });
      dom.customBgImage.addEventListener("load", function () {
        dom.customBgImage.removeAttribute("hidden");
        dom.proceduralRelief.setAttribute("hidden", "hidden");
      }, { once: true });
      dom.customBgImage.setAttribute("href", BG_IMAGE_URL.trim());
    } else {
      dom.customBgImage.setAttribute("hidden", "hidden");
      dom.proceduralRelief.removeAttribute("hidden");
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
    var maxRight = mobile ? window.innerWidth - 14 : window.innerWidth - 392;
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

  // Плавная интерполяция всей сцены в реальном времени при перетягивании ползунка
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
    dom.currentYear.textContent = String(interpYear);

    var percent = clampedRatio * 100;
    dom.timelineProgress.style.width = percent.toFixed(2) + "%";
    dom.scrubberThumb.style.left = percent.toFixed(2) + "%";
    dom.scrubberThumb.setAttribute("aria-valuenow", String(interpYear));

    var nearestIdx = Math.round(floatIdx);
    var buttons = dom.timelineDots.querySelectorAll(".timeline-dot-btn");
    buttons.forEach(function (btn, idx) {
      btn.classList.toggle("is-active", idx === nearestIdx);
      btn.classList.toggle("is-passed", idx < nearestIdx);
    });
    updateMarkersForKeyframe(keyframes[nearestIdx]);
    if (dom.cardTitle.textContent !== keyframes[nearestIdx].heading) {
      dom.cardBadge.textContent = keyframes[nearestIdx].badge;
      dom.cardTitle.textContent = keyframes[nearestIdx].heading;
      dom.cardText.textContent = keyframes[nearestIdx].text;
    }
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

    dom.svg.addEventListener("click", function () {
      if (!state.dragMoved) {
        closeMarkerPopover();
      }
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
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dropdown-item" + (idx === state.eraIndex ? " is-active" : "");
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
      tag.textContent = era.tag;
      btn.appendChild(info);
      btn.appendChild(tag);
      btn.addEventListener("click", function () {
        setDropdownOpen(false);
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

  function renderInfoCard(kf, instant) {
    if (instant) {
      dom.cardBadge.textContent = kf.badge;
      dom.cardTitle.textContent = kf.heading;
      dom.cardText.textContent = kf.text;
      return;
    }
    dom.infoCard.classList.add("is-updating");
    window.setTimeout(function () {
      dom.cardBadge.textContent = kf.badge;
      dom.cardTitle.textContent = kf.heading;
      dom.cardText.textContent = kf.text;
      dom.infoCard.classList.remove("is-updating");
    }, 110);
  }

  function selectKeyframe(index, options) {
    var opts = options || {};
    var era = getCurrentEra();
    var keyframes = era.keyframes;
    if (!keyframes.length) return;

    var clamped = clamp(index, 0, keyframes.length - 1);
    state.keyframeIndex = clamped;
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
    renderInfoCard(kf, Boolean(opts.instantYear));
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
    dom.epochMenuBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      setDropdownOpen(!state.dropdownOpen);
    });
    document.addEventListener("click", function (event) {
      if (state.dropdownOpen && !dom.dropdown.contains(event.target) && event.target !== dom.epochMenuBtn) {
        setDropdownOpen(false);
      }
    });
    dom.soundBtn.addEventListener("click", function () {
      state.soundEnabled = !state.soundEnabled;
      saveSoundPreference();
      renderSoundButton();
      showToast(state.soundEnabled ? "Звук включён (эффекты появятся на шаге 6)" : "Звук выключен");
    });
    dom.prevYearBtn.addEventListener("click", function () {
      stopAutoplay();
      selectKeyframe(state.keyframeIndex - 1);
    });
    dom.nextYearBtn.addEventListener("click", function () {
      stopAutoplay();
      selectKeyframe(state.keyframeIndex + 1);
    });
    dom.playBtn.addEventListener("click", toggleAutoplay);
    dom.popoverCloseBtn.addEventListener("click", closeMarkerPopover);
    dom.sheetToggleBtn.addEventListener("click", function () {
      if (isMobileViewport()) setSheetExpanded(!state.sheetExpanded);
    });
    dom.infoCardHeader.addEventListener("click", function () {
      if (isMobileViewport()) setSheetExpanded(!state.sheetExpanded);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        if (state.dropdownOpen) setDropdownOpen(false);
        closeMarkerPopover();
        return;
      }
      var tag = event.target && event.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key === "ArrowLeft") {
        stopAutoplay();
        selectKeyframe(state.keyframeIndex - 1);
      } else if (event.key === "ArrowRight") {
        stopAutoplay();
        selectKeyframe(state.keyframeIndex + 1);
      } else if (event.key === " ") {
        event.preventDefault();
        toggleAutoplay();
      }
    });
    window.addEventListener("resize", function () {
      if (!isMobileViewport() && state.sheetExpanded) {
        setSheetExpanded(false);
      }
      positionMarkerPopover();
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
      soundBtn: document.getElementById("sound-toggle-btn"),
      infoCard: document.getElementById("info-card"),
      infoCardHeader: document.getElementById("info-card-header"),
      sheetToggleBtn: document.getElementById("sheet-toggle-btn"),
      cardBadge: document.getElementById("card-badge"),
      cardTitle: document.getElementById("card-title"),
      cardText: document.getElementById("card-text"),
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
    initBackgroundSource();
    buildMapLayers();
    loadSoundPreference();
    renderSoundButton();
    renderHeader();
    renderEpochDropdown();
    renderTimeline();
    setSheetExpanded(false);
    selectKeyframe(state.keyframeIndex, { instantYear: true });
    bindEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
