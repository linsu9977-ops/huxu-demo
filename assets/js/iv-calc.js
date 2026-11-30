/* ============================================================
   输液滴速计算器（纯函数，工具类）
   职责：只做 ml/h 与滴/min 的换算；不产生 finding、不进评测、
         不调整医嘱剂量或速度，不替代护士判断。
   用法：window.IVCalc / require("./iv-calc.js")
   ============================================================ */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.IVCalc = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function positiveNumber(v) {
    if (v === null || v === undefined || String(v).trim() === "") return null;
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : null;
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  /* 每小时输入量（ml/h）= 总量（ml）÷ 时长（h） */
  function mlPerHour(totalMl, hours) {
    var total = positiveNumber(totalMl);
    if (total === null) return { ok: false, reason: "输液总量必须为正数" };
    var h = positiveNumber(hours);
    if (h === null) return { ok: false, reason: "输注时长必须为正数" };
    return { ok: true, value: round1(total / h) };
  }

  /* 每分钟滴数 = ml/h × 滴系数 ÷ 60；滴系数默认 15 滴/ml */
  function dropsPerMin(mlPerHourValue, dropFactor) {
    var rate = mlPerHourValue && typeof mlPerHourValue === "object" && mlPerHourValue.ok
      ? mlPerHourValue.value
      : mlPerHourValue;
    var ml = positiveNumber(rate);
    if (ml === null) return { ok: false, reason: "ml/h 必须为正数" };
    var factor = dropFactor === undefined || dropFactor === null || dropFactor === ""
      ? 15
      : positiveNumber(dropFactor);
    if (factor === null) return { ok: false, reason: "滴系数必须为正数（常用 10/15/20/60）" };
    return { ok: true, value: Math.round(ml * factor / 60) };
  }

  /* 一次算完，便于 UI 使用 */
  function compute(totalMl, hours, dropFactor) {
    var ml = mlPerHour(totalMl, hours);
    if (!ml.ok) return ml;
    var factor = dropFactor === undefined || dropFactor === null || dropFactor === "" ? 15 : Number(dropFactor);
    var gtt = dropsPerMin(ml.value, factor);
    if (!gtt.ok) return gtt;
    return { ok: true, mlPerHour: ml.value, dropsPerMin: gtt.value, dropFactor: factor };
  }

  return {
    mlPerHour: mlPerHour,
    dropsPerMin: dropsPerMin,
    compute: compute
  };
});
