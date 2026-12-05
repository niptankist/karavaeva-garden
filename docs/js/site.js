(function () {
  "use strict";

  var store = (function () {
    var ok = false;
    try {
      var k = "__tog_test__";
      window.localStorage.setItem(k, "1");
      window.localStorage.removeItem(k);
      ok = true;
    } catch (e) { ok = false; }
    var mem = {};
    return {
      get: function (key) {
        try { if (ok) return window.localStorage.getItem(key); } catch (e) {}
        return Object.prototype.hasOwnProperty.call(mem, key) ? mem[key] : null;
      },
      set: function (key, value) {
        mem[key] = value;
        try { if (ok) window.localStorage.setItem(key, value); } catch (e) {}
      },
      del: function (key) {
        delete mem[key];
        try { if (ok) window.localStorage.removeItem(key); } catch (e) {}
      }
    };
  })();

  var chips = document.querySelectorAll(".chip[data-filter]");
  var posts = document.querySelectorAll("#feed-list .post");
  var empty = document.getElementById("feed-empty");

  function applyFilter(tag) {
    var shown = 0;
    for (var i = 0; i < posts.length; i++) {
      var tags = (posts[i].getAttribute("data-tags") || "").split(/\s+/);
      var match = tag === "all" || tags.indexOf(tag) !== -1;
      posts[i].hidden = !match;
      if (match) shown++;
    }
    if (empty) empty.hidden = shown !== 0;
  }

  for (var c = 0; c < chips.length; c++) {
    chips[c].addEventListener("click", function () {
      for (var j = 0; j < chips.length; j++) {
        chips[j].setAttribute("aria-pressed", chips[j] === this ? "true" : "false");
      }
      applyFilter(this.getAttribute("data-filter"));
    });
  }

  var form = document.getElementById("water-form");
  var dateInput = document.getElementById("w-date");
  var msg = document.getElementById("w-msg");
  var num = document.getElementById("w-num");
  var cap = document.getElementById("w-cap");
  var since = document.getElementById("w-since");
  var resetBtn = document.getElementById("w-reset");
  var KEY = "tog-water-date";

  if (form) initWater();
  function initWater() {

  function todayUTC() {
    var d = new Date();
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function parseISO(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var t = Date.UTC(y, mo - 1, d);
    var check = new Date(t);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null;
    return t;
  }

  function formatDate(iso) {
    var t = parseISO(iso);
    if (t === null) return "";
    var d = new Date(t);
    return String(d.getUTCDate()).padStart(2, "0") + "." + String(d.getUTCMonth() + 1).padStart(2, "0") + "." + d.getUTCFullYear();
  }

  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  function setMsg(text, ok) {
    msg.textContent = text;
    msg.className = ok ? "msg ok" : "msg";
  }

  function render() {
    var saved = store.get(KEY);
    var t = parseISO(saved);
    if (!saved) {
      num.textContent = "—";
      cap.textContent = "день ещё не отмечен";
      since.textContent = "Дата последнего полива появится здесь.";
      dateInput.value = "";
      return;
    }
    if (t === null) {
      num.textContent = "—";
      cap.textContent = "день ещё не отмечен";
      since.textContent = "Сохранённая дата повреждена — отметьте полив заново.";
      return;
    }
    var diff = Math.round((todayUTC() - t) / 86400000);
    if (diff < 0) {
      num.textContent = "0";
      cap.textContent = "день (дата в будущем)";
      since.textContent = "Отмечено: " + formatDate(saved) + ". Проверьте дату — она позже сегодняшней.";
      return;
    }
    num.textContent = String(diff);
    cap.textContent = diff === 0 ? "день — поливали сегодня" : diff + " " + plural(diff, "день", "дня", "дней") + " назад";
    since.textContent = "Отмечено: " + formatDate(saved);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var value = dateInput.value;
    if (!value) {
      setMsg("Выберите дату полива — без неё не получится.", false);
      dateInput.setAttribute("aria-invalid", "true");
      dateInput.focus();
      return;
    }
    var t = parseISO(value);
    if (t === null) {
      setMsg("Дата выглядит неправильно. Например, 05.12.2026.", false);
      dateInput.setAttribute("aria-invalid", "true");
      dateInput.focus();
      return;
    }
    if (t > todayUTC()) {
      setMsg("Это будущая дата. Отметьте день, когда полив уже был.", false);
      dateInput.setAttribute("aria-invalid", "true");
      dateInput.focus();
      return;
    }
    dateInput.removeAttribute("aria-invalid");
    store.set(KEY, value);
    render();
    setMsg("Отмечено: " + formatDate(value) + ".", true);
  });

  dateInput.addEventListener("input", function () {
    dateInput.removeAttribute("aria-invalid");
    setMsg("", true);
  });

  resetBtn.addEventListener("click", function () {
    store.del(KEY);
    render();
    setMsg("Отметка сброшена.", true);
  });

  render();
  }

  var boxes = document.querySelectorAll("#checklist input[type=checkbox]");
  var checkMsg = document.getElementById("check-msg");
  var CK = "tog-winter-checks";

  function loadChecks() {
    var raw = store.get(CK);
    if (!raw) return {};
    try { var obj = JSON.parse(raw); return obj && typeof obj === "object" ? obj : {}; } catch (e) { return {}; }
  }

  function updateCheckMsg() {
    var done = 0;
    for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) done++;
    if (done === 0) checkMsg.textContent = "";
    else if (done === boxes.length) checkMsg.textContent = "Все четыре дела закрыты. Зимний тред — до весны.";
    else checkMsg.textContent = "Выполнено " + done + " из " + boxes.length + ".";
  }

  var checkedState = loadChecks();
  function initChecks() {
    for (var b = 0; b < boxes.length; b++) {
      boxes[b].checked = !!checkedState[boxes[b].getAttribute("data-id")];
      boxes[b].addEventListener("change", function () {
        var state = {};
        for (var i = 0; i < boxes.length; i++) state[boxes[i].getAttribute("data-id")] = boxes[i].checked;
        store.set(CK, JSON.stringify(state));
        updateCheckMsg();
      });
    }
    updateCheckMsg();
  }
  if (checkMsg) initChecks();

  var yard = document.getElementById("yard");
  if (yard && yard.getContext) setupPlan();

  function setupPlan() {
    var ctx = yard.getContext("2d");
    var stage = yard.parentNode;
    var MAPW = 30, MAPH = 20;

    var palette = {
      lawn: "#bcd3a0", lawnDark: "#a6c088", verge: "#93ab74",
      mulch: "#b79b73", soil: "#8a6547", soilDark: "#6f4f36",
      fence: "#8c6a44", tree: "#4f7a3d", tree2: "#33592c",
      trunk: "#7a5a3e", water: "#7fb6c6"
    };

    var items = [
      { id: "house", name: "Дом", short: "Дом", area: "8 × 6 м · 48 м²", legend: "#a9532f", x: 2, z: 1.5, w: 8, d: 6, h: 3.4,
        desc: "Каменный дом у северной границы. Окна смотрят на юг — на грядки, поэтому в доме тепло, а грядки весь день на солнце." },
      { id: "greenhouse", name: "Теплица", short: "Теплица", area: "4 × 8 м · 32 м²", legend: "#6fa8a0", x: 1.5, z: 10.5, w: 4, d: 7.5, h: 2.6,
        desc: "Поликарбонатная теплица: в ней томаты и огурцы, а осенью — последний полив и проветривание. Гордость огорода." },
      { id: "beds", name: "Грядки", short: "Грядки", area: "6 грядок · 6 × 0,9 м", legend: "#8a6547", x: 8.5, z: 10, w: 7, d: 7.5, h: 0.35,
        desc: "Шесть грядок подряд с тропинками по 60 см. В каждой своя культура: укроп, лук, кабачок и три под севооборот." },
      { id: "bed2", name: "Грядка у стены", short: "Ранняя зелень", area: "6 × 0,7 м · 4,2 м²", legend: "#a97a4d", x: 2.8, z: 8.6, w: 6, d: 0.8, h: 0.35,
        desc: "Пристеночная грядка с южной стороны дома — для ранней зелени, которая просыпается на две недели раньше остальных." },
      { id: "shed", name: "Сарай", short: "Сарай", area: "4 × 3 м · 12 м²", legend: "#8f7a5a", x: 21.5, z: 1.8, w: 4, d: 3, h: 2.5,
        desc: "Сарай с инвентарём, наждачкой и лестницей-стремянкой. Здесь же сухой грунт и семена в коробках, пронумерованных по культуре." },
      { id: "compost", name: "Компост", short: "Компост", area: "2 × 2 м · 4 м²", legend: "#5d4730", x: 26, z: 2, w: 2, d: 2, h: 1,
        desc: "Компостная куча в дальнем углу: ботва, срезанная трава и немного земли между слоями. К весне — свой чернозём." },
      { id: "orchard", name: "Сад", short: "Сад", area: "3 яблони, 2 вишни", legend: "#3f6b3a", x: 20.5, z: 11.5, w: 8, d: 7, h: 0.6,
        desc: "Яблони и вишни на юго-западном углу. Обрезаю весной, а осенью здесь же складываю упавшие яблоки — забирает садовый ёж." },
      { id: "ev", name: "Летний стол", short: "Стол", area: "3 × 2,5 м · 7,5 м²", legend: "#c9a24a", x: 1.5, z: 18.6, w: 3.2, d: 2.2, h: 0.2,
        desc: "Стол под навесом у входа: чай после прополки и место, где сохнут перевёрнутые вёдра и лейки." }
    ];

    var BEDS = [
      { name: "Укроп", shade: "#6f9c4c", rows: 4 },
      { name: "Зелёный лук", shade: "#4b8f5c", rows: 5 },
      { name: "Кабачок", shade: "#7aa94e", rows: 2 },
      { name: "Свободно", shade: "#c9b48c", rows: 3 },
      { name: "Томат", shade: "#a34a34", rows: 3 },
      { name: "Свободно", shade: "#c9b48c", rows: 3 }
    ];

    var TREES = [[22, 13], [25.5, 15], [21, 16.5], [27, 12.5], [24, 17.5]];
    var PATHS = [
      { p: [[0, 9.3], [30, 9.3]], w: 1.1 },
      { p: [[19, 9.3], [19, 20]], w: 1.1 },
      { p: [[0, 17.4], [12, 17.4]], w: 1 }
    ];

    var selected = null;
    var yaw = -0.62, pitchDeg = 42, zoom = 1;
    var view = null;
    var dragging = null;

    var titleEl = document.getElementById("plan-title");
    var areaEl = document.getElementById("plan-area");
    var descEl = document.getElementById("plan-desc");
    var legendEl = document.getElementById("plan-legend");
    var noteEl = document.getElementById("plan-note");

    function iso(x, z, y) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw);
      var px = (x - 15) * cy - (z - 10) * sy;
      var pz = (x - 15) * sy + (z - 10) * cy;
      var pr = pitchDeg * Math.PI / 180;
      return { x: px, y: -(y || 0) * Math.cos(pr) - pz * Math.sin(pr), z: pz };
    }

    function poly(pts, fill, stroke, lw) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 0.08; ctx.stroke(); }
    }

    function rectXY(x0, z0, x1, z1, y) {
      return [iso(x0, z0, y), iso(x1, z0, y), iso(x1, z1, y), iso(x0, z1, y)];
    }

    function computeView() {
      var probeYaw = yaw, probePitch = pitchDeg;
      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      var saved = { y: yaw, p: pitchDeg };
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var pts = [iso(it.x, it.z, 0), iso(it.x + it.w, it.z, 0), iso(it.x + it.w, it.z + it.d, 0), iso(it.x, it.z + it.d, 0),
                   iso(it.x, it.z, it.h + 0.9), iso(it.x + it.w, it.z, it.h + 0.9),
                   iso(it.x + it.w, it.z + it.d, it.h + 0.9), iso(it.x, it.z + it.d, it.h + 0.9)];
        for (var k = 0; k < pts.length; k++) {
          if (pts[k].x < minX) minX = pts[k].x;
          if (pts[k].x > maxX) maxX = pts[k].x;
          if (pts[k].y < minY) minY = pts[k].y;
          if (pts[k].y > maxY) maxY = pts[k].y;
        }
      }
      yaw = saved.y; pitchDeg = saved.p;
      var cw = yard.clientWidth, ch = yard.clientHeight;
      var padX = 34, padTop = 26, padBottom = 46;
      var s = Math.min((cw - padX * 2) / (maxX - minX), (ch - padTop - padBottom) / (maxY - minY));
      view = {
        s: s * zoom,
        cx: cw / 2 - ((minX + maxX) / 2) * s * zoom,
        cy: padTop + ((ch - padTop - padBottom) / 2) - ((minY + maxY) / 2) * s * zoom
      };
    }

    function fit() {
      var cw = stage.clientWidth - 28;
      if (cw <= 0) cw = 820;
      var ch = Math.round(cw * 0.7);
      ch = Math.min(Math.max(ch, 340), 660);
      var dpr = window.devicePixelRatio || 1;
      yard.style.height = ch + "px";
      yard.width = Math.round(cw * dpr);
      yard.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function draw() {
      var cw = yard.clientWidth, ch = yard.clientHeight;
      ctx.clearRect(0, 0, cw, ch);
      computeView();
      var s = view.s;

      ctx.save();
      ctx.translate(view.cx, view.cy);
      ctx.scale(s, s);

      drawGround();
      drawPaths();
      drawGrid();
      drawFence();

      var drawn = items.slice().sort(function (a, b) {
        return iso(a.x + a.w, a.z + a.d, 0).z - iso(b.x + b.w, b.z + b.d, 0).z;
      });
      for (var t = 0; t < TREES.length; t++) {
        var tr = TREES[t];
        drawTree(tr[0], tr[1], 1.3 + (t % 3) * 0.22);
      }
      for (var i = 0; i < drawn.length; i++) drawItem(drawn[i]);

      ctx.restore();

      drawLabels();
      drawScaleBar();
      drawCompass();
    }

    function drawGround() {
      var g = ctx.createLinearGradient(0, iso(0, 0, 0).y, 0, iso(0, 20, 0).y);
      g.addColorStop(0, palette.lawn);
      g.addColorStop(1, palette.lawnDark);
      poly(rectXY(0, 0, MAPW, MAPH, 0), g);

      ctx.save();
      poly(rectXY(0, 0, MAPW, MAPH, 0));
      ctx.clip();
      poly(rectXY(0, 0, MAPW, MAPH, 0.005), "rgba(255,255,255,0.16)");
      var stripes = 14;
      for (var i = 0; i < stripes; i++) {
        var z0 = (MAPH / stripes) * i;
        if (i % 2) continue;
        var pl = rectXY(0, z0, MAPW, z0 + MAPH / stripes, 0.004);
        poly(pl, "rgba(120,150,80,0.14)");
      }
      ctx.restore();
      poly(rectXY(0, 0, MAPW, MAPH, 0), null, "rgba(60,52,38,.45)", 0.12);
    }

    function drawPaths() {
      for (var i = 0; i < PATHS.length; i++) {
        var pa = PATHS[i];
        var a = pa.p[0], b = pa.p[1];
        var horizontal = Math.abs(a[1] - b[1]) < 0.01;
        var hw = pa.w / 2;
        var quad = horizontal
          ? [iso(a[0], a[1] - hw, 0.01), iso(b[0], b[1] - hw, 0.01), iso(b[0], b[1] + hw, 0.01), iso(a[0], a[1] + hw, 0.01)]
          : [iso(a[0] - hw, a[1], 0.01), iso(a[0] + hw, a[1], 0.01), iso(b[0] + hw, b[1], 0.01), iso(b[0] - hw, b[1], 0.01)];
        poly(quad, palette.mulch, "rgba(120,95,60,.5)", 0.05);
        var steps = Math.floor(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]) ) / 0.6);
        for (var d = 1; d < steps; d++) {
          var f = d / steps;
          var px = a[0] + (b[0] - a[0]) * f;
          var pz = a[1] + (b[1] - a[1]) * f;
          var dot = iso(px, pz, 0.012);
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, 0.07, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(150,120,80,.5)";
          ctx.fill();
        }
      }
    }

    function drawGrid() {
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 0.035;
      for (var x = 5; x < MAPW; x += 5) {
        var a = iso(x, 0, 0.002), b = iso(x, MAPH, 0.002);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (var z = 5; z < MAPH; z += 5) {
        var c = iso(0, z, 0.002), d = iso(MAPW, z, 0.002);
        ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
      }
    }

    function drawFence() {
      var corners = [[0, 0], [MAPW, 0], [MAPW, MAPH], [0, MAPH]];
      for (var i = 0; i < 4; i++) {
        var a = corners[i], b = corners[(i + 1) % 4];
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        var posts = Math.round(len / 2);
        for (var j = 0; j < posts; j++) {
          var f = j / posts;
          var px = a[0] + (b[0] - a[0]) * f;
          var pz = a[1] + (b[1] - a[1]) * f;
          var p0 = iso(px, pz, 0), p1 = iso(px, pz, 0.85);
          ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = "rgba(122,90,56,.75)"; ctx.lineWidth = 0.11; ctx.lineCap = "round"; ctx.stroke();
        }
        var r0 = iso(a[0], a[1], 0.7), r1 = iso(b[0], b[1], 0.7);
        ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y);
        ctx.strokeStyle = "rgba(122,90,56,.55)"; ctx.lineWidth = 0.07; ctx.stroke();
      }
    }

    function drawShadow(it, dx, dz, alpha) {
      var pts = rectXY(it.x + dx, it.z + dz, it.x + it.w + dx, it.z + it.d + dz, 0.001);
      poly(pts, "rgba(52,58,34," + alpha + ")");
    }

    function drawBox(x, z, w, d, h, top, right, left, stroke) {
      var b = rectXY(x, z, x + w, z + d, 0);
      var c = rectXY(x, z, x + w, z + d, h);
      poly([b[0], b[1], c[1], c[0]], left);
      poly([b[1], b[2], c[2], c[1]], right);
      poly(c, top, stroke, 0.06);
      ctx.strokeStyle = stroke || "rgba(0,0,0,.25)";
      ctx.lineWidth = 0.06;
      var edges = [[c[0], b[0]], [c[1], b[1]], [c[2], b[2]], [c[3], b[3]]];
      for (var i = 0; i < edges.length; i++) {
        ctx.beginPath(); ctx.moveTo(edges[i][0].x, edges[i][0].y); ctx.lineTo(edges[i][1].x, edges[i][1].y); ctx.stroke();
      }
      return c;
    }

    function drawItem(it) {
      var on = selected === it.id;
      var ring = on ? "#c2410c" : null;

      drawShadow(it, 0.45, 0.55, 0.2);

      if (it.id === "house") drawHouse(it, ring);
      else if (it.id === "greenhouse") drawGreenhouse(it, ring);
      else if (it.id === "beds") drawBeds(it, ring);
      else if (it.id === "bed2") drawBed2(it, ring);
      else if (it.id === "shed") drawShed(it, ring);
      else if (it.id === "compost") drawCompost(it, ring);
      else if (it.id === "orchard") drawOrchardPlot(it, ring);
      else if (it.id === "ev") drawTable(it, ring);
    }

    function drawHouse(it, ring) {
      var wall = drawBox(it.x, it.z, it.w, it.d, it.h, "#e2d6c1", "#c8b9a2", "#ab9b83", "rgba(70,52,36,.55)");

      var n1 = iso(it.x, it.z, 0), n2 = iso(it.x + it.w, it.z, 0);
      var front = it.z + it.d;
      var f1 = iso(it.x, front, it.h), f2 = iso(it.x + it.w, front, it.h);
      var winY = it.h * 0.62;
      var wins = [0.9, 3.0, 5.1];
      for (var i = 0; i < wins.length; i++) {
        var wx = it.x + wins[i];
        var a = iso(wx, front, winY), b = iso(wx, front, winY - 1.1),
            c = iso(wx + 1.3, front, winY - 1.1), d = iso(wx + 1.3, front, winY);
        poly([a, b, c, d], "#8fb6c9", "#5d7f8f", 0.05);
        var m1 = iso(wx + 0.65, front, winY), m2 = iso(wx + 0.65, front, winY - 1.1);
        ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y);
        ctx.strokeStyle = "#5d7f8f"; ctx.lineWidth = 0.035; ctx.stroke();
      }

      var dx = it.x + 6.3;
      var da = iso(dx, front, 0), db = iso(dx, front, 2.1), dc = iso(dx + 1.1, front, 2.1), dd = iso(dx + 1.1, front, 0);
      poly([da, db, dc, dd], "#5a3a24", "#3d2617", 0.05);
      var knob = iso(dx + 0.85, front, 1.05);
      ctx.beginPath(); ctx.arc(knob.x, knob.y, 0.07, 0, Math.PI * 2); ctx.fillStyle = "#e9d6a6"; ctx.fill();

      var eave = 0.45, rh = it.h + 2.3, mid = it.z + it.d / 2;
      var rA = iso(it.x - eave, mid, rh), rB = iso(it.x + it.w + eave, mid, rh);
      var sN1 = iso(it.x - eave, it.z - eave, it.h), sN2 = iso(it.x + it.w + eave, it.z - eave, it.h);
      var sS1 = iso(it.x - eave, front + eave, it.h), sS2 = iso(it.x + it.w + eave, front + eave, it.h);

      var gN = ctx.createLinearGradient(sN1.x, sN1.y, rA.x, rA.y);
      gN.addColorStop(0, "#c4754a");
      gN.addColorStop(1, "#e0925f");
      poly([sN1, rA, rB, sN2], gN, "rgba(80,44,26,.55)", 0.06);
      poly([sS1, rA, rB, sS2], "#8a4b30", "rgba(60,32,18,.6)", 0.06);

      ctx.strokeStyle = "rgba(70,38,22,.45)";
      ctx.lineWidth = 0.035;
      for (var rr = 1; rr < 9; rr++) {
        var fx = it.x + (it.w / 9) * rr;
        var p1 = iso(fx, it.z - eave, it.h), p2 = iso(fx, mid, rh);
        var p3 = iso(fx, front + eave, it.h);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(rA.x, rA.y); ctx.lineTo(rB.x, rB.y);
      ctx.strokeStyle = "#f0b183"; ctx.lineWidth = 0.13; ctx.stroke();
      if (ring) poly([sS1, rA, rB, sS2], null, ring, 0.16);
    }

    function drawGreenhouse(it, ring) {
      var glass = "rgba(196,226,224,.82)";
      var fr = "rgba(92,128,118,.75)";
      var b = rectXY(it.x, it.z, it.x + it.w, it.z + it.d, 0);
      var c = rectXY(it.x, it.z, it.x + it.w, it.z + it.d, it.h);
      poly([b[0], b[1], c[1], c[0]], "rgba(168,204,200,.75)");
      poly([b[1], b[2], c[2], c[1]], "rgba(140,182,178,.82)");
      poly(c, glass, fr, 0.06);

      var ridgeH = it.h + 0.85;
      var mz = it.z + it.d / 2;
      var r0 = iso(it.x, mz, ridgeH), r1 = iso(it.x + it.w, mz, ridgeH);
      var n0 = iso(it.x, it.z, it.h), n1 = iso(it.x + it.w, it.z, it.h);
      var s0 = iso(it.x, it.z + it.d, it.h), s1 = iso(it.x + it.w, it.z + it.d, it.h);
      poly([n0, n1, r1, r0], "rgba(214,238,236,.85)", fr, 0.05);
      poly([s0, s1, r1, r0], "rgba(178,212,208,.9)", fr, 0.05);

      ctx.strokeStyle = fr; ctx.lineWidth = 0.045;
      var n = 6;
      for (var i = 1; i < n; i++) {
        var zz = it.z + (it.d / n) * i;
        var pA = iso(it.x, zz, it.h), pB = iso(it.x + it.w, zz, it.h);
        ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
      }
      var ribs = [it.x + it.w * 0.25, it.x + it.w * 0.5, it.x + it.w * 0.75];
      for (var k = 0; k < ribs.length; k++) {
        var ri = iso(ribs[k], it.z, it.h), ri2 = iso(ribs[k], mz, ridgeH), ri3 = iso(ribs[k], it.z + it.d, it.h);
        ctx.beginPath(); ctx.moveTo(ri.x, ri.y); ctx.lineTo(ri2.x, ri2.y); ctx.lineTo(ri3.x, ri3.y); ctx.stroke();
      }
      var top = iso(it.x + it.w / 2, it.z, ridgeH + 0.02);
      if (ring) {
        poly([n0, n1, r1, r0], null, ring, 0.14);
        poly([s0, s1, r1, r0], null, ring, 0.14);
      }
      void top;
    }

    function plantClump(x, z, height, shade) {
      var base = iso(x, z, height[0]);
      var tipP = iso(x, z, height[1]);
      var mid = iso(x - height[2], z - height[2] * 0.5, (height[0] + height[1]) / 2);
      var mid2 = iso(x + height[2], z - height[2] * 0.5, (height[0] + height[1]) / 2);
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.quadraticCurveTo(mid.x, mid.y, tipP.x, tipP.y);
      ctx.quadraticCurveTo(mid2.x, mid2.y, base.x, base.y);
      ctx.fillStyle = shade;
      ctx.fill();
    }

    function drawBeds(it, ring) {
      var count = BEDS.length;
      var gap = 0.55;
      var bw = (it.d - gap * (count - 1)) / count;
      if (ring) poly(rectXY(it.x - 0.15, it.z - 0.15, it.x + it.w + 0.15, it.z + it.d + 0.15, 0.02), null, ring, 0.14);

      for (var i = 0; i < count; i++) {
        var z0 = it.z + i * (bw + gap);
        var bed = BEDS[i];
        var topPts = rectXY(it.x, z0, it.x + it.w, z0 + bw, it.h);
        var bP = rectXY(it.x, z0, it.x + it.w, z0 + bw, 0);
        poly([bP[1], bP[2], topPts[2], topPts[1]], "#7a5a40");
        poly(topPts, "#8e6a4b", "#664a33", 0.05);

        var rows = Math.max(2, Math.min(4, Math.floor(bw / 0.3)));
        for (var r = 0; r < rows; r++) {
          var rz = z0 + bw * ((r + 0.5) / rows);
          var ridgeA = iso(it.x + 0.2, rz, it.h + 0.01), ridgeB = iso(it.x + it.w - 0.2, rz, it.h + 0.01);
          ctx.beginPath(); ctx.moveTo(ridgeA.x, ridgeA.y); ctx.lineTo(ridgeB.x, ridgeB.y);
          ctx.strokeStyle = "rgba(70,48,30,.35)"; ctx.lineWidth = 0.03; ctx.stroke();
          var per = 9;
          for (var p = 0; p < per; p++) {
            var px = it.x + 0.45 + (it.w - 0.9) * (p / (per - 1));
            var ph = 0.28 + ((i + p + r) % 3) * 0.12;
            plantClump(px, rz, [it.h, it.h + ph, 0.1], bed.shade);
          }
        }
        var bm = iso(it.x + it.w * 0.5, z0 + bw * 0.5, it.h + 0.5);
        void bm;
      }
    }

    function drawBed2(it, ring) {
      if (ring) poly(rectXY(it.x - 0.12, it.z - 0.12, it.x + it.w + 0.12, it.z + it.d + 0.12, 0.02), null, ring, 0.13);
      var topPts = rectXY(it.x, it.z, it.x + it.w, it.z + it.d, it.h);
      var bP = rectXY(it.x, it.z, it.x + it.w, it.z + it.d, 0);
      poly([bP[1], bP[2], topPts[2], topPts[1]], "#7a5a40");
      poly(topPts, "#8a6547", "#664a33", 0.05);
      for (var p = 0; p < 18; p++) {
        var px = it.x + 0.3 + (it.w - 0.6) * (p / 17);
        plantClump(px, it.z + it.d / 2, [it.h, it.h + 0.22 + (p % 3) * 0.06, 0.08], "#7fae5a");
      }
    }

    function drawShed(it, ring) {
      drawBox(it.x, it.z, it.w, it.d, it.h, "#b39468", "#8d6f4c", "#a08259", "rgba(60,44,28,.55)");
      var eave = 0.3, rh = it.h + 0.95, mid = it.z + it.d / 2;
      var rA = iso(it.x - eave, mid, rh), rB = iso(it.x + it.w + eave, mid, rh);
      var sN1 = iso(it.x - eave, it.z - eave, it.h), sN2 = iso(it.x + it.w + eave, it.z - eave, it.h);
      var sS1 = iso(it.x - eave, it.z + it.d + eave, it.h), sS2 = iso(it.x + it.w + eave, it.z + it.d + eave, it.h);
      poly([sN1, rA, rB, sN2], "#8f7350", "rgba(60,44,28,.5)", 0.05);
      poly([sS1, rA, rB, sS2], "#6d5739", "rgba(50,36,22,.55)", 0.05);
      ctx.strokeStyle = "rgba(50,36,22,.35)"; ctx.lineWidth = 0.03;
      for (var i = 1; i < 7; i++) {
        var fx = it.x + (it.w / 7) * i;
        var p1 = iso(fx, it.z - eave, it.h), p2 = iso(fx, mid, rh), p3 = iso(fx, it.z + it.d + eave, it.h);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.stroke();
      }
      var dA = iso(it.x + 1.4, it.z + it.d, 0), dB = iso(it.x + 1.4, it.z + it.d, 1.9),
          dC = iso(it.x + 2.6, it.z + it.d, 1.9), dD = iso(it.x + 2.6, it.z + it.d, 0);
      poly([dA, dB, dC, dD], "#5f4630", "#3f2d1c", 0.05);
      if (ring) poly([sS1, rA, rB, sS2], null, ring, 0.13);
    }

    function drawCompost(it, ring) {
      drawBox(it.x, it.z, it.w, it.d, it.h, "#6b5038", "#4f3a26", "#5c452e", "rgba(40,28,16,.6)");
      var c = rectXY(it.x, it.z, it.x + it.w, it.z + it.d, it.h);
      var cent = iso(it.x + it.w / 2, it.z + it.d / 2, it.h + 0.01);
      var shade = iso(it.x + it.w / 2 - 0.5, it.z + it.d / 2, it.h + 0.02);
      ctx.beginPath(); ctx.arc(cent.x, cent.y, 0.55, 0, Math.PI * 2); ctx.fillStyle = "#7d5f42"; ctx.fill();
      ctx.beginPath(); ctx.arc(shade.x, shade.y, 0.26, 0, Math.PI * 2); ctx.fillStyle = "#8f7050"; ctx.fill();
      void c;
      if (ring) poly(c, null, ring, 0.13);
    }

    function drawOrchardPlot(it, ring) {
      if (ring) poly(rectXY(it.x, it.z, it.x + it.w, it.z + it.d, 0.02), null, ring, 0.13);
      var cent = iso(it.x + it.w / 2, it.z + it.d / 2, 0.6);
      void cent;
    }

    function drawTable(it, ring) {
      drawBox(it.x, it.z, it.w, it.d, it.h, "#c9a24a", "#a8842f", "#b79638", "rgba(80,60,20,.45)");
      var cx = it.x + it.w / 2, cz = it.z + it.d / 2;
      var p0 = iso(cx - 0.8, cz - 0.4, 0), p1 = iso(cx - 0.8, cz - 0.4, 2.2);
      var q0 = iso(cx + 0.8, cz - 0.4, 0), q1 = iso(cx + 0.8, cz - 0.4, 2.2);
      ctx.strokeStyle = "#8d6a44"; ctx.lineWidth = 0.1;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
      var a1 = iso(cx - 1.1, cz - 0.9, 2.2), a2 = iso(cx + 1.1, cz - 0.9, 2.2),
          a3 = iso(cx + 1.1, cz + 0.9, 2.2), a4 = iso(cx - 1.1, cz + 0.9, 2.2);
      poly([a1, a2, a3, a4], "#c46a4a", "rgba(90,40,20,.5)", 0.06);
      if (ring) poly([a1, a2, a3, a4], null, ring, 0.13);
    }

    function drawTree(x, z, r) {
      var b = iso(x + 0.35, z + 0.4, 0);
      ctx.beginPath(); ctx.ellipse(b.x, b.y, r * 0.8, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(52,58,34,.2)"; ctx.fill();

      var base = iso(x, z, 0), top = iso(x, z, 1.3);
      ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y);
      ctx.strokeStyle = palette.trunk; ctx.lineWidth = 0.16; ctx.lineCap = "round"; ctx.stroke();

      var c = iso(x, z, 1.5 + r);
      ctx.beginPath(); ctx.arc(c.x, c.y, r * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = palette.tree; ctx.fill();
      ctx.beginPath(); ctx.arc(c.x - r * 0.26, c.y - r * 0.2, r * 0.58, 0, Math.PI * 2);
      ctx.fillStyle = "#5d8c47"; ctx.fill();
      ctx.beginPath(); ctx.arc(c.x + r * 0.3, c.y + r * 0.16, r * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = palette.tree2; ctx.fill();
      ctx.beginPath(); ctx.arc(c.x + r * 0.05, c.y + r * 0.35, 0.09, 0, Math.PI * 2);
      ctx.fillStyle = "#d8613c"; ctx.fill();
      ctx.beginPath(); ctx.arc(c.x - r * 0.35, c.y + r * 0.3, 0.08, 0, Math.PI * 2);
      ctx.fillStyle = "#d8613c"; ctx.fill();
    }

    var s = { measureForSub: false };
    function labelLines(it) {
      if (it.id === "beds") return s.measureForSub ? ["Грядки", BEDS.map(function (b) { return b.name; }).join(" · ")] : ["Грядки"];
      return [it.short];
    }

    function labelPos(x, z, y) {
      var cw = yard.clientWidth, ch = yard.clientHeight;
      var p = iso(x, z, y);
      return { x: view.cx + p.x * view.s, y: view.cy + p.y * view.s };
    }

    function drawLabels() {
      s.measureForSub = yard.clientWidth > 560;
      ctx.save();
      var placed = [];
      var order = items.slice().sort(function (a, b) {
        return iso(a.x + a.w, a.z + a.d, 0).z - iso(b.x + b.w, b.z + b.d, 0).z;
      });
      for (var li = 0; li < order.length; li++) {
        var it = order[li];
        var p = labelPos(it.x + it.w / 2, it.z + it.d / 2, it.h + (it.id === "orchard" ? 4.2 : it.id === "house" ? 3.4 : it.id === "greenhouse" ? 2.9 : it.id === "shed" ? 2.9 : it.id === "ev" ? 2.6 : 0.6));
        var on = selected === it.id;
        var lines = labelLines(it);
        var fs = Math.max(12, Math.min(16, s * 0.85));
        var subFs = Math.max(9.5, Math.min(12, s * 0.6));
        ctx.font = "600 " + fs.toFixed(1) + "px 'Trebuchet MS', 'Segoe UI', sans-serif";
        var tw = 0;
        for (var lc = 0; lc < lines.length; lc++) {
          ctx.font = (lc === 0 ? "600 " + fs.toFixed(1) : "400 " + subFs.toFixed(1)) + "px 'Trebuchet MS', 'Segoe UI', sans-serif";
          tw = Math.max(tw, ctx.measureText(lines[lc]).width);
        }
        var padX = 8, padY = 5;
        var h = padY * 2 + fs + (lines.length > 1 ? subFs + 2 : 0);
        var x = Math.min(Math.max(p.x - tw / 2 - padX, 4), yard.clientWidth - tw - padX * 2 - 4);
        var y = p.y - h - 6;
        var guard = 0;
        while (guard++ < 26) {
          var clash = false;
          for (var g = 0; g < placed.length; g++) {
            var q = placed[g];
            if (x < q.x + q.w + 3 && x + tw + padX * 2 + 3 > q.x && y < q.y + q.h + 3 && y + h + 3 > q.y) { clash = true; break; }
          }
          if (!clash) break;
          y -= h + 7;
          if (y < 2) { y = p.y - h - 6; x += tw + padX * 2 + 6; if (x > yard.clientWidth - tw - padX * 2 - 4) x = 4; }
        }
        placed.push({ x: x, y: y, w: tw + padX * 2, h: h });
        ctx.beginPath();
        var rr = 7;
        ctx.moveTo(x + rr, y);
        ctx.lineTo(x + tw + padX * 2 - rr, y);
        ctx.quadraticCurveTo(x + tw + padX * 2, y, x + tw + padX * 2, y + rr);
        ctx.lineTo(x + tw + padX * 2, y + h - rr);
        ctx.quadraticCurveTo(x + tw + padX * 2, y + h, x + tw + padX * 2 - rr, y + h);
        ctx.lineTo(x + rr, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
        ctx.lineTo(x, y + rr);
        ctx.quadraticCurveTo(x, y, x + rr, y);
        ctx.closePath();
        ctx.fillStyle = on ? "#c2410c" : "rgba(36,44,32,.86)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.25)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        var ty = y + padY + fs * 0.72;
        for (var lf = 0; lf < lines.length; lf++) {
          if (lf > 0) { ctx.font = "400 " + subFs.toFixed(1) + "px 'Trebuchet MS', 'Segoe UI', sans-serif"; ctx.fillStyle = "rgba(255,255,255,.82)"; }
          ctx.fillText(lines[lf], x + padX + tw / 2, ty);
          ty += lf === 0 ? (subFs + 2) : 0;
        }
        ctx.beginPath();
        ctx.moveTo(p.x, y + h);
        ctx.lineTo(p.x, y + h + 6);
        ctx.strokeStyle = on ? "#c2410c" : "rgba(36,44,32,.6)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }

    function drawScaleBar() {
      var pxPerM = view.s;
      var pxFor5 = pxPerM * 5;
      if (pxFor5 > 300) pxFor5 = 300;
      if (pxFor5 < 34) pxFor5 = 120;
      var realM = pxFor5 / pxPerM;
      var x0 = 16, y0 = yard.clientHeight - 20;
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.strokeStyle = "rgba(60,50,34,.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.rect(x0 - 8, y0 - 22, pxFor5 + 16, 32);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x0 + pxFor5, y0);
      ctx.strokeStyle = "#2e2721"; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x0, y0 - 5); ctx.lineTo(x0, y0 + 3);
      ctx.moveTo(x0 + pxFor5, y0 - 5); ctx.lineTo(x0 + pxFor5, y0 + 3);
      ctx.stroke();
      ctx.fillStyle = "#2e2721";
      ctx.font = "600 11px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText((realM >= 1 ? Math.round(realM) + " м" : Math.round(realM * 100) + " см"), x0 + pxFor5 / 2, y0 - 6);
      ctx.restore();
      ctx.textAlign = "start";
    }

    function drawCompass() {
      var cx = yard.clientWidth - 34, cy = 34;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fill();
      ctx.strokeStyle = "rgba(60,50,34,.35)"; ctx.lineWidth = 1; ctx.stroke();
      var cyw = Math.cos(yaw), syw = Math.sin(yaw);
      var nx = syw, ny = -cyw;
      var len = 13;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + nx * len, cy + ny * len);
      ctx.strokeStyle = "#c2410c"; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + nx * len, cy + ny * len);
      ctx.lineTo(cx + nx * len - 4 * cyw + 4 * syw * 0.2, cy + ny * len - 4 * syw - 4 * cyw * 0.2);
      ctx.lineTo(cx + nx * len + 4 * cyw, cy + ny * len + 4 * syw);
      ctx.closePath();
      ctx.fillStyle = "#c2410c"; ctx.fill();
      ctx.fillStyle = "#2e2721";
      ctx.font = "700 10px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("С", cx + nx * (len + 7), cy + ny * (len + 7));
      ctx.restore();
      ctx.textAlign = "start"; ctx.textBaseline = "alphabetic";
    }

    function hitTest(ev) {
      var rect = yard.getBoundingClientRect();
      var mx = (ev.clientX - rect.left - view.cx) / view.s;
      var my = (ev.clientY - rect.top - view.cy) / view.s;
      var best = null, bestDepth = -Infinity;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var top = [iso(it.x, it.z, it.h), iso(it.x + it.w, it.z, it.h), iso(it.x + it.w, it.z + it.d, it.h), iso(it.x, it.z + it.d, it.h)];
        var base = rectXY(it.x, it.z, it.x + it.w, it.z + it.d, 0);
        if (pointInPoly(mx, my, top) || pointInPoly(mx, my, base)) {
          var depth = iso(it.x + it.w, it.z + it.d, 0).z;
          if (depth > bestDepth) { bestDepth = depth; best = it; }
        }
      }
      return best;
    }

    function pointInPoly(px, py, p) {
      var inside = false;
      for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
        var xi = p[i].x, yi = p[i].y, xj = p[j].x, yj = p[j].y;
        if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
      }
      return inside;
    }

    function setNote(text) { if (noteEl) noteEl.textContent = text; }

    function select(id) {
      selected = id;
      var it = null;
      for (var i = 0; i < items.length; i++) if (items[i].id === id) it = items[i];
      if (it) {
        titleEl.textContent = it.name;
        areaEl.textContent = it.area;
        descEl.textContent = it.desc;
        yard.setAttribute("aria-label", "Изометрический план участка 30 на 20 метров. Выбран объект: " + it.name + ", " + it.area + ".");
      } else {
        titleEl.textContent = "Участок целиком";
        areaEl.textContent = "600 м² · 30 × 20 м";
        descEl.textContent = "Выберите объект на чертеже или в списке справа. Между грядками — протоптанные тропинки по траве.";
      }
      var btns = legendEl.querySelectorAll("button[data-id]");
      for (var b = 0; b < btns.length; b++) {
        btns[b].setAttribute("aria-current", btns[b].getAttribute("data-id") === selected ? "true" : "false");
      }
      draw();
    }

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("data-id", item.id);
      btn.setAttribute("aria-current", "false");
      btn.innerHTML = '<i style="background:' + item.legend + '"></i>' + item.name + '<span class="m2">' + item.area + '</span>';
      btn.addEventListener("click", function () { select(this.getAttribute("data-id")); });
      li.appendChild(btn);
      legendEl.appendChild(li);
    }

    yard.addEventListener("click", function (ev) {
      if (dragging && dragging.moved) { dragging = null; return; }
      var hit = hitTest(ev);
      select(hit ? hit.id : null);
    });

    yard.addEventListener("pointerdown", function (ev) {
      dragging = { x: ev.clientX, y: ev.clientY, yaw: yaw, pitch: pitchDeg, moved: false };
      if (yard.setPointerCapture) { try { yard.setPointerCapture(ev.pointerId); } catch (e) {} }
    });
    yard.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      var dx = ev.clientX - dragging.x, dy = ev.clientY - dragging.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) dragging.moved = true;
      if (!dragging.moved) return;
      yaw = dragging.yaw + dx * 0.006;
      pitchDeg = Math.min(66, Math.max(26, dragging.pitch + dy * 0.1));
      draw();
    });
    function endDrag() { if (dragging) dragging = null; }
    yard.addEventListener("pointerup", endDrag);
    yard.addEventListener("pointercancel", endDrag);
    yard.addEventListener("pointerleave", endDrag);

    yard.addEventListener("wheel", function (ev) {
      ev.preventDefault();
      zoom = Math.min(2.4, Math.max(0.7, zoom * (ev.deltaY > 0 ? 0.92 : 1.08)));
      draw();
    }, { passive: false });

    yard.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowLeft") { yaw -= 0.15; draw(); ev.preventDefault(); }
      else if (ev.key === "ArrowRight") { yaw += 0.15; draw(); ev.preventDefault(); }
      else if (ev.key === "+" || ev.key === "=") { zoom = Math.min(2.4, zoom * 1.1); draw(); ev.preventDefault(); }
      else if (ev.key === "-") { zoom = Math.max(0.7, zoom / 1.1); draw(); ev.preventDefault(); }
    });

    function rotate(step) {
      yaw += step;
      draw();
      setNote("Участок повёрнут. Нажмите «Сбросить вид», чтобы вернуться к исходному ракурсу.");
    }

    var leftBtn = document.getElementById("plan-left");
    var rightBtn = document.getElementById("plan-right");
    var zoomIn = document.getElementById("plan-zoom-in");
    var zoomOut = document.getElementById("plan-zoom-out");
    if (leftBtn) leftBtn.addEventListener("click", function () { rotate(-Math.PI / 4); });
    if (rightBtn) rightBtn.addEventListener("click", function () { rotate(Math.PI / 4); });
    if (zoomIn) zoomIn.addEventListener("click", function () { zoom = Math.min(2.4, zoom * 1.15); draw(); });
    if (zoomOut) zoomOut.addEventListener("click", function () { zoom = Math.max(0.7, zoom / 1.15); draw(); });

    var spinBtn = document.getElementById("plan-spin");
    if (spinBtn) spinBtn.addEventListener("click", function () { rotate(Math.PI / 4); });
    var resetBtn = document.getElementById("plan-reset");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      yaw = -0.62; pitchDeg = 42; zoom = 1; select(null);
      setNote("Вид сброшен. Схема иллюстративная: размеры округлены до полуметра.");
      draw();
    });

    window.addEventListener("resize", fit);
    select(null);
    fit();
  }
})();




