/**
 * HomeScreen.jsx
 * Entry point of the ear training app.
 * Loads streak, session count, and phase from storage, then displays them.
 */

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button.jsx'
import Spinner from '../components/Spinner.jsx'
import IntervalIntroModal from '../components/IntervalIntroModal.jsx'
import PhaseProgress from '../components/PhaseProgress.jsx'
import { getSessionsForStreakCalc, getRecentSessions } from '../storage/sessionStore.js'
import { getSetting, saveSetting } from '../storage/settingsStore.js'
import { getIntervalsForPhase } from '../logic/intervals.js'
import { calculateStreak } from '../storage/streakUtils.js'
import styles from './HomeScreen.module.css'

// ── Phase 1 intro sequence ────────────────────────────────────────────────────
// Shown once before the user's very first session to introduce the basics.

const PHASE1_INTRO = [
  {
    intervalId:  'root',
    displayName: 'Root (Unison)',
    description: '0 semitones — the same note played twice',
    song:        'My Girl (The Temptations) — the opening riff repeats the same note',
  },
  {
    intervalId:  'perfect_fourth',
    displayName: 'Perfect 4th',
    description: '5 semitones — strong and familiar',
    song:        'Here Comes the Bride',
  },
  {
    intervalId:  'perfect_fifth',
    displayName: 'Perfect 5th',
    description: '7 semitones — powerful and open',
    song:        'Star Wars theme',
  },
]

// ── Phase labels ──────────────────────────────────────────────────────────────

const PHASE_LABELS = {
  1:  'Phase 1: Basics',
  2:  'Phase 2: Tritone',
  3:  'Phase 3: Major 3rds',
  4:  'Phase 4: Minor 3rds',
  5:  'Phase 5: Major 6ths',
  6:  'Phase 6: Minor 6ths',
  7:  'Phase 7: Major 2nds',
  8:  'Phase 8: Minor 2nds',
  9:  'Phase 9: Major 7ths',
  10: 'Phase 10: Minor 7ths',
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const navigate = useNavigate()

  const [loading, setLoading]           = useState(true)
  const [streak, setStreak]             = useState(0)
  const [sessionCount, setSessionCount] = useState(0)
  const [phase, setPhase]               = useState(1)
  const [introStep, setIntroStep]       = useState(null)  // null = hidden, 0/1/2 = which interval
  const [recentSessions, setRecentSessions]         = useState([])
  const [allIntervalsActive, setAllIntervalsActive] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const [sessionDates, allSessions, currentPhase, activeIds] = await Promise.all([
          getSessionsForStreakCalc(),
          getRecentSessions(1000),
          getSetting('currentPhase', 1),
          getSetting('activeIntervalIds', null),
        ])

        if (cancelled) return

        const resolvedPhase    = Number(currentPhase) || 1
        const phaseIntervalIds = getIntervalsForPhase(resolvedPhase).map(i => i.id)
        const activeIntervalIds = Array.isArray(activeIds) && activeIds.length > 0
          ? activeIds
          : phaseIntervalIds
        const allActive = phaseIntervalIds.every(id => activeIntervalIds.includes(id))

        const dates = sessionDates.map(s => s.date)
        setStreak(calculateStreak(dates))
        setSessionCount(allSessions.length)
        setPhase(resolvedPhase)
        setAllIntervalsActive(allActive)
        // Keep the 10 most recent for phase progress display
        setRecentSessions(allSessions.slice(0, 10))
      } catch (err) {
        console.warn('[HomeScreen] failed to load stats:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [])

  return (
    <>
    <div className={styles.screen}>
      <div className={styles.inner}>

        {/* ── Header ── */}
        <header className={styles.header}>
          <a
            href="https://members.pentatonicway.com/"
            className={styles.dashboardLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            ← Back to Dashboard
          </a>
          <h1 className={styles.appName}>
            Pentatonic Way<br />
            <span>Ear Trainer</span>
          </h1>
          <span className={styles.phaseLabel} data-testid="phase-label">
            {PHASE_LABELS[phase]}
          </span>
        </header>

        {/* ── Loading spinner ── */}
        {loading && (
          <div className={styles.spinnerWrap} data-testid="home-loading-spinner">
            <Spinner size="md" label="Loading stats" />
          </div>
        )}

        {/* ── Stats ── */}
        <div className={styles.stats}>
          {/* Streak */}
          <div className={`${styles.stat} ${styles.statStreak}`}>
            {loading ? (
              <>
                <div className={`${styles.skeleton} ${styles.skeletonValue}`} aria-hidden="true" />
                <div className={`${styles.skeleton} ${styles.skeletonLabel}`} aria-hidden="true" />
              </>
            ) : (
              <>
                <div className={styles.statValue} data-testid="streak-value">
                  🔥 {streak}
                </div>
                <div className={styles.statLabel}>Day Streak</div>
              </>
            )}
          </div>

          {/* Sessions */}
          <div className={styles.stat}>
            {loading ? (
              <>
                <div className={`${styles.skeleton} ${styles.skeletonValue}`} aria-hidden="true" />
                <div className={`${styles.skeleton} ${styles.skeletonLabel}`} aria-hidden="true" />
              </>
            ) : (
              <>
                <div className={styles.statValue} data-testid="session-count">
                  {sessionCount}
                </div>
                <div className={styles.statLabel}>Sessions</div>
              </>
            )}
          </div>
        </div>

        {/* ── Phase progress ── */}
        <PhaseProgress
          sessions={recentSessions}
          currentPhase={phase}
          allIntervalsActive={allIntervalsActive}
        />

        {/* ── Actions ── */}
        <div className={styles.actions}>
          <Button
            label="Start Session"
            variant="primary"
            onClick={async () => {
              const seen = await getSetting('hasSeenPhase1Intro', false)
              if (!seen && phase === 1) {
                setIntroStep(0)
              } else {
                navigate('/session')
              }
            }}
          />
          <Button
            label="My Progress"
            variant="secondary"
            onClick={() => navigate('/analytics')}
          />
          <Button
            label="Settings"
            variant="secondary"
            onClick={() => navigate('/settings')}
          />
        </div>

      </div>
    </div>

    {/* ── Phase 1 interval intro sequence ─────────────────────────────── */}
    {introStep !== null && introStep < PHASE1_INTRO.length && (
      <IntervalIntroModal
        key={PHASE1_INTRO[introStep].intervalId}
        isOpen={true}
        intervalId={PHASE1_INTRO[introStep].intervalId}
        displayName={PHASE1_INTRO[introStep].displayName}
        description={PHASE1_INTRO[introStep].description}
        song={PHASE1_INTRO[introStep].song}
        onStart={async () => {
          const nextStep = introStep + 1
          if (nextStep < PHASE1_INTRO.length) {
            setIntroStep(nextStep)
          } else {
            await saveSetting('hasSeenPhase1Intro', true)
            setIntroStep(null)
            navigate('/session')
          }
        }}
        stepLabel={`${introStep + 1} of ${PHASE1_INTRO.length}`}
        startLabel={introStep < PHASE1_INTRO.length - 1 ? 'Next →' : 'Start Session'}
      />
    )}
    </>
  )
}
