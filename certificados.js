(() => {
'use strict';
const db=window.wyomingSupabase;
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
const order=['A1','A2','B1','B2','FULL'];
const hours=n=>n==null?'A definir':`${Math.floor(n/60)}h${n%60?String(n%60).padStart(2,'0'):''}`;
async function render(root,active){
 if(!active())return;
 root.replaceChildren(el('p','Carregando certificados...'));
 try{
 const {data,error}=await db.rpc('get_my_certificate_status');if(error)throw error;if(!active())return;
 const demo=el('button','Baixar modelo de demonstração','secondary');
 const demoMsg=el('p','','wc-note');
 demo.onclick=()=>{try{window.WyomingCertificatePDF.download({},true);demoMsg.textContent='Modelo sem validade.';}catch(e){demoMsg.textContent='Não foi possível gerar o PDF. Confira a conexão e tente novamente.';}};
 const grid=el('div',null,'wc-grid');root.replaceChildren(el('p','Certificados de conclusão da trilha Wyoming School. Não equivalem a exames independentes de proficiência.','wc-note'),demo,demoMsg,grid);
 for(const r of [...data].sort((a,b)=>order.indexOf(a.code)-order.indexOf(b.code))){
 const card=el('article',null,'wc-card');const issued=!!r.verification_code;const eligible=r.is_enabled&&r.required_lessons>0&&r.completed_lessons===r.required_lessons&&r.published_lessons===r.required_lessons;
 const status=r.is_revoked?'Revogado':issued?'Conquistado':!r.is_enabled?'Em preparação':eligible?'Disponível para emissão':'Em andamento';
 card.append(el('span',r.code==='FULL'?'FULL COURSE':r.code,'wc-code'),el('h3',issued?r.certificate_title:r.title),el('span',status,'wc-status'));
 const total=r.required_lessons||0;const progress=el('progress');progress.max=total||1;progress.value=Math.min(total,r.completed_lessons);progress.setAttribute('aria-label','Aulas concluídas');
 card.append(el('p',`${r.completed_lessons} de ${total} aulas concluídas`),progress,el('p',`Carga horária curricular: ${hours(issued?r.issued_workload_minutes:r.workload_minutes)}`,'wc-note'));
 if(issued){card.append(el('p',r.student_name),el('p',`Emissão: ${new Date(r.issued_at).toLocaleDateString('pt-BR',{timeZone:'America/Belem'})}`),el('p',`Código: ${r.verification_code}`,'wc-id'));}
 if(issued&&!r.is_revoked){const pdf=el('button','Baixar certificado em PDF','primary');const msg=el('p','','wc-note');pdf.onclick=async()=>{pdf.disabled=true;try{const fresh=await db.rpc('get_my_certificate_status');if(fresh.error)throw fresh.error;const current=fresh.data.find(x=>x.code===r.code&&x.verification_code===r.verification_code&&!x.is_revoked);if(!current)throw new Error('Indisponível');if(active())window.WyomingCertificatePDF.download(current);}catch(e){if(active())msg.textContent='Não foi possível baixar o certificado.';}finally{pdf.disabled=false;}};card.append(pdf,msg);}
 else if(!issued&&!r.is_enabled){card.append(el('p','A emissão será liberada após a validação dos requisitos pedagógicos.','wc-note'));}
 else if(!issued&&eligible){const b=el('button','Emitir certificado','primary');const msg=el('p','','wc-note');b.onclick=async()=>{b.disabled=true;try{const result=await db.rpc('issue_my_certificate',{p_code:r.code});if(result.error)throw result.error;if(active())await render(root,active);}catch(e){if(active()){msg.textContent='Não foi possível emitir. Confira os requisitos e tente novamente.';b.disabled=false;}}};card.append(b,msg);}
 else if(!issued) card.append(el('p','Conclua todas as aulas exigidas.','wc-note'));
 grid.append(card);
 }
 }catch(e){console.error(e);if(active()){const retry=el('button','Tentar novamente','secondary');retry.onclick=()=>render(root,active);root.replaceChildren(el('p','Não foi possível carregar os certificados.'),retry);}}
}
window.WyomingCertificates={render};
})();
