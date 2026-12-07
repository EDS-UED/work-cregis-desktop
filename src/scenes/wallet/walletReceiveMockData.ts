import { FILTER_CURRENCY_PRESETS, type FilterCurrencyPreset } from '@eds/desktop-components/organisms/filter/filterCurrencyPresets';
import {
  resolveSampleAddressForSymbol,
  resolveSubAddressAddressFamily,
  type CryptoAddressFamily,
} from '@/scenes/tasks/list-field/listFieldCryptoSampleAddresses';
import {
  resolveWalletReceiveNativeNetworkForPreset,
  WALLET_RECEIVE_MULTICHAIN_NETWORKS,
} from './walletReceiveNativeNetworkRegistry';

export type WalletReceiveNetworkOption = {
  id: string;
  label: string;
  cryptoName?: string;
  /** 展示用脱敏合约尾号 */
  contractMasked?: string;
  contractAddress?: string;
};

const USDT_PRESET = FILTER_CURRENCY_PRESETS.find((option) => option.label === 'USDT');

/** 演示：按币种+网络稳定派生脱敏合约尾号（各组合均展示合约信息行）。 */
function contractOverlayForNetwork(
  preset: FilterCurrencyPreset,
  networkKey: string,
): Pick<WalletReceiveNetworkOption, 'contractMasked' | 'contractAddress'> {
  if (preset.label === 'USDT' && networkKey === 'avax-c') {
    return {
      contractMasked: '***98877',
      contractAddress: '0x9887700000000000000000000000000000000000',
    };
  }

  const pairKey = `${preset.id}:${networkKey}`;
  let hash = 0;
  for (let i = 0; i < pairKey.length; i += 1) {
    hash = (Math.imul(31, hash) + pairKey.charCodeAt(i)) | 0;
  }
  const unsigned = hash >>> 0;
  const tail = String(10000 + (unsigned % 90000)).padStart(5, '0').slice(-5);
  const addressBody = unsigned.toString(16).padStart(8, '0').slice(0, 8);
  return {
    contractMasked: `***${tail}`,
    contractAddress: `0x${addressBody}${'0'.repeat(32)}`.slice(0, 42),
  };
}

function withContractOverlay(
  preset: FilterCurrencyPreset,
  option: WalletReceiveNetworkOption,
): WalletReceiveNetworkOption {
  if (option.contractMasked?.trim()) return option;
  return { ...option, ...contractOverlayForNetwork(preset, option.id) };
}

export function resolveWalletReceiveCurrencyPreset(
  currencyId: string | null,
): FilterCurrencyPreset | undefined {
  if (!currencyId) return undefined;
  return FILTER_CURRENCY_PRESETS.find((option) => option.id === currencyId);
}

export function resolveWalletReceiveNetworkOptions(
  currencyId: string | null,
): readonly WalletReceiveNetworkOption[] {
  const preset = resolveWalletReceiveCurrencyPreset(currencyId);
  if (!preset) return [];

  if (preset.multiChain) {
    return WALLET_RECEIVE_MULTICHAIN_NETWORKS.map((network) =>
      withContractOverlay(preset, {
        id: network.key,
        label: network.label,
        cryptoName: network.cryptoName,
        ...contractOverlayForNetwork(preset, network.key),
      }),
    );
  }

  return [
    withContractOverlay(
      preset,
      resolveWalletReceiveNativeNetworkForPreset(preset, (networkKey) =>
        contractOverlayForNetwork(preset, networkKey),
      ),
    ),
  ];
}

const WALLET_RECEIVE_DEPOSIT_ADDRESS_BY_PAIR: Record<string, string> = {
  [`${USDT_PRESET?.id ?? '0-usdt'}:avax-c`]:
    '0xc13fda27301ef1d34cd3fc7a086a23824e94b0ed',
};

export function resolveWalletReceiveDepositAddress(
  currencyId: string | null,
  networkId: string | null,
): string | null {
  if (!currencyId || !networkId) return null;
  const key = `${currencyId}:${networkId}`;
  const pinned = WALLET_RECEIVE_DEPOSIT_ADDRESS_BY_PAIR[key];
  if (pinned) return pinned;

  const preset = resolveWalletReceiveCurrencyPreset(currencyId);
  if (!preset) return null;

  const network = resolveWalletReceiveNetworkOptions(currencyId).find(
    (row) => row.id === networkId,
  );
  const family = resolveSubAddressAddressFamily(preset.label, network?.label ?? networkId);
  const poolIndex = Math.max(1, (networkId.charCodeAt(0) % 5) + 1);
  return resolveSampleAddressForSymbol(preset.label, poolIndex, family);
}