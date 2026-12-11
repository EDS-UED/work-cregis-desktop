<script setup lang="ts">
import {
  EgBusinessTag,
  EgDataList,
  EgDataListColumn,
  EgDivider,
  EgIcon,
  EgListFieldHashLikeLine,
  EgListFieldOverflowText,
  type DataListItem,
  type TagCustomStyle,
} from '@eds/desktop-components';
import { computed, ref } from 'vue';
import { useAppI18n } from '@/composables/useAppI18n';
import DataListHeaderSortTrigger from '@/scenes/tasks/DataListHeaderSortTrigger.vue';
import type { TasksDataListSortOrder } from '@/scenes/tasks/tasksDataListSort';
import pageStyles from '@/scenes/tasks/TasksDataListPage.module.css';
import listStyles from '@/scenes/payment-engine/PaymentEngineDataListPage.module.css';
import batchStyles from '@/scenes/tasks/signing/batch/batchSigning.shared.module.css';
import emptyListStyles from './RiskControlAmlRecordDetailDataListEmpty.module.css';
import {
  AML_RISK_TRACE_DATA_LIST_COLUMN_HEIGHT,
  AML_RISK_TRACE_DATA_LIST_HEADER_HEIGHT,
  AML_RISK_TRACE_ENTITY_TAGS_MIN_WIDTH,
  AML_RISK_TRACE_EXPOSURE_TYPE_MIN_WIDTH,
  AML_RISK_TRACE_FUNDS_COMBO_MIN_WIDTH,
} from './riskControlAmlRiskTraceDataListLayout';
import type {
  AmlRiskTraceExposureIconTone,
  AmlRiskTraceTableRow,
} from './riskControlAmlRiskTraceTableRows';
import styles from './RiskControlAmlRecordDetailRiskTraceDataList.module.css';

const props = defineProps<{
  rows: readonly AmlRiskTraceTableRow[];
}>();

const { ui } = useAppI18n();

const contributionSortOrder = ref<TasksDataListSortOrder | ''>('');

