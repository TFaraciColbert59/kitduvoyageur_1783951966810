"use client";

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { MessagesScreen } from '@/components/messaging/MessagesScreen';
import GuestAuthCard from '@/components/shell/GuestAuthCard';
import { useKeyboardInset } from '@/features/messaging/hooks/useKeyboardInset';

/**
 * `/messagerie` — écran de la grammaire Compte.
 *
 * Le shell, la carte, la zone basse et la barre basse viennent de
 * `MessagesScreen` (verre Liquid Glass v8). La page ne porte que l'état
 * d'authentification et l'encart clavier.
 */
export default function MessageriePage() {
  const { user, profile, loading: authLoading } = useAuth();
  const keyboardInset = useKeyboardInset();

  return (
    <div style={{ ['--kb-inset' as string]: `${keyboardInset}px` }}>
      {authLoading && !user ? (
        <div
          aria-busy="true"
          aria-label="Chargement de la messagerie"
          style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 16 }}
        >
          <h1 className="sr-only">Messages</h1>
          <div className="msk-phone" aria-hidden="true">
            <div className="msk-top" />
            <div className="msk-card">
              <div className="msk-search" />
              {[0, 1, 2, 3, 4].map((i) => (
                <div className="msk-row" key={i}>
                  <span className="msk-ico round" />
                  <span className="msk-lines">
                    <span className="msk-line w70" />
                    <span className="msk-line w45" />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : !user ? (
        <GuestAuthCard
          title="Votre messagerie voyageur"
          description="Échangez avec vos compagnons de route, vos clubs et vos groupes de sortie en vous connectant."
          nextPath="/messagerie"
          secondaryHref="/communaute"
          secondaryLabel="Retour à la communauté"
        />
      ) : (
        <MessagesScreen
          currentUserId={user.id}
          currentUserProfile={
            profile
              ? {
                  id: profile.id,
                  full_name: profile.full_name,
                  avatar_url: profile.avatar_url,
                  username: profile.username,
                }
              : null
          }
        />
      )}
    </div>
  );
}
