"""In-memory job scheduler with caller-supplied time.

The module never sleeps and never reads the system clock: all notion of time is
provided by the caller via ``run_at`` and ``now`` arguments.
"""

from __future__ import annotations

import copy
import math

__all__ = ["JobScheduler"]

_PENDING = "pending"
_DONE = "done"
_DEAD = "dead"
_CANCELLED = "cancelled"


def _is_number(value) -> bool:
    """True for int/float values that are not bools."""
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _is_finite_number(value) -> bool:
    """True for finite int/float values that are not bools."""
    if not _is_number(value):
        return False
    if isinstance(value, float):
        return math.isfinite(value)
    return True


def _deep_copy(value):
    """Best-effort deep copy that never blows up on exotic payloads."""
    try:
        return copy.deepcopy(value)
    except Exception:
        return value


class JobScheduler:
    """Priority-aware in-memory job scheduler with retries and idempotency."""

    def __init__(self) -> None:
        self._jobs: dict[int, dict] = {}
        self._idempotency: dict[str, int] = {}
        self._next_id = 1

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------
    def enqueue(
        self,
        payload,
        run_at,
        *,
        priority=0,
        max_attempts=1,
        retry_delay=0.0,
        backoff=2.0,
        idempotency_key=None,
    ) -> int:
        """Create a job and return its id (monotonically increasing, never reused)."""
        if not _is_finite_number(run_at):
            raise ValueError("run_at must be a finite number")
        if isinstance(priority, bool) or not isinstance(priority, int):
            raise ValueError("priority must be an integer")
        if (
            isinstance(max_attempts, bool)
            or not isinstance(max_attempts, int)
            or max_attempts < 1
        ):
            raise ValueError("max_attempts must be an integer >= 1")
        if not _is_finite_number(retry_delay) or retry_delay < 0:
            raise ValueError("retry_delay must be a finite number >= 0")
        if not _is_finite_number(backoff) or backoff < 1.0:
            raise ValueError("backoff must be a finite number >= 1.0")
        if idempotency_key is not None:
            if not isinstance(idempotency_key, str) or idempotency_key == "":
                raise ValueError("idempotency_key must be None or a non-empty string")
            existing = self._idempotency.get(idempotency_key)
            if existing is not None:
                return existing

        job_id = self._next_id
        self._next_id += 1
        job = {
            "id": job_id,
            "payload": _deep_copy(payload),
            "state": _PENDING,
            "run_at": run_at,
            "priority": priority,
            "attempts": 0,
            "max_attempts": max_attempts,
            "retry_delay": retry_delay,
            "backoff": backoff,
            "idempotency_key": idempotency_key,
            "last_error": None,
        }
        self._jobs[job_id] = job
        if idempotency_key is not None:
            self._idempotency[idempotency_key] = job_id
        return job_id

    def cancel(self, job_id) -> bool:
        """Cancel a pending job. Returns True only if it actually got cancelled."""
        job = self._lookup(job_id)
        if job is None or job["state"] != _PENDING:
            return False
        job["state"] = _CANCELLED
        return True

    def run_due(self, now, handler) -> list:
        """Run every job that was pending and due at the start of this call."""
        due = [
            job
            for job in self._jobs.values()
            if job["state"] == _PENDING and job["run_at"] <= now
        ]
        due.sort(key=lambda j: (j["run_at"], -j["priority"], j["id"]))

        events: list[dict] = []
        for job in due:
            # A handler may have cancelled a later job in this same round.
            if job["state"] != _PENDING:
                continue
            events.append(self._execute(job, now, handler))
        return events

    def stats(self) -> dict:
        """Return counters for each state plus the number of created jobs."""
        pending = done = dead = cancelled = 0
        for job in self._jobs.values():
            state = job["state"]
            if state == _PENDING:
                pending += 1
            elif state == _DONE:
                done += 1
            elif state == _DEAD:
                dead += 1
            elif state == _CANCELLED:
                cancelled += 1
        return {
            "pending": pending,
            "done": done,
            "dead": dead,
            "cancelled": cancelled,
            "total_enqueued": self._next_id - 1,
        }

    def inspect(self, job_id):
        """Return a copy of the job record, or None when the job does not exist."""
        job = self._lookup(job_id)
        if job is None:
            return None
        return {
            "id": job["id"],
            "payload": _deep_copy(job["payload"]),
            "state": job["state"],
            "run_at": job["run_at"],
            "priority": job["priority"],
            "attempts": job["attempts"],
            "max_attempts": job["max_attempts"],
            "retry_delay": job["retry_delay"],
            "backoff": job["backoff"],
            "idempotency_key": job["idempotency_key"],
            "last_error": job["last_error"],
        }

    # ------------------------------------------------------------------
    # Internals
    # ------------------------------------------------------------------
    def _lookup(self, job_id):
        try:
            return self._jobs.get(job_id)
        except TypeError:
            return None

    def _execute(self, job: dict, now, handler) -> dict:
        job["attempts"] += 1
        attempt = job["attempts"]

        snapshot = {
            "id": job["id"],
            "payload": _deep_copy(job["payload"]),
            "attempt": attempt,
            "priority": job["priority"],
            "run_at": job["run_at"],
            "max_attempts": job["max_attempts"],
        }

        try:
            result = handler(snapshot)
        except Exception as exc:  # handlers must never break the whole run
            message = str(exc)
            if not message:
                message = type(exc).__name__
            job["last_error"] = message

            if attempt < job["max_attempts"]:
                try:
                    delay = job["retry_delay"] * (job["backoff"] ** (attempt - 1))
                except OverflowError:
                    delay = math.inf
                next_run_at = now + delay
                job["run_at"] = next_run_at
                job["state"] = _PENDING
                return {
                    "job_id": job["id"],
                    "attempt": attempt,
                    "status": "retry",
                    "error": message,
                    "next_run_at": next_run_at,
                }

            job["state"] = _DEAD
            return {
                "job_id": job["id"],
                "attempt": attempt,
                "status": "dead_letter",
                "error": message,
            }

        job["state"] = _DONE
        return {
            "job_id": job["id"],
            "attempt": attempt,
            "status": "success",
            "result": result,
        }
