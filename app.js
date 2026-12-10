(function () {
  "use strict";

  var tsInput = document.getElementById("timestampInput");
  var dateInput = document.getElementById("datetimeInput");
  var localTime = document.getElementById("localTime");
  var utcTime = document.getElementById("utcTime");
  var isoTime = document.getElementById("isoTime");
  var secondsOut = document.getElementById("secondsOut");
  var millisOut = document.getElementById("millisOut");
  var timestampError = document.getElementById("timestampError");
  var dateError = document.getElementById("dateError");

  var zone = (function () {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "本机时区";
    } catch (error) {
      return "本机时区";
    }
  })();

  document.getElementById("zoneName").textContent = zone;

  function pad(value, width) {
    return String(value).padStart(width, "0");
  }

  function offsetLabel(date) {
    var minutes = -date.getTimezoneOffset();
    var sign = minutes >= 0 ? "+" : "-";
    var abs = Math.abs(minutes);
    return "UTC" + sign + pad(Math.floor(abs / 60), 2) + ":" + pad(abs % 60, 2);
  }

  function formatDate(date, utc) {
    var prefix = utc ? "getUTC" : "get";
    var year = date[prefix + "FullYear"]();
    var yearText = year >= 0 ? pad(year, 4) : "-" + pad(Math.abs(year), 4);

    return yearText + "-" +
      pad(date[prefix + "Month"]() + 1, 2) + "-" +
      pad(date[prefix + "Date"](), 2) + " " +
      pad(date[prefix + "Hours"](), 2) + ":" +
      pad(date[prefix + "Minutes"](), 2) + ":" +
      pad(date[prefix + "Seconds"](), 2) + "." +
      pad(date[prefix + "Milliseconds"](), 3);
  }

  function toDatetimeLocal(date) {
    return date.getFullYear() + "-" +
      pad(date.getMonth() + 1, 2) + "-" +
      pad(date.getDate(), 2) + "T" +
      pad(date.getHours(), 2) + ":" +
      pad(date.getMinutes(), 2) + ":" +
      pad(date.getSeconds(), 2);
  }

  function setOutput(element, text) {
    element.textContent = text;
    var button = document.querySelector('[data-copy="' + element.id + '"]');
    if (button) button.disabled = text === "—";
  }

  function clearOutputs(element) {
    setOutput(element, "—");
  }

  function parseTimestamp(raw) {
    var value = raw.trim();
    if (!/^-?\d+$/.test(value)) return null;

    var digits = value.charAt(0) === "-" ? value.slice(1) : value;
    if (digits.length === 0 || digits.length > 16) return null;

    var number = Number(value);
    if (!Number.isFinite(number)) return null;

    // 10 位及以下按秒，11 位及以上按毫秒。
    var millis = digits.length <= 10 ? number * 1000 : number;
    if (Math.abs(millis) > 8640000000000000) return null;
    return millis;
  }

  function renderTimestamp() {
    var raw = tsInput.value.trim();
    timestampError.hidden = true;
    tsInput.classList.remove("invalid");

    if (!raw) {
      clearOutputs(localTime);
      clearOutputs(utcTime);
      clearOutputs(isoTime);
      return;
    }

    var millis = parseTimestamp(raw);
    if (millis === null) {
      clearOutputs(localTime);
      clearOutputs(utcTime);
      clearOutputs(isoTime);
      timestampError.hidden = false;
      tsInput.classList.add("invalid");
      return;
    }

    var date = new Date(millis);
    setOutput(localTime, formatDate(date, false));
    setOutput(utcTime, formatDate(date, true));
    setOutput(isoTime, date.toISOString());
  }

  function renderDateToTimestamp() {
    dateError.hidden = true;
    dateInput.classList.remove("invalid");

    if (!dateInput.value) {
      setOutput(secondsOut, "—");
      setOutput(millisOut, "—");
      return;
    }

    var millis = new Date(dateInput.value).getTime();
    if (!Number.isFinite(millis)) {
      setOutput(secondsOut, "—");
      setOutput(millisOut, "—");
      dateError.hidden = false;
      dateInput.classList.add("invalid");
      return;
    }

    setOutput(secondsOut, String(Math.floor(millis / 1000)));
    setOutput(millisOut, String(millis));
  }

  function tick() {
    var now = new Date();
    var millis = now.getTime();
    document.getElementById("nowSeconds").textContent = String(Math.floor(millis / 1000));
    document.getElementById("nowMs").textContent = String(millis);
    document.getElementById("nowLocal").textContent = formatDate(now, false);
    document.getElementById("nowZone").textContent = zone + " · " + offsetLabel(now);
  }

  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));

  function selectTab(tab, focus) {
    tabs.forEach(function (item) {
      var selected = item === tab;
      var panel = document.getElementById(item.getAttribute("aria-controls"));
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    });
    if (focus) tab.focus();
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      selectTab(tab, false);
    });

    tab.addEventListener("keydown", function (event) {
      var nextIndex = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = tabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      selectTab(tabs[nextIndex], true);
    });
  });

  document.getElementById("useNowTs").addEventListener("click", function () {
    tsInput.value = String(Math.floor(Date.now() / 1000));
    renderTimestamp();
    tsInput.focus();
  });

  document.getElementById("useNowDate").addEventListener("click", function () {
    dateInput.value = toDatetimeLocal(new Date());
    renderDateToTimestamp();
    dateInput.focus();
  });

  tsInput.addEventListener("input", renderTimestamp);
  dateInput.addEventListener("input", renderDateToTimestamp);

  document.querySelectorAll("[data-copy]").forEach(function (button) {
    button.addEventListener("click", function () {
      var target = document.getElementById(button.getAttribute("data-copy"));
      var text = target.textContent;
      if (!text || text === "—") return;

      function showResult(ok) {
        button.textContent = ok ? "已复制" : "复制失败";
        window.clearTimeout(button._resetTimer);
        button._resetTimer = window.setTimeout(function () {
          button.textContent = "复制";
        }, 1200);
      }

      function fallbackCopy() {
        var textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();

        var copied = false;
        try {
          copied = document.execCommand("copy");
        } catch (error) {
          copied = false;
        }
        textarea.remove();
        showResult(copied);
      }

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () {
          showResult(true);
        }, fallbackCopy);
      } else {
        fallbackCopy();
      }
    });
  });

  var now = new Date();
  tsInput.value = String(Math.floor(now.getTime() / 1000));
  dateInput.value = toDatetimeLocal(now);
  renderTimestamp();
  renderDateToTimestamp();
  tick();
  window.setInterval(tick, 200);
})();
