/**
 * 前端 × 后端编程对照数据：Hy4.1 Flash vs DeepSeek V4.1 Flash。
 * 数据来源：model-evals 合并运行 2026-12-24-fb-hy41-vs-ds41-merged
 * （基础运行 2026-12-24-fb-hy41-vs-ds41 + DeepSeek F05–F07 以 160000 max_tokens 重跑）。
 * 前端截图与 Demo 来自 ego lite 自动校验，后端代码与隐藏测试结果来自独立子进程校验。
 */

export type CodeBenchCheck = { name: string; passed: boolean; detail?: string };

export type CodeBenchResult = {
	modelId: string;
	status: string;
	passed: boolean;
	checks: CodeBenchCheck[];
	tests?: { passed: number; total: number };
	screenshots?: { initial: string; active: string; mobile: string };
	demo?: string;
	artifact: { lines: number | null; bytes: number | null };
	timing: { wallMs: number | null; firstContentMs: number | null };
	usage: { outputTokens: number | null; reasoningTokens: number | null };
	cost: { amount: number; currency: string; priced: boolean };
	retried?: boolean;
	error?: string | null;
};

export type CodeBenchNote = { observation: string; verdict: string };

export const CODE_BENCH_MODELS = [
  {
    "id": "hy4.1-flash",
    "label": "Hy4.1 Flash",
    "tone": "hy4",
    "sub": "magpie · workbuddy-ai/hy4.1-flash · high thinking · 免费"
  },
  {
    "id": "deepseek-v4.1-flash",
    "label": "DeepSeek V4.1 Flash",
    "tone": "deepseek",
    "sub": "magpie · workbuddy-ai/deepseek-v4.1-flash · high thinking"
  }
] as const;

