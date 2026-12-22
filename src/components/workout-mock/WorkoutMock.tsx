import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import {
  BUILT_INS,
  CALORIES,
  EXERCISES,
  FOOD_TODAY,
  TARGETS,
  PROGRAM,
  WEIGH_INS,
  WORKOUTS,
  completedOn,
  dayLabel,
  exerciseHistory,
  repsLabel,
  resolveDay,
  type DayId,
  type ExerciseId,
  type FoodItem,
  type Meal,
} from './data'
import FOODS from './foods.json'
import SWAPS from './swaps.json'
import s from './WorkoutMock.module.css'

// An interactive mock of the Workout app, drawn at the phone's own size
// (402 × 874 points) and scaled to fit its frame. It follows the app's design
// tokens and demo data. It is not the app: inputs that would write data show a
// short note instead.

const W = 402
const H = 874

type Tab = 'train' | 'food' | 'body'
type Route =
  | { name: 'home' }
  | { name: 'program'; week: number }
  | { name: 'history'; exercise: ExerciseId; week: number }
  | { name: 'player'; day: DayId; week: number }
  | { name: 'generate' }
  | { name: 'custom'; index: number }

type Custom = { name: string; days: number; rule: string }
type FoodDay = { meal: Meal; items: FoodItem[] }[]

/* ---------------- icons: 24px grid, 2px stroke, round caps ---------------- */

