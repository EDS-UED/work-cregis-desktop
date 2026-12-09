<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, provide, ref, watch } from 'vue';
import { APP_SHELL_CURRENT_USER } from '@/app/appShellCurrentUser';
import {
  appShellMenuNavigationKey,
  appShellMenuNavigationRegistry,
  pendingTasksModuleMenuItemOverride,
  type AppShellMenuNavigation,
} from '@/app/appShellMenuNavigation';
import {
  EgCregisModuleMenu,
  EgCregisNavBar,
  EgLayout,
  getCregisModuleMenuGroups,
  type ModuleMenuPresetGroup,
} from '@eds/desktop-components';
import { useAppI18n } from '@/composables/useAppI18n';
import PreferencePage from '@/scenes/account-settings/PreferencePage.vue';
import {
  DEFAULT_CREGIS_MODULE_MENU_BUSINESS_TITLE,
  navLabelShouldHideModuleMenu,
  resolveNavBarClickState,
  type CregisModuleMenuBusinessTitle,
} from '@/presets/module-menu/businessModuleTitles';
import { handleModuleMenuBranchParentSelect } from '@/presets/module-menu/moduleMenuBranchToggleNavigation';
import { resolveFirstSubitemForBranchLabel } from '@/presets/module-menu/resolveModuleMenuBranchDefaultItem';
import { syncModuleMenuItemFocus } from '@/presets/module-menu/syncModuleMenuItemFocus';
import { resolveEnglishUiText } from '@/i18n/translateUiText';
import PaymentEngineDataListPage from '@/scenes/payment-engine/PaymentEngineDataListPage.vue';
import {
  DEFAULT_PAYMENT_ENGINE_MENU_ITEM,
  PAYMENT_ENGINE_SETTINGS_MENU_ITEM,
} from '@/scenes/payment-engine/paymentEngineMenuData';
import { usePaymentEngineProjectStore } from '@/scenes/payment-engine/paymentEngineProjectStore';
import {
  isPaymentEngineModuleTitle,
  isReportModuleTitle,
  isWaasModuleTitle,
} from '@/scenes/project/projectModuleTitles';
import { registerWaasProjectShellApi } from '@/scenes/project/waasProjectShellApi';
import { useWaasProjectStore } from '@/scenes/project/waasProjectStore';
import TasksDataListPage from '@/scenes/tasks/TasksDataListPage.vue';
import { setMultiSignCollaborationModuleActive } from '@/scenes/tasks/signing/multiSignInvitation/multiSignInvitationStore';
import { useTasksModuleMenuGroups } from '@/scenes/tasks/useTasksModuleMenuGroups';
import TransactionRecordsDataListPage from '@/scenes/transaction-records/TransactionRecordsDataListPage.vue';
import {
  DEFAULT_TASKS_DATA_LIST_MENU_ITEM,
  isTasksDataListMenuItem,
  resolveTasksModuleMenuDisplayLabel,
  type TasksDataListMenuItemLabel,
} from '@/scenes/tasks/tasksDataListPageData';
import WaasProjectShell from '@/scenes/waas-project/WaasProjectShell.vue';
import {
  isWaasMenuItemValidForProject,
  isWaasOrderModeProject,
  resolveDefaultWaasMenuItem,
} from '@/scenes/waas-project/waasMenuData';
import { useWaasModuleMenuGroups } from '@/scenes/waas-project/useWaasModuleMenuGroups';
import PaymentEngineProjectSettingsPage from '@/scenes/payment-engine/PaymentEngineProjectSettingsPage.vue';
import RiskControlAmlQueryPage from '@/scenes/risk-control/RiskControlAmlQueryPage.vue';
import RiskControlDataListPage from '@/scenes/risk-control/RiskControlDataListPage.vue';
import {
  DEFAULT_RISK_CONTROL_MENU_ITEM,
  isRiskControlAmlQueryMenuItem,
  isRiskControlDataListMenuItem,
  isRiskControlModuleMenuItem,
} from '@/scenes/risk-control/riskControlMenuData';
import { useRiskControlModuleMenuGroups } from '@/scenes/risk-control/useRiskControlModuleMenuGroups';
import ManageModuleShell from '@/scenes/manage/ManageModuleShell.vue';
import WalletModuleShell from '@/scenes/wallet/WalletModuleShell.vue';
import { DEFAULT_WALLET_MENU_ITEM, isWalletModuleTitle } from '@/scenes/wallet/walletMenuData';
import { useWalletProjectStore } from '@/scenes/wallet/useWalletProjectStore';
import { useWalletModuleMenuGroups } from '@/scenes/wallet/useWalletModuleMenuGroups';
import {
  DEFAULT_MANAGE_MENU_ITEM,
  MANAGE_OVERVIEW_MENU_ITEM,
  isManageModuleMenuItem,
} from '@/scenes/manage/manageMenuData';
import { MANAGE_TEAM_ACCOUNT_BALANCE_MENU_ITEM } from '@/scenes/manage/manageModuleMenuGroupsPatch';
import { useManageModuleMenuGroups } from '@/scenes/manage/useManageModuleMenuGroups';

