# Sentinel

Project Sentinel is an engineering intelligence interface for reviewing the potential impact of software changes.

## Current build

This repository currently contains a Vite + React product prototype. It includes an editorial engineering overview, a findings and risk center, sample analysis flow, evidence detail, activity view, search, severity filtering, and integration status messaging.

**All workspace findings and activity are illustrative sample data.** This build does not connect to Atlassian and cannot retrieve Jira or Confluence content or create Jira tasks. Those actions are clearly marked in the UI. Live integration requires an Atlassian Forge app, an app manifest, tenant-scoped resolvers, and appropriate product permissions. No successful connection is claimed here.

## Development

Requirements: Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Create a production bundle with `npm run build`; preview it with `npm run preview`.
