/* 文书规则 errorType → 统一 issueType 映射（覆盖全部 63 条） */
(function (root) {
  var byErrorType = {
    "必填遗漏":     "missing_field",           // A01,A03,N02,N03,E01,E02,D01,D02 = 8 条
    "时限错误":     "time_overdue",            // A02,N01 = 2 条
    "数值错误":     "value_mismatch",          // A04,N10 = 2 条
    "前后矛盾":     "cross_record_conflict",   // A05,N04-N09,N20 = 8 条
    "指南要点缺失": "not_recorded",            // A06-A09,N11,N12,N18,N19,E04,E05,H01,H02,H04,H08-H10,P01-P04,P07,P09,P10,D04,D05 = 25 条
    "越界内容":     "contraindication",        // N13,N14,E06,D06 = 4 条
    "表述不规范":   "terminology",             // N15,N16,E03,E07,H05,P05,D03,D07 = 8 条
    "与医嘱不一致": "cross_record_conflict",   // N17,H03 = 2 条
    "闭环未形成":   "not_assessed"             // H06,H07,P06,P08 = 4 条
  };
  var byRuleId = {
    "E04": "education_vague",   // 健康教育要点缺失 → 宣教空泛
    "E05": "education_vague"    // 理解程度未记录 → 宣教空泛
  };
  function map(ruleId, errorType) {
    return byRuleId[ruleId] || byErrorType[errorType] || "not_recorded";
  }
  var api = { byErrorType: byErrorType, byRuleId: byRuleId, map: map };
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RULE_ISSUE_MAP = api;
})(typeof window !== "undefined" ? window : (typeof self !== "undefined" ? self : this));
