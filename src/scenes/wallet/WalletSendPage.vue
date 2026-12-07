<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import {
  EgButton,
  EgColorfulTag,
  EgComboPageButton,
  EgCrypto,
  EgCryptoTooltip,
  EgDivider,
  EgFormSubmission,
  EgFlotation,
  EgFlotationMenu,
  EgFlotationMenuItem,
  EgFlotationTrigger,
  EgIcon,
  EgAmountInput,
  EgInput,
  EgLayout,
  EgLinkButton,
  EgMotionProcessing,
  EgSegmented,
  EgTag,
  EgToolBar,
  closeAllAnchoredTooltips,
  closeBarBlockingAnchoredTooltips,
  type CryptoName,
} from '@eds/desktop-components';
import StellarXrplTrustlineSkidPanel from '@/scenes/shared/stellarXrpl/StellarXrplTrustlineSkidPanel.vue';
import { useStellarXrplTrustlineSkidHost } from '@/scenes/shared/stellarXrpl/useStellarXrplTrustlineSkidHost';
import { showAppEndFeedback } from '@/composables/appEndFeedback';
import { useAppI18n } from '@/composables/useAppI18n';
import { selectAppShellModuleMenuItem } from '@/app/appShellMenuNavigation';
import { useScrollChromeScrim } from '@/scenes/tasks/shared/useScrollChromeScrim';
import {
  formatStellarXrplValidationMessage,
  isStellarXrplSendRecipientTrustlineMissingValidation,
  STELLAR_XRPL_SEND_SENDER_TRUSTLINE_MISSING_CATALOG_KEY,
  validateStellarXrplSendToRecipient,
} from '@/scenes/shared/stellarXrpl/stellarXrplValidation';
import { resolveStellarXrplValidationSendIntercept } from '@/scenes/shared/stellarXrpl/stellarXrplSendRiskIntercept';
import WalletSendRecipientRiskConfirmHost from './WalletSendRecipientRiskConfirmHost.vue';
import {
  resolveWalletSendEndpointStellarContext,
  resolveWalletSendRecipientDisplayMeta,
} from './resolveWalletSendStellarXrpl';
import WalletSendEndpointAddressFitText from './WalletSendEndpointAddressFitText.vue';
import { formatGroupedTrimmedAmount } from '@/utils/formatGroupedDisplay';
import { readClipboardPlainText } from '@/utils/readClipboardPlainText';
import { buildWalletSendCurrencyNetworkFilterOptions } from './buildWalletReceiveCurrencyFilterOptions';
import { parseFilterCurrencyValue } from '@eds/desktop-components/organisms/filter/filterCurrencyPresets';
import {
  resolveWalletReceiveCurrencyPreset,
  resolveWalletReceiveNetworkOptions,
} from './walletReceiveMockData';
import { buildWalletAddressRecordRows } from './walletAddressRecordData';
import {
  listWalletSendSenderOptions,
  resolveWalletSendAddressCurrencySelection,
  resolveWalletSendDefaultSenderId,
  resolveWalletSendAvailableBalance,
  resolveWalletSendCryptoFromFiatUsd,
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
import {
  findRiskControlWhitelistRecordByRecipientAddress,
  findWalletSendRecipientAddressBookRow,
} from './walletSendRecipientPickerMockData';
import { WALLET_ASSETS_MENU_ITEM } from './walletMenuData';
import {
  walletSendQaApiRegistry,
  type WalletSendQaScenario,
} from './walletSendQaApi';
import { useWalletCryptoUsdRates } from './useWalletCryptoUsdRates';
import { walletCryptoUsdLiveRates } from './walletCryptoUsdRates';
import styles from './WalletSendPage.module.css';

const { ui } = useAppI18n();
useWalletCryptoUsdRates();
const { stellarXrplFlow, stellarTrustlineSkidOpen, closeStellarTrustlineSkid } =
  useStellarXrplTrustlineSkidHost();

const sendModeIndex = ref(0);
const sendModeLabels = computed(() => [
  ui('Wallet Send Mode Single'),
  ui('Wallet Send Mode Bulk'),
]);
const isSingleSendMode = computed(() => sendModeIndex.value === 0);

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

const walletSendCurrencyOptions = buildWalletSendCurrencyNetworkFilterOptions();

const selectedCurrencyId = ref<string | null>(null);
const selectedNetworkId = ref<string | null>(null);
const selectedSenderId = ref<string | null>(null);
const senderAddressOverride = ref<string | null>(null);
const senderAliasOverride = ref<string | null>(null);
const applyingSendPrefill = ref(false);
/** Shell Debug QA：跳过 USDT·ETH 演示接收方预填。 */
const suppressDemoRecipientForQa = ref(false);

const recipientAlias = ref('');
const recipientAddress = ref('');
const recipientAddressConfirmed = ref(false);
const recipientComposerOpen = ref(false);
/** 用户曾进入接收方输入（聚焦 / 行内编辑）；未进入时「粘贴」直达确认。 */
const recipientAddressEntryEngaged = ref(false);
let recipientPasteRequireConfirmSnapshot = false;
/** 「粘贴」读不到剪贴板时，由输入框内下一次 ⌘V 完成同一流程。 */
let recipientPasteKeyboardFallback: { requireConfirm: boolean } | null = null;
/** EDS AnchoredTooltip.closeNow 会 blur trigger 内焦点；关地址簿时须保持输入态。 */
let retainRecipientFocusDuringPickerClose = false;
const recipientPickerOpen = ref(false);
const senderPickerOpen = ref(false);
const senderPickerFlotationRef = ref<{ close: () => void } | null>(null);
const setSenderPickerFlotationRef = bindStepRef(senderPickerFlotationRef);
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
/** 手输 / 粘贴未确认时展示「确定」（含 composer 被 focusout 收起但地址仍在）。 */
const recipientShowConfirmButton = computed(
  () =>
    recipientComposerOpen.value
    || (
      !recipientAddressConfirmed.value
      && Boolean(recipientAddress.value.trim())
    ),
);
const recipientAliasFromPicker = ref(false);
/** 仅地址簿选行时在输入行展示未激活 / 信任线 Tag；粘贴与手输不展示。 */
const recipientShowEndpointStatusTags = ref(false);
const amountRaw = ref('');
type AmountEntryMode = 'crypto' | 'fiat';
const amountEntryMode = ref<AmountEntryMode>('crypto');
const remarkRaw = ref('');
const memoRaw = ref('');

/** EgCryptoTooltip 一次写入 currency+network；避免 watch(currency) 先清掉 network。 */
const applyingCurrencyNetworkPickerSync = ref(false);

function resetSendSessionForCurrencyChange() {
  dismissWalletSendEndpointPickers();
  selectedSenderId.value = null;
  senderAddressOverride.value = null;
  senderAliasOverride.value = null;
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  recipientShowEndpointStatusTags.value = false;
  recipientAddress.value = '';
  recipientAddressConfirmed.value = false;
  recipientAddressEntryEngaged.value = false;
  amountRaw.value = '';
  amountEntryMode.value = 'crypto';
}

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
        if (currencyChanged) resetSendSessionForCurrencyChange();
        return;
      }

      selectedCurrencyId.value = nextCurrency;
      if (currencyChanged) resetSendSessionForCurrencyChange();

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

