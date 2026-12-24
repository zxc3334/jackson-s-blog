import time
from collections import OrderedDict
from numbers import Real
from typing import Any, Callable, Optional


class TTLCache:
    def __init__(
        self,
        capacity: int,
        ttl: float,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        if isinstance(capacity, bool) or not isinstance(capacity, int) or capacity < 1:
            raise ValueError("capacity must be an integer >= 1")

        self._capacity = capacity
        self._default_ttl = self._validate_ttl(ttl)

        if not callable(clock):
            raise TypeError("clock must be callable")
        self._clock = clock

        self._items: OrderedDict = OrderedDict()

    @property
    def capacity(self) -> int:
        return self._capacity

    @property
    def ttl(self) -> float:
        return self._default_ttl

    @staticmethod
    def _validate_ttl(ttl: Any) -> float:
        if isinstance(ttl, bool) or not isinstance(ttl, Real):
            raise ValueError("ttl must be a positive number")
        try:
            positive = ttl > 0
        except Exception as exc:
            raise ValueError("ttl must be a positive number") from exc
        if not positive:
            raise ValueError("ttl must be a positive number")
        return ttl

    def _purge_expired(self, now: float) -> None:
        for key, (_, expires_at) in list(self._items.items()):
            if now >= expires_at:
                del self._items[key]

    def get(self, key: Any, default: Any = None) -> Any:
        now = self._clock()

        if key not in self._items:
            return default

        value, expires_at = self._items[key]
        if now >= expires_at:
            del self._items[key]
            return default

        self._items.move_to_end(key)
        return value

    def set(self, key: Any, value: Any, ttl: Optional[float] = None) -> None:
        if ttl is None:
            ttl = self._default_ttl
        else:
            ttl = self._validate_ttl(ttl)

        now = self._clock()
        self._purge_expired(now)

        expires_at = now + ttl

        if key in self._items:
            self._items[key] = (value, expires_at)
            self._items.move_to_end(key)
        else:
            self._items[key] = (value, expires_at)
            if len(self._items) > self._capacity:
                self._items.popitem(last=False)

    def delete(self, key: Any) -> bool:
        now = self._clock()

        if key not in self._items:
            return False

        _, expires_at = self._items[key]
        if now >= expires_at:
            del self._items[key]
            return False

        del self._items[key]
        return True

    def __contains__(self, key: Any) -> bool:
        now = self._clock()

        if key not in self._items:
            return False

        _, expires_at = self._items[key]
        if now >= expires_at:
            del self._items[key]
            return False

        return True

    def __len__(self) -> int:
        self._purge_expired(self._clock())
        return len(self._items)

    def clear(self) -> None:
        self._items.clear()
