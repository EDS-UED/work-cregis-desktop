import { definePersistedState, parseRecord } from '@/utils/definePersistedState';
export { buildWalletDefaultAddressScopeKey } from './walletAddressCurrencyPickerData';

const parseRowId = (raw: unknown) => (typeof raw === 'string' && raw.trim() ? raw.trim() : undefined);
const parseRowIdMap = parseRecord(parseRowId);

/** 币种 + 网络维度的默认付款 / 收款地址（toolbar 当前选择为作用域）。 */
const defaultPaymentByScope = definePersistedState<Record<string, string>>({
  id: 'wallet.default-payment-address-by-scope',
  tier: 'user-data',
  defaults: () => ({}),
  parse: parseRowIdMap,
});

const defaultReceivingByScope = definePersistedState<Record<string, string>>({
  id: 'wallet.default-receiving-address-by-scope',
  tier: 'user-data',
  defaults: () => ({}),
  parse: parseRowIdMap,
});

export function resolveWalletAddressShowDefaultPayment(
  rowId: string,
  scopeKey: string,
  seed = false,
): boolean {
  const id = rowId.trim();
  if (!id) return false;
  const scope = scopeKey.trim();
  if (scope) {
    const scoped = defaultPaymentByScope.value[scope];
    if (scoped !== undefined) return scoped === id;
  }
  return seed;
}

export function resolveWalletAddressShowDefaultPayout(
  rowId: string,
  scopeKey: string,
  seed = false,
): boolean {
  const id = rowId.trim();
  if (!id) return false;
  const scope = scopeKey.trim();
  if (scope) {
    const scoped = defaultReceivingByScope.value[scope];
    if (scoped !== undefined) return scoped === id;
  }
  return seed;
}

export function useWalletAddressDefaultTags() {
  function setDefaultPaymentAddress(rowId: string, scopeKey: string) {
    const id = rowId.trim();
    const scope = scopeKey.trim();
    if (!id || !scope) return;
    defaultPaymentByScope.value = { ...defaultPaymentByScope.value, [scope]: id };
  }

  function setDefaultReceivingAddress(rowId: string, scopeKey: string) {
    const id = rowId.trim();
    const scope = scopeKey.trim();
    if (!id || !scope) return;
    defaultReceivingByScope.value = { ...defaultReceivingByScope.value, [scope]: id };
  }

  return {
    defaultPaymentByScope,
    defaultReceivingByScope,
    setDefaultPaymentAddress,
    setDefaultReceivingAddress,
    resolveWalletAddressShowDefaultPayment,
    resolveWalletAddressShowDefaultPayout,
  };
}