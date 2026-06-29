// server/routes/meetings.js
const express = require('express');
const getDB   = require('../../database/db');
const auth    = require('../middleware/auth');
const router  = express.Router();
const { v4: uuid } = require('uuid');

// ── GET /api/meetings — list with rich filters ───────────────────
router.get('/', auth(), (req, res) => {
  const db = getDB();
  const { dateFrom, dateTo, term, grade, subject, milestone,
          facilitator, objective, capacity, exam, section,
          search, limit = 200 } = req.query;

  let sql = `
    SELECT m.*,
      (SELECT COUNT(*) FROM meeting_attendees WHERE meeting_id = m.id) AS attendee_count,
      (SELECT COUNT(*) FROM meeting_action_items WHERE meeting_id = m.id) AS action_count,
      (SELECT COUNT(*) FROM meeting_action_items WHERE meeting_id = m.id AND status = 'Completed') AS actions_done
    FROM meetings m WHERE 1=1`;
  const p = [];

  if (dateFrom)    { sql += ' AND m.date >= ?'; p.push(dateFrom); }
  if (dateTo)      { sql += ' AND m.date <= ?'; p.push(dateTo); }
  if (term)        { sql += ' AND m.term = ?';  p.push(Number(term)); }
  if (grade)       { sql += ' AND m.grade = ?'; p.push(grade); }
  if (subject)     { sql += ' AND m.subject = ?'; p.push(subject); }
  if (milestone)   { sql += ' AND m.milestone = ?'; p.push(milestone); }
  if (facilitator) { sql += ' AND m.facilitator_name LIKE ?'; p.push(`%${facilitator}%`); }
  if (objective)   { sql += ' AND m.objective = ?'; p.push(objective); }
  if (capacity)    { sql += ' AND m.capacity_hit = ?'; p.push(capacity); }
  if (exam)        { sql += ' AND m.exam_shifted = ?'; p.push(exam); }
  if (section) {
    sql += ` AND m.id IN (SELECT DISTINCT meeting_id FROM meeting_attendees WHERE section = ?)`;
    p.push(section);
  }
  if (search) {
    sql += ` AND (m.objective LIKE ? OR m.discussion_notes LIKE ? OR m.facilitator_name LIKE ? OR m.grade LIKE ? OR m.subject LIKE ?)`;
    const q = `%${search}%`;
    p.push(q, q, q, q, q);
  }

  sql += ' ORDER BY m.date DESC LIMIT ?';
  p.push(Number(limit));

  const meetings = db.prepare(sql).all(...p);
  res.json(meetings);
});

