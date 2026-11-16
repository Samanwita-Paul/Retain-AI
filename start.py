#!/usr/bin/env python3
"""
Retain-AI Unified Development Runner (Battle-Tested & Dynamic).
Automatically provisions and runs both FastAPI backend and Vite frontend across all OSes:
- Cross-platform: Linux, macOS, and Windows.
- Automatic venv detection and creation (backend/.venv).
- Automatic pip installation of backend requirements if missing or updated.
- Automatic database initialization and benchmark seeding if retain.db is missing.
- Automatic npm dependency installation (frontend/node_modules) if missing or updated.
- Dynamic Port Conflict Resolution: Auto-frees occupied ports or dynamically falls back
  to the next available port, seamlessly routing frontend proxy and CORS.
- ANSI color-coded, prefixed logging with strict credential and secret redaction.
- Graceful shutdown of entire process trees on Ctrl+C (no orphaned worker processes).
"""
from __future__ import annotations

import argparse
import ctypes
import hashlib
import os
import platform
import re
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
from typing import List, Optional, Set, Tuple
from urllib.parse import urlparse

# ---------------------------------------------------------------------------
# Cross-Platform ANSI Terminal Setup
# ---------------------------------------------------------------------------
if os.name == "nt":
    # Enable VT100 / ANSI escape sequence processing on Windows 10+
    try:
        kernel32 = ctypes.windll.kernel32
        handle = kernel32.GetStdHandle(-11)  # STD_OUTPUT_HANDLE = -11
        mode = ctypes.c_ulong()
        kernel32.GetConsoleMode(handle, ctypes.byref(mode))
        mode.value |= 0x0004  # ENABLE_VIRTUAL_TERMINAL_PROCESSING = 0x0004
        kernel32.SetConsoleMode(handle, mode)
    except Exception:
        # Fallback to os.system("") which initializes ANSI in standard cmd.exe / PowerShell
        os.system("")

COLORS = {
    "system": "\033[1;32m",    # Bold Green [system]
    "backend": "\033[1;34m",   # Bold Blue [backend]
    "frontend": "\033[1;33m",  # Bold Yellow [frontend]
    "error": "\033[1;31m",     # Bold Red [error]
    "reset": "\033[0m",
}

# ---------------------------------------------------------------------------
# Credential & Secret Sanitization
# ---------------------------------------------------------------------------
_SENSITIVE_STRINGS: Set[str] = set()


def _load_sensitive_strings():
    """Scan backend/.env and current os.environ for secret tokens to redact from console output."""
    global _SENSITIVE_STRINGS
    env_paths = [
        os.path.join(os.path.dirname(__file__), "backend", ".env"),
        os.path.join(os.path.dirname(__file__), ".env"),
    ]

    for ep in env_paths:
        if os.path.exists(ep):
            try:
                with open(ep, "r", encoding="utf-8", errors="ignore") as f:
                    for line in f:
                        line = line.strip()
                        if not line or line.startswith("#") or "=" not in line:
                            continue
                        k, v = line.split("=", 1)
                        k = k.strip()
                        v = v.strip().strip('"').strip("'")
                        if len(v) >= 5 and any(
                            term in k.upper()
                            for term in ("TOKEN", "KEY", "SECRET", "PASS", "ACCOUNT_ID", "URI", "DSN", "DATABASE")
                        ):
                            _SENSITIVE_STRINGS.add(v)
                            if "://" in v:
                                try:
                                    parsed = urlparse(v)
                                    if parsed.password:
                                        _SENSITIVE_STRINGS.add(parsed.password)
                                    if parsed.hostname:
                                        _SENSITIVE_STRINGS.add(parsed.hostname)
                                except Exception:
                                    pass
            except Exception:
                pass

    for k, v in os.environ.items():
        if len(v) >= 5 and any(term in k.upper() for term in ("TOKEN", "KEY", "SECRET", "PASS", "ACCOUNT_ID", "DSN")):
            _SENSITIVE_STRINGS.add(v)
            if "://" in v:
                try:
                    parsed = urlparse(v)
                    if parsed.password:
                        _SENSITIVE_STRINGS.add(parsed.password)
                except Exception:
                    pass


