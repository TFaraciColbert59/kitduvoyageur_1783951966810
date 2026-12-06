/**
 * 21.4 « Partage de position » — SIMULÉ : aucun message, SMS ni position réelle n'est envoyé. Choix des contacts, durée, arrêt.
 * Écarts volontaires : numéros masqués (jamais en clair) ; hors ligne = dernière position envoyée horodatée, pas « en cours ».
 * L'envoi réel + la position en arrière-plan sont des dépendances natives (à vérifier).
 */
import { useState } from 'react';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Icon } from '../../ds/Icon';
import { Avatar } from '../../ds/Identity';
import { Segmented } from '../../ds/Segmented';
import { Banner } from '../../ds/Banner';
import { Toggle } from '../../ds/Form';
import { EmptyState } from '../../ds/States';
import { PermissionPrimer } from '../../ds/PermissionPrimer';
import { ConfirmDialog } from '../../ds/Dialog';
import { LabMap, MapAttribution } from '../../map/LabMap';
import { HERO_ROUTES } from '../../map/demoGeo';
import { PEOPLE } from '../../data/people';
import { useDemo, ME } from '../../core/store';
import { go } from '../../core/router';
import { useSafety, startShare, stopShare, sendPositionNow } from './state';
import { Subtitle, Stamp, useMapSourceLocal } from './local';
import type { ScreenProps } from '../types';
import './safety.css';

/** Numéros fictifs, TOUJOURS masqués (seuls les 2 derniers chiffres restent visibles). */
const MASKED: Record<string, string> = { 'u-claire': '+33 6 •• •• •• 78', 'u-mathieu': '+33 6 •• •• •• 32', 'u-lea': '+33 7 •• •• •• 41', 'u-hugo': '+33 6 •• •• •• 15', 'u-elise': '+33 7 •• •• •• 90' };
const REL: Record<string, string> = { 'u-claire': 'Proche', 'u-mathieu': 'Coéquipier', 'u-lea': 'Coéquipière', 'u-hugo': 'Coéquipier', 'u-elise': 'Amie' };
const CANDIDATES = ['u-claire', 'u-mathieu', 'u-lea', 'u-hugo', 'u-elise'].filter((id) => id !== ME);
const DURATIONS = [{ h: 1, label: '1 h', until: '10:52' }, { h: 8, label: '8 h', until: '17:52' }, { h: 24, label: '24 h', until: '13 juillet, 09:52' }, { h: 72, label: 'Jusqu’au 15 juillet', until: '15 juillet, 09:52' }];

