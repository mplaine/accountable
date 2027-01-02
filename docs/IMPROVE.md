# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Git does not hold the person's corrections, so read their messages in each session on this branch. If you cannot read a session, ask the person. Add the review's findings to "Review findings" in docs/STATUS.md.
2. Compare these mistakes with the earlier ones in "Review findings" and in the git log. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date. Read AGENTS.md and every file directly in docs/, because one fact can be in two files.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
