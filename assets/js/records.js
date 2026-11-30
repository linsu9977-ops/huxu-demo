/* 连续病程记录 v2：原生结构、旧 PIO 兼容与迁移 · 零依赖 */
(function () {
  "use strict";

  var SCHEMA_VERSION = "2.0";

  function str(v) {
    return v === undefined || v === null ? "" : String(v);
  }

  function normalizeVitals(v) {
    v = v || {};
    return {
      T: str(v.T !== undefined ? v.T : v.temp),
      P: str(v.P !== undefined ? v.P : v.hr),
      R: str(v.R !== undefined ? v.R : v.rr),
      BP: str(v.BP !== undefined ? v.BP : v.bp),
      SpO2: str(v.SpO2 !== undefined ? v.SpO2 : v.spo2)
    };
  }

  function normalizeRecord(r, index) {
    r = r || {};
    var vitals = normalizeVitals(r.vitals || r);
    var observation = r.observation_report || {};
    var intervention = r.intervention;
    if (typeof intervention === "string") {
      intervention = { orders_executed: [], nursing_measures: [intervention] };
    }
    intervention = intervention || {};
    var evaluation = r.evaluation_education || {};
    var orders = Array.isArray(intervention.orders_executed) ? intervention.orders_executed.map(function (o) {
      if (typeof o === "string") return { order_id: "", order_text: o, executed_at: "", executor: "" };
      o = o || {};
      return {
        order_id: str(o.order_id), order_text: str(o.order_text || o.text),
        executed_at: str(o.executed_at || o.time), executor: str(o.executor)
      };
    }) : [];
    var measures = Array.isArray(intervention.nursing_measures)
      ? intervention.nursing_measures.map(str).filter(Boolean)
      : (r.execution ? [str(r.execution)] : []);
    var obs = {
      symptom: str(observation.symptom || r.observation),
      finding: str(observation.finding),
      reported_to: str(observation.reported_to || r.report),
      report_time: str(observation.report_time),
      doctor_feedback: str(observation.doctor_feedback)
    };
    var eval2 = {
      outcome: str(evaluation.outcome || r.evaluation),
      education: str(evaluation.education || r.education),
      audience: str(evaluation.audience),
      understanding: str(evaluation.understanding),
      family_informed: evaluation.family_informed === true
    };
    var record = {
      record_id: str(r.record_id || ("REC-" + String(index + 1).padStart(3, "0"))),
      time: str(r.time),
      shift: str(r.shift),
      consciousness: str(r.consciousness),
      vitals: vitals,
      oxygen_therapy: str(r.oxygen_therapy || r.oxygen),
      skin_catheter: str(r.skin_catheter || [r.skin, r.catheter].filter(Boolean).join("；")),
      observation_report: obs,
      intervention: { orders_executed: orders, nursing_measures: measures },
      evaluation_education: eval2,
      signer: str(r.signer || r.signature),
      sign_time: str(r.sign_time),
      missing_fields: [],
      status: "complete",
      provenance: { source: str(r.provenance && r.provenance.source || (r.legacy ? "legacy" : "structured")), legacy: !!(r.legacy || (r.provenance && r.provenance.legacy)) }
    };
    var missing = [];
    if (!record.time) missing.push("time");
    if (!record.consciousness) missing.push("consciousness");
    if (!vitals.T && !vitals.P && !vitals.R && !vitals.BP && !vitals.SpO2) missing.push("vitals");
    if (!obs.symptom && !obs.finding) missing.push("observation_report");
    if (!obs.reported_to && (obs.symptom || obs.finding)) missing.push("reported_to");
    if (!measures.length && !orders.length) missing.push("intervention");
    if (!eval2.outcome) missing.push("outcome");
    if (!eval2.education) missing.push("education");
    if (!record.signer) missing.push("signer");
    if (!record.sign_time && record.signer) missing.push("sign_time");
    record.missing_fields = missing;
    record.status = missing.length ? "partial" : "complete";
    return record;
  }

  function legacyRecord(doc) {
    var fields = doc && doc.fields ? doc.fields : {};
    return normalizeRecord({
      record_id: "REC-LEGACY-001",
      time: fields.recordedAt || "",
      shift: fields.shift || "",
      consciousness: fields.consciousness || "",
      vitals: {
        T: fields.temperature, P: fields.heartRate, R: fields.respiration,
        BP: fields.bloodPressure, SpO2: fields.spo2
      },
      oxygen_therapy: fields.oxygen || "",
      skin_catheter: fields.skin || "",
      observation_report: {
        symptom: fields.problem || "",
        finding: fields.outcome || "",
        reported_to: /报告/.test(fields.intervention || "") ? "见旧 PIO 记录" : "",
        doctor_feedback: ""
      },
      intervention: {
        orders_executed: [],
        nursing_measures: fields.intervention ? [fields.intervention] : []
      },
      evaluation_education: {
        outcome: fields.outcome || "",
        education: fields.education || "",
        family_informed: false
      },
      signer: fields.signature || "",
      sign_time: "",
      legacy: true
    }, 0);
  }

  function derivePio(records) {
    var problems = [], measures = [], outcomes = [];
    records.forEach(function (r) {
      if (r.observation_report.symptom) problems.push(r.observation_report.symptom);
      if (r.observation_report.finding) problems.push(r.observation_report.finding);
      if (r.intervention.nursing_measures.length) measures.push(r.intervention.nursing_measures.join("；"));
      if (r.evaluation_education.outcome) outcomes.push(r.evaluation_education.outcome);
    });
    return { problem: problems.join("；"), intervention: measures.join("；"), outcome: outcomes.join("；") };
  }

  function normalizeDoc(doc) {
    doc = doc || {};
    var out = Object.assign({}, doc);
    out.schema_version = SCHEMA_VERSION;
    out.record_model = "continuous";
    var raw = Array.isArray(doc.records) ? doc.records : [];
    out.records = raw.length ? raw.map(normalizeRecord) : (doc.fields ? [legacyRecord(doc)] : []);
    out.legacy = {
      pio: Object.assign({}, doc.legacy && doc.legacy.pio ? doc.legacy.pio : derivePio(out.records)),
      read_only: true,
      derived_from: raw.length ? "records" : "legacy-fields"
    };
    return out;
  }

  function recordText(r) {
    return [
      r.consciousness, r.oxygen_therapy, r.skin_catheter,
      r.observation_report.symptom, r.observation_report.finding,
      r.observation_report.reported_to, r.observation_report.doctor_feedback,
      r.intervention.nursing_measures.join("；"),
      r.intervention.orders_executed.map(function (o) { return o.order_text; }).join("；"),
      r.evaluation_education.outcome, r.evaluation_education.education
    ].filter(Boolean).join(" ");
  }

  function view(doc) {
    var d = normalizeDoc(doc);
    return {
      doc: d,
      records: d.records,
      first: d.records[0] || null,
      last: d.records[d.records.length - 1] || null,
      text: d.records.map(recordText).join(" "),
      legacy: d.legacy,
      all: d.records
    };
  }

  function missingFields(record) {
    return (record && record.missing_fields) || [];
  }

  window.NursingRecords = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    normalizeDoc: normalizeDoc,
    normalizeRecord: normalizeRecord,
    recordText: recordText,
    view: view,
    missingFields: missingFields,
    derivePio: derivePio
  };
})();
