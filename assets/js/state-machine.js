/* ============================================================
   护理程序 · 病程状态机（只读推断）
   ------------------------------------------------------------
   定位：只根据病例已有证据（events / 护理记录 / 生命体征 /
   检验 / 手术记录 / io24）推断“当前处于哪一阶段”。
   边界：
   - 纯函数、只读：不写病例、不写 localStorage、不产生 finding；
   - 不进入 qc / eval / finding-pipeline，不改变任何质控规则；
   - 缺数据时不猜，返回 UNKNOWN 并在 gaps 里写明缺什么。
   状态定义来源：.dispatch/instruction-25.md §1
   ============================================================ */
(function (root) {
  "use strict";

  var STATES = {
    S0: { label: "入院评估期", level: "stage", priority: 0 },
    S1: { label: "住院观察期", level: "stage", priority: 0 },
    S2: { label: "出院/转归期", level: "stage", priority: 0 },
    H4: { label: "心源性休克", level: "substate", priority: 1 },
    H3: { label: "急性肺水肿", level: "substate", priority: 2 },
    A1: { label: "胸痛发作期", level: "substate", priority: 3 },
    H2: { label: "心衰失代偿", level: "substate", priority: 4 },
    A2: { label: "PCI 术后观察期", level: "substate", priority: 5 },
    A3: { label: "再灌注后恢复期", level: "substate", priority: 6 },
    H1: { label: "心衰稳定期", level: "substate", priority: 7 },
    A0: { label: "稳定观察期", level: "substate", priority: 8 },
    UNKNOWN: { label: "无法判定", level: "unknown", priority: 99 }
  };

  var H3_TERMS = ["端坐呼吸", "端坐", "粉红泡沫痰", "粉红色泡沫痰", "不能平卧", "夜间阵发性"];
  var H2_TERMS = ["水肿加重", "气促加重", "活动后气促"];
  var H4_TEXT_TERMS = ["末梢湿冷", "皮肤花斑", "意识改变", "少尿"];
  var CHEST_TERMS = ["胸痛", "胸闷"];
  var CHEST_RESOLVED_RE = /无胸痛|无胸闷|较前缓解|明显缓解|休息后缓解/;

  function isArr(v) { return Object.prototype.toString.call(v) === "[object Array]"; }
  function str(v) { return v === undefined || v === null ? "" : String(v); }
  function num(v) {
    if (v === undefined || v === null || v === "") return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function normalizeISO(v) {
    var s = str(v).trim();
    if (!s) return "";
    return s.indexOf(" ") > 0 && s.indexOf("T") < 0 ? s.replace(" ", "T") : s;
  }
  function parseTime(v) {
    var s = normalizeISO(v);
    if (!s) return null;
    var ms = new Date(s).getTime();
    return isFinite(ms) ? ms : null;
  }
  function fmtShort(v) {
    var ms = parseTime(v);
    if (ms === null) return str(v);
    var d = new Date(ms);
    return pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function quote(text, max) {
    var s = str(text).replace(/\s+/g, " ").trim();
    if (!s) return "";
    return s.length > (max || 28) ? s.slice(0, max || 28) + "…" : s;
  }
  function firstTerm(text, terms) {
    var s = str(text);
    for (var i = 0; i < terms.length; i++) {
      if (s.indexOf(terms[i]) >= 0) return terms[i];
    }
    return "";
  }
  function docsOf(c) { return (c && c.documents) || {}; }
  function recordsOf(c) {
    var nd = docsOf(c).nursing;
    return nd && isArr(nd.records) ? nd.records : [];
  }
  function eventsOf(c) { return c && isArr(c.events) ? c.events : []; }
  function scenarioOf(c) { return str(c && c.scenario).toUpperCase(); }
  function isHF(c) { return scenarioOf(c) === "HF"; }
  function isAcsOrChd(c) {
    var s = scenarioOf(c);
    if (s === "PCI" || s === "CHD" || s === "ACS") return true;
    return /心肌梗死|心梗|STEMI|NSTEMI|心绞痛|冠心病|冠状动脉粥样硬化|胸痛/.test(str(c && c.diagnosis));
  }

  function collectTimes(c) {
    var map = {};
    var list = [];
    function add(v) {
      var ms = parseTime(v);
      if (ms === null) return;
      if (map[ms] !== undefined) return;
      map[ms] = list.length;
      list.push({ ms: ms, iso: normalizeISO(v) });
    }
    add(c && c.admission);
    eventsOf(c).forEach(function (e) { if (e) add(e.time); });
    recordsOf(c).forEach(function (r) { if (r) add(r.time); });
    var hist = c && c.vitals && isArr(c.vitals.history) ? c.vitals.history : [];
    hist.forEach(function (h) { if (h) add(h.time); });
    if (c && c.vitals && c.vitals.latest) add(c.vitals.latest.time);
    if (c && c.procedure) add(c.procedure.time);
    list.sort(function (a, b) { return a.ms - b.ms; });
    return list;
  }

  function documentTime(c) {
    var dis = docsOf(c).discharge;
    if (!dis) return null;
    var ms = parseTime(dis.fields && dis.fields.recordedAt);
    return ms;
  }

  function measurementList(c) {
    var out = [];
    function push(time, src, values, label) {
      var ms = parseTime(time);
      if (ms === null) return;
      var spo2 = num(values.spo2);
      var rr = num(values.rr);
      var sbp = num(values.sbp);
      var dbp = num(values.dbp);
      var weight = num(values.weight);
      var bp = str(values.BP);
      if (bp && (sbp === null || dbp === null)) {
        var m = bp.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
        if (m) { sbp = num(m[1]); dbp = num(m[2]); }
      }
      if (spo2 === null && rr === null && sbp === null && weight === null) return;
      out.push({ ms: ms, iso: normalizeISO(time), spo2: spo2, rr: rr, sbp: sbp, dbp: dbp, weight: weight, src: src, label: label || "" });
    }
    recordsOf(c).forEach(function (r) {
      if (!r || !r.vitals) return;
      var rv = r.vitals;
      push(r.time, "record", {
        spo2: rv.spo2 !== undefined ? rv.spo2 : rv.SpO2,
        rr: rv.rr !== undefined ? rv.rr : rv.R,
        sbp: rv.sbp !== undefined ? rv.sbp : rv.SBP,
        dbp: rv.dbp !== undefined ? rv.dbp : rv.DBP,
        weight: rv.weight,
        BP: rv.BP
      }, r.record_id || "");
    });
    var hist = c && c.vitals && isArr(c.vitals.history) ? c.vitals.history : [];
    hist.forEach(function (h) {
      if (!h) return;
      push(h.time, "history", {
        spo2: h.spo2, rr: h.rr, sbp: h.sbp, dbp: h.dbp, weight: h.weight, BP: h.BP
      }, "");
    });
    if (c && c.vitals && c.vitals.latest) {
      var lv = c.vitals.latest;
      push(lv.time, "latest", {
        spo2: lv.spo2, rr: lv.rr, sbp: lv.sbp, dbp: lv.dbp, weight: lv.weight, BP: lv.BP
      }, "");
    }
    out.sort(function (a, b) { return a.ms - b.ms; });
    return out;
  }

  function latestMeasurement(measurements, ms) {
    var found = null;
    measurements.forEach(function (m) { if (m.ms <= ms) found = m; });
    return found;
  }

  function previousMeasurement(measurements, ms) {
    var found = null;
    measurements.forEach(function (m) { if (m.ms < ms) found = m; });
    return found;
  }

  function weightGainWithin3Days(measurements, ms) {
    var current = null;
    measurements.forEach(function (m) { if (m.ms <= ms && m.weight !== null) current = m; });
    if (!current) return null;
    var base = null;
    measurements.forEach(function (m) {
      if (m.ms > ms || m.weight === null || m === current) return;
      if (ms - m.ms > 3 * 86400000) return;
      if (current.weight - m.weight >= 2) {
        if (!base || (current.weight - m.weight) > (current.weight - base.weight)) base = m;
      }
    });
    if (!base) return null;
    return { gain: Math.round((current.weight - base.weight) * 10) / 10, current: current, base: base };
  }

  function textUnits(c, ms) {
    var units = [];
    recordsOf(c).forEach(function (r) {
      if (!r) return;
      var t = parseTime(r.time);
      if (t === null || t > ms) return;
      var obs = r.observation_report || {};
      var ev = r.evaluation_education || {};
      var text = [obs.symptom, obs.finding, ev.outcome].map(str).join("；");
      if (text.trim()) units.push({ ms: t, iso: normalizeISO(r.time), kind: "记录", text: text, recordId: r.record_id || "" });
    });
    eventsOf(c).forEach(function (e) {
      if (!e) return;
      var t = parseTime(e.time);
      if (t === null || t > ms) return;
      if (str(e.text).trim()) units.push({ ms: t, iso: normalizeISO(e.time), kind: "事件", text: str(e.text), recordId: "" });
    });
    units.sort(function (a, b) { return a.ms - b.ms; });
    return units;
  }

  function allTextBefore(c, ms) {
    return textUnits(c, ms).map(function (u) { return u.text; }).join(" ").replace(/\s+/g, " ").trim();
  }

  function matchedTerms(text, terms) {
    var out = [];
    terms.forEach(function (t) {
      if (str(text).indexOf(t) < 0) return;
      if (out.some(function (x) { return x.indexOf(t) >= 0; })) return;
      out.push(t);
    });
    return out;
  }

  function lastTermUnit(units, terms) {
    var found = null;
    var termList = [];
    units.forEach(function (u) {
      var hit = matchedTerms(u.text, terms);
      if (hit.length) { found = u; termList = hit; }
    });
    return { unit: found, termList: termList };
  }

  function unitEvidence(hit) {
    if (!hit || !hit.termList || !hit.termList.length) return "文本记录";
    var label = hit.termList.slice(0, 3).join("、");
    if (!hit.unit) return "文本记录「" + label + "」";
    return hit.unit.kind + " " + fmtShort(hit.unit.iso) + "「" + label + "」";
  }

  function urine24(c) {
    var io24 = c && c.io24;
    if (io24 && num(io24.urine) !== null) {
      var h = num(io24.hours);
      var value = num(io24.urine);
      var complete = h === null || h >= 24;
      return {
        value: complete ? value : Math.round(value * 24 / h),
        raw: value,
        hours: h,
        complete: complete,
        source: "io24"
      };
    }
    var io = c && c.io;
    if (io && num(io.urine) !== null && num(io.hours)) {
      return {
        value: Math.round(num(io.urine) * 24 / num(io.hours)),
        raw: num(io.urine),
        hours: num(io.hours),
        complete: num(io.hours) >= 24,
        source: "io"
      };
    }
    return null;
  }

  function bnpEvidence(c) {
    var bnp = c && c.labs && c.labs.bnp;
    if (!bnp || num(bnp.value) === null) return null;
    if (str(bnp.flag) !== "high") return null;
    return "BNP " + bnp.value + (bnp.unit ? bnp.unit : "") + "（高于参考）";
  }

  function stateEntry(code, iso, evidence, confidence, extra) {
    var meta = STATES[code] || STATES.UNKNOWN;
    var entry = {
      time: iso || null,
      state: code,
      label: meta.label,
      evidence: evidence && evidence.length ? evidence : ["无法判定"],
      confidence: confidence
    };
    if (extra) {
      Object.keys(extra).forEach(function (k) { entry[k] = extra[k]; });
    }
    return entry;
  }

  function substateAt(c, ms, stateTimes) {
    var measurements = measurementList(c);
    var current = latestMeasurement(measurements, ms);
    var previous = current ? previousMeasurement(measurements, current.ms) : null;
    var text = allTextBefore(c, ms);
    var units = textUnits(c, ms);
    var hits = [];

    /* H4 心源性休克：低血压/骤降 + 少尿或低灌注文本 */
    var sbpHit = "";
    if (current && current.sbp !== null) {
      if (current.sbp < 90) sbpHit = "SBP " + current.sbp + " mmHg（<90）";
      else if (previous && previous.sbp !== null && current.sbp <= previous.sbp - 40) {
        sbpHit = "SBP 较前次 " + previous.sbp + "→" + current.sbp + " mmHg（下降 ≥40）";
      }
    }
    var perfusionHit = firstTerm(text, H4_TEXT_TERMS);
    var u24 = urine24(c);
    var oliguriaHit = "";
    if (u24 && u24.value < 400) {
      oliguriaHit = "24h 尿量约 " + u24.value + " ml（<400 ml）" + (u24.complete ? "" : "，按 " + u24.hours + "h 折算");
    }
    if (sbpHit && (perfusionHit || oliguriaHit)) {
      hits.push({
        code: "H4",
        evidence: [
          sbpHit,
          perfusionHit ? unitEvidence(lastTermUnit(units, H4_TEXT_TERMS)) : oliguriaHit
        ]
      });
    }

    /* H3 急性肺水肿：端坐呼吸/粉红泡沫痰等 + 低氧或呼吸急促 */
    var h3Term = firstTerm(text, H3_TERMS);
    if (h3Term) {
      var h3Evidence = [unitEvidence(lastTermUnit(units, H3_TERMS))];
      var h3Measured = false;
      if (current && current.spo2 !== null && current.spo2 < 90) {
        h3Evidence.push("SpO₂ " + current.spo2 + "%（<90%）");
        h3Measured = true;
      }
      if (current && current.rr !== null && current.rr > 28) {
        h3Evidence.push("R " + current.rr + " 次/分（>28）");
        h3Measured = true;
      }
      if (h3Measured) hits.push({ code: "H3", evidence: h3Evidence });
    }

    /* A1 胸痛发作期：当前时间点有活跃的胸痛/胸闷文本（排除“已缓解”） */
    if (isAcsOrChd(c)) {
      var lastChest = null;
      units.forEach(function (u) {
        if (firstTerm(u.text, CHEST_TERMS)) lastChest = u;
      });
      if (lastChest && lastChest.ms === ms && !CHEST_RESOLVED_RE.test(lastChest.text) && !/缓解/.test(lastChest.text)) {
        hits.push({
          code: "A1",
          evidence: [lastChest.kind + " " + fmtShort(lastChest.iso) + "「" + quote(lastChest.text, 24) + "」", "场景：ACS/CHD"]
        });
      }
    }

    /* H2 心衰失代偿：体重 3 天内↑≥2kg / BNP 高 / 文本失代偿（限 HF 场景） */
    if (isHF(c)) {
      var h2Evidence = [];
      var gain = weightGainWithin3Days(measurements, ms);
      if (gain) {
        h2Evidence.push("体重 " + gain.base.weight + "→" + gain.current.weight + " kg（3 天内 ↑" + gain.gain + " kg）");
      }
      var bnp = bnpEvidence(c);
      if (bnp) h2Evidence.push(bnp);
      var h2Term = firstTerm(text, H2_TERMS);
      if (h2Term) h2Evidence.push(unitEvidence(lastTermUnit(units, H2_TERMS)));
      if (h2Evidence.length) hits.push({ code: "H2", evidence: h2Evidence });
    }

    /* A2 / A3 PCI 术后 */
    if (c && c.procedure && parseTime(c.procedure.time) !== null) {
      var procMs = parseTime(c.procedure.time);
      var procShort = fmtShort(c.procedure.time);
      if (procMs <= ms) {
        if (ms <= procMs + 24 * 3600000) {
          hits.push({ code: "A2", evidence: ["PCI " + procShort + " 后 24h 内（判定 " + fmtShort(new Date(ms).toISOString()) + "）"] });
        } else {
          hits.push({ code: "A3", evidence: ["PCI " + procShort + " 后超过 24h（判定 " + fmtShort(new Date(ms).toISOString()) + "）"] });
        }
      }
    }

    if (!hits.length) {
      if (isHF(c)) {
        return { code: "H1", evidence: ["心衰场景；无失代偿、肺水肿、休克证据"], confidence: 0.55 };
      }
      return { code: "A0", evidence: ["非心衰场景；无急性状态证据"], confidence: 0.5 };
    }
    hits.sort(function (a, b) { return STATES[a.code].priority - STATES[b.code].priority; });
    var top = hits[0];
    var confidence = top.code === "H3" ? 0.95 : top.code === "H4" ? 0.9 : top.code === "A2" ? 0.85 : top.code === "A1" ? 0.75 : 0.8;
    return { code: top.code, evidence: top.evidence, confidence: confidence };
  }

  function inferAt(c, point) {
    var ms = point.ms;
    var iso = point.iso;
    var records = recordsOf(c).filter(function (r) {
      var t = parseTime(r && r.time);
      return t !== null && t <= ms;
    });
    var admissionMs = parseTime(c && c.admission);
    var dischargeMs = documentTime(c);
    var stage = "";
    var stageEvidence = [];

    if (records.length > 0) {
      stage = "S1";
      stageEvidence.push("护理记录 " + records.length + " 条（首条 " + fmtShort(records[0].time) + "）");
    } else if (admissionMs !== null && admissionMs <= ms) {
      stage = "S0";
      stageEvidence.push("入院事件 " + fmtShort(c.admission) + " 已存在；尚无护理记录");
    } else {
      return stateEntry("UNKNOWN", iso, ["缺少入院时间与护理记录，无法判定阶段"], 0, {
        gaps: ["缺少入院时间或护理记录"]
      });
    }

    if (dischargeMs !== null && dischargeMs <= ms) {
      stage = "S2";
      stageEvidence = ["出院/转归文书 " + fmtShort(docsOf(c).discharge.fields.recordedAt) + " 已存在"];
    }

    if (stage === "S0" || stage === "S2") {
      var subS = substateAt(c, ms, null);
      var extra = {};
      if (subS && subS.code && ["H1", "A0"].indexOf(subS.code) < 0) extra.substate = subS.code;
      return stateEntry(stage, iso, stageEvidence, 0.9, extra);
    }

    var sub = substateAt(c, ms, null);
    if (sub && sub.code) {
      return stateEntry(sub.code, iso, sub.evidence, sub.confidence);
    }
    return stateEntry(stage, iso, stageEvidence, 0.88);
  }

  function gapsFor(c) {
    var gaps = [];
    var records = recordsOf(c);
    var events = eventsOf(c);
    var measurements = measurementList(c);
    if (!c || !str(c.admission)) gaps.push("缺少入院时间，无法判定入院评估期");
    if (!records.length) gaps.push("无护理记录，无法判定住院后继状态");
    if (!measurements.length) gaps.push("缺少生命体征记录，无法判定低氧、低血压或体重变化");
    var u24 = urine24(c);
    if (!c || !c.io24) {
      if (u24 && u24.source === "io") {
        gaps.push("无 io24 完整记录，无法判定 24h 少尿；已按本时段尿量折算参考（" + u24.raw + "ml/" + u24.hours + "h）");
      } else {
        gaps.push("缺少 io24/尿量数据，无法判定少尿（不推断心源性休克）");
      }
    } else if (!u24.complete) {
      gaps.push("io24 记录不足 24 小时，无法完整判定 24h 少尿");
    }
    if (isHF(c) && !(c && c.labs && c.labs.bnp && num(c.labs.bnp.value) !== null)) {
      gaps.push("无 BNP 结果，心衰失代偿判定未使用 BNP");
    }
    if (!events.length) gaps.push("无病程事件记录，仅依据护理记录推断");
    if (isAcsOrChd(c) && !(c && c.procedure)) gaps.push("无 PCI 记录，无法判定术后观察期/再灌注恢复期");
    if (!docsOf(c).discharge) gaps.push("无出院指导文书，未进入出院/转归期");
    return gaps;
  }

  function infer(caseObj, options) {
    options = options || {};
    if (!caseObj || typeof caseObj !== "object") {
      return {
        timeline: [],
        current: stateEntry("UNKNOWN", null, ["缺少病例数据，无法判定"], 0),
        gaps: ["缺少病例数据，无法判定"]
      };
    }
    var times = collectTimes(caseObj);
    var gaps = gapsFor(caseObj);
    if (!times.length) {
      return {
        timeline: [],
        current: stateEntry("UNKNOWN", null, ["缺少可判定时间点（events/records/vitals/procedure 均为空）"], 0),
        gaps: gaps.concat(["缺少可判定时间点（events/records/vitals/procedure 均为空）"])
      };
    }

    var timeline = [];
    times.forEach(function (point) {
      var entry = inferAt(caseObj, point);
      var last = timeline[timeline.length - 1];
      if (last && last.state === entry.state) return;
      timeline.push(entry);
    });

    var current = timeline[timeline.length - 1];
    if (options.now !== undefined && options.now !== null) {
      var nowMs = parseTime(options.now);
      if (nowMs !== null) {
        var eligible = null;
        timeline.forEach(function (e) {
          var t = parseTime(e.time);
          if (t !== null && t <= nowMs) eligible = e;
        });
        if (eligible) current = eligible;
        else current = stateEntry("UNKNOWN", normalizeISO(options.now), ["虚拟当前时间早于全部证据时间，无法判定"], 0);
      }
    }

    return { timeline: timeline, current: current, gaps: gaps };
  }

  var API = {
    STATES: STATES,
    infer: infer,
    /* 只读辅助：供测试/页面展示使用，不参与状态判定 */
    _internals: {
      collectTimes: collectTimes,
      urine24: urine24,
      parseTime: parseTime
    }
  };

  root.StateMachine = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : (typeof self !== "undefined" ? self : this));