// ── GET /api/meetings/analytics — all KPIs ───────────────────────
router.get('/analytics', auth(), (req, res) => {
  const db = getDB();
  const { dateFrom, dateTo, term, grade, subject } = req.query;

  let base = 'FROM meetings m WHERE 1=1';
  const p = [];
  if (dateFrom) { base += ' AND m.date >= ?'; p.push(dateFrom); }
  if (dateTo)   { base += ' AND m.date <= ?'; p.push(dateTo); }
  if (term)     { base += ' AND m.term = ?';  p.push(Number(term)); }
  if (grade)    { base += ' AND m.grade = ?'; p.push(grade); }
  if (subject)  { base += ' AND m.subject = ?'; p.push(subject); }

  const total     = db.prepare(`SELECT COUNT(*) as n ${base}`).get(...p).n;
  const avgAtt    = db.prepare(`SELECT AVG(a.cnt) as v FROM (SELECT COUNT(*) cnt FROM meeting_attendees att INNER JOIN meetings m ON m.id=att.meeting_id ${base.replace('FROM meetings m','FROM meetings m')} GROUP BY att.meeting_id) a`).get(...p).v || 0;
  const avgAI     = db.prepare(`SELECT AVG(a.cnt) as v FROM (SELECT COUNT(*) cnt FROM meeting_action_items ai INNER JOIN meetings m ON m.id=ai.meeting_id ${base} GROUP BY ai.meeting_id) a`).get(...p).v || 0;
  const openAI    = db.prepare(`SELECT COUNT(*) n FROM meeting_action_items ai INNER JOIN meetings m ON m.id=ai.meeting_id ${base} AND ai.status='Open'`).get(...p).n;
  const doneAI    = db.prepare(`SELECT COUNT(*) n FROM meeting_action_items ai INNER JOIN meetings m ON m.id=ai.meeting_id ${base} AND ai.status='Completed'`).get(...p).n;
  const examYes   = db.prepare(`SELECT COUNT(*) n ${base} AND m.exam_shifted='Yes'`).get(...p).n;
  const capNo     = db.prepare(`SELECT COUNT(*) n ${base} AND m.capacity_hit='No'`).get(...p).n;
  const capPart   = db.prepare(`SELECT COUNT(*) n ${base} AND m.capacity_hit='Partial'`).get(...p).n;
  const blockers  = db.prepare(`SELECT COUNT(*) n ${base} AND m.blockers NOT LIKE '%No blockers%'`).get(...p).n;

  const byMonth   = db.prepare(`SELECT strftime('%Y-%m', m.date) mo, COUNT(*) n ${base} GROUP BY mo ORDER BY mo`).all(...p);
  const byObj     = db.prepare(`SELECT m.objective, COUNT(*) n ${base} GROUP BY m.objective ORDER BY n DESC`).all(...p);
  const byMile    = db.prepare(`SELECT m.milestone, COUNT(*) n ${base} GROUP BY m.milestone ORDER BY n DESC`).all(...p);
  const byGrade   = db.prepare(`SELECT m.grade, COUNT(*) n ${base} GROUP BY m.grade ORDER BY n DESC`).all(...p);
  const bySubj    = db.prepare(`SELECT m.subject, COUNT(*) n ${base} GROUP BY m.subject ORDER BY n DESC`).all(...p);
  const byFac     = db.prepare(`SELECT m.facilitator_name, COUNT(*) n ${base} GROUP BY m.facilitator_name ORDER BY n DESC LIMIT 10`).all(...p);
  const byLoc     = db.prepare(`SELECT m.location, COUNT(*) n ${base} GROUP BY m.location ORDER BY n DESC`).all(...p);
  const byTerm    = db.prepare(`SELECT m.term, COUNT(*) n ${base} GROUP BY m.term ORDER BY m.term`).all(...p);
  const byCap     = db.prepare(`SELECT m.capacity_hit, COUNT(*) n ${base} GROUP BY m.capacity_hit`).all(...p);
  const byExam    = db.prepare(`SELECT m.exam_shifted, COUNT(*) n ${base} GROUP BY m.exam_shifted`).all(...p);
  const byBlocker = db.prepare(`SELECT m.blockers, COUNT(*) n ${base} GROUP BY m.blockers ORDER BY n DESC`).all(...p);
  const bySection = db.prepare(`SELECT att.section, COUNT(DISTINCT att.meeting_id) meetings, COUNT(*) appearances FROM meeting_attendees att INNER JOIN meetings m ON m.id=att.meeting_id ${base} GROUP BY att.section ORDER BY appearances DESC`).all(...p);
  const topOwners = db.prepare(`SELECT ai.owner, COUNT(*) n, SUM(ai.status='Completed') done FROM meeting_action_items ai INNER JOIN meetings m ON m.id=ai.meeting_id ${base} GROUP BY ai.owner ORDER BY n DESC LIMIT 10`).all(...p);
  const byAI      = db.prepare(`SELECT ai.action, COUNT(*) n FROM meeting_action_items ai INNER JOIN meetings m ON m.id=ai.meeting_id ${base} GROUP BY ai.action ORDER BY n DESC`).all(...p);

  // Cognitive balance aggregation
  const cogRaw = db.prepare(`SELECT m.cognitive_balance ${base} AND m.cognitive_balance IS NOT NULL`).all(...p);
  const cogCount = {};
  cogRaw.forEach(r => {
    try {
      JSON.parse(r.cognitive_balance || '[]').forEach(c => { cogCount[c] = (cogCount[c]||0)+1; });
    } catch(e){}
  });
  const byCog = Object.entries(cogCount).map(([k,v])=>({level:k,n:v})).sort((a,b)=>b.n-a.n);

  // Enhancement aggregation
  const enhRaw = db.prepare(`SELECT m.enhancements ${base} AND m.enhancements IS NOT NULL`).all(...p);
  const enhCount = {};
  enhRaw.forEach(r => {
    try {
      JSON.parse(r.enhancements || '[]').forEach(e => { enhCount[e] = (enhCount[e]||0)+1; });
    } catch(e){}
  });
  const byEnh = Object.entries(enhCount).map(([k,v])=>({type:k,n:v})).sort((a,b)=>b.n-a.n);

  res.json({
    kpis:{ total, avgAtt:Math.round(avgAtt*10)/10, avgAI:Math.round(avgAI*10)/10,
           openAI, doneAI, aiCompletion: doneAI+openAI>0?Math.round(doneAI/(doneAI+openAI)*100):0,
           examYes, capNo, capPart, blockers,
           blockerRate: total>0?Math.round(blockers/total*100):0,
           examRate:    total>0?Math.round(examYes/total*100):0 },
    byMonth, byObj, byMile, byGrade, bySubj, byFac, byLoc, byTerm,
    byCap, byExam, byBlocker, bySection, topOwners, byAI, byCog, byEnh,
  });
});

