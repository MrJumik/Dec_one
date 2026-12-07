# Module: candidate-fields

- This directory is an isolated feature module.
- Treat this module as the primary scope for its tasks.
- Do not inspect sibling modules.
- Do not read the entire module by default.
- Start with the exact requested file.
- Follow dependencies only when necessary.
- Inspect external module contracts only when directly imported.
- Do not perform repository-wide searches for local tasks.
- Do not launch subagents for routine changes.
- Do not modify files outside this module unless explicitly necessary.
- Report all files read and modified.
