<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  EgCheckbox,
  EgCrypto,
  EgSkid,
} from '@eds/desktop-components';
import { useAppI18n } from '@/composables/useAppI18n';
import { showAppEndFeedback } from '@/composables/appEndFeedback';
import { closeAllAnchoredTooltips } from '@eds/desktop-components';
import { formatGroupedTrimmedAmount } from '@/utils/formatGroupedDisplay';
import { buildStellarXrplPendingTrustlineTokens } from './stellarXrplTrustlineDemoTokens';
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
const stellarFeeUnitAmount = ref('0.00001');
const xrplFeeUnitAmount = ref('0.000012');
const feeOpCount = computed(() => Math.max(1, selectedTokenSymbols.value.length));
const stellarFeePreview = computed(() =>
  formatGroupedTrimmedAmount(
    String(Number(stellarFeeUnitAmount.value) * feeOpCount.value),
  ),
);
const xrplFeePreview = computed(() =>
  formatGroupedTrimmedAmount(String(Number(xrplFeeUnitAmount.value) * feeOpCount.value)),
);

watch(
  () => flow.session.value,
  (next) => {
    if (next?.kind !== 'trustline') return;
    const ledger = next.context.ledger ?? 'stellar';
    const tokens = buildStellarXrplPendingTrustlineTokens(ledger);
    selectedTokenSymbols.value = tokens.length ? [tokens[0]!.symbol] : [];
    closeAllAnchoredTooltips();
  },
);

const trustlineTokens = computed(() => {
  const ledger = session.value?.context.ledger ?? 'stellar';
  return buildStellarXrplPendingTrustlineTokens(ledger);
});

function toggleToken(symbol: string, checked: boolean) {
  const set = new Set(selectedTokenSymbols.value);
  if (checked) set.add(symbol);
  else set.delete(symbol);
  selectedTokenSymbols.value = [...set];
}

function onCancel() {
  emit('close');
}

function onConfirm() {
  if (!selectedTokenSymbols.value.length) return;
  emit('close');
  showAppEndFeedback('Success');
}
</script>

<template>
  <EgSkid
    :title="ui('Establish Trustline')"
    show-button
    action-tone="decor"
    :confirm-label="ui('Confirm')"
    :cancel-label="ui('Cancel')"
    :confirm-disabled="!selectedTokenSymbols.length"
    @confirm="onConfirm"
    @cancel="onCancel"
  >
    <div :class="styles.skidBody">
      <p class="typography-body-medium" :class="styles.hint">
        {{ ui('Stellar Xrpl Trustline Select Hint') }}
      </p>
      <ul :class="styles.tokenList">
        <li v-for="token in trustlineTokens" :key="token.symbol" :class="styles.tokenRow">
          <EgCheckbox
            :model-value="selectedTokenSymbols.includes(token.symbol)"
            @update:model-value="toggleToken(token.symbol, $event === true)"
          />
          <EgCrypto :name="token.cryptoName" size="sm" />
          <span class="typography-body-medium">{{ token.symbol }}</span>
        </li>
      </ul>
      <div
        v-if="session?.context.ledger === 'stellar'"
        :class="styles.feeBlock"
      >
        <div class="typography-body-small">{{ ui('Stellar Miner Fee Unit Label') }}</div>
        <div class="typography-body-medium">{{ stellarFeeUnitAmount }} XLM</div>
        <div class="typography-body-small">{{ ui('Stellar Miner Fee Preview Label') }}</div>
        <div class="typography-body-medium">{{ stellarFeePreview }} XLM</div>
      </div>
      <div
        v-else-if="session?.context.ledger === 'xrpl'"
        :class="styles.feeBlock"
      >
        <div class="typography-body-small">{{ ui('Xrpl Miner Fee Unit Label') }}</div>
        <div class="typography-body-medium">{{ xrplFeeUnitAmount }} XRP</div>
        <div class="typography-body-small">{{ ui('Xrpl Miner Fee Preview Label') }}</div>
        <div class="typography-body-medium">{{ xrplFeePreview }} XRP</div>
      </div>
    </div>
  </EgSkid>
</template>