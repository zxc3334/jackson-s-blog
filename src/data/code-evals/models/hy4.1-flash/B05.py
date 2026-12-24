#!/usr/bin/env python3
import argparse
import socket
import threading
import time
from dataclasses import dataclass
from typing import Dict, List, Optional, Union

INT64_MIN = -(1 << 63)
INT64_MAX = (1 << 63) - 1
NS_PER_MS = 1_000_000
NS_PER_SEC = 1_000_000_000


@dataclass
class Entry:
    kind: str  # "string" or "list"
    value: Union[bytes, List[bytes]]
    expires_at_ns: Optional[int] = None


STORE: Dict[bytes, Entry] = {}
STORE_LOCK = threading.Lock()

PONG = b"+PONG\r\n"
OK = b"+OK\r\n"
NIL = b"$-1\r\n"
EMPTY_ARRAY = b"*0\r\n"
WRONGTYPE = b"-WRONGTYPE Operation against a key holding the wrong kind of value\r\n"
ERR_INT = b"-ERR value is not an integer or out of range\r\n"
ERR_SYNTAX = b"-ERR syntax error\r\n"


class Incomplete(Exception):
    pass


class ProtocolError(Exception):
    pass


def bulk(data: bytes) -> bytes:
    return b"$" + str(len(data)).encode("ascii") + b"\r\n" + data + b"\r\n"


def integer(value: int) -> bytes:
    return b":" + str(value).encode("ascii") + b"\r\n"


def array(items: List[bytes]) -> bytes:
    return b"*" + str(len(items)).encode("ascii") + b"\r\n" + b"".join(bulk(x) for x in items)


def error(message: bytes) -> bytes:
    return b"-" + message + b"\r\n"


def escape_simple(data: bytes) -> bytes:
    out = bytearray()
    for b in data:
        if 32 <= b <= 126:
            out.append(b)
        else:
            out.extend(("\\x%02x" % b).encode("ascii"))
    return bytes(out)


def wrong_arity(cmd: bytes) -> bytes:
    return error(b"ERR wrong number of arguments for '" + cmd + b"' command")


def unknown_command(cmd: bytes) -> bytes:
    return error(b"ERR unknown command '" + escape_simple(cmd) + b"'")


def parse_int64(
    data: bytes, *, allow_plus: bool = True, allow_minus: bool = True
) -> Optional[int]:
    if not data:
        return None

    i = 0
    negative = False
    if data[0] == 45:  # "-"
        if not allow_minus:
            return None
        negative = True
        i = 1
    elif data[0] == 43:  # "+"
        if not allow_plus:
            return None
        i = 1

    if i >= len(data):
        return None

    limit = (1 << 63) if negative else INT64_MAX
    value = 0
    for b in data[i:]:
        if b < 48 or b > 57:
            return None
        value = value * 10 + (b - 48)
        if value > limit:
            return None

    return -value if negative else value


def parse_positive_int(data: bytes) -> Optional[int]:
    value = parse_int64(data, allow_plus=True, allow_minus=False)
    if value is None or value <= 0:
        return None
    return value


def _read_crlf_line(buf: bytearray, pos: int):
    end = buf.find(b"\r\n", pos)
    if end == -1:
        raise Incomplete()
    return bytes(buf[pos:end]), end + 2


def _parse_decimal_digits(digits: bytes, max_value: int) -> int:
    if not digits:
        raise ProtocolError("invalid integer")
    value = 0
    for b in digits:
        if b < 48 or b > 57:
            raise ProtocolError("invalid integer")
        value = value * 10 + (b - 48)
        if value > max_value:
            raise ProtocolError("invalid integer")
    return value


class RespParser:
    def __init__(self):
        self.buf = bytearray()
        self.pos = 0

    def feed(self, data: bytes) -> None:
        self.buf.extend(data)

    def _compact(self) -> None:
        if self.pos == len(self.buf):
            self.buf.clear()
            self.pos = 0
        elif self.pos > 65536:
            del self.buf[: self.pos]
            self.pos = 0

    def pop_command(self) -> Optional[List[bytes]]:
        try:
            args, next_pos = self._parse_array(self.pos)
        except Incomplete:
            self._compact()
            return None
        except ProtocolError:
            self.buf.clear()
            self.pos = 0
            raise

        self.pos = next_pos
        self._compact()
        return args

    def _parse_array(self, pos: int):
        line, pos = _read_crlf_line(self.buf, pos)
        if not line.startswith(b"*"):
            raise ProtocolError("expected array")
        count = _parse_decimal_digits(line[1:], INT64_MAX)

        args: List[bytes] = []
        for _ in range(count):
            line, pos = _read_crlf_line(self.buf, pos)
            if not line.startswith(b"$"):
                raise ProtocolError("expected bulk string")
            length = _parse_decimal_digits(line[1:], INT64_MAX)

            need = length + 2
            if len(self.buf) - pos < need:
                raise Incomplete()

            data = bytes(self.buf[pos : pos + length])
            if self.buf[pos + length : pos + length + 2] != b"\r\n":
                raise ProtocolError("invalid bulk string terminator")
            pos += need
            args.append(data)

        return args, pos


def get_live_entry(key: bytes, now_ns: int) -> Optional[Entry]:
    entry = STORE.get(key)
    if entry is None:
        return None
    if entry.expires_at_ns is not None and now_ns >= entry.expires_at_ns:
        del STORE[key]
        return None
    return entry


