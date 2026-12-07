<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import {
  EgButton,
  EgCrypto,
  EgCryptoTooltip,
  EgFormSubmission,
  EgIcon,
  EgTag,
  EgLayout,
  EgLinkButton,
  EgMotionProcessing,
  EgToolBar,
  closeAllAnchoredTooltips,
  type CryptoName,
} from '@eds/desktop-components';
import { parseFilterCurrencyValue } from '@eds/desktop-components/organisms/filter/filterCurrencyPresets';
import StellarXrplTrustlineSkidPanel from '@/scenes/shared/stellarXrpl/StellarXrplTrustlineSkidPanel.vue';
import { useStellarXrplTrustlineSkidHost } from '@/scenes/shared/stellarXrpl/useStellarXrplTrustlineSkidHost';
import { buildWalletSendCurrencyNetworkFilterOptions } from './buildWalletReceiveCurrencyFilterOptions';
import { useAppI18n } from '@/composables/useAppI18n';
import { useCopyableValue } from '@/composables/useCopyableValue';
import { useScrollChromeScrim } from '@/scenes/tasks/shared/useScrollChromeScrim';
import {
  resolveWalletReceiveCurrencyPreset,
  resolveWalletReceiveDepositAddress,
  resolveWalletReceiveNetworkOptions,
} from './walletReceiveMockData';
import {
  consumeWalletReceivePrefill,
  type WalletReceivePrefill,
} from './walletShellNavigation';
import {
  resolveWalletReceiveAddressSubmission,
  resolveWalletReceiveStellarXrplContext,
} from './walletReceiveStellarXrplContext';
import styles from './WalletReceivePage.module.css';

const { ui } = useAppI18n();
const { copied, copyValue } = useCopyableValue();
const { stellarXrplFlow, stellarTrustlineSkidOpen, closeStellarTrustlineSkid } =
  useStellarXrplTrustlineSkidHost();

const scrollRef = ref<HTMLElement | null>(null);
const contentRef = ref<HTMLElement | null>(null);
const { canScroll, topScrim, update } = useScrollChromeScrim(scrollRef, {
  contentRef,
});

const toolbarScrimActive = computed(() => canScroll.value && topScrim.value);

const walletReceiveCurrencyOptions = buildWalletSendCurrencyNetworkFilterOptions();

const selectedCurrencyId = ref<string | null>(null);
const selectedNetworkId = ref<string | null>(null);

const applyingCurrencyNetworkPickerSync = ref(false);

const currencyNetworkPickerValue = computed({
  get: () => {
    const currencyId = selectedCurrencyId.value ?? '';
    const networkId = selectedNetworkId.value ?? '';
    if (!currencyId) return '';
    if (!networkId) return currencyId;
    return `${currencyId}:${networkId}`;
  },
  set: (raw: string) => {
    const { currencyId, networkKey } = parseFilterCurrencyValue(raw);
    const nextCurrency = currencyId.trim() || null;
    const nextNetwork = networkKey.trim() || null;

    if (!nextCurrency) {
      selectedCurrencyId.value = null;
      selectedNetworkId.value = null;
      return;
    }

    const currencyChanged = nextCurrency !== selectedCurrencyId.value;

    if (!currencyChanged && nextNetwork) {
      selectedNetworkId.value = nextNetwork;
      return;
    }

    applyingCurrencyNetworkPickerSync.value = true;
    try {
      if (nextNetwork) {
        selectedNetworkId.value = nextNetwork;
        selectedCurrencyId.value = nextCurrency;
        return;
      }

      selectedCurrencyId.value = nextCurrency;

      const preset = resolveWalletReceiveCurrencyPreset(nextCurrency);
      if (preset?.multiChain) {
        selectedNetworkId.value = null;
        return;
      }

      const options = resolveWalletReceiveNetworkOptions(nextCurrency);
      selectedNetworkId.value =
        options.length === 1 ? options[0]?.id ?? null : null;
    } finally {
      applyingCurrencyNetworkPickerSync.value = false;
    }
  },
});

const selectedCurrency = computed(() =>
  resolveWalletReceiveCurrencyPreset(selectedCurrencyId.value) ?? null,
);

