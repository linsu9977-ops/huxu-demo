/* ============================================================
   护理文书智能质控助手 · 纯前端演示版
   轻量图表组件（HTML/CSS，无外部图表库）
   遵循：细条、4px 圆角数据端、直接标注、单一色相、表格视图另附
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * 水平条形图（单一色相，直接标注）
   * items: [{ label, hint, value, display, color, title }]
   * opts:  { max, ariaLabel, showValue }
   */
  function bars(items, opts) {
    opts = opts || {};
    var max = opts.max || 100;
    var aria = opts.ariaLabel || "条形图";
    var html = '<div class="chart" role="img" aria-label="' + esc(aria) + '">';
    items.forEach(function (it) {
      var v = Number(it.value) || 0;
      var w = max ? Math.max(0, Math.min(100, (v / max) * 100)) : 0;
      var color = it.color || "var(--series-1)";
      var display = it.display !== undefined ? it.display : String(it.value);
      html += '<div class="chart-row" title="' + esc(it.title || (it.label + "：" + display)) + '">' +
        '<div class="chart-label"><span class="chart-name">' + esc(it.label) + '</span>' +
        (it.hint ? '<span class="chart-hint">' + esc(it.hint) + '</span>' : '') + '</div>' +
        '<div class="chart-track"><div class="chart-fill" style="width:' + w.toFixed(2) + '%;background:' + color + '"></div></div>' +
        '<div class="chart-value">' + esc(display) + '</div>' +
        '</div>';
    });
    html += "</div>";
    return html;
  }

  /**
   * 比率计量条（单一色相，标签 + 数值）
   */
  function meter(o) {
    o = o || {};
    var max = o.max || 1;
    var v = Number(o.value) || 0;
    var w = max ? Math.max(0, Math.min(100, (v / max) * 100)) : 0;
    var color = o.color || "var(--series-1)";
    return '<div class="meter">' +
      '<div class="meter-head"><span class="meter-label">' + esc(o.label || "") + '</span>' +
      '<span class="meter-value">' + esc(o.display !== undefined ? o.display : v) + '</span></div>' +
      '<div class="meter-track"><div class="meter-fill" style="width:' + w.toFixed(2) + '%;background:' + color + '"></div></div>' +
      (o.hint ? '<div class="meter-hint">' + esc(o.hint) + '</div>' : '') +
      '</div>';
  }

  /**
   * 图例（>=2 个系列时使用）
   * items: [{ label, color }]
   */
  function legend(items) {
    return '<div class="legend">' + items.map(function (it) {
      return '<span class="legend-item"><span class="legend-swatch" style="background:' + esc(it.color) + '"></span>' + esc(it.label) + '</span>';
    }).join("") + '</div>';
  }

  window.Charts = {
    bars: bars,
    meter: meter,
    legend: legend,
    esc: esc
  };
})();
