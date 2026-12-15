def _as_int(value, name):
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError(f"{name} must be an integer")
    return value


def merge_busy(intervals):
    parsed = []
    for item in intervals:
        try:
            start, end = item
        except (TypeError, ValueError) as exc:
            raise ValueError("each interval must be a (start, end) pair") from exc
        _as_int(start, "start")
        _as_int(end, "end")
        if start > end:
            raise ValueError("interval start must be <= end")
        if start == end:
            continue
        parsed.append((start, end))
    parsed.sort(key=lambda pair: (pair[0], pair[1]))

    merged = []
    for start, end in parsed:
        if not merged or start > merged[-1][1]:
            merged.append([start, end])
        else:
            if end > merged[-1][1]:
                merged[-1][1] = end
    return [(start, end) for start, end in merged]


def free_slots(busy, window_start, window_end, min_minutes=1):
    _as_int(window_start, "window_start")
    _as_int(window_end, "window_end")
    _as_int(min_minutes, "min_minutes")
    if window_start > window_end:
        raise ValueError("window_start must be <= window_end")
    if min_minutes <= 0:
        raise ValueError("min_minutes must be > 0")
    if window_start == window_end:
        return []

    merged = merge_busy(busy)
    free = []
    cursor = window_start
    for start, end in merged:
        if end <= window_start or start >= window_end:
            continue
        clipped_start = max(start, window_start)
        clipped_end = min(end, window_end)
        if clipped_start > cursor:
            free.append((cursor, clipped_start))
        cursor = max(cursor, clipped_end)
        if cursor >= window_end:
            break
    if cursor < window_end:
        free.append((cursor, window_end))
    return [(start, end) for start, end in free if end - start >= min_minutes]