def execute_locked(args: List[bytes]) -> bytes:
    now_ns = time.monotonic_ns()
    cmd = args[0].upper()

    if cmd == b"PING":
        if len(args) == 1:
            return PONG
        if len(args) == 2:
            return bulk(args[1])
        return wrong_arity(b"ping")

    if cmd == b"ECHO":
        if len(args) != 2:
            return wrong_arity(b"echo")
        return bulk(args[1])

    if cmd == b"SET":
        if len(args) not in (3, 5):
            return wrong_arity(b"set")

        key, value = args[1], args[2]
        expires_at_ns = None

        if len(args) == 5:
            option = args[3].upper()
            amount = parse_positive_int(args[4])
            if amount is None:
                return ERR_INT

            if option == b"PX":
                expires_at_ns = now_ns + amount * NS_PER_MS
            elif option == b"EX":
                expires_at_ns = now_ns + amount * NS_PER_SEC
            else:
                return ERR_SYNTAX

        STORE[key] = Entry("string", value, expires_at_ns)
        return OK

    if cmd == b"GET":
        if len(args) != 2:
            return wrong_arity(b"get")

        entry = get_live_entry(args[1], now_ns)
        if entry is None:
            return NIL
        if entry.kind != "string":
            return WRONGTYPE
        return bulk(entry.value)  # type: ignore[arg-type]

    if cmd == b"DEL":
        if len(args) < 2:
            return wrong_arity(b"del")

        deleted = 0
        for key in args[1:]:
            entry = get_live_entry(key, now_ns)
            if entry is not None:
                del STORE[key]
                deleted += 1
        return integer(deleted)

    if cmd == b"INCR":
        if len(args) != 2:
            return wrong_arity(b"incr")

        key = args[1]
        entry = get_live_entry(key, now_ns)

        if entry is None:
            STORE[key] = Entry("string", b"1", None)
            return integer(1)

        if entry.kind != "string":
            return WRONGTYPE

        current = parse_int64(entry.value, allow_plus=False, allow_minus=True)  # type: ignore[arg-type]
        if current is None:
            return ERR_INT

        new_value = current + 1
        if new_value < INT64_MIN or new_value > INT64_MAX:
            return ERR_INT

        entry.value = str(new_value).encode("ascii")
        return integer(new_value)

    if cmd == b"EXPIRE":
        if len(args) != 3:
            return wrong_arity(b"expire")

        seconds = parse_positive_int(args[2])
        if seconds is None:
            return ERR_INT

        entry = get_live_entry(args[1], now_ns)
        if entry is None:
            return integer(0)

        entry.expires_at_ns = now_ns + seconds * NS_PER_SEC
        return integer(1)

    if cmd == b"TTL":
        if len(args) != 2:
            return wrong_arity(b"ttl")

        key = args[1]
        entry = get_live_entry(key, now_ns)
        if entry is None:
            return integer(-2)
        if entry.expires_at_ns is None:
            return integer(-1)

        remaining_ns = entry.expires_at_ns - now_ns
        if remaining_ns <= 0:
            del STORE[key]
            return integer(-2)
        return integer(remaining_ns // NS_PER_SEC)

    if cmd == b"RPUSH":
        if len(args) < 3:
            return wrong_arity(b"rpush")

        key = args[1]
        values = args[2:]
        entry = get_live_entry(key, now_ns)

        if entry is None:
            STORE[key] = Entry("list", list(values), None)
            return integer(len(values))

        if entry.kind != "list":
            return WRONGTYPE

        entry.value.extend(values)  # type: ignore[union-attr]
        return integer(len(entry.value))  # type: ignore[arg-type]

    if cmd == b"LRANGE":
        if len(args) != 4:
            return wrong_arity(b"lrange")

        start = parse_int64(args[2])
        stop = parse_int64(args[3])
        if start is None or stop is None:
            return ERR_INT

        entry = get_live_entry(args[1], now_ns)
        if entry is None:
            return EMPTY_ARRAY
        if entry.kind != "list":
            return WRONGTYPE

        values: List[bytes] = entry.value  # type: ignore[assignment]
        n = len(values)

        if start < 0:
            start = n + start
        if stop < 0:
            stop = n + stop

        if start < 0:
            start = 0
        if stop < 0:
            return EMPTY_ARRAY
        if start >= n or start > stop:
            return EMPTY_ARRAY
        if stop >= n:
            stop = n - 1

        return array(values[start : stop + 1])

    return unknown_command(args[0])


def execute_command(args: List[bytes]) -> bytes:
    with STORE_LOCK:
        return execute_locked(args)


def handle_client(conn: socket.socket) -> None:
    try:
        conn.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
    except OSError:
        pass

    parser = RespParser()
    try:
        while True:
            try:
                data = conn.recv(65536)
            except OSError:
                return
            if not data:
                return

            parser.feed(data)
            out = bytearray()

            while True:
                try:
                    args = parser.pop_command()
                except ProtocolError as exc:
                    out.extend(error(b"ERR Protocol error: " + str(exc).encode("ascii")))
                    try:
                        conn.sendall(out)
                    except OSError:
                        pass
                    return

                if args is None:
                    break
                if args:
                    out.extend(execute_command(args))

            if out:
                conn.sendall(out)
    except OSError:
        pass
    finally:
        try:
            conn.close()
        except OSError:
            pass


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, required=True)
    args = parser.parse_args()

    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(("127.0.0.1", args.port))
    server.listen(1024)

    try:
        while True:
            conn, _ = server.accept()
            threading.Thread(target=handle_client, args=(conn,), daemon=True).start()
    except KeyboardInterrupt:
        pass
    finally:
        server.close()


if __name__ == "__main__":
    main()
