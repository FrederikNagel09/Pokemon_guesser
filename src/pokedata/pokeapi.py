import hashlib
import json
import urllib.request
from pathlib import Path
from typing import Any

USER_AGENT = "pokemon-guesser-data-fetcher"
TIMEOUT_S = 30


def fetch_json(url: str, cache_dir: Path) -> dict[str, Any]:
    """Fetch JSON from a URL, using an on-disk cache keyed by the URL hash.

    Args:
        url: Full URL to fetch (str).
        cache_dir: Directory holding cached responses (Path); created if missing.

    Returns:
        Parsed JSON object (dict[str, Any]).
    """
    cache_file = cache_dir / f"{hashlib.sha256(url.encode()).hexdigest()}.json"
    if cache_file.exists():
        data: dict[str, Any] = json.loads(cache_file.read_text(encoding="utf-8"))
        return data
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=TIMEOUT_S) as response:
        body = response.read().decode("utf-8")
    cache_dir.mkdir(parents=True, exist_ok=True)
    cache_file.write_text(body, encoding="utf-8")
    result: dict[str, Any] = json.loads(body)
    return result


def download_file(url: str, dest: Path) -> None:
    """Download a file to dest, skipping if it already exists.

    Args:
        url: Full URL of the file (str).
        dest: Target file path (Path); parent dirs are created.

    Returns:
        None.
    """
    if dest.exists():
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=TIMEOUT_S) as response:
        dest.write_bytes(response.read())
