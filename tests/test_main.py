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

    monkeypatch.setattr(sys, "argv", ["main.py", "--gen", "2", "5"])
    monkeypatch.setattr(app, "build_generation", fake_build)
    monkeypatch.setattr(app, "write_generation_json", lambda gen, entries, web: Path("out.json"))
    monkeypatch.setattr(app, "build_dex", lambda gen, builder: [{"id": 1}, {"id": 2}])
    monkeypatch.setattr(app, "write_dex_json", lambda gen, entries, web: Path("dex.json"))
    monkeypatch.setattr(app.DexBuilder, "moves_table", lambda self: {"1": {}})
    monkeypatch.setattr(app.DexBuilder, "items_table", lambda self: {})
    monkeypatch.setattr(app, "write_moves_json", lambda table, web: Path("moves.json"))
    monkeypatch.setattr(app, "write_items_json", lambda table, web: Path("items.json"))
    app.main()
    assert calls == [2, 5]
    out = capsys.readouterr().out
    assert (
        out
        == "Wrote 1 entries to out.json\nWrote 2 entries to dex.json\n" * 2 + "Wrote 1 moves to moves.json\nWrote 0 items to items.json\n"
    )


def test_main_defaults_to_all_generations(monkeypatch: pytest.MonkeyPatch) -> None:
    """Check main() fetches generations 1-9 when --gen is omitted.

    Args:
        monkeypatch: Pytest fixture for patching argv and network calls (MonkeyPatch).

    Returns:
        None.
    """
    calls: list[int] = []
    monkeypatch.setattr(sys, "argv", ["main.py"])
    monkeypatch.setattr(app, "build_generation", lambda gen, *_: calls.append(gen) or [])
    monkeypatch.setattr(app, "write_generation_json", lambda gen, entries, web: Path("out.json"))
    monkeypatch.setattr(app, "build_dex", lambda gen, builder: [])
    monkeypatch.setattr(app, "write_dex_json", lambda gen, entries, web: Path("dex.json"))
    monkeypatch.setattr(app.DexBuilder, "moves_table", lambda self: {})
    monkeypatch.setattr(app.DexBuilder, "items_table", lambda self: {})
    monkeypatch.setattr(app, "write_moves_json", lambda table, web: Path("moves.json"))
    monkeypatch.setattr(app, "write_items_json", lambda table, web: Path("items.json"))
    app.main()
    assert calls == list(range(1, 10))
