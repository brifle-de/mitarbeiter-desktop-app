import { useEncryptedStore } from "src/stores/encrypted-store";
import { useSessionStore } from "src/stores/session-store";
import { loginAccount } from "src/services/accountLogin";

export default class UnsealGuard {

    /*
    Keeps the selected account logged in to the Brifle API (renewed after 110 min). Bounded
    (loginAccount gives up after 20 s), so a failing login never blocks navigation for long;
    switching accounts logs in before (useAccountSwitch) and reports errors there.
    */
    private static async checkAuthApi() {
        const accountId = useSessionStore().selectedAccountId;
        if (!accountId) return;
        const result = await loginAccount(accountId);
        if (!result.ok) console.warn('Brifle login failed:', result.reason);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    static async checkUnseal(to: any, from: any, next: any) {
        const encryptedStore = useEncryptedStore();
        if (!encryptedStore.isLoaded) {
            return next({path: '/unseal'});
        }
        await this.checkAuthApi();
        return next();
    }
}
