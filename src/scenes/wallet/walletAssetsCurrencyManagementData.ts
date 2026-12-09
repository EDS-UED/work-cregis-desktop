import { AUTO_RULE_CURRENCY_PICKER_CATALOG } from '@/scenes/risk-control/auto-rule/riskControlAutoRuleCurrencyPickerCatalog';
import type { WalletAssetListRow } from './walletAssetsMockData';

export function buildWalletAssetsCurrencyManagementCommittedValueKeys(
  rows: readonly WalletAssetListRow[],
): string[] {
  return rows.flatMap((row) => {
    const option = AUTO_RULE_CURRENCY_PICKER_CATALOG.find(
      (entry) => entry.label.toUpperCase() === row.symbol.toUpperCase(),
    );
    if (!option) return [];
    return [option.id];
  });
}