import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { getContext, invoke, router } from '@forge/bridge';
import { AlertTriangle, ArrowUpRight, BookOpen, Check, CircleHelp, Clipboard, FileSearch, RefreshCw, ShieldCheck } from 'lucide-react';
import './forge.css';

function App() {
  const [issueKey, setIssueKey] = useState(null);
  const [issue, setIssue] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reviewed, setReviewed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manualCopy, setManualCopy] = useState(false);

  const load = useCallback(async (key) => {
    setLoading(true);
    setError('');
    try {
      const result = await invoke('getIssueContext', { issueKey: key });
      setIssue(result);
    } catch (err) {
      setIssue(null);
      setError(err?.message || 'Sentinel could not read this Jira issue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getContext().then((context) => {
      const key = context?.extension?.issue?.key;
      if (!active) return;
      if (key) {
        setIssueKey(key);
        load(key);
      } else {
        setError('No Jira issue context was provided. Open Sentinel from a Jira issue page.');
        setLoading(false);
      }
    }).catch(() => {
      if (active) {
        setError('Sentinel could not read the Jira issue context. Refresh this panel.');
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [load]);

  const signals = useMemo(() => {
    if (!issue) return [];
    const linked = issue.linkedIssues;
    const blockers = linked.filter((item) => /blocked by|is blocked by/i.test(item.relation));
    const items = [];
    if (blockers.length) {
      items.push({ kind: 'verified', title: `${blockers.length} linked blocker${blockers.length === 1 ? '' : 's'} found`, detail: 'Jira issue links mark this work as blocked. Review the linked items before changing this issue.' });
    } else {
      items.push({ kind: 'gap', title: 'No blocking link found', detail: 'No blocker relationship is recorded on this issue. That does not establish that the change is safe.' });
    }
    if (issue.components.length > 1) {
      items.push({ kind: 'verified', title: `${issue.components.length} Jira components are assigned`, detail: 'Use these component owners to review the change surface.' });
    } else if (issue.components.length === 1) {
      items.push({ kind: 'verified', title: 'One Jira component is assigned', detail: 'The issue is filed under this component; source code impact is not inferred.' });
    } else {
      items.push({ kind: 'gap', title: 'No Jira components are assigned', detail: 'Component ownership is unavailable on the issue, so Sentinel cannot identify affected code areas.' });
    }
    if (!issue.description.trim()) {
      items.push({ kind: 'gap', title: 'Issue description is empty', detail: 'There is not enough change context here to propose a reliable regression test.' });
    } else {
      items.push({ kind: 'verified', title: 'Issue description available', detail: 'Review the scope below and add a concrete regression case before implementation.' });
    }
    return items;
  }, [issue]);

  const testOutline = useMemo(() => {
    if (!issue) return '';
    return [
      `Regression review for ${issue.key}: ${issue.summary}`,
      issue.description.trim()
        ? `1. Verify the behavior described in Jira: “${issue.description.slice(0, 260)}${issue.description.length > 260 ? '…' : ''}”`
        : '1. Define and verify the expected behavior; the Jira issue has no description.',
      ...(issue.linkedIssues.length ? [`2. Confirm behavior against linked issues: ${issue.linkedIssues.map((item) => item.key).join(', ')}.`] : ['2. Check for related work or dependencies; no Jira issue links were returned.']),
      `3. Exercise the change in ${issue.components.length ? issue.components.join(', ') : 'the relevant component (not specified in Jira)'}.`,
      '4. Add a regression assertion for the reported behavior and one relevant failure or boundary case.',
    ].join('\n');
  }, [issue]);

  const copyPlan = async () => {
    try {
      await navigator.clipboard.writeText(testOutline);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setManualCopy(true);
    }
  };

  const openIssue = (key) => router.open(`/browse/${key}`);

  if (loading) return <main className="forge-app"><div className="forge-brand"><ShieldCheck size={17} /> Sentinel <span>JIRA CONTEXT</span></div><div className="forge-loading"><span className="spinner" /> Reading issue and linked Jira context…</div></main>;
  if (error && !issue) return <main className="forge-app"><div className="forge-brand"><ShieldCheck size={17} /> Sentinel <span>JIRA CONTEXT</span></div><div className="forge-error"><AlertTriangle size={18} /><div><b>Analysis context unavailable</b><p>{error}</p><button className="forge-button" onClick={() => issueKey && load(issueKey)}><RefreshCw size={14} /> Try again</button></div></div><p className="forge-permissions">Sentinel uses Forge and the current Jira user’s permissions. Issue content is not sent to an AI provider.</p></main>;

  return <main className="forge-app">
    <header className="forge-header"><div className="forge-brand"><ShieldCheck size={17} /> Sentinel <span>LIVE JIRA CONTEXT</span></div><button className="forge-icon-button" onClick={() => load(issueKey)} aria-label="Refresh issue context" title="Refresh from Jira"><RefreshCw size={15} /></button></header>
    {error && <div className="forge-inline-error" role="status"><AlertTriangle size={14} />{error}</div>}
    <section className="forge-issue"><div className="forge-issue-meta"><button className="forge-key" onClick={() => openIssue(issue.key)}>{issue.key} <ArrowUpRight size={12} /></button><span>{issue.issueType}</span><span className="forge-status">{issue.status}</span></div><h1>{issue.summary}</h1><p className="forge-source-line"><span className="source-dot" /> Retrieved from Jira for this signed-in user · {new Date(issue.retrievedAt).toLocaleString()}</p></section>

    <section className="forge-summary"><div className="forge-section-label"><ShieldCheck size={15} /> IMPACT REVIEW</div><h2>Context to verify before implementation</h2><p>Sentinel checks issue fields and recorded links. These are review signals, not a risk score or an AI-generated assessment.</p><div className="forge-no-score"><span>Risk score</span><b>Not calculated</b><span>Issue context alone cannot establish code impact.</span></div></section>

    <section className="forge-section"><div className="forge-section-heading"><div><h2>Change description</h2><p>Issue content retrieved from Jira</p></div></div>{issue.description.trim() ? <p className="forge-description">{issue.description}</p> : <div className="forge-empty"><CircleHelp size={16} /><div><b>No description on this Jira issue</b><span>Define the expected behavior before relying on a regression outline.</span></div></div>}</section>

    <section className="forge-section"><div className="forge-section-heading"><div><h2>Verified context & gaps</h2><p>Every signal comes from fields retrieved from this Jira issue.</p></div><span className="forge-count">{signals.length}</span></div><div className="forge-signals">{signals.map((signal, index) => <article className="forge-signal" key={`${signal.title}-${index}`}><span className={`signal-icon ${signal.kind}`}>{signal.kind === 'verified' ? <Check size={14} /> : <CircleHelp size={14} />}</span><div><b>{signal.title}</b><p>{signal.detail}</p><small>{signal.kind === 'verified' ? 'VERIFIED JIRA FIELD' : 'CONTEXT GAP'}</small></div></article>)}</div></section>

    <section className="forge-section"><div className="forge-section-heading"><div><h2>Linked work</h2><p>Issue links returned by Jira. No historical issues are invented.</p></div><span className="forge-count">{issue.linkedIssues.length}</span></div>{issue.linkedIssues.length ? <div className="forge-linked">{issue.linkedIssues.map((item) => <button key={`${item.key}-${item.relation}`} className="forge-linked-row" onClick={() => openIssue(item.key)}><span className="forge-key">{item.key}</span><span className="linked-title">{item.summary}</span><span className="linked-relation">{item.relation}</span><span className="forge-status">{item.status}</span><ArrowUpRight size={14} /></button>)}</div> : <div className="forge-empty"><BookOpen size={16} /><div><b>No linked Jira issues returned</b><span>History and dependencies are unavailable for this issue.</span></div></div>}</section>

    <section className="forge-section"><div className="forge-section-heading"><div><h2>Suggested regression outline</h2><p>Generated from the issue context above. Review and adapt before use.</p></div></div><ol className="forge-tests">{testOutline.split('\n').slice(1).map((line) => <li key={line}>{line.replace(/^\d+\.\s*/, '')}</li>)}</ol><button className="forge-button" onClick={copyPlan}><Clipboard size={14} /> {copied ? 'Copied to clipboard' : 'Copy test outline'}</button>{manualCopy && <textarea className="forge-manual-copy" aria-label="Select and copy test outline" readOnly value={testOutline} onFocus={(event) => event.target.select()} />}</section>

    <footer className="forge-footer"><span><FileSearch size={13} /> Source: Jira Cloud through Forge</span><span>Read only · no AI · no Jira writes</span></footer>
    <div className="forge-review"><div><b>{reviewed ? 'Review recorded in this panel' : 'Ready for engineering review'}</b><span>{reviewed ? 'This state is local and is not written to Jira.' : 'Actions that change Jira are intentionally not available yet.'}</span></div><button className="forge-button primary" onClick={() => setReviewed(true)} disabled={reviewed}>{reviewed ? <Check size={14} /> : null}{reviewed ? 'Reviewed' : 'Mark reviewed'}</button></div>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
