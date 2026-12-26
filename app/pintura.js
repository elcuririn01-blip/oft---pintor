'use strict';
function paintPanel(o){
 return `<details class="paintBox" ${o.yieldRate?'open':''}><summary>Calcular tinta e latas</summary>
  <div><p class="hint">Use a área líquida de pintura. Desconte portas e janelas antes de informar a área. O rendimento varia conforme a tinta e a parede.</p>
  <div class="two">${input('Rendimento (m²/L)','yieldRate',o.yieldRate||'','money','placeholder="Ex. 10"')}${input('Litros por lata','canSize',o.canSize||'','money','placeholder="Ex. 3,6"')}</div>
  ${dropdown('Rendimento informado na embalagem','yieldMode',['Por demão','Acabamento completo'],o.yieldMode||0)}
  <div class="two">${input('Reserva (%)','waste',o.waste||'0','money')}${input('Preço da lata (R$)','canPrice',o.canPrice||'','money')}</div>
  <div id="paintEstimate" class="paintResult" aria-live="polite"></div>
  ${btn('Usar custo das latas no material','applyPaint','paint-bucket','secondary')}
  <p class="hint">Substitui a linha de material pela compra de latas inteiras. Adicione fita, lixas e outros itens separadamente.</p></div>
 </details>`
}
function paintCalc(o){
 const area=amount(o.qty),coats=Number(o.yieldMode)===1?1:amount(o.coats),rate=amount(o.yieldRate),size=amount(o.canSize),reserve=amount(o.waste||0);
 if(!(area>0&&rate>0&&size>0&&Number.isInteger(coats)&&coats>=1&&coats<=99&&reserve>=0&&reserve<=100))return null;
 const litres=area*coats*(1+reserve/100)/rate;
 const cans=Math.ceil(litres/size-1e-10),price=amount(o.canPrice||0);
 return {litres,cans,cost:price>0?round(cans*price):null};
}
function updatePaint(){
 const el=$('#paintEstimate');if(!el)return;
 const result=paintCalc(work);
 el.innerHTML=result?`<b>${result.litres.toLocaleString('pt-BR',{maximumFractionDigits:2})} L · ${result.cans} ${result.cans===1?'lata':'latas'}</b>${result.cost?fmt(result.cost)+' em tinta':'Informe o preço da lata para calcular o custo.'}`:'Confira área, demãos, rendimento, tamanho da lata e reserva de 0 a 100%.';
 $('[data-action=applyPaint]').disabled=!result?.cost;
}
function applyPaint(){
 const t=paintCalc(work);if(!t?.cost)return;
 const base=work.rows.find(r=>r.source==='Material');
 const rowName='Tinta · '+t.cans+' × '+String(work.canSize).replace('.',',')+' L';
 work.mat=t.cost;work.matUnit=false;
 const item={...row('mat',rowName,t.cost),source:'Material',origin:'Calculadora',edits:{label:rowName,price:String(t.cost),qty:'1'}};
 if(base)work.rows[work.rows.indexOf(base)]=item;else work.rows.unshift(item);
 work.removed=work.removed?.filter(x=>x!=='Material');work.appliedPaint=t.cost;
 rebuild();recordDraft();toast('Custo das latas aplicado ao material.');
}
function draftLinks(){
 return [0,...data.quotes.map(q=>q.id)].map(id=>{
 const d=getDraft(id);return d?`<div class="draftLink"><a href="#rascunho/${id}"><b>Continuar rascunho${d.client?' · '+esc(d.client):''}</b></a> ${btn('Descartar','discard:'+id,'trash','text')}</div>`:''
 }).join('')
}
function readBrief(){try{return localStorage.getItem(briefKey)||''}catch{return ''}}
function askDraft(){return !getDraft(0)||confirm('Há um rascunho de orçamento. Substituir pelo novo pedido?')}
function refreshDraft(){
 if($('#editor'))recordDraft();
 if($('[name=brief]'))$('[name=brief]').value=readBrief();
}
function backupPanel(){return `<section class="panel" style="margin-top:20px">${head('Cópia dos dados','calculo')}<p class="hint">Leve orçamentos, dados de clientes, rascunhos, anotações e preços para outro aparelho. Guarde o arquivo em local seguro.</p>${btn('Exportar cópia','export','download-simple','secondary')}<label class="secondary">Importar cópia<input type="file" id="restore" accept=".json,application/json" hidden></label></section>`}

function calcPage(){
 return `${title('Calculadora de tinta')}<section class="panel" id="paintTool">${head('Medidas da pintura','pintura')}
 <p class="hint">Para várias paredes da mesma altura, some as larguras. Desconte a área que não vai receber tinta.</p>
 <div class="two">${input('Largura total (m)','width','','money')}${input('Altura (m)','height','','money')}</div>
 ${input('Portas e janelas a descontar (m²)','openings','0','money')}
 <div class="two">${input('Demãos','coats','2','number','min="1" max="99"')}${input('Reserva (%)','waste','0','money')}</div>
 ${dropdown('Rendimento informado na embalagem','yieldMode',['Por demão','Acabamento completo'],0)}
 <div class="two">${input('Rendimento (m²/L)','yieldRate','','money','placeholder="Ex. 10"')}${input('Litros por lata','canSize','','money','placeholder="Ex. 3,6"')}</div>
 ${input('Preço por lata (R$)','canPrice','','money')}
 <div id="estimate" class="paintResult" aria-live="polite">Preencha as medidas e o rendimento para calcular.</div>
 <p class="hint">Se a lata informa o rendimento total da embalagem em m², divida esse valor pelos litros da lata. Selecione acabamento completo quando as demãos já estiverem incluídas.</p>
 <button type="button" class="primary" id="makeQuote" disabled>Usar no orçamento</button></section>`
}
function updateTool(){
 const fields=Object.fromEntries($$('#paintTool [name]').map(el=>[el.name,el.value]));
 const qty=round(amount(fields.width)*amount(fields.height)-amount(fields.openings)),r=paintCalc({...fields,qty});
 const make=$('#makeQuote');make.disabled=!r;
 $('#estimate').innerHTML=r?`<b>${qty.toLocaleString('pt-BR')} m² · ${r.litres.toLocaleString('pt-BR',{maximumFractionDigits:2})} L</b>${r.cans} ${r.cans===1?'lata':'latas'} de ${esc(fields.canSize)} L${r.cost?' · '+fmt(r.cost):''}`:'Confira as medidas, os vãos, as demãos e o rendimento.';
 make.onclick=()=>{if(!r||!askDraft())return;
  work=fresh({qty,coats:fields.coats,mat:r.cost});
  for(const k of ['yieldRate','canSize','canPrice','yieldMode','waste'])work[k]=fields[k];
  work.appliedPaint=r.cost;
  if(r.cost){work.rows[0].label='Tinta · '+r.cans+' × '+fields.canSize+' L';work.rows[0].origin='Calculadora';work.rows[0].edits={label:work.rows[0].label}}
  notice='Área líquida calculada. Confira o tipo de pintura e os preços antes de salvar.';go('montar')
 };
}
