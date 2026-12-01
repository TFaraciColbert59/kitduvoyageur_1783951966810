"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { messagingService } from '../services/messagingService';
import type { Conversation } from '../types/messaging.types';
import { createClient } from '@/lib/supabase/client';

const CACHE_PREFIX = 'lkdv:messagerie:conversations:';
const CACHE_TS_PREFIX = 'lkdv:messagerie:conversations_ts:';
const CACHE_FRESH_MS = 15_000;
const inFlightFetchByUser = new Map<string, Promise<Conversation[]>>();

/** Liste mise en cache : le fil s'affiche immédiatement au retour sur l'écran,
 *  puis se rafraîchit en tâche de fond. */
function readCache(userId: string | undefined): Conversation[] {
  if (!userId || typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(`${CACHE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Conversation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isCacheFresh(userId: string | undefined): boolean {
  if (!userId || typeof window === 'undefined') return false;
  try {
    const ts = Number(window.sessionStorage.getItem(`${CACHE_TS_PREFIX}${userId}`) || 0);
    return ts > 0 && Date.now() - ts < CACHE_FRESH_MS;
  } catch {
    return false;
  }
}

function writeCache(userId: string | undefined, data: Conversation[]) {
  if (!userId || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(`${CACHE_PREFIX}${userId}`, JSON.stringify(data));
    window.sessionStorage.setItem(`${CACHE_TS_PREFIX}${userId}`, String(Date.now()));
  } catch {
    /* quota ou mode privé : le cache est un bonus, jamais un prérequis */
  }
}

export function useConversations(userId: string | undefined) {
  const [conversations, setConversations] = useState<Conversation[]>(() => readCache(userId));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialLoadKeyRef = useRef<string | null>(null);

  const fetchConversations = useCallback(async (force = false) => {
    if (!userId) {
      setConversations([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      let req = !force ? inFlightFetchByUser.get(userId) : undefined;
      if (!req) {
        req = messagingService.getConversations(userId).finally(() => {
          if (inFlightFetchByUser.get(userId) === req) {
            inFlightFetchByUser.delete(userId);
          }
        });
        inFlightFetchByUser.set(userId, req);
      }
      const data = await req;
      setConversations(data);
      writeCache(userId, data);
      setError(null);
    } catch (err: unknown) {
      console.error('Failed to fetch conversations:', err);
      setError('Impossible de charger vos conversations.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      initialLoadKeyRef.current = null;
      setConversations([]);
      setLoading(false);
      return;
    }
    if (initialLoadKeyRef.current === userId) {
      return;
    }
    initialLoadKeyRef.current = userId;
    // `userId` arrive du serveur : dès qu'il est là, on peint la liste
    // mémorisée avant même la requête réseau.
    const cached = readCache(userId);
    if (cached.length > 0) {
      setConversations((prev) => (prev.length > 0 ? prev : cached));
      if (isCacheFresh(userId)) {
        setLoading(false);
        return;
      }
    }
    void fetchConversations(false);
  }, [fetchConversations, userId]);

  // Realtime subscription for conversation updates and unread counts (différé hors premier rendu)
  useEffect(() => {
    if (!userId) return;

    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    const timer = window.setTimeout(() => {
      const channelName = `user-conversations-${userId}-${Math.random().toString(36).substring(2, 7)}`;
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'conversation_members',
            filter: `user_id=eq.${userId}`,
          },
          () => {
            void fetchConversations(true);
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'conversations',
          },
          () => {
            void fetchConversations(true);
          }
        )
        .subscribe();
    }, 1200);

    return () => {
      window.clearTimeout(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [userId, fetchConversations]);

  const refreshConversations = useCallback(() => fetchConversations(true), [fetchConversations]);

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);

  return {
    conversations,
    loading,
    error,
    totalUnread,
    refreshConversations,
  };
}