function Icon({ d, size = 24, fill = false }: { d: string; size?: number; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        d={d}
        fill={fill ? 'currentColor' : 'none'}
        stroke={fill ? 'none' : 'currentColor'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
const I = {
  dumbbell: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10',
  food: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2 1.5-3 4-3 7 0 2 1 3 3 3',
  body: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.4M12 16h.01',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
  swap: 'M4 8h15m0 0-4-4m4 4-4 4M20 16H5m0 0 4-4m-4 4 4 4',
  expand: 'M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5',
  prev: 'M6 5v14M19 5l-9 7 9 7Z',
  next: 'M18 5v14M5 5l9 7-9 7Z',
  play: 'M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z',
  pause: 'M7 5h3.5v14H7ZM13.5 5H17v14h-3.5Z',
  chevDown: 'M7 10l5 5 5-5',
}

function StatusBar() {
  return (
    <div className={s.status} aria-hidden="true">
      <span>9:41</span>
      <svg viewBox="0 0 66 14" width="66" height="14">
        <rect x="0" y="9" width="3" height="5" rx="1" fill="currentColor" />
        <rect x="5" y="6" width="3" height="8" rx="1" fill="currentColor" />
        <rect x="10" y="3" width="3" height="11" rx="1" fill="currentColor" />
        <rect x="15" y="0" width="3" height="14" rx="1" fill="currentColor" />
        <path d="M24 5.2a10 10 0 0 1 13 0l-1.6 1.7a7.6 7.6 0 0 0-9.8 0Zm3.2 3.4a5.4 5.4 0 0 1 6.6 0L30.5 12Z" fill="currentColor" />
        <rect x="41.5" y="1" width="21" height="12" rx="3.5" fill="none" stroke="currentColor" strokeOpacity=".4" />
        <rect x="43.5" y="3" width="17" height="8" rx="2" fill="currentColor" />
        <path d="M64 5v4a2 2 0 0 0 0-4Z" fill="currentColor" fillOpacity=".4" />
      </svg>
    </div>
  )
}

function Btn({
  children,
  onClick,
  variant = 'secondary',
  className,
  label,
}: {
  children: ReactNode
  onClick: () => void
  variant?: 'primary' | 'secondary' | 'dashed' | 'link' | 'linkMuted'
  className?: string
  label?: string
}) {
  return (
    <button type="button" className={`${s.btn} ${s[variant]} ${className ?? ''}`} onClick={onClick} aria-label={label}>
      {children}
    </button>
  )
}

/* ---------------- train ---------------- */

function Home({
  go,
  note,
  settings,
  newProgram,
  customs,
}: {
  go: (r: Route) => void
  note: () => void
  settings: () => void
  newProgram: () => void
  customs: Custom[]
}) {
  return (
    <div className={s.page}>
      <div className={s.titleRow}>
        <p className={s.display}>Workout</p>
        <Btn onClick={settings}>Settings</Btn>
      </div>
      <p className={s.eyebrow}>Programs</p>
      <p className={s.hint}>Swipe left or long-press a program to copy it.</p>
      {customs.map((c, i) => (
        <button type="button" key={`${c.name}-${i}`} className={`${s.card} ${s.programCard}`} onClick={() => go({ name: 'custom', index: i })}>
          <span className={s.cardHead}>
            <span className={s.cardTitle}>{c.name}</span>
            <span className={s.tag}>Custom</span>
          </span>
          <span className={s.cardMeta}>
            {c.days} {c.days === 1 ? 'day' : 'days'} · 5 weeks
          </span>
        </button>
      ))}
      <button type="button" className={`${s.card} ${s.programCard}`} onClick={() => go({ name: 'program', week: 4 })}>
        <span className={s.cardHead}>
          <span className={s.cardTitle}>{PROGRAM.name}</span>
          <span className={s.tag}>Custom</span>
        </span>
        <span className={s.cardMeta}>
          2 days · 6 weeks · {PROGRAM.description}
        </span>
      </button>
      {BUILT_INS.map((p) => (
        <button type="button" key={p.name} className={`${s.card} ${s.programCard}`} onClick={note}>
          <span className={s.cardHead}>
            <span className={s.cardTitle}>{p.name}</span>
            <span className={s.tag}>Built-in</span>
          </span>
          <span className={s.cardMeta}>{p.meta}</span>
        </button>
      ))}
      <Btn variant="dashed" onClick={newProgram}>
        + New program
      </Btn>
      <Btn variant="dashed" onClick={() => go({ name: 'generate' })}>
        + Generate a program
      </Btn>
      <div className={s.card}>
        <div className={s.cardHead}>
          <p className={s.eyebrow}>History</p>
          <Btn variant="link" className={s.inkLink} onClick={() => go({ name: 'history', exercise: 'bench', week: 4 })}>
            By exercise ›
          </Btn>
        </div>
        <p className={s.hint}>Tap a workout to see its log. Swipe left to delete it.</p>
        {WORKOUTS.map((w) => (
          <button
            type="button"
            key={w.date}
            className={s.histRow}
            onClick={() => go({ name: 'history', exercise: w.day === 'upper' ? 'bench' : 'squat', week: w.week })}
          >
            <span>
              {w.date} · {w.day === 'upper' ? 'Upper' : 'Lower'} · W{w.week}
            </span>
            <span className={s.muted}>Complete ›</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function Program({ week, setWeek, go, back, note }: { week: number; setWeek: (w: number) => void; go: (r: Route) => void; back: () => void; note: () => void }) {
  return (
    <div className={s.page}>
      <div className={s.navRow}>
        <Btn onClick={back}>‹ Programs</Btn>
        <span className={s.navRight}>
          <Btn onClick={note}>Delete</Btn>
          <Btn onClick={note}>Edit</Btn>
        </span>
      </div>
      <p className={s.display}>{PROGRAM.name}</p>
      <p className={s.sub}>{PROGRAM.description}</p>
      <p className={s.sub}>2 days · 6 weeks · deload week 6</p>
      <div className={s.pills} role="radiogroup" aria-label="Week">
        {Array.from({ length: PROGRAM.weeks }, (_, i) => i + 1).map((w) => {
          const done = w <= 3
          return (
            <button
              type="button"
              role="radio"
              aria-checked={w === week}
              key={w}
              className={`${s.pill} ${w === week ? s.pillOn : ''}`}
              onClick={() => setWeek(w)}
            >
              {done && <Icon d={I.check} size={15} />}
              Week {w}
              {w === PROGRAM.deloadWeek && ' · deload'}
            </button>
          )
        })}
      </div>
      {PROGRAM.days.map((day) => {
        const slots = resolveDay(day.id, week)
        const done = completedOn(day.id, week)
        const deload = week === PROGRAM.deloadWeek
        return (
          <div key={day.id} className={s.card}>
            <div className={s.cardHead}>
              <span className={s.dayTitle}>{day.name}</span>
              <span className={s.muted}>~{deload ? day.deloadMinutes : day.minutes} min</span>
            </div>
            {done && (
              <div className={s.cardHead}>
                <span className={s.done}>
                  <Icon d={I.check} size={16} /> Complete · {done}
                </span>
                <Btn variant="link" className={s.inkLink} onClick={() => go({ name: 'history', exercise: day.slots[0].exercise, week })}>
                  View log ›
                </Btn>
              </div>
            )}
            {slots.map((sl) => (
              <button
                type="button"
                key={sl.exercise}
                className={s.slotLine}
                onClick={() => go({ name: 'history', exercise: sl.exercise, week })}
              >
                {EXERCISES[sl.exercise]} · {sl.setCount} × {repsLabel(sl.reps)}
                {sl.rirValue !== undefined && ` @RIR${sl.rirValue}`}
              </button>
            ))}
            <Btn
              variant={done ? 'linkMuted' : 'link'}
              className={s.startLink}
              onClick={() => go({ name: 'player', day: day.id, week })}
            >
              {done ? `Do ${day.name} again ›` : `Start ${day.name} ›`}
            </Btn>
          </div>
        )
      })}
    </div>
  )
}

function History({ exercise, back, onPick }: { exercise: ExerciseId; back: () => void; onPick: (e: ExerciseId) => void }) {
  const list = exerciseHistory(exercise)
  const top = list.reduce((a, b) => (b.sets[0].weight > a.sets[0].weight ? b : a), list[0])
  const others = (Object.keys(EXERCISES) as ExerciseId[]).filter((e) => e !== exercise)
  return (
    <div className={s.page}>
      <div className={s.navRow}>
        <Btn onClick={back}>‹ Back</Btn>
      </div>
      <p className={s.display}>{EXERCISES[exercise]}</p>
      <p className={s.sub}>
        {list.length} workouts · heaviest {top.sets[0].weight} lb × {top.sets[0].reps} on {top.date}
      </p>
      {list.map((h) => (
        <div key={h.date} className={s.card}>
          <div className={s.cardHead}>
            <span className={s.histDate}>{h.date}</span>
            <span className={s.muted}>
              {h.day} · W{h.week}
            </span>
          </div>
          <p className={s.eyebrow}>{h.sets.length} sets</p>
          {h.sets.map((set, i) => (
            <p key={i} className={s.setLine}>
              Set {i + 1} · {set.weight} lb × {set.reps}
              {set.rir !== undefined && ` · RIR ${set.rir}`}
            </p>
          ))}
        </div>
      ))}
      <p className={s.eyebrow}>Other exercises</p>
      <div className={s.pills}>
        {others.map((e) => (
          <button type="button" key={e} className={s.pill} onClick={() => onPick(e)}>
            {EXERCISES[e].replace(' - Medium Grip', '')}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---------------- player ---------------- */

type Step =
  | { kind: 'work'; exercise: ExerciseId; set: number; of: number; reps: string; rir?: number; rest: number; block: number }
  | { kind: 'rest'; seconds: number; nextExercise: ExerciseId; nextSet: number }

function buildSteps(day: DayId, week: number): Step[] {
  const steps: Step[] = []
  let block = 0
  const slots = resolveDay(day, week)
  slots.forEach((sl, si) => {
    for (let i = 0; i < sl.setCount; i++) {
      block += 1
      steps.push({
        kind: 'work',
        exercise: sl.exercise,
        set: i + 1,
        of: sl.setCount,
        reps: repsLabel(sl.reps),
        rir: sl.rirValue,
        rest: sl.restSeconds,
        block,
      })
      const last = si === slots.length - 1 && i === sl.setCount - 1
      if (!last) {
        const nextEx = i < sl.setCount - 1 ? sl.exercise : slots[si + 1].exercise
        const nextSet = i < sl.setCount - 1 ? i + 2 : 1
        steps.push({ kind: 'rest', seconds: sl.restSeconds, nextExercise: nextEx, nextSet })
      }
    }
  })
  return steps
}

// Start and finish frames from the app's exercise library (free-exercise-db,
// public domain). Bench and press are self-hosted; the rest load from the same
// source the app uses. The row has no photos in the app either.
const RAW = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises'
const PHOTOS: Partial<Record<ExerciseId, [string, string]>> = {
  bench: ['/media/workout/exercises/bench-0.jpg', '/media/workout/exercises/bench-1.jpg'],
  press: ['/media/workout/exercises/press-0.jpg', '/media/workout/exercises/press-1.jpg'],
  squat: [`${RAW}/Barbell_Squat/0.jpg`, `${RAW}/Barbell_Squat/1.jpg`],
  rdl: [`${RAW}/Romanian_Deadlift/0.jpg`, `${RAW}/Romanian_Deadlift/1.jpg`],
  curl: [`${RAW}/Lying_Leg_Curls/0.jpg`, `${RAW}/Lying_Leg_Curls/1.jpg`],
}

/** Start frame fading to the finish frame and back, like the app's hero. */
function PhotoHero({ exercise }: { exercise: ExerciseId }) {
  const frames = PHOTOS[exercise]
  if (!frames) return null
  return (
    <div className={s.hero} aria-hidden="true">
      <img className={s.frame} src={frames[0]} alt="" decoding="async" />
      <img className={`${s.frame} ${s.frameFinish}`} src={frames[1]} alt="" decoding="async" />
      <div className={s.heroShade} />
    </div>
  )
}

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.max(0, sec) % 60).padStart(2, '0')}`

function Ring({ size, stroke, progress, kind }: { size: number; stroke: number; progress: number; kind: 'work' | 'rest' }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <svg className={s.ring} width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" className={kind === 'work' ? s.trackWork : s.trackRest} strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        className={kind === 'work' ? s.arcWork : s.arcRest}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(1, Math.max(0, progress)))}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  )
}

function Player({ day, week, end, note }: { day: DayId; week: number; end: () => void; note: () => void }) {
  const steps = useMemo(() => buildSteps(day, week), [day, week])
  const blocks = steps.filter((x) => x.kind === 'work').length
  const [i, setI] = useState(0)
  const [running, setRunning] = useState(false)
  // Like the app: time comes from timestamps, not from counting ticks.
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const [pausedAt, setPausedAt] = useState<number | null>(() => Date.now())
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!running) return
    const t = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(t)
  }, [running])

  const [sheet, setSheet] = useState<'none' | 'log' | 'swap'>('none')
  const [swaps, setSwaps] = useState<Partial<Record<ExerciseId, string>>>({})
  const [logs, setLogs] = useState<Record<number, SetLog>>({})
  const nameOf = (e: ExerciseId) => swaps[e] ?? EXERCISES[e]
  const swipe = useSwipeUp(() => setSheet('log'))

  const step = steps[i]
  const elapsed = Math.max(0, ((pausedAt ?? now) - startedAt) / 1000)
  const finished = i >= steps.length

  const goTo = useCallback(
    (n: number) => {
      const t = Date.now()
      // Moving on from a work step logs it at its target, as the app does.
      if (n > i && steps[i]?.kind === 'work') setLogs((l) => (l[i]?.status ? l : { ...l, [i]: { ...l[i], status: 'done' } }))
      setI(n)
      setStartedAt(t)
      setNow(t)
      setPausedAt(running ? null : t)
    },
    [running, i, steps],
  )

  // A rest that runs out moves on by itself.
  useEffect(() => {
    if (step?.kind === 'rest' && running && elapsed >= step.seconds) goTo(i + 1)
  }, [elapsed, step, running, goTo, i])

  const toggle = () => {
    const t = Date.now()
    if (running) {
      setPausedAt(t)
      setRunning(false)
    } else {
      if (pausedAt !== null) setStartedAt((st) => st + (t - pausedAt))
      setPausedAt(null)
      setNow(t)
      setRunning(true)
    }
  }

  const dayName = day === 'upper' ? 'Upper' : 'Lower'

  if (finished) {
    return (
      <div className={`${s.page} ${s.finished}`}>
        <p className={s.eyebrowLime}>Done</p>
        <p className={s.display}>{dayName} complete</p>
        <p className={s.sub}>In the app, the sets you logged are saved now. This mock keeps nothing.</p>
        <Btn variant="primary" className={s.big} onClick={end}>
          Back to the block
        </Btn>
      </div>
    )
  }

  const current = step.kind === 'work' ? step : (steps[i - 1] as Extract<Step, { kind: 'work' }>)
  // As in the app, the photo sits behind work steps only. A swapped-in
  // exercise has no photo in this mock.
  const photo = step.kind === 'work' && !swaps[step.exercise]

  return (
    <div className={s.player}>
      {photo && <PhotoHero key={current.exercise} exercise={current.exercise} />}
      <div className={s.playerHead}>
        <Btn onClick={end}>End</Btn>
        <div className={s.playerTitle}>
          <span className={s.playerDay}>
            {dayName} <Icon d={I.chevDown} size={16} />
          </span>
          <span className={s.playerMeta}>
            Block {current.block} of {blocks} · Week {week}
          </span>
        </div>
        <Btn onClick={() => setSheet('swap')} className={s.iconBtn} label="Swap exercise">
          <Icon d={I.swap} />
        </Btn>
      </div>

      <div className={s.playerBody}>
        {step.kind === 'work' ? (
          <>
            <div className={s.workHead}>
              <div>
                <p className={s.eyebrowLime}>Work</p>
                <p className={s.exercise}>{nameOf(step.exercise)}</p>
              </div>
              <span className={s.setOf}>
                Set {step.set} of {step.of}
              </span>
            </div>
            <div className={s.ringWrap} style={{ width: 248, height: 248 }}>
              <Ring size={248} stroke={14} progress={0.22 + Math.min(elapsed / 40, 1) * 0.78} kind="work" />
              <div className={s.ringText}>
                <span className={s.timer}>{step.reps}</span>
                <span className={s.ringUnit}>reps</span>
                {step.rir !== undefined && <span className={s.rirChip}>RIR {step.rir}</span>}
              </div>
            </div>
            <p className={s.then}>Then {fmt(step.rest)} rest</p>
          </>
        ) : (
          <>
            <div className={`${s.workHead} ${s.restHead}`}>
              <div>
                <p className={s.eyebrowBlue}>Rest</p>
                <p className={s.exercise}>
                  Next: {nameOf(step.nextExercise)} · set {step.nextSet}
                </p>
              </div>
            </div>
            <div className={s.ringWrap} style={{ width: 272, height: 272 }}>
              <Ring size={272} stroke={10} progress={1 - elapsed / step.seconds} kind="rest" />
              <div className={s.ringText}>
                <span className={`${s.timer} ${s.timerRest}`} role="timer" aria-live="off">
                  {fmt(Math.ceil(step.seconds - elapsed))}
                </span>
              </div>
            </div>
            <p className={s.then}>{running ? 'Resting' : 'Rest paused'}</p>
          </>
        )}

        <div className={s.transport}>
          <button type="button" className={s.round} onClick={() => goTo(Math.max(0, i - 1))} aria-label="Previous step" disabled={i === 0}>
            <Icon d={I.prev} size={22} />
          </button>
          <button
            type="button"
            className={`${s.round} ${s.playBtn} ${step.kind === 'rest' ? s.playRest : ''}`}
            onClick={toggle}
            aria-label={running ? 'Pause' : 'Play'}
          >
            <Icon d={running ? I.pause : I.play} size={30} fill />
          </button>
          <button type="button" className={s.round} onClick={() => goTo(i + 1)} aria-label="Next step">
            <Icon d={I.next} size={22} />
          </button>
        </div>
        <p className={s.pausedLabel} aria-live="polite">
          {running ? '' : 'Paused'}
        </p>
      </div>

      <button type="button" className={s.peek} onClick={() => setSheet('log')} {...swipe}>
        <span className={s.grabber} />
        <span className={s.peekRow}>
          <span className={s.muted}>Swipe up to log</span>
          <span className={s.peekName}>{nameOf(current.exercise)}</span>
        </span>
      </button>

      {sheet === 'log' && (
        <LogSheet
          steps={steps}
          index={step.kind === 'work' ? i : i - 1}
          logs={logs}
          setLogs={setLogs}
          nameOf={nameOf}
          note={note}
          onClose={() => setSheet('none')}
          onFinish={() => {
            setSheet('none')
            goTo(steps.length)
          }}
        />
      )}
      {sheet === 'swap' && (
        <SwapSheet
          exercise={current.exercise}
          name={nameOf(current.exercise)}
          onClose={() => setSheet('none')}
          onPick={(name) => {
            setSwaps((sw) => ({ ...sw, [current.exercise]: name === EXERCISES[current.exercise] ? undefined : name }))
            setSheet('none')
          }}
        />
      )}
    </div>
  )
}

type SetLog = { lb?: string; reps?: string; rir?: string; status?: 'done' | 'skipped' }

/** Drag up on an element (pointer or touch) to open what it leads to. */
function useSwipeUp(onUp: () => void) {
  const start = useRef<number | null>(null)
  const check = (y: number) => {
    if (start.current !== null && start.current - y > 24) {
      start.current = null
      onUp()
    }
  }
  return {
    onPointerDown: (e: PointerEvent) => {
      start.current = e.clientY
      e.currentTarget.setPointerCapture?.(e.pointerId)
    },
    onPointerMove: (e: PointerEvent) => check(e.clientY),
    onPointerUp: (e: PointerEvent) => {
      check(e.clientY)
      start.current = null
    },
    onPointerCancel: () => {
      start.current = null
    },
  }
}

function Sheet({
  title,
  label,
  onClose,
  tall,
  children,
  grabber,
}: {
  title?: string
  label?: string
  onClose: () => void
  tall?: boolean
  children: ReactNode
  grabber?: boolean
}) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    panel.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className={s.sheetLayer}>
      <button type="button" className={s.scrim} aria-label="Close" onClick={onClose} />
      <div
        ref={panel}
        tabIndex={-1}
        className={`${s.sheet} ${tall ? s.sheetTall : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={label ?? title}
      >
        {grabber && (
          <button type="button" className={s.grabberBtn} aria-label="Close log" onClick={onClose}>
            <span className={s.grabber} />
          </button>
        )}
        {title && <p className={s.sheetTitle}>{title}</p>}
        {children}
      </div>
    </div>
  )
}

function SetTable({
  rows,
  steps,
  logs,
  setLogs,
  active,
  lastWeight,
}: {
  rows: number[]
  steps: Step[]
  logs: Record<number, SetLog>
  setLogs: (f: (l: Record<number, SetLog>) => Record<number, SetLog>) => void
  active: number
  lastWeight?: number
}) {
  const field = (idx: number, key: 'lb' | 'reps' | 'rir', label: string, placeholder: string) => (
    <input
      className={s.cell}
      inputMode="decimal"
      aria-label={label}
      placeholder={placeholder}
      value={logs[idx]?.[key] ?? ''}
      onChange={(e) => {
        const v = e.target.value
        setLogs((l) => ({ ...l, [idx]: { ...l[idx], [key]: v, status: l[idx]?.status === 'skipped' ? 'skipped' : 'done' } }))
      }}
    />
  )
  return (
    <div className={s.setTable}>
      <div className={s.setHead}>
        <span>Set</span>
        <span>lb</span>
        <span>Reps</span>
        <span>RIR</span>
        <span className={s.setMark} />
      </div>
      {rows.map((idx) => {
        const st = steps[idx] as Extract<Step, { kind: 'work' }>
        const on = idx === active
        const l = logs[idx]
        return (
          <div key={idx} className={`${s.setRowT} ${on ? s.setRowActive : ''}`}>
            <span className={`${s.setNo} ${on ? s.lime : ''}`}>{st.set}</span>
            {field(idx, 'lb', `Set ${st.set} weight`, lastWeight?.toString() ?? '—')}
            {field(idx, 'reps', `Set ${st.set} reps`, st.reps)}
            {field(idx, 'rir', `Set ${st.set} RIR`, st.rir?.toString() ?? '—')}
            <span className={s.setMark}>
              {l?.status === 'done' && <Icon d={I.check} size={18} />}
              {l?.status === 'skipped' && <span className={s.skipped}>skip</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function LogSheet({
  steps,
  index,
  logs,
  setLogs,
  nameOf,
  note,
  onClose,
  onFinish,
}: {
  steps: Step[]
  index: number
  logs: Record<number, SetLog>
  setLogs: (f: (l: Record<number, SetLog>) => Record<number, SetLog>) => void
  nameOf: (e: ExerciseId) => string
  note: () => void
  onClose: () => void
  onFinish: () => void
}) {
  const [view, setView] = useState<'exercise' | 'all'>('exercise')
  const current = steps[index] as Extract<Step, { kind: 'work' }>
  const work = steps.map((x, idx) => ({ x, idx })).filter((r) => r.x.kind === 'work') as { x: Extract<Step, { kind: 'work' }>; idx: number }[]
  const slots: ExerciseId[] = [...new Set(work.map((r) => r.x.exercise))]
  const rowsOf = (e: ExerciseId) => work.filter((r) => r.x.exercise === e).map((r) => r.idx)
  const lastOf = (e: ExerciseId) => exerciseHistory(e)[0]?.sets[0]?.weight
  const done = work.filter((r) => logs[r.idx]?.status === 'done').length
  const skipped = work.filter((r) => logs[r.idx]?.status === 'skipped').length
  const last = lastOf(current.exercise)
  const earlier = slots.slice(0, slots.indexOf(current.exercise))
  const finish = (
    <div className={s.row}>
      <Btn className={`${s.grow} ${s.tall}`} onClick={onFinish}>
        End (partial)
      </Btn>
      <Btn variant="primary" className={`${s.grow14} ${s.tall}`} onClick={onFinish}>
        Complete workout
      </Btn>
    </div>
  )
  return (
    <Sheet label="Log" onClose={onClose} tall grabber>
      <div className={s.row} role="tablist" aria-label="Log view">
        {(['exercise', 'all'] as const).map((v) => (
          <button
            type="button"
            key={v}
            role="tab"
            aria-selected={view === v}
            className={`${s.seg} ${view === v ? s.segOn : ''}`}
            onClick={() => setView(v)}
          >
            {v === 'exercise' ? 'This exercise' : 'Whole workout'}
          </button>
        ))}
      </div>
      {view === 'exercise' ? (
        <div>
          <p className={s.sheetTitle}>{nameOf(current.exercise)}</p>
          <p className={s.muted}>
            Target {current.reps} reps{current.rir !== undefined ? ` · RIR ${current.rir}` : ''}
            {last !== undefined ? ` · last time ${last} lb` : ''}
          </p>
        </div>
      ) : (
        <div>
          <p className={s.sheetTitle}>Workout log</p>
          <p className={s.muted}>
            {done} of {work.length} sets logged{skipped ? ` · ${skipped} skipped` : ''}
          </p>
        </div>
      )}
      <div className={s.sheetBody}>
        {view === 'all' ? (
          <>
            {slots.map((e) => {
              const rows = rowsOf(e)
              const n = rows.filter((r) => logs[r]?.status === 'done').length
              const now = e === current.exercise
              return (
                <div key={e} className={s.slotBlock}>
                  <div className={s.slotHead}>
                    <span className={`${s.setText} ${now ? s.lime : ''}`}>
                      {now ? 'Now · ' : ''}
                      {nameOf(e)}
                    </span>
                    <span className={s.muted}>
                      {n} of {rows.length}
                    </span>
                  </div>
                  <SetTable rows={rows} steps={steps} logs={logs} setLogs={setLogs} active={index} />
                </div>
              )
            })}
            {finish}
          </>
        ) : (
          <>
            <SetTable rows={rowsOf(current.exercise)} steps={steps} logs={logs} setLogs={setLogs} active={index} lastWeight={last} />
            <div className={s.row}>
              <Btn className={s.grow} onClick={note}>
                + Add set
              </Btn>
              <Btn className={s.grow} onClick={() => setLogs((l) => ({ ...l, [index]: { ...l[index], status: 'skipped' } }))}>
                Skip this set
              </Btn>
            </div>
            <div className={s.row}>
              <span className={`${s.muted} ${s.grow}`}>Target reps for this set: {current.reps}</span>
              <Btn onClick={note} label="One fewer rep">
                −
              </Btn>
              <Btn onClick={note} label="One more rep">
                +
              </Btn>
            </div>
            {earlier.length > 0 && (
              <div className={s.earlier}>
                <p className={s.eyebrow}>Earlier this session</p>
                {earlier.map((e) => {
                  const rows = rowsOf(e)
                  const n = rows.filter((r) => logs[r]?.status === 'done').length
                  const sk = rows.filter((r) => logs[r]?.status === 'skipped').length
                  return (
                    <div key={e} className={s.earlierRow}>
                      <span>{nameOf(e)}</span>
                      <span className={s.muted}>
                        {n} of {rows.length}
                        {sk ? ` · ${sk} skipped` : ''}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
            {finish}
          </>
        )}
      </div>
    </Sheet>
  )
}

type Swap = { name: string; tag: 'easier' | 'similar' | 'harder'; meta: string }

function SwapSheet({ exercise, name, onClose, onPick }: { exercise: ExerciseId; name: string; onClose: () => void; onPick: (name: string) => void }) {
  const [q, setQ] = useState('')
  const base = EXERCISES[exercise]
  const list: Swap[] = [
    ...(name !== base ? [{ name: base, tag: 'similar' as const, meta: 'The program’s exercise' }] : []),
    ...((SWAPS as unknown as Record<string, Swap[]>)[exercise] ?? []).filter((c) => c.name !== name),
  ]
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const shown = list.filter((c) => words.every((w) => `${c.name} ${c.meta}`.toLowerCase().includes(w)))
  return (
    <Sheet title={`Swap ${name}`} onClose={onClose} tall>
      <p className={s.muted}>This session only. Change the program in the program editor.</p>
      <input className={s.input} aria-label="Search exercises" placeholder="Search name, muscle or equipment" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className={s.sheetBody}>
        {shown.length === 0 && <p className={s.muted}>No exercises match. This mock lists close matches only.</p>}
        {shown.map((c) => (
          <button type="button" key={c.name} className={s.choice} onClick={() => onPick(c.name)}>
            <span>
              <span className={s.setText}>{c.name}</span>
              <span className={`${s.muted} ${s.small}`}>{c.meta}</span>
            </span>
            {!q && (
              <span className={`${s.eyebrow} ${s.tagSmall} ${c.tag === 'harder' ? s.lime : c.tag === 'easier' ? s.blue : ''}`}>{c.tag}</span>
            )}
          </button>
        ))}
      </div>
      <Btn onClick={onClose}>Cancel</Btn>
    </Sheet>
  )
}

/* ---------------- food ---------------- */

const round1 = (n: number) => Math.round(n * 10) / 10

function Food({ day, onAdd, note, settings }: { day: FoodDay; onAdd: (m: Meal) => void; note: () => void; settings: () => void }) {
  const all = day.flatMap((m) => m.items)
  const sum = (k: 'kcal' | 'protein' | 'fat' | 'carbs') => all.reduce((a, it) => a + it[k], 0)
  const macros = [
    { label: 'Calories', value: Math.round(sum('kcal')), target: TARGETS.kcal, unit: '' },
    { label: 'Protein', value: Math.round(sum('protein')), target: TARGETS.protein, unit: 'g' },
    { label: 'Fat', value: Math.round(sum('fat')), target: TARGETS.fat, unit: 'g' },
    { label: 'Carbs', value: Math.round(sum('carbs')), target: TARGETS.carbs, unit: 'g' },
  ]
  return (
    <div className={s.page}>
      <div className={s.titleRow}>
        <p className={s.display}>Food</p>
        <Btn onClick={settings}>Settings</Btn>
      </div>
      <div className={s.dayNav}>
        <Btn onClick={note} className={s.squareBtn} label="Previous day">
          ‹
        </Btn>
        <span className={s.dayName}>Today</span>
        <Btn onClick={note} className={s.squareBtn} label="Next day">
          ›
        </Btn>
      </div>
      <div className={s.card}>
        {macros.map((m) => (
          <div key={m.label} className={s.macro}>
            <div className={s.macroHead}>
              <span className={s.soft}>{m.label}</span>
              <span>
                {m.value}
                <span className={s.muted}>
                  {' '}
                  / {m.target}
                  {m.unit}
                </span>
              </span>
            </div>
            <div className={s.bar}>
              <span style={{ width: `${Math.min(100, (m.value / m.target) * 100)}%` }} />
            </div>
          </div>
        ))}
        <div className={s.cardHead}>
          <Btn variant="link" onClick={note}>
            Edit targets
          </Btn>
          <Btn variant="link" onClick={note}>
            Micronutrients ›
          </Btn>
        </div>
      </div>
      {day.map((meal) => (
        <section key={meal.meal} className={s.meal} aria-label={meal.meal}>
          <p className={s.eyebrow}>
            {meal.meal} · {Math.round(meal.items.reduce((a, it) => a + it.kcal, 0))} cal
          </p>
          <div className={s.mealActions}>
            <Btn onClick={note} className={s.micBtn} label={`Dictate ${meal.meal.toLowerCase()}`}>
              <Icon d={I.mic} size={22} />
            </Btn>
            <Btn onClick={note}>Quick add</Btn>
            <Btn onClick={note}>Copy</Btn>
            <Btn onClick={() => onAdd(meal.meal)}>+ Add</Btn>
          </div>
          {meal.items.map((it, n) => (
            <div key={`${it.name}-${n}`} className={s.foodRow}>
              <span>
                <span className={s.foodName}>{it.name}</span>
                <span className={s.muted}>{round1(it.grams)} g</span>
              </span>
              <span className={s.foodKcal}>{Math.round(it.kcal)}</span>
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}

/* ---------------- add food ---------------- */

// A slice of the app's bundled food library (CNF and USDA rows, per 100 g)
type LibFood = { id: string; name: string; basis: string; per100: [number, number, number, number]; units: [string, number][] }
const LIBRARY: LibFood[] = (FOODS as unknown as [string, string, string, number[], (string | number)[]][]).map(([id, name, basis, n, u]) => ({
  id,
  name,
  basis,
  per100: [n[0], n[1], n[2], n[3]],
  units: Array.from({ length: Math.floor(u.length / 2) }, (_, k) => [String(u[k * 2]), Number(u[k * 2 + 1])] as [string, number]),
}))
const RECENT_IDS = ['usda:2346396', 'usda:171287', 'cnf:1704', 'usda:171477', 'usda:168878', 'cnf:2374', 'usda:330137', 'cnf:1696', 'usda:171998']
const SOURCE_LABEL = (id: string) => (id.startsWith('usda') ? 'USDA' : 'CNF')
const MEALS: Meal[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks']

function FoodSearch({ meal, back, pick, note }: { meal: Meal; back: () => void; pick: (f: LibFood) => void; note: () => void }) {
  const [q, setQ] = useState('')
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const recent = RECENT_IDS.map((id) => LIBRARY.find((f) => f.id === id)!).filter(Boolean)
  const matches = words.length
    ? LIBRARY.filter((f) => words.every((w) => f.name.toLowerCase().includes(w)))
        .sort((a, b) => a.name.length - b.name.length)
        .slice(0, 30)
    : []
  const rows = (list: LibFood[]) =>
    list.map((f) => (
      <button type="button" key={f.id} className={`${s.card} ${s.foodPick}`} onClick={() => pick(f)}>
        <span className={s.foodPickName}>{f.name}</span>
        <span className={`${s.muted} ${s.small}`}>
          {SOURCE_LABEL(f.id)} · {Math.round(f.per100[0])} cal / 100 {f.basis}
        </span>
      </button>
    ))
  return (
    <div className={s.page}>
      <Btn variant="linkMuted" className={s.inkLink} onClick={back}>
        ‹ Back
      </Btn>
      <p className={s.display}>Add to {meal}</p>
      <input className={s.input} aria-label="Search foods" placeholder="Search foods" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      <div className={s.wrapRow}>
        {['Dictate', 'Scan barcode', 'Photograph label', 'Create food', 'Recipes'].map((l) => (
          <Btn key={l} onClick={note}>
            {l}
          </Btn>
        ))}
      </div>
      {!words.length ? (
        <>
          <p className={s.eyebrow}>Recent</p>
          {rows(recent)}
        </>
      ) : (
        <>
          {rows(matches)}
          {matches.length === 0 && <p className={s.muted}>Nothing saved on the phone matches.</p>}
          <Btn onClick={note}>Search online</Btn>
        </>
      )}
    </div>
  )
}

function LogAmount({ food, meal: initialMeal, back, log }: { food: LibFood; meal: Meal; back: () => void; log: (m: Meal, it: FoodItem) => void }) {
  const units: [string, number][] = [[food.basis, 1], ...food.units]
  const [unit, setUnit] = useState(0)
  const [amount, setAmount] = useState('100')
  const [meal, setMeal] = useState(initialMeal)
  const [time, setTime] = useState(() => {
    const d = new Date()
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  })
  const n = Number(amount.replace(',', '.'))
  const grams = n > 0 ? n * units[unit][1] : 0
  const per = (k: number) => (food.per100[k] * grams) / 100
  const timeOk = /^([01]?\d|2[0-3]):[0-5]\d$/.test(time.trim())
  const ok = grams > 0 && timeOk
  const short = food.name.split(',')[0]
  return (
    <div className={`${s.page} ${s.loose}`}>
      <Btn variant="linkMuted" className={s.inkLink} onClick={back}>
        ‹ Back
      </Btn>
      <div>
        <p className={s.h2}>{food.name}</p>
        <p className={s.muted}>{SOURCE_LABEL(food.id)}</p>
      </div>
      <input className={s.input} aria-label="Amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <div className={s.wrapRow} role="radiogroup" aria-label="Unit">
        {units.map(([label, g], k) => (
          <button type="button" key={label} role="radio" aria-checked={unit === k} className={`${s.chip} ${unit === k ? s.chipOn : ''}`} onClick={() => setUnit(k)}>
            {label}
            {k > 0 ? ` (${Math.round(g)} ${food.basis})` : ''}
          </button>
        ))}
      </div>
      <div className={s.card}>
        {grams > 0 ? (
          <div className={s.stats}>
            {[
              ['Calories', `${Math.round(per(0))}`],
              ['Protein', `${round1(per(1))} g`],
              ['Fat', `${round1(per(2))} g`],
              ['Carbs', `${round1(per(3))} g`],
            ].map(([l, v]) => (
              <span key={l} className={s.nStat}>
                <span className={s.statValue}>{v}</span>
                <span className={`${s.muted} ${s.small}`}>{l}</span>
              </span>
            ))}
          </div>
        ) : (
          <p className={s.muted}>Enter an amount.</p>
        )}
      </div>
      <p className={s.eyebrow}>Meal</p>
      <div className={s.wrapRow} role="radiogroup" aria-label="Meal">
        {MEALS.map((m) => (
          <button type="button" key={m} role="radio" aria-checked={m === meal} className={`${s.chip} ${m === meal ? s.chipOn : ''}`} onClick={() => setMeal(m)}>
            {m}
          </button>
        ))}
      </div>
      <label className={s.timeRow}>
        <span className={s.eyebrow}>Time</span>
        <input className={`${s.input} ${s.timeInput} ${timeOk ? '' : s.bad}`} aria-label="Time, hours and minutes" value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <button
        type="button"
        className={`${s.btn} ${s.primary} ${ok ? '' : s.dim}`}
        aria-disabled={!ok}
        onClick={() => ok && log(meal, { name: short, grams, kcal: per(0), protein: per(1), fat: per(2), carbs: per(3) })}
      >
        Log
      </button>
    </div>
  )
}

/* ---------------- body ---------------- */

function Body({ note, settings }: { note: () => void; settings: () => void }) {
  const [range, setRange] = useState<30 | 90>(30)
  const cw = 318
  const ch = 150
  const span = 29
  const min = 172.4
  const max = 174.9
  const x = (daysAgo: number) => 10 + ((span - daysAgo) / span) * (cw - 20)
  const y = (lb: number) => 12 + ((max - lb) / (max - min)) * (ch - 24)
  const trend: { daysAgo: number; lb: number }[] = []
  WEIGH_INS.reduce((t, p, k) => {
    const v = k === 0 ? p.lb : t + 0.25 * (p.lb - t)
    trend.push({ daysAgo: p.daysAgo, lb: v })
    return v
  }, 0)
  const line = trend.map((p, k) => `${k ? 'L' : 'M'}${x(p.daysAgo).toFixed(1)} ${y(p.lb).toFixed(1)}`).join(' ')
  const recent = [...WEIGH_INS].reverse().slice(0, 5)
  return (
    <div className={s.page}>
      <div className={s.titleRow}>
        <p className={s.display}>Body</p>
        <Btn onClick={settings}>Settings</Btn>
      </div>
      <div className={s.card}>
        <div className={s.cardHead}>
          <span>
            <span className={s.stat}>172.9 lb</span>
            <span className={s.muted}>Average Sat, Dec 19</span>
          </span>
          <span className={s.statRight}>
            <span className={s.stat}>173.4 lb</span>
            <span className={s.muted}>Trend</span>
          </span>
        </div>
        <p className={s.rate}>−0.3 lb/week</p>
        <p className={s.muted}>Goal 170.0 lb · 3.4 lb to go</p>
      </div>
      <Btn variant="primary" className={s.big} onClick={note}>
        + Add weigh-in
      </Btn>
      <div className={s.card}>
        <div className={s.chips} role="radiogroup" aria-label="Range">
          {([30, 90] as const).map((r) => (
            <button key={r} type="button" role="radio" aria-checked={range === r} className={`${s.chip} ${range === r ? s.chipOn : ''}`} onClick={() => setRange(r)}>
              {r} days
            </button>
          ))}
        </div>
        <svg
          viewBox={`0 0 ${cw} ${ch}`}
          className={s.chart}
          role="img"
          aria-label="Weigh-ins drifting from 174.5 lb to 172.9 lb over 28 days, with a smoothed trend line"
        >
          <path d={line} fill="none" className={s.trendLine} strokeWidth="2.5" strokeLinejoin="round" />
          {WEIGH_INS.map((p) => (
            <circle key={p.daysAgo} cx={x(p.daysAgo)} cy={y(p.lb)} r="4" className={s.dot} />
          ))}
        </svg>
        {range === 90 && <p className={s.hint}>Only 28 days of weigh-ins so far.</p>}
        <div className={s.rule} />
        <p className={s.soft}>Calories per day</p>
        <svg viewBox={`0 0 ${cw} 64`} className={s.kcal} role="img" aria-label="Calories logged on 13 of the last 19 days, between 1559 and 1835">
          {CALORIES.map((c) => {
            const h = (c.kcal / 1900) * 60
            return <rect key={c.daysAgo} x={x(c.daysAgo) - 3} y={64 - h} width="6" height={h} rx="1" className={s.kcalBar} />
          })}
        </svg>
      </div>
      {recent.map((w) => (
        <div key={w.daysAgo}>
          <p className={s.eyebrow}>{dayLabel(w.daysAgo)}</p>
          <div className={s.foodRow}>
            <span>07:10</span>
            <span className={s.foodKcal}>{w.lb.toFixed(1)} lb</span>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------------- settings ---------------- */

const SAMPLE = 'Now starting: Barbell bench press, set 2 of 4, 5 reps, R I R 2.'
const VOICES = [
  { name: 'Ava', quality: 'Enhanced' },
  { name: 'Zoe', quality: 'Premium' },
  { name: 'Samantha', quality: 'Default' },
]

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  wide,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  label: string
  wide?: boolean
}) {
  return (
    <div className={s.row} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          type="button"
          key={String(o.value)}
          role="radio"
          aria-checked={value === o.value}
          className={`${s.btn} ${value === o.value ? s.primary : s.secondary} ${wide ? s.grow : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Settings({ back, note }: { back: () => void; note: () => void }) {
  const [unit, setUnit] = useState<'lb' | 'kg'>('lb')
  const [goalLb, setGoalLb] = useState<number | null>(170)
  const [goalText, setGoalText] = useState('170.0')
  const [voice, setVoice] = useState('Ava')
  const [buffer, setBuffer] = useState(0.25)
  const [inApp, setInApp] = useState<'engine' | 'app'>('engine')

  const showGoal = (lb: number | null, u: 'lb' | 'kg') =>
    setGoalText(lb === null ? '' : (u === 'kg' ? lb / 2.2046226 : lb).toFixed(1))

  const preview = (name: string) => {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
    if (!synth) return note()
    synth.cancel()
    const u = new SpeechSynthesisUtterance(SAMPLE)
    const match = synth.getVoices().find((v) => v.name.startsWith(name) && v.lang.startsWith('en'))
    if (match) u.voice = match
    synth.speak(u)
  }

  return (
    <div className={`${s.page} ${s.loose}`}>
      <Btn variant="linkMuted" className={s.inkLink} onClick={back}>
        ‹ Back
      </Btn>
      <p className={s.display}>Settings</p>
      <p className={s.eyebrow}>Body weight</p>
      <div className={s.setRow}>
        <span className={s.setText}>Unit</span>
        <Segmented
          label="Weight unit"
          value={unit}
          onChange={(u) => {
            setUnit(u)
            showGoal(goalLb, u)
          }}
          options={[
            { value: 'lb', label: 'lb' },
            { value: 'kg', label: 'kg' },
          ]}
        />
      </div>
      <label className={s.setRow}>
        <span className={s.setText}>Goal weight ({unit})</span>
        <input
          className={s.goal}
          inputMode="decimal"
          value={goalText}
          placeholder="None"
          onChange={(e) => setGoalText(e.target.value)}
          onBlur={() => {
            const n = Number(goalText.trim().replace(',', '.'))
            const lb = goalText.trim() === '' || !(n > 0) ? null : unit === 'kg' ? n * 2.2046226 : n
            setGoalLb(lb)
            showGoal(lb, unit)
          }}
        />
      </label>
      <p className={s.eyebrow}>Warm-ups</p>
      <button type="button" className={s.setRow} onClick={note}>
        <span>
          <span className={s.setText}>Saved warm-ups ›</span>
          <span className={`${s.muted} ${s.small}`}>Create warm-ups once and apply them to any program or day</span>
        </span>
      </button>
      <p className={s.eyebrow}>Coach voice</p>
      {VOICES.map((v) => {
        const on = v.name === voice
        return (
          <div key={v.name} className={`${s.setRow} ${on ? s.setRowOn : ''}`}>
            <button type="button" className={s.voicePick} aria-pressed={on} onClick={() => setVoice(v.name)}>
              <span className={s.setText}>{v.name}</span>
              <span className={`${s.muted} ${s.small}`}>
                {v.quality} · en-US{on ? ' · selected' : ''}
              </span>
            </button>
            <Btn onClick={() => preview(v.name)}>Preview</Btn>
          </div>
        )
      })}
      <p className={s.eyebrow}>Work window buffer</p>
      <p className={s.soft}>Extra time added to each set’s time limit: {Math.round(buffer * 100)}%</p>
      <Segmented
        label="Work window buffer"
        wide
        value={buffer}
        onChange={setBuffer}
        options={[0.15, 0.25, 0.4, 0.6].map((b) => ({ value: b, label: `${Math.round(b * 100)}%` }))}
      />
      <p className={s.eyebrow}>Coach audio (Bluetooth test)</p>
      <p className={s.soft}>How the coach voice is played. Try App audio if the voice doesn’t reach Bluetooth. Saved.</p>
      <Segmented
        label="Coach audio"
        wide
        value={inApp}
        onChange={setInApp}
        options={[
          { value: 'engine', label: 'Speech engine' },
          { value: 'app', label: 'App audio' },
        ]}
      />
    </div>
  )
}

/* ---------------- new program ---------------- */

const STARTING_RULES = [
  { key: 'rir', label: 'RIR schedule', detail: 'RIR 3 → 2 → 2 → 1 → 1 across the block (like the built-ins)' },
  { key: 'double', label: 'Double progression', detail: 'Work up to the top of the rep range, then add weight · RIR 2' },
  { key: 'reps', label: '+1 rep per week', detail: 'Reps go up by one each week · RIR 2' },
  { key: 'none', label: 'None', detail: 'Same every week (the deload still applies) · RIR 2' },
]

function NewProgramSheet({ onClose, onCreate }: { onClose: () => void; onCreate: (c: Custom) => void }) {
  const [name, setName] = useState('')
  const [days, setDays] = useState(3)
  const [rule, setRule] = useState('rir')
  const ok = !!name.trim()
  return (
    <Sheet title="New program" onClose={onClose} tall>
      <>
        <div className={s.sheetBody}>
          <label className={s.field}>
            <span className={s.fieldLabel}>Name</span>
            <input className={s.input} value={name} placeholder="My program" onChange={(e) => setName(e.target.value)} />
          </label>
          <div className={s.field}>
            <span className={s.fieldLabel}>Days per week</span>
            <span className={s.stepper}>
              <button type="button" className={s.stepBtn} aria-label="Less days" disabled={days <= 1} onClick={() => setDays((d) => Math.max(1, d - 1))}>
                −
              </button>
              <span className={s.stepValue} aria-live="polite">
                {days}
              </span>
              <button type="button" className={s.stepBtn} aria-label="More days" disabled={days >= 7} onClick={() => setDays((d) => Math.min(7, d + 1))}>
                +
              </button>
            </span>
          </div>
          <p className={s.muted}>5-week block, week 5 deload. Days start empty as Day 1, Day 2… — rename and fill them in the editor.</p>
          <p className={s.eyebrow}>Progression for exercises you add</p>
          {STARTING_RULES.map((r) => (
            <button
              type="button"
              key={r.key}
              className={`${s.choice} ${rule === r.key ? s.choiceOn : ''}`}
              aria-pressed={rule === r.key}
              onClick={() => setRule(r.key)}
            >
              <span>
                <span className={s.setText}>{r.label}</span>
                <span className={`${s.muted} ${s.small}`}>{r.detail}</span>
              </span>
              {rule === r.key && (
                <span className={s.choiceTick}>
                  <Icon d={I.check} size={18} />
                </span>
              )}
            </button>
          ))}
          <p className={s.muted}>You can still change each exercise’s RIR in the editor.</p>
        </div>
        <div className={s.row}>
          <Btn className={s.grow} onClick={onClose}>
            Cancel
          </Btn>
          <button
            type="button"
            className={`${s.btn} ${s.primary} ${s.grow14} ${ok ? '' : s.dim}`}
            aria-disabled={!ok}
            onClick={() => ok && onCreate({ name: name.trim(), days, rule })}
          >
            Create
          </button>
        </div>
      </>
    </Sheet>
  )
}

function CustomProgram({ program, back, note }: { program: Custom; back: () => void; note: () => void }) {
  const rule = STARTING_RULES.find((r) => r.key === program.rule)!
  return (
    <div className={s.page}>
      <div className={s.navRow}>
        <Btn onClick={back}>‹ Programs</Btn>
        <span className={s.navRight}>
          <Btn onClick={note}>Delete</Btn>
          <Btn onClick={note}>Edit</Btn>
        </span>
      </div>
      <p className={s.display}>{program.name}</p>
      <p className={s.sub}>
        {program.days} {program.days === 1 ? 'day' : 'days'} · 5 weeks · deload week 5 · {rule.label}
      </p>
      {Array.from({ length: program.days }, (_, i) => (
        <div key={i} className={s.card}>
          <span className={s.dayTitle}>Day {i + 1}</span>
          <span className={s.muted}>No exercises yet. Add them in the editor.</span>
        </div>
      ))}
    </div>
  )
}

/* ---------------- generate ---------------- */

const EXAMPLES = [
  '4 days a week, focus on glute growth and conditioning',
  '3 full-body days, 45 minutes, maintain strength while cutting',
  '5 days, upper/lower plus a conditioning day',
]

function Generate({ back, note }: { back: () => void; note: () => void }) {
  const [mode, setMode] = useState<'own' | 'builtin'>('own')
  const [prompt, setPrompt] = useState('')
  const [reply, setReply] = useState('')
  const [copied, setCopied] = useState(false)
  const ready = prompt.trim().length >= 5
  return (
    <div className={`${s.page} ${s.loose}`}>
      <Btn variant="linkMuted" className={s.inkLink} onClick={back}>
        ‹ Programs
      </Btn>
      <p className={s.display}>Generate a program</p>
      <div className={s.row} role="radiogroup" aria-label="How to generate">
        {(
          [
            ['own', 'Use your own AI'],
            ['builtin', 'Built-in generator'],
          ] as const
        ).map(([m, label]) => (
          <button
            type="button"
            key={m}
            role="radio"
            aria-checked={mode === m}
            className={`${s.seg} ${mode === m ? s.segOn : ''}`}
            onClick={() => setMode(m)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className={s.muted}>
        {mode === 'own'
          ? 'Describe the program, copy the prompt into ChatGPT, Claude, Gemini or any chat AI, then paste its reply back here.'
          : 'Needs the generator running on your Mac and the phone on the same Wi-Fi.'}
      </p>
      <textarea
        className={s.textarea}
        aria-label="Describe the program you want"
        value={prompt}
        maxLength={1000}
        placeholder="e.g. 4 days a week, focus on glute growth and conditioning"
        onChange={(e) => {
          setPrompt(e.target.value)
          setCopied(false)
        }}
      />
      {!prompt && (
        <div className={s.examples}>
          {EXAMPLES.map((e) => (
            <button type="button" key={e} className={`${s.btn} ${s.ghost}`} onClick={() => setPrompt(e)}>
              {e}
            </button>
          ))}
        </div>
      )}
      {mode === 'builtin' ? (
        <>
          <button type="button" className={`${s.btn} ${s.primary} ${s.big} ${ready ? '' : s.dim}`} aria-disabled={!ready} onClick={() => ready && note()}>
            Generate
          </button>
          <p className={s.muted}>
            This mock doesn’t call a model. In the app, Generate sends only the typed request to a dev server on my Mac, over home Wi-Fi. The server holds the API key and calls the model. The draft is
            checked, shown for review, and saved only on Save. With the Mac off, Generate says it can’t reach the generator.
          </p>
        </>
      ) : (
        <>
          <p className={s.eyebrow}>1 · Copy the prompt</p>
          <div className={s.row}>
            <button
              type="button"
              className={`${s.btn} ${s.primary} ${s.grow14} ${s.tall} ${ready ? '' : s.dim}`}
              aria-disabled={!ready}
              onClick={() => ready && setCopied(true)}
            >
              {copied ? 'Copied' : 'Copy prompt'}
              {copied && <Icon d={I.check} size={18} />}
            </button>
            <button type="button" className={`${s.btn} ${s.secondary} ${s.grow} ${s.tall} ${ready ? '' : s.dim}`} aria-disabled={!ready} onClick={() => ready && note()}>
              Share…
            </button>
          </div>
          <p className={s.muted}>It’s long (it lists every exercise the app knows). Paste all of it into a new chat.</p>
          <p className={s.muted}>This mock doesn’t copy anything. In the app this mode makes no network call: you choose the AI, paste its reply back, and the phone checks it before you can save.</p>
          <p className={s.eyebrow}>2 · Paste the AI’s reply</p>
          <textarea
            className={`${s.textarea} ${s.replyBox}`}
            aria-label="The AI's reply"
            value={reply}
            placeholder="Paste the whole reply here"
            onChange={(e) => setReply(e.target.value)}
          />
          <div className={s.row}>
            <Btn className={`${s.grow} ${s.tall}`} onClick={note}>
              Paste
            </Btn>
            <button
              type="button"
              className={`${s.btn} ${s.primary} ${s.grow14} ${s.tall} ${reply.trim() ? '' : s.dim}`}
              aria-disabled={!reply.trim()}
              onClick={() => reply.trim() && note()}
            >
              Create program
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/* ---------------- shell ---------------- */

export default function WorkoutMock() {
  const outer = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.75)
  const [tab, setTab] = useState<Tab>('train')
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }])
  const [week, setWeek] = useState(4)
  const [toast, setToast] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [customs, setCustoms] = useState<Custom[]>([])
  const [foodDay, setFoodDay] = useState<FoodDay>(() => FOOD_TODAY.map((m) => ({ meal: m.meal, items: [...m.items] })))
  const [adding, setAdding] = useState<{ meal: Meal; food?: LibFood } | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  useLayoutEffect(() => {
    const el = outer.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / W))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const route = stack[stack.length - 1]
  const inPlayer = tab === 'train' && route.name === 'player' && !settingsOpen

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [route, tab, settingsOpen, adding])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const note = useCallback(() => {
    setToast('Not part of this mock')
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 1800)
  }, [])

  const go = (r: Route) => {
    if (r.name === 'program' || r.name === 'history' || r.name === 'player') {
      if ('week' in r && r.name === 'program') setWeek(r.week)
    }
    setStack((st) => [...st, r])
  }
  const back = () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st))
  const backTo = (name: Route['name']) =>
    setStack((st) => {
      const idx = st.map((r) => r.name).lastIndexOf(name)
      return idx >= 0 ? st.slice(0, idx + 1) : [{ name: 'home' }]
    })

  const openSettings = () => setSettingsOpen(true)
  let screen: ReactNode
  if (settingsOpen) screen = <Settings back={() => setSettingsOpen(false)} note={note} />
  else if (tab === 'food' && adding?.food)
    screen = (
      <LogAmount
        food={adding.food}
        meal={adding.meal}
        back={() => setAdding({ meal: adding.meal })}
        log={(m, it) => {
          setFoodDay((d) => d.map((x) => (x.meal === m ? { ...x, items: [...x.items, it] } : x)))
          setAdding(null)
        }}
      />
    )
  else if (tab === 'food' && adding)
    screen = <FoodSearch meal={adding.meal} back={() => setAdding(null)} pick={(f) => setAdding({ meal: adding.meal, food: f })} note={note} />
  else if (tab === 'food') screen = <Food day={foodDay} onAdd={(m) => setAdding({ meal: m })} note={note} settings={openSettings} />
  else if (tab === 'body') screen = <Body note={note} settings={openSettings} />
  else if (route.name === 'home')
    screen = <Home go={go} note={note} settings={openSettings} newProgram={() => setSheetOpen(true)} customs={customs} />
  else if (route.name === 'generate') screen = <Generate back={back} note={note} />
  else if (route.name === 'custom') screen = <CustomProgram program={customs[route.index]} back={back} note={note} />
  else if (route.name === 'program') screen = <Program week={week} setWeek={setWeek} go={go} back={back} note={note} />
  else if (route.name === 'history')
    screen = (
      <History
        exercise={route.exercise}
        back={back}
        onPick={(e) => setStack((st) => [...st.slice(0, -1), { name: 'history', exercise: e, week: route.week }])}
      />
    )
  else screen = <Player key={`${route.day}-${route.week}`} day={route.day} week={route.week} end={() => backTo('program')} note={note} />

  const screenKey = settingsOpen
    ? 'settings'
    : tab === 'food' && adding
      ? `food-${adding.food ? 'amount' : 'search'}`
      : tab === 'train' ? `${tab}-${stack.length}-${route.name}-${'exercise' in route ? route.exercise : ''}` : tab

  return (
    <div ref={outer} className={s.outer} style={{ height: H * scale }}>
      <div
        className={s.device}
        style={{ width: W, height: H, transform: `scale(${scale})` }}
        role="region"
        aria-label="Interactive mock of the Workout app"
      >
        <StatusBar />
        <div ref={scroller} className={`${s.scroller} ${inPlayer ? s.noTabs : ''}`}>
          <div key={screenKey} className={s.screen}>
            {screen}
          </div>
        </div>
        {!inPlayer && (
          <nav className={s.tabs} aria-label="App tabs">
            {(
              [
                ['train', 'Train', I.dumbbell],
                ['food', 'Food', I.food],
                ['body', 'Body', I.body],
              ] as const
            ).map(([id, label, d]) => (
              <button
                key={id}
                type="button"
                className={`${s.tab} ${tab === id ? s.tabOn : ''}`}
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => {
                  if (id === 'train' && tab === 'train' && !settingsOpen) setStack([{ name: 'home' }])
                  if (id === 'food' && tab === 'food') setAdding(null)
                  setSettingsOpen(false)
                  setTab(id)
                }}
              >
                <Icon d={d} size={26} />
                {label}
              </button>
            ))}
          </nav>
        )}
        {sheetOpen && (
          <NewProgramSheet
            onClose={() => setSheetOpen(false)}
            onCreate={(c) => {
              setSheetOpen(false)
              setCustoms((cs) => [c, ...cs])
              setStack([{ name: 'home' }, { name: 'custom', index: 0 }])
            }}
          />
        )}
        <div className={`${s.toast} ${toast ? s.toastOn : ''}`} role="status" aria-live="polite">
          {toast}
        </div>
      </div>
    </div>
  )
}
