import { Platform } from 'react-native';

/** Шрифт Manrope (OFL) для всього застосунку у вебі й на Mac: латиниця й кирилиця окремими файлами */
const CYR = 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116';
const LAT =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

const uri = (m: any): string => {
  if (typeof m === 'string') return m;
  if (m && typeof m.uri === 'string') return m.uri;
  if (m && typeof m.default === 'string') return m.default;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Asset } = require('expo-asset');
    return Asset.fromModule(m).uri;
  } catch {
    return '';
  }
};

export async function loadDisplayFont(): Promise<void> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const c5 = uri(require('../assets/fonts/manrope-cyrillic-500.woff2'));
  const l5 = uri(require('../assets/fonts/manrope-latin-500.woff2'));
  const c7 = uri(require('../assets/fonts/manrope-cyrillic-700.woff2'));
  const l7 = uri(require('../assets/fonts/manrope-latin-700.woff2'));
  const c8 = uri(require('../assets/fonts/manrope-cyrillic-800.woff2'));
  const l8 = uri(require('../assets/fonts/manrope-latin-800.woff2'));
  const cF = uri(require('../assets/fonts/forum-cyrillic-400.woff2'));
  const lF = uri(require('../assets/fonts/forum-latin-400.woff2'));
  // заголовки й цифри: вузький спортивний Alumni Sans (OFL)

  const face = (fam: string, w: string, lat: string, cyr: string, adj = '') =>
    `@font-face{font-family:'${fam}';font-weight:${w};src:url('${lat}') format('woff2');unicode-range:${LAT};font-display:block;${adj}}` +
    `@font-face{font-family:'${fam}';font-weight:${w};src:url('${cyr}') format('woff2');unicode-range:${CYR};font-display:block;${adj}}`;
  // заголовки й цифри тим самим Manrope, що й текст, лише жирніше — без мішанини шрифтів
  const css =
    face('PDisplay', '100 900', l8, c8) +
    face('PRoman', '100 900', lF, cF) +
    face('PDisplaySemi', '100 900', l7, c7) +
    face('PBody', '100 550', l5, c5) +
    face('PBody', '551 750', l7, c7) +
    face('PBody', '751 1000', l8, c8);
  const el = document.createElement('style');
  el.textContent = css;
  document.head.appendChild(el);
  // основний текст теж Manrope: правило стає одразу після стандартного стилю тексту,
  // тож шрифти заголовків і цифр зі стилів екранів його перекривають
  try {
    const sheet = Array.from(document.styleSheets).find((x) => (x.ownerNode as any)?.id === 'react-native-stylesheet') as CSSStyleSheet | undefined;
    if (sheet) {
      let idx = -1;
      Array.from(sheet.cssRules).forEach((r, i) => {
        if ((r as CSSStyleRule).selectorText && /css-text-|css-textinput-/.test((r as CSSStyleRule).selectorText)) idx = i;
      });
      sheet.insertRule(`[class*="css-text-"],[class*="css-textinput-"]{font-family:'PBody',-apple-system,system-ui,sans-serif;}`, idx + 1);
    }
  } catch {
    // залишиться системний шрифт
  }
  try {
    await Promise.race([
      Promise.all(['800 40px PDisplay', '700 40px PDisplaySemi', '500 16px PBody', '700 16px PBody', '800 16px PBody'].map((f) => (document as any).fonts.load(f, 'Підхід 0123'))),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    // без шрифту працює запасний
  }
}
