// client/src/pages/MeetingDashboard.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
import { getMeetings, getAnalytics } from '../api';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid
} from 'recharts';

// ── palette ─────────────────────────────────────────────────────
const C = {
  navy:'#0D2137', teal:'#0A7E8C', blue:'#1A4A7A', green:'#1A7A4A',
  purple:'#6B3FA0', gold:'#C9940A', orange:'#D4700A', red:'#8C1A1A',
  light:'#F0F4F8', border:'#D0DDE8', muted:'#8FA8C0', white:'#FFFFFF',
};
const CHART_COLORS = ['#0A7E8C','#1A4A7A','#6B3FA0','#1A7A4A','#C9940A','#D4700A','#8C1A1A','#8FA8C0'];
const GRADES = ['Grade 1 (Primary)','Grade 2 (Primary)','Grade 3 (Primary)','Grade 4 (Primary)','Grade 5 (Primary)','Grade 6 (Primary)','Grade 7 (Prep)','Grade 8 (Prep)','Grade 9 (Prep)','Grade 10 (Secondary)','Grade 11 (Secondary)','Grade 12 (Secondary)','Multiple grades'];
const SUBJECTS = ['Arabic','English','Mathematics','Science','Social Studies','Religion','ICT','Art','All subjects'];
const MILESTONES = ['Concept / Drafting','Scientific review','Layout & design','Final sign-off'];
const OBJECTIVES = ['Sprint planning & milestone review','Content quality review session','LO alignment with Ministry blueprint','Production pipeline status update','Phase gate approval meeting','Design & art direction review','Exam bank & assessment review','Print-to-digital integration review','Cross-team stakeholder sync','Emergency blocker resolution','End-of-phase retrospective'];
const SECTIONS = ['Arabic','English','Math','Science','Social Studies','ICT','Religion','Discover','Art Direction','Content','Content Coordination Office','Licenses','Ministerial relations'];

