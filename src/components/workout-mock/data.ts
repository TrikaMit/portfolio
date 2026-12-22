// Synthetic demo data for the interactive Workout mock. None of it is a
// person's log: no names, and invented weights, meals and weigh-ins.
//
// It is the same dataset as the app screenshots in public/media/workout/ (the
// six-week block, loads, meals, targets and weigh-ins), with one difference:
// every date here is an offset from the day the page is opened, so the mock
// never looks stale. Apart from that offset the data is fixed. The stills were
// captured on 20 December 2026 and show that day's dates; docs/demo-data.md
// says how to recapture them.

export type ExerciseId = 'bench' | 'row' | 'press' | 'squat' | 'rdl' | 'curl'
export type DayId = 'upper' | 'lower'

export type Slot = {
  exercise: ExerciseId
  sets: number
  /** A fixed rep count, or a range for double progression. */
  reps: number | [number, number]
  /** Compounds follow the RIR schedule; accessories have none. */
  rir: boolean
  restSeconds: number
}

export const EXERCISES: Record<ExerciseId, string> = {
  bench: 'Barbell Bench Press - Medium Grip',
  row: 'Chest-Supported Dumbbell Row',
  press: 'Standing Military Press',
  squat: 'Barbell Squat',
  rdl: 'Romanian Deadlift',
  curl: 'Lying Leg Curls',
}

export const PROGRAM = {
  name: 'Strength Block',
  description:
    'Two lifting days. Compounds tighten RIR across six weeks. Week 6 deloads. Accessories stay in a rep range.',
  weeks: 6,
  deloadWeek: 6,
  rirSchedule: [3, 2, 2, 1, 1, 1],
  days: [
    {
      id: 'upper' as DayId,
      name: 'Upper',
      minutes: 28,
      deloadMinutes: 16,
      slots: [
        { exercise: 'bench', sets: 4, reps: 5, rir: true, restSeconds: 150 },
        { exercise: 'row', sets: 3, reps: [8, 12], rir: false, restSeconds: 90 },
        { exercise: 'press', sets: 3, reps: 6, rir: true, restSeconds: 120 },
      ] as Slot[],
    },
    {
      id: 'lower' as DayId,
      name: 'Lower',
      minutes: 31,
      deloadMinutes: 18,
      slots: [
        { exercise: 'squat', sets: 4, reps: 5, rir: true, restSeconds: 180 },
        { exercise: 'rdl', sets: 3, reps: 8, rir: true, restSeconds: 120 },
        { exercise: 'curl', sets: 3, reps: [10, 12], rir: false, restSeconds: 75 },
      ] as Slot[],
    },
  ],
}

export const BUILT_INS = [
  {
    name: 'Functional strength',
    meta: '3 days · 5 weeks · 3 full-body days: power, unilateral work, carries, then a conditioning finisher.',
  },
  { name: 'Push / Pull / Legs', meta: '3 days · 5 weeks · 3 days, run once or twice a week. Hypertrophy-leaning rep ranges.' },
  { name: 'Upper / Lower', meta: '4 days · 5 weeks · 4 days: two upper, two lower. Heavy compound first, accessories in supersets.' },
]

/** One prescribed set after the week's progression and deload are applied. */
export type ResolvedSlot = Slot & { setCount: number; rirValue?: number }

/** The app's rule: half the working sets, rounded up, and +2 RIR capped at 5. */
export function resolveDay(dayId: DayId, week: number): ResolvedSlot[] {
  const day = PROGRAM.days.find((d) => d.id === dayId)!
  const deload = week === PROGRAM.deloadWeek
  return day.slots.map((s) => {
    const base = s.rir ? PROGRAM.rirSchedule[Math.min(week, PROGRAM.rirSchedule.length) - 1] : undefined
    return {
      ...s,
      setCount: deload ? Math.ceil(s.sets / 2) : s.sets,
      rirValue: base === undefined ? undefined : deload ? Math.min(5, base + 2) : base,
    }
  })
}

export function repsLabel(reps: Slot['reps']) {
  return typeof reps === 'number' ? String(reps) : `${reps[0]}–${reps[1]}`
}

type Load = { weight: number; reps?: number }

/** Local midnight on the day the page was opened. Every date hangs off this. */
export const TODAY = (() => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
})()

