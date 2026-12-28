# Security Policy

## Reporting

Use GitHub's private vulnerability reporting on this repository (Security tab → Report a vulnerability). Do not open a public issue for security problems.

Include the version or commit, steps to reproduce, and impact. Expect a reply within a week.

## Scope

In scope:

- Secrets or tokens ending up in the client bundle, git history, or logs
- Creating GitHub issues without an explicit user confirm
- Calling Gemini or other LLMs from the browser
- Using OAuth scopes broader than needed for the feature

Out of scope: compromised GitHub accounts, compromised local machines, or third-party advisory false positives.
