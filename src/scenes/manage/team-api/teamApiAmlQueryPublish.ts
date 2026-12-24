import { resolveSampleAddressForSymbol } from '@/scenes/tasks/list-field/listFieldCryptoSampleAddresses';
import { publishAmlTeamApiQueryResult } from '@/scenes/risk-control/aml-manual-query/riskControlAmlManualQueryPublishedStore';
import { AML_TEAM_API_DEMO_TEAM_NAME } from '@/scenes/risk-control/riskControlAmlTriggerMode';
import type { TeamApiConfigRecord } from './teamApiMockData';
import {
  TEAM_API_PERMISSION_AML_QUERY_KEY,
  TEAM_API_PERMISSION_WALLET_AND_AML_KEY,
} from './teamApiPermissionKeys';

export function teamApiConfigIncludesAmlQuery(permissionsKey: string): boolean {
  return (
    permissionsKey === TEAM_API_PERMISSION_AML_QUERY_KEY
    || permissionsKey === TEAM_API_PERMISSION_WALLET_AND_AML_KEY
  );
}

/** Desktop mock：团队 API 外部查询成功时写入查询记录（列表与种子合并后仍 ≤ 默认 8 条）。 */
export function publishMockTeamApiAmlQueryForConfig(
  config: TeamApiConfigRecord,
  options?: { queryType?: 'address' | 'transaction-hash' },
) {
  if (!teamApiConfigIncludesAmlQuery(config.permissionsKey)) return;

  const queryType = options?.queryType ?? 'address';
  const solanaNetwork = 'Solana';
  const queryTarget =
    queryType === 'transaction-hash'
      ? '5VERv8NMvzbJMEkVzGSmoYyQ89v3J8K8VxYp6qHvJ5vKjJKxJ8pHHqGvN8wMqUvJkHn6rYvYpFjX8qRk7mN9vLpQa'
      : resolveSampleAddressForSymbol('MNT', 1, 'sol');

  publishAmlTeamApiQueryResult({
    teamName: AML_TEAM_API_DEMO_TEAM_NAME,
    teamApiKeyName: config.name,
    teamApiKeyId: config.id,
    queryTarget,
    queryType,
    network: solanaNetwork,
    serviceProvider: 'Elliptic',
    tier: 'suspicious',
  });
}