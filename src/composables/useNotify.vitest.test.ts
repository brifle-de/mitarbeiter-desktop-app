import { beforeEach, describe, expect, it, vi } from 'vitest';

// a stand-in for OpenVue's toast service: keeps the open messages like <Toast> does
let open: { id: number; summary?: string; life?: number; detail?: string }[] = [];
let nextId = 0;
const onClose: ((m: { id: number }) => void)[] = [];
vi.mock('openvue/usetoast', () => ({
  useToast: () => ({
    add: (m: { id?: number }) => { m.id = nextId++; open.push(m as { id: number }); return m.id; },
    remove: (m: { id: number }) => { open = open.filter((o) => o.id !== m.id); onClose.forEach((f) => f(m)); },
    removeAllGroups: () => { const closed = open; open = []; closed.forEach((m) => onClose.forEach((f) => f(m))); },
    removeGroup: () => {},
  }),
}));

const { useNotify, useToastStack, forgetToast, formatNotifyLog } = await import('./useNotify');
onClose.push((m) => forgetToast(m));

describe('useNotify', () => {
  beforeEach(() => useToastStack().closeAll());

  it('merges the same message into one toast with a counter', () => {
    const notify = useNotify();
    for (let i = 0; i < 20; i++) notify.error('Kein Empfänger gefunden für ID');
    notify.error('Anderer Fehler');
    expect(open.map((m) => m.summary)).toEqual(['Kein Empfänger gefunden für ID (×20)', 'Anderer Fehler']);
    expect(useToastStack().openCount.value).toBe(2);
  });

  it('lets every toast close on its own', () => {
    const notify = useNotify();
    notify.error('e'); notify.warn('w'); notify.success('s'); notify.info('i', { life: 1000 });
    expect(open.map((m) => m.life)).toEqual([12000, 8000, 5000, 1000]);
  });

  it('closes all toasts at once', () => {
    const notify = useNotify();
    notify.error('a'); notify.error('b'); notify.warn('c');
    useToastStack().closeAll();
    expect(open).toHaveLength(0);
    expect(useToastStack().openCount.value).toBe(0);
    notify.error('a');
    expect(open.map((m) => m.summary)).toEqual(['a']); // counter starts again after closing
  });

  it('logs warnings and errors with their full text', () => {
    const notify = useNotify();
    const before = useToastStack().log.value.length;
    notify.success('ok');
    notify.error('Kein Empfänger gefunden für 7 IDs', { detail: '1, 2, 3, 4, 5, … (+2)', copyText: 'Kein Empfänger gefunden für 7 IDs: 1, 2, 3, 4, 5, 6, 7' });
    notify.warn('Achtung', { detail: 'Details' });
    const log = useToastStack().log.value.slice(before);
    expect(log.map((e) => e.text)).toEqual(['Kein Empfänger gefunden für 7 IDs: 1, 2, 3, 4, 5, 6, 7', 'Achtung: Details']);
    const text = formatNotifyLog(log, 'Kopf');
    expect(text.split('\n')[0]).toBe('Kopf');
    expect(text).toMatch(/\d{4}-\d\d-\d\d \d\d:\d\d:\d\d {2}ERROR {2}Kein Empfänger gefunden für 7 IDs: 1, 2, 3, 4, 5, 6, 7/);
  });
});