export default function LiveLocationSharing(_: ScreenProps) {
  const sf = useSafety();
  const d = useDemo();
  const source = useMapSourceLocal();
  const [adding, setAdding] = useState(false);
  const [stopAsk, setStopAsk] = useState(false);
  const { state, contacts, durationH, lastSentFr, startedFr } = sf.share;
  const offline = d.env.net === 'offline';
  const active = state === 'active';
  const locOk = d.perms.location === 'granted';
  const dur = DURATIONS.find((x) => x.h === durationH) ?? DURATIONS[3];
  const route = HERO_ROUTES.find((r) => r.id === 'vanoise-col')!;
  const toggle = (id: string) => sf.set((s) => { s.share.contacts = s.share.contacts.includes(id) ? s.share.contacts.filter((x) => x !== id) : [...s.share.contacts, id]; });
  const shown = CANDIDATES.filter((id) => contacts.includes(id));
  const rest = CANDIDATES.filter((id) => !contacts.includes(id));

  if (d.env.session === 'guest') return (
    <div className="screen sf-scope" data-testid="live-location-sharing"><AppHeader title="Partage de position" />
      <div className="screen-scroll no-tabbar"><div className="px4"><EmptyState icon="lock" title="Connexion requise" testId="share-guest" action={<Button onClick={() => go('auth-login')}>Se connecter</Button>}>Le partage de position avec vos contacts nécessite un compte.</EmptyState></div></div></div>
  );

  if (adding) return (
    <div className="screen sf-scope" data-testid="live-location-sharing">
      <AppHeader title="Ajouter un contact" onBack={() => setAdding(false)} backLabel="Fermer" />
      <div className="screen-scroll no-tabbar"><div className="stack gap3 px4" data-testid="add-sheet">
        <p className="t-sub" style={{ margin: 0 }}>Les numéros restent masqués. Choisissez qui peut voir votre position pendant le partage.</p>
        <div className="l-group">
          {rest.map((id) => (
            <button key={id} type="button" className="sf-contact" onClick={() => { toggle(id); setAdding(false); }} data-testid={`pick-${id}`}>
              <Avatar id={id} size={40} /><span className="grow"><b>{PEOPLE[id].nameFr}</b><span className="t-cap c2 sf-masked" style={{ display: 'block' }}>{MASKED[id]}</span></span><Icon name="plus" size={18} />
            </button>
          ))}
        </div>
      </div></div>
    </div>
  );

  return (
    <div className="screen sf-scope" data-testid="live-location-sharing">
      <AppHeader title="Partage" />
      <div className="screen-scroll no-tabbar">
        <LargeTitle title="Partage de position" sub={<Subtitle icon="users">Voyage Vanoise · 12–15 juillet</Subtitle>} />
        <div className="stack gap3 px4">
          <Banner tone="info" title="Maquette : partage simulé" icon="info">Aucune position ni aucun message n’est réellement envoyé. L’envoi à vos contacts et la position en arrière-plan sont des dépendances natives (à vérifier).</Banner>

          <div className="l-card row gap3" style={{ alignItems: 'center' }} data-testid="net-status">
            <Icon name={offline ? 'wifi-off' : d.env.net === 'slow' ? 'signal-low' : 'signal'} size={28} />
            <div className="grow"><b className="t-body">{offline ? 'Hors ligne' : 'Connecté'}</b><div className="t-sub c2">{offline ? 'Aucun réseau mobile' : d.env.net === 'slow' ? 'Réseau mobile · faible' : 'Réseau mobile · bon'}</div></div>
          </div>

          {!locOk ? (
            <div className="l-card"><PermissionPrimer kind="location" /></div>
          ) : (
            <>
              <div className="l-card row gap3" style={{ alignItems: 'center' }} data-testid="share-status" aria-live="polite">
                <Icon name="map-pin" size={26} />
                <div className="grow">
                  <b className="t-body">{active ? (offline ? 'Partage en pause (hors ligne)' : 'Partage en cours') : state === 'stopped' ? 'Partage arrêté' : 'Partage désactivé'}</b>
                  <div className="t-sub c2">{active ? `${contacts.length} contact${contacts.length > 1 ? 's' : ''} · jusqu’au ${dur.until}` : `${contacts.length} contact${contacts.length > 1 ? 's' : ''} choisi${contacts.length > 1 ? 's' : ''}`}</div>
                </div>
                <Toggle checked={active} label="Partage de position" testId="share-toggle" onChange={(v) => { if (v) startShare(); else setStopAsk(true); }} />
              </div>

              {active ? (
                <div className="l-card" data-testid="last-sent" aria-live="polite">
                  <div className="row gap2"><Icon name={offline ? 'cloud-off' : 'circle-check'} size={18} /><b className="t-body">{offline ? 'Dernière position envoyée' : 'Position envoyée'} à {lastSentFr}</b></div>
                  <p className="t-sub c2" style={{ margin: '4px 0 0' }}>{offline ? `Depuis ${lastSentFr}, rien n’a été envoyé : vos contacts voient une position qui date. Reprise automatique au retour du réseau.` : `Démarré à ${startedFr}. Vos contacts voient cette position (simulé).`}</p>
                  <Button variant="secondary" size="sm" icon="send" onClick={() => sendPositionNow()} data-testid="send-now" >{offline ? 'Envoyer (réseau requis)' : 'Envoyer ma position maintenant'}</Button>
                </div>
              ) : null}

              <div className="sf-map" data-testid="share-map" style={{ height: 180 }}>
                <LabMap ariaLabel="Carte de ma position partagée, Vanoise" routes={[route]} source={source} mode="alpine" selectedRouteId={route.id} reducedMotion={d.prefs.motion === 'reduced'}
                  user={locOk && d.env.gpsSignal !== 'none' ? { coord: route.coords[Math.floor(route.coords.length / 2)].slice(0, 2) as [number, number], accuracyM: d.env.gpsSignal === 'weak' ? 80 : 5 } : null}
                  padding={{ top: 30, bottom: 30, left: 30, right: 30 }} fitKey="share" pitch={0} />
                <MapAttribution source={source} />
              </div>

              <section aria-labelledby="ct">
                <div className="row between" style={{ margin: '4px 0 8px', alignItems: 'center' }}><h2 id="ct" className="t-headline" style={{ margin: 0 }}>Contacts qui reçoivent ma position</h2></div>
                <div className="l-group" role="group" aria-label="Contacts" data-testid="contacts">
                  {shown.length === 0 ? <p className="t-sub c2" style={{ padding: 16, margin: 0 }} data-testid="no-contacts">Aucun contact choisi : le partage ne peut pas démarrer.</p> : null}
                  {shown.map((id) => (
                    <div key={id} className="sf-contact" data-testid={`contact-${id}`}>
                      <Avatar id={id} size={44} />
                      <span className="grow" style={{ minWidth: 0 }}><b className="ellipsis" style={{ display: 'block' }}>{PEOPLE[id].nameFr}</b><span className="t-cap c2 sf-masked">{REL[id]} · {MASKED[id]}</span><span className="t-cap c2" style={{ display: 'block' }}>Numéro masqué</span></span>
                      <Button variant="plain" size="sm" disabled={active} onClick={() => toggle(id)} aria-label={`Retirer ${PEOPLE[id].nameFr}`}>Retirer</Button>
                    </div>
                  ))}
                </div>
              </section>
              <Button block variant="secondary" icon="plus" onClick={() => setAdding(true)} disabled={active || rest.length === 0} data-testid="add-contact">Ajouter un contact</Button>

              <section aria-labelledby="du">
                <h2 id="du" className="t-headline" style={{ margin: '4px 0 8px' }}>Durée du partage</h2>
                <Segmented label="Durée" value={String(durationH)} onChange={(v) => { if (!active) sf.set((s) => { s.share.durationH = Number(v); }); }} options={DURATIONS.map((x) => ({ id: String(x.h), label: x.label }))} />
                {active ? <p className="t-cap c2" style={{ margin: '6px 4px 0' }}>La durée se règle avant le démarrage.</p> : null}
              </section>

              {state !== 'active' ? (
                <Button block icon="map-pin" onClick={() => startShare()} disabled={contacts.length === 0} data-testid="share-start">{state === 'stopped' ? 'Reprendre le partage' : 'Démarrer le partage'}</Button>
              ) : (
                <Button block variant="destructive" icon="square" onClick={() => setStopAsk(true)} data-testid="share-stop">Arrêter le partage</Button>
              )}
              <Button block variant="tertiary" icon="siren" onClick={() => go('emergency')}>Urgence : coordonnées à lire</Button>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog open={stopAsk} title="Arrêter le partage ?" confirmLabel="Arrêter le partage" destructive onCancel={() => setStopAsk(false)} onConfirm={() => { setStopAsk(false); stopShare(); }}>
        Vos contacts ne verront plus votre position. Le dernier point envoyé ({lastSentFr || '—'}) reste visible chez eux.
      </ConfirmDialog>
    </div>
  );
}
