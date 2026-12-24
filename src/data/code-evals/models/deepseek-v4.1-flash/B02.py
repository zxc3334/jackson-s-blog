"""In-memory cache with per-entry TTL and LRU eviction.

Only the Python standard library is used.  All time reads go through the
injected ``clock`` callable (``time.monotonic`` by default), so the cache is
fully deterministic and easy to test with a fake clock.
"""

from __future__ import annotations

import heapq
import time
from collections import OrderedDict
from typing import Any, Callable, List, Tuple

__all__ = ["TTLCache"]


def _coerce_ttl(ttl: Any, *, name: str = "ttl") -> float:
    """Validate ``ttl`` as a strictly positive real number and return a float."""
    if isinstance(ttl, bool):
        raise ValueError(f"{name} must be a positive number, got {ttl!r}")
    try:
        positive = ttl > 0
    except TypeError:
        raise ValueError(f"{name} must be a positive number, got {ttl!r}") from None
    if not positive:  # also rejects NaN, 0 and negatives
        raise ValueError(f"{name} must be a positive number, got {ttl!r}")
    try:
        return float(ttl)
    except (TypeError, ValueError, OverflowError):
        raise ValueError(f"{name} must be a positive number, got {ttl!r}") from None


class TTLCache:
    """Bounded cache with lazy TTL expiration and LRU eviction.

    * ``_data`` is an ``OrderedDict`` mapping ``key -> (value, expires_at)``.
      Its iteration order is the recency order: least recently used first.
    * ``_expiry_heap`` is a min-heap of ``(expires_at, seq, key)`` used to find
      expired entries cheaply.  Heap entries are validated against the current
      expiry stored in ``_data`` so stale entries are simply discarded.
    """

    __slots__ = ("_capacity", "_ttl", "_clock", "_data", "_expiry_heap", "_seq")

    def __init__(
        self,
        capacity: int,
        ttl: float,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        if isinstance(capacity, bool) or not isinstance(capacity, int):
            raise ValueError(f"capacity must be an integer >= 1, got {capacity!r}")
        if capacity < 1:
            raise ValueError(f"capacity must be an integer >= 1, got {capacity!r}")
        if not callable(clock):
            raise TypeError("clock must be a zero-argument callable")

        self._capacity: int = capacity
        self._ttl: float = _coerce_ttl(ttl, name="ttl")
        self._clock: Callable[[], float] = clock
        self._data: "OrderedDict[Any, Tuple[Any, float]]" = OrderedDict()
        self._expiry_heap: List[Tuple[float, int, Any]] = []
        self._seq: int = 0

    # ------------------------------------------------------------------ helpers

    def _now(self) -> float:
        return self._clock()

    def _push_expiry(self, expires_at: float, key: Any) -> None:
        self._seq += 1
        heapq.heappush(self._expiry_heap, (expires_at, self._seq, key))

    def _purge_expired(self, now: float) -> None:
        """Drop every entry whose ``expires_at <= now``.

        Removing entries never changes the relative recency order of the
        remaining ones.
        """
        heap = self._expiry_heap
        data = self._data
        while heap and heap[0][0] <= now:
            expires_at, _seq, key = heapq.heappop(heap)
            entry = data.get(key)
            if entry is not None and entry[1] == expires_at:
                del data[key]

    def _is_expired(self, key: Any) -> bool:
        """True if ``key`` is absent or expired; expired entries are removed."""
        entry = self._data.get(key)
        if entry is None:
            return True
        if self._now() >= entry[1]:
            del self._data[key]
            return True
        return False

    # ------------------------------------------------------------------ public API

    def get(self, key: Any, default: Any = None) -> Any:
        """Return the value for ``key`` or ``default`` if missing/expired.

        A successful lookup marks the entry as most recently used.
        """
        entry = self._data.get(key)
        if entry is None:
            return default
        if self._now() >= entry[1]:
            del self._data[key]
            return default
        self._data.move_to_end(key)
        return entry[0]

    def set(self, key: Any, value: Any, ttl: float | None = None) -> None:
        """Store ``value`` under ``key`` with an optional per-entry ``ttl``.

        An invalid ``ttl`` raises ``ValueError`` without modifying the cache.
        """
        effective_ttl = self._ttl if ttl is None else _coerce_ttl(ttl)

        now = self._now()
        self._purge_expired(now)

        expires_at = now + effective_ttl
        data = self._data
        if key in data:
            # Overwrite: refresh value + expiry, do not evict anything.
            data[key] = (value, expires_at)
            data.move_to_end(key)
        else:
            if len(data) >= self._capacity:
                # Evict the least recently used (non-expired) entry.
                data.popitem(last=False)
            data[key] = (value, expires_at)
        self._push_expiry(expires_at, key)

    def delete(self, key: Any) -> bool:
        """Remove ``key``; return ``True`` only if it existed and was live."""
        entry = self._data.get(key)
        if entry is None:
            return False
        now = self._now()
        del self._data[key]
        return now < entry[1]

    def __contains__(self, key: Any) -> bool:
        """Membership test for live entries; does not touch recency order."""
        return not self._is_expired(key)

    def __len__(self) -> int:
        """Number of live entries; does not touch recency order."""
        self._purge_expired(self._now())
        return len(self._data)

    def clear(self) -> None:
        """Remove all entries."""
        self._data.clear()
        self._expiry_heap.clear()
