import type { BrainFeedbackEvent, UserLearningState } from './types';

export const BRAIN_SOLVER_VERSION = 'brain-v6.1';
export const LINUCB_DIM = 16;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function identityMatrix(dim: number, scale = 1): number[][] {
  return Array.from({ length: dim }, (_, i) =>
    Array.from({ length: dim }, (_, j) => (i === j ? scale : 0))
  );
}

function zeroVector(dim: number): number[] {
  return Array.from({ length: dim }, () => 0);
}

/**
 * Initialise un état d'apprentissage Cold-Start (Palier 0) à partir du profil déclaré.
 * Régularisation forte lambda = 5.0 pour ne pas sur-réagir aux premières sorties.
 */
export function createColdStartLearningState(params?: {
  level?: 'debut' | 'regulier' | 'aguerri';
  profile?: 'touriste' | 'polyvalent' | 'aventurier';
}): UserLearningState {
  const lambda = 5.0;
  const invLambda = 1 / lambda;
  const b = zeroVector(LINUCB_DIM);
  // Priors populationnels légers (cold-start)
  if (params?.profile === 'aventurier') {
    b[0] = 0.8; // intensité D+
    b[1] = 0.9; // ratio sentier
    b[2] = 0.7; // isolement / bivouac
  } else if (params?.profile === 'touriste') {
    b[3] = 0.9; // confort nuitée
    b[5] = 0.8; // richesse culturelle
  } else {
    b[1] = 0.4;
    b[3] = 0.4;
  }

  return {
    solverVersion: BRAIN_SOLVER_VERSION,
    paceUpFactor: params?.level === 'aguerri' ? 0.92 : params?.level === 'debut' ? 1.15 : 1.0,
    paceUpVar: 0.04,
    paceDownFactor: params?.level === 'aguerri' ? 0.94 : params?.level === 'debut' ? 1.12 : 1.0,
    paceDownVar: 0.04,
    packSensitivity: 1.0,
    calibrationSessionsCount: 0,
    linucbAInv: identityMatrix(LINUCB_DIM, invLambda),
    linucbB: b,
    linucbUpdatesCount: 0,
    recentEtaMaeRatio: 0.08,
  };
}

/** Normalise une matrice/vecteur LinUCB éventuellement vides (ex. ligne SQL neuve). */
function ensureLinUcbMatrices(state: UserLearningState): { aInv: number[][]; b: number[] } {
  const validA =
    Array.isArray(state.linucbAInv) &&
    state.linucbAInv.length === LINUCB_DIM &&
    Array.isArray(state.linucbAInv[0]) &&
    state.linucbAInv[0].length === LINUCB_DIM;
  const validB = Array.isArray(state.linucbB) && state.linucbB.length === LINUCB_DIM;
  return {
    aInv: validA ? state.linucbAInv.map((row) => [...row]) : identityMatrix(LINUCB_DIM, 0.2),
    b: validB ? [...state.linucbB] : zeroVector(LINUCB_DIM),
  };
}

function matVecMul(M: number[][], v: number[]): number[] {
  const out = new Array<number>(M.length);
  for (let i = 0; i < M.length; i++) {
    let sum = 0;
    const row = M[i];
    for (let j = 0; j < v.length; j++) sum += row[j] * v[j];
    out[i] = sum;
  }
  return out;
}

