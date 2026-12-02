<template>
  <!-- MA/Titelleiste: own title bar (titleBarStyle hidden). Windows/Linux draw the
       window buttons on the right (titleBarOverlay), macOS the traffic lights on the left. -->
  <header
    class="app-drag flex h-11 shrink-0 items-center gap-3 bg-brand-strong pl-3 text-on-brand-strong"
    :class="isMac ? 'pl-[76px]' : 'pr-[140px]'"
  >
    <img :src="mark" alt="" class="h-6 w-auto" />
    <span class="ma-text-strong">{{ t('ui.shell.appName') }}</span>
    <div class="app-no-drag ml-2 flex items-center gap-1">
      <button class="rounded-md p-1 hover:bg-white/10" :aria-label="t('ui.shell.back')" @click="router.back()">
        <ChevronLeft :size="18" />
      </button>
      <button class="rounded-md p-1 hover:bg-white/10" :aria-label="t('ui.shell.forward')" @click="router.forward()">
        <ChevronRight :size="18" />
      </button>
    </div>
    <div class="flex-1" />
    <CommandSearch v-if="showSearch" class="app-no-drag" />
    <div class="flex-1" />
    <!-- account switcher: pick another account right here, the list page is only for managing them -->
    <button
      v-if="account"
      class="app-no-drag flex items-center gap-2 rounded-full bg-white/10 px-2.5 py-1 hover:bg-white/15 disabled:cursor-wait"
      :title="t('ui.shell.account.switch')"
      aria-haspopup="menu"
      :aria-expanded="menuOpen"
      :disabled="!!switching"
      @click="toggleMenu"
    >
      <span class="h-2 w-2 rounded-full" :class="envDot(account.apiEnv)" />
      <span class="ma-small">{{ switchingName ? t('ui.shell.account.connecting') + ' ' + switchingName : `${account.name} · ${t(`ui.shell.account.environment.${account.apiEnv}`)}` }}</span>
      <Loader2 v-if="switching" :size="14" class="animate-spin" />
      <ChevronDown v-else :size="14" />
    </button>
    <Menu ref="menu" :model="menuItems" popup class="app-no-drag min-w-[300px]" @show="menuOpen = true" @hide="menuOpen = false">
      <template #item="{ item, props: itemProps }">
        <a v-bind="itemProps.action" class="flex items-center gap-3 px-3 py-2">
          <template v-if="item.account">
            <span class="h-2 w-2 shrink-0 rounded-full" :class="envDot(item.account.apiEnv)" />
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="truncate" :class="{ 'ma-text-strong': item.account.id === account?.id }">{{ item.account.name }}</span>
              <span class="ma-small text-ink-muted">{{ t(`ui.shell.account.environment.${item.account.apiEnv}`) }}</span>
            </span>
            <Check v-if="item.account.id === account?.id" :size="16" class="shrink-0 text-icon-brand" />
          </template>
          <template v-else>
            <Settings2 :size="16" class="shrink-0 text-ink-muted" />
            <span>{{ item.label }}</span>
          </template>
        </a>
      </template>
    </Menu>
  </header>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Loader2, Settings2 } from 'lucide-vue-next';
import Menu from 'openvue/menu';
import type { MenuItem } from 'openvue/menuitem';
import type { AccountData } from 'app/src-electron/models/EncryptedStore';
import { useAccountSwitch } from 'src/composables/useAccountSwitch';
import mark from 'src/assets/brand/bildmarke-negativ.svg';
import CommandSearch from './CommandSearch.vue';
import { useEncryptedStore } from 'src/stores/encrypted-store';
import { useSessionStore } from 'src/stores/session-store';

withDefaults(defineProps<{ showSearch?: boolean }>(), { showSearch: true });

const { t } = useI18n();
const router = useRouter();
const encryptedStore = useEncryptedStore();
const sessionStore = useSessionStore();
const isMac = ref(document.body.classList.contains('darwin') || navigator.userAgent.includes('Mac'));

const account = computed(() =>
  encryptedStore.accounts.find((a) => a.id === sessionStore.selectedAccountId) ?? null,
);

const { switching, switchTo } = useAccountSwitch();
const switchingName = computed(() => (switching.value ? encryptedStore.getAccount(switching.value)?.name ?? '' : ''));
const menu = ref<InstanceType<typeof Menu> | null>(null);
const menuOpen = ref(false);
const menuItems = computed<MenuItem[]>(() => [
  ...encryptedStore.accounts.map((a: AccountData) => ({
    account: a,
    label: a.name,
    command: () => { if (a.id !== account.value?.id) void switchTo(a.id); },
  })),
  { separator: true },
  { label: t('ui.shell.account.manage'), command: () => void router.push('/accounts') },
]);

function toggleMenu(event: Event) {
  menu.value?.toggle(event);
}

function envDot(env: string) {
  return env === 'production' ? 'bg-highlight' : 'bg-warn-soft';
}
</script>
