<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  EgButton,
  EgCheckbox,
  EgCrypto,
  EgDivider,
  EgGasFeePopover,
  EgSkid,
  closeAllAnchoredTooltips,
} from '@eds/desktop-components';
import comboActionStyles from '@eds/desktop-components/molecules/combo/ComboAction.module.css';
import { useAppI18n } from '@/composables/useAppI18n';
import { useSkidPanelActionDivider } from '@/scenes/manage/overview/useSkidPanelActionDivider';
import { MINER_FEE_POPOVER_TITLE_KEY } from '@/scenes/tasks/shared/minerFeeProfile';
import { buildStellarXrplPendingTrustlineTokens } from './stellarXrplTrustlineDemoTokens';
import {
  resolveStellarXrplTrustlineGasFeeNetwork,
  STELLAR_XRPL_TRUSTLINE_MINER_FEE_OPERATION_COUNT,
} from './resolveStellarXrplTrustlineMinerFeeProfile';
import { useStellarXrplTrustlineConfirmFlow } from './useStellarXrplTrustlineConfirmFlow';
import { useStellarXrplOverlayFlow } from './useStellarXrplOverlayFlow';
import styles from './StellarXrplTrustlineSkidHost.module.css';

const emit = defineEmits<{
  close: [];
}>();

const { ui } = useAppI18n();
const flow = useStellarXrplOverlayFlow();

const session = computed(() =>
  flow.session.value?.kind === 'trustline' ? flow.session.value : null,
);

const selectedTokenSymbols = ref<string[]>([]);

const { beginVerifyAfterMinerFee } = useStellarXrplTrustlineConfirmFlow({
  onSettled: () => {
    emit('close');
  },
});

const gasFeePopoverRef = ref<{ close?: () => void; open?: () => void } | null>(null);
const skidActionRootRef = ref<HTMLElement | null>(null);
const { actionDividerVisible, scheduleActionDividerCheck } =
  useSkidPanelActionDivider(skidActionRootRef);

watch(
  () => flow.session.value,
  (next) => {
    if (next?.kind !== 'trustline') return;
    selectedTokenSymbols.value = [];
    closeAllAnchoredTooltips();
  },
);

watch(selectedTokenSymbols, () => {
  scheduleActionDividerCheck();
});

const trustlineTokens = computed(() => {
  const ledger = session.value?.context.ledger ?? 'stellar';
  return buildStellarXrplPendingTrustlineTokens(ledger);
});

const allTokenSymbols = computed(() => trustlineTokens.value.map((token) => token.symbol));

const selectAllChecked = computed(
  () =>
    allTokenSymbols.value.length > 0
    && allTokenSymbols.value.every((symbol) => selectedTokenSymbols.value.includes(symbol)),
);

const selectAllIndeterminate = computed(() => {
  const selectedCount = selectedTokenSymbols.value.length;
  return selectedCount > 0 && !selectAllChecked.value;
});

const gasFeeNetwork = computed(() => {
  const ledger = session.value?.context.ledger ?? 'stellar';
  return resolveStellarXrplTrustlineGasFeeNetwork(ledger);
});

function setSelectAll(checked: boolean) {
  selectedTokenSymbols.value = checked ? [...allTokenSymbols.value] : [];
}

function onSelectAllRowClick(event: MouseEvent) {
  const target = event.target;
  if (target instanceof Element && target.closest('.eds-checkbox')) return;
  setSelectAll(!selectAllChecked.value);
}

function toggleToken(symbol: string, checked: boolean) {
  const set = new Set(selectedTokenSymbols.value);
  if (checked) set.add(symbol);
  else set.delete(symbol);
  selectedTokenSymbols.value = [...set];
}

function onTokenRowClick(symbol: string, event: MouseEvent) {
  const target = event.target;
  if (target instanceof Element && target.closest('.eds-checkbox')) return;
  toggleToken(symbol, !selectedTokenSymbols.value.includes(symbol));
}

function onCancel() {
  emit('close');
}

function onSkidConfirm() {
  if (!selectedTokenSymbols.value.length) return;
  gasFeePopoverRef.value?.open?.();
}

function onGasFeeConfirm() {
  if (!selectedTokenSymbols.value.length) return;
  gasFeePopoverRef.value?.close?.();
  beginVerifyAfterMinerFee();
}
</script>

<template>
  <div :class="styles.skidHost">
    <EgSkid
      :title="ui('Establish Trustline')"
      show-button
      action-tone="decor"
      :confirm-label="ui('Confirm')"
      @close="onCancel"
    >
      <template #action>
        <div ref="skidActionRootRef" :class="comboActionStyles.skidRoot">
          <EgDivider :hide="!actionDividerVisible" />
          <div :class="[comboActionStyles.skidActions, styles.skidActionsWithMinerFee]">
            <EgButton
              :class="[comboActionStyles.fullWidth, styles.skidConfirmButton]"
              tone="decor"
              variant="solid"
              size="md"
              :disabled="!selectedTokenSymbols.length"
              @click="onSkidConfirm"
            >
              {{ ui('Confirm') }}
            </EgButton>
            <EgGasFeePopover
              ref="gasFeePopoverRef"
              :class="styles.skidMinerFeePopoverAnchor"
              :network="gasFeeNetwork"
              :translate="ui"
              :title="ui(MINER_FEE_POPOVER_TITLE_KEY)"
              :operation-count="STELLAR_XRPL_TRUSTLINE_MINER_FEE_OPERATION_COUNT"
              :transaction-count="1"
              :prefer-batch-total-summary="false"
              boundary-selector=".app-preview"
              @confirm="onGasFeeConfirm"
            >
              <template #trigger>
                <span
                  :class="styles.skidMinerFeeTriggerFill"
                  data-eds-trigger-metrics
                  aria-hidden="true"
                />
              </template>
            </EgGasFeePopover>
          </div>
        </div>
      </template>
      <div :class="styles.skidBody">
        <section :class="styles.section">
          <p :class="styles.hint">
            {{ ui('Stellar Xrpl Trustline Select Hint') }}
          </p>
          <div :class="styles.tokenList">
            <div
              :class="styles.tokenRow"
              role="button"
              tabindex="0"
              @click="onSelectAllRowClick"
              @keydown.enter.prevent="setSelectAll(!selectAllChecked)"
              @keydown.space.prevent="setSelectAll(!selectAllChecked)"
            >
              <EgCheckbox
                :model-value="selectAllChecked"
                :indeterminate="selectAllIndeterminate"
                @update:model-value="setSelectAll($event === true)"
                @click.stop
              />
              <span class="typography-body-medium">{{ ui('Stellar Xrpl Trustline Select All') }}</span>
            </div>
            <div
              v-for="token in trustlineTokens"
              :key="token.symbol"
              :class="styles.tokenRow"
              role="button"
              tabindex="0"
              @click="onTokenRowClick(token.symbol, $event)"
              @keydown.enter.prevent="
                toggleToken(token.symbol, !selectedTokenSymbols.includes(token.symbol))
              "
              @keydown.space.prevent="
                toggleToken(token.symbol, !selectedTokenSymbols.includes(token.symbol))
              "
            >
              <EgCheckbox
                :model-value="selectedTokenSymbols.includes(token.symbol)"
                @update:model-value="toggleToken(token.symbol, $event === true)"
                @click.stop
              />
              <div :class="styles.tokenMeta">
                <EgCrypto
                  :name="token.cryptoName"
                  fit
                  :class="styles.tokenCrypto"
                />
                <span class="typography-body-medium">{{ token.symbol }}</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </EgSkid>
  </div>
</template>