import copy
import math


def _is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def _is_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


class JobScheduler:
    def __init__(self):
        self._jobs = {}
        self._next_id = 1
        self._idempotency = {}
        self._total_enqueued = 0

    def enqueue(self, payload, run_at, *, priority=0, max_attempts=1,
                retry_delay=0.0, backoff=2.0, idempotency_key=None):
        if not _is_number(run_at):
            raise ValueError("run_at must be a finite number")
        if not _is_int(priority):
            raise ValueError("priority must be an integer")
        if not _is_int(max_attempts) or max_attempts < 1:
            raise ValueError("max_attempts must be an integer >= 1")
        if not _is_number(retry_delay) or retry_delay < 0:
            raise ValueError("retry_delay must be a number >= 0")
        if not _is_number(backoff) or backoff < 1.0:
            raise ValueError("backoff must be a number >= 1.0")
        if idempotency_key is not None and (
            not isinstance(idempotency_key, str) or idempotency_key == ""
        ):
            raise ValueError("idempotency_key must be None or a non-empty string")

        if idempotency_key is not None and idempotency_key in self._idempotency:
            return self._idempotency[idempotency_key]

        job_id = self._next_id
        self._next_id += 1
        job = {
            "id": job_id,
            "payload": copy.deepcopy(payload),
            "state": "pending",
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
        self._total_enqueued += 1
        return job_id

    def cancel(self, job_id):
        job = self._jobs.get(job_id)
        if job is None or job["state"] != "pending":
            return False
        job["state"] = "cancelled"
        return True

    def run_due(self, now, handler):
        if not _is_number(now):
            raise ValueError("now must be a finite number")
        due = [
            job for job in self._jobs.values()
            if job["state"] == "pending" and job["run_at"] <= now
        ]
        due.sort(key=lambda job: (job["run_at"], -job["priority"], job["id"]))
        events = []
        for job in due:
            if job["state"] != "pending":
                continue
            job["attempts"] += 1
            attempt = job["attempts"]
            snapshot = {
                "id": job["id"],
                "payload": copy.deepcopy(job["payload"]),
                "attempt": attempt,
                "priority": job["priority"],
            }
            try:
                result = handler(snapshot)
            except Exception as exc:  # noqa: BLE001 - handler failures are data
                message = str(exc) or exc.__class__.__name__
                job["last_error"] = message
                if attempt < job["max_attempts"]:
                    delay = job["retry_delay"] * (job["backoff"] ** (attempt - 1))
                    job["run_at"] = now + delay
                    job["state"] = "pending"
                    events.append({
                        "job_id": job["id"],
                        "attempt": attempt,
                        "status": "retry",
                        "error": message,
                        "next_run_at": job["run_at"],
                    })
                else:
                    job["state"] = "dead"
                    events.append({
                        "job_id": job["id"],
                        "attempt": attempt,
                        "status": "dead_letter",
                        "error": message,
                    })
            else:
                job["state"] = "done"
                events.append({
                    "job_id": job["id"],
                    "attempt": attempt,
                    "status": "success",
                    "result": result,
                })
        return events

    def stats(self):
        counts = {"pending": 0, "done": 0, "dead": 0, "cancelled": 0}
        for job in self._jobs.values():
            if job["state"] in counts:
                counts[job["state"]] += 1
        counts["total_enqueued"] = self._total_enqueued
        return counts

    def inspect(self, job_id):
        job = self._jobs.get(job_id)
        if job is None:
            return None
        return copy.deepcopy({
            "id": job["id"],
            "payload": job["payload"],
            "state": job["state"],
            "run_at": job["run_at"],
            "priority": job["priority"],
            "attempts": job["attempts"],
            "max_attempts": job["max_attempts"],
            "retry_delay": job["retry_delay"],
            "backoff": job["backoff"],
            "idempotency_key": job["idempotency_key"],
            "last_error": job["last_error"],
        })
