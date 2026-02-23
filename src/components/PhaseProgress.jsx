/**
 * PhaseProgress.jsx
 * Shows how many qualifying sessions the user has completed
 * toward unlocking the next phase.
 *
 * Props:
 *   sessions      — recent sessions array (newest first), each with { score, total, phase }
 *   currentPhase  — the user's current phase number
 *   maxPhase      — the maximum phase (default 10)
 */

import styles from './PhaseProgress.module.css'
import { PHASE_MASTERY_THRESHOLD, PHASE_MASTERY_SESSIONS } from '../logic/phaseProgression.js'

export default function PhaseProgress({ sessions = [], currentPhase = 1, maxPhase = 10, allIntervalsActive = true }) {
  // Already at max phase — nothing to show
  if (currentPhase >= maxPhase) {
    return (
      <div className={styles.wrap} data-testid="phase-progress">
        <p className={styles.complete}>🏆 All phases complete!</p>
      </div>
    )
  }

  // Count qualifying sessions for the current phase (newest first)
  const phaseSessions = sessions.filter(s => (s.phase ?? 1) === currentPhase)
  const qualifyingCount = Math.min(
    phaseSessions.filter(s => s.total > 0 && s.score / s.total >= PHASE_MASTERY_THRESHOLD).length,
    PHASE_MASTERY_SESSIONS
  )

  const pct = Math.round((qualifyingCount / PHASE_MASTERY_SESSIONS) * 100)
  const nextPhase = currentPhase + 1

  return (
    <div className={styles.wrap} data-testid="phase-progress">
      <div className={styles.header}>
        <span className={styles.label}>Progress to Phase {nextPhase}</span>
        <span className={styles.count} data-testid="phase-progress-count">
          {qualifyingCount} / {PHASE_MASTERY_SESSIONS} sessions
        </span>
      </div>
      <div className={styles.track} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className={styles.fill}
          style={{ width: `${pct}%` }}
        />
      </div>
      {allIntervalsActive
        ? <p className={styles.hint}>
            Score {Math.round(PHASE_MASTERY_THRESHOLD * 100)}%+ in {PHASE_MASTERY_SESSIONS - qualifyingCount} more session{PHASE_MASTERY_SESSIONS - qualifyingCount !== 1 ? 's' : ''} to unlock
          </p>
        : <p className={styles.warning}>
            ⚠ Activate all intervals in Settings to unlock the next phase
          </p>
      }
    </div>
  )
}
