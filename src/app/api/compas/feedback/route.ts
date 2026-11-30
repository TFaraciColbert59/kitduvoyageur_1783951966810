import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import {
  applyBrainFeedback,
  createColdStartLearningState,
  LINUCB_DIM,
} from '@/features/compas/v6/brain/onlineLearner';
import type { UserLearningState } from '@/features/compas/v6/brain/types';

export const runtime = 'nodejs';

const feedbackSchema = z.object({
  tripId: z.string().uuid().optional().nullable(),
  hikeSessionId: z.string().uuid().optional().nullable(),
  dayNumber: z.number().int().min(1).max(365).optional(),
  eventType: z.enum([
    'step_completed',
    'step_edited',
    'step_skipped',
    'plan_b_triggered',
    'booking_confirmed',
    'carnet_rated',
    'telemetry_calibrated',
    'gear_incident',
    'variant_chosen',
  ]),
  contextVector: z
    .array(z.number().min(0).max(1))
    .length(LINUCB_DIM)
    .optional()
    .default(() => Array.from({ length: LINUCB_DIM }, () => 0.5)),
  rejectedContextVector: z.array(z.number().min(0).max(1)).length(LINUCB_DIM).optional(),
  reward: z.number().min(-1).max(1).optional().default(0.35),
  predictedDurationSec: z.number().int().positive().optional(),
  observedDurationSec: z.number().int().positive().optional(),
  slopeBucket: z.enum(['up', 'down', 'mixed']).optional(),
  packKg: z.number().min(0).max(40).optional(),
  gpsNoiseFiltered: z.boolean().optional(),
  outingMetrics: z
    .object({
      distanceKm: z.number().min(0).max(500),
      elevGainM: z.number().min(0).max(20000),
      movingS: z.number().int().positive().max(86400 * 7),
      rpe: z.number().min(1).max(10).optional(),
      sport: z.string().max(40).optional(),
      gearWearPoints: z.number().min(0).max(100).optional(),
      equivalentKm: z.number().min(0).max(1000).optional(),
    })
    .optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * POST /api/compas/feedback
 * Enregistre un signal implicite ou explicite et met à jour en ligne (0 €) :
 * - Calibration biomécanique Kalman 1D
 * - Préférences contextuelles LinUCB + Bradley-Terry
 * - Garde anti-drift automatique
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Payload JSON invalide.' }, { status: 400 });
  }

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Événement de rétroaction invalide.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentification requise.' }, { status: 401 });
  }

  const existingRow = await supabase
    .from('compas_user_learning_state')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()
    .then((r) => r.data as Record<string, unknown> | null, () => null);

  const currentState: UserLearningState = existingRow
    ? {
        solverVersion: String(existingRow.solver_version ?? 'brain-v6.1'),
        paceUpFactor: Number(existingRow.pace_up_factor ?? 1.0),
        paceUpVar: Number(existingRow.pace_up_var ?? 0.04),
        paceDownFactor: Number(existingRow.pace_down_factor ?? 1.0),
        paceDownVar: Number(existingRow.pace_down_var ?? 0.04),
        packSensitivity: Number(existingRow.pack_sensitivity ?? 1.0),
        calibrationSessionsCount: Number(existingRow.calibration_sessions_count ?? 0),
        linucbAInv: Array.isArray(existingRow.linucb_a_inv)
          ? (existingRow.linucb_a_inv as number[][])
          : [],
        linucbB: Array.isArray(existingRow.linucb_b) ? (existingRow.linucb_b as number[]) : [],
        linucbUpdatesCount: Number(existingRow.linucb_updates_count ?? 0),
        recentEtaMaeRatio: Number(existingRow.recent_eta_mae_ratio ?? 0.08),
      }
    : createColdStartLearningState();

  const { nextState, driftRollbackTriggered } = applyBrainFeedback(currentState, parsed.data);

  const mergedMetadata: Record<string, unknown> = {
    ...(parsed.data.metadata ?? {}),
    ...(parsed.data.outingMetrics ? { outingMetrics: parsed.data.outingMetrics } : {}),
  };

  // Persistance atomique tolérante (si la migration n'est pas encore appliquée en local)
  await Promise.all([
    supabase
      .from('compas_user_learning_state')
      .upsert(
        {
          user_id: user.id,
          solver_version: nextState.solverVersion,
          pace_up_factor: nextState.paceUpFactor,
          pace_up_var: nextState.paceUpVar,
          pace_down_factor: nextState.paceDownFactor,
          pace_down_var: nextState.paceDownVar,
          pack_sensitivity: nextState.packSensitivity,
          calibration_sessions_count: nextState.calibrationSessionsCount,
          linucb_a_inv: nextState.linucbAInv,
          linucb_b: nextState.linucbB,
          linucb_updates_count: nextState.linucbUpdatesCount,
          recent_eta_mae_ratio: nextState.recentEtaMaeRatio,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .then(() => undefined, () => undefined),
    supabase
      .from('compas_feedback_events')
      .insert({
        user_id: user.id,
        trip_id: parsed.data.tripId ?? null,
        hike_session_id: parsed.data.hikeSessionId ?? null,
        event_type: parsed.data.eventType,
        context_vector: parsed.data.contextVector,
        reward: parsed.data.reward,
        predicted_duration_sec: parsed.data.predictedDurationSec ?? null,
        observed_duration_sec: parsed.data.observedDurationSec ?? null,
        metadata: mergedMetadata,
      })
      .then(() => undefined, () => undefined),
    // Boucle retour Chantier 2B : synchronise aussi la fraîcheur du profil de performance
    parsed.data.outingMetrics && parsed.data.outingMetrics.distanceKm >= 0.5
      ? supabase
          .from('user_performance_profiles')
          .update({ updated_at: new Date().toISOString() })
          .eq('user_id', user.id)
          .then(() => undefined, () => undefined)
      : Promise.resolve(),
  ]);

  return NextResponse.json({
    ok: true,
    driftRollbackTriggered,
    gearWearPoints: parsed.data.outingMetrics?.gearWearPoints ?? null,
    learningState: {
      paceUpFactor: nextState.paceUpFactor,
      paceDownFactor: nextState.paceDownFactor,
      packSensitivity: nextState.packSensitivity,
      calibrationSessionsCount: nextState.calibrationSessionsCount,
      linucbUpdatesCount: nextState.linucbUpdatesCount,
      recentEtaMaeRatio: nextState.recentEtaMaeRatio,
    },
  });
}
