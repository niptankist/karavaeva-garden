(function () {
  "use strict";

  var KEY = "kg-data-v1";
  var MONTHS = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  var WEEK = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];

  var DEFAULTS = {
    version: 1,
    crops: [
      { id: "tomato", name: "Томат", latin: "Solanum lycopersicum", color: "#a33b2b",
        sow: "март — рассада, в мае в грунт", water: "под корень, утром, раз в 2–3 дня",
        tip: "Пасынкуйте раз в неделю — куст отдаёт силы плодам, а не лишним побегам." },
      { id: "cucumber", name: "Огурец", latin: "Cucumis sativus", color: "#5c7f3a",
        sow: "апрель — рассада, май-июнь в грунт", water: "ежедневно в жару, тёплой водой",
        tip: "Снимайте плоды каждые два дня: переросший огурец тормозит завязь у соседних." },
      { id: "zucchini", name: "Кабачок", latin: "Cucurbita pepo", color: "#d8a023",
        sow: "май, сразу в грунт", water: "раз в неделю, обильно под куст",
        tip: "Один куст — уже много. Два-три дадут больше, чем успеете съесть." },
      { id: "dill", name: "Укроп", latin: "Anethum graveolens", color: "#6f9c4c",
        sow: "апрель — июль, с интервалом в 2 недели", water: "по мере просыхания, раз в 2–3 дня",
        tip: "Сейте небольшими порциями — тогда зелень будет всё лето, а не одна волна." },
      { id: "onion", name: "Зелёный лук", latin: "Allium fistulosum", color: "#4b8f5c",
        sow: "апрель — в грунт, зима — на подоконнике", water: "умеренно, раз в 2 дня",
        tip: "Перо отрастает после срезки, если не выдёргивать луковицу целиком." },
      { id: "micro", name: "Микрозелень", latin: "горох, редис, кресс-салат", color: "#8cb369",
        sow: "круглый год, лоток на подоконнике", water: "опрыскивать утром и вечером",
        tip: "Свет на южное окно, всходы — через 3–5 дней. Через две недели нужен новый лоток." }
    ],
    posts: [
      { id: "p1", date: "2026-12-03", title: "Ревизия семян: нашла половину", tags: ["семена"],
        text: "Разложила пакетики по культурам и переписала сроки годности на карточки. Просрочились огурцы прошлогодней покупки — оставила на всхожесть под плёнкой, выкидывать жалко. Томатов набралось на три сорта больше, чем нужно, значит: два ряда по четыре, остальное соседям." },
      { id: "p2", date: "2026-11-27", title: "Шланги смотала, лопаты заточила", tags: ["инвентарь"],
        text: "Шланги смотала в бухту на балкон — от мороза вода в них рвёт стенки. Лопаты и тяпку заточила, черенки прошла наждачкой. Секатор разобрала, смазала, замотала в тряпку до февраля. Пять минут в ноябре — и в мае не надо покупать новые." },
      { id: "p3", date: "2026-11-15", title: "Последний полив в теплице и план севооборота", tags: ["теплица"],
        text: "Дала последний полив тёплой водой и приоткрыла двери на проветривание до морозов. Заодно нарисовала на листке, где в этом году были томаты, а где огурцы: весной поменяю их местами, чтобы не кормить одни и те же вредители. Листок — на гвоздь в сарае, там точно не потеряется." },
      { id: "p4", date: "2026-11-08", title: "Проверила, что не повело грунт", tags: ["семена"],
        text: "Покупной грунт стоял в сарае с лета. Раскрыла мешок — затхлости нет, но промёрз прилично. Пока рассада не нужна, а в конце февраля прогрею и промочу руками. Записала себе: в следующем году брать в третьей декаде января, чтобы не стоял лишние месяцы." },
      { id: "p5", date: "2026-10-30", title: "Первый опыт микрозелени на подоконнике", tags: ["окно"],
        text: "Лоток с ватными дисками, горох и редис — десять дней и уже зелено. Смотрю за окно на голый участок и жую свою же зелень. Дальше попробую кресс-салат. Главное — не поддаваться и не засадить подоконник целиком." },
      { id: "p6", date: "2026-10-18", title: "Убрала ботву, прикинула урожай", tags: ["теплица"],
        text: "Ботву собрала, сухую сожгла, свежую — в компостную кучу под слой земли. Томаты вышли на 40 литров плюс три ведра огурцов. Не рекорд, но хватило на закрутки и на праздничный салат. В блокноте честно: где было меньше, записать, почему — тень от забора или поздно посеяла." },
      { id: "p7", date: "2026-09-20", title: "Починила лестницу-стремянку", tags: ["инвентарь"],
        text: "Уже второй год собиралась. Одна ступенька расшаталась — подтянула болтовой узел и подклеила. Теперь обрезка яблонь весной не будет похожа на акробатику. Советую сама себе: сломанный инвентарь чинить до морозов, зимой руки не тянутся." },
      { id: "p8", date: "2026-08-28", title: "Собрала свои семена огурцов", tags: ["семена"],
        text: "Взяла пару самых удачных плодов с первой ветки, дала им перезреть и высушила семена на бумаге. Оставляю на будущий год. Немного горчицы на грядки — как сидерат, потом перекопаю, и к весне земля покажется мягче." }
    ],
    plan: []
  };

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  var mem = null;
  var storageOk = false;
  try {
    window.localStorage.setItem("__kg_probe__", "1");
    window.localStorage.removeItem("__kg_probe__");
    storageOk = true;
  } catch (e) { storageOk = false; }

  function read() {
    if (mem) return mem;
    if (storageOk) {
      try {
        var raw = window.localStorage.getItem(KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.crops) && Array.isArray(parsed.posts)) { mem = parsed; return mem; }
        }
      } catch (e) {}
    }
    return null;
  }

  function save(data) {
    mem = data;
    if (storageOk) {
      try { window.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
    }
  }

  function drop() {
    mem = null;
    if (storageOk) {
      try { window.localStorage.removeItem(KEY); } catch (e) {}
    }
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function parseDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return isNaN(d.getTime()) ? null : d;
  }

  function dayLabel(iso) {
    var d = parseDate(iso);
    if (!d) return { big: "—", small: "" };
    return {
      big: d.getUTCDate() + " " + MONTHS[d.getUTCMonth()],
      small: WEEK[d.getUTCDay()]
    };
  }

  function renderBeds(crops) {
    var box = document.querySelector(".beds");
    if (!box) return;
    box.innerHTML = crops.map(function (c) {
      return '<div class="bed">' +
        '<div class="swatch" style="background:' + esc(c.color || "#7aa651") + '"></div>' +
        '<h3>' + esc(c.name) + '</h3>' +
        '<p class="lat">' + esc(c.latin) + '</p>' +
        '<div class="rows">' +
          '<div><span class="k">Посев</span><span class="v">' + esc(c.sow) + '</span></div>' +
          '<div><span class="k">Полив</span><span class="v">' + esc(c.water) + '</span></div>' +
        '</div>' +
        (c.tip ? '<p class="tip">' + esc(c.tip) + '</p>' : '') +
      '</div>';
    }).join("");
  }

  function renderPosts(posts) {
    var box = document.getElementById("feed-list");
    if (!box) return;
    var sorted = posts.slice().sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
    box.innerHTML = sorted.map(function (p) {
      var d = dayLabel(p.date);
      var tags = (p.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join("");
      return '<article class="post" data-tags="' + esc((p.tags || []).join(" ")) + '">' +
        '<time datetime="' + esc(p.date) + '"><b>' + d.big + '</b>' + d.small + '</time>' +
        '<div><h3>' + esc(p.title) + '</h3><p>' + esc(p.text) + '</p>' +
        (tags ? '<div class="tags">' + tags + '</div>' : "") +
        '</div></article>';
    }).join("");
  }

  function renderCounts(data) {
    var a = document.getElementById("cnt-posts");
    var b = document.getElementById("cnt-crops");
    if (a) a.textContent = String(data.posts.length);
    if (b) b.textContent = String(data.crops.length);
  }

  function apply() {
    var data = read();
    if (!data) return false;
    renderBeds(data.crops);
    renderPosts(data.posts);
    renderCounts(data);
    return true;
  }

  window.AppData = {
    KEY: KEY,
    defaults: function () { return clone(DEFAULTS); },
    get: read,
    save: save,
    reset: drop,
    apply: apply,
    esc: esc,
    planItems: function () {
      var d = read();
      return d && Array.isArray(d.plan) && d.plan.length ? d.plan : null;
    },
    exportJSON: function () {
      var d = read() || clone(DEFAULTS);
      return JSON.stringify(d, null, 2);
    },
    importJSON: function (text) {
      var parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.crops) || !Array.isArray(parsed.posts)) {
        throw new Error("Файл не похож на данные сайта: нет списков crops и posts.");
      }
      parsed.version = 1;
      if (!Array.isArray(parsed.plan)) parsed.plan = [];
      save(parsed);
      return parsed;
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", apply);
  } else {
    apply();
  }
})();
