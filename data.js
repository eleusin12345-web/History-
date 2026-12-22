// Единая база данных исторического тренажёра ЕНТ (без ES-модулей и fetch)
// У каждого государства во всех ключевых кадрах одинаковое число вершин
// для плавного морфинга без рывков.

(function () {
  "use strict";

  var RUSSIA_BASE = [
    [-200, -200], [1400, -200], [1400, 120], [1160, 134],
    [1050, 160], [950, 192], [870, 212], [815, 198],
    [756, 146], [640, 96], [520, 102], [415, 132],
    [315, 162], [205, 176], [118, 216], [-200, 344]
  ];

  var QING_1723_1728 = [
    [1025, 205], [1400, 120], [1400, 760], [1010, 760],
    [990, 620], [980, 550], [995, 500], [1025, 465],
    [1055, 405], [1072, 335], [1068, 265], [1048, 232]
  ];

  var QING_1755 = [
    [945, 196], [1400, 120], [1400, 760], [1010, 760],
    [965, 610], [935, 535], [930, 490], [960, 445],
    [985, 390], [982, 325], [968, 265], [958, 225]
  ];

  var QING_1781 = [
    [870, 212], [1400, 120], [1400, 760], [1010, 760],
    [940, 590], [875, 525], [825, 495], [772, 456],
    [808, 412], [816, 358], [812, 332], [884, 282]
  ];

  var DZUNGARIA_1723 = [
    [842, 210], [945, 192], [1025, 205], [1068, 265],
    [1072, 335], [1055, 405], [1025, 465], [940, 512],
    [835, 506], [728, 490], [615, 470], [632, 412],
    [716, 358], [822, 285]
  ];

  var DZUNGARIA_1728 = [
    [870, 212], [950, 192], [1025, 205], [1068, 265],
    [1072, 335], [1055, 405], [1025, 465], [948, 510],
    [855, 504], [795, 480], [768, 452], [808, 410],
    [812, 342], [882, 288]
  ];

  var DZUNGARIA_1755 = [
    [882, 226], [942, 216], [972, 248], [982, 310],
    [978, 370], [958, 418], [932, 445], [900, 455],
    [872, 448], [852, 422], [846, 382], [848, 336],
    [860, 290], [872, 254]
  ];

  var DZUNGARIA_1781 = [
    [905, 315], [920, 312], [932, 320], [938, 334],
    [936, 348], [928, 360], [916, 368], [904, 368],
    [892, 360], [886, 348], [886, 334], [890, 324],
    [896, 318], [900, 316]
  ];

  var BUKHARA_BASE = [
    [418, 426], [458, 424], [494, 446], [534, 474],
    [588, 496], [628, 520], [622, 570], [588, 612],
    [532, 632], [468, 618], [420, 580], [426, 488]
  ];

  var KHIVA_BASE = [
    [218, 468], [254, 470], [298, 434], [326, 408],
    [358, 428], [418, 426], [436, 472], [430, 520],
    [392, 556], [332, 566], [272, 542], [224, 504]
  ];

  var JUNIOR_ZHUZ_BASE = [
    [118, 216], [166, 184], [214, 174], [268, 168],
    [325, 158], [375, 142], [415, 132], [438, 164],
    [432, 235], [442, 308], [468, 362], [480, 395],
    [446, 422], [398, 402], [348, 332], [308, 426],
    [212, 468], [108, 312]
  ];

  var MIDDLE_ZHUZ_BASE = [
    [415, 132], [470, 118], [520, 102], [585, 88],
    [645, 98], [705, 122], [756, 146], [815, 198],
    [870, 212], [884, 282], [812, 338], [735, 358],
    [668, 374], [582, 380], [480, 395], [442, 308]
  ];

  var SENIOR_ZHUZ_1723 = [
    [480, 395], [518, 386], [576, 380], [638, 374],
    [700, 360], [716, 358], [680, 398], [632, 412],
    [615, 470], [588, 496], [546, 480], [510, 456],
    [478, 434], [456, 424]
  ];

  var SENIOR_ZHUZ_RESTORED = [
    [480, 395], [520, 386], [582, 380], [648, 374],
    [708, 360], [798, 342], [816, 368], [808, 412],
    [768, 452], [702, 474], [628, 492], [562, 484],
    [510, 458], [456, 424]
  ];

  window.ENT_DATA = {
    eras: [
      {
        id: "kazakh-khanate-18",
        title: "Казахское ханство",
        periodLabel: "XVIII век, 1723–1781",
        subtitle: "XVIII век, 1723–1781",
        tag: "Активна",
        available: true,
        defaultKeyframeIndex: 1,
        cameraDefault: { x: 0, y: 0, w: 1200, h: 700 },
        territoriesMeta: [
          {
            id: "russia",
            label: "Российская империя",
            labelClass: "map-territory-label map-territory-label-empire",
            defaultFill: "#2563eb",
            defaultFillOpacity: 0.44,
            defaultStrokeOpacity: 0.85,
            defaultLabelX: 540,
            defaultLabelY: 54,
            defaultPoints: RUSSIA_BASE
          },
          {
            id: "qing",
            label: "Цинская империя",
            labelClass: "map-territory-label map-territory-label-empire",
            defaultFill: "#5b21b6",
            defaultFillOpacity: 0.5,
            defaultStrokeOpacity: 0.88,
            defaultLabelX: 1126,
            defaultLabelY: 360,
            defaultPoints: QING_1723_1728
          },
          {
            id: "dzungaria",
            label: "Джунгарское\nханство",
            labelClass: "map-territory-label map-territory-label-khanate",
            defaultFill: "#dc2626",
            defaultFillOpacity: 0.56,
            defaultStrokeOpacity: 0.92,
            defaultLabelX: 938,
            defaultLabelY: 356,
            defaultPoints: DZUNGARIA_1728
          },
          {
            id: "bukhara",
            label: "Бухара",
            labelClass: "map-territory-label map-territory-label-khanate",
            defaultFill: "#9333ea",
            defaultFillOpacity: 0.46,
            defaultStrokeOpacity: 0.88,
            defaultLabelX: 518,
            defaultLabelY: 576,
            defaultPoints: BUKHARA_BASE
          },
          {
            id: "khiva",
            label: "Хива",
            labelClass: "map-territory-label map-territory-label-khanate",
            defaultFill: "#0d9488",
            defaultFillOpacity: 0.48,
            defaultStrokeOpacity: 0.88,
            defaultLabelX: 336,
            defaultLabelY: 506,
            defaultPoints: KHIVA_BASE
          },
          {
            id: "junior_zhuz",
            label: "Младший жуз",
            labelClass: "map-territory-label map-territory-label-zhuz",
            defaultFill: "#0891b2",
            defaultFillOpacity: 0.54,
            defaultStrokeOpacity: 0.94,
            defaultLabelX: 300,
            defaultLabelY: 274,
            defaultPoints: JUNIOR_ZHUZ_BASE
          },
          {
            id: "middle_zhuz",
            label: "Средний жуз",
            labelClass: "map-territory-label map-territory-label-zhuz",
            defaultFill: "#d99b1c",
            defaultFillOpacity: 0.54,
            defaultStrokeOpacity: 0.94,
            defaultLabelX: 646,
            defaultLabelY: 242,
            defaultPoints: MIDDLE_ZHUZ_BASE
          },
          {
            id: "senior_zhuz",
            label: "Старший жуз",
            labelClass: "map-territory-label map-territory-label-zhuz",
            defaultFill: "#ea6d24",
            defaultFillOpacity: 0.58,
            defaultStrokeOpacity: 0.94,
            defaultLabelX: 642,
            defaultLabelY: 422,
            defaultPoints: SENIOR_ZHUZ_RESTORED
          }
        ],
        keyframes: [
          {
            year: 1723,
            badge: "Начало эпохи",
            heading: "«Актабан шубырынды»",
            text: "Весной 1723 года джунгарское войско внезапно вторглось в казахские кочевья. Начались «Годы великого бедствия» (Актабан шубырынды, Алкаколь сулама): племена вынужденно отступили к Сырдарье, Самарканду и Бухаре. Кризис показал необходимость объединения всех трёх жузов.",
            spanNote: "Великое бедствие",
            camera: { x: 245, y: 120, w: 880, h: 513 },
            territories: {
              russia: { points: RUSSIA_BASE, fill: "#2563eb", fillOpacity: 0.42, strokeOpacity: 0.84, opacity: 1, labelX: 540, labelY: 54 },
              qing: { points: QING_1723_1728, fill: "#5b21b6", fillOpacity: 0.48, strokeOpacity: 0.86, opacity: 1, labelX: 1126, labelY: 360 },
              dzungaria: { points: DZUNGARIA_1723, fill: "#dc2626", fillOpacity: 0.68, strokeOpacity: 0.95, opacity: 1, labelX: 888, labelY: 372 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0891b2", fillOpacity: 0.52, strokeOpacity: 0.92, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.48, strokeOpacity: 0.9, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_1723, fill: "#ea6d24", fillOpacity: 0.36, strokeOpacity: 0.88, opacity: 1, labelX: 572, labelY: 424 }
            },
            markers: [
              { id: "invasion_1723", type: "battle", name: "Вторжение 1723 г.", x: 734, y: 428, dateLabel: "Весна 1723 г.", note: "Начало «Актабан шубырынды»: внезапный удар войск Цеван-Рабтана по Семиречью и Южному Казахстану.", isActive: true },
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "1723–1724 гг.", note: "В 1724 году джунгары захватили Туркестан — прежнюю столицу Казахского ханства.", isActive: false },
              { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, dateLabel: "1723–1724 гг.", note: "Один из ключевых городов Присырдарьи, оказавшихся под ударом джунгарского наступления.", isActive: false },
              { id: "samarkand", type: "city", name: "Самарканд", x: 531, y: 550, dateLabel: "1723 г.", note: "Крупный центр на юге, куда бежали рода Старшего и Среднего жузов.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Столица Бухарского ханства, принявшая часть казахских беженцев.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Центр Хивинского ханства на юго-западе региона.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "осн. 1718 г.", note: "Русская военная крепость и торговый пункт на Иртыше.", isActive: false }
            ],
            quiz: {
              question: "В каком году начались «Годы великого бедствия» (Актабан шубырынды)?",
              options: ["1718", "1723", "1728", "1731"],
              correctIndex: 1,
              explanation: "Весной 1723 года джунгары начали крупное вторжение в казахские земли, положив начало «Актабан шубырынды»."
            }
          },
          {
            year: 1728,
            badge: "Поворотный момент",
            heading: "Булантинское сражение",
            text: "После Ордабасынского курултая объединённое ополчение трёх жузов нанесло первое крупное поражение джунгарам у реки Буланты в местности Карасиыр. Это место позже прозвали «Калмаккырылган» — «место гибели калмыков». Победа открыла путь к освобождению Семиречья.",
            spanNote: "Первая победа",
            camera: { x: 185, y: 65, w: 920, h: 537 },
            territories: {
              russia: { points: RUSSIA_BASE, fill: "#2563eb", fillOpacity: 0.44, strokeOpacity: 0.85, opacity: 1, labelX: 540, labelY: 54 },
              qing: { points: QING_1723_1728, fill: "#5b21b6", fillOpacity: 0.5, strokeOpacity: 0.88, opacity: 1, labelX: 1126, labelY: 360 },
              dzungaria: { points: DZUNGARIA_1728, fill: "#dc2626", fillOpacity: 0.56, strokeOpacity: 0.92, opacity: 1, labelX: 938, labelY: 356 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0891b2", fillOpacity: 0.54, strokeOpacity: 0.94, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.6, strokeOpacity: 0.96, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_RESTORED, fill: "#ea6d24", fillOpacity: 0.58, strokeOpacity: 0.94, opacity: 1, labelX: 642, labelY: 422 }
            },
            markers: [
              { id: "bulanty", type: "battle", name: "Буланты (1728)", x: 512, y: 299, dateLabel: "1727–1728 гг.", note: "Первая крупная победа казахского ополчения над джунгарами в местности Карасиыр (Калмаккырылган).", isActive: true },
              { id: "anrakai", type: "battle", name: "Анракай", x: 715, y: 423, dateLabel: "1729–1730 гг.", note: "Решающая битва объединённого войска юго-восточнее озера Балхаш.", isActive: false },
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "XVIII в.", note: "Духовный центр казахских жузов на Сырдарье.", isActive: false },
              { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, dateLabel: "XVIII в.", note: "Крупный торговый центр Присырдарьи.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Центр Бухарского ханства.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Центр Хивинского ханства.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "осн. 1718 г.", note: "Торговая крепость на реке Иртыш.", isActive: false }
            ],
            quiz: {
              question: "Как позже прозвали местность Карасиыр, где в 1728 году разгромили джунгар?",
              options: ["Анракай", "Калмаккырылган", "Ордабасы", "Алкаколь сулама"],
              correctIndex: 1,
              explanation: "После Булантинской победы местность Карасиыр получила название «Калмаккырылган» — «место гибели калмыков»."
            }
          },
          {
            year: 1755,
            badge: "Смена баланса сил",
            heading: "Падение Джунгарского ханства",
            text: "В 1755–1758 годах ослабленное междоусобицами Джунгарское ханство было разгромлено войсками Цинской империи. Угроза с востока исчезла, но теперь у границ Казахского ханства оказалась могущественная Цинская империя. Абылай выстроил тонкую дипломатию между Россией и Цин.",
            spanNote: "Гибель Джунгарии",
            camera: { x: 260, y: 80, w: 920, h: 537 },
            territories: {
              russia: { points: RUSSIA_BASE, fill: "#2563eb", fillOpacity: 0.46, strokeOpacity: 0.86, opacity: 1, labelX: 540, labelY: 54 },
              qing: { points: QING_1755, fill: "#6d28d9", fillOpacity: 0.56, strokeOpacity: 0.92, opacity: 1, labelX: 1085, labelY: 365 },
              dzungaria: { points: DZUNGARIA_1755, fill: "#b91c1c", fillOpacity: 0.45, strokeOpacity: 0.85, opacity: 0.82, labelX: 912, labelY: 342 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0891b2", fillOpacity: 0.54, strokeOpacity: 0.94, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.58, strokeOpacity: 0.95, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_RESTORED, fill: "#ea6d24", fillOpacity: 0.58, strokeOpacity: 0.94, opacity: 1, labelX: 642, labelY: 422 }
            },
            markers: [
              { id: "qing_campaign", type: "battle", name: "Поход Цин (1755–1758)", x: 932, y: 342, dateLabel: "1755–1758 гг.", note: "Военные походы Цинской империи, приведшие к окончательной гибели Джунгарского ханства.", isActive: true },
              { id: "orenburg", type: "city", name: "Оренбург", x: 256, y: 169, dateLabel: "осн. 1743 г.", note: "Ключевой центр российской политики и торговли с Младшим и Средним жузами.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "1755 г.", note: "Опорный пункт на Иртышской линии.", isActive: false },
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "XVIII в.", note: "Важный политический и духовный центр степи.", isActive: false },
              { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, dateLabel: "XVIII в.", note: "Южный торгово-ремесленный центр.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Центр Бухарского эмирата.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Центр Хивинского ханства.", isActive: false }
            ],
            quiz: {
              question: "Какое государство разгромило Джунгарское ханство в 1755–1758 годах?",
              options: ["Российская империя", "Цинская империя", "Бухарское ханство", "Кокандское ханство"],
              correctIndex: 1,
              explanation: "Воспользовавшись внутренней смутой джунгар, Цинская империя в 1755–1758 годах полностью уничтожила Джунгарское ханство."
            }
          },
          {
            year: 1781,
            badge: "Конец эпохи",
            heading: "Смерть Абылай-хана",
            text: "Выдающийся государственный деятель и полководец Абылай-хан сумел сохранить целостность ханства, лавируя между Российской и Цинской империями. После его кончины он был похоронен в Туркестане, в мавзолее Ходжи Ахмеда Ясави. Ханскую власть в Среднем жузе унаследовал его старший сын Уали.",
            spanNote: "Смерть Абылая",
            camera: { x: 170, y: 70, w: 960, h: 560 },
            territories: {
              russia: { points: RUSSIA_BASE, fill: "#1d4ed8", fillOpacity: 0.5, strokeOpacity: 0.9, opacity: 1, labelX: 540, labelY: 54 },
              qing: { points: QING_1781, fill: "#5b21b6", fillOpacity: 0.58, strokeOpacity: 0.92, opacity: 1, labelX: 985, labelY: 365 },
              dzungaria: { points: DZUNGARIA_1781, fill: "#dc2626", fillOpacity: 0, strokeOpacity: 0, opacity: 0, labelX: 912, labelY: 342 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0891b2", fillOpacity: 0.54, strokeOpacity: 0.94, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.58, strokeOpacity: 0.95, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_RESTORED, fill: "#ea6d24", fillOpacity: 0.58, strokeOpacity: 0.94, opacity: 1, labelX: 642, labelY: 422 }
            },
            markers: [
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "1781 г.", note: "Абылай-хан похоронен в Туркестане, в мавзолее Ходжи Ахмеда Ясави.", isActive: true },
              { id: "orenburg", type: "city", name: "Оренбург", x: 256, y: 169, dateLabel: "осн. 1743 г.", note: "Пограничная крепость Российской империи у Младшего жуза.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "XVIII в.", note: "Торговый город на северо-восточной границе Среднего жуза.", isActive: false },
              { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, dateLabel: "XVIII в.", note: "Важный южный город Присырдарьи.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Центр Бухарского эмирата.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Центр Хивинского ханства.", isActive: false }
            ],
            quiz: {
              question: "В каком городе и мавзолее был похоронен Абылай-хан после смерти в 1781 году?",
              options: ["В Таразе, мавзолей Айша-биби", "В Туркестане, мавзолей Ходжи Ахмеда Ясави", "В Оренбурге", "В Улытау, мавзолей Джучи-хана"],
              correctIndex: 1,
              explanation: "Абылай-хан скончался в 1781 году и был похоронен в Туркестане, в мавзолее Ходжи Ахмеда Ясави; ханом Среднего жуза стал его сын Уали."
            }
          }
        ]
      },
      {
        id: "uprisings-19",
        title: "Восстания XIX века",
        periodLabel: "1836–1847 гг.",
        subtitle: "1836–1847 гг.",
        tag: "Скоро",
        available: false,
        defaultKeyframeIndex: 0,
        cameraDefault: { x: 0, y: 0, w: 1200, h: 700 },
        territoriesMeta: [],
        keyframes: []
      },
      {
        id: "ent-quiz-mode",
        title: "Тренировка ЕНТ",
        periodLabel: "Смешанные тесты по датам",
        subtitle: "Смешанные тесты по датам",
        tag: "Шаг 5",
        available: false,
        defaultKeyframeIndex: 0,
        cameraDefault: { x: 0, y: 0, w: 1200, h: 700 },
        territoriesMeta: [],
        keyframes: []
      }
    ]
  };
})();
