import type { StellarXrplAddressContext } from './stellarXrplTypes';
import {
  stellarXrplActivationReserveAmount,
  stellarXrplActivationReserveUnit,
} from './stellarXrplCurrencyContext';

export type StellarXrplSendValidationResult =
  | { ok: true }
  | { ok: false; messageCatalogKey: string; messageParams?: Record<string, string> };

function activationThreshold(ledger: StellarXrplAddressContext['ledger']): number {
  return Number(stellarXrplActivationReserveAmount(ledger));
}

/** 钱包发送 / 协作签名 · 接收方校验（PRD Stellar §5 / XRPL §5）。 */
export function validateStellarXrplSendToRecipient(options: {
  recipient: StellarXrplAddressContext;
  sender?: StellarXrplAddressContext;
  amountNative: number;
  tokenSymbol?: string;
}): StellarXrplSendValidationResult {
  const { recipient, amountNative, tokenSymbol } = options;
  const token = (tokenSymbol ?? recipient.symbol).trim().toUpperCase();

  if (recipient.kind === 'native') {
    if (
      recipient.activation === 'inactive'
      && amountNative < activationThreshold(recipient.ledger)
    ) {
      const unit = stellarXrplActivationReserveUnit(recipient.ledger);
      return {
        ok: false,
        messageCatalogKey: 'Stellar Xrpl Send Recipient Inactive Min Native',
        messageParams: { amount: stellarXrplActivationReserveAmount(recipient.ledger), unit },
      };
    }
    return { ok: true };
  }

  if (recipient.activation === 'inactive') {
    return {
      ok: false,
      messageCatalogKey: 'Stellar Xrpl Send Recipient Inactive Token',
    };
  }

  if (recipient.trustline === 'missing') {
    return {
      ok: false,
      messageCatalogKey: 'Stellar Xrpl Send Recipient Trustline Missing',
      messageParams: { token },
    };
  }

  return { ok: true };
}

export function formatStellarXrplValidationMessage(
  translate: (key: string) => string,
  result: Exclude<StellarXrplSendValidationResult, { ok: true }>,
): string {
  let text = translate(result.messageCatalogKey);
  const params = result.messageParams ?? {};
  Object.entries(params).forEach(([key, value]) => {
    text = text.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
    text = text.replace(new RegExp(`「\\{${key}\\}」`, 'g'), `「${value}」`);
  });
  return text;
}