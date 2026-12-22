import Resolver from '@forge/resolver';
import { asUser, route } from '@forge/api';

const resolver = new Resolver();
const ISSUE_KEY = /^[A-Z][A-Z0-9_]*-\d+$/i;

function toPlainText(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(toPlainText).filter(Boolean).join(' ');
  if (typeof value === 'object') {
    const own = value.text || '';
    const children = value.content ? toPlainText(value.content) : '';
    return [own, children].filter(Boolean).join(' ');
  }
  return '';
}

function linkedIssue(link) {
  const direction = link.inwardIssue ? 'inward' : 'outward';
  const issue = link.inwardIssue || link.outwardIssue;
  const relation = direction === 'inward' ? link.type?.inward : link.type?.outward;
  return {
    key: issue.key,
    summary: issue.fields?.summary || 'Summary unavailable',
    status: issue.fields?.status?.name || 'Status unavailable',
    type: issue.fields?.issuetype?.name || 'Issue',
    relation: relation || 'linked to',
  };
}

resolver.define('getIssueContext', async ({ payload }) => {
  const key = String(payload?.issueKey || '').trim().toUpperCase();
  if (!ISSUE_KEY.test(key)) throw new Error('The current Jira issue key is not valid. Refresh the panel and try again.');

  const response = await asUser().requestJira(
    route`/rest/api/3/issue/${key}?fields=summary,description,issuetype,status,components,issuelinks,labels,fixVersions`,
    { headers: { Accept: 'application/json' } },
  );

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Jira denied access to this issue. Check your Browse project permission and the app’s read:jira-work consent.');
    }
    if (response.status === 404) throw new Error('Jira could not find this issue or you do not have permission to view it.');
    throw new Error(`Jira returned an error (${response.status}). Try refreshing the panel.`);
  }

  const issue = await response.json();
  const fields = issue.fields || {};
  return {
    key: issue.key,
    summary: fields.summary || 'Untitled issue',
    description: toPlainText(fields.description).slice(0, 2400),
    issueType: fields.issuetype?.name || 'Issue',
    status: fields.status?.name || 'Unknown',
    components: (fields.components || []).map((component) => component.name),
    labels: fields.labels || [],
    fixVersions: (fields.fixVersions || []).map((version) => version.name),
    linkedIssues: (fields.issuelinks || []).map(linkedIssue).filter((item) => item.key),
    retrievedAt: new Date().toISOString(),
    dataSource: 'Jira Cloud · current user permissions',
  };
});

export const handler = resolver.getDefinitions();
