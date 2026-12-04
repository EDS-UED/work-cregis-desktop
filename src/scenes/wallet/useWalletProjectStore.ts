import { computed, ref } from 'vue';
import { cregisWalletModuleMenuTitleFlotationItems } from '@eds/desktop-components';

const selectedFlotationIndex = ref(0);

export function useWalletProjectStore() {
  const titleFlotationItems = computed(() => cregisWalletModuleMenuTitleFlotationItems);
  const titleFlotationSelectedIndex = computed(() => selectedFlotationIndex.value);

  function selectWalletByFlotationIndex(index: number) {
    if (index < 0 || index >= cregisWalletModuleMenuTitleFlotationItems.length) return;
    selectedFlotationIndex.value = index;
  }

  return {
    titleFlotationItems,
    titleFlotationSelectedIndex,
    selectWalletByFlotationIndex,
  };
}