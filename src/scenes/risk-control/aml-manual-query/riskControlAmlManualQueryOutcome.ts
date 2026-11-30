export type AmlManualQueryResultTier = 'safe' | 'suspicious' | 'dangerous';

export type AmlManualQueryOutcomeKind =
  | 'result'
  | 'awaiting-background'
  | 'timeout'
  | 'subscription-required'
  | 'subscription-expired'
  | 'insufficient-balance';

export type AmlManualQueryOutcome =
  | {
      kind: 'result';
      tier: AmlManualQueryResultTier;
    }
  | {
      kind: 'awaiting-background';
    }
  | {
      kind: 'timeout';
    }
  | {
      kind: 'subscription-required';
    }
  | {
      kind: 'subscription-expired';
    }
  | {
      kind: 'insufficient-balance';
    };

export const AML_MANUAL_QUERY_DEFAULT_OUTCOME: AmlManualQueryOutcome = {
  kind: 'result',
  tier: 'safe',
};