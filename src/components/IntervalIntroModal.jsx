/**
 * IntervalIntroModal.jsx
 * Shown when a new phase unlocks. Introduces the new interval with:
 *   - Interval name and semitone description
 *   - A reference song to help remember it
 *   - A "Hear It" button that plays the interval
 *   - A "Start Session" button that begins practice
 */

import { useState, useCallback } from 'react'
import Modal   from './Modal.jsx'
import Button  from './Button.jsx'
import styles  from './IntervalIntroModal.module.css'
import audioEngine, { setSoundType } from '../audio/audioEngine.js'
import * as Tone from 'tone'
import { getSetting }    from '../storage/settingsStore.js'

// ── Interval reference data ────────────────────────────────────────────────────
// Root note C4 = 261.63 Hz. Each semitone multiplies by 2^(1/12).
const C4 = 261.63
function hz(semitones) {
  return C4 * Math.pow(2, semitones / 12)
}

const INTERVAL_INFO = {
  root: {
    description: '0 semitones — the same note played twice',
    song: 'My Girl (The Temptations) — the opening riff repeats the same note',
    semitones: 0,
  },
  perfect_fourth: {
    description: '5 semitones — strong and familiar',
    song: 'Here Comes the Bride',
    semitones: 5,
  },
  perfect_fifth: {
    description: '7 semitones — powerful and open',
    song: 'Star Wars theme',
    semitones: 7,
  },
  tritone: {
    description: '6 semitones — exactly half an octave',
    song: 'The Simpsons theme',
    semitones: 6,
  },
  major_third: {
    description: '4 semitones — bright and happy',
    song: 'When the Saints Go Marching In',
    semitones: 4,
  },
  minor_third: {
    description: '3 semitones — dark and melancholic',
    song: 'Smoke on the Water (Deep Purple)',
    semitones: 3,
  },
  major_sixth: {
    description: '9 semitones — warm and open',
    song: 'My Way (Frank Sinatra)',
    semitones: 9,
  },
  minor_sixth: {
    description: '8 semitones — bittersweet',
    song: 'The Entertainer (Scott Joplin)',
    semitones: 8,
  },
  major_second: {
    description: '2 semitones — a simple step up',
    song: 'Happy Birthday',
    semitones: 2,
  },
  minor_second: {
    description: '1 semitone — tense and suspenseful',
    song: 'Jaws theme',
    semitones: 1,
  },
  major_seventh: {
    description: '11 semitones — bright and yearning',
    song: 'Take On Me (A-ha)',
    semitones: 11,
  },
  minor_seventh: {
    description: '10 semitones — soulful and bluesy',
    song: 'Somewhere (West Side Story)',
    semitones: 10,
  },
}

// ── Component ──────────────────────────────────────────────────────────────────

export default function IntervalIntroModal({ isOpen, intervalId, displayName, description: descriptionProp, song: songProp, onStart, stepLabel, startLabel = 'Start Session' }) {
  const [playing, setPlaying] = useState(false)

  const builtIn = INTERVAL_INFO[intervalId] ?? {}
  const info = {
    description: descriptionProp ?? builtIn.description,
    song:        songProp        ?? builtIn.song,
    semitones:   builtIn.semitones ?? 0,
  }
  // For phase-1 intervals not in INTERVAL_INFO, we still allow the modal to show
  const hasAudio = builtIn.semitones !== undefined

  const handleHearIt = useCallback(async () => {
    if (playing || !hasAudio) return
    setPlaying(true)

    try {
      // Resume AudioContext first — must happen inside a user gesture handler
      await Tone.start()

      // Initialise audio if not already ready
      if (!audioEngine.isReady()) {
        const soundType = await getSetting('soundType', 'acoustic')
        setSoundType(soundType)
        await audioEngine.init()
      }
      audioEngine.playSequential(hz(0), hz(info.semitones))
    } catch (err) {
      console.warn('[IntervalIntroModal] audio error:', err)
    }

    // Re-enable button after the interval has had time to play (~3.5s)
    setTimeout(() => setPlaying(false), 3500)
  }, [playing, info])

  if (!displayName) return null

  return (
    <Modal isOpen={isOpen} onClose={onStart}>
      <div className={styles.content} data-testid="unlock-modal-body">

        {stepLabel
          ? <div className={styles.badge}>Introducing Interval {stepLabel}</div>
          : <div className={styles.badge}>New Interval Unlocked!</div>
        }

        <h2 className={styles.title}>{displayName}</h2>
        <p className={styles.description}>{info.description}</p>

        <div className={styles.songCard}>
          <span className={styles.songIcon}>🎵</span>
          <div>
            <p className={styles.songLabel}>Remember it by</p>
            <p className={styles.songName}>{info.song}</p>
          </div>
        </div>

        {hasAudio && (
          <button
            className={`${styles.hearBtn} ${playing ? styles.playing : ''}`}
            onClick={handleHearIt}
            disabled={playing}
            aria-label={`Hear the ${displayName} interval`}
          >
            {playing ? '♪ Playing…' : '▶ Hear It'}
          </button>
        )}

        <Button
          label={startLabel}
          variant="primary"
          onClick={onStart}
        />

      </div>
    </Modal>
  )
}
