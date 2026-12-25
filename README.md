# Time. Screen clocks

Forty screen clocks in eight series. Static HTML/CSS/JS, no dependencies, no trackers, works offline after the first visit.

## Series 01

| # | Clock | Route |
|---|-------|-------|
| 01 | Time dilation: uneven seconds, exact minutes | `#/dilation` |
| 02 | Time code: SMPTE HH:MM:SS:FF at 25 fps | `#/timecode` |
| 03 | HTML. Time.: the time as live `<time>` markup | `#/html` |
| 04 | Time stop: freezes, then catches up; hold to stop | `#/stop` |
| 05 | Time time: the time in words (EN / FR) | `#/words` |

## Series 02

| # | Clock | Route | How it shows the time |
|---|-------|-------|-----------------------|
| 06 | Live by the clock. Die by the clock. | `#/livedie` | The sentence is the dial: LIVE at 12, DIE at 6, hands cut through the words (difference blend), seconds in orange |
| 07 | Time is here | `#/here` | A wayfinding loop of 12 hour stops. The pin is YOU ARE HERE; the line fills toward the next stop; the time is set large in the middle |
| 08 | Is it time | `#/isit` | It only answers: Not yet / Soon / Almost, then Yes. for the whole first minute of every hour. Exact time and countdown underneath |
| 09 | Time is all we have | `#/left` | What is left of today, to the second, counting down to midnight. A 24-cell day bar drains and a marker shows the real time now |
| 10 | Time to wait | `#/wait` | A waiting-room board: counter = the hour, ticket now serving = the minute, wait = the seconds |

## Series 03

| # | Clock | Route | How it shows the time |
|---|-------|-------|-----------------------|
| 11 | Time is money | `#/money` | A running meter: 86,400 units per day, one spent every second. Shows units spent and remaining |
| 12 | Do you have the time | `#/doyou` | A conversation. Someone keeps asking for the time in different ways, you keep answering |
| 13 | Time Machine | `#/machine` | A sci-fi control panel showing present coordinates. Velocity: always 1.00×. Destination: always now |
| 14 | Time in a box | `#/inbox` | A shipping manifest. Dimensions = hours × minutes × seconds. Contents: the present moment. Fragile |
| 15 | On time | `#/ontime` | A schedule board tracking whether you're on time for life's daily events |

## Series 04

| # | Clock | Route | How it shows the time |
|---|-------|-------|-----------------------|
| 16 | Time o rama | `#/orama` | Panoramic/cinerama widescreen: time presented as a sweeping letterboxed title card, with hours, minutes, seconds in dramatic typography |
| 17 | Time in a half | `#/half` | Everything halved: time broken down as fractions (24h÷2, 60m÷4, etc.) that resolve to the exact current time |
| 18 | Time half baked | `#/baked` | An oven metaphor: the day bakes from midnight to midnight. Shows doneness state (RAW → WARMING → GOLDEN → DONE) with exact time |
| 19 | Time surprise | `#/surprise` | Mostly calm (pulsing dot), then a different animated reveal of the time for the first 5 seconds of each minute. Reveal style is deterministic from the minute |
| 20 | Time well spent | `#/spent` | A receipt/ledger: each passed hour is a line item on today's tally. Shows hours spent, hours left, and the running total |

## Series 05

| # | Clock | Route | How it shows the time |
|---|-------|-------|-----------------------|
| 21 | Time toupee | `#/toupee` | A bald head whose "hair" is the time: deadpan, awkward, conceptual. The digits sit on top like a hairpiece |
| 22 | Time is precious | `#/precious` | A jewel/auction lot display: hours as carats, minutes as appraisal value, seconds as sparkle/brilliance rating |
| 23 | Time on our hands | `#/hands` | Hands literally: fingers counting hours (up to 12), hands counting minutes in tens/ones, with exact digits |
| 24 | Time crisis | `#/crisis` | An arcade/alert crisis console: calm status at :00 that escalates through the minute, resets at :00 |
| 25 | Time to go | `#/go` | A departures board: next "departure" is the next hour, countdown to go, exact time prominent |

## Series 06

| # | Clock | Route | How it shows the time |
|---|-------|-------|-----------------------|
| 26 | Time is everything | `#/everything` | An everything-index/inventory where every unit of the day is categorized; exact time prominent |
| 27 | Timex | `#/timex` | A watch-ad parody: "takes a licking, keeps on ticking" style deadpan product page/torture-test log, showing exact time |
| 28 | Time soldier | `#/soldier` | Military drill/roll-call/orders: hours as ranks, minutes as marching count, seconds as cadence; 24h orders |
| 29 | Time to fulfill your destiny | `#/destiny` | Epic quest/fate screen: the day as a quest progress, current hour as the chapter, exact time as the prophecy |
| 30 | Tile expansion | `#/tiles` | Time built from a grid of tiles that expand/grow to form digits, resolved to the exact time each second |

## Series 07

| # | Clock | Route | How it shows the time |
|---|-------|-------|-----------------------|
| 31 | Time is. | `#/is` | Minimal declarative sentence: "Time is." followed by the current time as the predicate, deadpan |
| 32 | Time is yours | `#/yours` | The day as a personal gift: shows time as handed to you, with remaining-today vs. used, exact time prominent |
| 33 | Give back time | `#/giveback` | A return/refund counter: seconds being returned/rewinding visual, but still showing exact real time |
| 34 | It's time | `#/its` | An announcement that only declares "It's time." with the exact time and a rotating live context (time for coffee/lunch/bed etc. by hour) |
| 35 | Timed | `#/timed` | A stopwatch/exam-timer aesthetic: a timed test with the day as the exam, elapsed since midnight, exact time prominent |

## Series 08

| # | Clock | Route | How it shows the time |
|---|-------|-------|-----------------------|
| 36 | Time in your hands | `#/inyourhands` | An open palm holds the exact local time in its pad — held, not finger-counted |
| 37 | Time to stop | `#/tostop` | A red stop signal that still shows live local time (the clock itself does not freeze) |
| 38 | Timer | `#/timer` | A kitchen/lab timer set to local time; dial tracks the second; countdown to the next minute ding |
| 39 | Time clock | `#/timeclock` | A factory punch clock stamping the live time onto a time card each second |
| 40 | Time adjustments | `#/adjust` | A calibration panel whose offsets settle to zero on the exact local time |

Controls: swipe or ← → to switch, tap (or `F`) for fullscreen, back / Esc to the index. The screen is kept awake (Wake Lock) while a clock is open.

Wall display (Raspberry Pi):

```
chromium-browser --kiosk --noerrdialogs --disable-infobars "https://sinks56.github.io/time-clocks/?kiosk=1&cycle=60#/dilation"
```

`kiosk=1` hides all controls, `cycle=N` moves to the next clock every N seconds (minimum 5). Leave out `cycle` to stay on one clock.
`series=1`, `series=2`, `series=3`, `series=4`, `series=5`, `series=6`, `series=7`, or `series=8` limits the cycle to one series; leave it out to cycle through all forty.

```
.../time-clocks/?kiosk=1&cycle=60&series=4#/orama
```

The index has a Wall mode tile for each series and one for all forty.

Tests: headless Chrome (Playwright), phone 412×915 and 360×640, desktop 1280×800, wall 1920×1080, plus fixed-time checks (on the hour, midnight).
