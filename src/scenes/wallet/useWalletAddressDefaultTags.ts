import { definePersistedState } from '@/utils/definePersistedState';

const parseRowId = (raw: unknown) => (typeof raw === 'string' && raw ? raw : undefined);

/** 用户通过「更多」指定后覆盖 mock；`null` 时沿用行数据种子。 */
const defaultPaymentRowId = definePersistedState<string | null>({
  id: 'wallet.default-payment-address',
  tier: 'user-data',
  defaults: () => null,
  parse: parseRowId,
});
/** 对应列表「默认收款」★ 标签（`walletAddressDefaultPayout` / showDefaultPayout）。 */
const defaultReceivingRowId = definePersistedState<string | null>({
  id: 'wallet.default-receiving-address',
  tier: 'user-data',
  defaults: () => null,
  parse: parseRowId,
});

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