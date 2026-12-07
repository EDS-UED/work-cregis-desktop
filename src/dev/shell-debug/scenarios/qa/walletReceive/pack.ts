import {
  removeShellDebugScenariosByIds,
  replaceShellDebugScenariosForPage,
  type ShellDebugScenario,
} from '../../../registry';
import { WALLET_RECEIVE_PAGE_KEY } from '../pageKeys';
import {
  applyWalletReceiveUsdtStellarInactiveQa,
  applyWalletReceiveUsdtStellarTrustlineQa,
  applyWalletReceiveXlmStellarNativeInactiveQa,
} from './actions';

export const DEPRECATED_WALLET_RECEIVE_QA_SCENARIO_IDS = [
  'wallet-receive-stellar-network-step',
  'wallet-receive-usdt-ethereum',
] as const;

export const WALLET_RECEIVE_QA_SCENARIOS: ShellDebugScenario[] = [
  {
    id: 'wallet-receive-usdt-stellar-inactive',
    pageKey: WALLET_RECEIVE_PAGE_KEY,
    label: 'USDT · Stellar（未激活）',
    description: '地址步未激活 Tag + 复制按钮。',
    apply: () => {
      void applyWalletReceiveUsdtStellarInactiveQa();
    },
  },
  {
    id: 'wallet-receive-usdt-stellar-trustline',
    pageKey: WALLET_RECEIVE_PAGE_KEY,
    label: 'USDT · Stellar（未建立信任）',
    description: '缺信任线 · 说明链建立资产信任。',
    apply: () => {
      void applyWalletReceiveUsdtStellarTrustlineQa();
    },
  },
  {
    id: 'wallet-receive-xlm-stellar-native-inactive',
    pageKey: WALLET_RECEIVE_PAGE_KEY,
    label: 'XLM · Stellar（未激活）',
    description: '原生币入账未激活。',
    apply: () => {
      void applyWalletReceiveXlmStellarNativeInactiveQa();
    },
  },
];

export function registerWalletReceiveQaPack() {
  removeShellDebugScenariosByIds([...DEPRECATED_WALLET_RECEIVE_QA_SCENARIO_IDS]);
  replaceShellDebugScenariosForPage(WALLET_RECEIVE_PAGE_KEY, WALLET_RECEIVE_QA_SCENARIOS);
}

registerWalletReceiveQaPack();