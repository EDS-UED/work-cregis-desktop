import { ref } from 'vue';

/** 用户通过「更多」指定后覆盖 mock；`null` 时沿用行数据种子。 */
const defaultPaymentRowId = ref<string | null>(null);
/** 对应列表「默认收款」★ 标签（`walletAddressDefaultPayout` / showDefaultPayout）。 */
const defaultReceivingRowId = ref<string | null>(null);

export function resolveWalletAddressShowDefaultPayment(rowId: string, seed = false): boolean {
  const id = rowId.trim();
  if (!id) return false;
  if (defaultPaymentRowId.value !== null) {
    return defaultPaymentRowId.value === id;
  }
  return seed;
}

export function resolveWalletAddressShowDefaultPayout(rowId: string, seed = false): boolean {
  const id = rowId.trim();
  if (!id) return false;
  if (defaultReceivingRowId.value !== null) {
    return defaultReceivingRowId.value === id;
  }
  return seed;
}

export function useWalletAddressDefaultTags() {
  function setDefaultPaymentAddress(rowId: string) {
    const id = rowId.trim();
    if (!id) return;
    defaultPaymentRowId.value = id;
  }

  function setDefaultReceivingAddress(rowId: string) {
    const id = rowId.trim();
    if (!id) return;
    defaultReceivingRowId.value = id;
  }

  return {
    defaultPaymentRowId,
    defaultReceivingRowId,
    setDefaultPaymentAddress,
    setDefaultReceivingAddress,
    resolveWalletAddressShowDefaultPayment,
    resolveWalletAddressShowDefaultPayout,
  };
}