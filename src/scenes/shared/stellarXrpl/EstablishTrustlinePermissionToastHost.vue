<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { EgToast } from '@eds/desktop-components';
import { Teleport } from 'vue';
import { useAppI18n } from '@/composables/useAppI18n';
import { useEdsToastMotion } from '@/scenes/tasks/shared/useEdsToastMotion';
import { establishTrustlinePermissionToast } from './establishTrustlineGate';

const { ui } = useAppI18n();
const { text, keepMounted, motionActive, show } = useEdsToastMotion();

onMounted(() => {
  establishTrustlinePermissionToast.value = {
    show: (catalogKey: string) => {
      show(ui(catalogKey));
    },
  };
});

onBeforeUnmount(() => {
  if (establishTrustlinePermissionToast.value?.show) {
    establishTrustlinePermissionToast.value = null;
  }
});
</script>

<template>
  <Teleport to=".app-preview">
    <div
      v-if="keepMounted"
      :class="['establishTrustlinePermissionToastHost', motionActive && 'is-active']"
    >
      <div class="motion-flotation desktopTokens">
        <EgToast type="result" :text="text" />
      </div>
    </div>
  </Teleport>
</template>