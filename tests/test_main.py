import runpy
from pathlib import Path

import pytest

MAIN = Path(__file__).parent.parent / "src" / "main.py"


def test_main_prints_hello(capsys: pytest.CaptureFixture[str]) -> None:
    """Check src/main.py prints the greeting when run as a script.

    Args:
        capsys: Pytest fixture capturing stdout (CaptureFixture[str]).

    Returns:
        None.
    """
    runpy.run_path(str(MAIN), run_name="__main__")
    assert capsys.readouterr().out == "Hello, World!\n"
