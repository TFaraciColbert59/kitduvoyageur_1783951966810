'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Check, Link2, Plus, RotateCcw, Sparkles, Trash2, X } from 'lucide-react';
import type { ProfileLink, ProfileSettings } from '@/features/compte/server/compte';
import { ActionPill } from '@/components/ui/ActionPill';
import { DrawerError, DrawerSkeleton } from '@/components/ui/drawer/DrawerShell';
import { fetchJson, initials } from './shared';
import { createClient } from '@/lib/supabase/client';

interface FormState {
  name: string;
  handle: string;
  bio: string;
  location: string;
  avatarUrl: string;
  coverUrl: string;
  links: ProfileLink[];
  visibility: 'public' | 'prive';
}

function toForm(profile: ProfileSettings): FormState {
  return {
    name: profile.name,
    handle: profile.handle,
    bio: profile.bio,
    location: profile.location,
    avatarUrl: profile.avatarUrl ?? '',
    coverUrl: profile.coverUrl ?? '',
    links: profile.links.length > 0 ? profile.links : [],
    visibility: profile.visibility,
  };
}

const HANDLE_MIN = 3;

/** Ajoute `https://` à un lien saisi sans schéma ; renvoie `null` si ce n'est pas une adresse web. */
function normalizeUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function completeness(form: FormState): { percent: number; missing: string[] } {
  const checks: Array<{ label: string; ok: boolean }> = [
    { label: 'Ajouter une photo de profil', ok: Boolean(form.avatarUrl.trim()) },
    { label: 'Renseigner ton nom', ok: Boolean(form.name.trim()) },
    { label: 'Choisir un handle', ok: Boolean(form.handle.trim()) },
    { label: 'Écrire une bio', ok: Boolean(form.bio.trim()) },
    { label: 'Indiquer ton massif', ok: Boolean(form.location.trim()) },
    { label: 'Ajouter une photo de couverture', ok: Boolean(form.coverUrl.trim()) },
    { label: 'Ajouter un lien', ok: form.links.some((link) => link.url.trim()) },
  ];
  const done = checks.filter((check) => check.ok).length;
  return {
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter((check) => !check.ok).map((check) => check.label).slice(0, 3),
  };
}