_load_sensitive_strings()

_RE_BEARER = re.compile(r"(Bearer\s+)[A-Za-z0-9_\-\.]{8,}", re.IGNORECASE)
_RE_DB_PASS = re.compile(r"((?:postgresql|mysql|sqlite|mongodb)(?:\+srv)?://[^:]+:)([^@]+)(@)", re.IGNORECASE)
_RE_KV_SECRETS = re.compile(
    r"(?i)\b(api_key|token|api_token|secret|password|access_token|secret_key)\b\s*[:=]\s*['\"]?([A-Za-z0-9_\-\.]{8,})['\"]?"
)


def redact_secrets(text: str) -> str:
    """Mask credentials, tokens, and sensitive URIs from console lines."""
    if not text:
        return text

    text = _RE_BEARER.sub(r"\1[REDACTED]", text)
    text = _RE_DB_PASS.sub(r"\1****\3", text)
    text = _RE_KV_SECRETS.sub(r"\1=[REDACTED]", text)

    for s in _SENSITIVE_STRINGS:
        if s and s in text:
            text = text.replace(s, "[REDACTED]")

    return text


def log(prefix: str, msg: str, color_key: str = "system"):
    """Print prefixed, sanitized log message with ANSI formatting."""
    col = COLORS.get(color_key, COLORS["reset"])
    clean_msg = redact_secrets(msg)
    output = f"{col}[{prefix}]{COLORS['reset']} {clean_msg}"
    try:
        print(output, flush=True)
    except UnicodeEncodeError:
        encoding = getattr(sys.stdout, "encoding", None) or "utf-8"
        safe_output = output.encode(encoding, errors="replace").decode(encoding, errors="replace")
        print(safe_output, flush=True)


# ---------------------------------------------------------------------------
# Utility Functions & Dynamic Port Resolution
# ---------------------------------------------------------------------------
def get_file_hash(filepath: str) -> str:
    """Calculate SHA-256 hash of a file for change detection."""
    if not os.path.exists(filepath):
        return ""
    hasher = hashlib.sha256()
    try:
        with open(filepath, "rb") as f:
            for chunk in iter(lambda: f.read(65536), b""):
                hasher.update(chunk)
        return hasher.hexdigest()
    except Exception:
        return ""


