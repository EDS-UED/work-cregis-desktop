import { definePersistedState } from '@/utils/definePersistedState';
import { parseCurrencyNetworkSelection } from '@/scenes/shared/parseCurrencyNetworkSelection';
import {
  WAAS_SUB_ADDRESS_DEFAULT_SELECTION,
  type WaasSubAddressCurrencySelection,
} from './waasSubAddressCurrencyPickerData';

const selection = definePersistedState<WaasSubAddressCurrencySelection>({
  id: 'waas.sub-address-currency-selection',
  tier: 'preference',
  defaults: () => ({ ...WAAS_SUB_ADDRESS_DEFAULT_SELECTION }),
  parse: parseCurrencyNetworkSelection<WaasSubAddressCurrencySelection>,
});

export function useWaasSubAddressCurrencySelection() {
  function setSelection(next: WaasSubAddressCurrencySelection) {
    selection.value = next;
  }

  return {
    selection,
    setSelection,
  };
}
