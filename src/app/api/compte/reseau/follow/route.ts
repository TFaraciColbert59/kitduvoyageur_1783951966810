import { z } from 'zod';
import { requireUser } from '@/lib/api/requireUser';
import { fail, ok } from '@/lib/api/respond';
import { invalidateUserCache } from '@/lib/perf/userMemo';
import { followUser, readReseauError, unfollowUser } from '@/features/compte/server/reseau';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z.object({ userId: z.string().uuid() });

function followFailure(error: unknown): ReturnType<typeof fail> {
  switch (readReseauError(error, 'follow_failed')) {
    case 'authentication_required':
      return fail('unauthorized', 'Session requise.');
    case 'target_not_found':
      return fail('not_found', 'Profil inconnu.');
    case 'self':
      return fail('conflict', 'Impossible de se suivre soi-même.');
    case 'blocked':
      return fail('conflict', 'Ce profil n’est pas disponible.');
    case 'follow_request_closed':
      return fail('conflict', 'Cette demande de suivi est déjà close.');
    default:
      return fail('server', 'Impossible de suivre ce profil.');
  }
}

function unfollowFailure(error: unknown): ReturnType<typeof fail> {
  switch (readReseauError(error, 'unfollow_failed')) {
    case 'authentication_required':
      return fail('unauthorized', 'Session requise.');
    case 'target_not_found':
      return fail('not_found', 'Profil inconnu.');
    default:
      return fail('server', 'Impossible de retirer ce profil.');
  }
}

function isMissingRpcError(error: unknown): boolean {
  const cause = error instanceof Error ? (error as { cause?: unknown }).cause : error;
  if (!cause || typeof cause !== 'object') return false;
  const code = String((cause as { code?: unknown }).code ?? '');
  const message = String((cause as { message?: unknown }).message ?? '').toLowerCase();
  return (
    code === '42883' ||
    code === 'PGRST202' ||
    message.includes('could not find the function') ||
    message.includes('does not exist')
  );
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail('not_found', 'Profil inconnu.');
  if (parsed.data.userId === auth.user.id) return fail('conflict', 'Impossible de se suivre soi-même.');
  try {
    // L'acteur est celui du JWT côté RPC : la route ne transmet que la cible.
    const status = await followUser(auth.supabase, parsed.data.userId);
    // Les vues acteur mises en cache ne doivent pas resservir un état
    // antérieur après la mutation.
    invalidateUserCache(auth.user.id);
    return ok(status);
  } catch (error) {
    if (isMissingRpcError(error) && typeof auth.supabase?.from === 'function') {
      const { error: insertErr } = await auth.supabase
        .from('user_follows')
        .upsert(
          { follower_id: auth.user.id, following_id: parsed.data.userId },
          { onConflict: 'follower_id,following_id' }
        );
      if (!insertErr) {
        invalidateUserCache(auth.user.id);
        return ok({ status: 'following' });
      }
    }
    return followFailure(error);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail('not_found', 'Profil inconnu.');
  try {
    await unfollowUser(auth.supabase, parsed.data.userId);
    invalidateUserCache(auth.user.id);
    return ok({ status: 'unfollowed' });
  } catch (error) {
    if (isMissingRpcError(error) && typeof auth.supabase?.from === 'function') {
      const { error: delErr } = await auth.supabase
        .from('user_follows')
        .delete()
        .eq('follower_id', auth.user.id)
        .eq('following_id', parsed.data.userId);
      if (!delErr) {
        await auth.supabase
          .from('follow_requests')
          .delete()
          .eq('requester_id', auth.user.id)
          .eq('target_id', parsed.data.userId)
          .in('status', ['pending', 'accepted']);
        invalidateUserCache(auth.user.id);
        return ok({ status: 'unfollowed' });
      }
    }
    return unfollowFailure(error);
  }
}
