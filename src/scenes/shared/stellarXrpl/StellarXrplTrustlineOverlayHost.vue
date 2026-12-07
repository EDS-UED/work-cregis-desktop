<script setup lang="ts">
import { computed } from 'vue';
import TradePasswordVerifyPopup from '@/scenes/tasks/shared/TradePasswordVerifyPopup.vue';
import { useStellarXrplOverlayFlow } from './useStellarXrplOverlayFlow';

const flow = useStellarXrplOverlayFlow();

const verifyOpen = computed({
  get: () => flow.trustlineVerifyOpen.value,
  set: (value: boolean) => {
    flow.trustlineVerifyOpen.value = value;
  },
});
</script>

<template>
  <TradePasswordVerifyPopup
    v-model:open="verifyOpen"
    :submit="(code) => flow.submitTrustlineTradePassword(code)"
    @closed="flow.onTrustlineVerifyClosed"
  />
</template>