function parseContributionSortValue(contribution: string): number {
  const trimmed = contribution.replace(/%/g, '').replace(/,/g, '').trim();
  if (!trimmed || trimmed === '--') return Number.NEGATIVE_INFINITY;
  const parsed = Number.parseFloat(trimmed);
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

const sortedRows = computed(() => {
  const rows = [...props.rows];
  if (!contributionSortOrder.value) return rows;
  const direction = contributionSortOrder.value === 'asc' ? 1 : -1;
  return rows.sort(
    (left, right) =>
      (parseContributionSortValue(left.contribution) -
        parseContributionSortValue(right.contribution)) *
      direction,
  );
});

const dataList = computed<DataListItem[]>(() =>
  sortedRows.value.map((row) => ({ ...row })),
);

function rowFromData(data: DataListItem) {
  return sortedRows.value.find((entry) => entry.id === data.id) ?? sortedRows.value[0]!;
}

function onContributionSort(order: TasksDataListSortOrder | null) {
  contributionSortOrder.value = order ?? '';
}

function resolveExposureTypeIconToneClass(
  tone: AmlRiskTraceExposureIconTone | undefined,
) {
  if (tone === 'success') return styles.exposureTypeIconToneSuccess;
  if (tone === 'disable') return styles.exposureTypeIconToneDisable;
  return undefined;
}
</script>

<template>
  <div
    :class="[
      batchStyles.batchDetailDataList,
      batchStyles.batchDetailDataListFill,
      emptyListStyles.listWrap,
      styles.host,
      dataList.length === 0 && emptyListStyles.listWrapEmpty,
    ]"
  >
    <EgDataList
      :data-list="dataList"
      :empty-text="ui('No data')"
      :header-height="AML_RISK_TRACE_DATA_LIST_HEADER_HEIGHT"
      :column-height="AML_RISK_TRACE_DATA_LIST_COLUMN_HEIGHT"
    >
      <EgDataListColumn
        prop="entityLabel"
        :label="ui('Entity')"
        :min-width="AML_RISK_TRACE_ENTITY_TAGS_MIN_WIDTH"
        align="left"
        :sortable="false"
      >
        <template #header>
          <div :class="pageStyles.comboHeader">
            <div :class="pageStyles.comboHeaderSegment">
              <div :class="pageStyles.comboHeaderSegmentTextWrap">
                <span :class="pageStyles.comboHeaderSegmentText">{{ ui('Entity') }}</span>
              </div>
            </div>
            <EgDivider type="navigator" direction="vertical" />
            <div :class="pageStyles.comboHeaderSegment">
              <div :class="pageStyles.comboHeaderSegmentTextWrap">
                <span :class="pageStyles.comboHeaderSegmentText">{{ ui('Label') }}</span>
              </div>
            </div>
          </div>
        </template>
        <template #default="{ data }">
          <div :class="listStyles.cellStack">
            <EgListFieldOverflowText
              :text="String(rowFromData(data).entityLabel)"
              variant="primary"
            />
            <EgBusinessTag
              family="custom"
              :custom-style="rowFromData(data).entityTagCustomStyle as TagCustomStyle"
              size="sm"
            >
              {{ rowFromData(data).entityTagLabel }}
            </EgBusinessTag>
          </div>
        </template>
      </EgDataListColumn>

      <EgDataListColumn
        prop="exposureTypeLabel"
        :label="ui('Exposure type')"
        :min-width="AML_RISK_TRACE_EXPOSURE_TYPE_MIN_WIDTH"
        align="left"
        :sortable="false"
      >
        <template #default="{ data }">
          <div
            class="desktopTokens list-field-general-structure"
            :class="styles.exposureTypeListField"
          >
            <span class="hash-like-combo" :class="styles.exposureHashLikeCombo">
              <div
                v-if="rowFromData(data).exposureTypeIconTone"
                :class="styles.exposureTypeRow"
              >
                <span
                  :class="[
                    styles.exposureTypeIcon,
                    resolveExposureTypeIconToneClass(rowFromData(data).exposureTypeIconTone),
                  ]"
                >
                  <EgIcon name="eds-warning-fill" size="sm" fit fill-tone="primary" />
                </span>
                <EgListFieldHashLikeLine
                  :text="rowFromData(data).exposureTypeLabel"
                  variant="primary"
                  tooltip-trigger="hover"
                  :copy-on-row-hover="false"
                  :class="styles.exposureTypeText"
                />
              </div>
              <EgListFieldHashLikeLine
                v-else
                :text="rowFromData(data).exposureTypeLabel"
                variant="primary"
                tooltip-trigger="hover"
                :copy-on-row-hover="false"
              />
            </span>
          </div>
        </template>
      </EgDataListColumn>

      <EgDataListColumn
        prop="amountUsd"
        :label="ui('Funds (USD)')"
        :min-width="AML_RISK_TRACE_FUNDS_COMBO_MIN_WIDTH"
        align="right"
        :sortable="false"
      >
        <template #header>
          <div :class="[pageStyles.comboHeader, pageStyles.comboHeaderAlignEnd]">
            <div :class="pageStyles.comboHeaderSegment">
              <div :class="pageStyles.comboHeaderSegmentTextWrap">
                <span :class="pageStyles.comboHeaderSegmentText">
                  {{ ui('Funds (USD)') }}
                </span>
              </div>
            </div>
            <EgDivider type="navigator" direction="vertical" />
            <div :class="pageStyles.comboHeaderSegment">
              <div :class="pageStyles.comboHeaderSegmentTextWrap">
                <span :class="pageStyles.comboHeaderSegmentText">
                  {{ ui('Contribution ratio') }}
                </span>
              </div>
              <DataListHeaderSortTrigger
                label="Contribution ratio"
                align="end"
                :active-order="contributionSortOrder"
                @sort-change="onContributionSort"
              />
            </div>
          </div>
        </template>
        <template #default="{ data }">
          <div
            class="desktopTokens list-field-general-structure"
            :class="styles.fundsListField"
          >
            <span class="hash-like-combo" :class="styles.fundsHashLikeCombo">
              <EgListFieldHashLikeLine
                :text="String(rowFromData(data).amountUsd)"
                variant="primary"
                tooltip-trigger="hover"
                :copy-on-row-hover="false"
              />
              <EgListFieldHashLikeLine
                :text="String(rowFromData(data).contribution)"
                variant="secondary"
                tooltip-trigger="hover"
                :copy-on-row-hover="false"
              />
            </span>
          </div>
        </template>
      </EgDataListColumn>
    </EgDataList>
  </div>
</template>
