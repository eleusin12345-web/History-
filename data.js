// Полная база данных эпохи Казахское ханство в XVIII веке (1723–1781)
// Строго в формате ЕНТ, без ES-модулей и fetch
// У каждого государства одинаковое число вершин во всех кадрах для плавного морфинга

(function () {
  "use strict";

  // Российская империя (16 вершин)
  var RUSSIA_1723_1731 = [
    [-200, -200], [1400, -200], [1400, 120], [1160, 134],
    [1050, 160], [950, 192], [870, 212], [815, 198],
    [756, 146], [640, 96], [520, 102], [415, 132],
    [315, 162], [205, 176], [118, 216], [-200, 344]
  ];

  var RUSSIA_1740 = [
    [-200, -200], [1400, -200], [1400, 120], [1160, 134],
    [1050, 162], [952, 194], [872, 216], [816, 202],
    [756, 150], [640, 104], [520, 110], [415, 138],
    [315, 166], [205, 180], [118, 220], [-200, 344]
  ];

  var RUSSIA_1755_1781 = [
    [-200, -200], [1400, -200], [1400, 120], [1160, 136],
    [1050, 166], [952, 198], [872, 220], [818, 208],
    [756, 158], [640, 116], [520, 122], [415, 146],
    [315, 170], [205, 184], [118, 224], [-200, 344]
  ];

  // Цинская империя (12 вершин)
  var QING_1723_1740 = [
    [1025, 205], [1400, 120], [1400, 760], [1010, 760],
    [990, 620], [980, 550], [995, 500], [1025, 465],
    [1055, 405], [1072, 335], [1068, 265], [1048, 232]
  ];

  var QING_1755 = [
    [902, 204], [1400, 120], [1400, 760], [1010, 760],
    [955, 600], [905, 530], [875, 495], [842, 460],
    [872, 405], [886, 342], [888, 276], [898, 232]
  ];

  var QING_1771_1781 = [
    [870, 212], [1400, 120], [1400, 760], [1010, 760],
    [940, 590], [875, 525], [825, 495], [772, 456],
    [808, 412], [816, 358], [812, 332], [884, 282]
  ];

  // Джунгарское ханство (14 вершин)
  var DZUNGARIA_1723 = [
    [842, 210], [945, 192], [1025, 205], [1068, 265],
    [1072, 335], [1055, 405], [1025, 465], [940, 512],
    [835, 506], [728, 490], [615, 470], [632, 412],
    [716, 358], [822, 285]
  ];

  var DZUNGARIA_1726 = [
    [852, 211], [948, 192], [1025, 205], [1068, 265],
    [1072, 335], [1055, 405], [1025, 465], [944, 511],
    [842, 505], [750, 486], [662, 468], [678, 412],
    [748, 352], [842, 286]
  ];

  var DZUNGARIA_1728 = [
    [868, 212], [950, 192], [1025, 205], [1068, 265],
    [1072, 335], [1055, 405], [1025, 465], [948, 510],
    [855, 504], [790, 480], [748, 456], [782, 410],
    [798, 344], [872, 288]
  ];

  var DZUNGARIA_1730 = [
    [872, 212], [950, 192], [1025, 205], [1068, 265],
    [1072, 335], [1055, 405], [1025, 465], [952, 506],
    [866, 498], [812, 472], [776, 448], [810, 406],
    [814, 338], [884, 286]
  ];

  var DZUNGARIA_1731 = [
    [872, 212], [950, 192], [1025, 205], [1068, 265],
    [1072, 335], [1055, 405], [1025, 465], [950, 508],
    [862, 502], [806, 476], [770, 450], [808, 408],
    [812, 340], [884, 286]
  ];

  var DZUNGARIA_1740 = [
    [860, 212], [948, 192], [1025, 205], [1068, 265],
    [1072, 335], [1055, 405], [1025, 465], [946, 510],
    [848, 504], [776, 478], [730, 454], [768, 408],
    [784, 346], [866, 288]
  ];

  var DZUNGARIA_1755 = [
    [886, 268], [906, 264], [924, 284], [932, 314],
    [930, 348], [920, 378], [904, 398], [886, 404],
    [868, 398], [858, 376], [854, 346], [856, 314],
    [864, 288], [874, 274]
  ];

  var DZUNGARIA_GONE = [
    [905, 318], [918, 316], [928, 324], [932, 336],
    [930, 348], [924, 358], [914, 364], [904, 364],
    [894, 358], [888, 348], [888, 336], [892, 326],
    [896, 320], [900, 319]
  ];

  // Бухара и Хива (по 12 вершин)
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

  // Младший жуз (18 вершин)
  var JUNIOR_ZHUZ_BASE = [
    [118, 216], [166, 184], [214, 174], [268, 168],
    [325, 158], [375, 142], [415, 132], [438, 164],
    [432, 235], [442, 308], [468, 362], [480, 395],
    [446, 422], [398, 402], [348, 332], [308, 426],
    [212, 468], [108, 312]
  ];

  // Средний жуз (16 вершин)
  var MIDDLE_ZHUZ_BASE = [
    [415, 132], [470, 118], [520, 102], [585, 88],
    [645, 98], [705, 122], [756, 146], [815, 198],
    [870, 212], [884, 282], [812, 338], [735, 358],
    [668, 374], [582, 380], [480, 395], [442, 308]
  ];

  // Старший жуз (14 вершин)
  var SENIOR_ZHUZ_1723 = [
    [480, 395], [518, 386], [576, 380], [638, 374],
    [700, 360], [716, 358], [680, 398], [632, 412],
    [615, 470], [588, 496], [546, 480], [510, 456],
    [478, 434], [456, 424]
  ];

  var SENIOR_ZHUZ_1726 = [
    [480, 395], [518, 386], [578, 380], [642, 374],
    [702, 360], [748, 352], [718, 398], [678, 412],
    [662, 468], [608, 492], [552, 482], [510, 456],
    [478, 434], [456, 424]
  ];

  var SENIOR_ZHUZ_1728 = [
    [480, 395], [520, 386], [580, 380], [646, 374],
    [706, 360], [790, 344], [796, 376], [782, 412],
    [748, 456], [684, 476], [620, 492], [558, 484],
    [510, 458], [456, 424]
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
        defaultKeyframeIndex: 0,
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
            defaultPoints: RUSSIA_1723_1731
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
            defaultPoints: QING_1723_1740
          },
          {
            id: "dzungaria",
            label: "Джунгарское\nханство",
            labelClass: "map-territory-label map-territory-label-khanate",
            defaultFill: "#dc2626",
            defaultFillOpacity: 0.58,
            defaultStrokeOpacity: 0.92,
            defaultLabelX: 938,
            defaultLabelY: 356,
            defaultPoints: DZUNGARIA_1723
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
            text: "Весной 1723 года джунгарское войско хунтайджи Цеван-Рабтана внезапно вторглось в казахские кочевья, воспользовавшись миром с Цинской империей и раздробленностью жузов. После смерти хана Тауке (1715/1718) единого командования не было, и отдельные султаны (Болат, Абулхаир, Самеке) не сумели дать общий отпор. Начались «Годы великого бедствия» — «Актабан шубырынды, Алкаколь сулама»: население отступило к Сырдарье, Самарканду, Бухаре и Хиве, а в 1724 году пали Туркестан и Ташкент. Трагедия нашла отражение в знаменитой песне «Елим-ай» Кожаберген жырау.",
            spanNote: "Бедствие",
            camera: { x: 220, y: 120, w: 960, h: 560 },
            territories: {
              russia: { points: RUSSIA_1723_1731, fill: "#2563eb", fillOpacity: 0.42, strokeOpacity: 0.84, opacity: 1, labelX: 540, labelY: 54 },
              qing: { points: QING_1723_1740, fill: "#5b21b6", fillOpacity: 0.48, strokeOpacity: 0.86, opacity: 1, labelX: 1126, labelY: 360 },
              dzungaria: { points: DZUNGARIA_1723, fill: "#dc2626", fillOpacity: 0.68, strokeOpacity: 0.95, opacity: 1, labelX: 888, labelY: 372 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0891b2", fillOpacity: 0.5, strokeOpacity: 0.92, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.46, strokeOpacity: 0.9, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_1723, fill: "#ea6d24", fillOpacity: 0.34, strokeOpacity: 0.86, opacity: 1, labelX: 564, labelY: 422 }
            },
            markers: [
              { id: "invasion_1723", type: "battle", name: "Вторжение 1723 г.", x: 734, y: 428, dateLabel: "Весна 1723 г.", note: "Начало «Актабан шубырынды»: внезапное наступление джунгарских отрядов Цеван-Рабтана в Семиречье и Южный Казахстан.", isActive: true },
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "1723–1724 гг.", note: "Прежняя столица Казахского ханства; в 1724 году была захвачена джунгарским войском.", isActive: false },
              { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, dateLabel: "1723–1724 гг.", note: "Крупный торгово-ремесленный центр Присырдарьи, занятый джунгарами.", isActive: false },
              { id: "samarkand", type: "city", name: "Самарканд", x: 531, y: 550, dateLabel: "1723 г.", note: "Направление откочёвки части родов Старшего и Среднего жузов в годы бедствия.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Столица Бухарского ханства, принявшая часть казахских беженцев.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Центр Хивинского ханства на юго-западе региона.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "осн. 1718 г.", note: "Русская военная крепость на Иртыше.", isActive: false }
            ],
            quiz: {
              question: "Какое событие 1723 года в народной памяти получило название «Актабан шубырынды, Алкаколь сулама»?",
              options: [
                "Разгром джунгар у реки Буланты",
                "Начало массового вторжения джунгар в казахские земли",
                "Гибель Джунгарского ханства под ударами Цин",
                "Присоединение Младшего жуза к России"
              ],
              correctIndex: 1,
              explanation: "Весной 1723 года внезапное вторжение войск Цеван-Рабтана вызвало тяжелейшее отступление казахов к Сырдарье, Самарканду и Бухаре — «Годы великого бедствия»."
            }
          },
          {
            year: 1726,
            badge: "Объединение сил",
            heading: "Ордабасынский курултай",
            text: "В 1726 году представители всех трёх жузов собрались на всеказахский курултай у горы Ордабасы (на реке Бадам в Южном Казахстане). Главную роль в преодолении распрей сыграли три великих бия: Толе би (Старший жуз), Казыбек би (Средний жуз) и Айтеке би (Младший жуз). Было решено действовать единым фронтом, а главнокомандующим (сардарбеком) общеказахского ополчения избрали хана Младшего жуза Абулхаира. Курултай стал поворотным шагом от отступления к организованной обороне.",
            spanNote: "Ордабасы",
            camera: { x: 285, y: 265, w: 660, h: 385 },
            territories: {
              russia: { points: RUSSIA_1723_1731, fill: "#2563eb", fillOpacity: 0.42, strokeOpacity: 0.84, opacity: 1, labelX: 540, labelY: 54 },
              qing: { points: QING_1723_1740, fill: "#5b21b6", fillOpacity: 0.48, strokeOpacity: 0.86, opacity: 1, labelX: 1126, labelY: 360 },
              dzungaria: { points: DZUNGARIA_1726, fill: "#dc2626", fillOpacity: 0.62, strokeOpacity: 0.94, opacity: 1, labelX: 904, labelY: 368 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0891b2", fillOpacity: 0.56, strokeOpacity: 0.95, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.54, strokeOpacity: 0.94, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_1726, fill: "#ea6d24", fillOpacity: 0.52, strokeOpacity: 0.94, opacity: 1, labelX: 604, labelY: 422 }
            },
            markers: [
              { id: "ordabasy", type: "battle", name: "Ордабасы (1726)", x: 592, y: 472, dateLabel: "1726 г.", note: "Курултай трёх жузов на реке Бадам. Толе би, Казыбек би и Айтеке би добились единства; главнокомандующим избран Абулхаир.", isActive: true },
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "XVIII в.", note: "Политический и духовный центр казахских жузов на Сырдарье.", isActive: false },
              { id: "samarkand", type: "city", name: "Самарканд", x: 531, y: 550, dateLabel: "XVIII в.", note: "Южный город, откуда возвращалась часть казахских родов к борьбе.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Центр Бухарского ханства.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Центр Хивинского ханства.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "осн. 1718 г.", note: "Крепость на Иртышской линии.", isActive: false }
            ],
            quiz: {
              question: "Кто был избран главнокомандующим объединённого казахского ополчения на Ордабасынском курултае в 1726 году?",
              options: [
                "Хан Абулхаир",
                "Хан Тауке",
                "Султан Абылай",
                "Хан Абулмамбет"
              ],
              correctIndex: 0,
              explanation: "По решению биев трёх жузов — Толе би, Казыбек би и Айтеке би — в 1726 году в Ордабасы верховным командующим единым ополчением избрали хана Младшего жуза Абулхаира."
            }
          },
          {
            year: 1728,
            badge: "Поворотный момент",
            heading: "Булантинское сражение",
            text: "Первая крупная победа объединённого казахского ополчения над джунгарами произошла у реки Буланты в местности Карасиыр (район предгорий Улытау). Казахскими отрядами, помимо Абулхаира, прославились батыры Канжыгалы Богенбай, Каракерей Кабанбай, Тайлак, Саурык и Шанышкылы Бердикожа. Место сражения в народе прозвали «Калмаккырылган» — «место гибели калмыков». Победа вернула веру в собственные силы и открыла путь к освобождению Семиречья.",
            spanNote: "Буланты",
            camera: { x: 195, y: 105, w: 720, h: 420 },
            territories: {
              russia: { points: RUSSIA_1723_1731, fill: "#2563eb", fillOpacity: 0.44, strokeOpacity: 0.85, opacity: 1, labelX: 540, labelY: 54 },
              qing: { points: QING_1723_1740, fill: "#5b21b6", fillOpacity: 0.5, strokeOpacity: 0.88, opacity: 1, labelX: 1126, labelY: 360 },
              dzungaria: { points: DZUNGARIA_1728, fill: "#dc2626", fillOpacity: 0.56, strokeOpacity: 0.92, opacity: 1, labelX: 932, labelY: 356 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0891b2", fillOpacity: 0.56, strokeOpacity: 0.94, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.62, strokeOpacity: 0.96, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_1728, fill: "#ea6d24", fillOpacity: 0.56, strokeOpacity: 0.94, opacity: 1, labelX: 632, labelY: 422 }
            },
            markers: [
              { id: "bulanty", type: "battle", name: "Буланты (1728)", x: 512, y: 299, dateLabel: "1727–1728 гг.", note: "Первая крупная победа над джунгарами у реки Буланты в местности Карасиыр (Калмаккырылган).", isActive: true },
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "XVIII в.", note: "Важный духовный и политический центр степи.", isActive: false },
              { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, dateLabel: "XVIII в.", note: "Крупный торговый город Присырдарьи.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Центр Бухарского ханства.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Центр Хивинского ханства.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "осн. 1718 г.", note: "Торговая крепость на Иртыше.", isActive: false }
            ],
            quiz: {
              question: "Как в народе назвали местность Карасиыр у реки Буланты после разгрома джунгарского войска?",
              options: [
                "Анракай",
                "Алкаколь сулама",
                "Калмаккырылган",
                "Ордабасы"
              ],
              correctIndex: 2,
              explanation: "Поле первой крупной победы над джунгарами (в разных учебниках ЕНТ событие датируют 1727 или 1728 годом) прозвали «Калмаккырылган» — «место гибели калмыков»."
            }
          },
          {
            year: 1730,
            badge: "Решающая битва",
            heading: "Анракайское сражение (1729–1730)",
            text: "Решающая битва казахско-джунгарской войны развернулась к юго-востоку от озера Балхаш, в урочище Анракай («место плача и стенаний» врага). Объединённое ополчение трёх жузов под командованием Абулхаира при участии батыров Богенбая, Кабанбая, Наурызбая и Райымбека разгромило основные силы джунгар и оттеснило их на восток. Однако вскоре после смерти старшего хана Болата возникли споры о ханском престоле: Абулхаир и Самеке увели свои войска, и единство жузов ослабло.",
            spanNote: "1729–1730",
            camera: { x: 410, y: 230, w: 680, h: 397 },
            territories: {
              russia: { points: RUSSIA_1723_1731, fill: "#2563eb", fillOpacity: 0.44, strokeOpacity: 0.85, opacity: 1, labelX: 540, labelY: 54 },
              qing: { points: QING_1723_1740, fill: "#5b21b6", fillOpacity: 0.5, strokeOpacity: 0.88, opacity: 1, labelX: 1126, labelY: 360 },
              dzungaria: { points: DZUNGARIA_1730, fill: "#dc2626", fillOpacity: 0.52, strokeOpacity: 0.9, opacity: 1, labelX: 942, labelY: 356 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0891b2", fillOpacity: 0.54, strokeOpacity: 0.94, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.58, strokeOpacity: 0.95, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_RESTORED, fill: "#ea6d24", fillOpacity: 0.64, strokeOpacity: 0.96, opacity: 1, labelX: 648, labelY: 422 }
            },
            markers: [
              { id: "anrakai", type: "battle", name: "Анракай (1729–1730)", x: 715, y: 423, dateLabel: "1729–1730 гг.", note: "Решающая победа ополчения трёх жузов к юго-востоку от озера Балхаш, открывшая освобождение Семиречья.", isActive: true },
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "XVIII в.", note: "Центр притяжения сил освобождаемой Присырдарьи.", isActive: false },
              { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, dateLabel: "XVIII в.", note: "Южный город на подступах к Старшему жузу.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Центр Бухарского ханства.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Центр Хивинского ханства.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "осн. 1718 г.", note: "Торговая крепость на Иртыше.", isActive: false }
            ],
            quiz: {
              question: "Где произошло решающее Анракайское сражение объединённого казахского войска против джунгар?",
              options: [
                "У реки Иртыш, возле Семипалатинска",
                "В урочище Анракай к юго-востоку от озера Балхаш",
                "На берегу реки Урал (Жайык) у Оренбурга",
                "В предгорьях Улытау у реки Буланты"
              ],
              correctIndex: 1,
              explanation: "Анракайская битва произошла к юго-востоку от озера Балхаш, причём в учебниках ЕНТ её обычно датируют либо 1729 годом, либо зимой 1729–1730 годов (иногда весной 1730 г.)."
            }
          },
          {
            year: 1731,
            badge: "Внешний выбор",
            heading: "Присяга Младшего жуза России",
            text: "Стремясь обезопасить кочевья от джунгар, волжских калмыков и башкир, а также укрепить собственную власть, хан Абулхаир в 1730 году отправил посольство (Сейткул Койдагулов, Кутлымбет Коштаев) в Петербург. 19 февраля 1731 года императрица Анна Иоанновна подписала жалованную грамоту о принятии Младшего жуза в российское подданство. Для принятия присяги в степь прибыл переводчик Коллегии иностранных дел А. И. Тевкелев. 10 октября 1731 года в местности Майтобе Абулхаир и 29 старшин (среди них батыры Бокенбай и Есет) подписали акт присяги — началось присоединение Казахстана к России.",
            spanNote: "Младший жуз",
            camera: { x: -10, y: 48, w: 760, h: 443 },
            territories: {
              russia: { points: RUSSIA_1723_1731, fill: "#2563eb", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 540, labelY: 54 },
              qing: { points: QING_1723_1740, fill: "#5b21b6", fillOpacity: 0.5, strokeOpacity: 0.88, opacity: 1, labelX: 1126, labelY: 360 },
              dzungaria: { points: DZUNGARIA_1731, fill: "#dc2626", fillOpacity: 0.54, strokeOpacity: 0.9, opacity: 1, labelX: 942, labelY: 356 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0284c7", fillOpacity: 0.62, strokeOpacity: 0.96, opacity: 1, labelX: 300, labelY: 288 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.52, strokeOpacity: 0.94, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_RESTORED, fill: "#ea6d24", fillOpacity: 0.56, strokeOpacity: 0.94, opacity: 1, labelX: 642, labelY: 422 }
            },
            markers: [
              { id: "maitobe", type: "battle", name: "Майтобе (10 окт. 1731)", x: 342, y: 248, dateLabel: "10 окт. 1731 г.", note: "Ставка Абулхаир-хана: подписание присяги с участием посольства А. И. Тевкелева (29 старшин, батыры Бокенбай и Есет).", isActive: true },
              { id: "yaik", type: "city", name: "Яицкий городок", x: 205, y: 178, dateLabel: "1731 г.", note: "Пограничный казачий центр на реке Яик (Урал), через который шло российское посольство.", isActive: false },
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "XVIII в.", note: "Духовный центр казахских жузов.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Юго-западный сосед Младшего жуза.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Центр Бухарского ханства.", isActive: false }
            ],
            quiz: {
              question: "Кто возглавил российское посольство, направленное в 1731 году для принятия присяги у хана Абулхаира?",
              options: [
                "И. К. Кирилов",
                "В. Н. Татищев",
                "А. И. Тевкелев",
                "Г. М. Игельстром"
              ],
              correctIndex: 2,
              explanation: "После подписания Анной Иоанновной грамоты 19 февраля 1731 года для принятия присяги (подписана 10 октября 1731 года) к Абулхаиру направили переводчика Коллегии иностранных дел А. И. Тевкелева."
            }
          },
          {
            year: 1740,
            badge: "Средний жуз",
            heading: "Присяга в Оренбурге",
            text: "В 1739–1742 годах джунгарский хунтайджи Галдан-Цэрен возобновил походы против Среднего жуза. Чтобы получить защиту и сохранить торговлю на приграничных линиях, в августе 1740 года хан Абулмамбет и влиятельный султан Абылай вместе примерно со 120 султанами и родоначальниками прибыли в Оренбург. Перед начальником Оренбургской комиссии В. А. Урусовым часть Среднего жуза присягнула Российской империи. При этом подданство носило во многом формальный характер, и уже в 1741 году Абылай попал в джунгарский плен, из которого освободился в 1743 году.",
            spanNote: "Оренбург",
            camera: { x: 15, y: 10, w: 780, h: 455 },
            territories: {
              russia: { points: RUSSIA_1740, fill: "#2563eb", fillOpacity: 0.5, strokeOpacity: 0.9, opacity: 1, labelX: 540, labelY: 56 },
              qing: { points: QING_1723_1740, fill: "#5b21b6", fillOpacity: 0.5, strokeOpacity: 0.88, opacity: 1, labelX: 1126, labelY: 360 },
              dzungaria: { points: DZUNGARIA_1740, fill: "#dc2626", fillOpacity: 0.58, strokeOpacity: 0.92, opacity: 1, labelX: 926, labelY: 356 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0284c7", fillOpacity: 0.6, strokeOpacity: 0.96, opacity: 1, labelX: 300, labelY: 282 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#ca8a04", fillOpacity: 0.6, strokeOpacity: 0.96, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_RESTORED, fill: "#ea6d24", fillOpacity: 0.54, strokeOpacity: 0.94, opacity: 1, labelX: 642, labelY: 422 }
            },
            markers: [
              { id: "orsk_orenburg", type: "battle", name: "Оренбург (Орск)", x: 282, y: 165, dateLabel: "Август 1740 г.", note: "Абулмамбет и султан Абылай принесли присягу России (в 1740 г. крепость Оренбург стояла на месте нынешнего Орска).", isActive: true },
              { id: "maitobe", type: "city", name: "Майтобе", x: 342, y: 248, dateLabel: "1731 г.", note: "Место первой присяги хана Абулхаира.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "1740 г.", note: "Крепость на Иртышской линии, подвергшаяся угрозе набегов Галдан-Цэрена.", isActive: false },
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "XVIII в.", note: "Духовный центр казахских жузов.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Центр Бухарского ханства.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Центр Хивинского ханства.", isActive: false }
            ],
            quiz: {
              question: "В каком городе в августе 1740 года хан Абулмамбет и султан Абылай принесли присягу о принятии российского подданства частью Среднего жуза?",
              options: [
                "В Омске",
                "В Туркестане",
                "В Семипалатинске",
                "В Оренбурге"
              ],
              correctIndex: 3,
              explanation: "В августе 1740 года Абулмамбет и Абылай дали присягу в Оренбурге (до переноса крепости в 1743 году она располагалась на месте нынешнего Орска)."
            }
          },
          {
            year: 1755,
            badge: "Смена баланса сил",
            heading: "Гибель Джунгарии (1755–1758)",
            text: "После смерти Галдан-Цэрена (1745) в Джунгарии вспыхнули ожесточённые междоусобицы, чем воспользовалась Цинская империя (император Цяньлун). В 1755–1758 годах цинские войска разгромили и полностью уничтожили Джунгарское ханство. Султан Абылай поддержал антицинского вождя Амурсану и добивался возврата восточных кочевий, не допустив разорения степи. Джунгарская угроза исчезла навсегда, но теперь Казахстан оказался прямо на границе с могущественной Цинской империей.",
            spanNote: "1755–1758",
            camera: { x: 505, y: 130, w: 820, h: 478 },
            territories: {
              russia: { points: RUSSIA_1755_1781, fill: "#1d4ed8", fillOpacity: 0.5, strokeOpacity: 0.88, opacity: 1, labelX: 540, labelY: 56 },
              qing: { points: QING_1755, fill: "#6d28d9", fillOpacity: 0.58, strokeOpacity: 0.94, opacity: 1, labelX: 1038, labelY: 365 },
              dzungaria: { points: DZUNGARIA_1755, fill: "#991b1b", fillOpacity: 0.24, strokeOpacity: 0.45, opacity: 0.36, labelX: 892, labelY: 334 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0284c7", fillOpacity: 0.58, strokeOpacity: 0.94, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.58, strokeOpacity: 0.95, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_RESTORED, fill: "#ea6d24", fillOpacity: 0.58, strokeOpacity: 0.94, opacity: 1, labelX: 642, labelY: 422 }
            },
            markers: [
              { id: "qing_campaign", type: "battle", name: "Падение Джунгарии", x: 904, y: 336, dateLabel: "1755–1758 гг.", note: "Войска Цинской империи ликвидируют Джунгарское ханство и выходят к границам Среднего и Старшего жузов.", isActive: true },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "1755 г.", note: "Укреплённый пункт на Иртышской пограничной линии.", isActive: false },
              { id: "petropavlovsk", type: "city", name: "Петропавловск", x: 585, y: 114, dateLabel: "осн. 1752 г.", note: "Крепость Св. Петра на Ново-Ишимской линии.", isActive: false },
              { id: "orenburg", type: "city", name: "Оренбург", x: 256, y: 169, dateLabel: "с 1743 г.", note: "Административный и торговый центр на реке Урал.", isActive: false },
              { id: "turkestan", type: "city", name: "Туркестан", x: 561, y: 436, dateLabel: "XVIII в.", note: "Политический центр степи.", isActive: false },
              { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, dateLabel: "XVIII в.", note: "Торговый центр Присырдарьи.", isActive: false }
            ],
            quiz: {
              question: "Чем завершились военные походы Цинской империи против Джунгарии в 1755–1758 годах?",
              options: [
                "Заключением мира между Джунгарией и Казахским ханством",
                "Полной гибелью Джунгарского ханства и выходом границ Цин к Казахстану",
                "Передачей всей Джунгарии под власть Младшего жуза",
                "Присоединением Бухары и Хивы к Цинской империи"
              ],
              correctIndex: 1,
              explanation: "В 1755–1758 годах Цинская империя уничтожила ослабленное междоусобицами Джунгарское ханство, превратившись в непосредственного восточного соседа казахов."
            }
          },
          {
            year: 1771,
            badge: "Расцвет дипломатии",
            heading: "Абылай — хан трёх жузов",
            text: "После смерти хана Абулмамбета (1771) султаны, бии и старшины собрались в Туркестане и по традиции подняли Абылая на белой кошме, провозгласив его ханом всех трёх жузов. Опираясь на советника Бухар жырау и батыров, Абылай укрепил центральную власть, запретил барымту (угон скота) и поощрял торговлю и земледелие. Он мастерски маневрировал между Россией и Цинской империей: принимая титулы от обеих держав, хан фактически сохранял независимость. Лишь в 1778 году Россия признала его ханом, но только по Среднему жузу, и Абылай отказался ехать на присягу.",
            spanNote: "Хан 3 жузов",
            camera: { x: 205, y: 95, w: 900, h: 525 },
            territories: {
              russia: { points: RUSSIA_1755_1781, fill: "#1d4ed8", fillOpacity: 0.5, strokeOpacity: 0.9, opacity: 1, labelX: 540, labelY: 56 },
              qing: { points: QING_1771_1781, fill: "#5b21b6", fillOpacity: 0.58, strokeOpacity: 0.94, opacity: 1, labelX: 985, labelY: 365 },
              dzungaria: { points: DZUNGARIA_GONE, fill: "#dc2626", fillOpacity: 0, strokeOpacity: 0, opacity: 0, labelX: 912, labelY: 342 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0891b2", fillOpacity: 0.56, strokeOpacity: 0.95, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#eab308", fillOpacity: 0.66, strokeOpacity: 0.98, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_RESTORED, fill: "#ea6d24", fillOpacity: 0.62, strokeOpacity: 0.96, opacity: 1, labelX: 642, labelY: 422 }
            },
            markers: [
              { id: "turkestan", type: "battle", name: "Туркестан (1771)", x: 561, y: 436, dateLabel: "1771 г.", note: "Здесь Абылая провозгласили ханом всех трёх жузов, подняв на белой кошме.", isActive: true },
              { id: "burabay", type: "city", name: "Бурабай (ставка)", x: 618, y: 178, dateLabel: "XVIII в.", note: "Знаменитая ханская ставка (Кокшетау) Абылай-хана в Среднем жузе.", isActive: false },
              { id: "petropavlovsk", type: "city", name: "Петропавловск", x: 585, y: 114, dateLabel: "1752 г.", note: "Торговая крепость на севере Среднего жуза.", isActive: false },
              { id: "orenburg", type: "city", name: "Оренбург", x: 256, y: 169, dateLabel: "XVIII в.", note: "Главная российская пограничная резиденция.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "XVIII в.", note: "Крупный торговый пункт на Иртыше.", isActive: false },
              { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, dateLabel: "XVIII в.", note: "Южный город в орбите политики Абылая.", isActive: false }
            ],
            quiz: {
              question: "Каким титулом Российская империя официально признала Абылая в 1778 году после его избрания в Туркестане?",
              options: [
                "Ханом всех трёх жузов",
                "Султаном Старшего жуза",
                "Ханом только Среднего жуза",
                "Генерал-губернатором Сибири"
              ],
              correctIndex: 2,
              explanation: "Хотя в 1771 году в Туркестане Абылая провозгласили ханом всех трёх жузов, в 1778 году Россия официально утвердила его лишь ханом Среднего жуза (однако он вёл независимую политику между Россией и Цин)."
            }
          },
          {
            year: 1781,
            badge: "Конец эпохи",
            heading: "Смерть Абылай-хана",
            text: "Выдающийся государственный деятель и полководец Абылай-хан скончался в 1781 году (в некоторых школьных учебниках встречается дата 1780 год) на реке Арысь при возвращении из Ташкента. Его с почестями похоронили в Туркестане, в мавзолее Ходжи Ахмеда Ясави — усыпальнице казахских правителей. После кончины Абылая ханскую власть в Среднем жузе унаследовал его старший сын Уали (Вали-хан). Вместе с уходом Абылая завершилась эпоха независимого баланса между двумя империями.",
            spanNote: "Смерть Абылая",
            camera: { x: 262, y: 245, w: 680, h: 397 },
            territories: {
              russia: { points: RUSSIA_1755_1781, fill: "#1d4ed8", fillOpacity: 0.52, strokeOpacity: 0.9, opacity: 1, labelX: 540, labelY: 56 },
              qing: { points: QING_1771_1781, fill: "#5b21b6", fillOpacity: 0.58, strokeOpacity: 0.94, opacity: 1, labelX: 985, labelY: 365 },
              dzungaria: { points: DZUNGARIA_GONE, fill: "#dc2626", fillOpacity: 0, strokeOpacity: 0, opacity: 0, labelX: 912, labelY: 342 },
              bukhara: { points: BUKHARA_BASE, fill: "#9333ea", fillOpacity: 0.46, strokeOpacity: 0.88, opacity: 1, labelX: 518, labelY: 576 },
              khiva: { points: KHIVA_BASE, fill: "#0d9488", fillOpacity: 0.48, strokeOpacity: 0.88, opacity: 1, labelX: 336, labelY: 506 },
              junior_zhuz: { points: JUNIOR_ZHUZ_BASE, fill: "#0891b2", fillOpacity: 0.54, strokeOpacity: 0.94, opacity: 1, labelX: 300, labelY: 274 },
              middle_zhuz: { points: MIDDLE_ZHUZ_BASE, fill: "#d99b1c", fillOpacity: 0.58, strokeOpacity: 0.95, opacity: 1, labelX: 646, labelY: 242 },
              senior_zhuz: { points: SENIOR_ZHUZ_RESTORED, fill: "#ea6d24", fillOpacity: 0.58, strokeOpacity: 0.94, opacity: 1, labelX: 642, labelY: 422 }
            },
            markers: [
              { id: "turkestan", type: "city", name: "Туркестан (1781)", x: 561, y: 436, dateLabel: "1781 г.", note: "Абылай-хан похоронен в мавзолее Ходжи Ахмеда Ясави; ханом Среднего жуза стал его сын Уали.", isActive: true },
              { id: "burabay", type: "city", name: "Бурабай", x: 618, y: 178, dateLabel: "1781 г.", note: "Ставка, где власть в Среднем жузе перешла к Уали.", isActive: false },
              { id: "orenburg", type: "city", name: "Оренбург", x: 256, y: 169, dateLabel: "XVIII в.", note: "Пограничная крепость у Младшего жуза.", isActive: false },
              { id: "semey", type: "city", name: "Семипалатинск", x: 835, y: 210, dateLabel: "XVIII в.", note: "Торговый город на Иртыше.", isActive: false },
              { id: "tashkent", type: "city", name: "Ташкент", x: 582, y: 500, dateLabel: "1781 г.", note: "Возвращаясь из Ташкента, Абылай-хан скончался на реке Арысь.", isActive: false },
              { id: "bukhara_city", type: "city", name: "Бухара", x: 471, y: 547, dateLabel: "XVIII в.", note: "Центр Бухарского эмирата.", isActive: false },
              { id: "khiva_city", type: "city", name: "Хива", x: 378, y: 496, dateLabel: "XVIII в.", note: "Центр Хивинского ханства.", isActive: false }
            ],
            quiz: {
              question: "К кому перешла ханская власть в Среднем жузе после смерти Абылай-хана?",
              options: [
                "К его старшему сыну Уали",
                "К хану Младшего жуза Нуралы",
                "К его внуку Кенесары Касымову",
                "К хану Жангиру"
              ],
              correctIndex: 0,
              explanation: "После смерти Абылая в 1781 году (в ряде учебников ЕНТ также встречается 1780 год), похороненного в мавзолее Ходжи Ахмеда Ясави в Туркестане, ханом Среднего жуза стал его сын Уали."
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
