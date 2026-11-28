/* OBserve demo behaviour. Vanilla, no build step, no API keys. */
(function () {
  var cfg = window.OBSERVE_CONFIG;
  if (!cfg) return;

  var RISK_FALLBACK = {
    low: "low",
    faible: "low",
    ambany: "low",
    "कम": "low",
    mababa: "low",
    medium: "medium",
    moyen: "medium",
    antonony: "medium",
    "मध्यम": "medium",
    katamtaman: "medium",
    high: "high",
    "élevé": "high",
    eleve: "high",
    avo: "high",
    "उच्च": "high",
    mataas: "high"
  };

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (key === "className") node.className = attrs[key];
        else if (key === "text") node.textContent = attrs[key] == null ? "" : String(attrs[key]);
        else if (key === "type") node.type = attrs[key];
        else if (attrs[key] != null) node.setAttribute(key, String(attrs[key]));
      });
    }
    (children || []).forEach(function (child) {
      if (child == null) return;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  function clear(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function stripPassword(record) {
    if (record && Object.prototype.hasOwnProperty.call(record, "password")) {
      delete record.password;
      return true;
    }
    return false;
  }

  function scrubSecrets() {
    try {
      var users = readJson("users", []);
      var companies = readJson("companies", []);
      var userChanged = false;
      var companyChanged = false;
      if (Array.isArray(users)) {
        users.forEach(function (user) {
          if (stripPassword(user)) userChanged = true;
        });
        if (userChanged) writeJson("users", users);
      }
      if (Array.isArray(companies)) {
        companies.forEach(function (company) {
          if (stripPassword(company)) companyChanged = true;
        });
        if (companyChanged) writeJson("companies", companies);
      }
      var session = readJson("demoSession", null);
      if (session && stripPassword(session)) writeJson("demoSession", session);
    } catch (err) {
      /* Storage can be blocked. The pages still render. */
    }
  }

  function readUsers() {
    var users = readJson("users", []);
    return Array.isArray(users) ? users.filter(function (user) { return user && typeof user === "object"; }) : [];
  }

  function readObservations() {
    var list = readJson("observations", []);
    return Array.isArray(list) ? list.filter(function (row) { return row && typeof row === "object"; }) : [];
  }

  function readSession() {
    var session = readJson("demoSession", null);
    if (!session || typeof session !== "object") return { role: null, username: null };
    return { role: session.role || null, username: session.username || null };
  }

  function setSession(role, username) {
    writeJson("demoSession", { role: role, username: username || null });
  }

  function newId(prefix) {
    if (window.crypto && typeof crypto.randomUUID === "function") return prefix + crypto.randomUUID();
    return prefix + Math.random().toString(36).slice(2, 12);
  }

  function digitsOnly(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function pageUrl(relative) {
    return new URL(relative, window.location.href).href;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    var node = byId(id);
    if (node) node.textContent = text == null ? "" : String(text);
  }

  function setError(id, message) {
    var node = byId(id);
    if (!node) return;
    node.textContent = message || "";
    node.hidden = !message;
  }

  function fieldValue(id) {
    var node = byId(id);
    return node ? String(node.value || "").trim() : "";
  }

  function setField(id, value) {
    var node = byId(id);
    if (node && value != null) node.value = value;
  }

  function codeFromLabel(field, raw, i18n) {
    if (raw == null || raw === "") return "";
    var text = String(raw).trim();
    var lower = text.toLowerCase();
    var list = (i18n && i18n.fields && i18n.fields[field]) || [];
    var i;
    var key;
    for (i = 0; i < list.length; i += 1) {
      if (String(list[i].value).toLowerCase() === lower) return list[i].value;
      for (key in list[i]) {
        if (!Object.prototype.hasOwnProperty.call(list[i], key) || key === "value") continue;
        if (String(list[i][key]).trim().toLowerCase() === lower) return list[i].value;
      }
    }
    if (field === "type" && (lower === "enviroment" || lower === "environment")) return "environment";
    if (field === "risk" && (RISK_FALLBACK[lower] || RISK_FALLBACK[text])) return RISK_FALLBACK[lower] || RISK_FALLBACK[text];
    return text;
  }

  function optionLabel(field, value, lang, i18n) {
    var code = codeFromLabel(field, value, i18n);
    var list = (i18n && i18n.fields && i18n.fields[field]) || [];
    var found = null;
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].value === code) found = list[i];
    }
    if (!found) return code || "";
    return found[lang] || found.en || code;
  }

  function statusCode(raw) {
    var text = String(raw || "").trim().toLowerCase();
    if (text === "actioned" || text === "closed" || text === "done") return "actioned";
    return "open";
  }

  function statusLabel(code) {
    return statusCode(code) === "actioned" ? "Actioned" : "Not actioned";
  }

  function languageName(code, i18n) {
    var list = (i18n && i18n.languages) || [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].code === code) return list[i].label;
    }
    return code || "";
  }

  function isSafePhoto(src) {
    return typeof src === "string" && /^data:image\/jpeg;base64,[a-z0-9+/]+={0,2}$/i.test(src);
  }

  function loadI18n(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) throw new Error("language-file");
      return response.json();
    });
  }

  /*
   * Free-text translation placeholder.
   * Fixed labels come from i18n/form.json. This function does not call a
   * translator and does not read an API key. Replace it later with a call
   * to a server-side proxy that holds the provider key.
   */
  function translateFreeTextPlaceholder(text, lang, strings) {
    if (!text || lang === "en") {
      return { text: text || "", status: "not_needed" };
    }
    return {
      text: null,
      status: "pending_proxy",
      notice: (strings && strings.proxyMessage) || "Not translated in this demo. Free-text translation needs a server-side proxy."
    };
  }

  function fillSelect(select, options) {
    var previous = select.value;
    clear(select);
    options.forEach(function (option) {
      var node = document.createElement("option");
      node.value = option.value;
      node.textContent = option.label;
      select.appendChild(node);
    });
    if (previous && options.some(function (option) { return option.value === previous; })) {
      select.value = previous;
    }
  }

  function optionsFor(field, lang, i18n) {
    return ((i18n.fields && i18n.fields[field]) || []).map(function (option) {
      return { value: option.value, label: option[lang] || option.en || option.value };
    });
  }

  function stringsFor(i18n, lang) {
    return (i18n.strings && (i18n.strings[lang] || i18n.strings.en)) || {};
  }

  function brandText(template) {
    return String(template || "").replace(/\{brand\}/g, cfg.brand);
  }

  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var image = new Image();
      image.onload = function () {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("unreadable"));
      };
      image.src = url;
    });
  }

  function compressImage(file) {
    return loadImage(file).then(function (image) {
      var edge = cfg.storage.maxEdge;
      var scale = Math.min(1, edge / Math.max(image.width, image.height, 1));
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      var context = canvas.getContext("2d");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      var quality = cfg.storage.jpegQuality;
      var data = canvas.toDataURL("image/jpeg", quality);
      while (data.length > cfg.storage.maxPhotoChars && quality > 0.36) {
        quality -= 0.12;
        data = canvas.toDataURL("image/jpeg", quality);
      }
      if (!isSafePhoto(data) || data.length > cfg.storage.maxPhotoChars) {
        throw new Error("too-large");
      }
      return data;
    });
  }

  function isThisWeek(dateStr) {
    var date = new Date(dateStr);
    if (isNaN(date.getTime())) return false;
    var now = new Date();
    var sunday = new Date(now);
    sunday.setHours(0, 0, 0, 0);
    sunday.setDate(now.getDate() - now.getDay());
    var saturday = new Date(sunday);
    saturday.setDate(sunday.getDate() + 6);
    saturday.setHours(23, 59, 59, 999);
    return date >= sunday && date <= saturday;
  }

  function isLastWeek(dateStr) {
    var date = new Date(dateStr);
    if (isNaN(date.getTime())) return false;
    var now = new Date();
    var thisSunday = new Date(now);
    thisSunday.setHours(0, 0, 0, 0);
    thisSunday.setDate(now.getDate() - now.getDay());
    var lastSunday = new Date(thisSunday);
    lastSunday.setDate(thisSunday.getDate() - 7);
    var lastSaturday = new Date(lastSunday);
    lastSaturday.setDate(lastSunday.getDate() + 6);
    lastSaturday.setHours(23, 59, 59, 999);
    return date >= lastSunday && date <= lastSaturday;
  }

  function formatWhen(dateStr) {
    var date = new Date(dateStr);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleString();
  }

  function applyPlaceholders() {
    var nodes = document.querySelectorAll("[data-sample-phone]");
    Array.prototype.forEach.call(nodes, function (node) {
      node.placeholder = cfg.samplePhone;
    });
    var hints = document.querySelectorAll("[data-sample-phone-hint]");
    Array.prototype.forEach.call(hints, function (node) {
      node.textContent = cfg.samplePhoneLabel;
    });
  }

  function saveObservation(record) {
    var list = readObservations();
    list.push(record);
    if (writeJson("observations", list)) return { ok: true, droppedPhotos: false };
    if (record.photos && record.photos.length) {
      record.photos = [];
      record.photoNote = "dropped";
      list[list.length - 1] = record;
      if (writeJson("observations", list)) return { ok: true, droppedPhotos: true };
    }
    list.pop();
    return { ok: false, droppedPhotos: false };
  }

  function renderPhotos(container, photos) {
    clear(container);
    (photos || []).filter(isSafePhoto).forEach(function (src) {
      var image = document.createElement("img");
      image.src = src;
      image.alt = "Observation photo";
      container.appendChild(image);
    });
  }

  function initForm(options) {
    var i18nUrl = options.i18nUrl;
    var mode = options.mode || "save";
    var currentLang = "en";
    var i18n = null;
    var photos = [];
    var gps = { lat: null, lng: null, accuracy: null };
    var locating = false;
    var queryUser = new URLSearchParams(window.location.search).get("user");

    function text() {
      return stringsFor(i18n, currentLang);
    }

    function applyLanguage() {
      var copy = text();
      setText("title", copy.title);
      setText("lblName", copy.name);
      setText("lblBadge", copy.badge);
      setText("lblSite", copy.site);
      setText("lblArea", copy.area);
      setText("lblType", copy.type);
      setText("lblCondition", copy.condition);
      setText("lblCategory", copy.category);
      setText("lblRisk", copy.risk);
      setText("lblDescription", copy.description);
      setText("lblPhotos", copy.photos);
      setText("lblActions", copy.actions);
      setText("lblInvestigation", copy.investigation);
      setText("lblGps", copy.gps);
      setText("btnGps", copy.gpsButton);
      setText("btnSubmit", copy.submit);
      setText("translationNote", copy.translationNote);
      setText("photoHint", copy.photoHint);
      setText("lblSendVia", copy.sendVia);
      setText("lblWhatsApp", copy.whatsappNumber);
      setText("lblEmail", copy.emailAddress);
      setText("poweredBy", brandText(copy.poweredBy));
      setText("wantCompany", brandText(copy.wantCompany));
      setText("wantCompanyThanks", brandText(copy.wantCompany));
      setText("registerCta", copy.registerCta);
      setText("registerLinkThanks", copy.registerCta);
      var back = byId("backLink");
      if (back) back.textContent = "← " + (copy.back || "Back");
      setText("linkWelcome", copy.backWelcome || "Back to welcome");
      setText("linkDashboard", copy.adminDashboard || "Admin dashboard");
      setText("linkHome", copy.home || "Home");
      if (!gps.lat && byId("gpsStatus") && !locating) setText("gpsStatus", copy.gpsIdle);
      var languageSelect = byId("languageSelect");
      if (languageSelect) languageSelect.setAttribute("aria-label", copy.language || "Language");
      ["type", "conditionType", "category", "risk", "investigation"].forEach(function (id) {
        var select = byId(id);
        if (!select) return;
        var field = id === "conditionType" ? "condition" : id;
        fillSelect(select, optionsFor(field, currentLang, i18n));
      });
      var sendMethod = byId("sendMethod");
      if (sendMethod) {
        var selected = sendMethod.value || "whatsapp";
        clear(sendMethod);
        [["whatsapp", copy.whatsapp], ["email", copy.email]].forEach(function (pair) {
          var option = document.createElement("option");
          option.value = pair[0];
          option.textContent = pair[1];
          sendMethod.appendChild(option);
        });
        sendMethod.value = selected;
      }
      document.title = cfg.brand + " — " + (copy.title || "Observation");
      try {
        localStorage.setItem("observeLang", currentLang);
      } catch (err) {
        /* Ignore quota or private-mode failures. */
      }
    }

    var languageSelect = byId("languageSelect");
    var submit = byId("btnSubmit");
    if (submit) submit.disabled = true;

    loadI18n(i18nUrl).then(function (dictionary) {
      i18n = dictionary;
      clear(languageSelect);
      (dictionary.languages || []).forEach(function (language) {
        var option = document.createElement("option");
        option.value = language.code;
        option.textContent = language.label;
        languageSelect.appendChild(option);
      });
      var saved = "";
      try { saved = localStorage.getItem("observeLang") || ""; } catch (err) { saved = ""; }
      currentLang = (dictionary.strings && dictionary.strings[saved]) ? saved : "en";
      languageSelect.value = currentLang;
      applyLanguage();
      if (queryUser) {
        var backLink = byId("backLink");
        if (backLink) backLink.href = "../welcome.html?user=" + encodeURIComponent(queryUser);
        var match = readUsers().filter(function (user) { return user.username === queryUser; })[0];
        if (match) {
          setField("name", match.name || "");
          setField("badge", match.badge || "");
        }
      }
      if (submit) submit.disabled = false;
    }).catch(function () {
      setError("formError", "Could not load the language file. Reload the page.");
    });

    if (languageSelect) {
      languageSelect.addEventListener("change", function () {
        if (!i18n) return;
        currentLang = languageSelect.value;
        applyLanguage();
      });
    }

    var photoInput = byId("photos");
    if (photoInput) {
      photoInput.addEventListener("change", function () {
        var files = Array.prototype.slice.call(photoInput.files || []);
        var skipped = files.length > cfg.storage.maxPhotos;
        files = files.slice(0, cfg.storage.maxPhotos);
        photos = [];
        renderPhotos(byId("photoPreview"), []);
        var jobs = files.map(function (file) {
          if (!file.type || file.type.indexOf("image/") !== 0) {
            skipped = true;
            return Promise.resolve();
          }
          return compressImage(file).then(function (dataUrl) {
            photos.push(dataUrl);
          }).catch(function () {
            skipped = true;
          });
        });
        Promise.all(jobs).then(function () {
          renderPhotos(byId("photoPreview"), photos);
          var copy = i18n ? text() : null;
          if (skipped && copy) setText("photoHint", copy.photoSkipped);
          else if (copy) setText("photoHint", copy.photoHint);
        });
      });
    }

    var gpsButton = byId("btnGps");
    if (gpsButton) {
      gpsButton.addEventListener("click", function () {
        var copy = text();
        if (!navigator.geolocation) {
          setText("gpsStatus", copy.gpsUnavailable || "Location is unavailable.");
          return;
        }
        if (locating) return;
        locating = true;
        setText("gpsStatus", copy.gpsWaiting || "Waiting for permission…");
        navigator.geolocation.getCurrentPosition(function (position) {
          locating = false;
          gps.lat = position.coords.latitude;
          gps.lng = position.coords.longitude;
          gps.accuracy = position.coords.accuracy;
          setText("gpsStatus", (copy.gpsOk || "Location saved:") + " " + gps.lat.toFixed(5) + ", " + gps.lng.toFixed(5));
        }, function (error) {
          locating = false;
          gps.lat = null;
          gps.lng = null;
          gps.accuracy = null;
          if (error && error.code === 1) setText("gpsStatus", copy.gpsDenied || "Location permission denied.");
          else setText("gpsStatus", copy.gpsUnavailable || "Location is unavailable.");
        }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
      });
    }

    var sendMethod = byId("sendMethod");
    if (sendMethod) {
      sendMethod.addEventListener("change", function () {
        var whatsapp = byId("whatsappField");
        var email = byId("emailField");
        if (whatsapp) whatsapp.hidden = sendMethod.value !== "whatsapp";
        if (email) email.hidden = sendMethod.value !== "email";
      });
    }

    var registerLink = byId("registerLink");
    var registerLinkThanks = byId("registerLinkThanks");
    function countSignup() {
      var clicks = parseInt(readJson("freeFormSignupClicks", 0), 10) || 0;
      writeJson("freeFormSignupClicks", clicks + 1);
    }
    if (registerLink) registerLink.addEventListener("click", countSignup);
    if (registerLinkThanks) registerLinkThanks.addEventListener("click", countSignup);

    if (mode === "share") {
      var views = parseInt(readJson("freeFormViews", 0), 10) || 0;
      writeJson("freeFormViews", views + 1);
    }

    if (!submit) return;
    submit.addEventListener("click", function () {
      if (!i18n) return;
      var copy = text();
      var description = fieldValue("description");
      if (!description) {
        setError("formError", copy.needDescription);
        return;
      }
      var method = fieldValue("sendMethod") || "whatsapp";
      var phone = digitsOnly(fieldValue("sendWhatsApp"));
      var email = fieldValue("sendEmail");
      if (mode === "share" && method === "whatsapp" && !phone) {
        setError("formError", copy.phoneRequired);
        return;
      }
      if (mode === "share" && method === "email" && !email) {
        setError("formError", copy.emailRequired);
        return;
      }
      setError("formError", "");

      var profile = queryUser ? readUsers().filter(function (user) { return user.username === queryUser; })[0] : null;
      var translation = translateFreeTextPlaceholder(description, currentLang, copy);
      var record = {
        id: newId("obs-"),
        date: new Date().toISOString(),
        name: fieldValue("name"),
        userName: fieldValue("name"),
        username: profile ? profile.username : "",
        badge: fieldValue("badge"),
        position: profile ? (profile.position || "") : "",
        site: fieldValue("site"),
        area: fieldValue("area"),
        type: fieldValue("type"),
        conditionType: fieldValue("conditionType"),
        category: fieldValue("category"),
        risk: fieldValue("risk"),
        description_original: description,
        description_translated: translation.text,
        translationStatus: translation.status,
        actions: fieldValue("actions"),
        investigation: fieldValue("investigation"),
        language: currentLang,
        status: "open",
        lat: gps.lat,
        lng: gps.lng,
        gpsAccuracy: gps.accuracy,
        photos: photos.slice(),
        sample: false,
        source: mode === "share" ? "free" : "user"
      };
      if (JSON.stringify(record).length > cfg.storage.maxRecordChars) {
        record.photos = [];
        record.photoNote = "dropped";
      }
      var saved = saveObservation(record);
      if (!saved.ok) {
        setError("formError", copy.storageFull);
        return;
      }

      var subs = parseInt(readJson("freeFormSubmissions", 0), 10) || 0;
      if (mode === "share") writeJson("freeFormSubmissions", subs + 1);

      var panel = byId("formPanel");
      var thanks = byId("thankYou");
      if (panel) panel.hidden = true;
      if (thanks) thanks.hidden = false;
      setText("thankYouText", mode === "share" ? copy.freeThanks : copy.thankYou);
      if (saved.droppedPhotos || record.photoNote === "dropped") {
        setText("saveNote", copy.photoDropped);
      }
      var welcome = byId("linkWelcome");
      if (welcome && queryUser) {
        welcome.href = "../welcome.html?user=" + encodeURIComponent(queryUser);
      }

      if (mode !== "share") return;

      var riskLabel = optionLabel("risk", record.risk, currentLang, i18n);
      var message = [
        cfg.brand + " safety observation",
        "",
        "Name: " + record.name,
        "Badge: " + record.badge,
        "Site: " + record.site,
        "Area: " + record.area,
        "Type: " + optionLabel("type", record.type, currentLang, i18n) + " [" + record.type + "]",
        "Condition: " + optionLabel("condition", record.conditionType, currentLang, i18n) + " [" + record.conditionType + "]",
        "Category: " + optionLabel("category", record.category, currentLang, i18n) + " [" + record.category + "]",
        "Risk: " + riskLabel + " [" + record.risk + "]",
        "",
        "Description:",
        record.description_original,
        "",
        "English:",
        translation.status === "pending_proxy" ? translation.notice : (translation.text || record.description_original),
        "",
        "Actions:",
        record.actions,
        "Investigation: " + optionLabel("investigation", record.investigation, currentLang, i18n),
        record.lat == null ? "Location: not shared" : ("Location: " + record.lat.toFixed(5) + ", " + record.lng.toFixed(5)),
        "Photos saved in this browser: " + record.photos.length + " (not attached to this message)",
        "",
        "Register a company:",
        pageUrl("../auth/company-registration.html")
      ].join("\n");

      if (method === "whatsapp") {
        window.location.href = "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
      } else {
        window.location.href = "mailto:" + encodeURIComponent(email) + "?subject=" + encodeURIComponent(cfg.brand + " observation") + "&body=" + encodeURIComponent(message);
      }
    });
  }

  function initLogin() {
    var users = readUsers();
    var list = byId("userList");
    if (list) {
      if (!users.length) {
        list.textContent = "No observer profiles in this browser yet.";
      } else {
        users.forEach(function (user) {
          var button = el("button", { type: "button", className: "btn-secondary" });
          button.textContent = (user.name || "Observer") + " (" + (user.username || "") + ")";
          button.addEventListener("click", function () {
            setSession("observer", user.username);
            window.location.href = "welcome.html?user=" + encodeURIComponent(user.username);
          });
          list.appendChild(button);
        });
      }
    }
    var observer = byId("btnObserver");
    if (observer) {
      observer.addEventListener("click", function () {
        if (users[0]) {
          setSession("observer", users[0].username);
          window.location.href = "welcome.html?user=" + encodeURIComponent(users[0].username);
        } else {
          setSession("observer", null);
          window.location.href = "signup.html";
        }
      });
    }
    var admin = byId("btnAdmin");
    if (admin) {
      admin.addEventListener("click", function () {
        setSession("admin", null);
        window.location.href = "admin.html";
      });
    }
  }

  function initWelcome() {
    var params = new URLSearchParams(window.location.search);
    var username = params.get("user");
    if (!username) username = readSession().username;
    var user = readUsers().filter(function (row) { return row.username === username; })[0];
    if (!user) {
      var missing = byId("missing");
      var profile = byId("profile");
      if (missing) missing.hidden = false;
      if (profile) profile.hidden = true;
      var startMissing = byId("btnStart");
      if (startMissing) startMissing.hidden = true;
      return;
    }
    setSession("observer", user.username);
    setText("welcomeTitle", "Welcome, " + (user.name || ""));
    setText("name", user.name || "");
    setText("username", user.username || "");
    setText("badge", user.badge || "");
    setText("position", user.position || "");
    setText("weeklyTarget", user.weeklyTarget == null ? "0" : String(user.weeklyTarget));
    setText("superior", user.superior || "");
    setText("superiorPhone", user.superiorPhone || "");
    var start = byId("btnStart");
    if (start) {
      start.addEventListener("click", function () {
        window.location.href = "user/observation-form.html?user=" + encodeURIComponent(user.username);
      });
    }
  }

  function userRecordFromForm(existing) {
    var weekly = parseInt(fieldValue("weeklyTarget"), 10);
    var record = {
      name: fieldValue("name"),
      username: fieldValue("username"),
      badge: fieldValue("badge"),
      phone: digitsOnly(fieldValue("phone")),
      position: fieldValue("position"),
      superior: fieldValue("superior"),
      superiorPhone: digitsOnly(fieldValue("superiorPhone")),
      weeklyTarget: isNaN(weekly) ? 0 : weekly,
      registered: existing ? !!existing.registered : false
    };
    return record;
  }

  function initSignup() {
    var username = new URLSearchParams(window.location.search).get("user");
    var invited = byId("invited");
    var open = byId("openSignup");
    var current = username ? readUsers().filter(function (user) { return user.username === username; })[0] : null;

    if (current && invited && open) {
      invited.hidden = false;
      open.hidden = true;
      setText("invitedName", current.name || "");
      setText("invitedUsername", current.username || "");
      var cont = byId("btnContinue");
      if (cont) {
        cont.addEventListener("click", function () {
          var users = readUsers();
          var index = -1;
          users.forEach(function (user, i) {
            if (user.username === current.username) index = i;
          });
          if (index === -1) {
            setError("formError", "That profile is no longer in this browser.");
            return;
          }
          users[index].registered = true;
          stripPassword(users[index]);
          if (!writeJson("users", users)) {
            setError("formError", "Could not save in this browser.");
            return;
          }
          setSession("observer", current.username);
          window.location.href = "../welcome.html?user=" + encodeURIComponent(current.username);
        });
      }
      return;
    }

    if (username && !current) {
      setError("formError", "That signup link does not match a profile in this browser. Create one below, or open the admin page on this same browser first.");
    }

    var create = byId("btnCreate");
    if (!create) return;
    create.addEventListener("click", function () {
      var name = fieldValue("name");
      var chosen = fieldValue("username");
      if (!name || !chosen) {
        setError("formError", "Name and username are required. No password is used.");
        return;
      }
      var users = readUsers();
      if (users.some(function (user) { return user.username === chosen; })) {
        setError("formError", "That username is already in this browser.");
        return;
      }
      var record = userRecordFromForm(null);
      record.registered = true;
      users.push(record);
      if (!writeJson("users", users)) {
        setError("formError", "Could not save in this browser.");
        return;
      }
      setSession("observer", record.username);
      window.location.href = "../welcome.html?user=" + encodeURIComponent(record.username);
    });
  }

  function initCompany() {
    var button = byId("btnRegisterCompany");
    if (!button) return;
    button.addEventListener("click", function () {
      var companyName = fieldValue("companyName");
      var adminName = fieldValue("adminName");
      if (!companyName || !adminName) {
        setError("formError", "Company name and admin name are required. No password is stored.");
        return;
      }
      var companies = readJson("companies", []);
      if (!Array.isArray(companies)) companies = [];
      companies.push({
        id: newId("comp-"),
        companyName: companyName,
        adminName: adminName,
        adminEmail: fieldValue("adminEmail"),
        country: fieldValue("country")
      });
      companies.forEach(stripPassword);
      if (!writeJson("companies", companies)) {
        setError("formError", "Could not save in this browser.");
        return;
      }
      setSession("admin", null);
      window.location.href = "../admin.html?registered=1";
    });
  }

  function initAdminUsers() {
    if (new URLSearchParams(window.location.search).get("registered") === "1") {
      setText("adminNote", "Company name saved in this browser. Add observers here, then open the dashboard.");
    }
    var rows = byId("userRows");

    function draw() {
      clear(rows);
      readUsers().forEach(function (user) {
        var row = document.createElement("tr");
        [user.name, user.username, user.badge, user.phone, user.weeklyTarget].forEach(function (value) {
          var cell = document.createElement("td");
          cell.textContent = value == null ? "" : String(value);
          row.appendChild(cell);
        });
        var action = document.createElement("td");
        var phone = digitsOnly(user.phone);
        if (phone) {
          var link = document.createElement("a");
          link.className = "whatsapp-btn";
          link.target = "_blank";
          link.rel = "noopener";
          var signup = pageUrl("auth/user-signup.html?user=" + encodeURIComponent(user.username || ""));
          var message = "Please register to submit HSE observations: " + signup;
          link.href = "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
          link.textContent = "Send signup link";
          action.appendChild(link);
        } else {
          action.textContent = "Add a phone number for a WhatsApp link";
        }
        row.appendChild(action);
        rows.appendChild(row);
      });
    }

    var save = byId("btnSaveUser");
    if (save) {
      save.addEventListener("click", function () {
        var name = fieldValue("name");
        var username = fieldValue("username");
        var weekly = parseInt(fieldValue("weeklyTarget"), 10);
        if (!name || !username || isNaN(weekly)) {
          setError("formError", "Name, username, and weekly target are required. No password is stored.");
          return;
        }
        setError("formError", "");
        var users = readUsers();
        var index = -1;
        users.forEach(function (user, i) {
          if (user.username === username) index = i;
        });
        var record = userRecordFromForm(index >= 0 ? users[index] : null);
        if (index >= 0) record.registered = !!users[index].registered;
        if (index >= 0) users[index] = record;
        else users.push(record);
        users.forEach(stripPassword);
        if (!writeJson("users", users)) {
          setError("formError", "Could not save in this browser.");
          return;
        }
        ["name", "username", "badge", "phone", "position", "superior", "superiorPhone", "weeklyTarget"].forEach(function (id) {
          var node = byId(id);
          if (node) node.value = "";
        });
        draw();
      });
    }
    draw();
  }

  function keepFirstOption(select) {
    while (select.options.length > 1) select.remove(1);
  }

  function addOption(select, value, label) {
    var option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }

  function initDashboard(options) {
    var dict = { fields: {}, languages: [], strings: { en: {} } };
    var view = "table";
    var allObs = [];
    var filtered = [];

    function categoryCode(obs) {
      var code = codeFromLabel("category", obs.category, dict);
      return code || "uncategorized";
    }

    function migrate(list) {
      var changed = false;
      list.forEach(function (obs) {
        if (!obs.id) {
          obs.id = newId("obs-");
          changed = true;
        }
        var risk = codeFromLabel("risk", obs.risk, dict);
        var type = codeFromLabel("type", obs.type, dict);
        var condition = codeFromLabel("condition", obs.conditionType || obs.condition, dict);
        var category = obs.category ? codeFromLabel("category", obs.category, dict) : "";
        var status = statusCode(obs.status);
        if (risk && obs.risk !== risk) { obs.risk = risk; changed = true; }
        if (type && obs.type !== type) { obs.type = type; changed = true; }
        if (condition && obs.conditionType !== condition) { obs.conditionType = condition; changed = true; }
        if (category && obs.category !== category) { obs.category = category; changed = true; }
        if (obs.status !== status) { obs.status = status; changed = true; }
        stripPassword(obs);
      });
      if (changed) writeJson("observations", list);
      return list;
    }

    function renderTable() {
      var body = byId("obsBody");
      clear(body);
      filtered.forEach(function (obs) {
        var row = document.createElement("tr");
        row.className = statusCode(obs.status) === "actioned" ? "actioned" : "open";
        var values = [
          formatWhen(obs.date),
          obs.userName || obs.user || obs.name || "",
          obs.position || "",
          optionLabel("type", obs.type, "en", dict),
          optionLabel("condition", obs.conditionType || obs.condition, "en", dict),
          optionLabel("category", obs.category, "en", dict) || "Uncategorized",
          optionLabel("risk", obs.risk, "en", dict),
          statusLabel(obs.status),
          languageName(obs.language, dict)
        ];
        values.forEach(function (value) {
          var cell = document.createElement("td");
          cell.textContent = value == null ? "" : String(value);
          row.appendChild(cell);
        });
        var action = document.createElement("td");
        if (statusCode(obs.status) !== "actioned") {
          var button = el("button", { type: "button", className: "btn-action", text: "Mark actioned" });
          button.addEventListener("click", function () { markActioned(obs.id); });
          action.appendChild(button);
        }
        row.appendChild(action);
        body.appendChild(row);
      });
      if (!filtered.length) {
        var empty = document.createElement("tr");
        var cell = document.createElement("td");
        cell.colSpan = 10;
        cell.textContent = "No observations match these filters.";
        empty.appendChild(cell);
        body.appendChild(empty);
      }
    }

    function addLine(parent, label, value) {
      var p = document.createElement("p");
      var strong = document.createElement("strong");
      strong.textContent = label;
      p.appendChild(strong);
      p.appendChild(document.createTextNode(" " + (value == null || value === "" ? "—" : String(value))));
      parent.appendChild(p);
    }

    function renderCards() {
      var container = byId("obsCards");
      clear(container);
      if (!filtered.length) {
        var empty = el("p", { className: "empty", text: "No observations match these filters." });
        container.appendChild(empty);
        return;
      }
      filtered.forEach(function (obs) {
        var card = el("article", { className: "obs-block" });
        var title = document.createElement("h3");
        title.textContent = "Observation " + (obs.id || "");
        card.appendChild(title);
        if (obs.sample) {
          var flag = el("p", { className: "sample-flag", text: "Sample data" });
          card.appendChild(flag);
        }
        addLine(card, "Date:", formatWhen(obs.date));
        addLine(card, "Name:", obs.userName || obs.user || obs.name || "");
        addLine(card, "Badge:", obs.badge || "");
        addLine(card, "Position:", obs.position || "");
        addLine(card, "Site:", obs.site || "");
        addLine(card, "Area:", obs.area || "");
        addLine(card, "Type:", optionLabel("type", obs.type, "en", dict));
        addLine(card, "Condition:", optionLabel("condition", obs.conditionType || obs.condition, "en", dict));
        addLine(card, "Category:", optionLabel("category", obs.category, "en", dict) || "Uncategorized");
        addLine(card, "Risk:", optionLabel("risk", obs.risk, "en", dict) + " (" + (codeFromLabel("risk", obs.risk, dict) || "—") + ")");
        var original = el("div", { className: "desc-box" });
        var originalLabel = document.createElement("p");
        var originalStrong = document.createElement("strong");
        originalStrong.textContent = "Original" + (obs.language ? " (" + languageName(obs.language, dict) + ")" : "") + ":";
        originalLabel.appendChild(originalStrong);
        original.appendChild(originalLabel);
        var originalText = document.createElement("p");
        originalText.textContent = obs.description_original || obs.description || "—";
        original.appendChild(originalText);
        var englishLabel = document.createElement("p");
        var englishStrong = document.createElement("strong");
        englishStrong.textContent = "English:";
        englishLabel.appendChild(englishStrong);
        original.appendChild(englishLabel);
        var englishText = document.createElement("p");
        if (obs.description_translated) englishText.textContent = obs.description_translated;
        else if (obs.translationStatus === "pending_proxy" || (obs.language && obs.language !== "en")) {
          englishText.textContent = "Not translated in this demo (server-side proxy not connected).";
        } else englishText.textContent = obs.description_original || obs.description || "—";
        original.appendChild(englishText);
        card.appendChild(original);
        addLine(card, "Actions taken:", obs.actions || "");
        addLine(card, "Investigation:", optionLabel("investigation", obs.investigation, "en", dict));
        addLine(card, "Status:", statusLabel(obs.status));
        addLine(card, "GPS:", obs.lat == null ? "Not shared" : (Number(obs.lat).toFixed(5) + ", " + Number(obs.lng).toFixed(5)));
        var photoLabel = document.createElement("p");
        var photoStrong = document.createElement("strong");
        photoStrong.textContent = "Photos:";
        photoLabel.appendChild(photoStrong);
        card.appendChild(photoLabel);
        var photoRow = el("div", { className: "photos" });
        var safe = (obs.photos || []).filter(isSafePhoto);
        if (!safe.length) {
          photoRow.textContent = obs.photoNote === "dropped" ? "Omitted (storage limit)." : "None";
        } else renderPhotos(photoRow, safe);
        card.appendChild(photoRow);
        if (statusCode(obs.status) !== "actioned") {
          var button = el("button", { type: "button", className: "btn-action", text: "Mark actioned" });
          button.addEventListener("click", function () { markActioned(obs.id); });
          card.appendChild(button);
        }
        container.appendChild(card);
      });
    }

    function updateKpis() {
      var users = readUsers();
      var week = filtered.filter(function (obs) { return isThisWeek(obs.date); });
      var total = week.length;
      var target = users.reduce(function (sum, user) {
        return sum + (parseInt(user.weeklyTarget, 10) || 0);
      }, 0);
      var high = week.filter(function (obs) {
        return codeFromLabel("risk", obs.risk, dict) === "high";
      }).length;
      var actioned = week.filter(function (obs) { return statusCode(obs.status) === "actioned"; }).length;
      var open = week.length - actioned;
      var progress = target > 0 ? Math.round((total / target) * 100) : 0;
      setText("kpiTotal", String(total));
      setText("kpiTarget", String(target));
      setText("kpiProgress", progress + "%");
      setText("kpiHighRisk", String(high));
      setText("kpiStatus", actioned + " / " + open);
      var sampleCount = filtered.filter(function (obs) { return obs.sample; }).length;
      var note = byId("sampleState");
      if (note) {
        note.hidden = sampleCount === 0;
        note.textContent = sampleCount ? ("Showing " + sampleCount + " sample row" + (sampleCount === 1 ? "" : "s") + " mixed with anything saved in this browser.") : "";
      }
    }

    function updateTalks() {
      var container = byId("talkSuggestions");
      clear(container);
      var thisCounts = {};
      var lastCounts = {};
      allObs.forEach(function (obs) {
        var code = categoryCode(obs);
        if (isThisWeek(obs.date)) thisCounts[code] = (thisCounts[code] || 0) + 1;
        if (isLastWeek(obs.date)) lastCounts[code] = (lastCounts[code] || 0) + 1;
      });
      var codes = {};
      Object.keys(thisCounts).forEach(function (code) { codes[code] = true; });
      Object.keys(lastCounts).forEach(function (code) { codes[code] = true; });
      var any = false;
      Object.keys(codes).forEach(function (code) {
        var thisCount = thisCounts[code] || 0;
        var lastCount = lastCounts[code] || 0;
        if (!thisCount) return;
        var trend = 0;
        if (lastCount > 0) trend = (thisCount - lastCount) / lastCount;
        else if (thisCount >= 3) trend = 1;
        if (trend <= 0.3) return;
        any = true;
        var known = ((dict.fields && dict.fields.category) || []).some(function (item) { return item.value === code; });
        var label = known ? optionLabel("category", code, "en", dict) : (code === "uncategorized" ? "Uncategorized" : code);
        var card = el("article", { className: "talk-card" });
        var title = el("div", { className: "talk-title" });
        title.textContent = (known ? "Suggested toolbox talk: " : "Suggested safety discussion: ") + label;
        var detail = el("p", { className: "small" });
        detail.textContent = "Observations this week: " + thisCount + (lastCount ? " (last week: " + lastCount + ")" : "") + ". Upward trend. Consider this topic in the next safety talk.";
        card.appendChild(title);
        card.appendChild(detail);
        container.appendChild(card);
      });
      if (!any) {
        container.appendChild(el("p", { className: "small", text: "No strong upward trends detected this week." }));
      }
    }

    function applyFilters() {
      var user = fieldValue("filterUser");
      var position = fieldValue("filterPosition");
      var category = fieldValue("filterCategory");
      var risk = fieldValue("filterRisk");
      var status = fieldValue("filterStatus");
      filtered = allObs.filter(function (obs) {
        var name = obs.userName || obs.user || obs.name || "";
        if (user && name !== user) return false;
        if (position && (obs.position || "") !== position) return false;
        if (category && categoryCode(obs) !== category) return false;
        if (risk && codeFromLabel("risk", obs.risk, dict) !== risk) return false;
        if (status && statusCode(obs.status) !== status) return false;
        return true;
      });
      if (view === "table") renderTable();
      else renderCards();
      updateKpis();
      updateTalks();
    }

    function rebuildFilters() {
      var userSelect = byId("filterUser");
      var positionSelect = byId("filterPosition");
      var categorySelect = byId("filterCategory");
      var previous = {
        user: userSelect.value,
        position: positionSelect.value,
        category: categorySelect.value
      };
      keepFirstOption(userSelect);
      keepFirstOption(positionSelect);
      keepFirstOption(categorySelect);
      var users = {};
      var positions = {};
      var categories = {};
      allObs.forEach(function (obs) {
        var name = obs.userName || obs.user || obs.name || "";
        if (name) users[name] = true;
        if (obs.position) positions[obs.position] = true;
        categories[categoryCode(obs)] = true;
      });
      readUsers().forEach(function (user) {
        if (user.name) users[user.name] = true;
        if (user.position) positions[user.position] = true;
      });
      Object.keys(users).sort().forEach(function (name) { addOption(userSelect, name, name); });
      Object.keys(positions).sort().forEach(function (name) { addOption(positionSelect, name, name); });
      Object.keys(categories).sort().forEach(function (code) {
        var label = code === "uncategorized" ? "Uncategorized" : (optionLabel("category", code, "en", dict) || code);
        addOption(categorySelect, code, label);
      });
      userSelect.value = previous.user;
      positionSelect.value = previous.position;
      categorySelect.value = previous.category;
    }

    function showView(next, button) {
      view = next;
      Array.prototype.forEach.call(document.querySelectorAll(".view-toggle button"), function (node) {
        node.classList.remove("active");
      });
      if (button) button.classList.add("active");
      byId("obsTable").classList.toggle("active", next === "table");
      byId("obsCards").classList.toggle("active", next === "cards");
      if (next === "table") renderTable();
      else renderCards();
    }

    function markActioned(id) {
      var list = readObservations();
      var index = -1;
      list.forEach(function (obs, i) {
        if (String(obs.id) === String(id)) index = i;
      });
      if (index === -1) return;
      list[index].status = "actioned";
      stripPassword(list[index]);
      writeJson("observations", list);
      load();
    }

    function load() {
      allObs = migrate(readObservations());
      rebuildFilters();
      applyFilters();
    }

    function addSamples() {
      var existing = readObservations().filter(function (obs) { return !obs.sample; });
      var sunday = new Date();
      sunday.setHours(12, 0, 0, 0);
      sunday.setDate(sunday.getDate() - sunday.getDay());
      function weekIso(dayOffset) {
        var date = new Date(sunday);
        date.setDate(sunday.getDate() + dayOffset);
        return date.toISOString();
      }
      var specs = [
        { when: weekIso(0), category: "housekeeping", risk: "low", type: "safety", condition: "unsafe_condition" },
        { when: weekIso(1), category: "housekeeping", risk: "medium", type: "safety", condition: "unsafe_act" },
        { when: weekIso(2), category: "housekeeping", risk: "high", type: "safety", condition: "unsafe_condition" },
        { when: weekIso(3), category: "ppe", risk: "high", type: "health", condition: "unsafe_act" },
        { when: weekIso(-3), category: "ppe", risk: "medium", type: "safety", condition: "unsafe_act" }
      ];
      var samples = specs.map(function (spec, index) {
        return {
          id: newId("sample-"),
          date: spec.when,
          name: "Sample observer",
          userName: "Sample observer",
          username: "sample",
          badge: "SAMPLE",
          position: "Sample role",
          site: "Sample site",
          area: "Sample area",
          type: spec.type,
          conditionType: spec.condition,
          category: spec.category,
          risk: spec.risk,
          description_original: "Sample data — not a real observation (" + (index + 1) + ").",
          description_translated: "Sample data — not a real observation (" + (index + 1) + ").",
          translationStatus: "not_needed",
          actions: "Sample data",
          investigation: "no",
          language: "en",
          status: "open",
          lat: index === 0 ? -18.8792 : null,
          lng: index === 0 ? 47.5079 : null,
          photos: [],
          sample: true,
          source: "sample"
        };
      });
      writeJson("observations", existing.concat(samples));
      load();
    }

    function clearSamples() {
      writeJson("observations", readObservations().filter(function (obs) { return !obs.sample; }));
      load();
    }

    ["filterUser", "filterPosition", "filterCategory", "filterRisk", "filterStatus"].forEach(function (id) {
      var select = byId(id);
      if (select) select.addEventListener("change", applyFilters);
    });
    var tableButton = byId("btnTable");
    var cardButton = byId("btnCards");
    if (tableButton) tableButton.addEventListener("click", function () { showView("table", tableButton); });
    if (cardButton) cardButton.addEventListener("click", function () { showView("cards", cardButton); });
    var sampleButton = byId("btnSample");
    var clearButton = byId("btnClearSample");
    if (sampleButton) sampleButton.addEventListener("click", addSamples);
    if (clearButton) clearButton.addEventListener("click", clearSamples);

    loadI18n(options.i18nUrl).then(function (dictionary) {
      dict = dictionary;
      load();
    }).catch(function () {
      var errorNode = byId("dashError");
      if (errorNode) {
        errorNode.hidden = false;
        errorNode.textContent = "Could not load the language file. High-risk counts still recognise the built-in risk words.";
      }
      load();
    });
  }

  function initSampleMetrics() {
    var metrics = cfg.sampleMetrics;
    setText("sampleLabel", metrics.label);
    setText("mNew", String(metrics.newObservations));
    setText("mOpen", String(metrics.openActions));
    setText("mIncidents", String(metrics.incidentsReported));
    setText("mMonth", String(metrics.reportsThisMonth));
    setText("mAccuracy", metrics.translationAccuracy);
    setText("mResponse", metrics.avgResponseTime);
    setText("mCompliance", metrics.safetyCompliance);
    setText("mSatisfaction", metrics.userSatisfaction);
    var list = byId("alertList");
    if (!list) return;
    clear(list);
    (cfg.sampleAlerts || []).forEach(function (alert) {
      var level = alert.level === "high" || alert.level === "medium" || alert.level === "low" ? alert.level : "low";
      var item = el("li", { className: "alert-item " + level });
      var wrap = document.createElement("div");
      wrap.appendChild(el("p", { className: "alert-title", text: alert.title }));
      wrap.appendChild(el("p", { className: "alert-meta", text: alert.meta }));
      item.appendChild(wrap);
      list.appendChild(item);
    });
  }

  scrubSecrets();
  applyPlaceholders();

  window.Observe = {
    initForm: initForm,
    initLogin: initLogin,
    initWelcome: initWelcome,
    initSignup: initSignup,
    initCompany: initCompany,
    initAdminUsers: initAdminUsers,
    initDashboard: initDashboard,
    initSampleMetrics: initSampleMetrics
  };
})();