// ── small atoms ──────────────────────────────────────────────────
const card = (children, style = {}) => (
  <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`,
    boxShadow:'0 1px 6px rgba(0,0,0,.06)', ...style }}>
    {children}
  </div>
);

function KPI({ label, value, sub, color, trend }) {
  return (
    <div style={{ background:C.white, borderRadius:12, padding:'16px 18px',
      border:`1px solid ${C.border}`, boxShadow:'0 1px 4px rgba(0,0,0,.05)' }}>
      <div style={{ fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase',
        letterSpacing:'.06em', marginBottom:6 }}>{label}</div>
      <div style={{ fontSize:28, fontWeight:900, color:color||C.navy,
        fontFamily:'Space Mono,monospace', lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:C.muted, marginTop:5 }}>{sub}</div>}
      {trend !== undefined && (
        <div style={{ fontSize:11, marginTop:4,
          color: trend > 0 ? C.green : trend < 0 ? C.red : C.muted }}>
          {trend > 0 ? '▲' : trend < 0 ? '▼' : '—'} {Math.abs(trend)}%
        </div>
      )}
    </div>
  );
}

function SectionTitle({ icon, title, sub }) {
  return (
    <div style={{ marginBottom:16 }}>
      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
        <span style={{ fontSize:18 }}>{icon}</span>
        <h3 style={{ margin:0, fontSize:16, fontWeight:800, color:C.navy }}>{title}</h3>
      </div>
      {sub && <p style={{ margin:'3px 0 0 26px', fontSize:12, color:C.muted }}>{sub}</p>}
    </div>
  );
}

const selStyle = {
  padding:'7px 10px', border:`1px solid ${C.border}`, borderRadius:7,
  fontFamily:'Cairo,sans-serif', fontSize:12, background:C.white, color:C.navy,
  cursor:'pointer',
};

// ── insight bullet generator ─────────────────────────────────────
function generateInsights(an, meetings) {
  if (!an) return [];
  const ins = [];
  const { kpis, byObj, byMile, byGrade, bySubj, byFac, byCog, byBlocker, bySection } = an;

  if (kpis.blockerRate >= 50) ins.push({ level:'danger', text:`High blocker rate: ${kpis.blockerRate}% of meetings reported active blockers — production velocity at risk.` });
  else if (kpis.blockerRate > 0) ins.push({ level:'warning', text:`${kpis.blockerRate}% of meetings had blockers. Most common: "${(byBlocker||[]).find(b=>!b.blockers?.includes('No blockers'))?.blockers||'—'}".` });
  else ins.push({ level:'success', text:'No meetings with critical blockers in this period — pipeline running smoothly.' });

  if (kpis.aiCompletion >= 80) ins.push({ level:'success', text:`Strong execution: ${kpis.aiCompletion}% of action items completed on time.` });
  else if (kpis.aiCompletion >= 50) ins.push({ level:'warning', text:`Action item completion rate is ${kpis.aiCompletion}%. ${kpis.openAI} items still open — follow-up required.` });
  else ins.push({ level:'danger', text:`Low action item closure: only ${kpis.aiCompletion}% completed. ${kpis.openAI} open items risk carry-over.` });

  if (kpis.examRate >= 30) ins.push({ level:'warning', text:`Ministry exam pattern shifted in ${kpis.examRate}% of meetings — content team may need rapid realignment.` });

  if (kpis.avgAtt < 4) ins.push({ level:'warning', text:`Average attendance is low (${kpis.avgAtt} per meeting). Consider broader stakeholder inclusion.` });
  else ins.push({ level:'info', text:`Average attendance: ${kpis.avgAtt} people per meeting — good cross-functional coverage.` });

  const topObj = byObj?.[0];
  if (topObj) ins.push({ level:'info', text:`Most frequent meeting type: "${topObj.objective}" (${topObj.n} meetings). Consider whether this reflects the right priorities.` });

  const topMile = byMile?.[0];
  if (topMile) ins.push({ level:'info', text:`Pipeline focus: most activity is in the "${topMile.milestone}" phase (${topMile.n} meetings).` });

  const topGrade = byGrade?.[0];
  if (topGrade) ins.push({ level:'info', text:`Most discussed grade: ${topGrade.grade} (${topGrade.n} meetings). Check for imbalance in other grade-level coverage.` });

  const cogLow = (byCog||[]).find(c => c.level === 'Evaluating / Creating');
  if (!cogLow || cogLow.n < 2) ins.push({ level:'warning', text:'Evaluating/Creating cognitive level rarely flagged in meetings — higher-order thinking may be under-addressed.' });

  const capNoRate = kpis.capNo + kpis.capPart;
  if (capNoRate > kpis.total * 0.4) ins.push({ level:'warning', text:`Capacity shortfalls in ${Math.round(capNoRate/kpis.total*100)}% of meetings. Workforce planning needs attention.` });

  const topSection = bySection?.[0];
  if (topSection) ins.push({ level:'info', text:`Most represented section: ${topSection.section} with ${topSection.appearances} attendances across ${topSection.meetings} meetings.` });

  return ins;
}

// ── FILTERS PANEL ────────────────────────────────────────────────
function FiltersPanel({ filters, setFilters, onClear }) {
  const s = (k, v) => setFilters(f => ({ ...f, [k]: v }));
  return (
    <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`,
      padding:'16px 20px', marginBottom:20 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
        <div style={{ fontWeight:800, fontSize:14, color:C.navy }}>🔍 Filters</div>
        <button onClick={onClear} style={{ background:'none', border:`1px solid ${C.border}`,
          borderRadius:6, padding:'4px 12px', cursor:'pointer', fontSize:12, color:C.muted }}>
          Clear all
        </button>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', gap:10 }}>
        {[
          { label:'From date', key:'dateFrom', type:'date' },
          { label:'To date',   key:'dateTo',   type:'date' },
        ].map(({ label, key, type }) => (
          <div key={key}>
            <div style={{ fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase',
              letterSpacing:'.05em', marginBottom:4 }}>{label}</div>
            <input type={type} value={filters[key]||''} onChange={e => s(key, e.target.value)}
              style={{ ...selStyle, width:'100%', boxSizing:'border-box', fontFamily:'monospace' }} />
          </div>
        ))}
        {[
          { label:'Term',  key:'term',   opts:[['','All terms'],['1','Term 1'],['2','Term 2']] },
          { label:'Grade', key:'grade',  opts:[['','All grades'],...GRADES.map(g=>[g,g])] },
          { label:'Subject',key:'subject',opts:[['','All subjects'],...SUBJECTS.map(s=>[s,s])] },
          { label:'Milestone',key:'milestone',opts:[['','All milestones'],...MILESTONES.map(m=>[m,m])] },
          { label:'Objective',key:'objective',opts:[['','All objectives'],...OBJECTIVES.map(o=>[o,o])] },
          { label:'Capacity',key:'capacity',opts:[['','Any'],['Yes','Yes'],['No','No'],['Partial','Partial']] },
          { label:'Exam shift',key:'exam',opts:[['','Any'],['Yes','Yes'],['No','No']] },
          { label:'Section',key:'section',opts:[['','All sections'],...SECTIONS.map(s=>[s,s])] },
        ].map(({ label, key, opts }) => (
          <div key={key}>
            <div style={{ fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase',
              letterSpacing:'.05em', marginBottom:4 }}>{label}</div>
            <select value={filters[key]||''} onChange={e => s(key, e.target.value)}
              style={{ ...selStyle, width:'100%', boxSizing:'border-box' }}>
              {opts.map(([v,l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        ))}
        <div>
          <div style={{ fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase',
            letterSpacing:'.05em', marginBottom:4 }}>Search</div>
          <input type="text" placeholder="Keyword…" value={filters.search||''}
            onChange={e => s('search', e.target.value)}
            style={{ ...selStyle, width:'100%', boxSizing:'border-box' }} />
        </div>
      </div>
    </div>
  );
}

// ── MEETING LIST TABLE ───────────────────────────────────────────
function MeetingTable({ meetings, onSelect }) {
  return card(
    <div style={{ overflowX:'auto' }}>
      <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
        <thead>
          <tr style={{ background:C.light }}>
            {['Date','Objective','Grade','Subject','Milestone','Facilitator','Attendees','Actions','Completion','Blockers'].map(h => (
              <th key={h} style={{ padding:'9px 12px', textAlign:'left', fontWeight:700,
                color:C.muted, fontSize:10, textTransform:'uppercase', letterSpacing:'.05em',
                borderBottom:`1px solid ${C.border}`, whiteSpace:'nowrap' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {meetings.map((m, i) => {
            const comp = m.action_count > 0 ? Math.round(m.actions_done / m.action_count * 100) : null;
            const hasBlocker = m.blockers && !m.blockers.includes('No blockers');
            return (
              <tr key={m.id} style={{ borderBottom:`1px solid ${C.border}`,
                background: i%2===0 ? C.white : '#FAFCFE', cursor:'pointer' }}
                onClick={() => onSelect && onSelect(m)}>
                <td style={{ padding:'9px 12px', color:C.navy, fontFamily:'monospace', fontSize:11, whiteSpace:'nowrap' }}>{m.date}</td>
                <td style={{ padding:'9px 12px', color:C.navy, maxWidth:200 }}>{m.objective}</td>
                <td style={{ padding:'9px 12px', color:C.blue, fontSize:11 }}>{m.grade}</td>
                <td style={{ padding:'9px 12px', color:C.muted, fontSize:11 }}>{m.subject}</td>
                <td style={{ padding:'9px 12px', fontSize:11 }}>
                  <span style={{ background:`${C.teal}18`, color:C.teal, padding:'2px 8px',
                    borderRadius:4, fontSize:10, fontWeight:700, whiteSpace:'nowrap' }}>{m.milestone}</span>
                </td>
                <td style={{ padding:'9px 12px', fontSize:11, color:C.navy }}>{m.facilitator_name}</td>
                <td style={{ padding:'9px 12px', textAlign:'center', fontWeight:700, color:C.purple }}>{m.attendee_count}</td>
                <td style={{ padding:'9px 12px', textAlign:'center', color:C.muted }}>{m.action_count}</td>
                <td style={{ padding:'9px 12px', minWidth:80 }}>
                  {comp !== null ? (
                    <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                      <div style={{ flex:1, height:5, background:'#E2EBF3', borderRadius:3 }}>
                        <div style={{ height:'100%', width:`${comp}%`, borderRadius:3,
                          background: comp===100?C.green:comp>=50?C.teal:C.orange }} />
                      </div>
                      <span style={{ fontSize:10, color:C.muted }}>{comp}%</span>
                    </div>
                  ) : <span style={{ color:C.muted, fontSize:10 }}>—</span>}
                </td>
                <td style={{ padding:'9px 12px' }}>
                  {hasBlocker
                    ? <span style={{ fontSize:10, padding:'2px 8px', borderRadius:10,
                        background:`${C.orange}18`, color:C.orange, fontWeight:700 }}>⚠ Yes</span>
                    : <span style={{ fontSize:10, color:C.muted }}>✓ Clear</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {meetings.length === 0 && (
        <div style={{ padding:40, textAlign:'center', color:C.muted }}>No meetings match the current filters.</div>
      )}
    </div>
  );
}

// ── MEETING DETAIL DRAWER ────────────────────────────────────────
function MeetingDetail({ meeting, onClose }) {
  if (!meeting) return null;
  const cog = (() => { try { return JSON.parse(meeting.cognitive_balance||'[]'); } catch(e){ return []; }})();
  const enh = (() => { try { return JSON.parse(meeting.enhancements||'[]'); } catch(e){ return []; }})();
  const art = (() => { try { return JSON.parse(meeting.art_checks||'[]'); } catch(e){ return []; }})();

  const fieldStyle = { marginBottom:12 };
  const lbl = (t) => <div style={{ fontSize:10, fontWeight:700, color:C.muted, textTransform:'uppercase',
    letterSpacing:'.06em', marginBottom:4 }}>{t}</div>;
  const val = (v) => <div style={{ fontSize:13, color:C.navy }}>{v || '—'}</div>;
  const chip = (v, color) => (
    <span key={v} style={{ display:'inline-block', padding:'2px 8px', borderRadius:12,
      background:`${color}18`, color, fontSize:11, fontWeight:600, marginLeft:4, marginBottom:4 }}>{v}</span>
  );

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.4)', zIndex:300,
      display:'flex', justifyContent:'flex-end' }} onClick={onClose}>
      <div style={{ background:C.white, width:'min(600px,100vw)', height:'100vh', overflowY:'auto',
        boxShadow:'-8px 0 32px rgba(0,0,0,.15)', padding:0 }}
        onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ background:C.navy, padding:'18px 22px', display:'flex',
          justifyContent:'space-between', alignItems:'flex-start' }}>
          <div>
            <div style={{ color:C.gold, fontSize:10, fontWeight:700, letterSpacing:'.08em',
              textTransform:'uppercase', marginBottom:4 }}>{meeting.date} · {meeting.time||''}</div>
            <div style={{ color:'white', fontSize:16, fontWeight:800, lineHeight:1.3,
              maxWidth:440 }}>{meeting.objective}</div>
          </div>
          <button onClick={onClose} style={{ background:'rgba(255,255,255,.15)', border:'none',
            borderRadius:8, color:'white', width:32, height:32, cursor:'pointer', fontSize:18,
            display:'flex', alignItems:'center', justifyContent:'center' }}>×</button>
        </div>

        <div style={{ padding:'20px 22px' }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:16 }}>
            <div style={fieldStyle}>{lbl('Location')}{val(meeting.location)}</div>
            <div style={fieldStyle}>{lbl('Facilitator')}{val(meeting.facilitator_name)}</div>
            <div style={fieldStyle}>{lbl('Grade')}{val(meeting.grade)}</div>
            <div style={fieldStyle}>{lbl('Subject')}{val(meeting.subject)}</div>
            <div style={fieldStyle}>{lbl('Term')}{val(`Term ${meeting.term}`)}</div>
            <div style={fieldStyle}>{lbl('Milestone')}{val(meeting.milestone)}</div>
            <div style={fieldStyle}>{lbl('Capacity Hit')}{val(meeting.capacity_hit)}</div>
            <div style={fieldStyle}>{lbl('Exam Shift')}{val(meeting.exam_shifted)}</div>
          </div>

          {cog.length > 0 && (
            <div style={fieldStyle}>{lbl('Cognitive Balance')}<div>{cog.map(c=>chip(c,C.teal))}</div></div>
          )}
          {enh.length > 0 && (
            <div style={fieldStyle}>{lbl('Enhancements')}<div>{enh.map(c=>chip(c,C.purple))}</div></div>
          )}
          {art.length > 0 && (
            <div style={fieldStyle}>{lbl('Art Direction Checks')}<div>{art.map(c=>chip(c,C.gold))}</div></div>
          )}

          {meeting.lo_gaps && (
            <div style={fieldStyle}>{lbl('LO Gaps')}<div style={{ fontSize:13, color:C.navy, background:C.light, borderRadius:8, padding:'8px 12px' }}>{meeting.lo_gaps}</div></div>
          )}
          {meeting.blockers && (
            <div style={fieldStyle}>{lbl('Blockers')}<div style={{ fontSize:13, color:C.orange, background:`${C.orange}10`, borderRadius:8, padding:'8px 12px' }}>{meeting.blockers}</div></div>
          )}
          {meeting.discussion_notes && (
            <div style={fieldStyle}>{lbl('Discussion Notes')}<div style={{ fontSize:13, color:C.navy, background:C.light, borderRadius:8, padding:'10px 12px', lineHeight:1.6 }}>{meeting.discussion_notes}</div></div>
          )}

          {/* Attendees */}
          {meeting.attendees && meeting.attendees.length > 0 && (
            <div style={fieldStyle}>
              {lbl(`Attendees (${meeting.attendees.length})`)}
              <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                {meeting.attendees.map((a,i) => (
                  <span key={i} style={{ fontSize:11, padding:'3px 9px', borderRadius:6,
                    background:`${CHART_COLORS[a.role_col||0]}18`,
                    color:CHART_COLORS[a.role_col||0], border:`1px solid ${CHART_COLORS[a.role_col||0]}33` }}>
                    {a.member_name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Action items */}
          {meeting.actionItems && meeting.actionItems.length > 0 && (
            <div style={fieldStyle}>
              {lbl(`Action Items (${meeting.actionItems.length})`)}
              <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
                <thead><tr style={{ background:C.light }}>
                  {['Action','Owner','Deadline','Status'].map(h=>(
                    <th key={h} style={{ padding:'6px 8px', textAlign:'left', color:C.muted,
                      fontSize:10, fontWeight:700, textTransform:'uppercase', borderBottom:`1px solid ${C.border}` }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {meeting.actionItems.map((ai,i) => (
                    <tr key={i} style={{ borderBottom:`1px solid ${C.border}` }}>
                      <td style={{ padding:'7px 8px', color:C.navy }}>{ai.action}</td>
                      <td style={{ padding:'7px 8px', color:C.muted, fontSize:11 }}>{ai.owner}</td>
                      <td style={{ padding:'7px 8px', fontFamily:'monospace', fontSize:11, color:C.muted }}>{ai.deadline}</td>
                      <td style={{ padding:'7px 8px' }}>
                        <span style={{ fontSize:10, padding:'2px 7px', borderRadius:10, fontWeight:700,
                          background: ai.status==='Completed'?`${C.green}18`:`${C.orange}18`,
                          color: ai.status==='Completed'?C.green:C.orange }}>
                          {ai.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginTop:8 }}>
            <div style={fieldStyle}>{lbl('Next Meeting Date')}{val(meeting.next_date)}</div>
            <div style={fieldStyle}>{lbl('Next Meeting Focus')}{val(meeting.next_focus)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── MAIN COMPONENT ───────────────────────────────────────────────
export default function MeetingDashboard({ lang: propLang, onRegisterReload }) {
  const [tab, setTab] = useState('analytics');
  const [lang, setLang] = useState(propLang || 'en');
  useEffect(() => { if(propLang) setLang(propLang); }, [propLang]);
  const [filters, setFilters] = useState({});
  const [analytics, setAnalytics] = useState(null);
  const [meetings, setMeetings]   = useState([]);
  const [loading, setLoading]     = useState(false);
  const [selected, setSelected]   = useState(null);

  const activeFilterCount = Object.values(filters).filter(v => v && v !== '').length;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [anRes, mRes] = await Promise.all([
        getAnalytics(filters),
        getMeetings(filters),
      ]);
      setAnalytics(anRes.data);
      setMeetings(mRes.data);
    } catch(e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (onRegisterReload) onRegisterReload(load);
  }, [load, onRegisterReload]);

  const insights = useMemo(() => generateInsights(analytics, meetings), [analytics, meetings]);

  const insightColor = { danger:C.red, warning:C.orange, success:C.green, info:C.blue };

  const an = analytics;

  return (
    <div style={{ padding:24, fontFamily:'Cairo,sans-serif', direction:'rtl', minHeight:'100vh',
      background:C.light }}>

      {/* Page header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 }}>
        <div>
          <div style={{ fontSize:11, color:C.teal, fontWeight:700, letterSpacing:'.1em',
            textTransform:'uppercase', marginBottom:5 }}>Meeting Intelligence</div>
          <h1 style={{ margin:0, fontSize:24, fontWeight:900, color:C.navy }}>
            Meetings Analytics Dashboard
          </h1>
          <p style={{ margin:'4px 0 0', color:C.muted, fontSize:13 }}>
            {an ? `${an.kpis.total} meetings analysed` : 'Loading…'}
            {activeFilterCount > 0 && ` · ${activeFilterCount} filter${activeFilterCount>1?'s':''} active`}
          </p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          {['analytics','meetings','insights'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding:'8px 18px', borderRadius:8, border:'none', cursor:'pointer',
              fontFamily:'Cairo,sans-serif', fontSize:13, fontWeight:700,
              background: tab===t ? C.teal : C.white,
              color: tab===t ? 'white' : C.muted,
              boxShadow: tab===t ? '0 2px 8px rgba(10,126,140,.3)' : 'none',
              border: tab===t ? 'none' : `1px solid ${C.border}`,
            }}>
              {t==='analytics'?'📊 Analytics':t==='meetings'?'📋 All Meetings':'💡 Insights'}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <FiltersPanel filters={filters} setFilters={setFilters} onClear={() => setFilters({})} />

      {loading && (
        <div style={{ textAlign:'center', padding:40, color:C.muted }}>
          <div style={{ fontSize:24, marginBottom:8 }}>⏳</div>Loading data…
        </div>
      )}

      {/* ── ANALYTICS TAB ─────────────────────────────────────── */}
      {!loading && tab === 'analytics' && an && (
        <div>
          {/* KPI Row */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:12, marginBottom:20 }}>
            <KPI label="Total meetings"       value={an.kpis.total}           color={C.navy}   />
            <KPI label="Avg attendance"       value={an.kpis.avgAtt}          color={C.teal}   sub="people per meeting" />
            <KPI label="Avg action items"     value={an.kpis.avgAI}           color={C.blue}   sub="per meeting" />
            <KPI label="Open actions"         value={an.kpis.openAI}          color={C.orange} />
            <KPI label="Action completion"    value={`${an.kpis.aiCompletion}%`} color={an.kpis.aiCompletion>=70?C.green:C.orange} />
            <KPI label="Blocker rate"         value={`${an.kpis.blockerRate}%`}  color={an.kpis.blockerRate>=50?C.red:C.orange} sub={`${an.kpis.blockers} meetings`} />
            <KPI label="Exam pattern shifts"  value={an.kpis.examYes}         color={C.purple} sub={`${an.kpis.examRate}% of meetings`} />
            <KPI label="Capacity shortfalls"  value={an.kpis.capNo}           color={C.red}    sub={`+${an.kpis.capPart} partial`} />
          </div>

          {/* Charts row 1 — meetings over time + by objective */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="📅" title="Meetings over time" />
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={an.byMonth} margin={{ top:4, right:8, bottom:0, left:-20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F6" />
                  <XAxis dataKey="mo" tick={{ fontSize:11 }} />
                  <YAxis tick={{ fontSize:11 }} allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="n" name="Meetings" stroke={C.teal} strokeWidth={2} dot={{ r:4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>)}

            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="🎯" title="Meetings by objective" />
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={(an.byObj||[]).slice(0,8)} layout="vertical" margin={{ left:10, right:20, top:4, bottom:0 }}>
                  <XAxis type="number" tick={{ fontSize:10 }} />
                  <YAxis dataKey="objective" type="category" tick={{ fontSize:9, fontFamily:'Cairo,sans-serif' }} width={140} />
                  <Tooltip />
                  <Bar dataKey="n" name="Count" fill={C.teal} radius={[0,4,4,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>)}
          </div>

          {/* Charts row 2 — milestone + grade + subject */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16, marginBottom:16 }}>
            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="🔄" title="By milestone" />
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={an.byMile||[]} dataKey="n" nameKey="milestone" cx="50%" cy="50%"
                    outerRadius={65} label={({ milestone, n }) => `${milestone?.split('/')[0].trim()}: ${n}`}
                    labelLine style={{ fontSize:10 }}>
                    {(an.byMile||[]).map((_, i) => <Cell key={i} fill={CHART_COLORS[i%8]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>)}

            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="📚" title="By grade level" />
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={an.byGrade||[]} margin={{ top:4, right:8, bottom:30, left:-20 }}>
                  <XAxis dataKey="grade" tick={{ fontSize:9, angle:-30, textAnchor:'end' }} />
                  <YAxis tick={{ fontSize:10 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="n" name="Meetings" fill={C.blue} radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>)}

            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="🔬" title="By subject" />
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={an.bySubj||[]} dataKey="n" nameKey="subject" cx="50%" cy="50%"
                    outerRadius={65} label={({ subject, n }) => `${subject}: ${n}`}
                    labelLine style={{ fontSize:10 }}>
                    {(an.bySubj||[]).map((_, i) => <Cell key={i} fill={CHART_COLORS[i%8]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>)}
          </div>

          {/* Charts row 3 — cognitive + enhancements + section attendance */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16, marginBottom:16 }}>
            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="🧠" title="Cognitive balance flagged" sub="Across all meetings" />
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={an.byCog||[]} margin={{ top:4, right:8, bottom:30, left:-20 }}>
                  <XAxis dataKey="level" tick={{ fontSize:9, angle:-20, textAnchor:'end' }} />
                  <YAxis tick={{ fontSize:10 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="n" name="Times flagged" fill={C.purple} radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>)}

            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="📲" title="Digital enhancements requested" />
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={an.byEnh||[]} margin={{ top:4, right:8, bottom:10, left:-20 }}>
                  <XAxis dataKey="type" tick={{ fontSize:11 }} />
                  <YAxis tick={{ fontSize:10 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="n" name="Requests" fill={C.gold} radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>)}

            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="👥" title="Section attendance" sub="Appearances across meetings" />
              <div style={{ maxHeight:200, overflowY:'auto' }}>
                {(an.bySection||[]).map((s, i) => (
                  <div key={s.section} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                    <div style={{ fontSize:11, minWidth:110, color:C.navy, fontWeight:600 }}>{s.section}</div>
                    <div style={{ flex:1, height:7, background:'#E2EBF3', borderRadius:4, overflow:'hidden' }}>
                      <div style={{ height:'100%', width:`${Math.round(s.appearances/(an.bySection[0]?.appearances||1)*100)}%`,
                        background:CHART_COLORS[i%8], borderRadius:4 }} />
                    </div>
                    <div style={{ fontSize:11, color:C.muted, minWidth:28, textAlign:'right' }}>{s.appearances}</div>
                  </div>
                ))}
              </div>
            </div>)}
          </div>

          {/* Charts row 4 — top facilitators + action items + capacity */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16, marginBottom:16 }}>
            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="🎤" title="Top facilitators" />
              <div style={{ overflowY:'auto', maxHeight:200 }}>
                {(an.byFac||[]).slice(0,8).map((f, i) => (
                  <div key={f.facilitator_name} style={{ display:'flex', gap:8, alignItems:'center', marginBottom:8 }}>
                    <div style={{ width:20, height:20, borderRadius:10,
                      background:CHART_COLORS[i%8], color:'white', fontSize:10,
                      display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700,
                      flexShrink:0 }}>{i+1}</div>
                    <div style={{ flex:1, fontSize:12, color:C.navy }}>{f.facilitator_name}</div>
                    <div style={{ fontSize:13, fontWeight:800, color:CHART_COLORS[i%8],
                      fontFamily:'monospace' }}>{f.n}</div>
                  </div>
                ))}
              </div>
            </div>)}

            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="⚡" title="Top action item types" />
              <div style={{ overflowY:'auto', maxHeight:200 }}>
                {(an.byAI||[]).slice(0,8).map((a, i) => (
                  <div key={a.action} style={{ display:'flex', gap:8, alignItems:'center', marginBottom:8 }}>
                    <div style={{ flex:1, fontSize:11, color:C.navy }}>{a.action}</div>
                    <div style={{ fontSize:12, fontWeight:800, color:C.teal,
                      fontFamily:'monospace', minWidth:24, textAlign:'right' }}>{a.n}</div>
                  </div>
                ))}
              </div>
            </div>)}

            {card(<div style={{ padding:20 }}>
              <SectionTitle icon="📊" title="Capacity &amp; exam shifts" />
              <div style={{ marginBottom:12 }}>
                <div style={{ fontSize:11, fontWeight:700, color:C.muted,
                  textTransform:'uppercase', letterSpacing:'.05em', marginBottom:8 }}>Capacity targets</div>
                <ResponsiveContainer width="100%" height={90}>
                  <PieChart>
                    <Pie data={an.byCap||[]} dataKey="n" nameKey="capacity_hit"
                      cx="50%" cy="50%" outerRadius={40}
                      label={({ capacity_hit, n }) => `${capacity_hit}: ${n}`}
                      labelLine style={{ fontSize:10 }}>
                      {(an.byCap||[]).map((d,i)=><Cell key={i} fill={d.capacity_hit==='Yes'?C.green:d.capacity_hit==='No'?C.red:C.orange} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:C.muted,
                  textTransform:'uppercase', letterSpacing:'.05em', marginBottom:8 }}>Exam pattern shifted</div>
                <ResponsiveContainer width="100%" height={80}>
                  <PieChart>
                    <Pie data={an.byExam||[]} dataKey="n" nameKey="exam_shifted"
                      cx="50%" cy="50%" outerRadius={35}
                      label={({ exam_shifted, n }) => `${exam_shifted}: ${n}`}
                      labelLine style={{ fontSize:10 }}>
                      {(an.byExam||[]).map((d,i)=><Cell key={i} fill={d.exam_shifted==='Yes'?C.orange:C.green} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>)}
          </div>

          {/* Top owners of action items */}
          {card(<div style={{ padding:20 }}>
            <SectionTitle icon="👤" title="Action item ownership &amp; completion" sub="Top 10 owners by volume" />
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={an.topOwners||[]} margin={{ top:4, right:8, bottom:40, left:-10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F6" />
                <XAxis dataKey="owner" tick={{ fontSize:9, angle:-30, textAnchor:'end' }} />
                <YAxis tick={{ fontSize:10 }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize:11 }} />
                <Bar dataKey="n"    name="Total assigned" fill={C.blue}  radius={[3,3,0,0]} />
                <Bar dataKey="done" name="Completed"       fill={C.green} radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>, { marginBottom:16 })}

        </div>
      )}

      {/* ── MEETINGS TAB ──────────────────────────────────────── */}
      {!loading && tab === 'meetings' && (
        <div>
          <div style={{ marginBottom:12, fontSize:13, color:C.muted }}>
            {meetings.length} meetings · click any row for full details
          </div>
          <MeetingTable meetings={meetings} onSelect={m => {
            getMeetings({}).then(() => {});
            import('../api').then(api => api.getMeeting(m.id).then(r => setSelected(r.data)));
          }} />
          {selected && <MeetingDetail meeting={selected} onClose={() => setSelected(null)} />}
        </div>
      )}

      {/* ── INSIGHTS TAB ──────────────────────────────────────── */}
      {!loading && tab === 'insights' && (
        <div>
          {card(<div style={{ padding:24 }}>
            <SectionTitle icon="💡" title="Qualitative insights &amp; recommendations"
              sub={`${insights.length} insights generated from ${an?.kpis.total||0} meetings`} />
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {insights.map((ins, i) => (
                <div key={i} style={{ display:'flex', gap:14, padding:'14px 16px', borderRadius:10,
                  background: ins.level==='danger'?`${C.red}0D`:ins.level==='warning'?`${C.orange}0D`:ins.level==='success'?`${C.green}0D`:`${C.blue}0D`,
                  border:`1px solid ${insightColor[ins.level]}33` }}>
                  <div style={{ fontSize:20, flexShrink:0, marginTop:1 }}>
                    {ins.level==='danger'?'🚨':ins.level==='warning'?'⚠️':ins.level==='success'?'✅':'ℹ️'}
                  </div>
                  <div style={{ fontSize:13, color:C.navy, lineHeight:1.6 }}>{ins.text}</div>
                </div>
              ))}
            </div>
          </div>, { marginBottom:16 })}

          {/* Additional qualitative analysis */}
          {an && card(<div style={{ padding:24 }}>
            <SectionTitle icon="📖" title="Qualitative patterns" />
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
              <div>
                <div style={{ fontSize:12, fontWeight:700, color:C.navy, marginBottom:10,
                  paddingBottom:6, borderBottom:`1px solid ${C.border}` }}>🏆 High-performing patterns</div>
                {(an.byMonth||[]).length > 0 && (
                  <div style={{ marginBottom:10 }}>
                    <div style={{ fontSize:12, fontWeight:700, color:C.teal, marginBottom:4 }}>Meeting cadence</div>
                    <div style={{ fontSize:12, color:C.muted, lineHeight:1.6 }}>
                      {Math.round(an.kpis.total / Math.max((an.byMonth||[]).length, 1) * 10)/10} meetings/month on average.
                      {(an.byMonth||[]).length >= 3 ? ' Consistent meeting rhythm detected.' : ' Limited data for trend analysis.'}
                    </div>
                  </div>
                )}
                <div style={{ marginBottom:10 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:C.teal, marginBottom:4 }}>Best performing facilitator</div>
                  <div style={{ fontSize:12, color:C.muted, lineHeight:1.6 }}>
                    {(an.byFac||[])[0]?.facilitator_name || '—'} leads the most meetings ({(an.byFac||[])[0]?.n||0}).
                    Strong facilitator continuity signals institutional knowledge retention.
                  </div>
                </div>
                <div>
                  <div style={{ fontSize:12, fontWeight:700, color:C.teal, marginBottom:4 }}>Most engaged section</div>
                  <div style={{ fontSize:12, color:C.muted, lineHeight:1.6 }}>
                    {(an.bySection||[])[0]?.section || '—'} appears in {(an.bySection||[])[0]?.meetings||0} meetings
                    — consistent cross-functional representation.
                  </div>
                </div>
              </div>
              <div>
                <div style={{ fontSize:12, fontWeight:700, color:C.navy, marginBottom:10,
                  paddingBottom:6, borderBottom:`1px solid ${C.border}` }}>⚠️ Areas needing attention</div>
                <div style={{ marginBottom:10 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:C.orange, marginBottom:4 }}>Recurring blocker type</div>
                  <div style={{ fontSize:12, color:C.muted, lineHeight:1.6 }}>
                    Most common: "{(an.byBlocker||[]).find(b=>!b.blockers?.includes('No blockers'))?.blockers||'None identified'}".
                    Structural resolution recommended rather than per-meeting fixes.
                  </div>
                </div>
                <div style={{ marginBottom:10 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:C.orange, marginBottom:4 }}>Cognitive balance risk</div>
                  <div style={{ fontSize:12, color:C.muted, lineHeight:1.6 }}>
                    {(an.byCog||[]).find(c=>c.level==='Evaluating / Creating')
                      ? `"Evaluating / Creating" flagged ${(an.byCog||[]).find(c=>c.level==='Evaluating / Creating').n} times — higher-order thinking being addressed.`
                      : 'Higher-order cognitive levels (Evaluating/Creating) rarely mentioned. Risk of surface-level content design.'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize:12, fontWeight:700, color:C.orange, marginBottom:4 }}>Action item backlog risk</div>
                  <div style={{ fontSize:12, color:C.muted, lineHeight:1.6 }}>
                    {an.kpis.openAI} open action items across meetings. At current completion rate of {an.kpis.aiCompletion}%,
                    {an.kpis.aiCompletion >= 80 ? ' backlog is well-managed.' :
                     an.kpis.aiCompletion >= 50 ? ' moderate risk of carry-over to next cycle.' :
                     ' significant risk of chronic underdelivery.'}
                  </div>
                </div>
              </div>
            </div>
          </div>)}
        </div>
      )}
    </div>
  );
}
