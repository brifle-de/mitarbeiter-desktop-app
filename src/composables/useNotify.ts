import { computed, reactive } from 'vue';
import { useToast } from 'openvue/usetoast';
import type { ToastMessageOptions } from 'openvue/toast';

export type NotifyKind = 'success' | 'error' | 'info' | 'warn';

export interface NotifyOptions {
  /** small second line under the title */
  detail?: string;
  /** ms; default 5 s (success, info), 8 s (warn), 12 s (error) */
  life?: number;
  /** toasts with the same key merge into one with a counter; default: severity + title */
  key?: string;
  /** full text for the error log (e.g. all IDs while the toast shows only a few) */
  copyText?: string;
}

export interface NotifyLogEntry {
  at: Date;
  severity: NotifyKind;
  summary: string;
  text: string;
}

const LIFE: Record<NotifyKind, number> = { success: 5000, info: 5000, warn: 8000, error: 12000 };
const LOG_MAX = 500;

interface ActiveToast { id: number | string; count: number }

/** Open toasts by key, and the session log of warnings and errors (shared by every useNotify()). */
const state = reactive({
  active: new Map<string, ActiveToast>(),
  log: [] as NotifyLogEntry[],
});

/** For App.vue: a toast closed (button, timer, "Alle schließen") → forget it. */
export function forgetToast(message: ToastMessageOptions | undefined) {
  for (const [key, entry] of state.active) {
    if (entry.id === message?.id) state.active.delete(key);
  }
}

/** Open toasts, warnings/errors of this session and the actions on them (ToastStackActions). */
export function useToastStack() {
  const toast = useToast();
  return {
    openCount: computed(() => state.active.size),
    log: computed(() => state.log),
    closeAll: () => {
      state.active.clear();
      toast.removeAllGroups();
    },
  };
}

/** Error log as plain text, one line per entry. */
export function formatNotifyLog(entries: NotifyLogEntry[], header = ''): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  const lines = entries.map((e) => `${time(e.at)}  ${e.severity.toUpperCase().padEnd(5)}  ${e.text}`);
  return (header ? [header, ...lines] : lines).join('\n') + '\n';
}

/**
 * Replacement for Quasar's $q.notify: shows an OpenVue Toast (MA/Toast in Figma).
 * Every toast closes on its own (hovering pauses it). The same message again while
 * it is open updates the toast with a counter instead of stacking another one.
 */
export function useNotify() {
  const toast = useToast();
  const show = (severity: NotifyKind, summary: string, opts: NotifyOptions = {}) => {
    if (severity === 'warn' || severity === 'error') {
      const text = opts.copyText ?? (opts.detail ? `${summary}: ${opts.detail}` : summary);
      state.log.push({ at: new Date(), severity, summary, text });
      if (state.log.length > LOG_MAX) state.log.splice(0, state.log.length - LOG_MAX);
    }
    const key = opts.key ?? `${severity}:${summary}`;
    const previous = state.active.get(key);
    const count = (previous?.count ?? 0) + 1;
    if (previous) {
      state.active.delete(key); // before remove(): its close event must not drop the new entry
      toast.remove({ id: previous.id });
    }
    const message: ToastMessageOptions = {
      severity,
      summary: count > 1 ? `${summary} (×${count})` : summary,
      life: opts.life ?? LIFE[severity],
      ...(opts.detail !== undefined ? { detail: opts.detail } : {}),
    };
    toast.add(message);
    state.active.set(key, { id: message.id as number, count });
  };
  return {
    success: (summary: string, opts?: NotifyOptions) => show('success', summary, opts),
    error: (summary: string, opts?: NotifyOptions) => show('error', summary, opts),
    info: (summary: string, opts?: NotifyOptions) => show('info', summary, opts),
    warn: (summary: string, opts?: NotifyOptions) => show('warn', summary, opts),
  };
}