function dot(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

/** Calcule le vecteur de poids courant w_hat = A^{-1} b. */
export function computeLinUcbWeights(state: UserLearningState): number[] {
  const { aInv, b } = ensureLinUcbMatrices(state);
  return matVecMul(aInv, b);
}

/**
 * Score LinUCB d'une variante candidate x in R^16 :
 * Score(x) = w_hat^T x + alpha * sqrt(x^T A^{-1} x)
 */
export function scoreVariantLinUcb(
  state: UserLearningState,
  contextVector: number[],
  alpha = 0.35
): number {
  const x = contextVector.slice(0, LINUCB_DIM);
  while (x.length < LINUCB_DIM) x.push(0);
  const { aInv, b } = ensureLinUcbMatrices(state);
  const w = matVecMul(aInv, b);
  const mean = dot(w, x);
  const aInvX = matVecMul(aInv, x);
  const variance = Math.max(0, dot(x, aInvX));
  return Number((mean + alpha * Math.sqrt(variance)).toFixed(4));
}

/** Mise à jour Kalman 1D sur un scalaire d'allure. */
function kalmanStep1D(
  theta: number,
  variance: number,
  observation: number,
  processNoiseQ = 0.0025,
  obsNoiseR = 0.025
): { theta: number; variance: number } {
  const predVar = variance + processNoiseQ;
  const gain = predVar / (predVar + obsNoiseR);
  const nextTheta = clamp(theta + gain * (observation - theta), 0.6, 1.65);
  const nextVar = Math.max(0.004, (1 - gain) * predVar);
  return {
    theta: Number(nextTheta.toFixed(4)),
    variance: Number(nextVar.toFixed(5)),
  };
}

/**
 * Mise à jour Sherman-Morrison O(d^2) de A^{-1} et b pour LinUCB :
 * A_new^{-1} = A^{-1} - (A^{-1} x x^T A^{-1}) / (1 + x^T A^{-1} x)
 */
function shermanMorrisonUpdate(
  aInv: number[][],
  b: number[],
  x: number[],
  reward: number
): { aInv: number[][]; b: number[] } {
  const aInvX = matVecMul(aInv, x);
  const denom = 1 + Math.max(0, dot(x, aInvX));
  const nextAInv = aInv.map((row, i) =>
    row.map((val, j) => Number((val - (aInvX[i] * aInvX[j]) / denom).toFixed(6)))
  );
  const nextB = b.map((val, i) => Number((val + reward * x[i]).toFixed(6)));
  return { aInv: nextAInv, b: nextB };
}

/**
 * Applique un événement de rétroaction (Kalman 1D + LinUCB + Bradley-Terry + garde anti-drift).
 * 100 % déterministe, 0 € strict, exécutable en < 1 ms.
 */
export function applyBrainFeedback(
  current: UserLearningState,
  event: BrainFeedbackEvent
): {
  nextState: UserLearningState;
  driftRollbackTriggered: boolean;
} {
  let paceUpFactor = current.paceUpFactor;
  let paceUpVar = current.paceUpVar;
  let paceDownFactor = current.paceDownFactor;
  let paceDownVar = current.paceDownVar;
  let packSensitivity = current.packSensitivity;
  let calibrationSessionsCount = current.calibrationSessionsCount;
  let recentEtaMaeRatio = current.recentEtaMaeRatio;

  // 1. Calibration biomécanique Kalman 1D (filtrée anti-bruit)
  if (
    event.predictedDurationSec != null &&
    event.observedDurationSec != null &&
    event.predictedDurationSec > 300 &&
    event.observedDurationSec > 300 &&
    event.gpsNoiseFiltered !== false
  ) {
    const rawRatio = event.observedDurationSec / event.predictedDurationSec;
    // Rejet des outliers manifestes (ex. GPS laissé allumé en voiture ou pause oubliée)
    if (rawRatio >= 0.5 && rawRatio <= 1.85) {
      const obs = clamp(rawRatio, 0.6, 1.65);
      const absErr = Math.abs(obs - 1);
      recentEtaMaeRatio = Number((0.75 * recentEtaMaeRatio + 0.25 * absErr).toFixed(4));

      if (event.slopeBucket === 'up' || event.slopeBucket === 'mixed' || !event.slopeBucket) {
        const up = kalmanStep1D(paceUpFactor, paceUpVar, obs);
        paceUpFactor = up.theta;
        paceUpVar = up.variance;
      }
      if (event.slopeBucket === 'down' || event.slopeBucket === 'mixed' || !event.slopeBucket) {
        const down = kalmanStep1D(paceDownFactor, paceDownVar, obs);
        paceDownFactor = down.theta;
        paceDownVar = down.variance;
      }
      if (event.packKg != null && event.packKg >= 9) {
        const packObs = clamp(1 + (obs - 1) * 0.5, 0.7, 1.5);
        packSensitivity = Number((0.8 * packSensitivity + 0.2 * packObs).toFixed(4));
      }
      calibrationSessionsCount += 1;
    }
  }

  // Une mesure d'allure n'est pas une préférence, même si le client
  // a inclus un reward. Préserver le classement sur les événements télémétriques.
  let { aInv, b } = ensureLinUcbMatrices(current);
  const learnsPreference = event.eventType !== 'telemetry_calibrated';
  if (learnsPreference) {
    const x = event.contextVector.slice(0, LINUCB_DIM);
    while (x.length < LINUCB_DIM) x.push(0);
    const reward = clamp(event.reward, -1, 1);

    const updated = shermanMorrisonUpdate(aInv, b, x, reward);
    aInv = updated.aInv;
    b = updated.b;

    // 3. Mise à jour comparative Bradley-Terry si une variante a été choisie face à une autre
    if (event.rejectedContextVector && event.rejectedContextVector.length > 0) {
      const xRej = event.rejectedContextVector.slice(0, LINUCB_DIM);
      while (xRej.length < LINUCB_DIM) xRej.push(0);
      const diff = x.map((v, i) => v - xRej[i]);
      const w = matVecMul(aInv, b);
      const probWin = 1 / (1 + Math.exp(-clamp(dot(w, diff), -6, 6)));
      const btStep = 0.25 * (1 - probWin);
      b = b.map((val, i) => Number((val + btStep * diff[i]).toFixed(6)));
    }
  }

  // 4. Garde anti-drift : si la MAE d'ETA dérive > 22 % après >= 5 sessions, amortissement vers 1.0
  let driftRollbackTriggered = false;
  if (calibrationSessionsCount > current.calibrationSessionsCount && calibrationSessionsCount >= 5 && recentEtaMaeRatio > 0.22) {
    driftRollbackTriggered = true;
    paceUpFactor = Number((0.5 * paceUpFactor + 0.5).toFixed(4));
    paceDownFactor = Number((0.5 * paceDownFactor + 0.5).toFixed(4));
    paceUpVar = 0.04;
    paceDownVar = 0.04;
  }

  return {
    driftRollbackTriggered,
    nextState: {
      solverVersion: BRAIN_SOLVER_VERSION,
      paceUpFactor,
      paceUpVar,
      paceDownFactor,
      paceDownVar,
      packSensitivity,
      calibrationSessionsCount,
      linucbAInv: aInv,
      linucbB: b,
      linucbUpdatesCount: current.linucbUpdatesCount + (learnsPreference ? 1 : 0),
      recentEtaMaeRatio,
    },
  };
}
