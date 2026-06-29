// client/src/pages/MeetingForm.jsx
// Full bilingual meeting form that saves to the database
import { useState, useEffect } from 'react';
import { createMeeting, getMembers } from '../api';

const C = { navy:'#0D2137',teal:'#0A7E8C',blue:'#1A4A7A',green:'#1A7A4A',
  gold:'#C9940A',red:'#8C1A1A',light:'#F0F4F8',border:'#D0DDE8',muted:'#8FA8C0',white:'#FFFFFF' };

const T = {
  en: {
    title:'Content Sector Portfolio & Strategy Meeting Sheet',
    sub:'Strategic notes & action items',
    saved:'Meeting saved successfully!',
    saving:'Saving…',
    save:'Save Meeting',
    sections:['Meeting details','Attendance','Curriculum & LO','Production Pipeline',
      'Print-to-Digital & External Resources','Assessment & Art Direction','Discussion Notes','Action Items','Next Sync & Sign-off'],
  },
  ar: {
    title:'محضر اجتماع محفظة قطاع المحتوى والاستراتيجية',
    sub:'ملاحظات استراتيجية وبنود العمل',
    saved:'تم حفظ الاجتماع بنجاح!',
    saving:'جارٍ الحفظ…',
    save:'حفظ الاجتماع',
  }
};

const SECS = ['Arabic','English','Math','Science','Social Studies','ICT','Religion','Discover','Art Direction','Content','Content Coordination Office','Licenses','Ministerial relations'];

const pillStyle = (on) => ({
  display:'inline-flex', alignItems:'center', gap:5, padding:'5px 12px',
  borderRadius:20, border:`1.5px solid ${on?C.teal:C.border}`,
  background: on ? `${C.teal}18` : C.white,
  color: on ? C.teal : C.muted,
  cursor:'pointer', fontSize:12, fontWeight:500, userSelect:'none', transition:'all .12s',
});
const inputStyle = {
  width:'100%', padding:'8px 11px', border:`1.5px solid ${C.border}`, borderRadius:8,
  fontFamily:'Cairo,sans-serif', fontSize:13, color:C.navy, background:C.white,
  outline:'none', boxSizing:'border-box',
};
const selStyle = { ...inputStyle };
const lblStyle = {
  display:'block', fontSize:10, fontWeight:700, color:C.muted,
  textTransform:'uppercase', letterSpacing:'.06em', marginBottom:5,
};

