'use strict';
// The page number is the start of the related section (or chapter), not an exam source citation.
const readingGuide = (() => {
  const forId=(group,id)=>typeof READING_MAP!=='undefined' && Array.isArray(READING_MAP[group]?.[id]) ? READING_MAP[group][id] : [];
  const position=(r)=>'第'+r.chapter+'章'+(r.section?' 第'+r.section+'節':'');
  const page=(r)=>r.page?' p.'+r.page:'';
  const short=(r,book)=> (book?r.book+' ':'')+position(r)+page(r);
  const brief=(group,id,book=false)=>{
    const refs=forId(group,id);
    return refs.length?short(refs[0],book)+(refs.length>1?' ほか':''):'';
  };
  const render=(node,group,id)=>{
    node.replaceChildren();
    const refs=forId(group,id);
    if(!refs.length)return;
    const label=document.createElement('p');
    label.className='label';
    label.textContent='関連する教科書 · 節の開始ページ';
    node.append(label);
    for(const r of refs){
      const p=document.createElement('p');
      p.textContent=r.book+'（'+r.edition+'） ｜ 第'+r.chapter+'章「'+r.chapterTitle+'」'+
        (r.section?' › 第'+r.section+'節「'+r.sectionTitle+'」':'')+page(r)+
        (r.note?'（'+r.note+'）':'');
      node.append(p);
    }
  };
  return {brief,render};
})();
