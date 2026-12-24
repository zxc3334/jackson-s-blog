def _is_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


def _validate_interval(interval):
    try:
        start, end = interval
    except (TypeError, ValueError) as exc:
        raise ValueError("interval must be a (start, end) pair") from exc

    if not _is_int(start) or not _is_int(end):
        raise ValueError("interval endpoints must be integers")

    if start > end:
        raise ValueError("interval start must be less than or equal to end")

    return start, end


def merge_busy(intervals):
    try:
        iterator = iter(intervals)
    except TypeError as exc:
        raise ValueError("intervals must be iterable") from exc

    validated = []
    for interval in iterator:
        start, end = _validate_interval(interval)
        if start < end:
            validated.append((start, end))

    validated.sort(key=lambda x: (x[0], x[1]))

    merged = []
    for start, end in validated:
        if not merged or start > merged[-1][1]:
            merged.append([start, end])
        elif end > merged[-1][1]:
            merged[-1][1] = end

    return [(start, end) for start, end in merged]


def free_slots(busy, window_start, window_end, min_minutes=1):
    if not _is_int(window_start) or not _is_int(window_end):
        raise ValueError("window_start and window_end must be integers")

    if window_start > window_end:
        raise ValueError("window_start must be less than or equal to window_end")

    if not _is_int(min_minutes) or min_minutes <= 0:
        raise ValueError("min_minutes must be a positive integer")

    merged = merge_busy(busy)

    if window_start == window_end:
        return []

    clipped = []
    for start, end in merged:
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