const networkOptions = computed(() =>
  resolveWalletReceiveNetworkOptions(selectedCurrencyId.value),
);

const selectedNetwork = computed(() =>
  networkOptions.value.find((row) => row.id === selectedNetworkId.value) ?? null,
);

const receivePrefillSnapshot = ref<WalletReceivePrefill | null>(null);
const applyingReceivePrefill = ref(false);

const depositAddress = computed(() => {
  const prefill = receivePrefillSnapshot.value;
  if (
    prefill?.depositAddress &&
    prefill.currencyId === selectedCurrencyId.value &&
    prefill.networkId === selectedNetworkId.value
  ) {
    return prefill.depositAddress;
  }
  return resolveWalletReceiveDepositAddress(selectedCurrencyId.value, selectedNetworkId.value);
});

const addressFieldLabel = computed(() => {
  const symbol = selectedCurrency.value?.label;
  if (!symbol) return '';
  return `${symbol} ${ui('Wallet Receive Address Field Suffix')}`;
});

const depositHintText = computed(() => {
  const symbol = selectedCurrency.value?.label;
  if (!symbol) return '';
  return `${ui('Wallet Receive Deposit Hint Lead')}${symbol}${ui('Wallet Receive Deposit Hint Tail')}`;
});

const receiveStellarXrplContext = computed(() => {
  const prefill = receivePrefillSnapshot.value;
  if (
    prefill?.stellarXrplContext &&
    prefill.currencyId === selectedCurrencyId.value &&
    prefill.networkId === selectedNetworkId.value
  ) {
    return prefill.stellarXrplContext;
  }
  return resolveWalletReceiveStellarXrplContext(
    selectedCurrencyId.value,
    selectedNetwork.value?.label,
  );
});

const showAddressInactiveTag = computed(
  () => receiveStellarXrplContext.value?.activation === 'inactive',
);

const showAddressTrustlineMissingTag = computed(() => {
  const ctx = receiveStellarXrplContext.value;
  if (!ctx || ctx.activation === 'inactive') return false;
  return ctx.kind === 'token' && ctx.trustline === 'missing';
});

const addressSubmission = computed(() =>
  resolveWalletReceiveAddressSubmission(
    receiveStellarXrplContext.value,
    depositHintText.value,
    ui,
  ),
);

const qrCenterCryptoName = computed(() => selectedCurrency.value?.cryptoName ?? null);

type ReceiveStepMarker = 'processing' | 'completed' | 'waiting';

const receiveSteps = computed(() => {
  const currencyNetworkDone =
    Boolean(selectedCurrencyId.value) && Boolean(selectedNetworkId.value);

  const markerFor = (index: number): ReceiveStepMarker => {
    if (index === 0) {
      return currencyNetworkDone ? 'completed' : 'processing';
    }
    if (!currencyNetworkDone) return 'waiting';
    return depositAddress.value ? 'completed' : 'processing';
  };

  return [
    {
      id: 'currencyNetwork',
      label: ui('Wallet Receive Select Currency'),
      marker: markerFor(0),
    },
    {
      id: 'address',
      label: ui('Wallet Receive Address Step'),
      marker: markerFor(1),
    },
  ] as const;
});

watch(selectedCurrencyId, (currencyId, prevCurrencyId) => {
  if (applyingReceivePrefill.value || applyingCurrencyNetworkPickerSync.value) return;
  if (currencyId === prevCurrencyId) return;

  if (!currencyId) {
    selectedNetworkId.value = null;
    return;
  }

  const options = resolveWalletReceiveNetworkOptions(currencyId);
  const networkStillValid =
    Boolean(selectedNetworkId.value)
    && options.some((row) => row.id === selectedNetworkId.value);

  if (networkStillValid) return;

  selectedNetworkId.value = null;

  const preset = resolveWalletReceiveCurrencyPreset(currencyId);
  if (preset?.multiChain) return;

  if (options.length === 1) {
    selectedNetworkId.value = options[0]?.id ?? null;
  }
});

watch([selectedCurrencyId, selectedNetworkId], () => {
  void nextTick(() => update());
});

