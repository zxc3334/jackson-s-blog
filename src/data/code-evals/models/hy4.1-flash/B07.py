from __future__ import annotations

import math
from copy import deepcopy
from typing import Any, Dict, List, Optional

__all__ = ["JobScheduler"]


class _Job:
    __slots__ = (
        "id",
        "payload",
        "state",
        "run_at",
        "priority",
        "attempts",
        "max_attempts",
        "retry_delay",
        "backoff",
        "idempotency_key",
        "last_error",
    )

    def __init__(
        self,
        job_id: int,
        payload: Any,
        run_at: int | float,
        priority: int,
        max_attempts: int,
        retry_delay: int | float,
        backoff: int | float,
        idempotency_key: Optional[str],
    ) -> None:
        self.id = job_id
        self.payload = payload
        self.state = "pending"
        self.run_at = run_at
        self.priority = priority
        self.attempts = 0
        self.max_attempts = max_attempts
        self.retry_delay = retry_delay
        self.backoff = backoff
        self.idempotency_key = idempotency_key
        self.last_error: Optional[str] = None


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def _validate_finite_number(
    name: str,
    value: Any,
    *,
    minimum: Optional[int | float] = None,
) -> None:
    if not _is_number(value):
        raise ValueError(f"{name} must be an int or float")
    if isinstance(value, float) and not math.isfinite(value):
        raise ValueError(f"{name} must be finite")
    if minimum is not None and value < minimum:
        raise ValueError(f"{name} must be >= {minimum}")


def _validate_int(name: str, value: Any, *, minimum: Optional[int] = None) -> None:
    if not isinstance(value, int) or isinstance(value, bool):
        raise ValueError(f"{name} must be an int")
    if minimum is not None and value < minimum:
        raise ValueError(f"{name} must be >= {minimum}")


def _best_effort_copy(value: Any, memo: Dict[int, Any], visiting: set[int]) -> Any:
    obj_id = id(value)
    if obj_id in memo:
        return memo[obj_id]

    if isinstance(value, dict):
        out: Dict[Any, Any] = {}
        memo[obj_id] = out
        for key, item in value.items():
            copied_key = _best_effort_copy(key, memo, visiting)
            copied_item = _best_effort_copy(item, memo, visiting)
            try:
                out[copied_key] = copied_item
            except TypeError:
                out[key] = copied_item
        return out

    if isinstance(value, list):
        out_list: List[Any] = []
        memo[obj_id] = out_list
        for item in value:
            out_list.append(_best_effort_copy(item, memo, visiting))
        return out_list

    if isinstance(value, set):
        out_set: set[Any] = set()
        memo[obj_id] = out_set
        for item in value:
            copied_item = _best_effort_copy(item, memo, visiting)
            try:
                out_set.add(copied_item)
            except TypeError:
                out_set.add(item)
        return out_set

    if isinstance(value, tuple):
        if obj_id in visiting:
            return value
        visiting.add(obj_id)
        try:
            out_tuple = tuple(_best_effort_copy(item, memo, visiting) for item in value)
        finally:
            visiting.remove(obj_id)
        memo[obj_id] = out_tuple
        return out_tuple

    if isinstance(value, bytearray):
        out_bytes = bytearray(value)
        memo[obj_id] = out_bytes
        return out_bytes

    return value


def _copy_value(value: Any) -> Any:
    try:
        return deepcopy(value)
    except Exception:
        try:
            return _best_effort_copy(value, {}, set())
        except Exception:
            return value