/** 地址簿选行后：内联未激活 / 信任线 Tag（与浮层菜单同源；点「确定」不丢）。 */
const recipientShowInlineEndpointStatusTags = computed(() => {
  if (!recipientAddressConfirmed.value || recipientComposerOpen.value) {
    return false;
  }
  if (!recipientShowEndpointStatusTags.value) return false;
  return Boolean(
    recipientDisplayMeta.value.showInactiveTag
    || recipientDisplayMeta.value.showTrustlineMissingTag,
  );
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
const recipientAddressFitRef = ref<InstanceType<typeof WalletSendEndpointAddressFitText> | null>(
  null,
);
const setRecipientAddressFitRef = bindStepRef(recipientAddressFitRef);

const availableBalance = computed(() =>
  resolveWalletSendAvailableBalance(selectedCurrencyId.value, selectedNetworkId.value),
);

const availableAsideText = computed(() => {
  const balance = availableBalance.value;
  if (balance == null) return '';
  return `${formatGroupedTrimmedAmount(balance)} ${ui('Wallet Asset Available Short')}`;
});

const fiatApproxDisplay = computed((): string | null => {
  void walletCryptoUsdLiveRates.value;
  const approx = resolveWalletSendFiatUsdApprox(
    amountRaw.value,
    selectedCurrencyId.value,
    selectedNetworkId.value,
  );
  if (approx == null) return null;
  return `${approx} USD`;
});

function trimAmountInputDisplay(raw: string): string {
  const text = raw.trim();
  if (!text) return text;
  if (!text.includes('.')) return text;
  return text.replace(/0+$/, '').replace(/\.$/, '');
}

const amountFieldModel = computed({
  get(): string {
    if (amountEntryMode.value === 'crypto') return amountRaw.value;
    const cryptoTrimmed = amountRaw.value.trim().replace(/,/g, '');
    if (!cryptoTrimmed) return '';
    void walletCryptoUsdLiveRates.value;
    const approx = resolveWalletSendFiatUsdApprox(
      amountRaw.value,
      selectedCurrencyId.value,
      selectedNetworkId.value,
    );
    if (approx == null) return '';
    return trimAmountInputDisplay(approx.replace(/,/g, ''));
  },
  set(next: string) {
    const stripped = next.replace(/,/g, '');
    if (amountEntryMode.value === 'crypto') {
      amountRaw.value = stripped;
      return;
    }
    const normalized = stripped.trim();
    if (!normalized) {
      amountRaw.value = '';
      return;
    }
    const crypto = resolveWalletSendCryptoFromFiatUsd(
      normalized,
      selectedCurrencyId.value,
      selectedNetworkId.value,
    );
    if (crypto != null) amountRaw.value = crypto;
  },
});

const amountFieldUnit = computed(() =>
  amountEntryMode.value === 'fiat' ? 'USD' : amountUnit.value,
);

const amountSecondaryDisplay = computed((): string | null => {
  if (amountEntryMode.value === 'crypto') {
    return fiatApproxDisplay.value;
  }
  const unit = amountUnit.value.trim();
  const trimmed = amountRaw.value.trim().replace(/,/g, '');
  if (!trimmed) {
    return unit ? `0 ${unit}` : '0';
  }
  const amountText = formatGroupedTrimmedAmount(trimmed);
  return unit ? `${amountText} ${unit}` : amountText;
});

function onAmountEntryModeToggle() {
  amountEntryMode.value = amountEntryMode.value === 'crypto' ? 'fiat' : 'crypto';
}

const recipientStellarSendValidation = computed(() => {
  if (!recipientAddressConfirmed.value || recipientComposerOpen.value) {
    return { ok: true as const };
  }
  const recipientCtx = resolveWalletSendEndpointStellarContext(
    selectedCurrencyId.value,
    selectedNetworkId.value,
    recipientAddress.value,
  );
  if (!recipientCtx) return { ok: true as const };
  const symbol = selectedCurrency.value?.label ?? recipientCtx.symbol;
  return validateStellarXrplSendToRecipient({
    recipient: recipientCtx,
    amountNative: parseSendAmountNative(),
    tokenSymbol: symbol,
  });
});

const senderTrustlineHintText = computed(() => {
  if (!selectedNetworkId.value || !senderRowMeta.value?.showTrustlineMissingTag) {
    return null;
  }
  const sender = effectiveSender.value;
  if (!sender?.address.trim()) return null;
  const ctx = resolveWalletSendEndpointStellarContext(
    selectedCurrencyId.value,
    selectedNetworkId.value,
    sender.address,
    senderRowMeta.value,
  );
  if (!ctx || ctx.trustline !== 'missing') return null;
  const token = (selectedCurrency.value?.label ?? ctx.symbol).trim().toUpperCase();
  return formatStellarXrplValidationMessage(ui, {
    ok: false,
    messageCatalogKey: STELLAR_XRPL_SEND_SENDER_TRUSTLINE_MISSING_CATALOG_KEY,
    messageParams: { token },
  });
});

const recipientTrustlineHintText = computed(() => {
  if (!recipientAddressConfirmed.value || recipientComposerOpen.value) return null;
  const validation = recipientStellarSendValidation.value;
  if (validation.ok || !isStellarXrplSendRecipientTrustlineMissingValidation(validation)) {
    return null;
  }
  return formatStellarXrplValidationMessage(ui, validation);
});

const recipientAmountStellarHintText = computed(() => {
  if (!addressStepReady.value) return null;
  const validation = recipientStellarSendValidation.value;
  if (validation.ok || isStellarXrplSendRecipientTrustlineMissingValidation(validation)) {
    return null;
  }
  return formatStellarXrplValidationMessage(ui, validation);
});

/** 发送方未激活（Stellar / XRPL 等）：金额步展示「余额不足」。 */
const senderInactiveAmountHintText = computed(() => {
  if (!addressStepReady.value || !senderRowMeta.value?.showInactiveTag) return null;
  return ui('Insufficient balance');
});

const amountHeroFeedbackText = computed(() => {
  if (senderInactiveAmountHintText.value) return senderInactiveAmountHintText.value;
  return recipientAmountStellarHintText.value;
});

const addressStepReady = computed(
  () =>
    Boolean(selectedNetworkId.value)
    && Boolean(effectiveSender.value?.address)
    && recipientAddressConfirmed.value,
);

const sendRecipientRiskIntercept = computed(() => {
  const validation = recipientStellarSendValidation.value;
  if (validation.ok) return null;
  return resolveStellarXrplValidationSendIntercept(ui, validation);
});

const sendRecipientRiskAcknowledged = ref(false);
const sendRecipientRiskGateToken = ref(0);

const canSubmitSend = computed(
  () =>
    addressStepReady.value
    && Boolean(amountRaw.value.trim())
    && Boolean(effectiveSender.value?.address.trim())
    && !senderTrustlineHintText.value
    && !senderInactiveAmountHintText.value,
);

watch(
  [
    selectedCurrencyId,
    selectedNetworkId,
    recipientAddress,
    amountRaw,
    recipientAddressConfirmed,
  ],
  () => {
    sendRecipientRiskAcknowledged.value = false;
  },
);

const amountUnit = computed(() => selectedCurrency.value?.label ?? '');

type SendStepMarker = 'processing' | 'completed' | 'waiting';

const sendSteps = computed(() => {
  const currencyNetworkDone =
    Boolean(selectedCurrencyId.value) && Boolean(selectedNetworkId.value);
  const addressDone = addressStepReady.value;
  const amountDone = Boolean(amountRaw.value.trim()) && addressDone;

  const markerFor = (index: number): SendStepMarker => {
    if (index === 0) {
      return currencyNetworkDone ? 'completed' : 'processing';
    }
    if (index === 1) {
      if (!currencyNetworkDone) return 'waiting';
      return addressDone ? 'completed' : 'processing';
    }
    if (!currencyNetworkDone || !addressDone) return 'waiting';
    return amountDone ? 'completed' : 'processing';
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
    {
      id: 'amount',
      label: ui('Wallet Send Amount Step'),
      marker: markerFor(2),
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
  recipientShowEndpointStatusTags.value = false;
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

  recipientAddressEntryEngaged.value = true;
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
  recipientShowEndpointStatusTags.value = false;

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
  if (recipientPickerOpen.value) return;

  const clickFlotationTrigger = () => {
    if (recipientPickerOpen.value) return;
    const trigger = resolveRecipientPickerTriggerEl();
    if (!trigger) return;
    trigger.click();
  };

  clickFlotationTrigger();
  if (!recipientPickerOpen.value) {
    void nextTick(() => {
      clickFlotationTrigger();
      if (!recipientPickerOpen.value) {
        requestAnimationFrame(clickFlotationTrigger);
      }
    });
  }
}

function onRecipientInputFocus() {
  beginRecipientEditing({ openPicker: false });
}

function shouldStopRecipientPickerOnPointerDown(): boolean {
  return recipientComposerOpen.value || recipientAddressConfirmed.value;
}

function onRecipientCardPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  if (recipientPickerOpen.value) {
    event.stopPropagation();
    return;
  }
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest('[data-wallet-send-recipient-actions]')) return;

  if (target instanceof HTMLInputElement) {
    if (!recipientInputReadonly.value && !recipientPickerOpen.value) {
      beginRecipientEditing({ openPicker: true });
    } else if (
      recipientInputReadonly.value
      && shouldStopRecipientPickerOnPointerDown()
    ) {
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
  if (recipientPickerOpen.value) {
    event.stopPropagation();
    return;
  }
  if (!recipientInputReadonly.value) {
    beginRecipientEditing({ openPicker: true });
    return;
  }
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

function isInsideRecipientPickerInteraction(target: Element): boolean {
  if (target.closest('[data-wallet-send-recipient-row-trigger]')) return true;
  if (target.closest('[data-eds-anchored-tooltip-dismiss-safe]')) return true;
  if (target.closest('[data-wallet-send-recipient-row-id]')) return true;
  return false;
}

function closeRecipientAddressPicker() {
  if (!recipientPickerOpen.value) return;
  recipientPickerOpen.value = false;
  recipientPickerFlotationRef.value?.close();
}

function closeRecipientAddressPickerRetainingInputFocus() {
  if (!recipientPickerOpen.value) return;
  const input = recipientInputRef.value;
  const inputHadFocus = Boolean(input) && document.activeElement === input;
  retainRecipientFocusDuringPickerClose = true;
  try {
    closeRecipientAddressPicker();
  } finally {
    retainRecipientFocusDuringPickerClose = false;
  }
  if (inputHadFocus && input && document.activeElement !== input) {
    input.focus({ preventScroll: true });
  }
}

function closeSenderAddressPicker() {
  if (!senderPickerOpen.value) return;
  senderPickerOpen.value = false;
  senderPickerFlotationRef.value?.close();
}

function dismissWalletSendEndpointPickers() {
  closeRecipientAddressPicker();
  closeSenderAddressPicker();
}

function isInsideSenderPickerInteraction(target: Element): boolean {
  if (target.closest(`.${styles.senderFlotation}`)) return true;
  if (target.closest('[data-wallet-send-sender-id]')) return true;
  if (target.closest('[data-eds-anchored-tooltip-dismiss-safe]')) return true;
  return false;
}

function onWalletSendContentPointerDownCapture(event: PointerEvent) {
  if (event.button !== 0) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (recipientPickerOpen.value && !isInsideRecipientPickerInteraction(target)) {
    closeRecipientAddressPicker();
  }
  if (senderPickerOpen.value && !isInsideSenderPickerInteraction(target)) {
    closeSenderAddressPicker();
  }
}

function onWalletSendScrollDismissPickers() {
  dismissWalletSendEndpointPickers();
  dismissWalletSendAddressHoverTooltips();
}

function onRecipientComposerFocusOut(event: FocusEvent) {
  if (retainRecipientFocusDuringPickerClose) return;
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
    closeRecipientAddressPicker();
  }
  if (
    next instanceof Element
    && next.closest('[data-wallet-send-recipient-actions]')
  ) {
    return;
  }
  recipientPasteKeyboardFallback = null;
  const collapseComposer = () => {
    recipientComposerOpen.value = false;
    if (
      recipientAddressConfirmed.value
      || !recipientAddress.value.trim()
    ) {
      recipientAddressEntryEngaged.value = false;
    }
  };
  if (!(next instanceof Element) && recipientAddressEntryEngaged.value) {
    // 点「粘贴/确定」时 relatedTarget 偶发为 null；下一帧确认焦点再收起。
    void nextTick(() => {
      const active = document.activeElement;
      if (
        active instanceof Element
        && active.closest('[data-wallet-send-recipient-actions]')
      ) {
        return;
      }
      collapseComposer();
    });
    const trimmed = recipientAddress.value.trim();
    if (!trimmed) {
      recipientAddressConfirmed.value = false;
      amountRaw.value = '';
      return;
    }
    if (trimmed !== recipientAddress.value) {
      recipientAddress.value = trimmed;
    }
    return;
  }
  collapseComposer();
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
  if (recipientAddressConfirmed.value) {
    recipientAddressConfirmed.value = false;
  }
}

/** ⌘V：浏览器原生插入（光标处、可连续粘贴），保持输入态待「确定」。 */
function onRecipientInputPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text/plain') ?? '';
  const fallback = recipientPasteKeyboardFallback;
  recipientPasteKeyboardFallback = null;
  if (!text.trim()) return;

  if (fallback && !fallback.requireConfirm) {
    event.preventDefault();
    applyPastedRecipientAddress(text);
    return;
  }

  recipientAddressEntryEngaged.value = true;
  recipientComposerOpen.value = true;
  if (recipientAddressConfirmed.value) {
    recipientAddressConfirmed.value = false;
  }
  void nextTick(() => closeRecipientAddressPickerRetainingInputFocus());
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

function confirmRecipientAddress() {
  closeRecipientAddressPicker();
  recipientAddress.value = recipientAddress.value.trim();
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  if (recipientShowEndpointStatusTags.value) {
    const bookRow = findWalletSendRecipientAddressBookRow(
      selectedCurrencyId.value,
      selectedNetworkId.value,
      recipientAddress.value,
    );
    recipientShowEndpointStatusTags.value = Boolean(
      bookRow?.showInactiveTag || bookRow?.showTrustlineMissingTag,
    );
  }
  recipientAddressConfirmed.value = Boolean(recipientAddress.value);
  recipientComposerOpen.value = false;
  recipientAddressEntryEngaged.value = false;
  recipientInputRef.value?.blur();
  void nextTick(() => {
    recipientAddressFitRef.value?.scheduleUpdate();
    update();
  });
}

function onConfirmRecipient(event: MouseEvent) {
  event.stopPropagation();
  confirmRecipientAddress();
}

function onRecipientInputKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.isComposing || event.shiftKey) return;
  if (!recipientComposerOpen.value || !recipientAddress.value.trim()) return;
  event.preventDefault();
  event.stopPropagation();
  confirmRecipientAddress();
}

function onRecipientPickerSelect(payload: {
  address: string;
  alias?: string;
  showEndpointStatusTags?: boolean;
}) {
  recipientAddress.value = payload.address;
  const alias = payload.alias?.trim() ?? '';
  recipientAlias.value = alias;
  recipientAliasFromPicker.value = Boolean(alias);
  recipientShowEndpointStatusTags.value = Boolean(payload.showEndpointStatusTags);
  recipientAddressConfirmed.value = true;
  recipientComposerOpen.value = false;
  closeRecipientAddressPicker();
  recipientInputRef.value?.blur();
  void nextTick(() => {
    recipientAddressFitRef.value?.scheduleUpdate();
    update();
  });
}

function onRecipientPickerOpen() {
  closeSenderAddressPicker();
  recipientPickerOpen.value = true;
  dismissWalletSendAddressHoverTooltips();
  recipientPickerMenuRef.value?.onPickerOpened();
}

function onRecipientPickerClose() {
  recipientPickerOpen.value = false;
  dismissWalletSendAddressHoverTooltips();
  if (retainRecipientFocusDuringPickerClose) return;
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

watch(selectedCurrencyId, (currencyId, prevCurrencyId) => {
  if (applyingSendPrefill.value || applyingCurrencyNetworkPickerSync.value) return;
  if (currencyId === prevCurrencyId) return;

  resetSendSessionForCurrencyChange();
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

watch(selectedNetworkId, (networkId) => {
  if (applyingSendPrefill.value) return;
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  recipientShowEndpointStatusTags.value = false;
  recipientAddress.value = '';
  recipientAddressConfirmed.value = false;
  recipientAddressEntryEngaged.value = false;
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

watch(
  () => [recipientAddress.value, recipientPickerOpen.value, recipientInputReadonly.value],
  () => {
    recipientAddressFitRef.value?.scheduleUpdate();
  },
);

function onSenderSelect(senderId: string) {
  selectedSenderId.value = senderId;
  senderAddressOverride.value = null;
  senderAliasOverride.value = null;
  void nextTick(() => {
    senderAddressFitRef.value?.scheduleUpdate();
    update();
  });
}

/** 发送 / 接收地址 hover Tooltip 与 EgFlotation click 同屏；打开下拉或点下层前关掉（对齐 Filter 时间范围）。 */
function dismissWalletSendAddressHoverTooltips() {
  closeBarBlockingAnchoredTooltips();
}

function isWalletSendSenderAddressHoverTooltipNode(node: Node | null): boolean {
  if (!(node instanceof Element)) return false;
  return Boolean(node.closest('.wallet-send-sender-address-hover-tooltip'));
}

function isWalletSendRecipientAddressHoverTooltipNode(node: Node | null): boolean {
  if (!(node instanceof Element)) return false;
  return Boolean(node.closest('.wallet-send-recipient-address-hover-tooltip'));
}

/**
 * 离开发送方触发行时关掉地址 hover（除移入本 Tooltip 面板外）。
 * 向下进入接收方 `.eds-flotation` 时 EDS 会误判为嵌套层而不关，须业务补关。
 */
function onSenderRowTriggerMouseLeave(event: MouseEvent) {
  const related = event.relatedTarget;
  if (related instanceof Node && isWalletSendSenderAddressHoverTooltipNode(related)) {
    return;
  }
  dismissWalletSendAddressHoverTooltips();
}

function onRecipientRowTriggerMouseLeave(event: MouseEvent) {
  const related = event.relatedTarget;
  if (related instanceof Node && isWalletSendRecipientAddressHoverTooltipNode(related)) {
    return;
  }
  dismissWalletSendAddressHoverTooltips();
}

function onSenderPickerOpen() {
  closeRecipientAddressPicker();
  senderPickerOpen.value = true;
  dismissWalletSendAddressHoverTooltips();
  senderPickerMenuRef.value?.onPickerOpened();
}

function onSenderPickerClose() {
  senderPickerOpen.value = false;
  dismissWalletSendAddressHoverTooltips();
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
  recipientShowEndpointStatusTags.value = false;
  recipientAddress.value = '';
  recipientAddressConfirmed.value = false;
  amountRaw.value = '';

  if (prefill.recipientAddress?.trim()) {
    recipientAddress.value = prefill.recipientAddress.trim();
    const prefillAlias = prefill.recipientAlias?.trim() ?? '';
    recipientAlias.value = prefillAlias;
    recipientAliasFromPicker.value = Boolean(prefillAlias);
    recipientAddressConfirmed.value = true;
  } else if (!suppressDemoRecipientForQa.value) {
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
  recipientShowEndpointStatusTags.value = false;
  recipientAddressConfirmed.value = true;
  recipientComposerOpen.value = false;
  recipientAddressEntryEngaged.value = false;
  closeRecipientAddressPicker();
  recipientInputRef.value?.blur();
  void nextTick(() => {
    recipientAddressFitRef.value?.scheduleUpdate();
    update();
  });
}

/** 输入态：已进入编辑 / composer 打开 / 有待确认文案。 */
function isRecipientInInputEditingState(): boolean {
  if (recipientAddressEntryEngaged.value) return true;
  if (recipientComposerOpen.value) return true;
  const input = recipientInputRef.value;
  if (input && document.activeElement === input) return true;
  return (
    !recipientAddressConfirmed.value
    && Boolean(recipientAddress.value.trim())
  );
}

/** 输入态粘贴：在光标处插入剪贴板内容，保留待「确定」；不打开地址簿。 */
function fillRecipientInputFromPasteButton(raw: string) {
  const pasted = raw.trim();
  if (!pasted) return;
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  recipientShowEndpointStatusTags.value = false;
  recipientAddressConfirmed.value = false;
  recipientAddressEntryEngaged.value = true;
  recipientComposerOpen.value = true;
  closeRecipientAddressPickerRetainingInputFocus();

  const input = recipientInputRef.value;
  if (input) {
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    input.setRangeText(pasted, start, end, 'end');
    recipientAddress.value = input.value;
  } else {
    recipientAddress.value = pasted;
  }
  void nextTick(() => {
    const next = recipientInputRef.value;
    if (next && document.activeElement !== next) {
      next.focus({ preventScroll: true });
    }
    update();
  });
}

function onPasteRecipientPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  recipientPasteRequireConfirmSnapshot = isRecipientInInputEditingState();
}

async function onPasteRecipient(event: MouseEvent) {
  event.stopPropagation();
  event.preventDefault();
  closeRecipientAddressPickerRetainingInputFocus();

  const requireConfirm =
    recipientPasteRequireConfirmSnapshot || isRecipientInInputEditingState();
  recipientPasteRequireConfirmSnapshot = false;

  const pasted = await readClipboardPlainText();
  if (pasted) {
    recipientPasteKeyboardFallback = null;
    if (requireConfirm) {
      fillRecipientInputFromPasteButton(pasted);
    } else {
      applyPastedRecipientAddress(pasted);
    }
    return;
  }

  // 剪贴板读取被拒（权限 / 内嵌浏览器）：聚焦输入框，下一次 ⌘V 走同一套粘贴按钮流程。
  recipientPasteKeyboardFallback = { requireConfirm };
  beginRecipientEditing({ openPicker: false });
  focusRecipientInput();
}

function parseSendAmountNative(): number {
  const trimmed = amountRaw.value.trim().replace(/,/g, '');
  if (!trimmed) return 0;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : 0;
}

function onSendConfirm() {
  if (!canSubmitSend.value) return;
  showAppEndFeedback('Success');
}

function onSendConfirmFromPaginer() {
  if (!canSubmitSend.value) return;
  if (sendRecipientRiskIntercept.value && !sendRecipientRiskAcknowledged.value) {
    sendRecipientRiskGateToken.value += 1;
    return;
  }
  onSendConfirm();
}

function onSendRecipientRiskConfirm() {
  const intercept = sendRecipientRiskIntercept.value;
  if (!intercept?.continueAfterConfirm) return;
  sendRecipientRiskAcknowledged.value = true;
  onSendConfirm();
}

function onSendCancel() {
  selectAppShellModuleMenuItem(WALLET_ASSETS_MENU_ITEM);
}

function onEstablishSenderTrustline() {
  const sender = effectiveSender.value;
  const meta = senderRowMeta.value;
  if (!sender?.address.trim() || !meta?.showTrustlineMissingTag) return;
  const context = resolveWalletSendEndpointStellarContext(
    selectedCurrencyId.value,
    selectedNetworkId.value,
    sender.address,
    meta,
  );
  if (!context || context.trustline !== 'missing') return;
  dismissWalletSendEndpointPickers();
  closeAllAnchoredTooltips();
  stellarXrplFlow.openTrustline({
    rowId: meta.id !== 'prefill-sender' ? meta.id : `wallet-send-sender:${sender.address}`,
    address: sender.address,
    alias: sender.alias,
    context,
  });
}

function onSenderTrustlineHintCaptureClick(event: MouseEvent) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (!target.closest('.eds-link-button, .eds-link')) return;
  event.preventDefault();
  onEstablishSenderTrustline();
}

function onEstablishRecipientTrustline() {
  if (!recipientAddressConfirmed.value || recipientComposerOpen.value) return;
  const address = recipientAddress.value.trim();
  if (!address || !recipientDisplayMeta.value.showTrustlineMissingTag) return;
  const context = resolveWalletSendEndpointStellarContext(
    selectedCurrencyId.value,
    selectedNetworkId.value,
    address,
  );
  if (!context || context.trustline !== 'missing') return;
  dismissWalletSendEndpointPickers();
  closeAllAnchoredTooltips();
  const selection = resolveWalletSendAddressCurrencySelection(
    selectedCurrencyId.value,
    selectedNetworkId.value,
  );
  const normalized = address.toLowerCase();
  const whitelistRow = findRiskControlWhitelistRecordByRecipientAddress(
    selectedCurrencyId.value,
    selectedNetworkId.value,
    address,
  );
  const walletRow =
    selection
      ? buildWalletAddressRecordRows(undefined, selection).find(
          (candidate) =>
            String(candidate.walletFromAddress ?? '')
              .trim()
              .toLowerCase() === normalized,
        )
      : undefined;
  stellarXrplFlow.openTrustline({
    rowId: whitelistRow?.id ?? walletRow?.id ?? `wallet-send-recipient:${address}`,
    address,
    alias: recipientAlias.value.trim() || undefined,
    context,
  });
}

function onRecipientTrustlineHintCaptureClick(event: MouseEvent) {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (!target.closest('.eds-link-button, .eds-link')) return;
  event.preventDefault();
  onEstablishRecipientTrustline();
}

function resetWalletSendQaBaseline() {
  closeStellarTrustlineSkid();
  stellarXrplFlow.clearSession();
  dismissWalletSendEndpointPickers();
  sendModeIndex.value = 0;
  selectedCurrencyId.value = null;
  selectedNetworkId.value = null;
  selectedSenderId.value = null;
  senderAddressOverride.value = null;
  senderAliasOverride.value = null;
  recipientAlias.value = '';
  recipientAliasFromPicker.value = false;
  recipientShowEndpointStatusTags.value = false;
  recipientAddress.value = '';
  recipientAddressConfirmed.value = false;
  recipientComposerOpen.value = false;
  recipientAddressEntryEngaged.value = false;
  amountRaw.value = '';
  amountEntryMode.value = 'crypto';
  remarkRaw.value = '';
  memoRaw.value = '';
  void nextTick(() => update());
}

function applyWalletSendQaScenario(scenario: WalletSendQaScenario) {
  const currencyId = scenario.pair?.currencyId ?? scenario.currencyId?.trim() ?? '';
  const networkId = scenario.pair?.networkId ?? scenario.networkId?.trim() ?? '';

  closeStellarTrustlineSkid();
  stellarXrplFlow.clearSession();
  dismissWalletSendEndpointPickers();
  sendModeIndex.value = 0;

  if (!currencyId || !networkId) {
    resetWalletSendQaBaseline();
    return;
  }

  const includeConfirmedRecipient =
    Boolean(scenario.recipientAddress?.trim())
    && scenario.recipientAddressConfirmed !== false;

  const prefill: WalletSendPrefill = { currencyId, networkId };
  if (includeConfirmedRecipient && scenario.recipientAddress) {
    prefill.recipientAddress = scenario.recipientAddress.trim();
    const alias = scenario.recipientAlias?.trim();
    if (alias) prefill.recipientAlias = alias;
  }
  if (scenario.amount?.trim() && includeConfirmedRecipient) {
    prefill.amount = scenario.amount.trim();
  }

  suppressDemoRecipientForQa.value = true;
  try {
    applySendPrefill(prefill);
  } finally {
    suppressDemoRecipientForQa.value = false;
  }

  if (scenario.senderRowIndex !== undefined) {
    const options = listWalletSendSenderOptions(currencyId, networkId);
    const sender = options[scenario.senderRowIndex];
    if (sender) {
      selectedSenderId.value = sender.id;
      senderAddressOverride.value = null;
      senderAliasOverride.value = null;
    }
  }

  if (scenario.recipientAddress !== undefined) {
    recipientAddress.value = scenario.recipientAddress.trim();
  }
  if (scenario.recipientAlias !== undefined) {
    recipientAlias.value = scenario.recipientAlias.trim();
  }
  if (scenario.recipientAliasFromPicker !== undefined) {
    recipientAliasFromPicker.value = scenario.recipientAliasFromPicker;
  }
  if (scenario.recipientShowEndpointStatusTags !== undefined) {
    recipientShowEndpointStatusTags.value = scenario.recipientShowEndpointStatusTags;
  }
  if (scenario.recipientAddressConfirmed !== undefined) {
    recipientAddressConfirmed.value = scenario.recipientAddressConfirmed;
  }
  if (scenario.recipientComposerOpen !== undefined) {
    recipientComposerOpen.value = scenario.recipientComposerOpen;
  }
  if (scenario.amount !== undefined) {
    amountRaw.value = scenario.amount.trim();
  }

  void nextTick(() => {
    if (scenario.openRecipientPicker) {
      beginRecipientEditing({ openPicker: true });
    }
    update();
  });
}

onMounted(() => {
  walletSendQaApiRegistry.value = {
    resetWalletSendQaBaseline,
    applyScenario: applyWalletSendQaScenario,
  };

  const prefill = consumeWalletSendPrefill();
  if (prefill) {
    applySendPrefill(prefill);
    return;
  }
  update();
});

onBeforeUnmount(() => {
  dismissWalletSendEndpointPickers();
  walletSendQaApiRegistry.value = null;
});
</script>

<template>
  <div :class="styles.pageNest">
    <EgLayout
      v-model:show-skid="stellarTrustlineSkidOpen"
      type="empty"
      show-toolbar
      :show-paginer="isSingleSendMode"
      class="eds-layout-chrome-overlay"
    >
      <template #toolbar>
        <div :class="styles.toolbarSkidHost">
          <EgToolBar
            :show-operation="false"
            :show-divider="toolbarScrimActive"
            :frosted="toolbarScrimActive"
          >
          <template #title>
            <EgSegmented
              v-model="sendModeIndex"
              size="md"
              shape="circle"
              item-width-mode="adaptive"
              :labels="sendModeLabels"
            />
          </template>
          </EgToolBar>
          <button
            v-if="stellarTrustlineSkidOpen"
            type="button"
            :class="styles.skidDismissBackdrop"
            :aria-label="ui('Close')"
            @click="closeStellarTrustlineSkid"
          />
        </div>
      </template>

      <div
        ref="scrollRef"
        :class="styles.scrollBody"
        @scroll="onWalletSendScrollDismissPickers"
      >
        <button
          v-if="stellarTrustlineSkidOpen"
          type="button"
          :class="styles.skidDismissBackdrop"
          :aria-label="ui('Close')"
          @click="closeStellarTrustlineSkid"
        />
        <main
          ref="contentRef"
          class="desktopTokens"
          :class="styles.content"
          @pointerdown.capture="onWalletSendContentPointerDownCapture"
        >
          <p v-if="!isSingleSendMode" :class="styles.bulkModePlaceholder">
            {{ ui('Wallet Send Bulk Transfer') }}
          </p>
          <template v-else>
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
                    <span
                      v-if="step.id === 'amount' && availableAsideText"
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

                <template v-if="step.id === 'currencyNetwork'">
                  <div :class="styles.currencyNetworkFields">
                    <div :class="styles.selectHost">
                      <EgCryptoTooltip
                        v-model="currencyNetworkPickerValue"
                        :class="styles.currencyPicker"
                        :currency-options="walletSendCurrencyOptions"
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
                  v-else-if="step.id === 'address' && step.marker !== 'waiting' && selectedNetworkId"
                  :class="styles.selectHost"
                >
                  <div :class="styles.endpointStack">
                    <div :class="styles.endpointRowGroup">
                    <EgFlotation
                      :ref="setSenderPickerFlotationRef"
                      :class="styles.senderFlotation"
                      placement="bottom"
                      align="end"
                      width-mode="trigger"
                      boundary-selector=".app-preview"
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
                          @mousedown="dismissWalletSendAddressHoverTooltips"
                          @mouseleave="onSenderRowTriggerMouseLeave"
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
                                tooltip-placement="bottom"
                                tooltip-panel-scope-class="wallet-send-sender-address-hover-tooltip"
                              />
                              <EgTag
                                v-if="senderRowMeta?.showInactiveTag"
                                :class="styles.endpointInlineTag"
                                family="system"
                                system-type="gray"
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
                          v-if="senderPickerOpen"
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
                    <div
                      v-if="senderTrustlineHintText"
                      :class="[styles.endpointStellarHint, styles.endpointStellarHintSender]"
                      @click.capture="onSenderTrustlineHintCaptureClick"
                    >
                      <EgFormSubmission
                        type="notes"
                        :text="senderTrustlineHintText"
                        :show-link="true"
                        :link-label="ui('Establish Trustline')"
                        href="#"
                      />
                    </div>
                    </div>

                    <div :class="styles.endpointRowGroup">
                    <EgFlotation
                      :ref="setRecipientPickerFlotationRef"
                      :class="styles.recipientRowFlotation"
                      trigger="click"
                      placement="bottom"
                      align="start"
                      width-mode="trigger"
                      boundary-selector=".app-preview"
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
                          @mouseenter="dismissWalletSendAddressHoverTooltips"
                          @mouseleave="onRecipientRowTriggerMouseLeave"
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
                              <WalletSendEndpointAddressFitText
                                v-if="
                                  recipientInputReadonly && recipientAddress.trim()
                                "
                                :ref="setRecipientAddressFitRef"
                                :address="recipientAddress"
                                enable-hover-tooltip
                                :tooltip-disabled="recipientPickerOpen"
                                tooltip-placement="bottom"
                                tooltip-panel-scope-class="wallet-send-recipient-address-hover-tooltip"
                              />
                              <input
                                v-else
                                :ref="setRecipientInputRef"
                                v-model="recipientAddress"
                                type="text"
                                :class="['motion-none', styles.recipientInput]"
                                :placeholder="ui('Please Enter')"
                                spellcheck="false"
                                autocomplete="off"
                                inputmode="text"
                                @pointerdown="onRecipientInputPointerDown"
                                @focus="onRecipientInputFocus"
                                @input="onRecipientInput"
                                @paste="onRecipientInputPaste"
                                @keydown="onRecipientInputKeydown"
                              />
                              <EgTag
                                v-if="
                                  recipientShowInlineEndpointStatusTags
                                    && recipientDisplayMeta.showInactiveTag
                                "
                                :class="styles.endpointInlineTag"
                                family="system"
                                system-type="gray"
                                size="sm"
                              >
                                {{ ui('Address Not Activated') }}
                              </EgTag>
                              <EgTag
                                v-if="
                                  recipientShowInlineEndpointStatusTags
                                    && recipientDisplayMeta.showTrustlineMissingTag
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
                              @pointerdown="onPasteRecipientPointerDown"
                              @mousedown.prevent
                              @click="onPasteRecipient"
                            >
                              {{ ui('Paste') }}
                            </EgButton>
                            <EgButton
                              v-if="recipientShowConfirmButton"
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
                          v-if="recipientPickerOpen"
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
                    <div
                      v-if="recipientTrustlineHintText"
                      :class="styles.endpointStellarHint"
                      @click.capture="onRecipientTrustlineHintCaptureClick"
                    >
                      <EgFormSubmission
                        type="notes"
                        :text="recipientTrustlineHintText"
                        :show-link="true"
                        :link-label="ui('Establish Trustline')"
                        href="#"
                      />
                    </div>
                    </div>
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
                      <EgAmountInput
                        :key="amountEntryMode"
                        v-model="amountFieldModel"
                        :class="styles.amountAmountInput"
                        width-mode="full"
                        :unit="amountFieldUnit"
                        amount-placeholder="0"
                        :clearable="false"
                        :show-max="false"
                      />
                      <div
                        v-if="
                          amountSecondaryDisplay != null || amountHeroFeedbackText
                        "
                        :class="styles.amountFiatHintBlock"
                      >
                        <div
                          v-if="amountSecondaryDisplay != null"
                          :class="styles.fiatRow"
                        >
                          <button
                            type="button"
                            :class="styles.fiatToggle"
                            :aria-label="ui('Wallet Send Toggle Amount Unit')"
                            @click="onAmountEntryModeToggle"
                          >
                            <span :class="styles.fiatIcon" aria-hidden="true">
                              <span :class="styles.fiatIconGlyph">
                                <EgIcon
                                  name="eds-arrow-toggle-length"
                                  size="sm"
                                  fit
                                />
                              </span>
                            </span>
                          </button>
                          <span :class="styles.fiatValue">{{
                            amountSecondaryDisplay
                          }}</span>
                        </div>
                        <EgFormSubmission
                          v-if="amountHeroFeedbackText"
                          :class="styles.amountStellarHint"
                          type="danger"
                          :show-link="false"
                          :text="amountHeroFeedbackText"
                        />
                      </div>
                    </div>
                    <div :class="styles.amountCardDivider">
                      <EgDivider type="page" direction="horizontal" />
                    </div>
                    <div :class="styles.amountMetaBlock">
                      <div :class="styles.amountMetaRow">
                        <span :class="styles.amountMetaLabel">{{ ui('Remark') }}</span>
                        <EgInput
                          v-model="remarkRaw"
                          :class="styles.amountMetaInput"
                          size="md"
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
                          size="md"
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
          </template>
        </main>
      </div>

      <template v-if="isSingleSendMode" #paginer>
        <div :class="styles.paginerSkidHost" data-wallet-send-paginer-host>
          <WalletSendRecipientRiskConfirmHost
            v-if="sendRecipientRiskIntercept"
            :activate-token="sendRecipientRiskGateToken"
            :intercept="sendRecipientRiskIntercept"
            @confirm="onSendRecipientRiskConfirm"
          />
          <div v-if="!canScroll" :class="styles.pageFooter">
            <EgComboPageButton
              tone="decor"
              direction="left"
              divider
              :confirm-disabled="!canSubmitSend"
              :confirm-label="ui('Confirm')"
              :cancel-label="ui('Cancel')"
              @confirm="onSendConfirmFromPaginer"
              @cancel="onSendCancel"
            />
          </div>
          <EgComboPageButton
            v-else
            tone="decor"
            direction="left"
            page-chrome
            divider
            :frosted="paginerScrimActive"
            :confirm-disabled="!canSubmitSend"
            :confirm-label="ui('Confirm')"
            :cancel-label="ui('Cancel')"
            @confirm="onSendConfirmFromPaginer"
            @cancel="onSendCancel"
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

      <template #skid>
        <StellarXrplTrustlineSkidPanel @close="closeStellarTrustlineSkid" />
      </template>
    </EgLayout>
  </div>
</template>