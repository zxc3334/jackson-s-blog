#!/usr/bin/env python3
"""Mini Redis server (RESP2 protocol), single file, standard library only.

Usage:
    python3 mini_redis.py --port 6380
"""

import argparse
import re
import socket
import sys
import threading
import time

# --------------------------------------------------------------------------
# Constants / error messages
# --------------------------------------------------------------------------

WRONGTYPE_MSG = b"WRONGTYPE Operation against a key holding the wrong kind of value"
NOT_INT_MSG = b"ERR value is not an integer or out of range"
SYNTAX_MSG = b"ERR syntax error"
OVERFLOW_MSG = b"ERR increment or decrement would overflow"

MIN_INT = -(1 << 63)
MAX_INT = (1 << 63) - 1

INT_RE = re.compile(rb"^-?[0-9]+$")

MAX_INLINE = 64 * 1024
MAX_BULK = 512 * 1024 * 1024

# --------------------------------------------------------------------------
# RESP encoding helpers
# --------------------------------------------------------------------------


def simple(s):
    return b"+" + s + b"\r\n"


def error(m):
    return b"-" + m + b"\r\n"


def integer(n):
    return b":%d\r\n" % n


def bulk(b):
    if b is None:
        return b"$-1\r\n"
    return b"$%d\r\n" % len(b) + b + b"\r\n"


def array(items):
    return b"*%d\r\n" % len(items) + b"".join(items)


def wrong_args(name):
    return error(b"ERR wrong number of arguments for '" + name + b"' command")


# --------------------------------------------------------------------------
# Data store
# --------------------------------------------------------------------------


class Entry:
    __slots__ = ("kind", "value", "expires_at")

    def __init__(self, kind, value, expires_at=None):
        self.kind = kind            # "string" or "list"
        self.value = value          # bytes or list[bytes]
        self.expires_at = expires_at  # float monotonic timestamp or None


DATA = {}
LOCK = threading.RLock()


def now():
    return time.monotonic()


def lookup(key, t):
    """Return a live entry or None (lazily deleting expired ones)."""
    e = DATA.get(key)
    if e is None:
        return None
    if e.expires_at is not None and t >= e.expires_at:
        del DATA[key]
        return None
    return e


def parse_int(b):
    """Strict integer parse: optional leading '-', then digits only.

    Returns an int within the signed 64-bit range, or None when invalid.
    """
    if not INT_RE.match(b):
        return None
    try:
        v = int(b)
    except ValueError:
        return None
    if v < MIN_INT or v > MAX_INT:
        return None
    return v


# --------------------------------------------------------------------------
# Command implementations
# --------------------------------------------------------------------------


def cmd_ping(args):
    if len(args) == 1:
        return simple(b"PONG")
    if len(args) == 2:
        return bulk(args[1])
    return wrong_args(b"ping")


def cmd_echo(args):
    if len(args) != 2:
        return wrong_args(b"echo")
    return bulk(args[1])


def cmd_set(args):
    if len(args) < 3:
        return wrong_args(b"set")
    key = args[1]
    value = args[2]
    t = now()
    expires_at = None
    i = 3
    while i < len(args):
        opt = args[i].upper()
        if opt in (b"PX", b"EX"):
            if i + 1 >= len(args):
                return error(SYNTAX_MSG)
            v = parse_int(args[i + 1])
            if v is None:
                return error(NOT_INT_MSG)
            if v <= 0:
                return error(b"ERR invalid expire time in 'set' command")
            if opt == b"PX":
                expires_at = t + v / 1000.0
            else:
                expires_at = t + float(v)
            i += 2
        else:
            return error(SYNTAX_MSG)
    DATA[key] = Entry("string", value, expires_at)
    return simple(b"OK")


def cmd_get(args):
    if len(args) != 2:
        return wrong_args(b"get")
    e = lookup(args[1], now())
    if e is None:
        return bulk(None)
    if e.kind != "string":
        return error(WRONGTYPE_MSG)
    return bulk(e.value)


def cmd_del(args):
    if len(args) < 2:
        return wrong_args(b"del")
    t = now()
    removed = 0
    for key in args[1:]:
        if lookup(key, t) is not None:
            DATA.pop(key, None)
            removed += 1
    return integer(removed)


def cmd_incr(args):
    if len(args) != 2:
        return wrong_args(b"incr")
    t = now()
    key = args[1]
    e = lookup(key, t)
    if e is None:
        DATA[key] = Entry("string", b"1", None)
        return integer(1)
    if e.kind != "string":
        return error(WRONGTYPE_MSG)
    v = parse_int(e.value)
    if v is None:
        return error(NOT_INT_MSG)
    nv = v + 1
    if nv > MAX_INT or nv < MIN_INT:
        return error(OVERFLOW_MSG)
    e.value = b"%d" % nv
    return integer(nv)


def cmd_expire(args):
    if len(args) != 3:
        return wrong_args(b"expire")
    secs = parse_int(args[2])
    if secs is None or secs <= 0:
        return error(NOT_INT_MSG)
    t = now()
    e = lookup(args[1], t)
    if e is None:
        return integer(0)
    e.expires_at = t + float(secs)
    return integer(1)


def cmd_ttl(args):
    if len(args) != 2:
        return wrong_args(b"ttl")
    t = now()
    e = lookup(args[1], t)
    if e is None:
        return integer(-2)
    if e.expires_at is None:
        return integer(-1)
    rem = e.expires_at - t
    if rem < 0:
        rem = 0
    return integer(int(rem))


