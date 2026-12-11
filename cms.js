(() => {
  'use strict';
  const tables = ['course_levels','course_modules','course_lessons'];
  const names = ['Níveis','Módulos','Aulas'];
  let rows = [[],[],[]], kind = 0, busy = false, root;
  const fields = [
    [['code','Código'],['title','Título'],['subtitle','Subtítulo'],['description','Descrição'],['position','Posição','number']],
    [['level_id','Nível','parent'],['code','Código'],['title','Título'],['description','Descrição'],['position','Posição','number']],
    [['module_id','Módulo','parent'],['lesson_number','Número da aula','number'],['title','Título'],['subtitle','Subtítulo'],['objective','Objetivo'],['grammar_topic','Gramática'],['duration_min','Duração mínima','number'],['duration_max','Duração máxima','number'],['position','Posição no módulo','number'],['passing_score','Nota mínima (%)','number'],['xp_reward','XP','number']]
  ];
  const optional = new Set(['subtitle','description','objective','grammar_topic']);
  function el(tag, text, cls) { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n; }
  function button(text, fn) { const b=el('button',text,'cms-button'); b.type='button'; b.onclick=fn; return b; }
  async function load() {
    if(busy)return; busy=true; root.replaceChildren(el('p','Carregando conteúdo...'));
    try {
      const {data:{user},error}=await db.auth.getUser(); if(error||!user)throw Error('Sessão indisponível.');
      const p=await db.from('profiles').select('role').eq('id',user.id).single(); if(p.error||p.data.role!=='admin')throw Error('Acesso restrito.');
      const results=await Promise.all(tables.map((t,i)=>db.from(t).select('*').order(i===2?'lesson_number':'position')));
      for(const r of results)if(r.error)throw r.error;
      rows=results.map(r=>r.data); render();
    } catch(e){root.replaceChildren(el('p',e.message||'Erro ao carregar.'),button('Tentar novamente',load));} finally{busy=false;}
  }
  function render(){
    root.replaceChildren(); const metrics=el('div',undefined,'cms-grid');
    rows.forEach((r,i)=>{const c=el('div',undefined,'cms-card');c.append(el('strong',String(r.length)),el('p',names[i]+' cadastrados'));metrics.append(c);});root.append(metrics);
    const nav=el('div',undefined,'cms-actions'); names.forEach((n,i)=>nav.append(button(n,()=>{kind=i;render();})));nav.append(button('Atualizar',load));root.append(nav);
    const panel=el('div',undefined,'cms-card');panel.append(el('h3',names[kind]));if(kind!==0)panel.append(button('Novo '+(kind===1?'módulo':'aula'),()=>edit(null)));
    const search=el('input');search.type='search';search.placeholder='Buscar por título ou código';panel.append(search);const list=el('div');panel.append(list);root.append(panel);
    function filter(){list.replaceChildren();const q=search.value.toLowerCase();for(const r of rows[kind].filter(r=>`${r.title} ${r.code||r.lesson_number||''}`.toLowerCase().includes(q))){const line=el('div',undefined,'cms-line');const info=el('div');info.append(el('strong',`${r.code||r.lesson_number||''} — ${r.title}`),el('p',r.is_published?'Publicado':'Rascunho'));line.append(info,button('Editar',()=>edit(r)));if(kind===2)line.append(button('Conteúdo',()=>pedagogy(r)),button('Pré-visualizar',()=>preview(r)),button('Materiais',()=>window.WyomingMaterials.admin(root,r,render)));list.append(line);}if(!list.children.length)list.append(el('p','Nenhum registro encontrado.'));}search.oninput=filter;filter();
  }
  function edit(record){
    const k=kind;root.replaceChildren();const form=el('form',undefined,'cms-card cms-form');form.append(el('h3',record?'Editar '+names[k].toLowerCase():'Novo rascunho'));const controls={};
    const defaults={duration_min:15,duration_max:20,passing_score:70,xp_reward:50,position:1};
    for(const [key,label,type] of fields[k]){const l=el('label',label);let input;
      if(type==='parent'){input=el('select');const blank=el('option','Selecione');blank.value='';input.append(blank);for(const p of rows[k-1]){const o=el('option',`${p.code} — ${p.title}`);o.value=p.id;input.append(o);}}
      else{input=el(['description','objective'].includes(key)?'textarea':'input');if(input.tagName==='INPUT')input.type=type||'text';if(type==='number'){input.min=key==='xp_reward'?0:1;input.step=1;if(key==='passing_score')input.max=100;}}
      input.value=record?.[key]??defaults[key]??'';input.required=!optional.has(key);if(record&&(record.is_published||k===0)&&['code','position','lesson_number','level_id','module_id','passing_score','xp_reward'].includes(key))input.disabled=true;
      controls[key]=input;l.append(input);form.append(l);
    }
    const note=el('p','Novos registros são rascunhos. Publicação e edição de conteúdo pedagógico serão integradas na próxima etapa.');form.append(note);const msg=el('p');msg.setAttribute('role','status');form.append(msg);const actions=el('div',undefined,'cms-actions');const save=el('button','Salvar','cms-button');save.type='submit';const cancel=button('Voltar',render);actions.append(save,cancel);form.append(actions);root.append(form);
    form.onsubmit=async e=>{e.preventDefault();if(save.disabled)return;const payload={};for(const [key,,type] of fields[k]){const input=controls[key];if(input.disabled)continue;const v=input.value.trim();if(!v&&!optional.has(key)){msg.textContent='Preencha '+key;return;}payload[key]=type==='number'?Number(v):v||null;}if(k===2&&Number(controls.duration_max.value)<Number(controls.duration_min.value)){msg.textContent='A duração máxima deve ser maior ou igual à mínima.';return;}save.disabled=cancel.disabled=true;msg.textContent='Salvando...';try{const query=record?db.from(tables[k]).update(payload).eq('id',record.id):db.from(tables[k]).insert({...payload,is_published:false});const result=await query.select('id').single();if(result.error)throw result.error;await load();root.prepend(el('p','Registro salvo com sucesso.','cms-success'));}catch(err){msg.textContent=err.message||'Não foi possível salvar.';save.disabled=cancel.disabled=false;}};
  }
  async function pedagogy(record){
    root.replaceChildren(el('p','Carregando aula...'));
    try {
      const results=await Promise.all(['lesson_sections','quiz_questions'].map(t=>db.from(t).select('*').eq('lesson_id',record.id).order('position')));
      for(const r of results)if(r.error)throw r.error;
      const sections=results[0].data, questions=results[1].data;
      const keys=questions.length?await db.from('quiz_answer_keys').select('*').in('question_id',questions.map(q=>q.id)):{data:[]};if(keys.error)throw keys.error;
      const readonly=record.is_published;root.replaceChildren();const form=el('form',undefined,'cms-card cms-form');root.append(form);
      form.append(el('h3',record.lesson_number+' — '+record.title),el('p',readonly?'Aula publicada: consulta somente, para preservar o histórico.':'Edite o rascunho. O conteúdo será salvo em uma única operação.'));
      const sectionBox=el('div'),quizBox=el('div');const sectionReaders=[],quizReaders=[];
      const types={vocabulary:'Vocabulário',model_sentences:'Frases-modelo',listening:'Listening',grammar:'Gramática',speaking:'Speaking'};
      function field(parent,label,value,multi=false){const l=el('label',label),i=el(multi?'textarea':'input');i.value=value??'';i.disabled=readonly;i.required=true;l.append(i);parent.append(l);return i;}
      function group(parent,label,items,fields){const box=el('div',undefined,'cms-form');parent.append(el('h4',label),box);const readers=[];function add(item={}){const card=el('div',undefined,'cms-card cms-form');box.append(card);const inputs=fields.map(([k,l])=>[k,field(card,l,item[k])]);const read=()=>Object.fromEntries(inputs.map(([k,i])=>[k,i.value.trim()]));readers.push(read);if(!readonly)card.append(button('Remover item',()=>{readers.splice(readers.indexOf(read),1);card.remove();}));}items.forEach(add);if(!readonly)parent.append(button('Adicionar item',()=>add()));return ()=>readers.map(r=>r());}
      function addSection(type,section={}){const card=el('div',undefined,'cms-card cms-form');sectionBox.append(card);const c=section.content||{};card.append(el('h4',types[type]||type));const title=field(card,'Título',section.title||types[type]);let read;
        if(type==='vocabulary'||type==='model_sentences'){const items=group(card,'Itens',c.items||[],[['english','Inglês'],['portuguese','Português']]);read=()=>({items:items()});}
        else if(type==='listening'){const instruction=field(card,'Instruções',c.instruction,true),audio=field(card,'Texto para ouvir',c.audio_text,true),transcript=group(card,'Diálogo',c.transcript||[],[['speaker','Pessoa'],['text','Fala']]);read=()=>({instruction:instruction.value,audio_text:audio.value,audio_type:'speech_synthesis',language:c.language||'en-US',transcript:transcript()});}
        else if(type==='grammar'){const topic=field(card,'Tópico',c.topic),explanation=field(card,'Explicação',c.explanation,true),examples=group(card,'Exemplos',c.examples||[],[['structure','Estrutura'],['sentence','Frase'],['translation','Tradução']]);read=()=>({topic:topic.value,explanation:explanation.value,examples:examples()});}
        else if(type==='speaking'){const instruction=field(card,'Instruções',c.instruction,true),practice=field(card,'Frase',c.practice_text,true),reps=field(card,'Repetições',c.repetitions||3),label=field(card,'Confirmação',c.confirmation_label||'Realizei minha prática de speaking.');reps.type='number';reps.min=1;reps.step=1;read=()=>({instruction:instruction.value,practice_text:practice.value,repetitions:Number(reps.value),requires_confirmation:c.requires_confirmation??true,confirmation_label:label.value});}
        else {card.append(el('p',JSON.stringify(c)));read=()=>c;}
        const reader=()=>({section_type:type,title:title.value.trim(),content:read()});sectionReaders.push(reader);if(!readonly)card.append(button('Remover seção',()=>{sectionReaders.splice(sectionReaders.indexOf(reader),1);card.remove();}));}
      function addQuestion(q={}){const card=el('div',undefined,'cms-card cms-form');quizBox.append(card);const key=keys.data.find(k=>k.question_id===q.id)||{};const question=field(card,'Pergunta',q.question,true),options=Array.from({length:4},(_,i)=>field(card,'Alternativa '+(i+1),q.options?.[i]));const correct=el('select');for(let i=0;i<4;i++){const o=el('option','Alternativa '+(i+1));o.value=i;correct.append(o);}correct.value=key.correct_option??0;correct.disabled=readonly;const l=el('label','Gabarito');l.append(correct);card.append(l);const explanation=field(card,'Explicação',key.explanation,true);const reader=()=>({question:question.value.trim(),options:options.map(o=>o.value.trim()),correct_option:Number(correct.value),explanation:explanation.value.trim()});quizReaders.push(reader);if(!readonly)card.append(button('Remover pergunta',()=>{quizReaders.splice(quizReaders.indexOf(reader),1);card.remove();}));}
      form.append(el('h3','Conteúdo pedagógico'),sectionBox);sections.forEach(s=>addSection(s.section_type,s));if(!readonly){const actions=el('div',undefined,'cms-actions');Object.entries(types).forEach(([t,n])=>actions.append(button('+ '+n,()=>addSection(t))));form.append(actions);}form.append(el('h3','Quiz'),quizBox);questions.forEach(addQuestion);if(!readonly)form.append(button('Adicionar pergunta',()=>addQuestion()));const msg=el('p');msg.setAttribute('role','status');form.append(msg);const back=button('Voltar',render);form.append(back);if(!readonly){const save=el('button','Salvar conteúdo','cms-button');save.type='submit';form.append(save);form.onsubmit=async e=>{e.preventDefault();if(save.disabled)return;save.disabled=back.disabled=true;try{const r=await db.rpc('cms_save_draft_content',{p_lesson_id:record.id,p_sections:sectionReaders.map(r=>r()),p_questions:quizReaders.map(r=>r())});if(r.error)throw r.error;msg.textContent='Conteúdo salvo com sucesso.';}catch(e){msg.textContent=e.message||'Erro ao salvar.';}finally{save.disabled=back.disabled=false;}};}
    }catch(e){root.replaceChildren(el('p',e.message||'Erro ao carregar aula.'),button('Voltar',render));}
  }
  async function preview(record){
    root.replaceChildren(el('p','Carregando prévia salva...'));
    try {
      const results=await Promise.all(['lesson_sections','quiz_questions'].map(t=>db.from(t).select('*').eq('lesson_id',record.id).order('position')));
      for(const r of results)if(r.error)throw r.error;
      const [sections,questions]=results.map(r=>r.data);
      const keys=questions.length?await db.from('quiz_answer_keys').select('*').in('question_id',questions.map(q=>q.id)):{data:[]};if(keys.error)throw keys.error;
      root.replaceChildren();const panel=el('div',undefined,'cms-card cms-form');root.append(panel);
      panel.append(button('Voltar',render),el('p','PRÉVIA ADMINISTRATIVA — sem XP ou progresso'),el('h2',record.lesson_number+' — '+record.title),el('p',record.objective||''),el('p',record.grammar_topic||''),el('p',`${record.duration_min}–${record.duration_max} min`));
      for(const s of sections){const c=s.content||{},card=el('div',undefined,'cms-card');card.append(el('h3',s.title));
        if(c.instruction)card.append(el('p',c.instruction));
        for(const item of c.items||[])card.append(el('p',item.english+' — '+item.portuguese));
        if(c.audio_text){card.append(el('p',c.audio_text),button('Ouvir',()=>{if(!window.speechSynthesis){alert('Áudio indisponível neste navegador.');return;}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(c.audio_text);u.lang=c.language||'en-US';speechSynthesis.speak(u);}));}
        for(const item of c.transcript||[])card.append(el('p',item.speaker+': '+item.text));
        if(c.topic)card.append(el('h4',c.topic));if(c.explanation)card.append(el('p',c.explanation));
        for(const item of c.examples||[])card.append(el('p',item.structure+' — '+item.sentence+' — '+item.translation));
        if(c.practice_text)card.append(el('p',c.practice_text),el('p','Repetições: '+c.repetitions));panel.append(card);
      }
      panel.append(el('h3','Quiz'),el('p',`Aprovação: ${record.passing_score}% · ${record.xp_reward} XP`));
      for(const q of questions){const card=el('div',undefined,'cms-card');card.append(el('h4',q.question));const key=keys.data.find(k=>k.question_id===q.id);q.options.forEach((o,i)=>card.append(el('p',String.fromCharCode(65+i)+') '+o+(key?.correct_option===i?' — correta':''))));card.append(el('p',key?.explanation||'Gabarito ausente'));panel.append(card);}
      const msg=el('p');msg.setAttribute('role','status');panel.append(msg);
      if(!record.is_published){panel.append(el('p','A publicação valida o conteúdo salvo e publica também o nível e módulo correspondentes. Confira se não há conteúdo de teste.'));const publish=button('Validar e publicar',async()=>{if(!confirm('Publicar esta aula e seus níveis/módulos superiores? O conteúdo pedagógico ficará protegido contra edição pelo CMS.'))return;publish.disabled=true;try{const r=await db.rpc('cms_publish_lesson',{p_lesson_id:record.id});if(r.error)throw r.error;await load();root.prepend(el('p','Aula publicada.','cms-success'));}catch(e){msg.textContent=e.message||'Falha na publicação';publish.disabled=false;}});panel.append(publish);}
    }catch(e){root.replaceChildren(el('p',e.message||'Erro na prévia'),button('Voltar',render));}
  }
  window.WyomingCMS={open(){root=document.getElementById('cms-root');if(root&&!root.hasChildNodes())load();}};
})();