const { messages, ui, locale } = useAppI18n();
const {
  hasProjects: waasHasProjects,
  selectedProject: waasSelectedProject,
  shellView: waasShellView,
  titleFlotationItems: waasTitleFlotationItems,
  titleFlotationSelectedIndex: waasTitleFlotationSelectedIndex,
  openCreateProject: openWaasCreateProject,
  syncShellViewFromProjects: syncWaasShellViewFromProjects,
  resetWaasProjectsForDemo,
  clearWaasProjectsForQa,
  selectProject: selectWaasProjectById,
  selectProjectByFlotationIndex: selectWaasProjectByFlotationIndex,
} = useWaasProjectStore();

function translateModuleMenu(text: string) {
  return ui(resolveTasksModuleMenuDisplayLabel(text, locale.value));
}

const activeModuleTitle = ref<CregisModuleMenuBusinessTitle>(
  DEFAULT_CREGIS_MODULE_MENU_BUSINESS_TITLE,
);

const activeNavLabel = ref('Wallet');

const activeModuleMenuItem = ref<string | null>(null);

/** tier-2 分支展开前所在菜单 catalog（英文）；收起时恢复。 */
const moduleMenuBranchRestoreBeforeExpand = ref<Record<string, string>>({});

const isWaasModule = computed(() => isWaasModuleTitle(activeModuleTitle.value));
const isPaymentEngineModule = computed(() => isPaymentEngineModuleTitle(activeModuleTitle.value));
const isRiskControlModule = computed(() => activeModuleTitle.value === 'Risk Control');
const isManageModule = computed(() => activeModuleTitle.value === 'Manage');
const isWalletModule = computed(() => isWalletModuleTitle(activeModuleTitle.value));
const showReportPage = computed(() => isReportModuleTitle(activeModuleTitle.value));

const showModuleMenu = computed(() => {
  if (navLabelShouldHideModuleMenu(activeNavLabel.value)) return false;
  if (isPaymentEngineModule.value) return true;
  if (isWaasModule.value) {
    return waasHasProjects.value && waasShellView.value === 'content';
  }
  return true;
});

const showTasksDataList = computed(
  () =>
    activeModuleTitle.value === 'Tasks' &&
    activeModuleMenuItem.value !== null &&
    isTasksDataListMenuItem(activeModuleMenuItem.value),
);

const showPreferencePage = computed(
  () => activeModuleTitle.value === 'Account Settings' && activeModuleMenuItem.value === 'Preference',
);

const showPaymentEngineSettings = computed(
  () =>
    isPaymentEngineModule.value &&
    activeModuleMenuItem.value === PAYMENT_ENGINE_SETTINGS_MENU_ITEM,
);

const showPaymentEngineContent = computed(
  () =>
    isPaymentEngineModule.value &&
    activeModuleMenuItem.value !== null &&
    activeModuleMenuItem.value !== PAYMENT_ENGINE_SETTINGS_MENU_ITEM,
);

const showRiskControlAmlQueryPage = computed(
  () =>
    isRiskControlModule.value &&
    activeModuleMenuItem.value !== null &&
    isRiskControlAmlQueryMenuItem(activeModuleMenuItem.value),
);

const showRiskControlDataList = computed(
  () =>
    isRiskControlModule.value &&
    activeModuleMenuItem.value !== null &&
    isRiskControlDataListMenuItem(activeModuleMenuItem.value),
);

