'use strict';
const el=id=>document.getElementById(id), statuses={todo:'未着手',draft:'下書き中',answered:'回答済み',reviewed:'復習済み'};
const key='ouj-study.notes.v1', ids=Object.keys(CATALOG).flatMap(y=>CATALOG[y].qs.map((_,i)=>y+'-'+(i+1)));
let records={}, year='2026', q=1, readonly=false;
const id=()=>year+'-'+q, empty=()=>({answer:'',notes:'',sourceMemo:'',stage:'todo'}), record=()=>records[id()]||empty();
const questionPdf=(y,n)=>CATALOG[y].pdf+'#page='+((y==='2026'&&n>=4)?3:2);
function txt(tag,str){const a=document.createElement(tag);a.textContent=str;return a}
function dataValid(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error();
 const out={};
 for(const [k,v] of Object.entries(data)){if(!ids.includes(k)||!v||!Object.hasOwn(statuses,v.stage)||typeof v.answer!=='string'||typeof v.notes!=='string'||v.answer.length>20000||v.notes.length>20000||(v.sourceMemo!==undefined&&(typeof v.sourceMemo!=='string'||v.sourceMemo.length>20000)))throw Error();out[k]={answer:v.answer,notes:v.notes,sourceMemo:v.sourceMemo||'',stage:v.stage};}return out;
}
try{const old=localStorage.getItem(key);if(old!==null)records=dataValid(JSON.parse(old));}catch{readonly=true}
function persist(){if(readonly){el('save').textContent='端末に保存できません。書き出しで保管してください。';return}try{localStorage.setItem(key,JSON.stringify(records));el('save').textContent='この端末に保存済み';}catch{el('save').textContent='保存できません。書き出しで保管してください。'}}
function makeBtn(label,pressed,on){const b=txt('button',label);b.setAttribute('aria-pressed',String(pressed));b.onclick=on;return b;}
function renderNav(){
 el('years').replaceChildren(...Object.keys(CATALOG).map(y=>makeBtn(y+'年度',y===year,()=>select(y,1))));
 el('questions').replaceChildren(...CATALOG[year].qs.map(([title],i)=>{const n=i+1,b=makeBtn('問'+n+'　'+title,n===q,()=>select(year,n));b.append(txt('small',statuses[(records[year+'-'+n]||empty()).stage]));return b;}));
 const stages=Object.values(records).map(e=>e.stage),done=stages.filter(s=>['answered','reviewed'].includes(s)).length;
 el('progress').value=done;el('progressText').textContent='回答済み以上 '+done+' / 25問';el('reviewText').textContent='うち復習済み '+stages.filter(s=>s==='reviewed').length+'問';
}
function addLink(parent,label,href){const a=txt('a',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';const p=txt('p','');p.append(a);parent.append(p)}
function modelLinks(){const p=el('external');p.replaceChildren();if(year==='2024')addLink(p,'個人による全5問の解答例・解説（note） ↗','https://note.com/tatsuyamatsuda/n/n47e0279c14c3');if(year==='2024'&&q===1)addLink(p,'同じ執筆者による問1の別解説 ↗','https://note.com/tatsuyamatsuda/n/n30becfc6d92b');if(year==='2020'&&q===2)addLink(p,'個人による解答例（600字超。構成の参考） ↗','https://note.com/robamimim/n/n8c6372043bb0');if(year==='2020'&&q===5)addLink(p,'個人ブログによる問5の解答例 ↗','https://clinicalpsy.hatenadiary.com/entry/2022/11/13/164620');el('externalDetails').hidden=!p.children.length;}

function showOriginal(){
 const view=el('originalView'), link=el('pdf');
 if(!el('original').open){view.replaceChildren();return;}
 const frame=view.firstElementChild;
 if(frame && frame.getAttribute('src')===link.href){frame.title=year+'年度 問'+q+' 放送大学の出題原文';return;}
 const next=document.createElement('iframe');next.title=year+'年度 問'+q+' 放送大学の出題原文';next.referrerPolicy='no-referrer';next.src=link.href;view.replaceChildren(next);
}
el('original').addEventListener('toggle',showOriginal);
function count(){const v=el('answer').value;const non=Array.from(v.replace(/[A-Za-zＡ-Ｚａ-ｚ\n\r]/gu,'')).length;const latin=(v.match(/[A-Za-zＡ-Ｚａ-ｚ]+/gu)||[]).reduce((a,s)=>a+Math.ceil(s.length/2),0);const n=non+latin;el('count').textContent=n+' / 600字（目安）';el('count').classList.toggle('warn',n>600);}
function select(y,n){year=y;q=n;try{localStorage.setItem(key+'.last',id())}catch{}const [title,body]=CATALOG[y].qs[n-1];el('questionTitle').textContent=title;el('questionMeta').textContent=y+'年度　/　問'+n;el('questionBody').textContent=body;el('pdf').href=questionPdf(y,n);showOriginal();const r=record();el('answer').value=r.answer;el('notes').value=r.notes;el('sourceMemo').value=r.sourceMemo||'';el('stage').value=r.stage;el('save').textContent=readonly?'端末保存を利用できません。':records[id()]?'この端末の記録':'この端末だけに保存';el('copyState').textContent='';el('copyFallback').hidden=true;count();renderNav();modelLinks();referenceAnswers.load(y,n);}
function edit(which){let r=record();r[which]=el(which).value;if(which==='answer'&&r.answer&&r.stage==='todo')r.stage='draft';records[id()]=r;el('stage').value=r.stage;persist();count();renderNav();}
['answer','notes','sourceMemo'].forEach(f=>el(f).addEventListener('input',()=>edit(f)));el('stage').onchange=()=>edit('stage');
el('copy').onclick=async()=>{const r=record(), [title,body]=CATALOG[year].qs[q-1];if(!r.answer.trim()){el('copyState').textContent='先に自分の答案を書いてください。';return}const prompt=[
'放送大学大学院・臨床心理学の記述練習です。まず公式PDFの該当する年度・問の原本を開き，設問の要求（指示語，指定数，条件，事例，文字数）を確認してください。',
'【年度・問】'+year+'年度 問'+q+'　'+title,
'【公式PDF（該当ページ）】'+questionPdf(year,q),
'【設問の要約】',body,
'要求の確認には要約よりも原本を優先してください。',
'【私の答案】',r.answer,
'【添削ルール】原本を読めた場合は，原本から必須の要求を整理し，答案が各要求に応えているか，知識の正確さ，論理，600字制限（英字2字で1マス）を確認してください。',
'原本を開けない・該当問が読めない場合は，必ず「設問の要求は未確認」と明記し，要求の充足・正誤の判定を保留し，原本の提示を依頼してください。学習ガイドから要求を推測せず，答案自体の論理など確認できる範囲の助言だけをしてください。資料やページ，設問を創作しないでください。',
'専門資料を未確認の場合はその旨を明記してください。正しいと確認できた箇所を一つ挙げ，必要な修正を優先順に二つまで示し，自分で書き直せる問いを一つください。公式の正答・点数・合否と称さないでください。'].join('\n');try{await navigator.clipboard.writeText(prompt);el('copyState').textContent='コピーしました。普段のAIに貼り付けてください。';}catch{el('copyFallback').hidden=false;el('copyFallback').value=prompt;el('copyFallback').select();el('copyState').textContent='次の欄を選択してコピーしてください。';}};
el('export').onclick=()=>{const blob=new Blob([JSON.stringify({format:'ouj-study-notes',version:1,records,lectures:lectureLibrary.backup()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='clinical-study-notes-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);el('backupState').textContent='バックアップを書き出しました。';};
el('import').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>4e6)throw Error();const raw=JSON.parse(await file.text());if(raw.format!=='ouj-study-notes'||raw.version!==1)throw Error();const verified=dataValid(raw.records);const lectures=raw.lectures===undefined?null:lectureLibrary.validateProgress(raw.lectures);if(!window.confirm('現在のノートを，バックアップの'+Object.keys(verified).length+'問分の記録で置き換えますか？'))return;if(lectures!==null)lectureLibrary.restore(lectures);localStorage.setItem(key,JSON.stringify(verified));records=verified;readonly=false;select(year,q);el('backupState').textContent='ノートを復元しました。';}catch{el('backupState').textContent='復元できません。元のノートは変えていません。';}finally{e.target.value='';}};
el('related').onclick=()=>select('2020',5);el('transcript').replaceChildren(...LESSON.text.split('\n\n').map(s=>txt('p',s)));el('practice').textContent=LESSON.practice;el('model').textContent=LESSON.model;
function sound(){let host=el('playback');if(!LESSON.audio){host.append(txt('p','音声ファイルは準備中です。今は下の本文で学べます。'));return}const player=document.createElement('audio');player.controls=true;player.preload='metadata';player.src=LESSON.audio;player.setAttribute('aria-label','観察法の講義音声');const bar=txt('div','');bar.className='actions';const back=txt('button','15秒戻る');back.onclick=()=>{player.currentTime=Math.max(0,player.currentTime-15)};const speed=txt('select','');speed.setAttribute('aria-label','再生速度');[.8,1,1.25,1.5,2].forEach(x=>{const opt=txt('option',x+'倍速');opt.value=x;opt.selected=x===1;speed.append(opt)});speed.onchange=()=>{player.playbackRate=Number(speed.value)};bar.append(back,speed);host.append(player,bar);}
sound();try{const resume=localStorage.getItem(key+'.last');if(ids.includes(resume)){const parts=resume.split('-');year=parts[0];q=Number(parts[1]);}}catch{}select(year,q);