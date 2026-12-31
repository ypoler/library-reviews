#!/usr/bin/env python3
"""Enrich Copy of books_details (enriched_books + enriched_log) from Agron."""

from __future__ import annotations

import argparse
import html
import json
import re
import time
from datetime import datetime, timezone
from urllib.parse import quote

import gspread
import requests

SPREADSHEET_ID = "17q2lJ46ZxwrakEzQ-es4TzBSOExh5Ae-1dRFddHttco"
CATALOG_ORIGIN = "https://nmonosson.agronplus.org"
USER_AGENT = "library-reviews-enrichment/1.0"
KEY_SEP = " | "

HUB_TAB = "enriched_books"
LOG_TAB = "enriched_log"
RUNS_TAB = "enriched_runs"
OVERRIDES_TAB = "src_bookname_overrides"
OVERRIDES_HEADERS = ["מקור", "כותרת מקורית", "מחבר", "מזהה כותר"]
RUNS_HEADERS = [
    "תאריך התחלה",
    "מקור",
    "מגבלה",
    "ממתינים",
    "טופלו",
    "חדשים",
    "מוזגו",
    "כשלים",
    "משך (שניות)",
]

HUB_HEADERS = [
    "מזהה כותר",
    "שם ספר",
    "מחבר",
    "קישור לקטלוג",
    "קישור לכריכה",
    "תקציר",
    "סוגה",
    "מפתח ביקורות",
    "סטטוס ביקורות",
    "מפתח ספרים חדשים",
    "סטטוס ספרים חדשים",
    "מפתח ליפט",
    "סטטוס ליפט",
    "עוד בסדרה",
    "אולי תאהבו גם",
    "עדכון אחרון",
]
COL = {name: idx for idx, name in enumerate(HUB_HEADERS)}

SOURCES = {
    "reviews_adults": {
        "label": "ביקורות-מבוגרים",
        "tab": "src_reviews_adults",
        "title_col": "שם הספר",
        "author_col": "שם הסופר",
        "key_col": "מפתח ביקורות",
        "status_col": "סטטוס ביקורות",
    },
    "reviews_kids": {
        "label": "ביקורות-ילדים",
        "tab": "src_reviews_kids",
        "title_col": "שם הספר",
        "author_col": "שם הסופר",
        "key_col": "מפתח ביקורות",
        "status_col": "סטטוס ביקורות",
    },
    "new_books": {
        "label": "ספרים חדשים",
        "tab": "src_new_books",
        "title_col": "כותר",
        "author_col": "מחבר/ת",
        "key_col": "מפתח ספרים חדשים",
        "status_col": "סטטוס ספרים חדשים",
    },
    "correlations_adults": {
        "label": "ליפט-מבוגרים",
        "tab": "src_correlations_adults",
        "title_cols": ["כותר מקורי", "כותר מקור", "כותר מומלץ"],
        "author_col": None,
        "key_col": "מפתח ליפט",
        "status_col": "סטטוס ליפט",
    },
    "correlations_kids": {
        "label": "ליפט-ילדים",
        "tab": "src_correlations_kids",
        "title_cols": ["כותר מקורי", "כותר מקור", "כותר מומלץ"],
        "author_col": None,
        "key_col": "מפתח ליפט",
        "status_col": "סטטוס ליפט",
    },
}


def normalize_title(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "").strip()).lower()


def decode_html(s: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(s or "").replace("\xa0", " ")).strip()


def strip_tags(s: str) -> str:
    return re.sub(r"<[^>]+>", " ", s or "")


def tokens(s: str) -> list[str]:
    return [t for t in re.split(r"[\s,;.\"'״׳\-–—/]+", (s or "").lower()) if len(t) >= 2]


def authors_overlap(a: str, b: str) -> bool:
    ta, tb = tokens(a), set(tokens(b))
    return bool(ta and tb and any(t in tb for t in ta))