def cmd_rpush(args):
    if len(args) < 3:
        return wrong_args(b"rpush")
    t = now()
    key = args[1]
    values = args[2:]
    e = lookup(key, t)
    if e is None:
        DATA[key] = Entry("list", list(values), None)
        return integer(len(values))
    if e.kind != "list":
        return error(WRONGTYPE_MSG)
    e.value.extend(values)
    return integer(len(e.value))


def cmd_lrange(args):
    if len(args) != 4:
        return wrong_args(b"lrange")
    start = parse_int(args[2])
    stop = parse_int(args[3])
    if start is None or stop is None:
        return error(NOT_INT_MSG)
    e = lookup(args[1], now())
    if e is None:
        return array([])
    if e.kind != "list":
        return error(WRONGTYPE_MSG)
    lst = e.value
    n = len(lst)
    if n == 0:
        return array([])
    if start < 0:
        start += n
    if stop < 0:
        stop += n
    if start < 0:
        start = 0
    if stop >= n:
        stop = n - 1
    if start > stop or start >= n:
        return array([])
    return array([bulk(x) for x in lst[start:stop + 1]])


COMMANDS = {
    b"PING": cmd_ping,
    b"ECHO": cmd_echo,
    b"SET": cmd_set,
    b"GET": cmd_get,
    b"DEL": cmd_del,
    b"INCR": cmd_incr,
    b"EXPIRE": cmd_expire,
    b"TTL": cmd_ttl,
    b"RPUSH": cmd_rpush,
    b"LRANGE": cmd_lrange,
}


def execute(args):
    cmd = args[0].upper()
    handler = COMMANDS.get(cmd)
    if handler is None:
        return error(b"ERR unknown command '" + args[0] + b"'")
    try:
        with LOCK:
            return handler(args)
    except Exception:
        return error(b"ERR internal error")


# --------------------------------------------------------------------------
# RESP request parsing
# --------------------------------------------------------------------------


class ProtocolError(Exception):
    def __init__(self, msg):
        Exception.__init__(self, msg)
        self.msg = msg


def try_parse(buf):
    """Try to parse one command from ``buf``.

    Returns ``(args, consumed)`` where ``args`` is a list of bytes, or
    ``None`` when more data is needed.  Raises ProtocolError on malformed
    input.
    """
    n = len(buf)
    if n == 0:
        return None

    if buf[0] == 0x2A:  # '*'
        p = buf.find(b"\r\n", 1)
        if p == -1:
            if n > MAX_INLINE:
                raise ProtocolError(b"ERR Protocol error: too big mbulk count string")
            return None
        try:
            count = int(bytes(buf[1:p]))
        except ValueError:
            raise ProtocolError(b"ERR Protocol error: invalid multibulk length")
        if count < 0:
            # Null array: nothing to execute.
            return ([], p + 2)
        pos = p + 2
        args = []
        for _ in range(count):
            if pos >= n:
                return None
            if buf[pos] != 0x24:  # '$'
                raise ProtocolError(b"ERR Protocol error: expected '$'")
            q = buf.find(b"\r\n", pos + 1)
            if q == -1:
                if n - pos > MAX_INLINE:
                    raise ProtocolError(b"ERR Protocol error: too big bulk count string")
                return None
            try:
                blen = int(bytes(buf[pos + 1:q]))
            except ValueError:
                raise ProtocolError(b"ERR Protocol error: invalid bulk length")
            if blen < 0 or blen > MAX_BULK:
                raise ProtocolError(b"ERR Protocol error: invalid bulk length")
            pos = q + 2
            if n < pos + blen + 2:
                return None
            args.append(bytes(buf[pos:pos + blen]))
            pos += blen + 2
        return (args, pos)

    # Inline command fallback (telnet style).
    p = buf.find(b"\n")
    if p == -1:
        if n > MAX_INLINE:
            raise ProtocolError(b"ERR Protocol error: too big inline request")
        return None
    line = bytes(buf[:p])
    if line.endswith(b"\r"):
        line = line[:-1]
    return (line.split(), p + 1)


# --------------------------------------------------------------------------
# Networking
# --------------------------------------------------------------------------


def handle_client(conn):
    buf = bytearray()
    try:
        while True:
            try:
                data = conn.recv(65536)
            except (ConnectionResetError, OSError):
                break
            if not data:
                break
            buf += data
            replies = []
            fatal = False
            while True:
                try:
                    res = try_parse(buf)
                except ProtocolError as pe:
                    replies.append(error(pe.msg))
                    fatal = True
                    break
                if res is None:
                    break
                args, consumed = res
                del buf[:consumed]
                if not args:
                    continue
                replies.append(execute(args))
            if replies:
                try:
                    conn.sendall(b"".join(replies))
                except OSError:
                    break
            if fatal:
                break
    finally:
        try:
            conn.close()
        except OSError:
            pass


def serve(host, port):
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind((host, port))
    srv.listen(256)
    try:
        while True:
            try:
                conn, _addr = srv.accept()
            except OSError:
                break
            try:
                conn.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            except OSError:
                pass
            t = threading.Thread(target=handle_client, args=(conn,), daemon=True)
            t.start()
    except KeyboardInterrupt:
        pass
    finally:
        try:
            srv.close()
        except OSError:
            pass


def main(argv=None):
    parser = argparse.ArgumentParser(description="Mini Redis server (RESP2)")
    parser.add_argument("--port", type=int, default=6379, help="TCP port to listen on")
    parser.add_argument("--host", default="127.0.0.1", help="address to bind (default 127.0.0.1)")
    parser.add_argument("port_pos", nargs="?", type=int, default=None,
                        help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    port = args.port if args.port_pos is None else args.port_pos
    try:
        serve(args.host, port)
    except OSError as exc:
        sys.stderr.write("failed to start server: %s\n" % exc)
        sys.stderr.flush()
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
