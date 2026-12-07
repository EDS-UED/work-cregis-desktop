import {
  removeShellDebugScenariosByIds,
  replaceShellDebugScenariosForPage,
  type ShellDebugScenario,
} from '../../../registry';
import { WALLET_SEND_PAGE_KEY } from '../pageKeys';
import {
  applyWalletSendBtcAddressStepQa,
  applyWalletSendXlmStellarSenderInactiveQa,
  applyWalletSendUsdtStellarAddressBookQa,
  applyWalletSendUsdtStellarRecipientInactiveTagQa,
  applyWalletSendUsdtStellarRecipientTrustlineTagQa,
  applyWalletSendUsdtStellarSenderTrustlineQa,
} from './actions';

/**
 * 已删场景 id：仅改 `WALLET_SEND_QA_SCENARIOS` 且 dev 热更新未重跑注册时，内存 registry 会残留旧项。
 * 须在 `replaceShellDebugScenariosForPage` 前显式剔除（对齐 `tasks/pack.ts` · HMR 残留）。
 */
export const DEPRECATED_WALLET_SEND_QA_SCENARIO_IDS = [
  'wallet-send-baseline',
  'wallet-send-usdt-eth-demo',
  'wallet-send-usdt-eth-paste-pending',
  'wallet-send-xrp-sender-inactive',
  'wallet-send-usdt-xrp-address-book',
  'wallet-send-xlm-sender-inactive',
  'wallet-send-xlm-recipient-inactive-tag',
  'wallet-send-stellar-xrpl-sender-inactive',
] as const;

export const WALLET_SEND_QA_SCENARIOS: ShellDebugScenario[] = [
  {
    id: 'wallet-send-btc-address-step',
    pageKey: WALLET_SEND_PAGE_KEY,
    label: 'BTC · Bitcoin（地址步）',
    description: 'SegWit 发送方 + 已确认接收方。',
    apply: () => {
      void applyWalletSendBtcAddressStepQa();
    },
  },
  {
    id: 'wallet-send-xlm-stellar-sender-inactive',
    pageKey: WALLET_SEND_PAGE_KEY,
    label: 'XLM · Stellar（发送方未激活）',
    description: '发送方未激活 · 金额步。',
    apply: () => {
      void applyWalletSendXlmStellarSenderInactiveQa();
    },
  },
  {
    id: 'wallet-send-usdt-stellar-recipient-inactive-tag',
    pageKey: WALLET_SEND_PAGE_KEY,
    label: 'USDT · Stellar（接收方未激活 Tag）',
    description: '接收方未激活 · 确认「知道了」。',
    apply: () => {
      void applyWalletSendUsdtStellarRecipientInactiveTagQa();
    },
  },
  {
    id: 'wallet-send-usdt-stellar-sender-trustline',
    pageKey: WALLET_SEND_PAGE_KEY,
    label: 'USDT · Stellar（发送方未建立信任）',
    description: '发送方缺信任线 · Skid 入口。',
    apply: () => {
      void applyWalletSendUsdtStellarSenderTrustlineQa();
    },
  },
  {
    id: 'wallet-send-usdt-stellar-recipient-trustline-tag',
    pageKey: WALLET_SEND_PAGE_KEY,
    label: 'USDT · Stellar（接收方未建立信任）',
    description: '接收方缺信任 · 确认「知道了」。',
    apply: () => {
      void applyWalletSendUsdtStellarRecipientTrustlineTagQa();
    },
  },
  {
    id: 'wallet-send-usdt-stellar-address-book',
    pageKey: WALLET_SEND_PAGE_KEY,
    label: 'USDT · Stellar（接收方快捷选项）',
    description: '地址簿快捷选接收方。',
    apply: () => {
      void applyWalletSendUsdtStellarAddressBookQa();
    },
  },
];

export function registerWalletSendQaPack() {
  removeShellDebugScenariosByIds([...DEPRECATED_WALLET_SEND_QA_SCENARIO_IDS]);
  replaceShellDebugScenariosForPage(WALLET_SEND_PAGE_KEY, WALLET_SEND_QA_SCENARIOS);
}

registerWalletSendQaPack();