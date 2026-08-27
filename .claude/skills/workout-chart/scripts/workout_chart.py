#!/usr/bin/env python3
"""Query workouts from the Neon database and render a monthly bar chart PNG.

Runs on the system Python with no installs: it uses only the standard library
plus `requests` and `Pillow`, both already present. The database is reached over
Neon's HTTP SQL endpoint, so no Postgres driver is required.

Usage:
    python3 .claude/skills/workout-chart/scripts/workout_chart.py \
        [--months 12] [--out charts/workouts-by-month.png] \
        [--theme light|dark] [--user-id CLERK_ID] [--env .env] [--print-data]
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import os
import re
import sys
from pathlib import Path

try:
    import requests
    from PIL import Image, ImageDraw, ImageFont
except ImportError as exc:  # pragma: no cover - environment guard
    sys.exit(
        f"Missing dependency: {exc.name}. Both `requests` and `Pillow` ship with "
        "the system Python here; do not install anything without asking the user."
    )

# --- design tokens (dataviz reference palette, validated in both modes) -------

THEMES = {
    "light": {
        "surface": "#fcfcfb",
        "text": "#0b0b0b",
        "secondary": "#52514e",
        "muted": "#898781",
        "grid": "#e1e0d9",
        "baseline": "#c3c2b7",
        "series": "#2a78d6",
    },
    "dark": {
        "surface": "#1a1a19",
        "text": "#ffffff",
        "secondary": "#c3c2b7",
        "muted": "#898781",
        "grid": "#2c2c2a",
        "baseline": "#383835",
        "series": "#3987e5",
    },
}

FONT_DIRS = [
    "/usr/share/fonts/truetype/dejavu",
    "/usr/share/fonts/TTF",
    "/Library/Fonts",
]

# 2x supersampling: Pillow draws aliased edges, so render big and downsample.
SS = 2


# --- database ----------------------------------------------------------------


def read_database_url(env_path: Path) -> str:
    """Pull DATABASE_URL from the environment, falling back to the .env file."""
    from_env = os.environ.get("DATABASE_URL")
    if from_env:
        return from_env.strip()

    if not env_path.is_file():
        sys.exit(f"No DATABASE_URL in the environment and no env file at {env_path}")

    match = re.search(
        r"""^\s*(?:export\s+)?DATABASE_URL\s*=\s*["']?([^"'\r\n]+)["']?\s*$""",
        env_path.read_text(),
        re.MULTILINE,
    )
    if not match:
        sys.exit(f"DATABASE_URL not found in {env_path}")
    return match.group(1).strip()


def run_sql(database_url: str, query: str, params: list | None = None) -> list[list]:
    """Execute one statement through Neon's HTTP SQL endpoint.

    The connection string is sent as a header and is never logged; error output
    below is scrubbed so a failing request cannot leak the password.
    """
    host_match = re.search(r"@([^/@]+)/", database_url)
    if not host_match:
        sys.exit("DATABASE_URL is not a valid postgres connection string")
    host = host_match.group(1).split("?")[0]

    if not host.endswith(".neon.tech"):
        sys.exit(
            f"Host {host} is not a Neon endpoint. This script talks to Neon over "
            "HTTP; for other Postgres hosts a driver would be needed."
        )

    response = requests.post(
        f"https://{host}/sql",
        headers={
            "Neon-Connection-String": database_url,
            "Neon-Raw-Text-Output": "true",
            "Neon-Array-Mode": "true",
            "Content-Type": "application/json",
        },
        json={"query": query, "params": params or []},
        timeout=30,
    )
    if response.status_code != 200:
        body = response.text.replace(database_url, "<connection-string>")
        sys.exit(f"Query failed ({response.status_code}): {body[:500]}")
    return response.json()["rows"]


def fetch_monthly_counts(
    database_url: str, months: int, user_id: str | None
) -> list[tuple[dt.date, int]]:
    """Workout counts per calendar month, oldest first, zero-filled."""
    query = """
        with span as (
          select date_trunc('month', now()) - (interval '1 month' * gs) as month
          from generate_series(0, $1::int - 1) as gs
        )
        select to_char(span.month, 'YYYY-MM') as month,
               count(w.id)::text as workouts
        from span
        left join workouts w
          on date_trunc('month', w.started_at) = span.month
         and ($2::text is null or w.user_id = $2::text)
        group by span.month
        order by span.month
    """
    rows = run_sql(database_url, query, [str(months), user_id])
    return [
        (dt.date(int(month[:4]), int(month[5:7]), 1), int(count))
        for month, count in rows
    ]


# --- drawing helpers ---------------------------------------------------------


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    for directory in FONT_DIRS:
        candidate = Path(directory) / name
        if candidate.is_file():
            return ImageFont.truetype(str(candidate), size * SS)
    return ImageFont.load_default(size * SS)


def text_size(draw: ImageDraw.ImageDraw, text: str, font) -> tuple[int, int]:
    left, top, right, bottom = draw.textbbox((0, 0), text, font=font)
    return right - left, bottom - top


def nice_ticks(vmax: int, target: int = 5) -> tuple[int, int]:
    """Return (axis_top, step) as whole numbers - workouts are counts."""
    if vmax <= 0:
        return 1, 1
    raw = vmax / target
    magnitude = 10 ** math.floor(math.log10(raw)) if raw > 0 else 1
    for multiple in (1, 2, 2.5, 5, 10):
        step = multiple * magnitude
        if raw <= step:
            break
    step = max(1, int(round(step)))
    return int(math.ceil(vmax / step) * step), step


def render_chart(
    data: list[tuple[dt.date, int]], out_path: Path, theme: str, subject: str
) -> None:
    c = THEMES[theme]
    W, H = 1200, 680
    image = Image.new("RGB", (W * SS, H * SS), c["surface"])
    draw = ImageDraw.Draw(image)

    def px(v: float) -> float:
        return v * SS

    f_title = load_font(30, bold=True)
    f_subtitle = load_font(16)
    f_axis = load_font(14)
    f_label = load_font(15, bold=True)
    f_note = load_font(12)

    total = sum(count for _, count in data)
    first, last = data[0][0], data[-1][0]
    draw.text(
        (px(48), px(38)), "Workouts per month", font=f_title, fill=c["text"]
    )
    span = f"{first:%b %Y} - {last:%b %Y}"
    counted = f"{total} workout{'' if total == 1 else 's'}"
    draw.text(
        (px(48), px(82)),
        f"{span}  |  {counted}  |  {subject}",
        font=f_subtitle,
        fill=c["secondary"],
    )

    # Plot frame
    left, right, top, bottom = 88.0, W - 64.0, 140.0, H - 88.0
    axis_top, step = nice_ticks(max(count for _, count in data))
    plot_h = bottom - top

    def y_for(value: float) -> float:
        return bottom - (value / axis_top) * plot_h

    # Gridlines behind the marks, hairline and recessive.
    for tick in range(0, axis_top + 1, step):
        y = y_for(tick)
        if tick > 0:
            draw.line(
                [(px(left), px(y)), (px(right), px(y))], fill=c["grid"], width=SS
            )
        label = str(tick)
        w, h = text_size(draw, label, f_axis)
        draw.text(
            (px(left - 14) - w, px(y) - h / 2 - SS), label, font=f_axis, fill=c["muted"]
        )

    draw.line(
        [(px(left), px(bottom)), (px(right), px(bottom))],
        fill=c["baseline"],
        width=2 * SS,
    )

    # Bars: thin marks, 4px rounded data-ends, >=2px surface gap between neighbours.
    slot = (right - left) / len(data)
    bar_w = min(slot * 0.62, 56.0)
    peak = max(count for _, count in data)

    for index, (month, count) in enumerate(data):
        cx = left + slot * (index + 0.5)
        x0, x1 = cx - bar_w / 2, cx + bar_w / 2

        if count > 0:
            y = y_for(count)
            # Keep a 1-count bar visible even on a tall axis.
            y = min(y, bottom - 3)
            draw.rounded_rectangle(
                [(px(x0), px(y)), (px(x1), px(bottom))],
                radius=4 * SS,
                fill=c["series"],
                corners=(True, True, False, False),
            )
            # Label selectively: the peak month carries the number, in ink not series colour.
            if count == peak:
                label = str(count)
                w, h = text_size(draw, label, f_label)
                draw.text(
                    (px(cx) - w / 2, px(y) - h - px(10)),
                    label,
                    font=f_label,
                    fill=c["text"],
                )

        name = f"{month:%b}"
        w, h = text_size(draw, name, f_axis)
        draw.text((px(cx) - w / 2, px(bottom + 14)), name, font=f_axis, fill=c["muted"])
        # Year marks the start of the range and every January.
        if index == 0 or month.month == 1:
            year = f"{month:%Y}"
            w, h = text_size(draw, year, f_axis)
            draw.text(
                (px(cx) - w / 2, px(bottom + 34)), year, font=f_axis, fill=c["muted"]
            )

    stamp = dt.date.today().isoformat()
    draw.text(
        (px(48), px(H - 34)),
        f"Source: workouts.started_at  |  generated {stamp}",
        font=f_note,
        fill=c["muted"],
    )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    image.resize((W, H), Image.LANCZOS).save(out_path, "PNG")


# --- entry point -------------------------------------------------------------


def main() -> None:
    root = Path(__file__).resolve().parents[4]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--months", type=int, default=12, help="months back (default 12)")
    parser.add_argument(
        "--out",
        type=Path,
        default=root / "charts" / "workouts-by-month.png",
        help="output PNG path",
    )
    parser.add_argument("--theme", choices=("light", "dark"), default="light")
    parser.add_argument("--user-id", default=None, help="limit to one Clerk user id")
    parser.add_argument("--env", type=Path, default=root / ".env", help="env file path")
    parser.add_argument(
        "--print-data", action="store_true", help="also print the rows as JSON"
    )
    args = parser.parse_args()

    if args.months < 1:
        sys.exit("--months must be at least 1")

    database_url = read_database_url(args.env)
    data = fetch_monthly_counts(database_url, args.months, args.user_id)
    subject = f"user {args.user_id}" if args.user_id else "all users"
    render_chart(data, args.out, args.theme, subject)

    if args.print_data:
        print(
            json.dumps(
                [{"month": f"{m:%Y-%m}", "workouts": c} for m, c in data], indent=2
            )
        )
    print(f"Wrote {args.out} ({sum(c for _, c in data)} workouts across {len(data)} months)")


if __name__ == "__main__":
    main()
