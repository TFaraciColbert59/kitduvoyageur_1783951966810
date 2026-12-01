import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Plan 5.4 : « Texte de la demande de position juste (Info.plist, Android) ».
 *
 * Lecture statique des fichiers natifs : ce qui est demandé à la personne doit
 * dire pourquoi, et rien de plus que ce que le code utilise. Ces tests ne
 * prouvent PAS ce que l'iPhone ou l'Android affichent (dialogue système,
 * traduction, choix « position approximative ») : cela demande un appareil réel.
 */

const root = process.cwd();
const read = (rel: string) => readFileSync(path.join(root, rel), 'utf8');

const plist = read('ios/App/App/Info.plist');
// Les commentaires du manifeste expliquent les permissions : ils ne comptent pas comme des déclarations.
const manifest = read('android/app/src/main/AndroidManifest.xml').replace(/<!--[\s\S]*?-->/g, '');
const pkg = JSON.parse(read('package.json')) as {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

/** La valeur `<string>` qui suit une clé de l'Info.plist. */
function plistString(key: string): string | null {
  const m = plist.match(new RegExp(`<key>${key}</key>\\s*<string>([^<]*)</string>`));
  return m ? m[1] : null;
}

/** Les permissions déclarées dans le manifeste Android. */
function androidPermissions(): string[] {
  return [...manifest.matchAll(/<uses-permission\s+android:name="([^"]+)"/g)].map((m) => m[1]).sort();
}

describe('iOS : texte de la demande de position', () => {
  const text = plistString('NSLocationWhenInUseUsageDescription');

  it('existe, en français, avec tutoiement', () => {
    expect(text).toBeTruthy();
    expect(text).toMatch(/\bta position\b/);
    expect(text).not.toMatch(/\b(votre|vos|vous)\b/i);
  });

  it('dit pourquoi : carte Explorer, itinéraires et sorties outdoor', () => {
    expect(text).toMatch(/Explorer/);
    expect(text).toMatch(/itinéraires/);
    expect(text).toMatch(/sorties outdoor/);
  });

  it('précise les usages GPS et la batterie en arrière-plan (Lot 00 App Store Compliance)', () => {
    const bgText = plistString('NSLocationAlwaysAndWhenInUseUsageDescription');
    expect(bgText).toBeTruthy();
    expect(bgText).toMatch(/trace GPS/);
    expect(bgText).toMatch(/batterie/);
    const healthText = plistString('NSHealthShareUsageDescription');
    expect(healthText).toMatch(/jamais partagées à des fins publicitaires/);
  });

  it('autofillActions conserve l’arrondi à 0,01° (~1 km) côté serveur', () => {
    const autofill = read('src/features/compas/server/autofillActions.ts');
    expect(autofill).toMatch(/Arrondie à 0,01° \(~1 km/);
  });

  it('reste assez courte pour le dialogue système', () => {
    expect(text!.length).toBeLessThanOrEqual(360);
  });

  it('déclare NSLocationAlwaysAndWhenInUseUsageDescription (jamais l’ancien NSLocationAlwaysUsageDescription)', () => {
    expect(plist).toMatch(/NSLocationAlwaysAndWhenInUseUsageDescription/);
    expect(plist).not.toMatch(/NSLocationAlwaysUsageDescription/);
  });
});

describe('Android : permissions minimales', () => {
  it('seulement le réseau, la position et les services de premier plan (zéro background location)', () => {
    expect(androidPermissions()).toEqual([
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_LOCATION',
      'android.permission.INTERNET',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.USE_BIOMETRIC',
      'android.permission.VIBRATE',
    ]);
    expect(manifest).not.toMatch(/ACCESS_BACKGROUND_LOCATION/);
  });

  it('la position précise est réellement utilisée par le code (sinon elle serait à retirer)', () => {
    // Le Compas ne demande que l'approximative (`enableHighAccuracy: false`)...
    for (const f of [
      'src/features/compas/components/useCompasController.ts',
      'src/features/compas/components/CompasOuFlows.tsx',
    ]) {
      expect(read(f)).toMatch(/enableHighAccuracy: false/);
    }
    // ... mais le suivi de randonnée, la carte Explorer et le partage de position
    // demandent la précise : retirer ACCESS_FINE_LOCATION les casserait.
    expect(read('src/features/hiking/services/GPSService.ts')).toMatch(/enableHighAccuracy: true/);
    expect(read('src/lib/native/geolocation.ts')).toMatch(/enableHighAccuracy/);
    expect(read('src/features/tribu/hooks/useLivePositionSharing.ts')).toMatch(/enableHighAccuracy: true/);
  });

  it('Capacitor demande les deux ensemble : en retirer une casserait la demande sur Android 7 à 11', () => {
    const client = read('node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/BridgeWebChromeClient.java');
    expect(client).toMatch(/\{ Manifest\.permission\.ACCESS_COARSE_LOCATION, Manifest\.permission\.ACCESS_FINE_LOCATION \}/);
  });
});

describe('aucune position en arrière-plan dans le code', () => {
  it('aucun plugin de géolocalisation en arrière-plan', () => {
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(deps.filter((d) => /background-geolocation|background-location|background-runner/i.test(d))).toEqual([]);
  });
});
