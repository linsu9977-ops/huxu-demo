/* ============================================================
   护理诊断建议引擎（逻辑层，只做“建议”，不自动确认）
   输入：病例对象（只读，不读写 localStorage，不修改病例）
   输出：[{ id, reason, source, page }]
   规则来源：.dispatch/instruction-12.md §2
   注意：本引擎不是质控规则，不参与 core / extension / clinical 评测。
   ============================================================ */
(function (root) {
  "use strict";

  var DIAGNOSES = root.DIAGNOSES || [];
  var BY_ID = {};
  DIAGNOSES.forEach(function (d) { BY_ID[d.id] = d; });

  function isArr(v) { return Object.prototype.toString.call(v) === "[object Array]"; }
  function str(v) { return v === undefined || v === null ? "" : String(v); }
  function num(v) {
    if (v === undefined || v === null || v === "") return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function firstMatch(text, terms) {
    var s = str(text);
    for (var i = 0; i < terms.length; i++) {
      if (s.indexOf(terms[i]) >= 0) return terms[i];
    }
    return "";
  }
  function joinParts(parts) {
    return parts.filter(function (p) { return p; }).join("；");
  }

  function docsOf(c) {
    return (c && c.documents) || {};
  }

  function eventsText(c) {
    return (isArr(c && c.events) ? c.events : []).map(function (e) {
      return str(e && e.text);
    }).join(" ");
  }

  function ordersText(c) {
    return (isArr(c && c.orders) ? c.orders : []).map(function (o) {
      return str(o && o.content);
    }).join(" ");
  }

  function educationText(c) {
    var doc = docsOf(c).education;
    if (!doc) return "";
    var f = doc.fields || {};
    return [f.topic, f.content, f.understanding].map(str).join(" ");
  }

  function docText(doc) {
    if (!doc) return "";
    var parts = [];
    var f = doc.fields || {};
    Object.keys(f).forEach(function (k) {
      var v = f[k];
      if (typeof v === "string") parts.push(v);
    });
    if (isArr(doc.records)) {
      doc.records.forEach(function (r) {
        if (!r) return;
        var obs = r.observation_report || {};
        var inter = r.intervention || {};
        var ev = r.evaluation_education || {};
        parts.push(str(obs.symptom), str(obs.finding), str(obs.reported_to), str(obs.doctor_feedback));
        parts.push(str(inter.orders_executed), isArr(inter.nursing_measures) ? inter.nursing_measures.join(" ") : str(inter.nursing_measures));
        parts.push(str(ev.outcome), str(ev.education));
      });
    }
    return parts.join(" ");
  }

  function allText(c) {
    if (!c) return "";
    var docs = docsOf(c);
    var parts = [
      str(c.diagnosis), str(c.chiefComplaint), str(c.edema),
      eventsText(c), ordersText(c),
      docText(docs.admission), docText(docs.nursing), docText(docs.education), docText(docs.discharge)
    ];
    return parts.join(" ");
  }

  function latestVitals(c) {
    return c && c.vitals && c.vitals.latest ? c.vitals.latest : null;
  }

  function nyhaLevel(c) {
    var a = c && c.assessments;
    if (!a || a.nyha === undefined || a.nyha === null || a.nyha === "" || a.nyha === "—") return null;
    var v = str(a.nyha).replace(/\s*级\s*$/, "").trim();
    return ["I", "II", "III", "IV"].indexOf(v) >= 0 ? v : null;
  }

  function bradenScore(c) {
    return c && c.assessments ? num(c.assessments.braden) : null;
  }

  function nrsScore(c) {
    return c && c.assessments ? num(c.assessments.nrs2002) : null;
  }

  function potassium(c) {
    return c && c.labs ? c.labs.potassium : null;
  }

  function ioBalance(c) {
    var io = c && c.io24 ? c.io24 : (c && c.io ? c.io : null);
    if (!io) return null;
    var intake = num(io.intake), output = num(io.output);
    if (intake === null || output === null) return null;
    return { period: c.io24 ? "24 小时" : "本时段", intake: intake, output: output, diff: intake - output };
  }

  /* 病例分组：
     data.js 只有 HF / PCI 两种 scenario；教材却是 HF / CHD / ACS 三组。
     因此 CHD 与 ACS 由诊断文本区分（心肌梗死类→ACS，其余心绞痛/冠心病→CHD）。
     该映射只在本引擎内使用，不改动病例数据。 */
  function groupOf(c) {
    if (!c) return null;
    var s = str(c.scenario).toUpperCase();
    if (s === "HF") return "HF";
    if (s === "CHD") return "CHD";
    if (s === "ACS") return "ACS";
    var d = [str(c.diagnosis), str(c.chiefComplaint), eventsText(c)].join(" ");
    if (/心肌梗死|心梗|STEMI|NSTEMI/i.test(d)) return "ACS";
    if (s === "PCI" || /心绞痛|冠心病|冠状动脉粥样硬化/.test(d)) return "CHD";
    return null;
  }

  function stayDays(c) {
    if (!c) return null;
    var times = [];
    if (c.admission) times.push(str(c.admission));
    if (isArr(c.events)) c.events.forEach(function (e) { if (e && e.time) times.push(str(e.time)); });
    if (isArr(c.vitals && c.vitals.history)) c.vitals.history.forEach(function (v) { if (v && v.time) times.push(str(v.time)); });
    var docs = docsOf(c);
    Object.keys(docs).forEach(function (k) {
      var doc = docs[k];
      if (isArr(doc && doc.records)) doc.records.forEach(function (r) { if (r && r.time) times.push(str(r.time)); });
    });
    var min = Infinity, max = -Infinity;
    times.forEach(function (t) {
      var ts = new Date(t).getTime();
      if (!isNaN(ts)) { min = Math.min(min, ts); max = Math.max(max, ts); }
    });
    if (!isFinite(min) || !isFinite(max)) return null;
    return (max - min) / 86400000;
  }

  function suggest(c) {
    var out = [];
    var seen = {};
    var group = groupOf(c);
    if (!group) return out;

    function add(id, reason) {
      var d = BY_ID[id];
      if (!d || seen[id] || !reason) return;
      seen[id] = true;
      out.push({ id: id, reason: reason, source: d.source, page: d.page });
    }

    var text = allText(c);
    var events = eventsText(c);
    var orders = ordersText(c);
    var edu = educationText(c);
    var v = latestVitals(c);
    var nyha = nyhaLevel(c);
    var braden = bradenScore(c);
    var nrs = nrsScore(c);
    var k = potassium(c);

    /* 健康教育完成度：HF/CHD/ACS 共用（逻辑判定，不改诊断知识）。 */
    var eduDoc = docsOf(c).education;
    var eduIncomplete = !eduDoc || str(eduDoc.status) !== "submitted";
    var eduLacksRisk = edu.indexOf("危险因素") < 0 && edu.indexOf("诱发因素") < 0;

    /* PCI/动脉穿刺风险（出血/感染）：CHD 与 ACS 共用同一证据链。 */
    function addPciRisks() {
      var pciEvidence = firstMatch(str(c.diagnosis) + " " + events + " " + text, ["PCI", "支架", "穿刺", "经皮冠状动脉介入"]);
      var daptTerm = firstMatch(orders, ["双联抗血小板", "阿司匹林", "氯吡格雷", "替格瑞洛", "抗凝", "肝素"]);
      if (pciEvidence || daptTerm) {
        add("DO-16", joinParts([
          pciEvidence ? "病例含「" + pciEvidence + "」" : "",
          daptTerm ? "医嘱含「" + daptTerm + "」" : "",
          /穿刺/.test(str(c.diagnosis) + " " + text) ? "记录含动脉穿刺" : ""
        ]));
      }
      var infectionTerm = firstMatch(str(c.diagnosis) + " " + text, ["留置针", "导管", "穿刺", "糖尿病"]);
      if (infectionTerm && (pciEvidence || /留置针|导管|穿刺/.test(str(c.diagnosis) + " " + text))) {
        add("DO-17", "病例/记录含「" + infectionTerm + "」");
      }
    }

    /* 跌倒风险：只由 seed 可见事实触发（年龄 / 利尿剂 / 跌倒史 / 步态 / 头晕）。
       不推断未记录的风险因素；建议仍由护士在页面勾选确认。 */
    function addFallRisk() {
      var ageN = num(c.age);
      var diureticOrder = isArr(c.orders) ? c.orders.filter(function (o) {
        return /呋塞米|托拉塞米|氢氯噻嗪|吲达帕胺/.test(str(o && o.content));
      })[0] : null;
      var fallTerm = firstMatch(text + " " + events, ["跌倒史", "步态不稳", "头晕", "晕厥", "跌倒"]);
      if ((ageN !== null && ageN >= 70) || diureticOrder || fallTerm) {
        add("DO-18", joinParts([
          ageN !== null && ageN >= 70 ? "年龄 " + ageN + " 岁（≥70）" : "",
          diureticOrder ? "医嘱含利尿剂「" + str(diureticOrder.content) + "」" : "",
          fallTerm ? "护理文本记录「" + fallTerm + "」" : ""
        ]));
      }
    }

    if (group === "HF") {
      var spo2 = v ? num(v.spo2) : null;
      var breathTerm = firstMatch(text, ["呼吸困难", "端坐呼吸", "湿啰音", "气促"]);
      if ((spo2 !== null && spo2 < 95) || breathTerm) {
        add("DO-01", joinParts([
          spo2 !== null && spo2 < 95 ? "SpO₂ " + spo2 + "%，低于 95%" : "",
          breathTerm ? "护理文本记录「" + breathTerm + "」" : ""
        ]));
      }

      var edemaTerm = firstMatch(text, ["水肿"]);
      var bal = ioBalance(c);
      if (edemaTerm || (bal && bal.diff > 0)) {
        add("DO-02", joinParts([
          edemaTerm ? "护理文本记录「" + edemaTerm + "」" : "",
          bal && bal.diff > 0 ? bal.period + "出入量正平衡 +" + bal.diff + " ml（入 " + bal.intake + " / 出 " + bal.output + "）" : ""
        ]));
      }

      var activityTermHF = firstMatch(text, ["活动后气促", "活动耐力", "活动后胸闷", "活动受限", "气促"]);
      if ((nyha === "II" || nyha === "III" || nyha === "IV") || activityTermHF) {
        add("DO-03", joinParts([
          nyha ? "NYHA " + nyha + " 级" : "",
          activityTermHF ? "护理文本记录「" + activityTermHF + "」" : ""
        ]));
      }

      var digOrder = isArr(c.orders) ? c.orders.filter(function (o) {
        return /地高辛|洋地黄|西地兰/.test(str(o && o.content));
      })[0] : null;
      if (digOrder) {
        add("DO-04", "医嘱含「" + str(digOrder.content) + "」");
      }

      var bedTerm = firstMatch(text, ["卧床"]);
      if ((braden !== null && braden <= 16) || bedTerm || edemaTerm) {
        add("DO-05", joinParts([
          braden !== null && braden <= 16 ? "Braden " + braden + " 分（≤16）" : "",
          bedTerm ? "护理文本记录「" + bedTerm + "」" : "",
          edemaTerm ? "水肿部位皮肤受压风险" : ""
        ]));
      }

      var diureticOrder = isArr(c.orders) ? c.orders.filter(function (o) {
        return /呋塞米|托拉塞米|氢氯噻嗪|螺内酯/.test(str(o && o.content));
      })[0] : null;
      var kLow = k && str(k.flag) === "low";
      if (diureticOrder || kLow) {
        add("DO-06", joinParts([
          kLow ? "血钾 " + k.value + " mmol/L 偏低" : "",
          diureticOrder ? "医嘱含「" + str(diureticOrder.content) + "」" : ""
        ]));
      }

      var anxietyTerm = firstMatch(text, ["焦虑", "担心", "情绪"]);
      if (anxietyTerm) {
        add("DO-07", "护理文本记录「" + anxietyTerm + "」");
      }

      if (nrs !== null && nrs >= 3) {
        add("DO-08", "NRS2002 " + nrs + " 分（≥3，存在营养风险）");
      }

      if (eduIncomplete || eduLacksRisk) {
        add("DO-11", joinParts([
          eduIncomplete ? "健康教育文书未完成（" + (eduDoc ? "状态：" + str(eduDoc.status || "未记录") : "无记录") + "）" : "",
          eduLacksRisk ? "健康教育文本未提及危险因素/诱发因素" : ""
        ]));
      }
    }

    if (group === "CHD") {
      var chestTerm = firstMatch(text, ["胸痛", "胸闷"]);
      if (chestTerm) {
        add("DO-09", "护理文本记录「" + chestTerm + "」");
      }

      var activityTerm = firstMatch(text, ["活动受限", "活动耐量", "活动后胸痛", "活动后胸闷", "活动后气促"]);
      if ((nyha === "II" || nyha === "III" || nyha === "IV") || activityTerm) {
        add("DO-10", joinParts([
          nyha ? "NYHA " + nyha + " 级" : "",
          activityTerm ? "护理文本记录「" + activityTerm + "」" : ""
        ]));
      }

      if (eduIncomplete || eduLacksRisk) {
        add("DO-11", joinParts([
          eduIncomplete ? "健康教育文书未完成（" + (eduDoc ? "状态：" + str(eduDoc.status || "未记录") : "无记录") + "）" : "",
          eduLacksRisk ? "健康教育文本未提及危险因素/诱发因素" : ""
        ]));
      }

      /* PCI 术后潜在并发症：仅 PCI/支架/穿刺证据下建议。 */
      var pciComplication = firstMatch(str(c.diagnosis) + " " + events + " " + text, ["PCI", "支架", "穿刺", "经皮冠状动脉介入"]);
      if (pciComplication) {
        add("DO-14", "病例含「" + pciComplication + "」，PCI 术后需观察潜在并发症");
      }

      /* PCI 术后风险：出血/感染。来源为 NANDA-I 标签级（未取页码），
         页面仍由护士勾选确认。 */
      addPciRisks();
    }

    if (group === "ACS") {
      var acsTerm = firstMatch(events + " " + str(c.diagnosis), ["心梗", "心肌梗死", "ACS", "胸痛", "胸闷"]);
      if (acsTerm) {
        add("DO-12", "病程事件记录含「" + acsTerm + "」");
      }

      var miDx = /心肌梗死|心梗|STEMI|NSTEMI/i.test(str(c.diagnosis));
      var activityTermACS = firstMatch(text, ["活动后气促", "活动后胸闷", "活动后加重", "活动耐力", "活动受限"]);
      if (activityTermACS || miDx) {
        add("DO-10", joinParts([
          activityTermACS ? "护理文本记录「" + activityTermACS + "」" : "",
          miDx && !activityTermACS ? "急性心肌梗死急性期活动耐力下降" : ""
        ]));
      }

      var bedBowelTerm = firstMatch(text, ["卧床", "床上排便"]);
      if (bedBowelTerm || (miDx && !c.procedure)) {
        add("DO-13", joinParts([
          bedBowelTerm ? "护理/健康教育文本记录「" + bedBowelTerm + "」" : "",
          miDx && !c.procedure ? "保守治疗需卧床，存在便秘风险" : ""
        ]));
      }

      add("DO-14", "心肌梗死/ACS 病程中需持续观察心律失常、休克、急性左心衰竭、猝死");

      var fearTerm = firstMatch(text, ["紧张", "恐惧"]);
      var days = stayDays(c);
      var shortStay = days !== null && days <= 3;
      if (fearTerm || shortStay || miDx) {
        add("DO-15", joinParts([
          shortStay ? "住院 " + (Math.round(days * 10) / 10) + " 天（≤3 天）" : "",
          fearTerm ? "护理文本记录「" + fearTerm + "」" : "",
          miDx && !fearTerm && !shortStay ? "急性心肌梗死起病急、病情危重" : ""
        ]));
      }

      if (eduIncomplete || eduLacksRisk) {
        add("DO-11", joinParts([
          eduIncomplete ? "健康教育文书未完成（" + (eduDoc ? "状态：" + str(eduDoc.status || "未记录") : "无记录") + "）" : "",
          eduLacksRisk ? "健康教育文本未提及危险因素/诱发因素" : ""
        ]));
      }

      addPciRisks();
    }

    addFallRisk();

    return out;
  }

  root.DiagnosisEngine = {
    suggest: suggest,
    /* 只读辅助：页面分组展示用，不参与建议判定 */
    groupOf: groupOf,
    byId: function (id) { return BY_ID[id] || null; }
  };
})(typeof window !== "undefined" ? window : (typeof self !== "undefined" ? self : this));
