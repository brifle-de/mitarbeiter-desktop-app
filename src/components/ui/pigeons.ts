// Brifle pigeons (CD illustrations, Figma: 02 Komponenten → MA/Taube).
// CD rule: at most one pigeon per screen, never on a wave.
import securityKey from 'src/assets/pigeons/security-key.webp';
import hello from 'src/assets/pigeons/hello.webp';
import digitalPost from 'src/assets/pigeons/digital-post.webp';
import letterbox from 'src/assets/pigeons/letterbox.webp';
import archive from 'src/assets/pigeons/archive.webp';
import newDevice from 'src/assets/pigeons/new-device.webp';
import noSignal from 'src/assets/pigeons/no-signal.webp';
import notFound from 'src/assets/pigeons/404.webp';
import thinking from 'src/assets/pigeons/thinking.webp';

export const PIGEONS = {
  'security-key': securityKey,
  hello,
  'digital-post': digitalPost,
  letterbox,
  archive,
  'new-device': newDevice,
  'no-signal': noSignal,
  '404': notFound,
  thinking,
} as const;

export type PigeonMotif = keyof typeof PIGEONS;
