(() => {
 'use strict';
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const dateLabel=s=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z'));
 const columns=['played','won','drawn','lost','goals_for','goals_against','points'];
 let data,region='west',filter='all',finalsGroup='plate';
 const byId=id=>document.getElementById(id);
 function renderTable(table,rows){
  table.textContent='';
  rows.forEach(t=>{
   const row=document.createElement('tr');
   if(t.name==='Newbury')row.className='newbury-sevens-row';
   row.innerHTML='<td>'+safe(t.position??'—')+'</td><th scope="row">'+safe(t.name)+'</th>'+columns.map(k=>'<td>'+safe(t[k]??'—')+'</td>').join('');
   table.appendChild(row);
  });
 }
 function renderFixtures(list,fixtures,empty){
  list.textContent='';
  if(!fixtures.length){const p=document.createElement('p');p.className='muted';p.textContent=empty;list.appendChild(p);return;}
  for(const f of fixtures){
   const played=f.status==='completed'&&Number.isInteger(f.home_score)&&Number.isInteger(f.away_score);
   const outcome=MatchOutcome.classify(f.home,f.away,played?f.home_score:null,played?f.away_score:null,f.winner);
   const card=document.createElement('div');card.className='fixture'+(played?' complete':'');card.dataset.fixtureId=f.id;
   MatchOutcome.decorate(card,outcome);if(f.status==='postponed')card.classList.add('outcome-postponed');
   card.innerHTML=MatchOutcome.team(f.home,outcome.home,'home')+'<span class="mid"><strong class="'+(played?'score':'vs')+'">'+(played?f.home_score+'–'+f.away_score:'VS')+'</strong><small>'+(played?'FINAL':f.status==='postponed'?'POSTPONED':'SCHEDULED')+'</small>'+(f.pitch?'<small>PITCH '+safe(f.pitch)+'</small>':'')+'</span>'+MatchOutcome.team(f.away,outcome.away,'away');
   list.appendChild(card);
  }
 }
 function renderFinals(){
  const finals=data.finals,groups=finals.groups||[];
  const group=groups.find(g=>g.id===finalsGroup);
  document.querySelectorAll('[data-sevens-finals]').forEach(b=>{
   b.disabled=!groups.some(g=>g.id===b.dataset.sevensFinals);
   b.setAttribute('aria-pressed',String(b.dataset.sevensFinals===finalsGroup));
  });
  byId('finals-date').textContent=dateLabel(finals.date).toUpperCase();
  byId('finals-fixtures-date').textContent=dateLabel(finals.date)+(finals.venue?' · '+finals.venue:' · Venue TBC');
  if(!group){
   byId('finals-caption').textContent='Finals allocation to be confirmed.';
   renderTable(byId('sevens-finals-table'),[]);
   renderFixtures(byId('sevens-finals-fixtures'),[],'Match schedule TBC.');
   return;
  }
  byId('finals-heading').textContent=group.name;
  byId('finals-fixtures-kicker').textContent=group.name.toUpperCase();
  const fixtures=(finals.fixtures||[]).filter(f=>f.group===group.id||(!f.group&&group.teams.includes(f.home)&&group.teams.includes(f.away)));
  const published=group.standings?.length?group.standings:null;
  const scoresRecorded=fixtures.some(f=>f.status==='completed'&&Number.isInteger(f.home_score)&&Number.isInteger(f.away_score));
  // Only published standings determine rank/points. If scores arrive first, show the recorded W/D/L and goals without assuming points or tie-breaks.
  const rows=published||[...group.teams].sort((a,b)=>a.localeCompare(b,'en-GB')).map(name=>{
   const matches=fixtures.filter(f=>f.status==='completed'&&Number.isInteger(f.home_score)&&Number.isInteger(f.away_score)&&[f.home,f.away].includes(name));
   const scores=matches.map(f=>f.home===name?[f.home_score,f.away_score]:[f.away_score,f.home_score]);
   return {name,position:null,played:scores.length,won:scores.filter(s=>s[0]>s[1]).length,drawn:scores.filter(s=>s[0]===s[1]).length,lost:scores.filter(s=>s[0]<s[1]).length,goals_for:scores.reduce((n,s)=>n+s[0],0),goals_against:scores.reduce((n,s)=>n+s[1],0),points:scoresRecorded?null:0};
  });
  byId('finals-caption').textContent=published?'Published finals standings.':scoresRecorded?'Recorded results · positions and points awaiting published standings.':'Awaiting first results.';
  renderTable(byId('sevens-finals-table'),rows);
  renderFixtures(byId('sevens-finals-fixtures'),fixtures,'Match schedule TBC.');
 }
 function render(){
  const group=data.groups.find(g=>g.id===region),started=group.standings.some(t=>t.played>0);
  byId('group-heading').textContent=group.name+' group';
  byId('table-caption').textContent=started?'Published regional standings.':'Teams are unranked until results are recorded.';
  byId('fixtures-kicker').textContent=group.name.toUpperCase()+' · '+group.fixtures.length+' FIXTURES';
  byId('fixtures-date').textContent=dateLabel(data.regional_date);
  renderTable(byId('sevens-table'),group.standings.map((t,i)=>({...t,position:started?t.position??i+1:null})));
  const newburyButton=document.querySelector('[data-sevens-filter="newbury"]');newburyButton.disabled=!group.standings.some(t=>t.name==='Newbury');
  if(newburyButton.disabled)filter='all';
  document.querySelectorAll('[data-sevens-region]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sevensRegion===region)));
  document.querySelectorAll('[data-sevens-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sevensFilter===filter)));
  renderFixtures(byId('sevens-fixtures'),group.fixtures.filter(f=>filter==='all'||[f.home,f.away].includes('Newbury')),'No fixtures recorded.');
 }
 document.querySelectorAll('[data-sevens-region]').forEach(b=>b.addEventListener('click',()=>{if(!data)return;region=b.dataset.sevensRegion;filter='all';render();}));
 document.querySelectorAll('[data-sevens-filter]').forEach(b=>b.addEventListener('click',()=>{if(!data)return;filter=b.dataset.sevensFilter;render();}));
 document.querySelectorAll('[data-sevens-finals]').forEach(b=>b.addEventListener('click',()=>{if(!data)return;finalsGroup=b.dataset.sevensFinals;renderFinals();}));
 fetch('data.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Unavailable');return r.json();}).then(d=>{data=d;renderFinals();render();}).catch(()=>{byId('finals-caption').textContent='Standings could not be loaded. Please refresh.';byId('sevens-fixtures').textContent='The Sevens fixtures could not be loaded. Please refresh the page.';});
})();
