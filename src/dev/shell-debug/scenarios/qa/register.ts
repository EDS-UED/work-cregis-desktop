import { registerManageOverviewQaPack } from './manageOverview/pack';
import { registerRiskControlAutoRulesQaPack } from './riskControlAutoRules/pack';
import { registerRiskControlQueryRecordsQaPack } from './riskControlQueryRecords/pack';
import { registerWebhookConfigQaPack } from './webhookConfig/pack';
import { registerWebhookPushRecordsQaPack } from './webhookPushRecords/pack';
import { registerTasksQaPacks } from './tasks/pack';
import { registerWalletSendQaPack } from './walletSend/pack';

/** 查询记录 / 自动规则 / 总览 / Webhook / 协作 / 钱包发送 · QA 场景统一注册。 */
export function registerModuleQaScenarioPacks() {
  registerRiskControlQueryRecordsQaPack();
  registerRiskControlAutoRulesQaPack();
  registerManageOverviewQaPack();
  registerWebhookConfigQaPack();
  registerWebhookPushRecordsQaPack();
  registerTasksQaPacks();
  registerWalletSendQaPack();
}

registerModuleQaScenarioPacks();

if (import.meta.hot) {
  import.meta.hot.accept(
    [
      './manageOverview/pack',
      './riskControlAutoRules/pack',
      './riskControlQueryRecords/pack',
      './webhookConfig/pack',
      './webhookPushRecords/pack',
      './tasks/pack',
      './walletSend/pack',
    ],
    () => {
      registerModuleQaScenarioPacks();
    },
  );
}
