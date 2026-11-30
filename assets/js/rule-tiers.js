/* ============================================================
   规则分层注册表（tier）
   目的：把「核心文书规则 / 扩展文书规则 / 临床量化规则」分开，
         保证核心评测（49/50）不被扩展与临床规则污染。
   依据：docs/K03-规则分层与去重管道-接口设计.md
   说明：本文件是 tier 映射的外挂表，不改动 rules.index.json 与 qc.js。
   ============================================================ */
(function (root, factory) {
  var data = factory();
  if (typeof module === "object" && module.exports) module.exports = data;
  if (root) root.RULE_TIERS = data;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function seq(prefix, from, to) {
    var out = [];
    for (var i = from; i <= to; i++) out.push(prefix + pad2(i));
    return out;
  }

  // 核心：A01-A09 / N01-N24 / E01-E07 / H01-H05 / P01-P05 / D01-D07 = 57 条
  var core = seq("A", 1, 9)
    .concat(seq("N", 1, 24))
    .concat(seq("E", 1, 7))
    .concat(seq("H", 1, 5))
    .concat(seq("P", 1, 5))
    .concat(seq("D", 1, 7));

  // 扩展：H06-H10 / P06-P10 / N25-N28 = 14 条
  var extension = seq("H", 6, 10).concat(seq("P", 6, 10)).concat(seq("N", 25, 28));

  // 临床量化：C01-C15（规则实现见 clinical-rules.js；不参与 core 评测）
  var clinical = seq("C", 1, 15);

  return {
    version: "1.0.0",
    core: core,
    extension: extension,
    clinical: clinical,
    nonCore: extension.concat(clinical)
  };
});