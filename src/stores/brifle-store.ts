
import { defineStore, acceptHMRUpdate } from 'pinia';

// 110 minutes in milliseconds
const MAX_AUTH_AGE = 110 * 60 * 1000; 

/**
 * used to store session session data
 */
export const useBrifleStore = defineStore('brifle-store', {
    state: () => ({
        // hash(apiKey + endpoint) => apiId
        apiIds: new Map<string, string>(),
        // hash(apiKey + endpoint) => apiSecret
        apiHasAuthenticated: new Map<string, boolean>(),
        // last authenticated date
        apiLastAuthenticated: new Map<string, Date>(),
    }),
    actions: {
        async getApi(apiKey: string, endpoint: string) : Promise<string> {
            // compute hash over apiKey and endpoint
            const sourceBytes = new TextEncoder().encode(apiKey + endpoint);
            const hash = await window.crypto.subtle.digest("SHA-256", sourceBytes);
            const hashArray = Array.from(new Uint8Array(hash));
            const hashHex = hashArray.map(b => ('00' + b.toString(16)).slice(-2)).join('');
            if (this.apiIds.has(hashHex)) {
                return Promise.resolve(this.apiIds.get(hashHex)!);
            }
            return window.brifleApi.newApi(endpoint).then((apiId: string) => {
                this.apiIds.set(hashHex, apiId);
                return apiId;
            });
        },
        /** drop the cached session id, e.g. when the main process no longer knows it */
        forgetApi(apiKey: string, endpoint: string) {
            void window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(apiKey + endpoint)).then((hash) => {
                const hashHex = Array.from(new Uint8Array(hash)).map(b => ('00' + b.toString(16)).slice(-2)).join('');
                this.apiIds.delete(hashHex);
                this.apiHasAuthenticated.delete(hashHex);
            });
        },
        async authenticate(apiKey: string, endpoint: string) : Promise<void> {
            // compute hash over apiKey and endpoint
            const sourceBytes = new TextEncoder().encode(apiKey + endpoint);
            const hash = await window.crypto.subtle.digest("SHA-256", sourceBytes);
            const hashArray = Array.from(new Uint8Array(hash));
            const hashHex = hashArray.map(b => ('00' + b.toString(16)).slice(-2)).join('');
            this.apiHasAuthenticated.set(hashHex, true);
            this.apiLastAuthenticated.set(hashHex, new Date());
        }
    },
    getters: {
        hasApiAuthenticated: (state) => async (apiKey: string, endpoint: string): Promise<boolean> => {
            // compute hash over apiKey and endpoint
            const sourceBytes = new TextEncoder().encode(apiKey + endpoint);
            const hash = await window.crypto.subtle.digest("SHA-256", sourceBytes);
            const hashArray = Array.from(new Uint8Array(hash));
            const hashHex = hashArray.map(b => ('00' + b.toString(16)).slice(-2)).join('');
            const hasAuthenticated = state.apiHasAuthenticated.get(hashHex) || false;
            if (hasAuthenticated) {
                const lastAuth = state.apiLastAuthenticated.get(hashHex);
                if (!lastAuth) {
                    return false;
                }
                const now = new Date();
                const diff = now.getTime() - lastAuth.getTime();
                if (diff > MAX_AUTH_AGE) {
                    // set to false if expired to prevent reuse and multiple checks to improve performance
                    state.apiHasAuthenticated.set(hashHex, false);
                    return false;
                }
                return true;
            }
            return false;
        }
    }
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useBrifleStore, import.meta.hot));
}