def is_port_available(port: int, host: str = "0.0.0.0") -> bool:
    """Check if a port can be bound."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            s.bind((host, port))
            return True
    except OSError:
        return False


def try_free_port(port: int) -> bool:
    """Attempt to terminate any process currently holding the given port."""
    if is_port_available(port):
        return True

    log("system", f"Attempting to free occupied port {port}...", "system")
    try:
        if os.name == "nt":
            out = subprocess.check_output(
                f'netstat -ano -p tcp | findstr ":{port} "',
                shell=True,
                text=True,
                stderr=subprocess.DEVNULL,
            )
            for line in out.splitlines():
                parts = line.strip().split()
                if len(parts) >= 5 and "LISTENING" in parts:
                    pid = parts[-1]
                    if pid.isdigit() and int(pid) > 0:
                        subprocess.run(
                            ["taskkill", "/F", "/PID", pid],
                            stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL,
                        )
        else:
            if shutil.which("fuser"):
                subprocess.run(["fuser", "-k", f"{port}/tcp"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            elif shutil.which("lsof"):
                subprocess.run(
                    f"lsof -ti :{port} | xargs kill -9",
                    shell=True,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
    except Exception:
        pass

    time.sleep(0.5)
    return is_port_available(port)


def find_available_port(start_port: int, host: str = "0.0.0.0", max_attempts: int = 50) -> int:
    """Find the first available port starting from start_port."""
    for p in range(start_port, start_port + max_attempts):
        if is_port_available(p, host):
            return p
    raise RuntimeError(f"Could not find an available port in range {start_port}–{start_port + max_attempts}")


def resolve_port(
    requested_port: int,
    service_name: str,
    host: str = "0.0.0.0",
    auto_fallback: bool = True,
) -> int:
    """
    Ensure the requested port is available. If occupied, attempt to free it.
    If still unavailable and auto_fallback is True, assign the next available port.
    """
    if is_port_available(requested_port, host):
        return requested_port

    log("system", f"Notice: Port {requested_port} is already in use by another process.", "system")
    if try_free_port(requested_port):
        log("system", f"Successfully freed port {requested_port} for {service_name}.", "system")
        return requested_port

    if auto_fallback:
        new_port = find_available_port(requested_port + 1, host)
        log(
            "system",
            f"Dynamic fallback: Auto-assigning {service_name} to next free port http://localhost:{new_port}",
            "system",
        )
        return new_port
    else:
        log("error", f"Error: Port {requested_port} is busy and --strict-ports was enabled.", "error")
        sys.exit(1)


def stream_logs(pipe, prefix: str, color_key: str):
    """Read subprocess stdout line-by-line, sanitize secrets, and print with prefix."""
    col = COLORS.get(color_key, COLORS["reset"])
    try:
        for raw_line in iter(pipe.readline, ""):
            if not raw_line:
                break
            sanitized = redact_secrets(raw_line.rstrip())
            if sanitized:
                print(f"{col}[{prefix}]{COLORS['reset']} {sanitized}", flush=True)
    except Exception:
        pass
    finally:
        try:
            pipe.close()
        except Exception:
            pass


def run_logged_command(cmd: List[str], prefix: str, cwd: str, shell: bool = False):
    """Run a setup command synchronously with real-time prefixed and redacted log output."""
    cmd_str = " ".join(cmd)
    try:
        proc = subprocess.Popen(
            cmd,
            cwd=cwd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            shell=shell,
        )
        if proc.stdout:
            stream_logs(proc.stdout, prefix, "system")
        ret = proc.wait()
        if ret != 0:
            log("error", f"Command failed with exit code {ret}: {cmd_str}", "error")
            sys.exit(ret)
    except Exception as e:
        log("error", f"Failed to execute {cmd_str}: {e}", "error")
        sys.exit(1)


# ---------------------------------------------------------------------------
# Backend Setup & Provisioning
# ---------------------------------------------------------------------------
def get_venv_executables(venv_dir: str) -> Tuple[str, str]:
    """Return paths to python and pip binaries within the virtual environment."""
    if os.name == "nt":
        py_bin = os.path.join(venv_dir, "Scripts", "python.exe")
        pip_bin = os.path.join(venv_dir, "Scripts", "pip.exe")
    else:
        py_bin = os.path.join(venv_dir, "bin", "python")
        pip_bin = os.path.join(venv_dir, "bin", "pip")
    return py_bin, pip_bin


def is_python_working(py_path: str) -> bool:
    """Check if the given Python executable exists and can execute code."""
    if not os.path.exists(py_path):
        return False
    try:
        res = subprocess.run(
            [py_path, "-c", "import sys; sys.exit(0)"],
            capture_output=True,
            timeout=5,
        )
        return res.returncode == 0
    except Exception:
        return False


def are_backend_deps_installed(py_path: str) -> bool:
    """Verify that essential backend modules can be imported."""
    test_script = "import fastapi, uvicorn, sqlalchemy, pydantic, sklearn, bcrypt, passlib"
    try:
        res = subprocess.run(
            [py_path, "-c", test_script],
            capture_output=True,
            timeout=10,
        )
        if res.returncode != 0:
            details = (res.stderr or res.stdout).decode("utf-8", errors="replace").strip()
            if details:
                log("error", f"Backend dependency verification failed: {details}", "error")
        return res.returncode == 0
    except subprocess.TimeoutExpired:
        log("error", "Backend dependency verification timed out after 10 seconds.", "error")
        return False
    except OSError as exc:
        log("error", f"Could not run backend dependency verification: {exc}", "error")
        return False


def setup_backend(root_dir: str, force_reinstall: bool = False) -> str:
    """
    Ensure the backend Python virtual environment exists and is populated with
    all required dependencies from requirements.txt. Returns path to venv python.
    """
    backend_dir = os.path.join(root_dir, "backend")
    venv_dir = os.path.join(backend_dir, ".venv")
    req_file = os.path.join(backend_dir, "requirements.txt")
    hash_file = os.path.join(venv_dir, ".requirements.sha256")

    # 1. Check Python version
    if sys.version_info < (3, 10):
        log(
            "system",
            f"Warning: Python 3.10+ is recommended (currently running on {sys.version.split()[0]}).",
            "error",
        )

    py_bin, pip_bin = get_venv_executables(venv_dir)

    # 2. Validate or create virtual environment
    venv_needs_creation = False
    if not is_python_working(py_bin):
        venv_needs_creation = True
        if os.path.exists(venv_dir):
            log("backend", "Existing .venv is broken or was moved from another path/OS. Recreating...", "backend")
            try:
                shutil.rmtree(venv_dir, ignore_errors=True)
            except Exception as e:
                log("error", f"Could not remove corrupted .venv directory: {e}", "error")

    if venv_needs_creation:
        log("backend", f"Creating Python virtual environment in backend/.venv (using {sys.executable})...", "backend")
        try:
            subprocess.run([sys.executable, "-m", "venv", venv_dir], check=True)
            log("backend", "Virtual environment created successfully.", "backend")
        except subprocess.CalledProcessError as e:
            log("error", f"Failed to create virtual environment: {e}", "error")
            if platform.system() == "Linux":
                log("error", "If on Debian/Ubuntu, please run: sudo apt install python3-venv", "error")
            sys.exit(1)

        py_bin, pip_bin = get_venv_executables(venv_dir)
        if not is_python_working(py_bin):
            log("error", f"Python executable in created venv ({py_bin}) is not responding.", "error")
            sys.exit(1)

    # 3. Check requirements installation
    current_hash = get_file_hash(req_file)
    saved_hash = ""
    if os.path.exists(hash_file):
        try:
            with open(hash_file, "r") as f:
                saved_hash = f.read().strip()
        except Exception:
            saved_hash = ""

    deps_ok = are_backend_deps_installed(py_bin)

    if force_reinstall or not deps_ok:
        needs_install = True
    elif saved_hash and current_hash != saved_hash:
        needs_install = True
    else:
        needs_install = False
        if not saved_hash and current_hash:
            try:
                with open(hash_file, "w") as f:
                    f.write(current_hash)
            except Exception:
                pass

    if needs_install:
        log("backend", "Installing backend dependencies from requirements.txt (this may take a moment)...", "backend")

        # Install requirements using the venv python
        pip_install_cmd = [py_bin, "-m", "pip", "install", "-r", req_file]
        run_logged_command(pip_install_cmd, prefix="pip", cwd=backend_dir)

        # Verify installation succeeded
        if not are_backend_deps_installed(py_bin):
            log("error", "Backend dependency installation completed, but verification import failed.", "error")
            sys.exit(1)

        if current_hash:
            try:
                with open(hash_file, "w") as f:
                    f.write(current_hash)
            except Exception:
                pass
        log("backend", "Backend dependencies verified and ready.", "backend")
    else:
        log("backend", "Backend dependencies are up to date.", "backend")

    return py_bin


def setup_backend_env_and_db(root_dir: str, py_bin: str, skip_seed: bool = False):
    """Ensure backend/.env exists and seed database if retain.db is missing or empty."""
    backend_dir = os.path.join(root_dir, "backend")
    env_file = os.path.join(backend_dir, ".env")
    env_example = os.path.join(backend_dir, ".env.example")

    # 1. Environment file (.env)
    if not os.path.exists(env_file) and os.path.exists(env_example):
        try:
            shutil.copyfile(env_example, env_file)
            log("backend", "Created backend/.env from backend/.env.example", "backend")
            _load_sensitive_strings()
        except Exception as e:
            log("backend", f"Notice: Could not copy .env.example: {e}", "backend")

    # 2. Database file (retain.db) & Seeding
    db_dir = os.path.join(backend_dir, "database")
    db_file = os.path.join(db_dir, "retain.db")
    os.makedirs(db_dir, exist_ok=True)

    if not skip_seed and (not os.path.exists(db_file) or os.path.getsize(db_file) == 0):
        seed_script = os.path.join(backend_dir, "scripts", "seed_data.py")
        if os.path.exists(seed_script):
            log(
                "backend",
                "Local database retain.db not initialized. Seeding benchmark curriculum and demo accounts...",
                "backend",
            )
            env_backend = os.environ.copy()
            env_backend["PYTHONPATH"] = backend_dir
            run_logged_command([py_bin, seed_script], prefix="seed", cwd=backend_dir)
            log("backend", "Database seeded successfully.", "backend")


# ---------------------------------------------------------------------------
# Frontend Setup & Provisioning
# ---------------------------------------------------------------------------
def find_npm() -> Optional[str]:
    """Find npm executable across platforms (Windows / macOS / Linux)."""
    candidates = ["npm.cmd", "npm", "npm.ps1"] if os.name == "nt" else ["npm"]
    for c in candidates:
        path = shutil.which(c)
        if path:
            return path
    return None


def setup_frontend(root_dir: str, force_reinstall: bool = False) -> str:
    """
    Ensure Node/npm is present and frontend node_modules are installed.
    Returns path to npm executable.
    """
    frontend_dir = os.path.join(root_dir, "frontend")
    node_modules_dir = os.path.join(frontend_dir, "node_modules")
    pkg_json = os.path.join(frontend_dir, "package.json")
    hash_file = os.path.join(node_modules_dir, ".package.sha256")

    npm_bin = find_npm()
    if not npm_bin:
        log("error", "Error: Node.js and npm were not found in your system PATH.", "error")
        log("error", "Please install Node.js (v18+) from https://nodejs.org/ to run the frontend.", "error")
        sys.exit(1)

    current_hash = get_file_hash(pkg_json)
    saved_hash = ""
    if os.path.exists(hash_file):
        try:
            with open(hash_file, "r") as f:
                saved_hash = f.read().strip()
        except Exception:
            saved_hash = ""

    vite_bin = os.path.join(node_modules_dir, ".bin", "vite.cmd" if os.name == "nt" else "vite")
    node_modules_ok = os.path.exists(node_modules_dir) and os.path.exists(vite_bin)

    if force_reinstall or not node_modules_ok:
        needs_install = True
    elif saved_hash and current_hash != saved_hash:
        needs_install = True
    else:
        needs_install = False
        if not saved_hash and current_hash:
            try:
                os.makedirs(node_modules_dir, exist_ok=True)
                with open(hash_file, "w") as f:
                    f.write(current_hash)
            except Exception:
                pass

    if needs_install:
        log("frontend", "Frontend dependencies missing or outdated. Running npm install...", "frontend")
        npm_cmd = [npm_bin, "install"]
        run_logged_command(npm_cmd, prefix="npm", cwd=frontend_dir, shell=(os.name == "nt"))

        if current_hash:
            try:
                os.makedirs(node_modules_dir, exist_ok=True)
                with open(hash_file, "w") as f:
                    f.write(current_hash)
            except Exception:
                pass
        log("frontend", "Frontend dependencies installed successfully.", "frontend")
    else:
        log("frontend", "Frontend dependencies are up to date.", "frontend")

    return npm_bin


# ---------------------------------------------------------------------------
# Process Management & Graceful Tree Termination
# ---------------------------------------------------------------------------
def spawn_process(cmd: List[str], cwd: str, env: dict, shell: bool = False) -> subprocess.Popen:
    """Spawn a server process with its own process group for clean cross-platform termination."""
    kwargs = {
        "cwd": cwd,
        "env": env,
        "stdout": subprocess.PIPE,
        "stderr": subprocess.STDOUT,
        "text": True,
        "bufsize": 1,
        "shell": shell,
    }
    if os.name == "nt":
        kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        kwargs["start_new_session"] = True

    return subprocess.Popen(cmd, **kwargs)


def terminate_process_tree(proc: Optional[subprocess.Popen], name: str):
    """Cleanly terminate a process and all of its child processes across Windows, Linux, and macOS."""
    if proc is None or proc.poll() is not None:
        return

    pid = proc.pid
    if os.name == "nt":
        # On Windows: taskkill /F /T kills the entire process tree
        try:
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(pid)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=5,
            )
        except Exception:
            try:
                proc.kill()
            except Exception:
                pass
    else:
        # On POSIX: Send SIGINT / SIGTERM to the process group
        try:
            pgid = os.getpgid(pid)
            os.killpg(pgid, signal.SIGINT)
        except Exception:
            try:
                proc.terminate()
            except Exception:
                pass

        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            try:
                pgid = os.getpgid(pid)
                os.killpg(pgid, signal.SIGKILL)
            except Exception:
                pass
            try:
                proc.kill()
            except Exception:
                pass


_SHUTDOWN_EVENT = threading.Event()


def _signal_handler(signum, frame):
    _SHUTDOWN_EVENT.set()


# ---------------------------------------------------------------------------
# Main Orchestrator
# ---------------------------------------------------------------------------
def main():
    parser = argparse.ArgumentParser(
        description="Retain-AI Unified Development Runner (FastAPI + Vite). Auto-installs and runs on all OSes."
    )
    parser.add_argument("--host", default="0.0.0.0", help="Host IP to bind FastAPI (default: 0.0.0.0)")
    parser.add_argument("--backend-port", type=int, default=8000, help="Port for FastAPI backend (default: 8000)")
    parser.add_argument("--frontend-port", type=int, default=5173, help="Port for Vite frontend (default: 5173)")
    parser.add_argument(
        "--strict-ports",
        action="store_true",
        help="Exit immediately if requested ports are occupied instead of auto-assigning free ports",
    )
    parser.add_argument(
        "--reinstall",
        action="store_true",
        help="Force reinstallation of both backend and frontend dependencies",
    )
    parser.add_argument(
        "--skip-install",
        action="store_true",
        help="Skip auto-install dependency verification and launch immediately",
    )
    parser.add_argument(
        "--no-seed",
        action="store_true",
        help="Skip automatic database seeding if retain.db is missing",
    )
    parser.add_argument(
        "--test",
        action="store_true",
        help="Run pytest verification suite using cross-platform venv and exit",
    )
    args = parser.parse_args()

    root_dir = os.path.dirname(os.path.abspath(__file__))
    backend_dir = os.path.join(root_dir, "backend")
    frontend_dir = os.path.join(root_dir, "frontend")

    # Handle interrupts cleanly during startup and execution
    signal.signal(signal.SIGINT, _signal_handler)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, _signal_handler)

    log("system", "=========================================================", "system")
    log("system", "  RETAIN.AI — Unified Multi-Platform Dev Environment     ", "system")
    log("system", f"  OS: {platform.system()} {platform.release()} ({platform.machine()})", "system")
    log("system", "=========================================================", "system")

    try:
        # Step 1: Provision Backend Environment
        if not args.skip_install:
            py_bin = setup_backend(root_dir, force_reinstall=args.reinstall)
            setup_backend_env_and_db(root_dir, py_bin, skip_seed=args.no_seed)
        else:
            venv_dir = os.path.join(backend_dir, ".venv")
            py_bin, _ = get_venv_executables(venv_dir)
            if not is_python_working(py_bin):
                py_bin = sys.executable
            log("backend", f"Skipping dependency install. Using Python: {py_bin}", "backend")

        if _SHUTDOWN_EVENT.is_set():
            sys.exit(0)

        # Optional Step: Run Pytest Test Suite and Exit
        if args.test:
            log("backend", "Executing automated test suite across platforms...", "backend")
            env = os.environ.copy()
            env["PYTHONPATH"] = backend_dir
            test_cmd = [py_bin, "-m", "pytest", os.path.join(backend_dir, "tests")]
            ret = subprocess.run(test_cmd, cwd=root_dir, env=env).returncode
            sys.exit(ret)

        # Step 2: Provision Frontend Environment
        if not args.skip_install:
            npm_bin = setup_frontend(root_dir, force_reinstall=args.reinstall)
        else:
            npm_bin = find_npm()
            if not npm_bin:
                log("error", "Error: npm was not found in PATH.", "error")
                sys.exit(1)
            log("frontend", f"Skipping dependency install. Using npm: {npm_bin}", "frontend")

        if _SHUTDOWN_EVENT.is_set():
            sys.exit(0)

        # Step 3: Resolve Ports dynamically
        backend_port = resolve_port(
            args.backend_port,
            service_name="FastAPI Backend",
            host=args.host,
            auto_fallback=not args.strict_ports,
        )
        frontend_port = resolve_port(
            args.frontend_port,
            service_name="Vite Frontend",
            host="127.0.0.1",
            auto_fallback=not args.strict_ports,
        )

    except KeyboardInterrupt:
        log("system", "Initialization interrupted by user. Exiting cleanly...", "system")
        sys.exit(0)

    backend_proc: Optional[subprocess.Popen] = None
    frontend_proc: Optional[subprocess.Popen] = None

    try:
        # Start FastAPI Backend Server
        log("backend", f"Starting FastAPI backend on http://localhost:{backend_port} ...", "backend")
        env_backend = os.environ.copy()
        env_backend["PYTHONPATH"] = backend_dir
        env_backend["PYTHONUNBUFFERED"] = "1"

        backend_cmd = [
            py_bin,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            args.host,
            "--port",
            str(backend_port),
            "--reload",
        ]
        backend_proc = spawn_process(backend_cmd, cwd=backend_dir, env=env_backend)

        t_be = threading.Thread(
            target=stream_logs, args=(backend_proc.stdout, "backend", "backend"), daemon=True
        )
        t_be.start()

        # Start Vite Frontend Server with dynamic proxy backend port
        log("frontend", f"Starting Vite frontend on http://localhost:{frontend_port} ...", "frontend")
        env_frontend = os.environ.copy()
        env_frontend["BACKEND_PORT"] = str(backend_port)

        frontend_cmd = [npm_bin, "run", "dev", "--", "--port", str(frontend_port)]

        frontend_proc = spawn_process(
            frontend_cmd,
            cwd=frontend_dir,
            env=env_frontend,
            shell=(os.name == "nt"),
        )

        t_fe = threading.Thread(
            target=stream_logs, args=(frontend_proc.stdout, "frontend", "frontend"), daemon=True
        )
        t_fe.start()

        # Print Status Summary
        log("system", "---------------------------------------------------------", "system")
        log("system", "Retain-AI Services Running Concurrently:", "system")
        log("system", f"• Web Application : http://localhost:{frontend_port}", "system")
        log("system", f"• Backend API     : http://localhost:{backend_port}", "system")
        log("system", f"• Swagger Docs    : http://localhost:{backend_port}/docs", "system")
        log("system", "Instant Dev Bypass: Use '⚡ Student Bypass' or '⚡ Admin Bypass'", "system")
        log("system", "Press Ctrl+C to stop all servers cleanly.", "system")
        log("system", "---------------------------------------------------------", "system")

        # Monitor loop
        while not _SHUTDOWN_EVENT.is_set():
            be_ret = backend_proc.poll()
            if be_ret is not None:
                log("error", f"Backend server exited unexpectedly with returncode {be_ret}.", "error")
                break

            fe_ret = frontend_proc.poll()
            if fe_ret is not None:
                log("error", f"Frontend server exited unexpectedly with returncode {fe_ret}.", "error")
                break

            _SHUTDOWN_EVENT.wait(0.5)

    except KeyboardInterrupt:
        pass
    finally:
        log("system", "Shutdown signal received. Stopping all servers cleanly...", "system")
        terminate_process_tree(backend_proc, "backend")
        terminate_process_tree(frontend_proc, "frontend")
        log("system", "All development servers cleanly stopped.", "system")


if __name__ == "__main__":
    main()
