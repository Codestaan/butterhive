/* Butterhive: Raft consensus simulator engine (by Antara) */
const did=k=>window.tourDid&&window.tourDid(k);
const N=5,HB=600,pos=[...Array(N)].map((_,i)=>{const a=(-90+72*i)*Math.PI/180;return[250+150*Math.cos(a),205+140*Math.sin(a)]});
let nodes,msgs,now,paused=false,part=false,evs,ctr,speed=1,loss=0,chaos=false,cz=0,stat;
const rnd=(a,b)=>a+Math.random()*(b-a);
function reset(){stat={el:0,sent:0,com:0};cz=0;now=0;msgs=[];evs=[];ctr=0;part=false;nodes=[...Array(N)].map((_,i)=>({id:i,role:'Follower',term:0,vote:null,log:[],commit:0,alive:true,votes:0,hb:0,ni:[],mi:[],timer:rnd(1500,3000)}));ev('Cluster started: 5 followers, term 0');document.getElementById('pt').textContent='Partition network'}
function ev(t){evs.push((now/1000).toFixed(1).padStart(5)+'s  '+t);if(evs.length>60)evs.shift()}
const grp=i=>part?(i<2?0:1):0;
function send(f,t,type,p){if(!nodes[f].alive||grp(f)!==grp(t))return;stat.sent++;if(Math.random()<loss/100)return;msgs.push({f,t,type,p,t0:now,d:rnd(350,500)})}
function rt(n){n.timer=rnd(1500,3000)}
function elect(n){stat.el++;n.term++;n.role='Candidate';n.vote=n.id;n.votes=1;rt(n);ev('N'+n.id+' timed out, starts election for term '+n.term);
const li=n.log.length,lt=li?n.log[li-1].term:0;for(let i=0;i<N;i++)if(i!==n.id)send(n.id,i,'RV',{term:n.term,li,lt})}
function lead(n){n.role='Leader';n.hb=0;n.ni=Array(N).fill(n.log.length);n.mi=Array(N).fill(0);ev('N'+n.id+' wins majority and becomes LEADER (term '+n.term+')');beat(n)}
function beat(n){n.hb=HB;for(let i=0;i<N;i++)if(i!==n.id){const pi=n.ni[i];send(n.id,i,'AE',{term:n.term,pi,pt:pi?n.log[pi-1].term:0,en:n.log.slice(pi),lc:n.commit})}}
function recv(m){const n=nodes[m.t],p=m.p;
if(p.term>n.term){n.term=p.term;n.role='Follower';n.vote=null}
if(m.type==='RV'){const lt=n.log.length?n.log[n.log.length-1].term:0;
const ok=p.term===n.term&&(n.vote===null||n.vote===m.f)&&(p.lt>lt||(p.lt===lt&&p.li>=n.log.length));
if(ok){n.vote=m.f;rt(n)}send(n.id,m.f,'R',{term:n.term,kind:'v',ok})}
else if(m.type==='AE'){if(p.term<n.term){send(n.id,m.f,'R',{term:n.term,kind:'a',ok:false});return}
n.role='Follower';rt(n);
if(p.pi>0&&(n.log.length<p.pi||n.log[p.pi-1].term!==p.pt)){send(n.id,m.f,'R',{term:n.term,kind:'a',ok:false});return}
p.en.forEach((e,k)=>{const x=p.pi+k;if(n.log[x]&&n.log[x].term!==e.term)n.log.length=x;if(!n.log[x])n.log.push(e)});
n.commit=Math.max(n.commit,Math.min(p.lc,p.pi+p.en.length));
send(n.id,m.f,'R',{term:n.term,kind:'a',ok:true,mi:p.pi+p.en.length})}
else if(m.type==='R'&&p.term===n.term){
if(p.kind==='v'&&n.role==='Candidate'&&p.ok){if(++n.votes>N/2)lead(n)}
if(p.kind==='a'&&n.role==='Leader'){if(p.ok){n.mi[m.f]=p.mi;n.ni[m.f]=p.mi;
for(let k=n.log.length;k>n.commit;k--){if(n.log[k-1].term===n.term&&1+n.mi.filter((v,i)=>i!==n.id&&v>=k).length>N/2){stat.com+=k-n.commit;n.commit=k;ev('N'+n.id+' commits entry #'+k+' (majority replicated)');break}}}
else n.ni[m.f]=Math.max(0,n.ni[m.f]-1)}}}
function step(dt){now+=dt;
if(chaos){if((cz-=dt)<=0){cz=rnd(2500,5000);const v=nodes[Math.floor(Math.random()*N)];if(v.alive&&nodes.filter(x=>!x.alive).length<2){v.alive=false;v.role='Follower';ev('CHAOS: N'+v.id+' crashed')}else if(!v.alive){v.alive=true;v.role='Follower';rt(v);ev('CHAOS: N'+v.id+' restarted')}}
if(Math.random()<dt/2500)write()}
for(const n of nodes){if(!n.alive)continue;
if(n.role==='Leader'){if((n.hb-=dt)<=0)beat(n)}else if((n.timer-=dt)<=0)elect(n)}
const due=msgs.filter(m=>now>=m.t0+m.d);msgs=msgs.filter(m=>now<m.t0+m.d);
due.forEach(m=>{if(nodes[m.t].alive&&grp(m.f)===grp(m.t))recv(m)})}
function write(){const l=nodes.filter(n=>n.alive&&n.role==='Leader').sort((a,b)=>b.term-a.term)[0];
if(!l){ev('Client write failed: no leader available');return}
const c='abc'[ctr%3]+'='+(++ctr);l.log.push({term:l.term,cmd:c});ev('Client sends "'+c+'" to leader N'+l.id);did('write')}
const col=n=>!n.alive?'var(--d)':n.role==='Leader'?'var(--l)':n.role==='Candidate'?'var(--c)':'var(--f)';
const kv=n=>{const o={};n.log.slice(0,n.commit).forEach(e=>{const[k,v]=e.cmd.split('=');o[k]=v});return Object.entries(o).map(([k,v])=>k+':'+v).join(' ')};
function draw(){let s='';
if(part)s+='<line x1="60" y1="150" x2="440" y2="290" stroke="var(--d)" stroke-dasharray="6 5" stroke-width="2"/><text x="250" y="222" text-anchor="middle" font-size="11" style="fill:var(--d)">network partition</text>';
for(let i=0;i<N;i++)for(let j=i+1;j<N;j++)if(grp(i)===grp(j))s+=`<line x1="${pos[i][0]}" y1="${pos[i][1]}" x2="${pos[j][0]}" y2="${pos[j][1]}" stroke="var(--bd)"/>`;
for(const m of msgs){const k=Math.min(1,(now-m.t0)/m.d),a=pos[m.f],b=pos[m.t];
const c=m.type==='RV'?'#7aa2ff':m.type==='AE'?'#e8b44c':'#8a90ab';
s+=`<circle cx="${a[0]+(b[0]-a[0])*k}" cy="${a[1]+(b[1]-a[1])*k}" r="${m.type==='R'?3:5}" fill="${c}"/>`}
nodes.forEach((n,i)=>{const[x,y]=pos[i];
s+=`<g data-i="${i}" style="cursor:pointer" opacity="${n.alive?1:.45}"><circle cx="${x}" cy="${y}" r="34" fill="${col(n)}" ${n.role==='Leader'&&n.alive?'stroke="var(--fg)" stroke-width="3"':''}/>
<text x="${x}" y="${y-2}" text-anchor="middle" font-size="15" font-weight="600" style="fill:#fff">N${i}</text>
<text x="${x}" y="${y+14}" text-anchor="middle" font-size="11" style="fill:#fff">term ${n.term}</text>
<text x="${x}" y="${y+52}" text-anchor="middle" font-size="11">${n.alive?n.role:'Crashed'}</text></g>`});
document.getElementById('c').innerHTML=s;
document.getElementById('lg').innerHTML='<b style="font-size:12px;color:var(--mut)">Replicated logs (outlined = committed, number = term; right side = applied key-value state)</b>'+nodes.map(n=>`<div class="row"><b>N${n.id} ${n.alive?n.role:'crashed'}</b>${n.log.map((e,i)=>`<i class="b ${i<n.commit?'c':''}" style="background:hsl(${e.term*67%360} 60% 45%)">${e.term}</i>`).join('')}<span style="margin-left:auto;font-size:11px;color:var(--mut)">${kv(n)}</span></div>`).join('');
const e=document.getElementById('ev'),bot=e.scrollTop+e.clientHeight>=e.scrollHeight-8;
e.textContent=evs.slice(-40).join('\n');e.style.whiteSpace='pre';if(bot)e.scrollTop=e.scrollHeight;
const L=nodes.filter(n=>n.alive&&n.role==='Leader');
const lt={};let safe=true;L.forEach(n=>{if(lt[n.term])safe=false;lt[n.term]=1});
for(const a of nodes)for(const b of nodes){const m=Math.min(a.commit,b.commit);for(let i=0;i<m;i++)if(a.log[i].term!==b.log[i].term||a.log[i].cmd!==b.log[i].cmd)safe=false}
document.getElementById('mt').innerHTML=`Safety invariants (one leader per term, committed logs agree): <b style="color:${safe?'var(--l)':'var(--d)'}">${safe?'✓ hold':'✗ VIOLATED'}</b><br>Elections ${stat.el} · messages sent ${stat.sent} · entries committed ${stat.com}`;
document.getElementById('st').textContent=L.length?'Leader: N'+L[0].id+' · term '+L[0].term:'No leader'}
document.getElementById('c').addEventListener('click',e=>{const g=e.target.closest('[data-i]');if(!g)return;const n=nodes[+g.dataset.i];
n.alive=!n.alive;if(n.alive){n.role='Follower';rt(n);ev('N'+n.id+' restarted as follower')}else{n.role='Follower';ev('N'+n.id+' CRASHED');did('crash')}});
document.getElementById('pp').onclick=e=>{paused=!paused;e.target.textContent=paused?'Resume':'Pause'};
document.getElementById('w').onclick=write;
document.getElementById('pt').onclick=e=>{part=!part;msgs=[];e.target.textContent=part?'Heal network':'Partition network';ev(part?'Network split: {N0,N1} | {N2,N3,N4}':'Network healed');if(part)did('part')};
document.getElementById('rs').onclick=reset;
document.getElementById('sp').oninput=e=>speed=+e.target.value;
document.getElementById('ch').onclick=e=>{chaos=!chaos;e.target.textContent='Chaos mode: '+(chaos?'on':'off');ev(chaos?'Chaos mode ON: random crashes and client writes':'Chaos mode OFF');if(chaos)did('chaos')};
document.getElementById('lo').oninput=e=>{loss=+e.target.value;document.getElementById('lov').textContent=loss+'%'};
document.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.key==='w')write();if(e.key===' '){e.preventDefault();document.getElementById('pp').click()}});
let last=performance.now();reset();
(function loop(t){const dt=Math.min(50,t-last)*speed;last=t;if(!paused)step(dt);draw();requestAnimationFrame(loop)})(last);
