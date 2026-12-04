import type { EgFilterFieldCurrencyOption } from '@eds/desktop-components';
import { FILTER_CURRENCY_PRESETS } from '@eds/desktop-components/organisms/filter/filterCurrencyPresets';
import { WALLET_RECEIVE_MULTICHAIN_NETWORKS } from './walletReceiveNativeNetworkRegistry';

/**
 * 接收页币种步 · EgCryptoTooltip 与 DS catalog 同源。
 * 网络在下一步单独选：去掉 `networks`，多链行保留 多链 Tag + 右侧网络数（messageText）。
 */
export function buildWalletReceiveCurrencyFilterOptions(): EgFilterFieldCurrencyOption[] {
  return FILTER_CURRENCY_PRESETS.map((preset) => {
    if (preset.multiChain) {
      return {
        id: preset.id,
        label: preset.label,
        cryptoName: preset.cryptoName,
        multiChain: true,
        modeTag: preset.modeTag,
        messageText: String(WALLET_RECEIVE_MULTICHAIN_NETWORKS.length),
      };
    }
    return {
      id: preset.id,
      label: preset.label,
      cryptoName: preset.cryptoName,
      chainTagLabel: preset.chainTagLabel,
    };
  });
}