function onCopyDepositAddress(event: MouseEvent) {
  const value = depositAddress.value;
  if (!value) return;
  void copyValue(value, event);
}

function onEstablishTrustlineFromReceive() {
  const context = receiveStellarXrplContext.value;
  const address = depositAddress.value?.trim();
  if (!context || !address || !showAddressTrustlineMissingTag.value) return;
  closeAllAnchoredTooltips();
  stellarXrplFlow.openTrustline({
    rowId: `wallet-receive:${address}`,
    address,
    context,
  });
}

function applyReceivePrefill(prefill: WalletReceivePrefill) {
  const preset = resolveWalletReceiveCurrencyPreset(prefill.currencyId);
  if (!preset) return;

  applyingReceivePrefill.value = true;
  receivePrefillSnapshot.value = prefill;
  selectedCurrencyId.value = prefill.currencyId;

  const options = resolveWalletReceiveNetworkOptions(prefill.currencyId);
  const match = options.find((row) => row.id === prefill.networkId);
  if (match) {
    selectedNetworkId.value = match.id;
  } else if (options.length === 1) {
    selectedNetworkId.value = options[0]?.id ?? null;
  } else {
    selectedNetworkId.value = prefill.networkId || null;
  }

  void nextTick(() => {
    applyingReceivePrefill.value = false;
    update();
  });
}

onMounted(() => {
  const prefill = consumeWalletReceivePrefill();
  if (prefill) {
    applyReceivePrefill(prefill);
    return;
  }
  update();
});
</script>

