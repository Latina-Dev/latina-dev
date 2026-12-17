# Latina Dev review guide

Latina Dev is a Next.js member directory. Members live as Markdown files in `data/members`, their
photos in `public/img/members`, and shared components in `components/`.

## Focus on

- Bugs and broken behavior, including member data that won't parse or render
- Accessibility and responsive layout for UI changes
- Security issues, such as unsafe HTML or exposed secrets
- Whether the PR description explains what changed and how to verify it

## Skip

- Pure style nits. CodeRabbit also reviews this repo, and Prettier and ESLint run in CI.
- Pull requests from the `automation/questions` branch. The hourly community questions sync only
  copies member posts from Slack.

Keep each comment short. Put specific feedback on the line it's about, and give one summary for the
whole pull request.
