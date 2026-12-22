/* ==========================================================================
   ЛОГИКА КАРКАСА: МЕНЮ ЭПОХ, ЗВУК, ТАЙМЛАЙН, КАРТОЧКА И MOBILE BOTTOM SHEET
   Без ES-модулей и fetch() — стабильно работает и локально, и на GitHub Pages.
   ========================================================================== */

(function () {
  "use strict";

  // Ключ для сохранения настройки звука в localStorage
  var STORAGE_SOUND_KEY = "ent_atlas_sound_enabled";

  // Централизованное состояние приложения
  var state = {
    eraIndex: 0,
    keyframeIndex: 0,
    displayedYear: 0,
    soundEnabled: true,
    dropdownOpen: false,
    sheetExpanded: false,
    yearAnimFrame: null,
    toastTimer: null
  };

  // Кэш ссылок на элементы DOM
  var dom = {};

  /**
   * Безопасное чтение настройки звука из localStorage
   */
  function loadSoundPreference() {
    try {
      var saved = window.localStorage.getItem(STORAGE_SOUND_KEY);
      if (saved === "false") {
        state.soundEnabled = false;
      } else if (saved === "true") {
        state.soundEnabled = true;
      }
    } catch (err) {
      // В приватном режиме хранилище может быть недоступно — оставляем значение по умолчанию
      state.soundEnabled = true;
    }
  }

  /**
   * Безопасное сохранение настройки звука в localStorage
   */
  function saveSoundPreference() {
    try {
      window.localStorage.setItem(STORAGE_SOUND_KEY, String(state.soundEnabled));
    } catch (err) {
      // Игнорируем ошибку доступа к хранилищу
    }
  }

  /**
   * Показывает аккуратное всплывающее уведомление вместо alert()
   */
  function showToast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.hidden = false;

    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
    }

    state.toastTimer = window.setTimeout(function () {
      dom.toast.hidden = true;
    }, 2400);
  }

  /**
   * Возвращает текущую выбранную эпоху
   */
  function getCurrentEra() {
    return window.ENT_DATA.eras[state.eraIndex];
  }

  /**
   * Проверяет, активен ли мобильный режим (< 768px)
   */
  function isMobileViewport() {
    return window.matchMedia("(max-width: 767px)").matches;
  }

  /**
   * Обновляет визуальное состояние кнопки звука
   */
  function renderSoundButton() {
    if (!dom.soundBtn) return;
    dom.soundBtn.setAttribute("aria-pressed", String(state.soundEnabled));
    dom.soundBtn.setAttribute(
      "aria-label",
      state.soundEnabled ? "Выключить звук" : "Включить звук"
    );
  }

  /**
   * Обновляет заголовок и подзаголовок эпохи в верхнем левом бейдже
   */
  function renderHeader() {
    var era = getCurrentEra();
    dom.epochTitle.textContent = era.title;
    dom.epochSubtitle.textContent = era.subtitle;
  }

  /**
   * Генерирует пункты выпадающего меню выбора эпох и режимов
   */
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

  /**
   * Открывает или закрывает выпадающее меню эпох
   */
  function setDropdownOpen(isOpen) {
    state.dropdownOpen = Boolean(isOpen);
    dom.dropdown.hidden = !state.dropdownOpen;
    dom.epochMenuBtn.setAttribute("aria-expanded", String(state.dropdownOpen));
  }

  /**
   * Вычисляет процентную позицию точки на горизонтальной линии (0%..100%)
   */
  function getDotPercent(index, total) {
    if (total <= 1) return 50;
    return (index / (total - 1)) * 100;
  }

  /**
   * Отрисовывает кликабельные точки лет и подписи периодов на таймлайне
   */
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

  /**
   * Плавно пересчитывает крупную цифру года от старого значения к новому
   */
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
      // Мягкое замедление к концу (easeOutCubic)
      var eased = 1 - Math.pow(1 - progress, 3);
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

  /**
   * Обновляет содержимое правой карточки / нижней панели с плавной анимацией
   */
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

  /**
   * Переключает активный год на таймлайне, обновляет линию прогресса и карточку
   */
  function selectKeyframe(index, options) {
    var opts = options || {};
    var keyframes = getCurrentEra().keyframes;
    if (!keyframes.length) return;

    var clamped = Math.max(0, Math.min(index, keyframes.length - 1));
    state.keyframeIndex = clamped;

    var kf = keyframes[clamped];
    var percent = getDotPercent(clamped, keyframes.length);

    // Обновляем заливку активной оранжевой полосы
    dom.timelineProgress.style.width = percent + "%";

    // Подсвечиваем активную и пройденные точки
    var buttons = dom.timelineDots.querySelectorAll(".timeline-dot-btn");
    buttons.forEach(function (btn, idx) {
      var isActive = idx === clamped;
      var isPassed = idx < clamped;
      btn.classList.toggle("is-active", isActive);
      btn.classList.toggle("is-passed", isPassed);
      btn.setAttribute("aria-selected", String(isActive));
    });

    // Обновляем состояние кнопок навигации влево/вправо
    dom.prevYearBtn.disabled = clamped === 0;
    dom.nextYearBtn.disabled = clamped === keyframes.length - 1;

    // Анимируем крупную цифру года и текст карточки
    animateYearCounter(kf.year, Boolean(opts.instantYear));
    renderInfoCard(kf, Boolean(opts.instantYear));
  }

  /**
   * Управляет высотой выдвижной панели (bottom sheet) на экранах < 768px
   */
  function setSheetExpanded(expanded) {
    state.sheetExpanded = Boolean(expanded);
    dom.infoCard.setAttribute("data-expanded", String(state.sheetExpanded));
    dom.sheetToggleBtn.setAttribute("aria-expanded", String(state.sheetExpanded));
  }

  /**
   * Подключает жест свайпа вверх/вниз для мобильной панели bottom sheet
   */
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

      // Порог свайпа 35px: вверх — раскрыть, вниз — свернуть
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

  /**
   * Подписывает все обработчики событий (клики, клавиатура, ресайз)
   */
  function bindEvents() {
    // Открытие/закрытие выпадающего меню эпох
    dom.epochMenuBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      setDropdownOpen(!state.dropdownOpen);
    });

    // Закрытие выпадающего меню при клике вне его
    document.addEventListener("click", function (event) {
      if (state.dropdownOpen && !dom.dropdown.contains(event.target) && event.target !== dom.epochMenuBtn) {
        setDropdownOpen(false);
      }
    });

    // Переключатель звука (синтез звука добавится на шаге 6)
    dom.soundBtn.addEventListener("click", function () {
      state.soundEnabled = !state.soundEnabled;
      saveSoundPreference();
      renderSoundButton();
      showToast(state.soundEnabled ? "Звук включён (эффекты появятся на шаге 6)" : "Звук выключен");
    });

    // Стрелки назад / вперёд около крупного года
    dom.prevYearBtn.addEventListener("click", function () {
      selectKeyframe(state.keyframeIndex - 1);
    });

    dom.nextYearBtn.addEventListener("click", function () {
      selectKeyframe(state.keyframeIndex + 1);
    });

    // Раскрытие / сворачивание карточки на телефоне по тапу на ручку или шапку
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

    // Горячие клавиши на ноутбуке: ← / → переключают годы, Esc закрывает меню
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

    // Сброс раскрытого состояния bottom sheet при возврате на широкий экран
    window.addEventListener("resize", function () {
      if (!isMobileViewport() && state.sheetExpanded) {
        setSheetExpanded(false);
      }
    });

    // Свайпы для мобильного bottom sheet
    bindMobileSheetGestures();
  }

  /**
   * Инициализация приложения после загрузки DOM
   */
  function init() {
    if (!window.ENT_DATA || !Array.isArray(window.ENT_DATA.eras) || !window.ENT_DATA.eras.length) {
      console.error("Ошибка: не найден объект window.ENT_DATA из файла data.js");
      return;
    }

    dom = {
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
