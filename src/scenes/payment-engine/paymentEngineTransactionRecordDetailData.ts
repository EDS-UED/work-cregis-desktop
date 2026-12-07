import {
  resolveCurrencyRowPreset,
  resolveDemoWalletAddress,
  resolveEgDataListDemoRowIndex,
} from '@/scenes/shared/egDataListMockData';
import { resolveWalletTransactionMemoSupported } from '@/scenes/wallet/resolveWalletTransactionMemoSupported';
import { WALLET_TRANSACTION_RECORD_DETAIL_MENU_ITEMS } from '@/scenes/wallet/walletTransactionHistoryRecordConfigs';
import {
  resolveSubAddressAddressFamily,
  resolveVerifiedTxHashForRow,
} from '@/scenes/tasks/list-field/listFieldCryptoSampleAddresses';
import { formatInitiatorValue } from '@/scenes/tasks/list-field/tasksListFieldGeneralStructureRowData';
import { formatGroupedDecimalAmount } from '@/utils/formatGroupedDisplay';
import { paymentTransactionRowShowsReceiverAddress } from '@/scenes/shared/paymentTransactionTrustlineDemoRow';
import type {
  PaymentEngineRecordRow,
  PaymentEngineTransactionRecordDetail,
} from './paymentEngineRecordConfigs';

const SUBMITTED_BY_SAMPLES = [
  'Ethan Davis',
  'Cregis Robot',
  'Merchant API',
] as const;

const WALLET_TRANSACTION_INITIATOR_SAMPLES = [
  formatInitiatorValue('Ethan Davis', 'ethan.davis@cregis.com'),
  formatInitiatorValue('Name', 'testabc@gmail.com'),
  formatInitiatorValue('Chris', 'chris@proton.me'),
] as const;

const MEMO_SAMPLES = [
  'FJ859UF8F8',
  'INV-202712',
  'PAY-88421',
] as const;

function buildThirdPartyBusinessNo(rowIndex: number): string {
  return `Coinbase_order_${800_389_028 + rowIndex}`;
}

function parseDecimalAmount(value: string): number {
  const parsed = Number.parseFloat(value.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

function buildMinerFeeDisplay(amount: string, symbol: string): string {
  const fee = parseDecimalAmount(amount) * 0.00002;
  const formatted = formatGroupedDecimalAmount(String(Math.max(fee, 0.00001)));
  return `${formatted} ${symbol}`.trim();
}

function buildBlockNumber(rowIndex: number): string {
  return String(482_016 + rowIndex * 137).padStart(6, '0').slice(-6);
}

function buildCompletionTime(rowIndex: number): string {
  return `2031-12-23 ${String(10 + (rowIndex % 8)).padStart(2, '0')}:24:18`;
}

function buildTransactionRecordDetail(
  row: PaymentEngineRecordRow,
  rowIndex: number,
  menuItem: string,
): PaymentEngineTransactionRecordDetail {
  const currencyPreset = resolveCurrencyRowPreset(rowIndex);
  const addressOffset = rowIndex + 12;
  const symbol = row.currencySymbol ?? row.orderSymbol;
  const networkLabel = row.currencyNetwork ?? row.networkLabel ?? '';
  const addressFamily =
    resolveSubAddressAddressFamily(symbol, networkLabel)
    ?? currencyPreset.addressFamily
    ?? (row.orderSymbol === 'TON' ? ('ton' as const) : ('evm' as const));
  const showChainOutcome =
    menuItem === 'History'
    || menuItem === 'Processing'
    || menuItem === 'Wallet Transaction History'
    || menuItem === 'Wallet Transaction Processing';
  const isWalletTransactionDetail = WALLET_TRANSACTION_RECORD_DETAIL_MENU_ITEMS.has(menuItem);

  return {
    cregisId: row.id,
    thirdPartyBusinessNo: buildThirdPartyBusinessNo(rowIndex),
    submittedBy: isWalletTransactionDetail
      ? WALLET_TRANSACTION_INITIATOR_SAMPLES[rowIndex % WALLET_TRANSACTION_INITIATOR_SAMPLES.length]
      : SUBMITTED_BY_SAMPLES[rowIndex % SUBMITTED_BY_SAMPLES.length],
    createdAt: row.createdAt,
    senderAddress: row.walletFromAddress
      ?? resolveDemoWalletAddress(addressOffset, currencyPreset, 'from'),
    senderAlias: row.walletFromAlias,
    receiverAddress: paymentTransactionRowShowsReceiverAddress(row)
      ? (row.walletToAddress
        ?? resolveDemoWalletAddress(addressOffset, currencyPreset, 'to'))
      : '',
    receiverAlias: paymentTransactionRowShowsReceiverAddress(row)
      ? row.walletToAlias
      : undefined,
    txHash: showChainOutcome
      ? (row.txHash ?? resolveVerifiedTxHashForRow(rowIndex + 61, addressFamily))
      : undefined,
    blockNumber: showChainOutcome ? buildBlockNumber(rowIndex) : undefined,
    minerFee: showChainOutcome ? buildMinerFeeDisplay(row.orderAmount, symbol) : undefined,
    completionTime:
      menuItem === 'History' || menuItem === 'Wallet Transaction History'
        ? buildCompletionTime(rowIndex)
        : undefined,
    memo: isWalletTransactionDetail
      ? resolveWalletTransactionMemoSupported(row)
        ? MEMO_SAMPLES[rowIndex % MEMO_SAMPLES.length]
        : undefined
      : MEMO_SAMPLES[rowIndex % MEMO_SAMPLES.length],
    remark: rowIndex % 5 === 0 ? 'This is a text.' : '',
  };
}

export function enrichPaymentTransactionRecordForDetail(
  row: PaymentEngineRecordRow,
  menuItem: string,
): PaymentEngineRecordRow {
  const rowIndex = resolveEgDataListDemoRowIndex(row);

  return {
    ...row,
    transactionRecordDetail: buildTransactionRecordDetail(row, rowIndex, menuItem),
  };
}

export function resolvePaymentTransactionRecordDetail(
  row: PaymentEngineRecordRow,
  menuItem: string,
): PaymentEngineTransactionRecordDetail {
  return buildTransactionRecordDetail(row, resolveEgDataListDemoRowIndex(row), menuItem);
}
