import pRetry, { AbortError } from 'p-retry';
import Brifle from 'src/services/node/Brifle';
import { useBrifleStore } from 'src/stores/brifle-store';
import { useEncryptedStore } from 'src/stores/encrypted-store';
import { ApiEndpoints } from 'app/src-electron/models/EncryptedStore';

export type LoginResult = { ok: true } | { ok: false; reason: string };

/** an account that cannot log in must not keep the UI waiting: 2 retries, 20 s in total */
const RETRIES = 2;
const TIMEOUT_MS = 20_000;

/**
 * Logs in to the Brifle API with the account's key (once per 110 min, see brifle-store).
 * Answers within TIMEOUT_MS with the reason when it fails: wrong key, unknown host,
 * server error, or no answer.
 */
export async function loginAccount(accountId: string): Promise<LoginResult> {
  const account = useEncryptedStore().getAccount(accountId);
  if (!account) return { ok: false, reason: 'account not found' };
  const { apiKey, apiSecret } = account;
  if (!apiKey || !apiSecret) return { ok: false, reason: 'no API key' };

  const brifleStore = useBrifleStore();
  const endpoint = ApiEndpoints.getEndpoint(account.apiEnv);
  if (await brifleStore.hasApiAuthenticated(apiKey, endpoint)) return { ok: true };

  const attempt = async () => {
    const apiId = await brifleStore.getApi(apiKey, endpoint);
    let res;
    try {
      res = await Brifle.authentication().authLogin(apiId, { key: apiKey, secret: apiSecret });
    } catch (err) {
      // the main process forgot the session (e.g. after a restart): make a new one and try again
      brifleStore.forgetApi(apiKey, endpoint);
      throw err instanceof Error ? err : new Error(String(err));
    }
    if (!res) throw new Error('no answer from the main process');
    if (res.isError || !res.data) {
      const e = res.error;
      const reason = e ? `${e.message ?? 'login failed'} (${e.status ?? e.code})` : 'login failed';
      // 4xx: wrong key or account unknown, retrying does not help; 5xx and no answer: retry
      if (e && e.status >= 400 && e.status < 500) throw new AbortError(reason);
      throw new Error(reason);
    }
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no answer from ${new URL(endpoint).host} within ${TIMEOUT_MS / 1000} s`)), TIMEOUT_MS);
  });
  try {
    await Promise.race([pRetry(attempt, { retries: RETRIES, minTimeout: 1000, maxTimeout: 3000 }), timeout]);
    await brifleStore.authenticate(apiKey, endpoint);
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}
