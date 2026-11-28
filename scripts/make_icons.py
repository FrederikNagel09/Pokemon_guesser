"""Generate the PWA icons (a pokéball on the app background) using only the stdlib."""

import struct
import zlib
from math import hypot
from pathlib import Path

SIZES = (180, 192, 512)
SUPERSAMPLE = 2  # per axis; cheap anti-aliasing
BG = (30, 30, 30)
BLACK = (0, 0, 0)
WHITE = (255, 255, 255)
RED = (232, 72, 77)
Color = tuple[int, int, int]


def color_at(x: float, y: float) -> Color:
    """Pick the pokéball colour at a point.

    Args:
        x: Horizontal position, 0..1 (float).
        y: Vertical position, 0..1 (float).

    Returns:
        RGB colour (tuple[int, int, int]).
    """
    dx, dy = x - 0.5, y - 0.5
    d = hypot(dx, dy)
    if d > 0.38:
        return BG
    if d > 0.35 or abs(dy) < 0.025 or d < 0.11:
        return WHITE if d < 0.075 else BLACK
    return RED if dy < 0 else WHITE


def render(size: int) -> bytes:
    """Render the icon as raw RGB rows, each prefixed with filter byte 0.

    Args:
        size: Width and height in px (int).

    Returns:
        Scanlines for a PNG IDAT chunk (bytes).
    """
    n = SUPERSAMPLE
    rows = bytearray()
    for py in range(size):
        rows.append(0)
        for px in range(size):
            samples = [color_at((px + (i + 0.5) / n) / size, (py + (j + 0.5) / n) / size) for i in range(n) for j in range(n)]
            rows.extend(sum(c[k] for c in samples) // len(samples) for k in range(3))
    return bytes(rows)


def png_bytes(size: int) -> bytes:
    """Encode the icon as a PNG file.

    Args:
        size: Width and height in px (int).

    Returns:
        Complete PNG file (bytes).
    """

    def chunk(tag: bytes, data: bytes) -> bytes:
        """Build one PNG chunk.

        Args:
            tag: 4-byte chunk type (bytes).
            data: Chunk payload (bytes).

        Returns:
            Length, type, payload and CRC (bytes).
        """
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)  # 8-bit RGB
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(render(size), 9)) + chunk(b"IEND", b"")


def main() -> None:
    """Write all icon sizes to web/assets/icons/."""
    out = Path(__file__).resolve().parent.parent / "web" / "assets" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    for size in SIZES:
        (out / f"icon-{size}.png").write_bytes(png_bytes(size))


if __name__ == "__main__":
    main()
