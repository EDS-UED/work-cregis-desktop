import type { PaymentEngineRecordRow } from '@/scenes/payment-engine/paymentEngineRecordConfigs';
import { resolveCryptoNameFromSymbol } from '@/scenes/tasks/list-field/listFieldCryptoResolve';
import type { AmlQueryTypeId } from '@/scenes/risk-control/riskControlAmlQueryOptions';
import { mapAmlRiskLabelToChainalysisLevel } from '@/scenes/risk-control/riskControlAmlManualQueryRiskScore';
import {
  AML_QUERY_TRIGGER_MODE_API,
  AML_TEAM_API_DEMO_TEAM_NAME,
} from '@/scenes/risk-control/riskControlAmlTriggerMode';
import type { AmlManualQueryResultTier } from './riskControlAmlManualQueryOutcome';
import {
  buildAmlManualQueryRecordId,
  formatAmlManualQueryCreatedAt,
} from './buildAmlManualQueryPublishedRow';

type TeamApiRiskPreset = {
  labelKey: string;
  customStyle: 'aml-danger' | 'aml-suspicious' | 'aml-safe';
  score: string;
};

const TIER_RISK: Record<AmlManualQueryResultTier, TeamApiRiskPreset> = {
  safe: { labelKey: 'Safe', customStyle: 'aml-safe', score: '0.0' },
  suspicious: { labelKey: 'Suspicious', customStyle: 'aml-suspicious', score: '3.6' },
  dangerous: { labelKey: 'Danger', customStyle: 'aml-danger', score: '10' },
};

function resolvePublishedRiskScore(
  serviceProvider: string,
  preset: TeamApiRiskPreset,
): string {
  if (serviceProvider.trim().toLowerCase() === 'chainalysis') {
    return mapAmlRiskLabelToChainalysisLevel(preset.labelKey, preset.score);
  }
  return preset.score;
}

function resolveQueryObjectKey(queryType: AmlQueryTypeId): string {
  return queryType === 'transaction-hash' ? 'Transaction Hash' : 'Address';
}

export type BuildAmlTeamApiQueryPublishedRowInput = {
  listRowIndex: number;
  teamName: string;
  teamApiKeyName?: string;
  teamApiKeyId?: string;
  queryTarget: string;
  queryType: AmlQueryTypeId;
  network: string;
  serviceProvider: string;
  tier: AmlManualQueryResultTier;
  createdAt?: string;
};

export function buildAmlTeamApiQueryPublishedRow(
  input: BuildAmlTeamApiQueryPublishedRowInput,
): PaymentEngineRecordRow {
  const id = buildAmlManualQueryRecordId(input.listRowIndex);
  const createdAt = input.createdAt?.trim() || formatAmlManualQueryCreatedAt();
  const serviceProvider = input.serviceProvider.trim() || 'Elliptic';
  const isChainalysis = serviceProvider.toLowerCase() === 'chainalysis';
  const risk = TIER_RISK[input.tier];
  const network = input.network.trim() || 'Solana';
  const symbol = network.toLowerCase() === 'solana' ? 'MNT' : 'USDT';
  const cryptoName = resolveCryptoNameFromSymbol(symbol);
  const teamName = input.teamName.trim() || AML_TEAM_API_DEMO_TEAM_NAME;

  return {
    id,
    merchantOrderId: id,
    status: 'success',
    createdAt,
    receivedAmount: '0',
    orderAmount: '0',
    orderSymbol: symbol,
    receivedSymbol: symbol,
    amlTargetValue: input.queryTarget.trim(),
    amlNetworkLabel: network,
    amlTriggerModeKey: AML_QUERY_TRIGGER_MODE_API,
    amlTeamApiQuery: true,
    amlRequesterIsTeam: true,
    amlRequesterName: teamName,
    amlRequesterAvatarName: teamName,
    amlTeamApiKeyName: input.teamApiKeyName?.trim() || undefined,
    amlTeamApiKeyId: input.teamApiKeyId?.trim() || undefined,
    amlServiceProvider: serviceProvider,
    amlRiskLabelKey: risk.labelKey,
    amlRiskCustomStyle: risk.customStyle,
    amlRiskScore: resolvePublishedRiskScore(serviceProvider, risk),
    amlWaasProject: 'WaaS Project',
    amlQueryObjectKey: resolveQueryObjectKey(input.queryType),
    amlQueryNumber: id,
    amlCurrencySymbol: symbol,
    amlCurrencyCryptoName: cryptoName,
    amlCurrencyNetworkLabel: network,
    amlQueryFailed: false,
    amlQueryException: false,
    amlOutflowAutoQuery: false,
    amlQueryTimeDisplay: createdAt,
    amlBelongingEntity: isChainalysis ? '--' : undefined,
    amlEntityTags: isChainalysis && input.tier === 'suspicious'
      ? [{ label: 'High Risk', customStyle: 'orange' as const }]
      : isChainalysis
        ? []
        : undefined,
  };
}