def split_keys(cell: str) -> list[str]:
    return [k.strip() for k in (cell or "").split(KEY_SEP) if k.strip()]


def join_keys(keys: list[str]) -> str:
    seen: list[str] = []
    for k in keys:
        if k and k not in seen:
            seen.append(k)
    return KEY_SEP.join(seen)


def search_catalog(session: requests.Session, title: str) -> list[dict]:
    payload = {
        "new_search": "",
        "filters[line1][field_combo]": "title",
        "filters[line1][search_text]": title,
        "filters[line1][initial_combo]": "contains",
        "filters[line1][sort_combo]": "title",
    }
    res = session.post(f"{CATALOG_ORIGIN}/results/", data=payload, timeout=20)
    res.raise_for_status()
    page = res.text
    cards = []
    pattern = re.compile(
        r'class="agron-title-card[^"]*"\s+id="([^"]+)"([\s\S]*?)(?=class="agron-title-card|$)'
    )
    for m in pattern.finditer(page):
        block = m.group(2)
        title_m = re.search(r'title-details\?title_no=[^"]+">([^<]+)<', block)
        author_m = re.search(r"מחבר/ת:\s*([^<]+)", block)
        img_m = re.search(r'<img[^>]+src="([^"]+)"', block, re.I)
        cards.append(
            {
                "title_no": m.group(1),
                "catalog_title": decode_html(title_m.group(1) if title_m else ""),
                "author": decode_html(author_m.group(1) if author_m else ""),
                "cover_src": img_m.group(1).strip() if img_m else "",
            }
        )
    return cards


def pick_match(raw_title: str, raw_author: str, cards: list[dict]) -> tuple[str, dict | str]:
    if not cards:
        return "fail", "אין תוצאות"
    nt = normalize_title(raw_title)
    titled = [
        c
        for c in cards
        if normalize_title(c["catalog_title"]) == nt
        or normalize_title(c["catalog_title"]).startswith(nt)
    ]
    candidates = titled or cards
    if len(candidates) == 1:
        return "ok", candidates[0]
    if raw_author:
        by_author = [c for c in candidates if authors_overlap(raw_author, c["author"])]
        if len(by_author) == 1:
            return "ok", by_author[0]
        if by_author:
            exact_author = [c for c in by_author if normalize_title(c["catalog_title"]) == nt]
            if len(exact_author) == 1:
                return "ok", exact_author[0]
    exact = [c for c in candidates if normalize_title(c["catalog_title"]) == nt]
    if len(exact) == 1:
        return "ok", exact[0]
    return "fail", f"התאמה לא חד-משמעית ({len(candidates)} תוצאות)"