export const CODE_BENCH_RESULTS: Record<string, Record<string, CodeBenchResult>> = {
  "B01": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "empty list returns 200 + {items:[], total:0}",
          "passed": true,
          "detail": ""
        },
        {
          "name": "create trims title & applies defaults; GET round-trips",
          "passed": true,
          "detail": ""
        },
        {
          "name": "validation failures return 422; malformed JSON returns 400",
          "passed": true,
          "detail": ""
        },
        {
          "name": "tags dedupe preserving order; explicit fields stored",
          "passed": true,
          "detail": ""
        },
        {
          "name": "PATCH partial update, rejects invalid without mutation; complete sets done",
          "passed": true,
          "detail": ""
        },
        {
          "name": "DELETE returns 204 empty body; ids are never reused",
          "passed": true,
          "detail": ""
        },
        {
          "name": "status/tag/q filters, combined filters and pagination",
          "passed": true,
          "detail": ""
        },
        {
          "name": "default limit 20, limit capped at 100, total reflects filtered count",
          "passed": true,
          "detail": ""
        },
        {
          "name": "405 on unsupported method, 404 on unknown path/resource",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 367,
        "bytes": 10807
      },
      "timing": {
        "wallMs": 124564,
        "firstContentMs": 117346
      },
      "usage": {
        "outputTokens": 23608,
        "reasoningTokens": 20937
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "tests": {
        "passed": 9,
        "total": 9
      }
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "empty list returns 200 + {items:[], total:0}",
          "passed": true,
          "detail": ""
        },
        {
          "name": "create trims title & applies defaults; GET round-trips",
          "passed": true,
          "detail": ""
        },
        {
          "name": "validation failures return 422; malformed JSON returns 400",
          "passed": true,
          "detail": ""
        },
        {
          "name": "tags dedupe preserving order; explicit fields stored",
          "passed": true,
          "detail": ""
        },
        {
          "name": "PATCH partial update, rejects invalid without mutation; complete sets done",
          "passed": true,
          "detail": ""
        },
        {
          "name": "DELETE returns 204 empty body; ids are never reused",
          "passed": true,
          "detail": ""
        },
        {
          "name": "status/tag/q filters, combined filters and pagination",
          "passed": true,
          "detail": ""
        },
        {
          "name": "default limit 20, limit capped at 100, total reflects filtered count",
          "passed": true,
          "detail": ""
        },
        {
          "name": "405 on unsupported method, 404 on unknown path/resource",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 497,
        "bytes": 14203
      },
      "timing": {
        "wallMs": 28907,
        "firstContentMs": 22377
      },
      "usage": {
        "outputTokens": 9624,
        "reasoningTokens": 6366
      },
      "cost": {
        "amount": 0.005850348360000001,
        "currency": "USD",
        "priced": true
      },
      "tests": {
        "passed": 9,
        "total": 9
      }
    }
  },
  "B02": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "constructor validates capacity and ttl",
          "passed": true,
          "detail": ""
        },
        {
          "name": "expiry is inclusive at now >= expires_at; get returns default",
          "passed": true,
          "detail": ""
        },
        {
          "name": "per-entry ttl override, ttl=None default, invalid set ttl",
          "passed": true,
          "detail": ""
        },
        {
          "name": "LRU eviction and recency updates on get/set",
          "passed": true,
          "detail": ""
        },
        {
          "name": "__contains__/__len__ do not update recency; len purges expired",
          "passed": true,
          "detail": ""
        },
        {
          "name": "delete returns bool for live/missing/expired and keeps other order",
          "passed": true,
          "detail": ""
        },
        {
          "name": "expired entries are purged before capacity check on set",
          "passed": true,
          "detail": ""
        },
        {
          "name": "overwrite does not evict; ttl refresh; clear works",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 117,
        "bytes": 3140
      },
      "timing": {
        "wallMs": 86766,
        "firstContentMs": 84224
      },
      "usage": {
        "outputTokens": 15170,
        "reasoningTokens": 14379
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "tests": {
        "passed": 8,
        "total": 8
      }
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "constructor validates capacity and ttl",
          "passed": true,
          "detail": ""
        },
        {
          "name": "expiry is inclusive at now >= expires_at; get returns default",
          "passed": true,
          "detail": ""
        },
        {
          "name": "per-entry ttl override, ttl=None default, invalid set ttl",
          "passed": true,
          "detail": ""
        },
        {
          "name": "LRU eviction and recency updates on get/set",
          "passed": true,
          "detail": ""
        },
        {
          "name": "__contains__/__len__ do not update recency; len purges expired",
          "passed": true,
          "detail": ""
        },
        {
          "name": "delete returns bool for live/missing/expired and keeps other order",
          "passed": true,
          "detail": ""
        },
        {
          "name": "expired entries are purged before capacity check on set",
          "passed": true,
          "detail": ""
        },
        {
          "name": "overwrite does not evict; ttl refresh; clear works",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 160,
        "bytes": 5799
      },
      "timing": {
        "wallMs": 18970,
        "firstContentMs": 15390
      },
      "usage": {
        "outputTokens": 5134,
        "reasoningTokens": 3665
      },
      "cost": {
        "amount": 0.00316428386,
        "currency": "USD",
        "priced": true
      },
      "tests": {
        "passed": 8,
        "total": 8
      }
    }
  },
  "B03": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "empty database returns exact empty structure",
          "passed": true,
          "detail": ""
        },
        {
          "name": "main seed: filters paid, aggregates categories/months/top3/refund",
          "passed": true,
          "detail": ""
        },
        {
          "name": "tie-breaking by category name and customer id; top 3 limit",
          "passed": true,
          "detail": ""
        },
        {
          "name": "refund_rate rounds to 4 decimals",
          "passed": true,
          "detail": ""
        },
        {
          "name": "paid orders without items counted; non-paid fully excluded",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 178,
        "bytes": 5644
      },
      "timing": {
        "wallMs": 96670,
        "firstContentMs": 92759
      },
      "usage": {
        "outputTokens": 17098,
        "reasoningTokens": 15766
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "tests": {
        "passed": 5,
        "total": 5
      }
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "empty database returns exact empty structure",
          "passed": true,
          "detail": ""
        },
        {
          "name": "main seed: filters paid, aggregates categories/months/top3/refund",
          "passed": true,
          "detail": ""
        },
        {
          "name": "tie-breaking by category name and customer id; top 3 limit",
          "passed": true,
          "detail": ""
        },
        {
          "name": "refund_rate rounds to 4 decimals",
          "passed": true,
          "detail": ""
        },
        {
          "name": "paid orders without items counted; non-paid fully excluded",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 146,
        "bytes": 4013
      },
      "timing": {
        "wallMs": 39684,
        "firstContentMs": 34766
      },
      "usage": {
        "outputTokens": 5747,
        "reasoningTokens": 4720
      },
      "cost": {
        "amount": 0.00355028491,
        "currency": "USD",
        "priced": true
      },
      "tests": {
        "passed": 5,
        "total": 5
      }
    }
  },
  "B04": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "merge_busy: overlap/adjacent/nested/zero-length/sorted/tuples/no mutation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "merge_busy validates start <= end and integer endpoints",
          "passed": true,
          "detail": ""
        },
        {
          "name": "free_slots basic gaps, empty window and zero-length busy",
          "passed": true,
          "detail": ""
        },
        {
          "name": "free_slots clips busy intervals to window",
          "passed": true,
          "detail": ""
        },
        {
          "name": "free_slots min_minutes inclusive threshold",
          "passed": true,
          "detail": ""
        },
        {
          "name": "free_slots validates window/min_minutes/types",
          "passed": true,
          "detail": ""
        },
        {
          "name": "randomized merge_busy property (120 cases)",
          "passed": true,
          "detail": ""
        },
        {
          "name": "randomized free_slots property (120 cases)",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 85,
        "bytes": 2385
      },
      "timing": {
        "wallMs": 59133,
        "firstContentMs": 57297
      },
      "usage": {
        "outputTokens": 10495,
        "reasoningTokens": 9914
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "tests": {
        "passed": 8,
        "total": 8
      }
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "merge_busy: overlap/adjacent/nested/zero-length/sorted/tuples/no mutation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "merge_busy validates start <= end and integer endpoints",
          "passed": true,
          "detail": ""
        },
        {
          "name": "free_slots basic gaps, empty window and zero-length busy",
          "passed": true,
          "detail": ""
        },
        {
          "name": "free_slots clips busy intervals to window",
          "passed": true,
          "detail": ""
        },
        {
          "name": "free_slots min_minutes inclusive threshold",
          "passed": true,
          "detail": ""
        },
        {
          "name": "free_slots validates window/min_minutes/types",
          "passed": true,
          "detail": ""
        },
        {
          "name": "randomized merge_busy property (120 cases)",
          "passed": true,
          "detail": ""
        },
        {
          "name": "randomized free_slots property (120 cases)",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 79,
        "bytes": 2241
      },
      "timing": {
        "wallMs": 16047,
        "firstContentMs": 14973
      },
      "usage": {
        "outputTokens": 4087,
        "reasoningTokens": 3544
      },
      "cost": {
        "amount": 0.00254364365,
        "currency": "USD",
        "priced": true
      },
      "tests": {
        "passed": 8,
        "total": 8
      }
    }
  },
  "B05": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "PING / ECHO / case-insensitive / errors",
          "passed": true,
          "detail": ""
        },
        {
          "name": "SET / GET / DEL / binary & large payload",
          "passed": true,
          "detail": ""
        },
        {
          "name": "SET expiry options, overwrite resets TTL",
          "passed": true,
          "detail": ""
        },
        {
          "name": "INCR semantics, non-int rejection, TTL preservation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "EXPIRE / TTL edge cases and expiry",
          "passed": true,
          "detail": ""
        },
        {
          "name": "RPUSH / LRANGE lists, type errors, list expiry",
          "passed": true,
          "detail": ""
        },
        {
          "name": "pipelining and partial TCP frames",
          "passed": true,
          "detail": ""
        },
        {
          "name": "6 concurrent clients INCR without lost updates",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 450,
        "bytes": 11596
      },
      "timing": {
        "wallMs": 157746,
        "firstContentMs": 148922
      },
      "usage": {
        "outputTokens": 26424,
        "reasoningTokens": 23359
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "tests": {
        "passed": 8,
        "total": 8
      }
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "PING / ECHO / case-insensitive / errors",
          "passed": true,
          "detail": ""
        },
        {
          "name": "SET / GET / DEL / binary & large payload",
          "passed": true,
          "detail": ""
        },
        {
          "name": "SET expiry options, overwrite resets TTL",
          "passed": true,
          "detail": ""
        },
        {
          "name": "INCR semantics, non-int rejection, TTL preservation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "EXPIRE / TTL edge cases and expiry",
          "passed": true,
          "detail": ""
        },
        {
          "name": "RPUSH / LRANGE lists, type errors, list expiry",
          "passed": true,
          "detail": ""
        },
        {
          "name": "pipelining and partial TCP frames",
          "passed": true,
          "detail": ""
        },
        {
          "name": "6 concurrent clients INCR without lost updates",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 467,
        "bytes": 12147
      },
      "timing": {
        "wallMs": 71084,
        "firstContentMs": 56260
      },
      "usage": {
        "outputTokens": 11973,
        "reasoningTokens": 8848
      },
      "cost": {
        "amount": 0.007280532870000001,
        "currency": "USD",
        "priced": true
      },
      "tests": {
        "passed": 8,
        "total": 8
      }
    }
  },
  "B06": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "PBKDF2 hash format, deterministic derivation, verify",
          "passed": true,
          "detail": ""
        },
        {
          "name": "verify_password returns False for malformed encodings",
          "passed": true,
          "detail": ""
        },
        {
          "name": "random salt + hash argument validation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "token structure, signature verification, tamper rejection",
          "passed": true,
          "detail": ""
        },
        {
          "name": "exp boundary, no-exp tokens, reserved claims, default now",
          "passed": true,
          "detail": ""
        },
        {
          "name": "argument validation and input claims immutability",
          "passed": true,
          "detail": ""
        },
        {
          "name": "alg=none / wrong alg / missing alg rejected",
          "passed": true,
          "detail": ""
        },
        {
          "name": "unicode/nested claims, unpadded base64url encoding",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 259,
        "bytes": 7698
      },
      "timing": {
        "wallMs": 151766,
        "firstContentMs": 146191
      },
      "usage": {
        "outputTokens": 27899,
        "reasoningTokens": 25887
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "tests": {
        "passed": 8,
        "total": 8
      }
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": false,
      "checks": [
        {
          "name": "PBKDF2 hash format, deterministic derivation, verify",
          "passed": false,
          "detail": "AssertionError: encoded format should have 4 parts: '$pbkdf2_sha256$1000$MDEyMzQ1Njc4OWFiY2RlZg==$pUjwijY9YDMY0uFfmOmK5A+Isa+oFRa4rurEmvx7Jg0='"
        },
        {
          "name": "verify_password returns False for malformed encodings",
          "passed": true,
          "detail": ""
        },
        {
          "name": "random salt + hash argument validation",
          "passed": false,
          "detail": "AssertionError: random salt hashes should verify"
        },
        {
          "name": "token structure, signature verification, tamper rejection",
          "passed": true,
          "detail": ""
        },
        {
          "name": "exp boundary, no-exp tokens, reserved claims, default now",
          "passed": true,
          "detail": ""
        },
        {
          "name": "argument validation and input claims immutability",
          "passed": true,
          "detail": ""
        },
        {
          "name": "alg=none / wrong alg / missing alg rejected",
          "passed": true,
          "detail": ""
        },
        {
          "name": "unicode/nested claims, unpadded base64url encoding",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 282,
        "bytes": 8513
      },
      "timing": {
        "wallMs": 40477,
        "firstContentMs": 29720
      },
      "usage": {
        "outputTokens": 6504,
        "reasoningTokens": 4352
      },
      "cost": {
        "amount": 0.004022394960000001,
        "currency": "USD",
        "priced": true
      },
      "tests": {
        "passed": 6,
        "total": 8
      }
    }
  },
  "B07": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "enqueue argument validation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "run_due due selection and (run_at, priority, id) ordering",
          "passed": true,
          "detail": ""
        },
        {
          "name": "handler snapshot isolation, failure isolation, inspect copy",
          "passed": true,
          "detail": ""
        },
        {
          "name": "retry delay / exponential backoff / eventual success",
          "passed": true,
          "detail": ""
        },
        {
          "name": "zero retry delay executes at most once per run_due call",
          "passed": true,
          "detail": ""
        },
        {
          "name": "idempotency key dedupe and cancel semantics",
          "passed": true,
          "detail": ""
        },
        {
          "name": "cancel a job waiting for retry",
          "passed": true,
          "detail": ""
        },
        {
          "name": "float timestamps, negative priority order, None result",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 322,
        "bytes": 9874
      },
      "timing": {
        "wallMs": 222422,
        "firstContentMs": 214272
      },
      "usage": {
        "outputTokens": 26318,
        "reasoningTokens": 23892
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "tests": {
        "passed": 8,
        "total": 8
      }
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "enqueue argument validation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "run_due due selection and (run_at, priority, id) ordering",
          "passed": true,
          "detail": ""
        },
        {
          "name": "handler snapshot isolation, failure isolation, inspect copy",
          "passed": true,
          "detail": ""
        },
        {
          "name": "retry delay / exponential backoff / eventual success",
          "passed": true,
          "detail": ""
        },
        {
          "name": "zero retry delay executes at most once per run_due call",
          "passed": true,
          "detail": ""
        },
        {
          "name": "idempotency key dedupe and cancel semantics",
          "passed": true,
          "detail": ""
        },
        {
          "name": "cancel a job waiting for retry",
          "passed": true,
          "detail": ""
        },
        {
          "name": "float timestamps, negative priority order, None result",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 232,
        "bytes": 7595
      },
      "timing": {
        "wallMs": 34646,
        "firstContentMs": 25878
      },
      "usage": {
        "outputTokens": 5725,
        "reasoningTokens": 3933
      },
      "cost": {
        "amount": 0.0035906587100000007,
        "currency": "USD",
        "priced": true
      },
      "tests": {
        "passed": 8,
        "total": 8
      }
    }
  },
  "B08": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": false,
      "checks": [
        {
          "name": "object add/replace/remove and pointer escaping",
          "passed": false,
          "detail": "ValueError: JSON Pointer traverses a scalar value"
        },
        {
          "name": "array insertion/removal, index validation, root operations",
          "passed": false,
          "detail": "ValueError: JSON Pointer traverses a scalar value"
        },
        {
          "name": "move/copy semantics and invalid moves",
          "passed": true,
          "detail": ""
        },
        {
          "name": "test strict JSON equality and atomic failure",
          "passed": true,
          "detail": ""
        },
        {
          "name": "input immutability and deep copy isolation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "operation/patch structural validation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "JSON Pointer edge cases (empty tokens, escapes, unicode)",
          "passed": false,
          "detail": "AssertionError: pointer edge cases mismatch: 1"
        },
        {
          "name": "copy deep isolation across sequential operations",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 260,
        "bytes": 7875
      },
      "timing": {
        "wallMs": 122159,
        "firstContentMs": 116240
      },
      "usage": {
        "outputTokens": 18515,
        "reasoningTokens": 16692
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "tests": {
        "passed": 5,
        "total": 8
      }
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "object add/replace/remove and pointer escaping",
          "passed": true,
          "detail": ""
        },
        {
          "name": "array insertion/removal, index validation, root operations",
          "passed": true,
          "detail": ""
        },
        {
          "name": "move/copy semantics and invalid moves",
          "passed": true,
          "detail": ""
        },
        {
          "name": "test strict JSON equality and atomic failure",
          "passed": true,
          "detail": ""
        },
        {
          "name": "input immutability and deep copy isolation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "operation/patch structural validation",
          "passed": true,
          "detail": ""
        },
        {
          "name": "JSON Pointer edge cases (empty tokens, escapes, unicode)",
          "passed": true,
          "detail": ""
        },
        {
          "name": "copy deep isolation across sequential operations",
          "passed": true,
          "detail": ""
        }
      ],
      "artifact": {
        "lines": 304,
        "bytes": 9001
      },
      "timing": {
        "wallMs": 109303,
        "firstContentMs": 99532
      },
      "usage": {
        "outputTokens": 15634,
        "reasoningTokens": 13605
      },
      "cost": {
        "amount": 0.00946901246,
        "currency": "USD",
        "priced": true
      },
      "tests": {
        "passed": 8,
        "total": 8
      }
    }
  },
  "F01": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=248 · interactive=14"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 956,
        "bytes": 47820
      },
      "timing": {
        "wallMs": 152891,
        "firstContentMs": 102053
      },
      "usage": {
        "outputTokens": 33507,
        "reasoningTokens": 17261
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "screenshots": {
        "initial": "images/code-bench/hy4.1-flash/F01/desktop-initial.jpg",
        "active": "images/code-bench/hy4.1-flash/F01/desktop-active.jpg",
        "mobile": "images/code-bench/hy4.1-flash/F01/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/hy4.1-flash/F01-command-palette.html"
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=228 · interactive=20"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 1295,
        "bytes": 48773
      },
      "timing": {
        "wallMs": 264073,
        "firstContentMs": 186966
      },
      "usage": {
        "outputTokens": 46805,
        "reasoningTokens": 30443
      },
      "cost": {
        "amount": 0.027942816670000002,
        "currency": "USD",
        "priced": true
      },
      "screenshots": {
        "initial": "images/code-bench/deepseek-v4.1-flash/F01/desktop-initial.jpg",
        "active": "images/code-bench/deepseek-v4.1-flash/F01/desktop-active.jpg",
        "mobile": "images/code-bench/deepseek-v4.1-flash/F01/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/deepseek-v4.1-flash/F01-command-palette.html"
    }
  },
  "F02": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=174 · interactive=7"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 677,
        "bytes": 20565
      },
      "timing": {
        "wallMs": 66219,
        "firstContentMs": 48341
      },
      "usage": {
        "outputTokens": 16930,
        "reasoningTokens": 10880
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "screenshots": {
        "initial": "images/code-bench/hy4.1-flash/F02/desktop-initial.jpg",
        "active": "images/code-bench/hy4.1-flash/F02/desktop-active.jpg",
        "mobile": "images/code-bench/hy4.1-flash/F02/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/hy4.1-flash/F02-kinetic-type.html"
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=138 · interactive=11"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 879,
        "bytes": 27458
      },
      "timing": {
        "wallMs": 120188,
        "firstContentMs": 101522
      },
      "usage": {
        "outputTokens": 37473,
        "reasoningTokens": 28544
      },
      "cost": {
        "amount": 0.02237671923,
        "currency": "USD",
        "priced": true
      },
      "screenshots": {
        "initial": "images/code-bench/deepseek-v4.1-flash/F02/desktop-initial.jpg",
        "active": "images/code-bench/deepseek-v4.1-flash/F02/desktop-active.jpg",
        "mobile": "images/code-bench/deepseek-v4.1-flash/F02/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/deepseek-v4.1-flash/F02-kinetic-type.html"
    }
  },
  "F03": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=206 · interactive=13"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 953,
        "bytes": 28435
      },
      "timing": {
        "wallMs": 91121,
        "firstContentMs": 61030
      },
      "usage": {
        "outputTokens": 19513,
        "reasoningTokens": 10143
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "screenshots": {
        "initial": "images/code-bench/hy4.1-flash/F03/desktop-initial.jpg",
        "active": "images/code-bench/hy4.1-flash/F03/desktop-active.jpg",
        "mobile": "images/code-bench/hy4.1-flash/F03/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/hy4.1-flash/F03-pathfinding-lab.html"
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=159 · interactive=9"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 1019,
        "bytes": 31330
      },
      "timing": {
        "wallMs": 122583,
        "firstContentMs": 100284
      },
      "usage": {
        "outputTokens": 39193,
        "reasoningTokens": 28505
      },
      "cost": {
        "amount": 0.02340645179,
        "currency": "USD",
        "priced": true
      },
      "screenshots": {
        "initial": "images/code-bench/deepseek-v4.1-flash/F03/desktop-initial.jpg",
        "active": "images/code-bench/deepseek-v4.1-flash/F03/desktop-active.jpg",
        "mobile": "images/code-bench/deepseek-v4.1-flash/F03/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/deepseek-v4.1-flash/F03-pathfinding-lab.html"
    }
  },
  "F04": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=1805 · interactive=37"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 1003,
        "bytes": 53279
      },
      "timing": {
        "wallMs": 137617,
        "firstContentMs": 71914
      },
      "usage": {
        "outputTokens": 28871,
        "reasoningTokens": 12272
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "screenshots": {
        "initial": "images/code-bench/hy4.1-flash/F04/desktop-initial.jpg",
        "active": "images/code-bench/hy4.1-flash/F04/desktop-active.jpg",
        "mobile": "images/code-bench/hy4.1-flash/F04/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/hy4.1-flash/F04-coffee-studio.html"
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=1993 · interactive=56"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 2025,
        "bytes": 75655
      },
      "timing": {
        "wallMs": 155366,
        "firstContentMs": 103998
      },
      "usage": {
        "outputTokens": 56425,
        "reasoningTokens": 31966
      },
      "cost": {
        "amount": 0.03368262191,
        "currency": "USD",
        "priced": true
      },
      "screenshots": {
        "initial": "images/code-bench/deepseek-v4.1-flash/F04/desktop-initial.jpg",
        "active": "images/code-bench/deepseek-v4.1-flash/F04/desktop-active.jpg",
        "mobile": "images/code-bench/deepseek-v4.1-flash/F04/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/deepseek-v4.1-flash/F04-coffee-studio.html"
    }
  },
  "F05": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=1739 · interactive=47"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 766,
        "bytes": 35770
      },
      "timing": {
        "wallMs": 77512,
        "firstContentMs": 37841
      },
      "usage": {
        "outputTokens": 20059,
        "reasoningTokens": 8670
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "screenshots": {
        "initial": "images/code-bench/hy4.1-flash/F05/desktop-initial.jpg",
        "active": "images/code-bench/hy4.1-flash/F05/desktop-active.jpg",
        "mobile": "images/code-bench/hy4.1-flash/F05/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/hy4.1-flash/F05-financial-shelf.html"
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=2536 · interactive=50"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 1088,
        "bytes": 53245
      },
      "timing": {
        "wallMs": 123082,
        "firstContentMs": 80597
      },
      "usage": {
        "outputTokens": 39148,
        "reasoningTokens": 22553
      },
      "cost": {
        "amount": 0.023427011480000003,
        "currency": "USD",
        "priced": true
      },
      "retried": true,
      "screenshots": {
        "initial": "images/code-bench/deepseek-v4.1-flash/F05/desktop-initial.jpg",
        "active": "images/code-bench/deepseek-v4.1-flash/F05/desktop-active.jpg",
        "mobile": "images/code-bench/deepseek-v4.1-flash/F05/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/deepseek-v4.1-flash/F05-financial-shelf.html"
    }
  },
  "F06": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=140 · interactive=9"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 847,
        "bytes": 26113
      },
      "timing": {
        "wallMs": 73727,
        "firstContentMs": 47163
      },
      "usage": {
        "outputTokens": 17406,
        "reasoningTokens": 8605
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "screenshots": {
        "initial": "images/code-bench/hy4.1-flash/F06/desktop-initial.jpg",
        "active": "images/code-bench/hy4.1-flash/F06/desktop-active.jpg",
        "mobile": "images/code-bench/hy4.1-flash/F06/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/hy4.1-flash/F06-wish-post.html"
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=242 · interactive=15"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 1898,
        "bytes": 50002
      },
      "timing": {
        "wallMs": 237573,
        "firstContentMs": 197553
      },
      "usage": {
        "outputTokens": 70950,
        "reasoningTokens": 54023
      },
      "cost": {
        "amount": 0.04236905352,
        "currency": "USD",
        "priced": true
      },
      "retried": true,
      "screenshots": {
        "initial": "images/code-bench/deepseek-v4.1-flash/F06/desktop-initial.jpg",
        "active": "images/code-bench/deepseek-v4.1-flash/F06/desktop-active.jpg",
        "mobile": "images/code-bench/deepseek-v4.1-flash/F06/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/deepseek-v4.1-flash/F06-wish-post.html"
    }
  },
  "F07": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=1061 · interactive=34"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 747,
        "bytes": 34125
      },
      "timing": {
        "wallMs": 91722,
        "firstContentMs": 60033
      },
      "usage": {
        "outputTokens": 26884,
        "reasoningTokens": 15523
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "screenshots": {
        "initial": "images/code-bench/hy4.1-flash/F07/desktop-initial.jpg",
        "active": "images/code-bench/hy4.1-flash/F07/desktop-active.jpg",
        "mobile": "images/code-bench/hy4.1-flash/F07/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/hy4.1-flash/F07-analytics-dashboard.html"
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=1429 · interactive=37"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 1133,
        "bytes": 47538
      },
      "timing": {
        "wallMs": 134884,
        "firstContentMs": 93968
      },
      "usage": {
        "outputTokens": 43404,
        "reasoningTokens": 27020
      },
      "cost": {
        "amount": 0.025970802420000005,
        "currency": "USD",
        "priced": true
      },
      "retried": true,
      "screenshots": {
        "initial": "images/code-bench/deepseek-v4.1-flash/F07/desktop-initial.jpg",
        "active": "images/code-bench/deepseek-v4.1-flash/F07/desktop-active.jpg",
        "mobile": "images/code-bench/deepseek-v4.1-flash/F07/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/deepseek-v4.1-flash/F07-analytics-dashboard.html"
    }
  },
  "F08": {
    "hy4.1-flash": {
      "modelId": "hy4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=439 · interactive=36"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 892,
        "bytes": 36284
      },
      "timing": {
        "wallMs": 67231,
        "firstContentMs": 34708
      },
      "usage": {
        "outputTokens": 18499,
        "reasoningTokens": 7472
      },
      "cost": {
        "amount": 0,
        "currency": "USD",
        "priced": false
      },
      "screenshots": {
        "initial": "images/code-bench/hy4.1-flash/F08/desktop-initial.jpg",
        "active": "images/code-bench/hy4.1-flash/F08/desktop-active.jpg",
        "mobile": "images/code-bench/hy4.1-flash/F08/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/hy4.1-flash/F08-camping-checkout.html"
    },
    "deepseek-v4.1-flash": {
      "modelId": "deepseek-v4.1-flash",
      "status": "ok",
      "passed": true,
      "checks": [
        {
          "name": "renders",
          "passed": true,
          "detail": "text=501 · interactive=39"
        },
        {
          "name": "desktop.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "desktop.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @1280×800"
        },
        {
          "name": "mobile.consoleClean",
          "passed": true,
          "detail": "0 console/page errors"
        },
        {
          "name": "mobile.noHorizontalOverflow",
          "passed": true,
          "detail": "overflow=0px @375×812"
        }
      ],
      "artifact": {
        "lines": 1330,
        "bytes": 50442
      },
      "timing": {
        "wallMs": 113832,
        "firstContentMs": 80532
      },
      "usage": {
        "outputTokens": 41890,
        "reasoningTokens": 25656
      },
      "cost": {
        "amount": 0.025089302900000002,
        "currency": "USD",
        "priced": true
      },
      "screenshots": {
        "initial": "images/code-bench/deepseek-v4.1-flash/F08/desktop-initial.jpg",
        "active": "images/code-bench/deepseek-v4.1-flash/F08/desktop-active.jpg",
        "mobile": "images/code-bench/deepseek-v4.1-flash/F08/mobile-initial.jpg"
      },
      "demo": "demos/code-bench/deepseek-v4.1-flash/F08-camping-checkout.html"
    }
  }
};

