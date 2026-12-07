import { ref } from 'vue';
import { showAppEndFeedbackAfterOverlay } from '@/composables/appEndFeedback';
import {
  shouldOpenStellarXrplReceiveAlert,
  type StellarXrplAddressContext,
} from './stellarXrplTypes';

const MOCK_TRADE_PASSWORD = '111111';

export type StellarXrplOverlayKind = 'receive' | 'trustline' | 'inactiveAlert';

export type StellarXrplOverlaySession = {
  kind: StellarXrplOverlayKind;
  rowId: string;
  address: string;
  alias?: string;
  context: StellarXrplAddressContext;
};

const session = ref<StellarXrplOverlaySession | null>(null);
const trustlineVerifyOpen = ref(false);
let trustlineVerifySettle: (() => void) | null = null;

function openReceive(payload: Omit<StellarXrplOverlaySession, 'kind'>) {
  if (!shouldOpenStellarXrplReceiveAlert(payload.context)) return;
  session.value = { ...payload, kind: 'receive' };
}

function openTrustline(payload: Omit<StellarXrplOverlaySession, 'kind'>) {
  if (payload.context.activation === 'inactive') {
    session.value = { ...payload, kind: 'inactiveAlert' };
    return;
  }
  session.value = { ...payload, kind: 'trustline' };
}

function clearSession() {
  session.value = null;
}

function beginTrustlineVerifyAfterMinerFee(onSettled: () => void) {
  trustlineVerifySettle = onSettled;
  trustlineVerifyOpen.value = true;
}

function submitTrustlineTradePassword(code: string): boolean {
  return code.trim() === MOCK_TRADE_PASSWORD;
}

function onTrustlineVerifyClosed(accepted: boolean) {
  trustlineVerifyOpen.value = false;
  const settle = trustlineVerifySettle;
  trustlineVerifySettle = null;
  if (!accepted) return;
  settle?.();
  showAppEndFeedbackAfterOverlay('Success');
}

export const stellarXrplOverlayFlow = {
  session,
  trustlineVerifyOpen,
  openReceive,
  openTrustline,
  clearSession,
  beginTrustlineVerifyAfterMinerFee,
  submitTrustlineTradePassword,
  onTrustlineVerifyClosed,
};

export function useStellarXrplOverlayFlow() {
  return stellarXrplOverlayFlow;
}