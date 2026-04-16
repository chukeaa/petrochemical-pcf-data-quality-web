import type { DemoDataset } from "./data";
import type { QualityIssue, QualityScore } from "./quality";

function downloadFile(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportIssuesCsv(issues: QualityIssue[]): void {
  const lines = issues.map((issue) =>
    [
      issue.issueId,
      issue.rowNo,
      issue.field,
      issue.severity,
      issue.issueType,
      issue.currentValue,
      issue.expectedValue,
      issue.message,
    ].join(","),
  );
  const header = "issue_id,row_no,field,severity,issue_type,current_value,expected_value,message";
  downloadFile("quality_issues.csv", [header, ...lines].join("\n"), "text/csv;charset=utf-8");
}

export function exportScoreJson(score: QualityScore): void {
  downloadFile("quality_score.json", JSON.stringify(score, null, 2), "application/json;charset=utf-8");
}

export function exportMarkdown(dataset: DemoDataset, issues: QualityIssue[], score: QualityScore): void {
  const report = [
    "# 数据质量评估报告",
    "",
    `- 数据集：${dataset.dataset_id}`,
    `- 工厂：${dataset.site_name}`,
    `- 共享单元：${dataset.shared_unit.unit_name}`,
    `- 样本数：${dataset.products.length}`,
    `- 问题数：${issues.length}`,
    `- 总分：${score.overallScore}`,
    `- 等级：${score.grade}`,
    "",
    "## 高优问题",
    ...issues.filter((issue) => issue.severity === "high").map((issue) => `- 第 ${issue.rowNo} 行 ${issue.message}：${issue.suggestion}`),
  ].join("\n");
  downloadFile("quality_report.md", report, "text/markdown;charset=utf-8");
}