export const CODE_BENCH_NOTES: Record<string, CodeBenchNote> = {
  "F01": {
    "observation": "两模型均 5/5 通过全部前端自动校验。Hy4.1 偏工作台仪表盘风格，DeepSeek 偏品牌落地页风格，命令面板交互与双端响应式都完整；Hy4.1 用时 153s / 33.5k tokens，DeepSeek 用时 264s / 46.8k tokens。",
    "verdict": "均通过 · Hy4.1 更快更省"
  },
  "F02": {
    "observation": "两模型均 5/5 通过，Canvas 动效与响应式渲染正常。Hy4.1 用时 66s / 16.9k tokens，DeepSeek 用时 120s / 37.5k tokens。",
    "verdict": "均通过 · Hy4.1 快约 1.8×"
  },
  "F03": {
    "observation": "两模型均 5/5 通过，A* 寻路可视化交互完整。Hy4.1 用时 91s / 19.5k tokens，DeepSeek 用时 123s / 39.2k tokens。",
    "verdict": "均通过 · Hy4.1 更快更省"
  },
  "F04": {
    "observation": "两模型均 5/5 通过。Hy4.1 走米白极简 + 包装插画风，DeepSeek 走暖色山景插画 + 产品卡，观感各有风格；Hy4.1 用时 138s / 28.9k tokens，DeepSeek 用时 155s / 56.4k tokens。",
    "verdict": "均通过 · 观感各有风格"
  },
  "F05": {
    "observation": "两模型最终均 5/5 通过。DeepSeek 首次运行在 64000 max_tokens 处被截断（finish_reason=length），放宽到 160000 重跑后通过（123s / 39.1k tokens）；Hy4.1 一次通过（78s / 20.1k tokens）。",
    "verdict": "均通过 · DeepSeek 需更大输出预算"
  },
  "F06": {
    "observation": "两模型最终均 5/5 通过。DeepSeek 首次运行 420s 超时，放宽输出预算重跑后通过（238s / 71.0k tokens）；Hy4.1 一次通过（74s / 17.4k tokens）。",
    "verdict": "均通过 · DeepSeek 耗时与输出显著更高"
  },
  "F07": {
    "observation": "两模型最终均 5/5 通过。DeepSeek 首次运行在 64000 max_tokens 处截断导致 JS 语法错误（3/5），160000 重跑后通过（135s / 43.4k tokens）；Hy4.1 一次通过（92s / 26.9k tokens）。",
    "verdict": "均通过 · DeepSeek 需更大输出预算"
  },
  "F08": {
    "observation": "两模型均 5/5 通过，多步骤结账与表单校验完整。Hy4.1 用时 67s / 18.5k tokens，DeepSeek 用时 114s / 41.9k tokens。",
    "verdict": "均通过 · Hy4.1 更快更省"
  },
  "B01": {
    "observation": "两模型均 9/9 通过。DeepSeek 用时 29s / 9.6k tokens，Hy4.1 用时 125s / 23.6k tokens。",
    "verdict": "均通过 · DeepSeek 快约 4×"
  },
  "B02": {
    "observation": "两模型均 8/8 通过。DeepSeek 用时 19s / 5.1k tokens，Hy4.1 用时 87s / 15.2k tokens。",
    "verdict": "均通过 · DeepSeek 更快更精炼"
  },
  "B03": {
    "observation": "两模型均 5/5 通过。DeepSeek 用时 40s / 5.7k tokens，Hy4.1 用时 97s / 17.1k tokens。",
    "verdict": "均通过 · DeepSeek 更快"
  },
  "B04": {
    "observation": "两模型均 8/8 通过（含 2 组随机性质测试）。DeepSeek 用时 16s / 4.1k tokens，Hy4.1 用时 59s / 10.5k tokens。",
    "verdict": "均通过 · DeepSeek 更快"
  },
  "B05": {
    "observation": "两模型均 8/8 通过（真实 TCP 客户端测试）。DeepSeek 用时 71s / 12.0k tokens，Hy4.1 用时 158s / 26.4k tokens。",
    "verdict": "均通过 · DeepSeek 更快"
  },
  "B06": {
    "observation": "Hy4.1 8/8 通过（152s / 27.9k tokens）。DeepSeek 6/8：`hash_password` 返回的编码多了一个前导 `$`（被 `split('$')` 切成 5 段，测试要求 4 段），导致 PBKDF2 格式断言与随机盐 verify 失败。",
    "verdict": "Hy4.1 胜出（8/8 vs 6/8）"
  },
  "B07": {
    "observation": "两模型均 8/8 通过。DeepSeek 用时 35s / 5.7k tokens，Hy4.1 用时 222s / 26.3k tokens。",
    "verdict": "均通过 · DeepSeek 快约 6×"
  },
  "B08": {
    "observation": "DeepSeek 8/8 通过（109s / 15.6k tokens）。Hy4.1 5/8：JSON Pointer 遍历到标量时抛出 `ValueError: JSON Pointer traverses a scalar value`，对象/数组边界与指针转义等 3 组测试失败。",
    "verdict": "DeepSeek 胜出（8/8 vs 5/8）"
  }
};
