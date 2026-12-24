# Message reader

Turns an insurer's free-text reply into a structured event with an evidence quote.
It does not set a deadline, a status, or who is late.
MockReader is the default. LlmReader calls a configured endpoint only when LLM_API_KEY, LLM_ENDPOINT, and LLM_MODEL are set, then validates the JSON. Any failure falls back to the mock.
Only synthetic text may be sent. Real health data must never go to an overseas model (UAE health-data law, Federal Law No. 2 of 2019).