// ── GET /api/meetings/:id ────────────────────────────────────────
router.get('/:id', auth(), (req, res) => {
  const db = getDB();
  const m  = db.prepare('SELECT * FROM meetings WHERE id = ?').get(req.params.id);
  if (!m) return res.status(404).json({ error: 'الاجتماع غير موجود' });
  const attendees   = db.prepare('SELECT * FROM meeting_attendees WHERE meeting_id = ? ORDER BY role_col, rowid').all(m.id);
  const actionItems = db.prepare('SELECT * FROM meeting_action_items WHERE meeting_id = ? ORDER BY rowid').all(m.id);
  res.json({ ...m, attendees, actionItems });
});

// ── POST /api/meetings ───────────────────────────────────────────
router.post('/', auth(), (req, res) => {
  const db = getDB();
  const { attendees = [], actionItems = [], ...fields } = req.body;
  const id = uuid();

  const cols = ['id','date','time','location','objective','facilitator_name','term','grade','subject',
    'milestone','capacity_hit','exam_shifted','lo_gaps','blockers','freelancer_notes','exam_notes',
    'art_corrections','discussion_notes','next_date','next_focus','cognitive_balance',
    'enhancements','art_checks','ptd_checks','lang','created_by'];

  const vals = [id, fields.date||null, fields.time||null, fields.location||null,
    fields.objective||null, fields.facilitator_name||null, fields.term||1,
    fields.grade||null, fields.subject||null, fields.milestone||null,
    fields.capacity_hit||null, fields.exam_shifted||null,
    fields.lo_gaps||null, fields.blockers||null, fields.freelancer_notes||null,
    fields.exam_notes||null, fields.art_corrections||null, fields.discussion_notes||null,
    fields.next_date||null, fields.next_focus||null,
    typeof fields.cognitive_balance === 'object' ? JSON.stringify(fields.cognitive_balance) : fields.cognitive_balance||null,
    typeof fields.enhancements === 'object' ? JSON.stringify(fields.enhancements) : fields.enhancements||null,
    typeof fields.art_checks === 'object' ? JSON.stringify(fields.art_checks) : fields.art_checks||null,
    typeof fields.ptd_checks === 'object' ? JSON.stringify(fields.ptd_checks) : fields.ptd_checks||null,
    fields.lang||'en', req.user.id];

  const iA  = db.prepare('INSERT INTO meeting_attendees (id,meeting_id,member_name,section,role_col) VALUES (?,?,?,?,?)');
  const iAI = db.prepare('INSERT INTO meeting_action_items (id,meeting_id,action,owner,deadline,status) VALUES (?,?,?,?,?,?)');

  db.transaction(() => {
    db.prepare(`INSERT INTO meetings (${cols.join(',')}) VALUES (${cols.map(()=>'?').join(',')})`).run(...vals);
    attendees.forEach(a => iA.run(uuid(), id, a.name, a.section||null, a.role_col||0));
    actionItems.forEach(ai => iAI.run(uuid(), id, ai.action, ai.owner||null, ai.deadline||null, ai.status||'Open'));
  })();

  const saved = db.prepare('SELECT * FROM meetings WHERE id = ?').get(id);
  res.status(201).json(saved);
});

