# DaySync — Wireframes

ASCII-grade only; treat the actual rendered UI as the source of truth.

## Unlocked dashboard (default)

```
┌────────────────────┬─────────────────────────────────────────────────────────┐
│ May 2026   [↑] [🔒]│  ◀  May 2026  ▶   [Today]                 [Month ▾]    │
│                    │  ─────────────────────────────────────────────────────  │
│ ┌──────┐ ┌───────┐ │  Sun  Mon  Tue  Wed  Thu  Fri  Sat                      │
│ │Spent │ │Income │ │  ┌─────────────────────────────────┐  ┌────────────┐    │
│ │$782  │ │$2,200 │ │  │ . . .  M T W T F S S            │  │  TODAY     │    │
│ └──────┘ └───────┘ │  │     ●●                          │  │  Wed May 10│    │
│                    │  │           ●                     │  │  ▌ 9:00 …  │    │
│      ◯ Donut       │  │                ●● ●            │  │  ▌ 12:00 …│    │
│      / category    │  │ ...                            │  │  ─────────│    │
│                    │  │ (6-week month grid, events as │  │  TOMORROW  │    │
│ Needs a category   │  │  colored pills / dots)         │  │  ▌ 9:30 …  │    │
│ • Lyft 8.40   [▼] │  └─────────────────────────────────┘  └────────────┘    │
│ • USPS  4.10  [▼] │                                                          │
└────────────────────┴──────────────────────────────────────────────[🌙]──────┘
```

## Locked

The calendar panel is unchanged. The expense panel becomes:

```
┌────────────────────┐
│                    │
│        🔒          │
│   ENTER PASSCODE   │
│                    │
│   ○  ●  ●  ○       │
│                    │
│   [1] [2] [3]      │
│   [4] [5] [6]      │
│   [7] [8] [9]      │
│       [0] [⌫]      │
│                    │
└────────────────────┘
```

Four dots fill as digits are entered. On a wrong PIN the row shakes and resets;
on a correct PIN, the panel swaps back to the unlocked content. A physical
keyboard also works (0–9 and Backspace).

## Day view (calendar)

```
◀  Wednesday, May 10, 2026  ▶  [Today]    [Day ▾]
──────────────────────────────────────────────────
 9:00 – 9:30
 ▌  Standup
 ▌  Conference Room A

10:00 – 11:00
 ▌  Roadmap review

12:00 – 1:00
 ▌  Lunch w/ Jordan
 ▌  Mama's Pho
```
