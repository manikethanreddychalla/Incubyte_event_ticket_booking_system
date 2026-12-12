# Raw AI session exports

Incubyte requires the original, unedited complete transcript of **every AI session used on this assessment**. Each file below is kept exactly as its tool saves or exports it. Nothing is summarised, rewritten, converted or omitted. Redaction is limited to credentials, private information and local paths.

## Layout

```
prompts/
├── README.md        this inventory
├── hark/            Hark conversation journal (.jsonl)
├── chatgpt/         ChatGPT public share links (share-links.md)
└── codex/           Codex session logs (.jsonl)
```

## Session inventory

| File | Tool | Date (UTC day) | Status |
| --- | --- | --- | --- |
| `hark/2026-12-10.jsonl` | Hark | 2026-12-10 | Raw, byte-for-byte copy |
| `hark/2026-12-11.jsonl` | Hark | 2026-12-11 | Raw, byte-for-byte copy |
| `hark/2026-12-12.jsonl` | Hark | 2026-12-12 | Raw, byte-for-byte copy; refreshed before submission |
| `chatgpt/share-links.md` | ChatGPT | — | To be added by the candidate |
| `codex/*.jsonl` | Codex | — | To be added by the candidate |

## Hark format

Hark saves a conversation as JSON Lines, one file per UTC day. Each line is one turn with `id`, `role` (`user` or `assistant`), `time`, `text`, and `reply_to` on replies. The files keep Hark's own names; they are not renamed to sessions because a session can span two UTC days.
