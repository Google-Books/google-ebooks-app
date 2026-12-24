"""محتوای برنامه: کاور کتاب، انتخاب روزانه‌ی هفت کتاب هر موضوع، و متن جزئیات ۲۴ ساعته (Groq).

اصل‌ها:
- Groq فقط وقتی صدا زده می‌شود که لازم است: یک‌بار برای هر موضوع در روز، و یک‌بار برای هر کتاب به هر زبان در ۲۴ ساعت.
- متن‌ها در app_book_text ذخیره می‌شوند و تا پایان ۲۴ ساعت دوباره ساخته نمی‌شوند.
- کاور از منابع عمومی بدون کلید گرفته می‌شود (Internet Archive و Open Library) و نتیجه ذخیره می‌شود.
"""
import asyncio
import json
import logging
import os
import re
import time
from datetime import datetime, timedelta, timezone

import aiohttp

import db

log = logging.getLogger("miniapp.content")

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
# مدل خودکار انتخاب می‌شود: ابتدا فهرست مدل‌های حساب گرفته می‌شود و بهترین مدل چت انتخاب می‌شود.
# متغیر GROQ_MODEL اختیاری است و فقط در صورت وجود در فهرست حساب استفاده می‌شود.
GROQ_MODEL = os.environ.get("GROQ_MODEL", "").strip()
PREFERRED_MODELS = [
    "llama-3.3-70b-versatile",
    "llama-3.1-70b-versatile",
    "llama-3.1-8b-instant",
    "mixtral-8x7b-32768",
    "gemma2-9b-it",
]
NON_CHAT_MARKERS = ("whisper", "tts", "guard", "embed", "orpheus", "safeguard", "vision")
MODEL_TTL = 24 * 3600          # انتخاب مدل هر ۲۴ ساعت یک‌بار تازه می‌شود
RETRY_AFTER_ERROR = 30 * 60    # اگر فهرست مدل‌ها نیامد، بعد از ۳۰ دقیقه دوباره امتحان می‌شود
AI_PAUSE_SECONDS = 6 * 3600    # اگر هیچ مدلی کار نکرد، هوش مصنوعی این مدت آرام می‌گیرد
_model_cache = {"model": None, "at": 0.0}
_ai_paused_until = 0.0
_pause_logged = False
PICKS_PER_TOPIC = 7
CANDIDATES_PER_TOPIC = 60
TEXT_TTL = timedelta(hours=24)
SUMMARY_MAX_WORDS = 150

LANG_NAMES = {
    "en": "English", "fa": "Persian", "prs": "Dari Persian", "ps": "Pashto", "ur": "Urdu",
    "hi": "Hindi", "bn": "Bengali", "zh": "Chinese", "ar": "Arabic", "ru": "Russian",
    "es": "Spanish", "pt": "Portuguese", "fr": "French", "de": "German", "ja": "Japanese",
    "ml": "Malayalam", "he": "Hebrew",
}

_locks: dict = {}


def _lock(key) -> asyncio.Lock:
    if key not in _locks:
        _locks[key] = asyncio.Lock()
    return _locks[key]


def _today() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


# ---------- Groq ----------
async def _list_models(key: str) -> list[str]:
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=20)) as s:
        async with s.get("https://api.groq.com/openai/v1/models", headers={"Authorization": f"Bearer {key}"}) as r:
            if r.status != 200:
                raise RuntimeError(f"models list http {r.status}")
            data = await r.json()
    return [m["id"] for m in data.get("data", []) if m.get("id")]


async def _pick_model(key: str, force: bool = False) -> str | None:
    """بهترین مدل چت حساب را انتخاب می‌کند و تا ۲۴ ساعت نگه می‌دارد."""
    now = time.time()
    if not force and _model_cache["model"] and now - _model_cache["at"] < MODEL_TTL:
        return _model_cache["model"]
    ids = await _list_models(key)
    chat = [i for i in ids if not any(x in i.lower() for x in NON_CHAT_MARKERS)]
    chosen = GROQ_MODEL if GROQ_MODEL in chat else None
    if not chosen:
        chosen = next((m for m in PREFERRED_MODELS if m in chat), None)
    if not chosen and chat:
        chosen = chat[0]
    if chosen:
        _model_cache.update(model=chosen, at=now)
    return chosen


