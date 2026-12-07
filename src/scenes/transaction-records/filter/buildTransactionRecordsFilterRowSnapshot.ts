import type { EgFilterRowSnapshot } from '../../shared/applyEgFilterConditions';
import { resolveDataListFilterOptionId } from '../../shared/dataListFilterOptionUtils';
import {
  TRANSACTION_RECORD_DETAIL_ESTABLISH_TRUSTLINE,
  TRANSACTION_RECORD_DETAIL_ON_CHAIN_OPERATION,
} from '../transactionRecordDetailTypes';
import type { TransactionRecordRow } from '../transactionRecordTypes';

/** 建立资产信任属链上操作子类：筛「链上操作」时须包含 XLM 等演示行。 */
function resolveTransactionRecordsFilterTransactionType(
  row: TransactionRecordRow,
): string | undefined {
  const type = row.transactionType.trim();
  if (!type) return undefined;
  const primaryId = resolveDataListFilterOptionId('tx-records-tx-type', type);
  if (type !== TRANSACTION_RECORD_DETAIL_ESTABLISH_TRUSTLINE) {
    return primaryId;
  }
  const onChainId = resolveDataListFilterOptionId(
    'tx-records-tx-type',
    TRANSACTION_RECORD_DETAIL_ON_CHAIN_OPERATION,
  );
  return `${primaryId},${onChainId}`;
}

function joinSearchParts(values: Array<string | undefined>): string {
  return values
    .map((value) => String(value ?? '').trim())
    .filter(Boolean)
    .join(' ');
}

export function buildTransactionRecordsFilterRowSnapshot(
  row: TransactionRecordRow,
): EgFilterRowSnapshot {
  return {
    wallet: row.walletName,
    currency: row.symbol,
    currencySymbol: row.symbol,
    currencyNetwork: row.networkLabel.trim(),
    transactionTime: row.transactionTime,
    incomeExpenseType: row.directionLabel.trim()
      ? resolveDataListFilterOptionId('tx-records-income-expense', row.directionLabel)
      : undefined,
    transactionType: resolveTransactionRecordsFilterTransactionType(row),
    txHash: row.txHash,
    paymentAddress: joinSearchParts([row.fromAddress, row.fromAlias]),
    receivingAddress: joinSearchParts([row.toAddress, row.toAlias]),
  };
}
