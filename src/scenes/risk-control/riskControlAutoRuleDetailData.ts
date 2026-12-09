import type {
  PaymentEngineRecordRow,
  RiskControlAutoRuleDetailRecord,
} from '@/scenes/payment-engine/paymentEngineRecordConfigs';
import {
  mergeRiskControlCurrencyConditions,
  RISK_CONTROL_CURRENCY_CONDITION_HIDDEN,
  RISK_CONTROL_CURRENCY_CONDITION_SHOWCASE,
} from './riskControlCurrencyConditionDemoData';
import { maskDisplayEmail } from '@/utils/maskDisplayEmail';
import {
  CHAINALYSIS_RISK_LEVEL_OPTIONS,
  validateAutoRuleChainalysisRiskLevel,
} from './auto-rule/riskControlAutoRuleFormValidation';

const AUTO_RULE_SERVICE_PROVIDER_CHAINALYSIS = 'Chainalysis';
const AUTO_RULE_SERVICE_PROVIDER_ELLIPTIC = 'Elliptic';

export function formatAutoRuleRiskRatingCriteria(
  row: PaymentEngineRecordRow,
  translate: (key: string) => string,
): string {
  const provider =
    row.autoRuleServiceProvider?.trim() || AUTO_RULE_SERVICE_PROVIDER_ELLIPTIC;
  const threshold = row.autoRuleRiskRatingThreshold?.trim() ?? '';
  const direction = row.autoRuleDirection ?? 'inflow';
  const ruleName = row.ruleName?.trim() || '';

  if (provider === AUTO_RULE_SERVICE_PROVIDER_CHAINALYSIS) {
    const level = validateAutoRuleChainalysisRiskLevel(threshold)
      ? threshold
      : CHAINALYSIS_RISK_LEVEL_OPTIONS[0];
    return translate('Auto rule detail chainalysis risk criteria').replace(
      '{level}',
      level,
    );
  }

  if (direction === 'outflow') {
    const score = threshold || '7.0';
    return translate('Auto rule detail elliptic outflow risk criteria')
      .replace('{threshold}', score)
      .replace('{ruleName}', ruleName);
  }

  const score = threshold || '0.1';
  return translate('Auto rule detail elliptic inflow risk criteria').replace(
    '{threshold}',
    score,
  );
}

function buildAutoRuleDetailRecord(row: PaymentEngineRecordRow): RiskControlAutoRuleDetailRecord {
  const direction = row.autoRuleDirection ?? 'inflow';
  const isOutflow = direction === 'outflow';

  return {
    creatorName: 'Alex Mah.',
    creatorAvatarName: 'Alex Mah.',
    creatorEmailMasked: maskDisplayEmail('testz@gmail.com'),
    createdAt: row.createdAt,
    recordNumber: row.ruleNumber?.trim() || 'AML2026102100001',
    waasProject: row.autoRuleWaasProject?.trim() || 'Doris Stodio',
    serviceProvider: row.autoRuleServiceProvider?.trim() || 'Elliptic',
    currencyConditions: RISK_CONTROL_CURRENCY_CONDITION_SHOWCASE.map((entry) => ({ ...entry })),
    hiddenCurrencyConditionCount: RISK_CONTROL_CURRENCY_CONDITION_HIDDEN.length,
    riskRatingCriteria: '',
    alertRecipientName: isOutflow ? 'Withdrawal initiator' : 'Ed Stark.',
    alertRecipientAvatarName: isOutflow ? undefined : 'Ed Stark.',
    alertRecipientEmailMasked: isOutflow ? undefined : maskDisplayEmail('emilyk@gmail.com'),
    direction,
    withdrawalTypeKey: row.autoRuleScopeKey ?? 'Manual Transfer',
    scopeLabel: row.autoRuleScopeKey,
    skipWhitelistEnabled: true,
    skipInternalTeamEnabled: true,
    screeningNodeKey: 'Before approval process',
    riskControlActionKey: 'Alarm the reviewer(s)/signer(s)',
    exceptionHandlingKey: 'Skip the query',
    riskAlertRecipientKeys: isOutflow ? ['In-app notification'] : [],
    riskAlertInAppRecipientIds: isOutflow ? ['alex-mah'] : [],
    riskAlertEmailTeamMemberIds: [],
    riskAlertOtherEmails: [],
    exceptionHandlerMemberIds: isOutflow ? ['morgan-lee'] : undefined,
  };
}

export function resolveRiskControlAutoRuleAllCurrencyConditions(
  detail: RiskControlAutoRuleDetailRecord,
): RiskControlAutoRuleDetailRecord['currencyConditions'] {
  return mergeRiskControlCurrencyConditions(detail.currencyConditions);
}

export function resolveRiskControlAutoRuleRecordDetail(
  row: PaymentEngineRecordRow,
): RiskControlAutoRuleDetailRecord {
  return buildAutoRuleDetailRecord(row);
}

export function enrichRiskControlAutoRuleRecordForDetail(
  row: PaymentEngineRecordRow,
): PaymentEngineRecordRow {
  return {
    ...row,
    createdAt: row.createdAt || '2027-12-23 10:23:00',
    ruleName: row.ruleName?.trim() || row.id,
  };
}
