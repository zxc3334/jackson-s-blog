import argparse
import re
import socketserver
import threading
import time

INT_RE = re.compile(rb"^-?[0-9]+$")
WRONGTYPE = "WRONGTYPE Operation against a key holding the wrong kind of value"


def simple(text):
    return ("+" + text + "\r\n").encode("utf-8")


def error(text):
    return ("-" + text + "\r\n").encode("utf-8")


def integer(value):
    return (":" + str(int(value)) + "\r\n").encode("ascii")


def bulk(value):
    if value is None:
        return b"$-1\r\n"
    if isinstance(value, str):
        value = value.encode("utf-8")
    return b"$" + str(len(value)).encode("ascii") + b"\r\n" + value + b"\r\n"


def array(items):
    out = [b"*" + str(len(items)).encode("ascii") + b"\r\n"]
    for item in items:
        out.append(bulk(item))
    return b"".join(out)


class Store:
    def __init__(self):
        self.lock = threading.Lock()
        # key -> [kind, value, expires_at]
        self.data = {}

    def alive(self, key, now):
        entry = self.data.get(key)
        if entry is None:
            return None
        expires_at = entry[2]
        if expires_at is not None and now >= expires_at:
            del self.data[key]
            return None
        return entry


STORE = Store()


def wrong_args(cmd):
    name = cmd.decode("utf-8", "replace").lower()
    return error(f"ERR wrong number of arguments for '{name}' command")


def parse_int(value):
    if not INT_RE.match(value):
        return None
    return int(value)


def execute(args, now):
    cmd = args[0].upper()
    with STORE.lock:
        if cmd == b"PING":
            if len(args) == 1:
                return simple("PONG")
            if len(args) == 2:
                return bulk(args[1])
            return wrong_args(cmd)

        if cmd == b"ECHO":
            if len(args) != 2:
                return wrong_args(cmd)
            return bulk(args[1])

        if cmd == b"SET":
            if len(args) < 3:
                return wrong_args(cmd)
            key, value = args[1], args[2]
            expires_at = None
            rest = args[3:]
            i = 0
            while i < len(rest):
                if i + 1 >= len(rest):
                    return error("ERR syntax error")
                opt = rest[i].upper()
                raw = rest[i + 1]
                amount = parse_int(raw)
                if amount is None or amount <= 0:
                    return error("ERR invalid expire time in 'set' command")
                if opt == b"PX":
                    expires_at = now + amount / 1000.0
                elif opt == b"EX":
                    expires_at = now + amount
                else:
                    return error("ERR syntax error")
                i += 2
            STORE.data[key] = ["string", value, expires_at]
            return simple("OK")

        if cmd == b"GET":
            if len(args) != 2:
                return wrong_args(cmd)
            entry = STORE.alive(args[1], now)
            if entry is None:
                return bulk(None)
            if entry[0] != "string":
                return error(WRONGTYPE)
            return bulk(entry[1])

        if cmd == b"DEL":
            if len(args) < 2:
                return wrong_args(cmd)
            removed = 0
            for key in args[1:]:
                if STORE.alive(key, now) is not None:
                    del STORE.data[key]
                    removed += 1
            return integer(removed)

        if cmd == b"INCR":
            if len(args) != 2:
                return wrong_args(cmd)
            key = args[1]
            entry = STORE.alive(key, now)
            if entry is None:
                STORE.data[key] = ["string", b"1", None]
                return integer(1)
            if entry[0] != "string":
                return error(WRONGTYPE)
            current = parse_int(entry[1])
            if current is None:
                return error("ERR value is not an integer or out of range")
            new_value = current + 1
            entry[1] = str(new_value).encode("ascii")
            return integer(new_value)

        if cmd == b"EXPIRE":
            if len(args) != 3:
                return wrong_args(cmd)
            seconds = parse_int(args[2])
            if seconds is None or seconds <= 0:
                return error("ERR value is not an integer or out of range")
            entry = STORE.alive(args[1], now)
            if entry is None:
                return integer(0)
            entry[2] = now + seconds
            return integer(1)

        if cmd == b"TTL":
            if len(args) != 2:
                return wrong_args(cmd)
            entry = STORE.alive(args[1], now)
            if entry is None:
                return integer(-2)
            if entry[2] is None:
                return integer(-1)
            remaining = int(entry[2] - now)
            if remaining < 0:
                remaining = 0
            return integer(remaining)

        if cmd == b"RPUSH":
            if len(args) < 3:
                return wrong_args(cmd)
            key = args[1]
            entry = STORE.alive(key, now)
            if entry is None:
                entry = ["list", [], None]
                STORE.data[key] = entry
            elif entry[0] != "list":
                return error(WRONGTYPE)
            entry[1].extend(args[2:])
            return integer(len(entry[1]))

        if cmd == b"LRANGE":
            if len(args) != 4:
                return wrong_args(cmd)
            start = parse_int(args[2])
            stop = parse_int(args[3])
            if start is None or stop is None:
                return error("ERR value is not an integer or out of range")
            entry = STORE.alive(args[1], now)
            if entry is None:
                return array([])
            if entry[0] != "list":
                return error(WRONGTYPE)
            items = entry[1]
            n = len(items)
            if start < 0:
                start += n
            if stop < 0:
                stop += n
            if start < 0:
                start = 0
            if stop >= n:
                stop = n - 1
            if start > stop or start >= n or stop < 0:
                return array([])
            return array(items[start:stop + 1])

        return error(f"ERR unknown command '{cmd.decode('utf-8', 'replace').lower()}'")


def parse_one_command(buffer):
    """Return (args, remaining) or (None, buffer) when more bytes are needed."""
    if not buffer:
        return None, buffer
    if buffer[0:1] != b"*":
        raise ValueError("protocol error")
    line_end = buffer.find(b"\r\n")
    if line_end < 0:
        return None, buffer
    try:
        count = int(buffer[1:line_end])
    except ValueError as exc:
        raise ValueError("protocol error") from exc
    if count < 0:
        raise ValueError("protocol error")
    pos = line_end + 2
    args = []
    for _ in range(count):
        if len(buffer) < pos + 1:
            return None, buffer
        if buffer[pos:pos + 1] != b"$":
            raise ValueError("protocol error")
        header_end = buffer.find(b"\r\n", pos)
        if header_end < 0:
            return None, buffer
        try:
            length = int(buffer[pos + 1:header_end])
        except ValueError as exc:
            raise ValueError("protocol error") from exc
        if length < 0:
            raise ValueError("protocol error")
        start = header_end + 2
        end = start + length
        if len(buffer) < end + 2:
            return None, buffer
        if buffer[end:end + 2] != b"\r\n":
            raise ValueError("protocol error")
        args.append(buffer[start:end])
        pos = end + 2
    return args, buffer[pos:]


class RespHandler(socketserver.BaseRequestHandler):
    def handle(self):
        buffer = b""
        while True:
            try:
                chunk = self.request.recv(65536)
            except OSError:
                break
            if not chunk:
                break
            buffer += chunk
            while True:
                try:
                    parsed = parse_one_command(buffer)
                except ValueError:
                    try:
                        self.request.sendall(error("ERR Protocol error"))
                    except OSError:
                        pass
                    return
                if parsed[0] is None:
                    break
                args, buffer = parsed
                if not args:
                    continue
                response = execute(args, time.monotonic())
                try:
                    self.request.sendall(response)
                except OSError:
                    return


class ThreadingServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--host", default="127.0.0.1")
    options = parser.parse_args()
    server = ThreadingServer((options.host, options.port), RespHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
