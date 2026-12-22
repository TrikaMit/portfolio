// The Workout case study. Every claim here should be checkable against the
// private workout-app repository: its code, README,
// commit history and CI. Media lives in public/media/workout/; the demo data
// the mock and captions use is in src/components/workout-mock/data.ts.

export type Screen = {
  src: string
  alt: string
}

export type Chapter = {
  id: string
  title: string
  body: string[]
  /** One or two phone screens. Omit for a text-only or diagram chapter. */
  screens?: Screen[]
  /** Shows the interactive app mock in the phone frame instead of a still. */
  mock?: boolean
  caption?: string
  code?: { label: string; source: string }
  /** A wide figure under the text, such as a diagram. */
  figure?: { src: string; alt: string; width: number; height: number }
  decisions?: { decision: string; tradeoff: string }[]
  /** Short items, such as limits and next steps. */
  lists?: { heading: string; items: string[] }[]
}

const m = (file: string) => `/media/workout/${file}`

export const workout = {
  name: 'Workout',
  headline: 'A private training and food log with a workout player and AI program generator',
  platforms: 'iPhone and Android',
  stack: ['Expo', 'React Native', 'TypeScript', 'SQLite', 'Zod'],
  status:
    'Currently private',
  dataNote: 'Screens and the mock use synthetic demo data, not a real log.',
  chapters: [
    {
      id: 'tour',
      title: 'Try it',
      body: [
        'This phone is a working mock of the app. Switch between Train, Food and Body. Open Strength Block, step through the weeks to the deload, tap a lift to see its history, and start a session to run the player.',
      ],
      mock: true,
      caption:
        'Interactive mock with synthetic demo data.',
    },
    {
      id: 'core-functionality',
      title: 'Core functionality',
      body: [
        'The app is focused on a few things. Progamming: it supports creating a program or generating one with AI assistance. Training: runs a live workout tracker with coach voice, countdowns, swaps. Nutrition: supports recipes, barcode scanning, and quick adds. Weight: Weight logger with graph.',
        'It is local-first on purpose. Each phone is the whole product: its own database, no account, no sync and no shared server. The exercise library is filtered to the equipment available.',
      ],
      screens: [
        {
          src: m('01-home.jpg'),
          alt: 'Train tab. Strength Block sits above three built-in programs, with New program and Generate a program under them. History starts at the bottom.',
        },
      ],
      caption: 'Home. Some programs are built-in and ship with the app.',
    },
    {
      id: 'block',
      title: 'The block and the deload',
      body: [
        'A program stores reps and effort. RIR tighten across the block, and accessories stay in a rep range. Week N is computed from the template when you open it.',
        'The deload is a rule: keep half the working sets, rounded up, and add two reps in reserve, capped at five. Warm-ups are left alone.',
      ],
      screens: [
        {
          src: m('02-block-week.jpg'),
          alt: 'Strength Block, week 4 selected. Upper is marked complete on 18 December 2026, with bench and press at RIR 1. Lower is not started, and Start Lower is the next action.',
        },
        {
          src: m('03-deload.jpg'),
          alt: 'The same program with Week 6, marked deload, selected. Each compound is two sets at RIR 3. Both days offer Start.',
        },
      ],
      caption: 'Week 4, then the week 6 deload. Nothing in the deload was typed in by hand.',
      code: {
        label: 'src/engine/resolveWeek.ts',
        source: `/** Deload: half the working sets (rounded up),
 *  +2 RIR (max 5). Warm-ups untouched. */
export function applyDeload(
  sets: SetPrescription[],
): SetPrescription[] {
  const working = sets.filter((s) => !s.warmup);
  const keep = new Set(
    working
      .slice(0, Math.ceil(working.length / 2))
      .map((s) => s.id),
  );
  return sets
    .filter((s) => s.warmup || keep.has(s.id))
    .map((s) =>
      s.warmup || s.rir === undefined
        ? s
        : { ...s, rir: Math.min(5, s.rir + 2) },
    );
}`,
      },
    },
    {
      id: 'log',
      title: 'The weight lives in the log',
      body: [
        'The person decides the load. The next session prefills from the heaviest working set of the most recent workout that logged one.',
        'So the history shows the bar moving while the prescription stays put: the same five reps, with less in reserve each week.',
      ],
      screens: [
        {
          src: m('04-progression.jpg'),
          alt: 'Exercise history for Barbell Bench Press, Medium Grip: 4 workouts, heaviest 110 lb for 5 on 2026-12-18. Weeks 4, 3 and 2 show four sets each of 110, 105 and 100 lb for 5 reps, at RIR 1, 2 and 2. The week 1 card, 95 lb, starts at the bottom edge.',
        },
      ],
      caption: 'Bench moves 95, 100, 105, 110 lb across weeks 1 to 4, while the prescribed reps stay at 5.',
    },
    {
      id: 'gym',
      title: 'Logging in the gym',
      body: [
        'The phone runs the session. The week becomes a list of timed steps. The log is a sheet you swipe up.',
        'The player is a pure state machine. Elapsed time is read from timestamps. A coach speaks each step over the music already playing.',
      ],
      screens: [
        {
          src: m('07-player.jpg'),
          alt: 'The workout player, paused on set 1 of 4 of Barbell Bench Press, Medium Grip. The dial reads 5 reps and RIR 1. Rest after the set is 2:30.',
        },
      ],
      caption:
        'The in-gym screen, held paused. Reps and RIR are the prescription. The photo comes from the open free-exercise-db library and shows the movement.',
    },
    {
      id: 'food',
      title: 'Nutrition Tracking',
      body: [
        'Food comes from a bundled library, a barcode, a photo of a nutrition label, or dictation. Search starts offline and continues online. Each entry stores that day’s nutrients.',
        'Targets are dated and set by the person. Weigh-ins get a smoothed trend and a weekly rate, shown as a signed number rather than a judgement.',
      ],
      screens: [
        {
          src: m('05-food.jpg'),
          alt: 'Food for today. Calories 1769 of 2000, protein 138 of 155 g, fat 43 of 50 g, carbs 207 of 235 g. Breakfast is oats, eggs, and a banana.',
        },
        {
          src: m('06-body.jpg'),
          alt: 'Body. Average 172.9 lb, trend 173.4 lb, minus 0.3 lb a week, goal 170 lb. A 30-day chart shows weigh-ins drifting down above a row of daily calorie bars.',
        },
      ],
      caption:
        'A logged day against its targets, and the body-weight trend.',
    },
    {
      id: 'generate',
      title: 'Drafting a program with AI',
      body: [
        'A program can be written by hand or drafted by a model. There is "manual" model support, and integrated model call. The model text is parsed against the app’s program schema, every exercise is checked against the library, and the whole program is shown for review.',
        'The integrated model call is currently hosted on a local server with the future path using a Lambda.',
        'If the model’s draft fails the schema or the checks, the server sends the errors back once and asks for a fix.',
        '“Use your own AI” needs no server and makes no network call. The app builds one long prompt (the rules, the equipment, the exercise list, the JSON schema and the request) to copy or share into any chat AI. The reply is pasted back and runs through the same checks on the phone. If it fails, the app writes a fix-up message to send to the same chat.',
      ],
      lists: [
        {
          heading: 'Not built yet',
          items: [
            'Hosted generation, for example on AWS Lambda, so Generate works away from home. Nothing is deployed.',
          ],
        },
      ],
    },
    {
      id: 'built',
      title: 'How it’s built',
      body: [
        'Everything is local. SQLite on the device is the system of record. No sign in yet, since it’s private.',
        'The only server is the optional generation server. Online food search calls Open Food Facts and USDA FoodData Central directly from the phone.',
        'Vitest covers the week resolver, the deload, the player clock, nutrition, generation checks and the repositories.',
        'Native code covers Android audio focus, a foreground service, iOS speech and label parsing, and the watch bridge.',
      ],
      figure: {
        src: m('architecture.svg'),
        alt: 'Architecture. On the phone: Expo Router screens, the week resolver, the player state machine, SQLite, bundled libraries and the audio coach. No accounts, no sync, no shared server. Optional locally hosted generation server that calls the model API. The phone sends only the typed request, and the draft is checked and shown for review before it can be saved. Future, not built: hosted generation, for example on AWS Lambda.',
        width: 1060,
        height: 515,
      },
      decisions: [
        {
          decision: 'Local-first: on-device SQLite, no accounts, no server',
          tradeoff: 'Two phones cannot share a live program and there is no cloud backup, but a bad merge cannot eat a log and there is nothing to host.',
        },
        {
          decision: 'Week computed, template versioned',
          tradeoff: 'Week 6 is a function call, not a row. Past sessions keep the version they started with.',
        },
        {
          decision: 'Effort in the template, weight in the log',
          tradeoff: 'The app cannot auto-progress the bar. The lifter adds load at the top of the range.',
        },
        {
          decision: 'Player as a pure clock',
          tradeoff: 'More indirection than a ticking countdown, and suspended JavaScript catches up.',
        },
        {
          decision: 'Nutrients snapshotted on each entry',
          tradeoff: 'Entries are fatter. A fix to a food does not flow into old days.',
        },
      ],
    },
    {
      id: 'next',
      title: 'Limits, and what’s next',
      body: [
        'It is a two-person app, and it has two-person gaps.',
      ],
      lists: [
        {
          heading: 'Found on our phones, and changed',
          items: [
            'Android went silent when the phone locked, and the screen locked mid-workout. A foreground service now drives the player, and the screen stays on while a workout runs.',
            'On Android, music stayed quiet after the coach spoke until the app was reopened. The delay that restores it now runs natively.',
            'On iPhone with Bluetooth, the coach’s voice came from the phone speaker while the beeps reached the headphones. A saved setting now switches how the voice is played.',
            'Searching for a branded food by brand and name found nothing. Online search now matches the words in any order, across name and brand.',
          ],
        },
        {
          heading: 'Limits today',
          items: [
            'Not released. It is built locally and installed by hand on two phones: no App Store, Google Play or TestFlight.',
            'Android background audio is implemented, but not yet verified on a physical device with music playing and the screen locked.',
            'Program generation only works with a local server running.',
            'No automated UI tests.',
            'Export covers training, not nutrition, and there is no restore.',
          ],
        },
        {
          heading: 'Next',
          items: [
            'Put nutrition in the export, with the same snapshot rule.',
            'A device check of Android audio with music playing and the screen locked.',
            'Hosted generation, so Generate works away from home.',
          ],
        },
      ],
    },
  ] satisfies Chapter[],
}
