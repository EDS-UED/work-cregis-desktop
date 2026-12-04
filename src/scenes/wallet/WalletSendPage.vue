<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch, type Ref } from 'vue';
import {
  EgButton,
  EgColorfulTag,
  EgComboPageButton,
  EgCrypto,
  EgCryptoTooltip,
  EgDialog,
  EgDialogPopup,
  EgDivider,
  EgFlotation,
  EgFlotationMenu,
  EgFlotationMenuItem,
  EgFlotationTrigger,
  EgIcon,
  EgInput,
  EgLayout,
  EgLinkButton,
  EgMotionProcessing,
  EgTag,
  EgToolBar,
  closeBarBlockingAnchoredTooltips,
  type CryptoName,
} from '@eds/desktop-components';
import comboActionStyles from '@eds/desktop-components/molecules/combo/ComboAction.module.css';
import { showAppEndFeedback } from '@/composables/appEndFeedback';
import { useAppI18n } from '@/composables/useAppI18n';
import { selectAppShellModuleMenuItem } from '@/app/appShellMenuNavigation';
import { useScrollChromeScrim } from '@/scenes/tasks/shared/useScrollChromeScrim';
import { usePopupShellLifecycle } from '@/scenes/tasks/shared/usePopupShellLifecycle';
import {
  formatStellarXrplValidationMessage,
  validateStellarXrplSendToRecipient,
} from '@/scenes/shared/stellarXrpl/stellarXrplValidation';
import {
  resolveWalletSendEndpointStellarContext,
  resolveWalletSendRecipientDisplayMeta,
} from './resolveWalletSendStellarXrpl';
import WalletSendEndpointAddressFitText from './WalletSendEndpointAddressFitText.vue';
import { formatGroupedTrimmedAmount } from '@/utils/formatGroupedDisplay';
import { buildWalletReceiveCurrencyFilterOptions } from './buildWalletReceiveCurrencyFilterOptions';
import {
  resolveWalletReceiveCurrencyPreset,
  resolveWalletReceiveNetworkOptions,
} from './walletReceiveMockData';
import {
  listWalletSendSenderOptions,
  resolveWalletSendDefaultSenderId,
  resolveWalletSendAvailableBalance,
  resolveWalletSendFiatUsdApprox,
  resolveWalletSendPairKey,
  resolveWalletSendSenderOption,
  resolveWalletSendShowDefaultPayoutTag,
  type WalletSendEndpoint,
  WALLET_SEND_DEMO_AMOUNT,
  WALLET_SEND_DEMO_PAIR_KEY,
  WALLET_SEND_DEMO_RECIPIENT,
} from './walletSendMockData';
import {
  consumeWalletSendPrefill,
  type WalletSendPrefill,
} from './walletShellNavigation';
import WalletSendSenderPickerMenu from './WalletSendSenderPickerMenu.vue';
import WalletSendRecipientAddressPickerMenu from './WalletSendRecipientAddressPickerMenu.vue';
import { WALLET_ASSETS_MENU_ITEM } from './walletMenuData';
import styles from './WalletSendPage.module.css';

const { ui } = useAppI18n();

const scrollRef = ref<HTMLElement | null>(null);
const contentRef = ref<HTMLElement | null>(null);
const { canScroll, topScrim, bottomScrim, update } = useScrollChromeScrim(scrollRef, {
  contentRef,
});

/** 步骤内容在 `v-for="step in sendSteps"` 内：字符串 ref 会被收集为数组，须用函数 ref 绑定单实例。 */
function bindStepRef<T>(target: Ref<T | null>) {
  return (el: unknown) => {
    target.value = (el as T | null) ?? null;
  };
}

const toolbarScrimActive = computed(() => canScroll.value && topScrim.value);
const paginerScrimActive = computed(() => canScroll.value && bottomScrim.value);

const walletSendCurrencyOptions = buildWalletReceiveCurrencyFilterOptions();

const selectedCurrencyId = ref<string | null>(null);
const selectedNetworkId = ref<string | null>(null);
const selectedSenderId = ref<string | null>(null);
const senderAddressOverride = ref<string | null>(null);
const senderAliasOverride = ref<string | null>(null);
const applyingSendPrefill = ref(false);

const recipientAlias = ref('');
const recipientAddress = ref('');
const recipientAddressConfirmed = ref(false);
const recipientComposerOpen = ref(false);
const recipientPickerOpen = ref(false);
const recipientInputRef = ref<HTMLInputElement | null>(null);
const recipientPickerMenuRef = ref<InstanceType<
  typeof WalletSendRecipientAddressPickerMenu
> | null>(null);
const recipientPickerFlotationRef = ref<{ close: () => void } | null>(null);
const setRecipientInputRef = bindStepRef(recipientInputRef);
const setRecipientPickerMenuRef = bindStepRef(recipientPickerMenuRef);
const setRecipientPickerFlotationRef = bindStepRef(recipientPickerFlotationRef);

