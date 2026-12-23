import { staticFile } from 'remotion';

const INTER_FAMILY = 'Inter';
const JETBRAINS_FAMILY = 'JetBrains Mono';

/**
 * Inject local variable @font-face declarations directly into the document.
 * Avoids module-level delayRender() handles that can stall when Chromium
 * recycles worker tabs during long 60 fps renders.
 */
if (typeof document !== 'undefined') {
  const styleId = 'mornix-local-fonts';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      @font-face {
        font-family: '${INTER_FAMILY}';
        src: url('${staticFile('fonts/Inter-latin.woff2')}') format('woff2');
        font-weight: 100 900;
        font-style: normal;
        font-display: swap;
      }
      @font-face {
        font-family: '${JETBRAINS_FAMILY}';
        src: url('${staticFile('fonts/JetBrainsMono-latin.woff2')}') format('woff2');
        font-weight: 100 800;
        font-style: normal;
        font-display: swap;
      }
    `;
    document.head.appendChild(style);
  }
}

export const FONT_SANS = `"${INTER_FAMILY}", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
export const FONT_MONO = `"${JETBRAINS_FAMILY}", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
