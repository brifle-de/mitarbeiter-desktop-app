<template>
  <!-- above the toast stack (App.vue): close every toast at once, or copy the warnings and errors of this session -->
  <div
    v-if="visible"
    class="fixed right-5 top-[52px] z-[1200] flex w-[25rem] items-center justify-end gap-1 rounded-[10px] border border-line bg-flaeche px-2 py-1 shadow-md"
    role="toolbar"
    :aria-label="t('ui.shell.toasts.copyLog')"
  >
    <Button v-if="log.length > 0" text size="small" severity="secondary" :label="t('ui.shell.toasts.copyLog')" @click="copyLog">
      <template #icon><Copy :size="14" /></template>
    </Button>
    <Button text size="small" severity="secondary" :label="t('ui.shell.toasts.closeAll', { count: openCount })" @click="closeAll">
      <template #icon><X :size="14" /></template>
    </Button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from 'openvue/button';
import { Copy, X } from 'lucide-vue-next';
import { formatNotifyLog, useNotify, useToastStack } from 'src/composables/useNotify';

const { t } = useI18n();
const notify = useNotify();
const { openCount, log, closeAll } = useToastStack();

/** two or more toasts, or one while there is something to copy */
const visible = computed(() => openCount.value >= 2 || (openCount.value >= 1 && log.value.length > 0));
defineExpose({ visible });

async function copyLog() {
  try {
    const version = await window.electronApi.getAppVersion().catch(() => '');
    const header = t('ui.shell.toasts.logHeader', { version, date: new Date().toLocaleString('de-DE') });
    await navigator.clipboard.writeText(formatNotifyLog(log.value, header));
    notify.success(t('ui.shell.toasts.copied'), { life: 2000 });
  } catch {
    notify.error(t('ui.shell.toasts.copyFailed'), { life: 3000 });
  }
}
</script>
