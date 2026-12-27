# Draft submission answers

Synthetic data only. Each answer is one paragraph and stays under 150 words. These lines avoid a comma before and.

## Problem

A Dubai health-insurance case is split across a clinic, an insurer, a patient and a regulator. The clinic holds the order and the missing papers. The insurer holds the reply and the clock. The patient waits without a single view of the file. The regulator sees delay only after the fact. When a timestamp is missing or a rule is still unchecked, people still need a clear statement of what cannot be judged. Clearloop is a prototype for that one-case problem. It uses fictional parties only.

## Solution

Clearloop follows one fictional MRI case from the 09:00 order to the 16:00 overdue window. It checks the file against a requirements list, names who holds each missing item and drafts the next message. After the insurer asks for a clinical summary, it keeps the response clock in view. At 16:00 it drafts a status ask and waits. A person approves every send. The regulator table shows the same clocks across 25 synthetic cases.

## How the AI is used

The clocks, the findings and the next owner come from plain code. A language model is optional and stays off unless a key, an endpoint and a model name are all set. When it is on, the model may read an insurer message, plan among the allowed actions and write a draft or a short explanation. Every model output is checked. If a check fails, the mock reader, the rules planner or the template is used. The model never sets a deadline, a finding or a send. A person still approves every outgoing message.

## Why an agent and not a chatbot

A chatbot can explain a delay after someone pastes the file. Clearloop keeps the case state, runs the clocks after every event and chooses the next owner from that state. It drafts the message for the party who must act and then waits. It writes each step to the audit log. A chatbot reply is not a clock check and it is not an approval gate. The agent acts on the case and still asks a person before anything is sent.

## Safety and privacy

Every patient, clinic and insurer on screen is fictional and marked SIMULATED DATA. There is no login and no real health record. Nothing is sent without a person and an audit row. An unverified overdue clock is shown as overdue unverified. A missing timestamp stays cannot verify. The prototype does not decide coverage or medical necessity. A live system would need UAE-hosted infrastructure and a legal review of UAE health-data law. Real health data must never go to an overseas model.

## What is real versus simulated

The clocks, the approval gate, the audit log and the screen are real code in this prototype. The patients, clinics, insurers and case events are simulated. The insurer replies come from a script or from a typed demo message. The requirements lists are sample tables. The Dubai rule values are notes and every rule is still unverified. The evaluation uses a hand-written key and synthetic messages. No eClaimLink connection and no real insurer system is present.

## What is next

The next step is to read the Dubai claims directive and mark a rule verified only after that check. The sample insurer lists should be replaced with published requirements. The held-out reader score is 23 out of 30, so the reader still needs work on unseen wording. A public demo can be hosted with the language model left off. Real users have not tested the screen yet. Those checks would close the main gaps before any live case is considered.
