const $=s=>document.querySelector(s);
const app=$('#app');
const hint=(arr)=>`<div class="hints">${arr.map(a=>`<span>${a[0]}<span class="key">${a[1]}</span></span>`).join('')}</div>`;
const S={nav:0,ui:0,sub:1,br:30,step:0,f:0,priv:0,terms:0,seen:[0,0]};
const opts={
 nav:{t:'Navigation Experience',o:[['Minimap (Dynamic)','Minimap displays dynamically or on demand.'],['Minimap & Compass (Dynamic)','Compass and minimap display dynamically or on demand.'],['Minimap Always On','Minimap remains visible at all times.']]},
 ui:{t:'UI Text Size',o:[['Small (Default)','Text and icons are balanced in size.'],['Medium','Text and icons are slightly larger.'],['Large','Text and icons are large.'],['Extra Large','Text and icons are largest.']]},
 sub:{t:'Subtitles',o:[['Off','Subtitles are hidden.'],['Small (Default)','More options available in the Settings menu.'],['Medium','More options available in the Settings menu.'],['Large','More options available in the Settings menu.']]}};
const steps=['nav','ui','sub','br','fin','legal','terms','done'];
const legal=[['Copyright','This game name, logos, characters and artwork are the property of their respective owners. All rights reserved.','This site is an independent project and is unaffiliated with the original rights holders.'],
['Photosensitivity Health Warning','IMPORTANT HEALTH WARNING: READ BEFORE PLAYING','A very small percentage of individuals may experience epileptic seizures when exposed to certain light patterns or flashing lights, including some of the visual effects that appear in certain video games. Symptoms may even be experienced by individuals with no history of epilepsy or photosensitivity.','If you or anyone in your family have an epileptic or photosensitivity condition, please consult your physician before playing.','If you experience any of the following symptoms while playing, immediately discontinue use and consult your physician before resuming play: dizziness, altered vision, eye or muscle twitches, loss of awareness, disorientation, any involuntary movement, or convulsions.']];
function render(){
 const s=steps[S.step];let h='';
 if(opts[s]){const o=opts[s],i=S[s],n=o.o.length;
  app.className='purple';
  h=`<div class="center"><h1>${o.t}</h1><div class="sub"><span class="ar" data-d="-1">‹</span><span>${o.o[i][0]}</span><span class="ar" data-d="1">›</span></div><div class="dots">${o.o.map((_,j)=>`<i class="${j==i?'on':''}"></i>`).join('')}</div></div>`;
  if(s=='nav'){if(i>0)h+=`<div class="mini"><b>▲</b></div>`;else h+=`<div class="mini"><b>▲</b></div>`;if(i==1)h+=`<div class="comp"><span>S</span><span>W</span></div>`}
  h+=`<div class="note">${o.o[i][1]}</div>`+hint([['Continue','Enter'],['Back','Esc']]);
 }else if(s=='br'){app.className='gray';
  h=`<div class="panel"><h2>Brightness</h2><div class="slider"><div class="v">${S.br}</div>Brightness Level<div class="bar"><i style="width:${S.br/30*100}%"></i></div></div><p>Adjust the value until the symbol is barely visible.</p></div><div class="logo" style="filter:brightness(${(S.br/30).toFixed(2)})">R<span style="font-size:60px">☆</span></div>`+hint([['Adjust','← →'],['Restore Default','R'],['Continue','Enter'],['Back','Esc']]);
  h=h.replace('.hints','.hints');
 }else if(s=='fin'){app.className='blue';
  h=`<div class="center fin"><h1>Finish Setup?</h1><p>The <b>controls</b> for this browser port use ↑ and ↓ to navigate and Enter ↵ to select.</p><p>The UI and subtitles are <b>customizable</b> to suit your preferences.</p><p>Explore settings <span class="key">F</span> before you begin, or press <span class="key">Enter</span> to continue.</p></div>`+hint([['Settings','F'],['Continue','Enter'],['Back','Esc']]);
 }else if(s=='legal'){app.className='purple';const f=S.f;const ready=S.seen[0]&&S.seen[1];
  const d=f<2?legal[f]:['Next','Continue to the next screen.'];
  h=`<div class="page"><h1>Legal Notices</h1><div class="cols"><div class="left">${legal.map((l,i)=>`<div class="item ${f==i?'sel':''}" data-i="${i}">${l[0]}</div>`).join('')}<div class="btn ${f==2?'sel':''} ${ready?'':'dis'}" data-i="2">Next <span>›</span></div></div><div class="right"><h2>${d[0]}</h2>${d.slice(1).map(p=>`<p>${p}</p>`).join('')}</div></div></div>`+hint([['Select','Enter'],['Back','Esc']]);
 }else if(s=='terms'){app.className='purple';const f=S.f,ok=S.priv&&S.terms;
  let r;if(f<2)r=['Privacy Policy','Last updated November 28, 2026','This policy describes how this site handles information when you use it. Your browser stores your preferred input method and any custom key bindings on this device.','Cloudflare Web Analytics provides aggregate site-usage and performance metrics. Cloudflare states that its analytics measurement does not use cookies or localStorage to track visitors.','Cloudflare delivers and protects this website and may process technical request information. It may use strictly necessary security cookies when needed. The cookie-notice choice is saved locally in your browser so the notice does not keep reappearing.'];
  else r=['Confirm','Confirm your selections to begin.'];
  h=`<div class="page"><h1>Terms &amp; Policies</h1><div class="cols"><div class="left"><div class="sec">Privacy Policy</div><div class="item ${f==0?'sel':''}" data-i="0"><span class="cb">${S.priv?'✓':''}</span>I acknowledge that I have read and understand the Privacy Policy.</div><div class="sec" style="margin-top:20px">Terms of Use</div><div class="item ${f==1?'sel':''}" data-i="1"><span class="cb">${S.terms?'✓':''}</span>I have read and agree to the Terms of Use.</div><div class="btn ${f==2?'sel':''} ${ok?'':'dis'}" data-i="2">Confirm <span>›</span></div></div><div class="right"><h2>${r[0]}</h2>${r.slice(1).map(p=>`<p>${p}</p>`).join('')}</div></div></div>`+hint([['Select','Enter'],['Back','Esc']]);
 }else{app.className='blue';h=`<div class="center"><h1>All Set</h1><p style="margin-top:14px">Setup complete. Press Esc to go back.</p></div>`}
 app.innerHTML=h;
 if(s=='done')window.onAllSet&&window.onAllSet();
}
function go(d){S.step=Math.max(0,Math.min(steps.length-1,S.step+d));S.f=0;if(steps[S.step]=='legal')S.seen=[1,0];render()}
function act(){const s=steps[S.step];
 if(s=='legal'){if(S.f<2){S.f++;S.seen=[1,1];render()}else go(1)}
 else if(s=='terms'){if(S.f==0){S.priv=1;S.f=1}else if(S.f==1){S.terms=1;S.f=2}else if(S.priv&&S.terms)return go(1);render()}
 else go(1)}