/** 仅地址簿选行确认后才在输入行展示别名；手输 / 粘贴 / demo 预填均不展示。 */
const showRecipientAliasTag = computed(
  () =>
    recipientAliasFromPicker.value
    && Boolean(recipientAlias.value.trim())
    && recipientAddressConfirmed.value
    && !recipientComposerOpen.value,
);

/** 粘贴 / 选行 / 确定后锁定展示；再点输入框仅进入行内编辑，金额步保持。 */
const recipientInputReadonly = computed(
  () => recipientAddressConfirmed.value && !recipientComposerOpen.value,
);
const recipientAliasFromPicker = ref(false);
const amountRaw = ref('');
const remarkRaw = ref('');
const memoRaw = ref('');

const currencyPickerValue = computed({
  get: () => selectedCurrencyId.value ?? '',
  set: (raw: string) => {
    const trimmed = raw.trim();
    selectedCurrencyId.value = trimmed || null;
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

/** 与「地址」列表同币种+网络的子地址行。 */
const senderOptions = computed(() =>
  listWalletSendSenderOptions(selectedCurrencyId.value, selectedNetworkId.value),
);

const senderPickerMenuRef = ref<InstanceType<typeof WalletSendSenderPickerMenu> | null>(
  null,
);
const setSenderPickerMenuRef = bindStepRef(senderPickerMenuRef);

const selectedSender = computed(() =>
  resolveWalletSendSenderOption(selectedSenderId.value, senderOptions.value),
);

const effectiveSender = computed((): WalletSendEndpoint | null => {
  const overrideAddress = senderAddressOverride.value?.trim();
  if (overrideAddress) {
    return {
      id: 'prefill-sender',
      alias: senderAliasOverride.value?.trim() ?? '',
      address: overrideAddress,
    };
  }
  return selectedSender.value;
});

/** 发送方行 Tag 元数据（预填地址时按地址匹配列表行）。 */
const recipientDisplayMeta = computed(() =>
  resolveWalletSendRecipientDisplayMeta(
    selectedCurrencyId.value,
    selectedNetworkId.value,
    recipientAddress.value,
  ),
);

const sendValidationMessage = ref('');
const sendValidationOpen = ref(false);
const { popupMounted: sendValidationMounted, popupOpen: sendValidationPopupOpen, onPopupClosed: onSendValidationClosed } =
  usePopupShellLifecycle({
    open: sendValidationOpen,
    onClosed: () => {
      sendValidationMessage.value = '';
    },
  });

const senderRowMeta = computed((): WalletSendEndpoint | null => {
  const sender = effectiveSender.value;
  if (!sender) return null;
  if (sender.id !== 'prefill-sender') return sender;
  const normalized = sender.address.trim().toLowerCase();
  return (
    senderOptions.value.find(
      (row) => row.address.trim().toLowerCase() === normalized,
    ) ?? sender
  );
});

const senderAddressFitRef = ref<InstanceType<typeof WalletSendEndpointAddressFitText> | null>(
  null,
);
const setSenderAddressFitRef = bindStepRef(senderAddressFitRef);

const availableBalance = computed(() =>
  resolveWalletSendAvailableBalance(selectedCurrencyId.value, selectedNetworkId.value),
);

const availableAsideText = computed(() => {
  const balance = availableBalance.value;
  if (balance == null) return '';
  return `${formatGroupedTrimmedAmount(balance)} ${ui('Wallet Asset Available Short')}`;
});

const fiatApproxDisplay = computed(() => {
  const approx = resolveWalletSendFiatUsdApprox(
    amountRaw.value,
    selectedCurrencyId.value,
    selectedNetworkId.value,
  );
  if (approx == null) return '';
  return `$${formatGroupedTrimmedAmount(approx)}`;
});

const addressStepReady = computed(
  () =>
    Boolean(selectedNetworkId.value)
    && Boolean(effectiveSender.value?.address)
    && recipientAddressConfirmed.value,
);

const canSubmitSend = computed(
  () =>
    addressStepReady.value
    && Boolean(amountRaw.value.trim())
    && Boolean(effectiveSender.value?.address.trim()),
);

const amountUnit = computed(() => selectedCurrency.value?.label ?? '');

type SendStepMarker = 'processing' | 'completed' | 'waiting';

const sendSteps = computed(() => {
  const currencyDone = Boolean(selectedCurrencyId.value);
  const networkDone = Boolean(selectedNetworkId.value);
  const addressDone = addressStepReady.value;
  const amountDone = Boolean(amountRaw.value.trim()) && addressDone;

  const markerFor = (index: number): SendStepMarker => {
    if (index === 0) {
      return currencyDone ? 'completed' : 'processing';
    }
    if (index === 1) {
      if (!currencyDone) return 'waiting';
      return networkDone ? 'completed' : 'processing';
    }
    if (index === 2) {
      if (!networkDone) return 'waiting';
      return addressDone ? 'completed' : 'processing';
    }
    if (!addressDone) return 'waiting';
    return amountDone ? 'completed' : 'processing';
  };

  return [
    {
      id: 'currency',
      label: ui('Wallet Receive Select Currency'),
      marker: markerFor(0),
    },
    {
      id: 'network',
      label: ui('Wallet Receive Select Network'),
      marker: markerFor(1),
    },
    {
      id: 'address',
      label: ui('Wallet Receive Address Step'),
      marker: markerFor(2),
    },
    {
      id: 'amount',
      label: ui('Wallet Send Amount Step'),
      marker: markerFor(3),
    },
  ] as const;
});

function applyDemoRecipientIfEligible(senderPrefilled: boolean) {
  if (!selectedCurrencyId.value || !selectedNetworkId.value) return;
  const pairKey = resolveWalletSendPairKey(
    selectedCurrencyId.value,
    selectedNetworkId.value,
  );
  if (pairKey !== WALLET_SEND_DEMO_PAIR_KEY || senderPrefilled) return;
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  recipientAddress.value = WALLET_SEND_DEMO_RECIPIENT.address;
  recipientAddressConfirmed.value = true;
  amountRaw.value = WALLET_SEND_DEMO_AMOUNT;
}

type BeginRecipientEditingOptions = {
  /** 默认：未确认且地址为空时打开地址簿浮层。 */
  openPicker?: boolean;
};

function beginRecipientEditing(options?: BeginRecipientEditingOptions) {
  const wasConfirmed = recipientAddressConfirmed.value;
  const hadAddress = Boolean(recipientAddress.value.trim());

  recipientComposerOpen.value = true;

  if (wasConfirmed) {
    if (options?.openPicker) {
      openRecipientAddressPicker();
    }
    return;
  }

  recipientAddressConfirmed.value = false;
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;

  const shouldOpenPicker = options?.openPicker ?? !hadAddress;
  if (shouldOpenPicker) {
    openRecipientAddressPicker();
  }
}

function resolveRecipientPickerTriggerEl(): HTMLElement | null {
  const input = recipientInputRef.value;
  if (!input) return null;
  const rowTrigger = input.closest(`[data-wallet-send-recipient-row-trigger]`);
  const flotationTrigger = rowTrigger?.closest('.eds-flotation [class*="trigger"]');
  if (flotationTrigger instanceof HTMLElement) return flotationTrigger;
  const fallback = input.closest('.eds-flotation [class*="trigger"]');
  return fallback instanceof HTMLElement ? fallback : null;
}

function openRecipientAddressPicker() {
  void nextTick(() => {
    const trigger = resolveRecipientPickerTriggerEl();
    if (!trigger) return;
    trigger.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, view: window }),
    );
  });
}

