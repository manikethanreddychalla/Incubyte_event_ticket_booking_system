# Raw AI session exports

Incubyte requires the original, unedited complete transcript of **every AI session used on this assessment**. Each file below is kept exactly as its tool saves or exports it. Nothing is summarised, rewritten, converted or omitted. Redaction is limited to credentials, private information and local paths.

## Layout

```
prompts/
├── README.md        this inventory
├── hark/            Hark build conversation journal (.jsonl)
├── hark-planning/   Hark planning and review conversation journal (.jsonl)
├── chatgpt/         ChatGPT share link (share-links.md)
└── codex/           Codex session logs (.jsonl)
```

## Session inventory

| File | Tool | Date (UTC day) | Status |
| --- | --- | --- | --- |
| `hark/2026-12-10.jsonl` | Hark | 2026-12-10 | Raw, byte-for-byte copy |
| `hark/2026-12-11.jsonl` | Hark | 2026-12-11 | Raw, byte-for-byte copy |
| `hark/2026-12-12.jsonl` | Hark | 2026-12-12 | Raw, byte-for-byte copy; refreshed before submission |
| `hark-planning/2026-12-10.jsonl` | Hark (planning/review chat) | 2026-12-10 | Raw, byte-for-byte copy |
| `hark-planning/2026-12-11.jsonl` | Hark (planning/review chat) | 2026-12-11 | Raw, byte-for-byte copy |
| `hark-planning/2026-12-12.jsonl` | Hark (planning/review chat) | 2026-12-12 | Raw, byte-for-byte copy; refreshed before submission |
| `chatgpt/share-links.md` | ChatGPT | — | Sign in to your ChatGPT account before opening the [shared conversation](chatgpt/share-links.md). |
| [Shared conversation](https://chatgpt.com/s/cx_6b1e620b41f08191a38311ab53e64d8c) | Codex | — | Sign in to ChatGPT to view the shared chat. |
| `codex/*.jsonl` | Codex | — | Original Codex exports still needed |

## Hark sessions

Two Hark conversations were used: `hark/` is the build chat (code, tests, commits) and `hark-planning/` is the planning chat (assessment breakdown, prompt playbook, and review of each build report).

## Hark format

Hark saves a conversation as JSON Lines, one file per UTC day. Each line is one turn with `id`, `role` (`user` or `assistant`), `time`, `text`, and `reply_to` on replies. The files keep Hark's own names; they are not renamed to sessions because a session can span two UTC days.