/** The date `daysAgo` days before TODAY, as the app prints it: YYYY-MM-DD. */
export function isoDaysAgo(daysAgo: number) {
  const d = new Date(TODAY)
  d.setDate(d.getDate() - daysAgo)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// A fixed weekly cadence: Upper, then Lower three days later, then the next
// week's Upper four days after that. Week 4's Upper was five days ago and its
// Lower is next. With TODAY = 20 December 2026 (the capture date) these are the
// screenshots' dates, except week 4's Upper: the stills show 18 December, off
// the cadence, and this gives 15 December. See docs/demo-data.md.
const SESSIONS: { week: number; day: DayId; daysAgo: number; loads: Partial<Record<ExerciseId, Load>> }[] = [
  { week: 4, day: 'upper', daysAgo: 5, loads: { bench: { weight: 110 }, row: { weight: 50, reps: 12 }, press: { weight: 75 } } },
  { week: 3, day: 'lower', daysAgo: 9, loads: { squat: { weight: 155 }, rdl: { weight: 135 }, curl: { weight: 70, reps: 12 } } },
  { week: 3, day: 'upper', daysAgo: 12, loads: { bench: { weight: 105 }, row: { weight: 50, reps: 11 }, press: { weight: 70 } } },
  { week: 2, day: 'lower', daysAgo: 16, loads: { squat: { weight: 145 }, rdl: { weight: 125 }, curl: { weight: 60, reps: 12 } } },
  { week: 2, day: 'upper', daysAgo: 19, loads: { bench: { weight: 100 }, row: { weight: 50, reps: 10 }, press: { weight: 70 } } },
  { week: 1, day: 'lower', daysAgo: 23, loads: { squat: { weight: 135 }, rdl: { weight: 115 }, curl: { weight: 60, reps: 10 } } },
  { week: 1, day: 'upper', daysAgo: 26, loads: { bench: { weight: 95 }, row: { weight: 45, reps: 8 }, press: { weight: 65 } } },
]

export const WORKOUTS = SESSIONS.map((w) => ({ ...w, date: isoDaysAgo(w.daysAgo) }))

export function completedOn(day: DayId, week: number) {
  return WORKOUTS.find((w) => w.day === day && w.week === week)?.date
}

export type HistoryEntry = { date: string; day: string; week: number; sets: { weight: number; reps: number; rir?: number }[] }

export function exerciseHistory(exercise: ExerciseId): HistoryEntry[] {
  const out: HistoryEntry[] = []
  for (const w of WORKOUTS) {
    const load = w.loads[exercise]
    if (!load) continue
    const slot = resolveDay(w.day, w.week).find((s) => s.exercise === exercise)!
    const reps = typeof slot.reps === 'number' ? slot.reps : (load.reps ?? slot.reps[0])
    out.push({
      date: w.date,
      day: w.day === 'upper' ? 'Upper' : 'Lower',
      week: w.week,
      sets: Array.from({ length: slot.setCount }, () => ({ weight: load.weight, reps, rir: slot.rirValue })),
    })
  }
  return out
}

export type Meal = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks'

export type FoodItem = { name: string; grams: number; kcal: number; protein: number; fat: number; carbs: number }

export const FOOD_TODAY: { meal: Meal; total: number; items: FoodItem[] }[] = [
  {
    meal: 'Breakfast',
    total: 477,
    items: [
      { name: 'Oats', grams: 60, kcal: 229.2, protein: 8.1, fat: 3.5, carbs: 41.2 },
      { name: 'Eggs', grams: 100, kcal: 143, protein: 12.6, fat: 9.5, carbs: 0.7 },
      { name: 'Banana', grams: 118, kcal: 105, protein: 1.3, fat: 0.4, carbs: 27.0 },
    ],
  },
  {
    meal: 'Lunch',
    total: 565,
    items: [
      { name: 'Chicken breast', grams: 160, kcal: 264, protein: 49.6, fat: 5.7, carbs: 0 },
      { name: 'Rice', grams: 200, kcal: 260, protein: 5.4, fat: 0.6, carbs: 56.3 },
      { name: 'Broccoli', grams: 120, kcal: 40.8, protein: 3.4, fat: 0.4, carbs: 8.0 },
    ],
  },
  {
    meal: 'Dinner',
    total: 529,
    items: [
      { name: 'Salmon', grams: 140, kcal: 254.8, protein: 35.6, fat: 11.4, carbs: 0 },
      { name: 'Potato', grams: 200, kcal: 186, protein: 3.9, fat: 0.2, carbs: 43.1 },
      { name: 'Olive oil', grams: 10, kcal: 88.5, protein: 0, fat: 10, carbs: 0 },
    ],
  },
  {
    meal: 'Snacks',
    total: 197,
    items: [
      { name: 'Greek yogurt', grams: 170, kcal: 103.7, protein: 17.5, fat: 0.6, carbs: 6.2 },
      { name: 'Apple', grams: 180, kcal: 93.6, protein: 0.5, fat: 0.3, carbs: 24.9 },
    ],
  },
]

// Targets are typed in by the person, each on its own, as in the app: the app
// does not derive calories from macros. At 4/9/4 kcal per gram these macros come
// to 2,010 kcal, 10 more than the calorie target; the Food caption says so.
export const TARGETS = { kcal: 2000, protein: 155, fat: 50, carbs: 235 }

/** Days ago → weight in lb, at 07:10. */
export const WEIGH_INS: { daysAgo: number; lb: number }[] = [
  { daysAgo: 28, lb: 174.5 },
  { daysAgo: 25, lb: 174.2 },
  { daysAgo: 22, lb: 174.5 },
  { daysAgo: 19, lb: 174.1 },
  { daysAgo: 16, lb: 173.8 },
  { daysAgo: 13, lb: 173.5 },
  { daysAgo: 10, lb: 173.2 },
  { daysAgo: 7, lb: 173.5 },
  { daysAgo: 4, lb: 173.2 },
  { daysAgo: 1, lb: 172.9 },
]

/** Days ago → calories logged that day. */
export const CALORIES: { daysAgo: number; kcal: number }[] = [
  { daysAgo: 18, kcal: 1835 },
  { daysAgo: 16, kcal: 1769 },
  { daysAgo: 15, kcal: 1559 },
  { daysAgo: 13, kcal: 1835 },
  { daysAgo: 11, kcal: 1769 },
  { daysAgo: 9, kcal: 1703 },
  { daysAgo: 8, kcal: 1835 },
  { daysAgo: 6, kcal: 1769 },
  { daysAgo: 5, kcal: 1559 },
  { daysAgo: 3, kcal: 1835 },
  { daysAgo: 2, kcal: 1625 },
  { daysAgo: 1, kcal: 1769 },
  { daysAgo: 0, kcal: 1769 },
]

export function dayLabel(daysAgo: number) {
  const d = new Date(TODAY)
  d.setDate(d.getDate() - daysAgo)
  const wd = d.toLocaleDateString('en-US', { weekday: 'short' })
  const md = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return `${wd}, ${md}`
}
