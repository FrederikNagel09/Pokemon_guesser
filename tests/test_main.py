import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

import main as app  # noqa: E402


def test_main_writes_generation(monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]) -> None:
    """Check main() builds the requested generation and reports the output path.

    Args:
        monkeypatch: Pytest fixture for patching argv and network calls (MonkeyPatch).
        capsys: Pytest fixture capturing stdout (CaptureFixture[str]).

    Returns:
        None.
    """
    calls: list[int] = []

    def fake_build(gen: int, *_: object) -> list[dict[str, object]]:
        calls.append(gen)
        return [{"id": 1}]

    monkeypatch.setattr(sys, "argv", ["main.py", "--gen", "2"])
    monkeypatch.setattr(app, "build_generation", fake_build)
    monkeypatch.setattr(app, "write_generation_json", lambda gen, entries, web: Path("out.json"))
    app.main()
    assert calls == [2]
    assert capsys.readouterr().out == "Wrote 1 entries to out.json\n"
