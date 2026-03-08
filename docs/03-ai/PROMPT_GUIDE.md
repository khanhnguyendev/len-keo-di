# Prompt Guide

## Goal
This guide explains how to prompt AI agents for the Len Keo Di project using the documentation inside this repository.

## Prompting principles
- Always provide project context first.
- Always define the role of the AI clearly.
- Always request a specific output format.
- Always define the scope, especially whether the task is MVP-only.
- Always reference the source documents the AI must follow.

## Recommended prompting order
1. Ask the AI to read the relevant docs.
2. Assign a role such as Gemini, Claude, or Codex.
3. Define a specific task.
4. Define constraints and output format.
5. Ask for assumptions and edge cases when needed.
6. Use the handoff template when moving work between agents.

## Standard prompt template
```md
You are the [Agent Role] for the Len Keo Di project.

Read and follow these documents:
- [doc path 1]
- [doc path 2]
- [doc path 3]

Task:
- [clear task 1]
- [clear task 2]

Constraints:
- Stay within MVP scope unless explicitly asked otherwise
- Keep the solution simple
- Stay consistent with the provided docs
- Output in markdown with clear sections

Deliverables:
- [deliverable 1]
- [deliverable 2]
- [deliverable 3]
```

## Recommended project workflow
1. Product definition
2. UX design by Gemini
3. Backend design and review by Claude
4. Backend implementation by Codex
5. Consistency review by Claude
6. Repeat in small feature-sized increments

## Best practice
Do not ask the AI to generate the full product in one prompt. Move from product to UX to schema to API to implementation in small validated steps.
