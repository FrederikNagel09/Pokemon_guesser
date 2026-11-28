import struct
import sys
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import make_icons  # noqa: E402


def test_png_is_valid_and_sized() -> None:
    """Icon is a decodable RGB PNG of the requested size with a red top and white bottom."""
    data = make_icons.png_bytes(64)
    assert data.startswith(b"\x89PNG\r\n\x1a\n")
    width, height = struct.unpack(">II", data[16:24])
    assert (width, height) == (64, 64)
    idat_len = struct.unpack(">I", data[33:37])[0]
    raw = zlib.decompress(data[41 : 41 + idat_len])
    assert len(raw) == 64 * (1 + 64 * 3)

    def pixel(x: int, y: int) -> tuple[int, int, int]:
        """Read one RGB pixel.

        Args:
            x: Column (int).
            y: Row (int).

        Returns:
            RGB tuple (tuple[int, int, int]).
        """
        i = y * (1 + 64 * 3) + 1 + x * 3
        return raw[i], raw[i + 1], raw[i + 2]

    assert pixel(0, 0) == make_icons.BG
    assert pixel(32, 14) == make_icons.RED
    assert pixel(32, 50) == make_icons.WHITE
