<script setup lang="ts">
import { computed } from 'vue';
import { EgCryptoTooltip } from '@eds/desktop-components';
import { buildToolbarCryptoPickerModelValue } from '@/scenes/shared/buildToolbarCryptoPickerModelValue';
import { parseWaasSubAddressCurrencyPickerValue } from '@/scenes/waas-project/buildWaasSubAddressCurrencyFilterOptions';
import { DEFAULT_MULTICHAIN_NETWORK_KEY } from '@/scenes/waas-project/waasSubAddressCurrencyPickerData';
import { resolveWalletReceiveNativeNetworkForPreset } from './walletReceiveNativeNetworkRegistry';
import { resolveWalletAddressCurrencyOption } from './walletAddressCurrencyPickerData';
import { useWalletAddressCurrencySelection } from './useWalletAddressCurrencySelection';
import styles from './WalletAddressCurrencyPicker.module.css';

const { selection, setSelection } = useWalletAddressCurrencySelection();

const pickerValue = computed({
  get: () =>
    buildToolbarCryptoPickerModelValue(
      selection.value.currencyKey,
      selection.value.networkKey,
    ),
  set: (raw: string) => {
    const { currencyKey, networkKey } = parseWaasSubAddressCurrencyPickerValue(raw);
    const option = resolveWalletAddressCurrencyOption(currencyKey);
    if (!option) return;

    const network = networkKey
      ? option.networks?.find((item) => item.key === networkKey)
      : option.multiChain
        ? option.networks?.find((item) => item.key === DEFAULT_MULTICHAIN_NETWORK_KEY)
          ?? option.networks?.[0]
        : undefined;

    const native =
      !network && !option.multiChain
        ? resolveWalletReceiveNativeNetworkForPreset(option)
        : null;

    setSelection({
      currencyKey: option.id,
      symbol: option.label,
      cryptoName: option.cryptoName,
      networkKey: network?.key ?? native?.id ?? '',
      networkLabel: network?.label ?? native?.label ?? '',
    });
  },
});
</script>

<template>
  <div :class="styles.root">
    <EgCryptoTooltip
      v-model="pickerValue"
      :class="styles.toolbarPicker"
      trigger-style="text"
      trigger-width-mode="trigger"
      module-menu-title
      boundary-selector=".app-preview"
      cascade-placement="auto"
      picker-align="start"
      :close-on-scroll="false"
    />
  </div>
</template>