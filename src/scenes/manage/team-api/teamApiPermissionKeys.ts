/** Team API 权限 · 列表 / 详情 `permissionsKey` 与 `ui()` catalog 对齐。 */
export const TEAM_API_PERMISSION_WALLET_KEY = 'Wallet' as const;

export const TEAM_API_PERMISSION_AML_QUERY_KEY = 'Team API permission aml query label' as const;

export const TEAM_API_PERMISSION_WALLET_AND_AML_KEY =
  'Team API permission wallet and aml query label' as const;

export type TeamApiPermissionCatalogKey =
  | typeof TEAM_API_PERMISSION_WALLET_KEY
  | typeof TEAM_API_PERMISSION_AML_QUERY_KEY
  | typeof TEAM_API_PERMISSION_WALLET_AND_AML_KEY;

export function resolveTeamApiPermissionsKey(input: {
  wallet: boolean;
  amlQuery: boolean;
}): TeamApiPermissionCatalogKey {
  if (input.wallet && input.amlQuery) {
    return TEAM_API_PERMISSION_WALLET_AND_AML_KEY;
  }
  if (input.amlQuery) {
    return TEAM_API_PERMISSION_AML_QUERY_KEY;
  }
  return TEAM_API_PERMISSION_WALLET_KEY;
}

export function teamApiPermissionsKeyToSelection(
  permissionsKey: string | undefined,
): { wallet: boolean; amlQuery: boolean } {
  if (permissionsKey === TEAM_API_PERMISSION_WALLET_AND_AML_KEY) {
    return { wallet: true, amlQuery: true };
  }
  if (permissionsKey === TEAM_API_PERMISSION_AML_QUERY_KEY) {
    return { wallet: false, amlQuery: true };
  }
  return { wallet: true, amlQuery: false };
}