// ── PUT /api/meetings/:id ────────────────────────────────────────
router.put('/:id', auth(), (req, res) => {
  const db = getDB();
  if (!db.prepare('SELECT id FROM meetings WHERE id = ?').get(req.params.id))
    return res.status(404).json({ error: 'الاجتماع غير موجود' });

  const { attendees, actionItems, ...fields } = req.body;

  db.prepare(`UPDATE meetings SET
    date=COALESCE(?,date), time=COALESCE(?,time), location=COALESCE(?,location),
    objective=COALESCE(?,objective), facilitator_name=COALESCE(?,facilitator_name),
    term=COALESCE(?,term), grade=COALESCE(?,grade), subject=COALESCE(?,subject),
    milestone=COALESCE(?,milestone), capacity_hit=COALESCE(?,capacity_hit),
    exam_shifted=COALESCE(?,exam_shifted), lo_gaps=COALESCE(?,lo_gaps),
    blockers=COALESCE(?,blockers), discussion_notes=COALESCE(?,discussion_notes),
    next_date=COALESCE(?,next_date), next_focus=COALESCE(?,next_focus),
    cognitive_balance=COALESCE(?,cognitive_balance),
    updated_at=datetime('now') WHERE id=?`)
    .run(fields.date||null, fields.time||null, fields.location||null,
      fields.objective||null, fields.facilitator_name||null, fields.term||null,
      fields.grade||null, fields.subject||null, fields.milestone||null,
      fields.capacity_hit||null, fields.exam_shifted||null, fields.lo_gaps||null,
      fields.blockers||null, fields.discussion_notes||null,
      fields.next_date||null, fields.next_focus||null,
      typeof fields.cognitive_balance==='object'?JSON.stringify(fields.cognitive_balance):fields.cognitive_balance||null,
      req.params.id);

  if (attendees) {
    db.prepare('DELETE FROM meeting_attendees WHERE meeting_id = ?').run(req.params.id);
    const iA = db.prepare('INSERT INTO meeting_attendees (id,meeting_id,member_name,section,role_col) VALUES (?,?,?,?,?)');
    attendees.forEach(a => iA.run(uuid(), req.params.id, a.name, a.section||null, a.role_col||0));
  }
  if (actionItems) {
    db.prepare('DELETE FROM meeting_action_items WHERE meeting_id = ?').run(req.params.id);
    const iAI = db.prepare('INSERT INTO meeting_action_items (id,meeting_id,action,owner,deadline,status) VALUES (?,?,?,?,?,?)');
    actionItems.forEach(ai => iAI.run(uuid(), req.params.id, ai.action, ai.owner||null, ai.deadline||null, ai.status||'Open'));
  }

  res.json(db.prepare('SELECT * FROM meetings WHERE id = ?').get(req.params.id));
});

// ── DELETE /api/meetings/:id ─────────────────────────────────────
router.delete('/:id', auth('admin'), (req, res) => {
  const db = getDB();
  if (!db.prepare('SELECT id FROM meetings WHERE id = ?').get(req.params.id))
    return res.status(404).json({ error: 'الاجتماع غير موجود' });
  db.prepare('DELETE FROM meetings WHERE id = ?').run(req.params.id);
  res.json({ message: 'تم حذف الاجتماع' });
});

module.exports = router;
