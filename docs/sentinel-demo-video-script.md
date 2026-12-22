# Sentinel demo walkthrough

**Target length:** 2:15–2:45  
**Format:** 16:9 screen recording with captions and voiceover  
**Primary story:** open a real Jira issue, inspect only verified project context, review the surfaced gaps and linked work, and leave an engineering-ready test outline.

## Before recording

- Register and deploy the Forge app to a development environment, install it in the test Jira Cloud site, approve `read:jira-work`, and confirm the signed-in user can browse the chosen issue.
- Pick a real, non-sensitive Jira issue that has a useful description, at least one component if possible, and one meaningful linked issue. Do not expose customer or confidential data.
- Start in Jira’s new issue view with the Sentinel issue panel open. Refresh once to confirm the panel reads the issue live.
- If Forge setup is unavailable, record the GitHub Pages sample only as a clearly labelled prototype walkthrough. Do not say that it is live or present fixture content as project evidence.

## Narration and capture plan

| Time | On-screen action | Narration |
| --- | --- | --- |
| 0:00–0:12 | Open on the Jira issue and its Sentinel panel. Show the issue key, title, and “Live Jira context” label. | “A Jira issue describes a change, but it rarely tells the whole review story. Sentinel starts inside Jira, on the issue a developer is already working on.” |
| 0:12–0:30 | Point to the issue details and the retrieval note. Click refresh once and wait for the live context to return. | “The panel gets the current issue from Jira through Forge, using the signed-in user’s access. That keeps the source clear: this context came from Jira, not a generated fixture.” |
| 0:30–0:52 | Show “Context to verify”, the no-score explanation, and the verified fields/gaps. | “Sentinel checks the fields that are actually present: linked blockers, components, and the issue description. It does not turn those fields into an unsupported risk score. Missing information is called out as a gap.” |
| 0:52–1:15 | Scroll to Linked work. Open a linked issue, then return to Sentinel. | “Linked work is evidence only when Jira records the relationship. Here I can inspect the linked issue directly. When there are no links, Sentinel says so instead of inventing historical tickets or dependencies.” |
| 1:15–1:40 | Show the regression outline and copy it. Paste into a neutral scratchpad only if it contains no sensitive data. | “The suggested checks are grounded in the issue description and its recorded links. They are a starting point for review, not a claim that a model examined the codebase.” |
| 1:40–2:00 | Click “Mark reviewed”; show the read-only/local-state label. | “A reviewer can mark the panel reviewed. That state stays local for now. Sentinel does not write to Jira or create tasks, so there’s no hidden side effect.” |
| 2:00–2:20 | Finish on linked issues, permissions/source label, and panel summary. | “The result is a focused change review attached to the issue: verified context, visible gaps, traceable links, and practical test prompts. This first Forge integration is intentionally read-only and transparent.” |

## Recording notes

- Use a dedicated development Jira site and non-sensitive test data.
- Keep the Jira URL and project keys visible only if the site and issue are safe to show publicly.
- Do not show unrelated tabs, account email, notifications, browser passwords, or private project information.
- Show one successful live load and one real source click; do not splice the sample website in as if it were live Jira.
- Keep captions on screen and the final video under Codegeist’s five-minute limit. Review the exported video before sharing it publicly.