const tasksModuleMenuGroups = useTasksModuleMenuGroups();
const waasModuleMenuGroups = useWaasModuleMenuGroups();
const manageModuleMenuGroups = useManageModuleMenuGroups();
const riskControlModuleMenuGroups = useRiskControlModuleMenuGroups();
const {
  titleFlotationItems: paymentEngineTitleFlotationItems,
  titleFlotationSelectedIndex: paymentEngineTitleFlotationSelectedIndex,
  selectProjectByFlotationIndex,
} = usePaymentEngineProjectStore();
const {
  titleFlotationItems: walletTitleFlotationItems,
  titleFlotationSelectedIndex: walletTitleFlotationSelectedIndex,
  selectWalletByFlotationIndex,
} = useWalletProjectStore();
const walletModuleMenuGroups = useWalletModuleMenuGroups();

const moduleMenuGroups = computed(() => resolveShellModuleMenuGroups());

function resolveShellModuleMenuGroups(): ModuleMenuPresetGroup[] | undefined {
  const title = activeModuleTitle.value;
  if (title === 'Tasks') return tasksModuleMenuGroups.value;
  if (isWaasModuleTitle(title)) return waasModuleMenuGroups.value;
  if (title === 'Manage') return manageModuleMenuGroups.value;
  if (title === 'Risk Control') return riskControlModuleMenuGroups.value;
  if (isPaymentEngineModuleTitle(title)) {
    return getCregisModuleMenuGroups('Payment Engine');
  }
  if (isWalletModuleTitle(title)) {
    return walletModuleMenuGroups.value;
  }
  return undefined;
}

const moduleMenuRemountKey = computed(() => {
  if (isWaasModule.value) {
    const mode = waasSelectedProject.value?.depositMode ?? 'sub-address';
    return `waas:${mode}`;
  }
  if (isPaymentEngineModule.value) {
    return 'payment-engine';
  }
  if (isManageModule.value) {
    return 'manage';
  }
  if (isWalletModule.value) {
    return 'wallet';
  }
  return activeModuleTitle.value;
});

watch(
  isWaasModule,
  (active) => {
    if (!active) {
      registerWaasProjectShellApi(null);
      return;
    }
    registerWaasProjectShellApi({
      setProjectsEmpty: (empty) => {
        if (empty) {
          clearWaasProjectsForQa();
          return;
        }
        resetWaasProjectsForDemo();
      },
      activateWaasModule: () => {
        activeNavLabel.value = 'WaaS';
        activeModuleTitle.value = 'WaaS';
      },
      selectProjectById: selectWaasProjectById,
    });
  },
  { immediate: true },
);

watch(activeModuleTitle, () => {
  moduleMenuBranchRestoreBeforeExpand.value = {};
});

watch(activeModuleTitle, (title) => {
  if (title === 'Tasks') {
    const pendingMenu = pendingTasksModuleMenuItemOverride.value;
    if (pendingMenu && isTasksDataListMenuItem(pendingMenu)) {
      pendingTasksModuleMenuItemOverride.value = null;
      activeModuleMenuItem.value = pendingMenu as TasksDataListMenuItemLabel;
      return;
    }
    activeModuleMenuItem.value = DEFAULT_TASKS_DATA_LIST_MENU_ITEM;
    return;
  }
  if (title === 'Account Settings') {
    activeModuleMenuItem.value = 'Preference';
    return;
  }
  if (title === 'WaaS') {
    activeModuleMenuItem.value = resolveDefaultWaasMenuItem(waasSelectedProject.value);
    syncWaasShellViewFromProjects();
    return;
  }
  if (title === 'Payment Engine') {
    activeModuleMenuItem.value = DEFAULT_PAYMENT_ENGINE_MENU_ITEM;
    return;
  }
  if (title === 'Risk Control') {
    activeModuleMenuItem.value = DEFAULT_RISK_CONTROL_MENU_ITEM;
    return;
  }
  if (title === 'Manage') {
    activeModuleMenuItem.value = DEFAULT_MANAGE_MENU_ITEM;
    return;
  }
  if (isWalletModuleTitle(title)) {
    activeModuleMenuItem.value = DEFAULT_WALLET_MENU_ITEM;
    return;
  }
  if (title === 'Report') {
    activeModuleMenuItem.value = null;
    return;
  }
  activeModuleMenuItem.value = null;
}, { immediate: true });

watch(
  activeModuleTitle,
  (title) => {
    setMultiSignCollaborationModuleActive(title === 'Tasks');
  },
  { immediate: true },
);

