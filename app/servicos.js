'use strict';
// Os custos são do profissional. Um campo vazio exige revisão, zero é um valor explícito.
const templates=[
 ['Pintura interna','m²',1,0,0,'pintura',/intern[ao]|parede|quarto|sala|apartamento|casa|repintura|pintar|pintura/],
 ['Pintura externa','m²',1,0,0,'pintura',/extern[ao]|exterior/],
 ['Pintura de fachada','m²',1,0,0,'pintura',/fachada/],
 ['Pintura de teto','m²',1,0,0,'pintura',/teto|forro/],
 ['Pintura de muro','m²',1,0,0,'pintura',/muro/],
 ['Massa corrida','m²',1,0,0,'tinta',/massa corrida|emassamento|emassar/],
 ['Massa acrílica','m²',1,0,0,'tinta',/massa acrilica/],
 ['Textura','m²',1,0,0,'tinta',/textura/],
 ['Grafiato','m²',1,0,0,'tinta',/grafiato/],
 ['Impermeabilização','m²',1,0,0,'tinta',/impermeabili/],
 ['Pintura de porta','un',1,0,0,'pintura',/\bportas?\b/],
 ['Pintura de portão','un',1,0,0,'pintura',/\bport(?:ao|oes)\b/],
 ['Pintura de grade','m²',1,0,0,'pintura',/\bgrades?\b/],
 ['Lixamento e preparação','m²',1,0,0,'ferramentas',/lixar|lixamento|raspagem|preparo|preparacao/],
 ['Diária de pintura','dia',1,0,0,'tempo',/diaria|dias? de trabalho/],
 ['Serviço personalizado','un',1,0,0,'calculo',/personalizado/]
];
const extraRows=[['Preparação por m²',0,'mo'],['Ajudante por serviço',0,'mo'],['Deslocamento por obra',0,'mo'],['Proteção do ambiente por obra',0,'mat']];
const surprises=[['Demão extra',0],['Reparo na parede',0],['Aluguel de andaime',0],['Diária adicional',0],['Outro imprevisto',0]];
const exemploPedido='Para Ana, pintura interna de 40 metros quadrados, duas demãos, material 240 reais, mão de obra 480 reais e margem de 20%.';

