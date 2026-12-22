import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, AlertTriangle, ArrowRight, ArrowUpRight, BookOpen, Check,
  CircleHelp, Clipboard, FileSearch, Filter, GitBranch,
  Layers3, ListChecks, Search, Settings2, Shield, ShieldCheck,
  SlidersHorizontal, Sparkles, X,
} from 'lucide-react';
import './style.css';

// Synthetic fixture used only to demonstrate the report experience.
// None of these records or excerpts are fetched from an Atlassian workspace.
const DEMO = {
  key: 'AUTH-184',
  title: 'Introduce a new authentication token validation mechanism',
  project: 'Authentication',
  summary: 'The proposed validation change touches token acceptance and session handling. The demo fixture includes a prior revocation incident, an unresolved refresh-flow task, and a gap in regression coverage. Treat these as prompts for review, not verified workspace facts.',
  risk: 'High',
  areas: ['Token validation', 'Session revocation', 'Refresh flow', 'Regression coverage'],
  findings: [
    {
      id: 'R-024', severity: 'High', title: 'Token validation may skip session revocation',
      kind: 'Historical pattern', area: 'Token validation', sourceKey: 'AUTH-091',
      sourceTitle: 'Prior session replay incident (demo record)',
      inference: 'If the new path validates signature and expiry without checking the revocation store, a revoked session could still be accepted.',
      excerpt: 'Demo excerpt: “Check the session denylist before authorization.”',
    },
    {
      id: 'R-023', severity: 'Medium', title: 'Concurrent refresh behavior needs review',
      kind: 'Related open work', area: 'Refresh flow', sourceKey: 'AUTH-167',
      sourceTitle: 'Serialize refresh operations (demo record)',
      inference: 'The fixture describes an unresolved session-locking task. Confirm whether this change shares the same refresh path.',
      excerpt: 'Demo excerpt: “Serialize refresh operations per session identifier.”',
    },
    {
      id: 'R-022', severity: 'Medium', title: 'Revocation is absent from the example test matrix',
      kind: 'Test coverage prompt', area: 'Regression coverage', sourceKey: 'QA-208',
      sourceTitle: 'Authentication integration test matrix (demo record)',
      inference: 'The illustrative test matrix covers expired credentials but does not show a case where a valid token is revoked mid-session.',
      excerpt: 'Demo excerpt: “Add a revocation case during an active session.”',
    },
    {
      id: 'R-021', severity: 'Low', title: 'Token lifecycle guidance may need an update',
      kind: 'Documentation review', area: 'Session revocation', sourceKey: 'DOC-014',
      sourceTitle: 'Token lifecycle guide (demo record)',
      inference: 'The demo document predates the revocation-store change. Check the real page before relying on this guidance.',
      excerpt: 'Demo note: illustrative page metadata indicates an older review date.',
    },
  ],
  tests: [
    'A revoked token is rejected even when its signature and expiry are valid.',
    'Concurrent refresh requests for one session produce a single valid rotation.',
    'An expired token is rejected without consulting the refresh path.',
  ],
};

const NAV = [
  { id: 'Overview', label: 'Overview', icon: Layers3 },
  { id: 'Report', label: 'Analysis report', icon: FileSearch },
  { id: 'Risk center', label: 'Risk center', icon: AlertTriangle },
  { id: 'Activity', label: 'Activity', icon: Activity },
];

