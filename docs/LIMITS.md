# Limits

Synthetic data only. This list is the honest state of the prototype.

## Rules are not verified against the directive

Every rule in the rules table has verified set to false. An overdue clock is shown as overdue unverified. The agent does not call it a confirmed breach.

What would close this: a person reads Dubai Health Insurance Claims Management Policy Directive PD-05-2025, checks each clock and only then sets verified.

## Synthetic data only

Patients, clinics, insurers and case events are fictional. The screen marks SIMULATED DATA.

What would close this: a later system with consent, UAE hosting and a legal review. The youth prototype should stay synthetic.

## No real integration with insurer systems

There is no eClaimLink connection and no live insurer inbox. Replies come from a script or from a typed demo message.

What would close this: a reviewed integration plan, credentials kept out of the repo and a human approval step on every send.

## Reader accuracy and caveats

The mock reader scores 40/40 on the training messages. That training score can be inflated because the reader was improved against those known lines. The held-out score is 23/30. Misses include unseen document names, the word refuse and mixed lines such as "Approved, but the file is still incomplete." The language model reader was not scored because no key, endpoint and model were set. Both sets are small and hand-written. Model numbers for the reader, planner, drafter and explanations appear only after `npm run eval:model` is run with a key. No tuning on the held-out file is allowed.

What would close this: a larger held-out set written by someone else, a scored language-model run with keys kept in the environment and no further tuning on the current held-out file.

## No real users tested yet

The screen was checked in a desktop browser at several widths. A real phone and a clinic user were not used.

What would close this: a short session with a clinic reviewer and a phone check of the 390 layout.

## Other open demo limits

The case screen is still about 2.7 screens tall at 1440 by 900. Morning documents still land at 09:00. The live demo is at https://clearloop-brown.vercel.app. It runs in mock mode, uses synthetic data and keeps each visitor's state in the browser. The first load of the 3D scene can take a moment.

What would close this: another layout pass and scripted morning reply times that still keep the 16:00 demo path.
