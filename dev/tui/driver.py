# Drives OpenCode's terminal headless: runs it in a pseudo-terminal and keeps what it draws in
# a pyte screen. dev/check-tui.mjs starts this script with the disposable profile's environment
# and talks to it in JSON lines, one request and one answer each:
#
#   {"id": 1, "cmd": "start", "argv": [...], "cwd": "...", "env": {...}, "cols": 160, "rows": 45}
#   {"id": 1, "ok": true, ...}   or   {"id": 1, "ok": false, "error": "..."}
#
# Commands: start, stop, alive, write, type, click, move, wheel, settle, wait, screen, resize, dump,
# shot, raw. Coordinates are 1-based columns and rows, as the terminal's mouse reports them.
# Between requests the terminal's output keeps being read, so it never blocks on a full pty.
#
# Run it with -I (isolated): it adds only its own folder to the module path, for shot.py.
import fcntl, hashlib, json, os, pty, re, select, signal, struct, sys, termios, time

# No __pycache__ in the checkout for shot.py.
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pyte  # noqa: E402
import shot  # noqa: E402

# What the terminal is told the default colours are, when it asks (OSC 10 / OSC 11). OpenCode
# chooses its light or dark theme by them: TUI_LIGHT=1 in the environment makes them light.
LIGHT = os.environ.get("TUI_LIGHT") == "1"
FOREGROUND = "2222/2222/2222" if LIGHT else "dddd/dddd/dddd"
BACKGROUND = "fafa/fafa/fafa" if LIGHT else "1e1e/1e1e/1e1e"


class Terminal:
    def __init__(self, argv, cwd, env, cols, rows):
        self.cols, self.rows = cols, rows
        self.screen = pyte.Screen(cols, rows)
        self.stream = pyte.ByteStream(self.screen)
        self.raw = bytearray()
        self.changed = time.time()
        self.digest = b""
        full = dict(env)
        full.update({"TERM": "xterm-256color", "COLORTERM": "truecolor"})
        pid, fd = pty.fork()
        if pid == 0:  # the child: the terminal itself
            try:
                os.chdir(cwd)
                fcntl.ioctl(0, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))
                os.execve(argv[0], argv, full)
            finally:
                os._exit(127)
        self.pid, self.fd = pid, fd
        fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))
        # pyte answers device-attribute queries through this.
        self.screen.write_process_input = lambda data: self.write(data)
        self.exit = None

    def write(self, data):
        if isinstance(data, str):
            data = data.encode()
        try:
            os.write(self.fd, data)
        except OSError:
            pass

    def read(self):
        """Reads what is there now. False once the terminal has gone."""
        try:
            chunk = os.read(self.fd, 65536)
        except OSError:
            chunk = b""
        if not chunk:
            self.reap(block=False)
            return False
        self.raw += chunk
        if b"\x1b]11;?" in chunk:
            self.write("\x1b]11;rgb:" + BACKGROUND + "\x1b\\")
        if b"\x1b]10;?" in chunk:
            self.write("\x1b]10;rgb:" + FOREGROUND + "\x1b\\")
        try:
            self.stream.feed(chunk)
        except Exception as error:  # pyte may not know a sequence; the screen stays as it was
            print(f"pyte: {error}", file=sys.stderr)
        digest = self.hash()
        if digest != self.digest:
            self.digest = digest
            self.changed = time.time()
        return True

    def hash(self):
        h = hashlib.sha1()
        for y in range(self.rows):
            row = self.screen.buffer[y]
            for x in range(self.cols):
                c = row[x]
                h.update(f"{c.data}\x00{c.fg}\x00{c.bg}\x00{int(c.reverse)}\x01".encode())
        return h.digest()

    def reap(self, block):
        if self.exit is not None:
            return self.exit
        try:
            pid, status = os.waitpid(self.pid, 0 if block else os.WNOHANG)
        except ChildProcessError:
            self.exit = -1
            return self.exit
        if pid:
            self.exit = os.waitstatus_to_exitcode(status)
        return self.exit

    def alive(self):
        return self.reap(block=False) is None

    def text(self):
        return "\n".join(line.rstrip() for line in self.screen.display)

    def resize(self, cols, rows):
        self.cols, self.rows = cols, rows
        self.screen.resize(rows, cols)
        fcntl.ioctl(self.fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))
        try:
            os.kill(self.pid, signal.SIGWINCH)
        except ProcessLookupError:
            pass

    def stop(self):
        """Ctrl+C twice (the terminal's own way out), then SIGTERM, then SIGKILL."""
        steps = [("\x03", 0.4), ("\x03", 1.5)]
        for key, wait in steps:
            if not self.alive():
                break
            self.write(key)
            pump(self, wait)
        for sig, wait in ((signal.SIGTERM, 3.0), (signal.SIGKILL, 2.0)):
            if not self.alive():
                break
            try:
                os.kill(self.pid, sig)
            except ProcessLookupError:
                break
            end = time.time() + wait
            while time.time() < end and self.alive():
                pump(self, 0.1)
        try:
            os.close(self.fd)
        except OSError:
            pass
        return self.reap(block=True)


def pump(term, seconds):
    """Reads the terminal's output for `seconds`."""
    end = time.time() + seconds
    while term is not None:
        left = end - time.time()
        if left <= 0:
            return
        ready, _, _ = select.select([term.fd], [], [], min(left, 0.05))
        if ready and not term.read():
            # Gone: nothing more will come. Wait out the time so callers keep their pace.
            time.sleep(max(0.0, end - time.time()))
            return


