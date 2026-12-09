import { replaceShellDebugScenariosForPage, type ShellDebugScenario } from '../../../registry';
import { RISK_CONTROL_QUERY_RECORDS_PAGE_KEY } from '../pageKeys';
import {
  applyAmlDesignatedHandlerExceptionDetailQa,
  applyAmlExceptionHandlingResolvedPreviewQa,
  applyAmlManualReviewDangerHeadlineQa,
  applyAmlManualQueryOutcomeMockQa,
  applyAmlManualQueryProgressPreviewQa,
  applyAmlManualQueryStillInProgressPreviewQa,
  applyAmlManualQuerySubmitConfirmNoFreeQuotaQa,
  applyAmlManualQuerySubmitConfirmWithFreeQuotaQa,
  applyAmlQueryRecordDetailQa,
  applyAmlQueryRecordDetailTabKindQa,
  AML_OUTFLOW_DANGER_ROW_INDEX,
  AML_QUERY_FAILED_ROW_INDEX,
  AML_SUSPICIOUS_ROW_INDEX,
} from './actions';

const AML_MANUAL_QUERY_PROGRESS_QA_DESC =
  '创建页 + 查询中 EgDialog（样例地址 · Arbitrum）。';
const AML_MANUAL_QUERY_STILL_IN_PROGRESS_QA_DESC =
  '创建页 + 仍在进行 EgDialog（样例地址 · Arbitrum）。';
const AML_MANUAL_QUERY_FEEDBACK_QA_DESC = '创建页 + 结果 EgDialog（样例地址 · Arbitrum）。';
const AML_MANUAL_QUERY_EXCEPTION_QA_DESC = '创建页 + 异常 EgDialog。';