class JobScheduler:
    def __init__(self) -> None:
        self._jobs: Dict[int, _Job] = {}
        self._idempotency: Dict[str, int] = {}
        self._next_id = 1
        self._total_enqueued = 0
        self._counts: Dict[str, int] = {
            "pending": 0,
            "done": 0,
            "dead": 0,
            "cancelled": 0,
        }

    def enqueue(
        self,
        payload: Any,
        run_at: int | float,
        *,
        priority: int = 0,
        max_attempts: int = 1,
        retry_delay: int | float = 0.0,
        backoff: int | float = 2.0,
        idempotency_key: Optional[str] = None,
    ) -> int:
        _validate_finite_number("run_at", run_at)
        _validate_int("priority", priority)
        _validate_int("max_attempts", max_attempts, minimum=1)
        _validate_finite_number("retry_delay", retry_delay, minimum=0)
        _validate_finite_number("backoff", backoff, minimum=1.0)

        if idempotency_key is not None:
            if not isinstance(idempotency_key, str) or len(idempotency_key) == 0:
                raise ValueError("idempotency_key must be None or a non-empty string")
            if idempotency_key in self._idempotency:
                return self._idempotency[idempotency_key]

        job_id = self._next_id
        self._next_id += 1

        job = _Job(
            job_id=job_id,
            payload=_copy_value(payload),
            run_at=run_at,
            priority=priority,
            max_attempts=max_attempts,
            retry_delay=retry_delay,
            backoff=backoff,
            idempotency_key=idempotency_key,
        )
        self._jobs[job_id] = job
        if idempotency_key is not None:
            self._idempotency[idempotency_key] = job_id

        self._counts["pending"] += 1
        self._total_enqueued += 1
        return job_id

    def cancel(self, job_id: int) -> bool:
        job = self._get_job(job_id)
        if job is None or job.state != "pending":
            return False
        self._set_state(job, "cancelled")
        return True

    def run_due(self, now: int | float, handler: Any) -> List[dict]:
        if not _is_number(now):
            raise ValueError("now must be an int or float")

        due_jobs = [
            job for job in self._jobs.values()
            if job.state == "pending" and job.run_at <= now
        ]
        due_jobs.sort(key=lambda job: (job.run_at, -job.priority, job.id))

        events: List[dict] = []
        for job in due_jobs:
            if job.state != "pending":
                continue

            job.attempts += 1
            attempt = job.attempts
            snapshot = self._handler_snapshot(job, attempt)

            try:
                result = handler(snapshot)
            except Exception as exc:
                try:
                    error = str(exc)
                except Exception:
                    error = exc.__class__.__name__

                job.last_error = error

                if attempt >= job.max_attempts:
                    self._set_state(job, "dead")
                    events.append(
                        {
                            "job_id": job.id,
                            "attempt": attempt,
                            "status": "dead_letter",
                            "error": error,
                        }
                    )
                else:
                    try:
                        if job.retry_delay == 0:
                            next_run_at = now
                        else:
                            next_run_at = now + job.retry_delay * (
                                job.backoff ** (attempt - 1)
                            )
                    except OverflowError:
                        next_run_at = float("inf")

                    job.run_at = next_run_at
                    events.append(
                        {
                            "job_id": job.id,
                            "attempt": attempt,
                            "status": "retry",
                            "error": error,
                            "next_run_at": next_run_at,
                        }
                    )
            else:
                self._set_state(job, "done")
                events.append(
                    {
                        "job_id": job.id,
                        "attempt": attempt,
                        "status": "success",
                        "result": result,
                    }
                )

        return events

    def stats(self) -> dict:
        return {
            "pending": self._counts["pending"],
            "done": self._counts["done"],
            "dead": self._counts["dead"],
            "cancelled": self._counts["cancelled"],
            "total_enqueued": self._total_enqueued,
        }

    def inspect(self, job_id: int) -> Optional[dict]:
        job = self._get_job(job_id)
        if job is None:
            return None
        return self._base_snapshot(job)

    def _get_job(self, job_id: Any) -> Optional[_Job]:
        if isinstance(job_id, bool) or not isinstance(job_id, int):
            return None
        return self._jobs.get(job_id)

    def _set_state(self, job: _Job, new_state: str) -> None:
        old_state = job.state
        if old_state == new_state:
            return
        self._counts[old_state] -= 1
        self._counts[new_state] += 1
        job.state = new_state

    def _base_snapshot(self, job: _Job) -> dict:
        return {
            "id": job.id,
            "payload": _copy_value(job.payload),
            "state": job.state,
            "run_at": job.run_at,
            "priority": job.priority,
            "attempts": job.attempts,
            "max_attempts": job.max_attempts,
            "retry_delay": job.retry_delay,
            "backoff": job.backoff,
            "idempotency_key": job.idempotency_key,
            "last_error": job.last_error,
        }

    def _handler_snapshot(self, job: _Job, attempt: int) -> dict:
        snapshot = self._base_snapshot(job)
        snapshot["attempt"] = attempt
        return snapshot