export default function MeetingForm({ lang: propLang, onSaved }) {
  const [lang, setLang] = useState(propLang || 'en');
  useEffect(() => { if(propLang) setLang(propLang); }, [propLang]);
  const [members, setMembers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);

  const [form, setForm] = useState({
    date:'', time:'', location:'', objective:'', facilitator_name:'', term:1,
    grade:'', subject:'', milestone:'', capacity_hit:'', exam_shifted:'',
    lo_gaps:'', blockers:'', freelancer_notes:'', exam_notes:'', art_corrections:'',
    discussion_notes:'', next_date:'', next_focus:'', lang:'en',
    cognitive_balance:[], enhancements:[], art_checks:[], ptd_checks:[],
    attendees:[], actionItems:[],
  });

  useEffect(() => {
    getMembers().then(r => setMembers(r.data || [])).catch(() => {});
  }, []);

  const s = (k,v) => setForm(f => ({ ...f, [k]:v }));
  const toggleArr = (k,v) => setForm(f => ({
    ...f, [k]: f[k].includes(v) ? f[k].filter(x=>x!==v) : [...f[k],v]
  }));

  // Attendance helpers
  const addAttRow = (col) => setForm(f => ({
    ...f, attendees: [...f.attendees, { name:'', section:'', role_col:col }]
  }));
  const updAtt = (idx, key, val) => setForm(f => {
    const a = [...f.attendees]; a[idx] = { ...a[idx], [key]:val }; return { ...f, attendees:a };
  });
  const delAtt = (idx) => setForm(f => ({ ...f, attendees: f.attendees.filter((_,i)=>i!==idx) }));

  const membersBySection = (sec) => {
    if (!sec) return members;
    return members.filter(m => {
      const sMap = { Arabic:'Arabic', English:'English', Math:'Math', Mathematics:'Math',
        Science:'Science', 'Social Studies':'Social Studies', ICT:'ICT', Religion:'Religion',
        Discover:'Discover', 'Art Direction':'Art Direction', Content:'Content',
        'Content Coordination Office':'Content Coordination Office', Licenses:'Licenses', 'Ministerial relations':'Ministerial relations' };
      return m.section_en === sec || m.section_en === sMap[sec];
    });
  };

  // Action items helpers
  const [actionCount, setActionCount] = useState(0);
  const addAction = () => {
    setActionCount(c => c+1);
    setForm(f => ({ ...f, actionItems:[...f.actionItems,{ action:'', owner:'', deadline:'', status:'Open' }] }));
  };
  const updAI = (idx, key, val) => setForm(f => {
    const a = [...f.actionItems]; a[idx]={...a[idx],[key]:val}; return {...f,actionItems:a};
  });
  const delAI = (idx) => setForm(f => ({ ...f, actionItems:f.actionItems.filter((_,i)=>i!==idx) }));

  useEffect(() => {
    if (form.actionItems.length === 0) addAction();
  }, []);

  const submit = async () => {
    if (!form.date) { alert(lang==='ar'?'التاريخ مطلوب':'Date is required'); return; }
    setSaving(true);
    try {
      await createMeeting({ ...form, lang });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      if (onSaved) onSaved();
    } catch(e) {
      alert(lang==='ar'?'خطأ في الحفظ':'Error saving meeting');
    } finally {
      setSaving(false);
    }
  };

  const isAr = lang === 'ar';
  const dir  = isAr ? 'rtl' : 'ltr';
  const t    = T[lang];

  const cardSection = (icon, titleEn, titleAr, children) => (
    <div style={{ background:C.white, borderRadius:12, border:`1px solid ${C.border}`,
      boxShadow:'0 1px 6px rgba(0,0,0,.05)', marginBottom:16, overflow:'hidden' }}>
      <div style={{ background:C.navy, padding:'10px 18px', display:'flex', alignItems:'center', gap:8 }}>
        <span style={{ fontSize:16 }}>{icon}</span>
        <span style={{ color:'white', fontWeight:700, fontSize:13 }}>{isAr ? titleAr : titleEn}</span>
      </div>
      <div style={{ padding:18 }}>{children}</div>
    </div>
  );

  const pills = (key, opts, isRadio=false) => (
    <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginTop:4 }}>
      {opts.map(([val, enL, arL]) => {
        const on = isRadio ? form[key]===val : form[key]?.includes(val);
        return (
          <label key={val} style={pillStyle(on)} onClick={() =>
            isRadio ? s(key, val) : toggleArr(key, val)}>
            <span style={{ width:7, height:7, borderRadius:'50%',
              border:`1.5px solid ${on?C.teal:C.border}`, background:on?C.teal:'transparent', flexShrink:0 }} />
            {isAr ? arL : enL}
          </label>
        );
      })}</div>
  );

  const AttCol = ({ col, labelEn, labelAr }) => {
    const rows = form.attendees.filter(a => a.role_col === col);
    const baseIdx = form.attendees.findIndex(a => a.role_col === col);
    return (
      <div style={{ flex:1, minWidth:0, borderRight: col<2?`1px solid ${C.border}`:'none' }}>
        <div style={{ background:`${C.teal}12`, padding:'7px 12px', fontSize:11, fontWeight:700,
          color:C.teal, textAlign:'center', borderBottom:`1px solid ${C.border}` }}>
          {isAr ? labelAr : labelEn}
        </div>
        {form.attendees.map((a, idx) => a.role_col !== col ? null : (
          <div key={idx} style={{ padding:'4px 6px', borderBottom:`0.5px solid ${C.border}`,
            display:'flex', gap:4, alignItems:'center' }}>
            <select style={{ ...selStyle, padding:'3px 5px', fontSize:11, flex:'0 0 100px' }}
              value={a.section} onChange={e => updAtt(idx,'section',e.target.value)}>
              <option value="">{isAr?'القسم':'Section'}</option>
              {SECS.map(sec => <option key={sec} value={sec}>{sec}</option>)}
            </select>
            <select style={{ ...selStyle, padding:'3px 5px', fontSize:11, flex:1 }}
              value={a.name} onChange={e => updAtt(idx,'name',e.target.value)}>
              <option value="">{isAr?'— الاسم —':'— Name —'}</option>
              {membersBySection(a.section).map(m => (
                <option key={m.id} value={m.name}>{m.name_ar||m.name}</option>
              ))}
              <option value="OTHER">{isAr?'أخرى':'OTHER'}</option>
            </select>
            {a.name === 'OTHER' && (
              <input type="text" style={{ ...inputStyle, padding:'3px 7px', fontSize:11, flex:1 }}
                placeholder={isAr?'اكتب الاسم…':'Type name…'}
                onChange={e => updAtt(idx,'name',e.target.value)} />
            )}
            <button onClick={() => delAtt(idx)} style={{ background:'none', border:'none',
              cursor:'pointer', color:'#ccc', fontSize:14, padding:'2px 3px',
              flexShrink:0, lineHeight:1 }}>×</button>
          </div>
        ))}
        <button onClick={() => addAttRow(col)} style={{ background:'none', border:'none',
          padding:'6px 12px', cursor:'pointer', color:C.teal, fontSize:12,
          fontFamily:'Cairo,sans-serif', width:'100%', textAlign:'center' }}>
          + {isAr?'إضافة':'Add'}
        </button>
      </div>
    );
  };

  return (
    <div style={{ fontFamily:'Cairo,sans-serif', direction:dir, minHeight:'100vh', background:C.light, padding:0 }}>
      {/* Topbar */}
      <div style={{ background:C.navy, padding:'12px 22px', display:'flex',
        alignItems:'center', justifyContent:'space-between', position:'sticky', top:0, zIndex:50 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:32, height:32, background:C.gold, borderRadius:7,
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:17 }}>📚</div>
          <div>
            <div style={{ color:'white', fontWeight:700, fontSize:14 }}>
              {isAr?'سلاح التلميذ':'Selah El Telmeez'}
            </div>
            <div style={{ color:C.muted, fontSize:10 }}>{t.title}</div>
          </div>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          {saved && <span style={{ background:C.green, color:'white', borderRadius:7,
            padding:'5px 14px', fontSize:12, fontWeight:700 }}>✓ {t.saved}</span>}
          <button onClick={() => setLang(l => l==='en'?'ar':'en')}
            style={{ background:'rgba(255,255,255,.12)', border:`1px solid rgba(255,255,255,.2)`,
              borderRadius:8, padding:'6px 14px', color:'white', fontFamily:'Cairo,sans-serif',
              fontSize:12, cursor:'pointer' }}>
            🌐 {isAr?'English':'العربية'}
          </button>
          <button onClick={submit} disabled={saving}
            style={{ background:saving?C.muted:C.teal, border:'none', borderRadius:8,
              padding:'7px 18px', color:'white', fontFamily:'Cairo,sans-serif',
              fontSize:13, fontWeight:700, cursor:saving?'not-allowed':'pointer' }}>
            {saving ? t.saving : t.save}
          </button>
        </div>
      </div>

      <div style={{ maxWidth:1000, margin:'0 auto', padding:'22px 18px 50px' }}>

        {/* Meeting details */}
        {cardSection('📋','Meeting details','تفاصيل الاجتماع',
          <div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:12 }}>
              <div><label style={lblStyle}>{isAr?'التاريخ':'Date'} *</label>
                <input type="date" value={form.date} onChange={e=>s('date',e.target.value)} style={inputStyle}/></div>
              <div><label style={lblStyle}>{isAr?'الوقت':'Time'}</label>
                <input type="time" value={form.time} onChange={e=>s('time',e.target.value)} style={{...inputStyle,fontFamily:'monospace'}}/></div>
              <div><label style={lblStyle}>{isAr?'المكان':'Location'}</label>
                <select value={form.location} onChange={e=>s('location',e.target.value)} style={selStyle}>
                  <option value="">{isAr?'— اختر —':'— Select —'}</option>
                  {[['Main Conference Room','قاعة المؤتمرات الرئيسية'],['Board Room','قاعة مجلس الإدارة'],
                    ['Content Sector Office','مكتب قطاع المحتوى'],['Meeting Room A','غرفة الاجتماعات أ'],
                    ['Meeting Room B','غرفة الاجتماعات ب'],['Online / Remote','عبر الإنترنت']].map(([e,a])=>(
                    <option key={e} value={e}>{isAr?a:e}</option>))}
                  <option value="OTHER">{isAr?'أخرى':'OTHER'}</option>
                </select>
              </div>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <div><label style={lblStyle}>{isAr?'هدف الاجتماع':'Meeting objective'}</label>
                <select value={form.objective} onChange={e=>s('objective',e.target.value)} style={selStyle}>
                  <option value="">{isAr?'— اختر —':'— Select —'}</option>
                  {[['Sprint planning & milestone review','تخطيط السبرينت ومراجعة المراحل'],
                    ['Content quality review session','جلسة مراجعة جودة المحتوى'],
                    ['LO alignment with Ministry blueprint','مواءمة نواتج التعلم مع الخطة الوزارية'],
                    ['Production pipeline status update','تحديث حالة خط الإنتاج'],
                    ['Phase gate approval meeting','اجتماع اعتماد بوابة المرحلة'],
                    ['Design & art direction review','مراجعة التصميم والإخراج الفني'],
                    ['Exam bank & assessment review','مراجعة بنك الأسئلة والتقييم'],
                    ['Cross-team stakeholder sync','مزامنة أصحاب المصلحة'],
                    ['Emergency blocker resolution','حل العوائق الطارئة'],
                    ['End-of-phase retrospective','مراجعة نهاية المرحلة']].map(([e,a])=>(
                    <option key={e} value={e}>{isAr?a:e}</option>))}
                  <option value="OTHER">{isAr?'أخرى':'OTHER'}</option>
                </select>
              </div>
              <div><label style={lblStyle}>{isAr?'المُيسِّر':'Facilitator'}</label>
                <select value={form.facilitator_name} onChange={e=>s('facilitator_name',e.target.value)} style={selStyle}>
                  <option value="">{isAr?'— اختر —':'— Select —'}</option>
                  {members.map(m=><option key={m.id} value={m.name}>{m.name_ar||m.name}</option>)}
                  <option value="OTHER">{isAr?'أخرى':'OTHER'}</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Attendance */}
        {cardSection('👥','Attendance','الحضور',
          <div style={{ border:`1px solid ${C.border}`, borderRadius:8, overflow:'hidden' }}>
            <div style={{ display:'flex' }}>
              <AttCol col={0} labelEn="Academic content & SMEs" labelAr="المحتوى الأكاديمي والخبراء" />
              <AttCol col={1} labelEn="Graphic design & layout" labelAr="التصميم والإخراج الفني" />
              <AttCol col={2} labelEn="Review & QA" labelAr="المراجعة وضمان الجودة" />
            </div>
          </div>
        )}

        {/* Curriculum */}
        {cardSection('🗺️','1. Curriculum framework & LO alignment','١. إطار المنهج ومواءمة نواتج التعلم',
          <div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12, marginBottom:12 }}>
              <div><label style={lblStyle}>{isAr?'الصف الدراسي':'Grade level'}</label>
                <select value={form.grade} onChange={e=>s('grade',e.target.value)} style={selStyle}>
                  <option value="">{isAr?'— اختر —':'— Select —'}</option>
                  {['Grade 1 (Primary)','Grade 2 (Primary)','Grade 3 (Primary)','Grade 4 (Primary)',
                    'Grade 5 (Primary)','Grade 6 (Primary)','Grade 7 (Prep)','Grade 8 (Prep)',
                    'Grade 9 (Prep)','Grade 10 (Secondary)','Grade 11 (Secondary)','Grade 12 (Secondary)',
                    'Multiple grades'].map(g=><option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div><label style={lblStyle}>{isAr?'المادة':'Subject'}</label>
                <select value={form.subject} onChange={e=>s('subject',e.target.value)} style={selStyle}>
                  <option value="">{isAr?'— اختر —':'— Select —'}</option>
                  {['Arabic','English','Mathematics','Science','Social Studies','Religion','ICT','All subjects']
                    .map(x=><option key={x} value={x}>{x}</option>)}
                </select>
              </div>
              <div><label style={lblStyle}>{isAr?'الفصل الدراسي':'Term'}</label>
                {pills('term',[['1','Term 1','الفصل الأول'],['2','Term 2','الفصل الثاني']],true)}
              </div>
            </div>
            <div style={{ marginBottom:12 }}>
              <label style={lblStyle}>{isAr?'فجوات نواتج التعلم':'LO gaps / blueprint updates'}</label>
              <select value={form.lo_gaps} onChange={e=>s('lo_gaps',e.target.value)} style={{...selStyle,marginBottom:6}}>
                <option value="">{isAr?'— اختر —':'— Select —'}</option>
                {[['New LO added by Ministry circular','ناتج تعلم جديد بموجب التعميم الوزاري'],
                  ['LO removed / deprecated','ناتج تعلم محذوف / ملغى'],
                  ['Cognitive level rebalancing required','مطلوب إعادة توازن المستويات المعرفية'],
                  ["Bloom's taxonomy coverage gap","فجوة في تغطية تصنيف بلوم"],
                  ['No changes — blueprint stable','لا تغييرات — الخطة مستقرة'],
                  ['OTHER','أخرى']].map(([e,a])=><option key={e} value={e}>{isAr?a:e}</option>)}
              </select>
              <textarea value={form.lo_gaps_notes||''} onChange={e=>s('lo_gaps_notes',e.target.value)}
                placeholder={isAr?'ملاحظات إضافية…':'Additional notes…'}
                rows={2} style={{...inputStyle,resize:'vertical'}}/>
            </div>
            <div><label style={lblStyle}>{isAr?'فحص التوازن المعرفي (بلوم)':'Cognitive balance check'}</label>
              {pills('cognitive_balance',[
                ['Remembering / Understanding','Remembering / Understanding','التذكر / الفهم'],
                ['Applying / Analyzing','Applying / Analyzing','التطبيق / التحليل'],
                ['Evaluating / Creating','Evaluating / Creating','التقييم / الإبداع'],
              ])}
            </div>
          </div>
        )}

        {/* Pipeline */}
        {cardSection('🔄','2. Production pipeline','٢. خط الإنتاج',
          <div>
            <div style={{ marginBottom:12 }}>
              <label style={lblStyle}>{isAr?'المرحلة الحالية':'Current milestone'}</label>
              {pills('milestone',[
                ['Concept / Drafting','Concept / Drafting','المفهوم / الصياغة'],
                ['Scientific review','Scientific review','المراجعة العلمية'],
                ['Layout & design','Layout & design','التنسيق والتصميم'],
                ['Final sign-off','Final sign-off','الاعتماد النهائي'],
              ], true)}
            </div>
            <div>
              <label style={lblStyle}>{isAr?'العوائق الحرجة':'Critical blockers'}</label>
              <select value={form.blockers} onChange={e=>s('blockers',e.target.value)} style={{...selStyle,marginBottom:6}}>
                <option value="">{isAr?'— اختر —':'— Select —'}</option>
                {[['Awaiting SME review & sign-off','في انتظار مراجعة الخبير'],
                  ['Layout bottleneck — capacity issue','اختناق التنسيق — طاقة'],
                  ['Illustration / diagram pending','رسوم في الانتظار'],
                  ['Ministry approval delayed','تأخر اعتماد الوزارة'],
                  ['No blockers — on track','لا عوائق'],
                  ['OTHER','أخرى']].map(([e,a])=><option key={e} value={e}>{isAr?a:e}</option>)}
              </select>
              <textarea value={form.blockers_notes||''} onChange={e=>s('blockers_notes',e.target.value)}
                placeholder={isAr?'تفاصيل…':'Details…'} rows={2} style={{...inputStyle,resize:'vertical'}}/>
            </div>
          </div>
        )}

        {/* Bridge + External */}
        {cardSection('🖨️','3 & 4. Print-to-Digital & External Resources','٣ و ٤. الطباعة إلى الرقمي والموارد الخارجية',
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            <div>
              <label style={lblStyle}>{isAr?'رموز QR والتزامن':'QR & sync status'}</label>
              {pills('ptd_checks',[
                ['QR codes mapped','QR codes mapped','تم ربط رموز QR'],
                ['Question ID synced','Question ID synced','تزامن معرّف الأسئلة'],
              ])}
              <div style={{ marginTop:10 }}>
                <label style={lblStyle}>{isAr?'التحسينات المطلوبة':'Required enhancements'}</label>
                {pills('enhancements',[
                  ['Quizzes','Quizzes','اختبارات'],['Video','Video','فيديو'],
                  ['Widgets','Widgets','أدوات تفاعلية'],['Audio','Audio','صوت'],
                ])}
              </div>
            </div>
            <div>
              <label style={lblStyle}>{isAr?'هل تم تحقيق أهداف الطاقة؟':'Capacity targets hit?'}</label>
              {pills('capacity_hit',[['Yes','Yes','نعم'],['No','No','لا'],['Partial','Partial','جزئياً']],true)}
              <div style={{ marginTop:10 }}>
                <label style={lblStyle}>{isAr?'ملاحظات المستقل':'Freelancer notes'}</label>
                <textarea value={form.freelancer_notes} onChange={e=>s('freelancer_notes',e.target.value)}
                  rows={2} style={{...inputStyle,resize:'vertical'}} placeholder={isAr?'ملاحظات…':'Notes…'}/>
              </div>
            </div>
          </div>
        )}

        {/* Assessment + Art */}
        {cardSection('📝','5 & 6. Assessment & Art Direction','٥ و ٦. التقييم والإخراج الفني',
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            <div>
              <label style={lblStyle}>{isAr?'هل تغير نمط الامتحان؟':'Exam pattern shifted?'}</label>
              {pills('exam_shifted',[['Yes','Yes','نعم'],['No','No','لا']],true)}
              <div style={{ marginTop:10 }}>
                <label style={lblStyle}>{isAr?'ملاحظات بنك الأسئلة':'Exam bank notes'}</label>
                <textarea value={form.exam_notes} onChange={e=>s('exam_notes',e.target.value)}
                  rows={2} style={{...inputStyle,resize:'vertical'}} placeholder={isAr?'ملاحظات…':'Notes…'}/>
              </div>
            </div>
            <div>
              <label style={lblStyle}>{isAr?'فحوصات الإخراج الفني':'Art direction checks'}</label>
              {pills('art_checks',[
                ['Cover design','Cover design','تصميم الغلاف'],
                ['Scientific diagrams','Scientific diagrams','المخططات العلمية'],
                ['Illustrations','Illustrations','الرسوم'],
                ['Typography','Typography','الخطوط'],
              ])}
              <div style={{ marginTop:10 }}>
                <label style={lblStyle}>{isAr?'التصحيحات المطلوبة':'Corrections required'}</label>
                <textarea value={form.art_corrections} onChange={e=>s('art_corrections',e.target.value)}
                  rows={2} style={{...inputStyle,resize:'vertical'}} placeholder={isAr?'تفاصيل…':'Details…'}/>
              </div>
            </div>
          </div>
        )}

        {/* Discussion */}
        {cardSection('💬','Core discussion notes','ملاحظات النقاش الأساسي',
          <textarea value={form.discussion_notes} onChange={e=>s('discussion_notes',e.target.value)}
            rows={4} style={{...inputStyle,resize:'vertical'}}
            placeholder={isAr?'سجّل القرارات الرئيسية…':'Record main decisions and strategic direction…'}/>
        )}

        {/* Action items */}
        {cardSection('⚡','Action item matrix','مصفوفة بنود العمل',
          <div>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
              <thead><tr style={{ background:C.light }}>
                {['#',isAr?'البند':'Action',isAr?'المسؤول':'Owner',isAr?'الموعد':'Deadline',isAr?'الحالة':'Status',''].map((h,i)=>(
                  <th key={i} style={{ padding:'8px 10px', textAlign:'right', color:C.muted,
                    fontSize:10, fontWeight:700, textTransform:'uppercase', borderBottom:`1px solid ${C.border}` }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {form.actionItems.map((ai,i) => (
                  <tr key={i} style={{ borderBottom:`1px solid ${C.border}` }}>
                    <td style={{ padding:'5px 8px', color:C.teal, fontFamily:'monospace', width:30, textAlign:'center', fontWeight:700 }}>{i+1}</td>
                    <td style={{ padding:'5px 6px' }}>
                      <select value={ai.action} onChange={e=>updAI(i,'action',e.target.value)}
                        style={{...selStyle,padding:'5px 6px',fontSize:12,border:'0.5px solid transparent',background:'transparent'}}>
                        <option value="">{isAr?'— اختر —':'— Select —'}</option>
                        {[['Draft chapter outline','صياغة مخطط الفصل'],['Review content accuracy','مراجعة دقة المحتوى'],
                          ['Complete illustrations','استكمال الرسوم التوضيحية'],['Approve layout proof','اعتماد نموذج التنسيق'],
                          ['Finalize QR code mapping','إنهاء ربط رموز QR'],['Update exam bank questions','تحديث بنك الأسئلة'],
                          ['Submit to Ministry for review','تقديم للوزارة'],['Coordinate with freelancer','التنسيق مع المستقل'],
                          ['Run internal quality check','فحص الجودة الداخلي'],['Prepare final print file','إعداد ملف الطباعة'],
                          ['Sync digital assets','مزامنة الأصول الرقمية'],['Sign off on gate','اعتماد البوابة'],
                          ['OTHER','أخرى']].map(([e,a])=><option key={e} value={e}>{isAr?a:e}</option>)}
                      </select>
                    </td>
                    <td style={{ padding:'5px 6px' }}>
                      <select value={ai.owner} onChange={e=>updAI(i,'owner',e.target.value)}
                        style={{...selStyle,padding:'5px 6px',fontSize:12,border:'0.5px solid transparent',background:'transparent'}}>
                        <option value="">{isAr?'— اختر —':'— Select —'}</option>
                        {members.map(m=><option key={m.id} value={m.name}>{m.name_ar||m.name}</option>)}
                        <option value="OTHER">{isAr?'أخرى':'OTHER'}</option>
                      </select>
                    </td>
                    <td style={{ padding:'5px 6px' }}>
                      <input type="date" value={ai.deadline||''} onChange={e=>updAI(i,'deadline',e.target.value)}
                        style={{...inputStyle,padding:'5px 6px',fontSize:12,border:'0.5px solid transparent',background:'transparent',fontFamily:'monospace'}}/>
                    </td>
                    <td style={{ padding:'5px 6px' }}>
                      <select value={ai.status} onChange={e=>updAI(i,'status',e.target.value)}
                        style={{...selStyle,padding:'4px 6px',fontSize:11,border:'0.5px solid transparent',background:'transparent'}}>
                        <option>Open</option><option>Completed</option>
                      </select>
                    </td>
                    <td style={{ padding:'5px 4px' }}>
                      <button onClick={()=>delAI(i)} style={{ background:'none', border:'none',
                        cursor:'pointer', color:'#ccc', fontSize:14, lineHeight:1 }}>×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button onClick={addAction} style={{ background:'none', border:`1.5px dashed ${C.border}`,
              borderRadius:7, padding:'7px 14px', width:'100%', cursor:'pointer',
              color:C.muted, fontSize:12, fontFamily:'Cairo,sans-serif', marginTop:8,
              display:'flex', alignItems:'center', justifyContent:'center', gap:5 }}>
              ＋ {isAr?'إضافة بند عمل':'Add action item'}
            </button>
          </div>
        )}

        {/* Next sync */}
        {cardSection('📅','Next sync & sign-off','الاجتماع القادم والتوقيع',
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <div><label style={lblStyle}>{isAr?'تاريخ الاجتماع القادم':'Next meeting date'}</label>
              <input type="date" value={form.next_date} onChange={e=>s('next_date',e.target.value)} style={inputStyle}/></div>
            <div><label style={lblStyle}>{isAr?'محور الاجتماع القادم':'Next meeting focus'}</label>
              <select value={form.next_focus} onChange={e=>s('next_focus',e.target.value)} style={selStyle}>
                <option value="">{isAr?'— اختر —':'— Select —'}</option>
                {[['Phase gate review','مراجعة بوابة المرحلة'],['Content quality sign-off','اعتماد جودة المحتوى'],
                  ['Blocker resolution follow-up','متابعة حل العوائق'],['Ministry submission prep','التحضير للتقديم الوزاري'],
                  ['Final print approval','اعتماد الطباعة النهائية'],['End-of-term retrospective','مراجعة نهاية الفصل'],
                  ['OTHER','أخرى']].map(([e,a])=><option key={e} value={e}>{isAr?a:e}</option>)}
              </select>
            </div>
          </div>
        )}

        {/* Save button */}
        <div style={{ textAlign:'center', marginTop:8 }}>
          <button onClick={submit} disabled={saving}
            style={{ background:saving?C.muted:C.teal, border:'none', borderRadius:10,
              padding:'12px 40px', color:'white', fontFamily:'Cairo,sans-serif',
              fontSize:16, fontWeight:800, cursor:saving?'not-allowed':'pointer',
              boxShadow:'0 4px 16px rgba(10,126,140,.3)' }}>
            {saving ? t.saving : `💾 ${t.save}`}
          </button>
        </div>
      </div>
    </div>
  );
}