function App() {
  const [page, setPage] = useState('Overview');
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState('All severities');
  const [showRun, setShowRun] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [issue, setIssue] = useState(DEMO.key);
  const [activeFinding, setActiveFinding] = useState(null);
  const [notice, setNotice] = useState(null);
  const [reviewed, setReviewed] = useState(() => new Set());
  const [source, setSource] = useState(null);
  const searchRef = useRef(null);
  const noticeTimer = useRef(null);
  const hasFixture = issue.trim().toUpperCase() === DEMO.key;

  const notify = (message, tone = 'success') => {
    setNotice({ message, tone });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 3600);
  };

  const filtered = useMemo(() => DEMO.findings.filter((finding) => {
    const matchesSeverity = severity === 'All severities' || finding.severity === severity;
    const searchable = [finding.title, finding.id, finding.area, finding.sourceKey, finding.sourceTitle].join(' ').toLowerCase();
    return matchesSeverity && searchable.includes(query.toLowerCase());
  }), [query, severity]);

  const openSearch = () => {
    setPage('Risk center');
    window.setTimeout(() => searchRef.current?.focus(), 0);
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      const command = event.metaKey || event.ctrlKey;
      if (command && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      }
      if (command && event.key === 'Enter') {
        event.preventDefault();
        setIssue(DEMO.key);
        setShowRun(true);
      }
      if (event.key === 'Escape') {
        setShowRun(false);
        setShowSettings(false);
        setShowHelp(false);
        setActiveFinding(null);
        setSource(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const openSampleReport = () => {
    if (!hasFixture) return;
    setShowRun(false);
    setPage('Report');
    notify('Opened the AUTH-184 demo report. No workspace data was requested.');
  };

  const copyTestPlan = async () => {
    const text = DEMO.tests.map((test, index) => `${index + 1}. ${test}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify('Demo regression test outline copied.');
    } catch {
      setSource({ title: 'Copy regression test outline', body: text, kind: 'copy-fallback' });
    }
  };

  const markReviewed = (id) => {
    setReviewed((current) => new Set(current).add(id));
    setActiveFinding(null);
    notify(`${id} marked reviewed in this demo session. Nothing was changed in Jira.`);
  };

  const title = page === 'Overview' ? 'Engineering overview' : page;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><Shield size={17} /></span><span>sentinel</span><span className="brand-tag">DEMO</span></div>
        <div className="workspace-switch" aria-label="Sample workspace">
          <span className="workspace-icon">N</span>
          <span className="workspace-copy"><b>Northstar Engineering</b><small>Sample workspace</small></span>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => setPage(id)} aria-label={label} aria-current={page === id ? 'page' : undefined}>
              <Icon size={16} /><span className="nav-copy">{label}</span>
              {id === 'Risk center' && <span className="nav-count">{DEMO.findings.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="connection"><span className="connection-dot" /><div><b>Atlassian not connected</b><small>Demo data only</small></div><button className="icon-button" title="Integration settings" aria-label="Integration settings" onClick={() => setShowSettings(true)}><Settings2 size={15} /></button></div>
          <button className="nav-item" onClick={() => setShowSettings(true)}><Settings2 size={16} /><span className="nav-copy">Settings & sources</span></button>
          <button className="nav-item" onClick={() => setShowHelp(true)}><CircleHelp size={16} /><span className="nav-copy">Help & demo guide</span></button>
          <div className="profile"><div className="avatar">D</div><div><b>Demo session</b><small>Local, unsaved state</small></div></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumbs"><span>Northstar Engineering</span><span className="slash">/</span><b>{title}</b></div>
          <div className="top-actions">
            <button className="search-trigger" onClick={openSearch}><Search size={14} /><span>Search findings</span><kbd>⌘ K</kbd></button>
            <button className="icon-button help" aria-label="Open demo guide" title="Demo guide" onClick={() => setShowHelp(true)}><CircleHelp size={17} /></button>
          </div>
        </header>

        <div className="page-wrap">
          <div className="page-head">
            <div><div className="eyebrow"><span className="live-dot" /> SAMPLE WORKSPACE <span className="eyebrow-sep">/</span> {page.toUpperCase()}</div><h1>{title}</h1><p className="subtitle">Understand the impact. Anticipate the risk. Ship with confidence.</p></div>
            <div className="head-actions">
              <button className="button secondary" onClick={() => setShowSettings(true)}><SlidersHorizontal size={15} /> Configure sources</button>
              <button className="button primary" onClick={() => { setIssue(DEMO.key); setShowRun(true); }}><Sparkles size={15} /> Analyze a Jira issue <span className="button-shortcut">⌘ ↵</span></button>
            </div>
          </div>

          <div className="sample-note" role="note">
            <div className="sample-icon"><BookOpen size={15} /></div>
            <div><b>Clearly labeled demo mode</b><span>Every issue, source excerpt, finding, and activity item below is synthetic. Nothing here is verified Atlassian data.</span></div>
            <button onClick={() => setShowSettings(true)}>Connection status <ArrowRight size={14} /></button>
          </div>

          {page === 'Overview' && <Overview onOpenReport={() => setPage('Report')} onOpenFinding={setActiveFinding} onOpenRisk={() => setPage('Risk center')} onCopyTests={copyTestPlan} reviewed={reviewed} />}
          {page === 'Report' && <Report onOpenFinding={setActiveFinding} onOpenSource={setSource} onCopyTests={copyTestPlan} reviewed={reviewed} onReview={markReviewed} />}
          {page === 'Risk center' && <RiskCenter rows={filtered} query={query} setQuery={setQuery} searchRef={searchRef} severity={severity} setSeverity={setSeverity} onOpen={setActiveFinding} onViewReport={() => setPage('Report')} onClear={() => { setQuery(''); setSeverity('All severities'); }} />}
          {page === 'Activity' && <ActivityPage reviewed={reviewed} onOpenReport={() => setPage('Report')} />}
        </div>
        <footer><span>Sentinel <span className="footer-dot">·</span> Engineering intelligence</span><span>Demo workspace · no Atlassian connection</span></footer>
      </main>

      {showRun && <Modal onClose={() => setShowRun(false)} className="run-modal">
        <div className="modal-kicker"><Sparkles size={15} /> ANALYSIS WORKFLOW</div>
        <h2>Review an engineering change</h2>
        <p className="modal-description">Choose an issue available in this demo fixture. A live Jira issue search is not configured.</p>
        <label className="field-label" htmlFor="issue-key">JIRA ISSUE KEY</label>
        <div className="issue-input"><span className="jira-mini">J</span><input id="issue-key" value={issue} onChange={(event) => setIssue(event.target.value.toUpperCase())} placeholder="e.g. AUTH-184" autoFocus /></div>
        {hasFixture ? <div className="issue-preview"><span className="fixture-indicator" /> <div><b>{DEMO.title}</b><small><span className="mono">AUTH-184</span> · Authentication · sample issue</small></div></div> : <div className="unavailable-inline"><AlertTriangle size={15} /><span>No sample report exists for <b className="mono">{issue || 'that key'}</b>. Live issue search needs a Jira connection.</span></div>}
        <div className="workflow-steps"><WorkflowStep number="1" title="Select issue" active /><WorkflowStep number="2" title="Review context" /><WorkflowStep number="3" title="Assess risk" /><WorkflowStep number="4" title="Approve action" /></div>
        <div className="modal-sample"><AlertTriangle size={14} /><span>This opens a fixed synthetic report. It does not fetch data or run an AI model.</span></div>
        <div className="modal-actions"><button className="button secondary" onClick={() => setShowRun(false)}>Cancel</button><button className="button primary" disabled={!hasFixture} onClick={openSampleReport}>Open demo report <ArrowRight size={15} /></button></div>
      </Modal>}

      {showSettings && <Modal onClose={() => setShowSettings(false)} className="settings-modal">
        <div className="modal-kicker"><Settings2 size={15} /> CONNECTION STATUS</div>
        <h2>Atlassian sources are not connected</h2>
        <p className="modal-description">This build has no Forge manifest, resolver, or tenant authorization. It cannot read or write Atlassian data.</p>
        <IntegrationRow kind="jira" name="Jira" detail="Issue search, links, comments, and history" status="Unavailable in this build" />
        <IntegrationRow kind="confluence" name="Confluence" detail="Architecture decisions and technical documentation" status="Unavailable in this build" />
        <IntegrationRow kind="bitbucket" name="Bitbucket" detail="Repositories, commits, and pull requests" status="Not configured" />
        <div className="setup-callout"><b>What is needed for a live demo</b><span>A Forge app manifest, deployed backend/resolvers, tenant-scoped storage, Atlassian product permissions, and a connected test site. This UI does not claim those are configured.</span></div>
        <div className="modal-actions"><button className="button primary" onClick={() => setShowSettings(false)}>Close</button></div>
      </Modal>}

      {showHelp && <Modal onClose={() => setShowHelp(false)} className="help-modal">
        <div className="modal-kicker"><CircleHelp size={15} /> DEMO GUIDE</div><h2>Walk through the Sentinel report</h2>
        <ol className="help-steps"><li><b>Open “Analyze a Jira issue.”</b> The fixture supports <span className="mono">AUTH-184</span> only.</li><li><b>Review the report.</b> Risk statements are sample inferences; the excerpts are synthetic source previews.</li><li><b>Open a finding.</b> Inspect its reasoning and demo source attribution.</li><li><b>Copy the regression outline.</b> This is a real local clipboard action. Jira task creation is unavailable.</li></ol>
        <div className="modal-actions"><button className="button primary" onClick={() => { setShowHelp(false); setIssue(DEMO.key); setShowRun(true); }}>Start the demo <ArrowRight size={15} /></button></div>
      </Modal>}

      {activeFinding && <FindingDetail finding={activeFinding} reviewed={reviewed.has(activeFinding.id)} onClose={() => setActiveFinding(null)} onSource={() => setSource({ title: activeFinding.sourceTitle, key: activeFinding.sourceKey, body: activeFinding.excerpt, kind: 'evidence' })} onReview={() => markReviewed(activeFinding.id)} />}
      {source && <Modal onClose={() => setSource(null)} className="source-modal">
        <div className="modal-kicker"><BookOpen size={15} /> {source.kind === 'copy-fallback' ? 'TEST OUTLINE' : 'SAMPLE SOURCE PREVIEW'}</div>
        <h2>{source.title}</h2>
        {source.key && <p className="source-ref mono">{source.key}</p>}
        <div className="source-preview-text">{source.body}</div>
        <div className="modal-sample"><AlertTriangle size={14} /><span>Synthetic demo fixture. This is not a clickable or verified Jira/Confluence record.</span></div>
        {source.kind === 'copy-fallback' && <div className="copy-fallback"><label htmlFor="test-outline">Select and copy</label><textarea id="test-outline" readOnly value={source.body} onFocus={(event) => event.target.select()} /></div>}
        <div className="modal-actions"><button className="button primary" onClick={() => setSource(null)}>Close</button></div>
      </Modal>}

      {notice && <div className={`toast ${notice.tone}`} role="status"><span className="toast-check">{notice.tone === 'error' ? <AlertTriangle size={13} /> : <Check size={13} />}</span>{notice.message}</div>}
    </div>
  );
}

function Overview({ onOpenReport, onOpenFinding, onOpenRisk, onCopyTests, reviewed }) {
  const priority = DEMO.findings.slice(0, 3);
  return <>
    <section className="overview-intro">
      <div className="intro-copy"><span className="section-kicker">LATEST DEMO ANALYSIS</span><h2>One change. Four things to verify.</h2><p>See how Sentinel connects a proposed authentication change to sample history, documentation, and regression coverage.</p><button className="button primary" onClick={onOpenReport}>Review the analysis report <ArrowRight size={15} /></button></div>
      <div className="issue-reference"><div className="issue-reference-top"><span className="jira-mini">J</span><span className="mono">{DEMO.key}</span><span className="sample-badge">SYNTHETIC</span></div><h3>{DEMO.title}</h3><p>Authentication · sample fixture</p><button className="reference-link" onClick={onOpenReport}>Open report <ArrowRight size={14} /></button></div>
    </section>
    <div className="section-heading"><div><h2>Priority findings</h2><p>Sample inferences to review, not verified project facts.</p></div><button className="text-button" onClick={onOpenRisk}>Browse all findings <ArrowRight size={14} /></button></div>
    <FindingsTable rows={priority} onOpen={onOpenFinding} reviewed={reviewed} />
    <div className="lower-grid">
      <section className="plain-section"><div className="section-heading compact"><div><h2>Suggested regression checks</h2><p>Test ideas from the demo report</p></div></div>
        {DEMO.tests.slice(0, 2).map((test, index) => <div className="action-row" key={test}><span className="action-number">0{index + 1}</span><div><b>{test}</b><small>Illustrative recommendation · verify against the real implementation</small></div></div>)}
        <button className="text-button test-copy-link" onClick={onCopyTests}><Clipboard size={14} /> Copy full test outline</button>
      </section>
      <section className="plain-section source-panel"><div className="section-heading compact"><div><h2>Context categories</h2><p>Fixture only · not retrieved from connected sources</p></div></div>
        <SourceCategory icon={ListChecks} title="Related Jira history" detail="Incident, open task, and test requirement" />
        <SourceCategory icon={BookOpen} title="Technical documentation" detail="One illustrative lifecycle guide" />
        <SourceCategory icon={GitBranch} title="Code and pull requests" detail="Not present in this demo fixture" muted />
      </section>
    </div>
  </>;
}

function Report({ onOpenFinding, onOpenSource, onCopyTests, reviewed, onReview }) {
  return <div className="report-page">
    <div className="report-title-row"><div><div className="report-issue-line"><span className="mono">{DEMO.key}</span><span className="sample-badge">SYNTHETIC DEMO</span><span className="report-project">Authentication</span></div><h2>{DEMO.title}</h2><p className="report-subtitle">Sample impact assessment · fixed illustrative fixture</p></div><button className="button secondary" onClick={onCopyTests}><Clipboard size={14} /> Copy test outline</button></div>
    <div className="report-trust"><AlertTriangle size={15} /><div><b>Nothing in this report is verified workspace information.</b><span>The issue, related records, documentation note, and excerpts are synthetic. Risk statements are illustrative inferences, not AI output.</span></div></div>
    <section className="executive-summary">
      <div className="summary-label"><span className="section-kicker">EXECUTIVE SUMMARY</span><div className="summary-assessment"><span className="confidence-note">Confidence not scored</span><span className="risk-pill high"><i /> Demo risk · High</span></div></div>
      <p>{DEMO.summary}</p>
      <div className="summary-reason"><ShieldCheck size={16} /><span><b>Why this is marked high in the fixture:</b> the hypothetical change intersects token acceptance, session revocation, and a sample historical incident. Confirm each relationship against real records before acting.</span></div>
    </section>
    <div className="report-grid">
      <section className="report-section"><div className="section-heading"><div><h2>Potential impact</h2><p>Components named by the illustrative findings</p></div></div><div className="component-list">{DEMO.areas.map((area, index) => <div className="component-row" key={area}><span className="component-index">0{index + 1}</span><b>{area}</b><span className="component-type">Demo inference</span></div>)}</div></section>
      <section className="report-section"><div className="section-heading"><div><h2>Suggested regression tests</h2><p>Review and adapt before implementation</p></div></div><ol className="test-list">{DEMO.tests.map((test, index) => <li key={test}><span>{index + 1}</span><p>{test}</p></li>)}</ol></section>
    </div>
    <div className="section-heading findings-heading report-findings-heading"><div><h2>Findings and supporting context</h2><p>Each finding separates a demo source preview from Sentinel’s sample inference.</p></div><span className="count-label">{DEMO.findings.length} demo findings</span></div>
    <div className="report-findings">{DEMO.findings.map((finding) => <ReportFinding key={finding.id} finding={finding} onOpen={() => onOpenFinding(finding)} onSource={() => onOpenSource({ title: finding.sourceTitle, key: finding.sourceKey, body: finding.excerpt, kind: 'evidence' })} reviewed={reviewed.has(finding.id)} onReview={() => onReview(finding.id)} />)}</div>
    <div className="report-endnote"><span>Source attribution</span><p>Source keys are internal labels for synthetic records in this demo. No source URLs are available because no Atlassian tenant is connected.</p></div>
  </div>;
}

function ReportFinding({ finding, onOpen, onSource, reviewed, onReview }) {
  return <article className="report-finding">
    <div className="report-finding-head"><div className="report-finding-title"><span className={`severity-mark ${finding.severity.toLowerCase()}`} /><div><div className="finding-title-line"><h3>{finding.title}</h3><span className={`severity-tag ${finding.severity.toLowerCase()}`}>{finding.severity}</span></div><div className="finding-meta"><span>{finding.kind}</span><span>·</span><span>{finding.area}</span><span>·</span><span className="mono">{finding.id}</span></div></div></div><button className="text-button" onClick={onOpen}>Full detail <ArrowRight size={14} /></button></div>
    <p className="finding-inference"><span>DEMO INFERENCE</span>{finding.inference}</p>
    <div className="finding-evidence"><div><span className="evidence-label"><BookOpen size={13} /> ILLUSTRATIVE SOURCE EXCERPT</span><p>{finding.excerpt}</p></div><button className="source-link" onClick={onSource}><span className="mono">{finding.sourceKey}</span><span>{finding.sourceTitle}</span><ArrowUpRight size={14} /></button></div>
    <div className="finding-actions"><span className={reviewed ? 'review-state reviewed' : 'review-state'}>{reviewed ? <><Check size={13} /> Reviewed in this demo</> : 'Review state is local to this browser session'}</span><button className="button secondary compact-button" onClick={onReview} disabled={reviewed}>{reviewed ? 'Reviewed' : 'Mark reviewed'}</button><button className="button secondary compact-button disabled-action" disabled title="Jira task creation requires a Forge integration"><ArrowUpRight size={13} /> Create Jira task <span>Requires Forge</span></button></div>
  </article>;
}

function RiskCenter({ rows, query, setQuery, searchRef, severity, setSeverity, onOpen, onViewReport, onClear }) {
  return <>
    <section className="risk-overview"><div><span className="section-kicker">DEMO REPORT</span><h2>{DEMO.key} · {DEMO.title}</h2><p>Four synthetic findings are available in this sample fixture.</p></div><button className="button secondary" onClick={onViewReport}>Open analysis report <ArrowRight size={14} /></button></section>
    <div className="table-controls"><label className="table-search"><Search size={15} /><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search findings and sample source keys…" aria-label="Search findings and sample source keys" /></label><label className="sr-only" htmlFor="severity-filter">Filter by severity</label><select id="severity-filter" value={severity} onChange={(event) => setSeverity(event.target.value)}><option>All severities</option><option>High</option><option>Medium</option><option>Low</option></select><button className="button secondary small-btn" onClick={onClear}><Filter size={14} /> Clear filters</button></div>
    <FindingsTable rows={rows} onOpen={onOpen} />
    <div className="table-foot">Showing {rows.length} of {DEMO.findings.length} synthetic findings <span>·</span> demo data only</div>
  </>;
}

function ActivityPage({ reviewed, onOpenReport }) {
  return <section className="activity-page"><div className="activity-intro"><span className="section-kicker">LOCAL DEMO ACTIVITY</span><h2>Activity in this sample session</h2><p>No live audit log is connected. These entries describe only the fixed demo report and local review state.</p></div>
    <div className="activity-list"><ActivityItem icon={FileSearch} title="Sample report available" detail={`${DEMO.key} · ${DEMO.findings.length} illustrative findings`} meta="Fixed demo fixture · no analysis request was sent" onClick={onOpenReport} action="Open report" />
      {reviewed.size > 0 ? [...reviewed].map((id) => <ActivityItem key={id} icon={Check} title={`${id} marked reviewed`} detail="Local UI state only; no Jira record was updated." meta="This browser session" />) : <div className="activity-empty"><span className="activity-empty-icon"><Activity size={17} /></span><b>No review actions in this session</b><span>Opening a demo report does not create live activity.</span></div>}
    </div>
  </section>;
}

function ActivityItem({ icon: Icon, title, detail, meta, onClick, action }) {
  return <div className="activity-item"><div className="activity-icon"><Icon size={15} /></div><div className="activity-copy"><b>{title}</b><p>{detail}</p><small>{meta}</small></div>{onClick && <button className="text-button" onClick={onClick}>{action} <ArrowRight size={14} /></button>}</div>;
}

function FindingDetail({ finding, reviewed, onClose, onSource, onReview }) {
  return <Modal onClose={onClose} className="finding-modal">
    <div className="finding-modal-top"><span className={`severity-tag ${finding.severity.toLowerCase()}`}>{finding.severity} demo severity</span><span className="mono finding-id">{finding.id}</span><span className="sample-badge">SYNTHETIC</span></div>
    <h2>{finding.title}</h2><p className="finding-summary">{finding.inference}</p>
    <div className="finding-context"><span>ISSUE</span><b className="mono">{DEMO.key}</b><span>AREA</span><b>{finding.area}</b><span>FINDING TYPE</span><b>{finding.kind}</b></div>
    <div className="evidence-block"><div className="evidence-label"><BookOpen size={14} /> ILLUSTRATIVE SOURCE EXCERPT</div><blockquote>{finding.excerpt}</blockquote><button className="source-link detail-source" onClick={onSource}><span className="mono">{finding.sourceKey}</span><span>{finding.sourceTitle}</span><ArrowUpRight size={14} /></button></div>
    <div className="modal-sample"><AlertTriangle size={14} /><span>The excerpt is synthetic. This inference is not verified against Jira, Confluence, or code.</span></div>
    <div className="modal-actions"><button className="button secondary disabled-action" disabled title="No Jira integration is configured"><ArrowUpRight size={14} /> Create Jira task <span>Unavailable</span></button><button className="button primary" onClick={onReview} disabled={reviewed}>{reviewed ? <><Check size={14} /> Reviewed</> : <><Check size={14} /> Mark reviewed locally</>}</button></div>
  </Modal>;
}

function Modal({ children, onClose, className = '' }) {
  const panelRef = useRef(null);
  useEffect(() => { panelRef.current?.focus(); }, []);
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className={`modal ${className}`} role="dialog" aria-modal="true" tabIndex={-1} ref={panelRef} aria-label="Sentinel dialog">
      <button className="modal-close" onClick={onClose} aria-label="Close dialog"><X size={17} /></button>{children}
    </section>
  </div>;
}

function WorkflowStep({ number, title, active = false }) { return <div className={`workflow-step ${active ? 'active' : ''}`}><span>{number}</span><b>{title}</b></div>; }
function IntegrationRow({ kind, name, detail, status }) { return <div className="integration-row"><span className={`integration-logo ${kind}-logo`}>{kind === 'jira' ? 'J' : kind === 'confluence' ? 'C' : 'B'}</span><span className="integration-copy"><b>{name}</b><small>{detail}</small></span><span className="not-connected">{status}</span></div>; }
function SourceCategory({ icon: Icon, title, detail, muted = false }) { return <div className={`source-row ${muted ? 'muted' : ''}`}><span className="source-symbol"><Icon size={15} /></span><span className="source-copy"><b>{title}</b><small>{detail}</small></span><span className="source-status">Demo</span></div>; }
function FindingsTable({ rows, onOpen, reviewed = new Set() }) {
  return <div className="findings-table"><div className="table-head"><span>FINDING</span><span>SEVERITY</span><span>ISSUE</span><span>SAMPLE SOURCE</span><span /></div>
    {rows.length ? rows.map((finding) => <button className="finding-row" key={finding.id} onClick={() => onOpen(finding)}><span className="finding-cell"><span className={`severity-mark ${finding.severity.toLowerCase()}`} /><span className="finding-name"><b>{finding.title}</b><small>{reviewed.has(finding.id) ? 'Reviewed locally' : finding.kind} <i>·</i> {finding.id}</small></span></span><span><span className={`severity-tag ${finding.severity.toLowerCase()}`}>{finding.severity}</span></span><span className="mono issue-link">{DEMO.key}</span><span className="source-cell"><span className="mono">{finding.sourceKey}</span> · {finding.sourceTitle}</span><ArrowRight size={15} className="row-arrow" /></button>) : <div className="empty-state"><Search size={18} /><b>No findings match</b><span>Try another search term or clear the severity filter.</span></div>}
  </div>;
}

const root = import.meta.hot?.data.root ?? createRoot(document.getElementById('root'));
if (import.meta.hot) import.meta.hot.dispose((data) => { data.root = root; });
root.render(<App />);