def fetch_details(session: requests.Session, title_no: str, fallback_cover: str) -> dict:
    url = f"{CATALOG_ORIGIN}/title-details?title_no={quote(title_no)}"
    res = session.get(url, timeout=20)
    res.raise_for_status()
    page = res.text

    def field_after(label: str) -> str:
        idx = page.find(label)
        if idx < 0:
            return ""
        chunk = page[idx : idx + 500]
        m = re.search(r"<a[^>]*>([^<]+)</a>", chunk) or re.search(
            r"</span>\s*<span[^>]*>\s*([^<]+)", chunk
        )
        return decode_html(m.group(1)) if m else ""

    summary = ""
    sm = re.search(r'id="sq-bk-sum"[^>]*>([\s\S]*?)</div>', page, re.I) or re.search(
        r"<h2[^>]*>[\s\S]*?תקציר:?[\s\S]*?</h2>([\s\S]*?)</div>", page, re.I
    )
    if sm:
        lines = []
        for line in re.split(r"[\r\n]+", decode_html(strip_tags(sm.group(1)))):
            cleaned = re.sub(r"\s+", " ", re.sub(r"https?://\S+", " ", line)).strip()
            if cleaned:
                lines.append(cleaned)
        summary = " ".join(lines).strip()

    genre = ""
    gm = re.search(r'data-field="genres"[\s\S]*?<dd[^>]*>([\s\S]*?)</dd>', page, re.I)
    if gm:
        genre = decode_html(strip_tags(gm.group(1)))
    if not genre:
        genre = field_after("ז'אנר:") or field_after("ז'אנר")

    cover = ""
    cm = (
        re.search(r'id="titleimg0"[^>]+src=["\']([^"\']+)["\']', page, re.I)
        or re.search(r'src=["\']([^"\']+)["\'][^>]+class=["\']agron-book-cover', page, re.I)
        or re.search(r'ext_image\.php\?q=([^"\'<>]+)', page, re.I)
    )
    if cm:
        raw_cover = cm.group(1).strip()
        cover = (
            f"https://master.library.org.il/ext_image.php?q={raw_cover}"
            if "ext_image.php" in cm.group(0) and not raw_cover.startswith("http")
            else raw_cover
        )
    elif fallback_cover:
        cover = fallback_cover if fallback_cover.startswith("http") else f"{CATALOG_ORIGIN}{fallback_cover}"

    def parse_tiles(section_html: str, limit: int = 6) -> list[dict[str, str]]:
        items: list[dict[str, str]] = []
        for li in re.finditer(r'<li class="sq-tile[^"]*"[^>]*>([\s\S]*?)</li>', section_html, re.I):
            block = li.group(1)
            if "is-current" in li.group(0):
                continue
            href_m = re.search(r'title_no=([^"&\s]+)', block)
            title_m = re.search(r'class="sq-tile-title"[^>]*>([^<]+)<', block)
            img_m = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', block, re.I)
            if not href_m or not title_m:
                continue
            items.append(
                {
                    "id": href_m.group(1).strip(),
                    "title": decode_html(title_m.group(1)),
                    "cover": img_m.group(1).strip() if img_m else "",
                }
            )
            if len(items) >= limit:
                break
        return items

    series_json = ""
    ser_m = re.search(r'data-block="series"([\s\S]*?)</ul>', page, re.I)
    if ser_m:
        ser_html = ser_m.group(1)
        name_m = re.search(r'class="sq-strip-name"[^>]*>([^<]+)<', ser_html)
        ser_items = parse_tiles(ser_html)
        if ser_items:
            series_json = json.dumps(
                {"series": decode_html(name_m.group(1)) if name_m else "", "items": ser_items},
                ensure_ascii=False,
                separators=(",", ":"),
            )

    related_json = ""
    rel_m = re.search(r'אולי תאהבו גם</h2><ul class="sq-tiles">([\s\S]*?)</ul>', page, re.I)
    if rel_m:
        rel_items = parse_tiles(rel_m.group(1))
        if rel_items:
            related_json = json.dumps(rel_items, ensure_ascii=False, separators=(",", ":"))

    return {
        "author": field_after("מחבר/ת:"),
        "genre": genre,
        "summary": summary,
        "cover_url": cover,
        "catalog_url": url,
        "series": series_json,
        "related": related_json,
    }


def collect_source_items(ss: gspread.Spreadsheet, src_name: str) -> list[tuple[str, str]]:
    cfg = SOURCES[src_name]
    try:
        rows = ss.worksheet(cfg["tab"]).get_all_records()
    except gspread.WorksheetNotFound:
        print(f"Source {cfg['tab']}: tab not found, skipping")
        return []
    title_cols = cfg.get("title_cols") or [cfg["title_col"]]
    seen: set[tuple[str, str]] = set()
    items: list[tuple[str, str]] = []
    for row in rows:
        author = str(row.get(cfg["author_col"], "")).strip() if cfg["author_col"] else ""
        for col in title_cols:
            title = str(row.get(col, "")).strip()
            if not title or (title, author) in seen:
                continue
            seen.add((title, author))
            items.append((title, author))
    print(f"Source {cfg['tab']}: {len(rows)} rows -> {len(items)} unique titles")
    if rows and not items:
        print(f"  Available headers in {cfg['tab']}: {list(rows[0].keys())}")
    return items