export const RISK_CONTROL_QUERY_RECORDS_QA_SCENARIOS: ShellDebugScenario[] = [
  {
    id: 'risk-control-aml-outflow-danger-detail',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '查询记录（出款自动查询成功）',
    description: 'AML-00001 详情 · 查询结果 Tab。',
    apply: () => applyAmlQueryRecordDetailQa(AML_OUTFLOW_DANGER_ROW_INDEX, 0),
  },
  {
    id: 'risk-control-aml-suspicious-detail',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '查询记录（可疑评级详情）',
    description: 'AML-00002 · 可疑评级 3.6 分。',
    apply: () => applyAmlQueryRecordDetailQa(AML_SUSPICIOUS_ROW_INDEX, 0),
  },
  {
    id: 'risk-control-aml-query-failed-detail',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '查询记录（查询失败详情）',
    description: 'AML-00004 · 查询失败空态。',
    apply: () => applyAmlQueryRecordDetailQa(AML_QUERY_FAILED_ROW_INDEX, 0),
  },
  {
    id: 'risk-control-aml-risk-trace-tab',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '查询记录（风险溯源 Tab）',
    description: 'AML-00001 · 风险溯源 Tab。',
    apply: () => {
      void applyAmlQueryRecordDetailTabKindQa(AML_OUTFLOW_DANGER_ROW_INDEX, 'riskTrace');
    },
  },
  {
    id: 'risk-control-aml-audit-log-tab',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '查询记录（审核日志 Tab）',
    description: 'AML-00001 · 审核日志 Tab。',
    apply: () => {
      void applyAmlQueryRecordDetailTabKindQa(AML_OUTFLOW_DANGER_ROW_INDEX, 'queryDetail');
    },
  },
  {
    id: 'risk-control-aml-designated-handler-exception',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '查询记录 · 重新查询（放行/驳回后变更状态）',
    description: 'AML-00003 · 异常处置与列表联动。',
    apply: applyAmlDesignatedHandlerExceptionDetailQa,
  },
  {
    id: 'risk-control-aml-exception-handling-resolved-pass',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '查询记录 · 异常已处置（放行）',
    description: 'AML-00003 已放行 · 列表已处理。',
    apply: () => applyAmlExceptionHandlingResolvedPreviewQa('pass'),
  },
  {
    id: 'risk-control-aml-exception-handling-resolved-retry',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '查询记录 · 异常已处置（重新查询）',
    description: 'AML-00003 已重新查询 · 危险分。',
    apply: () => applyAmlExceptionHandlingResolvedPreviewQa('retry'),
  },
  {
    id: 'risk-control-aml-exception-handling-resolved-reject',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '查询记录 · 异常已处置（驳回）',
    description: 'AML-00003 已驳回 · 按钮禁用。',
    apply: () => applyAmlExceptionHandlingResolvedPreviewQa('reject'),
  },
  {
    id: 'risk-control-aml-manual-review-headline',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '查询记录（人工审核后 Headline）',
    description: 'AML-00001 · 人工审核 Headline。',
    apply: () => {
      void applyAmlManualReviewDangerHeadlineQa();
    },
  },
  {
    id: 'risk-control-aml-manual-query-submit-confirm-free',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '提交确认（有免费次数）',
    description: '创建页 · 温馨提示：剩余免费次数与扣减说明。',
    apply: applyAmlManualQuerySubmitConfirmWithFreeQuotaQa,
  },
  {
    id: 'risk-control-aml-manual-query-submit-confirm-paid',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '提交确认（无免费次数）',
    description: '创建页 · 温馨提示：免费次数为 0 · 额外支付 $5。',
    apply: applyAmlManualQuerySubmitConfirmNoFreeQuotaQa,
  },
  {
    id: 'risk-control-aml-manual-query-progress',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '反馈（查询中）',
    description: AML_MANUAL_QUERY_PROGRESS_QA_DESC,
    apply: () => {
      void applyAmlManualQueryProgressPreviewQa();
    },
  },
  {
    id: 'risk-control-aml-manual-query-still-in-progress',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '反馈（仍在进行）',
    description: AML_MANUAL_QUERY_STILL_IN_PROGRESS_QA_DESC,
    apply: () => {
      void applyAmlManualQueryStillInProgressPreviewQa();
    },
  },
  {
    id: 'risk-control-aml-manual-query-result-safe',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '反馈（成功）',
    description: AML_MANUAL_QUERY_FEEDBACK_QA_DESC,
    apply: () => {
      void applyAmlManualQueryOutcomeMockQa({ kind: 'result', tier: 'safe' });
    },
  },
  {
    id: 'risk-control-aml-manual-query-result-suspicious',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '反馈（可疑）',
    description: AML_MANUAL_QUERY_FEEDBACK_QA_DESC,
    apply: () => {
      void applyAmlManualQueryOutcomeMockQa({ kind: 'result', tier: 'suspicious' });
    },
  },
  {
    id: 'risk-control-aml-manual-query-result-dangerous',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '反馈（危险）',
    description: AML_MANUAL_QUERY_FEEDBACK_QA_DESC,
    apply: () => {
      void applyAmlManualQueryOutcomeMockQa({ kind: 'result', tier: 'dangerous' });
    },
  },
  {
    id: 'risk-control-aml-manual-query-outcome-timeout',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '异常（查询超时）',
    description: AML_MANUAL_QUERY_EXCEPTION_QA_DESC,
    apply: () => {
      void applyAmlManualQueryOutcomeMockQa({ kind: 'timeout' });
    },
  },
  {
    id: 'risk-control-aml-manual-query-outcome-subscription',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '异常（未订阅）',
    description: AML_MANUAL_QUERY_EXCEPTION_QA_DESC,
    apply: () => {
      void applyAmlManualQueryOutcomeMockQa({ kind: 'subscription-required' });
    },
  },
  {
    id: 'risk-control-aml-manual-query-outcome-expired',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '异常（订阅到期）',
    description: AML_MANUAL_QUERY_EXCEPTION_QA_DESC,
    apply: () => {
      void applyAmlManualQueryOutcomeMockQa({ kind: 'subscription-expired' });
    },
  },
  {
    id: 'risk-control-aml-manual-query-outcome-balance',
    pageKey: RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    label: '异常（余额不足）',
    description: AML_MANUAL_QUERY_EXCEPTION_QA_DESC,
    apply: () => {
      void applyAmlManualQueryOutcomeMockQa({ kind: 'insufficient-balance' });
    },
  },
];

export function registerRiskControlQueryRecordsQaPack() {
  replaceShellDebugScenariosForPage(
    RISK_CONTROL_QUERY_RECORDS_PAGE_KEY,
    RISK_CONTROL_QUERY_RECORDS_QA_SCENARIOS,
  );
}