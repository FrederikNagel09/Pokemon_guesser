"""PreToolUse guard: ask before rename/delete, block .env and outside-repo access."""

import json
import os
import shlex
import sys
from pathlib import Path
from typing import NoReturn

PROJECT = Path(os.environ.get("CLAUDE_PROJECT_DIR", ".")).resolve()
FILE_TOOLS = {"Read", "Write", "Edit", "MultiEdit", "NotebookEdit", "Glob", "Grep"}
RENAME_CMDS = {"mv"}
DELETE_CMDS = {"rm", "rmdir", "unlink", "shred", "trash", "trash-put"}
WRAPPERS = {"sudo", "command", "env", "xargs", "nohup", "time"}
OPERATORS = {";", "&&", "||", "|", "&", "(", ")"}
SAFE_PATHS = {"/dev/null", "/dev/stdin", "/dev/stdout", "/dev/stderr"}


def respond(decision: str, reason: str) -> NoReturn:
    """Print a PreToolUse decision for Claude Code, then exit.

    Args:
        decision: "ask" or "deny" (str).
        reason: Text shown to the user (ask) or to Claude (deny) (str).

    Returns:
        Never returns, exits with code 0.
    """
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": "PreToolUse",
                    "permissionDecision": decision,
                    "permissionDecisionReason": reason,
                }
            }
        )
    )
    sys.exit(0)


def resolve(raw: str) -> Path:
    """Resolve a path string against the project root.

    Args:
        raw: Relative, absolute or ~ path (str).

    Returns:
        Absolute resolved path (Path).
    """
    return (PROJECT / Path(raw).expanduser()).resolve()


def is_env_file(path: Path) -> bool:
    """Check if a path is a secret env file (.env, .env.local, not .example).

    Args:
        path: Path to check (Path).

    Returns:
        True if it is an env file (bool).
    """
    name = path.name
    return name.startswith(".env") and not name.endswith(".example")


def is_outside(path: Path) -> bool:
    """Check if a resolved path lies outside the project.

    Args:
        path: Resolved absolute path (Path).

    Returns:
        True if outside the project root (bool).
    """
    return not path.is_relative_to(PROJECT)


def check_file_tool(tool: str, tool_input: dict[str, str]) -> None:
    """Deny file-tool access to .env files and paths outside the repo.

    Args:
        tool: Tool name, e.g. "Read" (str).
        tool_input: Tool arguments from Claude Code (dict[str, str]).

    Returns:
        None.
    """
    keys = ("file_path", "notebook_path", "path")
    raws = [tool_input[k] for k in keys if tool_input.get(k)]
    pattern = tool_input.get("pattern", "")
    if tool == "Glob" and (pattern.startswith(("/", "~")) or ".." in Path(pattern).parts):
        raws.append(pattern)
    for raw in raws:
        path = resolve(raw)
        if is_env_file(path):
            respond("deny", f"Blocked: {raw} is an env file. Never read it; ask the user.")
        if is_outside(path):
            respond("deny", f"Blocked: {raw} is outside the repo.")


def tokenize(command: str) -> list[str]:
    """Split a shell command into tokens, keeping operators separate.

    Args:
        command: Raw shell command (str).

    Returns:
        List of tokens (list[str]).
    """
    lex = shlex.shlex(command.replace("\n", " ; "), posix=True, punctuation_chars=True)
    lex.whitespace_split = True
    try:
        return list(lex)
    except ValueError:  # unbalanced quotes
        return command.split()


def command_segments(tokens: list[str]) -> list[list[str]]:
    """Group tokens into single commands, dropping wrappers like sudo/xargs.

    Args:
        tokens: Output of tokenize (list[str]).

    Returns:
        One token list per command (list[list[str]]).
    """
    segments: list[list[str]] = [[]]
    for tok in tokens:
        if tok in OPERATORS:
            segments.append([])
        else:
            segments[-1].append(tok)
    cleaned = []
    for seg in segments:
        after_wrapper = False
        while seg:
            tok = seg[0]
            if tok in WRAPPERS:
                after_wrapper = True
            elif not ("=" in tok and not tok.startswith("-")) and not (after_wrapper and tok.startswith("-")):
                break  # real command reached
            seg = seg[1:]
        if seg:
            cleaned.append(seg)
    return cleaned


def classify(seg: list[str]) -> str | None:
    """Classify a command as rename, delete or neither.

    Args:
        seg: One command, wrappers removed (list[str]).

    Returns:
        "rename", "delete" or None (str | None).
    """
    head, args = Path(seg[0]).name, seg[1:]
    if head in RENAME_CMDS:
        return "rename"
    if head in DELETE_CMDS or (head == "find" and ("-delete" in args or "rm" in args)):
        return "delete"
    if head == "git":
        sub = next((a for a in args if not a.startswith("-")), "")
        if sub == "mv":
            return "rename"
        if sub in {"rm", "clean"} or (sub == "reset" and "--hard" in args):
            return "delete"
    return None


def check_bash(command: str) -> None:
    """Apply .env, outside-repo, rename and delete rules to a shell command.

    Args:
        command: Shell command Claude wants to run (str).

    Returns:
        None.
    """
    tokens = tokenize(command)
    values = [t.split("=")[-1] for t in tokens if t not in OPERATORS]
    for val in values:
        if val and is_env_file(Path(val)):
            respond("deny", "Blocked: command touches an env file. Never read .env; ask the user.")
    for val in values:
        pathlike = val.startswith(("/", "~")) or ".." in Path(val).parts
        if pathlike and val not in SAFE_PATHS and is_outside(resolve(val)):
            respond("ask", f"Command reaches outside the repo ({val}): `{command}`")
    for seg in command_segments(tokens):
        kind = classify(seg)
        if kind:
            respond("ask", f"Claude wants to {kind}: `{command}`. Approve only if you agree.")


def main() -> None:
    """Read the hook payload from stdin and run the matching checks.

    Args:
        None.

    Returns:
        None.
    """
    data = json.load(sys.stdin)
    tool, tool_input = data.get("tool_name", ""), data.get("tool_input", {})
    if tool in FILE_TOOLS:
        check_file_tool(tool, tool_input)
    elif tool == "Bash":
        check_bash(tool_input.get("command", ""))


if __name__ == "__main__":
    main()
