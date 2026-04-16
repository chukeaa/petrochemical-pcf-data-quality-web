import type { DemoDataset, DemoProduct } from "./data";

export type IssueSeverity = "high" | "medium" | "low";

export type QualityIssue = {
  issueId: string;
  rowNo: number;
  field: string;
  severity: IssueSeverity;
  issueType: string;
  currentValue: string | number | null;
  expectedValue: string;
  message: string;
  suggestion: string;
};

export type QualityScore = {
  overallScore: number;
  grade: "A" | "B" | "C" | "D";
  dimensionScores: Record<string, number>;
  issueSummary: Record<IssueSeverity, number>;
};

function penalty(severity: IssueSeverity): number {
  if (severity === "high") return 12;
  if (severity === "medium") return 7;
  return 3;
}

function addIssue(
  issues: QualityIssue[],
  issue: Omit<QualityIssue, "issueId">,
): void {
  issues.push({
    issueId: `Q-${issues.length + 1}`,
    ...issue,
  });
}

function expectedTotal(product: DemoProduct): number {
  return (
    product.feedstock_emission_tco2e +
    product.utility_emission_tco2e +
    product.direct_emission_tco2e +
    product.logistics_emission_tco2e +
    product.shared_unit_allocated_tco2e
  );
}

export function analyzeQuality(dataset: DemoDataset): { issues: QualityIssue[]; score: QualityScore } {
  const issues: QualityIssue[] = [];

  if (dataset.methodology.system_boundary !== "cradle-to-gate") {
    addIssue(issues, {
      rowNo: 0,
      field: "methodology.system_boundary",
      severity: "high",
      issueType: "boundary_validity",
      currentValue: dataset.methodology.system_boundary,
      expectedValue: "cradle-to-gate",
      message: "系统边界不符合石化产品 PCF 样例口径",
      suggestion: "统一调整为 cradle-to-gate",
    });
  }

  if (dataset.shared_unit.products_count !== dataset.products.length) {
    addIssue(issues, {
      rowNo: 0,
      field: "shared_unit.products_count",
      severity: "medium",
      issueType: "consistency",
      currentValue: dataset.shared_unit.products_count,
      expectedValue: `${dataset.products.length}`,
      message: "共享单元产品数量与产品清单不一致",
      suggestion: "重新核对共享单元产品数量字段",
    });
  }

  dataset.products.forEach((row) => {
    if (!row.product_name) {
      addIssue(issues, {
        rowNo: row.row_no,
        field: "product_name",
        severity: "high",
        issueType: "completeness",
        currentValue: row.product_name,
        expectedValue: "non-empty",
        message: "产品名称缺失",
        suggestion: "补齐产品名称后再进入核算流程",
      });
    }
    if (!row.cas_number) {
      addIssue(issues, {
        rowNo: row.row_no,
        field: "cas_number",
        severity: "high",
        issueType: "completeness",
        currentValue: row.cas_number,
        expectedValue: "non-empty",
        message: "CAS 号缺失",
        suggestion: "补充产品唯一标识",
      });
    }
    if (!["t product"].includes(row.declared_unit)) {
      addIssue(issues, {
        rowNo: row.row_no,
        field: "declared_unit",
        severity: "medium",
        issueType: "unit_validity",
        currentValue: row.declared_unit,
        expectedValue: "t product",
        message: "声明单位不在允许列表中",
        suggestion: "统一映射到 t product",
      });
    }
    if (row.output_mass_t <= 0) {
      addIssue(issues, {
        rowNo: row.row_no,
        field: "output_mass_t",
        severity: "high",
        issueType: "range_validity",
        currentValue: row.output_mass_t,
        expectedValue: "> 0",
        message: "产量为零或负值",
        suggestion: "核对产量口径和统计周期",
      });
    }
    if (row.market_price_cny_per_t <= 0 || row.lower_heating_value_gj_per_t < 35 || row.lower_heating_value_gj_per_t > 50) {
      addIssue(issues, {
        rowNo: row.row_no,
        field: "allocation_basis",
        severity: "medium",
        issueType: "range_validity",
        currentValue: `${row.market_price_cny_per_t}/${row.lower_heating_value_gj_per_t}`,
        expectedValue: "positive market price and 35-50 GJ/t heating value",
        message: "分配基础数据超出合理范围",
        suggestion: "核对热值和价格参数",
      });
    }

    if (Math.abs(row.total_product_emission_tco2e - expectedTotal(row)) > 0.05) {
      addIssue(issues, {
        rowNo: row.row_no,
        field: "total_product_emission_tco2e",
        severity: "high",
        issueType: "consistency",
        currentValue: row.total_product_emission_tco2e,
        expectedValue: `${expectedTotal(row).toFixed(2)}`,
        message: "产品总排放与分项排放之和不一致",
        suggestion: "核对总排放汇总逻辑和共享单元分摊值",
      });
    }

    if (row.output_mass_t > 0) {
      const expectedIntensity = row.total_product_emission_tco2e / row.output_mass_t;
      if (Math.abs(row.pcf_tco2e_per_t - expectedIntensity) > 0.01) {
        addIssue(issues, {
          rowNo: row.row_no,
          field: "pcf_tco2e_per_t",
          severity: "medium",
          issueType: "consistency",
          currentValue: row.pcf_tco2e_per_t,
          expectedValue: `${expectedIntensity.toFixed(3)}`,
          message: "单位产品碳足迹与总排放/产量不一致",
          suggestion: "重新计算单位产品碳足迹",
        });
      }
    } else if (row.total_product_emission_tco2e > 0) {
      addIssue(issues, {
        rowNo: row.row_no,
        field: "pcf_tco2e_per_t",
        severity: "high",
        issueType: "consistency",
        currentValue: row.pcf_tco2e_per_t,
        expectedValue: "undefined when output is zero",
        message: "产量为零但总排放非零",
        suggestion: "先修复产量，再计算单位产品碳足迹",
      });
    }
  });

  const allocationSum = dataset.products.reduce((total, product) => total + product.shared_unit_allocated_tco2e, 0);
  if (Math.abs(allocationSum - dataset.shared_unit.total_shared_emission_tco2e) > 0.05) {
    addIssue(issues, {
      rowNo: 0,
      field: "shared_unit_allocated_tco2e",
      severity: "high",
      issueType: "consistency",
      currentValue: allocationSum.toFixed(2),
      expectedValue: `${dataset.shared_unit.total_shared_emission_tco2e.toFixed(2)}`,
      message: "各产品共享排放分摊之和与共享单元总排放不一致",
      suggestion: "重新核对共享单元分配比例",
    });
  }

  const summary = {
    high: issues.filter((issue) => issue.severity === "high").length,
    medium: issues.filter((issue) => issue.severity === "medium").length,
    low: issues.filter((issue) => issue.severity === "low").length,
  };

  const totalPenalty = issues.reduce((total, issue) => total + penalty(issue.severity), 0);
  const overallScore = Math.max(0, 100 - totalPenalty);
  const grade = overallScore >= 90 ? "A" : overallScore >= 75 ? "B" : overallScore >= 60 ? "C" : "D";

  return {
    issues,
    score: {
      overallScore,
      grade,
      dimensionScores: {
        completeness: Math.max(0, 100 - issues.filter((issue) => issue.issueType === "completeness").length * 15),
        unitValidity: Math.max(0, 100 - issues.filter((issue) => issue.issueType === "unit_validity").length * 12),
        rangeValidity: Math.max(0, 100 - issues.filter((issue) => issue.issueType === "range_validity").length * 15),
        consistency: Math.max(0, 100 - issues.filter((issue) => issue.issueType === "consistency").length * 15),
      },
      issueSummary: summary,
    },
  };
}
