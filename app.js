(function () {
  "use strict";
  // Insert './map-bg.jpg' here to switch from procedural SVG relief to a raster relief image
  var BG_IMAGE_URL = "";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var STORAGE_SOUND_KEY = "ent_atlas_sound_enabled";
  var WORLD_W = 1200;
  var WORLD_H = 700;
  var MIN_CAM_W = 280;
  var MAX_CAM_W = 1480;
  var DEFAULT_CAMERA = { x: 0, y: 0, w: 1200, h: 700 };
  var BASE_TERRITORIES = [
    {
      id: "russia",
      label: "Российская империя",
      labelClass: "map-territory-label map-territory-label-empire",
      labelX: 540,
      labelY: 54,
      fill: "#2563eb",
      fillOpacity: 0.44,
      strokeOpacity: 0.85,
      opacity: 1,
      points: [
        [-220, -200], [1420, -200], [1420, 120], [1160, 134], [1050, 160],
        [950, 192], [870, 212], [835, 210], [795, 182], [759, 152],
        [700, 120], [640, 96], [579, 88], [520, 102], [470, 122],
        [415, 132], [355, 148], [315, 162], [256, 172], [205, 176],
        [162, 186], [118, 216], [85, 266], [56, 322], [18, 344], [-220, 344]
      ]
    },
    {
      id: "qing",
      label: "Цинская империя",
      labelClass: "map-territory-label map-territory-label-empire",
      labelX: 1126,
      labelY: 360,
      fill: "#5b21b6",
      fillOpacity: 0.5,
      strokeOpacity: 0.88,
      opacity: 1,
      points: [
        [1025, 205], [1420, 120], [1420, 760], [1010, 760], [990, 620],
        [980, 560], [985, 515], [1012, 485], [1052, 415], [1072, 340],
        [1068, 265], [1048, 232]
      ]
    },
    {
      id: "dzungaria",
      label: "Джунгарское\nханство",
      labelClass: "map-territory-label map-territory-label-khanate",
      labelX: 938,
      labelY: 356,
      fill: "#dc2626",
      fillOpacity: 0.56,
      strokeOpacity: 0.92,
      opacity: 1,
      points: [
        [870, 212], [950, 192], [1025, 205], [1068, 265], [1072, 340],
        [1052, 415], [1012, 485], [935, 515], [855, 505], [795, 482],
        [768, 452], [808, 412], [818, 365], [798, 342], [845, 326],
        [885, 295], [892, 248]
      ]
    },
    {
      id: "bukhara",
      label: "Бухара",
      labelClass: "map-territory-label map-territory-label-khanate",
      labelX: 518,
      labelY: 576,
      fill: "#9333ea",
      fillOpacity: 0.46,
      strokeOpacity: 0.88,
      opacity: 1,
      points: [
        [418, 426], [458, 424], [484, 440], [516, 464], [554, 484],
        [598, 498], [628, 520], [622, 570], [588, 612], [532, 632],
        [468, 618], [425, 586], [408, 552], [438, 512], [440, 468]
      ]
    },
    {
      id: "khiva",
      label: "Хива",
      labelClass: "map-territory-label map-territory-label-khanate",
      labelX: 336,
      labelY: 506,
      fill: "#0d9488",
      fillOpacity: 0.48,
      strokeOpacity: 0.88,
      opacity: 1,
      points: [
        [218, 468], [248, 472], [292, 438], [325, 405], [346, 424],
        [382, 432], [418, 426], [440, 468], [438, 512], [408, 552],
        [355, 568], [298, 558], [255, 528], [222, 502]
      ]
    },
    {
      id: "junior_zhuz",
      label: "Младший жуз",
      labelClass: "map-territory-label map-territory-label-zhuz",
      labelX: 300,
      labelY: 274,
      fill: "#0891b2",
      fillOpacity: 0.54,
      strokeOpacity: 0.94,
      opacity: 1,
      points: [
        [118, 216], [162, 186], [205, 176], [256, 172], [315, 162],
        [355, 148], [415, 132], [438, 158], [434, 210], [432, 265],
        [445, 315], [468, 358], [482, 395], [458, 424], [412, 414],
        [392, 380], [382, 338], [346, 326], [328, 355], [325, 405],
        [292, 438], [248, 472], [205, 470], [172, 442], [158, 395],
        [188, 360], [206, 328], [180, 305], [140, 315], [102, 312], [95, 268]
      ]
    },
    {
      id: "middle_zhuz",
      label: "Средний жуз",
      labelClass: "map-territory-label map-territory-label-zhuz",
      labelX: 646,
      labelY: 242,
      fill: "#d99b1c",
      fillOpacity: 0.54,
      strokeOpacity: 0.94,
      opacity: 1,
      points: [
        [415, 132], [470, 122], [520, 102], [579, 88], [640, 96],
        [700, 120], [759, 152], [795, 182], [835, 210], [870, 212],
        [892, 248], [885, 295], [845, 326], [798, 342], [735, 358],
        [682, 374], [618, 376], [558, 382], [502, 390], [482, 395],
        [468, 358], [445, 315], [432, 265], [434, 210], [438, 158]
      ]
    },
    {
      id: "senior_zhuz",
      label: "Старший жуз",
      labelClass: "map-territory-label map-territory-label-zhuz",
      labelX: 642,
      labelY: 422,
      fill: "#ea6d24",
      fillOpacity: 0.58,
      strokeOpacity: 0.94,
      opacity: 1,
      points: [
        [482, 395], [502, 390], [558, 382], [618, 376], [682, 374],
        [735, 358], [798, 342], [818, 365], [808, 412], [768, 452],
        [715, 470], [650, 488], [596, 498], [552, 482], [515, 462],
        [482, 438], [458, 424]
      ]
    }
  ];
  var DZUNGARIA_1723_POINTS = [
    [840, 210], [945, 192], [1025, 205], [1068, 265], [1072, 340],
    [1052, 415], [1012, 485], [910, 515], [815, 510], [720, 490],
    [615, 475], [625, 420], [690, 388], [740, 350], [795, 326],
    [842, 290], [858, 245]
  ];
  var QING_1781_POINTS = [
    [870, 212], [1420, 120], [1420, 760], [1010, 760], [935, 560],
    [855, 512], [795, 482], [768, 452], [808, 412], [818, 365],
    [798, 342], [885, 295]
  ];
  var BASE_MARKERS = [
    { id: "orenburg", type: "city", name: "Оренбург", x: 256, y: 169, note: "Крепость на границе с Младшим жузом (с 1743 г.)", years: [1781] },
    { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, note: "Торговая крепость на Иртыше", years: [1723, 1728, 1781] },
    { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, note: "Духовный центр, мавзолей Ходжи Ахмеда Ясави", years: [1723, 1728, 1781] },
    { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, note: "Крупный город Присырдарьи", years: [1723, 1728, 1781] },
    { id: "samarkand", type: "city", name: "Самарканд", x: 531, y: 550, note: "Один из центров беженцев в годы Актабан шубырынды", years: [1723] },
    { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, note: "Центр Бухарского ханства", years: [1723, 1728, 1781] },
    { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, note: "Центр Хивинского ханства", years: [1723, 1728, 1781] },
    { id: "bulanty", type: "battle", name: "Буланты (1728)", x: 512, y: 299, note: "Первая крупная победа над джунгарами в местности Карасиыр", years: [1728], activeYears: [1728] },
    { id: "anrakai", type: "battle", name: "Анракай", x: 715, y: 423, note: "Решающее сражение юго-восточнее Балхаша (1729–1730)", years: [1728], activeYears: [] },
    { id: "invasion_1723", type: "battle", name: "Вторжение 1723 г.", x: 745, y: 432, note: "Наступление джунгар, начало Актабан шубырынды", years: [1723], activeYears: [1723] }
  ];
  var DEFAULT_YEAR_PRESETS = {
    1723: {
      camera: { x: 245, y: 120, w: 880, h: 513 },
      territories: {
        dzungaria: { points: DZUNGARIA_1723_POINTS, fillOpacity: 0.66, labelX: 896, labelY: 365 },
        senior_zhuz: { fillOpacity: 0.38 },
        qing: { labelX: 1126, labelY: 360 }
      }
    },
    1728: {
      camera: { x: 185, y: 65, w: 920, h: 537 },
      territories: {
        dzungaria: { fillOpacity: 0.56, labelX: 938, labelY: 356 },
        middle_zhuz: { fillOpacity: 0.6 },
        senior_zhuz: { fillOpacity: 0.58 },
        qing: { labelX: 1126, labelY: 360 }
      }
    },
    1781: {
      camera: { x: 170, y: 70, w: 960, h: 560 },
      territories: {
        dzungaria: { opacity: 0, fillOpacity: 0 },
        qing: { points: QING_1781_POINTS, fillOpacity: 0.58, labelX: 970, labelY: 365 },
        russia: { fillOpacity: 0.5 },
        middle_zhuz: { fillOpacity: 0.58 }
      }
    }
  };
  var state = {
    eraIndex: 0,
    keyframeIndex: 0,
    displayedYear: 0,
    soundEnabled: true,
    dropdownOpen: false,
    sheetExpanded: false,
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
    territoryCurrentPoints: {},
    markerNodes: {}
  };
  var dom = {};
  function clonePoints(pts) {
    return pts.map(function (p) { return [p[0], p[1]]; });
  }
  function pointsToString(pts) {
    return pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
  }
  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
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
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
    }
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
  function buildMapLayers() {
    dom.territoryLayer.innerHTML = "";
    dom.labelLayer.innerHTML = "";
    dom.markerLayer.innerHTML = "";
    state.territoryNodes = {};
    state.territoryCurrentPoints = {};
    state.markerNodes = {};
    BASE_TERRITORIES.forEach(function (t) {
      var poly = createSvgEl("polygon", {
        class: "territory-poly",
        "data-territory": t.id,
        points: pointsToString(t.points),
        fill: t.fill,
        "fill-opacity": t.fillOpacity,
        "stroke-opacity": t.strokeOpacity,
        opacity: t.opacity
      });
      dom.territoryLayer.appendChild(poly);
      var labelGroup = createSvgEl("g", {
        class: "territory-label-group",
        "data-label-for": t.id,
        transform: "translate(" + t.labelX + " " + t.labelY + ")",
        opacity: t.opacity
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
      state.territoryNodes[t.id] = { poly: poly, labelGroup: labelGroup, base: t };
      state.territoryCurrentPoints[t.id] = clonePoints(t.points);
    });
    BASE_MARKERS.forEach(function (m) {
      var g = createSvgEl("g", {
        class: "map-marker",
        "data-marker-id": m.id,
        transform: "translate(" + m.x + " " + m.y + ")"
      });
      var inner = createSvgEl("g", { transform: "translate(0 0)" });
      var pulse = createSvgEl("circle", {
        class: "marker-pulse-ring",
        cx: 0,
        cy: 0,
        r: m.type === "battle" ? 13 : 9,
        opacity: 0
      });
      inner.appendChild(pulse);
      var iconWrap = createSvgEl("g", {
        class: "marker-icon-wrap",
        filter: "url(#marker-glow)"
      });
      if (m.type === "battle") {
        var useSwords = createSvgEl("use", {
          href: "#icon-swords",
          x: -15,
          y: -15,
          width: 30,
          height: 30
        });
        iconWrap.appendChild(useSwords);
      } else {
        var useCity = createSvgEl("use", {
          href: "#icon-city",
          x: -10,
          y: -10,
          width: 20,
          height: 20
        });
        iconWrap.appendChild(useCity);
      }
      inner.appendChild(iconWrap);
      var label = createSvgEl("text", {
        x: 0,
        y: m.type === "battle" ? 26 : 19,
        "text-anchor": "middle",
        class: m.type === "battle" ? "marker-label" : "marker-label marker-label-city"
      });
      label.textContent = m.name;
      inner.appendChild(label);
      g.appendChild(inner);
      g.addEventListener("click", function (event) {
        event.stopPropagation();
        if (state.dragMoved) return;
        showToast(m.name + ": " + m.note);
      });
      dom.markerLayer.appendChild(g);
      state.markerNodes[m.id] = { root: g, pulse: pulse, data: m };
    });
  }
  function clampCamera(cam) {
    var aspect = WORLD_W / WORLD_H;
    var w = Math.max(MIN_CAM_W, Math.min(MAX_CAM_W, cam.w));
    var h = w / aspect;
    var minX = -320;
    var maxX = WORLD_W + 320 - w;
    var minY = -200;
    var maxY = WORLD_H + 200 - h;
    var x = Math.max(minX, Math.min(maxX, cam.x));
    var y = Math.max(minY, Math.min(maxY, cam.y));
    return { x: x, y: y, w: w, h: h };
  }
  function applyCamera(cam) {
    var clamped = clampCamera(cam);
    state.camera = clamped;
    dom.svg.setAttribute(
      "viewBox",
      clamped.x.toFixed(2) + " " + clamped.y.toFixed(2) + " " + clamped.w.toFixed(2) + " " + clamped.h.toFixed(2)
    );
  }
  function cancelCameraAnimation() {
    if (state.camAnimFrame) {
      window.cancelAnimationFrame(state.camAnimFrame);
      state.camAnimFrame = null;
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
        x: start.x + (goal.x - start.x) * eased,
        y: start.y + (goal.y - start.y) * eased,
        w: start.w + (goal.w - start.w) * eased,
        h: start.h + (goal.h - start.h) * eased
      });
      if (t < 1) {
        state.camAnimFrame = window.requestAnimationFrame(step);
      } else {
        state.camAnimFrame = null;
      }
    }
    state.camAnimFrame = window.requestAnimationFrame(step);
  }
  function zoomAtSvgPoint(svgX, svgY, scaleFactor, instant) {
    var cur = state.camera;
    var targetW = Math.max(MIN_CAM_W, Math.min(MAX_CAM_W, cur.w / scaleFactor));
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
    if (!ctm || ctm.a === 0 || ctm.d === 0) {
      return { x: dx, y: dy };
    }
    return { x: dx / ctm.a, y: dy / ctm.d };
  }
  function morphTerritories(targets, instant) {
    if (state.morphAnimFrame) {
      window.cancelAnimationFrame(state.morphAnimFrame);
      state.morphAnimFrame = null;
    }
    var jobs = [];
    Object.keys(state.territoryNodes).forEach(function (id) {
      var node = state.territoryNodes[id];
      var override = (targets && targets[id]) || {};
      var base = node.base;
      var goalPts = override.points || base.points;
      var goalFill = override.fill || base.fill;
      var goalFillOp = override.fillOpacity !== undefined ? override.fillOpacity : base.fillOpacity;
      var goalStrokeOp = override.strokeOpacity !== undefined ? override.strokeOpacity : base.strokeOpacity;
      var goalOp = override.opacity !== undefined ? override.opacity : base.opacity;
      var goalLX = override.labelX !== undefined ? override.labelX : base.labelX;
      var goalLY = override.labelY !== undefined ? override.labelY : base.labelY;
      node.poly.setAttribute("fill", goalFill);
      node.poly.setAttribute("fill-opacity", String(goalFillOp));
      node.poly.setAttribute("stroke-opacity", String(goalStrokeOp));
      node.poly.setAttribute("opacity", String(goalOp));
      node.labelGroup.setAttribute("transform", "translate(" + goalLX + " " + goalLY + ")");
      node.labelGroup.setAttribute("opacity", String(goalOp));
      var curPts = state.territoryCurrentPoints[id];
      if (!instant && curPts && curPts.length === goalPts.length) {
        jobs.push({ id: id, poly: node.poly, from: clonePoints(curPts), to: clonePoints(goalPts) });
      } else {
        state.territoryCurrentPoints[id] = clonePoints(goalPts);
        node.poly.setAttribute("points", pointsToString(goalPts));
      }
    });
    if (!jobs.length) return;
    var duration = 680;
    var startTime = window.performance.now();
    function step(now) {
      var t = Math.min((now - startTime) / duration, 1);
      var eased = easeInOutCubic(t);
      jobs.forEach(function (job) {
        var next = job.from.map(function (pt, idx) {
          return [
            pt[0] + (job.to[idx][0] - pt[0]) * eased,
            pt[1] + (job.to[idx][1] - pt[1]) * eased
          ];
        });
        state.territoryCurrentPoints[job.id] = next;
        job.poly.setAttribute("points", pointsToString(next));
      });
      if (t < 1) {
        state.morphAnimFrame = window.requestAnimationFrame(step);
      } else {
        state.morphAnimFrame = null;
      }
    }
    state.morphAnimFrame = window.requestAnimationFrame(step);
  }
  function updateMarkersForYear(year) {
    Object.keys(state.markerNodes).forEach(function (id) {
      var entry = state.markerNodes[id];
      var m = entry.data;
      var visible = Array.isArray(m.years) ? m.years.indexOf(year) !== -1 : true;
      var isPulsing = Array.isArray(m.activeYears) ? m.activeYears.indexOf(year) !== -1 : false;
      entry.root.classList.toggle("is-visible", visible);
      entry.pulse.setAttribute("opacity", visible && isPulsing ? "0.95" : "0");
    });
  }
  function syncMapToKeyframe(kf, instant) {
    var preset = DEFAULT_YEAR_PRESETS[kf.year] || {};
    var targetCam = kf.camera || preset.camera || DEFAULT_CAMERA;
    var territoryOverrides = kf.territories || preset.territories || {};
    morphTerritories(territoryOverrides, instant);
    updateMarkersForYear(kf.year);
    animateCameraTo(targetCam, instant);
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
    dom.svg.addEventListener("wheel", function (event) {
      event.preventDefault();
      var svgPt = clientToSvgPoint(event.clientX, event.clientY);
      var factor = event.deltaY < 0 ? 1.18 : 1 / 1.18;
      zoomAtSvgPoint(svgPt.x, svgPt.y, factor, true);
    }, { passive: false });
    dom.zoomInBtn.addEventListener("click", function () {
      zoomAtSvgPoint(
        state.camera.x + state.camera.w / 2,
        state.camera.y + state.camera.h / 2,
        1.32,
        false
      );
    });
    dom.zoomOutBtn.addEventListener("click", function () {
      zoomAtSvgPoint(
        state.camera.x + state.camera.w / 2,
        state.camera.y + state.camera.h / 2,
        1 / 1.32,
        false
      );
    });
    dom.resetViewBtn.addEventListener("click", function () {
      animateCameraTo(DEFAULT_CAMERA, false);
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
    dom.epochSubtitle.textContent = era.subtitle;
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
      sub.textContent = era.subtitle;
      info.appendChild(title);
      info.appendChild(sub);
      var tag = document.createElement("span");
      tag.className = "dropdown-tag";
      tag.textContent = era.tag;
      btn.appendChild(info);
      btn.appendChild(tag);
      btn.addEventListener("click", function () {
        setDropdownOpen(false);
        if (!era.available) {
          showToast("«" + era.title + "» подключится на следующих шагах");
          return;
        }
        if (idx !== state.eraIndex) {
          state.eraIndex = idx;
          state.keyframeIndex = era.defaultKeyframeIndex || 0;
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
  function getDotPercent(index, total) {
    if (total <= 1) return 50;
    return (index / (total - 1)) * 100;
  }
  function renderTimeline() {
    var era = getCurrentEra();
    var keyframes = era.keyframes;
    dom.timelineDots.innerHTML = "";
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
    var duration = 360;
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
    var keyframes = getCurrentEra().keyframes;
    if (!keyframes.length) return;
    var clamped = Math.max(0, Math.min(index, keyframes.length - 1));
    state.keyframeIndex = clamped;
    var kf = keyframes[clamped];
    var percent = getDotPercent(clamped, keyframes.length);
    dom.timelineProgress.style.width = percent + "%";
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
    syncMapToKeyframe(kf, Boolean(opts.instantYear));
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
      if (deltaY < -35) {
        setSheetExpanded(true);
      } else if (deltaY > 35) {
        setSheetExpanded(false);
      }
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
      selectKeyframe(state.keyframeIndex - 1);
    });
    dom.nextYearBtn.addEventListener("click", function () {
      selectKeyframe(state.keyframeIndex + 1);
    });
    dom.sheetToggleBtn.addEventListener("click", function () {
      if (isMobileViewport()) {
        setSheetExpanded(!state.sheetExpanded);
      }
    });
    dom.infoCardHeader.addEventListener("click", function () {
      if (isMobileViewport()) {
        setSheetExpanded(!state.sheetExpanded);
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && state.dropdownOpen) {
        setDropdownOpen(false);
        return;
      }
      if (event.key === "ArrowLeft") {
        selectKeyframe(state.keyframeIndex - 1);
      } else if (event.key === "ArrowRight") {
        selectKeyframe(state.keyframeIndex + 1);
      }
    });
    window.addEventListener("resize", function () {
      if (!isMobileViewport() && state.sheetExpanded) {
        setSheetExpanded(false);
      }
    });
    bindMobileSheetGestures();
    bindMapInteractions();
  }
  function init() {
    if (!window.ENT_DATA || !Array.isArray(window.ENT_DATA.eras) || !window.ENT_DATA.eras.length) {
      console.error("Ошибка: не найден объект window.ENT_DATA из файла data.js");
      return;
    }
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
      timelineProgress: document.getElementById("timeline-track-progress"),
      timelineDots: document.getElementById("timeline-dots"),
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
