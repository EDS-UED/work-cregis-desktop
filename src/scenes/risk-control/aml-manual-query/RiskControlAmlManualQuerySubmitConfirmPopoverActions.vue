<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import {
  EgAnchoredPopover,
  EgButton,
  POPOVER_PRESET_WIDTH_BASE,
  type ButtonVariant,
} from '@eds/desktop-components';
import { useAppI18n } from '@/composables/useAppI18n';
import { formatGroupedNumber } from '@/utils/formatGroupedDisplay';
import triggerStyles from '@/scenes/risk-control/riskControlAmlActionPopoverTrigger.module.css';
import {
  AML_MANUAL_QUERY_PAID_FEE_WHEN_NO_FREE_DISPLAY,
  resolveAmlManualQueryUsesFreeQuota,
  teamAmlFreeRemainingQueries,
} from './teamAmlFreeQueryQuota';
import styles from './RiskControlAmlManualQuerySubmitConfirmPopoverActions.module.css';

type ComboTone = 'brand' | 'decor';

const props = defineProps<{
  tone: ComboTone;
  variant?: ButtonVariant;
  confirmDisabled: boolean;
  confirmLabel: string;
  cancelLabel: string;
  popoverTitle: string;
  /** Shell Debug：递增后自动展开确认 Popover。 */
  submitConfirmPreviewPulse?: number;
}>();

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();

const { ui } = useAppI18n();

const popoverRef = ref<{ open: () => void } | null>(null);

function onConfirm(close: () => void) {
  emit('confirm');
  close();
}

watch(
  () => props.submitConfirmPreviewPulse,
  (pulse, previous) => {
    if (pulse === undefined || pulse === previous) return;
    void nextTick(() => {
      requestAnimationFrame(() => {
        if (props.confirmDisabled) return;
        popoverRef.value?.open();
      });
    });
  },
);
</script>

<template>
  <EgAnchoredPopover
    ref="popoverRef"
    placement="top"
    align="center"
    boundary-selector=".eds-popup"
    teleport-to=".app-preview"
    width-mode="fixed"
    :width="POPOVER_PRESET_WIDTH_BASE"
    height-mode="adaptive"
    top-tool
    :top-tool-title="popoverTitle"
    :top-tool-closable="true"
  >
    <template #trigger="{ onClick, active }">
      <span
        :class="[
          triggerStyles.triggerHost,
          active && triggerStyles.triggerDecorSolidPressed,
        ]"
      >
        <EgButton
          :tone="tone"
          :variant="variant ?? 'solid'"
          size="md"
          :disabled="confirmDisabled"
          :aria-expanded="active"
          @click="onClick"
        >
          {{ confirmLabel }}
        </EgButton>
      </span>
    </template>
    <template #default="{ close }">
      <div data-eds-confirm-popover :class="styles.panelRoot">
        <p :class="styles.message">
          <template v-if="resolveAmlManualQueryUsesFreeQuota()">
            {{ ui('AML manual query submit confirm free lead') }}
            <span :class="styles.emphasis">{{
              formatGroupedNumber(teamAmlFreeRemainingQueries)
            }}</span>
            {{ ui('AML manual query submit confirm free trail') }}
          </template>
          <template v-else>
            {{ ui('AML manual query submit confirm paid lead') }}
            <span :class="styles.emphasis">0</span>
            {{ ui('AML manual query submit confirm paid mid') }}
            <span :class="styles.emphasis">{{
              AML_MANUAL_QUERY_PAID_FEE_WHEN_NO_FREE_DISPLAY
            }}</span>
            {{ ui('AML manual query submit confirm paid trail') }}
          </template>
        </p>
        <div :class="styles.actions">
          <EgButton
            tone="decor"
            variant="solid"
            size="md"
            @click="onConfirm(close)"
          >
            {{ ui('Confirm') }}
          </EgButton>
        </div>
      </div>
    </template>
  </EgAnchoredPopover>
  <EgButton tone="subtle" variant="text" size="md" @click="emit('cancel')">
    {{ cancelLabel }}
  </EgButton>
</template>