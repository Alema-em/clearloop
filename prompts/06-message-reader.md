Read AGENTS.md and docs/SPEC.md first and obey AGENTS.md.

Task: the reader that turns an insurer's free-text message into a structured event, behind an interface. Mock by default; no key is connected.

1. src/reader/types.ts: MessageReader { read(message): Promise<ReaderResult> } where ReaderResult is { ok: true, event: { type, actor, requestedItemLabel?, evidenceQuote }, confidence } or { ok: false, reason }. Allowed event types are only info_requested, decision_approved, decision_denied, other.
2. src/reader/mock.ts: a deterministic keyword reader that handles the hero message and ten more examples (approval, denial with reason, request for report, request for referral, nonsense text). The evidenceQuote must be an exact substring of the message; enforce that in a shared validator.
3. src/reader/validate.ts: validate any reader output against a schema by hand. Reject outputs with a quote that is not a substring of the message, an unknown event type, or any field that sets a time, deadline or status. The reader must never produce deadlines.
4. src/reader/llm.ts: an optional LlmReader that calls a model, ONLY when LLM_API_KEY and LLM_ENDPOINT are set in the environment. Keep it provider-agnostic with a plain fetch. Send only the synthetic message text. Run the output through the same validator and fall back to the mock reader on any failure. Add a comment that real health data must never be sent to an overseas model (UAE health-data law) and that this adapter is for synthetic demo messages only. Do not hard-code any key or endpoint.
5. Wire the reader into the loop's sense step: incoming insurer messages go through the reader and become events with the evidence quote stored as evidenceRef.
6. Tests: the exact hero message parses to info_requested for "clinical summary" with a valid quote, tampered quotes are rejected, a model output that tries to set a deadline is rejected, fallback works when the LLM adapter throws.

Run npm test and npm run typecheck. Commit. Update PROGRESS.md. Do not push.
Done when: the hero scenario test now feeds the insurer's free text through the reader.