def settle(term, quiet, timeout):
    """Until the screen has not changed for `quiet` seconds, at most `timeout`."""
    start = time.time()
    while time.time() - start < timeout:
        pump(term, 0.05)
        if time.time() - term.changed >= quiet:
            return {"settled": True, "elapsed": round(time.time() - start, 3)}
        if not term.alive():
            break
    return {"settled": False, "elapsed": round(time.time() - start, 3)}


def colors(term, front=True):
    """The foreground of every cell, or its background, row by row: a pyte colour name or a hex string."""
    out = []
    for y in range(term.rows):
        row = term.screen.buffer[y]
        out.append([(row[x].fg if row[x].reverse != front else row[x].bg) for x in range(term.cols)])
    return out


def wide(term):
    """Per line, the places in its text (pyte's display) of the characters two cells wide.

    The display drops the empty cell after each one, so a column is its place plus the wide
    characters before it."""
    from wcwidth import wcwidth  # pyte's own dependency; its display skips the cell the same way

    out = []
    for y in range(term.rows):
        row, places, index, stub = term.screen.buffer[y], [], 0, False
        for x in range(term.cols):
            if stub:
                stub = False
                continue
            char = row[x].data
            stub = bool(char) and wcwidth(char[0]) == 2
            if stub:
                places.append(index)
            index += len(char)
        out.append(places)
    return out


def handle(term, request):
    cmd = request.get("cmd")
    if cmd == "start":
        if term is not None and term.alive():
            raise RuntimeError("a terminal is already running")
        term = Terminal(request["argv"], request["cwd"], request["env"], int(request.get("cols", 160)), int(request.get("rows", 45)))
        return term, {"pid": term.pid}
    if cmd == "alive":
        return term, {"alive": term is not None and term.alive()}
    if term is None:
        raise RuntimeError("no terminal")
    if cmd == "stop":
        code = term.stop()
        return None, {"exit": code}
    if cmd == "write":
        term.write(request["data"])
        pump(term, float(request.get("pump", 0.05)))
    elif cmd == "type":
        for ch in request["text"]:
            term.write(ch)
            pump(term, float(request.get("delay", 0.02)))
    elif cmd == "click":
        x, y, button = int(request["x"]), int(request["y"]), int(request.get("button", 0))
        term.write(f"\x1b[<{button};{x};{y}M")
        pump(term, 0.05)
        term.write(f"\x1b[<{button};{x};{y}m")
        pump(term, 0.02)
    elif cmd == "move":
        # The mouse goes there with no button down (button 3 + 32, motion).
        term.write(f"\x1b[<35;{int(request['x'])};{int(request['y'])}M")
        pump(term, 0.05)
    elif cmd == "wheel":
        x, y = int(request["x"]), int(request["y"])
        button = 64 if request.get("direction", "down") == "up" else 65
        for _ in range(int(request.get("count", 1))):
            term.write(f"\x1b[<{button};{x};{y}M")
            pump(term, 0.05)
    elif cmd == "settle":
        return term, settle(term, float(request.get("quiet", 0.3)), float(request.get("timeout", 10)))
    elif cmd == "wait":
        # Without re.M: ^ is the top of the screen; the screen's lines are joined with "\n".
        pattern = re.compile(request["pattern"])
        start = time.time()
        timeout = float(request.get("timeout", 10))
        while time.time() - start < timeout:
            match = pattern.search(term.text())
            if match:
                return term, {"elapsed": round(time.time() - start, 3), "match": match.group(0)}
            pump(term, 0.02)
            if not term.alive():
                break
        return term, {"elapsed": None}
    elif cmd == "screen":
        answer = {"lines": [line for line in term.screen.display], "wide": wide(term), "cols": term.cols, "rows": term.rows, "alive": term.alive()}
        if request.get("colors"):
            answer["fg"] = colors(term)
            answer["bg"] = colors(term, front=False)
        return term, answer
    elif cmd == "resize":
        term.resize(int(request["cols"]), int(request["rows"]))
        pump(term, 0.1)
    elif cmd == "dump":
        with open(request["path"], "w") as out:
            if request.get("note"):
                out.write(f"# {request['note']}\n")
            out.write(term.text() + "\n")
    elif cmd == "shot":
        shot.render(term.screen, request["path"])
    elif cmd == "raw":
        with open(request["path"], "wb") as out:
            out.write(bytes(term.raw))
    else:
        raise RuntimeError(f"unknown command {cmd!r}")
    return term, {}


def main():
    term = None
    stdin = sys.stdin.fileno()
    buffer = b""
    while True:
        fds = [stdin] + ([term.fd] if term is not None and term.exit is None else [])
        try:
            ready, _, _ = select.select(fds, [], [], 0.1)
        except (OSError, ValueError):
            ready = [stdin]
        if term is not None and term.exit is None and term.fd in ready:
            term.read()
        if stdin not in ready:
            continue
        chunk = os.read(stdin, 65536)
        if not chunk:
            break
        buffer += chunk
        while b"\n" in buffer:
            line, buffer = buffer.split(b"\n", 1)
            if not line.strip():
                continue
            request = json.loads(line)
            try:
                term, answer = handle(term, request)
                reply = {"id": request.get("id"), "ok": True, **answer}
            except Exception as error:
                reply = {"id": request.get("id"), "ok": False, "error": f"{type(error).__name__}: {error}"}
            sys.stdout.write(json.dumps(reply) + "\n")
            sys.stdout.flush()
    if term is not None:
        term.stop()


if __name__ == "__main__":
    main()
