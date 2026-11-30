/* ============================================================
   确定性护理记录草稿生成器（B 层 · 只读）
   ------------------------------------------------------------
   输入：seed 病例对象（只含事实：关键节点 / 生命体征 / 医嘱 / 检验）
   输出：{ records: [...], gaps: [...] }
   边界：
   - 纯函数、确定性：不读 Date.now / Math.random / localStorage；
   - 只做“事实映射”：观察来自 seed 节点原文，执行来自该时刻有效医嘱；
   - 评价 / 告知 / 签名 / 签名时间一律留空，由护士填写（nurse_fill）；
   - 不生成诊断结论、剂量调整、无 seed 依据的症状或数值；
   - 不插值生命体征：取节点时刻之前最近一条；无则留空并记 gap。
   来源：.dispatch/instruction-34.md §1
   ============================================================ */
(function (root) {
  "use strict";

  var PROVENANCE = {
    SEED: "seed_fact",
    ORDER: "order",
    MEASURE: "measure",
    NURSE: "nurse_fill"
  };

  /* 状态对应的通用护理措施（只列措施名，不写执行结果；由 seed 节点 state 触发） */
  var STATE_MEASURES = {
    S0: ["入院评估"],
    S1: ["监测生命体征"],
    S2: ["出院指导"],
    H1: ["监测生命体征", "活动指导：循序渐进"],
    H2: ["卧床休息", "监测生命体征"],
    H3: ["协助端坐位", "监测生命体征"],
    H4: ["卧床休息", "监测生命体征"],
    A0: ["监测生命体征"],
    A1: ["卧床休息", "心电监护"],
    A2: ["术侧制动", "观察穿刺点及远端循环"],
    A3: ["活动指导：循序渐进"],
    UNKNOWN: []
  };

  function str(v) {
    return v === undefined || v === null ? "" : String(v);
  }

  function parseMs(t) {
    if (!t) return null;
    var s = String(t).replace(" ", "T");
    var ms = new Date(s).getTime();
    return isFinite(ms) ? ms : null;
  }

  function pad3(n) {
    n = String(n);
    while (n.length < 3) n = "0" + n;
    return n;
  }

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function uniq(arr) {
    var seen = {}, out = [];
    (arr || []).forEach(function (x) {
      var k = String(x);
      if (!k || seen[k]) return;
      seen[k] = 1;
      out.push(x);
    });
    return out;
  }

  /* 节点列表：优先 seed.nodes；否则把 events 当作节点（只保留 time + text）。
     不推断、不合并、不排序改写原顺序；仅按时间稳定排序。 */
  function nodesOf(seed) {
    var raw = [];
    if (seed && Array.isArray(seed.nodes) && seed.nodes.length) {
      raw = seed.nodes.map(function (n, i) {
        return {
          id: str(n.id || ("N" + (i + 1))),
          time: str(n.time),
          event: str(n.event !== undefined ? n.event : n.observation),
          finding: str(n.finding),
          report: n.report,
          reported_to: str(n.reported_to),
          report_time: str(n.report_time),
          measures: Array.isArray(n.measures) ? n.measures.map(str).filter(Boolean) : [],
          oxygen: str(n.oxygen),
          skin_catheter: str(n.skin_catheter),
          state: str(n.state),
          vitalsTime: str(n.vitalsTime),
          consciousness: str(n.consciousness),
          _i: i
        };
      });
    } else if (seed && Array.isArray(seed.events)) {
      raw = seed.events.map(function (e, i) {
        return {
          id: "E" + (i + 1),
          time: str(e.time),
          event: str(e.text),
          finding: "",
          report: false,
          reported_to: "",
          report_time: "",
          measures: [],
          oxygen: "",
          skin_catheter: "",
          state: "",
          vitalsTime: "",
          consciousness: "",
          _i: i
        };
      });
    }
    raw.sort(function (a, b) {
      var am = parseMs(a.time), bm = parseMs(b.time);
      if (am === null && bm === null) return a._i - b._i;
      if (am === null) return 1;
      if (bm === null) return -1;
      if (am !== bm) return am - bm;
      return a._i - b._i;
    });
    return raw;
  }

  function historyOf(seed) {
    var h = seed && seed.vitals && Array.isArray(seed.vitals.history) ? seed.vitals.history : [];
    return h.slice().sort(function (a, b) {
      var am = parseMs(a && a.time), bm = parseMs(b && b.time);
      if (am === null && bm === null) return 0;
      if (am === null) return 1;
      if (bm === null) return -1;
      return am - bm;
    });
  }

  /* 最近一条“不晚于节点时刻”的生命体征；不插值、不向前借。 */
  function nearestVitals(seed, time) {
    var ms = parseMs(time);
    if (ms === null) return null;
    var found = null;
    historyOf(seed).forEach(function (h) {
      var hm = parseMs(h && h.time);
      if (hm === null || hm > ms) return;
      found = h;
    });
    return found ? clone(found) : null;
  }

  function activeOrders(seed, time) {
    var ms = parseMs(time);
    if (ms === null) return [];
    return (Array.isArray(seed && seed.orders) ? seed.orders : []).filter(function (o) {
      if (!o) return false;
      var start = parseMs(o.start || o.time);
      var end = parseMs(o.end);
      if (start !== null && start > ms) return false;
      if (end !== null && end < ms) return false;
      return true;
    }).map(function (o) {
      return clone(o);
    });
  }

  function isOxygenOrder(o) {
    return /吸氧|氧疗|鼻导管|面罩给氧/.test(str(o && o.content));
  }

  function orderMeasure(o) {
    var text = str(o.content);
    var route = str(o.route);
    var rate = str(o.rate);
    var tail = [route, rate].filter(Boolean).join(" ");
    return "遵医嘱：" + text + (tail ? "（" + tail + "）" : "");
  }

  function oxygenText(active, node) {
    if (node && node.oxygen) return node.oxygen;
    var oxygen = (active || []).filter(isOxygenOrder)[0];
    return oxygen ? str(oxygen.content) : "";
  }

  function reportTextOf(node) {
    if (node.reported_to) return node.reported_to;
    if (node.report === true) return "医师";
    if (typeof node.report === "string" && node.report.trim()) return node.report.trim();
    return "";
  }

  function vitalsOf(v) {
    if (!v) return { T: "", P: "", R: "", BP: "", SpO2: "" };
    return {
      T: str(v.T !== undefined ? v.T : v.temp),
      P: str(v.P !== undefined ? v.P : v.hr),
      R: str(v.R !== undefined ? v.R : v.rr),
      BP: str(v.BP !== undefined ? v.BP : (v.sbp !== undefined && v.dbp !== undefined ? v.sbp + "/" + v.dbp : "")),
      SpO2: str(v.SpO2 !== undefined ? v.SpO2 : v.spo2)
    };
  }

  function missingFields(rec) {
    var miss = [];
    if (!rec.time) miss.push("time");
    if (!rec.consciousness) miss.push("consciousness");
    var v = rec.vitals || {};
    if (!v.T && !v.P && !v.R && !v.BP && !v.SpO2) miss.push("vitals");
    var o = rec.observation_report || {};
    if (!o.symptom && !o.finding) miss.push("observation_report");
    if (!o.reported_to && (o.symptom || o.finding)) miss.push("reported_to");
    var i = rec.intervention || {};
    if (!(i.nursing_measures || []).length && !(i.orders_executed || []).length) miss.push("intervention");
    if (!rec.evaluation_education.outcome) miss.push("outcome");
    if (!rec.evaluation_education.education) miss.push("education");
    if (!rec.signer) miss.push("signer");
    if (!rec.sign_time && rec.signer) miss.push("sign_time");
    return miss;
  }

  function provenanceOf(rec, flags) {
    return {
      time: PROVENANCE.SEED,
      consciousness: flags.consciousness ? PROVENANCE.SEED : PROVENANCE.NURSE,
      vitals: flags.vitals ? PROVENANCE.SEED : PROVENANCE.NURSE,
      oxygen_therapy: flags.oxygen ? PROVENANCE.ORDER : PROVENANCE.NURSE,
      skin_catheter: flags.skin ? PROVENANCE.SEED : PROVENANCE.NURSE,
      "observation_report.symptom": flags.symptom ? PROVENANCE.SEED : PROVENANCE.NURSE,
      "observation_report.finding": flags.finding ? PROVENANCE.SEED : PROVENANCE.NURSE,
      "observation_report.reported_to": flags.reported ? PROVENANCE.SEED : PROVENANCE.NURSE,
      "observation_report.report_time": flags.reported ? PROVENANCE.SEED : PROVENANCE.NURSE,
      "observation_report.doctor_feedback": PROVENANCE.NURSE,
      "intervention.orders_executed": flags.orders ? PROVENANCE.ORDER : PROVENANCE.NURSE,
      "intervention.nursing_measures": flags.measures ? (flags.explicitMeasures ? PROVENANCE.MEASURE : PROVENANCE.ORDER) : PROVENANCE.NURSE,
      "evaluation_education.outcome": PROVENANCE.NURSE,
      "evaluation_education.education": PROVENANCE.NURSE,
      "evaluation_education.audience": PROVENANCE.NURSE,
      "evaluation_education.understanding": PROVENANCE.NURSE,
      "evaluation_education.family_informed": PROVENANCE.NURSE,
      signer: PROVENANCE.NURSE,
      sign_time: PROVENANCE.NURSE
    };
  }

  function buildRecord(seed, node, index) {
    var active = activeOrders(seed, node.time);
    var v = nearestVitals(seed, node.vitalsTime || node.time);
    var measures = [];
    active.forEach(function (o) {
      measures.push(orderMeasure(o));
    });
    (node.measures || []).forEach(function (m) {
      if (m) measures.push(m);
    });
    if (node.state && STATE_MEASURES[node.state]) {
      STATE_MEASURES[node.state].forEach(function (m) { measures.push(m); });
    }
    measures = uniq(measures);

    var oxygen = oxygenText(active, node);
    var reported = reportTextOf(node);
    var vit = vitalsOf(v);
    var rec = {
      record_id: "REC-D" + pad3(index + 1),
      time: node.time,
      shift: "",
      consciousness: node.consciousness || str(v && v.consciousness),
      vitals: vit,
      oxygen_therapy: oxygen,
      skin_catheter: node.skin_catheter || "",
      observation_report: {
        symptom: node.event || "",
        finding: node.finding || "",
        reported_to: reported,
        report_time: reported ? (node.report_time || node.time) : "",
        doctor_feedback: ""
      },
      intervention: {
        orders_executed: active.map(function (o) {
          return {
            order_id: str(o.id),
            order_text: "遵医嘱：" + str(o.content),
            executed_at: node.time,
            executor: ""
          };
        }),
        nursing_measures: measures
      },
      evaluation_education: {
        outcome: "",
        education: "",
        audience: "",
        understanding: "",
        family_informed: false
      },
      signer: "",
      sign_time: ""
    };
    rec.missing_fields = missingFields(rec);
    rec.provenance = provenanceOf(rec, {
      consciousness: !!rec.consciousness,
      vitals: !!(vit.T || vit.P || vit.R || vit.BP || vit.SpO2),
      oxygen: !!oxygen,
      skin: !!rec.skin_catheter,
      symptom: !!rec.observation_report.symptom,
      finding: !!rec.observation_report.finding,
      reported: !!reported,
      orders: rec.intervention.orders_executed.length > 0,
      measures: measures.length > 0,
      explicitMeasures: (node.measures || []).length > 0
    });
    return rec;
  }

  function draft(caseObj, nodeTime) {
    var seed = caseObj || {};
    var nodes = nodesOf(seed);
    var out = { records: [], gaps: [] };
    if (!nodes.length) {
      out.gaps.push("seed 无关键节点（nodes/events 均为空），无法生成记录");
      return out;
    }
    var picked = nodes;
    if (nodeTime !== undefined && nodeTime !== null && str(nodeTime) !== "") {
      var ms = parseMs(nodeTime);
      var best = null, bestDiff = Infinity;
      nodes.forEach(function (n) {
        var nm = parseMs(n.time);
        if (nm === null) return;
        var diff = Math.abs(nm - ms);
        if (diff < bestDiff) { best = n; bestDiff = diff; }
      });
      picked = best ? [best] : [];
      if (!picked.length) {
        out.gaps.push("未找到时间「" + str(nodeTime) + "」对应节点");
        return out;
      }
    }

    picked.forEach(function (node) {
      var rec = buildRecord(seed, node, nodes.indexOf(node));
      out.records.push(rec);
      if (!rec.observation_report.symptom && !rec.observation_report.finding) {
        out.gaps.push("节点 " + node.time + " 无 seed 观察事实，观察留空（不推断）");
      }
      if (!rec.vitals.T && !rec.vitals.P && !rec.vitals.R && !rec.vitals.BP && !rec.vitals.SpO2) {
        out.gaps.push("节点 " + node.time + " 缺该时刻生命体征（不插值）");
      }
      if (!rec.intervention.orders_executed.length && !rec.intervention.nursing_measures.length) {
        out.gaps.push("节点 " + node.time + " 无有效医嘱/措施");
      }
    });
    out.gaps.push("评价/告知/签名/签名时间留空，由护士填写（nurse_fill）");
    return out;
  }

  function draftRecord(caseObj, nodeTime) {
    var res = draft(caseObj, nodeTime);
    return res.records.length ? res.records[0] : null;
  }

  /* 只读辅助：供测试/审计校验可追溯性使用 */
  function provenanceAt(rec, path) {
    if (!rec || !rec.provenance) return "";
    if (rec.provenance[path]) return rec.provenance[path];
    var parts = String(path).split(".");
    while (parts.length > 1) {
      parts.pop();
      var key = parts.join(".");
      if (rec.provenance[key]) return rec.provenance[key];
    }
    return rec.provenance[parts[0]] || "";
  }

  var API = {
    PROVENANCE: PROVENANCE,
    STATE_MEASURES: STATE_MEASURES,
    draft: draft,
    draftRecord: draftRecord,
    provenanceAt: provenanceAt,
    _internals: {
      nodesOf: nodesOf,
      nearestVitals: nearestVitals,
      activeOrders: activeOrders,
      missingFields: missingFields
    }
  };

  root.RecordDraft = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : (typeof self !== "undefined" ? self : this));
