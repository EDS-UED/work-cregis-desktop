import type { SigningDetail } from '@/scenes/tasks/signing/types';
import {
  buildDefaultStellarXrplAddressContext,
  resolveStellarXrplCurrencyKind,
  resolveStellarXrplLedgerFromSymbol,
} from './stellarXrplCurrencyContext';
import {
  formatStellarXrplValidationMessage,
  validateStellarXrplSendToRecipient,
  type StellarXrplSendValidationResult,
} from './stellarXrplValidation';

/** 待签名列表 · Stellar USDT 演示行（0-based）。 */
export const STELLAR_XRPL_SIGNING_DEMO_ROW_INDEX = 22;

function parseSigningAmountNative(detail: SigningDetail): number {
  const raw = detail.amountRowValue?.trim().replace(/,/g, '') ?? '';
  const match = raw.match(/[\d.]+/);
  if (!match) return 0;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : 0;
}

function receiverLooksInactive(detail: SigningDetail, rowIndex: number): boolean {
  if (rowIndex === STELLAR_XRPL_SIGNING_DEMO_ROW_INDEX) return true;
  const receiver = detail.receivers[0];
  if (!receiver) return false;
  const labels = [
    ...(receiver.tags ?? []),
    ...(receiver.addressTags?.system
      ? Array.isArray(receiver.addressTags.system)
        ? receiver.addressTags.system.map((tag) => tag.label)
        : [receiver.addressTags.system.label]
      : []),
  ];
  return labels.some((label) => label === 'Address Not Activated');
}

/** 协作 · 签名通过前校验（与发送页同源 `validateStellarXrplSendToRecipient`）。 */
export function validateStellarXrplSigningPass(
  detail: SigningDetail,
  rowIndex: number,
): StellarXrplSendValidationResult {
  const symbol = detail.amountCryptoSymbol;
  const networkLabel = detail.amountNetworkLabel;
  const ledger = resolveStellarXrplLedgerFromSymbol(symbol, networkLabel);
  if (!ledger) return { ok: true };

  const inactive = receiverLooksInactive(detail, rowIndex);
  const kind = resolveStellarXrplCurrencyKind(symbol, ledger);
  const recipient = buildDefaultStellarXrplAddressContext(symbol, networkLabel, {
    activation: inactive ? 'inactive' : 'active',
    trustline: kind === 'native' ? 'notApplicable' : 'missing',
  });
  if (!recipient) return { ok: true };

  return validateStellarXrplSendToRecipient({
    recipient,
    amountNative: parseSigningAmountNative(detail),
    tokenSymbol: symbol,
  });
}

export function formatStellarXrplSigningPassErrorMessage(
  translate: (key: string) => string,
  result: Exclude<StellarXrplSendValidationResult, { ok: true }>,
): string {
  return formatStellarXrplValidationMessage(translate, result);
}