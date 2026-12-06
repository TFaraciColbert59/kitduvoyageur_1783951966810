/**
 * Configuration du sac (planches 07.3 / Kit Studio) — CONFIGURATEUR NEUTRE : sac générique, silhouette et zones de chargement,
 * aucune marque, aucun détail matériel. Le poids total est recalculé (gabarit + modules + objets sélectionnés).
 */
import { go, back } from '../../core/router';
import { transition } from '../../core/transition';
import { kg } from '../../core/format';
import { AppHeader } from '../../ds/Header';
import { Button } from '../../ds/Button';
import { Segmented } from '../../ds/Segmented';
import { Chip, ChipRow } from '../../ds/Chip';
import { Banner } from '../../ds/Banner';
import { EmptyState } from '../../ds/States';
import { Icon } from '../../ds/Icon';
import { useState } from 'react';
import {
  useKit, kitSet, sel, sumG, packG, capacityL, fillL, totalG, zoneConflicts, zoneAvailable, packChange, toast, PACK, PACK_SIZES, PACK_COLORS, MODULES, ZONES,
  type PackL, type Zone,
} from './kitData';
import { EnvBanners, Panel, Bar } from './local';

/** Positions (en %) des zones sur la silhouette neutre. */
const POS: Record<Zone, { x: number; y: number }> = { rabat: { x: 50, y: 12 }, principal: { x: 50, y: 42 }, avant: { x: 50, y: 70 }, lateral: { x: 15, y: 52 }, matelas: { x: 85, y: 30 }, ceinture: { x: 20, y: 88 } };