async def _chat(key: str, model: str, system: str, user: str, max_tokens: int):
    payload = {"model": model, "temperature": 0.4, "max_tokens": max_tokens,
               "response_format": {"type": "json_object"},
               "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=40)) as s:
        async with s.post(GROQ_URL, json=payload, headers={"Authorization": f"Bearer {key}"}) as r:
            return r.status, await r.text()


async def groq_json(system: str, user: str, max_tokens: int) -> dict | None:
    """یک پاسخ JSON از Groq با مدلی که حساب شما دارد. خطاها لاگ می‌شوند ولی تکرار نمی‌شوند."""
    global _ai_paused_until, _pause_logged
    key = os.environ.get("GROQ_API_KEY", "")
    if not key or time.time() < _ai_paused_until:
        return None
    try:
        model = await _pick_model(key)
    except Exception:
        _ai_paused_until = time.time() + RETRY_AFTER_ERROR
        log.warning("could not read Groq model list; retrying in 30 minutes")
        return None
    if not model:
        _ai_paused_until = time.time() + AI_PAUSE_SECONDS
        log.warning("no chat model is available for this Groq account; AI is paused for 6 hours")
        return None
    status, text = await _chat(key, model, system, user, max_tokens)
    if status == 404 or "model_not_found" in text:
        model = await _pick_model(key, force=True)  # فهرست را دوباره بگیر و یک بار دیگر امتحان کن
        if model:
            status, text = await _chat(key, model, system, user, max_tokens)
    if status != 200:
        log.warning("groq http %s", status)
        _ai_paused_until = time.time() + RETRY_AFTER_ERROR
        return None
    _pause_logged = False
    try:
        return json.loads(json.loads(text)["choices"][0]["message"]["content"])
    except (ValueError, KeyError, IndexError, TypeError):
        log.warning("groq returned an unreadable answer")
        return None


# ---------- کاور ----------
async def _head_ok(session: aiohttp.ClientSession, url: str) -> bool:
    try:
        async with session.get(url, allow_redirects=True) as r:
            return r.status == 200 and (r.headers.get("Content-Type", "").startswith("image/"))
    except Exception:
        return False


async def find_cover(title: str, author: str, book_link: str) -> tuple[str | None, str]:
    """کاور را از منابع عمومی پیدا می‌کند: اول Internet Archive، بعد Open Library."""
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=12)) as s:
        m = re.search(r"archive\.org/details/([^/?#\s]+)", book_link or "")
        if m:
            url = f"https://archive.org/services/img/{m.group(1)}"
            if await _head_ok(s, url):
                return url, "internet_archive"
        try:
            q = {"title": title[:120], "limit": "1"}
            if author:
                q["author"] = author[:80]
            async with s.get("https://openlibrary.org/search.json", params=q) as r:
                docs = (await r.json()).get("docs", []) if r.status == 200 else []
            if docs and docs[0].get("cover_i"):
                url = f"https://covers.openlibrary.org/b/id/{docs[0]['cover_i']}-L.jpg"
                if await _head_ok(s, url):
                    return url, "open_library"
        except Exception:
            log.exception("open library lookup failed")
    return None, "none"


async def get_cover(book: dict) -> str | None:
    """کاور از کش؛ اگر نبود، یک‌بار پیدا و ذخیره می‌شود (حتی اگر پیدا نشد، تا دوباره تلاش نشود)."""
    rows = await db.table_request("GET", "app_book_covers", params={
        "book_id": f"eq.{book['id']}", "select": "cover_url", "limit": "1"}) or []
    if rows:
        return rows[0].get("cover_url")
    url, source = await find_cover(book.get("title", ""), book.get("author", ""), book.get("book_link", ""))
    await db.table_request("POST", "app_book_covers", params={"on_conflict": "book_id"},
                           body={"book_id": book["id"], "cover_url": url, "source": source},
                           prefer="resolution=merge-duplicates,return=minimal")
    return url


# ---------- انتخاب روزانه‌ی هفت کتاب هر موضوع ----------
async def _topics() -> list[dict]:
    return await db.table_request("GET", "topics", params={"select": "id,key,names"}) or []


async def _candidates(topic_id: int) -> list[dict]:
    return await db.rpc("app_topic_candidates", {"p_topic": topic_id, "p_limit": CANDIDATES_PER_TOPIC}) or []


async def pick_for_topic(topic: dict, used: set) -> list[int]:
    cands = [c for c in await _candidates(topic["id"]) if str(c["book_id"]) not in used]
    if not cands:
        return []
    listing = "\n".join(f'{c["book_id"]} | {c["title"]} | {c.get("author") or ""}' for c in cands)
    ai = await groq_json(
        'Pick the 7 most popular and well-known books from the list. Use each id at most once. '
        'Return JSON: {"picks":[id,...]} and only ids from the list.',
        f"Topic: {topic.get('key')}\nBooks:\n{listing}", max_tokens=200)
    valid = {str(c["book_id"]) for c in cands}
    picks = [str(x) for x in (ai or {}).get("picks", []) if str(x) in valid]
    seen, final = set(), []
    for pid in picks + [str(c["book_id"]) for c in cands]:  # اگر هوش مصنوعی کمتر داد، با فهرست پر می‌شود
        if pid not in seen:
            seen.add(pid)
            final.append(pid)
        if len(final) == PICKS_PER_TOPIC:
            break
    return final


