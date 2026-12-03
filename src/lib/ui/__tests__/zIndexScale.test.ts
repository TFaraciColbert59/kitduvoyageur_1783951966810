import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { zIndex } from '../zIndex';
import { zIndex as bankZIndex } from '@/design/bank';

const ROOT = process.cwd();
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

describe('unified 100-step z-index scale', () => {
  it('exposes the exact 100-step contract values on zIndex and bank.zIndex', () => {
    expect(zIndex.base).toBe(1);
    expect(zIndex.sticky).toBe(100);
    expect(zIndex.subbar).toBe(200);
    expect(zIndex.tabbar).toBe(300);
    expect(zIndex.nav).toBe(300);
    expect(zIndex.hud).toBe(400);
    expect(zIndex.sheet).toBe(500);
    expect(zIndex.modal).toBe(600);
    expect(zIndex.toast).toBe(650);
    expect(zIndex.alert).toBe(700);
    expect(zIndex.emergency).toBe(750);
    expect(zIndex.debug).toBe(800);

    expect(bankZIndex.base).toBe(1);
    expect(bankZIndex.sticky).toBe(100);
    expect(bankZIndex.subbar).toBe(200);
    expect(bankZIndex.tabbar).toBe(300);
    expect(bankZIndex.hud).toBe(400);
    expect(bankZIndex.sheet).toBe(500);
    expect(bankZIndex.modal).toBe(600);
    expect(bankZIndex.toast).toBe(650);
    expect(bankZIndex.alert).toBe(700);
    expect(bankZIndex.emergency).toBe(750);
  });

  it('maintains strict monotonic layer ordering: nav < sheet < modal < toast < alert < emergency', () => {
    expect(zIndex.base).toBeLessThan(zIndex.sticky);
    expect(zIndex.sticky).toBeLessThan(zIndex.subbar);
    expect(zIndex.subbar).toBeLessThan(zIndex.nav);
    expect(zIndex.nav).toBeLessThan(zIndex.hud);
    expect(zIndex.hud).toBeLessThan(zIndex.sheet);
    expect(zIndex.sheet).toBeLessThan(zIndex.modal);
    expect(zIndex.modal).toBeLessThan(zIndex.toast);
    expect(zIndex.toast).toBeLessThan(zIndex.alert);
    expect(zIndex.alert).toBeLessThan(zIndex.emergency);
    expect(zIndex.emergency).toBeLessThan(zIndex.debug);
  });

  it('aligns CSS custom properties in tokens.css and tokens.generated.css without modal/toast collision', () => {
    const tokensCss = read('src/styles/tokens.css');
    const generatedCss = read('src/styles/tokens.generated.css');

    expect(generatedCss).toContain('--z-tabbar: 300;');
    expect(generatedCss).toContain('--z-sheet: 500;');
    expect(generatedCss).toContain('--z-modal: 600;');
    expect(generatedCss).toContain('--z-toast: 650;');
    expect(generatedCss).toContain('--z-alert: 700;');
    expect(generatedCss).toContain('--z-emergency: 750;');

    expect(tokensCss).toContain('--z-drawer: 500;');
    expect(tokensCss).toContain('--z-popover: 550;');
    expect(tokensCss).toContain('--z-tooltip: 680;');
    expect(tokensCss).toContain('--z-emergency: 750;');
    expect(tokensCss).toContain('--z-nav: 300;');
    expect(tokensCss).toContain('--z-toast: 650;');
    expect(tokensCss).toContain('--cv2-z-island: 650;');
    expect(tokensCss).not.toMatch(/--z-toast:\s*(70|600);/);
  });

  it('keeps ToastHost on toast (650) and keeps all migrated sheets/modals/reels strictly below ToastHost', () => {
    const toastHost = read('src/components/ui/ToastHost.tsx');
    expect(toastHost).toContain("var(--z-toast, 650)");

    const nestedSubDrawer = read('src/features/explorer-v2/redesign/primitives/ExplorerNestedSubDrawer.tsx');
    expect(nestedSubDrawer).toContain('z-[var(--z-modal)]');
    expect(nestedSubDrawer).not.toMatch(/\bz-50\b/);

    const overlaySheet = read('src/components/compte/overlay/OverlaySheet.tsx');
    expect(overlaySheet).toContain('nested ? 580 : 560');
    expect(overlaySheet).not.toContain('1380');
    expect(overlaySheet).not.toContain('1300');

    const profileSettings = read('src/components/compte/drawer/ProfileSettingsSheet.tsx');
    expect(profileSettings).toContain('z-index:580');
    expect(profileSettings).not.toContain('z-index:1200');

    const compteDrawers = read('src/components/compte/overlay/compte-drawers.css');
    expect(compteDrawers).toContain('z-index:var(--z-tabbar,300)!important');
    expect(compteDrawers).not.toContain('1250!important');

    const compteV8 = read('src/components/compte/compte-v8.css');
    expect(compteV8).not.toContain('z-index:3000');

    const carnetCss = read('src/styles/carnet-v2.css');
    expect(carnetCss).toContain('z-index: 520;');
    expect(carnetCss).not.toContain('z-index: 3100');

    const drawerV2Css = read('src/styles/lkdv-drawer-v2.css');
    expect(drawerV2Css).toContain('z-index: 520;');
    expect(drawerV2Css).not.toContain('z-index: 3100');

    const freedomCss = read('src/features/community/reels/freedom.css');
    expect(freedomCss).toContain('z-index: 590;');
    expect(freedomCss).toContain('z-index: 610;');
    expect(freedomCss).not.toContain('z-index: 9999');
    expect(freedomCss).not.toContain('z-index: 10002');

    const freedomKitDrawer = read('src/features/community/reels/FreedomKitDrawer.tsx');
    expect(freedomKitDrawer).toContain('!z-[620]');
    expect(freedomKitDrawer).not.toContain('!z-[10010]');
    expect(freedomKitDrawer).not.toContain('!z-[10011]');

    const freedomComposerMenu = read('src/features/community/reels/FreedomComposerMenuSheet.tsx');
    expect(freedomComposerMenu).toContain('!z-[620]');
    expect(freedomComposerMenu).not.toContain('!z-[10010]');
  });
});
