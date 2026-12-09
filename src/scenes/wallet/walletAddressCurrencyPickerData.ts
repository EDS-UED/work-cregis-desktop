import type { CryptoName } from '@eds/desktop-components';
import {
  FILTER_CURRENCY_PRESETS,
  type FilterCurrencyPreset,
} from '@eds/desktop-components/organisms/filter/filterCurrencyPresets';

export type WalletAddressCurrencySelection = {
  currencyKey: string;
  symbol: string;
  cryptoName: CryptoName;
  networkKey: string;
  networkLabel: string;
};

import { DEFAULT_MULTICHAIN_NETWORK_KEY } from '@/scenes/waas-project/waasSubAddressCurrencyPickerData';

const USDT_OPTION = FILTER_CURRENCY_PRESETS.find((option) => option.label === 'USDT');
const DEFAULT_USDT_NETWORK = USDT_OPTION?.networks?.find(
  (network) => network.key === DEFAULT_MULTICHAIN_NETWORK_KEY,
);

/** 钱包 · 地址列表默认币种：USDT · Stellar（多链默认网络）。 */
export const WALLET_ADDRESS_DEFAULT_SELECTION: WalletAddressCurrencySelection = {
  currencyKey: USDT_OPTION?.id ?? '0-usdt',
  symbol: USDT_OPTION?.label ?? 'USDT',
  cryptoName: USDT_OPTION?.cryptoName ?? 'eds-usdt-tether usd',
  networkKey: DEFAULT_USDT_NETWORK?.key ?? DEFAULT_MULTICHAIN_NETWORK_KEY,
  networkLabel: DEFAULT_USDT_NETWORK?.label ?? 'Stellar',
};

export function resolveWalletAddressCurrencyOption(
  currencyKey: string,
): FilterCurrencyPreset | undefined {
  return FILTER_CURRENCY_PRESETS.find((option) => option.id === currencyKey);
}

export function resolveWalletAddressCurrencyPresetFromSelection(
  selection: WalletAddressCurrencySelection,
): FilterCurrencyPreset | undefined {
  return resolveWalletAddressCurrencyOption(selection.currencyKey);
}

/** Toolbar 币种+网络，用于默认付款/收款地址持久化作用域。 */
export function buildWalletDefaultAddressScopeKey(
  selection: Pick<WalletAddressCurrencySelection, 'currencyKey' | 'networkKey'>,
): string {
  return `${selection.currencyKey.trim()}:${selection.networkKey.trim()}`;
}