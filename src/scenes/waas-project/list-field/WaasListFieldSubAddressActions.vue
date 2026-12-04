<script setup lang="ts">
import { computed } from 'vue';
import {
  EgButton,
  EgDivider,
  EgFlotation,
  EgFlotationMenu,
  EgFlotationMenuItem,
} from '@eds/desktop-components';
import { useAppI18n } from '@/composables/useAppI18n';
import styles from './WaasListFieldSubAddressActions.module.css';
import {
  resolveWaasSubAddressMoreMenuPrimary,
  WAAS_SUB_ADDRESS_MORE_MENU_SECONDARY,
  type WaasSubAddressMoreMenuItem,
} from './waasSubAddressMoreMenuItems';
import { resolveStellarXrplContextFromRecordRow } from '@/scenes/shared/stellarXrpl/resolveStellarXrplRecordContext';
import { useStellarXrplOverlayFlow } from '@/scenes/shared/stellarXrpl/useStellarXrplOverlayFlow';
import type { PaymentEngineRecordRow } from '@/scenes/payment-engine/paymentEngineRecordConfigs';
const props = withDefaults(
  defineProps<{
    rowId: string;
    currencySymbol?: string;
    networkLabel?: string;
    address?: string;
    alias?: string;
    recordRow?: PaymentEngineRecordRow;
    boundarySelector?: string;
  }>(),
  {
    currencySymbol: 'BTC',
    networkLabel: '',
    address: '',
    alias: '',
    boundarySelector: '.eds-data-list',
  },
);

const { ui } = useAppI18n();
const stellarFlow = useStellarXrplOverlayFlow();

const primaryMenuItems = computed(() =>
  resolveWaasSubAddressMoreMenuPrimary(props.currencySymbol, props.networkLabel),
);

function resolveStellarContext() {
  if (!props.recordRow) return undefined;
  return resolveStellarXrplContextFromRecordRow(
    props.recordRow,
    props.currencySymbol,
    props.networkLabel,
  );
}

function onMoreMenuItemClick(action: WaasSubAddressMoreMenuItem, close: () => void) {
  if (action.key === 'establish-trustline') {
    const context = resolveStellarContext();
    if (context && props.address) {
      stellarFlow.openTrustline({
        rowId: props.rowId,
        address: props.address,
        alias: props.alias,
        context,
      });
    }
  }
  close();
}
</script>

<template>
  <div :class="styles.actionCell" @click.stop>
    <EgFlotation
      placement="bottom"
      align="center"
      flip
      :boundary-selector="boundarySelector"
      width-mode="adaptive"
      height-mode="adaptive"
      :show-add="false"
      :show-menu-divider="false"
      close-on-scroll
    >
      <template #trigger="{ expanded }">
        <EgButton variant="text" tone="subtle" size="md" :active="expanded" :aria-expanded="expanded">
          {{ ui('More') }}
        </EgButton>
      </template>
      <template #content="{ close }">
        <EgFlotationMenu
          panel-radius="radius-md"
          width-mode="adaptive"
          height-mode="adaptive"
          :scrollable="false"
          :show-add="false"
          :show-divider="false"
        >
          <EgFlotationMenuItem
            v-for="action in primaryMenuItems"
            :key="action.key"
            box-type="symbol-text"
            :label="ui(action.labelKey)"
            :symbol-icon="action.symbolIcon"
            :show-cascader="action.showCascader"
            :show-tag="false"
            @click="onMoreMenuItemClick(action, close)"
          />
          <div :class="styles.menuDivider">
            <EgDivider type="page" direction="horizontal" />
          </div>
          <EgFlotationMenuItem
            v-for="action in WAAS_SUB_ADDRESS_MORE_MENU_SECONDARY"
            :key="action.key"
            box-type="symbol-text"
            :label="ui(action.labelKey)"
            :symbol-icon="action.symbolIcon"
            :show-tag="false"
            @click="close()"
          />
        </EgFlotationMenu>
      </template>
    </EgFlotation>

    <EgButton variant="solid" size="md" tone="decor">
      {{ ui('Send') }}
    </EgButton>
  </div>
</template>