function onRecipientInputFocus() {
  beginRecipientEditing();
}

function shouldStopRecipientPickerOnPointerDown(): boolean {
  return recipientComposerOpen.value || recipientAddressConfirmed.value;
}

function onRecipientCardPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest('[data-wallet-send-recipient-actions]')) return;

  if (target instanceof HTMLInputElement) {
    if (recipientInputReadonly.value && shouldStopRecipientPickerOnPointerDown()) {
      event.stopPropagation();
    }
    return;
  }

  event.preventDefault();
  focusRecipientInput();
  if (shouldStopRecipientPickerOnPointerDown()) {
    event.stopPropagation();
  }
}

function onRecipientInputPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  if (!recipientInputReadonly.value) return;
  beginRecipientEditing({ openPicker: false });
  if (shouldStopRecipientPickerOnPointerDown()) {
    event.stopPropagation();
  }
}

function onRecipientComposerFocusIn(event: FocusEvent) {
  if (event.target !== recipientInputRef.value) return;
  if (recipientInputReadonly.value) {
    beginRecipientEditing({ openPicker: false });
  }
}

function onRecipientComposerFocusOut(event: FocusEvent) {
  const root = event.currentTarget;
  const next = event.relatedTarget;
  if (
    root instanceof HTMLElement
    && next instanceof Node
    && root.contains(next)
  ) {
    return;
  }
  if (next instanceof Element && next.closest('[data-eds-anchored-tooltip-dismiss-safe]')) {
    return;
  }
  if (recipientPickerOpen.value) {
    return;
  }
  recipientComposerOpen.value = false;
  const trimmed = recipientAddress.value.trim();
  if (!trimmed) {
    recipientAddressConfirmed.value = false;
    amountRaw.value = '';
    return;
  }
  if (trimmed !== recipientAddress.value) {
    recipientAddress.value = trimmed;
  }
}

function onRecipientInput() {
  if (!recipientComposerOpen.value) {
    beginRecipientEditing({ openPicker: false });
  }
}

function onRecipientInputPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text/plain') ?? '';
  if (!text.trim()) return;
  event.preventDefault();
  applyPastedRecipientAddress(text);
}

