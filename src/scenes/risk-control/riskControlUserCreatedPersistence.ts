import {
  USER_CREATED_BUCKET_RISK_AML_PATCHES,
  USER_CREATED_BUCKET_RISK_AUTO_RULE,
} from '@/utils/appUserCreatedDataBuckets';
import {
  deleteUserCreatedBucket,
  readUserCreatedBucket,
  writeUserCreatedBucket,
} from '@/utils/appUserCreatedDataPersistence';
import { defineUserCreatedDataModule } from '@/utils/userCreatedDataModuleRegistry';
import {
  clearRiskControlAmlQueryPatches,
  exportRiskControlAmlQueryPatches,
  importRiskControlAmlQueryPatches,
} from './riskControlAmlQueryRecordStore';
import {
  clearRiskControlAutoRuleSession,
  exportRiskControlAutoRuleSession,
  importRiskControlAutoRuleSession,
  type RiskControlAutoRulePersistedState,
} from './auto-rule/riskControlAutoRuleStore';

defineUserCreatedDataModule({
  id: 'risk-control.auto-rule',
  buckets: [USER_CREATED_BUCKET_RISK_AUTO_RULE],
  hydrate() {
    importRiskControlAutoRuleSession(
      readUserCreatedBucket<RiskControlAutoRulePersistedState>(USER_CREATED_BUCKET_RISK_AUTO_RULE),
    );
  },
  sync() {
    const autoRule = exportRiskControlAutoRuleSession();
    if (!autoRule) {
      deleteUserCreatedBucket(USER_CREATED_BUCKET_RISK_AUTO_RULE);
      return;
    }
    writeUserCreatedBucket(USER_CREATED_BUCKET_RISK_AUTO_RULE, autoRule);
  },
  clearInMemory: clearRiskControlAutoRuleSession,
});

defineUserCreatedDataModule({
  id: 'risk-control.aml-query-patches',
  buckets: [USER_CREATED_BUCKET_RISK_AML_PATCHES],
  hydrate() {
    importRiskControlAmlQueryPatches(
      readUserCreatedBucket<ReturnType<typeof exportRiskControlAmlQueryPatches>>(
        USER_CREATED_BUCKET_RISK_AML_PATCHES,
      ),
    );
  },
  sync() {
    const patches = exportRiskControlAmlQueryPatches();
    if (!Object.keys(patches).length) {
      deleteUserCreatedBucket(USER_CREATED_BUCKET_RISK_AML_PATCHES);
      return;
    }
    writeUserCreatedBucket(USER_CREATED_BUCKET_RISK_AML_PATCHES, patches);
  },
  clearInMemory: clearRiskControlAmlQueryPatches,
});