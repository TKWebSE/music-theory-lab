const $=id=>document.getElementById(id)
const names=['ド','ド♯','レ','ミ♭','ミ','ファ','ファ♯','ソ','ソ♯','ラ','ラ♯','シ']
const scale=[0,2,4,5,7,9,11,12,14,16,17,19,21,23]
const degrees=['I','ii','iii','IV','V','vi','vii°']
const chords=['C','Dm','Em','F','G','Am','Bdim']
const lessons=['音程の聴き比べ','三和音の聴き比べ','ダイアトニックコード']
const details=['長3度と短3度の距離を聴こう。','ド・ミ・ソの真ん中を半音下げよう。','ハ長調の7つの和音をつなごう。']
const key='music-lab-v1'
let state={support:true,tries:0,hits:0,miss:[],q:null}
try{Object.assign(state,JSON.parse(localStorage.getItem(key)))}catch{}
let volatile=false
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{volatile=true}}
let page='home',minor=0,selected=0,sequence=[],heard=false,feedback=null,ctx,voices=[],timers=[],epoch=0
const triad=i=>[scale[i],scale[i+2],scale[i+4]]
const notes=(unit,v)=>unit===0?[0,v?3:4]:[0,v?3:4,7]
const label=(unit,v)=>unit===0?(v?'短3度':'長3度'):(v?'短三和音':'長三和音')
const btn=(action,title,style='',disabled=false)=>`<button data-action="${action}" class="${style}" ${disabled?'disabled':''}>${title}</button>`
const mascot=m=>state.support?`<img src="assets/hoshiguga/${m}.png" alt="しおり" onerror="this.hidden=true">`:''
const coach=(msg,m='idle')=>state.support?`<aside class="coach">${mascot(m)}<div><strong>しおり</strong>${msg}</div></aside>`:''
function stop(){
 epoch++
 for(const v of voices)try{v.stop()}catch{}
 voices=[]
 timers.forEach(clearTimeout)
 timers=[]
 document.querySelectorAll('.now').forEach(e=>e.classList.remove('now'))
}
async function play(groups,step=0,question=false,progress=false){
 stop()
 const token=epoch
 $('notice').textContent=''
 try{
  ctx??=new AudioContext()
  await ctx.resume()
  if(token!==epoch)return
  if(ctx.state!=='running')throw Error()
  const start=ctx.currentTime+.03
  groups.forEach((group,i)=>{
   const at=start+i*1.45
   group.forEach((n,j)=>{
    const t=at+j*step
    const osc=ctx.createOscillator(),gain=ctx.createGain()
    osc.type='triangle'
    osc.frequency.value=261.625565*2**(n/12)
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(.15,t+.018)
    gain.gain.exponentialRampToValueAtTime(.0001,t+(step ? .84 : 1.4))
    osc.connect(gain).connect(ctx.destination)
    osc.start(t);osc.stop(t+1.45);voices.push(osc)
   })
   if(progress)timers.push(setTimeout(()=>{
    document.querySelectorAll('.slots button').forEach((b,k)=>b.classList.toggle('now',i===k))
   },i*1450+30))
  })
  if(progress)timers.push(setTimeout(stop,groups.length*1450+40))
  if(question)timers.push(setTimeout(()=>{
   if(ctx.state!=='running')return
   heard=true
   document.querySelectorAll('[data-action^="answer"]').forEach(b=>b.disabled=false)
  },step*1000+.25*1000))
 }catch{
  stop()
  $('notice').textContent='音を再生できません。音声設定を確認して再試行してください。'
  if(question)$('notice').innerHTML+=btn('diagram','図解を見る')
 }
}
function diagram(ns){
 const y=n=>105-scale.indexOf(n===3?4:n)*7
 const keys=scale.slice(ns.at(-1)>12?4:0,(ns.at(-1)>12?4:0)+8)
 return `<svg viewBox="0 0 330 145" role="img" aria-label="ト音記号 ${ns.map(n=>names[n%12]).join(' ')}">
 ${[0,1,2,3,4].map(i=>`<path d="M15 ${y(4)-14*i}h300" stroke="#918aa7"/>`).join('')}
 <text x="22" y="${y(4)+15}" font-size="76" font-family="Segoe UI Symbol,serif">𝄞</text>
 ${ns.map((n,i)=>{
 const x=108+i*83,h=y(n)
 return `<g fill="#5c3abf">${n===0?`<path d="M${x-16} ${h}h32" stroke="black"/>`:''}
 ${n===3?`<text x="${x-24}" y="${h+4}" font-size="24">♭</text>`:''}
 <ellipse cx="${x}" cy="${h}" rx="9" ry="6" transform="rotate(-18 ${x} ${h})"/>
 <path d="M${x+(n>=11?-8:8)} ${h}v${n>=11?32:-32}" stroke="#5c3abf" stroke-width="2"/>
 <text x="${x}" y="136" text-anchor="middle">${names[n%12]}</text></g>`
 }).join('')}</svg>
 <div class="keys">${keys.map(n=>`<span class="${ns.includes(n)?'on':''}">${names[n%12]}</span>`).join('')}
 ${keys.map((n,i)=>keys[i+1]===n+2?`<span style="left:${(i+1)*12.5-4}%" class="black ${ns.includes(n+1)?'on':''}">${ns.includes(n+1)?names[(n+1)%12]:''}</span>`:'').join('')}</div>`
}
function home(){
 const resume=state.q
 return `<section class="hero"><div><small>✦　MUSIC THEORY LAB</small>
 <h1>${resume?'おかえり。続きから始めよう。':'耳で見つける、和音の色。'}</h1>
 <p>${resume?lessons[resume.unit]+' の未回答問題があります。':'たった半音で、響きはどう変わる？'}</p>
 ${btn(resume?'resume':'unit1',resume?'練習を再開　→':'▶　三和音を聴く','gold')}</div>${mascot('idle')}</section>
 <div class="row section"><h2>レッスン</h2>${btn('history','復習　'+state.miss.length+' 問')}</div>
 <div class="cards">${lessons.map((l,i)=>`<button class="card" data-action="unit${i}"><small>LESSON 0${i+1}</small><span class="icon">${['♫','C','IV'][i]}</span><h3>${l}</h3><p>${details[i]}</p><span class="link">${i===2?'実験する':'聴き比べる'}　→</span></button>`).join('')}</div>`
}
const controls=()=>btn('play','▶ 再生','primary')+btn('stop','■ 停止')
function lesson(u){
 const current=notes(u,minor)
 return `<small>LESSON 0${u+1}</small><h1>${lessons[u]}</h1><div class="split"><article>
 <h2>${label(u,minor)} ${u?(minor?'・ Cm':'・ C'):''}</h2>
 <p>ドから${minor?'ミ♭まで半音3つで短3度':'ミまで半音4つで長3度'}。${u?'ソはそのままにして、真ん中の音を変えてみよう。':'2つの音の距離を音程と呼びます。'}</p>
 <div class="row">${[0,1].map(i=>btn('variant'+i,u?(i?'Cm　ミ♭':'C　ミ'):label(u,i),i===minor?'active':'')).join('')}</div>
 <p class="row">${controls()}</p>${btn('quiz'+u,'耳だけで挑戦　→')}</article><article>${diagram(current)}</article></div>
 ${coach('切り替えると音が鳴るよ。どんな違いが聞こえるかな？')}`
}
function lab(){
 const ns=triad(selected)
 return `<small>LESSON 03　 /　 C MAJOR</small><h1>ダイアトニックコード</h1>
 <p>ドレミファソラシから、ひとつおきに3音を重ねてみよう。</p>
 <div class="chords">${chords.map((n,i)=>btn('chord'+i,n+'<span>'+degrees[i]+'</span>',selected===i?'active':'')).join('')}</div>
 <div class="split"><article><h2>${chords[selected]}　·　${degrees[selected]}</h2>
 <p>${ns.map(n=>names[n%12]).join('　＋　')}</p>
 <div class="row">${btn('play','▶ 和音','primary')}${btn('arp','▶ ひとつずつ')}${btn('stop','■ 停止')}</div><br>
 ${btn('add','＋ 進行に追加','',sequence.length>=4)}</article><article>${diagram(ns)}</article></div>
 <article><div class="row"><h2>コード進行</h2>${btn('sample','例を入れる')}</div>最大4つ。追加した和音を押すと削除できます。
 <div class="slots">${Array.from({length:4},(_,i)=>btn('remove'+i,i<sequence.length?chords[sequence[i]]+' · '+degrees[sequence[i]]+' ×':'—','',i>=sequence.length)).join('')}</div>
 <div class="row">${btn('sequence','▶ 進行を再生','primary',!sequence.length)}${btn('stop','■ 停止')}</div></article>`
}
function quiz(){
 const q=feedback||state.q
 const u=q.unit
 return `<article class="quiz"><small>${q.review?'復習':'聴音'}　/　${u?'三和音':'音程'}</small>
 <h1>${feedback?(q.ok?'正解！':'もう一度聴いてみよう'):'どちらに聞こえる？'}</h1>
 <div class="row">${controls()}</div>
 ${feedback?`<p>答えは${label(u,q.v)}。ドから${q.v?'ミ♭まで半音3つ':'ミまで半音4つ'}です。</p>
 ${diagram(notes(u,q.v))}
 ${coach(q.ok?'聴き分けられたね！':'ミとミ♭を聴き比べてみよう。',q.ok?'correct':'hint')}
 <div class="row">${btn('compare','聴き比べる')}${btn('retry','同じ問題に再挑戦')}${btn('next','次の問題','primary')}${btn('history','結果を見る')}</div>`:
 `<p>再生してから答えてください。何度でも聴き直せます。</p>
 <div class="row">${[0,1].map(i=>btn('answer'+i,label(u,i),'',!heard)).join('')}</div>${coach('焦らず、耳を澄ませてみよう。')}`}
 ${btn('unit'+u,'聴き比べに戻る')}</article>`
}
function historyPage(){
 return `<h1>学習記録</h1><article><small>初回正答数</small><h2>${state.hits} / ${state.tries} 問</h2>
 <p>再挑戦と復習は初回の成績に含みません。</p>
 <h2>復習　${state.miss.length} 問</h2>
 <div class="row">${state.miss.map((q,i)=>btn('review'+i,lessons[q.unit]+' '+(i+1)+' →')).join('')||'いま復習する問題はありません。'}</div>
 <br>${btn('home','レッスン一覧へ')}</article>`
}
function render(){
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.go===(['lab','history'].includes(page)?page:'home')))
 $('main').innerHTML=(page==='home'?home():page==='lab'?lab():page==='history'?historyPage():page==='quiz'?quiz():lesson(+page.at(-1)))+
 '<div role="alert" id="notice"></div>'+(volatile?'保存できないため、この画面を閉じると記録が消えます。':'')
}
function go(p){
 stop();page=p;heard=false;render();window.scrollTo(0,0)
}
function start(q){
 if(state.q&&state.q.id!==q.id&&!confirm('未回答の問題を置き換えますか？'))return
 state.q=q;feedback=null;save();go('quiz')
}
function fresh(unit){return {unit,id:Date.now(),v:Math.floor(Math.random()*2)}}
function answer(i){
 if(!heard||!state.q)return
 const q=state.q,ok=q.v===i
 if(!q.review){state.tries++;if(ok)state.hits++}
 if(ok)state.miss=state.miss.filter(r=>r.id!==q.id)
 else if(!state.miss.some(r=>r.id===q.id))state.miss.push(q)
 feedback={...q,ok};state.q=null;save();go('quiz')
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const a=b.dataset.action
 if(b.dataset.go)return go(b.dataset.go)
 if(!a)return
 const i=Number(a.at(-1))
 if(a==='home'||a==='history')return go(a)
 if(a.startsWith('unit')){minor=0;return go(i===2?'lab':a)}
 if(a==='stop')return stop()
 if(a.startsWith('variant')){minor=i;render();return play([notes(+page.at(-1),i)],page==='unit0' ? .65 : 0)}
 if(a.startsWith('chord')){selected=i;render();return play([triad(i)])}
 if(a==='play'){
  if(page==='quiz'){
   const q=feedback||state.q
   return play([notes(q.unit,q.v)],q.unit ? 0 : .65,!feedback)
  }
  return page==='lab'?play([triad(selected)]):play([notes(+page.at(-1),minor)],page==='unit0' ? .65 : 0)
 }
 if(a==='arp')return play([triad(selected)],.42)
 if(a==='sequence')return play(sequence.map(triad),0,false,true)
 if(a.startsWith('quiz'))return state.q?.unit===i?start(state.q):start(fresh(i))
 if(a==='resume')return start(state.q)
 if(a==='diagram')return go('unit'+state.q.unit)
 if(a.startsWith('answer'))return answer(i)
 if(a.startsWith('review'))return start({...state.miss[i],review:true})
 if(a==='retry')return start({...feedback,review:true})
 if(a==='compare'){const q=feedback;minor=q.v;go('unit'+q.unit);$('main').insertAdjacentHTML('beforeend',btn('retry','同じ問題に戻る','primary'));return}
 if(a==='next')return start(fresh(feedback.unit))
 stop()
 if(a==='sample')sequence=[3,4,2,5]
 if(a==='add'&&sequence.length<4)sequence.push(selected)
 if(a.startsWith('remove'))sequence.splice(i,1)
 render()
})
$('settings').onclick=()=>{stop();$('support').checked=state.support;$('prefs').showModal()}
$('support').onchange=e=>{state.support=e.target.checked;save();render()}
$('closePrefs').onclick=()=>$('prefs').close()
$('reset').onclick=()=>{
 if(!confirm('成績・未回答の問題・復習履歴を消去しますか？'))return
 Object.assign(state,{tries:0,hits:0,miss:[],q:null});feedback=null;save();$('prefs').close();go('home')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.addEventListener('pagehide',stop)
render()
