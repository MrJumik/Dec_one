# Feature Module Isolation

## Module boundaries
- Treat every direct subdirectory of src/features as an independent module.
- Work only inside the module relevant to the user's task.
- Never scan sibling modules without a concrete technical reason.
- Do not read the entire features directory.
- Do not map the architecture of unrelated modules.

## Dependency rules
- Follow imports only when required to understand the requested change.
- For cross-module imports, inspect only the required exported interface,
  type, or function.
- Do not recursively explore dependencies.
- Do not read consumers of a function unless their behavior must change.

## Investigation limits
- Start with the exact target file.
- For a small task, initially inspect no more than 1-5 relevant files.
- Prefer targeted search over broad glob operations.
- Do not run full-module tests for isolated changes.
- Expand scope only when evidence proves it necessary.
- Explain before expanding beyond the requested module.

## Completion
- Report files read, files changed, and commands executed.
- Explicitly report whether any unrelated module was inspected.