<template>
  <div :class="styles.pageNest">
    <EgLayout
      v-model:show-skid="stellarTrustlineSkidOpen"
      type="empty"
      show-toolbar
      class="eds-layout-chrome-overlay"
    >
      <template #toolbar>
        <div :class="styles.toolbarSkidHost">
          <EgToolBar
            :title="ui('Receive')"
            :show-operation="false"
            :show-divider="toolbarScrimActive"
            :frosted="toolbarScrimActive"
          />
          <button
            v-if="stellarTrustlineSkidOpen"
            type="button"
            :class="styles.skidDismissBackdrop"
            :aria-label="ui('Close')"
            @click="closeStellarTrustlineSkid"
          />
        </div>
      </template>

      <div ref="scrollRef" :class="styles.scrollBody">
        <button
          v-if="stellarTrustlineSkidOpen"
          type="button"
          :class="styles.skidDismissBackdrop"
          :aria-label="ui('Close')"
          @click="closeStellarTrustlineSkid"
        />
        <main ref="contentRef" class="desktopTokens" :class="styles.content">
          <div
            v-for="step in receiveSteps"
            :key="step.id"
            :class="styles.stepRow"
          >
            <div :class="styles.stepBody">
                <div :class="styles.stepHeader">
                  <span
                    :class="[
                      styles.marker,
                      step.marker === 'completed' && styles.markerCompleted,
                      step.marker === 'processing' && styles.markerProcessing,
                      step.marker === 'waiting' && styles.markerDefault,
                    ]"
                  >
                    <EgMotionProcessing
                      v-if="step.marker === 'processing'"
                      :class="styles.markerMotionProcessing"
                    />
                    <span
                      v-else-if="step.marker === 'completed'"
                      :class="styles.markerCompletedGlyph"
                    >
                      <EgIcon name="eds-tick-mini" size="sm" fit />
                    </span>
                    <span v-else :class="styles.markerWaitingGlyph">
                      <EgIcon name="eds-tick-mini" size="sm" fit />
                    </span>
                  </span>
                  <p
                    :class="[
                      styles.stepTitle,
                      step.marker === 'waiting' && styles.stepTitlePending,
                    ]"
                  >
                    {{ step.label }}
                  </p>
                </div>

                <template v-if="step.id === 'currencyNetwork'">
                  <div :class="styles.currencyNetworkFields">
                    <div :class="styles.selectHost">
                      <EgCryptoTooltip
                        v-model="currencyNetworkPickerValue"
                        :class="styles.currencyPicker"
                        :currency-options="walletReceiveCurrencyOptions"
                        :placeholder="ui('Please Select')"
                        trigger-style="subtle"
                        trigger-width-mode="trigger"
                        boundary-selector=".app-preview"
                        cascade-placement="auto"
                        picker-align="start"
                        :close-on-scroll="false"
                      />
                    </div>
                    <p
                      v-if="selectedNetworkId && selectedNetwork"
                      :class="styles.contractRow"
                    >
                      <span :class="styles.contractLead">{{
                        ui('Wallet Receive Contract Info')
                      }}</span>
                      <span :class="styles.contractMasked">{{
                        selectedNetwork.contractMasked
                      }}</span>
                      <EgLinkButton
                        :class="styles.contractView"
                        tone="brand"
                        size="sm"
                        href="#"
                        @click.prevent
                      >
                        {{ ui('Wallet Receive Contract View') }}
                      </EgLinkButton>
                    </p>
                  </div>
                </template>

                <div
                  v-else-if="
                    step.id === 'address' &&
                    step.marker !== 'waiting' &&
                    selectedNetworkId &&
                    depositAddress
                  "
                  :class="styles.selectHost"
                >
                  <div :class="styles.addressCard">
                    <div class="motion-ease is-paint" :class="styles.addressRow">
                      <div
                        :class="styles.qrHost"
                        role="img"
                        :aria-label="ui('Overview Recharge Qr Code')"
                      >
                        <div :class="styles.qrCanvas">
                          <span :class="styles.qrGraphic" aria-hidden="true">
                            <EgIcon name="eds-image-qr-code" fit />
                          </span>
                          <span
                            v-if="qrCenterCryptoName"
                            :class="styles.qrCenterMark"
                            aria-hidden="true"
                          >
                            <span :class="styles.qrCenterSymbol">
                              <EgCrypto
                                :name="qrCenterCryptoName"
                                size="md"
                                fit
                              />
                            </span>
                          </span>
                        </div>
                      </div>

                      <div :class="styles.addressMain">
                        <p :class="styles.addressFieldLabel">
                          {{ addressFieldLabel }}
                        </p>
                        <div :class="styles.addressValueRow">
                          <span>{{ depositAddress }}</span>
                          <EgTag
                            v-if="showAddressInactiveTag"
                            :class="styles.addressInactiveTag"
                            family="system"
                            system-type="gray"
                            size="sm"
                          >
                            {{ ui('Address Not Activated') }}
                          </EgTag>
                          <EgTag
                            v-else-if="showAddressTrustlineMissingTag"
                            :class="styles.addressTrustlineTag"
                            family="system"
                            system-type="gray"
                            size="sm"
                          >
                            {{ ui('Trustline Not Established') }}
                          </EgTag>
                        </div>
                        <div
                          v-if="showAddressTrustlineMissingTag"
                          :class="styles.addressActionsRow"
                        >
                          <EgButton
                            variant="solid"
                            tone="decor"
                            size="sm"
                            width-mode="adaptive"
                            type="button"
                            @click="onEstablishTrustlineFromReceive"
                          >
                            {{ ui('Establish Trustline') }}
                          </EgButton>
                          <EgButton
                            variant="outline"
                            tone="subtle"
                            size="sm"
                            width-mode="adaptive"
                            type="button"
                            @click="onCopyDepositAddress"
                          >
                            {{ copied ? ui('Copied') : ui('Copy') }}
                          </EgButton>
                        </div>
                        <EgButton
                          v-else
                          :class="styles.copyButton"
                          variant="solid"
                          tone="decor"
                          size="sm"
                          width-mode="adaptive"
                          type="button"
                          @click="onCopyDepositAddress"
                        >
                          {{ copied ? ui('Copied') : ui('Copy') }}
                        </EgButton>
                        <EgFormSubmission
                          :class="styles.depositNotes"
                          :type="addressSubmission.type"
                          :text="addressSubmission.text"
                          :show-link="addressSubmission.showLink"
                          :link-label="
                            addressSubmission.linkLabelKey
                              ? ui(addressSubmission.linkLabelKey)
                              : undefined
                          "
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
          </div>
        </main>
      </div>

      <template #skid>
        <StellarXrplTrustlineSkidPanel @close="closeStellarTrustlineSkid" />
      </template>
    </EgLayout>
  </div>
</template>