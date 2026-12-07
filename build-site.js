const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "site");
const OUT = path.join(__dirname, "dist");
const SITE = "https://niptankist.github.io/karavaeva-garden";

const PART_RE = /<!--#include file="([^"]+)"-->/g;

function read(rel) {
  return fs.readFileSync(path.join(SRC, rel), "utf8");
}

function inlinePartials(text) {
  let guard = 0;
  let result = text;
  while (PART_RE.test(result) && guard++ < 10) {
    PART_RE.lastIndex = 0;
    result = result.replace(PART_RE, (_, rel) => read(rel).trimEnd());
    PART_RE.lastIndex = 0;
  }
  return result;
}

const pages = [
  {
    file: "index.html",
    title: "Karavaeva — Garden: личный дневник шести соток",
    desc: "Тред огородника: записи дневника, шесть культур, интерактивный 3D-план участка 6 соток, счётчик полива и зимний чек-лист.",
    act: "HOME",
    h1: "Karavaeva — Garden",
    lead: "Личный тред про шесть соток: что посеял, что прополол, что забыл и что теперь рассказываю сам себе.",
    parts: ["hero"]
  },
  {
    file: "thread.html",
    title: "Тред — Karavaeva — Garden",
    desc: "Записи огородного дневника от августа до декабря 2026 года с фильтром по темам.",
    act: "THREAD",
    h1: "Тред",
    lead: "Свежие сверху. Фильтр по теме — чтобы найти между делом нужную запись.",
    parts: ["feed"]
  },
  {
    file: "beds.html",
    title: "Грядки и культуры — Karavaeva — Garden",
    desc: "Шесть культур: томат, огурец, кабачок, укроп, зелёный лук и микрозелень — сроки посева, полив и советы.",
    act: "BEDS",
    h1: "Грядки",
    lead: "Шесть культур, которые у меня прижились. Сроки — примерно, для средней полосы; в вашем регионе сдвиг может быть на неделю-две.",
    parts: ["beds"]
  },
  {
    file: "plan.html",
    title: "3D-план участка 6 соток — Karavaeva — Garden",
    desc: "Изометрический план участка 30 × 20 м: дом, теплица, грядки, сад и сарай с описанием каждого объекта.",
    act: "PLAN",
    h1: "План участка",
    lead: "Шесть соток — ориентировочно 30 × 20 м. Дом, теплица, грядки, сад и сарай расставлены примерно так, как стоят на самом деле. Кликните по постройке, чтобы увидеть её описание и площадь.",
    parts: ["plan"]
  },
  {
    file: "edit.html",
    title: "Мои данные — Karavaeva — Garden",
    desc: "Добавить и изменить культуры и записи дневника, перенести данные между телефоном и компьютером.",
    act: "EDIT",
    h1: "Мои данные",
    lead: "Добавляйте культуры и записи, правьте тексты и переносите всё между телефоном и компьютером. Всё хранится на этом устройстве.",
    parts: ["edit"]
  },
  {
    file: "care.html",
    title: "Полив и зимний чек-лист — Karavaeva — Garden",
    desc: "Счётчик дней с последнего полива и декабрьский чек-лист из четырёх дел. Всё хранится только в вашем браузере.",
    act: "CARE",
    h1: "Уход",
    lead: "Полив и четыре дела, которые не ждут весны. Отметки хранятся только на этом устройстве.",
    parts: ["water", "winter"]
  }
];

function head(p) {
  return (
    '<div class="phead">\n' +
    '  <p class="crumb"><a href="index.html">Главная</a> → ' + p.h1 + "</p>\n" +
    "  <h1>" + p.h1 + "</h1>\n" +
    "  <p>" + p.lead + "</p>\n" +
    "</div>\n"
  );
}

function buildPage(p) {
  let body = "";
  if (p.file !== "index.html") body += head(p);
  for (const part of p.parts) body += read("assets/part-" + part + ".html").trimEnd() + "\n";

  let layout = inlinePartials(read("assets/layout.html"));
  for (const a of ["HOME", "THREAD", "BEDS", "PLAN", "CARE", "EDIT"]) {
    layout = layout.split("{{ACT_" + a + "}}").join(a === p.act ? ' aria-current="page"' : "");
  }
  layout = layout.split("{{CONTENT}}").join(body);
  layout = layout.split("{{TITLE}}").join(p.title);
  layout = layout.split("{{DESC}}").join(p.desc);
  layout = layout.split("{{CANON}}").join(SITE + "/" + (p.file === "index.html" ? "" : p.file));
  layout = layout.split("{{ROOT}}").join("");
  return layout;
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "css"), { recursive: true });
fs.mkdirSync(path.join(OUT, "js"), { recursive: true });

for (const p of pages) {
  fs.writeFileSync(path.join(OUT, p.file), buildPage(p), "utf8");
}

fs.copyFileSync(path.join(SRC, "css", "style.css"), path.join(OUT, "css", "style.css"));
fs.copyFileSync(path.join(SRC, "js", "site.js"), path.join(OUT, "js", "site.js"));
fs.copyFileSync(path.join(SRC, "js", "appdata.js"), path.join(OUT, "js", "appdata.js"));
fs.copyFileSync(path.join(SRC, "js", "editor.js"), path.join(OUT, "js", "editor.js"));

for (const f of ["_headers", "_redirects", "robots.txt", "sitemap.xml"]) {
  const src = path.join(SRC, f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, f));
}

const answer = buildPage({
  file: "404.html",
  title: "Страница не найдена — Karavaeva — Garden",
  desc: "Такой страницы нет. Вернитесь на главную.",
  act: "NONE",
  h1: "404",
  lead: "",
  parts: ["notfound"]
});
fs.writeFileSync(path.join(OUT, "404.html"), answer, "utf8");

function inlineScripts(html) {
  return html.replace(/<script src="([^"]+)"><\/script>/g, function (m, src) {
    try {
      return "<script>\n" + fs.readFileSync(path.join(OUT, src.replace(/^\.\//, "")), "utf8") + "\n</script>";
    } catch (e) { return m; }
  });
}

for (const f of fs.readdirSync(OUT).filter(function (n) { return n.endsWith(".html"); })) {
  const p = path.join(OUT, f);
  fs.writeFileSync(p, inlineScripts(fs.readFileSync(p, "utf8")), "utf8");
}

console.log("built " + (pages.length + 1) + " pages into " + OUT);