def ensure_tab(ss: gspread.Spreadsheet, title: str, headers: list[str]) -> gspread.Worksheet:
    try:
        return ss.worksheet(title)
    except gspread.WorksheetNotFound:
        ws = ss.add_worksheet(title=title, rows=1000, cols=len(headers))
        ws.append_row(headers, value_input_option="USER_ENTERED")
        return ws


def load_overrides(ss: gspread.Spreadsheet) -> dict[tuple[str, str, str], str]:
    ws = ensure_tab(ss, OVERRIDES_TAB, OVERRIDES_HEADERS)
    label_to_src = {cfg["label"]: s_name for s_name, cfg in SOURCES.items()}
    label_to_src.update(
        {
            "reviews": "reviews_adults",
            "ביקורות": "reviews_adults",
            "correlations": "correlations_adults",
            "ליפט": "correlations_adults",
        }
    )
    overrides: dict[tuple[str, str, str], str] = {}
    for row in ws.get_all_records():
        raw_src = str(row.get("מקור", "")).strip()
        src = raw_src if raw_src in SOURCES else label_to_src.get(raw_src, "")
        title = str(row.get("כותרת מקורית", "")).strip()
        author = str(row.get("מחבר", "")).strip()
        cid = str(row.get("מזהה כותר", "")).strip()
        if src and title and cid:
            overrides[(src, title, author)] = cid
    return overrides