watch(waasSelectedProject, (project, previousProject) => {
  if (!isWaasModule.value || !project) return;

  const previousMode = previousProject?.depositMode ?? 'sub-address';
  const nextMode = project.depositMode;
  const currentItem = activeModuleMenuItem.value;

  if (
    previousMode !== nextMode
    || !isWaasMenuItemValidForProject(currentItem, project)
  ) {
    activeModuleMenuItem.value = resolveDefaultWaasMenuItem(project);
  }
});

function onNavClick(event: MouseEvent) {
  const button = (event.target as HTMLElement | null)?.closest('button');
  if (!button?.closest('.eds-nav-bar')) return;

  const label = button.getAttribute('aria-label') ?? '';
  const navState = resolveNavBarClickState(label, ui);
  if (navState) {
    activeNavLabel.value = navState.navLabel;
    if (navState.moduleTitle) {
      activeModuleTitle.value = navState.moduleTitle;
    }
    return;
  }

  const englishLabel = resolveEnglishUiText(locale.value, label);
  if (englishLabel.trim()) activeNavLabel.value = englishLabel;
}

/**
 * EgNavBar 模块聚焦在组件内维护；业务 programmatic 切模块时须同步点击对应 Nav 按钮，
 * 否则会出现侧栏已是钱包、顶栏仍高亮 WaaS 的错位（WaaS 子地址 → 钱包发送等）。
 */
function syncNavBarModuleFocus(moduleTitle: CregisModuleMenuBusinessTitle) {
  if (typeof document === 'undefined') return;

  const nav = document.querySelector('.app-preview .eds-nav-bar');
  if (!nav) return;

  for (const button of nav.querySelectorAll<HTMLButtonElement>('button[aria-label]')) {
    const ariaLabel = button.getAttribute('aria-label') ?? '';
    const navState = resolveNavBarClickState(ariaLabel, ui);
    if (navState?.moduleTitle === moduleTitle) {
      button.click();
      return;
    }
  }
}

function selectAppShellModule(moduleTitle: CregisModuleMenuBusinessTitle) {
  activeNavLabel.value = moduleTitle;
  activeModuleTitle.value = moduleTitle;
  void nextTick(() => {
    syncNavBarModuleFocus(moduleTitle);
  });
}

function selectModuleMenuItem(catalogLabel: string) {
  onModuleMenuItemSelect(catalogLabel);
  syncModuleMenuItemFocus(translateModuleMenu(catalogLabel));
}

const appShellMenuNavigation: AppShellMenuNavigation = {
  selectModule: selectAppShellModule,
  selectModuleMenuItem,
};
provide(appShellMenuNavigationKey, appShellMenuNavigation);
appShellMenuNavigationRegistry.value = appShellMenuNavigation;

onBeforeUnmount(() => {
  if (appShellMenuNavigationRegistry.value === appShellMenuNavigation) {
    appShellMenuNavigationRegistry.value = null;
  }
});

function applyModuleMenuCatalogSelection(label: string) {
  if (activeModuleTitle.value === 'Tasks') {
    if (isTasksDataListMenuItem(label)) {
      activeModuleMenuItem.value = label as TasksDataListMenuItemLabel;
    }
    return;
  }

  if (activeModuleTitle.value === 'Account Settings') {
    activeModuleMenuItem.value = label;
    return;
  }

  if (isWaasModuleTitle(activeModuleTitle.value)) {
    activeModuleMenuItem.value = label;
    return;
  }

  if (isPaymentEngineModuleTitle(activeModuleTitle.value)) {
    activeModuleMenuItem.value = label;
    return;
  }

  if (activeModuleTitle.value === 'Risk Control') {
    if (isRiskControlModuleMenuItem(label)) {
      activeModuleMenuItem.value = label;
    }
    return;
  }

  if (activeModuleTitle.value === 'Manage') {
    if (label === MANAGE_TEAM_ACCOUNT_BALANCE_MENU_ITEM) {
      activeModuleMenuItem.value = MANAGE_OVERVIEW_MENU_ITEM;
      return;
    }
    if (isManageModuleMenuItem(label)) {
      activeModuleMenuItem.value = label;
    }
    return;
  }

  if (isWalletModuleTitle(activeModuleTitle.value)) {
    activeModuleMenuItem.value = label;
  }
}

