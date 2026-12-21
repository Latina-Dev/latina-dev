# Latina Dev agent and review guide

Latina Dev is a Next.js member directory. Members live as Markdown files in `data/members`, their
photos in `public/img/members`, and shared components in `components/`.

AI reviewers (CodeRabbit, Codex, Sourcery and the Gemini review workflow) all read this file.

## Reviewing pull requests

### Focus on

- Bugs and broken behavior, including member data that won't parse or render
- Accessibility and responsive layout for UI changes
- Security issues, such as unsafe HTML or exposed secrets
- Whether the PR description explains what changed and how to verify it

### Skip

- Pure style nits. Prettier and ESLint run in CI.
- Points another reviewer already raised on the same pull request.
- Pull requests from the `automation/questions` branch. The hourly community questions sync only
  copies member posts from Slack.

Keep each comment short. Put specific feedback on the line it's about, and give one summary for the
whole pull request.
