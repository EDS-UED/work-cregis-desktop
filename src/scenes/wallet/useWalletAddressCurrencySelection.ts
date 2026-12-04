import { ref } from 'vue';
import {
  WALLET_ADDRESS_DEFAULT_SELECTION,
  type WalletAddressCurrencySelection,
} from './walletAddressCurrencyPickerData';

const selection = ref<WalletAddressCurrencySelection>({
  ...WALLET_ADDRESS_DEFAULT_SELECTION,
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