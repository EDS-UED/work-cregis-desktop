<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { TooltipWidthMode } from '@eds/desktop-components';
import {
  EgDivider,
  EgFlotationMenu,
  EgFlotationMenuItem,
  EgIcon,
  EgTabs,
  EgTag,
} from '@eds/desktop-components';
import {
  COPYABLE_OVERFLOW_MENU_CLASS,
  COPYABLE_OVERFLOW_TOOLTIP_MAX_WIDTH,
} from '@eds/desktop-components/molecules/tooltip/textOverflowTooltipConstants';
import { useAppI18n } from '@/composables/useAppI18n';
import {
  listWalletSendRecipientAddressBookRows,
  WALLET_SEND_RECIPIENT_INTERNAL_GROUPS,
  WALLET_SEND_RECIPIENT_PICKER_PANEL_HEIGHT,
  WALLET_SEND_RECIPIENT_PICKER_TABS,
  WALLET_SEND_RECIPIENT_RECENT_ROWS,
  type WalletSendRecipientPickerRow,
  type WalletSendRecipientPickerTabId,
} from './walletSendRecipientPickerMockData';
import styles from './WalletSendRecipientAddressPickerMenu.module.css';

const props = defineProps<{
  menuWidth?: number;
  menuWidthMode: TooltipWidthMode;
  closeMenu: () => void;
  currencyId: string | null;
  networkId: string | null;
}>();

const emit = defineEmits<{
  select: [payload: { address: string; alias?: string }];
  /** 切换 Tab 时保持接收方输入框聚焦（光标闪烁）。 */
  retainInputFocus: [];
}>();

const { ui } = useAppI18n();

const activeTabIndex = ref(0);

const tabLabels = computed(() =>
  WALLET_SEND_RECIPIENT_PICKER_TABS.map((tab) => ui(tab.labelCatalogKey)),
);

const activeTabId = computed((): WalletSendRecipientPickerTabId => {
  const tab = WALLET_SEND_RECIPIENT_PICKER_TABS[activeTabIndex.value];
  return tab?.id ?? 'address-book';
});

const addressBookRows = computed(() =>
  listWalletSendRecipientAddressBookRows(props.currencyId, props.networkId),
);

const listRef = ref<HTMLElement | null>(null);

let recipientPickInFlight = false;

function pickRow(row: WalletSendRecipientPickerRow) {
  const address = row.address.trim();
  if (!address || recipientPickInFlight) return;
  recipientPickInFlight = true;
  emit('select', { address, alias: row.alias });
  void nextTick(() => {
    props.closeMenu();
    recipientPickInFlight = false;
  });
}

function onRecipientItemActivate(row: WalletSendRecipientPickerRow, event: MouseEvent) {
  event.preventDefault();
  event.stopPropagation();
  pickRow(row);
}

function onRowPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  const rowEl = target.closest('[data-wallet-send-recipient-row-id]');
  if (!rowEl || !listRef.value?.contains(rowEl)) return;
  const rowId = rowEl.getAttribute('data-wallet-send-recipient-row-id');
  if (!rowId) return;
  const row = resolveRowById(rowId);
  if (!row) return;
  event.preventDefault();
  event.stopPropagation();
  pickRow(row);
}

function resolveRowById(rowId: string): WalletSendRecipientPickerRow | null {
  if (activeTabId.value === 'address-book') {
    return addressBookRows.value.find((row) => row.id === rowId) ?? null;
  }
  if (activeTabId.value === 'recent') {
    return WALLET_SEND_RECIPIENT_RECENT_ROWS.find((row) => row.id === rowId) ?? null;
  }
  for (const group of WALLET_SEND_RECIPIENT_INTERNAL_GROUPS) {
    const match = group.rows.find((row) => row.id === rowId);
    if (match) return match;
  }
  return null;
}

function onPickerOpened() {
  activeTabIndex.value = 0;
}

watch(activeTabIndex, () => {
  emit('retainInputFocus');
});

defineExpose({
  onPickerOpened,
});
</script>

