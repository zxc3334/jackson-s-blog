def _is_integer(value):
    return isinstance(value, int) and not isinstance(value, bool)


def _validate_interval(interval):
    if not isinstance(interval, tuple) or len(interval) != 2:
        raise ValueError("interval must be a (start, end) tuple")

    start, end = interval
    if not _is_integer(start) or not _is_integer(end):
        raise ValueError("interval endpoints must be integers")
    if start > end:
        raise ValueError("interval start must be <= end")

    return start, end


def merge_busy(intervals):
    try:
        iterator = iter(intervals)
    except TypeError as exc:
        raise ValueError("intervals must be iterable") from exc

    parsed = []
    for interval in iterator:
        start, end = _validate_interval(interval)
        if start != end:
            parsed.append((start, end))

    parsed.sort(key=lambda x: (x[0], x[1]))

    merged = []
    for start, end in parsed:
        if not merged:
            merged.append((start, end))
            continue

        last_start, last_end = merged[-1]
        if start > last_end:
            merged.append((start, end))
        elif end > last_end:
            merged[-1] = (last_start, end)

    return merged


def free_slots(busy, window_start, window_end, min_minutes=1):
    if not _is_integer(window_start) or not _is_integer(window_end):
        raise ValueError("window endpoints must be integers")
    if window_start > window_end:
        raise ValueError("window_start must be <= window_end")
    if not _is_integer(min_minutes) or min_minutes <= 0:
        raise ValueError("min_minutes must be a positive integer")

    merged = merge_busy(busy)

    if window_start == window_end:
        return []

    clipped = []
    for start, end in merged:
        if end <= window_start:
            continue
        if start >= window_end:
            break

        clipped_start = max(start, window_start)
        clipped_end = min(end, window_end)
        if clipped_start < clipped_end:
            clipped.append((clipped_start, clipped_end))

    free = []
    cursor = window_start

    for start, end in clipped:
        if start > cursor:
            free.append((cursor, start))
        if end > cursor:
            cursor = end

    if cursor < window_end:
        free.append((cursor, window_end))

    return [slot for slot in free if slot[1] - slot[0] >= min_minutes]
