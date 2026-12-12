(function competitionDemo() {
  'use strict';
  const root = document.querySelector('[data-competition-demo]');
  if (!root) return;
  const fi = document.documentElement.lang === 'fi';
  const t = (a,b) => fi ? a : b;
  const clubs = ['Kajo Dojo','Kuparikaari','Usva Dojo','Kide Tatami'];
  const names = ['Aava Kajo','Ilta Virta','Säde Puro','Ruska Kanto','Valo Kide','Aamu Silta','Kaisla Havu','Tuuli Loimu'];
  const clubOf = i => clubs[i % 4];
  const rounds = [[0,3],[1,2],[3,1],[2,3],[0,1],[0,2]];
  const matches = rounds.flatMap(([a,b], r) => [0,1].map(m => {
    const white = a+4*m, blue = b+4*m;
    const winner = (r+m)%3===1 ? blue : white;
    return {white,blue,winner,mat:m+1,number:101+r*2+m,winningScore:(r+m)%3===0?'010':'100'};
  }));
  const tabs = {queue:t('Ottelujono','Queue'),coach:t('Valmentaja','Coach'),athlete:t('Judokat','Judoka'),results:t('Tulokset','Results')};
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let tab='queue', mat=1, club=clubs[0], query='', follow=0;
  let completed=2, paused=true, onScreen=false, timer;
  const panel=root.querySelector('.desk-panel'), controls=root.querySelector('.desk-controls');
  const btn = (act,label) => `<button type="button" data-do="${act}">${label}</button>`;
  root.querySelector('.desk-tabs').innerHTML=Object.entries(tabs).map(([k,v])=>btn('tab-'+k,v)).join('');
  controls.innerHTML=btn('pause',t('Tauko','Pause'))+btn('advance',t('Seuraava kierros','Next round'))+btn('reset',t('Alusta','Restart'));
  const following=document.createElement('p');
  following.className='following';
  following.setAttribute('role','status');
  root.querySelector('.desk-tabs').after(following);
  const allDone=()=>completed===matches.length;
  const contains=(m,i)=>m.white===i||m.blue===i;
  const normalize=s=>s.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  function filterOptions() {
    if(tab==='queue') return `<label>Tatami <select data-filter="mat">${[0,1,2].map(n=>`<option value="${n}" ${n===mat?'selected':''}>${n?'Tatami '+n:t('Kaikki','All')}</option>`).join('')}</select></label>`;
    if(tab==='coach') return `<label>${t('Seura','Club')} <select data-filter="club">${clubs.map(c=>`<option value="${c}" ${c===club?'selected':''}>${c}</option>`).join('')}</select></label>`;
    if(tab==='athlete') return `<label>${t('Nimi tai seura','Name or club')} <input type="search" data-filter="athlete" placeholder="${t('Esim. Aava Kajo','e.g. Aava Kajo')}" autocomplete="off"></label>`;
    return '';
  }
  function fighter(i,number){
    const active = i === follow;
    const action = active ? t('Lopeta seuranta','Unfollow') : t('Seuraa','Follow');
    const key = 'pick-' + i + '-' + number;
    return `<button type="button" class="fighter" data-do="${key}" aria-label="${action} ${names[i]} · #${number}" aria-pressed="${active}">${names[i]}</button>`;
  }
  function fight(m,spot){
    const status=spot===0?t('Tatamilla','On the mat'):t('Jonossa','In queue')+' '+spot;
    return `<li class="fight ${contains(m,follow)?'is-followed':''} ${spot===0?'is-now':''}"><small>#${m.number} · ${status}</small><strong>${fighter(m.white,m.number)} <span aria-hidden="true">/</span> ${fighter(m.blue,m.number)}</strong></li>`;
  }
  function schedule(remaining){
    const selected=[1,2].filter(n=>tab!=='queue'||!mat||mat===n);
    return `<div class="mat-grid">${selected.map(n=>{
      const list=remaining.filter(m=>m.mat===n).map((m,index)=>({m,index})).filter(({m})=>tab!=='coach'||clubOf(m.white)===club||clubOf(m.blue)===club);
      return `<section class="mat-group"><h4>Tatami ${n}</h4>${list.length?`<ol>${list.map(({m,index})=>fight(m,index)).join('')}</ol>`:`<p>${t('Ei tulevia otteluita.','No upcoming contests.')}</p>`}</section>`;
    }).join('')}</div>`;
  }
  function profile(remaining){
    const found=names.map((name,i)=>({name,i})).filter(({name,i})=>normalize(name+' '+clubOf(i)).includes(normalize(query)));
    let body='';
    if(follow!==null){
      const bouts=remaining.filter(m=>contains(m,follow));
      body=`<section class="event-list"><small>${t('Seurannassa','Following')}</small><div class="athlete-line"><h4>${names[follow]}</h4>${btn('unfollow',t('Lopeta seuranta','Unfollow'))}</div>${bouts.length?`<ol>${bouts.map(m=>{
        const position=remaining.filter(x=>x.mat===m.mat).indexOf(m);
        return `<li class="fight"><small>Tatami ${m.mat} · #${m.number} · ${position===0?t('Tatamilla','On the mat'):t('Jonossa','In queue')+' '+position}</small><strong>${t('Vastustaja','Opponent')} · ${names[m.white===follow?m.blue:m.white]}</strong><small>${m.white===follow?t('Valkoinen','White'):t('Sininen','Blue')}</small></li>`;
      }).join('')}</ol>`:`<p>${t('Kaikki ottelut käyty.','All contests completed.')}</p>`}</section>`;
    }
    return `<div class="mat-grid">${body}<section class="event-list"><h4>${t('Hakutulokset','Search results')}</h4>${found.map(({name,i})=>`<div class="athlete-line"><span>${name}<br><small>${clubOf(i)}</small></span>${i===follow?`<small>${t('Seurannassa','Following')}</small>`:btn('follow-'+i,t('Seuraa','Follow')+`<span class="sr-only"> ${name}</span>`)}</div>`).join('')||`<p>${t('Ei osumia tällä haulla.','No matches for this search.')}</p>`}</section></div>`;
  }
  function results(){
    const history=matches.slice(0,completed);
    const points=names.map((name,i)=>({name,i,wins:history.filter(m=>m.winner===i).length}));
    return `<div class="mat-grid"><section class="event-list"><h4>${t('Päättyneet ottelut','Completed contests')}</h4><ol>${history.slice().reverse().map(m=>`<li class="fight"><small>Tatami ${m.mat} · #${m.number}</small><strong>${names[m.white]} / ${names[m.blue]}</strong><span>${t('Voittaja','Winner')} · ${names[m.winner]} · ${m.winningScore}</span></li>`).join('')}</ol></section><section class="event-list"><h4>${t('Voitot sarjoittain','Wins by division')}</h4>${[0,1].map(g=>`<h5>${t('Sarja','Division')} ${g===0?'A':'B'}</h5>${points.slice(g*4,g*4+4).sort((a,b)=>b.wins-a.wins||a.i-b.i).map(r=>`<div class="result-line"><span>${r.name}</span><b>${r.wins}</b></div>`).join('')}`).join('')}</section></div>`;
  }
  function drawBody(){
    const body=panel.querySelector('[data-body]');
    const focused=body.contains(document.activeElement)?document.activeElement.dataset.do:'';
    const remaining=matches.slice(completed);
    following.hidden=follow===null;
    if(follow!==null){
      const upcoming=remaining.find(m=>contains(m,follow));
      let label=t('Kaikki ottelut käyty','All contests completed');
      if(upcoming){
        const position=remaining.filter(m=>m.mat===upcoming.mat).indexOf(upcoming);
        label='Tatami '+upcoming.mat+' · '+(position?t('Jonossa ','In queue ')+position:t('Tatamilla','On the mat'));
      }
      const text=t('Seurannassa · ','Following · ')+names[follow]+' · '+label;
      if(following.textContent!==text)following.textContent=text;
    }
    body.innerHTML=tab==='athlete'?profile(remaining):tab==='results'?results():schedule(remaining);
    if(focused) (Array.from(body.querySelectorAll('button')).find(b=>b.dataset.do===focused)||body.querySelector('button')||root.querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
  }
  function changeView(){
    root.querySelectorAll('.desk-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.do==='tab-'+tab)));
    panel.innerHTML=`<div class="desk-tools">${filterOptions()}</div><div class="fresh" data-body></div>`;
    if(tab==='athlete') panel.querySelector('input').value=query;
    drawBody();
  }
  function clock(){
    clearTimeout(timer);
    if(!paused&&onScreen&&!document.hidden&&!allDone())timer=setTimeout(advance,16000);
    root.classList.toggle('is-running',!paused&&onScreen&&!document.hidden&&!allDone());
    root.querySelector('.demo-state').textContent=allDone()?t('Kilpailu päättynyt','Event finished'):paused?t('Pysäytetty','Paused'):t('Kisa käynnissä','Event in progress');
    const pause=controls.querySelector('[data-do=pause]');
    pause.textContent=paused?t('Jatka','Resume'):t('Tauko','Pause');
    pause.disabled=allDone();
    controls.querySelector('[data-do=advance]').disabled=allDone();
    root.querySelector('.desk-progress').value=completed;
    root.querySelector('[data-count]').textContent=completed+' / '+matches.length+' '+t('ottelua käyty','contests finished');
  }
  function advance(){
    // One result per mat keeps both queues in step.
    if(!allDone())completed=Math.min(matches.length,completed+2);
    drawBody();clock();
  }
  root.addEventListener('click',e=>{
    const button=e.target.closest('button[data-do]');
    if(!button||button.disabled)return;
    const act=button.dataset.do;
    if(act.startsWith('tab-')){tab=act.slice(4);changeView();return;}
    if(act.startsWith('pick-')){
      const athlete=Number(act.split('-')[1]);
      follow=follow===athlete?null:athlete;
      drawBody();
      return;
    }
    if(act.startsWith('follow-')){follow=Number(act.slice(7));drawBody();return;}
    if(act==='unfollow'){follow=null;drawBody();return;}
    if(act==='advance'){paused=true;advance();return;}
    if(act==='pause')paused=!paused;
    if(act==='reset'){completed=2;tab='queue';mat=1;club=clubs[0];query='';follow=0;paused=true;changeView();}
    clock();
  });
  root.addEventListener('change',e=>{
    if(e.target.dataset.filter==='mat')mat=Number(e.target.value);
    else if(e.target.dataset.filter==='club')club=e.target.value;
    else return;
    drawBody();
  });
  root.addEventListener('input',e=>{if(e.target.dataset.filter==='athlete'){query=e.target.value;drawBody();}});
  document.addEventListener('visibilitychange',clock);
  reduce.addEventListener?.('change',e=>{if(e.matches){paused=true;clock();}});
  changeView();clock();root.hidden=false;
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;clock();}).observe(root);
  else {onScreen=true;clock();}
})();
