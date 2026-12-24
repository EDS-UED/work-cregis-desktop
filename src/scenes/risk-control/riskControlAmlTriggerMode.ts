import type { PaymentEngineRecordRow } from '@/scenes/payment-engine/paymentEngineRecordConfigs';

/** AML 查询记录 · 查询类型筛选 / 列表角标 catalog key。 */
export const AML_QUERY_TRIGGER_MODE_API = 'API' as const;

export const AML_QUERY_TRIGGER_MODE_KEYS = [
  'Automatic',
  'Manual',
  AML_QUERY_TRIGGER_MODE_API,
] as const;

export function isAmlTeamApiQueryRow(row: PaymentEngineRecordRow | undefined): boolean {
  if (!row) return false;
  return (
  row.amlTriggerModeKey === AML_QUERY_TRIGGER_MODE_API || Boolean(row.amlTeamApiQuery));
}

/** Demo · 团队 API 查询记录 · 查询人展示用团队名（与风控日志命中策略等 mock 团队一致）。 */
export const AML_TEAM_API_DEMO_TEAM_NAME = 'Doris Stodio';