const round=n=>Math.round((n+Number.EPSILON)*100)/100;
const fmt=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const dateKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const plusDays=(day,count)=>{const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+Number(count));return dateKey(d)};
const brDate=d=>d?d.split('-').reverse().join('/'):'';
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function amount(value){
 const s=String(value).trim().replace(/\s|R\$/gi,'');
 if(!s)return 0;
 if(!/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(s)&&!/^\d+\.\d{1,2}$/.test(s))return NaN;
 const n=Number(/^\d+\.\d{1,2}$/.test(s)?s:s.replaceAll('.','').replace(',','.'));
 return n<=99999999?n:NaN;
}
function parseBrief(text){
 let s=plain(text).replace(/mao[- ]de[- ]obra/g,'mao de obra').replace(/por cento/g,'%').replace(/r\$\s*/g,'').replace(/\s+/g,' ');
 const words={zero:0,um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,catorze:14,quatorze:14,quinze:15,dezesseis:16,dezessete:17,dezoito:18,dezenove:19,vinte:20,trinta:30,quarenta:40,cinquenta:50,sessenta:60,setenta:70,oitenta:80,noventa:90,cem:100,cento:100,duzentos:200,trezentos:300,quatrocentos:400,quinhentos:500,seiscentos:600,setecentos:700,oitocentos:800,novecentos:900,mil:1000};
 const w='(?:'+Object.keys(words).join('|')+')';
 s=s.replace(new RegExp('\\b'+w+'(?: (?:e )?'+w+')*\\b','g'),phrase=>{
   const parts=phrase.split(/ (?:e )?/);let n=0;
   for(const part of parts)n=part==='mil'?(n||1)*1000:n+words[part];
   return String(n);
 }).replace(/(\d+) reais? e (\d{1,2}) centavos?/g,(_,a,b)=>a+','+b.padStart(2,'0'))
 .replace(/(\d+)\s*(?:m\b|metros?)?\s+e mei[oa]\b/g,'$1,50')
 .replace(/(\d+)\s*(?:metros?|m)\s*e\s*(\d{1,2})\s*(?:centimetros|cm)\b/g,(_,a,b)=>a+','+b.padStart(2,'0'))
 .replace(/(\d+) virgula (\d+)/g,'$1,$2').replace(/(\d+)\s*cm\b/g,(_,n)=>Number(n)/100)
 .replace(/(\d+)\s*m\s*(\d{2})\b/g,'$1,$2').replace(/metros? quadrados?|m quadrados?|m2\b/g,'m²');
 const id=[11,10,12,8,7,9,3,4,2,1,14,15,6,5,13,0].find(i=>templates[i][6].test(s)&&!(i>=5&&i<=6&&/com massa|e massa/.test(s)&&templates[0][6].test(s))&&!(i===13&&templates[0][6].test(s)));
 s=s.replace(/(\d+) metros? e (\d{2})\b/g,'$1,$2').replace(/(\d+) e (\d{2}) (?=por |metros?\b)/g,'$1,$2 ');
 const n='(\\d+(?:[.,]\\d+)*)';
 const dims=s.match(new RegExp(n+'\\s*(?:metros?|m)?\\s*(?:x|×|por)\\s*'+n+'(?![\\d.,]*\\d)(?!\\s*(?:reais|%|demao|demaos))'));
 const one=s.match(new RegExp(n+'\\s*m²'))||s.match(new RegExp(n+'\\s*(?:metros?\\b|m\\b|unidades?|pecas?|portas?\\b|portao|portoes|diarias?|dias?\\b)'));
 const margin=s.match(/(?:margem|lucro)(?: de|:)?\s*(\d+(?:[.,]\d+)?)/)||s.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:de )?(?:margem|lucro)/)||s.match(/(\d+(?:[.,]\d+)?)\s*%/);
 const coats=s.match(/(\d+)\s*demao/);
 const clientPart=text.match(/(?:^|\s)(?:cliente|para|pra|pro)\s*[:\-]?\s+(?:(?:a|o|dona|senhor|senhora|sr\.?|sra\.?)\s+)*([\p{L}' -]+)/iu)?.[1]||'';
 const client=[];
 for(const token of clientPart.trim().split(/\s+/)){
  if(/^(?:da|de|do|dos|das|com|sem|uma?|duas?|dois|tres|quatro|cinco|seis|sete|oito|nove|dez|vinte|quarenta|orcamento|pintura|pintar|muro|sala|fachada|porta|teto|parede|casa|apartamento|material|mao|servico|textura|massa|grafiato|lixamento|margem|e|no|na|seria|quero|preciso|sao|vai|para|pra)$/.test(plain(token)))break;
  if(client.length<3)client.push(token)
 }
 const costs={};
 s=s.replace(/\b(ficou|deu|saiu|custou|custa|fica|foi|sai)(?: em| por)?\b/g,' custa ').replace(/ +/g,' ');
 for(const [key,label] of Object.entries({mat:'materiais|material|tinta(?:s)?',mo:'mao de obra|mao deobra|servico de pintura',tripCost:'deslocamento|frete|viagem|transporte',removeCost:'protecao do ambiente|lona',kitCost:'preparacao|preparo|lixamento|massa corrida|massa acrilica',helperCost:'ajudante|auxiliar'})){
  if(key==='kitCost'&&[5,6,13].includes(id))continue;
  const re=new RegExp('\\b(?:'+label+')\\b(?:\\s+(?:de|por|a|custa|em|no valor de|e|fica))?\\s*[:=,]?\\s*'+n+'(?![\\d.,]*\\d)(?!\\s*(?:metros?\\b|m²|m\\b|x\\s*\\d|por\\s+\\d|%|demaos?|litros?|latas?))');
  const m=s.match(re);
  if(m){
   const tail=s.slice(m.index+m[0].length);
   const unit=/^\s*(?:reais?|real)?\s*(?:por|o|ao|cada|\/)\s*(?:m²|m\b|metro\b|unidade|peca|porta|dia)/.test(tail);
   costs[key]=amount(m[1]);costs[key+'Unit']=unit;
  }else{
   const rev=s.match(new RegExp(n+'\\s*(?:reais?|real)\\s*(?:de|em|para)\\s*(?:'+label+')\\b'));
   if(rev)costs[key]=amount(rev[1]);
  }
 }
 if(/so (?:a )?mao de obra|sem (?:o )?material|(?:tinta|material) (?:por conta )?d[oa] cliente|cliente (?:fornece|compra|vai comprar) (?:a )?(?:tinta|material)/.test(s)){costs.mat=0;costs.matUnit=false}
 const per=s.match(/(\d+(?:[.,]\d+)?)\s*(?:reais|real)?\s*(?:por|o|ao|\/)\s*(?:m²|metro\b)/);
 if(per&&!Object.keys(costs).some(k=>k.endsWith('Unit')&&costs[k])&&costs.mo==null){costs.mo=amount(per[1]);costs.moUnit=true}
 return {id:id??(one&&/m²/.test(s)?0:undefined),client:client.join(' '),w:dims?amount(dims[1]):0,h:dims?amount(dims[2]):0,qty:one?amount(one[1]):0,coats:coats?Number(coats[1]):'',margin:margin?amount(margin[1]):null,kit:costs.kitCost!=null||/com (?:o )?(?:preparo|lixamento|massa)|e massa/.test(s)&&![5,6,13].includes(id),helper:costs.helperCost!=null||/com ajudante/.test(s),trip:costs.tripCost!=null||/com (?:o )?(?:deslocamento|frete)/.test(s),remove:costs.removeCost!=null||/com (?:a )?protecao do ambiente/.test(s),...costs};
}

function totals(o){
 if(!(amount(o.qty)>0)||!o.rows.length||o.rows.some(r=>!(amount(r.qty)>0)||!String(r.price??'').trim()))return null;
 const raw=o.rows.map(r=>round(amount(r.qty)*amount(r.price)));
 const cost=round(raw.reduce((a,b)=>a+b,0)),margin=amount(o.margin);
 if(!String(o.margin??'').trim()||!isFinite(cost)||!isFinite(margin)||margin>=100||raw.some(n=>n<0))return null;
 const total=round(cost/(1-margin/100));
 const prices=raw.map(n=>round(n/(1-margin/100)));
 if(cost>0){const i=raw.indexOf(Math.max(...raw));prices[i]=round(prices[i]+total-prices.reduce((a,b)=>a+b,0))}
 const sum=t=>round(o.rows.reduce((v,r,i)=>v+(r.kind===t?prices[i]:0),0));
 return {cost,total,profit:round(total-cost),prices,mat:sum('mat'),mo:sum('mo'),extra:sum('extra')};
}