function focusRecipientInput() {
  if (recipientInputReadonly.value) {
    beginRecipientEditing({ openPicker: false });
  }
  void nextTick(() => {
    const input = recipientInputRef.value;
    if (!input) return;
    input.focus({ preventScroll: true });
  });
}

function onConfirmRecipient(event: MouseEvent) {
  event.stopPropagation();
  recipientPickerFlotationRef.value?.close();
  recipientAddress.value = recipientAddress.value.trim();
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  recipientAddressConfirmed.value = Boolean(recipientAddress.value);
  recipientComposerOpen.value = false;
  recipientInputRef.value?.blur();
  void nextTick(() => update());
}

function onRecipientPickerSelect(payload: { address: string; alias?: string }) {
  recipientAddress.value = payload.address;
  const alias = payload.alias?.trim() ?? '';
  recipientAlias.value = alias;
  recipientAliasFromPicker.value = Boolean(alias);
  recipientAddressConfirmed.value = true;
  recipientComposerOpen.value = false;
  recipientPickerFlotationRef.value?.close();
  recipientInputRef.value?.blur();
  void nextTick(() => update());
}

function onRecipientPickerOpen() {
  recipientPickerOpen.value = true;
  dismissSenderAddressHoverTooltip();
  recipientPickerMenuRef.value?.onPickerOpened();
}

function onRecipientPickerClose() {
  recipientPickerOpen.value = false;
  dismissSenderAddressHoverTooltip();
  if (document.activeElement !== recipientInputRef.value) {
    recipientComposerOpen.value = false;
  }
}

watch([selectedCurrencyId, selectedNetworkId], () => {
  if (applyingSendPrefill.value) return;
  if (senderAddressOverride.value?.trim()) return;
  const options = listWalletSendSenderOptions(
    selectedCurrencyId.value,
    selectedNetworkId.value,
  );
  if (!options.some((row) => row.id === selectedSenderId.value)) {
    selectedSenderId.value =
      resolveWalletSendDefaultSenderId(
        selectedCurrencyId.value,
        selectedNetworkId.value,
      ) ?? options[0]?.id ?? null;
  }
});

watch(selectedCurrencyId, (currencyId) => {
  if (applyingSendPrefill.value) return;
  selectedNetworkId.value = null;
  selectedSenderId.value = null;
  senderAddressOverride.value = null;
  senderAliasOverride.value = null;
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  recipientAddress.value = '';
  recipientAddressConfirmed.value = false;
  amountRaw.value = '';
  if (!currencyId) return;

  const preset = resolveWalletReceiveCurrencyPreset(currencyId);
  if (preset?.multiChain) return;

  const options = resolveWalletReceiveNetworkOptions(currencyId);
  if (options.length === 1) {
    selectedNetworkId.value = options[0]?.id ?? null;
  }
});

watch(selectedNetworkId, (networkId) => {
  if (applyingSendPrefill.value) return;
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  recipientAddress.value = '';
  recipientAddressConfirmed.value = false;
  amountRaw.value = '';
  if (!networkId || !selectedCurrencyId.value) return;
  applyDemoRecipientIfEligible(Boolean(senderAddressOverride.value?.trim()));
});

watch([selectedCurrencyId, selectedNetworkId, amountRaw, recipientAddress], () => {
  void nextTick(() => update());
});

watch(senderRowMeta, () => {
  senderAddressFitRef.value?.scheduleUpdate();
});

function onNetworkSelect(networkId: string, close: () => void) {
  selectedNetworkId.value = networkId;
  close();
}

function networkTriggerLabel(): string {
  return selectedNetwork.value?.label ?? ui('Please Select');
}

function onSenderSelect(senderId: string) {
  selectedSenderId.value = senderId;
  senderAddressOverride.value = null;
  senderAliasOverride.value = null;
  void nextTick(() => {
    senderAddressFitRef.value?.scheduleUpdate();
    update();
  });
}

/** 发送方行内地址 hover Tooltip 与 EgFlotation click 同屏；打开下拉前关掉 hover（对齐 Filter 时间范围）。 */
function dismissSenderAddressHoverTooltip() {
  closeBarBlockingAnchoredTooltips();
}

function onSenderPickerOpen() {
  dismissSenderAddressHoverTooltip();
  senderPickerMenuRef.value?.onPickerOpened();
}

function onSenderPickerClose() {
  dismissSenderAddressHoverTooltip();
  senderPickerMenuRef.value?.onPickerClosed();
}

