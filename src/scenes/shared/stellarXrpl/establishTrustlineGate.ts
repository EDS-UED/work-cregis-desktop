import { nextTick, ref, shallowRef } from 'vue';
import { selectAppShellTasksModuleMenuItem } from '@/app/appShellMenuNavigation';
import { showAppEndFeedback } from '@/composables/appEndFeedback';
import {
  publishEstablishTrustlineSigningRow,
  resetEstablishTrustlineSigningRowPublication,
} from './establishTrustlineSigningPublication';
import type { StellarXrplOverlaySession } from './useStellarXrplOverlayFlow';
import {
  consumeTrustlinePublishSession,
  stellarXrplOverlayFlow,
} from './useStellarXrplOverlayFlow';

export type WalletShardMissingDialogVariant = 'creator' | 'self';

export type EstablishTrustlineGateState = {
  hasWalletSendPermission: boolean;
  hasWalletShard: boolean;
  /** false → 单步「发给创建人」；true → 双步 +「授权或重置」。 */
  shardDialogSelfAuthorize: boolean;
};

const defaultGateState = (): EstablishTrustlineGateState => ({
  hasWalletSendPermission: true,
  hasWalletShard: true,
  shardDialogSelfAuthorize: true,
});

// @state runtime — QA 门禁 mock 配置
export const establishTrustlineGateState = ref<EstablishTrustlineGateState>(
  defaultGateState(),
);

// @state runtime — 弹窗开关
export const walletShardMissingDialogOpen = ref(false);
// @state runtime — 弹窗开关
export const walletShardMissingDialogVariant =
  ref<WalletShardMissingDialogVariant>('self');

export type EstablishTrustlineGateQaApi = {
  resetEstablishTrustlineGateBaseline: () => void;
  applyGateState: (patch: Partial<EstablishTrustlineGateState>) => void;
};

// @state runtime — 宿主注册表
export const establishTrustlineGateQaRegistry =
  shallowRef<EstablishTrustlineGateQaApi | null>(null);

export function resetEstablishTrustlineGateBaseline() {
  establishTrustlineGateState.value = defaultGateState();
  walletShardMissingDialogOpen.value = false;
  resetEstablishTrustlineSigningRowPublication();
}

export function applyEstablishTrustlineGateState(
  patch: Partial<EstablishTrustlineGateState>,
) {
  establishTrustlineGateState.value = {
    ...establishTrustlineGateState.value,
    ...patch,
  };
}

export type EstablishTrustlinePermissionToast = {
  show: (catalogKey: string) => void;
};

// @state runtime — Toast 播放态
export const establishTrustlinePermissionToast =
  shallowRef<EstablishTrustlinePermissionToast | null>(null);

/** 权限 / 分片门禁通过后打开信任线 Skid（或 inactive 温馨提示）。 */
export function requestEstablishTrustline(
  payload: Omit<StellarXrplOverlaySession, 'kind'>,
) {
  const gate = establishTrustlineGateState.value;
  if (!gate.hasWalletSendPermission) {
    establishTrustlinePermissionToast.value?.show('No Operation Permission');
    return;
  }
  if (!gate.hasWalletShard) {
    walletShardMissingDialogVariant.value = gate.shardDialogSelfAuthorize
      ? 'self'
      : 'creator';
    walletShardMissingDialogOpen.value = true;
    return;
  }
  stellarXrplOverlayFlow.openTrustline(payload);
}

/** 协作 · 我发起的（发起方建立信任后落点列表）。 */
export const TASKS_SENT_REQUEST_MENU_ITEM = 'Sent Request';

export async function navigateToTasksSigningAfterTrustlineVerify() {
  publishEstablishTrustlineSigningRow(
    consumeTrustlinePublishSession() ?? stellarXrplOverlayFlow.session.value,
  );
  stellarXrplOverlayFlow.clearSession();
  stellarXrplOverlayFlow.closeTrustlineVerifyPopups();

  selectAppShellTasksModuleMenuItem(TASKS_SENT_REQUEST_MENU_ITEM);
  await nextTick();
  showAppEndFeedback('Success');
}