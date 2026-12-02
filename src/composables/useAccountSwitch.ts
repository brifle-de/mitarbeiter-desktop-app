import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { loginAccount } from 'src/services/accountLogin';
import { useEncryptedStore } from 'src/stores/encrypted-store';
import { useSessionStore } from 'src/stores/session-store';
import { useNotify } from './useNotify';

/** the account being connected right now (shared by the account page and the title bar) */
const switching = ref<string | null>(null);

/**
 * Switch to an account: log in first, and only then make it the selected one. When the
 * login fails, the previous account stays selected and a toast says why.
 */
export function useAccountSwitch() {
  const router = useRouter();
  const route = useRoute();
  const { t } = useI18n();
  const notify = useNotify();
  const sessionStore = useSessionStore();
  const encryptedStore = useEncryptedStore();

  async function switchTo(accountId: string): Promise<boolean> {
    if (switching.value) return false;
    switching.value = accountId;
    try {
      const result = await loginAccount(accountId);
      if (!result.ok) {
        const name = encryptedStore.getAccount(accountId)?.name ?? '';
        notify.error(t('ui.shell.account.loginFailed', { name }), { detail: result.reason });
        return false;
      }
      sessionStore.setSelectedAccountId(accountId);
      // from the account list to the start page; elsewhere the page stays (MainLayout reloads it for the new account)
      if (route.path.startsWith('/accounts') || route.path.startsWith('/unseal')) await router.push('/');
      return true;
    } finally {
      switching.value = null;
    }
  }

  return { switching, switchTo };
}
