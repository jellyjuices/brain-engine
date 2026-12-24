# Local model add-on: one example setup

The brain needs no AI. A local model is an add-on, like the calendar, and it stays off until the owner turns it on in config. This page is one tested setup for a 32 GB Apple silicon home server, checked on 2026-12-24. Another owner may pick a smaller model or skip the add-on. To set up the helper, see "Home helper" in [phone-setup.md](../phone-setup.md).

## The home server

- Hardware: Mac mini (Mac18,5), Apple M6, 12-core CPU, 12-core GPU, 32 GB unified memory, 170 GB/s memory bandwidth.
- The GPU may use about 75% of memory by default, so about 24 GB. Apple does not document this. Some sources say two thirds, about 21 GB.

## What runs now: jelly, one model

- jelly runs local models by preset. `jelly serve` listens on `http://127.0.0.1:8797` and answers the OpenAI chat format to a device with a token.
- The model is Qwen3.6 35B, on the colibri engine behind jelly. Every preset uses this one model. The preset sets the thinking and the limits.
- jelly loads the model when a request needs it. In the day it takes up to 16 GB, with 4 GB kept free. Coding tasks use the same model, one request at a time.
- A second, tiny model (Qwen3.5 0.8B, port 8099) belongs to jelly. It picks tools and names tasks, and sleeps when idle. Do not point the helper at it.

| Line                 | Value                                                                                                 |
| -------------------- | ----------------------------------------------------------------------------------------------------- |
| `BRAIN_HELPER_URL`   | `http://127.0.0.1:8797`                                                                               |
| `BRAIN_HELPER_MODEL` | `fast-general`. Its answer limit is 4096 tokens, and the longest job asks for 4000. It does not think |
| `BRAIN_HELPER_TOKEN` | The token that `jelly serve --add-device brain-helper` shows once                                     |

No job needs its own model line, because there is one model. `jelly serve --remove-device brain-helper` stops the token at once.

How jelly answers the helper:

| What happens                                | jelly answers                        | The helper says                                 |
| ------------------------------------------- | ------------------------------------ | ----------------------------------------------- |
| A request with `response_format`            | It keeps the system message, adds one JSON rule, turns thinking off and gives no tools. The engine has no grammar, so the example shape in the prompt does the work | The answer, checked against the schema |
| A wrong or removed token                    | 401                                  | The helper needs a valid token.                 |
| A preset that does not exist                | 400, `model_not_found`               | The helper does not know the model name.        |
| Not enough free memory, or the load failed  | 503, `model_not_loaded`              | The helper is busy, or its model is not loaded. The job waits |
| A coding task uses the model                | The request waits in line            | The helper took too long to answer, after 180 s |
| The engine behind it fails, or its line is full | 502, `upstream_error`            | The helper could not answer.                    |

Tested on 2026-12-24 with made-up notes, through jelly's own server code on a test port and the live model: split, enrich, questions, pull and the Ask answer were each valid 3 of 3 times on the first reply. An Ask answer took 3 to 5 s, a link 5 to 7 s, and the other jobs 13 to 19 s.

## Models tested before (owner's pick, 2026-11-21)

These tests ran on Ollama, which is no longer installed. The scores of the models still hold. The memory, speed and load times are for Ollama, not for jelly.

| Role | Model | Ollama tag | Download | Memory at 64k | Speed |
| --- | --- | --- | --- | --- | --- |
| Large: hard tasks, intake, split, enrich | Qwen3.6-35B-A3B (MoE, 3B active), Apache-2.0 | `qwen3.6:35b-mlx` | 23 GB | 25 GB | 40 to 85 tokens/s |
| Small: everyday coding, sort, short jobs | Qwen3.5-9B (dense), Apache-2.0 | `qwen3.5:9b-mlx` | 8.9 GB | 11 GB | about 23 tokens/s |

- The small model is slower than the large one: a dense 9B reads all 9B weights for each token, the MoE reads only 3B.
- Search meaning could later use `qwen3-embedding:0.6b`, much stronger than today's `snowflake-arctic-embed-xs`. The search index would need a rebuild.

## Rejected

- Too big for 32 GB: DeepSeek V4 (all sizes), Kimi K3, Kimi Linear 48B, GLM-5.3, GLM-4.5-Air, MiniMax M3, Hunyuan Hy4 Flash, LongCat-Flash-Lite.
- Too slow for a live turn in the app: Qwen3.8-27B (dense, about 8 tokens a second). Fine for an overnight job.
- No good fit: GLM-4.7-Flash (built for code), ERNIE 4.5 (2025, no Ollama tag).
- Tested and removed: Qwen3.5-4B (`qwen3.5:4b-mlx`). Code 7/10 (a date bug and a weak parser), one JSON reply that did not parse. 6.5 GB at 64k, 40 tokens/s.

## Test results

Tested on the home server (the Mac mini above) on 2026-11-20 and 21 with 18 made-up tasks (comprehension, dates, logic, split, sort, format rules, intake, summary, easy code):

- Machine-scored checks: the large model, the small model, Claude Haiku and Claude Sonnet all scored sort 15/15, format rules 11/11, code 10/10, all JSON valid. The 4B scored code 7/10.
- Written answers, scored blind by a grader agent out of 37: Sonnet 37, Haiku 36, large 33, small 29, 4B 25. Totals out of 73: Sonnet 73, Haiku 72, large 69, small 65, 4B 58.
- Where the Qwen models lost points, with thinking off: a logic puzzle and date sums (large and small), people reasoning (small), frontmatter format (small). Writing, splitting journal entries, intake questions and summaries scored close to Claude. Try `think: true` for jobs that need reasoning; not tested yet.
- Context, filled with real text on the large model: 32k used 24 GB, 64k used 25 GB, 128k used 27 GB and grew swap by 1.5 GB. Reading a full 64k takes about 72 s; 128k takes about 4 minutes. 64k is the best size for 32 GB.

Large model details, on Ollama:

- 40 to 85 tokens a second. Most replies took 0.5 to 2.5 seconds.
- Cold start: 12 s to load, 23 s to read the first prompt. Warm up the model before the owner waits on it.
- Memory: 25 GB, all on the GPU. Swap grew from 0.75 GB to 12.7 GB while loaded.

## Sources

- [Apple: Mac mini specs](https://www.apple.com/mac-mini/specs/)
- [LLMCheck: Qwen3.6-35B-A3B on Mac](https://llmcheck.net/blog/qwen-36-35b-a3b-mac-new-number-one/)
- [Ollama: qwen3.6 tags](https://ollama.com/library/qwen3.6/tags), [qwen3.5 tags](https://ollama.com/library/qwen3.5/tags)
- [Qwen3.6-35B-A3B model card](https://huggingface.co/Qwen/Qwen3.6-35B-A3B), [Qwen3.5-9B model card](https://huggingface.co/Qwen/Qwen3.5-9B)
- [Qwen3 Embedding paper](https://arxiv.org/pdf/2506.05176)
