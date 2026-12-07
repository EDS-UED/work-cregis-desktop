import type { EgFilterFieldCurrencyOption } from '@eds/desktop-components';
import { FILTER_CURRENCY_PRESETS } from '@eds/desktop-components/organisms/filter/filterCurrencyPresets';
import { WALLET_RECEIVE_MULTICHAIN_NETWORKS } from './walletReceiveNativeNetworkRegistry';

/**
 * 发送页 · 币种+网络一步 · EgCryptoTooltip 级联（与 Filter / WaaS 工具栏同源 networks）。
 */
export function buildWalletSendCurrencyNetworkFilterOptions(): EgFilterFieldCurrencyOption[] {
  return FILTER_CURRENCY_PRESETS.map((preset) => {
    if (preset.multiChain) {
      return {
        id: preset.id,
        label: preset.label,
        cryptoName: preset.cryptoName,
        multiChain: true,
        modeTag: preset.modeTag,
        messageText: String(WALLET_RECEIVE_MULTICHAIN_NETWORKS.length),
        networks: WALLET_RECEIVE_MULTICHAIN_NETWORKS.map((network) => ({
          key: network.key,
          label: network.label,
          cryptoName: network.cryptoName,
        })),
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