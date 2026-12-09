import '@/dev/shell-debug/installShellDebugGuardEarly';
import { createApp } from 'vue';
import { initEdsDesktopRuntime, rescanCornerSmoothing } from '@eds/desktop-components';
import { initLiquidGlass } from '@eds/desktop-tokens/liquid-glass';
import '@eds/desktop-tokens/fonts';
import '@eds/desktop-tokens';
import './styles/desktop-components-scope.css';

import { initAppTheme } from './composables/appThemePreference';
import { initAppLocale } from './composables/useAppLocale';
import AppRoot from './AppRoot.vue';
import { router } from './router';
import { installPageCopyGuard } from './utils/preventPageCopy';
import { installMinerFeeShellMeasureCommit } from './utils/installMinerFeeShellMeasureCommit';
import { initUserCreatedDataModules } from '@/scenes/shared/userCreatedData/hydrateUserCreatedDataModules';
import './styles/global.css';
import './styles/cregis-theme.css';
initUserCreatedDataModules();
initLiquidGlass();
initEdsDesktopRuntime();
installMinerFeeShellMeasureCommit();
initAppTheme();
initAppLocale();
installPageCopyGuard();

createApp(AppRoot).use(router).mount('#app');

router.afterEach(() => {
  requestAnimationFrame(() => {
    rescanCornerSmoothing();
  });
});
