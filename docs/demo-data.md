# Workout demo data and captures

Everything the case study shows about the Workout app (the interactive mock, the
seven phone screenshots, their captions and alt text) uses one synthetic dataset.
It has no real names, no real health data and no one's actual log.

## The dataset

`src/components/workout-mock/data.ts` is the source of truth:

- **Strength Block**: 2 days (Upper, Lower), 6 weeks, deload in week 6, RIR
  schedule 3, 2, 2, 1, 1, 1.
- **Sessions**: weeks 1 to 4 Upper and weeks 1 to 3 Lower, on a fixed cadence:
  Upper, Lower 3 days later, the next Upper 4 days after that. Week 4's Upper was
  5 days ago; week 4's Lower is next.
- **Bench**: 95, 100, 105, 110 lb for 5 reps in weeks 1 to 4.
- **Food today**: 11 entries in 4 meals. Calories are summed from unrounded
  entries (1,768.6, shown as 1,769). The meal subtotals are rounded one by one
  (477 + 565 + 529 + 197 = 1,768).
- **Targets**: 2,000 kcal, 155 g protein, 50 g fat, 235 g carbs. They are typed in
  one by one, as in the app; at 4/9/4 kcal per gram the macros come to 2,010 kcal.
- **Weigh-ins**: every 3 days from 28 days ago to yesterday, 174.5 to 172.9 lb,
  goal 170 lb. Calories logged on 13 of the last 19 days.

### Dates

Every date in the mock is an offset in days from `TODAY`, local midnight on the
day the page is opened. Apart from that offset the data never changes, so the
mock does not age and needs no regeneration command: it is computed when the
page loads.

## The screenshots

`public/media/workout/01-home.jpg` to `07-player.jpg` are real captures of the
app (690 × 1500), taken on 20 December 2026 with this dataset entered on the
phone. They show that day's dates. Captions and alt text describe what each image
actually shows.

They can't be regenerated from this repository: they need the app running in the
iOS Simulator on a Mac. Known differences from the current dataset, to fix at
the next capture:

- `02-block-week.jpg` and `04-progression.jpg` show week 4's Upper on
  2026-12-18. On the cadence above it is 2026-12-15 (5 days before the capture
  date). Update the alt text of both when they are recaptured.
- `01-home.jpg`, `05-food.jpg` and `06-body.jpg` have their last row cut off
  behind the tab bar; `04-progression.jpg` cuts off the week 1 card. Scroll so
  each list ends on a whole row, or crop on a row boundary, before capturing.
- The bench photo in `07-player.jpg` (from the open free-exercise-db library)
  shows heavier plates than the logged 110 lb. The caption says the photo shows
  the movement, not the load.

### Recapture steps (on the Mac)

1. Build the app for the iOS Simulator (`npx expo run:ios`) on a simulator with
   the same screen shape as the current captures: 402 × 874 points, which scale
   to 690 × 1500.
2. Set a clean status bar:
   `xcrun simctl status_bar booted override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3`.
3. Enter the dataset above in the app, with each date counted back from the
   capture day. The workout-app repository has no demo seed or import yet, so
   this is by hand (backlog: a script that writes this dataset through the app's
   own repositories, see that repository's docs/public-repo-plan.md).
4. Capture each screen with `xcrun simctl io booted screenshot <file>.png`,
   scale to 690 × 1500 and save as JPEG in `public/media/workout/`.
5. Update dates in the alt text in `src/data/workout.ts`, and the capture date
   in `data.ts`, the mock's caption and this file.

## Link-preview images and icons

`public/og/*.png`, `public/favicon-32.png`, `public/favicon.ico` and
`public/apple-touch-icon.png` are rendered from `scripts/og/`:

```sh
node scripts/og/render.cjs           # needs Playwright with Chromium
python3 -c "from PIL import Image; Image.open('public/favicon-32.png').save('public/favicon.ico', sizes=[(32,32),(16,16)])"
```
