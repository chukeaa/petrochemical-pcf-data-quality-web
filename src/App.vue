<script setup lang="ts">
import { computed } from "vue";
import { ElButton, ElCard, ElTable, ElTableColumn, ElTag } from "element-plus";
import { demoDataset } from "./data";
import { exportIssuesCsv, exportMarkdown, exportScoreJson } from "./exporters";
import { analyzeQuality } from "./quality";

const analysis = computed(() => analyzeQuality(demoDataset));

const scoreCards = computed(() => [
  { label: "总分", value: analysis.value.score.overallScore },
  { label: "等级", value: analysis.value.score.grade },
  { label: "问题数", value: analysis.value.issues.length },
  { label: "高优问题", value: analysis.value.score.issueSummary.high },
]);
</script>

<template>
  <main class="workbench">
    <section class="masthead">
      <p class="eyebrow">Quality Workbench</p>
      <h1>石化产品碳足迹数据质量评估与异常识别</h1>
      <p>
        在规则校验前先做数据健康检查，聚焦完整性、单位合法性、数值范围异常和跨字段一致性。
      </p>
      <p>
        当前数据集：{{ demoDataset.site_name }} / {{ demoDataset.shared_unit.unit_name }} / {{ demoDataset.reporting_period }}
      </p>
      <div class="action-row">
        <ElButton type="primary" @click="exportIssuesCsv(analysis.issues)">导出问题 CSV</ElButton>
        <ElButton @click="exportScoreJson(analysis.score)">导出评分 JSON</ElButton>
        <ElButton @click="exportMarkdown(demoDataset, analysis.issues, analysis.score)">导出 Markdown</ElButton>
      </div>
    </section>

    <section class="score-grid">
      <ElCard v-for="item in scoreCards" :key="item.label" class="score-card" shadow="never">
        <span>{{ item.label }}</span>
        <strong>{{ item.value }}</strong>
      </ElCard>
    </section>

    <section class="dimension-grid">
      <ElCard class="dimension-card" shadow="never">
        <h2>维度分布</h2>
        <ul>
          <li v-for="(value, key) in analysis.score.dimensionScores" :key="key">
            <span>{{ key }}</span>
            <strong>{{ value }}</strong>
          </li>
        </ul>
      </ElCard>
      <ElCard class="dimension-card" shadow="never">
        <h2>问题摘要</h2>
        <ul>
          <li><span>High</span><strong>{{ analysis.score.issueSummary.high }}</strong></li>
          <li><span>Medium</span><strong>{{ analysis.score.issueSummary.medium }}</strong></li>
          <li><span>Low</span><strong>{{ analysis.score.issueSummary.low }}</strong></li>
        </ul>
      </ElCard>
    </section>

    <ElCard class="table-card" shadow="never">
      <template #header>
        <div class="table-head">
          <h2>问题明细</h2>
          <p>当前展示的是统一 PCF 示例数据中的异常版，用于演示数据质量问题定位。</p>
        </div>
      </template>
      <ElTable :data="analysis.issues" width="100%">
        <ElTableColumn prop="rowNo" label="行号" width="80" />
        <ElTableColumn prop="field" label="字段" width="140" />
        <ElTableColumn prop="issueType" label="问题类型" width="180" />
        <ElTableColumn label="严重级" width="120">
          <template #default="{ row }">
            <ElTag :type="row.severity === 'high' ? 'danger' : row.severity === 'medium' ? 'warning' : 'success'">
              {{ row.severity }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="message" label="问题说明" min-width="220" />
        <ElTableColumn prop="suggestion" label="修复建议" min-width="240" />
      </ElTable>
    </ElCard>
  </main>
</template>
