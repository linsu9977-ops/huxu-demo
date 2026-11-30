/* ============================================================
   体温单 · 屏幕版三测单（原生 SVG）
   仅渲染模拟病例；不写护理记录、不引第三方图表库。
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function timeOf(iso) { var d = new Date(iso); return isNaN(d.getTime()) ? null : d; }
  function hhmm(iso) {
    var d = timeOf(iso);
    return d ? String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") : String(iso || "—");
  }
  function minutes(iso) { var d = timeOf(iso); return d ? Math.round(d.getTime() / 60000) : null; }

  function recordsOf(c) {
    return (c && c.documents && c.documents.nursing && Array.isArray(c.documents.nursing.records))
      ? c.documents.nursing.records : [];
  }

  function nearestRecord(records, time) {
    var exact = records.filter(function (r) { return r.time === time || r.sign_time === time; })[0];
    if (exact) return exact;
    var target = minutes(time);
    if (target === null) return null;
    var best = null, diff = Infinity;
    records.forEach(function (r) {
      var m = minutes(r.time) || minutes(r.sign_time);
      if (m === null) return;
      var d = Math.abs(m - target);
      if (d < diff) { diff = d; best = r; }
    });
    return best;
  }

  function pointFromHistory(h, records) {
    var rec = nearestRecord(records, h.time);
    var bp = h.sbp !== undefined && h.dbp !== undefined ? String(h.sbp) + "/" + String(h.dbp) : (rec && rec.vitals ? rec.vitals.BP : "");
    return {
      time: h.time,
      T: num(h.temp),
      P: num(h.hr),
      R: num(h.rr),
      BP: bp || "",
      SpO2: h.spo2 !== undefined ? num(h.spo2) : (rec && rec.vitals ? num(rec.vitals.SpO2) : null),
      weight: h.weight !== undefined ? num(h.weight) : null,
      recordId: rec ? rec.record_id : "—",
      source: rec ? "records[" + rec.record_id + "]" : "case.vitals.history"
    };
  }

  function pointFromRecord(r) {
    var v = r.vitals || {};
    return {
      time: r.time,
      T: num(v.T),
      P: num(v.P),
      R: num(v.R),
      BP: v.BP || "",
      SpO2: num(v.SpO2),
      weight: null,
      recordId: r.record_id || "—",
      source: "records[" + (r.record_id || "—") + "]"
    };
  }

  function rows(c) {
    var history = (c && c.vitals && Array.isArray(c.vitals.history)) ? c.vitals.history : [];
    var records = recordsOf(c);
    var points = history.length
      ? history.map(function (h) { return pointFromHistory(h, records); })
      : records.map(pointFromRecord);
    return points.filter(function (p) { return timeOf(p.time); }).sort(function (a, b) {
      return new Date(a.time) - new Date(b.time);
    });
  }

  function xScale(points, events) {
    var times = points.map(function (p) { return minutes(p.time); }).filter(function (x) { return x !== null; });
    events.forEach(function (e) { var m = minutes(e.time); if (m !== null) times.push(m); });
    var min = Math.min.apply(null, times), max = Math.max.apply(null, times);
    if (min === max) { min -= 60; max += 60; }
    return { min: min, max: max, x: function (iso) { return 52 + (minutes(iso) - min) / (max - min) * 756; } };
  }

  function linePath(points, valueKey, yFn, xFn) {
    return points.filter(function (p) { return p[valueKey] !== null; }).map(function (p) {
      return (p._first ? "M" : "L") + xFn(p.time).toFixed(1) + "," + yFn(p[valueKey]).toFixed(1);
    }).join(" ");
  }

  function render(c) {
    var points = rows(c);
    if (!points.length) {
      return '<div class="callout callout-warn">该病例暂无生命体征记录</div>';
    }
    var events = (c.events || []).slice().sort(function (a, b) { return new Date(a.time) - new Date(b.time); });
    var sx = xScale(points, events);
    var W = 860, H = 310, left = 52, right = 808, top = 66, bottom = 250;
    function x(iso) { return sx.x(iso); }
    function yT(v) { return top + (42 - clamp(v, 34, 42)) / 8 * (bottom - top); }
    function yP(v) { return top + (140 - clamp(v, 40, 140)) / 100 * (bottom - top); }
    var tPath = "", pPath = "", tDots = "", pDots = "";
    points.forEach(function (p, i) {
      p._first = i === 0;
      if (p.T !== null) tDots += '<circle class="temp-dot" cx="' + x(p.time).toFixed(1) + '" cy="' + yT(p.T).toFixed(1) + '" r="4" data-temp-point="' + i + '" data-temp-case="' + esc(c.id) + '"><title>' + esc(hhmm(p.time) + " T " + p.T + "℃") + '</title></circle>';
      if (p.P !== null) pDots += '<circle class="pulse-dot" cx="' + x(p.time).toFixed(1) + '" cy="' + yP(p.P).toFixed(1) + '" r="4" data-temp-point="' + i + '" data-temp-case="' + esc(c.id) + '"><title>' + esc(hhmm(p.time) + " P " + p.P + "次/分") + '</title></circle>';
    });
    tPath = points.filter(function (p) { return p.T !== null; }).map(function (p, i) {
      return (i ? "L" : "M") + x(p.time).toFixed(1) + "," + yT(p.T).toFixed(1);
    }).join(" ");
    pPath = points.filter(function (p) { return p.P !== null; }).map(function (p, i) {
      return (i ? "L" : "M") + x(p.time).toFixed(1) + "," + yP(p.P).toFixed(1);
    }).join(" ");

    var grid = "";
    [34, 36, 38, 40, 42].forEach(function (v) {
      grid += '<line x1="' + left + '" x2="' + right + '" y1="' + yT(v) + '" y2="' + yT(v) + '" class="tc-grid"></line>';
      grid += '<text x="' + (left - 8) + '" y="' + (yT(v) + 4) + '" text-anchor="end" class="tc-axis">' + v + '℃</text>';
    });
    [40, 80, 120, 140].forEach(function (v) {
      grid += '<text x="' + (right + 8) + '" y="' + (yP(v) + 4) + '" text-anchor="start" class="tc-axis">' + v + '</text>';
    });

    var eventLayer = "";
    if (events.length) {
      events.forEach(function (e) {
        var ex = x(e.time);
        var label = String(e.text || "").replace(/\s+/g, " ");
        eventLayer += '<line x1="' + ex.toFixed(1) + '" x2="' + ex.toFixed(1) + '" y1="28" y2="' + top + '" class="tc-event-line"></line>' +
          '<text x="' + ex.toFixed(1) + '" y="20" text-anchor="middle" class="tc-event">' + esc(label) + '</text>';
      });
    }

    var xLabels = points.map(function (p) {
      return '<text x="' + x(p.time).toFixed(1) + '" y="' + (bottom + 22) + '" text-anchor="middle" class="tc-axis">' + esc(hhmm(p.time)) + '</text>';
    }).join("");
    var respLabels = points.filter(function (p) { return p.R !== null; }).map(function (p) {
      return '<text x="' + (x(p.time) + 6).toFixed(1) + '" y="' + (yT(p.T !== null ? p.T : 38) - 7).toFixed(1) + '" class="tc-resp">R' + p.R + '</text>';
    }).join("");

    var headers = points.map(function (p) { return "<th>" + esc(hhmm(p.time)) + "</th>"; }).join("");
    var bpCells = points.map(function (p) { return "<td>" + esc(p.BP || "—") + "</td>"; }).join("");
    var wtCells = points.map(function (p) { return "<td>" + (p.weight !== null ? esc(p.weight + " kg") : "—") + "</td>"; }).join("");
    var ioCells = points.map(function (p, i) {
      if (!c.io) return "<td>—</td>";
      return "<td>" + (i === points.length - 1 ? esc("入" + c.io.intake + " / 出" + c.io.output) : "—") + "</td>";
    }).join("");
    var stoolCells = points.map(function () { return "<td>—</td>"; }).join("");

    return '<div class="tempchart-wrap">' +
      '<div class="callout callout-info">演示版体温单 · 模拟数据 · 非医疗器械输出</div>' +
      '<div class="tempchart-legend"><span class="tc-legend-temp">体温</span><span class="tc-legend-pulse">脉搏/心率</span><span class="tc-legend-event">事件</span></div>' +
      '<svg class="tempchart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="体温单趋势图">' +
      grid + eventLayer +
      '<line x1="' + left + '" x2="' + right + '" y1="' + top + '" y2="' + top + '" class="tc-top"></line>' +
      '<line x1="' + left + '" x2="' + right + '" y1="' + bottom + '" y2="' + bottom + '" class="tc-bottom"></line>' +
      '<line x1="' + left + '" x2="' + left + '" y1="' + top + '" y2="' + bottom + '" class="tc-axis-line"></line>' +
      '<line x1="' + right + '" x2="' + right + '" y1="' + top + '" y2="' + bottom + '" class="tc-axis-line"></line>' +
      '<path d="' + tPath + '" class="tc-temp-line"></path>' +
      '<path d="' + pPath + '" class="tc-pulse-line"></path>' +
      tDots + pDots + respLabels + xLabels +
      '</svg>' +
      '<div class="table-wrap"><table class="table tempchart-table"><thead><tr><th>项目</th>' + headers + '</tr></thead><tbody>' +
      '<tr><th>血压（mmHg）</th>' + bpCells + '</tr>' +
      '<tr><th>体重</th>' + wtCells + '</tr>' +
      '<tr><th>出入量</th>' + ioCells + '</tr>' +
      '<tr><th>大便次数</th>' + stoolCells + '</tr>' +
      '</tbody></table></div>' +
      '<div class="muted small" style="margin-top:8px">点击数据点可查看该次记录摘要；时间为模拟病例记录/测量时间。</div>' +
      '</div>';
  }

  window.TempChart = { rows: rows, render: render };
})();