function applySendPrefill(prefill: WalletSendPrefill) {
  const preset = resolveWalletReceiveCurrencyPreset(prefill.currencyId);
  if (!preset) return;

  applyingSendPrefill.value = true;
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

  senderAddressOverride.value = null;
  senderAliasOverride.value = null;
  const senderList = listWalletSendSenderOptions(
    prefill.currencyId,
    selectedNetworkId.value,
  );
  selectedSenderId.value =
    resolveWalletSendDefaultSenderId(prefill.currencyId, selectedNetworkId.value)
    ?? senderList[0]?.id
    ?? null;

  const senderAddress = prefill.senderAddress?.trim();
  if (senderAddress) {
    senderAddressOverride.value = senderAddress;
    senderAliasOverride.value = prefill.senderAlias?.trim() ?? '';
    const senderMatch = senderList.find(
      (row) => row.address.toLowerCase() === senderAddress.toLowerCase(),
    );
    if (senderMatch) {
      selectedSenderId.value = senderMatch.id;
    }
  }

  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  recipientAddress.value = '';
  recipientAddressConfirmed.value = false;
  amountRaw.value = '';

  if (prefill.recipientAddress?.trim()) {
    recipientAddress.value = prefill.recipientAddress.trim();
    const prefillAlias = prefill.recipientAlias?.trim() ?? '';
    recipientAlias.value = prefillAlias;
    recipientAliasFromPicker.value = Boolean(prefillAlias);
    recipientAddressConfirmed.value = true;
  } else {
    applyDemoRecipientIfEligible(Boolean(senderAddress));
  }

  if (prefill.amount?.trim()) {
    amountRaw.value = prefill.amount.trim();
  }

  void nextTick(() => {
    applyingSendPrefill.value = false;
    update();
  });
}

function applyPastedRecipientAddress(raw: string) {
  const address = raw.trim();
  if (!address) return;
  recipientAddress.value = address;
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  recipientAddressConfirmed.value = true;
  recipientComposerOpen.value = false;
  recipientPickerFlotationRef.value?.close();
  recipientInputRef.value?.blur();
  void nextTick(() => update());
}

async function onPasteRecipient(event: MouseEvent) {
  event.stopPropagation();
  event.preventDefault();
  const fallbackAddress = WALLET_SEND_DEMO_RECIPIENT.address;
  let pasted = fallbackAddress;
  try {
    pasted = (await navigator.clipboard.readText()).trim() || fallbackAddress;
  } catch {
    pasted = fallbackAddress;
  }
  applyPastedRecipientAddress(pasted);
}

function fillMaxAmount() {
  const balance = availableBalance.value;
  if (balance == null) return;
  amountRaw.value = balance;
}

function parseSendAmountNative(): number {
  const trimmed = amountRaw.value.trim().replace(/,/g, '');
  if (!trimmed) return 0;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : 0;
}

function onSendConfirm() {
  if (!canSubmitSend.value) return;

  const recipientCtx = resolveWalletSendEndpointStellarContext(
    selectedCurrencyId.value,
    selectedNetworkId.value,
    recipientAddress.value,
  );
  if (recipientCtx) {
    const symbol = selectedCurrency.value?.label ?? recipientCtx.symbol;
    const validation = validateStellarXrplSendToRecipient({
      recipient: recipientCtx,
      amountNative: parseSendAmountNative(),
      tokenSymbol: symbol,
    });
    if (!validation.ok) {
      sendValidationMessage.value = formatStellarXrplValidationMessage(ui, validation);
      sendValidationOpen.value = true;
      return;
    }
  }

  showAppEndFeedback('Success');
}

function onSendCancel() {
  selectAppShellModuleMenuItem(WALLET_ASSETS_MENU_ITEM);
}

onMounted(() => {
  const prefill = consumeWalletSendPrefill();
  if (prefill) {
    applySendPrefill(prefill);
    return;
  }
  update();
});
</script>

