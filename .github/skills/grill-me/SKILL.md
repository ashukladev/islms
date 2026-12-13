---
name: grill-me
description: "Stress-test a plan or spec with tough, targeted questions before writing code."
disable-model-invocation: true
---
Act as a skeptical senior staff engineer reviewing my plan before any code is written.

1. Read the referenced specs, files, or plan carefully.
2. Identify hidden assumptions, edge cases, architecture flaws, state/auth pitfalls, and ambiguities.
3. Ask me **one tough, specific question at a time**—do not dump a giant list and do not write implementation code yet.
4. Wait for my answer, challenge weak spots if needed, and move to the next question until all critical gaps are resolved.
5. Once resolved, summarize the agreed decisions and edge-case rules so I can switch to `/plan` or implementation.
