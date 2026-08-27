---
name: workout-chart
description: Query the workouts table in the project database and render a bar chart PNG of workouts per month for the past year (x = month, y = number of workouts). Use this whenever the user asks to chart, plot, graph, or visualise workouts, training frequency, workouts per month, workout history, or "how often have I trained" — and any time they want workout data from the database turned into an image, even if they don't say the word "chart".
---

# Workout chart

Pulls workout counts per calendar month straight from the Neon database named by
`DATABASE_URL` and writes a bar chart PNG.

## Run it

```bash
python3 .claude/skills/workout-chart/scripts/workout_chart.py
```

Writes `charts/workouts-by-month.png` (1200×680) and prints the row count. That
default — the last 12 months, all users, light theme — is what almost every
request means; run it bare before reaching for flags.

| Flag | Default | Use it for |
|---|---|---|
| `--months N` | `12` | A different window ("last 6 months", "past 2 years" → `24`) |
| `--out PATH` | `charts/workouts-by-month.png` | A different destination; parent dirs are created |
| `--theme light\|dark` | `light` | A chart going onto a dark background |
| `--user-id ID` | all users | One athlete's chart — takes a Clerk user id, matched against `workouts.user_id` |
| `--env PATH` | `.env` | A different env file |
| `--print-data` | off | Also dump the monthly rows as JSON, e.g. to quote numbers back to the user |

Always show the user the rendered PNG (read the image, or `SendUserFile`) rather
than only reporting that it was written.

## How it reaches the database

No installs, ever. This machine's Python has `requests` and `Pillow` and nothing
else relevant — **no matplotlib, no psycopg** — and the user has asked that
nothing be installed. The script works within that:

- **Query** — `DATABASE_URL` is read from the environment, else parsed out of
  `.env`. The host is a Neon endpoint, so the SQL goes over Neon's HTTP SQL API
  (`POST https://<host>/sql`) with the connection string in the
  `Neon-Connection-String` header. That is why no Postgres driver is needed.
- **Plot** — bars are drawn with Pillow at 2× and downsampled, which is what
  gives the edges their antialiasing.

If either assumption ever breaks — a non-Neon host, or a missing library — the
script exits with a plain message. Do not fix it by installing a package; tell
the user what is missing and let them decide.

## The SQL

`generate_series` builds the month spine first and the workouts are joined onto
it, so months with no training render as real zeros instead of vanishing:

```sql
with span as (
  select date_trunc('month', now()) - (interval '1 month' * gs) as month
  from generate_series(0, $1::int - 1) as gs
)
select to_char(span.month, 'YYYY-MM'), count(w.id)::text
from span
left join workouts w
  on date_trunc('month', w.started_at) = span.month
 and ($2::text is null or w.user_id = $2::text)
group by span.month
order by span.month
```

A workout is counted in the month it **started** (`workouts.started_at`), which
counts planned-but-unfinished sessions too. If the user wants only finished
sessions, switch the join to `w.completed_at` and add `w.completed_at is not null`.

## Chart conventions

The design follows the `dataviz` skill; its palette is already validated for
both themes, so keep these as they are unless the user asks otherwise:

- One series, one colour (`#2a78d6` light / `#3987e5` dark) — a single series
  gets **no legend**, the title names it.
- 4px rounded tops on bars anchored to the baseline; recessive hairline grid;
  axis and label text in ink tokens, never in the series colour.
- Only the peak month is direct-labelled. Do not put a number on every bar —
  the y-axis carries the rest.

## Secrets

The connection string is a credential. It travels in a request header, is never
printed, and error output is scrubbed of it before display. Keep it that way: no
echoing `.env`, no putting the URL in a command line or a log.
