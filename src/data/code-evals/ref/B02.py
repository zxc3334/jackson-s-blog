import time
from collections import OrderedDict


class TTLCache:
    def __init__(self, capacity, ttl, clock=time.monotonic):
        if isinstance(capacity, bool) or not isinstance(capacity, int) or capacity < 1:
            raise ValueError("capacity must be an integer >= 1")
        if isinstance(ttl, bool) or not isinstance(ttl, (int, float)) or ttl <= 0:
            raise ValueError("ttl must be > 0")
        self._capacity = capacity
        self._ttl = float(ttl)
        self._clock = clock
        self._data = OrderedDict()  # key -> (value, expires_at)

    def _purge_expired(self, now):
        expired = [key for key, (_value, expires_at) in self._data.items() if now >= expires_at]
        for key in expired:
            del self._data[key]

    def _live_entry(self, key, now=None):
        entry = self._data.get(key)
        if entry is None:
            return None
        if now is None:
            now = self._clock()
        if now >= entry[1]:
            del self._data[key]
            return None
        return entry

    def get(self, key, default=None):
        entry = self._live_entry(key, self._clock())
        if entry is None:
            return default
        self._data.move_to_end(key)
        return entry[0]

    def set(self, key, value, ttl=None):
        if ttl is None:
            effective_ttl = self._ttl
        else:
            if isinstance(ttl, bool) or not isinstance(ttl, (int, float)) or ttl <= 0:
                raise ValueError("ttl must be > 0")
            effective_ttl = float(ttl)
        now = self._clock()
        self._purge_expired(now)
        expires_at = now + effective_ttl
        if key in self._data:
            self._data[key] = (value, expires_at)
            self._data.move_to_end(key)
            return
        self._data[key] = (value, expires_at)
        while len(self._data) > self._capacity:
            self._data.popitem(last=False)

    def delete(self, key):
        entry = self._live_entry(key)
        if entry is None:
            return False
        del self._data[key]
        return True

    def __contains__(self, key):
        return self._live_entry(key) is not None

    def __len__(self):
        now = self._clock()
        self._purge_expired(now)
        return len(self._data)

    def clear(self):
        self._data.clear()
