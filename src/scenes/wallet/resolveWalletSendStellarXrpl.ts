import type { StellarXrplAddressContext } from '@/scenes/shared/stellarXrpl/stellarXrplTypes';
import {
  buildDefaultStellarXrplAddressContext,
  resolveStellarXrplCurrencyKind,
  resolveStellarXrplLedgerFromSymbol,
  shouldShowStellarXrplTrustlineMissingTag,
} from '@/scenes/shared/stellarXrpl/stellarXrplCurrencyContext';
import { resolveStellarXrplContextFromRecordRow } from '@/scenes/shared/stellarXrpl/resolveStellarXrplRecordContext';
import { buildWalletAddressRecordRows } from './walletAddressRecordData';
import {
  resolveWalletSendAddressCurrencySelection,
  type WalletSendEndpoint,
} from './walletSendMockData';
import {
  findRiskControlWhitelistRecordByRecipientAddress,
  findWalletSendRecipientAddressBookRow,
} from './walletSendRecipientPickerMockData';

export type WalletSendRecipientDisplayMeta = Pick<
  WalletSendEndpoint,
  'showInactiveTag' | 'showTrustlineMissingTag'
>;

function normalizeAddress(address: string): string {
  return address.trim().toLowerCase();
}

/** 发送方 / 接收方 Stellar · XRPL 校验上下文（mock：列表行同源，外部地址走演示默认）。 */
export function resolveWalletSendEndpointStellarContext(
  currencyId: string | null,
  networkId: string | null,
  address: string,
  endpoint?: WalletSendEndpoint | null,
): StellarXrplAddressContext | undefined {
  const selection = resolveWalletSendAddressCurrencySelection(currencyId, networkId);
  if (!selection) return undefined;
  const ledger = resolveStellarXrplLedgerFromSymbol(selection.symbol, selection.networkLabel);
  if (!ledger) return undefined;

  if (endpoint?.id && endpoint.id !== 'prefill-sender') {
    const row = buildWalletAddressRecordRows(undefined, selection).find(
      (candidate) => candidate.id === endpoint.id,
    );
    if (row) {
      return resolveStellarXrplContextFromRecordRow(
        row,
        selection.symbol,
        selection.networkLabel,
      );
    }
  }

  const normalized = normalizeAddress(address);
  if (normalized) {
    const whitelistRow = findRiskControlWhitelistRecordByRecipientAddress(
      currencyId,
      networkId,
      address,
    );
    if (whitelistRow) {
      return resolveStellarXrplContextFromRecordRow(
        whitelistRow,
        selection.symbol,
        selection.networkLabel,
      );
    }

    const rowByAddress = buildWalletAddressRecordRows(undefined, selection).find(
      (candidate) => normalizeAddress(String(candidate.walletFromAddress ?? '')) === normalized,
    );
    if (rowByAddress) {
      return resolveStellarXrplContextFromRecordRow(
        rowByAddress,
        selection.symbol,
        selection.networkLabel,
      );
    }
  }

  const kind = resolveStellarXrplCurrencyKind(selection.symbol, ledger);
  if (kind === 'native') {
    return buildDefaultStellarXrplAddressContext(selection.symbol, selection.networkLabel, {
      activation: 'inactive',
      trustline: 'notApplicable',
    });
  }

  return buildDefaultStellarXrplAddressContext(selection.symbol, selection.networkLabel, {
    activation: 'active',
    trustline: 'missing',
  });
}

export function resolveWalletSendRecipientDisplayMeta(
  currencyId: string | null,
  networkId: string | null,
  address: string,
): WalletSendRecipientDisplayMeta {
  const bookRow = findWalletSendRecipientAddressBookRow(currencyId, networkId, address);
  if (bookRow) {
    return {
      showInactiveTag: Boolean(bookRow.showInactiveTag),
      showTrustlineMissingTag: Boolean(bookRow.showTrustlineMissingTag),
    };
  }

  const selection = resolveWalletSendAddressCurrencySelection(currencyId, networkId);
  if (!selection) {
    return { showInactiveTag: false, showTrustlineMissingTag: false };
  }

  const ctx = resolveWalletSendEndpointStellarContext(currencyId, networkId, address);
  if (!ctx) {
    return { showInactiveTag: false, showTrustlineMissingTag: false };
  }

  return {
    showInactiveTag: ctx.activation === 'inactive',
    showTrustlineMissingTag: shouldShowStellarXrplTrustlineMissingTag(
      ctx.trustline === 'missing' ? 'missing' : undefined,
      selection.symbol,
      selection.networkLabel,
    ),
  };
}