export default function PackConfigurator() {
  const k = useKit();
  const [zone, setZone] = useState<Zone>('principal');
  const items = sel(k.items);
  const cap = capacityL(k.pack), fill = fillL(items), over = fill > cap;
  const conflicts = zoneConflicts(k);
  const color = PACK_COLORS.find((c) => c.id === k.pack.color)!;
  const has = (id: string) => k.pack.modules.includes(id);
  const inZone = (z: Zone) => items.filter((i) => i.zone === z);
  const toggleModule = (id: string) => { kitSet((d) => { d.pack.modules = d.pack.modules.includes(id) ? d.pack.modules.filter((m) => m !== id) : [...d.pack.modules, id]; }); packChange(); };
  const save = () => {
    if (over || conflicts.length) { toast('warning', over ? `Le sac est trop plein : ${fill} L pour ${cap} L. Rien n’a été enregistré.` : 'Des objets sont dans une zone sans module. Rien n’a été enregistré.'); return; }
    const n = transition(PACK, k.pack.state, 'SAVE', 'sac'); if (!n) return;
    kitSet((d) => { d.pack.state = n; }); toast('success', 'Configuration du sac enregistrée');
  };
  return (
    <div className="screen" data-testid="pack-configurator">
      <AppHeader title="Configuration du sac" onBack={() => back('gear-inventory')} />
      <div className="screen-scroll">
        <EnvBanners />
        <div className="px4 mt2"><div className="l-card" style={{ padding: '10px 10px 6px', position: 'relative' }}>
          <div style={{ position: 'relative', width: 230, height: 270, margin: '0 auto' }} role="group" aria-label="Zones de chargement du sac (silhouette neutre)">
            <svg viewBox="0 0 230 270" width="230" height="270" aria-hidden>
              <rect x="52" y="38" width="126" height="190" rx="34" fill={color.hex} />
              <rect x="58" y="6" width="114" height="52" rx="26" fill={color.hex} opacity="0.88" />
              <rect x="72" y="152" width="86" height="58" rx="14" fill="rgba(255,255,255,0.16)" opacity={has('avant') ? 1 : 0} />
              {has('lateral') ? <rect x="22" y="110" width="40" height="90" rx="16" fill={color.hex} opacity="0.8" /> : null}
              {has('matelas') ? <rect x="168" y="34" width="34" height="120" rx="17" fill="rgba(255,255,255,0.28)" /> : null}
              {has('ceinture') ? <><rect x="14" y="214" width="62" height="34" rx="14" fill={color.hex} opacity="0.8" /><rect x="154" y="214" width="62" height="34" rx="14" fill={color.hex} opacity="0.8" /></> : null}
              <path d="M82 38 C74 130 78 190 92 232 M148 38 C156 130 152 190 138 232" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="6" strokeLinecap="round" />
            </svg>
            {ZONES.map((z) => {
              const avail = zoneAvailable(z.id, k.pack); const n = inZone(z.id).length; const on = zone === z.id;
              return (
                <button key={z.id} type="button" onClick={() => setZone(z.id)} data-testid={`zone-${z.id}`} aria-pressed={on} aria-label={`${z.label} : ${avail ? `${n} objet${n > 1 ? 's' : ''}` : 'module absent'}`}
                  style={{ position: 'absolute', left: `${POS[z.id].x}%`, top: `${POS[z.id].y}%`, transform: 'translate(-50%,-50%)', width: 44, height: 44, borderRadius: 22, display: 'grid', placeItems: 'center', color: 'var(--ink)', cursor: 'pointer',
                    background: on ? 'var(--glass-strong)' : 'var(--glass)', border: on ? '2px solid var(--theme-forest-accent)' : avail ? '1px solid rgba(255,255,255,0.45)' : '1.5px dashed rgba(255,255,255,0.6)', opacity: avail ? 1 : 0.7 }}>
                  {avail && n ? <b className="t-sub">{n}</b> : <Icon name={avail ? 'plus' : 'ban'} size={18} />}
                </button>
              );
            })}
          </div>
          <p className="t-foot c2" style={{ textAlign: 'center', margin: '2px 0 4px' }}>Silhouette générique « Sac {k.pack.L} L » — appuyez sur une zone pour voir son contenu.</p>
        </div></div>

        <div className="px4 mt3"><Panel pad={12}>
          <Segmented<string> label="Volume du sac" value={String(k.pack.L)} options={PACK_SIZES.map((s) => ({ id: String(s), label: `${s} L` }))} onChange={(v) => { kitSet((d) => { d.pack.L = Number(v) as PackL; }); packChange(); }} />
          <div className="row between mt3" style={{ alignItems: 'center' }}>
            <div className="row gap2" role="radiogroup" aria-label="Couleur du sac">
              {PACK_COLORS.map((c) => <button key={c.id} type="button" role="radio" aria-checked={k.pack.color === c.id} aria-label={c.label} onClick={() => { kitSet((d) => { d.pack.color = c.id; }); packChange(); }}
                style={{ width: 44, height: 44, borderRadius: 22, background: 'none', border: 0, display: 'grid', placeItems: 'center', padding: 0 }}><span style={{ width: 32, height: 32, borderRadius: 16, background: c.hex, boxShadow: k.pack.color === c.id ? '0 0 0 3px var(--theme-forest-accent)' : '0 0 0 1px rgba(255,255,255,0.4)' }} /></button>)}
            </div>
            <span className="t-title3" data-testid="pack-total" aria-live="polite">{kg(totalG(k))} · {k.pack.L} L</span>
          </div>
          <p className="t-foot c2" style={{ margin: '4px 0 0' }} data-testid="pack-breakdown">Sac {kg(packG(k.pack))} + contenu {kg(sumG(items))} = total {kg(totalG(k))}</p>
          <div className="mt2" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="t-sub" style={{ whiteSpace: 'nowrap' }} data-testid="pack-fill">{fill} / {cap} L</span>
            <div style={{ flex: 1 }}><Bar pct={(fill / cap) * 100} tone={over ? 'danger' : fill / cap > 0.85 ? 'warn' : 'accent'} label="Remplissage du sac" /></div>
          </div>
          {over ? <div className="mt2"><Banner tone="danger" title="Sac trop plein" testId="pack-over">Le contenu (≈ {fill} L) dépasse la capacité ({cap} L). Choisissez un volume supérieur, ajoutez un module ou retirez un objet.</Banner></div> : null}
        </Panel></div>

        <div className="mt3"><div className="px4 t-headline" style={{ marginBottom: 6 }}>Modules disponibles</div>
          <ChipRow label="Modules du sac">{MODULES.map((m) => <Chip key={m.id} label={`${m.label} · +${m.g} g`} icon={has(m.id) ? 'check' : 'plus'} pressed={has(m.id)} onToggle={() => toggleModule(m.id)} data-testid={`mod-${m.id}`} />)}</ChipRow></div>

        {conflicts.length ? <div className="px4 mt3"><Banner tone="warning" title="Zone sans module" testId="pack-conflict" actions={<Button size="sm" variant="secondary" onClick={() => { kitSet((d) => { d.items.forEach((i) => { if (i.selected && !zoneAvailable(i.zone, d.pack)) i.zone = 'principal'; }); }); packChange(); }}>Tout déplacer au compartiment principal</Button>}>
          {conflicts.map((i) => i.labelFr).join(', ')} : placé{conflicts.length > 1 ? 's' : ''} dans une zone dont le module est retiré.</Banner></div> : null}

        <div className="px4 mt3"><h2 className="t-headline" style={{ margin: '0 0 6px' }}>{ZONES.find((z) => z.id === zone)!.label}</h2>
          {items.length === 0 ? <EmptyState icon="backpack" title="Sac vide" testId="pack-empty" action={<Button variant="secondary" onClick={() => go('gear-inventory')}>Choisir du matériel</Button>}>Sélectionnez des objets dans votre inventaire pour les placer dans le sac.</EmptyState> :
            !zoneAvailable(zone, k.pack) ? <p className="t-sub c2" style={{ margin: 0 }}>Module absent : activez « {MODULES.find((m) => m.zone === zone)?.label} » pour utiliser cette zone.</p> :
            inZone(zone).length === 0 ? <p className="t-sub c2" style={{ margin: 0 }}>Aucun objet dans cette zone.</p> :
            <div className="l-group">{inZone(zone).map((i, n) => (
              <div key={i.id} className="row between gap2" style={{ padding: '8px 14px', alignItems: 'center', borderTop: n ? '1px solid rgba(255,255,255,0.14)' : 0, minHeight: 56 }}>
                <span style={{ minWidth: 0, flex: 1 }}><span className="t-body" style={{ display: 'block', overflowWrap: 'anywhere' }}>{i.labelFr}</span><span className="t-foot c2">{kg(i.weightG)} · {i.volL} L</span></span>
                <select aria-label={`Zone de ${i.labelFr}`} value={i.zone} onChange={(e) => { const z = e.target.value as Zone; kitSet((d) => { d.items.find((x) => x.id === i.id)!.zone = z; }); packChange(); }} className="l-input" style={{ width: 150, minHeight: 44, padding: '0 10px' }} data-testid={`zsel-${i.id}`}>
                  {ZONES.map((z) => <option key={z.id} value={z.id}>{z.label}{zoneAvailable(z.id, k.pack) ? '' : ' (module absent)'}</option>)}
                </select>
              </div>))}</div>}
        </div>

        <div className="px4 mt3 stack gap2">
          <Button block variant="primary" icon="check" onClick={save} data-testid="pack-save" disabled={k.pack.state === 'saved'}>{k.pack.state === 'saved' ? 'Configuration enregistrée' : 'Enregistrer la configuration'}</Button>
          <Button block variant="secondary" icon="scale" onClick={() => go('pack-weight-analysis')}>Analyser le poids</Button>
        </div>
      </div>
    </div>
  );
}
