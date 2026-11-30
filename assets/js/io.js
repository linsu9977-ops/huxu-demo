/* ============================================================
   出入量 · 单时段汇总与记录原文只读对照
   说明：不扩展 case.io；不生成班次/24h 汇总；不改 N09/N10。
   ============================================================ */
(function () {
  "use strict";

  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function n(v) {
    var x = Number(v);
    return isFinite(x) ? x : null;
  }
  function val(v) { return v === null || v === undefined ? "—" : v; }
  function ml(v) { return v === null || v === undefined ? "—" : v + " ml"; }

  function recordsOf(c) {
    return (c && c.documents && c.documents.nursing && Array.isArray(c.documents.nursing.records))
      ? c.documents.nursing.records : [];
  }

  function recordRows(c) {
    var rows = [];
    recordsOf(c).forEach(function (r) {
      var fields = [
        { key: "evaluation_education.outcome", label: "outcome", text: r.evaluation_education && r.evaluation_education.outcome },
        { key: "observation_report.symptom", label: "symptom", text: r.observation_report && r.observation_report.symptom }
      ];
      fields.forEach(function (f) {
        if (!f.text) return;
        String(f.text).split(/[。；\n]/).map(function (x) { return x.trim(); }).forEach(function (part) {
          if (!part) return;
          if (/尿量|出入量|\d+(?:\.\d+)?\s*ml/i.test(part)) {
            rows.push({ recordId: r.record_id || "—", time: r.time || "", field: f.label, text: part });
          }
        });
      });
    });
    return rows;
  }

  function recordCompareHTML(c, io) {
    var rows = recordRows(c);
    var body;
    if (!rows.length) {
      body = '<tr><td colspan="4" class="muted">无对应表述</td></tr>';
    } else {
      body = rows.map(function (r) {
        return '<tr><td class="mono">' + esc(r.time) + '<br>' + esc(r.recordId) + '</td>' +
          '<td>' + esc(r.field) + '</td>' +
          '<td>' + esc(r.text) + '</td>' +
          '<td>' + esc("入量 " + val(io.intake) + " / 出量 " + val(io.output) + " / 尿量 " + val(io.urine)) + ' ml</td></tr>';
      }).join("");
    }
    return '<section class="card" style="margin-top:12px" data-io-records><div class="card-head"><div><div class="eyebrow">只读对照</div><h2>记录表述 vs 本时段汇总值</h2></div>' +
      '<span class="badge badge-neutral">' + rows.length + ' 条</span></div>' +
      '<div class="table-wrap"><table class="table" data-io-table><thead><tr><th>记录</th><th>字段</th><th>记录原文</th><th>本时段汇总值</th></tr></thead><tbody>' +
      body + '</tbody></table></div>' +
      '<div class="muted small" style="margin-top:8px">口径可能不同，仅作对照，不做判定；尿量/出入量矛盾仍由已有 N09/N10 规则判定。</div></section>';
  }

  function render(c) {
    var io = c && c.io;
    if (!io) {
      return '<div class="io-view"><div class="callout callout-warn" data-io-empty>该病例暂无出入量记录</div></div>';
    }
    var intake = n(io.intake), output = n(io.output), urine = n(io.urine), total = n(io.total), hours = n(io.hours);
    var other = output !== null && urine !== null ? output - urine : null;
    var expected = intake !== null && output !== null ? intake + output : null;
    var balance = intake !== null && output !== null ? intake - output : null;
    var diff = total !== null && expected !== null ? total - expected : null;
    var mismatch = diff !== null && Math.abs(diff) > 10;
    var totalClass = mismatch ? "io-mismatch" : "";
    var totalNote = mismatch
      ? "与 N10 判定一致：N10 会提示“出入量合计与分项不一致”；本视图不改数值。"
      : "与 N10 判定一致：在 N10 容差（±10ml）内，不提示；本视图不改数值。";
    var top = "本时段为 " + val(hours) + " 小时，不等于 24 小时；本视图为模拟数据，非医疗器械输出";

    return '<div class="io-view">' +
      '<div class="callout callout-info" data-io-top>' + esc(top) + '</div>' +
      '<section class="card"><div class="card-head"><div><div class="eyebrow">单时段汇总</div><h2>' + esc(io.period || "—") + '</h2></div>' +
      '<span class="badge badge-neutral">' + val(hours) + ' 小时</span></div>' +
      '<div class="table-wrap"><table class="table" data-io-summary><tbody>' +
      '<tr><th>时段原文</th><td data-io-field="period">' + esc(io.period || "—") + '</td></tr>' +
      '<tr><th>本时段</th><td data-io-field="hours">' + val(hours) + ' 小时</td></tr>' +
      '<tr><th>入量合计</th><td data-io-field="intake">' + ml(intake) + '</td></tr>' +
      '<tr><th>出量合计</th><td data-io-field="output">' + ml(output) + '</td></tr>' +
      '<tr><th>尿量</th><td data-io-field="urine">' + ml(urine) + '</td></tr>' +
      '<tr><th>其他出量（未分类）</th><td data-io-field="other">' + ml(other) + '<span class="muted small"> · 其他出量（未分类）= output − urine，未擅自命名引流/其他</span></td></tr>' +
      '<tr class="' + totalClass + '"><th>total（原值）</th><td data-io-field="total">' + ml(total) + '</td></tr>' +
      '<tr class="' + totalClass + '"><th>分项之和 intake + output</th><td data-io-field="expected">' + ml(expected) + '</td></tr>' +
      '<tr><th>一致性</th><td data-io-field="consistency">' + esc(totalNote) + '</td></tr>' +
      '<tr><th>净平衡（视图派生，未写入数据）</th><td data-io-field="balance">' + ml(balance) + '</td></tr>' +
      '<tr><th>大便次数</th><td data-io-field="stool">— <span class="muted small">当前数据模型无此字段</span></td></tr>' +
      '</tbody></table></div></section>' +
      recordCompareHTML(c, io) +
      '</div>';
  }

  window.IoView = { render: render, recordRows: recordRows };
})();