document.addEventListener('keydown',e=>{const s=steps[S.step],k=e.key;if(!window.__setupOn)return;
 if(k=='Escape'){go(-1);return}
 if(k=='Enter'){act();return}
 if(opts[s]&&(k=='ArrowLeft'||k=='ArrowRight')){const n=opts[s].o.length;S[s]=(S[s]+(k=='ArrowRight'?1:-1)+n)%n;render()}
 else if(s=='br'){if(k=='ArrowLeft')S.br=Math.max(0,S.br-1);if(k=='ArrowRight')S.br=Math.min(30,S.br+1);if(k.toLowerCase()=='r')S.br=30;render()}
 else if(s=='fin'&&k.toLowerCase()=='f'){S.step=0;render()}
 else if(s=='legal'||s=='terms'){if(k=='ArrowDown')S.f=Math.min(2,S.f+1);if(k=='ArrowUp')S.f=Math.max(0,S.f-1);if(s=='legal'&&S.f<2)S.seen[S.f]=1;render()}
});
app.addEventListener('click',e=>{const a=e.target.closest('.ar'),i=e.target.closest('[data-i]');const s=steps[S.step];
 if(a&&opts[s]){const n=opts[s].o.length;S[s]=(S[s]+ +a.dataset.d+n)%n;render()}
 else if(i){S.f=+i.dataset.i;if(s=='legal'&&S.f<2)S.seen[S.f]=1;act();}
 else if(s=='fin'||opts[s])act()});
render();

window.onAllSet=function(){
  if(window.__opening||window.__openingPending)return;
  window.__openingPending=true;
  // Start playback through the same recovery-aware path used for later segments.
  Promise.resolve(window.prepareOpeningSequence()).then(function(){
    if(steps[S.step]!=='done'||window.__opening)return;
    window.__opening=true;window.__setupOn=false;
    return window.startPreparedOpeningSequence().then(function(started){
      if(!started)throw new Error("The opening video could not start after the muted playback retry.");
    });
  }).catch(function(error){
    window.__opening=false;
    window.__openingPending=false;
    window.__setupOn=true;
    console.error('[Opening sequence not started]',error);
  });
};
window.showSetup=function(){window.__setupOn=true;S.step=0;render()};
