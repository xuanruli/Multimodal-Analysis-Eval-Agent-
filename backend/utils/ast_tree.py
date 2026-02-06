import ast
from pathlib import Path


def _unparse_node(node) -> str:
    try:
        return ast.unparse(node)
    except Exception:
        return "..."


def get_func_signature(node) -> str:
    name = node.name
    args_list = node.args.args
    defaults = node.args.defaults
    num_defaults = len(defaults)
    num_args = len(args_list)

    parts = []
    for i, arg in enumerate(args_list):
        param = arg.arg
        if arg.annotation:
            param += f": {_unparse_node(arg.annotation)}"
        default_idx = i - (num_args - num_defaults)
        if default_idx >= 0:
            param += f" = {_unparse_node(defaults[default_idx])}"
        parts.append(param)

    return f"{name}({', '.join(parts)})"


def get_file_symbols(file_path: Path):
    symbols = []
    try:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            tree = ast.parse(f.read())

        for node in tree.body:
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                symbols.append(f"def {get_func_signature(node)}")
            elif isinstance(node, ast.ClassDef):
                symbols.append(f"class {node.name}")
                for item in node.body:
                    if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                        symbols.append(f"    {get_func_signature(item)}")
    except Exception:
        return []
    return symbols


def _build_tree(directory: Path, prefix: str = "") -> list[str]:
    lines = []
    try:
        items = list(directory.iterdir())
    except PermissionError:
        return lines

    items = [p for p in items if not p.name.startswith(".")]
    items.sort(key=lambda x: (not x.is_dir(), x.name.lower()))

    for i, path in enumerate(items):
        is_last = i == len(items) - 1
        connector = "└── " if is_last else "├── "
        lines.append(f"{prefix}{connector}{path.name}")

        child_prefix = prefix + ("    " if is_last else "│   ")

        if path.is_dir():
            lines.extend(_build_tree(path, child_prefix))
        elif path.is_file() and path.suffix == ".py":
            symbols = get_file_symbols(path)
            for j, sym in enumerate(symbols):
                is_last_sym = j == len(symbols) - 1
                sym_connector = "└── " if is_last_sym else "├── "
                lines.append(f"{child_prefix}{sym_connector}{sym}")

    return lines


def get_tree_string(directory: str | Path) -> str:
    path = Path(directory)
    lines = [f"AST Tree: {path.name}"]
    lines.extend(_build_tree(path))
    return "\n".join(lines)
