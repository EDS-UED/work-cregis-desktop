import { buildWaasDataListFilterFields } from '@/scenes/waas-project/filter/waasDataListFilterFields';
import type { WalletAddressCurrencySelection } from '../walletAddressCurrencyPickerData';

/** 筛选字段与子地址管理同结构；`menuItem` 用 WaaS catalog 仅作字段模板，与 WaaS 列表会话无绑定。 */
export function buildWalletAddressDataListFilterFields(
  translate: (key: string) => string,
  rowCount?: number,
  currency?: WalletAddressCurrencySelection,
) {
  return buildWaasDataListFilterFields('Sub-Address', translate, rowCount, currency);
}