def main() -> None:
    parser = argparse.ArgumentParser(description="Enrich Copy of books_details from Agron.")
    parser.add_argument("--dry-run", action="store_true", help="Do not write to Google Sheets.")
    parser.add_argument("--limit", type=int, default=30, help="Max pending titles per run.")
    parser.add_argument("--source", choices=["all", *SOURCES.keys()], default="all")
    parser.add_argument("--credentials", help="Path to service account JSON (optional).")
    args = parser.parse_args()

    gc = (
        gspread.service_account(filename=args.credentials)
        if args.credentials
        else gspread.service_account()
    )
    ss = gc.open_by_key(SPREADSHEET_ID)
    hub_ws = ensure_tab(ss, HUB_TAB, HUB_HEADERS)
    log_ws = ensure_tab(ss, LOG_TAB, ["זמן", "מקור", "כותרת מקורית", "מחבר", "סטטוס", "פירוט"])
    overrides = load_overrides(ss)

    hub_values = hub_ws.get_all_values()
    by_catalog_id: dict[str, tuple[int, list[str]]] = {}
    done_keys: dict[str, set[str]] = {s: set() for s in SOURCES}

    for r_idx, row in enumerate(hub_values[1:], start=2):
        padded = row + [""] * (len(HUB_HEADERS) - len(row))
        cid = padded[COL["מזהה כותר"]].strip()
        if cid:
            by_catalog_id[cid] = (r_idx, padded)
        for s_name, cfg in SOURCES.items():
            status = padded[COL[cfg["status_col"]]].strip()
            if status.startswith("OK") or status == "fail":
                done_keys[s_name].update(split_keys(padded[COL[cfg["key_col"]]]))

    target_sources = list(SOURCES.keys()) if args.source == "all" else [args.source]
    pending: list[tuple[str, str, str]] = []
    for s_name in target_sources:
        for title, author in collect_source_items(ss, s_name):
            if title not in done_keys[s_name]:
                pending.append((s_name, title, author))

    print(f"Pending titles: {len(pending)} (processing up to {args.limit}, dry_run={args.dry_run})")
    started_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    t0 = time.monotonic()
    session = requests.Session()
    session.headers.update({"User-Agent": USER_AGENT})

    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    new_rows: list[list[str]] = []
    updates: list[tuple[int, list[str]]] = []
    logs: list[list[str]] = []

    for s_name, raw_title, raw_author in pending[: args.limit]:
        cfg = SOURCES[s_name]
        try:
            override_cid = overrides.get((s_name, raw_title, raw_author)) or overrides.get(
                (s_name, raw_title, "")
            )
            if override_cid:
                cid = override_cid
                status_val = "OK (override)"
                catalog_title = raw_title
                card_author = raw_author
                fallback_cover = ""
            else:
                cards = search_catalog(session, raw_title)
                status, result = pick_match(raw_title, raw_author, cards)
                if status != "ok":
                    logs.append([now_str, cfg["label"], raw_title, raw_author, "would_fail" if args.dry_run else "fail", str(result)])
                    print(f"[FAIL] {cfg['label']} | {raw_title} -> {result}")
                    continue
                card = result  # type: ignore[assignment]
                cid = card["title_no"]
                status_val = "OK"
                catalog_title = card["catalog_title"] or raw_title
                card_author = card["author"]
                fallback_cover = card["cover_src"]

            if cid in by_catalog_id:
                r_idx, existing = by_catalog_id[cid]
                merged_keys = join_keys(split_keys(existing[COL[cfg["key_col"]]]) + [raw_title])
                existing[COL[cfg["key_col"]]] = merged_keys
                existing[COL[cfg["status_col"]]] = status_val
                existing[COL["עדכון אחרון"]] = now_str
                updates.append((r_idx, existing))
                tag = "OVERRIDE-MERGE" if override_cid else "MERGE"
                print(f"[{tag}] {cfg['label']} | {raw_title} -> {cid}")
            else:
                details = fetch_details(session, cid, fallback_cover)
                row = [""] * len(HUB_HEADERS)
                row[COL["מזהה כותר"]] = cid
                row[COL["שם ספר"]] = catalog_title
                row[COL["מחבר"]] = details["author"] or card_author
                row[COL["קישור לקטלוג"]] = details["catalog_url"]
                row[COL["קישור לכריכה"]] = details["cover_url"]
                row[COL["תקציר"]] = details["summary"]
                row[COL["סוגה"]] = details["genre"]
                row[COL["עוד בסדרה"]] = details["series"]
                row[COL["אולי תאהבו גם"]] = details["related"]
                row[COL[cfg["key_col"]]] = raw_title
                row[COL[cfg["status_col"]]] = status_val
                row[COL["עדכון אחרון"]] = now_str
                new_rows.append(row)
                by_catalog_id[cid] = (-1, row)
                tag = "OVERRIDE-NEW" if override_cid else "NEW"
                print(f"[{tag}] {cfg['label']} | {raw_title} -> {cid}")
            time.sleep(0.25)
        except Exception as exc:
            logs.append([now_str, cfg["label"], raw_title, raw_author, "would_fail" if args.dry_run else "fail", str(exc)])
            print(f"[ERROR] {cfg['label']} | {raw_title} -> {exc}")

    if not args.dry_run:
        for r_idx, row in updates:
            if r_idx > 0:
                hub_ws.update(range_name=f"A{r_idx}:P{r_idx}", values=[row])
        if new_rows:
            hub_ws.append_rows(new_rows, value_input_option="USER_ENTERED")
        if logs:
            log_ws.append_rows(logs, value_input_option="USER_ENTERED")
        runs_ws = ensure_tab(ss, RUNS_TAB, RUNS_HEADERS)
        duration_sec = round(time.monotonic() - t0, 1)
        processed = min(len(pending), args.limit)
        runs_ws.append_row(
            [
                started_at,
                args.source,
                args.limit,
                len(pending),
                processed,
                len(new_rows),
                len(updates),
                len(logs),
                duration_sec,
            ],
            value_input_option="USER_ENTERED",
        )

    print(f"Done. new={len(new_rows)}, merged={len(updates)}, failures={len(logs)}")


if __name__ == "__main__":
    main()
