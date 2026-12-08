import { closeAllAnchoredTooltipsForShellDebugScenarioReset } from '../../../shellDebugScenarioAnchoredLayers';
import { clearQaLoadingTimeout } from '../../commonScenarioActions';
import { buildDefaultStellarXrplAddressContext } from '@/scenes/shared/stellarXrpl/stellarXrplCurrencyContext';
import {
  WALLET_RECEIVE_QA_PAIRS,
  walletReceiveQaApiRegistry,
  type WalletReceiveQaScenario,
} from '@/scenes/wallet/walletReceiveQaApi';
import { navigateToWalletReceive } from '../walletReceiveQaNavigation';
import { waitForShellDebugRegistry } from '../waitForShellDebugRegistry';

const USDT_STELLAR = WALLET_RECEIVE_QA_PAIRS.usdtStellar;
const XLM_STELLAR = WALLET_RECEIVE_QA_PAIRS.xlmStellar;
const STELLAR_DEPOSIT_DEMO =
  'GBCX26GDFNBEOL2O3UIXEF55AZKUWIUEYFWUWT8DNAF2CT7JYVK6G9F';

export function resetWalletReceiveQaBaseline() {
  clearQaLoadingTimeout();
  closeAllAnchoredTooltipsForShellDebugScenarioReset();
  walletReceiveQaApiRegistry.value?.resetWalletReceiveQaBaseline();
}

export async function withWalletReceivePage(apply: () => void | Promise<void>) {
  resetWalletReceiveQaBaseline();
  navigateToWalletReceive();
  const api = await waitForShellDebugRegistry(walletReceiveQaApiRegistry);
  if (!api) return;
  api.resetWalletReceiveQaBaseline();
  await apply();
}

function resolveQaScenario(partial: WalletReceiveQaScenario): WalletReceiveQaScenario {
  return partial;
}

export async function applyWalletReceiveQaScenario(partial: WalletReceiveQaScenario) {
  await withWalletReceivePage(() => {
    walletReceiveQaApiRegistry.value?.applyScenario(resolveQaScenario(partial));
  });
}

/** USDT · Stellar：网络步 + 默认入账（未激活 Tag）。 */
export async function applyWalletReceiveUsdtStellarInactiveQa() {
  await applyWalletReceiveQaScenario({
    pair: USDT_STELLAR,
    depositAddress: STELLAR_DEPOSIT_DEMO,
    stellarXrplContext: buildDefaultStellarXrplAddressContext('USDT', 'Stellar', {
      activation: 'inactive',
    }),
  });
}

/** USDT · Stellar：未建立资产信任 + 说明链「建立资产信任」。 */
export async function applyWalletReceiveUsdtStellarTrustlineQa() {
  await applyWalletReceiveQaScenario({
    pair: USDT_STELLAR,
    depositAddress: STELLAR_DEPOSIT_DEMO,
    stellarXrplContext: buildDefaultStellarXrplAddressContext('USDT', 'Stellar', {
      activation: 'active',
      trustline: 'missing',
    }),
  });
}

/** XLM · Stellar 原生：未激活。 */
export async function applyWalletReceiveXlmStellarNativeInactiveQa() {
  await applyWalletReceiveQaScenario({
    pair: XLM_STELLAR,
    depositAddress: STELLAR_DEPOSIT_DEMO,
    stellarXrplContext: buildDefaultStellarXrplAddressContext('XLM', 'Stellar', {
      activation: 'inactive',
    }),
  });
}
