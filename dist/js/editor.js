(function () {
  "use strict";
  if (!window.AppData) return;
  var root = document.getElementById("editor-root");
  if (!root) return;

  var data = AppData.get() || AppData.defaults();
  function persist() { AppData.save(data); AppData.apply(); }

  var msg = function (el, text, ok) {
    if (!el) return;
    el.textContent = text;
    el.className = ok === false ? "ed-msg err" : "ed-msg ok";
  };

  /* вкладки */
  var tabs = root.querySelectorAll(".ed-tab");
  var panels = root.querySelectorAll(".ed-panel");
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener("click", function () {
      for (var j = 0; j < tabs.length; j++) tabs[j].setAttribute("aria-selected", tabs[j] === this ? "true" : "false");
      for (var k = 0; k < panels.length; k++) panels[k].hidden = panels[k].getAttribute("data-panel") !== this.getAttribute("data-tab");
    });
  }

  /* -------- культуры -------- */
  var cropsList = document.getElementById("ed-crops-list");
  var cropForm = document.getElementById("ed-crop-form");
  var cropId = document.getElementById("ed-crop-id");
  var cropName = document.getElementById("ed-crop-name");
  var cropLatin = document.getElementById("ed-crop-latin");
  var cropSow = document.getElementById("ed-crop-sow");
  var cropWater = document.getElementById("ed-crop-water");
  var cropTip = document.getElementById("ed-crop-tip");
  var cropColor = document.getElementById("ed-crop-color");
  var cropMsg = document.getElementById("ed-crop-msg");
  var cropTitle = document.getElementById("ed-crop-title");
  var cropCancel = document.getElementById("ed-crop-cancel");

  function renderCrops() {
    if (!cropsList) return;
    if (!data.crops.length) {
      cropsList.innerHTML = '<p class="ed-empty">Пока ни одной культуры. Добавьте первую — форма ниже.</p>';
      return;
    }
    cropsList.innerHTML = data.crops.map(function (c) {
      return '<div class="ed-item">' +
        '<span class="ed-dot" style="background:' + AppData.esc(c.color || "#7aa651") + '"></span>' +
        '<div class="ed-item-main"><b>' + AppData.esc(c.name) + '</b>' +
        '<small>' + AppData.esc(c.sow || "сроки не указаны") + ' · ' + AppData.esc(c.water || "полив не указан") + '</small></div>' +
        '<button type="button" class="ed-mini" data-edit="' + AppData.esc(c.id) + '">Изменить</button>' +
        '<button type="button" class="ed-mini ed-mini-del" data-del="' + AppData.esc(c.id) + '">Удалить</button>' +
        '</div>';
    }).join("");
  }

  function resetCropForm() {
    cropId.value = "";
    cropName.value = "";
    cropLatin.value = "";
    cropSow.value = "";
    cropWater.value = "";
    cropTip.value = "";
    cropColor.value = "#7aa651";
    cropTitle.textContent = "Новая культура";
    cropCancel.hidden = true;
    cropMsg.textContent = "";
  }

  if (cropsList) {
    cropsList.addEventListener("click", function (ev) {
      var btn = ev.target.closest("button");
      if (!btn) return;
      var id = btn.getAttribute("data-edit") || btn.getAttribute("data-del");
      var item = null;
      for (var i = 0; i < data.crops.length; i++) if (data.crops[i].id === id) item = data.crops[i];
      if (!item) return;
      if (btn.hasAttribute("data-del")) {
        data.crops = data.crops.filter(function (c) { return c.id !== id; });
        persist();
        renderCrops();
        resetCropForm();
        msg(cropMsg, "Культура удалена.", true);
        return;
      }
      cropId.value = item.id;
      cropName.value = item.name || "";
      cropLatin.value = item.latin || "";
      cropSow.value = item.sow || "";
      cropWater.value = item.water || "";
      cropTip.value = item.tip || "";
      cropColor.value = item.color || "#7aa651";
      cropTitle.textContent = "Изменить культуру";
      cropCancel.hidden = false;
      cropMsg.textContent = "";
      cropName.focus();
      root.scrollIntoView({ block: "start" });
    });
  }

  if (cropCancel) cropCancel.addEventListener("click", resetCropForm);

  if (cropForm) {
    cropForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = cropName.value.trim();
      if (!name) {
        msg(cropMsg, "Без названия культуру не сохранить. Напишите, например, «Морковь».", false);
        cropName.focus();
        return;
      }
      var item = {
        id: cropId.value || "c" + Date.now(),
        name: name,
        latin: cropLatin.value.trim(),
        sow: cropSow.value.trim(),
        water: cropWater.value.trim(),
        tip: cropTip.value.trim(),
        color: cropColor.value
      };
      var found = false;
      for (var i = 0; i < data.crops.length; i++) {
        if (data.crops[i].id === item.id) { data.crops[i] = item; found = true; }
      }
      if (!found) data.crops.push(item);
      persist();
      renderCrops();
      resetCropForm();
      msg(cropMsg, found ? "Культура обновлена." : "Культура добавлена.", true);
    });
  }

  /* -------- записи -------- */
  var postsList = document.getElementById("ed-posts-list");
  var postForm = document.getElementById("ed-post-form");
  var postId = document.getElementById("ed-post-id");
  var postDate = document.getElementById("ed-post-date");
  var postHead = document.getElementById("ed-post-head");
  var postText = document.getElementById("ed-post-text");
  var postTags = document.getElementById("ed-post-tags");
  var postMsg = document.getElementById("ed-post-msg");
  var postTitle = document.getElementById("ed-post-title");
  var postCancel = document.getElementById("ed-post-cancel");

  var TAGS = [
    { key: "семена", label: "Семена" },
    { key: "теплица", label: "Теплица" },
    { key: "инвентарь", label: "Инвентарь" },
    { key: "окно", label: "На подоконнике" }
  ];

  function renderTagChips(selected) {
    if (!postTags) return;
    postTags.innerHTML = TAGS.map(function (t) {
      var on = selected.indexOf(t.key) !== -1;
      return '<label class="ed-chip"><input type="checkbox" value="' + t.key + '"' + (on ? " checked" : "") + '><span>' + t.label + '</span></label>';
    }).join("");
  }

  function renderPosts() {
    if (!postsList) return;
    if (!data.posts.length) {
      postsList.innerHTML = '<p class="ed-empty">Записей нет. Начните с первой — форма ниже.</p>';
      return;
    }
    var sorted = data.posts.slice().sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
    postsList.innerHTML = sorted.map(function (p) {
      return '<div class="ed-item">' +
        '<div class="ed-item-main"><b>' + AppData.esc(p.title) + '</b>' +
        '<small>' + AppData.esc(p.date) + (p.tags && p.tags.length ? " · " + AppData.esc(p.tags.join(", ")) : "") + '</small></div>' +
        '<button type="button" class="ed-mini" data-pedit="' + AppData.esc(p.id) + '">Изменить</button>' +
        '<button type="button" class="ed-mini ed-mini-del" data-pdel="' + AppData.esc(p.id) + '">Удалить</button>' +
        '</div>';
    }).join("");
  }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function resetPostForm() {
    postId.value = "";
    postDate.value = todayISO();
    postHead.value = "";
    postText.value = "";
    renderTagChips([]);
    postTitle.textContent = "Новая запись";
    postCancel.hidden = true;
    postMsg.textContent = "";
  }

  if (postsList) {
    postsList.addEventListener("click", function (ev) {
      var btn = ev.target.closest("button");
      if (!btn) return;
      var id = btn.getAttribute("data-pedit") || btn.getAttribute("data-pdel");
      var item = null;
      for (var i = 0; i < data.posts.length; i++) if (data.posts[i].id === id) item = data.posts[i];
      if (!item) return;
      if (btn.hasAttribute("data-pdel")) {
        data.posts = data.posts.filter(function (p) { return p.id !== id; });
        persist();
        renderPosts();
        resetPostForm();
        msg(postMsg, "Запись удалена.", true);
        return;
      }
      postId.value = item.id;
      postDate.value = item.date || todayISO();
      postHead.value = item.title || "";
      postText.value = item.text || "";
      renderTagChips(item.tags || []);
      postTitle.textContent = "Изменить запись";
      postCancel.hidden = false;
      postMsg.textContent = "";
      postHead.focus();
      root.scrollIntoView({ block: "start" });
    });
  }

  if (postCancel) postCancel.addEventListener("click", resetPostForm);

  if (postForm) {
    postForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var head = postHead.value.trim();
      var text = postText.value.trim();
      var date = postDate.value;
      if (!date) { msg(postMsg, "Поставьте дату — без неё запись не встанет в тред.", false); postDate.focus(); return; }
      if (!head) { msg(postMsg, "Нужен заголовок: коротко, что сделали.", false); postHead.focus(); return; }
      if (!text) { msg(postMsg, "Добавьте пару слов в текст записи.", false); postText.focus(); return; }
      var tags = [];
      var boxes = postTags ? postTags.querySelectorAll("input:checked") : [];
      for (var b = 0; b < boxes.length; b++) tags.push(boxes[b].value);

      var item = { id: postId.value || "p" + Date.now(), date: date, title: head, text: text, tags: tags };
      var found = false;
      for (var i = 0; i < data.posts.length; i++) {
        if (data.posts[i].id === item.id) { data.posts[i] = item; found = true; }
      }
      if (!found) data.posts.push(item);
      persist();
      renderPosts();
      resetPostForm();
      msg(postMsg, found ? "Запись обновлена." : "Запись добавлена — она уже в треде.", true);
    });
  }

  /* -------- синхронизация -------- */
  var syncMsg = document.getElementById("ed-sync-msg");
  var exportBtn = document.getElementById("ed-export");
  var copyBtn = document.getElementById("ed-copy");
  var importInput = document.getElementById("ed-import");
  var pasteBox = document.getElementById("ed-paste");
  var pasteApply = document.getElementById("ed-paste-apply");
  var resetBtn = document.getElementById("ed-reset");

  function download(name, text) {
    var blob = new Blob([text], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  if (exportBtn) exportBtn.addEventListener("click", function () {
    var d = new Date();
    var name = "karavaeva-garden-" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + ".json";
    download(name, AppData.exportJSON());
    msg(syncMsg, "Файл данных сохранён: " + name, true);
  });

  if (copyBtn) copyBtn.addEventListener("click", function () {
    var text = AppData.exportJSON();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        msg(syncMsg, "Текст данных скопирован — его можно вставить в сообщение.", true);
      }).catch(function () {
        if (pasteBox) { pasteBox.value = text; msg(syncMsg, "Скопировать не удалось, текст вставлен в поле ниже.", false); }
      });
    } else if (pasteBox) {
      pasteBox.value = text;
      msg(syncMsg, "Текст данных вставлен в поле ниже — скопируйте его вручную.", true);
    }
  });

  function afterImport(text, source) {
    try {
      data = AppData.importJSON(text);
      AppData.apply();
      renderCrops();
      renderPosts();
      resetCropForm();
      resetPostForm();
      msg(syncMsg, "Данные загружены: " + data.crops.length + " культур, " + data.posts.length + " записей" + (source ? " из " + source : "") + ".", true);
    } catch (e) {
      msg(syncMsg, "Не получилось прочитать данные: " + e.message, false);
    }
  }

  if (importInput) importInput.addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () { afterImport(String(reader.result), "файла " + file.name); };
    reader.onerror = function () { msg(syncMsg, "Файл не прочитался. Попробуйте другой.", false); };
    reader.readAsText(file, "utf-8");
    this.value = "";
  });

  if (pasteApply) pasteApply.addEventListener("click", function () {
    var text = pasteBox ? pasteBox.value.trim() : "";
    if (!text) { msg(syncMsg, "Поле пустое — вставьте текст данных.", false); return; }
    afterImport(text, "");
  });

  if (resetBtn) resetBtn.addEventListener("click", function () {
    if (!window.confirm("Вернуть исходные шесть культур и восемь записей? Ваши добавления будут потеряны.")) return;
    AppData.reset();
    data = AppData.defaults();
    AppData.save(data);
    AppData.apply();
    renderCrops();
    renderPosts();
    resetCropForm();
    resetPostForm();
    msg(syncMsg, "Вернули исходные данные.", true);
  });

  /* стартовое состояние */
  renderCrops();
  renderPosts();
  resetCropForm();
  resetPostForm();
  var note = document.getElementById("ed-storage");
  if (note) {
    note.textContent = AppData.get()
      ? "Данные хранятся в этом браузере: ваши изменения уже сохранены."
      : "Пока показаны исходные данные сайта. Как только сохраните первую правку, они сохранятся в этом браузере.";
  }
})();
