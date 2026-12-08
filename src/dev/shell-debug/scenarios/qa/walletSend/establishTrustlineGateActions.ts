import {
  WALLET_SEND_QA_PAIRS,
  walletSendQaApiRegistry,
} from '@/scenes/wallet/walletSendQaApi';
import {
  listWalletSendRecipientAddressBookRows,
} from '@/scenes/wallet/walletSendRecipientPickerMockData';
import { establishTrustlineGateQaRegistry } from '@/scenes/shared/stellarXrpl/establishTrustlineGate';
import { withWalletSendPage } from './actions';

const USDT_STELLAR = WALLET_SEND_QA_PAIRS.usdtStellar;

function applyUsdtStellarSenderTrustlineScenario() {
  walletSendQaApiRegistry.value?.applyScenario({
    pair: USDT_STELLAR,
    senderRowIndex: 1,
    recipientAddress:
      listWalletSendRecipientAddressBookRows(
        USDT_STELLAR.currencyId,
        USDT_STELLAR.networkId,
      )[0]?.address ?? '',
    recipientAddressConfirmed: true,
    amount: '100',
  });
}

/** USDT · Stellar 发送方缺信任线 · 无发送权限（吐司）。 */
export async function applyWalletSendUsdtStellarEstablishTrustlineNoPermissionQa() {
  await withWalletSendPage(() => {
    applyUsdtStellarSenderTrustlineScenario();
    establishTrustlineGateQaRegistry.value?.applyGateState({
      hasWalletSendPermission: false,
    });
  });
}

/** USDT · Stellar 发送方缺信任线 · 无分片（发给创建人）。 */
export async function applyWalletSendUsdtStellarEstablishTrustlineNoShardCreatorQa() {
  await withWalletSendPage(() => {
    applyUsdtStellarSenderTrustlineScenario();
    establishTrustlineGateQaRegistry.value?.applyGateState({
      hasWalletShard: false,
      shardDialogSelfAuthorize: false,
    });
  });
}

/** USDT · Stellar 发送方缺信任线 · 无分片（本机授权或重置）。 */
export async function applyWalletSendUsdtStellarEstablishTrustlineNoShardSelfQa() {
  await withWalletSendPage(() => {
    applyUsdtStellarSenderTrustlineScenario();
    establishTrustlineGateQaRegistry.value?.applyGateState({
      hasWalletShard: false,
      shardDialogSelfAuthorize: true,
    });
  });
}