function onModuleMenuItemSelect(label: string) {
  const groups = resolveShellModuleMenuGroups();
  if (resolveFirstSubitemForBranchLabel(groups, label)) {
    handleModuleMenuBranchParentSelect({
      branchCatalogLabel: label,
      groups,
      activeCatalog: activeModuleMenuItem,
      restoreBeforeExpandByBranch: moduleMenuBranchRestoreBeforeExpand,
      translate: translateModuleMenu,
      applyCatalogSelection: applyModuleMenuCatalogSelection,
    });
    return;
  }

  applyModuleMenuCatalogSelection(label);
}

function onModuleMenuTitleAdd() {
  if (isWaasModuleTitle(activeModuleTitle.value)) {
    openWaasCreateProject();
  }
}

function onModuleMenuTitleFlotationItemSelect(_label: string, index: number) {
  if (isPaymentEngineModuleTitle(activeModuleTitle.value)) {
    selectProjectByFlotationIndex(index);
    return;
  }
  if (isWaasModuleTitle(activeModuleTitle.value)) {
    selectWaasProjectByFlotationIndex(index);
  }
  if (isWalletModuleTitle(activeModuleTitle.value)) {
    selectWalletByFlotationIndex(index);
  }
}
</script>

<template>
  <EgLayout type="free">
    <template #nav>
      <div class="app-shell-nav" @click.capture="onNavClick">
        <EgCregisNavBar
          :translate="ui"
          :avatar-initials="APP_SHELL_CURRENT_USER.avatarInitials"
        />
      </div>
    </template>

    <template v-if="showModuleMenu" #moduleMenu>
      <EgCregisModuleMenu
        :key="moduleMenuRemountKey"
        :title="activeModuleTitle"
        :translate="translateModuleMenu"
        :groups="moduleMenuGroups"
        :title-flotation-items="
          isPaymentEngineModule
            ? paymentEngineTitleFlotationItems
            : isWaasModule
              ? waasTitleFlotationItems
              : isWalletModule
                ? walletTitleFlotationItems
                : undefined
        "
        :title-flotation-selected-index="
          isPaymentEngineModule
            ? paymentEngineTitleFlotationSelectedIndex
            : isWaasModule
              ? waasTitleFlotationSelectedIndex
              : isWalletModule
                ? walletTitleFlotationSelectedIndex
                : undefined
        "
        @item-select="onModuleMenuItemSelect"
        @title-add="onModuleMenuTitleAdd"
        @title-flotation-item-select="onModuleMenuTitleFlotationItemSelect"
      />
    </template>

    <TasksDataListPage
      v-if="showTasksDataList && activeModuleMenuItem"
      :key="activeModuleMenuItem"
      :toolbar-title="activeModuleMenuItem"
    />
    <PreferencePage v-else-if="showPreferencePage" />

    <WaasProjectShell
      v-else-if="isWaasModule"
      :menu-item="activeModuleMenuItem"
    />

    <template v-else-if="isPaymentEngineModule">
      <PaymentEngineProjectSettingsPage v-if="showPaymentEngineSettings" />
      <PaymentEngineDataListPage
        v-else-if="showPaymentEngineContent && activeModuleMenuItem"
        :key="`${paymentEngineTitleFlotationSelectedIndex}:${activeModuleMenuItem}`"
        :menu-item="activeModuleMenuItem"
      />
    </template>

    <TransactionRecordsDataListPage v-else-if="showReportPage" />

    <RiskControlAmlQueryPage v-else-if="showRiskControlAmlQueryPage" />

    <RiskControlDataListPage
      v-else-if="showRiskControlDataList && activeModuleMenuItem"
      :key="activeModuleMenuItem"
      :menu-item="activeModuleMenuItem"
    />

    <ManageModuleShell
      v-else-if="isManageModule"
      :key="activeModuleMenuItem ?? 'manage-default'"
      :menu-item="activeModuleMenuItem"
    />

    <WalletModuleShell
      v-else-if="isWalletModule"
      :key="activeModuleMenuItem ?? 'wallet-default'"
      :menu-item="activeModuleMenuItem"
    />

    <div v-else class="app-shell-main">
      <p class="app-shell-main__hint">{{ messages.appShellMainHint }}</p>
    </div>
  </EgLayout>
</template>

<style scoped>
.app-shell-nav {
  display: contents;
}

.app-shell-main {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
  min-height: 0;
  max-height: 100%;
  overflow: hidden;
}

.app-shell-main__hint {
  margin: 0;
  color: var(--text-base-secondary);
  font-size: var(--eds-body-medium-size);
  font-weight: var(--eds-body-medium-weight);
  line-height: var(--eds-body-medium-line-height);
}
</style>