async def ensure_daily_picks() -> int:
    """اگر امروز انتخاب نشده، برای همه‌ی موضوع‌ها هفت کتاب انتخاب و ذخیره می‌کند. هر روز فقط یک‌بار."""
    day = _today()
    existing = await db.table_request("GET", "app_daily_picks", params={"day": f"eq.{day}", "select": "book_id", "limit": "1"}) or []
    if existing:
        return 0
    used: set = set()  # شناسه‌ها به‌صورت متن نگه داشته می‌شوند (UUID)
    rows = []
    for topic in await _topics():
        picks = await pick_for_topic(topic, used)
        for pos, bid in enumerate(picks, 1):
            used.add(str(bid))
            rows.append({"day": day, "genre": topic["key"], "position": pos, "book_id": bid})
    if rows:
        await db.table_request("POST", "app_daily_picks", params={}, body=rows, prefer="return=minimal")
    log.info("daily picks saved for %s: %s rows", day, len(rows))
    return len(rows)


async def daily_picks_loop() -> None:
    """هر ساعت بررسی می‌کند؛ اگر روز جدید شده بود، انتخاب می‌کند."""
    while True:
        try:
            await ensure_daily_picks()
        except asyncio.CancelledError:
            raise
        except Exception:
            log.exception("daily picks cycle failed")
        await asyncio.sleep(3600)


async def topics_with_picks() -> list[dict]:
    """فهرست موضوع‌ها با هفت کتاب امروز، همراه کاور."""
    day = _today()
    picks = await db.table_request("GET", "app_daily_picks", params={
        "day": f"eq.{day}", "select": "genre,position,book_id", "order": "genre.asc,position.asc"}) or []
    by_genre: dict = {}
    for p in picks:
        by_genre.setdefault(p["genre"], []).append(p["book_id"])
    ids = [str(b) for v in by_genre.values() for b in v]
    books = {}
    if ids:
        rows = await db.table_request("GET", "books", params={
            "id": "in.(" + ",".join(f'"{i}"' for i in ids) + ")", "select": "id,title,author,book_link"}) or []
        books = {str(r["id"]): r for r in rows}
    out = []
    for genre, bids in by_genre.items():
        cards = []
        for bid in bids:
            b = books.get(str(bid))
            if not b:
                continue
            cards.append({"id": bid, "title": b.get("title") or "", "author": b.get("author") or "",
                          "cover_url": await get_cover(b)})
        out.append({"genre": genre, "books": cards})
    return out


# ---------- متن جزئیات ۲۴ ساعته ----------
async def get_details(book: dict, lang: str) -> dict | None:
    """متن جزئیات به زبان کاربر. اگر در ۲۴ ساعت گذشته ساخته شده باشد، از ذخیره می‌آید."""
    lang = lang if lang in LANG_NAMES else "en"
    key = (book["id"], lang)
    async with _lock(key):
        cached = await db.table_request("GET", "app_book_text", params={
            "book_id": f"eq.{book['id']}", "lang": f"eq.{lang}", "select": "details,expires_at", "limit": "1"}) or []
        if cached and datetime.fromisoformat(cached[0]["expires_at"].replace("Z", "+00:00")) > datetime.now(timezone.utc):
            return cached[0]["details"]
        ai = await groq_json(
            f"You write short book descriptions in {LANG_NAMES[lang]}. Return only JSON: "
            f'{{"summary":"...","highlights":["...","..."]}}. The summary must be at most {SUMMARY_MAX_WORDS} words '
            "and must not contain any emoji. Highlights: 2 to 3 short items, emoji allowed.",
            f"Title: {book.get('title')}\nAuthor: {book.get('author') or 'unknown'}\nTopic: {book.get('topic') or ''}",
            max_tokens=450)
        if not ai or not ai.get("summary"):
            return None
        summary = " ".join(str(ai["summary"]).split()[:SUMMARY_MAX_WORDS])
        details = {"summary": summary, "highlights": [str(h) for h in ai.get("highlights", [])][:3], "lang": lang}
        expires = datetime.now(timezone.utc) + TEXT_TTL
        await db.table_request("POST", "app_book_text", params={"on_conflict": "book_id,lang"}, body={
            "book_id": book["id"], "lang": lang, "details": details,
            "expires_at": expires.isoformat()}, prefer="resolution=merge-duplicates,return=minimal")
        return details
