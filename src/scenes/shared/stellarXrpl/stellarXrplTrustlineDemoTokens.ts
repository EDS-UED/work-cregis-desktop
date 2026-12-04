import type { StellarXrplTrustlineTokenOption } from './stellarXrplTypes';

/** 建立资产信任 · 待选代币（已添加、未建信任）演示数据。 */
export function buildStellarXrplPendingTrustlineTokens(
  ledger: 'stellar' | 'xrpl',
): StellarXrplTrustlineTokenOption[] {
  const base: StellarXrplTrustlineTokenOption[] = [
    { symbol: 'USDT', cryptoName: 'eds-usdt-tether usd', trustline: 'missing' },
    { symbol: 'USDC', cryptoName: 'eds-usdc', trustline: 'missing' },
  ];
  if (ledger === 'stellar') {
    return base;
  }
  return base;
}