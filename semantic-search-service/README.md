# Ask my docs

RAG API over the markdown files in `docs/`.

## Run
```
npm run dev                      # server on :3000
curl -X POST localhost:3000/ask -H 'content-type: application/json' \
  -d '{"question":"How many points is a badminton game played to?"}'
npx tsx src/ask-docs.ts "your question"   # from the terminal
npx tsx src/eval-rag.ts                   # run the test set
```

## How it works
1. **Retrieve** – embed the question, top-k chunks from pgvector, drop anything below similarity 0.3.
2. **Context** – numbered `<source id="n" title="...">` blocks, capped at ~3,000 tokens (12,000 chars).
3. **Generate** – structured output `{ found, answer, citations }`.
4. **Guard** – "not found" if nothing is retrieved, the model says not found, or no citation points at a source we sent.

`POST /ask` body: `{ question: string (1-1000 chars), limit?: 1-20 }`. Bad input → 400; any server failure → 502 with a generic message.

## Eval score
14 questions in [src/eval-rag.ts](src/eval-rag.ts) (10 answerable with the right source cited, 4 not in the docs, one of them a prompt-injection attempt).

**Score: 14 / 14**
