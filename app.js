/* ---------- utils ---------- */
const APP_VERSION = (document.currentScript && (document.currentScript.src.split('v=')[1]||'').split('&')[0]) || '';
function isMobileViewport(){ return window.innerWidth <= 600; }
function multiDayCount(){ return isMobileViewport() ? 2 : 3; }
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function pad2(n){ return String(n).padStart(2,'0'); }
const TIME10_MINUTES=['00','10','20','30','40','50'];
function snapMin10(m){ let s=Math.round((Number(m)||0)/10)*10; if(s>=60) s=0; return s; }
function to12Hour(h24){ let h12=h24%12; if(h12===0) h12=12; return {ampm: h24<12?'오전':'오후', h12}; }
function to24Hour(ampm, h12){ let h24=Number(h12)%12; if(ampm==='오후') h24+=12; return h24; }
function timeSelect10Html(id, value){
  const [hRaw,mRaw]=(value||'00:00').split(':');
  const {ampm,h12}=to12Hour(Number(hRaw)||0);
  const m=pad2(snapMin10(mRaw));
  const hourOpts=Array.from({length:12},(_,i)=>i+1).map(hh=>`<option value="${hh}" ${hh===h12?'selected':''}>${hh}</option>`).join('');
  const minOpts=TIME10_MINUTES.map(mm=>`<option value="${mm}" ${mm===m?'selected':''}>${mm}</option>`).join('');
  return `<span class="row time10-pair" style="gap:2px;flex:1;min-width:0;flex-wrap:nowrap;">
    <button type="button" id="${id}_ap" class="time10-ap-toggle" data-value="${ampm}">${ampm}</button><select id="${id}_h" class="time10-select">${hourOpts}</select><span>:</span><select id="${id}_m" class="time10-select">${minOpts}</select>
  </span>`;
}
function getTimeSelect10Value(id){
  const ap=document.getElementById(id+'_ap'), h=document.getElementById(id+'_h'), m=document.getElementById(id+'_m');
  return (ap && h && m) ? pad2(to24Hour(ap.dataset.value, h.value))+':'+m.value : '';
}
function setTimeSelect10Value(id, value){
  const [hRaw,mRaw]=(value||'00:00').split(':');
  const {ampm,h12}=to12Hour(Number(hRaw)||0);
  const apEl=document.getElementById(id+'_ap'), hEl=document.getElementById(id+'_h'), mEl=document.getElementById(id+'_m');
  if(apEl){ apEl.dataset.value=ampm; apEl.textContent=ampm; }
  if(hEl) hEl.value=String(h12);
  if(mEl) mEl.value=pad2(snapMin10(mRaw));
}
function bindTimeSelect10(id, onChange){
  const apEl=document.getElementById(id+'_ap');
  if(apEl){
    if(!apEl.dataset.toggleBound){
      apEl.dataset.toggleBound='1';
      apEl.addEventListener('click', ()=>{
        apEl.dataset.value = apEl.dataset.value==='오전' ? '오후' : '오전';
        apEl.textContent = apEl.dataset.value;
        apEl.dispatchEvent(new Event('change', {bubbles:true}));
      });
    }
    apEl.addEventListener('change', onChange);
  }
  ['_h','_m'].forEach(suf=>{
    const el=document.getElementById(id+suf);
    if(el) el.addEventListener('change', onChange);
  });
}
function fmtDate(d){ return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; }
// 활동 로그 시각 표기: 절대시각(ms) → 한국 "MM-DD HH:mm" / 영국 "HH:mm"
function fmtKorAbs(ms){ const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Seoul',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date(ms)); const g=t=>(p.find(x=>x.type===t)||{}).value; return `${g('month')}-${g('day')} ${g('hour')}:${g('minute')}`; }
function fmtUkAbs(ms){ const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date(ms)); const g=t=>(p.find(x=>x.type===t)||{}).value; return `${g('hour')}:${g('minute')}`; }
// 구(舊) 기록: "MM-DD HH:mm"을 한국시간(UTC+9)으로 간주해 ms로 (연도=올해)
function korTsToAbs(ts){ const m=/(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/.exec(ts||''); if(!m) return null; return Date.UTC(new Date().getFullYear(), +m[1]-1, +m[2], +m[3]-9, +m[4]); }
function fmtSlashMD(mmdd){ const [mm,dd]=mmdd.split('-').map(Number); return `${mm}/${dd}`; }
function shortDate(s){ const [y,m,d]=s.split('-'); return y.slice(2)+'.'+m+'.'+d; }
function timeRangeLabel(s){ return s.time ? (s.time + (s.endTime?'~'+s.endTime:'')) : ''; }
const KST_OFFSET_MIN=540;
function getUKOffsetMinutes(dateStr){
  const d=new Date(dateStr+'T12:00:00Z');
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(d);
  const lh=Number(parts.find(p=>p.type==='hour').value);
  const lm=Number(parts.find(p=>p.type==='minute').value);
  return (lh*60+lm)-720;
}
function koreaToUK(hhmm, dateStr){
  const [h,mi]=hhmm.split(':').map(Number);
  const ukOff=getUKOffsetMinutes(dateStr);
  let mins=(h*60+mi)-KST_OFFSET_MIN+ukOff;
  mins=((mins%1440)+1440)%1440;
  return pad2(Math.floor(mins/60))+':'+pad2(mins%60);
}
function ukToKorea(hhmm, dateStr){
  const [h,mi]=hhmm.split(':').map(Number);
  const ukOff=getUKOffsetMinutes(dateStr);
  let mins=(h*60+mi)-ukOff+KST_OFFSET_MIN;
  mins=((mins%1440)+1440)%1440;
  return pad2(Math.floor(mins/60))+':'+pad2(mins%60);
}
function koreaToUKFull(hhmm, korDateStr){
  const [h,mi]=hhmm.split(':').map(Number);
  const ukOff=getUKOffsetMinutes(korDateStr);
  let mins=(h*60+mi)-KST_OFFSET_MIN+ukOff;
  let shift=0;
  if(mins<0){ mins+=1440; shift=-1; }
  else if(mins>=1440){ mins-=1440; shift=1; }
  return { time: pad2(Math.floor(mins/60))+':'+pad2(mins%60), date: fmtDate(addDays(parseDate(korDateStr), shift)) };
}
function ukToKoreaFull(hhmm, ukDateStr){
  const [h,mi]=hhmm.split(':').map(Number);
  const ukOff=getUKOffsetMinutes(ukDateStr);
  let mins=(h*60+mi)-ukOff+KST_OFFSET_MIN;
  let shift=0;
  if(mins<0){ mins+=1440; shift=-1; }
  else if(mins>=1440){ mins-=1440; shift=1; }
  return { time: pad2(Math.floor(mins/60))+':'+pad2(mins%60), date: fmtDate(addDays(parseDate(ukDateStr), shift)) };
}
function ukTodayStr(){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  return `${parts.find(p=>p.type==='year').value}-${parts.find(p=>p.type==='month').value}-${parts.find(p=>p.type==='day').value}`;
}
function todayStr(){ return fmtDate(new Date()); }
function parseDate(s){ const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d); }
function addDays(d,n){ const r=new Date(d); r.setDate(r.getDate()+n); return r; }
function escapeHtml(s){ return String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function titleWithEmojiBadge(title){
  // A gray/white common-item chip makes a leading emoji look muddy since
  // most emoji glyphs assume a light backdrop - give just that character a
  // small white circle so it stays crisp against the gray fill.
  const m=String(title||'').match(/^(\p{Extended_Pictographic}️?)\s*/u);
  if(!m) return escapeHtml(title);
  return `<span class="common-emoji-badge">${escapeHtml(m[1])}</span>${escapeHtml(title.slice(m[0].length))}`;
}
function dday(dateStr){
  const now=new Date(); now.setHours(0,0,0,0);
  const t=parseDate(dateStr); t.setHours(0,0,0,0);
  return Math.round((t-now)/86400000);
}
function ddayRelativeTo(dateStr, refDateStr){
  const ref=parseDate(refDateStr); ref.setHours(0,0,0,0);
  const t=parseDate(dateStr); t.setHours(0,0,0,0);
  return Math.round((t-ref)/86400000);
}
function nextOccurrence(dateStr, recurring, refDateStr){
  const d=parseDate(dateStr);
  if(!recurring) return d;
  const now=refDateStr?parseDate(refDateStr):new Date(); now.setHours(0,0,0,0);
  let next=new Date(now.getFullYear(), d.getMonth(), d.getDate());
  if(next<now) next=new Date(now.getFullYear()+1, d.getMonth(), d.getDate());
  return next;
}
function ddayFromDate(target){
  const now=new Date(); now.setHours(0,0,0,0);
  const t=new Date(target.getFullYear(),target.getMonth(),target.getDate());
  return Math.round((t-now)/86400000);
}
function ddayPillClass(d){ if(d<0) return ''; if(d<=3) return 'd-urgent'; if(d<=14) return 'd-soon'; return 'd-far'; }
function ddayLabel(d){ return d===0?'D-Day':(d>0?'D-'+d:'D+'+(-d)); }

/* ---------- lunar calendar (1900-2100) ---------- */
const LUNAR_INFO=[0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
0x06ca0,0x0b550,0x15355,0x04da0,0x0a5d0,0x14573,0x052d0,0x0a9a8,0x0e950,0x06aa0,
0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,
0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x055c0,0x0ab60,0x096d5,0x092e0,
0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,
0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,
0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06b20,0x1a6c4,0x0aae0,
0x0a2e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,
0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,
0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,
0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,
0x0d520];
function lunarLeapMonth(y){ return LUNAR_INFO[y-1900]&0xf; }
function lunarLeapDays(y){ return lunarLeapMonth(y) ? ((LUNAR_INFO[y-1900]&0x10000)?30:29) : 0; }
function lunarMonthDays(y,m){ return (LUNAR_INFO[y-1900]&(0x10000>>m))?30:29; }
function lunarYearDays(y){
  let sum=348;
  for(let i=0x8000;i>0x8;i>>=1){ sum += (LUNAR_INFO[y-1900]&i)?1:0; }
  return sum+lunarLeapDays(y);
}
function lunar2solar(lYear,lMonth,lDay,isLeapMonth){
  if(!lYear||!lMonth||!lDay||lYear<1900||lYear>2100) return null;
  let offset=0;
  for(let y=1900;y<lYear;y++) offset+=lunarYearDays(y);
  const leap=lunarLeapMonth(lYear);
  const useLeap = !!isLeapMonth && leap===lMonth;
  for(let m=1;m<lMonth;m++){ offset+=lunarMonthDays(lYear,m); if(leap===m) offset+=lunarLeapDays(lYear); }
  if(useLeap) offset+=lunarMonthDays(lYear,lMonth);
  offset += (lDay-1);
  const base=Date.UTC(1900,0,31);
  const d=new Date(base+offset*86400000);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}
function nextLunarOccurrence(lMonth,lDay,isLeap,refDateStr){
  const now=refDateStr?parseDate(refDateStr):new Date(); now.setHours(0,0,0,0);
  for(let y=now.getFullYear(); y<=now.getFullYear()+1; y++){
    const d=lunar2solar(y,lMonth,lDay,isLeap);
    if(d && d>=now) return d;
  }
  for(let y=now.getFullYear(); y<=now.getFullYear()+1; y++){
    const d=lunar2solar(y,lMonth,lDay,false);
    if(d && d>=now) return d;
  }
  return now;
}
const WEEKDAY_KO=['일','월','화','수','목','금','토'];
function nthWeekdayOfMonth(year, month, weekday, n){
  const first=new Date(year, month, 1);
  const day = 1 + (weekday - first.getDay() + 7) % 7 + (n-1)*7;
  const d=new Date(year, month, day);
  return d.getMonth()===month ? d : null;
}
function nthWeekdayLabel(dateStr){
  const d=parseDate(dateStr);
  const n=Math.ceil(d.getDate()/7);
  return `${n}번째 ${WEEKDAY_KO[d.getDay()]}요일`;
}
function nextMonthlyOccurrence(dateStr,refDateStr){
  const orig=parseDate(dateStr);
  const weekday=orig.getDay();
  const n=Math.ceil(orig.getDate()/7);
  const now=refDateStr?parseDate(refDateStr):new Date(); now.setHours(0,0,0,0);
  let y=now.getFullYear(), m=now.getMonth();
  for(let i=0;i<24;i++){
    const d=nthWeekdayOfMonth(y,m,weekday,n);
    if(d && d>=now) return d;
    m++; if(m>11){ m=0; y++; }
  }
  return orig;
}
function computeEventOccurrenceBase(ev, refDateStr){
  if(ev.lunar && ev.recurring) return fmtDate(nextLunarOccurrence(ev.lunarMonth, ev.lunarDay, ev.lunarLeap, refDateStr));
  if(ev.recurringMonthly) return fmtDate(nextMonthlyOccurrence(ev.date, refDateStr));
  return fmtDate(nextOccurrence(ev.date, ev.recurring, refDateStr));
}
function ensureEventPendingOccurrence(ev){
  if(!ev.recurring && !ev.recurringMonthly) return;
  if(!ev.pendingOccurrence){
    ev.pendingOccurrence=computeEventOccurrenceBase(ev, null);
    queueSave();
    return;
  }
  const today=todayStr();
  if(ev.completedOccurrence===ev.pendingOccurrence && today>ev.pendingOccurrence){
    const afterDate=fmtDate(addDays(parseDate(ev.pendingOccurrence),1));
    ev.pendingOccurrence=computeEventOccurrenceBase(ev, afterDate);
    queueSave();
  }
}
function eventOccurrenceKey(ev){
  if(!ev.recurring && !ev.recurringMonthly) return ev.date;
  ensureEventPendingOccurrence(ev);
  return ev.pendingOccurrence;
}
function isEventCompleted(ev){ return !!ev.completedOccurrence && ev.completedOccurrence===eventOccurrenceKey(ev); }
function eventOccurrence(ev){
  if(!ev.recurring && !ev.recurringMonthly) return parseDate(ev.date);
  ensureEventPendingOccurrence(ev);
  return parseDate(ev.pendingOccurrence);
}

/* ---------- holidays (KR) ---------- */
const FIXED_HOLIDAYS=[[1,1,'신정'],[3,1,'삼일절'],[5,5,'어린이날'],[6,6,'현충일'],[8,15,'광복절'],[10,3,'개천절'],[10,9,'한글날'],[12,25,'크리스마스']];
const SUBSTITUTE_ELIGIBLE=['삼일절','광복절','개천절','한글날','어린이날','부처님오신날','설날','추석'];
function buildHolidayData(year){
  const map={};
  const clusters=[];
  FIXED_HOLIDAYS.forEach(([m,d,name])=>{
    const ds=fmtDate(new Date(year,m-1,d));
    map[ds]=name;
    clusters.push({name, dates:[ds]});
  });
  const seollal=lunar2solar(year,1,1,false);
  if(seollal){
    const ds=[fmtDate(addDays(seollal,-1)), fmtDate(seollal), fmtDate(addDays(seollal,1))];
    map[ds[0]]='설날 연휴'; map[ds[1]]='설날'; map[ds[2]]='설날 연휴';
    clusters.push({name:'설날', dates:ds});
  }
  const chuseok=lunar2solar(year,8,15,false);
  if(chuseok){
    const ds=[fmtDate(addDays(chuseok,-1)), fmtDate(chuseok), fmtDate(addDays(chuseok,1))];
    map[ds[0]]='추석 연휴'; map[ds[1]]='추석'; map[ds[2]]='추석 연휴';
    clusters.push({name:'추석', dates:ds});
  }
  const buddha=lunar2solar(year,4,8,false);
  if(buddha){ const ds=fmtDate(buddha); map[ds]='부처님오신날'; clusters.push({name:'부처님오신날', dates:[ds]}); }
  return {map, clusters};
}
function computeSubstitutes(map, clusters){
  const subs={};
  clusters.forEach(c=>{
    if(!SUBSTITUTE_ELIGIBLE.includes(c.name)) return;
    const hasWeekend = c.dates.some(ds=>{ const dow=parseDate(ds).getDay(); return dow===0||dow===6; });
    if(!hasWeekend) return;
    let next=addDays(parseDate(c.dates[c.dates.length-1]),1);
    for(let guard=0; guard<10; guard++){
      const ns=fmtDate(next);
      const dow=next.getDay();
      if(dow!==0 && dow!==6 && !map[ns] && !subs[ns]){ subs[ns]='대체공휴일'; break; }
      next=addDays(next,1);
    }
  });
  return subs;
}
function getHolidayMapForYear(year){
  const {map, clusters}=buildHolidayData(year);
  return Object.assign({}, map, computeSubstitutes(map, clusters));
}
function getHolidaysAround(year){
  return Object.assign({}, getHolidayMapForYear(year-1), getHolidayMapForYear(year), getHolidayMapForYear(year+1));
}
/* ---------- UK holidays ---------- */
function computeEasterSunday(year){
  const a=year%19, b=Math.floor(year/100), c=year%100;
  const d=Math.floor(b/4), e=b%4;
  const f=Math.floor((b+8)/25);
  const g=Math.floor((b-f+1)/3);
  const h=(19*a+b-d-g+15)%30;
  const i=Math.floor(c/4), k=c%4;
  const l=(32+2*e+2*i-h-k)%7;
  const mo=Math.floor((a+11*h+22*l)/451);
  const month=Math.floor((h+l-7*mo+114)/31);
  const day=((h+l-7*mo+114)%31)+1;
  return new Date(year, month-1, day);
}
function nthWeekdayOfMonth(year, month, weekday, n){
  const d=new Date(year,month,1);
  let count=0;
  while(true){
    if(d.getDay()===weekday){ count++; if(count===n) return new Date(d); }
    d.setDate(d.getDate()+1);
  }
}
function lastWeekdayOfMonth(year, month, weekday){
  const d=new Date(year,month+1,0);
  while(d.getDay()!==weekday) d.setDate(d.getDate()-1);
  return new Date(d);
}
function ukSubstitute(date){
  const dow=date.getDay();
  if(dow===6) return addDays(date,2);
  if(dow===0) return addDays(date,1);
  return date;
}
function getUKHolidayMapForYear(year){
  const map={};
  map[fmtDate(ukSubstitute(new Date(year,0,1)))]='신정';
  const easter=computeEasterSunday(year);
  map[fmtDate(addDays(easter,-2))]='성금요일';
  map[fmtDate(addDays(easter,1))]='부활절 월요일';
  map[fmtDate(nthWeekdayOfMonth(year,4,1,1))]='5월 초 공휴일';
  map[fmtDate(lastWeekdayOfMonth(year,4,1))]='5월 말 공휴일';
  map[fmtDate(lastWeekdayOfMonth(year,7,1))]='8월 말 공휴일';
  const xmas=new Date(year,11,25), boxing=new Date(year,11,26);
  let xmasDate=xmas, boxingDate=boxing;
  if(xmas.getDay()===6){ xmasDate=addDays(xmas,2); boxingDate=addDays(boxing,2); }
  else if(xmas.getDay()===0){ xmasDate=addDays(xmas,1); boxingDate=addDays(boxing,1); }
  else if(boxing.getDay()===6){ boxingDate=addDays(boxing,2); }
  else if(boxing.getDay()===0){ boxingDate=addDays(boxing,1); }
  map[fmtDate(xmasDate)]='크리스마스';
  map[fmtDate(boxingDate)]='박싱데이';
  return map;
}
function getUKHolidaysAround(year){
  return Object.assign({}, getUKHolidayMapForYear(year-1), getUKHolidayMapForYear(year), getUKHolidayMapForYear(year+1));
}
function getHolidaysForViewer(year){
  return effectiveRole()==='daughter' ? getUKHolidaysAround(year) : getHolidaysAround(year);
}

/* ---------- state ---------- */
const LS_KEY='damsom-state-v1';
function defaultState(){
  return {
    schedule:[],
    daily:{},
    budget:[],
    vehicle:{plate:'',model:'',regDate:'',tireSize:'',fuel:[],maint:[],renewals:[],maintCycle:{}},
    events:[],
    healthSchedule:{dad:[],mom:[],daughter:[],couple:[]},
    budgetCategories:{},
    study:[],
    todos:{},
    studyBlocks:{},
    calendarDayColors:{},
    todoCategories:{},
    deletedIds:[],
    habits:{dad:{daily:[],weekly:[]}, daughter:{daily:[],weekly:[]}},
    habitLog:{},
    monthNotes:{},
    letters:[],
    daughterActivity:[],
    momActivity:[],
    shoppingList:[],
    reflections:[],
    reflectionComments:[]
  };
}
function markDeleted(id){
  if(!id) return;
  if(!state.deletedIds) state.deletedIds=[];
  state.deletedIds.push(id);
}
const SB_COLORS={study:'#f5d76e', exercise:'#7ee787', housework:'#9ad1ff'};
function migrateTodos(st){
  if(!st.todos) st.todos={};
  if(!st.todos.daughter) st.todos.daughter=[];
  if(!st.todos.dad) st.todos.dad=[];
  if(!st.todos.mom) st.todos.mom=[];
  return st;
}
const MAINT_ITEMS=['엔진오일 및 필터','에어컨필터','미션오일','구동벨트','타이어','와이퍼','브레이크오일','배터리','점화플러그','기타'];
function matchMaintItem(text){
  const t=(text||'').toLowerCase();
  const rules=[
    ['엔진오일 및 필터', ['엔진오일','오일필터','엔진 오일']],
    ['에어컨필터', ['에어컨필터','에어컨 필터','캐빈필터','캐빈 필터']],
    ['미션오일', ['미션오일','미션 오일','변속기오일']],
    ['구동벨트', ['구동벨트','구동 벨트','벨트']],
    ['타이어', ['타이어']],
    ['와이퍼', ['와이퍼']],
    ['브레이크오일', ['브레이크오일','브레이크 오일','브레이크액']],
    ['배터리', ['배터리','베터리']],
    ['점화플러그', ['점화플러그','점화 플러그','플러그']]
  ];
  for(const [item,keys] of rules){ if(keys.some(k=>t.includes(k.toLowerCase()))) return item; }
  return null;
}
function extractPlace(memo){
  if(!memo) return {place:'', memo:''};
  const m=memo.match(/@(\S+)\s*$/);
  if(m) return {place:m[1], memo:memo.slice(0,m.index).trim()};
  return {place:'', memo};
}
function migrateVehicle(st){
  const v=st.vehicle;
  if(v.regDate===undefined) v.regDate='';
  if(v.tireSize===undefined) v.tireSize='';
  if(!v.maintCycle) v.maintCycle={};
  if(!st.healthSchedule) st.healthSchedule={dad:[],mom:[],daughter:[]};
  ['dad','mom','daughter'].forEach(k=>{ if(!st.healthSchedule[k]) st.healthSchedule[k]=[]; });
  if(!v.regDate && !v.tireSize && v.model){
    let model=v.model;
    const tireMatch=model.match(/\(([^)]*\d{3}\/\d{2}R\d{2}[^)]*)\)/);
    if(tireMatch){ v.tireSize=tireMatch[1].trim(); model=model.replace(tireMatch[0],''); }
    const dateMatch=model.match(/등록일\s*(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/);
    if(dateMatch){ v.regDate=`${dateMatch[1]}-${pad2(dateMatch[2])}-${pad2(dateMatch[3])}`; model=model.replace(dateMatch[0],''); }
    model=model.replace(/★/g,'').replace(/\s{2,}/g,' ').trim();
    v.model=model;
  }
  v.maint=(v.maint||[]).map(mt=>{
    if(mt.item) return mt;
    const {place,memo}=extractPlace(mt.memo);
    const item=matchMaintItem(mt.type)||'기타';
    const extraMemo = (!matchMaintItem(mt.type) && mt.type) ? (mt.type+(memo?' · '+memo:'')) : memo;
    return {id:mt.id,date:mt.date,item,place,cost:mt.cost||'',odo:mt.odo||'',memo:extraMemo};
  });
  return st;
}
function migrateDaily(st){
  Object.keys(st.daily||{}).forEach(d=>{
    const day=st.daily[d];
    if(!day.entries){
      day.entries={};
      if(day.mood||day.diary){
        day.entries['legacy']={mood:day.mood||'',diary:day.diary||'',name:'이전 기록'};
      }
      delete day.mood; delete day.diary;
    }
    if(!day.health){
      day.health={};
      if(day.weight||day.sleep||day.exercise||day.meds||day.symptom){
        day.health.mom={weight:day.weight||'',sleep:day.sleep||'',exercise:day.exercise||false,meds:day.meds||false,symptom:day.symptom||''};
      }
      delete day.weight; delete day.sleep; delete day.exercise; delete day.meds; delete day.symptom;
    }
  });
  return st;
}
function migrateBudgetOwnership(st){
  st.budget = (st.budget||[]).filter(b=>b.confirmed!==false);
  st.budget.forEach(b=>{
    if(b.paymentWeek && b.owner===undefined){
      if(b.type==='income'){ b.owner='daughter'; }
      else { b.owner='jinahkim2023@gmail.com'; }
    }
    if(b.category==='학습·운동 인센티브' && b.memo==='지난주 활동 기준') b.memo='';
    if(b.confirmed!==undefined) delete b.confirmed;
  });
  return st;
}
function migrateCalendarDayColors(st){
  if(!st.calendarDayColors) st.calendarDayColors={};
  Object.keys(st.calendarDayColors).forEach(k=>{
    if(typeof st.calendarDayColors[k]!=='object' || st.calendarDayColors[k]===null){
      delete st.calendarDayColors[k];
    }
  });
  return st;
}
function resetWeeklyPaymentDataOnce(st){
  if(!st.weeklyPaymentResetV2){
    st.budget=(st.budget||[]).filter(b=>!b.paymentWeek);
    st.weeklyPaymentStatus={};
    st.weeklyPaymentResetV2=true;
  }
  return st;
}
function migrateEventCategories(st){
  if(!st.eventCategoriesByRole){
    const old=st.eventCategories||[{name:'세금', color:SCHED_COLORS[0]}];
    st.eventCategoriesByRole={ dad: old.map(c=>({...c})), mom: old.map(c=>({...c})), daughter: [] };
  }
  return st;
}
function migrateHabitsByRole(st){
  if(st.habits && (Array.isArray(st.habits.daily) || Array.isArray(st.habits.weekly))){
    const old={daily:st.habits.daily||[], weekly:st.habits.weekly||[]};
    st.habits={ daughter: old, dad: {daily:[],weekly:[]} };
  }
  if(!st.habits) st.habits={};
  if(!st.habits.dad) st.habits.dad={daily:[],weekly:[]};
  if(!st.habits.daughter) st.habits.daughter={daily:[],weekly:[]};
  return st;
}
function loadLocal(){
  try{
    const raw=localStorage.getItem(LS_KEY);
    if(raw){
      const parsed=JSON.parse(raw);
      const base=defaultState();
      base.vehicle=Object.assign(base.vehicle, parsed.vehicle||{});
      return migrateHabitsByRole(migrateEventCategories(migrateCalendarDayColors(resetWeeklyPaymentDataOnce(migrateBudgetOwnership(migrateTodos(migrateVehicle(migrateDaily(Object.assign(base, parsed, {vehicle:base.vehicle})))))))));
    }
  }catch(e){}
  return defaultState();
}
let state=loadLocal();
let saveTimer=null;
let sessionLoggedRoles={};
let currentSessionActivityEntries={};
const ACTIVITY_STATE_KEYS={daughter:'daughterActivity', mom:'momActivity'};
const TAB_LOG_NAMES={home:'홈',schedule:'일정',health:'건강',budget:'가계부',study:'Learning',reflection:'Reflection'};
function activityContentFor(tab){
  try{
    const d=todayStr();
    const key=currentAuthorKey();
    if(tab==='schedule'){
      const arr=(state.schedule||[]).filter(x=>x.createdBy===undefined || x.createdBy===key);
      const last=arr[arr.length-1];
      return last ? last.title : '';
    }
    if(tab==='budget'){
      const arr=(state.budget||[]).filter(x=>x.owner===undefined || x.owner===key);
      if(!arr.length) return '';
      const b=arr[arr.length-1];
      return `${b.category||''} ${fmtCurrency(b.amount||0, b.currency||'KRW')}`.trim();
    }
    if(tab==='health'){
      const rec=((state.daily[d]||{}).health||{})[key] || {};
      if(rec.weight) return `체중 ${rec.weight}kg`;
      if(rec.symptom) return rec.symptom.slice(0,20);
      return '';
    }
    if(tab==='home'){
      const entries=((state.daily[d]||{}).entries)||{};
      const mine=entries[key]||{};
      return mine.diary ? mine.diary.slice(0,20) : '';
    }
    if(tab==='study'){
      const arr=(state.studyBlocks && state.studyBlocks[key] && state.studyBlocks[key][d]) || [];
      return arr.some(x=>x) ? '학습시간 기록' : '';
    }
  }catch(e){}
  return '';
}
function logRoleActivity(){
  const myRole = user && EMAIL_ROLE[user.email];
  const stateKey = ACTIVITY_STATE_KEYS[myRole];
  if(!stateKey) return;
  const now=new Date();
  const nowMs=now.getTime();
  const ts=`${pad2(now.getMonth()+1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  const tabName=TAB_LOG_NAMES[activeTab]||activeTab;
  const content=activityContentFor(activeTab);
  const desc = content ? `${tabName}탭 '${content}'` : `${tabName}탭 수정`;
  if(!state[stateKey]) state[stateKey]=[];
  if(!sessionLoggedRoles[myRole]){
    sessionLoggedRoles[myRole]=true;
    const entry={id:uid(), startTs:ts, startDesc:desc, endTs:ts, endDesc:desc, startTsAbs:nowMs, endTsAbs:nowMs};
    currentSessionActivityEntries[myRole]=entry;
    state[stateKey].unshift(entry);
    state[stateKey]=state[stateKey].slice(0,50);
  } else if(currentSessionActivityEntries[myRole]){
    currentSessionActivityEntries[myRole].endTs=ts;
    currentSessionActivityEntries[myRole].endDesc=desc;
    currentSessionActivityEntries[myRole].endTsAbs=nowMs;
  }
}
function activityListHtml(stateKey){
  const sorted=[...(state[stateKey]||[])].sort((a,b)=>(b.startTs||b.ts||'').localeCompare(a.startTs||a.ts||'')).slice(0,6);
  if(!sorted.length) return `<div class="meta">아직 접속 기록이 없어요</div>`;
  return sorted.map(e=>{
    if(e.startTs===undefined) return `<div class="meta" style="margin-top:2px;">${escapeHtml(e.ts)} ${escapeHtml(e.text)}</div>`;
    // 앞=한국시간, 뒤=🇬🇧 영국시간. 신규 기록은 절대시각으로 정확히, 구 기록은 저장값(한국시간 간주)
    const sAbs = (e.startTsAbs!=null) ? e.startTsAbs : korTsToAbs(e.startTs);
    const korStart = (e.startTsAbs!=null) ? fmtKorAbs(e.startTsAbs) : e.startTs;
    const korEnd   = (e.endTsAbs!=null)   ? fmtKorAbs(e.endTsAbs)   : e.endTs;
    const sameEnd = e.startTs===e.endTs && e.startDesc===e.endDesc;
    const endDisplay = korEnd.slice(0,5)===korStart.slice(0,5) ? korEnd.slice(6) : korEnd;
    const ukTag = (sAbs!=null) ? ` <span style="opacity:.72;">🇬🇧 ${fmtUkAbs(sAbs)}</span>` : '';
    return `<div class="meta" style="margin-top:2px;">${escapeHtml(korStart)} ${escapeHtml(e.startDesc)}${sameEnd?'':` / ${escapeHtml(endDisplay)} ${escapeHtml(e.endDesc)}`}${ukTag}</div>`;
  }).join('');
}
function saveLocal(){ try{ localStorage.setItem(LS_KEY, JSON.stringify(state)); }catch(e){} }
function familyDocRef(){ return db.collection('shared').doc('family-state'); }
/* ---------- per-feature Firestore documents ----------
   Splitting one giant shared document into several smaller ones so a
   stale/long-open tab saving unrelated data can't blow away another
   family member's more recent edit to a *different* feature area. The
   legacy family-state doc is kept as a read-only fallback for one-time
   migration; nothing writes to it anymore. */
const STATE_GROUPS={
  schedule:['schedule'],
  budget:['budget','budgetCategories','incomeCategories','budgetCarryover','weeklyPaymentStatus','weeklyPaymentResetV2','shoppingList'],
  daily:['daily'],
  todos:['todos','todoCategories'],
  events:['events','eventCategoriesByRole'],
  study:['study','studyBlocks'],
  habits:['habits','habitLog'],
  vehicle:['vehicle'],
  reflection:['reflections','reflectionComments'],
  misc:['healthSchedule','calendarDayColors','deletedIds','monthNotes','letters','daughterActivity','momActivity','weightGoals']
};
const STATE_GROUP_NAMES=Object.keys(STATE_GROUPS);
function groupDocRef(name){ return db.collection('shared').doc('group-'+name); }
function keysForGroup(groupName, sourceObj){
  const explicitKeys=STATE_GROUPS[groupName]||[];
  if(groupName!=='misc') return explicitKeys;
  const allExplicit=new Set(Object.values(STATE_GROUPS).flat());
  const src=sourceObj||state;
  const dynamic=Object.keys(src||{}).filter(k=>!allExplicit.has(k));
  return [...new Set([...explicitKeys, ...dynamic])];
}
function pickKeys(obj, keys){
  const out={};
  keys.forEach(k=>{ if(obj && obj[k]!==undefined) out[k]=obj[k]; });
  return out;
}
async function fetchAllGroups(){
  const snaps=await Promise.all(STATE_GROUP_NAMES.map(name=>groupDocRef(name).get()));
  const anyGroupExists=snaps.some(s=>s.exists);
  if(!anyGroupExists){
    try{
      const oldSnap=await familyDocRef().get();
      if(oldSnap.exists){
        const oldData=oldSnap.data()||{};
        const raw={};
        STATE_GROUP_NAMES.forEach(name=>{ raw[name]=pickKeys(oldData, keysForGroup(name, oldData)); });
        return {combined:oldData, raw, migratedFromLegacy:true};
      }
    }catch(e){ console.warn('legacy state read failed', e); }
  }
  const combined={};
  const raw={};
  STATE_GROUP_NAMES.forEach((name,i)=>{
    const data=snaps[i].exists ? (snaps[i].data()||{}) : {};
    raw[name]=data;
    Object.assign(combined, data);
  });
  return {combined, raw};
}
async function writeChangedGroups(raw, force){
  const writes=[];
  STATE_GROUP_NAMES.forEach(name=>{
    const groupData=pickKeys(state, keysForGroup(name));
    if(force || !deepEqual(groupData, raw[name]||{})){
      writes.push(groupDocRef(name).set(groupData));
    }
  });
  await Promise.all(writes);
}
function migrateFoodBudgetCategories(st){
  if(!st.budgetCategories) return st;
  Object.keys(st.budgetCategories).forEach(key=>{
    if(key==='daughter') return;
    const list=st.budgetCategories[key];
    if(!Array.isArray(list)) return;
    if(!list.includes('밥값')) list.push('밥값');
    if(!list.includes('간식비')) list.push('간식비');
  });
  return st;
}
function migrateCloudDoc(data){
  const base=defaultState();
  base.vehicle=Object.assign(base.vehicle, data.vehicle||{});
  return migrateFoodBudgetCategories(migrateHabitsByRole(migrateEventCategories(migrateCalendarDayColors(resetWeeklyPaymentDataOnce(migrateBudgetOwnership(migrateTodos(migrateVehicle(migrateDaily(Object.assign(base, data, {vehicle:base.vehicle}))))))))));
}
let realtimeUnsubs=[];
function detachAllRealtimeSync(){
  realtimeUnsubs.forEach(u=>{ try{ u(); }catch(e){} });
  realtimeUnsubs=[];
}
// Keys whose merge fn treats an entire value as ONE atomic blob per id/date
// (mergeDaily, mergeStudyBlocks, mergeVehicle, mergeKeyedColorMaps, mergeHabitLog)
// must NOT have their argument order swapped for realtime updates: a
// same-tab self-echo of an EARLIER save can arrive after a newer local edit
// to that exact same blob (e.g. clicking a second study-block cell before
// the first click's write is confirmed), and since these fns replace the
// whole blob rather than merging item-by-item, "incoming wins" would let
// that stale echo silently clobber the newer local edit. id-keyed
// collections (schedule/budget/events/... via mergeById) don't have this
// risk - a stale echo only ever contributes ids local doesn't have yet -
// so those still swap to let other devices' edits arrive live.
const REALTIME_ATOMIC_BLOB_KEYS=new Set(['daily','studyBlocks','vehicle','calendarDayColors','monthNotes','gamification','weightGoals','habitLog']);
// JSON.stringify comparisons are order-sensitive: merging a blob by cloning
// one side and inserting any keys missing from it (every atomic-blob merge
// fn here does this) can produce an object with the SAME dates/data as
// `state[k]` but in a different insertion order, which JSON.stringify
// renders as different text even though nothing actually changed. That
// false "changed" was intermittently forcing a real-render right as a
// click landed - hence "works sometimes" rather than a hard failure.
function deepEqual(a, b){
  if(a===b) return true;
  if(typeof a!==typeof b || a===null || b===null || typeof a!=='object' || typeof b!=='object') return a===b;
  if(Array.isArray(a)!==Array.isArray(b)) return false;
  if(Array.isArray(a)){
    if(a.length!==b.length) return false;
    for(let i=0;i<a.length;i++){ if(!deepEqual(a[i], b[i])) return false; }
    return true;
  }
  const aKeys=Object.keys(a), bKeys=Object.keys(b);
  if(aKeys.length!==bKeys.length) return false;
  for(const k of aKeys){
    if(!Object.prototype.hasOwnProperty.call(b,k) || !deepEqual(a[k], b[k])) return false;
  }
  return true;
}
function applyGroupSnapshotToState(name, data){
  const keys=keysForGroup(name);
  const deletedSet=new Set([...(state.deletedIds||[]), ...(data.deletedIds||[])]);
  let changed=false;
  keys.forEach(k=>{
    if(data[k]===undefined) return;
    const mergedVal = REALTIME_ATOMIC_BLOB_KEYS.has(k)
      ? mergeSingleKey(k, state[k], data[k], deletedSet)
      : mergeSingleKey(k, data[k], state[k], deletedSet);
    if(!deepEqual(mergedVal, state[k])){ state[k]=mergedVal; changed=true; }
  });
  return changed;
}
// A realtime update rebuilds a tab's whole innerHTML, which detaches
// whatever DOM node a click/tap gesture is mid-flight on and swallows the
// click. renderAll() nuked ALL 7 tabs for ANY group's update, so e.g.
// someone editing the family schedule could silently eat a click on the
// study-blocks grid on a completely different tab. Only re-render the
// tab(s) that actually depend on the group that changed; 'misc' stays a
// full renderAll() since it's a catch-all for many unrelated fields.
const GROUP_RENDER_FNS={
  schedule:()=>{ renderHome(); renderSchedule(); },
  budget:()=>{ renderBudget(); },
  daily:()=>{ renderHome(); renderSchedule(); renderHealth(); },
  todos:()=>{ renderHome(); },
  events:()=>{ renderHome(); renderSchedule(); renderEvents(); },
  // Deliberately a no-op: the study grid is edited by rapid clicks that
  // each already re-render it locally and synchronously, so a realtime
  // re-render competing for the same tab kept intermittently eating a
  // click no matter how the "did anything change" check was hardened.
  // studyBlocks' merge already keeps this tab's own edits safe either
  // way; another device's edit to the same personal data will simply
  // show up the next time this tab re-renders on its own instead of
  // fighting an in-progress click here.
  study:()=>{},
  habits:()=>{ renderHome(); renderSchedule(); },
  vehicle:()=>{ renderVehicle(); },
  reflection:()=>{ renderReflection(); }
};
function attachRealtimeSync(){
  detachAllRealtimeSync();
  STATE_GROUP_NAMES.forEach(name=>{
    const unsub=groupDocRef(name).onSnapshot(snap=>{
      if(!snap.exists || snap.metadata.hasPendingWrites) return;
      const changed=applyGroupSnapshotToState(name, snap.data()||{});
      if(!changed) return;
      saveLocal();
      const modalBg=document.getElementById('modalBg');
      const modalOpen=modalBg && modalBg.classList.contains('show');
      const activeTag=document.activeElement && document.activeElement.tagName;
      const isEditing=modalOpen || activeTag==='INPUT' || activeTag==='TEXTAREA';
      if(isEditing) return;
      renderTabs();
      const fn=GROUP_RENDER_FNS[name];
      if(fn) fn(); else renderAll();
      updateHeartIcon();
    }, e=>{ console.warn(e); });
    realtimeUnsubs.push(unsub);
  });
}
// A backgrounded mobile browser tab can have its JS/network fully paused by
// the OS, silently dropping attachRealtimeSync()'s onSnapshot connections;
// the tab may not notice until some later interaction, so a phone that was
// already open before another device saved a change can keep showing stale
// data indefinitely. As a safety net, do one fresh fetch+merge (same
// local-wins merge used on login, so it can't clobber an in-flight edit)
// whenever the page comes back to the foreground.
let lastCloudResumeRefresh=0;
async function refreshFromCloudOnResume(){
  if(!user || !db) return;
  const now=Date.now();
  if(now-lastCloudResumeRefresh<15000) return;   // 너무 잦은 재조회 방지
  lastCloudResumeRefresh=now;
  try{
    const {combined, raw}=await fetchAllGroups();
    if(!Object.keys(combined).length) return;
    const cloudState=migrateCloudDoc(combined);
    const merged=mergeStates(state, cloudState);
    if(deepEqual(merged, state)) return;
    state=merged;
    saveLocal();
    const modalBg=document.getElementById('modalBg');
    const modalOpen=modalBg && modalBg.classList.contains('show');
    const activeTag=document.activeElement && document.activeElement.tagName;
    if(modalOpen || activeTag==='INPUT' || activeTag==='TEXTAREA') return;
    renderTabs(); renderAll(); updateHeartIcon();
  }catch(e){ console.warn(e); }
}

/* ---------- 하루 앱(별도 Firebase 프로젝트) 몸무게 양방향 연동 ---------- */
const HARU_FIREBASE_CONFIG={
  apiKey:"AIzaSyA7vy1c-yb0AmYZKpk71-o0IJB0fDNVbT4",
  authDomain:"haru-d9bdd.firebaseapp.com",
  projectId:"haru-d9bdd",
  storageBucket:"haru-d9bdd.firebasestorage.app",
  messagingSenderId:"1078904759332",
  appId:"1:1078904759332:web:03f6a5fb74109c297ea4b1",
  measurementId:"G-GEJRCEC0QM"
};
let haruAuth=null, haruDb=null, haruUser=null, haruDocRef=null, haruUnsub=null;
let haruWeightCache={};
let haruApplying=false;
function haruEmptyEntry(dateStr){
  return {
    id:'ahha-'+dateStr, date:dateStr, people:[], schedule:'', mark:false,
    meals:{ breakfast:{place:'',food:'',people:[]}, lunch:{place:'',food:'',people:[]}, dinner:{place:'',food:'',people:[]}, special:{place:'',food:'',people:[]} },
    bizmeet:{name:'',time:'',people:[]}, bizmeets:[{name:'',time:'',people:[]}],
    drinks:{beer:0,soju:0,makgeolli:0,etc:0},
    exercise:{activity:'',minutes:0,weight:'',waist:''},
    golfScore:{}, golfScores:{}, thoughts:'', learning:'', media:{}, mealDrinks:{}
  };
}
function initHaruBridge(){
  if(haruAuth) return;
  try{
    const haruApp = firebase.apps.find(a=>a.name==='haru') || firebase.initializeApp(HARU_FIREBASE_CONFIG, 'haru');
    haruAuth = haruApp.auth();
    haruDb = haruApp.firestore();
  }catch(e){ console.warn('haru bridge init failed', e); return; }
  haruAuth.onAuthStateChanged(u=>{
    haruUser=u;
    if(haruUnsub){ haruUnsub(); haruUnsub=null; }
    if(!u){ haruDocRef=null; haruWeightCache={}; renderHealth(); return; }
    haruDocRef = haruDb.collection('users').doc(u.uid).collection('app').doc('state');
    haruDocRef.get().then(snap=>{
      applyHaruSnapshot(snap);
      haruUnsub = haruDocRef.onSnapshot(snap2=>{
        if(!snap2.exists || snap2.metadata.hasPendingWrites) return;
        applyHaruSnapshot(snap2);
      });
      renderHealth();
    }).catch(e=>console.warn('haru initial load failed', e));
  });
}
function haruSignIn(){
  initHaruBridge();
  if(!haruAuth) return;
  const p=new firebase.auth.GoogleAuthProvider();
  haruAuth.signInWithPopup(p).catch(e=>{
    if(e && (e.code==='auth/popup-closed-by-user' || e.code==='auth/cancelled-popup-request')) return;
    showToast('하루 앱 로그인 실패: '+(e&&e.message||e));
  });
}
function haruSignOut(){ if(haruAuth) haruAuth.signOut(); }
function applyHaruSnapshot(snap){
  if(!snap.exists) return;
  const data=snap.data();
  if(!data || !data.json) return;
  let haruState;
  try{ haruState=JSON.parse(data.json); }catch(e){ return; }
  const entries=haruState.entries||[];
  let changed=false;
  entries.forEach(e=>{
    if(!e || !e.date) return;
    const hasW = e.exercise && (e.exercise.weight===0 || e.exercise.weight);
    const w = hasW ? Number(e.exercise.weight) : null;
    if(w==null) return;
    if(haruWeightCache[e.date]===w) return;
    haruWeightCache[e.date]=w;
    const dayHealth = state.daily[e.date] && state.daily[e.date].health && state.daily[e.date].health.dad;
    const cur = dayHealth ? dayHealth.weight : null;
    if(Number(cur)!==w){
      ensureDay(e.date);
      if(!state.daily[e.date].health) state.daily[e.date].health={};
      if(!state.daily[e.date].health.dad) state.daily[e.date].health.dad={};
      haruApplying=true;
      state.daily[e.date].health.dad.weight=w;
      haruApplying=false;
      changed=true;
    }
  });
  if(changed){ saveLocal(); queueSave(); if(effectiveRole()==='dad') renderHealth(); }
}
function pushWeightToHaru(dateStr, val){
  if(haruApplying || !haruDocRef) return;
  const num=(val==='' || val==null) ? null : Number(val);
  if(haruWeightCache[dateStr]===num) return;
  haruWeightCache[dateStr]=num;
  haruDocRef.get().then(snap=>{
    if(!snap.exists) return;
    const data=snap.data();
    let haruState;
    try{ haruState=JSON.parse(data.json||'{}'); }catch(e){ return; }
    if(!haruState.entries) haruState.entries=[];
    let entry=haruState.entries.find(x=>x.date===dateStr);
    if(!entry){
      entry=haruEmptyEntry(dateStr);
      haruState.entries.push(entry);
    }
    if(!entry.exercise) entry.exercise={activity:'',minutes:0,weight:'',waist:''};
    entry.exercise.weight = num==null ? '' : num;
    haruDocRef.set({ json:JSON.stringify(haruState), updatedAt:firebase.firestore.FieldValue.serverTimestamp() }).catch(e=>console.warn('haru push failed', e));
  }).catch(e=>console.warn('haru push read failed', e));
}

function queueSave(){
  logRoleActivity();
  // JSON.stringify(state) isn't free once state has months of accumulated
  // records - running it synchronously inside every single click handler
  // (before that click's own re-render even paints) adds up when clicking
  // through many cells in a row. Defer it a tick so the click's own visual
  // update isn't waiting behind it; it still runs almost immediately after.
  setTimeout(saveLocal, 0);
  clearTimeout(saveTimer);
  saveTimer=setTimeout(async ()=>{
    if(user && db){
      setSyncStatus('syncing');
      try{
        const {combined, raw, migratedFromLegacy}=await fetchAllGroups();
        if(Object.keys(combined).length){
          const cloudState=migrateCloudDoc(combined);
          state=mergeStates(state, cloudState);
          saveLocal();
        }
        await writeChangedGroups(raw, !!migratedFromLegacy);
        setSyncStatus('synced');
      }catch(e){ console.warn(e); setSyncStatus('error'); }
    }
  }, 800);
}
function ensureDay(d){ if(!state.daily[d]) state.daily[d]={}; if(!state.daily[d].entries) state.daily[d].entries={}; if(!state.daily[d].health) state.daily[d].health={}; }
let viewAsOverride=null; // null | 'mom' | 'daughter'
const VIEW_AS_EMAIL={ mom:'jinahkim2023@gmail.com' };
function effectiveRole(){ return viewAsOverride || EMAIL_ROLE[user&&user.email] || null; }
function currentAuthorKey(){
  if(viewAsOverride==='mom') return VIEW_AS_EMAIL.mom;
  if(viewAsOverride==='daughter') return 'daughter';
  if(user && EMAIL_ROLE[user.email]==='daughter') return 'daughter';
  return user ? user.email : 'local';
}
function authorLabel(entry, key){ return (entry&&entry.name) ? entry.name : (key==='local' ? '나' : key); }
function setSyncStatus(s){
  const el=document.getElementById('syncStatus');
  if(!el) return;
  el.textContent = s==='synced' ? '☁️ 동기화됨' : s==='syncing' ? '☁️ 동기화 중…' : s==='error' ? '⚠️ 동기화 오류' : '';
}

/* ---------- firebase ---------- */
let auth=null, db=null, user=null;
try{
  if(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && window.FIREBASE_CONFIG.apiKey!=='REPLACE_ME'){
    firebase.initializeApp(window.FIREBASE_CONFIG);
    auth=firebase.auth();
    db=firebase.firestore();
  }
}catch(e){ console.warn('firebase init skipped', e); }

function mergeById(localArr, cloudArr, deletedSet){
  // Local wins for any id we already have - this array is merged right before
  // WE write it back, so a matching cloud copy is by definition the version
  // from before whatever we just edited locally. Cloud only contributes ids
  // we don't have yet (e.g. something another device added since our last
  // sync), so a fresh edit here never gets silently reverted by its own save.
  const local=(localArr||[]).filter(x=>!(deletedSet && x && deletedSet.has(x.id)));
  const localIds=new Set(local.map(x=>x&&x.id));
  const cloudOnly=(cloudArr||[]).filter(x=>x && x.id && !localIds.has(x.id) && !(deletedSet && deletedSet.has(x.id)));
  return local.concat(cloudOnly);
}
function mergeKeyedArrays(localObj, cloudObj, deletedSet){
  const merged={};
  const keys=new Set([...Object.keys(localObj||{}), ...Object.keys(cloudObj||{})]);
  keys.forEach(k=>{ merged[k]=mergeById((localObj||{})[k], (cloudObj||{})[k], deletedSet); });
  return merged;
}
function mergeCategoryLists(localObj, cloudObj){
  const merged={};
  const keys=new Set([...Object.keys(localObj||{}), ...Object.keys(cloudObj||{})]);
  keys.forEach(k=>{
    const cloudList=(cloudObj||{})[k]||[];
    const localList=(localObj||{})[k]||[];
    merged[k]=cloudList.concat(localList.filter(x=>!cloudList.includes(x)));
  });
  return merged;
}
function mergeKeyedColorMaps(localObj, cloudObj){
  const merged={};
  const keys=new Set([...Object.keys(localObj||{}), ...Object.keys(cloudObj||{})]);
  keys.forEach(k=>{ merged[k]=Object.assign({}, (cloudObj||{})[k]||{}, (localObj||{})[k]||{}); });
  return merged;
}
function mergeTodoCategories(localObj, cloudObj){
  const merged={};
  const keys=new Set([...Object.keys(localObj||{}), ...Object.keys(cloudObj||{})]);
  keys.forEach(k=>{
    const cloudList=(cloudObj||{})[k]||[];
    const localList=(localObj||{})[k]||[];
    const names=new Set(cloudList.map(c=>c.name));
    merged[k]=cloudList.concat(localList.filter(c=>!names.has(c.name)));
  });
  return merged;
}
function mergeFlatCategoryList(localArr, cloudArr){
  const cloud=cloudArr||[];
  const names=new Set(cloud.map(c=>c.name));
  return cloud.concat((localArr||[]).filter(c=>c && !names.has(c.name)));
}
function mergeKeyedCategoryLists(localObj, cloudObj){
  const merged={};
  const keys=new Set([...Object.keys(localObj||{}), ...Object.keys(cloudObj||{})]);
  keys.forEach(k=>{ merged[k]=mergeFlatCategoryList((localObj||{})[k], (cloudObj||{})[k]); });
  return merged;
}
function mergeDaily(localDaily, cloudDaily){
  const merged=JSON.parse(JSON.stringify(localDaily||{}));
  Object.keys(cloudDaily||{}).forEach(date=>{
    const cd=cloudDaily[date]||{};
    if(!merged[date]) merged[date]={entries:{},health:{}};
    if(!merged[date].entries) merged[date].entries={};
    if(!merged[date].health) merged[date].health={};
    Object.keys(cd.entries||{}).forEach(k=>{ if(merged[date].entries[k]===undefined) merged[date].entries[k]=cd.entries[k]; });
    Object.keys(cd.health||{}).forEach(k=>{ if(merged[date].health[k]===undefined) merged[date].health[k]=cd.health[k]; });
  });
  return merged;
}
function mergeStudyBlocks(localSB, cloudSB){
  // A day's 144-slot array is treated as ONE unit, not merged slot-by-slot:
  // an empty slot ('') is ambiguous between "never painted" and "painted,
  // then deliberately cleared", so gap-filling per index from cloud would
  // silently resurrect a color the user just erased on this same array.
  // Cloud only supplies a whole day this device has never touched at all.
  const merged=JSON.parse(JSON.stringify(localSB||{}));
  Object.keys(cloudSB||{}).forEach(key=>{
    if(!merged[key]) merged[key]={};
    Object.keys(cloudSB[key]).forEach(date=>{
      if(merged[key][date]===undefined) merged[key][date]=cloudSB[key][date];
    });
  });
  return merged;
}
function mergeVehicle(localV, cloudV, deletedSet){
  const merged=JSON.parse(JSON.stringify(localV||{}));
  merged.fuel=mergeById(localV&&localV.fuel, cloudV&&cloudV.fuel, deletedSet);
  merged.maint=mergeById(localV&&localV.maint, cloudV&&cloudV.maint, deletedSet);
  merged.renewals=mergeById(localV&&localV.renewals, cloudV&&cloudV.renewals, deletedSet);
  merged.maintCycle=Object.assign({}, (cloudV&&cloudV.maintCycle)||{}, (localV&&localV.maintCycle)||{});
  ['plate','model','regDate','tireSize'].forEach(f=>{
    if(!merged[f] && cloudV && cloudV[f]) merged[f]=cloudV[f];
  });
  return merged;
}
function mergeHabitLog(localLog, cloudLog){
  const merged=JSON.parse(JSON.stringify(localLog||{}));
  Object.keys(cloudLog||{}).forEach(id=>{
    if(!merged[id]) merged[id]={};
    Object.keys(cloudLog[id]).forEach(k=>{ if(merged[id][k]===undefined) merged[id][k]=cloudLog[id][k]; });
  });
  return merged;
}
function mergeHabitsField(localVal, cloudVal, deletedSet){
  const mergeHabitsRole=(localRole, cloudRole)=>({
    daily: mergeById(localRole&&localRole.daily, cloudRole&&cloudRole.daily, deletedSet),
    weekly: mergeById(localRole&&localRole.weekly, cloudRole&&cloudRole.weekly, deletedSet)
  });
  return {
    dad: mergeHabitsRole(localVal&&localVal.dad, cloudVal&&cloudVal.dad),
    daughter: mergeHabitsRole(localVal&&localVal.daughter, cloudVal&&cloudVal.daughter)
  };
}
const KEY_MERGE_FN={
  schedule:mergeById, budget:mergeById, events:mergeById, study:mergeById,
  letters:mergeById, daughterActivity:mergeById, momActivity:mergeById, shoppingList:mergeById,
  reflections:mergeById, reflectionComments:mergeById,
  todos:mergeKeyedArrays, healthSchedule:mergeKeyedArrays,
  budgetCategories:mergeCategoryLists,
  daily:(l,c)=>mergeDaily(l,c),
  studyBlocks:(l,c)=>mergeStudyBlocks(l,c),
  vehicle:mergeVehicle,
  calendarDayColors:mergeKeyedColorMaps, monthNotes:mergeKeyedColorMaps,
  todoCategories:mergeTodoCategories,
  eventCategoriesByRole:mergeKeyedCategoryLists,
  habits:mergeHabitsField,
  gamification:mergeKeyedColorMaps, weightGoals:mergeKeyedColorMaps
};
function mergeSingleKey(key, localVal, cloudVal, deletedSet){
  if(key==='deletedIds') return [...deletedSet];
  if(key==='habitLog') return mergeHabitLog(localVal, cloudVal);
  const fn=KEY_MERGE_FN[key];
  if(fn) return fn(localVal, cloudVal, deletedSet);
  return cloudVal!==undefined ? cloudVal : localVal;
}
function mergeStates(localState, cloudState){
  const deletedSet=new Set([...(localState.deletedIds||[]), ...(cloudState.deletedIds||[])]);
  const merged=JSON.parse(JSON.stringify(cloudState));
  const allKeys=new Set([...Object.keys(localState||{}), ...Object.keys(cloudState||{})]);
  allKeys.forEach(k=>{ merged[k]=mergeSingleKey(k, localState[k], cloudState[k], deletedSet); });
  return merged;
}
function initAuth(){
  renderAuthArea();
  if(!auth) return;
  auth.onAuthStateChanged(async u=>{
    user=u;
    renderAuthArea();
    if(u && db){
      renderAll();
      setSyncStatus('syncing');
      try{
        const localState=state;
        const {combined, raw, migratedFromLegacy}=await fetchAllGroups();
        if(Object.keys(combined).length){
          const cloudState=migrateCloudDoc(combined);
          state=mergeStates(localState, cloudState);
        } else {
          state=localState;
        }
        await writeChangedGroups(raw, !!migratedFromLegacy);
        setSyncStatus('synced');
      }catch(e){ console.warn(e); setSyncStatus('error'); }
      saveLocal();
      renderAll();
      attachRealtimeSync();
    } else {
      detachAllRealtimeSync();
    }
  });
}
function doLogin(){
  if(!auth){ showToast('Firebase 설정 후 로그인할 수 있어요'); return; }
  const provider=new firebase.auth.GoogleAuthProvider();
  auth.signInWithPopup(provider).catch(e=>showToast('로그인 실패: '+e.message));
}
function renderAuthArea(){
  const el=document.getElementById('authArea');
  if(user){
    el.style.display='';
    el.innerHTML = `<span id="syncStatus"></span><span>${escapeHtml(user.displayName||user.email)}님</span><button class="btn small" id="logoutBtn">로그아웃</button>`;
    document.getElementById('logoutBtn').onclick=()=>auth.signOut();
    setSyncStatus('synced');
  } else if(auth){
    el.style.display='';
    el.innerHTML = `<button class="btn small" id="loginBtn">구글 로그인</button>`;
    document.getElementById('loginBtn').onclick=doLogin;
  } else {
    el.style.display='';
    el.innerHTML = `<span>로컬 저장 모드</span>`;
  }
  if(typeof updateViewAsButtons==='function') updateViewAsButtons();
}

/* ---------- modal / toast ---------- */
function openModal(html, opts){
  document.getElementById('modalBody').innerHTML=html;
  const modalEl=document.querySelector('.modal-bg .modal');
  modalEl.style.position='';
  modalEl.style.left='';
  modalEl.style.top='';
  modalEl.style.margin='';
  modalEl.style.maxWidth=(opts&&opts.maxWidth)?opts.maxWidth:'';
  modalEl.scrollTop=0;
  document.getElementById('modalBg').classList.add('show');
}
function closeModal(){ document.getElementById('modalBg').classList.remove('show'); closeDatePicker(); }
document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
(function initModalDrag(){
  const modalEl=document.querySelector('.modal-bg .modal');
  let dragging=false, startX=0, startY=0, startLeft=0, startTop=0;
  modalEl.addEventListener('pointerdown', e=>{
    if(e.pointerType!=='mouse') return;
    if(e.target.closest('button,input,textarea,select,label,a,.color-swatch')) return;
    dragging=true;
    const rect=modalEl.getBoundingClientRect();
    startLeft=rect.left; startTop=rect.top;
    startX=e.clientX; startY=e.clientY;
    modalEl.style.position='fixed';
    modalEl.style.margin='0';
    modalEl.style.left=startLeft+'px';
    modalEl.style.top=startTop+'px';
    modalEl.classList.add('dragging');
    modalEl.setPointerCapture(e.pointerId);
  });
  modalEl.addEventListener('pointermove', e=>{
    if(!dragging) return;
    const dx=e.clientX-startX, dy=e.clientY-startY;
    let newLeft=startLeft+dx, newTop=startTop+dy;
    newLeft=Math.max(-modalEl.offsetWidth+60, Math.min(newLeft, window.innerWidth-60));
    newTop=Math.max(0, Math.min(newTop, window.innerHeight-40));
    modalEl.style.left=newLeft+'px';
    modalEl.style.top=newTop+'px';
  });
  const endDrag=e=>{ dragging=false; modalEl.classList.remove('dragging'); try{modalEl.releasePointerCapture(e.pointerId);}catch(_){} };
  modalEl.addEventListener('pointerup', endDrag);
  modalEl.addEventListener('pointercancel', endDrag);
})();

/* ---------- date picker ---------- */
let activeDatePicker=null;
function outsideDatePickerClick(e){
  if(activeDatePicker && !activeDatePicker.contains(e.target)) closeDatePicker();
}
function closeDatePicker(){
  if(activeDatePicker){ activeDatePicker.remove(); activeDatePicker=null; document.removeEventListener('mousedown', outsideDatePickerClick); }
}
function openDatePicker(inputEl){
  closeDatePicker();
  const initial = inputEl.value ? parseDate(inputEl.value) : new Date();
  let viewMonth = new Date(initial.getFullYear(), initial.getMonth(), 1);
  const pop=document.createElement('div');
  pop.className='datepicker-pop';
  document.body.appendChild(pop);
  activeDatePicker=pop;
  function render(){
    const y=viewMonth.getFullYear(), m=viewMonth.getMonth();
    const firstDow=new Date(y,m,1).getDay();
    const daysInMonth=new Date(y,m+1,0).getDate();
    const totalCells=Math.ceil((firstDow+daysInMonth)/7)*7;
    const selStr=inputEl.value;
    let grid='';
    for(let i=0;i<totalCells;i++){
      const dayNum=i-firstDow+1;
      const dateObj=new Date(y,m,dayNum);
      const dateStr=fmtDate(dateObj);
      const inMonth=dayNum>=1 && dayNum<=daysInMonth;
      grid+=`<div class="cal-cell ${inMonth?'':'other'} ${dateStr===todayStr()?'today':''} ${dateStr===selStr?'sel':''}" data-date="${dateStr}"><div class="day-row"><span class="day-num">${dateObj.getDate()}</span></div></div>`;
    }
    pop.innerHTML=`
      <div class="datebar"><button class="iconbtn" id="dpPrev">‹</button><div class="d">${y}년 ${m+1}월</div><button class="iconbtn" id="dpNext">›</button></div>
      <div class="cal-grid">${['일','월','화','수','목','금','토'].map(d=>`<div class="cal-head">${d}</div>`).join('')}${grid}</div>
    `;
    pop.querySelector('#dpPrev').onclick=(e)=>{ e.stopPropagation(); viewMonth=new Date(y,m-1,1); render(); };
    pop.querySelector('#dpNext').onclick=(e)=>{ e.stopPropagation(); viewMonth=new Date(y,m+1,1); render(); };
    pop.querySelectorAll('.cal-cell').forEach(c=>c.onclick=(e)=>{
      e.stopPropagation();
      inputEl.value=c.dataset.date;
      inputEl.dispatchEvent(new Event('change',{bubbles:true}));
      closeDatePicker();
    });
  }
  render();
  const rect=inputEl.getBoundingClientRect();
  let left=rect.left, top=rect.bottom+4;
  if(left+250>window.innerWidth-8) left=window.innerWidth-258;
  if(left<8) left=8;
  if(top+300>window.innerHeight-8) top=Math.max(8, rect.top-304);
  pop.style.left=left+'px';
  pop.style.top=top+'px';
  setTimeout(()=>document.addEventListener('mousedown', outsideDatePickerClick), 0);
}
function attachDatePicker(id){
  const el=document.getElementById(id);
  if(!el) return;
  el.readOnly=true;
  el.classList.add('date-input');
  el.addEventListener('click', (e)=>{ e.stopPropagation(); openDatePicker(el); });
}
function showToast(msg){
  const t=document.getElementById('toast');
  t.textContent=msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer=setTimeout(()=>t.classList.remove('show'), 2200);
}

/* ---------- tabs ---------- */
const ALL_TAB_KEYS=['home','schedule','health','budget','vehicle','events','study','reflection'];
let activeTab='home';
function getVisibleTabs(){
  if(effectiveRole()==='daughter'){
    return [
      {key:'home',label:'🏠',title:'Home'},
      {key:'schedule',label:'📅',title:'Calendar'},
      {key:'study',label:'📚',title:'Learning'},
      {key:'health',label:'🏃',title:'Activity'},
      {key:'events',label:'⏳',title:'D-day'},
      {key:'budget',label:'💰',title:'Account'},
      {key:'reflection',label:'💭',title:'Reflection'}
    ];
  }
  return [
    {key:'home',label:'🏠',title:'Home'},
    {key:'schedule',label:'📅',title:'Calendar'},
    {key:'health',label:'🏃',title:'Health'},
    {key:'budget',label:'💰',title:'Budget'},
    {key:'vehicle',label:'🚗',title:'Vehicle'},
    {key:'events',label:'⏳',title:'D-day'},
    {key:'reflection',label:'💭',title:'Reflection'}
  ];
}
function renderTabs(){
  const tabs=getVisibleTabs();
  if(!tabs.some(t=>t.key===activeTab)) activeTab='home';
  document.getElementById('tabs').innerHTML = tabs.map(t=>`<button data-tab="${t.key}" class="${t.key===activeTab?'active':''}"${t.title?` title="${t.title}" style="font-size:22px;padding:6px 14px;"`:''}>${t.label}</button>`).join('');
  ALL_TAB_KEYS.forEach(k=>{
    const el=document.getElementById('tab-'+k);
    if(el) el.style.display = (k===activeTab) ? '' : 'none';
  });
}
document.getElementById('tabs').addEventListener('click', e=>{
  const btn=e.target.closest('button[data-tab]'); if(!btn) return;
  activeTab=btn.dataset.tab;
  renderTabs();
  // Weight-pace nudge now only fires when the Activity(건강) tab is opened,
  // not on every app load/refresh.
  if(activeTab==='health' && !viewAsOverride) checkWeightPaceNudge(effectiveRole());
});

function todayPillBtn(id){
  return `<button id="${id}" style="background:#000;color:#fff;border:none;border-radius:999px;padding:3px 12px;font-size:11px;font-weight:700;cursor:pointer;">Today</button>`;
}
const SCHED_COLORS=['rgba(255,173,173,0.55)','rgba(255,214,165,0.55)','rgba(202,255,191,0.55)','rgba(160,196,255,0.55)','rgba(189,178,255,0.55)'];
let scheduleColorPick=null;
let calendarColorPick=null;
function renderColorSwatches(selectedColor, groupId, includeDefault){
  const defaultBtn = includeDefault ? `<button type="button" class="color-swatch" data-color="__default__" title="기본색으로 되돌리기" style="width:20px;height:20px;border-radius:50%;background:var(--panel);border:${selectedColor==='__default__'?'3px solid var(--text)':'2px solid rgba(128,128,128,0.4)'};cursor:pointer;padding:0;box-shadow:0 0 0 1px rgba(0,0,0,0.15);"></button>` : '';
  return `<div class="row" style="gap:6px;" data-swatch-group="${groupId}">${defaultBtn}${SCHED_COLORS.map(c=>`<button type="button" class="color-swatch" data-color="${c}" style="width:20px;height:20px;border-radius:50%;background:${c};border:${selectedColor===c?'3px solid var(--text)':'2px solid transparent'};cursor:pointer;padding:0;box-shadow:0 0 0 1px rgba(0,0,0,0.15);"></button>`).join('')}</div>`;
}
function fmtShortDateDow(dateStr){
  const d=parseDate(dateStr);
  const dow=['일','월','화','수','목','금','토'][d.getDay()];
  return `${d.getMonth()+1}.${d.getDate()}(${dow})`;
}
function weekdayColor(dateStr){
  const dow=parseDate(dateStr).getDay();
  const holidays=getHolidaysForViewer(parseDate(dateStr).getFullYear());
  if(holidays[dateStr] || dow===0) return 'var(--weekend-sun)';
  if(dow===6) return 'var(--weekend-sat)';
  return '';
}
function headerDateHtml(dateStr){
  const isToday = dateStr===todayStr();
  const color=weekdayColor(dateStr);
  const holidays=getHolidaysForViewer(parseDate(dateStr).getFullYear());
  const holidayName=holidays[dateStr];
  const dateHtml = color ? `<span style="color:${color};">${fmtShortDateDow(dateStr)}</span>` : fmtShortDateDow(dateStr);
  const badgeText = holidayName || (isToday ? 'Today' : '');
  if(badgeText) return `<div style="line-height:1.4;"><div><span style="display:inline-block;background:#000;color:#fff;border-radius:999px;padding:1px 8px;font-size:12px;font-weight:700;white-space:nowrap;">${escapeHtml(badgeText)}</span></div><div>${dateHtml}</div></div>`;
  return dateHtml;
}
/* ---------- HOME ---------- */
let homeDate = todayStr();
const MOODS=[
  {key:'joy', img:'moods/emo_joy.png', label:'환희'},
  {key:'heart', img:'moods/emo_heart.png', label:'하트'},
  {key:'full', img:'moods/emo_full.png', label:'포만감'},
  {key:'normal', img:'moods/emo_normal.png', label:'보통'},
  {key:'sleepy', img:'moods/emo_sleepy.png', label:'졸림'},
  {key:'verysleepy', img:'moods/emo_verysleepy.png', label:'매우졸림'},
  {key:'sad', img:'moods/emo_sad.png', label:'우울'},
  {key:'angry', img:'moods/emo_angry.png', label:'화남'}
];
function moodByKey(key){ return MOODS.find(m=>m.key===key); }
function moodBtnHtml(m, selected){
  return `<button type="button" data-m="${m.key}" class="${selected?'sel':''}" title="${escapeHtml(m.label)}"><img src="${m.img}" alt="${escapeHtml(m.label)}"></button>`;
}
function moodIconHtml(key, size){
  if(!key) return '';
  const m=moodByKey(key);
  if(m) return `<img src="${m.img}" alt="${escapeHtml(m.label)}" title="${escapeHtml(m.label)}" style="width:${size||16}px;height:${size||16}px;object-fit:contain;vertical-align:middle;border-radius:4px;">`;
  return `<span style="font-size:${size||16}px;">${escapeHtml(key)}</span>`;
}
let diaryArchiveOpen=false;
let diaryArchiveIncludeFamily=false;
let letterViewMode=false;
let diaryEditing=false;
function lettersRowsHtml(){
  const letters=(state.letters||[]).slice().reverse();
  if(!letters.length) return `<div class="empty">아직 받은 편지가 없어요</div>`;
  return letters.map(l=>`
    <div class="list-item">
      <div class="content-text" style="flex:1;min-width:0;white-space:normal;word-break:break-word;">${escapeHtml(l.date)} <span class="pill">${escapeHtml(l.fromLabel||'')}</span> ${escapeHtml(l.text)}</div>
    </div>`).join('');
}
function myVisibleScheduleItems(dateStr){
  const allowed=getAllowedScheduleFilters();
  const virtualEventItems=state.events
    .filter(ev=>!(ev.hiddenFromDaughter && effectiveRole()==='daughter'))
    .map(ev=>({id:'evt-'+ev.id, date:fmtDate(eventOccurrence(ev)), time:'', title:'🎉 '+ev.name, owner:'common'}));
  const allItems=state.schedule.map(s=>({...s, owner:s.owner||'common'})).concat(virtualEventItems);
  const visible = allowed.includes('all') ? allItems : allItems.filter(it=>allowed.includes(it.owner));
  return visible.filter(it=>scheduleItemOccursOn(it,dateStr)).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
}
function myVisibleScheduleItemsUK(ukDateStr){
  const candidates=[-1,0,1].map(off=>fmtDate(addDays(parseDate(ukDateStr), off)));
  const results=[];
  candidates.forEach(korDate=>{
    myVisibleScheduleItems(korDate).forEach(it=>{
      if(!it.time){
        if(korDate===ukDateStr) results.push({...it});
        return;
      }
      const conv=koreaToUKFull(it.time, korDate);
      if(conv.date!==ukDateStr) return;
      let newEnd=it.endTime;
      if(it.endTime) newEnd=koreaToUKFull(it.endTime, korDate).time;
      results.push({...it, time:conv.time, endTime:newEnd});
    });
  });
  return results.sort((a,b)=>(a.time||'').localeCompare(b.time||''));
}
const DT_START_MIN=480; // 08:00
const DT_END_MIN=1380;  // 23:00 (last hour label; the area itself runs to 24:00)
const DT_STEP=60;
const DT_ROWS=(DT_END_MIN-DT_START_MIN)/DT_STEP+1; // 16
const DT_HOUR_PX=30;
const DT_PROP_SPAN_MIN=DT_ROWS*DT_STEP; // 960 (08:00~24:00)
const DT_PROP_HEIGHT=DT_ROWS*DT_HOUR_PX;
function dtPropTop(min){ return (min-DT_START_MIN)/DT_PROP_SPAN_MIN*DT_PROP_HEIGHT; }
function dtBoundaryLabel(min){
  if(min%1440===0) return '24:00';
  return pad2(Math.floor(min/60)%24)+':'+pad2(min%60);
}
function classifyDayItems(items){
  const before=[], after=[], prop=[];
  items.forEach(it=>{
    if(!it.time){ before.push(it); return; }
    const [h,mi]=it.time.split(':').map(Number);
    const startMin=h*60+mi;
    let endMin;
    if(it.endTime){
      const [eh,emi]=it.endTime.split(':').map(Number);
      endMin=eh*60+emi;
      if(endMin<=startMin) endMin+=1440; // spans past midnight into the next day
    } else {
      endMin=startMin+30;
    }
    if(startMin>=DT_START_MIN+DT_PROP_SPAN_MIN){ after.push(it); return; }
    if(endMin<=DT_START_MIN){ before.push(it); return; }
    const clampedStart=Math.max(startMin, DT_START_MIN);
    prop.push({it, startMin:clampedStart, endMin:Math.min(endMin, DT_START_MIN+DT_PROP_SPAN_MIN), trueStartMin:startMin, trueEndMin:endMin});
  });
  return {before, after, prop};
}
const DT_OWNER_PRIORITY={daughter:0, mom:1, dad:2, common:3};
function scheduleCreationOrder(it){
  const idx=state.schedule.findIndex(x=>x.id===it.id);
  return idx>=0?idx:9999;
}
function packOverlaps(prop){
  if(!prop.length) return [];
  const order=[...prop].sort((a,b)=>{
    const ra=DT_OWNER_PRIORITY[a.it.owner]!==undefined?DT_OWNER_PRIORITY[a.it.owner]:4;
    const rb=DT_OWNER_PRIORITY[b.it.owner]!==undefined?DT_OWNER_PRIORITY[b.it.owner]:4;
    if(ra!==rb) return ra-rb;
    const sa=a.trueStartMin!==undefined?a.trueStartMin:a.startMin;
    const sb=b.trueStartMin!==undefined?b.trueStartMin:b.startMin;
    if(sa!==sb) return sa-sb;
    return scheduleCreationOrder(a.it)-scheduleCreationOrder(b.it);
  });
  const overlaps=(a,b)=>a.startMin<b.endMin && a.endMin>b.startMin;
  const n=order.length;
  const depths=new Array(n).fill(1);
  for(let i=0;i<n;i++){
    let maxPrev=0;
    for(let j=0;j<i;j++){
      if(overlaps(order[i], order[j])) maxPrev=Math.max(maxPrev, depths[j]);
    }
    depths[i]=maxPrev+1;
  }
  const parent=order.map((_,i)=>i);
  function find(x){ while(parent[x]!==x){ parent[x]=parent[parent[x]]; x=parent[x]; } return x; }
  function union(a,b){ const ra=find(a), rb=find(b); if(ra!==rb) parent[ra]=rb; }
  for(let i=0;i<n;i++){
    for(let j=i+1;j<n;j++){
      if(overlaps(order[i], order[j])) union(i,j);
    }
  }
  const clusterMaxDepth={};
  order.forEach((p,i)=>{
    const root=find(i);
    clusterMaxDepth[root]=Math.max(clusterMaxDepth[root]||0, depths[i]);
  });
  return order.map((p,i)=>{
    const root=find(i);
    const N=clusterMaxDepth[root];
    const k=depths[i];
    const widthPct = N>0 ? (N-k+1)/N*100 : 100;
    return {...p, overlay:k>1, widthPct, z:k, cluster:root};
  });
}
const ROLE_EMOJI={dad:'🍷',mom:'💐',daughter:'🍼'};
const ROLE_BADGE_COLOR={dad:'#4d7fe0',mom:'#e0538f',daughter:'#9a5be0'};
const ROLE_AVATAR_IMG={dad:'badge-dad.png',mom:'badge-mom.png',daughter:'badge-daughter.png'};
function authorRoleOf(key){
  if(!key) return null;
  if(key==='daughter') return 'daughter';
  return EMAIL_ROLE[key] || null;
}
function authorBadge(key){
  const role=authorRoleOf(key);
  if(!role) return '';
  return `<span class="author-badge" style="background:#fff;border:1px solid rgba(0,0,0,0.15);">${ROLE_EMOJI[role]}</span>`;
}
function authorAvatar(key){
  const role=authorRoleOf(key);
  if(!role) return '';
  const img=ROLE_AVATAR_IMG[role];
  return img ? `<img class="author-avatar" src="${img}" alt="">` : authorBadge(key);
}
function dtChip(it, extraStyle, dayDate){
  const isVirtual = typeof it.id==='string' && it.id.startsWith('evt-');
  const dateAttr = dayDate ? ` data-add-date="${dayDate}"` : '';
  const extra=extraStyle||'';
  if(isVirtual){
    const fullText = it.memo ? `${it.title} · ${it.memo}` : it.title;
    const label = it.ddayCommon ? titleWithEmojiBadge(it.title) : escapeHtml(it.title);
    return `<div class="dt-evt${it.ddayCommon?' dt-evt-dday-common':''}"${extra?` style="${extra}"`:''} data-virtual="1" data-full="${escapeHtml(fullText)}"${dateAttr}>${label}</div>`;
  }
  const badge = authorBadge(it.createdBy);
  const bg = it.color || it.bgColor;
  const isCommon = it.owner==='common';
  const commonCls = isCommon ? ' dt-evt-common' : '';
  const colorStyle = (bg && !isCommon) ? `background:${bg};color:#181820;` : '';
  const styleAttr = (colorStyle||extra) ? ` style="${colorStyle}${extra}"` : '';
  const timeLabel = it.isContinuation ? `~${it.endTime} (전날부터)` : timeRangeLabel(it);
  const fullText = `${timeLabel?timeLabel+' ':''}${it.title}${it.memo?' · '+it.memo:''}`;
  const draggableAttr = (it.isContinuation || it.isCarryover) ? '' : ' draggable="true"';
  const titleHtml = isCommon ? titleWithEmojiBadge(it.title) : escapeHtml(it.title);
  return `<div class="dt-evt${commonCls}"${draggableAttr} data-item-id="${it.id}" data-full="${escapeHtml(fullText)}"${dateAttr}${styleAttr}>${badge}${timeLabel?escapeHtml(timeLabel)+' ':''}${titleHtml}</div>`;
}
function dtPropChipHtml(p, dayDate){
  const top=dtPropTop(p.startMin);
  const rawH=dtPropTop(p.endMin)-top;
  const height=Math.max(18, rawH);
  const leftStyle = p.overlay ? `left:${(100-p.widthPct).toFixed(2)}%;width:${p.widthPct.toFixed(2)}%;` : 'left:0;width:100%;';
  const shadow = p.overlay ? 'box-shadow:-2px 1px 6px rgba(0,0,0,0.3);' : '';
  const style=`position:absolute;box-sizing:border-box;top:${(top+1).toFixed(1)}px;height:${(height-2).toFixed(1)}px;${leftStyle}overflow:hidden;text-overflow:ellipsis;white-space:nowrap;z-index:${p.z};${shadow}`;
  return dtChip(p.it, style, p.it.isContinuation ? p.it.date : dayDate);
}
let dtTooltipEl=null;
function showDtTooltip(target, text){
  hideDtTooltip();
  const el=document.createElement('div');
  el.className='dt-tooltip';
  el.textContent=text;
  document.body.appendChild(el);
  const rect=target.getBoundingClientRect();
  let top=rect.top-el.offsetHeight-6;
  if(top<4) top=rect.bottom+6;
  let left=rect.left;
  if(left+el.offsetWidth>window.innerWidth-8) left=window.innerWidth-el.offsetWidth-8;
  if(left<4) left=4;
  el.style.top=top+'px';
  el.style.left=left+'px';
  dtTooltipEl=el;
}
function hideDtTooltip(){
  if(dtTooltipEl){ dtTooltipEl.remove(); dtTooltipEl=null; }
}
function dtHl(hhmm){
  const h=Number(hhmm.split(':')[0]);
  return [9,12,15,18,21,0].includes(h) ? `<span class="dt-hl">${hhmm}</span>` : hhmm;
}
let showCommonOnHome=false;
let showDaughterOnHome=false;
let showMineOnHome=true;
let showMomOnHome=false;
let parentHomeDefaultsApplied=false;
function applyDadToggleDefaultsOnce(){
  if(effectiveRole()==='dad' && !parentHomeDefaultsApplied){
    parentHomeDefaultsApplied=true;
    showCommonOnHome=true;
    showDaughterOnHome=true;
    showMomOnHome=false;
  }
}
let momToggleDefaultsApplied=false;
function applyMomToggleDefaultsOnce(){
  if(effectiveRole()==='mom' && !momToggleDefaultsApplied){
    momToggleDefaultsApplied=true;
    showMineOnHome=true;
    showCommonOnHome=true;
    showDaughterOnHome=false;
  }
}
let momWeightDefaultsApplied=false;
let daughterWeightDefaultsApplied=false;
let studyAnchor=todayStr();
let studyPaintMode=null; // null | 'study' | 'exercise' | 'housework' | 'erase'
function resolveItemColors(s, dateStr){
  const ov=s.colorOverrides && s.colorOverrides[dateStr];
  return {
    color: (ov && ov.color!==undefined) ? ov.color : s.color,
    bgColor: (ov && ov.bgColor!==undefined) ? ov.bgColor : s.bgColor
  };
}
function myHomeVisibleScheduleItems(dateStr){
  const role=effectiveRole();
  const virtualEventItems=state.events
    .filter(ev=>!(ev.hiddenFromDaughter && role==='daughter'))
    .map(ev=>({id:'evt-'+ev.id, date:fmtDate(eventOccurrence(ev)), time:'', title:'🎉 '+ev.name, owner:'common'}));
  const allItems=state.schedule.map(s=>({...s, owner:s.owner||'common', ...resolveItemColors(s,dateStr)})).concat(virtualEventItems);
  const visible = allItems.filter(it=>{
    if(!role) return it.owner==='common';
    if(it.owner===role) return role==='mom' ? showMineOnHome : true;
    if(it.owner==='daughter') return role!=='daughter' && showDaughterOnHome;
    if(it.owner==='mom') return role==='dad' && showMomOnHome;
    if(it.owner==='common') return showCommonOnHome;
    return false;
  });
  return visible.filter(it=>scheduleItemOccursOn(it,dateStr)).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
}
function dtTimeColHtml(showNowMarker, nowMinutes){
  const hourLabels=Array.from({length:DT_ROWS},(_,i)=>{
    const min=DT_START_MIN+i*DT_STEP;
    const hhmm=pad2(Math.floor(min/60))+':00';
    const style = i===0 ? 'top:2px;transform:none;' : `top:${i*DT_HOUR_PX}px;`;
    return `<span class="dtp-timelabel" style="${style}">${dtHl(hhmm)}</span>`;
  }).join('');
  const endLabel=`<span class="dtp-timelabel" style="top:${DT_PROP_HEIGHT}px;font-weight:700;color:var(--text);">${dtBoundaryLabel(DT_START_MIN+DT_PROP_SPAN_MIN)}</span>`;
  const nowInProp=showNowMarker && nowMinutes>=DT_START_MIN && nowMinutes<DT_START_MIN+DT_PROP_SPAN_MIN;
  const nowArrow=nowInProp?`<span style="position:absolute;left:0;top:${dtPropTop(nowMinutes).toFixed(1)}px;transform:translateY(-50%);color:#e5383b;font-size:10px;">▶</span>`:'';
  const nowBefore=showNowMarker && nowMinutes<DT_START_MIN ? `<span style="color:#e5383b;">▶</span> ` : '';
  return `
    <div class="dtp-timecol">
      <div class="dtp-head"></div>
      <div class="dtp-edge"><div>${nowBefore}${dtHl('08:00')}</div><div>이전</div></div>
      <div class="dtp-prop" style="height:${DT_PROP_HEIGHT}px;">${hourLabels}${endLabel}${nowArrow}</div>
      <div class="dtp-edge"></div>
      <div class="dtp-edge" style="font-weight:700;">D-day</div>
    </div>`;
}
function scheduleItemTimeRange(it){
  const [h,mi]=it.time.split(':').map(Number);
  const startMin=h*60+mi;
  let endMin;
  if(it.endTime){
    const [eh,emi]=it.endTime.split(':').map(Number);
    endMin=eh*60+emi;
    if(endMin<=startMin) endMin+=1440;
  } else {
    endMin=startMin+30;
  }
  return {startMin, endMin};
}
function dtAfterZoneHtml(carryoverList, afterList, byId, dayDate){
  // Items that visually run off the bottom of the proportional area (past
  // 19:00) still need SOME trace in the "이후" zone below, or they read as
  // cut off. Each carryover gets a translucent ghost chip here that shares
  // the SAME priority/width computation as genuine "이후" items, so a real
  // overlap between the two renders as a layered, semi-transparent stack
  // instead of two independent full-width rows.
  const entries=[];
  carryoverList.forEach(p=>{
    const info=byId[p.it.id];
    const ghostIt={...p.it, isCarryover:true};
    entries.push(info ? {...info, it:ghostIt} : {it:ghostIt, overlay:false, widthPct:100, z:1, cluster:'c'+p.it.id});
  });
  afterList.forEach(it=>{
    const info=byId[it.id];
    entries.push(info || {it, overlay:false, widthPct:100, z:1, cluster:it.id});
  });
  const groups={};
  const order=[];
  entries.forEach(e=>{
    const key=e.cluster!==undefined?e.cluster:e.it.id;
    if(!groups[key]){ groups[key]=[]; order.push(key); }
    groups[key].push(e);
  });
  return order.map(key=>{
    const members=groups[key];
    // A carryover ghost is the continuation of the block sitting directly
    // above it in the proportional area (see dtPropChipHtml's matching flat
    // top corners) - flatten its top corners and pull it flush against that
    // block so the pair reads as one seam instead of two stacked pills.
    if(members.length===1 && !members[0].overlay){
      const p=members[0];
      const ghost=p.it.isCarryover ? 'opacity:0.55;border-radius:0 0 6px 6px;margin-top:-3px;' : '';
      return dtChip(p.it, ghost, dayDate);
    }
    const H=20;
    const hasCarry=members.some(m=>m.it.isCarryover);
    const chips=members.map(p=>{
      const ghost=p.it.isCarryover ? 'opacity:0.6;border-radius:0 0 6px 6px;' : '';
      const posStyle=p.overlay ? `left:${(100-p.widthPct).toFixed(2)}%;width:${p.widthPct.toFixed(2)}%;` : 'left:0;width:100%;';
      const shadow=p.overlay ? 'box-shadow:-2px 1px 6px rgba(0,0,0,0.25);' : '';
      const style=`position:absolute;top:0;height:${H}px;box-sizing:border-box;${posStyle}overflow:hidden;text-overflow:ellipsis;white-space:nowrap;z-index:${p.z};${shadow}${ghost}`;
      return dtChip(p.it, style, dayDate);
    }).join('');
    const wrapperMargin=hasCarry ? 'margin-top:-3px;' : '';
    return `<div style="position:relative;height:${H}px;margin-bottom:2px;${wrapperMargin}">${chips}</div>`;
  }).join('');
}
function dtDayColInnerHtml(d, items){
  const {before, after, prop}=classifyDayItems(items);
  // Overlap priority must be computed across prop+after together (using each
  // item's TRUE, uncapped time range) so a prop item that visually ends at
  // 19:00 but really continues later still competes fairly against an
  // after-bucket item it genuinely overlaps - and whichever side loses gets
  // narrowed on ITS OWN chip, not just referenced and discarded.
  const propForOverlap = prop.map(p=>({it:p.it, startMin:p.trueStartMin, endMin:p.trueEndMin}));
  const afterForOverlap = after.map(it=>({it, ...scheduleItemTimeRange(it)}));
  const unified = packOverlaps(propForOverlap.concat(afterForOverlap));
  const byId={};
  unified.forEach(p=>{ byId[p.it.id]=p; });
  const hourBands=Array.from({length:DT_ROWS},(_,i)=>{
    const min=DT_START_MIN+i*DT_STEP;
    const hhmm=pad2(Math.floor(min/60))+':'+pad2(min%60);
    return `<div class="dt-cell dtp-hourband" style="top:${i*DT_HOUR_PX}px;height:${DT_HOUR_PX}px;" data-add-date="${d}" data-add-time="${hhmm}"></div>`;
  }).join('');
  const propChips=prop.map(p=>{
    const info=byId[p.it.id]||{overlay:false, widthPct:100, z:1};
    return dtPropChipHtml({...p, overlay:info.overlay, widthPct:info.widthPct, z:info.z}, d);
  }).join('');
  // The proportional area now runs all the way to 24:00, so an item ending
  // past midnight is already fully drawn up to the day boundary here and
  // picked up as a "전날부터" continuation chip on the NEXT day - it no
  // longer needs a duplicate ghost trace in this day's 이후 zone too.
  const afterChips=dtAfterZoneHtml([], after, byId, d);
  const beforeHtml=`<div class="dt-cell dtp-edge" data-add-date="${d}" data-add-time="07:00">${before.map(it=>dtChip(it, '', it.isContinuation?it.date:undefined)).join('')}</div>`;
  const afterHtml=`<div class="dt-cell dtp-edge" data-add-date="${d}" data-add-time="19:00">${afterChips}</div>`;
  return `${beforeHtml}<div class="dtp-prop" style="height:${DT_PROP_HEIGHT}px;">${hourBands}${propChips}</div>${afterHtml}`;
}
function renderDayTimelines(){
  const dayCount=multiDayCount();
  const dayOffset=Math.floor((dayCount-1)/2);
  const days=Array.from({length:dayCount},(_,n)=>fmtDate(addDays(parseDate(homeDate), n-dayOffset)));
  const itemsByDay=days.map(d=>{
    const own=myHomeVisibleScheduleItems(d).filter(it=>!String(it.id).startsWith('evt-'));
    const prevDate=fmtDate(addDays(parseDate(d),-1));
    const prevOwn=myHomeVisibleScheduleItems(prevDate).filter(it=>!String(it.id).startsWith('evt-'));
    const continuations=prevOwn.filter(it=>{
      if(!it.time || !it.endTime) return false;
      const [h,mi]=it.time.split(':').map(Number), [eh,emi]=it.endTime.split(':').map(Number);
      return (eh*60+emi)<=(h*60+mi);
    }).map(it=>({...it, time:'00:00', isContinuation:true}));
    return own.concat(continuations);
  });
  const nowInfo=nowInfoForRole(effectiveRole());
  const showNowMarker=days.includes(nowInfo.dateStr);
  const nowMinutes=nowInfo.hour*60;
  const ddayRole=effectiveRole();
  const timeColHtml=dtTimeColHtml(showNowMarker, nowMinutes);
  const dayColsHtml=days.map((d,i)=>{
    const isFirst=i===0, isLast=i===days.length-1;
    const dateText=headerDateHtml(d);
    const prevBtn=isFirst?`<button class="iconbtn" id="dtPrevBtn" style="font-size:13px;width:20px;height:20px;flex-shrink:0;">◀</button>`:'';
    const nextBtn=isLast?`<button class="iconbtn" id="dtNextBtn" style="font-size:13px;width:20px;height:20px;flex-shrink:0;">▶</button>`:'';
    const justify=isFirst?'flex-start':isLast?'flex-end':'center';
    const headHtml=`<div class="dtp-head row" style="justify-content:${justify};flex-wrap:nowrap;gap:2px;">${prevBtn}${dateText}${nextBtn}</div>`;
    const evs=state.events.filter(ev=>!(ev.hiddenFromDaughter && ddayRole==='daughter') && fmtDate(eventOccurrence(ev))===d)
      .map(ev=>({id:'evt-dday-'+ev.id, title:(isEventCompleted(ev)?'(完) ':'')+ev.name, memo:ev.memo, ddayCommon:ddayRole!=='daughter'}));
    const ddayHtml=`<div class="dt-cell dtp-edge">${evs.map(ev=>dtChip(ev)).join('')}</div>`;
    return `${i>0?'<div class="dtp-gap"></div>':''}<div class="dtp-daycol">${headHtml}${dtDayColInnerHtml(d, itemsByDay[i])}${ddayHtml}</div>`;
  }).join('');
  const role=effectiveRole();
  return `
    <div class="dt-panel">
      <div class="row" style="justify-content:space-between;margin-bottom:8px;gap:10px;align-items:center;">
        <div class="row" style="gap:8px;align-items:center;">
          ${renderColorSwatches(scheduleColorPick, 'paint')}
          ${!days.includes(todayStr())?todayPillBtn('dtTodayBtn'):''}
        </div>
        <div class="row" style="gap:10px;">
          ${role==='mom' ? `<label class="pill" style="cursor:pointer;"><input type="checkbox" id="showMineToggleHome" ${showMineOnHome?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">My</label>` : ''}
          ${role==='dad' ? `<label class="pill" style="cursor:pointer;"><input type="checkbox" id="showMomToggleHome" ${showMomOnHome?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">아내</label>` : ''}
          ${role && role!=='daughter' ? `<label class="pill" style="cursor:pointer;"><input type="checkbox" id="showDaughterToggleHome" ${showDaughterOnHome?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">딸</label>` : ''}
          <label class="pill pill-common" style="cursor:pointer;"><input type="checkbox" id="showCommonToggleHome" ${showCommonOnHome?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">가족공통</label>
        </div>
      </div>
      ${scheduleColorPick?`<div class="meta" style="margin-bottom:6px;">🎨 색상을 적용할 일정을 클릭하세요</div>`:''}
      <div style="overflow-x:auto;">
        <div class="dtp-wrap">${timeColHtml}${dayColsHtml}</div>
      </div>
    </div>
  `;
}
function moveScheduleItem(id, newDate, newTime){
  const item=state.schedule.find(x=>x.id===id);
  if(!item) return;
  if(!canManageSchedule(item)){ showToast('가족공통 일정은 작성자만 이동할 수 있어요'); return; }
  if(item.time && item.endTime){
    const [sh,smi]=item.time.split(':').map(Number);
    const [eh,emi]=item.endTime.split(':').map(Number);
    const durMin=(eh*60+emi)-(sh*60+smi);
    const [nh,nmi]=newTime.split(':').map(Number);
    let endMin=Math.max(0, Math.min(1439, nh*60+nmi+durMin));
    item.endTime=pad2(Math.floor(endMin/60))+':'+pad2(endMin%60);
  }
  item.date=newDate;
  item.time=newTime;
  queueSave(); renderSchedule(); renderHome();
  showToast('일정을 이동했어요');
}
function bindDayTimelineEvents(){
  const el=document.getElementById('tab-home');
  bindShowCommonToggle('showCommonToggleHome');
  const showDaughterToggle=document.getElementById('showDaughterToggleHome');
  if(showDaughterToggle) showDaughterToggle.addEventListener('change', e=>{
    showDaughterOnHome=e.target.checked;
    renderHome(); renderSchedule();
  });
  const showMineToggle=document.getElementById('showMineToggleHome');
  if(showMineToggle) showMineToggle.addEventListener('change', e=>{
    showMineOnHome=e.target.checked;
    renderHome(); renderSchedule();
  });
  const showMomToggle=document.getElementById('showMomToggleHome');
  if(showMomToggle) showMomToggle.addEventListener('change', e=>{
    showMomOnHome=e.target.checked;
    renderHome(); renderSchedule();
  });
  const dtTodayBtn=document.getElementById('dtTodayBtn');
  if(dtTodayBtn) dtTodayBtn.onclick=()=>{
    homeDate=todayStr();
    renderHome();
  };
  el.querySelectorAll('[data-swatch-group="paint"] .color-swatch').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const c=btn.dataset.color;
      scheduleColorPick = (scheduleColorPick===c) ? null : c;
      renderHome();
    });
  });
  const dtPrevBtn=document.getElementById('dtPrevBtn');
  if(dtPrevBtn) dtPrevBtn.onclick=()=>{
    homeDate=fmtDate(addDays(parseDate(homeDate),-1));
    renderHome();
  };
  const dtNextBtn=document.getElementById('dtNextBtn');
  if(dtNextBtn) dtNextBtn.onclick=()=>{
    homeDate=fmtDate(addDays(parseDate(homeDate),1));
    renderHome();
  };
  el.querySelectorAll('.dt-cell').forEach(td=>{
    td.addEventListener('click', e=>{
      if(e.target.closest('.dt-evt')) return;
      openScheduleModal(null, {date:td.dataset.addDate, time:td.dataset.addTime});
    });
    td.addEventListener('dragover', e=>{ e.preventDefault(); td.classList.add('dt-dragover'); });
    td.addEventListener('dragleave', ()=>{ td.classList.remove('dt-dragover'); });
    td.addEventListener('drop', e=>{
      e.preventDefault();
      td.classList.remove('dt-dragover');
      const id=e.dataTransfer.getData('text/plain');
      if(!id) return;
      moveScheduleItem(id, td.dataset.addDate, td.dataset.addTime);
    });
  });
  el.querySelectorAll('.dt-evt[data-item-id]').forEach(chip=>{
    chip.addEventListener('click', e=>{
      e.stopPropagation();
      const item=state.schedule.find(x=>x.id===chip.dataset.itemId);
      if(!item) return;
      const cell=chip.closest('.dt-cell');
      const occurDate=chip.dataset.addDate || (cell?cell.dataset.addDate:null);
      if(scheduleColorPick){
        const isRepeating = item.repeat && item.repeat!=='none';
        if(isRepeating && occurDate){
          if(!item.colorOverrides) item.colorOverrides={};
          const curColor=(item.colorOverrides[occurDate]||{}).color;
          if(curColor===scheduleColorPick){
            item.colorOverrides[occurDate]={...(item.colorOverrides[occurDate]||{}), color:null};
            scheduleColorPick=null;
          } else {
            item.colorOverrides[occurDate]={...(item.colorOverrides[occurDate]||{}), color:scheduleColorPick};
          }
        } else {
          if(item.color===scheduleColorPick){
            item.color=null;
            scheduleColorPick=null;
          } else {
            item.color=scheduleColorPick;
          }
        }
        queueSave(); renderHome();
        return;
      }
      openScheduleModal(item, null, occurDate);
    });
    chip.addEventListener('dragstart', e=>{
      e.dataTransfer.setData('text/plain', chip.dataset.itemId);
      e.dataTransfer.effectAllowed='move';
    });
  });
  el.querySelectorAll('.dt-evt[data-virtual]').forEach(chip=>{
    chip.addEventListener('click', e=>{
      e.stopPropagation();
      showToast('D-day 탭에서 수정할 수 있어요');
    });
  });
  el.querySelectorAll('.dt-evt[data-full]').forEach(chip=>{
    chip.addEventListener('mouseenter', ()=>showDtTooltip(chip, chip.dataset.full));
    chip.addEventListener('mouseleave', hideDtTooltip);
  });
}
function myTodos(){
  const key=currentAuthorKey();
  if(!state.todos) state.todos={};
  if(!state.todos[key]) state.todos[key]=[];
  return state.todos[key];
}
const TODO_CATEGORY_DEFAULT=[
  {name:'학습', color:'#FFADAD'},
  {name:'다이어트', color:'#FFD6A5'},
  {name:'건강/운동', color:'#CAFFBF'},
  {name:'기타', color:'#A0C4FF'}
];
function myTodoCategories(){
  const key=currentAuthorKey();
  if(!state.todoCategories) state.todoCategories={};
  if(!state.todoCategories[key]) state.todoCategories[key]=TODO_CATEGORY_DEFAULT.map(c=>({...c}));
  return state.todoCategories[key];
}
let todoSortBy='dueDate';
let expenseSortKey=null;
let incomeSortKey=null;
function todosForToday(){
  const list=myTodos().filter(t=>{
    if(t.createdDate && t.createdDate>homeDate) return false;
    if(t.repeat && t.repeat!=='none') return todoOccursOn(t, homeDate);
    return !t.done || t.dueDate>=homeDate;
  });
  return list.sort((a,b)=>{
    if(todoSortBy==='task') return a.task.localeCompare(b.task);
    if(todoSortBy==='category') return (a.category||'').localeCompare(b.category||'') || a.dueDate.localeCompare(b.dueDate);
    return a.dueDate.localeCompare(b.dueDate);
  });
}
function todoProgressPct(list, dateStr){
  if(!list.length) return null;
  const done=list.filter(t=>isTodoDoneOn(t, dateStr)).length;
  return Math.round(done/list.length*100);
}
function computeDailyProgress(dateStr, authorKey){
  const list=(state.todos&&state.todos[authorKey])||[];
  const active=list.filter(t=>t.createdDate<=dateStr && t.dueDate>=dateStr);
  if(!active.length) return null;
  const done=active.filter(t=>t.doneDate && t.doneDate<=dateStr).length;
  return Math.round(done/active.length*100);
}
function commitNewTodo(){
  const taskEl=document.getElementById('newTodoTask');
  const dueEl=document.getElementById('newTodoDue');
  const catEl=document.getElementById('newTodoCat');
  if(!taskEl||!dueEl) return;
  const task=taskEl.value.trim();
  const due=dueEl.value||todayStr();
  if(!task){ showToast('할 일을 입력해주세요'); return; }
  const defaultCat=myTodoCategories()[myTodoCategories().length-1];
  const category=(catEl && catEl.value) ? catEl.value : (defaultCat?defaultCat.name:'');
  myTodos().push({id:uid(), task, dueDate:due, dueTime:'', category, done:false, doneDate:'', createdDate:todayStr()});
  queueSave(); renderHome();
  showToast('할 일이 추가되었어요');
}
const TODO_REPEAT_LABELS={none:'반복 안함',daily:'매일',weekday:'매일(평일만)',weekly:'매주',monthly:'매월',yearly:'매년'};
function todoOccursOn(t, dateStr){
  if(!t.repeat || t.repeat==='none') return t.dueDate===dateStr;
  if(dateStr<t.dueDate) return false;
  if(t.repeatEndDate && dateStr>t.repeatEndDate) return false;
  const base=parseDate(t.dueDate), target=parseDate(dateStr);
  if(t.repeat==='daily') return true;
  if(t.repeat==='weekday'){
    const dow=target.getDay();
    if(dow===0||dow===6) return false;
    const holidays=getHolidaysForViewer(target.getFullYear());
    return !holidays[dateStr];
  }
  if(t.repeat==='weekly') return base.getDay()===target.getDay();
  if(t.repeat==='monthly') return base.getDate()===target.getDate();
  if(t.repeat==='yearly') return base.getMonth()===target.getMonth() && base.getDate()===target.getDate();
  return false;
}
function isTodoDoneOn(t, dateStr){
  if(t.repeat && t.repeat!=='none') return !!(t.doneLog && t.doneLog[dateStr]);
  return !!t.done;
}
function setTodoDoneOn(t, dateStr, done){
  if(t.repeat && t.repeat!=='none'){
    if(!t.doneLog) t.doneLog={};
    if(done) t.doneLog[dateStr]=true; else delete t.doneLog[dateStr];
  } else {
    t.done=done;
    t.doneDate=done?todayStr():'';
  }
}
function mdLabel(dateStr){
  const d=parseDate(dateStr);
  return `${d.getMonth()+1}월 ${d.getDate()}일`;
}
function todoHistoryHtml(t){
  const rows=[`최초 작성 ${mdLabel(t.createdDate||todayStr())}`];
  (t.editHistory||[]).slice().reverse().forEach(h=>{
    rows.push(`수정 ${mdLabel(h.date)} ${h.time} 수정 (${h.fields.join(', ')})`);
  });
  return `<div class="meta" style="margin-top:10px;">${rows.map(r=>`<div>${escapeHtml(r)}</div>`).join('')}</div>`;
}
function openTodoEditModal(id){
  const list=myTodos();
  const t=list.find(x=>x.id===id);
  if(!t) return;
  const cats=myTodoCategories();
  const catOptions = (t.category && !cats.some(c=>c.name===t.category)) ? cats.concat([{name:t.category,color:'#ddd'}]) : cats;
  const [curH,curM]=(t.dueTime||'18:00').split(':');
  const hourOptions=Array.from({length:24},(_,h)=>pad2(h));
  const minOptions=['00','10','20','30','40','50'];
  const isRepeatNow = t.repeat && t.repeat!=='none';
  const doneTodayNow = isTodoDoneOn(t, homeDate);
  openModal(`
    <h3>To do 수정</h3>
    <div class="field"><label>할 일</label><input id="mTask" value="${escapeHtml(t.task)}"></div>
    <div class="grid2" style="margin-top:18px;">
      <div class="field"><label id="mDueLabel">${isRepeatNow?'시작일 (반복 기준일)':'D-day 날짜'}</label><input type="text" readonly class="date-input" id="mDue" value="${t.dueDate}"></div>
      <div class="field"><label>시간 (선택)</label>
        <div class="row" style="gap:4px;">
          <select id="mDueHour" style="flex:1;min-width:0;"><option value="">--시</option>${hourOptions.map(h=>`<option value="${h}" ${curH===h?'selected':''}>${h}시</option>`).join('')}</select>
          <select id="mDueMin" style="flex:1;min-width:0;"><option value="">--분</option>${minOptions.map(m=>`<option value="${m}" ${curM===m?'selected':''}>${m}분</option>`).join('')}</select>
        </div>
      </div>
    </div>
    <div class="field" style="margin-top:18px;">
      <div class="row" style="justify-content:space-between;align-items:center;">
        <label style="margin:0;">카테고리</label>
        <button type="button" class="link-btn" id="manageTodoCatBtn">카테고리 관리</button>
      </div>
      <div class="row" style="gap:6px;flex-wrap:wrap;">
        ${catOptions.map(c=>`<label class="pill" style="cursor:pointer;background:${t.category===c.name?c.color:'var(--panel2)'};border-color:${c.color};"><input type="radio" name="mCat" value="${escapeHtml(c.name)}" ${t.category===c.name?'checked':''} style="margin-right:4px;">${escapeHtml(c.name)}</label>`).join('')}
      </div>
    </div>
    <label class="pill" style="cursor:pointer;display:inline-block;margin:6px 0;"><input type="checkbox" id="mDone" ${doneTodayNow?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">완료${isRepeatNow?' (오늘 기준)':''}</label>
    <div class="row" style="justify-content:space-between;align-items:center;margin-top:6px;">
      <button type="button" class="btn small" id="repeatToggleBtn">🔁 ${TODO_REPEAT_LABELS[t.repeat||'none']}</button>
    </div>
    <div id="repeatOptions" style="display:${isRepeatNow?'':'none'};margin-top:8px;">
      <div class="row" style="gap:6px;flex-wrap:wrap;">
        ${Object.keys(TODO_REPEAT_LABELS).map(r=>`<label class="pill" style="cursor:pointer;"><input type="radio" name="mTodoRepeat" value="${r}" ${((t.repeat||'none')===r)?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">${TODO_REPEAT_LABELS[r]}</label>`).join('')}
      </div>
      <div class="field" style="margin-top:10px;">
        <label>반복 종료일 (선택, 비워두면 무기한 반복)</label>
        <div class="row" style="gap:6px;align-items:center;">
          <input type="text" readonly class="date-input" id="mRepeatEnd" value="${t.repeatEndDate||''}" placeholder="비워두면 무기한" style="flex:1;min-width:0;">
          <button type="button" class="btn small" id="mRepeatEndClear">지우기</button>
        </div>
      </div>
      <div class="meta" style="margin-top:6px;">반복 종료일까지 매일(반복 주기에 맞춰) 목록에 표시되고, 완료 체크는 그날그날 따로 기록돼요</div>
    </div>
    <div class="modal-actions">
      <button class="btn danger" id="mDelete">삭제</button>
      <button class="btn" id="mCancel">취소</button>
      <button class="btn primary" id="mSave">저장</button>
    </div>
    ${todoHistoryHtml(t)}
  `);
  attachDatePicker('mDue');
  attachDatePicker('mRepeatEnd');
  document.getElementById('mRepeatEndClear').onclick=()=>{ document.getElementById('mRepeatEnd').value=''; };
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('manageTodoCatBtn').onclick=()=>openTodoCategoryManageModal();
  document.getElementById('repeatToggleBtn').onclick=()=>{
    const el=document.getElementById('repeatOptions');
    el.style.display = el.style.display==='none' ? '' : 'none';
  };
  document.getElementById('mSave').onclick=()=>{
    const before={task:t.task, dueDate:t.dueDate, dueTime:t.dueTime, category:t.category, repeat:t.repeat, repeatEndDate:t.repeatEndDate, doneToday:isTodoDoneOn(t, homeDate)};
    t.task=document.getElementById('mTask').value.trim()||t.task;
    t.dueDate=document.getElementById('mDue').value||t.dueDate;
    const h=document.getElementById('mDueHour').value, mi=document.getElementById('mDueMin').value;
    t.dueTime=(h&&mi)?`${h}:${mi}`:'';
    t.category=(document.querySelector('input[name="mCat"]:checked')||{}).value||t.category;
    t.repeat=(document.querySelector('input[name="mTodoRepeat"]:checked')||{}).value||'none';
    t.repeatEndDate = (t.repeat!=='none') ? (document.getElementById('mRepeatEnd').value||'') : '';
    const doneNow=document.getElementById('mDone').checked;
    setTodoDoneOn(t, homeDate, doneNow);
    const changedFields=[];
    if(before.task!==t.task) changedFields.push('내용');
    if(before.dueDate!==t.dueDate) changedFields.push('날짜');
    if(before.dueTime!==t.dueTime) changedFields.push('시간');
    if(before.category!==t.category) changedFields.push('카테고리');
    if(before.repeat!==t.repeat) changedFields.push('반복');
    if(before.repeatEndDate!==t.repeatEndDate) changedFields.push('반복종료일');
    if(before.doneToday!==isTodoDoneOn(t, homeDate)) changedFields.push('완료');
    if(changedFields.length){
      if(!t.editHistory) t.editHistory=[];
      const now=new Date();
      t.editHistory.push({date:todayStr(), time:`${pad2(now.getHours())}:${pad2(now.getMinutes())}`, fields:changedFields});
    }
    queueSave(); closeModal(); renderHome();
  };
  document.getElementById('mDelete').onclick=()=>{
    if(!confirm('이 할 일을 삭제할까요?')) return;
    const key=currentAuthorKey();
    state.todos[key]=state.todos[key].filter(x=>x.id!==id);
    markDeleted(id);
    queueSave(); closeModal(); renderHome();
  };
}
function openTodoCategoryManageModal(){
  const cats=myTodoCategories();
  openModal(`
    <h3>할 일 카테고리 관리</h3>
    <div class="meta" style="margin-bottom:10px;">여기서 관리하는 카테고리는 지금 로그인한 계정에만 적용돼요.</div>
    ${cats.map((c,i)=>{
      const cnt=myTodos().filter(t=>t.category===c.name).length;
      return `<div class="list-item"><div class="row" style="gap:8px;align-items:center;"><span style="width:14px;height:14px;border-radius:50%;background:${c.color};display:inline-block;flex-shrink:0;"></span>${escapeHtml(c.name)}${cnt?` <span class="meta">(${cnt}건 사용중)</span>`:''}</div><div class="row" style="gap:4px;"><button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-todocat="${i}" title="수정">✏️</button><button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-todocat="${i}" title="삭제">✕</button></div></div>`;
    }).join('')}
    <div class="modal-actions" style="justify-content:flex-start;">
      <button class="btn primary small" id="addTodoCatBtn">+ 새 카테고리</button>
    </div>
    <div class="modal-actions"><button class="btn" id="mCancel">닫기</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('addTodoCatBtn').onclick=()=>openTodoCategoryEditModal(null);
  document.querySelectorAll('[data-edit-todocat]').forEach(b=>b.onclick=()=>openTodoCategoryEditModal(Number(b.dataset.editTodocat)));
  document.querySelectorAll('[data-del-todocat]').forEach(b=>b.onclick=()=>{
    const idx=Number(b.dataset.delTodocat);
    const cat=cats[idx];
    const cnt=myTodos().filter(t=>t.category===cat.name).length;
    const msg = cnt>0 ? `"${cat.name}" 카테고리를 사용한 할 일이 ${cnt}건 있어요. 그래도 삭제할까요? (기존 할 일은 카테고리 없음으로 남아요)` : `"${cat.name}" 카테고리를 삭제할까요?`;
    if(!confirm(msg)) return;
    cats.splice(idx,1);
    queueSave(); openTodoCategoryManageModal();
  });
}
function openTodoCategoryEditModal(idx){
  const cats=myTodoCategories();
  const existing = idx!=null ? cats[idx] : null;
  let selectedColor = existing ? existing.color : SCHED_COLORS[0];
  openModal(`
    <div class="row" style="justify-content:space-between;align-items:center;padding-right:30px;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
      <h3 style="margin:0;">${existing?'카테고리 수정':'카테고리 추가'}</h3>
      ${renderColorSwatches(selectedColor, 'todocat')}
    </div>
    <div class="field"><label>이름</label><input id="mCatName" value="${existing?escapeHtml(existing.name):''}"></div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.querySelectorAll('[data-swatch-group="todocat"] .color-swatch').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      selectedColor=btn.dataset.color;
      document.querySelectorAll('[data-swatch-group="todocat"] .color-swatch').forEach(b=>{
        b.style.border=(b.dataset.color===selectedColor)?'3px solid var(--text)':'2px solid transparent';
      });
    });
  });
  document.getElementById('mSave').onclick=()=>{
    const name=document.getElementById('mCatName').value.trim();
    if(!name){ showToast('이름을 입력해주세요'); return; }
    if(existing){
      const oldName=existing.name;
      existing.name=name; existing.color=selectedColor;
      if(oldName!==name){ myTodos().forEach(t=>{ if(t.category===oldName) t.category=name; }); }
    } else {
      if(cats.some(c=>c.name===name)){ showToast('이미 있는 카테고리예요'); return; }
      cats.push({name, color:selectedColor});
    }
    queueSave(); closeModal(); openTodoCategoryManageModal();
  };
}
const EVENT_CATEGORY_ICONS={'싸강쥐':'moods/ssagangjwi.png','딸':'moods/emo_heart.png'};
function eventCategories(){
  const key=effectiveRole()||'dad';
  if(!state.eventCategoriesByRole) state.eventCategoriesByRole={};
  if(!state.eventCategoriesByRole[key]) state.eventCategoriesByRole[key]=(key==='daughter')?[]:[{name:'세금', color:SCHED_COLORS[0]}];
  return state.eventCategoriesByRole[key];
}
function eventCategoryOf(ev){ return ev.category || (ev.isTax?'세금':''); }
function openEventCategoryManageModal(){
  const cats=eventCategories();
  openModal(`
    <h3>D-day 카테고리 관리</h3>
    <div class="meta" style="margin-bottom:10px;">여기서 관리하는 카테고리는 지금 로그인한 계정에만 적용돼요.</div>
    ${cats.map((c,i)=>{
      const cnt=state.events.filter(ev=>eventCategoryOf(ev)===c.name).length;
      return `<div class="list-item"><div class="row" style="gap:8px;align-items:center;"><span style="width:14px;height:14px;border-radius:50%;background:${c.color};display:inline-block;flex-shrink:0;"></span>${escapeHtml(c.name)}${cnt?` <span class="meta">(${cnt}건 사용중)</span>`:''}</div><div class="row" style="gap:4px;"><button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-eventcat="${i}" title="수정">✏️</button><button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-eventcat="${i}" title="삭제">✕</button></div></div>`;
    }).join('')}
    <div class="modal-actions" style="justify-content:flex-start;">
      <button class="btn primary small" id="addEventCatBtn">+ 새 카테고리</button>
    </div>
    <div class="modal-actions"><button class="btn" id="mCancel">닫기</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('addEventCatBtn').onclick=()=>openEventCategoryEditModal(null);
  document.querySelectorAll('[data-edit-eventcat]').forEach(b=>b.onclick=()=>openEventCategoryEditModal(Number(b.dataset.editEventcat)));
  document.querySelectorAll('[data-del-eventcat]').forEach(b=>b.onclick=()=>{
    const idx=Number(b.dataset.delEventcat);
    const cat=cats[idx];
    const cnt=state.events.filter(ev=>eventCategoryOf(ev)===cat.name).length;
    const msg = cnt>0 ? `"${cat.name}" 카테고리를 사용한 D-day가 ${cnt}건 있어요. 그래도 삭제할까요? (기존 항목은 카테고리 없음으로 남아요)` : `"${cat.name}" 카테고리를 삭제할까요?`;
    if(!confirm(msg)) return;
    cats.splice(idx,1);
    queueSave(); openEventCategoryManageModal();
  });
}
function nextUnusedColor(usedColors){
  const unused=SCHED_COLORS.find(c=>!usedColors.includes(c));
  return unused || SCHED_COLORS[usedColors.length % SCHED_COLORS.length];
}
function dedupeEventCategoryColors(){
  const cats=eventCategories();
  const used=[];
  let changed=false;
  cats.forEach(c=>{
    if(used.includes(c.color)){ c.color=nextUnusedColor(used); changed=true; }
    used.push(c.color);
  });
  return changed;
}
function openEventCategoryEditModal(idx){
  const cats=eventCategories();
  const existing = idx!=null ? cats[idx] : null;
  let selectedColor = existing ? existing.color : nextUnusedColor(cats.map(c=>c.color));
  openModal(`
    <div class="row" style="justify-content:space-between;align-items:center;padding-right:30px;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
      <h3 style="margin:0;">${existing?'카테고리 수정':'카테고리 추가'}</h3>
      ${renderColorSwatches(selectedColor, 'eventcat')}
    </div>
    <div class="field"><label>이름</label><input id="mCatName" value="${existing?escapeHtml(existing.name):''}"></div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.querySelectorAll('[data-swatch-group="eventcat"] .color-swatch').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      selectedColor=btn.dataset.color;
      document.querySelectorAll('[data-swatch-group="eventcat"] .color-swatch').forEach(b=>{
        b.style.border=(b.dataset.color===selectedColor)?'3px solid var(--text)':'2px solid transparent';
      });
    });
  });
  document.getElementById('mSave').onclick=()=>{
    const name=document.getElementById('mCatName').value.trim();
    if(!name){ showToast('이름을 입력해주세요'); return; }
    if(existing){
      const oldName=existing.name;
      existing.name=name; existing.color=selectedColor;
      if(oldName!==name){ state.events.forEach(ev=>{ if(eventCategoryOf(ev)===oldName){ ev.category=name; ev.isTax=false; } }); }
    } else {
      if(cats.some(c=>c.name===name)){ showToast('이미 있는 카테고리예요'); return; }
      cats.push({name, color:selectedColor});
    }
    queueSave(); closeModal(); openEventCategoryManageModal();
  };
}
/* ---------- HABITS (딸 전용) ---------- */
const HABIT_ICONS=['💧','🍎','🧘','😴','📖','💪','🛏️','🧹','💰','📅','🚶','🦷','⏰','🌙','🧴','✍️'];
let habitAnchor={daily:todayStr(), weekly:todayStr()};
function weekStartOf(dateStr){
  const d=parseDate(dateStr);
  const dow=d.getDay();
  const diff = dow===0 ? -6 : 1-dow;
  return fmtDate(addDays(d, diff));
}
function myHabits(type){
  const role=effectiveRole()||'dad';
  if(!state.habits) state.habits={};
  if(!state.habits[role]) state.habits[role]={daily:[],weekly:[]};
  if(!state.habits[role][type]) state.habits[role][type]=[];
  return state.habits[role][type];
}
function habitLogFor(id){
  if(!state.habitLog) state.habitLog={};
  if(!state.habitLog[id]) state.habitLog[id]={};
  return state.habitLog[id];
}
function habitCountAt(id, key){
  const v=habitLogFor(id)[key];
  if(v===true) return 1;
  return Number(v)||0;
}
function habitTargetCount(h){ return (h && h.targetCount) || 1; }
function habitDoneAt(h, key){ return habitCountAt(h.id, key)>=habitTargetCount(h); }
function habitPeriodKeys(type, anchorDate, count){
  const keys=[];
  if(type==='daily'){
    const monday=weekStartOf(anchorDate);
    for(let i=0;i<count;i++) keys.push(fmtDate(addDays(parseDate(monday), i)));
  } else {
    const anchorWeek=weekStartOf(anchorDate);
    for(let i=0;i<count;i++) keys.push(fmtDate(addDays(parseDate(anchorWeek), -7*i)));
  }
  return keys;
}
function fmtShortDateSlashDow(dateStr){
  const d=parseDate(dateStr);
  const dow=['일','월','화','수','목','금','토'][d.getDay()];
  return `${d.getMonth()+1}/${d.getDate()}(${dow})`;
}
function habitStreak(id, type, targetCount){
  const target=targetCount||1;
  let streak=0;
  let cursor = type==='daily' ? todayStr() : weekStartOf(todayStr());
  const step = type==='daily' ? -1 : -7;
  while(habitCountAt(id,cursor)>=target){
    streak++;
    cursor=fmtDate(addDays(parseDate(cursor), step));
  }
  return streak;
}
function habitBestStreak(id, type, targetCount){
  const target=targetCount||1;
  const log=habitLogFor(id);
  const keys=Object.keys(log).filter(k=>habitCountAt(id,k)>=target).sort();
  if(!keys.length) return 0;
  const step=type==='daily'?1:7;
  let best=1, cur=1;
  for(let i=1;i<keys.length;i++){
    const diffDays=Math.round((parseDate(keys[i])-parseDate(keys[i-1]))/86400000);
    cur = diffDays===step ? cur+1 : 1;
    if(cur>best) best=cur;
  }
  return best;
}
function habitMiniRingSvg(done, total, type){
  const size=42, r=(size-8)/2, c=size/2, circ=2*Math.PI*r;
  const pct=total?done/total:0;
  const dash=circ*pct;
  const full = total>0 && done>=total;
  const color = type==='weekly' ? 'var(--accent2)' : (full ? 'var(--good)' : 'var(--accent)');
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--panel2)" stroke-width="6"/>
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${dash} ${circ}" transform="rotate(-90 ${c} ${c})"/>
  </svg>`;
}
function achievementRingSvg(size){
  const s=size||12, r=(s-3)/2, c=s/2;
  return `<svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" style="flex-shrink:0;" title="Daily/Weekly Habit 전부 완료"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--good)" stroke-width="2.2"/></svg>`;
}
function dayHabitsFullyDone(dateStr){
  const daily=myHabits('daily');
  const weekly=myHabits('weekly');
  if(!daily.length || !weekly.length) return false;
  const dailyDone = daily.every(h=>habitDoneAt(h,dateStr));
  const wk=weekStartOf(dateStr);
  const weeklyDone = weekly.every(h=>habitDoneAt(h,wk));
  return dailyDone && weeklyDone;
}
function habitRingStripHtml(habits, type, anchorDate){
  const periods=habitPeriodKeys(type, anchorDate, 7);
  const total=habits.length;
  const todayKey = type==='daily' ? todayStr() : weekStartOf(todayStr());
  return `<div class="habit-ring-strip">
    ${periods.map(k=>{
      const done=habits.reduce((sum,h)=>sum+Math.min(1, habitCountAt(h.id,k)/habitTargetCount(h)), 0);
      const doneLabel = Number.isInteger(done) ? done : done.toFixed(1);
      const isCurrent = k===todayKey;
      const labelDate = type==='daily' ? k : fmtDate(addDays(parseDate(k),6));
      const label = type==='daily' ? fmtShortDateSlashDow(labelDate) : fmtSlashMD(labelDate.slice(5));
      const wc=weekdayColor(labelDate);
      const badgeText = type==='daily' ? 'Today' : 'This Week';
      return `<div class="habit-ring-col${isCurrent?' habit-col-current':''}" title="${doneLabel}/${total}"><div class="habit-today-slot">${isCurrent?`<span class="habit-today-badge">${badgeText}</span>`:''}</div>${habitMiniRingSvg(done,total,type)}<div class="habit-ring-date" style="${wc?'color:'+wc+';':''}">${label}</div></div>`;
    }).join('')}
  </div>`;
}
function habitRowHtml(h, type, anchorDate, idx, total){
  const periods=habitPeriodKeys(type, anchorDate, 7);
  const target=habitTargetCount(h);
  const streak=habitStreak(h.id,type,target);
  const best=habitBestStreak(h.id,type,target);
  const todayKey = type==='daily'?todayStr():weekStartOf(todayStr());
  const unit = type==='daily'?'일':'주';
  const cells=periods.map(k=>{
    const isFuture = k>todayKey;
    const colCls = k===todayKey ? ' habit-col-current' : '';
    if(isFuture) return `<div class="habit-cell-col${colCls}"><span class="habit-cell habit-future">○</span></div>`;
    const count=habitCountAt(h.id,k);
    const done=count>=target;
    const checkColor = type==='weekly' ? 'var(--accent2)' : 'var(--good)';
    const mark = done
      ? `<span style="color:${checkColor};font-weight:800;font-size:15px;">✓</span>`
      : (target>1 ? `<span style="color:var(--muted);font-weight:800;font-size:12px;">${count}/${target}</span>` : '❌');
    return `<div class="habit-cell-col${colCls}"><button type="button" class="habit-cell ${done?'habit-done':'habit-undone'} ${type==='weekly'?'habit-weekly':''}" data-habit-toggle="${h.id}" data-habit-type="${type}" data-habit-key="${k}" title="${k}: ${count}/${target}">${mark}</button></div>`;
  }).join('');
  return `
  <div class="habit-row">
    <div class="habit-row-head">
      <span class="habit-icon"${h.color?` style="background:${h.color};border-radius:50%;padding:2px;box-shadow:0 0 0 2px ${h.color};"`:''}>${escapeHtml(h.icon||'⭐')}</span>
      <span class="habit-row-name">${escapeHtml(h.name)}${target>1?` <span class="meta">(주 ${target}회)</span>`:''}</span>
      <button class="icon-btn" data-habit-edit="${h.id}" data-habit-type="${type}" title="수정">✏️</button>
      <span class="meta habit-row-streak">(⚡ ${streak}${unit} 연속 · 🔥 최고 ${best}${unit})</span>
    </div>
    <div class="row" style="align-items:center;gap:4px;">
      <span class="habit-cells-spacer"></span>
      <div class="habit-cells" style="flex:1;min-width:0;">${cells}</div>
      <div class="habit-move-btns">
        <button type="button" class="icon-btn" data-habit-move-up="${h.id}" data-habit-type="${type}" title="위로" ${idx===0?'disabled':''}>▲</button>
        <button type="button" class="icon-btn" data-habit-move-down="${h.id}" data-habit-type="${type}" title="아래로" ${idx===total-1?'disabled':''}>▼</button>
      </div>
    </div>
  </div>`;
}
function habitSectionHtml(type, title, icon){
  const habits=myHabits(type);
  const anchorDate = habitAnchor[type] || todayStr();
  return `
  <div class="card">
    <div class="row" style="justify-content:space-between;align-items:center;">
      <h3 style="margin:0;">${icon} ${title} <span class="meta">${habits.length}</span></h3>
      <button class="btn small primary" data-habit-add="${type}">+ 습관 추가</button>
    </div>
    ${habits.length?`
    <div class="row" style="align-items:center;gap:4px;margin-top:8px;">
      <button class="iconbtn habit-nav-btn ${type==='weekly'?'habit-nav-btn-weekly':''}" data-habit-prev="${type}">◀</button>
      <div style="flex:1;min-width:0;">${habitRingStripHtml(habits, type, anchorDate)}</div>
      <button class="iconbtn habit-nav-btn ${type==='weekly'?'habit-nav-btn-weekly':''}" data-habit-next="${type}">▶</button>
    </div>
    ${habits.map((h,idx)=>habitRowHtml(h,type,anchorDate,idx,habits.length)).join('')}
    ` : `<div class="empty" style="margin-top:10px;">아직 등록된 습관이 없어요</div>`}
  </div>`;
}
function moveHabit(type, id, dir){
  const habits=myHabits(type);
  const idx=habits.findIndex(h=>h.id===id);
  if(idx<0) return;
  const swapIdx=idx+dir;
  if(swapIdx<0 || swapIdx>=habits.length) return;
  [habits[idx], habits[swapIdx]] = [habits[swapIdx], habits[idx]];
  queueSave(); renderHome(); renderSchedule();
}
function openHabitEditModal(type, id){
  const habits=myHabits(type);
  const h = id ? habits.find(x=>x.id===id) : null;
  let selectedIcon = h ? (h.icon||HABIT_ICONS[0]) : HABIT_ICONS[0];
  let selectedColor = h ? (h.color||null) : null;
  openModal(`
    <h3>${h?'습관 수정':'습관 추가'} (${type==='daily'?'Daily':'Weekly'})</h3>
    <div class="field"><label>이름</label><input id="mHabitName" value="${h?escapeHtml(h.name):''}" placeholder="예: 일찍 자기"></div>
    ${type==='weekly'?`<div class="field" style="margin-top:10px;"><label>주 몇회</label><input type="number" id="mHabitTarget" min="1" max="14" value="${h?(h.targetCount||1):1}" style="width:70px;"></div>`:''}
    <div class="field" style="margin-top:10px;"><label>아이콘</label>
      <div class="row" style="gap:6px;flex-wrap:wrap;">
        ${HABIT_ICONS.map(ic=>`<button type="button" class="habit-icon-pick ${ic===selectedIcon?'sel':''}" data-icon="${ic}">${ic}</button>`).join('')}
      </div>
      <div class="meta" style="margin-top:8px;">원하는 이모지가 없으면 아래에 직접 입력하거나 붙여넣으세요</div>
      <input id="mHabitIcon" value="${escapeHtml(selectedIcon)}" placeholder="이모지 직접 입력" style="margin-top:4px;width:60px;text-align:center;font-size:18px;">
    </div>
    <div class="field" style="margin-top:10px;">
      <div class="row" style="justify-content:space-between;align-items:center;">
        <label style="margin:0;">강조 색상 (선택, 눈에 띄게)</label>
        <button type="button" class="link-btn" id="mHabitColorClear">지우기</button>
      </div>
      ${renderColorSwatches(selectedColor, 'habitcolor')}
    </div>
    <div class="modal-actions">
      ${h?`<button class="btn danger" id="mDelete">삭제</button>`:''}
      <button class="btn" id="mCancel">취소</button>
      <button class="btn primary" id="mSave">저장</button>
    </div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.querySelectorAll('.habit-icon-pick').forEach(btn=>{
    btn.onclick=()=>{
      selectedIcon=btn.dataset.icon;
      document.getElementById('mHabitIcon').value=selectedIcon;
      document.querySelectorAll('.habit-icon-pick').forEach(b=>b.classList.toggle('sel', b.dataset.icon===selectedIcon));
    };
  });
  document.querySelectorAll('[data-swatch-group="habitcolor"] .color-swatch').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      selectedColor = (selectedColor===btn.dataset.color) ? null : btn.dataset.color;
      document.querySelectorAll('[data-swatch-group="habitcolor"] .color-swatch').forEach(b=>{
        b.style.border = (b.dataset.color===selectedColor) ? '3px solid var(--text)' : '2px solid transparent';
      });
    });
  });
  document.getElementById('mHabitColorClear').onclick=()=>{
    selectedColor=null;
    document.querySelectorAll('[data-swatch-group="habitcolor"] .color-swatch').forEach(b=>{ b.style.border='2px solid transparent'; });
  };
  document.getElementById('mSave').onclick=()=>{
    const name=document.getElementById('mHabitName').value.trim();
    if(!name){ showToast('이름을 입력해주세요'); return; }
    const icon=document.getElementById('mHabitIcon').value.trim()||'⭐';
    const targetEl=document.getElementById('mHabitTarget');
    const targetCount=type==='weekly' ? Math.max(1, Number(targetEl&&targetEl.value)||1) : 1;
    if(h){ h.name=name; h.icon=icon; h.color=selectedColor; h.targetCount=targetCount; }
    else { habits.push({id:uid(), name, icon, color:selectedColor, targetCount, createdDate:todayStr()}); }
    queueSave(); closeModal(); renderHome(); renderSchedule();
  };
  const delBtn=document.getElementById('mDelete');
  if(delBtn) delBtn.onclick=()=>{
    if(!confirm('이 습관을 삭제할까요? (기록도 함께 삭제돼요)')) return;
    const idx=habits.findIndex(x=>x.id===id);
    if(idx>=0) habits.splice(idx,1);
    markDeleted(id);
    if(state.habitLog) delete state.habitLog[id];
    queueSave(); closeModal(); renderHome(); renderSchedule();
  };
}
function bindHabitEvents(el){
  el.querySelectorAll('[data-habit-add]').forEach(b=>b.onclick=()=>openHabitEditModal(b.dataset.habitAdd, null));
  el.querySelectorAll('[data-habit-edit]').forEach(b=>b.onclick=()=>openHabitEditModal(b.dataset.habitType, b.dataset.habitEdit));
  el.querySelectorAll('[data-habit-toggle]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.habitToggle, type=b.dataset.habitType||'daily', k=b.dataset.habitKey;
    const h=myHabits(type).find(x=>x.id===id);
    const target=habitTargetCount(h);
    const log=habitLogFor(id);
    const cur=habitCountAt(id,k);
    const next=(cur+1)>target ? 0 : cur+1;
    if(next===0) delete log[k]; else log[k]=next;
    queueSave(); renderHome(); renderSchedule();
  });
  el.querySelectorAll('[data-habit-move-up]').forEach(b=>b.onclick=()=>moveHabit(b.dataset.habitType, b.dataset.habitMoveUp, -1));
  el.querySelectorAll('[data-habit-move-down]').forEach(b=>b.onclick=()=>moveHabit(b.dataset.habitType, b.dataset.habitMoveDown, 1));
  el.querySelectorAll('[data-habit-prev]').forEach(b=>b.onclick=()=>{
    const type=b.dataset.habitPrev;
    const n = type==='daily'?7:49;
    habitAnchor[type]=fmtDate(addDays(parseDate(habitAnchor[type]||todayStr()), -n));
    renderHome(); renderSchedule();
  });
  el.querySelectorAll('[data-habit-next]').forEach(b=>b.onclick=()=>{
    const type=b.dataset.habitNext;
    const n = type==='daily'?7:49;
    const next=fmtDate(addDays(parseDate(habitAnchor[type]||todayStr()), n));
    if(type==='daily'){
      habitAnchor[type] = weekStartOf(next)>weekStartOf(todayStr()) ? todayStr() : next;
    } else {
      habitAnchor[type] = next>todayStr() ? todayStr() : next;
    }
    renderHome(); renderSchedule();
  });
}
function renderHome(){
  applyDadToggleDefaultsOnce();
  applyMomToggleDefaultsOnce();
  const day = state.daily[homeDate] || {};
  const entries = day.entries || {};
  const myKey = currentAuthorKey();
  const mine = entries[myKey] || {};
  const diaryShowingEdit = diaryEditing || !(mine.diary && mine.diary.trim());
  const unreadLetterCount = (state.letters||[]).filter(l=>!l.read).length;
  const el=document.getElementById('tab-home');
  const dLabel = fmtShortDateDow(homeDate);
  const dLabelColor = weekdayColor(homeDate);
  const todaySchedule = myHomeVisibleScheduleItems(homeDate);
  const todayTodos = todosForToday();
  const todoPct = todoProgressPct(todayTodos, homeDate);

  el.innerHTML = `
    ${renderDayTimelines()}
    <div class="card">
      <div class="row" id="homeDateMoodRow" style="justify-content:space-between;align-items:center;flex-wrap:nowrap;gap:8px;">
        <div class="row" style="gap:4px;flex-shrink:0;">
          <button class="iconbtn" id="homePrev">◀</button>
          <div class="d" style="white-space:nowrap;font-size:15px;font-weight:700;${dLabelColor?'color:'+dLabelColor+';':''}">${dLabel}</div>
          <button class="iconbtn" id="homeNext">▶</button>
          ${homeDate!==todayStr()?todayPillBtn('homeToday'):''}
        </div>
        <div class="mood-row" id="moodRow" style="flex:1;justify-content:flex-end;min-width:0;overflow-x:auto;">
          ${MOODS.map(m=>moodBtnHtml(m, mine.mood===m.key)).join('')}
        </div>
      </div>
      ${(user && effectiveRole()!=='daughter')?`
      <div class="field" style="margin-top:10px;">
        <div class="${(effectiveRole()==='dad' && !isMobileViewport())?'grid2':''}">
          <div>
            <label>👀 Lora's Activities</label>
            <div style="margin-top:4px;">${activityListHtml('daughterActivity')}</div>
          </div>
          ${(effectiveRole()==='dad' && !isMobileViewport())?`
          <div>
            <label>👀 Jinah's Activities</label>
            <div style="margin-top:4px;">${activityListHtml('momActivity')}</div>
          </div>`:''}
        </div>
      </div>`:''}
      <div class="field" style="margin-top:10px;">
        <div class="row" style="justify-content:flex-end;align-items:center;">
          <div class="row" style="gap:8px;">
            <span class="meta" id="diarySaveStatus">${mine.diary?'✓ 저장됨':''}</span>
            ${effectiveRole()!=='daughter'?`<button class="btn small" id="sendLetterBtn" title="쓴 내용을 딸에게 편지로 보내기">✉️ 딸에게</button>`:''}
            <button class="btn small primary" id="diarySaveBtn">저장</button>
          </div>
        </div>
        <div class="row" style="align-items:flex-start;gap:6px;margin-top:4px;margin-bottom:6px;">
          <span class="happycomment-icon-wrap" style="position:relative;top:-10px;"><img src="moods/happycomment.png" alt="행복코멘트"></span>
          ${diaryShowingEdit
            ? `<textarea id="diaryInput" placeholder="오늘 하루는 어땠나요?" style="overflow:hidden;flex:1;min-width:0;min-height:85px;">${escapeHtml(mine.diary)}</textarea>`
            : `<div class="row" style="align-items:flex-start;gap:6px;flex:1;min-width:0;flex-wrap:nowrap;"><span style="font-size:13px;min-width:0;white-space:pre-wrap;word-break:break-word;">${escapeHtml(mine.diary)}</span><button type="button" class="icon-btn" style="flex-shrink:0;" id="diaryEditBtn" title="수정">✏️</button></div>`}
        </div>
        <div class="row" style="justify-content:space-between;align-items:center;margin-top:8px;">
          <label id="diaryArchiveToggle" style="cursor:pointer;">${diaryArchiveOpen?'▲':'▼'} ${letterViewMode?'편지 모아보기':'Comment 모아보기'}</label>
          <div class="row" style="gap:6px;">
            ${effectiveRole()==='daughter'?`<button class="btn small" id="lettersBtn">📮 ${unreadLetterCount>0?'편지가 도착했어요':'우체통'}</button>`:''}
            ${diaryArchiveOpen && !letterViewMode?`<label class="pill" style="cursor:pointer;"><input type="checkbox" id="diaryArchiveFamilyToggle" ${diaryArchiveIncludeFamily?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">엄빠 메시지 보기</label>`:''}
          </div>
        </div>
        ${diaryArchiveOpen?`<div id="diaryArchiveBox" style="margin-top:6px;">${letterViewMode?lettersRowsHtml():diaryArchiveRowsHtml()}</div>`:''}
      </div>

      <div class="row" style="justify-content:flex-end;align-items:center;gap:6px;margin-top:14px;">
        <span class="meta">정렬</span>
        <select id="todoSortSelect" style="font-size:12px;padding:2px 6px;border-radius:6px;background:var(--panel2);border:1px solid var(--border);color:var(--text);">
          <option value="dueDate" ${todoSortBy==='dueDate'?'selected':''}>D-day순</option>
          <option value="task" ${todoSortBy==='task'?'selected':''}>이름순</option>
          <option value="category" ${todoSortBy==='category'?'selected':''}>카테고리순</option>
        </select>
      </div>
      ${todoPct!=null?`<div class="bar-row" style="margin:6px 0;"><span class="meta" style="flex-shrink:0;">Today's things to do 진행율 ${todoPct}%</span><div class="bar-track"><div class="bar-fill" style="width:${todoPct}%"></div></div></div>`:''}
      ${todayTodos.map(t=>{
        const isRepeat = t.repeat && t.repeat!=='none';
        const doneToday = isTodoDoneOn(t, homeDate);
        const cat=myTodoCategories().find(c=>c.name===t.category);
        const catLabel=cat ? (cat.name.length>3?cat.name.slice(0,3):cat.name) : '';
        const catPill=cat ? `<span class="pill" style="background:${cat.color};color:rgba(0,0,0,0.5);border:none;" title="${escapeHtml(cat.name)}">${escapeHtml(catLabel)}</span>` : '';
        const repeatPill = isRepeat ? `<span class="pill" title="${TODO_REPEAT_LABELS[t.repeat]} 반복">🔁 반복</span>` : '';
        const ddayPill = (!isRepeat || t.repeatEndDate) ? (()=>{ const d=ddayRelativeTo(isRepeat?t.repeatEndDate:t.dueDate, homeDate); return `<span class="pill ${ddayPillClass(d)}">${ddayLabel(d)}</span>`; })() : '';
        return `
        <div class="list-item" style="align-items:center;">
          <div class="row" style="flex:1;gap:8px;min-width:0;">
            <input type="checkbox" data-todo-id="${t.id}" ${doneToday?'checked':''} style="flex-shrink:0;">
            <span class="content-text" style="${doneToday?'text-decoration:line-through;color:var(--muted);':''}flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(t.task)}</span>
          </div>
          <div class="row" style="flex-shrink:0;">
            ${catPill}
            ${repeatPill}
            ${ddayPill}
            <button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-todo="${t.id}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-todo="${t.id}" title="삭제">✕</button>
          </div>
        </div>`;
      }).join('')}
      <div class="list-item" style="align-items:center;flex-wrap:wrap;">
        <div class="row" style="flex:1;gap:8px;min-width:140px;">
          <span style="width:16px;flex-shrink:0;"></span>
          <input id="newTodoTask" placeholder="할 일을 입력하고 Enter" style="flex:1;background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:8px;padding:6px 10px;font-size:13px;">
        </div>
        <select id="newTodoCat" style="flex-shrink:0;width:80px;background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:8px;padding:6px 4px;font-size:12px;">
          ${myTodoCategories().map((c,i,arr)=>`<option value="${escapeHtml(c.name)}" ${i===arr.length-1?'selected':''}>${escapeHtml(c.name)}</option>`).join('')}
        </select>
        <input type="text" readonly class="date-input" id="newTodoDue" placeholder="D-day" style="width:110px;flex-shrink:0;" value="">
        <button class="btn small primary" id="newTodoSaveBtn" style="flex-shrink:0;">저장</button>
      </div>
    </div>

    ${(effectiveRole()==='daughter'||effectiveRole()==='dad')?habitSectionHtml('daily','Daily Habits','🎯'):''}

    ${achievementLogHtml()}

    ${effectiveRole()!=='daughter'?`
    <div class="card">
      <h3>📅 ${Number(homeDate.slice(5,7))}.${Number(homeDate.slice(8,10))}${homeDate===todayStr()?'(오늘)':''} 일정</h3>
      ${todaySchedule.length? todaySchedule.map(s=>{
        const badge = authorBadge(s.createdBy);
        return `<div class="list-item"><div><div style="font-size:14px;">${timeRangeLabel(s)?`<b>${timeRangeLabel(s)}</b> `:''}${badge}${escapeHtml(s.title)}</div>${s.contacts?`<div class="content-text" style="font-size:12px;color:var(--muted);">📍 ${escapeHtml(s.contacts)}</div>`:''}${s.memo?`<div class="content-text" style="font-size:12px;">${escapeHtml(s.memo)}</div>`:''}</div></div>`;
      }).join('') : `<div class="empty">등록된 일정이 없어요</div>`}
    </div>`:''}
  `;
  document.getElementById('homePrev').onclick=()=>{ homeDate=fmtDate(addDays(parseDate(homeDate),-1)); diaryEditing=false; renderHome(); };
  document.getElementById('homeNext').onclick=()=>{ homeDate=fmtDate(addDays(parseDate(homeDate),1)); diaryEditing=false; renderHome(); };
  const tb=document.getElementById('homeToday'); if(tb) tb.onclick=()=>{ homeDate=todayStr(); diaryEditing=false; renderHome(); };
  document.getElementById('moodRow').addEventListener('click', e=>{
    const b=e.target.closest('button[data-m]'); if(!b) return;
    ensureDay(homeDate);
    const cur=state.daily[homeDate].entries[myKey]||{};
    cur.mood = cur.mood===b.dataset.m ? '' : b.dataset.m;
    cur.name = user ? (user.displayName||user.email) : '나';
    cur.updatedAt = Date.now();
    state.daily[homeDate].entries[myKey]=cur;
    queueSave(); renderHome();
  });
  const diaryInputEl=document.getElementById('diaryInput');
  if(diaryInputEl){
    const autoResizeDiary=()=>{ diaryInputEl.style.height='auto'; diaryInputEl.style.height=Math.max(diaryInputEl.scrollHeight,85)+'px'; };
    autoResizeDiary();
    diaryInputEl.addEventListener('input', ()=>{
      document.getElementById('diarySaveStatus').textContent='';
      autoResizeDiary();
    });
  }
  document.getElementById('diarySaveBtn').onclick=()=>{
    ensureDay(homeDate);
    const cur=state.daily[homeDate].entries[myKey]||{};
    if(diaryShowingEdit) cur.diary = document.getElementById('diaryInput').value;
    cur.name = user ? (user.displayName||user.email) : '나';
    cur.updatedAt = Date.now();
    state.daily[homeDate].entries[myKey]=cur;
    queueSave();
    diaryEditing=false;
    renderHome();
    const now=new Date();
    document.getElementById('diarySaveStatus').textContent = `✓ 저장됨 (${now.getHours()}:${pad2(now.getMinutes())})`;
  };
  const diaryEditBtn=document.getElementById('diaryEditBtn');
  if(diaryEditBtn) diaryEditBtn.onclick=()=>{ diaryEditing=true; renderHome(); };
  document.getElementById('diaryArchiveToggle').onclick=()=>{
    diaryArchiveOpen=!diaryArchiveOpen;
    letterViewMode=false;
    renderHome();
  };
  const sendLetterBtn=document.getElementById('sendLetterBtn');
  if(sendLetterBtn) sendLetterBtn.onclick=()=>{
    const text=(diaryShowingEdit ? document.getElementById('diaryInput').value : (mine.diary||'')).trim();
    if(!text){ showToast('내용을 입력해주세요'); return; }
    ensureDay(homeDate);
    const cur=state.daily[homeDate].entries[myKey]||{};
    cur.diary=text;
    cur.name = user ? (user.displayName||user.email) : '나';
    cur.updatedAt=Date.now();
    state.daily[homeDate].entries[myKey]=cur;
    if(!state.letters) state.letters=[];
    const now=new Date();
    state.letters.push({id:uid(), fromKey:myKey, fromLabel:cur.name, text, date:`${pad2(now.getMonth()+1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`, read:false});
    queueSave();
    showToast('딸에게 편지를 보냈어요 💌');
    renderHome();
  };
  const lettersBtn=document.getElementById('lettersBtn');
  if(lettersBtn) lettersBtn.onclick=()=>{
    diaryArchiveOpen=true;
    letterViewMode=true;
    (state.letters||[]).forEach(l=>{ l.read=true; });
    queueSave();
    renderHome();
  };
  if(diaryArchiveOpen && !letterViewMode){
    const familyToggleEl=document.getElementById('diaryArchiveFamilyToggle');
    if(familyToggleEl) familyToggleEl.addEventListener('change', e=>{
      diaryArchiveIncludeFamily=e.target.checked;
      renderHome();
    });
    document.querySelectorAll('[data-jump]').forEach(row=>row.onclick=()=>{
      homeDate=row.dataset.jump; diaryArchiveOpen=false; renderHome();
    });
    document.querySelectorAll('[data-edit-diary]').forEach(btn=>btn.onclick=(ev)=>{
      ev.stopPropagation();
      const [d,k]=btn.dataset.editDiary.split('|');
      openDiaryEntryEditModal(d,k);
    });
  }
  el.querySelectorAll('[data-todo-id]').forEach(cb=>cb.addEventListener('change', e=>{
    const t=myTodos().find(x=>x.id===cb.dataset.todoId);
    if(!t) return;
    setTodoDoneOn(t, homeDate, cb.checked);
    queueSave(); renderHome();
  }));
  el.querySelectorAll('[data-edit-todo]').forEach(btn=>btn.onclick=()=>openTodoEditModal(btn.dataset.editTodo));
  el.querySelectorAll('[data-del-todo]').forEach(btn=>btn.onclick=()=>{
    if(!confirm('이 할 일을 삭제할까요?')) return;
    const key=currentAuthorKey(), id=btn.dataset.delTodo;
    state.todos[key]=state.todos[key].filter(x=>x.id!==id);
    markDeleted(id);
    queueSave(); renderHome();
  });
  const todoSortSelectEl=document.getElementById('todoSortSelect');
  if(todoSortSelectEl) todoSortSelectEl.addEventListener('change', e=>{ todoSortBy=e.target.value; renderHome(); });
  const newTodoDueEl=document.getElementById('newTodoDue');
  if(newTodoDueEl){
    attachDatePicker('newTodoDue');
    newTodoDueEl.addEventListener('change', commitNewTodo);
  }
  const newTodoTaskEl=document.getElementById('newTodoTask');
  if(newTodoTaskEl){
    newTodoTaskEl.addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); commitNewTodo(); } });
  }
  const newTodoSaveBtn=document.getElementById('newTodoSaveBtn');
  if(newTodoSaveBtn) newTodoSaveBtn.onclick=commitNewTodo;
  if(effectiveRole()==='daughter'||effectiveRole()==='dad') bindHabitEvents(el);
  bindDayTimelineEvents();
}
function diaryArchiveRowsHtml(){
  const myKey=currentAuthorKey();
  const rows=[];
  Object.keys(state.daily).sort().reverse().forEach(d=>{
    const entries=(state.daily[d]||{}).entries||{};
    Object.keys(entries).forEach(k=>{
      const e=entries[k];
      if(diaryArchiveIncludeFamily ? k===myKey : k!==myKey) return;
      if(e && (e.mood || e.diary)) rows.push({date:d, key:k, ...e});
    });
  });
  if(!rows.length) return `<div class="empty">아직 작성된 Comment가 없어요</div>`;
  return rows.map(r=>`
    <div class="list-item" data-jump="${r.date}" style="cursor:pointer;">
      <div class="content-text" style="flex:1;min-width:0;white-space:normal;word-break:break-word;">${r.date.slice(5)} ${moodIconHtml(r.mood,28)} <span class="pill">${escapeHtml(authorLabel(r,r.key))}</span>${r.diary?' '+escapeHtml(r.diary):''}</div>
      ${r.key===myKey?`<button class="icon-btn" data-edit-diary="${escapeHtml(r.date)}|${escapeHtml(r.key)}" title="수정">✏️</button>`:''}
    </div>`).join('');
}
function openDiaryEntryEditModal(date, key){
  const day=state.daily[date]||{};
  const e=(day.entries&&day.entries[key])||{};
  openModal(`
    <h3>${date} · ${escapeHtml(authorLabel(e,key))} Comment 수정</h3>
    <div class="mood-row" id="editMoodRow">
      ${MOODS.map(m=>moodBtnHtml(m, e.mood===m.key)).join('')}
    </div>
    <div class="field" style="margin-top:10px;">
      <label>Comment</label>
      <textarea id="editDiaryInput">${escapeHtml(e.diary)}</textarea>
    </div>
    <div class="modal-actions">
      <button class="btn danger" id="mDelete">삭제</button>
      <button class="btn" id="mCancel">취소</button>
      <button class="btn primary" id="mSave">저장</button>
    </div>
  `);
  let curMood=e.mood||'';
  document.getElementById('editMoodRow').addEventListener('click', ev=>{
    const b=ev.target.closest('button[data-m]'); if(!b) return;
    curMood = curMood===b.dataset.m ? '' : b.dataset.m;
    document.querySelectorAll('#editMoodRow button').forEach(x=>x.classList.toggle('sel', x.dataset.m===curMood));
  });
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('mSave').onclick=()=>{
    ensureDay(date);
    const rec=state.daily[date].entries[key]||{};
    rec.mood=curMood;
    rec.diary=document.getElementById('editDiaryInput').value;
    rec.updatedAt=Date.now();
    state.daily[date].entries[key]=rec;
    queueSave(); closeModal(); renderHome();
  };
  document.getElementById('mDelete').onclick=()=>{
    if(!confirm('이 기록을 삭제할까요?')) return;
    delete state.daily[date].entries[key];
    queueSave(); closeModal(); renderHome();
  };
}

/* ---------- SCHEDULE ---------- */
let scheduleMonth = new Date(); scheduleMonth.setDate(1);
let scheduleSel = todayStr();
let scheduleFilter = 'all';
function getScheduleOwners(){ return [{key:'common',label:'가족공통'}].concat(FAMILY_MEMBERS); }
function ownerLabel(key){ if(!key||key==='common') return '가족공통'; const m=FAMILY_MEMBERS.find(x=>x.key===key); return m?m.label:key; }
function getAllowedScheduleFilters(){
  const myRole=effectiveRole();
  if(myRole==='dad') return ['all','common'].concat(FAMILY_MEMBERS.map(m=>m.key));
  if(myRole) return [myRole, 'common'];
  return ['common'];
}
function getAllowedOwners(){
  const allowed=getAllowedScheduleFilters().filter(f=>f!=='all');
  const owners=getScheduleOwners();
  return allowed.map(key=>owners.find(o=>o.key===key)).filter(Boolean);
}
function scheduleFilterLabel(key){
  const myRole=effectiveRole();
  if(myRole && myRole!=='dad'){
    if(key===myRole) return '나의 일정';
    if(key==='common') return '가족공통 일정';
  }
  if(key==='all') return '전체';
  return ownerLabel(key);
}
function myMonthNotes(ym){
  const key=currentAuthorKey();
  if(!state.monthNotes) state.monthNotes={};
  if(!state.monthNotes[key]) state.monthNotes[key]={};
  if(!state.monthNotes[key][ym]) state.monthNotes[key][ym]=[];
  return state.monthNotes[key][ym];
}
function monthNoteRowHtml(idx, value){
  return `<div class="row" data-month-note-row="${idx}" style="gap:6px;align-items:center;margin-top:4px;flex-wrap:nowrap;">
    <span style="width:20px;flex-shrink:0;text-align:right;color:var(--muted);font-size:12px;">${idx+1}.</span>
    <input data-month-note-idx="${idx}" value="${escapeHtml(value)}" placeholder="일정 메모 입력" style="flex:1;min-width:0;background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:8px;padding:6px 10px;font-size:13px;">
  </div>`;
}
function monthDdayHtml(y, m){
  const monthStartStr=fmtDate(new Date(y,m,1)), monthEndStr=fmtDate(new Date(y,m+1,0));
  const role=effectiveRole();
  // Match the calendar grid's own visibility rule (anything not explicitly
  // hidden from daughter), not "owned by daughter" - the grid above this
  // summary already shows other roles' D-days to daughter, so restricting
  // this line to daughter-owned-only made it contradict what's visibly on
  // screen right above it.
  const scoped = state.events.filter(ev=>!(ev.hiddenFromDaughter && role==='daughter'));
  const inMonth = scoped.map(ev=>{
    const isRecurring = ev.recurring || ev.recurringMonthly;
    const occDateStr = isRecurring ? computeEventOccurrenceBase(ev, monthStartStr) : ev.date;
    return {ev, occDateStr};
  }).filter(x=>x.occDateStr>=monthStartStr && x.occDateStr<=monthEndStr)
    .sort((a,b)=>a.occDateStr.localeCompare(b.occDateStr));
  return `
  <div class="field" id="monthDdayField" style="margin-top:14px;">
    <div class="row" style="align-items:center;gap:10px;flex-wrap:wrap;">
      <label style="font-size:13px;font-weight:700;margin:0;flex-shrink:0;">⏳ ${m+1}월 D-Day</label>
      ${inMonth.length?inMonth.map(x=>{
        const d=dday(x.occDateStr);
        const isPast=d<0;
        return `<span class="row" style="gap:4px;align-items:center;flex-wrap:nowrap;flex-shrink:0;${isPast?'opacity:0.45;':''}"><span class="pill ${ddayPillClass(d)}" style="font-size:11px;">${ddayLabel(d)}</span><span style="font-size:12px;white-space:nowrap;">${Number(x.occDateStr.slice(8,10))}일 ${escapeHtml(x.ev.name)}</span></span>`;
      }).join('') : `<span class="meta" style="font-weight:400;">이번달은 D-day 일정이 없어요~~</span>`}
    </div>
  </div>`;
}
function monthNotesHtml(ym){
  const notes=myMonthNotes(ym);
  const lines=(notes.length && notes[notes.length-1].trim()!=='') ? notes.concat(['']) : (notes.length?notes:['']);
  return `
  <div class="field" id="monthNotesField" style="margin-top:14px;">
    <label style="font-size:13px;font-weight:700;">📌 주요일정 메모</label>
    <div id="monthNotesList">${lines.map((v,i)=>monthNoteRowHtml(i,v)).join('')}</div>
  </div>`;
}
function bindMonthNoteInput(inp, ym){
  inp.addEventListener('input', ()=>{
    const idx=Number(inp.dataset.monthNoteIdx);
    const notes=myMonthNotes(ym);
    notes[idx]=inp.value;
    queueSave();
    const list=document.getElementById('monthNotesList');
    if(!list) return;
    const rowCount=list.querySelectorAll('[data-month-note-idx]').length;
    if(idx===rowCount-1 && inp.value.trim()!==''){
      list.insertAdjacentHTML('beforeend', monthNoteRowHtml(idx+1, ''));
      bindMonthNoteInput(list.querySelector(`[data-month-note-idx="${idx+1}"]`), ym);
    }
  });
}
function bindMonthNotesEvents(el, ym){
  el.querySelectorAll('[data-month-note-idx]').forEach(inp=>bindMonthNoteInput(inp, ym));
}
let shoppingDraftRows=[{category:'',items:''},{category:'',items:''}];
function shoppingDraftRowHtml(idx, row){
  return `<div class="row shop-draft-row" data-shop-draft-row="${idx}" style="gap:6px;align-items:center;margin-top:4px;flex-wrap:wrap;">
    <input class="shop-draft-cat" data-shop-draft-cat="${idx}" value="${escapeHtml(row.category)}" placeholder="카테고리 (예: 생필품)" style="width:160px;flex-shrink:0;background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:8px;padding:6px 10px;font-size:13px;">
    <input class="shop-draft-items" data-shop-draft-items="${idx}" value="${escapeHtml(row.items)}" placeholder="품목을 콤마로 구분해서 입력 (예: 휴지, 샴푸)" style="flex:1;min-width:160px;background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:8px;padding:6px 10px;font-size:13px;">
    <button class="btn small primary shop-draft-save" data-shop-draft-save="${idx}" style="flex-shrink:0;">저장</button>
  </div>`;
}
function shoppingGroupHtml(g){
  return `
  <div class="list-item" style="align-items:center;flex-wrap:wrap;gap:8px;padding-left:26px;">
    <span style="font-size:14px;font-weight:600;flex-shrink:0;">${escapeHtml(g.category)}</span>
    <div class="row" style="gap:12px;flex-wrap:wrap;flex:1;min-width:0;">
      ${g.items.map(it=>`<label class="row" style="cursor:pointer;align-items:center;gap:4px;font-size:12px;${it.done?'opacity:0.5;text-decoration:line-through;':''}"><input type="checkbox" data-shop-item-toggle="${g.id}|${it.id}" ${it.done?'checked':''} style="flex-shrink:0;">${escapeHtml(it.name)}</label>`).join('')}
    </div>
    <button class="icon-btn" data-shop-group-edit="${g.id}" title="수정">✏️</button>
  </div>`;
}
function shoppingListHtml(){
  const myRole=effectiveRole();
  const list=(state.shoppingList||[]).filter(g=>(g.owner||'daughter')===myRole);
  return `
  <div class="card">
    <h3 style="margin:0;">🛒 사야 할 물품</h3>
    ${list.map(g=>shoppingGroupHtml(g)).join('')}
    <div id="shoppingDraftRows" style="margin-top:8px;">${shoppingDraftRows.map((r,i)=>shoppingDraftRowHtml(i,r)).join('')}</div>
  </div>`;
}
function commitShoppingDraft(idx){
  const row=shoppingDraftRows[idx];
  if(!row) return;
  const category=(row.category||'').trim();
  const itemNames=(row.items||'').split(',').map(s=>s.trim()).filter(Boolean);
  if(!category || !itemNames.length){ showToast('카테고리와 품목을 입력해주세요'); return; }
  if(!state.shoppingList) state.shoppingList=[];
  const myRole=effectiveRole();
  const existingGroup=state.shoppingList.find(g=>g.category===category && (g.owner||'daughter')===myRole);
  if(existingGroup){
    itemNames.forEach(name=>{ if(!existingGroup.items.some(it=>it.name===name)) existingGroup.items.push({id:uid(), name, done:false}); });
  } else {
    state.shoppingList.push({id:uid(), category, items:itemNames.map(name=>({id:uid(), name, done:false})), createdDate:todayStr(), owner:myRole});
  }
  shoppingDraftRows.splice(idx,1);
  if(shoppingDraftRows.length<2){ shoppingDraftRows.push({category:'',items:''}); }
  queueSave(); renderBudget();
}
function openShoppingGroupEditModal(id){
  const g=(state.shoppingList||[]).find(x=>x.id===id);
  if(!g) return;
  openModal(`
    <h3>사야할 물품 수정</h3>
    <div class="field"><label>카테고리</label><input id="mShopCat" value="${escapeHtml(g.category)}"></div>
    <div class="field" style="margin-top:10px;"><label>품목 (콤마로 구분)</label><input id="mShopItems" value="${escapeHtml(g.items.map(it=>it.name).join(', '))}"></div>
    <div class="modal-actions">
      <button class="btn danger" id="mDelete">삭제</button>
      <button class="btn" id="mCancel">취소</button>
      <button class="btn primary" id="mSave">저장</button>
    </div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('mSave').onclick=()=>{
    const category=document.getElementById('mShopCat').value.trim();
    const itemNames=document.getElementById('mShopItems').value.split(',').map(s=>s.trim()).filter(Boolean);
    if(!category || !itemNames.length){ showToast('카테고리와 품목을 입력해주세요'); return; }
    g.category=category;
    const oldItems=g.items;
    g.items=itemNames.map(name=>{
      const existing=oldItems.find(it=>it.name===name);
      return existing || {id:uid(), name, done:false};
    });
    queueSave(); closeModal(); renderBudget();
  };
  document.getElementById('mDelete').onclick=()=>{
    if(!confirm('이 카테고리를 삭제할까요?')) return;
    state.shoppingList=state.shoppingList.filter(x=>x.id!==id);
    markDeleted(id);
    queueSave(); closeModal(); renderBudget();
  };
}
function bindShoppingDraftRow(el, idx){
  const catEl=el.querySelector(`[data-shop-draft-cat="${idx}"]`);
  const itemsEl=el.querySelector(`[data-shop-draft-items="${idx}"]`);
  const saveBtn=el.querySelector(`[data-shop-draft-save="${idx}"]`);
  const maybeGrow=()=>{
    const wrap=document.getElementById('shoppingDraftRows');
    if(!wrap) return;
    const rowCount=wrap.querySelectorAll('[data-shop-draft-row]').length;
    if(idx===rowCount-1 && (shoppingDraftRows[idx].category.trim()!=='' || shoppingDraftRows[idx].items.trim()!=='')){
      shoppingDraftRows.push({category:'', items:''});
      wrap.insertAdjacentHTML('beforeend', shoppingDraftRowHtml(idx+1, shoppingDraftRows[idx+1]));
      bindShoppingDraftRow(el, idx+1);
    }
  };
  if(catEl) catEl.addEventListener('input', ()=>{ shoppingDraftRows[idx].category=catEl.value; maybeGrow(); });
  if(itemsEl) itemsEl.addEventListener('input', ()=>{ shoppingDraftRows[idx].items=itemsEl.value; maybeGrow(); });
  if(saveBtn) saveBtn.onclick=()=>commitShoppingDraft(idx);
}
function bindShoppingListEvents(el){
  shoppingDraftRows.forEach((row,idx)=>bindShoppingDraftRow(el, idx));
  el.querySelectorAll('[data-shop-item-toggle]').forEach(cb=>cb.addEventListener('change', e=>{
    const [gid,iid]=cb.dataset.shopItemToggle.split('|');
    const g=(state.shoppingList||[]).find(x=>x.id===gid);
    if(!g) return;
    const it=g.items.find(x=>x.id===iid);
    if(!it) return;
    it.done=cb.checked;
    queueSave(); renderBudget();
  }));
  el.querySelectorAll('[data-shop-group-edit]').forEach(b=>b.onclick=()=>openShoppingGroupEditModal(b.dataset.shopGroupEdit));
}
function renderSchedule(){
  const el=document.getElementById('tab-schedule');
  const y=scheduleMonth.getFullYear(), m=scheduleMonth.getMonth();
  const firstDow=new Date(y,m,1).getDay();
  const daysInMonth=new Date(y,m+1,0).getDate();
  const totalCells=Math.ceil((firstDow+daysInMonth)/7)*7;
  const allowedFilters=getAllowedScheduleFilters();
  const myRole=effectiveRole();
  applyDadToggleDefaultsOnce();
  applyMomToggleDefaultsOnce();
  if(myRole==='mom' || myRole==='dad'){
    // handled below via the independent toggles, not scheduleFilter
  } else if(myRole){
    scheduleFilter = showCommonOnHome ? 'common' : myRole;
  } else if(!allowedFilters.includes(scheduleFilter)){
    scheduleFilter = allowedFilters[0];
  }
  const virtualEventItems=state.events.filter(ev=>!(ev.hiddenFromDaughter && effectiveRole()==='daughter')).map(ev=>({id:'evt-'+ev.id, date:fmtDate(eventOccurrence(ev)), time:'', title:'🎉 '+ev.name, memo:ev.memo, owner:'common', virtual:true}));
  const allItems=state.schedule.map(s=>({...s, owner:s.owner||'common'})).concat(virtualEventItems);
  const filtered = myRole==='mom'
    ? allItems.filter(s=>(s.owner==='mom'&&showMineOnHome)||(s.owner==='daughter'&&showDaughterOnHome)||(s.owner==='common'&&showCommonOnHome))
    : myRole==='dad'
      ? allItems.filter(s=>s.owner==='dad'||(s.owner==='mom'&&showMomOnHome)||(s.owner==='daughter'&&showDaughterOnHome)||(s.owner==='common'&&showCommonOnHome))
      : (scheduleFilter==='all' ? allItems : allItems.filter(s=>s.owner===scheduleFilter));
  const holidays=getHolidaysForViewer(y);
  const todayS=todayStr();
  const MAX_SHOWN=3;
  const myKeyCal=currentAuthorKey();
  if(!state.calendarDayColors) state.calendarDayColors={};
  const myDayColors=state.calendarDayColors[myKeyCal]||{};
  let grid='';
  for(let i=0;i<totalCells;i++){
    const dayNum=i-firstDow+1;
    const dateObj=new Date(y,m,dayNum);
    const dateStr=fmtDate(dateObj);
    const inMonth = dayNum>=1 && dayNum<=daysInMonth;
    const dayEvents=filtered.filter(s=>scheduleItemOccursOn(s,dateStr)).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
    const holidayName=holidays[dateStr];
    const shown=dayEvents.slice(0,MAX_SHOWN).map(s=>`<span class="cal-evt${s.owner==='common'?' cal-evt-common':''}" data-item-id="${s.id}"${s.virtual?' data-virtual="1"':''}>${s.owner==='common'?titleWithEmojiBadge(s.title):escapeHtml(s.title)}</span>`).join('');
    const more = dayEvents.length>MAX_SHOWN ? `<span class="cal-evt more">+${dayEvents.length-MAX_SHOWN}개 더</span>` : '';
    const dayEntry=((state.daily[dateStr]||{}).entries||{})[currentAuthorKey()];
    const commentText=dayEntry&&dayEntry.diary?dayEntry.diary:'';
    const commentHtml=commentText?`<div class="cal-comment" title="${escapeHtml(commentText)}">📝 ${escapeHtml(commentText)}</div>`:'';
    const defaultDayBg = dateStr<todayS ? 'rgba(255,105,180,0.04)' : (dateStr>todayS ? 'rgba(128,128,128,0.03)' : '');
    const dayColor=myDayColors[dateStr]||defaultDayBg;
    const colorAttr=dayColor?` style="background:${dayColor};"`:'';
    grid += `<div class="cal-cell ${inMonth?'':'other'} ${dateStr===todayS?'today':''} ${dateStr===scheduleSel?'sel':''} ${holidayName?'holiday':''}" data-date="${dateStr}"${colorAttr}>
      <div class="day-row"><span class="day-num">${dateObj.getDate()}</span>${((effectiveRole()==='daughter'||effectiveRole()==='dad')&&dayHabitsFullyDone(dateStr))?achievementRingSvg(12):''}${holidayName?`<span class="cal-holiday">${escapeHtml(holidayName)}</span>`:''}</div>${commentHtml}${shown}${more}
    </div>`;
  }
  const selDateObj=parseDate(scheduleSel);
  const weekStartObj=addDays(selDateObj, -selDateObj.getDay());
  const weekEndObj=addDays(weekStartObj, 6);
  const weekLabel = (weekStartObj.getMonth()===weekEndObj.getMonth())
    ? `${weekStartObj.getMonth()+1}/${weekStartObj.getDate()}~${weekEndObj.getDate()}`
    : `${weekStartObj.getMonth()+1}/${weekStartObj.getDate()}~${weekEndObj.getMonth()+1}/${weekEndObj.getDate()}`;
  const weekDates = Array.from({length:7},(_,i)=>fmtDate(addDays(weekStartObj,i)));
  const weekGroups = weekDates.map(d=>({
    date: d,
    items: filtered.filter(s=>scheduleItemOccursOn(s,d)).sort((a,b)=>(a.time||'').localeCompare(b.time||'')).map(s=>({...s, ...resolveItemColors(s,d), occurDate:d}))
  })).filter(g=>g.items.length>0);
  el.innerHTML=`
    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:4px;gap:10px;">
        ${renderColorSwatches(calendarColorPick, 'cal-paint', true)}
        <div class="row" style="gap:10px;">
          ${myRole==='mom' ? `<label class="pill" style="cursor:pointer;"><input type="checkbox" id="showMineToggleSchedule" ${showMineOnHome?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">My</label>
          <label class="pill" style="cursor:pointer;"><input type="checkbox" id="showDaughterToggleSchedule" ${showDaughterOnHome?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">딸</label>` : ''}
          ${myRole==='dad' ? `<label class="pill" style="cursor:pointer;"><input type="checkbox" id="showMomToggleSchedule" ${showMomOnHome?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">아내</label>
          <label class="pill" style="cursor:pointer;"><input type="checkbox" id="showDaughterToggleSchedule" ${showDaughterOnHome?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">딸</label>` : ''}
          <label class="pill pill-common" style="cursor:pointer;"><input type="checkbox" id="showCommonToggleSchedule" ${showCommonOnHome?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">가족공통</label>
        </div>
      </div>
      ${calendarColorPick?`<div class="meta" style="margin-bottom:6px;">🎨 색상을 적용할 날짜를 클릭하세요</div>`:''}
      <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div class="datebar" style="margin-bottom:0;"><button class="iconbtn" id="sPrev">‹</button><div class="d" style="font-size:15px;font-weight:700;">${y}년 ${m+1}월</div><button class="iconbtn" id="sNext">›</button></div>
      </div>
      <div class="cal-grid" style="margin-top:10px;">${['일','월','화','수','목','금','토'].map(d=>`<div class="cal-head">${d}</div>`).join('')}${grid}</div>
      ${monthNotesHtml(`${y}-${pad2(m+1)}`)}
      ${monthDdayHtml(y, m)}
    </div>
    ${(myRole==='daughter'||myRole==='dad')?habitSectionHtml('weekly','Weekly Habits','📅'):''}
    <div class="card">
      <div class="row" style="justify-content:space-between;margin-bottom:14px;"><h3 style="margin:0;">주차별<span style="font-size:12px;font-weight:400;">(${weekLabel})</span> 일정</h3><button class="btn primary small" id="addSchedBtn">+ 일정 추가</button></div>
      ${weekGroups.length? weekGroups.map(g=>{
        const dObj=parseDate(g.date);
        const dateLabel=`${dObj.getMonth()+1}/${dObj.getDate()}(${WEEKDAY_KO[dObj.getDay()]})`;
        const isPastDay = g.date<todayS;
        return `
        <div class="list-item sched-item" style="flex-direction:column;align-items:stretch;gap:6px;${isPastDay?'opacity:0.45;':''}">
          ${g.items.map((s,idx)=>{
            const canManage = !s.virtual && canManageSchedule(s);
            const badge = authorBadge(s.createdBy);
            const showOwnerPill = s.owner==='common' || s.owner!==effectiveRole();
            const memoInline = (s.virtual && s.memo) ? ` <span style="opacity:0.55;font-size:12.5px;">${escapeHtml(s.memo)}</span>` : '';
            const memoBlock = (!s.virtual && s.memo) ? `<div class="content-text" style="font-size:12.5px;">${escapeHtml(s.memo)}</div>` : '';
            return `
            <div class="row" style="align-items:center;gap:6px;${s.bgColor?`background:${s.bgColor};border-radius:6px;padding:2px 4px;`:''}">
              <span style="width:52px;flex-shrink:0;font-size:11px;color:var(--muted);">${idx===0?dateLabel:''}</span>
              <div style="flex:1;min-width:0;">
                <div style="font-size:14px;">${timeRangeLabel(s)?escapeHtml(timeRangeLabel(s))+' ':''}${badge}${escapeHtml(s.title)} ${showOwnerPill?`<span class="pill">${ownerLabel(s.owner)}</span>`:''}${memoInline}</div>
                ${memoBlock}
              </div>
              <div class="row" style="flex-shrink:0;">${s.virtual? `<span class="meta" style="white-space:nowrap;">D-day 탭에서 수정</span>` : (canManage?`<button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit="${s.id}" data-occur-date="${s.occurDate}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del="${s.id}" data-occur-date="${s.occurDate}" title="삭제">✕</button>`:`<span class="meta">작성자만 관리 가능</span>`)}</div>
            </div>`;
          }).join('')}
        </div>`;
      }).join('') : `<div class="empty">일정이 없어요</div>`}
    </div>
  `;
  bindShowCommonToggle('showCommonToggleSchedule');
  const showMineToggleSched=document.getElementById('showMineToggleSchedule');
  if(showMineToggleSched) showMineToggleSched.addEventListener('change', e=>{
    showMineOnHome=e.target.checked;
    renderHome(); renderSchedule();
  });
  const showDaughterToggleSched=document.getElementById('showDaughterToggleSchedule');
  if(showDaughterToggleSched) showDaughterToggleSched.addEventListener('change', e=>{
    showDaughterOnHome=e.target.checked;
    renderHome(); renderSchedule();
  });
  const showMomToggleSched=document.getElementById('showMomToggleSchedule');
  if(showMomToggleSched) showMomToggleSched.addEventListener('change', e=>{
    showMomOnHome=e.target.checked;
    renderHome(); renderSchedule();
  });
  bindMonthNotesEvents(el, `${y}-${pad2(m+1)}`);
  document.getElementById('sPrev').onclick=()=>{ scheduleMonth=new Date(y,m-1,1); renderSchedule(); };
  document.getElementById('sNext').onclick=()=>{ scheduleMonth=new Date(y,m+1,1); renderSchedule(); };
  el.querySelectorAll('[data-swatch-group="cal-paint"] .color-swatch').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const c=btn.dataset.color;
      calendarColorPick = (calendarColorPick===c) ? null : c;
      renderSchedule();
    });
  });
  el.querySelector('.cal-grid').addEventListener('click', e=>{
    const c=e.target.closest('.cal-cell'); if(!c) return;
    if(calendarColorPick){
      if(!state.calendarDayColors) state.calendarDayColors={};
      if(!state.calendarDayColors[myKeyCal]) state.calendarDayColors[myKeyCal]={};
      if(calendarColorPick==='__default__'){
        // Not a plain delete: mergeKeyedColorMaps rebuilds this map by
        // overlaying local's keys onto cloud's (Object.assign), which can
        // only ADD/OVERWRITE properties, never remove one - a deleted key
        // simply isn't present to overwrite cloud's still-existing value
        // with, so the old color would silently reappear on the next
        // merge. null is an explicit, present value that wins the overlay
        // and reads as "no color" the same way a missing key did.
        state.calendarDayColors[myKeyCal][c.dataset.date]=null;
      } else {
        state.calendarDayColors[myKeyCal][c.dataset.date]=calendarColorPick;
      }
      queueSave(); renderSchedule();
      return;
    }
    scheduleSel=c.dataset.date; renderSchedule();
  });
  el.querySelector('.cal-grid').addEventListener('dblclick', e=>{
    const c=e.target.closest('.cal-cell'); if(!c) return;
    if(e.target.closest('.cal-evt')) return;
    openScheduleModal(null, {date:c.dataset.date, time:'09:00'});
  });
  el.querySelectorAll('.cal-evt[data-item-id]').forEach(evEl=>{
    evEl.addEventListener('click', e=>{
      if(calendarColorPick) return;
      e.stopPropagation();
      if(evEl.dataset.virtual==='1'){ showToast('D-day 탭에서 수정할 수 있어요'); return; }
      const item=state.schedule.find(x=>x.id===evEl.dataset.itemId);
      if(!item) return;
      if(!canManageSchedule(item)){ showToast('작성자만 관리할 수 있어요'); return; }
      const cellDate=evEl.closest('.cal-cell').dataset.date;
      openScheduleModal(item, null, cellDate);
    });
  });
  document.getElementById('addSchedBtn').onclick=()=>openScheduleModal(null, {date:scheduleSel, time:'09:00'});
  el.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openScheduleModal(state.schedule.find(x=>x.id===b.dataset.edit), null, b.dataset.occurDate||scheduleSel));
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
    const item=state.schedule.find(x=>x.id===b.dataset.del);
    if(!item) return;
    confirmDeleteScheduleItem(item, b.dataset.occurDate||scheduleSel);
  });
  if(myRole==='daughter'||myRole==='dad') bindHabitEvents(el);
}
function confirmDeleteScheduleItem(item, occurDate){
  const isRepeating = item.repeat && item.repeat!=='none';
  if(!isRepeating){
    if(confirm('일정을 삭제할까요?')){ state.schedule=state.schedule.filter(x=>x.id!==item.id); markDeleted(item.id); queueSave(); closeModal(); renderSchedule(); renderHome(); }
    return;
  }
  openModal(`
    <h3>반복 일정 삭제</h3>
    <div class="content-text" style="margin-bottom:14px;">'${escapeHtml(item.title)}'은(는) 반복되는 일정이에요. 어떻게 삭제할까요?</div>
    <div class="modal-actions" style="flex-direction:column;align-items:stretch;gap:8px;">
      <button class="btn danger" id="delOne">${occurDate} 이 날짜만 삭제</button>
      <button class="btn danger" id="delFuture">${occurDate}부터 이후 반복 모두 삭제</button>
      <button class="btn" id="delCancel">취소</button>
    </div>
  `);
  document.getElementById('delCancel').onclick=closeModal;
  document.getElementById('delOne').onclick=()=>{
    if(!item.excludeDates) item.excludeDates=[];
    if(!item.excludeDates.includes(occurDate)) item.excludeDates.push(occurDate);
    queueSave(); closeModal(); renderSchedule(); renderHome();
  };
  document.getElementById('delFuture').onclick=()=>{
    if(occurDate===item.date){
      state.schedule=state.schedule.filter(x=>x.id!==item.id);
      markDeleted(item.id);
    } else {
      item.repeatUntil=fmtDate(addDays(parseDate(occurDate),-1));
    }
    queueSave(); closeModal(); renderSchedule(); renderHome();
  };
}
function addOneHour(timeStr){
  if(!timeStr) return '';
  const [h,mi]=timeStr.split(':').map(Number);
  const total=(h*60+mi+60)%1440;
  return pad2(Math.floor(total/60))+':'+pad2(total%60);
}
function canManageSchedule(item){
  if(!item) return true;
  if(user && EMAIL_ROLE[user.email]==='dad') return true;
  return item.owner!=='common' || !item.createdBy || item.createdBy===currentAuthorKey();
}
const REPEAT_LABELS={none:'안함',weekday:'매일(평일)',daily:'매일(휴일포함)',weekly:'매주',yearly:'매년'};
const WEEKDAY_LABELS=['일','월','화','수','목','금','토'];
function repeatSummaryLabel(repeat, repeatDays){
  if(repeat!=='weekday') return REPEAT_LABELS[repeat];
  const days=(repeatDays&&repeatDays.length)?repeatDays:[1,2,3,4,5];
  if(days.length===5) return '매일(평일)';
  return days.slice().sort((a,b)=>a-b).map(d=>WEEKDAY_LABELS[d]).join('')+' 반복';
}
function scheduleItemOccursOn(item, dateStr){
  if(item.excludeDates && item.excludeDates.includes(dateStr)) return false;
  if(item.date===dateStr) return true;
  if(!item.repeat || item.repeat==='none') return false;
  if(dateStr<item.date) return false;
  if(item.repeatUntil && dateStr>item.repeatUntil) return false;
  const base=parseDate(item.date), target=parseDate(dateStr);
  if(item.repeat==='daily') return true;
  if(item.repeat==='weekday'){
    const dow=target.getDay();
    const days=(item.repeatDays && item.repeatDays.length) ? item.repeatDays : [1,2,3,4,5];
    if(!days.includes(dow)) return false;
    const holidays=getHolidaysForViewer(target.getFullYear());
    return !holidays[dateStr];
  }
  if(item.repeat==='weekly') return base.getDay()===target.getDay();
  if(item.repeat==='yearly') return base.getMonth()===target.getMonth() && base.getDate()===target.getDate();
  return false;
}
function openScheduleModal(existing, prefill, occurDate){
  if(existing && !canManageSchedule(existing)){ showToast('가족공통 일정은 작성자만 수정·삭제할 수 있어요'); return; }
  const myOwners=getAllowedOwners();
  const role=effectiveRole();
  const defaultOwner = (prefill&&prefill.owner) ? prefill.owner
    : role==='mom' ? 'common'
    : (role && role!=='dad' && myOwners.some(o=>o.key===role)) ? role
    : ((scheduleFilter!=='all' && myOwners.some(o=>o.key===scheduleFilter)) ? scheduleFilter : (myOwners[0]?myOwners[0].key:'common'));
  const s=existing||{id:null,date:(prefill&&prefill.date)||scheduleSel,time:(prefill&&prefill.time)||'',endTime:(prefill&&prefill.endTime)||'',title:'',contacts:'',memo:'',owner:defaultOwner,repeat:'none',repeatUntil:''};
  if(!s.id && s.time && !s.endTime) s.endTime=addOneHour(s.time);
  const ownerOptions = myOwners.some(o=>o.key===(s.owner||'common')) ? myOwners : myOwners.concat([{key:s.owner||'common',label:ownerLabel(s.owner)}]);
  const curRepeat=s.repeat||'none';
  const curRepeatDays = (s.repeatDays && s.repeatDays.length) ? s.repeatDays : [1,2,3,4,5];
  const wasRepeating = !!(s.id && s.repeat && s.repeat!=='none');
  const targetOccurDate = occurDate||s.date;
  const existingOverride = wasRepeating && s.colorOverrides && s.colorOverrides[targetOccurDate];
  let selectedColor = (existingOverride && existingOverride.bgColor!==undefined) ? existingOverride.bgColor : (s.bgColor||null);
  let mTimeSet = !!s.time;
  let mEndTimeSet = !!s.endTime;
  openModal(`
    <div class="row" style="justify-content:space-between;align-items:center;padding-right:30px;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
      <h3 style="margin:0;">${existing?'일정 수정':'일정 추가'}</h3>
      <div class="row" style="gap:6px;">
        ${ownerOptions.map(o=>`<label class="pill" style="cursor:pointer;"><input type="radio" name="mOwner" value="${o.key}" ${(s.owner||'common')===o.key?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">${scheduleFilterLabel(o.key)}</label>`).join('')}
      </div>
    </div>
    <div class="field" style="flex-direction:row;align-items:center;gap:8px;margin-bottom:22px;"><label style="flex-shrink:0;">일정색상</label>${renderColorSwatches(selectedColor, 'modal')}</div>
    <div class="field" style="gap:2px;"><label>날짜</label><input type="text" readonly class="date-input" placeholder="YYYY-MM-DD" id="mDate" value="${s.date}"></div>
    <div class="grid2" style="margin-top:16px;">
      <div class="field" style="gap:2px;">
        <div class="row" style="justify-content:space-between;align-items:center;">
          <label style="margin:0;">시작 시간 (선택)</label>
          <button type="button" class="link-btn" id="mTimeToggle">${mTimeSet?'지우기':'+ 추가'}</button>
        </div>
        <div id="mTimeWrap" style="display:${mTimeSet?'':'none'};margin-top:2px;">${timeSelect10Html('mTime', s.time||'09:00')}</div>
      </div>
      <div class="field" style="gap:2px;">
        <div class="row" style="justify-content:space-between;align-items:center;">
          <label style="margin:0;">종료 시간 (선택)</label>
          <button type="button" class="link-btn" id="mEndTimeToggle">${mEndTimeSet?'지우기':'+ 추가'}</button>
        </div>
        <div id="mEndTimeWrap" style="display:${mEndTimeSet?'':'none'};margin-top:2px;">${timeSelect10Html('mEndTime', s.endTime||'10:00')}</div>
      </div>
    </div>
    <div class="field" style="gap:2px;margin-top:16px;"><label>제목</label><input id="mTitle" value="${escapeHtml(s.title)}"></div>
    <div class="field" style="gap:2px;margin-top:16px;"><label>장소</label><input id="mContacts" placeholder="예: 강남역 스타벅스" value="${escapeHtml(s.contacts)}"></div>
    <div class="field" style="gap:2px;margin-top:16px;"><label>메모</label><textarea id="mMemo">${escapeHtml(s.memo)}</textarea></div>
    <div id="repeatOptions" style="display:${curRepeat!=='none'?'':'none'};margin-top:10px;padding-top:10px;border-top:1px solid var(--border);">
      <div class="field"><label>반복</label>
        <div class="row" style="gap:6px;">
          ${['none','weekday','daily','weekly','yearly'].map(r=>`<label class="pill" style="cursor:pointer;"><input type="radio" name="mRepeat" value="${r}" ${curRepeat===r?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">${REPEAT_LABELS[r]}</label>`).join('')}
        </div>
      </div>
      <div class="field" id="mWeekdayPickWrap" style="display:${curRepeat==='weekday'?'':'none'};margin-top:8px;">
        <label>반복 요일</label>
        <div class="row" style="gap:6px;flex-wrap:wrap;">
          ${[1,2,3,4,5].map(d=>`<label class="pill" style="cursor:pointer;"><input type="checkbox" class="mWeekdayCk" value="${d}" ${curRepeatDays.includes(d)?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">${WEEKDAY_LABELS[d]}</label>`).join('')}
          <label class="pill" style="cursor:pointer;"><input type="checkbox" id="mWeekdayAll" ${curRepeatDays.length===5?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">평일전체</label>
        </div>
      </div>
      <div class="field"><label>반복 기한 (선택, 비우면 계속 반복)</label><input type="text" readonly class="date-input" id="mRepeatUntil" value="${s.repeatUntil||''}"></div>
    </div>
    <div class="modal-actions" style="justify-content:space-between;">
      <button type="button" class="btn small" id="repeatToggleBtn">🔁 반복${curRepeat!=='none'?': '+repeatSummaryLabel(curRepeat,curRepeatDays):''}</button>
      <div class="row" style="gap:8px;">
        ${existing?`<button class="btn danger" id="mDelete">삭제</button>`:''}
        <button class="btn" id="mCancel">취소</button>
        <button class="btn primary" id="mSave">저장</button>
      </div>
    </div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  attachDatePicker('mDate');
  attachDatePicker('mRepeatUntil');
  bindTimeSelect10('mTime', ()=>{
    if(mEndTimeSet){
      setTimeSelect10Value('mEndTime', addOneHour(getTimeSelect10Value('mTime')));
    }
  });
  bindTimeSelect10('mEndTime', ()=>{});
  document.getElementById('mTimeToggle').onclick=()=>{
    mTimeSet=!mTimeSet;
    document.getElementById('mTimeWrap').style.display=mTimeSet?'':'none';
    document.getElementById('mTimeToggle').textContent=mTimeSet?'지우기':'+ 추가';
    if(mTimeSet && !mEndTimeSet){
      mEndTimeSet=true;
      document.getElementById('mEndTimeWrap').style.display='';
      document.getElementById('mEndTimeToggle').textContent='지우기';
      setTimeSelect10Value('mEndTime', addOneHour(getTimeSelect10Value('mTime')));
    }
  };
  document.getElementById('mEndTimeToggle').onclick=()=>{
    mEndTimeSet=!mEndTimeSet;
    document.getElementById('mEndTimeWrap').style.display=mEndTimeSet?'':'none';
    document.getElementById('mEndTimeToggle').textContent=mEndTimeSet?'지우기':'+ 추가';
  };
  document.getElementById('repeatToggleBtn').onclick=()=>{
    const el=document.getElementById('repeatOptions');
    el.style.display = el.style.display==='none' ? '' : 'none';
  };
  const weekdayCks=()=>Array.from(document.querySelectorAll('.mWeekdayCk'));
  document.querySelectorAll('input[name="mRepeat"]').forEach(r=>{
    r.addEventListener('change', ()=>{
      document.getElementById('mWeekdayPickWrap').style.display = r.value==='weekday' ? '' : 'none';
    });
  });
  const mWeekdayAll=document.getElementById('mWeekdayAll');
  mWeekdayAll.addEventListener('change', ()=>{
    weekdayCks().forEach(ck=>{ ck.checked=mWeekdayAll.checked; });
  });
  weekdayCks().forEach(ck=>{
    ck.addEventListener('change', ()=>{
      mWeekdayAll.checked = weekdayCks().every(c=>c.checked);
    });
  });
  document.querySelectorAll('[data-swatch-group="modal"] .color-swatch').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      selectedColor = (selectedColor===btn.dataset.color) ? null : btn.dataset.color;
      document.querySelectorAll('[data-swatch-group="modal"] .color-swatch').forEach(b=>{
        b.style.border = (b.dataset.color===selectedColor) ? '3px solid var(--text)' : '2px solid transparent';
      });
    });
  });
  document.getElementById('mSave').onclick=()=>{
    const date=document.getElementById('mDate').value;
    const title=document.getElementById('mTitle').value.trim();
    if(!date||!title){ showToast('날짜와 제목을 입력해주세요'); return; }
    const owner=(document.querySelector('input[name="mOwner"]:checked')||{}).value || 'common';
    const repeat=(document.querySelector('input[name="mRepeat"]:checked')||{}).value || 'none';
    const repeatUntil=document.getElementById('mRepeatUntil').value;
    if(repeat==='none' && repeatUntil){ showToast('반복 기한만 있고 반복 주기가 "안함"이라 반복되지 않아요. 반복 주기를 선택해주세요'); return; }
    let repeatDays=[];
    if(repeat==='weekday'){
      repeatDays=Array.from(document.querySelectorAll('.mWeekdayCk:checked')).map(ck=>Number(ck.value));
      if(!repeatDays.length){ showToast('반복 요일을 하나 이상 선택해주세요'); return; }
    }
    let bgColor=selectedColor;
    let colorOverrides=s.colorOverrides;
    if(wasRepeating){
      bgColor=s.bgColor;
      colorOverrides={...(s.colorOverrides||{})};
      colorOverrides[targetOccurDate]={...(colorOverrides[targetOccurDate]||{}), bgColor:selectedColor};
    }
    const rec={id:s.id||uid(),date,time:mTimeSet?getTimeSelect10Value('mTime'):'',endTime:mEndTimeSet?getTimeSelect10Value('mEndTime'):'',title,contacts:document.getElementById('mContacts').value,memo:document.getElementById('mMemo').value,owner,repeat,repeatUntil,repeatDays:repeat==='weekday'?repeatDays:[],color:s.color||null,bgColor,colorOverrides,createdBy:s.createdBy||currentAuthorKey()};
    if(s.id){ const idx=state.schedule.findIndex(x=>x.id===s.id); state.schedule[idx]=rec; }
    else state.schedule.push(rec);
    scheduleSel=date;
    let spansOvernight=false;
    if(rec.time && rec.endTime){
      const [sh,sm]=rec.time.split(':').map(Number), [eh,em]=rec.endTime.split(':').map(Number);
      spansOvernight = (eh*60+em) <= (sh*60+sm);
    }
    queueSave(); closeModal(); renderSchedule(); renderHome();
    if(spansOvernight) showToast(`다음날 ${rec.endTime}까지 이어지는 일정으로 저장했어요`);
  };
  const delBtn=document.getElementById('mDelete');
  if(delBtn) delBtn.onclick=()=>{ confirmDeleteScheduleItem(s, occurDate||s.date); };
}

/* ---------- HEALTH ---------- */
const FAMILY_MEMBERS=[{key:'dad',label:'아빠'},{key:'mom',label:'엄마'},{key:'daughter',label:'딸'}];
const MEMBER_EMOJI={dad:'👨',mom:'👩',daughter:'👧'};
const MEAL_TYPES=['아침','점심','저녁','간식'];
const MEAL_AMOUNTS=['쫌쫌따리','알잘딱','쫌많이','레전드'];
const MEAL_ICONS={아침:'☀️',점심:'🌤️',저녁:'🌙',간식:'🍰',야식:'🌃'};
const MEAL_FAST_TEXT={아침:'단식했어요',점심:'단식했어요',저녁:'단식했어요',간식:'참았어요'};
const MEAL_AMOUNT_POINTS={'쫌쫌따리':20,'알잘딱':10,'쫌많이':-10,'레전드':-30};
const NIGHT_SNACK_AMOUNT_POINTS={'쫌많이':-20,'레전드':-40};
function mealAmountPoints(mealType, amount){
  if(mealType==='야식') return (amount in NIGHT_SNACK_AMOUNT_POINTS) ? NIGHT_SNACK_AMOUNT_POINTS[amount] : (MEAL_AMOUNT_POINTS[amount]||0);
  const base=MEAL_AMOUNT_POINTS[amount]||0;
  return mealType==='저녁' ? Math.round(base*1.5) : base;
}
const MEAL_SCORE_TYPES=MEAL_TYPES.concat(['야식']);
const DRINK_TYPES=['아침','점심','저녁'];
const DRINK_POINTS_PER_HALF_BOTTLE=-10;
function mealDrinkPoints(bottles){
  const n=Number(bottles)||0;
  if(n<=0) return 0;
  return Math.round(n/0.5)*DRINK_POINTS_PER_HALF_BOTTLE;
}
const MEAL_AMOUNT_IMAGES={'쫌쫌따리':'amounts/jjomjjomttari.png','알잘딱':'amounts/aljaldak.png','쫌많이':'amounts/jjommanhi.png','레전드':'amounts/legend.png'};
const MEAL_AMOUNT_IMAGE_STYLE={
  '쫌쫌따리':{x:50, y:15, scale:1.0},
  '알잘딱':{x:50, y:15, scale:1.0},
  '쫌많이':{x:50, y:15, scale:1.0},
  '레전드':{x:60, y:15, scale:1.0}
};
const MEAL_FAST_POINTS=10;
function mealScoreForEntries(entries){
  let sum=0, any=false;
  MEAL_SCORE_TYPES.forEach(t=>{
    const m=entries.find(x=>x.mealType===t);
    if(m && m.content){ sum+=mealAmountPoints(t, m.amount); any=true; }
    else if(m && m.fasted){ sum+=MEAL_FAST_POINTS; any=true; }
  });
  entries.forEach(m=>{
    if(m.drinkBottles){ sum+=mealDrinkPoints(m.drinkBottles); any=true; }
  });
  return {score:100+sum, any};
}
const MEAL_MOODS={
  ajoota:{img:'moods/ajoota.png', label:'아주 좋아'},
  gibunjoa:{img:'moods/gibunjoa.png', label:'기분 좋아'},
  baebureungeol:{img:'moods/baebureungeol.png', label:'배부른걸'},
  neomeogeotda:{img:'moods/neomeogeotda.png', label:'넘 먹었다'},
  salppajyeotda:{img:'moods/salppajyeotda.png', label:'살빠졌다'}
};
function moodKeyForScore(score){
  if(score<=80) return 'neomeogeotda';
  if(score<=99) return 'baebureungeol';
  if(score>=126) return 'salppajyeotda';
  if(score>=110) return 'ajoota';
  return 'gibunjoa';
}
function mealMoodKey(entries){
  const {score,any}=mealScoreForEntries(entries);
  if(!any) return null;
  return moodKeyForScore(score);
}
function mealMoodImgHtmlForKey(key){
  if(!key) return `<img src="moods/norecord.png" alt="기록 없음" class="meal-mood-icon" title="기록 없음">`;
  const mood=MEAL_MOODS[key];
  return `<img src="${mood.img}" alt="${escapeHtml(mood.label)}" class="meal-mood-icon" title="${escapeHtml(mood.label)}">`;
}
function mealMoodImgHtml(entries){
  return mealMoodImgHtmlForKey(mealMoodKey(entries));
}
function mealEntryLineHtml(m){
  const hasContent = !!m.content;
  const basePoints = hasContent ? mealAmountPoints(m.mealType, m.amount) : (m.fasted ? MEAL_FAST_POINTS : null);
  const drinkPts = mealDrinkPoints(m.drinkBottles);
  const points = (basePoints==null && !drinkPts) ? null : (basePoints||0)+drinkPts;
  const pointsHtml = points!=null ? ` <span style="color:${points<0?'var(--bad)':'var(--good)'};font-weight:700;">${points>0?'+':''}${points}점</span>` : '';
  // Amount/fasted status words ("쫌많이", "단식했어요" etc.) are dropped -
  // the points already convey that, so the word was redundant.
  const showContent = hasContent && !isMobileViewport();
  const drinkHtml = m.drinkBottles ? ` · 🍶 반주 ${m.drinkBottles}병` : '';
  return `${escapeHtml(m.mealType)}${showContent?' · '+escapeHtml(m.content):''}${drinkHtml}${pointsHtml}`;
}
function mealEntryEmojiLineHtml(m){
  const hasContent = !!m.content;
  const basePoints = hasContent ? mealAmountPoints(m.mealType, m.amount) : (m.fasted ? MEAL_FAST_POINTS : null);
  const drinkPts = mealDrinkPoints(m.drinkBottles);
  const points = (basePoints==null && !drinkPts) ? null : (basePoints||0)+drinkPts;
  const pointsHtml = points!=null ? ` <span style="color:${points<0?'var(--bad)':'var(--good)'};font-weight:700;">${points>0?'+':''}${points}점</span>` : '';
  const showContent = hasContent && !isMobileViewport();
  const drinkHtml = m.drinkBottles ? ` · 🍶 반주 ${m.drinkBottles}병` : '';
  const contentText = showContent ? escapeHtml(m.content) : '';
  return {emoji: MEAL_ICONS[m.mealType]||'', rest: `${contentText}${drinkHtml}${pointsHtml}`};
}
function openMealDayModal(dateStr){
  const meals=(state.daily[dateStr] && state.daily[dateStr].health && state.daily[dateStr].health[healthPerson] && state.daily[dateStr].health[healthPerson].meals) || [];
  const dLabel=`${dateStr.slice(5)}(${parseDate(dateStr).toLocaleDateString('ko-KR',{weekday:'short'})})`;
  openModal(`
    <h3>식단 기록 (${dLabel})</h3>
    ${meals.length? meals.map(m=>`
      <div class="list-item">
        <div class="content-text">${mealEntryLineHtml(m)}</div>
        <div class="row" style="flex-shrink:0;"><button class="btn small" style="font-size:11px;padding:3px 8px;" data-day-edit-meal="${m.id}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-day-del-meal="${m.id}" title="삭제">✕</button></div>
      </div>`).join('') : `<div class="empty">기록된 식단이 없어요</div>`}
    <div class="modal-actions"><button class="btn" id="mCancel">닫기</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.querySelectorAll('[data-day-edit-meal]').forEach(b=>b.onclick=()=>openMealEditModal(dateStr, b.dataset.dayEditMeal));
  document.querySelectorAll('[data-day-del-meal]').forEach(b=>b.onclick=()=>{
    if(!confirm('삭제할까요?')) return;
    removeMealBudgetEntry(meals.find(x=>x.id===b.dataset.dayDelMeal));
    state.daily[dateStr].health[healthPerson].meals=meals.filter(x=>x.id!==b.dataset.dayDelMeal);
    queueSave(); closeModal(); renderHealth(); renderBudget();
  });
}
function openMealEditModal(dateStr, id){
  const meals=(state.daily[dateStr] && state.daily[dateStr].health && state.daily[dateStr].health[healthPerson] && state.daily[dateStr].health[healthPerson].meals) || [];
  const m=meals.find(x=>x.id===id);
  if(!m) return;
  openModal(`
    <h3>식단 기록 수정 (${dateStr.slice(5)})</h3>
    <div class="field"><label>식사 종류</label>
      <div class="row" style="gap:6px;">
        ${MEAL_SCORE_TYPES.map(t=>`<label class="pill" style="cursor:pointer;"><input type="radio" name="mMealType" value="${t}" ${m.mealType===t?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">${t}</label>`).join('')}
      </div>
    </div>
    <div class="field"><label>내용</label><input id="mMealContent" value="${escapeHtml(m.content)}"></div>
    <div class="field"><label>양</label><select id="mMealAmount">${MEAL_AMOUNTS.map(a=>{ const p=mealAmountPoints(m.mealType,a); return `<option value="${a}" ${m.amount===a?'selected':''}>${a} (${p>0?'+':''}${p}점)</option>`; }).join('')}</select></div>
    ${mealCostFieldHtml('mMeal', m)}
    <div class="modal-actions"><button class="btn danger" id="mDelete">삭제</button><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('mSave').onclick=()=>{
    m.mealType=(document.querySelector('input[name="mMealType"]:checked')||{}).value||m.mealType;
    m.content=document.getElementById('mMealContent').value;
    m.amount=document.getElementById('mMealAmount').value;
    const cost=Number(document.getElementById('mMealCost').value)||0;
    const currency=document.getElementById('mMealCurrency').value;
    const isSnack=(m.mealType==='간식' || m.mealType==='야식');
    syncMealBudgetEntry(m, m.mealType, isSnack, cost, currency, m.content, dateStr);
    queueSave(); closeModal(); renderHealth(); renderBudget();
  };
  document.getElementById('mDelete').onclick=()=>{
    if(!confirm('삭제할까요?')) return;
    removeMealBudgetEntry(m);
    state.daily[dateStr].health[healthPerson].meals=meals.filter(x=>x.id!==id);
    queueSave(); closeModal(); renderHealth(); renderBudget();
  };
}
function findOrCreateMealSlot(mealType){
  ensureDay(healthDate);
  if(!state.daily[healthDate].health) state.daily[healthDate].health={};
  if(!state.daily[healthDate].health[healthPerson]) state.daily[healthDate].health[healthPerson]={};
  if(!state.daily[healthDate].health[healthPerson].meals) state.daily[healthDate].health[healthPerson].meals=[];
  const meals=state.daily[healthDate].health[healthPerson].meals;
  let entry=meals.find(m=>m.mealType===mealType);
  if(!entry){
    const now=new Date();
    entry={id:uid(), time:pad2(now.getHours())+':'+pad2(now.getMinutes()), mealType, content:'', amount:'', fasted:false};
    meals.push(entry);
  }
  return entry;
}
function dinnerNudgeText(){
  const rec=(state.daily[healthDate] && state.daily[healthDate].health && state.daily[healthDate].health[healthPerson]) || {};
  const prevDate=fmtDate(addDays(parseDate(healthDate),-1));
  const prevRec=(state.daily[prevDate] && state.daily[prevDate].health && state.daily[prevDate].health[healthPerson]) || {};
  return (rec.weight && prevRec.weight && Number(rec.weight)>Number(prevRec.weight)) ? '오늘 저녁은 살찌니까 간단하게 ^^' : '';
}
function mealAmountPillsHtml(scoreType, amountName, selectedAmount){
  return `<div class="row" style="gap:6px;flex-wrap:nowrap;overflow-x:auto;">
    ${MEAL_AMOUNTS.map(a=>{ const p=mealAmountPoints(scoreType,a); return `<label class="pill" style="cursor:pointer;white-space:nowrap;"><input type="radio" name="${amountName}" value="${a}" ${selectedAmount===a?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">${a} (${p>0?'+':''}${p}점)</label>`; }).join('')}
  </div>`;
}
function mealExpenseCategoryFor(isSnack){
  const cats=myBudgetCategories();
  if(isSnack){
    if(cats.includes('Tea 등 음료')) return 'Tea 등 음료';
    if(cats.includes('간식비')) return '간식비';
    return '식비';
  }
  return cats.includes('밥값') ? '밥값' : '식비';
}
function syncMealBudgetEntry(entry, mealType, isSnack, cost, currency, content, dateStr){
  const forDate = dateStr || healthDate;
  entry.cost = cost>0 ? cost : '';
  entry.currency = currency;
  if(cost>0){
    const category=mealExpenseCategoryFor(isSnack);
    const memo=`${MEAL_ICONS[mealType]||''} ${mealType} · ${content}`.trim();
    const existingBudget = entry.budgetId ? state.budget.find(x=>x.id===entry.budgetId) : null;
    if(existingBudget){
      existingBudget.amount=cost; existingBudget.currency=currency; existingBudget.category=category; existingBudget.memo=memo; existingBudget.date=forDate;
    } else {
      const rec={id:uid(), date:forDate, category, amount:cost, currency, memo, type:'expense', owner:currentAuthorKey()};
      state.budget.push(rec);
      entry.budgetId=rec.id;
    }
  } else if(entry.budgetId){
    state.budget=state.budget.filter(x=>x.id!==entry.budgetId);
    markDeleted(entry.budgetId);
    entry.budgetId=null;
  }
}
function removeMealBudgetEntry(entry){
  if(entry && entry.budgetId){
    state.budget=state.budget.filter(x=>x.id!==entry.budgetId);
    markDeleted(entry.budgetId);
  }
}
function mealCostFieldHtml(idPrefix, existing){
  const defaultCur = effectiveRole()==='daughter' ? 'GBP' : 'KRW';
  const cur = (existing && existing.currency) ? existing.currency : defaultCur;
  const cost = (existing && existing.cost) ? existing.cost : '';
  return `<div class="field" style="margin-top:8px;"><label>식비지출</label>
    <div class="row" style="gap:6px;flex-wrap:nowrap;">
      <input type="number" step="0.01" min="0" id="${idPrefix}Cost" value="${cost}" placeholder="0" style="flex:1;min-width:0;">
      <select id="${idPrefix}Currency" style="flex-shrink:0;">
        <option value="KRW" ${cur==='KRW'?'selected':''}>원 (KRW)</option>
        <option value="GBP" ${cur==='GBP'?'selected':''}>£ (GBP)</option>
      </select>
    </div>
  </div>`;
}
function drinkFieldHtml(idPrefix, existingBottles){
  return `<div class="field" style="margin-top:10px;"><label>🍶 반주 (병)</label>
    <div class="row" style="gap:8px;align-items:center;">
      <input id="${idPrefix}Bottles" type="number" step="0.5" min="0" value="${existingBottles||''}" placeholder="0" style="width:90px;">
      <span class="meta" id="${idPrefix}PointsLabel">0.5병당 -10점</span>
    </div>
  </div>`;
}
function bindDrinkField(idPrefix){
  const el=document.getElementById(idPrefix+'Bottles');
  const label=document.getElementById(idPrefix+'PointsLabel');
  if(!el) return null;
  const update=()=>{ const pts=mealDrinkPoints(el.value); label.textContent = pts ? `${pts}점` : '0.5병당 -10점'; };
  update();
  el.addEventListener('input', update);
  return el;
}
function openMealSlotModal(mealType){
  const meals=(state.daily[healthDate] && state.daily[healthDate].health && state.daily[healthDate].health[healthPerson] && state.daily[healthDate].health[healthPerson].meals) || [];
  const existing=meals.find(m=>m.mealType===mealType);
  if(mealType==='간식'){
    const nightExisting=meals.find(m=>m.mealType==='야식');
    openModal(`
      <h3>${MEAL_ICONS['간식']} 간식 기록</h3>
      <div class="field"><label>간식</label><input type="text" id="mSnackContent" placeholder="어디서, 무엇을 먹었는지" value="${existing?escapeHtml(existing.content):''}"></div>
      <div class="field" style="margin-top:6px;">${mealAmountPillsHtml('간식','mSnackAmount', existing?existing.amount:'')}</div>
      ${mealCostFieldHtml('mSnack', existing)}
      <div class="field" style="margin-top:16px;"><label>야식</label><input type="text" id="mNightContent" placeholder="어디서, 무엇을 먹었는지" value="${nightExisting?escapeHtml(nightExisting.content):''}"></div>
      <div class="field" style="margin-top:6px;">${mealAmountPillsHtml('야식','mNightAmount', nightExisting?nightExisting.amount:'')}</div>
      ${mealCostFieldHtml('mNight', nightExisting)}
      ${healthPerson==='dad'?drinkFieldHtml('mNightDrink', nightExisting?nightExisting.drinkBottles||0:0):''}
      <div class="meta" style="margin-top:6px;">🌙 야식은 쫌많이/레전드 감점이 더 커요</div>
      <div class="modal-actions">
        ${(existing||nightExisting)?`<button class="btn danger" id="mDelete">삭제</button>`:''}
        <button class="btn" id="mCancel">취소</button>
        <button class="btn primary" id="mSave">저장</button>
      </div>
    `, {maxWidth:'560px'});
    document.getElementById('mCancel').onclick=closeModal;
    const snackEl=document.getElementById('mSnackContent');
    const nightEl=document.getElementById('mNightContent');
    const nightDrinkEl = healthPerson==='dad' ? bindDrinkField('mNightDrink') : null;
    document.getElementById('mSave').onclick=()=>{
      const snackContent=snackEl.value.trim();
      const nightContent=nightEl.value.trim();
      if(!snackContent && !nightContent){ showToast('내용을 입력해주세요'); return; }
      ensureDay(healthDate);
      if(!state.daily[healthDate].health) state.daily[healthDate].health={};
      if(!state.daily[healthDate].health[healthPerson]) state.daily[healthDate].health[healthPerson]={};
      if(!state.daily[healthDate].health[healthPerson].meals) state.daily[healthDate].health[healthPerson].meals=[];
      const snackAmount=(document.querySelector('input[name="mSnackAmount"]:checked')||{}).value||'';
      const nightAmount=(document.querySelector('input[name="mNightAmount"]:checked')||{}).value||'';
      if(snackContent){
        const entry=findOrCreateMealSlot('간식');
        entry.content=snackContent; entry.amount=snackAmount; entry.fasted=false;
        const cost=Number(document.getElementById('mSnackCost').value)||0;
        const currency=document.getElementById('mSnackCurrency').value;
        syncMealBudgetEntry(entry, '간식', true, cost, currency, snackContent);
      } else {
        const old=meals.find(x=>x.mealType==='간식');
        removeMealBudgetEntry(old);
        state.daily[healthDate].health[healthPerson].meals=state.daily[healthDate].health[healthPerson].meals.filter(x=>x.mealType!=='간식');
      }
      if(nightContent){
        const entry=findOrCreateMealSlot('야식');
        entry.content=nightContent; entry.amount=nightAmount; entry.fasted=false;
        if(nightDrinkEl) entry.drinkBottles=Number(nightDrinkEl.value)||0;
        const cost=Number(document.getElementById('mNightCost').value)||0;
        const currency=document.getElementById('mNightCurrency').value;
        syncMealBudgetEntry(entry, '야식', true, cost, currency, nightContent);
      } else {
        const old=meals.find(x=>x.mealType==='야식');
        removeMealBudgetEntry(old);
        state.daily[healthDate].health[healthPerson].meals=state.daily[healthDate].health[healthPerson].meals.filter(x=>x.mealType!=='야식');
      }
      queueSave(); closeModal(); renderHealth(); renderBudget();
    };
    const delBtn=document.getElementById('mDelete');
    if(delBtn) delBtn.onclick=()=>{
      if(!confirm('삭제할까요?')) return;
      removeMealBudgetEntry(existing);
      removeMealBudgetEntry(nightExisting);
      state.daily[healthDate].health[healthPerson].meals=meals.filter(x=>x.mealType!=='간식' && x.mealType!=='야식');
      queueSave(); closeModal(); renderHealth(); renderBudget();
    };
    return;
  }
  let selectedAmount=existing?existing.amount:'';
  const placeholder=(mealType==='저녁' && dinnerNudgeText()) ? dinnerNudgeText() : '어디서, 무엇을 먹었는지';
  const showDrink = healthPerson==='dad' && DRINK_TYPES.includes(mealType);
  const existingBottles = existing?(existing.drinkBottles||0):0;
  openModal(`
    <h3>${MEAL_ICONS[mealType]} ${mealType} 기록</h3>
    <div class="field"><label>무엇을 먹었는지</label><input type="text" id="mMealContent" placeholder="${escapeHtml(placeholder)}" value="${existing?escapeHtml(existing.content):''}"></div>
    <div class="field" style="margin-top:10px;"><label>먹은 양</label>
      ${mealAmountPillsHtml(mealType, 'mMealAmount', selectedAmount)}
      ${mealType==='저녁'?`<div class="meta" style="margin-top:6px;">🌙 저녁 식단은 점수가 1.5배로 가중돼요</div>`:''}
    </div>
    ${mealCostFieldHtml('mMeal', existing)}
    ${showDrink?drinkFieldHtml('mDrink', existingBottles):''}
    <div class="modal-actions">
      ${existing?`<button class="btn danger" id="mDelete">삭제</button>`:''}
      <button class="btn" id="mCancel">취소</button>
      <button class="btn primary" id="mSave">저장</button>
    </div>
  `, {maxWidth:'560px'});
  document.getElementById('mCancel').onclick=closeModal;
  const contentEl=document.getElementById('mMealContent');
  const drinkEl=showDrink?bindDrinkField('mDrink'):null;
  document.getElementById('mSave').onclick=()=>{
    const content=contentEl.value.trim();
    const amount=(document.querySelector('input[name="mMealAmount"]:checked')||{}).value||'';
    if(!content){ showToast('내용을 입력해주세요'); return; }
    const entry=findOrCreateMealSlot(mealType);
    entry.content=content;
    entry.amount=amount;
    entry.fasted=false;
    if(drinkEl) entry.drinkBottles=Number(drinkEl.value)||0;
    const cost=Number(document.getElementById('mMealCost').value)||0;
    const currency=document.getElementById('mMealCurrency').value;
    syncMealBudgetEntry(entry, mealType, false, cost, currency, content);
    queueSave(); closeModal(); renderHealth(); renderBudget();
  };
  const delBtn=document.getElementById('mDelete');
  if(delBtn) delBtn.onclick=()=>{
    if(!confirm('삭제할까요?')) return;
    removeMealBudgetEntry(existing);
    state.daily[healthDate].health[healthPerson].meals=meals.filter(x=>x.id!==existing.id);
    queueSave(); closeModal(); renderHealth(); renderBudget();
  };
}
const EMAIL_ROLE={'juseok.ha@gmail.com':'dad','jinahkim2023@gmail.com':'mom','loraha5416@gmail.com':'daughter'};
let healthDate = todayStr();
let healthPerson = null;
let weightChartOthers = [];
let showActivityTrend = false;
let sleepTimeEditing = false;
let fastingTimeEditing = false;
let weightEditing = false;
let stepsEditing = false;
let symptomEditing = false;
let networkEditing = false;
function memberLabel(key){ const m=FAMILY_MEMBERS.find(x=>x.key===key); return m?m.label:key; }
function timeLabel12(t){
  if(!t) return '';
  const [h,m]=t.split(':');
  const {ampm,h12}=to12Hour(Number(h));
  return `${ampm} ${h12}:${m}`;
}
function calcHourDiff(startHHMM, endHHMM, sameDay){
  if(!startHHMM || !endHHMM) return null;
  const [sh,sm]=startHHMM.split(':').map(Number);
  const [eh,em]=endHHMM.split(':').map(Number);
  let startMin=sh*60+sm, endMin=eh*60+em;
  if(!sameDay && endMin<=startMin) endMin+=24*60;
  return Math.round(((endMin-startMin)/60)*10)/10;
}
function hourMinDiffLabel(startHHMM, endHHMM, sameDay){
  if(!startHHMM || !endHHMM) return '';
  const [sh,sm]=startHHMM.split(':').map(Number);
  const [eh,em]=endHHMM.split(':').map(Number);
  let startMin=sh*60+sm, endMin=eh*60+em;
  if(!sameDay && endMin<=startMin) endMin+=24*60;
  const diff=endMin-startMin;
  return `${pad2(Math.floor(diff/60))}h ${pad2(diff%60)}m`;
}
function weightGoalsFor(key){
  if(!state.weightGoals) state.weightGoals={};
  if(!state.weightGoals[key]) state.weightGoals[key]={target:'',weeklyLoss:'',finalTarget:''};
  return state.weightGoals[key];
}
function weightGoalSummaryText(goals){
  const parts=[];
  if(goals.target) parts.push(`1차 목표 ${goals.target}kg`);
  if(goals.weeklyLoss) parts.push(`주당 ${goals.weeklyLoss}g 감량`);
  if(goals.finalTarget) parts.push(`최종목표 ${goals.finalTarget}kg`);
  return parts.length ? parts.join(', ') : '목표 미설정';
}
function openWeightGoalModal(key){
  const goals=weightGoalsFor(key);
  openModal(`
    <h3>${memberLabel(key)} 체중 목표 설정</h3>
    <div class="field"><label>1차 목표 (kg)</label><input type="number" step="0.1" id="mWgTarget" value="${goals.target}"></div>
    <div class="field"><label>주당 감량 목표 (g)</label><input type="number" step="10" id="mWgWeekly" value="${goals.weeklyLoss}"></div>
    <div class="field"><label>최종 목표 (kg)</label><input type="number" step="0.1" id="mWgFinal" value="${goals.finalTarget}"></div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('mSave').onclick=()=>{
    const oldTarget=goals.target, oldFinal=goals.finalTarget;
    goals.target=document.getElementById('mWgTarget').value;
    goals.weeklyLoss=document.getElementById('mWgWeekly').value;
    goals.finalTarget=document.getElementById('mWgFinal').value;
    const flags=gamificationFlags(key);
    if(goals.target!==oldTarget) flags.weightGoalCelebrated.target=false;
    if(goals.finalTarget!==oldFinal) flags.weightGoalCelebrated.finalTarget=false;
    queueSave(); closeModal(); renderHealth();
  };
}
function prevWeightEntryBefore(key, dateStr){
  const dates=Object.keys(state.daily).filter(d=>d<dateStr && state.daily[d].health && state.daily[d].health[key] && state.daily[d].health[key].weight).sort();
  if(!dates.length) return null;
  const d=dates[dates.length-1];
  return {date:d, weight:Number(state.daily[d].health[key].weight)};
}
function latestWeightEntryFor(key){
  const today=todayStr();
  const dates=Object.keys(state.daily).filter(d=>d<=today && state.daily[d].health && state.daily[d].health[key] && state.daily[d].health[key].weight).sort();
  if(!dates.length) return null;
  const d=dates[dates.length-1];
  return {date:d, weight:Number(state.daily[d].health[key].weight)};
}
function firstWeightEntryFor(key){
  const today=todayStr();
  const dates=Object.keys(state.daily).filter(d=>d<=today && state.daily[d].health && state.daily[d].health[key] && state.daily[d].health[key].weight).sort();
  if(!dates.length) return null;
  const d=dates[0];
  return {date:d, weight:Number(state.daily[d].health[key].weight)};
}
function latestWeightFor(key){
  const entry=latestWeightEntryFor(key);
  return entry ? entry.weight : null;
}
function fmtKoreanDate(dateStr){
  const d=parseDate(dateStr);
  return `${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일`;
}
function projectedAchievementDate(currentWeight, targetWeight, weeklyLossGrams){
  if(currentWeight==null || !targetWeight || !weeklyLossGrams || Number(weeklyLossGrams)<=0) return null;
  const diffGrams = (currentWeight - Number(targetWeight))*1000;
  if(diffGrams<=0) return todayStr();
  const daysNeeded = Math.ceil((diffGrams/Number(weeklyLossGrams))*7);
  return fmtDate(addDays(parseDate(todayStr()), daysNeeded));
}
function coupleHealthSchedKeys(){
  if(!state.healthSchedule) state.healthSchedule={dad:[],mom:[],daughter:[]};
  if(!state.healthSchedule.couple) state.healthSchedule.couple=[];
  return ['dad','mom','couple'];
}
function myHealthSchedList(){
  if(healthPerson==='daughter') return state.healthSchedule.daughter||[];
  return coupleHealthSchedKeys().flatMap(k=>(state.healthSchedule[k]||[]));
}
function findHealthSchedItem(id){
  const keys = healthPerson==='daughter' ? ['daughter'] : coupleHealthSchedKeys();
  for(const k of keys){
    const arr=state.healthSchedule[k]||[];
    const idx=arr.findIndex(x=>x.id===id);
    if(idx>=0) return {key:k, idx, item:arr[idx]};
  }
  return null;
}
function renderHealth(){
  healthPerson = effectiveRole() || 'mom';
  if(healthPerson==='dad') initHaruBridge();
  if(effectiveRole()==='mom' && !momWeightDefaultsApplied){
    momWeightDefaultsApplied=true;
    weightChartOthers=['dad','daughter'];
  }
  if(effectiveRole()==='daughter' && !daughterWeightDefaultsApplied){
    daughterWeightDefaultsApplied=true;
    weightChartOthers=['dad'];
  }
  const day=state.daily[healthDate]||{};
  const rec=(day.health&&day.health[healthPerson])||{};
  const prevWeightEntry=prevWeightEntryBefore(healthPerson, healthDate);
  const todayWeightVal=rec.weight?Number(rec.weight):null;
  let dietLine1='', dietLine1Emph='', dietLine1Color='', dietLine2='', dietIcon='moods/saranghae.png';
  if(todayWeightVal==null){
    dietLine1='오늘 몸무게 얼마일까? 궁금해 ^^';
  } else if(prevWeightEntry){
    const diff=Math.round((todayWeightVal-prevWeightEntry.weight)*10)/10;
    if(diff<0){ dietLine1Emph=`와우 ${Math.abs(diff)}kg 빠졌네 ^^`; dietLine1='추카추카!'; dietLine1Color='#4d7fe0'; }
    else if(diff>0){ dietLine1Emph=`${diff}kg 늘었네 ㅠㅠ.`; dietLine1='괜찮아 다시 화이팅!'; dietLine1Color='var(--bad)'; dietIcon='moods/dieting.png'; }
    else dietLine1='어제와 몸무게가 같아요!';
  }
  if(prevWeightEntry) dietLine2=`${Number(prevWeightEntry.date.slice(5,7))}월 ${Number(prevWeightEntry.date.slice(8,10))}일 몸무게 ${prevWeightEntry.weight}kg`;
  const todaysMealsByType={};
  (rec.meals||[]).forEach(m=>{ todaysMealsByType[m.mealType]=m; });
  const {score:mealScore, any:hasAnyMealRecord} = mealScoreForEntries(rec.meals||[]);
  const mealWindowDates=Array.from({length:7},(_,i)=>fmtDate(addDays(parseDate(healthDate), -(7-i))));
  const mealGroups=mealWindowDates.slice().reverse().map(d=>{
    const dayRec=(state.daily[d] && state.daily[d].health && state.daily[d].health[healthPerson]) || {};
    const entries=(dayRec.meals||[]).slice().sort((a,b)=>MEAL_SCORE_TYPES.indexOf(a.mealType)-MEAL_SCORE_TYPES.indexOf(b.mealType));
    return {date:d, entries};
  });
  const weekValidScores = mealGroups.map(g=>mealScoreForEntries(g.entries)).filter(r=>r.any).map(r=>r.score);
  const weekAvgScore = weekValidScores.length ? Math.round(weekValidScores.reduce((a,b)=>a+b,0)/weekValidScores.length) : null;
  let mealTodayComment='';
  if(hasAnyMealRecord){
    if(mealScore<90) mealTodayComment='운동을 좀 해볼까?';
    else if(mealScore>=110) mealTodayComment='와 내일 살빠지겠는걸!';
    else mealTodayComment='잘 하고 있어요';
  }
  let mealWeekComment='';
  if(weekAvgScore!=null){
    if(weekAvgScore<90) mealWeekComment='이번주는 운동이 필수겠지 ^^';
    else if(weekAvgScore>=110) mealWeekComment='이뻐지겠는걸! ㅎㅎ';
    else mealWeekComment='잘 하고 있어요';
  }
  const mealTodayPart = hasAnyMealRecord
    ? `<div><b>오늘 식단</b> <b style="color:var(--accent);">${mealScore}점</b></div><div style="margin-top:2px;"><b style="color:var(--accent);font-size:14.5px;">${escapeHtml(mealTodayComment)}</b></div>`
    : `오늘의 식단 <span class="meta" style="font-weight:400;">(오늘 식단을 입력해 볼까 ^^)</span>`;
  const mealWeekPart = (hasAnyMealRecord && weekAvgScore!=null)
    ? `<div>지난 <b>7일</b> 평균 <b style="color:var(--accent);">${weekAvgScore}점</b></div><div style="margin-top:2px;"><b style="color:var(--accent);font-size:14.5px;">${escapeHtml(mealWeekComment)}</b></div>`
    : '';
  const el=document.getElementById('tab-health');
  const sleepShowingEdit = sleepTimeEditing || !(rec.sleepStart && rec.sleepEnd);
  const fastingShowingEdit = fastingTimeEditing || !(rec.lastMeal && rec.firstMeal);
  const weightShowingEdit = weightEditing || !rec.weight;
  const stepsShowingEdit = stepsEditing || !rec.steps;
  const symptomShowingEdit = symptomEditing || !(rec.symptom && rec.symptom.trim());
  const networkShowingEdit = networkEditing || !(rec.network && rec.network.trim());
  const dLabel = parseDate(healthDate).toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'short'});
  const dLabelColor = weekdayColor(healthDate);
  const schedList = myHealthSchedList().map(it=>({...it,d:dday(it.date)})).sort((a,b)=>a.d-b.d);
  const otherMembers=FAMILY_MEMBERS.filter(m=>m.key!==healthPerson);
  const goals = weightGoalsFor(healthPerson);
  const curWeight = latestWeightFor(healthPerson);
  const firstEntry = firstWeightEntryFor(healthPerson);
  const targetDate = projectedAchievementDate(curWeight, goals.target, goals.weeklyLoss);
  const finalDate = projectedAchievementDate(curWeight, goals.finalTarget, goals.weeklyLoss);
  let targetNote='', targetNoteColor='', finalNote='', finalNoteColor='';
  const WT_BLUE='#4d7fe0';
  if(firstEntry && curWeight!=null){
    const kgDiff=Math.round((curWeight-firstEntry.weight)*10)/10;
    if(kgDiff!==0){
      targetNote = kgDiff<0 ? `첫 기록에서 ${Math.abs(kgDiff)}kg 줄었어요` : `첫 기록에서 ${kgDiff}kg 늘었어요`;
      targetNoteColor = kgDiff<0 ? WT_BLUE : 'var(--bad)';
    }
  }
  if(firstEntry && goals.finalTarget && goals.weeklyLoss && finalDate){
    const firstProjDate=projectedAchievementDate(firstEntry.weight, goals.finalTarget, goals.weeklyLoss);
    if(firstProjDate){
      const dayDiff=Math.round((parseDate(finalDate)-parseDate(firstProjDate))/86400000);
      if(dayDiff!==0){
        finalNote = dayDiff<0 ? `첫 기록에서 ${Math.abs(dayDiff)}일 줄었어요` : `첫 기록에서 ${dayDiff}일 늘었어요`;
        finalNoteColor = dayDiff<0 ? WT_BLUE : 'var(--bad)';
      }
    }
  }
  const goalLineHtml=(icon, mainText, note, noteColor)=>{
    if(isMobileViewport()){
      const coloredNote=note?`<span style="color:${noteColor};">(${note})</span>`:'';
      return `<div class="meta" style="margin-top:2px;text-align:right;color:var(--text);">${icon} ${mainText}${note?`<br>${coloredNote}`:''}</div>`;
    }
    if(!note) return `<div class="meta" style="margin-top:2px;">${icon} ${mainText}</div>`;
    const coloredNote=`<span style="color:${noteColor};">(${note})</span>`;
    return `<div class="meta" style="margin-top:2px;">${icon} ${mainText} ${coloredNote}</div>`;
  };
  const otherGoalLines = otherMembers.filter(m=>weightChartOthers.includes(m.key) && weightGoalsFor(m.key).weeklyLoss)
    .map(m=>`<div class="meta">${m.label}는 주당 ${weightGoalsFor(m.key).weeklyLoss}g 감량이 목표입니다</div>`).join('');
  el.innerHTML=`
    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;">
        <div style="display:flex;flex-direction:column;gap:2px;">
          <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;">
            <h3 style="margin:0;">📈 체중 추이</h3>
            <span class="meta">${weightGoalSummaryText(goals)}</span>
            <button class="icon-btn" id="editWeightGoalBtn" title="목표 수정" style="padding:0 2px;font-size:13px;">✏️</button>
          </div>
          ${otherGoalLines}
        </div>
        <div class="row" style="gap:10px;">
          ${otherMembers.map(m=>`<label class="pill" style="cursor:pointer;"><input type="checkbox" class="weightExtraToggle" value="${m.key}" ${weightChartOthers.includes(m.key)?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">${MEMBER_EMOJI[m.key]||''} ${m.label}</label>`).join('')}
        </div>
      </div>
      <div style="margin-top:10px;">${renderWeightChart([healthPerson].concat(weightChartOthers), [healthPerson].concat(weightChartOthers).map(k=>{ const g=weightGoalsFor(k); return {key:k, weeklyLoss:g.weeklyLoss, finalTarget:g.finalTarget, target:g.target}; }))}</div>
      <div style="margin-top:8px;text-align:right;">
        ${targetDate?goalLineHtml('🎯', `1차 목표 ${goals.target}kg, ${fmtKoreanDate(targetDate)} 달성 목표`, targetNote, targetNoteColor):''}
        ${finalDate?goalLineHtml('🏁', `최종목표 ${goals.finalTarget}kg, ${fmtKoreanDate(finalDate)} 달성 목표`, finalNote, finalNoteColor):''}
      </div>
    </div>
    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <div class="datebar" style="margin-bottom:0;justify-content:flex-start;"><button class="iconbtn" id="hPrev">‹</button><div class="d" style="${dLabelColor?'color:'+dLabelColor+';':''}">${dLabel}</div><button class="iconbtn" id="hNext">›</button>
          ${healthDate!==todayStr()?todayPillBtn('hToday'):''}
        </div>
        <div class="row" style="justify-content:flex-end;align-items:center;gap:8px;">
          <span class="meta" id="healthSaveStatus">${(rec.weight||rec.sleep||rec.fasting||rec.steps)?'✓ 저장됨':''}</span>
          <button class="icon-btn" id="toggleActivityTrendBtn" title="추이 그래프">📈</button>
          <button class="btn small primary" id="healthSaveBtn">저장</button>
        </div>
      </div>
      <div class="row" style="align-items:center;gap:6px;flex-wrap:nowrap;">
        <img src="${dietIcon}" alt="${dietIcon==='moods/dieting.png'?'다이어트중':'사랑해'}" style="width:120px;height:120px;object-fit:contain;flex-shrink:0;">
        <div style="display:flex;flex-direction:column;gap:1px;min-width:0;">
          ${dietLine1Emph?`<span style="font-size:14px;font-weight:700;color:${dietLine1Color};">${escapeHtml(dietLine1Emph)}</span><span style="font-size:12px;font-weight:600;">${escapeHtml(dietLine1)}</span>`:`<span style="font-size:14px;font-weight:600;">${escapeHtml(dietLine1)}</span>`}
        </div>
      </div>
      <div class="grid2" style="margin-top:0;">
        <span class="meta" style="font-size:11px;">${escapeHtml(dietLine2)}</span>
        ${!isMobileViewport()?`<label class="meta" style="font-size:11px;">걸음 수 (보)</label>`:''}
      </div>
      <div class="grid2" style="margin-top:6px;">
        <div class="field">${weightShowingEdit
          ? `<input type="number" step="0.1" id="hWeight" placeholder="체중 (kg)" value="${rec.weight||''}">`
          : `<div class="row" style="align-items:center;gap:6px;"><span style="font-size:13px;">${rec.weight}kg</span><button type="button" class="icon-btn" id="hWeightEditBtn" title="수정">✏️</button></div>`}</div>
        ${!isMobileViewport()?`<div class="field">${stepsShowingEdit
          ? `<input type="number" step="100" id="hSteps" value="${rec.steps||''}">`
          : `<div class="row" style="align-items:center;gap:6px;"><span style="font-size:13px;">${Number(rec.steps).toLocaleString()}보</span><button type="button" class="icon-btn" id="hStepsEditBtn" title="수정">✏️</button></div>`}</div>`:''}
      </div>
      ${healthPerson==='dad'?`<div class="meta" style="margin-top:4px;">${haruUser?`🔗 하루 앱 몸무게 연동됨 (${escapeHtml(haruUser.displayName||haruUser.email||'')}) <button type="button" class="link-btn" id="haruDisconnectBtn">연동 해제</button>`:`<button type="button" class="link-btn" id="haruConnectBtn">🔗 하루 앱과 몸무게 연동하기</button>`}</div>`:''}
      <div class="grid2" style="margin-top:10px;">
        <div class="field">
          <div class="row" style="justify-content:space-between;align-items:center;">
            <label id="sleepCalcResult">${rec.sleepStart && rec.sleepEnd ? `취침시간 → 기상시간 : ${hourMinDiffLabel(rec.sleepStart, rec.sleepEnd, rec.sleepStartDay==='today')}` : '취침시간 → 기상시간'}</label>
          </div>
          ${sleepShowingEdit?`
          <div class="row" style="gap:4px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="day-toggle-btn" id="hSleepStartDayToggle" title="취침시간이 어제인지 오늘인지 선택">${(rec.sleepStartDay||'yesterday')==='yesterday'?'취침 어제':'취침 오늘'}</button>
            ${timeSelect10Html('hSleepStart', rec.sleepStart||'23:00')}
            ${timeSelect10Html('hSleepEnd', rec.sleepEnd||'05:50')}
          </div>`:`
          <div class="row" style="align-items:center;gap:6px;">
            <span style="font-size:13px;">${(rec.sleepStartDay||'yesterday')==='today'?'오늘':'어제'} ${timeLabel12(rec.sleepStart)} 취침, 오늘 ${timeLabel12(rec.sleepEnd)} 기상</span>
            <button type="button" class="icon-btn" id="hSleepEditBtn" title="수정">✏️</button>
          </div>`}
        </div>
        <div class="field">
          <div class="row" style="justify-content:space-between;align-items:center;">
            <label id="fastingCalcResult">${rec.lastMeal && rec.firstMeal ? `Last Meal → First Meal : ${hourMinDiffLabel(rec.lastMeal, rec.firstMeal, rec.lastMealDay==='today')}` : 'Last Meal → First Meal'}</label>
          </div>
          ${fastingShowingEdit?`
          <div class="row" style="gap:4px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="day-toggle-btn" id="hLastMealDayToggle" title="Last Meal이 어제인지 오늘인지 선택">${(rec.lastMealDay||'yesterday')==='yesterday'?'Last Meal 어제':'Last Meal 오늘'}</button>
            ${timeSelect10Html('hLastMeal', rec.lastMeal||'20:00')}
            ${timeSelect10Html('hFirstMeal', rec.firstMeal||'08:00')}
          </div>`:`
          <div class="row" style="align-items:center;gap:6px;">
            <span style="font-size:13px;">${(rec.lastMealDay||'yesterday')==='today'?'오늘':'어제'} ${timeLabel12(rec.lastMeal)} Last Meal, 오늘 ${timeLabel12(rec.firstMeal)} First Meal</span>
            <button type="button" class="icon-btn" id="hFastingEditBtn" title="수정">✏️</button>
          </div>`}
        </div>
      </div>
      ${showActivityTrend?renderActivityTrendPanel(healthPerson):''}
      ${healthPerson==='dad'?mealWeightSyncWidget(healthPerson):''}
      <div class="field" style="margin-top:8px;">
        <label>Activity Comment</label>
        ${symptomShowingEdit
          ? `<textarea id="hSymptom" placeholder="컨디션, 증상 등을 기록해보세요" style="overflow:hidden;">${escapeHtml(rec.symptom)}</textarea>`
          : `<div class="row" style="align-items:flex-start;gap:6px;"><span style="font-size:13px;flex:1;min-width:0;white-space:pre-wrap;word-break:break-word;">${escapeHtml(rec.symptom)}</span><button type="button" class="icon-btn" id="hSymptomEditBtn" title="수정">✏️</button></div>`}
      </div>
      <div class="field" style="margin-top:8px;">
        <label>Network (오늘 만난 사람 등)</label>
        ${networkShowingEdit
          ? `<input id="hNetwork" placeholder="쉼표로 구분 (예: 홍길동, 김철수)" value="${escapeHtml(rec.network||'')}">`
          : `<div class="row" style="align-items:center;gap:6px;"><span style="font-size:13px;">${escapeHtml(rec.network)}</span><button type="button" class="icon-btn" id="hNetworkEditBtn" title="수정">✏️</button></div>`}
      </div>
      <div class="field" style="margin-top:8px;">
        <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;font-size:13px;column-gap:12px;">
          <span class="row" style="align-items:center;gap:6px;">
            <span class="meal-mood-icon-sm">${mealMoodImgHtml(rec.meals||[])}</span>
            <span>${mealTodayPart}</span>
          </span>
          ${mealWeekPart?`<span class="row" style="align-items:center;gap:6px;">
            <span class="meal-mood-icon-sm">${mealMoodImgHtmlForKey(moodKeyForScore(weekAvgScore))}</span>
            <span style="text-align:right;">${mealWeekPart}</span>
          </span>`:''}
        </div>
        <div class="meal-card-grid">
          ${MEAL_TYPES.map(t=>{
            const isSnack = t==='간식';
            const m=todaysMealsByType[t];
            const nightM = isSnack ? todaysMealsByType['야식'] : null;
            const mHasContent = !!(m && m.content);
            const nHasContent = !!(nightM && nightM.content);
            const hasContent = mHasContent || nHasContent;
            const fasted = !!(m && m.fasted);
            const confirmed = hasContent || fasted;
            const drinkPts = !isSnack ? mealDrinkPoints(m && m.drinkBottles) : 0;
            const drinkTag = (!isSnack && m && m.drinkBottles) ? ` · 🍶${m.drinkBottles}병` : '';
            const statusText = hasContent
              ? (isSnack ? [mHasContent?`간식 ${m.amount}`:null, nHasContent?`야식 ${nightM.amount}`:null].filter(Boolean).join(' · ') : m.amount+drinkTag)
              : MEAL_FAST_TEXT[t];
            const points = hasContent
              ? (isSnack ? (mHasContent?mealAmountPoints('간식',m.amount):0)+(nHasContent?mealAmountPoints('야식',nightM.amount):0) : mealAmountPoints(t, m.amount)+drinkPts)
              : (fasted ? MEAL_FAST_POINTS : null);
            const pointsHtml = points!=null ? `<span style="color:${points<0?'#ff8080':'#4ade80'};font-weight:700;">${points>0?'+':''}${points}점</span>` : '';
            const previewContent = isSnack
              ? [mHasContent?m.content:null, nHasContent?nightM.content:null].filter(Boolean).join(' / ')
              : (hasContent?m.content:'');
            const amountForImg = isSnack ? (mHasContent?m.amount:(nHasContent?nightM.amount:null)) : (hasContent?m.amount:null);
            const amountImg = amountForImg ? MEAL_AMOUNT_IMAGES[amountForImg] : (!hasContent && fasted ? 'amounts/fasted.png' : null);
            const imgStyle = amountForImg ? (MEAL_AMOUNT_IMAGE_STYLE[amountForImg] || {x:50,y:15,scale:1.0}) : {x:50,y:15,scale:1.0};
            const bgImgHtml = amountImg ? `<img src="${amountImg}" class="meal-card-bg" style="object-position:${imgStyle.x}% ${imgStyle.y}%;transform:scale(${imgStyle.scale});"><div class="meal-card-overlay"></div>` : '';
            return `<div class="meal-card${confirmed?' meal-card-done':''}${amountImg?' meal-card-photo':''}">
              ${bgImgHtml}
              <div class="meal-card-top">
                <span class="meal-card-icon">${MEAL_ICONS[t]}</span>
                <div class="meal-card-preview${previewContent?'':' empty'}" title="${escapeHtml(previewContent)}">${escapeHtml(previewContent)}</div>
                <button type="button" class="meal-card-edit" data-meal-add="${t}" title="${t} 기록">✏️</button>
              </div>
              <div class="meal-card-label">${t}</div>
              <div class="meal-card-status">
                <button type="button" class="meal-card-check" data-meal-check="${t}" ${hasContent?'disabled':''}>${confirmed?'✅':'⚪'}</button>
                <span class="${confirmed?'meal-status-bold':'meal-status-muted'}">${escapeHtml(statusText)}</span>
                ${pointsHtml}
              </div>
            </div>`;
          }).join('')}
        </div>
        <div style="margin-top:8px;">
          ${mealGroups.map(g=>{
            const wc=weekdayColor(g.date);
            const dateLabel=`${g.date.slice(5)}(${parseDate(g.date).toLocaleDateString('ko-KR',{weekday:'short'})})`;
            const actions = g.entries.length ? `<button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-meal-day="${g.date}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-meal-day="${g.date}" title="삭제">✕</button>` : '';
            if(isMobileViewport()){
              // Top row: date + first entry (emoji+content) on one line,
              // actions at the far right. Below that: mood avatar on the
              // left, remaining entries stacked to its right in a 2-column
              // grid so every later emoji lines up under the one above it.
              const emojiLines = g.entries.map(mealEntryEmojiLineHtml);
              const first = emojiLines[0];
              const rest = emojiLines.slice(1);
              const firstLineHtml = first
                ? `<span class="content-text">${first.emoji} ${first.rest}</span>`
                : `<span class="content-text">기록 없음</span>`;
              const restGridRows = rest.map(ln=>`
                <div>${ln.emoji}</div>
                <div class="content-text">${ln.rest}</div>`).join('');
              return `<div class="list-item" style="flex-direction:column;align-items:stretch;gap:4px;">
                <div class="row" style="justify-content:space-between;align-items:baseline;gap:8px;">
                  <div class="row" style="gap:8px;align-items:baseline;flex-wrap:wrap;">
                    <span style="font-weight:700;font-size:12.5px;white-space:nowrap;${wc?'color:'+wc+';':''}">${dateLabel}</span>
                    ${firstLineHtml}
                  </div>
                  <div class="row" style="flex-shrink:0;">${actions}</div>
                </div>
                <div class="row" style="gap:8px;align-items:flex-start;">
                  ${mealMoodImgHtml(g.entries)}
                  ${rest.length?`<div class="meal-history-grid">${restGridRows}</div>`:''}
                </div>
              </div>`;
            }
            const lines = g.entries.length ? g.entries.map(mealEntryLineHtml) : ['기록 없음'];
            const gridRows = lines.map((line,i)=>`
              <div style="font-weight:700;font-size:12.5px;white-space:nowrap;${wc?'color:'+wc+';':''}">${i===0?dateLabel:''}</div>
              <div class="content-text">${line}</div>`).join('');
            return `<div class="list-item" style="align-items:flex-start;">
              <div class="row" style="gap:8px;align-items:flex-start;flex:1;min-width:0;">
                ${mealMoodImgHtml(g.entries)}
                <div class="meal-history-grid">${gridRows}</div>
              </div>
              <div class="row" style="flex-shrink:0;">${actions}</div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
    ${healthPerson!=='daughter'?`
    <div class="card">
      <div class="row" style="justify-content:space-between;"><h3 style="margin:0;">🩺 주요 검진 일정</h3><button class="btn primary small" id="addHealthSchedBtn">+ 추가</button></div>
      ${schedList.length? schedList.map(it=>`
        <div class="list-item">
          <div><div>${escapeHtml(it.name)}</div><div class="meta">${it.date}${it.memo?' · '+escapeHtml(it.memo):''}</div></div>
          <div class="row"><span class="pill ${ddayPillClass(it.d)}">${ddayLabel(it.d)}</span>
            <button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-hsched="${it.id}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-hsched="${it.id}" title="삭제">✕</button></div>
        </div>`).join('') : `<div class="empty">건강검진, 정기검사 등 예정된 일정을 등록해보세요</div>`}
    </div>`:''}
  `;
  document.getElementById('editWeightGoalBtn').onclick=()=>openWeightGoalModal(healthPerson);
  el.querySelectorAll('.weightExtraToggle').forEach(cb=>{
    cb.addEventListener('change', ()=>{
      const key=cb.value;
      if(cb.checked){ if(!weightChartOthers.includes(key)) weightChartOthers.push(key); }
      else { weightChartOthers=weightChartOthers.filter(k=>k!==key); }
      renderHealth();
    });
  });
  el.querySelectorAll('.wt-point').forEach(pt=>{
    pt.addEventListener('mouseenter', ()=>showDtTooltip(pt, pt.dataset.tip));
    pt.addEventListener('mouseleave', hideDtTooltip);
  });
  const resetEditingFlags=()=>{ sleepTimeEditing=false; fastingTimeEditing=false; weightEditing=false; stepsEditing=false; symptomEditing=false; networkEditing=false; };
  document.getElementById('hPrev').onclick=()=>{ healthDate=fmtDate(addDays(parseDate(healthDate),-1)); resetEditingFlags(); renderHealth(); };
  document.getElementById('hNext').onclick=()=>{ healthDate=fmtDate(addDays(parseDate(healthDate),1)); resetEditingFlags(); renderHealth(); };
  const tb=document.getElementById('hToday'); if(tb) tb.onclick=()=>{ healthDate=todayStr(); resetEditingFlags(); renderHealth(); };
  const haruConnectBtn=document.getElementById('haruConnectBtn');
  if(haruConnectBtn) haruConnectBtn.onclick=haruSignIn;
  const haruDisconnectBtn=document.getElementById('haruDisconnectBtn');
  if(haruDisconnectBtn) haruDisconnectBtn.onclick=haruSignOut;
  const save=(k,v)=>{
    ensureDay(healthDate);
    if(!state.daily[healthDate].health) state.daily[healthDate].health={};
    if(!state.daily[healthDate].health[healthPerson]) state.daily[healthDate].health[healthPerson]={};
    state.daily[healthDate].health[healthPerson][k]=v;
    queueSave();
    if(k==='weight' && healthPerson==='dad') pushWeightToHaru(healthDate, v);
  };
  const hWeightEl=document.getElementById('hWeight');
  if(hWeightEl) hWeightEl.addEventListener('change',e=>{
    const newVal=e.target.value?Number(e.target.value):'';
    save('weight', newVal);
    if(newVal) checkWeightGoalReached(healthPerson, newVal);
    weightEditing=false;
    renderHealth();
  });
  const hStepsEl=document.getElementById('hSteps');
  if(hStepsEl) hStepsEl.addEventListener('change',e=>{
    save('steps', e.target.value?Number(e.target.value):'');
    stepsEditing=false;
    renderHealth();
  });
  const hSymptomChangeEl=document.getElementById('hSymptom');
  if(hSymptomChangeEl) hSymptomChangeEl.addEventListener('change',e=>save('symptom', e.target.value));
  const hNetworkEl=document.getElementById('hNetwork');
  if(hNetworkEl) hNetworkEl.addEventListener('change',e=>save('network', e.target.value));
  const weightEditBtn=document.getElementById('hWeightEditBtn');
  if(weightEditBtn) weightEditBtn.onclick=()=>{ weightEditing=true; renderHealth(); };
  const stepsEditBtn=document.getElementById('hStepsEditBtn');
  if(stepsEditBtn) stepsEditBtn.onclick=()=>{ stepsEditing=true; renderHealth(); };
  const symptomEditBtn=document.getElementById('hSymptomEditBtn');
  if(symptomEditBtn) symptomEditBtn.onclick=()=>{ symptomEditing=true; renderHealth(); };
  const networkEditBtn=document.getElementById('hNetworkEditBtn');
  if(networkEditBtn) networkEditBtn.onclick=()=>{ networkEditing=true; renderHealth(); };
  const curDayRec=()=>(state.daily[healthDate] && state.daily[healthDate].health && state.daily[healthDate].health[healthPerson]) || {};
  const recalcSleep=()=>{
    const s=getTimeSelect10Value('hSleepStart'), en=getTimeSelect10Value('hSleepEnd');
    const sameDay=(curDayRec().sleepStartDay||'yesterday')==='today';
    save('sleepStart', s); save('sleepEnd', en);
    const hrs=calcHourDiff(s, en, sameDay);
    save('sleep', hrs==null?'':hrs);
    document.getElementById('sleepCalcResult').textContent = hrs!=null ? `취침시간 → 기상시간 : ${hourMinDiffLabel(s, en, sameDay)}` : '취침시간 → 기상시간';
  };
  const recalcFasting=()=>{
    const lm=getTimeSelect10Value('hLastMeal'), fm=getTimeSelect10Value('hFirstMeal');
    const sameDay=(curDayRec().lastMealDay||'yesterday')==='today';
    save('lastMeal', lm); save('firstMeal', fm);
    const hrs=calcHourDiff(lm, fm, sameDay);
    save('fasting', hrs==null?'':hrs);
    document.getElementById('fastingCalcResult').textContent = hrs!=null ? `Last Meal → First Meal : ${hourMinDiffLabel(lm, fm, sameDay)}` : 'Last Meal → First Meal';
  };
  bindTimeSelect10('hSleepStart', recalcSleep);
  bindTimeSelect10('hSleepEnd', recalcSleep);
  bindTimeSelect10('hLastMeal', recalcFasting);
  bindTimeSelect10('hFirstMeal', recalcFasting);
  const sleepStartDayToggleBtn=document.getElementById('hSleepStartDayToggle');
  if(sleepStartDayToggleBtn) sleepStartDayToggleBtn.onclick=(e)=>{
    const cur=curDayRec().sleepStartDay||'yesterday';
    const next=cur==='yesterday'?'today':'yesterday';
    save('sleepStartDay', next);
    e.target.textContent = next==='yesterday'?'취침 어제':'취침 오늘';
    recalcSleep();
  };
  const lastMealDayToggleBtn=document.getElementById('hLastMealDayToggle');
  if(lastMealDayToggleBtn) lastMealDayToggleBtn.onclick=(e)=>{
    const cur=curDayRec().lastMealDay||'yesterday';
    const next=cur==='yesterday'?'today':'yesterday';
    save('lastMealDay', next);
    e.target.textContent = next==='yesterday'?'Last Meal 어제':'Last Meal 오늘';
    recalcFasting();
  };
  const sleepEditBtn=document.getElementById('hSleepEditBtn');
  if(sleepEditBtn) sleepEditBtn.onclick=()=>{ sleepTimeEditing=true; renderHealth(); };
  const fastingEditBtn=document.getElementById('hFastingEditBtn');
  if(fastingEditBtn) fastingEditBtn.onclick=()=>{ fastingTimeEditing=true; renderHealth(); };
  const hSymptomEl=document.getElementById('hSymptom');
  if(hSymptomEl){
    const autoResize=()=>{ hSymptomEl.style.height='auto'; hSymptomEl.style.height=hSymptomEl.scrollHeight+'px'; };
    autoResize();
    hSymptomEl.addEventListener('input', autoResize);
  }
  ['hWeight','hSteps','hSymptom','hNetwork'].forEach(id=>{
    const idEl=document.getElementById(id);
    if(idEl) idEl.addEventListener('input', ()=>{
      document.getElementById('healthSaveStatus').textContent='';
    });
  });
  ['hSleepStart','hSleepEnd','hLastMeal','hFirstMeal'].forEach(id=>{
    bindTimeSelect10(id, ()=>{ document.getElementById('healthSaveStatus').textContent=''; });
  });
  document.getElementById('toggleActivityTrendBtn').onclick=()=>{
    showActivityTrend=!showActivityTrend;
    renderHealth();
  };
  document.getElementById('healthSaveBtn').onclick=()=>{
    if(weightShowingEdit) save('weight', document.getElementById('hWeight').value?Number(document.getElementById('hWeight').value):'');
    if(sleepShowingEdit) recalcSleep();
    if(fastingShowingEdit) recalcFasting();
    if(stepsShowingEdit && !isMobileViewport()) save('steps', document.getElementById('hSteps').value?Number(document.getElementById('hSteps').value):'');
    if(symptomShowingEdit) save('symptom', document.getElementById('hSymptom').value);
    if(networkShowingEdit) save('network', document.getElementById('hNetwork').value);
    resetEditingFlags();
    renderHealth();
    const now=new Date();
    document.getElementById('healthSaveStatus').textContent = `✓ 저장됨 (${now.getHours()}:${pad2(now.getMinutes())})`;
  };
  el.querySelectorAll('[data-meal-add]').forEach(b=>b.onclick=()=>openMealSlotModal(b.dataset.mealAdd));
  el.querySelectorAll('[data-meal-check]').forEach(b=>b.onclick=()=>{
    const entry=findOrCreateMealSlot(b.dataset.mealCheck);
    entry.fasted=!entry.fasted;
    queueSave(); renderHealth();
  });
  el.querySelectorAll('[data-edit-meal-day]').forEach(b=>b.onclick=()=>openMealDayModal(b.dataset.editMealDay));
  el.querySelectorAll('[data-del-meal-day]').forEach(b=>b.onclick=()=>{
    if(!confirm('이 날짜의 식단 기록을 모두 삭제할까요?')) return;
    const date=b.dataset.delMealDay;
    const dayHealth=state.daily[date] && state.daily[date].health && state.daily[date].health[healthPerson];
    if(dayHealth){
      (dayHealth.meals||[]).forEach(m=>removeMealBudgetEntry(m));
      dayHealth.meals=[];
    }
    queueSave(); renderHealth(); renderBudget();
  });
  const addHealthSchedBtn=document.getElementById('addHealthSchedBtn');
  if(addHealthSchedBtn) addHealthSchedBtn.onclick=()=>openHealthSchedModal();
  el.querySelectorAll('[data-edit-hsched]').forEach(b=>b.onclick=()=>{
    const found=findHealthSchedItem(b.dataset.editHsched);
    if(found) openHealthSchedModal(found.item);
  });
  el.querySelectorAll('[data-del-hsched]').forEach(b=>b.onclick=()=>{
    if(!confirm('삭제할까요?')) return;
    const found=findHealthSchedItem(b.dataset.delHsched);
    if(found){ state.healthSchedule[found.key].splice(found.idx,1); markDeleted(b.dataset.delHsched); queueSave(); renderHealth(); }
  });
}
function openHealthSchedModal(existing){
  const it=existing||{id:null,date:todayStr(),name:'',memo:''};
  const others=healthPerson==='daughter' ? FAMILY_MEMBERS.filter(m=>m.key!=='daughter') : FAMILY_MEMBERS.filter(m=>m.key==='daughter');
  openModal(`
    <h3>${existing?'검진 일정 수정':'검진 일정 추가'}</h3>
    <div class="field"><label>검진명 (예: 건강검진, 치과 정기검진)</label><input id="mName" value="${escapeHtml(it.name)}"></div>
    <div class="field"><label>날짜</label><input type="text" readonly class="date-input" placeholder="YYYY-MM-DD" id="mDate" value="${it.date}"></div>
    <div class="field"><label>메모</label><input id="mMemo" value="${escapeHtml(it.memo)}"></div>
    ${!existing?`
    <div class="field">
      <label>함께 기록할 구성원 (같이 받는 검진인 경우)</label>
      <div class="row">
        ${others.map(m=>`<label class="pill" style="cursor:pointer;"><input type="checkbox" class="mAlsoMember" value="${m.key}" style="margin-right:4px;">${m.label}</label>`).join('')}
      </div>
    </div>`:''}
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  attachDatePicker('mDate');
  document.getElementById('mSave').onclick=()=>{
    const name=document.getElementById('mName').value.trim();
    const date=document.getElementById('mDate').value;
    if(!name||!date){ showToast('검진명과 날짜를 입력해주세요'); return; }
    const memo=document.getElementById('mMemo').value;
    const rec={id:it.id||uid(),name,date,memo};
    if(!state.healthSchedule) state.healthSchedule={dad:[],mom:[],daughter:[]};
    if(it.id){
      const found=findHealthSchedItem(it.id);
      if(found) state.healthSchedule[found.key][found.idx]=rec;
    } else {
      const writeKey = healthPerson==='daughter' ? 'daughter' : (coupleHealthSchedKeys(), 'couple');
      if(!state.healthSchedule[writeKey]) state.healthSchedule[writeKey]=[];
      state.healthSchedule[writeKey].push(rec);
      const also=Array.from(document.querySelectorAll('.mAlsoMember:checked')).map(cb=>cb.value);
      also.forEach(k=>{
        if(!state.healthSchedule[k]) state.healthSchedule[k]=[];
        state.healthSchedule[k].push({id:uid(),name,date,memo});
      });
    }
    queueSave(); closeModal(); renderHealth();
  };
}
function renderWeightChart(keys, goalProjections){
  const pastDays=100, futureDays=10;
  const totalDays=pastDays+futureDays;
  const todayIdx=pastDays-1;
  const midIdx=todayIdx+Math.round(futureDays/2);
  const today=parseDate(todayStr());
  const dateList=Array.from({length:pastDays},(_,i)=>fmtDate(addDays(today, i-todayIdx)));
  const series=keys.map(key=>({
    key, label:memberLabel(key), color:ROLE_BADGE_COLOR[key]||'#8b7cf6',
    pts:dateList.map(d=>{
      const w=state.daily[d] && state.daily[d].health && state.daily[d].health[key] && state.daily[d].health[key].weight;
      return w?Number(w):null;
    })
  }));
  const goals=(goalProjections||[]).map(gp=>{
    if(!gp || !gp.weeklyLoss) return null;
    const anchorEntry=latestWeightEntryFor(gp.key);
    if(!anchorEntry) return null;
    let anchorIdx=dateList.indexOf(anchorEntry.date);
    if(anchorIdx===-1) anchorIdx=todayIdx;
    const color=ROLE_BADGE_COLOR[gp.key]||'#8b7cf6';
    const midDate = gp.target ? projectedAchievementDate(anchorEntry.weight, gp.target, gp.weeklyLoss) : null;
    const pts=new Array(totalDays).fill(null);
    pts[anchorIdx]=anchorEntry.weight;
    if(gp.target) pts[midIdx]=Number(gp.target);
    return {key:gp.key, color, pts, firstTarget:gp.target?Number(gp.target):null, midDate};
  }).filter(Boolean);
  const allVals=series.flatMap(s=>s.pts.filter(v=>v!=null)).concat(goals.flatMap(g=>g.pts.filter(v=>v!=null)));
  if(!allVals.length) return `<div class="empty">체중 기록이 아직 없어요</div>`;
  const keyBand={};
  keys.forEach(key=>{
    const s=series.find(x=>x.key===key);
    const g=goals.find(x=>x.key===key);
    const vals=(s?s.pts.filter(v=>v!=null):[]).concat(g?g.pts.filter(v=>v!=null):[]);
    if(!vals.length) return;
    const localMax=Math.max(...vals), localMin=Math.min(...vals);
    const bandMax=localMax+1;
    const bandMin=(g && g.firstTarget!=null) ? Math.min(g.firstTarget-1, localMin-0.5) : localMin-1;
    keyBand[key]={min:bandMin, max:bandMax};
  });
  let useBrokenAxis=false;
  if(keys.length>1 && Object.keys(keyBand).length===keys.length){
    const sortedBands=keys.map(k=>keyBand[k]).sort((a,b)=>a.min-b.min);
    useBrokenAxis=true;
    for(let i=1;i<sortedBands.length;i++){
      if(sortedBands[i].min<sortedBands[i-1].max){ useBrokenAxis=false; break; }
    }
  }
  let min,max;
  if(!useBrokenAxis){
    min=Math.min(...allVals); max=Math.max(...allVals);
    if(min===max){ min-=1; max+=1; }
    const pad=(max-min)*0.15; min-=pad; max+=pad;
  }
  const W=600,H=180,ML=36,MR=8,MT=28,MB=26;
  const plotW=W-ML-MR, plotH=H-MT-MB;
  const x=i=>ML+(i/(totalDays-1))*plotW;
  let y, gridLines;
  if(useBrokenAxis){
    const gapH=20;
    const n=keys.length;
    const slotH=(plotH-gapH*(n-1))/n;
    const orderedKeys=[...keys].sort((a,b)=>keyBand[b].max-keyBand[a].max);
    const slotTop={};
    orderedKeys.forEach((k,i)=>{ slotTop[k]=MT+i*(slotH+gapH); });
    y=(v,key)=>{
      const band=keyBand[key];
      return slotTop[key]+slotH-((v-band.min)/(band.max-band.min))*slotH;
    };
    gridLines=orderedKeys.map(k=>{
      const band=keyBand[k];
      return [0,0.5,1].map(t=>{
        const val=band.min+(band.max-band.min)*t;
        const yy=slotTop[k]+slotH-(t*slotH);
        return `<line x1="${ML}" y1="${yy}" x2="${W-MR}" y2="${yy}" stroke="var(--border)" stroke-width="1"/><text x="${ML-5}" y="${yy+3}" font-size="9" fill="var(--muted)" text-anchor="end">${val.toFixed(1)}</text>`;
      }).join('');
    }).join('');
  } else {
    y=v=>MT+plotH-((v-min)/(max-min))*plotH;
    gridLines=[0,0.25,0.5,0.75,1].map(t=>{
      const val=min+(max-min)*t;
      const yy=MT+plotH-(t*plotH);
      return `<line x1="${ML}" y1="${yy}" x2="${W-MR}" y2="${yy}" stroke="var(--border)" stroke-width="1"/><text x="${ML-5}" y="${yy+3}" font-size="9" fill="var(--muted)" text-anchor="end">${val.toFixed(1)}</text>`;
    }).join('');
  }
  const todayX=x(todayIdx);
  const todayLine=`<line x1="${todayX}" y1="${MT}" x2="${todayX}" y2="${MT+plotH}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="3 2"/>`;
  const seriesSvg=series.map(s=>{
    let pathD='', dots='', maxIdx=-1, maxVal=-Infinity, minIdx=-1, minVal=Infinity;
    s.pts.forEach((v,i)=>{
      if(v==null) return;
      const px=x(i), py=useBrokenAxis?y(v,s.key):y(v);
      pathD += (pathD?'L':'M')+px+' '+py+' ';
      dots+=`<circle class="wt-point" data-tip="${escapeHtml(s.label)} ${v}kg (${fmtSlashMD(dateList[i].slice(5))})" cx="${px}" cy="${py}" r="2.7" fill="${s.color}" style="cursor:pointer;"/>`;
      if(v>maxVal){ maxVal=v; maxIdx=i; }
      if(v<minVal){ minVal=v; minIdx=i; }
    });
    const maxLabel = maxIdx>=0 ? `<text x="${x(maxIdx)}" y="${(useBrokenAxis?y(maxVal,s.key):y(maxVal))-20}" font-size="8" fill="${s.color}" text-anchor="middle"><tspan x="${x(maxIdx)}" dy="0">${fmtSlashMD(dateList[maxIdx].slice(5))}</tspan><tspan x="${x(maxIdx)}" dy="11">${maxVal}kg</tspan></text>` : '';
    const minLabel = minIdx>=0 ? `<text x="${x(minIdx)}" y="${(useBrokenAxis?y(minVal,s.key):y(minVal))+18}" font-size="8" fill="${s.color}" text-anchor="middle"><tspan x="${x(minIdx)}" dy="0">${fmtSlashMD(dateList[minIdx].slice(5))}</tspan><tspan x="${x(minIdx)}" dy="11">${minVal}kg</tspan></text>` : '';
    return pathD ? `<path d="${pathD.trim()}" fill="none" stroke="${s.color}" stroke-width="2"/>${dots}${maxLabel}${minLabel}` : '';
  }).join('');
  const goalSvg=goals.map(g=>{
    let pathD='';
    g.pts.forEach((v,i)=>{
      if(v==null) return;
      const py=useBrokenAxis?y(v,g.key):y(v);
      pathD += (pathD?'L':'M')+x(i)+' '+py+' ';
    });
    if(!pathD) return '';
    let svg=`<path d="${pathD.trim()}" fill="none" stroke="${g.color}" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.7"/>`;
    const pointLabelAbove=(idx,val,dateStr,prefix)=>{
      if(val==null) return '';
      const ex=x(idx), ey=useBrokenAxis?y(val,g.key):y(val);
      const dLabel=dateStr?fmtSlashMD(dateStr.slice(5)):'';
      return `<circle cx="${ex}" cy="${ey}" r="4" fill="var(--panel)" stroke="${g.color}" stroke-width="2"/><text x="${ex}" y="${ey-18}" font-size="8" fill="${g.color}" text-anchor="middle"><tspan x="${ex}" dy="0">${prefix} ${escapeHtml(dLabel)}</tspan><tspan x="${ex}" dy="11">${val.toFixed(1)}kg</tspan></text>`;
    };
    svg += pointLabelAbove(midIdx, g.pts[midIdx], g.midDate, '1차');
    return svg;
  }).join('');
  const xLabels=dateList.map((d,i)=>{
    if(i%7!==0 && i!==todayIdx) return '';
    return `<text x="${x(i)}" y="${H-4}" font-size="9" fill="var(--muted)" text-anchor="middle">${fmtSlashMD(d.slice(5))}</text>`;
  }).join('');
  return `
    <div style="overflow-x:auto;">
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;min-width:320px;">
        ${gridLines}${todayLine}${goalSvg}${seriesSvg}${xLabels}
      </svg>
    </div>
    <div class="row" style="gap:14px;margin-top:6px;align-items:center;">
      ${series.map(s=>`<span class="meta" style="display:flex;align-items:center;gap:4px;"><span style="width:9px;height:9px;border-radius:50%;background:${s.color};display:inline-block;"></span>${s.label}</span>`).join('')}
      ${goals.map(g=>`<span class="meta" style="display:flex;align-items:center;gap:4px;"><span style="width:14px;height:0;border-top:2px dashed ${g.color};display:inline-block;"></span>${memberLabel(g.key)} 목표선</span>`).join('')}
    </div>
  `;
}
function renderMiniTrendChart(label, values, dateList, color, suffix){
  const pts=values.map((v,i)=>({i,v})).filter(p=>p.v!=null);
  if(!pts.length) return `<div class="meta" style="padding:3px 0;">${label}: 기록 없음</div>`;
  const vals=pts.map(p=>p.v);
  const avg=vals.reduce((a,b)=>a+b,0)/vals.length;
  let min=Math.min(...vals), max=Math.max(...vals);
  if(min===max){ min-=1; max+=1; }
  const pad=(max-min)*0.15; min-=pad; max+=pad;
  const n=values.length;
  const W=560,H=54,ML=2,MR=2,MT=6,MB=6;
  const x=i=>ML+(i/(n-1))*(W-ML-MR);
  const y=v=>MT+(H-MT-MB)-((v-min)/(max-min))*(H-MT-MB);
  let pathD='', dots='';
  pts.forEach(p=>{
    const px=x(p.i), py=y(p.v);
    pathD += (pathD?'L':'M')+px+' '+py+' ';
    dots+=`<circle cx="${px}" cy="${py}" r="2.5" fill="${color}"/>`;
  });
  const avgY=y(avg).toFixed(1);
  const avgLine=`<line x1="${ML}" y1="${avgY}" x2="${W-MR}" y2="${avgY}" stroke="${color}" stroke-width="1" stroke-dasharray="4 3" opacity="0.55"/>`;
  const last=pts[pts.length-1];
  const avgLabel=Math.round(avg*10)/10;
  return `
    <div style="margin-top:8px;">
      <div class="meta">${label} · ${dateList[last.i].slice(5)} 기준 ${last.v}${suffix} · 평균 ${avgLabel}${suffix}</div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;display:block;">
        ${avgLine}<path d="${pathD.trim()}" fill="none" stroke="${color}" stroke-width="2"/>${dots}
      </svg>
    </div>
  `;
}
function pearsonCorrelation(xs, ys){
  const n=xs.length;
  if(n<3) return null;
  const mx=xs.reduce((a,b)=>a+b,0)/n, my=ys.reduce((a,b)=>a+b,0)/n;
  let num=0, dx2=0, dy2=0;
  for(let i=0;i<n;i++){
    const dx=xs[i]-mx, dy=ys[i]-my;
    num+=dx*dy; dx2+=dx*dx; dy2+=dy*dy;
  }
  const denom=Math.sqrt(dx2*dy2);
  return denom ? num/denom : null;
}
function normalizeSeries(vals){
  const present=vals.filter(v=>v!=null);
  if(!present.length) return vals.map(()=>null);
  let min=Math.min(...present), max=Math.max(...present);
  if(min===max){ min-=1; max+=1; }
  return vals.map(v=> v==null?null:(v-min)/(max-min));
}
function mealWeightSyncWidget(key){
  const days=21;
  const today=parseDate(todayStr());
  const dateList=Array.from({length:days},(_,i)=>fmtDate(addDays(today,-(days-1-i))));
  const scoreMA=dateList.map((d,i)=>{
    const winDates=dateList.slice(Math.max(0,i-6), i+1);
    const scores=winDates.map(wd=>{
      const rec=state.daily[wd] && state.daily[wd].health && state.daily[wd].health[key];
      const meals=rec && rec.meals;
      if(!meals) return null;
      const {score,any}=mealScoreForEntries(meals);
      return any?score:null;
    }).filter(v=>v!=null);
    return scores.length ? scores.reduce((a,b)=>a+b,0)/scores.length : null;
  });
  const weightVals=dateList.map(d=>{
    const rec=state.daily[d] && state.daily[d].health && state.daily[d].health[key];
    const w=rec && rec.weight;
    return (w===undefined || w===null || w==='') ? null : Number(w);
  });
  const pairedIdx=dateList.map((_,i)=>i).filter(i=>scoreMA[i]!=null && weightVals[i]!=null);
  const header=`<h3 style="margin:0 0 6px;">🧪 식단·체중 연동 <span style="font-size:11px;font-weight:400;color:var(--muted);">(Beta, 나만 보여요)</span></h3>`;
  if(pairedIdx.length<5){
    return `<div class="card" style="margin-top:8px;">
      ${header}
      <div class="meta">식단 점수와 체중이 겹치는 날이 5일 이상 쌓이면 패턴을 분석해서 보여드릴게요.</div>
    </div>`;
  }
  const r=pearsonCorrelation(pairedIdx.map(i=>scoreMA[i]), pairedIdx.map(i=>weightVals[i]));
  let insight;
  if(r==null) insight='아직 패턴을 판단하기엔 데이터가 부족해요.';
  else if(r<=-0.3) insight=`식단 점수가 높을수록 체중이 줄어드는 경향이 보여요 (r=${r.toFixed(2)}). 지금 방식 유지해봐요!`;
  else if(r>=0.3) insight=`식단 점수가 높은데도 체중이 함께 움직이고 있어요 (r=${r.toFixed(2)}). 반주·활동량 등 다른 요인도 점검해보면 좋겠어요.`;
  else insight=`아직 뚜렷한 상관관계는 안 보여요 (r=${r.toFixed(2)}). 기록을 좀 더 쌓아봐요.`;
  const scoreNorm=normalizeSeries(scoreMA);
  const weightNorm=normalizeSeries(weightVals);
  const n=days;
  const W=560,H=70,ML=2,MR=2,MT=8,MB=8;
  const x=i=>ML+(i/(n-1))*(W-ML-MR);
  const y=v=>MT+(H-MT-MB)-v*(H-MT-MB);
  const buildPath=(norm)=>{
    let d='';
    norm.forEach((v,i)=>{ if(v==null) return; const px=x(i), py=y(v); d+=(d?'L':'M')+px+' '+py+' '; });
    return d.trim();
  };
  const scorePath=buildPath(scoreNorm);
  const weightPath=buildPath(weightNorm);
  const lastScoreIdx=[...scoreMA].map((v,i)=>({v,i})).reverse().find(p=>p.v!=null);
  const lastWeightIdx=[...weightVals].map((v,i)=>({v,i})).reverse().find(p=>p.v!=null);
  return `<div class="card" style="margin-top:8px;">
    ${header}
    <div class="meta">최근 7일 식단 평균 <b style="color:var(--accent);">${lastScoreIdx?Math.round(lastScoreIdx.v):'-'}점</b> · 최근 체중 <b style="color:var(--accent2);">${lastWeightIdx?lastWeightIdx.v:'-'}kg</b></div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;display:block;margin-top:4px;">
      <path d="${scorePath}" fill="none" stroke="var(--accent)" stroke-width="2"/>
      <path d="${weightPath}" fill="none" stroke="var(--accent2)" stroke-width="2" stroke-dasharray="4 3"/>
    </svg>
    <div class="row" style="gap:12px;margin-top:2px;">
      <span class="meta" style="display:flex;align-items:center;gap:4px;"><span style="width:12px;height:2px;background:var(--accent);display:inline-block;"></span>식단 점수(7일 평균)</span>
      <span class="meta" style="display:flex;align-items:center;gap:4px;"><span style="width:12px;height:0;border-top:2px dashed var(--accent2);display:inline-block;"></span>체중</span>
    </div>
    <div style="margin-top:6px;font-size:13px;font-weight:600;">${escapeHtml(insight)}</div>
  </div>`;
}
function renderActivityTrendPanel(key){
  const days=14;
  const today=parseDate(todayStr());
  const dateList=Array.from({length:days},(_,i)=>fmtDate(addDays(today,-(days-1-i))));
  const getVal=(d,field)=>{
    const rec=state.daily[d] && state.daily[d].health && state.daily[d].health[key];
    const v=rec ? rec[field] : '';
    return (v===''||v==null) ? null : Number(v);
  };
  const sleepVals=dateList.map(d=>getVal(d,'sleep'));
  const fastingVals=dateList.map(d=>getVal(d,'fasting'));
  const stepVals=dateList.map(d=>getVal(d,'steps'));
  const scoreVals=dateList.map(d=>{
    const rec=state.daily[d] && state.daily[d].health && state.daily[d].health[key];
    const meals=rec && rec.meals;
    if(!meals) return null;
    const {score,any}=mealScoreForEntries(meals);
    return any?score:null;
  });
  return `
    <div class="card" style="margin-top:8px;">
      ${renderMiniTrendChart('수면 시간', sleepVals, dateList, '#8b7cf6', '시간')}
      ${renderMiniTrendChart('공복시간', fastingVals, dateList, '#4dd0c4', '시간')}
      ${renderMiniTrendChart('걸음 수', stepVals, dateList, '#ff7a94', '보')}
      ${renderMiniTrendChart('식단 점수', scoreVals, dateList, '#f5a623', '점')}
    </div>
  `;
}

/* ---------- BUDGET ---------- */
let budgetMonth = todayStr().slice(0,7);
const BUDGET_CATS=['식비','밥값','간식비','생활용품','의료/건강','쇼핑','문화/여가','교통','기타'];
const DAUGHTER_EXPENSE_CATS=['밥값','Tea 등 음료','문화생활비','체육활동비','기타'];
const INCOME_CATS=['용돈','상여금','환급','기타'];
const DAUGHTER_INCOME_CATS=['주급(토스)','주급(로이드)','학습·운동 인센티브','체중감량 인센티브','기타'];
function myBudgetCategories(){
  const key=currentAuthorKey();
  if(!state.budgetCategories) state.budgetCategories={};
  if(!state.budgetCategories[key]) state.budgetCategories[key]=[...(key==='daughter'?DAUGHTER_EXPENSE_CATS:BUDGET_CATS)];
  return state.budgetCategories[key];
}
function myIncomeCategories(){
  const key=currentAuthorKey();
  if(!state.incomeCategories) state.incomeCategories={};
  if(!state.incomeCategories[key]) state.incomeCategories[key]=[...(key==='daughter'?DAUGHTER_INCOME_CATS:INCOME_CATS)];
  return state.incomeCategories[key];
}
function fmtCurrency(v,cur){ return cur==='GBP' ? '£'+Number(v).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2}) : Number(v).toLocaleString()+'원'; }
function fmtCurrencyColored(v,cur){
  const text=fmtCurrency(v,cur);
  return Number(v)<0 ? `<span style="color:var(--bad);">${text}</span>` : text;
}
function ensureBudgetOwnershipMigrated(){
  const before=JSON.stringify(state.budget)+'|'+!!state.weeklyPaymentResetV2;
  migrateBudgetOwnership(state);
  resetWeeklyPaymentDataOnce(state);
  const after=JSON.stringify(state.budget)+'|'+!!state.weeklyPaymentResetV2;
  if(after!==before) queueSave();
}
function budgetCarryoverFor(key){
  if(!state.budgetCarryover) state.budgetCarryover={};
  if(!state.budgetCarryover[key]) state.budgetCarryover[key]={KRW:0,GBP:0};
  return state.budgetCarryover[key];
}
function budgetNetForMonth(myBudget, ym){
  const monthItems=myBudget.filter(b=>b.date.startsWith(ym));
  const expenseByCur={KRW:0,GBP:0}, incomeByCur={KRW:0,GBP:0};
  monthItems.filter(b=>b.type!=='income' && b.category!=='환전').forEach(b=>{
    const cur=b.currency||'KRW'; expenseByCur[cur]=(expenseByCur[cur]||0)+Number(b.amount||0);
  });
  monthItems.filter(b=>b.type==='income' && b.category!=='환전').forEach(b=>{
    const cur=b.currency||'KRW'; incomeByCur[cur]=(incomeByCur[cur]||0)+Number(b.amount||0);
  });
  const exchangeItems=monthItems.filter(b=>b.category==='환전');
  const exchangedKRW=exchangeItems.filter(b=>(b.currency||'KRW')==='KRW').reduce((s,b)=>s+Number(b.amount||0),0);
  const exchangedGBP=exchangeItems.filter(b=>b.currency==='GBP').reduce((s,b)=>s+Number(b.amount||0),0);
  return {
    KRW: incomeByCur.KRW - expenseByCur.KRW - exchangedKRW,
    GBP: incomeByCur.GBP - expenseByCur.GBP + exchangedGBP
  };
}
function budgetCarryoverForMonth(myBudget, key, ym){
  // "전월 이월금액" used to be one flat, manually-edited number shown
  // identically on every month - so a month's actual leftover balance
  // never carried forward to the next one. Now it's the flat pre-app
  // starting balance (still set via openCarryoverModal) PLUS the running
  // net of every earlier month this person has entries for, so each
  // month picks up where the previous one actually ended.
  const base=budgetCarryoverFor(key);
  const priorMonths=new Set(myBudget.map(b=>b.date.slice(0,7)).filter(m=>m<ym));
  let KRW=base.KRW, GBP=base.GBP;
  priorMonths.forEach(m=>{
    const net=budgetNetForMonth(myBudget, m);
    KRW+=net.KRW; GBP+=net.GBP;
  });
  return {KRW, GBP};
}
function openCarryoverModal(){
  const key=currentAuthorKey();
  const c=budgetCarryoverFor(key);
  openModal(`
    <h3>전월 이월 금액 설정</h3>
    <div class="meta" style="margin-bottom:10px;">앱으로 기록하기 전까지의 잔액을 시작 금액으로 입력해두면 총잔액에 반영돼요.</div>
    <div class="grid2">
      <div class="field"><label>이월 금액 (원)</label><input type="number" id="mCarryKRW" value="${c.KRW}"></div>
      <div class="field"><label>이월 금액 (£)</label><input type="number" id="mCarryGBP" value="${c.GBP}"></div>
    </div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('mSave').onclick=()=>{
    c.KRW=Number(document.getElementById('mCarryKRW').value||0);
    c.GBP=Number(document.getElementById('mCarryGBP').value||0);
    queueSave(); closeModal(); renderBudget();
  };
}
function openCurrencyExchangeModal(exchangeId){
  const exKrw = exchangeId ? state.budget.find(b=>b.exchangeId===exchangeId && b.currency==='KRW') : null;
  const exGbp = exchangeId ? state.budget.find(b=>b.exchangeId===exchangeId && b.currency==='GBP') : null;
  openModal(`
    <h3>💱 환전${exchangeId?' 수정':''}</h3>
    <div class="meta" style="margin-bottom:10px;">원화를 파운드로 환전한 내역을 기록해요. 원화 지출과 파운드 수입이 함께 추가되고, 각각의 통화 잔액에 바로 반영돼요.</div>
    <div class="field"><label>날짜</label><input type="text" readonly class="date-input" id="mDate" value="${exKrw?exKrw.date:todayStr()}"></div>
    <div class="grid2">
      <div class="field"><label>보낸 금액 (원)</label><input type="number" id="mKrw" placeholder="예: 100000" value="${exKrw?exKrw.amount:''}"></div>
      <div class="field"><label>받은 금액 (£)</label><input type="number" id="mGbp" placeholder="예: 58" value="${exGbp?exGbp.amount:''}"></div>
    </div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">${exchangeId?'수정 저장':'환전 기록'}</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  attachDatePicker('mDate');
  document.getElementById('mSave').onclick=()=>{
    const date=document.getElementById('mDate').value;
    const krw=Number(document.getElementById('mKrw').value||0);
    const gbp=Number(document.getElementById('mGbp').value||0);
    if(!date||!krw||!gbp){ showToast('날짜, 원화 금액, 파운드 금액을 모두 입력해주세요'); return; }
    const myKey=currentAuthorKey();
    const rate=Math.round((krw/gbp)*100)/100;
    if(exKrw && exGbp){
      exKrw.date=date; exKrw.amount=krw; exKrw.memo=`£${gbp} 환전 (환율 ${rate.toLocaleString()})`;
      exGbp.date=date; exGbp.amount=gbp; exGbp.memo=`₩${krw.toLocaleString()} 환전`;
    } else {
      const exId=uid();
      state.budget.push({id:uid(), exchangeId:exId, date, category:'환전', amount:krw, currency:'KRW', memo:`£${gbp} 환전 (환율 ${rate.toLocaleString()})`, type:'expense', owner:myKey});
      state.budget.push({id:uid(), exchangeId:exId, date, category:'환전', amount:gbp, currency:'GBP', memo:`₩${krw.toLocaleString()} 환전`, type:'income', owner:myKey});
    }
    budgetMonth=date.slice(0,7);
    queueSave(); closeModal(); renderBudget(); renderHome();
    showToast(exchangeId?'환전 내역이 수정됐어요':'환전 내역이 기록됐어요');
  };
}
function mondayWeekRange(dateStr){
  const d=parseDate(dateStr);
  const dow=d.getDay();
  const offset = dow===0 ? -6 : 1-dow;
  const start=addDays(d, offset);
  return Array.from({length:7},(_,i)=>fmtDate(addDays(start,i)));
}
function weekActivityMinutes(key, weekDates){
  return weekDates.reduce((acc,d)=>{
    const s=studySummary(studyBlocksFor(key,d));
    return acc+s.study+s.exercise;
  },0);
}
const WEEKLY_ALLOWANCE_KRW=200000, WEEKLY_ALLOWANCE_GBP=50;
const INCENTIVE_RATE_GBP=2.5;
function renderIncomeEstimateCard(label){
  label = label || '예상 수입';
  const thisWeek=mondayWeekRange(todayStr());
  const lastWeek=mondayWeekRange(fmtDate(addDays(parseDate(todayStr()),-7)));
  const lastWeekMin=weekActivityMinutes('daughter', lastWeek);
  const thisWeekMin=weekActivityMinutes('daughter', thisWeek);
  const lastIncentive=Math.round((lastWeekMin/60)*INCENTIVE_RATE_GBP*100)/100;
  const thisIncentive=Math.round((thisWeekMin/60)*INCENTIVE_RATE_GBP*100)/100;
  const latestWeight = latestWeightFor('daughter');
  const milestones=[{w:49,bonus:20},{w:48,bonus:50},{w:45,bonus:100}];
  const myKey='daughter';
  const loggedTexts=state.budget.filter(b=>b.type==='income'&&b.category==='체중감량 인센티브'&&(b.owner===undefined||b.owner===myKey)).map(b=>(b.memo||'')+' '+b.amount);
  const reached=latestWeight==null?[]:milestones.filter(ms=>latestWeight<=ms.w);
  const unpaid=reached.filter(ms=>!loggedTexts.some(t=>t.includes(String(ms.w))));
  const mobile=isMobileViewport();
  const headerBase=`주급 ₩200,000 + 주급 £${WEEKLY_ALLOWANCE_GBP}`;
  const rowBase=`₩200,000 + £${WEEKLY_ALLOWANCE_GBP}`;
  const weekRow=(icon, labelHtml, weekWord, weekRange, min, incentive)=>{
    const headline=`${labelHtml}: (${rowBase})${incentive>0?` + £${incentive}`:''}`;
    const detail=`${weekWord}(${weekRange}) <b style="color:${SB_COLORS.exercise};">운동시간 ${fmtStudyMin(min)}</b>`;
    if(mobile) return `<div style="display:flex;margin-top:4px;"><span style="flex-shrink:0;">${icon} </span><span>${headline}<br>${detail}</span></div>`;
    return `<div style="margin-top:4px;white-space:nowrap;">${icon} ${headline}, ${detail}</div>`;
  };
  const headerLine = mobile
    ? `<div style="font-size:13px;display:flex;"><span style="flex-shrink:0;">💡 ${label} = </span><span>(${headerBase})<br>+ 지난주 운동시간 × £${INCENTIVE_RATE_GBP} + Weight Incentive</span></div>`
    : `<div style="font-size:13px;white-space:nowrap;">💡 ${label} = (${headerBase}) + 지난주 운동시간 × £${INCENTIVE_RATE_GBP} + Weight Incentive</div>`;
  return `
    <div class="card">
      <div style="overflow-x:auto;">
      ${headerLine}
      <div style="margin-top:8px;margin-left:22px;font-size:13px;line-height:1.5;color:var(--muted);">
        ${weekRow('✅', `<b style="color:var(--accent);">이번 주 예상</b>`, '지난주', `${lastWeek[0].slice(5)}~${lastWeek[6].slice(5)}`, lastWeekMin, lastIncentive)}
        ${weekRow('🔮', `<b style="color:var(--accent2);">다음 주 예상</b>`, '이번주', `${thisWeek[0].slice(5)}~${thisWeek[6].slice(5)}`, thisWeekMin, thisIncentive)}
      </div>
      </div>
      ${unpaid.length?`<div class="meta" style="margin-top:10px;color:var(--good);">🎉 체중 감량 목표 달성: ${unpaid.map(ms=>`${ms.w}kg 이하 → £${ms.bonus}`).join(', ')} (아직 수입 내역에 기록 안 됨)</div>`:''}
    </div>
  `;
}
function ensureExchangeIdsMigrated(){
  const unlinked = state.budget.filter(b=>b.category==='환전' && !b.exchangeId);
  if(!unlinked.length) return false;
  const byKey={};
  unlinked.forEach(b=>{
    const key=b.date+'|'+(b.owner||'');
    if(!byKey[key]) byKey[key]=[];
    byKey[key].push(b);
  });
  let changed=false;
  Object.values(byKey).forEach(group=>{
    const krwItems=group.filter(b=>(b.currency||'KRW')==='KRW');
    const gbpItems=group.filter(b=>b.currency==='GBP');
    const n=Math.min(krwItems.length, gbpItems.length);
    for(let i=0;i<n;i++){
      const exId=uid();
      krwItems[i].exchangeId=exId;
      gbpItems[i].exchangeId=exId;
      changed=true;
    }
  });
  return changed;
}
function renderBudget(){
  const el=document.getElementById('tab-budget');
  ensureBudgetOwnershipMigrated();
  if(ensureExchangeIdsMigrated()) queueSave();
  const myKey=currentAuthorKey();
  const myRole=effectiveRole();
  const isDaughter=myRole==='daughter';
  const myBudget=state.budget.filter(b=>b.owner===undefined || b.owner===myKey);
  const monthItems=myBudget.filter(b=>b.date.startsWith(budgetMonth));
  const items=monthItems.filter(b=>b.type!=='income' && b.category!=='환전').sort((a,b)=>b.date.localeCompare(a.date));
  const incomeItems=monthItems.filter(b=>b.type==='income' && b.category!=='환전').sort((a,b)=>b.date.localeCompare(a.date));
  const expenseByCur={KRW:0,GBP:0};
  items.forEach(b=>{ const cur=b.currency||'KRW'; expenseByCur[cur]=(expenseByCur[cur]||0)+Number(b.amount||0); });
  const incomeByCur={KRW:0,GBP:0};
  incomeItems.forEach(b=>{ const cur=b.currency||'KRW'; incomeByCur[cur]=(incomeByCur[cur]||0)+Number(b.amount||0); });
  const byCatByCur={KRW:{},GBP:{}};
  items.forEach(b=>{ const cur=b.currency||'KRW'; byCatByCur[cur][b.category]=(byCatByCur[cur][b.category]||0)+Number(b.amount||0); });
  let sortedExpenseItems=items;
  if(expenseSortKey){
    sortedExpenseItems=[...items].sort((a,b)=>{
      if(expenseSortKey==='date') return a.date.localeCompare(b.date);
      if(expenseSortKey==='category') return (a.category||'').localeCompare(b.category||'');
      if(expenseSortKey==='memo') return (a.memo||'').localeCompare(b.memo||'');
      if(expenseSortKey==='amount') return Number(a.amount||0)-Number(b.amount||0);
      return 0;
    });
  }
  let sortedIncomeItems=incomeItems;
  if(incomeSortKey){
    sortedIncomeItems=[...incomeItems].sort((a,b)=>{
      if(incomeSortKey==='date') return a.date.localeCompare(b.date);
      if(incomeSortKey==='category') return (a.category||'').localeCompare(b.category||'');
      if(incomeSortKey==='memo') return (a.memo||'').localeCompare(b.memo||'');
      if(incomeSortKey==='amount') return Number(a.amount||0)-Number(b.amount||0);
      return 0;
    });
  }
  const [y,m]=budgetMonth.split('-');
  const carryover=budgetCarryoverForMonth(myBudget, myKey, budgetMonth);
  const exchangeItemsThisMonth = monthItems.filter(b=>b.category==='환전');
  const exchangedKRWThisMonth = exchangeItemsThisMonth.filter(b=>(b.currency||'KRW')==='KRW').reduce((s,b)=>s+Number(b.amount||0),0);
  const exchangedGBPThisMonth = exchangeItemsThisMonth.filter(b=>b.currency==='GBP').reduce((s,b)=>s+Number(b.amount||0),0);
  const totalSumKRW = carryover.KRW + incomeByCur.KRW;
  const totalSumGBP = carryover.GBP + incomeByCur.GBP;
  const afterExchangeKRW = totalSumKRW - exchangedKRWThisMonth;
  const afterExchangeGBP = totalSumGBP + exchangedGBPThisMonth;
  const monthBalanceKRW = afterExchangeKRW - expenseByCur.KRW;
  const monthBalanceGBP = afterExchangeGBP - expenseByCur.GBP;
  const exchangeRecordMap={};
  myBudget.filter(b=>b.category==='환전' && b.exchangeId).forEach(b=>{
    if(!exchangeRecordMap[b.exchangeId]) exchangeRecordMap[b.exchangeId]={id:b.exchangeId, date:b.date};
    if(b.currency==='KRW') exchangeRecordMap[b.exchangeId].krw=b.amount;
    if(b.currency==='GBP') exchangeRecordMap[b.exchangeId].gbp=b.amount;
  });
  const exchangeRecords=Object.values(exchangeRecordMap).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  el.innerHTML=`
    <div class="card">
      <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div class="datebar" style="margin-bottom:0;"><button class="iconbtn" id="bPrev">‹</button><div class="d" style="font-size:15px;font-weight:700;">${y}년 ${Number(m)}월</div><button class="iconbtn" id="bNext">›</button></div>
        <div class="row" style="gap:10px;align-items:center;">
          <span style="font-size:16px;font-weight:700;">💳 이번달 잔액 ${fmtCurrencyColored(monthBalanceKRW,'KRW')}${monthBalanceGBP?' / '+fmtCurrencyColored(monthBalanceGBP,'GBP'):''}</span>
          <button class="btn small" id="exchangeCurBtn">💱 환전</button>
        </div>
      </div>
      <div class="stat-grid budget-stat-grid" style="margin-top:16px;">
        <div class="stat" id="carryoverStat" style="text-align:left;cursor:pointer;" title="클릭해서 전월 이월 금액 입력">
          <div class="l">전월 이월금액</div>
          <div class="v">${fmtCurrencyColored(carryover.KRW,'KRW')}${carryover.GBP?' / '+fmtCurrencyColored(carryover.GBP,'GBP'):''}</div>
          <div class="l" style="margin-top:8px;">이번달 총 수입</div>
          <div class="v">${fmtCurrencyColored(incomeByCur.KRW,'KRW')}${incomeByCur.GBP?' / '+fmtCurrencyColored(incomeByCur.GBP,'GBP'):''}</div>
        </div>
        <div class="stat" style="text-align:left;">
          <div class="l">합계 금액</div>
          <div class="v">${fmtCurrencyColored(totalSumKRW,'KRW')}${totalSumGBP?' / '+fmtCurrencyColored(totalSumGBP,'GBP'):''}</div>
          ${exchangeRecords.length?`<div style="margin-top:8px;">${exchangeRecords.map(r=>`
            <div class="row" style="align-items:center;gap:4px;flex-wrap:nowrap;margin-top:4px;">
              <span class="l" style="white-space:nowrap;">${r.date.slice(5)} ${(r.krw||0).toLocaleString()}원 환전 (+£${Number(r.gbp||0).toFixed(2)})</span>
              <button type="button" class="btn small" style="font-size:12px;padding:1px 4px;flex-shrink:0;" data-edit-exchange="${r.id}" title="수정">✏️</button>
              <button type="button" class="btn small danger" style="font-size:12px;padding:1px 4px;flex-shrink:0;" data-del-exchange="${r.id}" title="삭제">✕</button>
            </div>`).join('')}</div>` : ''}
        </div>
        <div class="stat" style="text-align:left;">
          <div class="l">환전후 금액</div>
          <div class="v">${fmtCurrencyColored(afterExchangeKRW,'KRW')}${afterExchangeGBP?' / '+fmtCurrencyColored(afterExchangeGBP,'GBP'):''}</div>
        </div>
        <div class="stat" style="text-align:left;">
          <div class="l">이번달 지출</div>
          <div class="v">${fmtCurrencyColored(expenseByCur.KRW,'KRW')}${expenseByCur.GBP?' / '+fmtCurrencyColored(expenseByCur.GBP,'GBP'):''}</div>
        </div>
      </div>
    </div>
    ${isDaughter?renderIncomeEstimateCard():''}
    ${shoppingListHtml()}
    <div class="card">
      <div class="row" style="justify-content:space-between;"><h3 style="margin:0;">💰 수입 내역</h3>
        <div class="row"><button class="btn small" id="manageIncCatBtn">카테고리 관리</button><button class="btn primary small" id="addIncomeBtn">+ 수입 추가</button></div>
      </div>
      ${sortedIncomeItems.length?`
      <div style="overflow-x:auto;margin-top:20px;">
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr>
              <th data-sort-key-inc="date" style="cursor:pointer;text-align:left;padding:4px 3px 4px 0;white-space:nowrap;width:82px;${incomeSortKey==='date'?'color:var(--accent);':'color:var(--muted);'}">날짜${incomeSortKey==='date'?' ▲':''}</th>
              <th data-sort-key-inc="category" style="cursor:pointer;text-align:left;padding:4px 3px 4px 0;width:156px;${incomeSortKey==='category'?'color:var(--accent);':'color:var(--muted);'}">카테고리${incomeSortKey==='category'?' ▲':''}</th>
              <th data-sort-key-inc="amount" style="cursor:pointer;text-align:right;padding:4px 6px 4px 1px;width:90px;${incomeSortKey==='amount'?'color:var(--accent);':'color:var(--muted);'}">금액${incomeSortKey==='amount'?' ▲':''}</th>
              <th data-sort-key-inc="memo" style="cursor:pointer;text-align:left;padding:4px 4px 4px 24px;${incomeSortKey==='memo'?'color:var(--accent);':'color:var(--muted);'}">비고${incomeSortKey==='memo'?' ▲':''}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${sortedIncomeItems.map(b=>`
              <tr>
                <td style="text-align:left;padding:5px 3px 5px 0;font-size:12px;white-space:nowrap;">${b.date.slice(5)}</td>
                <td style="text-align:left;padding:5px 3px 5px 0;font-size:12px;"><span class="pill">${escapeHtml(b.category)}</span></td>
                <td style="text-align:right;padding:5px 6px 5px 1px;font-size:12px;white-space:nowrap;">${fmtCurrency(b.amount,b.currency||'KRW')}</td>
                <td style="text-align:left;padding:5px 4px 5px 24px;font-size:12px;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(b.memo)}">${escapeHtml(b.memo)}</td>
                <td style="text-align:right;padding:5px 0 5px 18px;white-space:nowrap;"><button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-inc="${b.id}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-inc="${b.id}" title="삭제">✕</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>` : `<div class="empty">이번달 수입 내역이 없어요</div>`}
    </div>
    <div class="card">
      <h3>지출 카테고리별</h3>
      ${['KRW','GBP'].some(cur=>Object.keys(byCatByCur[cur]).length) ? ['KRW','GBP'].map(cur=>{
        const byCat=byCatByCur[cur];
        if(!Object.keys(byCat).length) return '';
        const total=expenseByCur[cur]||0;
        return Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`
          <div class="bar-row"><span style="width:70px;">${escapeHtml(c)}</span><div class="bar-track"><div class="bar-fill" style="width:${total?Math.round(v/total*100):0}%"></div></div><span style="width:80px;text-align:right;">${fmtCurrency(v,cur)}</span></div>
        `).join('');
      }).join('') : `<div class="empty">지출 내역이 없어요</div>`}
    </div>
    ${myRole==='mom'?renderIncomeEstimateCard('예상 지출'):''}
    <div class="card">
      <div class="row" style="justify-content:space-between;"><h3 style="margin:0;">🧾 지출 내역</h3>
        <div class="row"><button class="btn small" id="manageCatBtn">카테고리 관리</button><button class="btn primary small" id="addBudgetBtn">+ 지출 추가</button></div>
      </div>
      ${sortedExpenseItems.length?`
      <div style="overflow-x:auto;margin-top:20px;">
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr>
              <th data-sort-key="date" style="cursor:pointer;text-align:left;padding:4px 3px 4px 0;white-space:nowrap;width:82px;${expenseSortKey==='date'?'color:var(--accent);':'color:var(--muted);'}">날짜${expenseSortKey==='date'?' ▲':''}</th>
              <th data-sort-key="category" style="cursor:pointer;text-align:left;padding:4px 3px 4px 0;width:156px;${expenseSortKey==='category'?'color:var(--accent);':'color:var(--muted);'}">카테고리${expenseSortKey==='category'?' ▲':''}</th>
              <th data-sort-key="amount" style="cursor:pointer;text-align:right;padding:4px 6px 4px 1px;width:90px;${expenseSortKey==='amount'?'color:var(--accent);':'color:var(--muted);'}">금액${expenseSortKey==='amount'?' ▲':''}</th>
              <th data-sort-key="memo" style="cursor:pointer;text-align:left;padding:4px 4px 4px 24px;${expenseSortKey==='memo'?'color:var(--accent);':'color:var(--muted);'}">비고${expenseSortKey==='memo'?' ▲':''}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${sortedExpenseItems.map(b=>`
              <tr>
                <td style="text-align:left;padding:5px 3px 5px 0;font-size:12px;white-space:nowrap;">${b.date.slice(5)}</td>
                <td style="text-align:left;padding:5px 3px 5px 0;font-size:12px;"><span class="pill">${escapeHtml(b.category)}</span></td>
                <td style="text-align:right;padding:5px 6px 5px 1px;font-size:12px;white-space:nowrap;">${fmtCurrency(b.amount,b.currency||'KRW')}</td>
                <td style="text-align:left;padding:5px 4px 5px 24px;font-size:12px;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(b.memo)}">${escapeHtml(b.memo)}</td>
                <td style="text-align:right;padding:5px 0 5px 18px;white-space:nowrap;"><button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit="${b.id}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del="${b.id}" title="삭제">✕</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>` : `<div class="empty">이번달 지출 내역이 없어요</div>`}
    </div>
  `;
  document.getElementById('bPrev').onclick=()=>{ budgetMonth=shiftMonth(budgetMonth,-1); renderBudget(); };
  document.getElementById('bNext').onclick=()=>{ budgetMonth=shiftMonth(budgetMonth,1); renderBudget(); };
  document.getElementById('exchangeCurBtn').onclick=()=>openCurrencyExchangeModal();
  document.getElementById('carryoverStat').onclick=()=>openCarryoverModal();
  el.querySelectorAll('[data-edit-exchange]').forEach(b=>b.onclick=()=>openCurrencyExchangeModal(b.dataset.editExchange));
  el.querySelectorAll('[data-del-exchange]').forEach(b=>b.onclick=()=>{
    if(confirm('삭제할까요?')){
      const exId=b.dataset.delExchange;
      state.budget.filter(x=>x.exchangeId===exId).forEach(x=>markDeleted(x.id));
      state.budget=state.budget.filter(x=>x.exchangeId!==exId);
      queueSave(); renderBudget(); renderHome();
    }
  });
  document.getElementById('addBudgetBtn').onclick=()=>openBudgetModal();
  document.getElementById('manageCatBtn').onclick=()=>openCategoryManageModal();
  document.getElementById('addIncomeBtn').onclick=()=>openIncomeModal();
  document.getElementById('manageIncCatBtn').onclick=()=>openIncomeCategoryManageModal();
  bindShoppingListEvents(el);
  el.querySelectorAll('[data-sort-key]').forEach(th=>th.onclick=()=>{
    const k=th.dataset.sortKey;
    expenseSortKey = (expenseSortKey===k) ? null : k;
    renderBudget();
  });
  el.querySelectorAll('[data-sort-key-inc]').forEach(th=>th.onclick=()=>{
    const k=th.dataset.sortKeyInc;
    incomeSortKey = (incomeSortKey===k) ? null : k;
    renderBudget();
  });
  el.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openBudgetModal(state.budget.find(x=>x.id===b.dataset.edit)));
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
    if(confirm('삭제할까요?')){ state.budget=state.budget.filter(x=>x.id!==b.dataset.del); markDeleted(b.dataset.del); queueSave(); renderBudget(); renderHome(); }
  });
  el.querySelectorAll('[data-edit-inc]').forEach(b=>b.onclick=()=>openIncomeModal(state.budget.find(x=>x.id===b.dataset.editInc)));
  el.querySelectorAll('[data-del-inc]').forEach(b=>b.onclick=()=>{
    if(confirm('삭제할까요?')){ state.budget=state.budget.filter(x=>x.id!==b.dataset.delInc); markDeleted(b.dataset.delInc); queueSave(); renderBudget(); renderHome(); }
  });
}
function openCategoryManageModal(){
  const cats=myBudgetCategories();
  openModal(`
    <h3>내 카테고리 관리</h3>
    <div class="meta" style="margin-bottom:10px;">여기서 관리하는 카테고리는 지금 로그인한 계정에만 적용돼요.</div>
    ${cats.map(c=>{
      const cnt=state.budget.filter(x=>x.category===c && x.type!=='income').length;
      return `<div class="list-item"><div>${escapeHtml(c)}${cnt?` <span class="meta">(${cnt}건 사용중)</span>`:''}</div><div class="row" style="gap:4px;"><button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-cat="${escapeHtml(c)}" title="수정">✏️</button><button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-cat="${escapeHtml(c)}" title="삭제">✕</button></div></div>`;
    }).join('')}
    <div class="row" style="margin-top:12px;">
      <div class="field" style="margin:0;"><input id="newCatInput" placeholder="새 카테고리 이름"></div>
      <button class="btn primary small" id="addCatBtn">추가</button>
    </div>
    <div class="modal-actions"><button class="btn" id="mCancel">닫기</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('addCatBtn').onclick=()=>{
    const v=document.getElementById('newCatInput').value.trim();
    if(!v) return;
    const list=myBudgetCategories();
    if(list.includes(v)){ showToast('이미 있는 카테고리예요'); return; }
    list.push(v);
    queueSave(); openCategoryManageModal();
  };
  document.querySelectorAll('[data-edit-cat]').forEach(b=>b.onclick=()=>openCategoryEditModal(b.dataset.editCat));
  document.querySelectorAll('[data-del-cat]').forEach(b=>b.onclick=()=>{
    const cat=b.dataset.delCat;
    const cnt=state.budget.filter(x=>x.category===cat && x.type!=='income').length;
    const msg = cnt>0 ? `"${cat}" 카테고리를 사용한 지출 내역이 ${cnt}건 있어요. 그래도 내 카테고리 목록에서 삭제할까요? (기존 지출 내역은 그대로 유지돼요)` : `"${cat}" 카테고리를 삭제할까요?`;
    if(!confirm(msg)) return;
    const list=myBudgetCategories();
    const idx=list.indexOf(cat);
    if(idx>=0) list.splice(idx,1);
    queueSave(); openCategoryManageModal();
  });
}
function openCategoryEditModal(oldName){
  openModal(`
    <h3>카테고리 수정</h3>
    <div class="field"><label>이름</label><input id="mCatName" value="${escapeHtml(oldName)}"></div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('mSave').onclick=()=>{
    const name=document.getElementById('mCatName').value.trim();
    if(!name){ showToast('이름을 입력해주세요'); return; }
    const list=myBudgetCategories();
    if(name!==oldName && list.includes(name)){ showToast('이미 있는 카테고리예요'); return; }
    const idx=list.indexOf(oldName);
    if(idx>=0) list[idx]=name;
    if(name!==oldName){ state.budget.forEach(b=>{ if(b.type!=='income' && b.category===oldName) b.category=name; }); }
    queueSave(); closeModal(); openCategoryManageModal();
  };
}
function shiftMonth(ym, delta){
  let [y,m]=ym.split('-').map(Number);
  m+=delta;
  if(m<1){m=12;y--;} if(m>12){m=1;y++;}
  return `${y}-${pad2(m)}`;
}
function openBudgetModal(existing){
  const myCats=myBudgetCategories();
  const b=existing||{id:null,date:budgetMonth+'-'+pad2(new Date().getDate()),category:myCats[0]||'기타',amount:'',currency:'KRW',memo:''};
  const catOptions = myCats.includes(b.category) ? myCats : myCats.concat([b.category]);
  openModal(`
    <h3>${existing?'지출 수정':'지출 추가'}</h3>
    <div class="field"><label>날짜</label><input type="text" readonly class="date-input" placeholder="YYYY-MM-DD" id="mDate" value="${b.date}"></div>
    <div class="field"><label>카테고리</label><select id="mCat">${catOptions.map(c=>`<option ${c===b.category?'selected':''}>${escapeHtml(c)}</option>`).join('')}</select></div>
    <div class="grid2">
      <div class="field"><label>금액</label><input type="number" id="mAmount" value="${b.amount}"></div>
      <div class="field"><label>통화</label><select id="mCurrency"><option value="KRW" ${(b.currency||'KRW')==='KRW'?'selected':''}>원 (KRW)</option><option value="GBP" ${b.currency==='GBP'?'selected':''}>£ (GBP)</option></select></div>
    </div>
    <div class="field"><label>메모</label><input id="mMemo" value="${escapeHtml(b.memo)}"></div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  attachDatePicker('mDate');
  document.getElementById('mSave').onclick=()=>{
    const date=document.getElementById('mDate').value;
    const amount=Number(document.getElementById('mAmount').value||0);
    if(!date||!amount){ showToast('날짜와 금액을 입력해주세요'); return; }
    const rec={...b,id:b.id||uid(),date,category:document.getElementById('mCat').value,amount,currency:document.getElementById('mCurrency').value,memo:document.getElementById('mMemo').value,owner:b.owner||currentAuthorKey()};
    if(b.id){ const idx=state.budget.findIndex(x=>x.id===b.id); state.budget[idx]=rec; }
    else state.budget.push(rec);
    budgetMonth=date.slice(0,7);
    queueSave(); closeModal(); renderBudget(); renderHome();
  };
}
function incomeCategoryDefaults(key, category){
  if(category==='주급(토스)') return {amount:WEEKLY_ALLOWANCE_KRW, currency:'KRW', memo:''};
  if(category==='주급(로이드)') return {amount:WEEKLY_ALLOWANCE_GBP, currency:'GBP', memo:''};
  if(category==='학습·운동 인센티브'){
    const lastWeek=mondayWeekRange(fmtDate(addDays(parseDate(todayStr()),-7)));
    const min=weekActivityMinutes(key, lastWeek);
    const gbp=Math.round((min/60)*INCENTIVE_RATE_GBP*100)/100;
    return {amount:gbp, currency:'GBP', memo:`지난주 ${pad2(Math.floor(min/60))}시 ${pad2(min%60)}분 달성! 💗`};
  }
  if(category==='체중감량 인센티브') return {amount:'', currency:'GBP', memo:'목표 몸무게 달성! 💗'};
  return null;
}
function openIncomeModal(existing){
  const myCats=myIncomeCategories();
  const b=existing||{id:null,date:budgetMonth+'-'+pad2(new Date().getDate()),category:myCats[0]||'기타',amount:'',currency:'KRW',memo:''};
  const catOptions = myCats.includes(b.category) ? myCats : myCats.concat([b.category]);
  if(!existing){
    const d=incomeCategoryDefaults(currentAuthorKey(), b.category);
    if(d){ b.amount=d.amount; b.currency=d.currency; b.memo=d.memo; }
  }
  openModal(`
    <h3>${existing?'수입 수정':'수입 추가'}</h3>
    <div class="field"><label>날짜</label><input type="text" readonly class="date-input" placeholder="YYYY-MM-DD" id="mDate" value="${b.date}"></div>
    <div class="field"><label>카테고리</label><select id="mCat">${catOptions.map(c=>`<option ${c===b.category?'selected':''}>${escapeHtml(c)}</option>`).join('')}</select></div>
    <div class="grid2">
      <div class="field"><label>금액</label><input type="number" id="mAmount" value="${b.amount}"></div>
      <div class="field"><label>통화</label><select id="mCurrency"><option value="KRW" ${(b.currency||'KRW')==='KRW'?'selected':''}>원 (KRW)</option><option value="GBP" ${b.currency==='GBP'?'selected':''}>£ (GBP)</option></select></div>
    </div>
    <div class="field"><label>메모</label><input id="mMemo" value="${escapeHtml(b.memo)}"></div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  attachDatePicker('mDate');
  if(!existing){
    document.getElementById('mCat').addEventListener('change', e=>{
      const d=incomeCategoryDefaults(currentAuthorKey(), e.target.value);
      if(d){
        document.getElementById('mAmount').value=d.amount;
        document.getElementById('mCurrency').value=d.currency;
        document.getElementById('mMemo').value=d.memo;
      }
    });
  }
  document.getElementById('mSave').onclick=()=>{
    const date=document.getElementById('mDate').value;
    const amount=Number(document.getElementById('mAmount').value||0);
    if(!date||!amount){ showToast('날짜와 금액을 입력해주세요'); return; }
    const rec={...b,id:b.id||uid(),date,category:document.getElementById('mCat').value,amount,currency:document.getElementById('mCurrency').value,memo:document.getElementById('mMemo').value,type:'income',owner:b.owner||currentAuthorKey()};
    if(b.id){ const idx=state.budget.findIndex(x=>x.id===b.id); state.budget[idx]=rec; }
    else state.budget.push(rec);
    budgetMonth=date.slice(0,7);
    queueSave(); closeModal(); renderBudget(); renderHome();
  };
}
function openIncomeCategoryManageModal(){
  const cats=myIncomeCategories();
  openModal(`
    <h3>내 수입 카테고리 관리</h3>
    <div class="meta" style="margin-bottom:10px;">여기서 관리하는 카테고리는 지금 로그인한 계정에만 적용돼요.</div>
    ${cats.map(c=>{
      const cnt=state.budget.filter(x=>x.type==='income' && x.category===c).length;
      return `<div class="list-item"><div>${escapeHtml(c)}${cnt?` <span class="meta">(${cnt}건 사용중)</span>`:''}</div><div class="row" style="gap:4px;"><button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-inccat="${escapeHtml(c)}" title="수정">✏️</button><button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-inccat="${escapeHtml(c)}" title="삭제">✕</button></div></div>`;
    }).join('')}
    <div class="row" style="margin-top:12px;">
      <div class="field" style="margin:0;"><input id="newIncCatInput" placeholder="새 카테고리 이름"></div>
      <button class="btn primary small" id="addIncCatBtn">추가</button>
    </div>
    <div class="modal-actions"><button class="btn" id="mCancel">닫기</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('addIncCatBtn').onclick=()=>{
    const v=document.getElementById('newIncCatInput').value.trim();
    if(!v) return;
    const list=myIncomeCategories();
    if(list.includes(v)){ showToast('이미 있는 카테고리예요'); return; }
    list.push(v);
    queueSave(); openIncomeCategoryManageModal();
  };
  document.querySelectorAll('[data-edit-inccat]').forEach(b=>b.onclick=()=>openIncomeCategoryEditModal(b.dataset.editInccat));
  document.querySelectorAll('[data-del-inccat]').forEach(b=>b.onclick=()=>{
    const cat=b.dataset.delInccat;
    const cnt=state.budget.filter(x=>x.type==='income' && x.category===cat).length;
    const msg = cnt>0 ? `"${cat}" 카테고리를 사용한 수입 내역이 ${cnt}건 있어요. 그래도 내 카테고리 목록에서 삭제할까요? (기존 수입 내역은 그대로 유지돼요)` : `"${cat}" 카테고리를 삭제할까요?`;
    if(!confirm(msg)) return;
    const list=myIncomeCategories();
    const idx=list.indexOf(cat);
    if(idx>=0) list.splice(idx,1);
    queueSave(); openIncomeCategoryManageModal();
  });
}
function openIncomeCategoryEditModal(oldName){
  openModal(`
    <h3>카테고리 수정</h3>
    <div class="field"><label>이름</label><input id="mIncCatName" value="${escapeHtml(oldName)}"></div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  document.getElementById('mSave').onclick=()=>{
    const name=document.getElementById('mIncCatName').value.trim();
    if(!name){ showToast('이름을 입력해주세요'); return; }
    const list=myIncomeCategories();
    if(name!==oldName && list.includes(name)){ showToast('이미 있는 카테고리예요'); return; }
    const idx=list.indexOf(oldName);
    if(idx>=0) list[idx]=name;
    if(name!==oldName){ state.budget.forEach(b=>{ if(b.type==='income' && b.category===oldName) b.category=name; }); }
    queueSave(); closeModal(); openIncomeCategoryManageModal();
  };
}

/* ---------- GAMIFICATION ---------- */
function gamificationFlags(key){
  if(!state.gamification) state.gamification={};
  if(!state.gamification[key]) state.gamification[key]={studyHourMilestone:{}, weightGoalCelebrated:{target:false,finalTarget:false}, lastNudgeDate:''};
  // A gamification object that arrived from a merge/cloud load rather than
  // this default may be missing individual fields (e.g. an older shape, or
  // one from before studyHourMilestone existed) - back-fill each one so
  // callers can always index into them without throwing.
  if(!state.gamification[key].weightGoalCelebrated) state.gamification[key].weightGoalCelebrated={target:false,finalTarget:false};
  if(!state.gamification[key].studyHourMilestone) state.gamification[key].studyHourMilestone={};
  if(state.gamification[key].lastNudgeDate===undefined) state.gamification[key].lastNudgeDate='';
  return state.gamification[key];
}
function celebrate(title, message, achievedDate){
  const logKey=effectiveRole()||currentAuthorKey();
  const sub = logKey==='daughter' ? '우리딸💗 정말 잘하고 있어요! 💪' : '정말 잘하고 있어요! 💪';
  if(logKey){
    if(!state.achievementLog) state.achievementLog={};
    if(!state.achievementLog[logKey]) state.achievementLog[logKey]=[];
    state.achievementLog[logKey].push({date:achievedDate||todayStr(), message, sub});
    if(state.achievementLog[logKey].length>20) state.achievementLog[logKey]=state.achievementLog[logKey].slice(-20);
    queueSave();
  }
  openModal(`
    <div style="text-align:center;padding:20px 10px;position:relative;overflow:hidden;">
      <div class="confetti-burst">${Array.from({length:24},(_,i)=>`<span class="confetti-piece" style="--i:${i};--hue:${(i*47)%360};"></span>`).join('')}</div>
      <div style="font-size:40px;">🎉</div>
      <h3 style="margin:10px 0 4px;">${title}</h3>
      <div style="font-size:14px;color:var(--text);">${message}</div>
      <div style="font-size:13px;color:var(--muted);margin-top:6px;">${sub}</div>
      <button class="btn primary" style="margin-top:16px;" id="celebrateCloseBtn">좋아요!</button>
    </div>
  `);
  document.getElementById('celebrateCloseBtn').onclick=closeModal;
}
function encourageNudge(title, message){
  openModal(`
    <div style="text-align:center;padding:20px 10px;">
      <div style="font-size:36px;">💪</div>
      <h3 style="margin:10px 0 4px;">${title}</h3>
      <div style="font-size:14px;color:var(--text);">${message}</div>
      <button class="btn primary" style="margin-top:16px;" id="nudgeCloseBtn">알겠어요!</button>
    </div>
  `);
  document.getElementById('nudgeCloseBtn').onclick=closeModal;
}
function checkStudyHourMilestone(key, dateStr){
  const s=studySummary(studyBlocksFor(key,dateStr));
  const totalMin=s.study+s.exercise+s.housework;
  const hours=Math.floor(totalMin/60);
  if(hours<1) return;
  const flags=gamificationFlags(key);
  const prevCelebrated=flags.studyHourMilestone[dateStr]||0;
  if(hours>prevCelebrated){
    flags.studyHourMilestone[dateStr]=hours;
    queueSave();
    celebrate('기록 달성! 🎉', `학습·운동·집안일 ${hours}시간을 기록했어요!`, dateStr);
  }
}
function checkWeightGoalReached(key, newWeight){
  const goals=weightGoalsFor(key);
  const flags=gamificationFlags(key);
  if(goals.target && Number(newWeight)<=Number(goals.target) && !flags.weightGoalCelebrated.target){
    flags.weightGoalCelebrated.target=true;
    queueSave();
    celebrate('1차 목표 달성! 🎯', `${memberLabel(key)} ${goals.target}kg 목표를 달성했어요!`);
    return true;
  }
  if(goals.finalTarget && Number(newWeight)<=Number(goals.finalTarget) && !flags.weightGoalCelebrated.finalTarget){
    flags.weightGoalCelebrated.finalTarget=true;
    queueSave();
    celebrate('최종 목표 달성! 🏁', `${memberLabel(key)} 최종 목표 ${goals.finalTarget}kg 달성! 정말 대단해요!`);
    return true;
  }
  return false;
}
function weeklyWeightTrend(key){
  const today=todayStr();
  const weekAgo=fmtDate(addDays(parseDate(today),-7));
  const dates=Object.keys(state.daily)
    .filter(d=>d>=weekAgo && d<=today && state.daily[d].health && state.daily[d].health[key] && state.daily[d].health[key].weight)
    .sort();
  if(dates.length<2) return null;
  const startW=Number(state.daily[dates[0]].health[key].weight);
  const endW=Number(state.daily[dates[dates.length-1]].health[key].weight);
  return {changeGrams:(startW-endW)*1000, startW, endW};
}
function checkWeightPaceNudge(key){
  if(!key) return;
  const goals=weightGoalsFor(key);
  if(!goals.weeklyLoss) return;
  if(new Date().getDay()!==0) return;   // 매주 일요일에만
  const flags=gamificationFlags(key);
  const today=todayStr();
  if(flags.lastNudgeDate===today) return;
  const trend=weeklyWeightTrend(key);
  if(!trend) return;
  flags.lastNudgeDate=today;
  queueSave();
  const lostG=Math.round(trend.changeGrams);
  const weightText = `(${trend.startW.toFixed(1)}kg → ${trend.endW.toFixed(1)}kg)`;
  if(lostG>0){
    celebrate('이번 주도 잘했어요! 🎉', `일주일간 ${lostG}g 감량했어요 ${weightText}<br>정말 잘하고 있어요, 이 페이스로 계속 화이팅!`);
  } else if(lostG<0){
    encourageNudge('다시 힘내볼까요? 💪', `일주일간 ${-lostG}g 늘었어요 ${weightText}<br>이번 주는 다시 빼서 더 예뻐져봐요!`);
  } else {
    encourageNudge('이번 주는 유지했어요', `일주일간 몸무게 변화가 없었어요 ${weightText}<br>다음 주엔 감량으로 화이팅!`);
  }
}
function currentStreak(key){
  let streakThroughYesterday=0;
  let d=fmtDate(addDays(parseDate(todayStr()),-1));
  while(true){
    const arr = state.studyBlocks && state.studyBlocks[key] && state.studyBlocks[key][d];
    const hasLog = arr && arr.some(v=>v!=='');
    if(!hasLog) break;
    streakThroughYesterday++;
    d=fmtDate(addDays(parseDate(d),-1));
  }
  const todayArr = state.studyBlocks && state.studyBlocks[key] && state.studyBlocks[key][todayStr()];
  const todayLogged = !!(todayArr && todayArr.some(v=>v!==''));
  return { streak: todayLogged ? streakThroughYesterday+1 : streakThroughYesterday, todayLogged };
}
function achievementLogHtml(){
  const key=effectiveRole()||currentAuthorKey();
  const log=(state.achievementLog && state.achievementLog[key]) || [];
  if(!log.length) return '';
  return `
    <div class="card">
      <h3>🎉 최근 성취</h3>
      ${log.slice(-5).reverse().map(e=>{
        const dateLabel = e.date ? `${Number(e.date.slice(5,7))}.${Number(e.date.slice(8,10))} ` : '';
        return `<div class="list-item"><div class="content-text">${escapeHtml(dateLabel)}${escapeHtml(e.message)} ${escapeHtml(e.sub)}</div></div>`;
      }).join('')}
    </div>
  `;
}

/* ---------- STUDY ---------- */
function studyBlocksFor(authorKey, dateStr){
  if(!state.studyBlocks) state.studyBlocks={};
  if(!state.studyBlocks[authorKey]) state.studyBlocks[authorKey]={};
  if(!state.studyBlocks[authorKey][dateStr]) state.studyBlocks[authorKey][dateStr]=new Array(144).fill('');
  return state.studyBlocks[authorKey][dateStr];
}
function studySummary(arr){
  let study=0, exercise=0, housework=0;
  arr.forEach(v=>{ if(v==='study') study+=10; else if(v==='exercise') exercise+=10; else if(v==='housework') housework+=10; });
  return {study, exercise, housework};
}
function fmtStudyMin(min){ return `${Math.floor(min/60)}시간 ${min%60}분`; }
function weekRangeContaining(dateStr){
  const d=parseDate(dateStr);
  const start=addDays(d,-d.getDay());
  return Array.from({length:7},(_,i)=>fmtDate(addDays(start,i)));
}
function weekAgoLabel(i){
  if(i===0) return 'This Week';
  if(i===1) return 'Last Week';
  return `${i} Weeks Ago`;
}
function weeklyLogRows(key){
  const rows=[];
  let weekStart=weekRangeContaining(todayStr())[0];
  for(let i=0;i<8;i++){
    const weekDates=Array.from({length:7},(_,j)=>fmtDate(addDays(parseDate(weekStart),j)));
    const sum=weekDates.reduce((acc,d)=>{
      const s=studySummary(studyBlocksFor(key,d));
      acc.study+=s.study; acc.exercise+=s.exercise; acc.housework+=s.housework;
      return acc;
    },{study:0,exercise:0,housework:0});
    if(i===0 || sum.study>0 || sum.exercise>0 || sum.housework>0){
      rows.push({start:weekDates[0], end:weekDates[6], study:sum.study, exercise:sum.exercise, housework:sum.housework});
    }
    weekStart=fmtDate(addDays(parseDate(weekStart),-7));
  }
  return rows;
}
function nowInfoForRole(role){
  const tz = role==='daughter' ? 'Europe/London' : 'Asia/Seoul';
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hour12:false}).formatToParts(new Date());
  const y=parts.find(p=>p.type==='year').value, m=parts.find(p=>p.type==='month').value, d=parts.find(p=>p.type==='day').value;
  const hour=Number(parts.find(p=>p.type==='hour').value)%24;
  return { dateStr:`${y}-${m}-${d}`, hour };
}
function renderStudy(){
  const el=document.getElementById('tab-study');
  if(!el) return;
  const key=currentAuthorKey();
  const streakInfo=currentStreak(key);
  const dayCount=multiDayCount();
  const days=Array.from({length:dayCount},(_,i)=>dayCount-1-i).map(n=>fmtDate(addDays(parseDate(studyAnchor), -n)));
  const arrays=days.map(d=>studyBlocksFor(key,d));
  const summaries=arrays.map(studySummary);
  const nowInfo=nowInfoForRole(effectiveRole());
  const showNowMarker=days.includes(nowInfo.dateStr);
  let rows='';
  for(let h=0; h<24; h++){
    const cells=days.map((d,di)=>{
      const gap=di>0?'<td class="dt-gap"></td>':'';
      let segs='';
      for(let s=0;s<6;s++){
        const idx=h*6+s;
        const val=arrays[di][idx];
        segs+=`<div class="sb-seg${val?' sb-'+val:''}" data-day="${di}" data-idx="${idx}"></div>`;
      }
      return gap+`<td class="sb-cell"><div class="sb-row">${segs}</div></td>`;
    }).join('');
    const nowMarker=(showNowMarker && h===nowInfo.hour) ? `<span style="color:#e5383b;">▶</span> ` : '';
    rows+=`<tr><td class="dt-time-col">${nowMarker}${pad2(h)}:00</td>${cells}</tr>`;
  }
  const showNext = studyAnchor!==todayStr();
  const headCells=days.map((d,i)=>{
    const gap = i>0 ? '<th class="dt-gap"></th>' : '';
    const isFirst = i===0;
    const isLast = i===days.length-1;
    const dateText = headerDateHtml(d);
    const prevBtn = isFirst ? `<button class="iconbtn" id="studyPrevBtn" style="font-size:13px;width:20px;height:20px;flex-shrink:0;">◀</button>` : '';
    const nextBtn = (isLast && showNext) ? `<button class="iconbtn" id="studyNextBtn" style="font-size:13px;width:20px;height:20px;flex-shrink:0;">▶</button>` : '';
    const justify = isFirst ? 'flex-start' : isLast ? 'flex-end' : 'center';
    return gap+`<th><div class="row" style="justify-content:${justify};flex-wrap:nowrap;gap:4px;">${prevBtn}${dateText}${nextBtn}</div></th>`;
  }).join('');
  const summaryCells=days.map((d,di)=>{
    const gap=di>0?'<td class="dt-gap"></td>':'';
    return gap+`<td class="sb-summary-cell"><span style="color:var(--warn);font-weight:700;">🟡 공부 ${fmtStudyMin(summaries[di].study)}</span><br><span style="color:var(--good);font-weight:700;">🟢 운동 ${fmtStudyMin(summaries[di].exercise)}</span><br><span style="color:var(--accent2);font-weight:700;">🧹 집안일 ${fmtStudyMin(summaries[di].housework)}</span></td>`;
  }).join('');
  const gapCells=days.map((d,di)=>{
    const gap=di>0?'<td class="dt-gap"></td>':'';
    return gap+`<td></td>`;
  }).join('');
  const logRows=weeklyLogRows(key);
  el.innerHTML=`
    <div class="card">
      ${streakInfo.streak>0?`<div class="row" style="margin-bottom:8px;"><span class="pill" style="background:var(--panel2);">🔥 ${streakInfo.streak}일 연속 기록${!streakInfo.todayLogged?' (오늘 기록하면 갱신!)':''}</span></div>`:''}
      <div class="row" style="gap:10px;margin-bottom:10px;flex-wrap:wrap;justify-content:flex-end;align-items:center;">
        <span class="meta">${studyPaintMode?'칸을 눌러 색칠하세요':'색을 먼저 선택하세요'}</span>
        <button type="button" class="pill sb-paint-btn" data-paint="study" style="background:${SB_COLORS.study};color:#3a2e00;border:${studyPaintMode==='study'?'3px solid var(--text)':'none'};cursor:pointer;">🟡 공부</button>
        <button type="button" class="pill sb-paint-btn" data-paint="exercise" style="background:${SB_COLORS.exercise};color:#08321a;border:${studyPaintMode==='exercise'?'3px solid var(--text)':'none'};cursor:pointer;">🟢 운동</button>
        <button type="button" class="pill sb-paint-btn" data-paint="housework" style="background:${SB_COLORS.housework};color:#0a2a4d;border:${studyPaintMode==='housework'?'3px solid var(--text)':'none'};cursor:pointer;">🧹 집안일</button>
        <button type="button" class="pill sb-paint-btn" data-paint="erase" style="background:var(--panel2);border:${studyPaintMode==='erase'?'3px solid var(--text)':'2px solid rgba(128,128,128,0.4)'};cursor:pointer;">✕ 비우기</button>
      </div>
      <div style="overflow-x:auto;">
        <table class="dt-table sb-table">
          <thead><tr><th class="dt-time-col"></th>${headCells}</tr></thead>
          <tbody>
            <tr class="sb-summary-row"><td class="dt-time-col"></td>${summaryCells}</tr>
            <tr class="sb-gap-row"><td class="dt-time-col"></td>${gapCells}</tr>
            ${rows}
          </tbody>
        </table>
      </div>
    </div>
    <div class="card">
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <tbody>
            ${logRows.map((w,i)=>{
              const range=`(${w.start.slice(5)} ~ ${w.end.slice(5)})`;
              const total=fmtStudyMin(w.study+w.exercise+w.housework);
              const studyT=fmtStudyMin(w.study), exT=fmtStudyMin(w.exercise), hwT=fmtStudyMin(w.housework);
              const detailCell = isMobileViewport()
                ? `<div>${range} 총 ${total}</div><div style="color:var(--muted);">(학습 ${studyT} / 운동 ${exT} / 집안일 ${hwT})</div>`
                : `<b>${range} 총 ${total}</b> (<span style="color:var(--warn);">학습 ${studyT}</span> / <span style="color:var(--good);">운동 ${exT}</span> / <span style="color:var(--accent2);">집안일 ${hwT}</span>)`;
              return `
              <tr>
                <td style="width:18px;padding:4px 2px 4px 0;vertical-align:top;">${i===0?'📅':''}</td>
                <td style="white-space:nowrap;padding:4px 10px 4px 0;font-weight:${i===0?'700':'400'};color:${i===0?'var(--text)':'var(--muted)'};vertical-align:top;">${weekAgoLabel(i)}</td>
                <td style="padding:4px 0;white-space:nowrap;">${detailCell}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  el.querySelectorAll('.sb-paint-btn').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const mode=btn.dataset.paint;
      studyPaintMode = (studyPaintMode===mode) ? null : mode;
      renderStudy();
    });
  });
  el.querySelectorAll('.sb-seg').forEach(seg=>{
    seg.addEventListener('click', ()=>{
      if(!studyPaintMode){ showToast('먼저 위에서 색을 선택해주세요'); return; }
      const di=Number(seg.dataset.day), idx=Number(seg.dataset.idx);
      const arr=arrays[di];
      arr[idx] = studyPaintMode==='erase' ? '' : studyPaintMode;
      queueSave();
      checkStudyHourMilestone(key, days[di]);
      renderStudy();
    });
  });
  document.getElementById('studyPrevBtn').onclick=()=>{
    studyAnchor=fmtDate(addDays(parseDate(studyAnchor),-1));
    renderStudy();
  };
  const nextBtn=document.getElementById('studyNextBtn');
  if(nextBtn) nextBtn.onclick=()=>{
    studyAnchor=fmtDate(addDays(parseDate(studyAnchor),1));
    if(studyAnchor>todayStr()) studyAnchor=todayStr();
    renderStudy();
  };
}

/* ---------- VEHICLE ---------- */
let maintHistoryOpen=false;
function renderVehicle(){
  const el=document.getElementById('tab-vehicle');
  const v=state.vehicle;
  const renewals=v.renewals.map(r=>({...r,d:dday(r.date)})).sort((a,b)=>a.d-b.d);
  const maintSorted=[...v.maint].sort((a,b)=>b.date.localeCompare(a.date));
  const maintRows=MAINT_ITEMS.map(item=>{
    const records=v.maint.filter(mt=>mt.item===item).sort((a,b)=>b.date.localeCompare(a.date));
    return {item, latest:records[0]};
  });
  el.innerHTML=`
    <div class="card">
      <h3>🚗 차량 정보</h3>
      <div class="grid2">
        <div class="field"><label>차종/모델</label><input id="vModel" value="${escapeHtml(v.model)}"></div>
        <div class="field"><label>번호판</label><input id="vPlate" value="${escapeHtml(v.plate)}"></div>
      </div>
      <div class="grid2" style="margin-top:10px;">
        <div class="field"><label>차량등록일</label><input type="text" readonly class="date-input" placeholder="YYYY-MM-DD" id="vRegDate" value="${v.regDate||''}"></div>
        <div class="field"><label>타이어 사이즈</label><input id="vTireSize" value="${escapeHtml(v.tireSize)}" placeholder="예: 225/55R18"></div>
      </div>
    </div>
    <div class="card">
      <div class="row" style="justify-content:space-between;"><h3 style="margin:0;">⏰ 갱신·만기 알림</h3><button class="btn primary small" id="addRenewBtn">+ 추가</button></div>
      ${renewals.length? renewals.map(r=>`
        <div class="list-item">
          <div><div>${escapeHtml(r.name)}</div><div class="meta">${r.date}${r.memo?' · '+escapeHtml(r.memo):''}</div></div>
          <div class="row"><span class="pill ${ddayPillClass(r.d)}">${ddayLabel(r.d)}</span>
            <button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-renew="${r.id}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-renew="${r.id}" title="삭제">✕</button></div>
        </div>`).join('') : `<div class="empty">보험/자동차세/정기검사 만기일을 등록해보세요</div>`}
    </div>
    <div class="card">
      <div class="row" style="justify-content:space-between;"><h3 style="margin:0;">🔧 정비 기록</h3><button class="btn primary small" id="addMaintBtn">+ 추가</button></div>
      <div style="overflow-x:auto;">
        <table class="maint-table">
          <thead><tr><th>점검항목</th><th>점검일시</th><th>주행거리</th><th>비용</th><th>비고</th><th>점검주기</th><th></th></tr></thead>
          <tbody>
            ${maintRows.map(({item,latest})=>`
              <tr>
                <td>${escapeHtml(item)}</td>
                <td>${latest?shortDate(latest.date):'-'}</td>
                <td>${latest&&latest.odo?Number(latest.odo).toLocaleString()+'km':'-'}</td>
                <td>${latest&&latest.cost?Number(latest.cost).toLocaleString()+'원':'-'}</td>
                <td class="wrap">${latest?(escapeHtml([latest.place,latest.memo].filter(Boolean).join(' · '))||'-'):'-'}</td>
                <td>${escapeHtml((v.maintCycle||{})[item]||'-')}</td>
                <td><button class="icon-btn" data-maint-item="${escapeHtml(item)}" title="기록 추가/수정">✏️</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
      ${maintSorted.length?`<button class="link-btn" id="toggleMaintHistory" style="margin-top:10px;">${maintHistoryOpen?'전체 이력 접기':`전체 이력 보기 (${maintSorted.length}건)`}</button>`:''}
      ${maintHistoryOpen? maintSorted.map(mt=>`
        <div class="list-item">
          <div><div style="font-size:13px;">${escapeHtml(mt.item)}${mt.cost?' · '+Number(mt.cost).toLocaleString()+'원':''}</div><div class="meta">${mt.date}${mt.odo?' · '+Number(mt.odo).toLocaleString()+'km':''}${mt.place?' · '+escapeHtml(mt.place):''}${mt.memo?' · '+escapeHtml(mt.memo):''}</div></div>
          <div class="row"><button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-maint="${mt.id}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-maint="${mt.id}" title="삭제">✕</button></div>
        </div>`).join('') : ''}
    </div>
  `;
  document.getElementById('vModel').addEventListener('change',e=>{ state.vehicle.model=e.target.value; queueSave(); });
  document.getElementById('vPlate').addEventListener('change',e=>{ state.vehicle.plate=e.target.value; queueSave(); });
  document.getElementById('vRegDate').addEventListener('change',e=>{ state.vehicle.regDate=e.target.value; queueSave(); renderVehicle(); });
  attachDatePicker('vRegDate');
  document.getElementById('vTireSize').addEventListener('change',e=>{ state.vehicle.tireSize=e.target.value; queueSave(); });
  document.getElementById('addRenewBtn').onclick=()=>openRenewModal();
  el.querySelectorAll('[data-edit-renew]').forEach(b=>b.onclick=()=>openRenewModal(v.renewals.find(x=>x.id===b.dataset.editRenew)));
  el.querySelectorAll('[data-del-renew]').forEach(b=>b.onclick=()=>{ if(confirm('삭제할까요?')){ state.vehicle.renewals=v.renewals.filter(x=>x.id!==b.dataset.delRenew); markDeleted(b.dataset.delRenew); queueSave(); renderVehicle(); renderHome(); } });
  document.getElementById('addMaintBtn').onclick=()=>openMaintModal();
  el.querySelectorAll('[data-edit-maint]').forEach(b=>b.onclick=()=>openMaintModal(v.maint.find(x=>x.id===b.dataset.editMaint)));
  el.querySelectorAll('[data-del-maint]').forEach(b=>b.onclick=()=>{ if(confirm('삭제할까요?')){ state.vehicle.maint=v.maint.filter(x=>x.id!==b.dataset.delMaint); markDeleted(b.dataset.delMaint); queueSave(); renderVehicle(); } });
  const toggleBtn=document.getElementById('toggleMaintHistory');
  if(toggleBtn) toggleBtn.onclick=()=>{ maintHistoryOpen=!maintHistoryOpen; renderVehicle(); };
  el.querySelectorAll('[data-maint-item]').forEach(b=>b.onclick=()=>{
    const item=b.dataset.maintItem;
    const records=v.maint.filter(mt=>mt.item===item).sort((a,b)=>b.date.localeCompare(a.date));
    if(records.length) openMaintModal(records[0]);
    else openMaintModal({id:null,date:todayStr(),item,place:'',cost:'',odo:'',memo:''});
  });
}
function openRenewModal(existing){
  const r=existing||{id:null,name:'',date:todayStr(),memo:''};
  openModal(`
    <h3>${existing?'만기 알림 수정':'만기 알림 추가'}</h3>
    <div class="field"><label>항목명 (예: 자동차보험, 자동차세, 정기검사)</label><input id="mName" value="${escapeHtml(r.name)}"></div>
    <div class="field"><label>만기일</label><input type="text" readonly class="date-input" placeholder="YYYY-MM-DD" id="mDate" value="${r.date}"></div>
    <div class="field"><label>메모</label><input id="mMemo" value="${escapeHtml(r.memo)}"></div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  attachDatePicker('mDate');
  document.getElementById('mSave').onclick=()=>{
    const name=document.getElementById('mName').value.trim();
    const date=document.getElementById('mDate').value;
    if(!name||!date){ showToast('항목명과 날짜를 입력해주세요'); return; }
    const rec={id:r.id||uid(),name,date,memo:document.getElementById('mMemo').value};
    if(r.id){ const idx=state.vehicle.renewals.findIndex(x=>x.id===r.id); state.vehicle.renewals[idx]=rec; }
    else state.vehicle.renewals.push(rec);
    queueSave(); closeModal(); renderVehicle(); renderHome();
  };
}
function openMaintModal(existing){
  const mt=existing||{id:null,date:todayStr(),item:MAINT_ITEMS[0],place:'',cost:'',odo:'',memo:''};
  const curCycle=(state.vehicle.maintCycle||{})[mt.item]||'';
  openModal(`
    <h3>${existing?'정비 기록 수정':'정비 기록 추가'}</h3>
    <div class="field"><label>점검 항목</label><select id="mItem">${MAINT_ITEMS.map(i=>`<option ${i===mt.item?'selected':''}>${i}</option>`).join('')}</select></div>
    <div class="grid2">
      <div class="field"><label>날짜</label><input type="text" readonly class="date-input" placeholder="YYYY-MM-DD" id="mDate" value="${mt.date}"></div>
      <div class="field"><label>주행거리 (km, 선택)</label><input type="number" id="mOdo" value="${mt.odo}"></div>
    </div>
    <div class="grid2">
      <div class="field"><label>점검 장소 (선택)</label><input id="mPlace" value="${escapeHtml(mt.place)}" placeholder="예: 형주카센터"></div>
      <div class="field"><label>비용 (선택)</label><input type="number" id="mCost" value="${mt.cost}"></div>
    </div>
    <div class="field"><label>점검주기 (선택)</label><input id="mCycle" value="${escapeHtml(curCycle)}" placeholder="예: 6개월"></div>
    <div class="field"><label>메모</label><input id="mMemo" value="${escapeHtml(mt.memo)}"></div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  attachDatePicker('mDate');
  document.getElementById('mItem').addEventListener('change', e=>{
    document.getElementById('mCycle').value=(state.vehicle.maintCycle||{})[e.target.value]||'';
  });
  document.getElementById('mSave').onclick=()=>{
    const date=document.getElementById('mDate').value;
    const item=document.getElementById('mItem').value;
    if(!date||!item){ showToast('날짜와 점검 항목을 입력해주세요'); return; }
    const rec={id:mt.id||uid(),date,item,place:document.getElementById('mPlace').value,cost:document.getElementById('mCost').value,odo:document.getElementById('mOdo').value,memo:document.getElementById('mMemo').value};
    if(mt.id){ const idx=state.vehicle.maint.findIndex(x=>x.id===mt.id); state.vehicle.maint[idx]=rec; }
    else state.vehicle.maint.push(rec);
    if(!state.vehicle.maintCycle) state.vehicle.maintCycle={};
    state.vehicle.maintCycle[item]=document.getElementById('mCycle').value;
    queueSave(); closeModal(); renderVehicle();
  };
}

/* ---------- EVENTS (경조사) ---------- */
function renderEvents(){
  const el=document.getElementById('tab-events');
  if(dedupeEventCategoryColors()) queueSave();
  const visibleEvents = state.events.filter(ev=>!(ev.hiddenFromDaughter && effectiveRole()==='daughter'));
  const withD = visibleEvents.map(ev=>({...ev, d: ddayFromDate(eventOccurrence(ev)), occDate: fmtDate(eventOccurrence(ev))}));
  const upcoming = withD.filter(e=>e.d>=0).sort((a,b)=>a.d-b.d);
  const past = withD.filter(e=>e.d<0).sort((a,b)=>b.d-a.d);
  const row = ev => {
    const completed=isEventCompleted(ev);
    return `
    <div class="list-item" style="align-items:center;">
      <button type="button" class="icon-btn" style="padding:0 6px;font-size:15px;flex-shrink:0;" data-toggle-complete="${ev.id}" title="완료 표시">${completed?'✅':'⬜'}</button>
      <div style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${completed?'text-decoration:line-through;opacity:0.6;':''}">
        ${ev.ownerRole==='daughter' && effectiveRole()!=='daughter' ? `<img src="moods/emo_heart.png" alt="딸" title="딸이 작성" style="width:30px;height:30px;border-radius:6px;object-fit:cover;vertical-align:middle;margin-right:4px;">` : ''}${(()=>{ const catName=eventCategoryOf(ev); if(!catName) return ''; const icon=EVENT_CATEGORY_ICONS[catName]; if(icon) return `<img src="${icon}" alt="${escapeHtml(catName)}" title="${escapeHtml(catName)}" style="width:30px;height:30px;border-radius:6px;object-fit:cover;vertical-align:middle;margin-right:4px;">`; const cat=eventCategories().find(c=>c.name===catName); const color=cat?cat.color:'rgba(255,105,150,0.14)'; return `<span class="pill" style="background:${color};margin-right:4px;">${escapeHtml(catName)}</span>`; })()}<span style="font-size:13px;font-weight:400;">${escapeHtml(ev.name)}</span>
        <span class="meta">${ev.lunar?`음력 ${ev.lunarMonth}/${ev.lunarDay}${ev.lunarLeap?'(윤)':''}`:ev.date}${ev.recurring?' (매년)':''}${ev.recurringMonthly?` (매월, ${nthWeekdayLabel(ev.date)})`:''}${ev.hiddenFromDaughter?` <span class="pill">비공개</span>`:''}${ev.memo?' · '+escapeHtml(ev.memo):''}</span>
      </div>
      <div class="row" style="flex-wrap:nowrap;flex-shrink:0;">
        <span class="meta" style="width:76px;text-align:right;white-space:nowrap;">${ev.occDate}</span>
        <span class="pill ${ddayPillClass(ev.d)}">${ddayLabel(ev.d)}</span>
        <button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit="${ev.id}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del="${ev.id}" title="삭제">✕</button>
      </div>
    </div>`;
  };
  el.innerHTML=`
    ${past.length?`<div class="card"><h3>지난 D-day</h3>${past.map(row).join('')}</div>`:''}
    <div class="card">
      <div class="row" style="justify-content:space-between;"><h3 style="margin:0;">🎉 D-day List</h3><button class="btn primary small" id="addEventBtn">+ 추가</button></div>
      ${upcoming.length? upcoming.map(row).join('') : `<div class="empty">예정된 D-day가 없어요</div>`}
    </div>
  `;
  document.getElementById('addEventBtn').onclick=()=>openEventModal();
  el.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openEventModal(state.events.find(x=>x.id===b.dataset.edit)));
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
    if(confirm('삭제할까요?')){ state.events=state.events.filter(x=>x.id!==b.dataset.del); markDeleted(b.dataset.del); queueSave(); renderEvents(); renderHome(); renderSchedule(); }
  });
  el.querySelectorAll('[data-toggle-complete]').forEach(b=>b.onclick=()=>{
    const ev=state.events.find(x=>x.id===b.dataset.toggleComplete);
    if(!ev) return;
    const key=eventOccurrenceKey(ev);
    ev.completedOccurrence = (ev.completedOccurrence===key) ? '' : key;
    queueSave(); renderEvents(); renderHome(); renderSchedule();
  });
}
function openEventModal(existing){
  const isDaughter = effectiveRole()==='daughter';
  const ev=existing||{id:null,name:'',date:todayStr(),recurring:true,recurringMonthly:false,memo:'',lunar:false,lunarYear:new Date().getFullYear(),lunarMonth:'',lunarDay:'',lunarLeap:false,hiddenFromDaughter:false,category:''};
  const effectiveCat=eventCategoryOf(ev);
  openModal(`
    <h3>${existing?'D-day 수정':'D-day 추가'}</h3>
    <div class="field"><label>이름</label><input id="mName" value="${escapeHtml(ev.name)}"></div>
    <div class="row" style="gap:6px;margin:6px 0;">
      <label class="pill" style="cursor:pointer;"><input type="checkbox" id="mLunar" ${ev.lunar?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">음력 날짜</label>
    </div>
    <div class="row" style="gap:6px;margin:6px 0;flex-wrap:wrap;align-items:center;">
      <label class="pill" style="cursor:pointer;"><input type="radio" name="mEventCat" value="" ${!effectiveCat?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">없음</label>
      ${eventCategories().map(c=>`<label class="pill" style="cursor:pointer;"><input type="radio" name="mEventCat" value="${escapeHtml(c.name)}" ${effectiveCat===c.name?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">${escapeHtml(c.name)}</label>`).join('')}
      <button type="button" class="link-btn" id="manageEventCatBtn">카테고리 관리</button>
    </div>
    <div class="field" id="solarDateWrap" style="${ev.lunar?'display:none':''}">
      <label>날짜</label><input type="text" readonly class="date-input" placeholder="YYYY-MM-DD" id="mDate" value="${ev.date}">
    </div>
    <div id="lunarDateWrap" style="${ev.lunar?'':'display:none'}">
      <div class="grid2">
        <div class="field"><label>음력 년</label><input type="number" id="mLYear" value="${ev.lunarYear||new Date().getFullYear()}"></div>
        <div class="field"><label>음력 월</label><input type="number" id="mLMonth" min="1" max="12" value="${ev.lunarMonth||''}"></div>
      </div>
      <div class="grid2">
        <div class="field"><label>음력 일</label><input type="number" id="mLDay" min="1" max="30" value="${ev.lunarDay||''}"></div>
        <div class="field"><label>&nbsp;</label><label class="pill" style="cursor:pointer;"><input type="checkbox" id="mLeap" ${ev.lunarLeap?'checked':''} style="margin-right:4px;">윤달</label></div>
      </div>
    </div>
    <div class="row" style="gap:6px;margin:6px 0;">
      <label class="pill" style="cursor:pointer;"><input type="checkbox" id="mRecurring" ${ev.recurring?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">매년 반복</label>
      <label class="pill" style="cursor:pointer;"><input type="checkbox" id="mRecurringMonthly" ${ev.recurringMonthly?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">매월 반복</label>
    </div>
    <div class="meta" id="monthlyRepeatInfo" style="margin:-2px 0 6px;${ev.recurringMonthly?'':'display:none'}">${nthWeekdayLabel(ev.lunar?fmtDate(lunar2solar(ev.lunarYear,ev.lunarMonth,ev.lunarDay,ev.lunarLeap)||new Date()):ev.date)}마다 반복돼요</div>
    ${isDaughter?'':`<label class="pill" style="cursor:pointer;display:inline-block;margin:6px 0;"><input type="checkbox" id="mHideDaughter" ${ev.hiddenFromDaughter?'checked':''} style="position:absolute;opacity:0;width:0;height:0;">딸에게 비공개</label>`}
    <div class="field"><label>메모</label><input id="mMemo" value="${escapeHtml(ev.memo)}"></div>
    <div class="modal-actions"><button class="btn" id="mCancel">취소</button><button class="btn primary" id="mSave">저장</button></div>
  `);
  document.getElementById('mCancel').onclick=closeModal;
  attachDatePicker('mDate');
  const mRecurringEl=document.getElementById('mRecurring');
  const mRecurringMonthlyEl=document.getElementById('mRecurringMonthly');
  const monthlyInfoEl=document.getElementById('monthlyRepeatInfo');
  const updateMonthlyInfo=()=>{
    monthlyInfoEl.style.display = mRecurringMonthlyEl.checked ? '' : 'none';
    if(mRecurringMonthlyEl.checked){
      const d=document.getElementById('mDate').value;
      if(d) monthlyInfoEl.textContent = `${nthWeekdayLabel(d)}마다 반복돼요`;
    }
  };
  document.getElementById('mLunar').addEventListener('change', e=>{
    document.getElementById('solarDateWrap').style.display = e.target.checked ? 'none' : '';
    document.getElementById('lunarDateWrap').style.display = e.target.checked ? '' : 'none';
  });
  const manageEventCatBtn=document.getElementById('manageEventCatBtn');
  if(manageEventCatBtn) manageEventCatBtn.onclick=()=>openEventCategoryManageModal();
  mRecurringEl.addEventListener('change', ()=>{ if(mRecurringEl.checked){ mRecurringMonthlyEl.checked=false; updateMonthlyInfo(); } });
  mRecurringMonthlyEl.addEventListener('change', ()=>{ if(mRecurringMonthlyEl.checked){ mRecurringEl.checked=false; } updateMonthlyInfo(); });
  document.getElementById('mDate').addEventListener('change', updateMonthlyInfo);
  document.getElementById('mSave').onclick=()=>{
    const name=document.getElementById('mName').value.trim();
    const isLunar=document.getElementById('mLunar').checked;
    let date, lunarYear='', lunarMonth='', lunarDay='', lunarLeap=false;
    if(isLunar){
      lunarYear=Number(document.getElementById('mLYear').value);
      lunarMonth=Number(document.getElementById('mLMonth').value);
      lunarDay=Number(document.getElementById('mLDay').value);
      lunarLeap=document.getElementById('mLeap').checked;
      if(!name||!lunarYear||!lunarMonth||!lunarDay){ showToast('이름과 음력 날짜를 입력해주세요'); return; }
      const solar=lunar2solar(lunarYear,lunarMonth,lunarDay,lunarLeap);
      if(!solar){ showToast('음력 날짜를 변환할 수 없어요. 날짜를 확인해주세요'); return; }
      date=fmtDate(solar);
    } else {
      date=document.getElementById('mDate').value;
      if(!name||!date){ showToast('이름과 날짜를 입력해주세요'); return; }
    }
    const category=(document.querySelector('input[name="mEventCat"]:checked')||{}).value||'';
    const scheduleChanged = !ev.id || ev.date!==date || !!ev.recurring!==mRecurringEl.checked || !!ev.recurringMonthly!==mRecurringMonthlyEl.checked || !!ev.lunar!==isLunar;
    const hideDaughterEl=document.getElementById('mHideDaughter');
    const rec={id:ev.id||uid(),name,date,lunar:isLunar,lunarYear,lunarMonth,lunarDay,lunarLeap,recurring:mRecurringEl.checked,recurringMonthly:mRecurringMonthlyEl.checked,hiddenFromDaughter:hideDaughterEl?hideDaughterEl.checked:false,category,ownerRole:ev.ownerRole||effectiveRole()||'dad',memo:document.getElementById('mMemo').value,pendingOccurrence:scheduleChanged?'':ev.pendingOccurrence,completedOccurrence:scheduleChanged?'':ev.completedOccurrence};
    if(ev.id){ const idx=state.events.findIndex(x=>x.id===ev.id); state.events[idx]=rec; }
    else state.events.push(rec);
    queueSave(); closeModal(); renderEvents(); renderHome(); renderSchedule();
  };
}

/* ---------- REFLECTION ---------- */
let reflectionEditPostId=null;
let reflectionEditCommentId=null;
function fmtReflectionTs(ms){
  const d=new Date(ms);
  return `${pad2(d.getMonth()+1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function reflectionAuthorHtml(authorKey){
  const role=authorRoleOf(authorKey);
  const label=role?memberLabel(role):authorKey;
  return `${authorAvatar(authorKey)}<b>${escapeHtml(label)}</b>`;
}
// Posts/comments store a small sanitized HTML subset (bold + red text) so
// the rich-text toolbar below can work, instead of plain escaped strings.
// sanitizeReflectionHtml strips everything outside that whitelist before
// anything typed here is saved, so a pasted <script> etc. can't survive
// into stored state and later get rendered unescaped.
function sanitizeReflectionHtml(html){
  const wrap=document.createElement('div');
  wrap.innerHTML=html;
  const allowedTags=new Set(['B','STRONG','SPAN','BR','DIV']);
  (function clean(node){
    Array.from(node.childNodes).forEach(child=>{
      if(child.nodeType===Node.TEXT_NODE) return;
      // Pasted images: keep only an <img data-rimg="id"> reference; the
      // actual image lives in its own Firestore doc (shared/rimg-<id>).
      if(child.nodeType===Node.ELEMENT_NODE && child.tagName==='IMG'){
        const rid=child.getAttribute('data-rimg')||'';
        if(/^[a-z0-9]{4,40}$/i.test(rid)){
          Array.from(child.attributes).forEach(a=>child.removeAttribute(a.name));
          child.setAttribute('data-rimg', rid);
          child.setAttribute('class','reflection-img');
        } else node.removeChild(child);
        return;
      }
      if(child.nodeType!==Node.ELEMENT_NODE || !allowedTags.has(child.tagName)){
        node.replaceChild(document.createTextNode(child.textContent||''), child);
        return;
      }
      Array.from(child.attributes).forEach(attr=>{
        if(child.tagName==='SPAN' && attr.name==='style'){
          const m=/color:\s*(#[0-9a-fA-F]{3,6}|rgba?\([^)]+\)|[a-zA-Z]+)/.exec(attr.value);
          if(m) child.setAttribute('style', `color:${m[1]}`); else child.removeAttribute('style');
        } else child.removeAttribute(attr.name);
      });
      clean(child);
    });
  })(wrap);
  return wrap.innerHTML;
}
function reflectionIsBlank(html){
  const wrap=document.createElement('div');
  wrap.innerHTML=html;
  return !(wrap.textContent||'').trim().length && !wrap.querySelector('img[data-rimg]');
}
/* ---- pasted images (clipboard → compressed JPEG → shared/rimg-<id>) ---- */
const reflectionImgCache={};
function reflectionImgRef(id){ return db.collection('shared').doc('rimg-'+id); }
function reflectionImgIds(html){
  const out=[]; const re=/data-rimg="([a-z0-9]+)"/gi; let m;
  while((m=re.exec(html||''))) out.push(m[1]);
  return out;
}
function compressImageFile(file){
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{
      URL.revokeObjectURL(url);
      let maxDim=1600, quality=0.82, dataUrl='';
      for(let i=0;i<8;i++){
        const scale=Math.min(1, maxDim/Math.max(img.width,img.height));
        const c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(img.width*scale)); c.height=Math.max(1,Math.round(img.height*scale));
        const ctx=c.getContext('2d');
        ctx.fillStyle='#fff'; ctx.fillRect(0,0,c.width,c.height);
        ctx.drawImage(img,0,0,c.width,c.height);
        dataUrl=c.toDataURL('image/jpeg', quality);
        if(dataUrl.length<700000) break; // stay well under Firestore's 1MB doc limit
        maxDim=Math.round(maxDim*0.8); quality=Math.max(0.5, quality-0.07);
      }
      resolve(dataUrl);
    };
    img.onerror=()=>{ URL.revokeObjectURL(url); reject(new Error('이미지를 읽을 수 없어요')); };
    img.src=url;
  });
}
function hydrateReflectionImages(root){
  root.querySelectorAll('img[data-rimg]').forEach(img=>{
    const id=img.dataset.rimg;
    img.classList.add('reflection-img');
    if(reflectionImgCache[id]){ img.src=reflectionImgCache[id]; return; }
    img.alt='이미지 불러오는 중…';
    reflectionImgRef(id).get().then(snap=>{
      const data=snap.exists ? (snap.data()||{}).data : null;
      if(data){ reflectionImgCache[id]=data; root.querySelectorAll(`img[data-rimg="${id}"]`).forEach(x=>x.src=data); }
      else img.alt='이미지를 찾을 수 없어요';
    }).catch(()=>{ img.alt='이미지를 불러오지 못했어요'; });
  });
}
function deleteReflectionImages(htmlList){
  htmlList.forEach(h=>reflectionImgIds(h).forEach(id=>{
    delete reflectionImgCache[id];
    reflectionImgRef(id).delete().catch(()=>{});
  }));
}
function bindReflectionPaste(el){
  el.querySelectorAll('.reflection-editor').forEach(editor=>{
    editor.addEventListener('paste', async e=>{
      const items=Array.from((e.clipboardData&&e.clipboardData.items)||[]);
      const files=items.filter(it=>it.kind==='file' && it.type.startsWith('image/')).map(it=>it.getAsFile()).filter(Boolean);
      if(!files.length) return;
      e.preventDefault();
      for(const file of files){
        try{
          const dataUrl=await compressImageFile(file);
          const id=uid();
          reflectionImgCache[id]=dataUrl;
          await reflectionImgRef(id).set({data:dataUrl, createdAt:Date.now(), author:currentAuthorKey()});
          editor.focus();
          document.execCommand('insertHTML', false, `<img data-rimg="${id}" class="reflection-img" src="${dataUrl}"><br>`);
        }catch(err){
          console.warn('image paste failed', err);
          alert('이미지 붙여넣기에 실패했어요: '+(err&&err.message||err));
        }
      }
    });
  });
}
function reflectionEditorHtml(idPrefix, initialHtml){
  return `
    <div class="row" style="gap:4px;margin-bottom:4px;">
      <button type="button" class="btn small reflection-fmt-btn" data-cmd="bold" data-target="${idPrefix}" title="굵게" style="font-weight:700;padding:2px 8px;">B</button>
      <button type="button" class="btn small reflection-fmt-btn" data-cmd="red" data-target="${idPrefix}" title="빨간색" style="color:#e53e3e;font-weight:700;padding:2px 8px;">A</button>
      <button type="button" class="btn small reflection-fmt-btn" data-cmd="blue" data-target="${idPrefix}" title="파란색" style="color:#3b82f6;font-weight:700;padding:2px 8px;">A</button>
    </div>
    <div id="${idPrefix}" class="reflection-editor" contenteditable="true" style="background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:8px;padding:8px 10px;font-size:13px;min-height:56px;white-space:pre-wrap;">${initialHtml||''}</div>
  `;
}
function bindReflectionFmtButtons(el){
  el.querySelectorAll('.reflection-fmt-btn').forEach(btn=>{
    // mousedown+preventDefault (not click) so the button never steals the
    // text selection out of the contenteditable before execCommand runs.
    btn.addEventListener('mousedown', e=>{
      e.preventDefault();
      const editor=document.getElementById(btn.dataset.target);
      if(!editor) return;
      editor.focus();
      if(btn.dataset.cmd==='bold') document.execCommand('bold');
      else if(btn.dataset.cmd==='red' || btn.dataset.cmd==='blue'){
        // styleWithCSS forces foreColor to produce <span style="color:...">
        // instead of a <font color> tag, which sanitizeReflectionHtml's
        // tag whitelist would otherwise strip back out on save.
        document.execCommand('styleWithCSS', false, true);
        document.execCommand('foreColor', false, btn.dataset.cmd==='red' ? '#e53e3e' : '#3b82f6');
        document.execCommand('styleWithCSS', false, false);
      }
    });
  });
}
function renderReflection(){
  const el=document.getElementById('tab-reflection');
  if(!el) return;
  const posts=[...(state.reflections||[])].sort((a,b)=>b.createdAt-a.createdAt);
  const myKey=currentAuthorKey();
  el.innerHTML=`
    <div class="card">
      <h3 style="margin:0 0 10px;">💭 Reflection</h3>
      ${reflectionEditorHtml('newReflectionEditor','')}
      <div class="row" style="justify-content:flex-end;margin-top:6px;">
        <button class="btn primary" id="postReflectionBtn">남기기</button>
      </div>
    </div>
    ${posts.length? posts.map(p=>{
      const comments=(state.reflectionComments||[]).filter(c=>c.postId===p.id).sort((a,b)=>a.createdAt-b.createdAt);
      const isMinePost = p.author===myKey;
      const postEditing = reflectionEditPostId===p.id;
      const postBodyHtml = postEditing
        ? `${reflectionEditorHtml('postEdit_'+p.id, p.text)}
           <div class="row" style="justify-content:flex-end;gap:6px;margin-top:6px;">
             <button class="btn small" data-cancel-post-edit="${p.id}">취소</button>
             <button class="btn small primary" data-save-post-edit="${p.id}">저장</button>
           </div>`
        : `<div class="content-text" style="margin-top:6px;white-space:pre-wrap;">${p.text}</div>`;
      return `
      <div class="card">
        <div class="row" style="justify-content:space-between;align-items:flex-start;">
          <div class="row" style="gap:6px;align-items:center;">${reflectionAuthorHtml(p.author)}<span class="meta">${fmtReflectionTs(p.createdAt)}</span></div>
          ${(isMinePost && !postEditing)?`<div class="row" style="flex-shrink:0;"><button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-post="${p.id}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-post="${p.id}" title="삭제">✕</button></div>`:''}
        </div>
        ${postBodyHtml}
        ${comments.length?`<div style="margin-top:10px;padding-left:12px;border-left:2px solid var(--border);">${comments.map(c=>{
          const isMineComment = c.author===myKey;
          const commentEditing = reflectionEditCommentId===c.id;
          const commentBodyHtml = commentEditing
            ? `${reflectionEditorHtml('commentEdit_'+c.id, c.text)}
               <div class="row" style="justify-content:flex-end;gap:6px;margin-top:4px;">
                 <button class="btn small" data-cancel-comment-edit="${c.id}">취소</button>
                 <button class="btn small primary" data-save-comment-edit="${c.id}">저장</button>
               </div>`
            : `<div class="content-text" style="white-space:pre-wrap;">${c.text}</div>`;
          return `<div style="margin-bottom:6px;">
            <div class="row" style="justify-content:space-between;align-items:flex-start;gap:6px;">
              <div style="min-width:0;flex:1;">
                <div class="row" style="gap:6px;align-items:center;">${reflectionAuthorHtml(c.author)}<span class="meta">${fmtReflectionTs(c.createdAt)}</span></div>
                ${commentBodyHtml}
              </div>
              ${(isMineComment && !commentEditing)?`<div class="row" style="flex-shrink:0;"><button class="btn small" style="font-size:11px;padding:3px 8px;" data-edit-comment="${c.id}" title="수정">✏️</button> <button class="btn small danger" style="font-size:11px;padding:3px 8px;" data-del-comment="${c.id}" title="삭제">✕</button></div>`:''}
            </div>
          </div>`;
        }).join('')}</div>`:''}
        <div style="margin-top:8px;">
          ${reflectionEditorHtml('newComment_'+p.id, '')}
          <div class="row" style="justify-content:flex-end;margin-top:4px;">
            <button class="btn small" data-comment-post="${p.id}">등록</button>
          </div>
        </div>
      </div>`;
    }).join('') : `<div class="card"><div class="empty">아직 남겨진 글이 없어요</div></div>`}
  `;
  bindReflectionFmtButtons(el);
  bindReflectionPaste(el);
  hydrateReflectionImages(el);
  el.querySelectorAll('.content-text img.reflection-img').forEach(img=>{
    img.addEventListener('click', ()=>img.classList.toggle('zoomed'));
  });
  document.getElementById('postReflectionBtn').onclick=()=>{
    const editor=document.getElementById('newReflectionEditor');
    if(reflectionIsBlank(editor.innerHTML)) return;
    const html=sanitizeReflectionHtml(editor.innerHTML);
    if(!state.reflections) state.reflections=[];
    state.reflections.push({id:uid(), author:myKey, text:html, createdAt:Date.now()});
    queueSave(); renderReflection();
  };
  el.querySelectorAll('[data-edit-post]').forEach(btn=>{
    btn.addEventListener('click', ()=>{ reflectionEditPostId=btn.dataset.editPost; renderReflection(); });
  });
  el.querySelectorAll('[data-cancel-post-edit]').forEach(btn=>{
    btn.addEventListener('click', ()=>{ reflectionEditPostId=null; renderReflection(); });
  });
  el.querySelectorAll('[data-save-post-edit]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const id=btn.dataset.savePostEdit;
      const editor=document.getElementById('postEdit_'+id);
      if(reflectionIsBlank(editor.innerHTML)) return;
      const post=(state.reflections||[]).find(p=>p.id===id);
      if(post){
        const newHtml=sanitizeReflectionHtml(editor.innerHTML);
        const keep=new Set(reflectionImgIds(newHtml));
        reflectionImgIds(post.text).filter(i=>!keep.has(i)).forEach(i=>deleteReflectionImages([`data-rimg="${i}"`]));
        post.text=newHtml;
      }
      reflectionEditPostId=null;
      queueSave(); renderReflection();
    });
  });
  el.querySelectorAll('[data-del-post]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      if(!confirm('이 글을 삭제할까요? 댓글도 함께 삭제돼요.')) return;
      const id=btn.dataset.delPost;
      const relatedComments=(state.reflectionComments||[]).filter(c=>c.postId===id);
      const delPost=(state.reflections||[]).find(p=>p.id===id);
      deleteReflectionImages([delPost?delPost.text:'', ...relatedComments.map(c=>c.text)]);
      state.reflections=state.reflections.filter(p=>p.id!==id);
      state.reflectionComments=(state.reflectionComments||[]).filter(c=>c.postId!==id);
      markDeleted(id);
      relatedComments.forEach(c=>markDeleted(c.id));
      queueSave(); renderReflection();
    });
  });
  el.querySelectorAll('[data-edit-comment]').forEach(btn=>{
    btn.addEventListener('click', ()=>{ reflectionEditCommentId=btn.dataset.editComment; renderReflection(); });
  });
  el.querySelectorAll('[data-cancel-comment-edit]').forEach(btn=>{
    btn.addEventListener('click', ()=>{ reflectionEditCommentId=null; renderReflection(); });
  });
  el.querySelectorAll('[data-save-comment-edit]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const id=btn.dataset.saveCommentEdit;
      const editor=document.getElementById('commentEdit_'+id);
      if(reflectionIsBlank(editor.innerHTML)) return;
      const comment=(state.reflectionComments||[]).find(c=>c.id===id);
      if(comment){
        const newHtml=sanitizeReflectionHtml(editor.innerHTML);
        const keep=new Set(reflectionImgIds(newHtml));
        reflectionImgIds(comment.text).filter(i=>!keep.has(i)).forEach(i=>deleteReflectionImages([`data-rimg="${i}"`]));
        comment.text=newHtml;
      }
      reflectionEditCommentId=null;
      queueSave(); renderReflection();
    });
  });
  el.querySelectorAll('[data-del-comment]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      if(!confirm('댓글을 삭제할까요?')) return;
      const id=btn.dataset.delComment;
      const delC=(state.reflectionComments||[]).find(c=>c.id===id);
      if(delC) deleteReflectionImages([delC.text]);
      state.reflectionComments=(state.reflectionComments||[]).filter(c=>c.id!==id);
      markDeleted(id);
      queueSave(); renderReflection();
    });
  });
  el.querySelectorAll('[data-comment-post]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const postId=btn.dataset.commentPost;
      const editor=document.getElementById('newComment_'+postId);
      if(reflectionIsBlank(editor.innerHTML)) return;
      const html=sanitizeReflectionHtml(editor.innerHTML);
      if(!state.reflectionComments) state.reflectionComments=[];
      state.reflectionComments.push({id:uid(), postId, author:myKey, text:html, createdAt:Date.now()});
      queueSave(); renderReflection();
    });
  });
}

/* ---------- theme ---------- */
const THEME_KEY='ahha-family-theme';
function applyTheme(theme){
  if(theme==='light') document.documentElement.setAttribute('data-theme','light');
  else document.documentElement.removeAttribute('data-theme');
  const btn=document.getElementById('themeToggle');
  if(btn) btn.textContent = theme==='light' ? '🌙' : '☀️';
}
function initTheme(){
  const saved=localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(saved);
  document.getElementById('themeToggle').addEventListener('click', ()=>{
    const cur=document.documentElement.getAttribute('data-theme')==='light' ? 'light' : 'dark';
    const next = cur==='light' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  });
}

/* ---------- view-as (dev preview) ---------- */
function updateViewAsButtons(){
  const momBtn=document.getElementById('viewAsMomBtn');
  const daughterBtn=document.getElementById('viewAsDaughterBtn');
  const realRole = user ? EMAIL_ROLE[user.email] : null;
  const isDadOrGuest = !realRole || realRole==='dad';
  const canViewDaughter = isDadOrGuest || realRole==='mom';
  const isPreviewing = viewAsOverride==='daughter' || viewAsOverride==='mom';
  const authArea=document.getElementById('authArea');
  const themeToggle=document.getElementById('themeToggle');
  const hideAuthArea = isPreviewing || isMobileViewport();
  if(authArea) authArea.style.display = hideAuthArea ? 'none' : '';
  if(momBtn) momBtn.classList.toggle('active', viewAsOverride==='mom');
  if(daughterBtn) daughterBtn.classList.toggle('active', viewAsOverride==='daughter');
  if(!isDadOrGuest && !canViewDaughter){
    if(momBtn) momBtn.style.display='none';
    if(daughterBtn) daughterBtn.style.display='none';
    if(themeToggle) themeToggle.style.display = isPreviewing ? 'none' : '';
    return;
  }
  if(themeToggle) themeToggle.style.display = isPreviewing ? 'none' : '';
  if(momBtn) momBtn.style.display = (isDadOrGuest && viewAsOverride!=='daughter') ? '' : 'none';
  if(daughterBtn) daughterBtn.style.display = (canViewDaughter && viewAsOverride!=='mom') ? '' : 'none';
}
function setViewAs(role){
  viewAsOverride = viewAsOverride===role ? null : role;
  weightChartOthers=[];
  scheduleFilter='all';
  updateViewAsButtons();
  renderAll();
}
function initViewAs(){
  document.getElementById('viewAsMomBtn').addEventListener('click', ()=>setViewAs('mom'));
  document.getElementById('viewAsDaughterBtn').addEventListener('click', ()=>setViewAs('daughter'));
}
function bindShowCommonToggle(id){
  const el=document.getElementById(id);
  if(!el) return;
  el.addEventListener('change', e=>{
    showCommonOnHome=e.target.checked;
    renderHome();
    renderSchedule();
  });
}
const FLAG_KR_SVG=`<svg width="14" height="14" viewBox="0 0 100 100" style="vertical-align:-2px;"><circle cx="50" cy="50" r="50" fill="#c60c30"/><path d="M50,0 A50,50 0 0,0 50,100 A25,25 0 0,0 50,50 A25,25 0 0,1 50,0 Z" fill="#003478" stroke="#003478" stroke-width="1.5"/></svg>`;
const FLAG_GB_SVG=`<svg width="18" height="13" viewBox="0 0 16 11" style="vertical-align:-2px;"><rect width="16" height="11" fill="#00247d"/><path d="M0,0 L16,11 M16,0 L0,11" stroke="#fff" stroke-width="2.2"/><path d="M0,0 L16,11 M16,0 L0,11" stroke="#cf142b" stroke-width="1.1"/><path d="M8,0 V11 M0,5.5 H16" stroke="#fff" stroke-width="3.6"/><path d="M8,0 V11 M0,5.5 H16" stroke="#cf142b" stroke-width="2.2"/></svg>`;
function updateWorldClock(){
  const ukEl=document.getElementById('worldClockUk');
  const krEl=document.getElementById('worldClockKr');
  const ukFlagEl=document.getElementById('worldClockUkFlag');
  const krFlagEl=document.getElementById('worldClockKrFlag');
  if(!ukEl || !krEl) return;
  const now=new Date();
  const kr=now.toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false});
  const uk=now.toLocaleTimeString('ko-KR',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hour12:false});
  ukEl.textContent = uk;
  krEl.textContent = kr;
  if(ukFlagEl && !ukFlagEl.innerHTML) ukFlagEl.innerHTML = FLAG_GB_SVG;
  if(krFlagEl && !krFlagEl.innerHTML) krFlagEl.innerHTML = FLAG_KR_SVG;
}

function hasContentToday(){
  const role=effectiveRole();
  if(!role) return false;
  const authorKey=currentAuthorKey();
  const today=todayStr();
  const day=state.daily[today];
  if(day){
    const entry=day.entries && day.entries[authorKey];
    if(entry && ((entry.diary||'').trim() || entry.mood)) return true;
    const health=day.health && day.health[role];
    if(health && Object.keys(health).some(k=>{
      if(k==='meals') return Array.isArray(health[k]) && health[k].length>0;
      const v=health[k];
      return v!==undefined && v!=='' && v!==false;
    })) return true;
  }
  const sb=state.studyBlocks && state.studyBlocks[authorKey] && state.studyBlocks[authorKey][today];
  if(sb && sb.some(v=>v)) return true;
  return false;
}
function weightTrendDown(){
  const role=effectiveRole();
  if(!role) return false;
  const today=todayStr();
  const dates=Object.keys(state.daily).filter(d=>d<=today && state.daily[d].health && state.daily[d].health[role] && state.daily[d].health[role].weight!=null && state.daily[d].health[role].weight!=='').sort();
  if(dates.length<2) return false;
  const lastW=Number(state.daily[dates[dates.length-1]].health[role].weight);
  const prevW=Number(state.daily[dates[dates.length-2]].health[role].weight);
  return lastW<prevW;
}
function updateHeartIcon(){
  const el=document.getElementById('heartIcon');
  if(!el) return;
  el.textContent = hasContentToday() ? '💗' : '🩶';
  el.classList.toggle('heart-sparkle', weightTrendDown());
}
/* ---------- init ---------- */
function renderAll(){
  renderTabs();
  renderHome(); renderSchedule(); renderHealth(); renderBudget(); renderVehicle(); renderEvents(); renderStudy(); renderReflection();
  updateHeartIcon();
}
initTheme();
initViewAs();
initAuth();
updateWorldClock();
setInterval(updateWorldClock, 10000);
renderAll();
let lastMultiDayCount=multiDayCount();
let resizeTimer=null;
window.addEventListener('resize', ()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{
    const cur=multiDayCount();
    if(cur!==lastMultiDayCount){
      lastMultiDayCount=cur;
      renderHome();
      renderStudy();
      renderBudget();
    }
  }, 200);
});

/* ---------- stale-tab detection: a long-open tab silently overwrites newer
   changes from other devices when it saves, since it never re-fetches the
   latest app.js. Periodically check index.html's referenced app.js version
   and prompt a reload if this tab is out of date. ---------- */
function checkForNewVersion(){
  if(!APP_VERSION) return;
  fetch('index.html?_='+Date.now(), {cache:'no-store'}).then(r=>r.text()).then(html=>{
    const m=html.match(/app\.js\?v=([a-zA-Z0-9._-]+)"/);
    if(m && m[1] && m[1]!==APP_VERSION) showUpdateBanner();
  }).catch(()=>{});
}
function showUpdateBanner(){
  if(document.getElementById('updateBanner')) return;
  const bar=document.createElement('div');
  bar.id='updateBanner';
  bar.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:999;background:#222;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;font-size:13px;gap:10px;box-shadow:0 -2px 10px rgba(0,0,0,.3);';
  bar.innerHTML='<span>🔄 새 버전이 있어요. 지금 화면은 오래된 상태일 수 있어요.</span><button style="background:#fff;color:#222;border:none;border-radius:6px;padding:6px 12px;font-weight:700;cursor:pointer;flex-shrink:0;" id="updateReloadBtn">새로고침</button>';
  document.body.appendChild(bar);
  document.getElementById('updateReloadBtn').onclick=()=>location.reload();
}
setInterval(checkForNewVersion, 5*60*1000);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden){ checkForNewVersion(); refreshFromCloudOnResume(); } });
window.addEventListener('pageshow', ()=>{ refreshFromCloudOnResume(); });
window.addEventListener('focus', ()=>{ refreshFromCloudOnResume(); });
