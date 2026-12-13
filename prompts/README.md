# AI conversation inventory

This directory contains six Hark journal files and a ChatGPT share link. The Codex conversation is linked below. No raw Codex export is included.

## Layout

```
prompts/
├── README.md        this inventory
├── hark/            Hark build conversation journal (.jsonl)
├── hark-planning/   Hark planning and review conversation journal (.jsonl)
└── chatgpt/         ChatGPT share link (share-links.md)
```

## Session inventory

| File | Tool | Date (UTC day) | Status |
| --- | --- | --- | --- |
| [hark/2026-12-10.jsonl](hark/2026-12-10.jsonl) | Hark | 2026-12-10 | JSON Lines journal |
| [hark/2026-12-11.jsonl](hark/2026-12-11.jsonl) | Hark | 2026-12-11 | JSON Lines journal |
| [hark/2026-12-12.jsonl](hark/2026-12-12.jsonl) | Hark | 2026-12-12 | JSON Lines journal |
| [hark-planning/2026-12-10.jsonl](hark-planning/2026-12-10.jsonl) | Hark (planning/review chat) | 2026-12-10 | JSON Lines journal |
| [hark-planning/2026-12-11.jsonl](hark-planning/2026-12-11.jsonl) | Hark (planning/review chat) | 2026-12-11 | JSON Lines journal |
| [hark-planning/2026-12-12.jsonl](hark-planning/2026-12-12.jsonl) | Hark (planning/review chat) | 2026-12-12 | JSON Lines journal |
| `chatgpt/share-links.md` | ChatGPT | — | Sign in to your ChatGPT account before opening the [shared conversation](chatgpt/share-links.md). |
| [Shared conversation](https://chatgpt.com/s/cx_6b1e620b41f08191a38311ab53e64d8c) | Codex | — | Sign in to ChatGPT to view the shared chat. |

## Hark sessions

Two Hark conversations were used: `hark/` is the build chat (code, tests, commits) and `hark-planning/` is the planning chat (assessment breakdown, prompt playbook, and review of each build report).

## Hark format

Hark saves a conversation as JSON Lines, one file per UTC day. Each line is one turn with `id`, `role` (`user` or `assistant`), `time`, `text`, and `reply_to` on replies. The files keep Hark's own names; they are not renamed to sessions because a session can span two UTC days.
