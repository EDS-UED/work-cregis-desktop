import { ref } from 'vue';
import {
  shouldOpenStellarXrplReceiveAlert,
  type StellarXrplAddressContext,
} from './stellarXrplTypes';

export type StellarXrplOverlayKind = 'receive' | 'trustline' | 'inactiveAlert';

export type StellarXrplOverlaySession = {
  kind: StellarXrplOverlayKind;
  rowId: string;
  address: string;
  alias?: string;
  context: StellarXrplAddressContext;
};

const session = ref<StellarXrplOverlaySession | null>(null);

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

export const stellarXrplOverlayFlow = {
  session,
  openReceive,
  openTrustline,
  clearSession,
};

export function useStellarXrplOverlayFlow() {
  return stellarXrplOverlayFlow;
}