export function EditProfilePane() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);

  const query = useQuery({
    queryKey: ['compte', 'profile'],
    queryFn: () => fetchJson<ProfileSettings>('/api/compte/compte/profile'),
    staleTime: 20_000,
  });

  useEffect(() => {
    if (query.data) setForm(toForm(query.data));
  }, [query.data]);

  const stats = useMemo(() => (form ? completeness(form) : { percent: 0, missing: [] }), [form]);

  if (query.isLoading) return <DrawerSkeleton />;
  if (query.isError || !query.data || !form) {
    return <DrawerError onRetry={() => void query.refetch()} />;
  }

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  };

  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(query.data));
  const handleError =
    form.handle.length > 0 && form.handle.length < HANDLE_MIN ? `Au moins ${HANDLE_MIN} caractères.` : null;
  const linkErrors = form.links.map((link) =>
    link.url.trim() && !normalizeUrl(link.url) ? 'Adresse web invalide.' : null,
  );
  const invalid = !form.name.trim() || !form.handle.trim() || Boolean(handleError) || linkErrors.some(Boolean);

  const uploadPhoto = async (file: File | undefined, key: 'avatarUrl' | 'coverUrl') => {
    if (!file || !query.data) return;
    setBusy(true);
    setMessage(null);
    try {
      const extension = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      const stamp = `${key === 'avatarUrl' ? 'avatar' : 'cover'}-${Date.now()}.${extension}`;
      const candidatePaths = [
        `${query.data.id}/${stamp}`,
        `community-posts/${query.data.id}/${stamp}`,
        `profiles/${query.data.id}/${stamp}`,
      ];
      const supabase = createClient();
      let uploadedPath: string | null = null;
      let lastError: unknown = null;
      for (const path of candidatePaths) {
        const { error } = await supabase.storage.from('carnet-media').upload(path, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: file.type || 'image/jpeg',
        });
        if (!error) {
          uploadedPath = path;
          break;
        }
        lastError = error;
      }
      if (!uploadedPath) {
        throw lastError instanceof Error ? lastError : new Error('Envoi de la photo impossible');
      }
      const { data: publicUrl } = supabase.storage.from('carnet-media').getPublicUrl(uploadedPath);
      set(key, publicUrl.publicUrl);
      setMessage({ text: 'Photo prête, appuie sur Enregistrer.', tone: 'ok' });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Envoi de la photo impossible', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    if (query.data) setForm(toForm(query.data));
    setMessage(null);
  };

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const baseline = toForm(query.data);
      const patchBody: Record<string, unknown> = {};
      if (form.name !== baseline.name) patchBody.name = form.name;
      if (form.handle !== baseline.handle) patchBody.handle = form.handle;
      if (form.bio !== baseline.bio) patchBody.bio = form.bio;
      if (form.location !== baseline.location) patchBody.location = form.location;
      if (form.avatarUrl !== baseline.avatarUrl) patchBody.avatarUrl = form.avatarUrl || null;
      if (form.coverUrl !== baseline.coverUrl) patchBody.coverUrl = form.coverUrl || null;
      if (JSON.stringify(form.links) !== JSON.stringify(baseline.links)) {
        patchBody.links = form.links
          .filter((link) => link.url.trim())
          .map((link) => ({ ...link, url: normalizeUrl(link.url) ?? link.url.trim() }));
      }
      if (form.visibility !== baseline.visibility) patchBody.visibility = form.visibility;

      const updated = await fetchJson<ProfileSettings>('/api/compte/compte/profile', {
        method: 'PATCH',
        body: JSON.stringify(patchBody),
      });
      queryClient.setQueryData(['compte', 'profile'], updated);
      setForm(toForm(updated));
      setMessage({ text: 'Profil enregistré', tone: 'ok' });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('lkdv:compte-profile-updated', { detail: updated }));
        const showIsland = (window as unknown as { __lkdvShowIsland?: (title: string, sub?: string) => void }).__lkdvShowIsland;
        showIsland?.('Profil enregistré', `@${updated.handle}`);
      }
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Enregistrement impossible', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="lkdv-compte-pane lkdv-compte-edit">
      <section className={`lkdv-compte-edit-hero${form.coverUrl ? ' has-cover' : ''}`}>
        {form.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="lkdv-compte-edit-cover" src={form.coverUrl} alt="" loading="lazy" />
        ) : null}
        <div className="lkdv-compte-edit-hero-tools">
          <PhotoPill label={form.coverUrl ? 'Changer la couverture' : 'Choisir une couverture'} disabled={busy} onFile={(file) => void uploadPhoto(file, 'coverUrl')} />
          {form.coverUrl ? <ActionPill label="Retirer la couverture" icon={<X />} onClick={() => set('coverUrl', '')} /> : null}
        </div>
        <div className="lkdv-compte-edit-preview">
          <div className="lkdv-compte-edit-avatar-wrapper">
            <div className="lkdv-compte-edit-avatar">
              {form.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.avatarUrl} alt="" loading="lazy" />
              ) : (
                <span aria-hidden="true">{initials(form.name || 'LKDV')}</span>
              )}
            </div>
            {form.avatarUrl ? (
              <ActionPill className="lkdv-compte-edit-avatar-clear" label="Retirer la photo" icon={<X />} onClick={() => set('avatarUrl', '')} />
            ) : null}
            <PhotoPill
              small
              label={form.avatarUrl ? 'Changer la photo' : 'Choisir une photo'}
              disabled={busy}
              onFile={(file) => void uploadPhoto(file, 'avatarUrl')}
            />
          </div>
          <div>
            <b>{form.name || 'Ton nom'}</b>
            <small>@{form.handle || 'handle'}</small>
            {form.location ? <span>{form.location}</span> : null}
          </div>
          <div className="lkdv-compte-ring" aria-label={`Profil complété à ${stats.percent} %`}>
            <svg viewBox="0 0 36 36" aria-hidden="true">
              <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(23,43,36,.1)" strokeWidth="3" />
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="#3D7A52"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${(stats.percent / 100) * 94.2} 94.2`}
                transform="rotate(-90 18 18)"
              />
            </svg>
            <b>{stats.percent}%</b>
          </div>
        </div>
      </section>

      {stats.missing.length > 0 ? (
        <section className="lkdv-compte-suggestions">
          <b>
            <Sparkles size={14} aria-hidden="true" /> Complète ton profil
          </b>
          <ul>
            {stats.missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="lkdv-compte-form">
        <section className="lkdv-compte-form-group">
          <div className="lkdv-compte-group-title">Identité</div>
          <label>
            <span>Nom affiché</span>
            <input
              value={form.name}
              onChange={(event) => set('name', event.target.value)}
              maxLength={80}
              autoComplete="name"
              enterKeyHint="next"
            />
          </label>
          <label>
            <span>Handle</span>
            <div className="lkdv-compte-prefix">
              <span aria-hidden="true">@</span>
              <input
                value={form.handle}
                onChange={(event) => set('handle', event.target.value.replace(/[^a-zA-Z0-9._-]/g, ''))}
                maxLength={24}
                placeholder="ton_handle"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={Boolean(handleError)}
                enterKeyHint="next"
              />
            </div>
            {handleError ? <small className="lkdv-compte-field-error" role="alert">{handleError}</small> : null}
          </label>
          <label>
            <span>Bio · {form.bio.length}/160</span>
            <textarea
              value={form.bio}
              onChange={(event) => set('bio', event.target.value)}
              maxLength={160}
              rows={3}
              placeholder="Ton massif, ton style de sortie, ce que tu cherches…"
            />
          </label>
        </section>

        <section className="lkdv-compte-form-group">
          <div className="lkdv-compte-group-title">Localisation & Visibilité</div>
          <label>
            <span>Massif / région</span>
            <input value={form.location} onChange={(event) => set('location', event.target.value)} maxLength={80} />
          </label>
          <label>
            <span>Visibilité</span>
            <select value={form.visibility} onChange={(event) => set('visibility', event.target.value as 'public' | 'prive')}>
              <option value="public">Public</option>
              <option value="prive">Privé (sur invitation)</option>
            </select>
          </label>
        </section>

        <section className="lkdv-compte-form-group">
          <div className="lkdv-compte-links">
            <div className="lkdv-compte-links-head">
              <span className="lkdv-compte-group-title" style={{ margin: 0, padding: 0 }}>Liens · {form.links.length}/3</span>
              {form.links.length < 3 ? (
                <button
                  type="button"
                  className="lkdv-compte-link"
                  onClick={() => set('links', [...form.links, { label: '', url: '' }])}
                >
                  <Plus size={13} aria-hidden="true" /> Ajouter
                </button>
              ) : null}
            </div>
            {form.links.length === 0 ? (
              <p className="lkdv-compte-empty-line">
                <Link2 size={13} aria-hidden="true" /> Aucun lien : ajoute ton carnet, ton club ou ton site.
              </p>
            ) : (
              form.links.map((link, index) => (
                <div key={index} className="lkdv-compte-link-row">
                  <input
                    value={link.label}
                    onChange={(event) => {
                      const next = [...form.links];
                      next[index] = { ...next[index], label: event.target.value };
                      set('links', next);
                    }}
                    placeholder="Libellé"
                    maxLength={40}
                    aria-label={`Libellé du lien ${index + 1}`}
                  />
                  <input
                    value={link.url}
                    onChange={(event) => {
                      const next = [...form.links];
                      next[index] = { ...next[index], url: event.target.value };
                      set('links', next);
                    }}
                    placeholder="https://…"
                    maxLength={300}
                    inputMode="url"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-invalid={Boolean(linkErrors[index])}
                    aria-label={`URL du lien ${index + 1}`}
                  />
                  <button
                    type="button"
                    className="lkdv-compte-link-remove"
                    onClick={() => set('links', form.links.filter((_, position) => position !== index))}
                    aria-label={`Supprimer le lien ${index + 1}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                  {linkErrors[index] ? (
                    <small className="lkdv-compte-field-error" role="alert">{linkErrors[index]}</small>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {message ? (
        <p className={`lkdv-compte-inline-status ${message.tone}`} role="status">
          {message.text}
        </p>
      ) : dirty ? (
        <p className="lkdv-compte-inline-status" role="status">
          Modifications non enregistrées
        </p>
      ) : null}

      <div className="lkdv-compte-savebar">
        {dirty ? <ActionPill label="Annuler" icon={<RotateCcw />} onClick={reset} disabled={busy} /> : null}
        <ActionPill
          tone="primary"
          label={busy ? 'Enregistrement…' : 'Enregistrer'}
          icon={<Check />}
          busy={busy}
          onClick={() => void save()}
          disabled={invalid || !dirty}
        />
      </div>

    </div>
  );
}

/** Pilule appareil photo posée sur l'image : le champ fichier reste natif. */
function PhotoPill({ label, disabled, small = false, onFile }: { label: string; disabled?: boolean; small?: boolean; onFile: (file: File | undefined) => void }) {
  return (
    <label className={`lkdv-apill lkdv-compte-photo-pill${small ? ' is-small' : ''}`} aria-label={label} title={label} data-disabled={disabled || undefined}>
      <Camera aria-hidden="true" />
      <input
        type="file"
        accept="image/*"
        aria-label={label}
        disabled={disabled}
        onChange={(event) => {
          onFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
    </label>
  );
}

export default EditProfilePane;