<template>
  <div :class="styles.pageNest">
    <EgLayout
      type="empty"
      show-toolbar
      :show-paginer="canScroll"
      class="eds-layout-chrome-overlay"
    >
      <template #toolbar>
        <EgToolBar
          :title="ui('Send')"
          :show-operation="false"
          :show-divider="toolbarScrimActive"
          :frosted="toolbarScrimActive"
        />
      </template>

      <div ref="scrollRef" :class="styles.scrollBody">
        <main ref="contentRef" class="desktopTokens" :class="styles.content">
          <div
            v-for="step in sendSteps"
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
                  <div
                    v-if="
                      (step.id === 'address' || step.id === 'amount')
                        && step.marker !== 'waiting'
                    "
                    :class="styles.stepHeaderTitleRow"
                  >
                    <p :class="styles.stepTitle">
                      {{ step.label }}
                    </p>
                    <EgLinkButton
                      v-if="step.id === 'address'"
                      :class="[styles.stepHeaderAside, styles.bulkTransferLink]"
                      tone="brand"
                      size="md"
                      href="#"
                      @click.prevent
                    >
                      {{ ui('Wallet Send Bulk Transfer') }}
                      <EgIcon name="eds-arrow-right-mini-ios" size="sm" />
                    </EgLinkButton>
                    <span
                      v-else-if="step.id === 'amount' && availableAsideText"
                      :class="[styles.stepHeaderAside, styles.availableAside]"
                    >
                      {{ availableAsideText }}
                    </span>
                  </div>
                  <p
                    v-else
                    :class="[
                      styles.stepTitle,
                      step.marker === 'waiting' && styles.stepTitlePending,
                    ]"
                  >
                    {{ step.label }}
                  </p>
                </div>

                <div v-if="step.id === 'currency'" :class="styles.selectHost">
                  <EgCryptoTooltip
                    v-model="currencyPickerValue"
                    :class="styles.currencyPicker"
                    :currency-options="walletSendCurrencyOptions"
                    :placeholder="ui('Please Select')"
                    trigger-style="subtle"
                    trigger-width-mode="trigger"
                    boundary-selector=".app-preview"
                    picker-align="start"
                    :close-on-scroll="false"
                  />
                </div>

                <template v-else-if="step.id === 'network' && step.marker !== 'waiting'">
                  <div :class="styles.selectHost">
                    <EgFlotation
                      :class="styles.scopeFlotationHost"
                      placement="bottom"
                      align="start"
                      width-mode="trigger"
                      :show-add="false"
                      :show-menu-divider="false"
                      :disabled="!selectedCurrencyId"
                      :close-on-scroll="false"
                      flip
                    >
                      <template #trigger="{ expanded }">
                        <EgFlotationTrigger
                          :class="styles.scopeFlotationTrigger"
                          trigger-style="subtle"
                          size="md"
                          width-mode="adaptive"
                          :label="networkTriggerLabel()"
                          :expanded="expanded"
                          :disabled="!selectedCurrencyId"
                          :show-symbol="Boolean(selectedNetwork?.cryptoName)"
                        >
                          <template
                            v-if="selectedNetwork?.cryptoName"
                            #symbol
                          >
                            <span :class="styles.networkTriggerSymbol">
                              <EgCrypto
                                :name="selectedNetwork.cryptoName as CryptoName"
                                size="md"
                                fit
                              />
                            </span>
                          </template>
                        </EgFlotationTrigger>
                      </template>
                      <template #content="{ menuWidth, menuWidthMode, close }">
                        <EgFlotationMenu
                          panel-radius="radius-md"
                          :width-mode="menuWidthMode"
                          :width="menuWidth"
                          height-mode="adaptive"
                          :show-add="false"
                          :show-divider="false"
                        >
                          <EgFlotationMenuItem
                            v-for="network in networkOptions"
                            :key="network.id"
                            box-type="image-text"
                            :label="network.label"
                            :symbol-icon="network.cryptoName"
                            :focused="selectedNetworkId === network.id"
                            @click="onNetworkSelect(network.id, close)"
                          />
                        </EgFlotationMenu>
                      </template>
                    </EgFlotation>
                  </div>
                  <p
                    v-if="selectedNetwork?.contractMasked"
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
                </template>

                <div
                  v-else-if="step.id === 'address' && step.marker !== 'waiting' && selectedNetworkId"
                  :class="styles.selectHost"
                >
                  <div :class="styles.endpointStack">
                    <EgFlotation
                      :class="styles.senderFlotation"
                      placement="bottom"
                      align="end"
                      width-mode="trigger"
                      :show-add="false"
                      :show-menu-divider="false"
                      :close-on-scroll="false"
                      :click-toggle="false"
                      flip
                      @open="onSenderPickerOpen"
                      @close="onSenderPickerClose"
                    >
                      <template #trigger="{ expanded }">
                        <div
                          :class="styles.senderRowTrigger"
                          role="button"
                          tabindex="0"
                          :aria-expanded="expanded"
                          @mousedown="dismissSenderAddressHoverTooltip"
                        >
                          <div :class="styles.roleCol">
                            <span
                              :class="[styles.roleDot, styles.roleDotSender]"
                              aria-hidden="true"
                            />
                            <span :class="styles.roleLabel">{{ ui('Sender') }}</span>
                          </div>
                          <div :class="styles.endpointMain">
                            <EgTag
                              v-if="effectiveSender?.alias"
                              :class="styles.endpointAliasTag"
                              family="system"
                              system-type="solid-brand"
                              size="sm"
                            >
                              {{ effectiveSender.alias }}
                            </EgTag>
                            <div
                              v-if="effectiveSender"
                              :class="styles.endpointAddressCluster"
                            >
                              <WalletSendEndpointAddressFitText
                                :ref="setSenderAddressFitRef"
                                :address="effectiveSender.address"
                                enable-hover-tooltip
                                :tooltip-disabled="expanded"
                                tooltip-panel-scope-class="wallet-send-sender-address-hover-tooltip"
                              />
                              <EgTag
                                v-if="senderRowMeta?.showInactiveTag"
                                :class="styles.endpointInlineTag"
                                family="system"
                                system-type="solid-red"
                                size="sm"
                              >
                                {{ ui('Address Not Activated') }}
                              </EgTag>
                              <EgTag
                                v-if="senderRowMeta?.showTrustlineMissingTag"
                                :class="styles.endpointInlineTag"
                                family="system"
                                system-type="stroke-subtle"
                                size="sm"
                              >
                                {{ ui('Trustline Not Established') }}
                              </EgTag>
                              <EgColorfulTag
                                v-if="
                                  senderRowMeta
                                    && resolveWalletSendShowDefaultPayoutTag(senderRowMeta)
                                "
                                :class="styles.endpointInlineTag"
                                colorful-style="apricot"
                                size="sm"
                              >
                                ★{{ ui('Default Receiving') }}
                              </EgColorfulTag>
                              <EgColorfulTag
                                v-if="senderRowMeta?.showDefaultPayment"
                                :class="styles.endpointInlineTag"
                                colorful-style="grass"
                                size="sm"
                              >
                                ★{{ ui('Default Payment') }}
                              </EgColorfulTag>
                              <EgTag
                                v-if="senderRowMeta?.segwitTagKey"
                                :class="styles.endpointInlineTag"
                                family="system"
                                system-type="stroke-subtle"
                                size="sm"
                              >
                                {{ ui(senderRowMeta.segwitTagKey) }}
                              </EgTag>
                            </div>
                          </div>
                          <span :class="styles.senderChevron" aria-hidden="true">
                            <EgIcon
                              :name="
                                expanded
                                  ? 'eds-arrow-up-mini-ios'
                                  : 'eds-arrow-down-mini-ios'
                              "
                              size="sm"
                              fit
                            />
                          </span>
                        </div>
                      </template>
                      <template #content="{ menuWidth, menuWidthMode, close }">
                        <WalletSendSenderPickerMenu
                          :ref="setSenderPickerMenuRef"
                          :senders="senderOptions"
                          :selected-sender-id="selectedSenderId"
                          :menu-width="menuWidth"
                          :menu-width-mode="menuWidthMode"
                          :close-menu="close"
                          @select="onSenderSelect"
                        />
                      </template>
                    </EgFlotation>

                    <EgFlotation
                      :ref="setRecipientPickerFlotationRef"
                      :class="styles.recipientRowFlotation"
                      trigger="click"
                      placement="bottom"
                      align="start"
                      width-mode="trigger"
                      :show-add="false"
                      :show-menu-divider="false"
                      :close-on-scroll="false"
                      :click-toggle="false"
                      flip
                      @open="onRecipientPickerOpen"
                      @close="onRecipientPickerClose"
                    >
                      <template #trigger>
                        <div
                          :class="[
                            styles.endpointCard,
                            styles.endpointRow,
                            styles.recipientPickerTrigger,
                          ]"
                          data-wallet-send-recipient-row-trigger
                          @pointerdown.capture="onRecipientCardPointerDown"
                        >
                          <div :class="styles.roleCol">
                            <span
                              :class="[styles.roleDot, styles.roleDotReceiver]"
                              aria-hidden="true"
                            />
                            <span :class="styles.roleLabel">{{
                              ui('Receiver')
                            }}</span>
                          </div>
                          <div
                            :class="styles.recipientInputHost"
                            @focusin.capture="onRecipientComposerFocusIn"
                            @focusout="onRecipientComposerFocusOut"
                          >
                            <EgTag
                              v-if="showRecipientAliasTag"
                              :class="styles.endpointAliasTag"
                              family="system"
                              system-type="solid-brand"
                              size="sm"
                            >
                              {{ recipientAlias }}
                            </EgTag>
                            <div :class="styles.endpointAddressCluster">
                              <input
                                :ref="setRecipientInputRef"
                                v-model="recipientAddress"
                                type="text"
                                :class="['motion-none', styles.recipientInput]"
                                :placeholder="ui('Please Enter')"
                                :readonly="recipientInputReadonly"
                                spellcheck="false"
                                autocomplete="off"
                                inputmode="text"
                                @pointerdown="onRecipientInputPointerDown"
                                @focus="onRecipientInputFocus"
                                @input="onRecipientInput"
                                @paste="onRecipientInputPaste"
                              />
                              <EgTag
                                v-if="
                                  recipientDisplayMeta.showInactiveTag
                                    && recipientAddressConfirmed
                                    && !recipientComposerOpen
                                "
                                :class="styles.endpointInlineTag"
                                family="system"
                                system-type="solid-red"
                                size="sm"
                              >
                                {{ ui('Address Not Activated') }}
                              </EgTag>
                              <EgTag
                                v-if="
                                  recipientDisplayMeta.showTrustlineMissingTag
                                    && recipientAddressConfirmed
                                    && !recipientComposerOpen
                                "
                                :class="styles.endpointInlineTag"
                                family="system"
                                system-type="stroke-subtle"
                                size="sm"
                              >
                                {{ ui('Trustline Not Established') }}
                              </EgTag>
                            </div>
                          </div>
                          <div
                            :class="styles.recipientActions"
                            data-wallet-send-recipient-actions
                            @pointerdown.stop
                            @click.stop
                          >
                            <EgButton
                              tone="subtle"
                              variant="outline"
                              size="sm"
                              type="button"
                              @mousedown.prevent
                              @click="onPasteRecipient"
                            >
                              {{ ui('Paste') }}
                            </EgButton>
                            <EgButton
                              v-if="recipientComposerOpen"
                              variant="solid"
                              tone="decor"
                              size="sm"
                              type="button"
                              @mousedown.prevent
                              @click="onConfirmRecipient"
                            >
                              {{ ui('Confirm') }}
                            </EgButton>
                          </div>
                        </div>
                      </template>
                      <template #content="{ menuWidth, menuWidthMode, close }">
                        <WalletSendRecipientAddressPickerMenu
                          :ref="setRecipientPickerMenuRef"
                          :menu-width="menuWidth"
                          :menu-width-mode="menuWidthMode"
                          :close-menu="close"
                          :currency-id="selectedCurrencyId"
                          :network-id="selectedNetworkId"
                          @select="onRecipientPickerSelect"
                          @retain-input-focus="focusRecipientInput"
                        />
                      </template>
                    </EgFlotation>
                  </div>
                </div>

                <div
                  v-else-if="
                    step.id === 'amount'
                    && step.marker !== 'waiting'
                    && addressStepReady
                  "
                  :class="styles.selectHost"
                >
                  <div :class="styles.amountCard">
                    <div :class="styles.amountHero">
                      <EgInput
                        v-model="amountRaw"
                        :class="styles.amountInput"
                        type="amount"
                        size="lg"
                        width-mode="full"
                        :unit="amountUnit"
                        :clearable="false"
                        show-max
                        :max-label="ui('All')"
                        inputmode="decimal"
                        @max="fillMaxAmount"
                      />
                      <div v-if="fiatApproxDisplay" :class="styles.fiatRow">
                        <span :class="styles.fiatIcon" aria-hidden="true">
                          <EgIcon name="eds-exchange-rates" size="sm" />
                        </span>
                        <span :class="styles.fiatValue">{{ fiatApproxDisplay }}</span>
                      </div>
                    </div>
                    <EgDivider />
                    <div :class="styles.amountMetaBlock">
                      <div :class="styles.amountMetaRow">
                        <span :class="styles.amountMetaLabel">{{ ui('Remark') }}</span>
                        <EgInput
                          v-model="remarkRaw"
                          :class="styles.amountMetaInput"
                          width-mode="full"
                          :placeholder="ui('Within 256 characters')"
                          :clearable="false"
                        />
                      </div>
                      <div :class="styles.amountMetaRow">
                        <span :class="styles.amountMetaLabel">{{
                          ui('Wallet Send Memo On Chain')
                        }}</span>
                        <EgInput
                          v-model="memoRaw"
                          :class="styles.amountMetaInput"
                          width-mode="full"
                          :placeholder="ui('Within 2000 characters')"
                          :clearable="false"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
          </div>
        </main>
      </div>

      <template v-if="canScroll" #paginer>
        <EgComboPageButton
          tone="decor"
          direction="left"
          page-chrome
          divider
          :frosted="paginerScrimActive"
          :confirm-disabled="!canSubmitSend"
          :confirm-label="ui('Confirm')"
          :cancel-label="ui('Cancel')"
          @confirm="onSendConfirm"
          @cancel="onSendCancel"
        />
      </template>
    </EgLayout>

    <div v-if="!canScroll" :class="styles.pageFooter">
      <EgComboPageButton
        tone="decor"
        direction="left"
        divider
        :confirm-disabled="!canSubmitSend"
        :confirm-label="ui('Confirm')"
        :cancel-label="ui('Cancel')"
        @confirm="onSendConfirm"
        @cancel="onSendCancel"
      />
    </div>

    <EgDialogPopup
      v-if="sendValidationMounted"
      v-model:open="sendValidationPopupOpen"
      dialog-type="standard"
      alert-vertical-align="offset-top"
      @close="onSendValidationClosed"
    >
      <EgDialog
        type="standard"
        :title="ui('Warm reminder')"
        :secondary-text="sendValidationMessage"
        :show-secondary-text="true"
      >
        <template #actions>
          <div :class="comboActionStyles.flotationRoot">
            <EgDivider
              :class="[
                comboActionStyles.divider,
                comboActionStyles.dividerAnimated,
                comboActionStyles.dividerAnimatedHidden,
              ]"
              type="module"
              direction="horizontal"
              hide
            />
            <div
              :class="[
                comboActionStyles.flotationBar,
                comboActionStyles.flotationBarEnd,
                comboActionStyles.flotationBarInset5,
              ]"
            >
              <div :class="comboActionStyles.flotationActions">
                <EgButton
                  tone="decor"
                  variant="solid"
                  size="md"
                  @click="sendValidationPopupOpen = false"
                >
                  {{ ui('Confirm') }}
                </EgButton>
              </div>
            </div>
          </div>
        </template>
      </EgDialog>
    </EgDialogPopup>
  </div>
</template>