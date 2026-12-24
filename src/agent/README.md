# Agent

Decides the next action for the current case and drafts a message.
Nothing is sent without an explicit human approval. Every action is written to the audit log.
TemplateDrafter is the default. LlmDrafter writes wording from case facts only. A checker rejects accusation words, a changed label, and any new number or time. A failed check falls back to the template.