<template>
  <EgFlotationMenu
    :class="[COPYABLE_OVERFLOW_MENU_CLASS, 'eds-flotation-menu--scene-address']"
    data-eds-anchored-tooltip-dismiss-safe
    data-no-corner-smoothing
    panel-flush
    panel-radius="radius-md"
    :width-mode="menuWidthMode"
    :width="menuWidth"
    :max-width="COPYABLE_OVERFLOW_TOOLTIP_MAX_WIDTH"
    height-mode="adaptive"
    :max-height="WALLET_SEND_RECIPIENT_PICKER_PANEL_HEIGHT"
    :show-add="false"
    :show-divider="false"
    scrollable
    list-scroll
  >
    <template #header>
      <div :class="styles.filterHeader">
        <div :class="styles.tabsHost">
          <EgTabs
            v-model="activeTabIndex"
            :labels="tabLabels"
            horizontal-gap="md"
            vertical-gap="md"
          />
        </div>
        <div :class="styles.headerDivider">
          <EgDivider type="module" direction="horizontal" />
        </div>
      </div>
    </template>

    <div
      :class="styles.root"
      data-eds-anchored-tooltip-dismiss-safe
      @pointerdown.capture="onRowPointerDown"
    >
      <div
        ref="listRef"
        :class="styles.list"
        data-eds-anchored-tooltip-dismiss-safe
      >
          <template v-if="activeTabId === 'internal'">
            <div
              v-for="(group, groupIndex) in WALLET_SEND_RECIPIENT_INTERNAL_GROUPS"
              :key="group.id"
              :class="styles.groupBlock"
            >
              <div :class="styles.groupHeader">
                <span :class="styles.groupHeaderIcon" aria-hidden="true">
                  <EgIcon name="eds-wallet" size="sm" fit />
                </span>
                <span :class="styles.groupHeaderLabel">{{ group.walletLabel }}</span>
              </div>
              <EgFlotationMenuItem
                v-for="row in group.rows"
                :key="row.id"
                :data-wallet-send-recipient-row-id="row.id"
                box-type="text"
                label-wrap
                host-tag="div"
                :label="row.address"
                @click="onRecipientItemActivate(row, $event)"
              >
                <span :class="styles.rowContent">
                  <span :class="styles.rowMain">
                    <EgTag
                      v-if="row.alias"
                      family="system"
                      system-type="solid-brand"
                      size="sm"
                    >
                      {{ row.alias }}
                    </EgTag>
                    <span :class="styles.address">{{ row.address }}</span>
                  </span>
                </span>
              </EgFlotationMenuItem>
              <div
                v-if="groupIndex < WALLET_SEND_RECIPIENT_INTERNAL_GROUPS.length - 1"
                :class="styles.groupDivider"
              >
                <EgDivider type="module" direction="horizontal" />
              </div>
            </div>
          </template>

          <template v-else>
            <EgFlotationMenuItem
              v-for="row in activeTabId === 'address-book'
                ? addressBookRows
                : WALLET_SEND_RECIPIENT_RECENT_ROWS"
              :key="row.id"
              :data-wallet-send-recipient-row-id="row.id"
              box-type="text"
              label-wrap
              host-tag="div"
              :label="row.address"
              @click="onRecipientItemActivate(row, $event)"
            >
              <span :class="styles.rowContent">
                <span :class="styles.rowMain">
                  <EgTag
                    v-if="row.alias"
                    family="system"
                    system-type="solid-brand"
                    size="sm"
                  >
                    {{ row.alias }}
                  </EgTag>
                  <span :class="styles.address">{{ row.address }}</span>
                </span>
                <span
                  v-if="row.trailingLabelCatalogKey"
                  :class="styles.rowTags"
                >
                  <EgTag family="system" system-type="stroke-subtle" size="sm">
                    {{ ui(row.trailingLabelCatalogKey) }}
                  </EgTag>
                </span>
              </span>
            </EgFlotationMenuItem>
          </template>
      </div>
    </div>
  </EgFlotationMenu>
</template>