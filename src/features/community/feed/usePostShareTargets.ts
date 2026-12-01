'use client';

import { useCallback, useEffect, useState } from 'react';

export interface ShareConversation {
  id: string;
  title?: string | null;
  name?: string | null;
  type?: 'direct' | 'group' | string;
  avatar_url?: string | null;
}

const SHARE_TARGETS_TIMEOUT_MS = 4_000;

export function usePostShareTargets(userId?: string) {
  const [conversations, setConversations] = useState<ShareConversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setConversations([]);
      setLoading(false);
      setError(null);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, SHARE_TARGETS_TIMEOUT_MS);

    setLoading(true);
    setError(null);
    fetch('/api/compte/share-post', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          if (!cancelled) {
            setConversations([]);
            setError(response.status === 401 ? 'unauthenticated' : 'unavailable');
          }
          return;
        }
        const data = await response.json().catch(() => null);
        if (!cancelled) {
          setConversations(Array.isArray(data?.conversations) ? data.conversations : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setConversations([]);
          setError('timeout');
        }
      })
      .finally(() => {
        clearTimeout(timeoutId);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [userId]);

  const send = useCallback(async (postId: string, conversationId: string) => {
    if (!postId || !conversationId) return false;
    setSending(conversationId);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SHARE_TARGETS_TIMEOUT_MS);
    try {
      const response = await fetch('/api/compte/share-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, conversationId }),
        signal: controller.signal,
      });
      return response.ok;
    } catch {
      return false;
    } finally {
      clearTimeout(timeoutId);
      setSending(null);
    }
  }, []);

  return { conversations, loading, error, sending, send };
}

export default usePostShareTargets;
