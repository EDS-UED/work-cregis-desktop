import { definePersistedState } from '@/utils/definePersistedState';
import { parseCurrencyNetworkSelection } from '@/scenes/shared/parseCurrencyNetworkSelection';
import {
  WALLET_ADDRESS_DEFAULT_SELECTION,
  type WalletAddressCurrencySelection,
} from './walletAddressCurrencyPickerData';

const selection = definePersistedState<WalletAddressCurrencySelection>({
  id: 'wallet.address-currency-selection',
  tier: 'preference',
  defaults: () => ({ ...WALLET_ADDRESS_DEFAULT_SELECTION }),
  parse: parseCurrencyNetworkSelection<WalletAddressCurrencySelection>,
});

export function useWalletAddressCurrencySelection() {
  function setSelection(next: WalletAddressCurrencySelection) {
    selection.value = next;
  }

  return {
    selection,
    setSelection,
  };
}
