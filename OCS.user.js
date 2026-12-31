// ==UserScript==
// @name         OCS | Caçambas Online
// @namespace    OCS-CacambasOnline
// @version      0.9.84
// @author       Tarcisio
// @description  Gestão financeira, anexos, indicadores, filtros, juros, duplicatas e notificações inteligentes de pagamentos e atendimentos.
// @match        https://app.cacambasonline.com/partner_area
// @match        https://app.cacambasonline.com/partner_area/*
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @match        https://nfe.prefeitura.sp.gov.br/contribuinte/*
// @match        https://nfe.prefeitura.sp.gov.br/login.aspx
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_download
// @grant        unsafeWindow
// @connect      raw.githubusercontent.com
// @connect      storage.googleapis.com
// @connect      docs.google.com
// @connect      script.google.com
// @connect      script.googleusercontent.com
// @connect      accounts.google.com
// @connect      googleusercontent.com
// @sandbox      raw
// @require      https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js
// @updateURL    https://raw.githubusercontent.com/OCSREMOCAO/ocs-cacambas-online/main/OCS.user.js
// @downloadURL  https://raw.githubusercontent.com/OCSREMOCAO/ocs-cacambas-online/main/OCS.user.js
// @run-at       document-idle
// ==/UserScript==

/*
 * OCS — Otimizações Caçambas Online
 * Gestão Financeira • Alertas • Produtividade
 * Autor: Tarcisio
 * Script independente para melhorias operacionais e financeiras no Caçambas Online.
 * Não é uma ferramenta oficial da plataforma.
 *
 * v0.7.94 — Ordenação permanece ativa ao navegar nas páginas da mesma aba.
 * v0.7.91 — Base leve 0.7.78 com seleção por dia e cliente configurável.
 * v0.7.78 — Botão Ordenar compacto e tentativa de 50 atendimentos por página.
 * v0.7.77 — Ordenação por data com separadores de dia, depois cliente, endereço e entrega/coleta.
 * v0.7.75 — Subordem: cliente, endereço e entrega antes de retirada nas trocas.
 * v0.7.74 — Botão Ordenar: entregas, trocas (entrega + retirada do mesmo cliente) e retiradas, sem recarregar.
 * v0.7.73 — Reagendamento rápido pela rota nativa em lote, com um único atendimento por vez.
 * v0.7.71 — Reagendamento protegido: usa formulário nativo disponível e bloqueia POST incompleto.
 * v0.7.70 — Setas azuis estilo link e envio dos campos nativos do reagendamento.
 * v0.7.69 — Setas ao lado da data, na mesma linha, sem deslocar os ícones.
 * v0.7.68 — Setas de reagendamento rápido na listagem de atendimentos.
 * v0.7.67 — Intervalo entre lotes de CTR configurável de 1 a 30 segundos (padrão 20).
 * v0.7.66 — CTRs em lotes de 5, intervalos de 10 segundos e progresso.
 * v0.7.65 — Sincronizada versão exibida e verificação de atualizações.
 * v0.7.62 — Corrigida busca do comprovante do pedido sem recursão infinita.
 * v0.7.58 — Exibição individual e múltipla de CTR.
 * v0.7.56 — Ícone Ferramentas (chave inglesa) amarelo, robusto e integrado à barra lateral.
 * v0.7.55 — Ícone de configurações nativo, maior e mais robusto.
 * v0.7.54 — Correção de desaparecimento da engrenagem após atualização dinâmica da barra lateral.
 * v0.7.50 — Ícone amarelo de configurações integrado à barra lateral marrom.
 * v0.7.49 — Painel Geral / Financeiro / Atualizações, preferências persistentes.
 * HISTÓRICO DE ALTERAÇÕES
 * v0.7.62 — Identidade e descrição do script atualizadas no Tampermonkey.
 * v0.7.46 — Consulta da razão social para identificação do cliente nos alertas.
 * v0.7.45 — Visual harmonizado e maior legibilidade do nome do cliente.
 * v0.7.44 — Botão para fechar todas as notificações abaixo dos quadradinhos.
 * v0.7.43 — Ação para fechar todas as notificações pendentes.
 * v0.7.42 — Nome do cliente nos avisos de pagamento.
 * v0.7.41 — Notificações individuais compactas, estilo Grepolis.
 *
 * Compatibilidade: namespace, permissões, seletores e chaves de armazenamento
 * existentes foram preservados para não afetar dados ou funcionalidades.
 */
// OCS 0.9.23 — emissão assistida e atualização sem boleto.
function ocsNewOptions(){
 const defaults={enabled:true,nfManual:true,nfQuick:true,nfBatch:true,nfCora:true,nfBatchDelay:5,nfFiscal:true,nfRefresh:true};
 try{const stored=location.origin==='https://nfe.prefeitura.sp.gov.br'?GM_getValue('ocs-fiscal-settings-0924',{}):JSON.parse(localStorage.getItem('ocs-settings-v0749')||'{}');for(const k of Object.keys(defaults)){if(k==='nfBatchDelay'){defaults[k]=Math.min(120,Math.max(5,Math.round(Number(stored?.[k])||5)));}else if(typeof stored?.[k]==='boolean')defaults[k]=stored[k];}}catch(e){}
 return defaults;
}
function ocsOnPageUpdate(callback){
 for(const event of ['turbo:load','turbo:render','turbo:frame-load','turbolinks:load','ocs:settings-changed']){
  document.addEventListener(event,callback);
 }
 window.addEventListener('pageshow',callback);
 window.addEventListener('popstate',callback);
 window.navigation?.addEventListener('currententrychange',callback);
}
function ocsOnOrderJobs(){
 return /^\/partner_area\/operational\/order_jobs(?:\/|$)/.test(location.pathname);
}
function fiscalPilot(){
 const fiscalDays=(description,column)=>{
 const clean=v=>String(v??'').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF\u00AD]/g,'').replace(/\s+/g,' ').trim();
 const valid=n=>Number.isInteger(n)&&n>=0&&n<=3650;
 const text=clean(description).replace(/[^\p{L}\p{N}]+/gu,' '), matches=[...text.matchAll(/(?:FATURAD[OA]S?|FATURAMENTO|PRAZO(?:\s+DE\s+PAGAMENTO)?|VENCIMENTO)\s*[:=–—-]?\s*(?:(?:EM|DE|A|PARA)\s+)?(\d{1,4})\s*DIAS?\b/gi)].map(m=>Number(m[1])).filter(valid);
 const direct=[...text.matchAll(/FATURADO\s+(\d{1,4})\s*DIAS?/gi)].map(m=>Number(m[1])).filter(valid);const unique=[...new Set([...matches,...direct])];
 if(unique.length===1)return {days:unique[0],source:'descrição do MACRO BD'};
 if(unique.length>1)return {days:null,source:'descrição com prazos divergentes; informe manualmente'};
 const cell=clean(column).match(/^(\d{1,4})(?:[,.]0+)?(?:\s*DIAS?)?$/i);
 if(cell&&valid(Number(cell[1])))return {days:Number(cell[1]),source:'coluna D do MACRO BD'};
 return {days:null,source:'não identificado; informe o prazo manualmente (padrão sugerido: 7 dias)'};
 };
 const normalizeFiscalAddress=v=>String(v).replace(/(,\s*)(0+)(\d+)(?=\s*(?:[,;]|\s+-|$))/g,(_,prefix,zeros,number)=>prefix+String(Number(number)));
 const formatDesc=v=>v.replace(/(estacion[áa]rias\.)[\s|;–—-]*(?=quantidade)/i,'$1\n\n');
 const origin='https://nfe.prefeitura.sp.gov.br', key='ocs-fiscal-pilot-0902';
 if(location.origin===origin){
  // Renovação da área autenticada, por GET da URL atual, sem repetir POST.
  const sessionBadge=document.createElement('div');sessionBadge.style.cssText='position:fixed;top:8px;right:8px;z-index:99998;background:#fff;color:#374151;border:1px solid #ccc;border-radius:5px;padding:5px 9px;font:12px Arial';document.body.append(sessionBadge);
  const interval=120000;let next=Date.now()+interval,dirty=false,navigating=false,checking=false,expired=false;
  const mark=e=>{if(e.target.matches('input,select,textarea'))dirty=true;};
  document.addEventListener('input',mark,true);document.addEventListener('change',mark,true);
  document.addEventListener('submit',()=>{dirty=true;},true);
  const keepAlive=async()=>{
   if(checking)return;checking=true;
   try{const res=await fetch(origin+'/contribuinte/inicio.aspx',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(20000)});const html=await res.text();const doc=new DOMParser().parseFromString(html,'text/html');expired=/\/login\.aspx/i.test(res.url)||/ACESSO À NOTA FISCAL ELETRÔNICA/i.test(doc.body.innerText||doc.body.textContent);if(!res.ok)throw Error('HTTP '+res.status);sessionBadge.title=expired?'Sessão expirada; entre novamente.':'Consulta de sessão realizada às '+new Date().toLocaleTimeString('pt-BR');}catch(e){sessionBadge.title='Falha na consulta: '+e.message;}finally{checking=false;}
  };
  const tick=()=>{
   if(navigating)return;
   const path=location.pathname.toLowerCase();
   const authenticated=path.startsWith('/contribuinte/')&&!document.querySelector('input[type=password]')&&([...document.querySelectorAll('a,button,input[type=button],input[type=submit]')].some(e=>/\b(sair|logout|logoff)\b/i.test([e.textContent,e.value,e.title,e.getAttribute('href'),e.getAttribute('onclick')].join(' ')))||/AMBIENTE RESTRITO/i.test(document.body.innerText));
   const emission=path.endsWith('/nota.aspx');
   const visible=e=>e.getClientRects().length>0;
   const advance=[...document.querySelectorAll('input[type=submit],input[type=button],button,a')].some(e=>visible(e)&&/avan[cç]ar/i.test(e.value||e.textContent));
   const advanced=emission&&([...document.querySelectorAll('textarea')].some(visible)||!advance);
   const filled=emission&&[...document.querySelectorAll('input:not([type=hidden])')].some(e=>visible(e)&&/cpf|cnpj/i.test(e.id+' '+e.name)&&e.value.replace(/\D/g,'').length>0);
   const unsafe=[...new URLSearchParams(location.search).keys()].some(k=>k!=='_ocs_refresh')||/\/(?:notaprint|logout|sair|login|cancelar[^/]*|excluir[^/]*)\.aspx$/i.test(path)||[...document.querySelectorAll('input[type=file]')].some(e=>e.files?.length);
   const reason=!authenticated?'sessão não identificada':dirty?'formulário alterado':advanced?'emissão em andamento':filled?'tomador preenchido':unsafe?'página de operação':'';
   if(!authenticated||expired){sessionBadge.textContent='OCS: sessão não confirmada — confira o login';return;}
   if(reason){const seconds=Math.max(0,Math.ceil((next-Date.now())/1000));sessionBadge.textContent='OCS: sessão em segundo plano '+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')+' — '+reason;if(!seconds){next=Date.now()+interval;void keepAlive();}return;}
   const seconds=Math.max(0,Math.ceil((next-Date.now())/1000));sessionBadge.textContent='OCS: próximo refresh '+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
   if(!seconds){navigating=true;sessionBadge.textContent='OCS: recarregando página…';const url=new URL(location.href);url.searchParams.set('_ocs_refresh',String(Date.now()));location.replace(url.href);}
  };
  const refreshTick=()=>{const settings=ocsNewOptions();if(!settings.enabled||!settings.nfRefresh){sessionBadge.hidden=true;next=Date.now()+interval;return;}sessionBadge.hidden=false;tick();};
  const timer=setInterval(refreshTick,1000);refreshTick();window.addEventListener('focus',refreshTick);document.addEventListener('visibilitychange',refreshTick);window.addEventListener('pagehide',()=>{clearInterval(timer);window.removeEventListener('focus',refreshTick);document.removeEventListener('visibilitychange',refreshTick);},{once:true});
  const request=()=>{try{return GM_getValue(key,null)}catch(e){return null}};
  const setField=(e,v)=>{if(!e||e.disabled||e.readOnly)throw Error('Campo bloqueado ou ausente.');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));};
  if(location.pathname.endsWith('/notaprint.aspx')){
   const r=request(), params=new URLSearchParams(location.search), n=params.get('nf');
   if(!r?.sent||!/^\d+$/.test(n||'')||params.get('inscricao')!=='27353800'||typeof r.actualIss!=='boolean')return;
   const prior=GM_getValue(key+':issued',null);if(prior?.id===r.id&&prior.number!==n)return;
   GM_setValue(key+':issued',{id:r.id,number:n,printed:prior?.id===r.id&&prior.printed===true});
   document.addEventListener('click',e=>{const el=e.target.closest('a,button,input[type=button],input[type=submit]');if(!el||!/^imprimir\s+nfs[-–]?e$/i.test((el.value||el.textContent||'').trim()))return;const latest=request();if(latest?.id!==r.id)return;GM_setValue(key+':issued',{id:r.id,number:n,printed:true});},true);
   return;
  }
  function snapshot(){return [...document.querySelectorAll('input,select,textarea')].filter(e=>e.getClientRects().length&&!['hidden','password','submit','button','image'].includes(e.type)).map(e=>({id:e.id||e.name,label:e.labels?.[0]?.innerText||e.title||e.id||e.name,type:e.type,value:e.value,checked:e.checked,locked:e.disabled||e.readOnly,options:e.tagName==='SELECT'?[...e.options].map(o=>({value:o.value,label:o.textContent,disabled:o.disabled})):[]}));}
  function report(){const r=request();if(!r||Date.now()-r.time>3600000)return;GM_setValue(key+':result',{id:r.id,url:location.pathname,fields:snapshot()});}
  const r=request();if(!r?.payload||r.sent||Date.now()-r.time>3600000||!location.pathname.endsWith('/nota.aspx'))return;
  const notice=document.createElement('div');notice.style.cssText='position:fixed;bottom:15px;right:15px;z-index:99999;background:#166534;color:white;padding:12px;max-width:420px;border-radius:8px';document.body.append(notice);
  const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const visible=()=>[...document.querySelectorAll('input,select,textarea')].filter(e=>e.getClientRects().length&&!e.disabled&&!e.readOnly);
  const find=(re)=>{const xs=visible().filter(e=>re.test(norm(e.id+' '+e.name+' '+(e.labels?.[0]?.innerText||'')+' '+e.title)));return xs.length===1?xs[0]:null;};
  const buttons=re=>[...document.querySelectorAll('input[type=submit],input[type=button],button')].filter(e=>e.getClientRects().length&&re.test(norm(e.value||e.textContent).trim()));
  void (async()=>{try{const fields=snapshot();const text=visible().filter(e=>e.tagName==='TEXTAREA');if(!text.length){const providers=[...document.querySelectorAll('select')].filter(e=>e.getClientRects().length&&[...e.options].some(o=>/ocs.*(?:remocao|transporte)/.test(norm(o.textContent))));const provider=providers.length===1?providers[0]:null;const selected=provider?.selectedOptions[0];if(!selected||!/ocs.*remocao/.test(norm(selected.textContent))||!/2[. ]?735[. ]?380[- ]?0|27353800/.test(selected.textContent+' '+selected.value))throw Error('Selecione OCS Remoção (IM 2.735.380-0) antes de continuar.');const date=find(/data.*prest|tbdataprest/);if(date){const now=new Date();setField(date,date.type==='date'?now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'):now.toLocaleDateString('pt-BR'));}const c=find(/cpf|cnpj/);if(!c)throw Error('CPF/CNPJ não localizado.');setField(c,r.cnpj);const cityMatch=String(r.city).match(/^(.+?)\s*-\s*([A-Z]{2})$/i);if(!cityMatch)throw Error('Município/UF não identificado.');
  const cityName=norm(cityMatch[1]).trim(), uf=cityMatch[2].toUpperCase(), capital=cityName==='sao paulo'&&uf==='SP';
  const radioLabel=e=>norm(e.labels?.[0]?.textContent||e.parentElement?.textContent||'').trim();
  const incidence=visible().filter(e=>e.type==='radio'&& (capital?/^tributado em sao paulo$/:/^tributado fora de sao paulo$/).test(radioLabel(e)));
  if(incidence.length!==1)throw Error('Local de incidência não identificado; selecione manualmente.');
  if(!incidence[0].checked)incidence[0].click();
  const wait=async fn=>{for(let i=0;i<40;i++){const v=fn();if(v)return v;await new Promise(ok=>setTimeout(ok,250));}return null;};
  const states={AC:'acre',AL:'alagoas',AP:'amapa',AM:'amazonas',BA:'bahia',CE:'ceara',DF:'distrito federal',ES:'espirito santo',GO:'goias',MA:'maranhao',MT:'mato grosso',MS:'mato grosso do sul',MG:'minas gerais',PA:'para',PB:'paraiba',PR:'parana',PE:'pernambuco',PI:'piaui',RJ:'rio de janeiro',RN:'rio grande do norte',RS:'rio grande do sul',RO:'rondonia',RR:'roraima',SC:'santa catarina',SP:'sao paulo',SE:'sergipe',TO:'tocantins'};
  const selectOption=(predicate,field)=>{const pairs=visible().filter(e=>e.tagName==='SELECT'&&field.test(norm(e.id+' '+e.name+' '+(e.labels?.[0]?.textContent||'')))).flatMap(e=>[...e.options].filter(o=>!o.disabled&&o.value&&predicate(o)).map(o=>({e,o})));return pairs.length===1?pairs[0]:null;};
  if(!capital){const state=await wait(()=>selectOption(o=>[norm(uf),states[uf]].includes(norm(o.textContent).trim())||norm(o.value)===norm(uf),/estado|(?:^|[^a-z])uf|ddluf|cbuf/));if(!state)throw Error('Estado '+uf+' não localizado; selecione manualmente.');if(state.e.value!==state.o.value){setField(state.e,state.o.value);await new Promise(ok=>setTimeout(ok,800));}
   const city=await wait(()=>selectOption(o=>norm(o.textContent).trim()===cityName,/municip|cidade/));if(!city)throw Error('Município '+r.city+' não localizado; selecione manualmente.');if(city.e.value!==city.o.value){setField(city.e,city.o.value);await new Promise(ok=>setTimeout(ok,800));}
   if(!state.e.isConnected||!city.e.isConnected||state.e.value!==state.o.value||city.e.value!==city.o.value)throw Error('Estado/município não confirmados.');}
  if(!incidence[0].checked||c.value.replace(/\D/g,'')!==r.cnpj)throw Error('Incidência ou CPF/CNPJ não confirmado.');const advance=buttons(/avancar/);if(advance.length!==1)throw Error('Avançar não localizado.');advance[0].click();return;}
  const c=fields.find(f=>/tbCPFCNPJ$/i.test(f.id));if(!c||c.value.replace(/\D/g,'')!==r.cnpj)throw Error('CPF/CNPJ divergente.');if(text.length!==1)throw Error('Descrição ambígua.');setField(text[0],formatDesc(r.payload.desc));text[0].dispatchEvent(new KeyboardEvent('keyup',{bubbles:true}));
  const missing=[];const money=r.total.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false});const moneyInputs=visible().filter(e=>e.tagName==='INPUT'&&['text','number','tel'].includes(e.type));
  const byId=moneyInputs.filter(e=>/valor.*(?:serv|total)|(?:tb|txt)valor(?:nf|nota)?$/i.test(e.id+' '+e.name)&&!/dedu|iss|liquid|unit|tribut/i.test(e.id+' '+e.name));
  const headers=[...document.querySelectorAll('td,th,label')].filter(e=>/^valor total do servi[cç]o/i.test(e.textContent.trim())&&e.textContent.trim().length<65);
  const byHeader=new Set();for(const h of headers){const row=h.closest('tr');const cell=row?.nextElementSibling?.cells?.[h.cellIndex];for(const e of moneyInputs)if(cell?.contains(e)||h.contains(e)||h.htmlFor===e.id)byHeader.add(e);}
  const value=byHeader.size===1?[...byHeader][0]:byId.length===1?byId[0]:null;
  if(value){setField(value,money);value.dispatchEvent(new KeyboardEvent('keyup',{bubbles:true}));value.dispatchEvent(new FocusEvent('blur'));const actual=value.value.replace(/\D/g,'');if(Number(actual)!==Math.round(r.total*100))missing.push('valor total (máscara não conferida)');}else missing.push('valor total');const desiredRate=Number(r.payload.rate??5);const rate=find(/aliq/);const lockedRates=[...document.querySelectorAll('input')].filter(e=>e.getClientRects().length&&/aliq/i.test(e.id+' '+e.name));const rateField=rate|| (lockedRates.length===1?lockedRates[0]:null);if(rate){setField(rate,desiredRate.toFixed(2).replace('.',','));rate.dispatchEvent(new KeyboardEvent('keyup',{bubbles:true}));rate.dispatchEvent(new FocusEvent('blur'));}if(!rateField||Number(rateField.value.replace(',','.'))!==desiredRate)missing.push('alíquota '+desiredRate.toFixed(2).replace('.',',')+'% (conferir campo oficial)');const date=find(/data.*prest|tbdataprest/);if(date){const now=new Date();setField(date,date.type==='date'?now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0'):now.toLocaleDateString('pt-BR'));}
  const issRadios=visible().filter(e=>e.type==='radio'&&/iss|retenc|retido/i.test(e.name+' '+e.id));
  const issChoice=want=>{const matches=issRadios.filter(e=>{const label=norm(e.labels?.[0]?.innerText||'').trim();return want?/^sim$/.test(label):/^nao$/.test(label);});return matches.length===1?matches[0]:null;};
  const yes=issChoice(true), no=issChoice(false);if(!yes||!no||yes.name!==no.name)throw Error('Opções oficiais de ISS não identificadas. Não emita.');
  const desired=r.payload.iss?yes:no;if(!desired.checked)desired.click();
  const emit=buttons(/^emitir\s*(>>)?$/);if(emit.length!==1)throw Error('Botão Emitir não identificado.');
  emit[0].addEventListener('click',e=>{const latest=request();if(latest?.id!==r.id||latest.sent||yes.checked===no.checked||yes.checked!==r.payload.iss){e.preventDefault();e.stopImmediatePropagation();alert('OCS: ISS divergente ou emissão já iniciada. Confira antes de emitir.');return;}latest.actualIss=yes.checked;latest.sent=true;GM_setValue(key,latest);},{capture:true});
  notice.textContent='OCS: descrição e ISS aplicados. '+(missing.length?'Preencha manualmente: '+missing.join(', ')+'. ':'')+'Confira os campos antes de emitir. Após emitir, clique em IMPRIMIR NFS-e para atualizar a fatura.';
  }catch(e){notice.textContent='OCS: '+e.message+' Não emita antes de conferir.';}})();return;
 }
 const pendingKey=key+':pending:';
 const validPath=p=>typeof p==='string'&&/^\/partner_area\/operational\/invoices\/[\w-]+\/?$/.test(p);
 const pendingFor=p=>GM_getValue(pendingKey+p,null);
 function archiveFiscal(r,issued){if(!validPath(r.path))throw Error('Fatura anterior não identificada. Confira a Prefeitura.');GM_setValue(pendingKey+r.path,{request:r,issued:issued?.id===r.id?issued:null});}
 async function resolveFiscal(path,status){
  const active=GM_getValue(key,null);
  if(active?.sent){
   const issued=GM_getValue(key+':issued',null);
   if(validPath(active.path)&&issued?.id===active.id&&/^\d+$/.test(issued.number||'')){
    try{const res=await fetch(active.path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(12000)});if(res.ok&&new URL(res.url).pathname===active.path){const doc=new DOMParser().parseFromString(await res.text(),'text/html');const links=[...doc.querySelectorAll('a[href*="/show_assign_control_number"]')];if(links.length===1&&links[0].textContent.trim()===issued.number&&GM_getValue(key,null)?.id===active.id){archiveFiscal(active,issued);GM_deleteValue(key);GM_deleteValue(key+':issued');}}}catch(e){console.warn('OCS: conferência fiscal anterior',e);}
   }
   const current=GM_getValue(key,null);
   if(current?.sent){
    const i=GM_getValue(key+':issued',null);
    const msg='Emissão anterior '+(i?.id===current.id?'NF '+i.number:'sem número confirmado')+' — '+(current.path||'fatura desconhecida');
    if(!validPath(current.path))throw Error(msg+'. Confira manualmente.');
    if(current.path===path)throw Error(msg+'. Não reemita; use Resolver pendência fiscal.');
    if(Date.now()-current.time<3600000)throw Error(msg+'. Operação recente: finalize ou use Resolver pendência fiscal.');
    if(!confirm(msg+'. Arquivar a pendência da fatura anterior e preparar outra? A nota anterior continuará bloqueada.'))throw Error('Pendência mantida.');
    if(GM_getValue(key,null)?.id!==current.id)throw Error('Pendência mudou. Tente novamente.');
    archiveFiscal(current,i);GM_deleteValue(key);GM_deleteValue(key+':issued');
   }
  }
  if(pendingFor(path))throw Error('Esta fatura possui pendência fiscal arquivada. Use Resolver pendência fiscal.');
 }
 function fiscalResolveButton(){
  const path=location.pathname,d=document.getElementById('ocs-fiscal-dialog'),active=GM_getValue(key,null),saved=pendingFor(path);
  const old=document.getElementById('ocs-fiscal-resolve');
  if(!d?.open||!validPath(path)||(!active?.sent&&!saved)){old?.remove();return;}
  if(old&&d.contains(old))return;old?.remove();
  const b=document.createElement('button');b.id='ocs-fiscal-resolve';b.type='button';b.textContent='Resolver pendência fiscal';b.style.cssText='background:#fff7ed;color:#92400e;border:1px solid #f0b76a;margin-left:8px';
  d.querySelector('[data-close]').after(b);
  b.onclick=()=>{
   const a=GM_getValue(key,null),p=pendingFor(path),r=p?.request||(a?.sent?a:null),i=p?.issued||GM_getValue(key+':issued',null);if(!r)return;
   const number=i?.id===r.id&&/^\d+$/.test(i.number||'')?String(i.number):'';
   const choice=prompt('Pendência fiscal — NF '+(number||'não identificada')+' — '+(r.path||'fatura antiga sem vínculo')+'\n1 - Nota emitida e registrada na fatura\n2 - Nota emitida, fatura não atualizada\n3 - Nota não emitida\nDigite 1, 2 ou 3:');
   if(!['1','2','3'].includes(choice))return;
   if(choice==='2'){
    if(!number||r.path!==path||!i.printed||typeof r.actualIss!=='boolean'||!r.payload?.due||!/^\d+$/.test(String(r.payload.days))||!Number.isFinite(r.total)||r.total<=0){alert('Recuperação automática indisponível: vínculo, impressão ou dados fiscais não confirmados. Abra a fatura original e confira a NF; use Repetir atualização financeira se disponível, ou atualize os campos manualmente. A pendência foi mantida.');return;}
    if(!confirm('Atualizar somente a fatura atual com a NF '+number+', sem emitir outra nota?'))return;
    try{window.__ocsFiscalApply({number,cnpj:r.cnpj,gross:r.total,discount:r.actualIss?Math.round(r.total*5)/100:0},String(r.payload.days),r.payload.due);d.close();}catch(e){alert(e.message);}return;
   }
   let confirmedNumber=number;
   if(choice==='1'){
    if(!confirmedNumber){confirmedNumber=prompt('Informe o número da NF já emitida e registrada:')||'';if(!/^\d+$/.test(confirmedNumber))return;}
    if(prompt('Confira na Prefeitura e na fatura ORIGINAL o número de controle '+confirmedNumber+', vencimento, ISS e atualização financeira. Somente se estiver tudo correto, digite '+confirmedNumber+':')!==confirmedNumber)return;
    if(r.path===path){const control=document.querySelector('a[href*="/show_assign_control_number"]');if(control?.textContent.trim()!==confirmedNumber){alert('Número de controle da fatura atual não confere. Pendência mantida.');return;}}
   }else{
    if(number){alert('Já existe NF identificada. Não é permitido liberar como não emitida.');return;}
    if(prompt('Somente após confirmar na Prefeitura que NÃO existe nota emitida, digite SEM NOTA:')!=='SEM NOTA')return;
   }
   if(p?pendingFor(path)?.request?.id!==r.id:GM_getValue(key,null)?.id!==r.id){alert('Pendência mudou. Abra novamente o painel.');return;}
   GM_setValue(key+':resolved:'+r.id,{request:r,issued:i?.id===r.id?i:null,number:confirmedNumber||null,resolution:choice==='1'?'confirmed-registered':'confirmed-not-issued',resolvedAt:Date.now()});
   if(p)GM_deleteValue(pendingKey+path);
   if(GM_getValue(key,null)?.id===r.id){GM_deleteValue(key);GM_deleteValue(key+':issued');}
   location.reload();
  };
 }
 const fiscalDetail=()=>/^\/partner_area\/operational\/invoices\/[\w-]+\/?$/.test(location.pathname);
 const fiscalCanIssue=()=>{const a=document.querySelector('a[href*="/show_assign_control_number"]');return !!a&&/^(?:n[º°o.]?\s*de\s*controle|número\s*de\s*controle|[-–—])$/i.test(a.textContent.trim());};
 const mount=()=>{fiscalResolveButton();if(!ocsNewOptions().enabled||!ocsNewOptions().nfFiscal||!fiscalDetail()||(!fiscalCanIssue()&&!pendingFor(location.pathname)&&!GM_getValue(key,null)?.sent)){document.getElementById('ocs-fiscal-pilot')?.remove();return;}const anchor=document.getElementById('ocs-nf-add')||[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].find(e=>/informações da fatura/i.test(e.textContent.trim()));if(!anchor||document.getElementById('ocs-fiscal-pilot'))return;const b=document.createElement('button');b.id='ocs-fiscal-pilot';b.type='button';b.textContent=fiscalCanIssue()?'Emitir Nota':'Pendência fiscal';b.style.cssText='margin-left:6px;padding:5px 10px;background:#166534;color:white;border:0;border-radius:5px';anchor.after(b);b.onclick=()=>{
 if(!fiscalCanIssue()){mount();return;}
 if(document.getElementById('ocs-fiscal-dialog'))return;const d=document.createElement('dialog');d.id='ocs-fiscal-dialog';d.style.cssText='width:min(850px,94vw);max-height:85vh;overflow:auto;padding:20px;border:1px solid #bbb;border-radius:10px;background:white;color:#172033';d.innerHTML='<h3>OCS — Preparar nota fiscal</h3><p>Confira a descrição do MACRO BD antes de continuar.</p><p data-status></p><div data-summary></div><div data-review></div><label>Descrição (conferir MACRO BD)</label><textarea style="width:100%;height:90px"></textarea><label hidden>Prazo (dias) <input data-days type="number" min="0" max="3650" placeholder="Aguarde" disabled></label> <label>Alíquota ISS (%) <input data-rate type="text" inputmode="decimal" value="5,00" readonly aria-readonly="true" style="width:85px;background:#eee;color:#555"></label><p><span>ISS retido pelo tomador: </span><label style="display:inline-flex;align-items:center;gap:5px;margin-right:16px"><input type="radio" name="ocs-fiscal-iss" data-iss value="sim" required style="appearance:auto;width:16px;height:16px"> Sim</label><label style="display:inline-flex;align-items:center;gap:5px"><input type="radio" name="ocs-fiscal-iss" data-iss value="nao" required style="appearance:auto;width:16px;height:16px"> Não</label></p><p><button data-open hidden disabled>Abrir Prefeitura</button> <button data-close>Fechar</button></p><div data-fields></div>';document.body.append(d);d.showModal();d.style.cssText='width:min(920px,94vw);max-width:94vw;max-height:90vh;overflow:auto;padding:24px;border:0;border-radius:14px;background:#fff;color:#172033;box-shadow:0 20px 70px #0004';const style=document.createElement('style');style.textContent=`#ocs-fiscal-dialog{font:14px/1.5 system-ui,sans-serif} #ocs-fiscal-dialog h3{font-size:22px;margin:0 0 8px;color:#38251c} #ocs-fiscal-dialog p{margin:8px 0} #ocs-fiscal-dialog input,#ocs-fiscal-dialog select,#ocs-fiscal-dialog textarea{font:inherit;border:1px solid #cbd5e1;border-radius:6px;padding:8px;box-sizing:border-box;color:#172033;background:white} #ocs-fiscal-dialog :disabled{background:#f1f5f9;color:#64748b} #ocs-fiscal-dialog button{font:inherit;border:1px solid #cbd5e1;border-radius:7px;padding:8px 12px;cursor:pointer;background:#fff} #ocs-fiscal-dialog [data-open]{background:#166534;color:white} #ocs-fiscal-dialog [data-review]:not(:empty){background:#fffbeb;border:1px solid #f0d28a;padding:14px;border-radius:8px;margin:12px 0} #ocs-fiscal-dialog [data-fields]{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;border-top:1px solid #ddd;padding-top:12px} #ocs-fiscal-dialog [data-fields] label{display:flex!important;flex-direction:column;gap:4px;min-width:0} #ocs-fiscal-dialog [data-fields] input:not([type=checkbox]),#ocs-fiscal-dialog [data-fields] select{width:100%} #ocs-fiscal-dialog [data-fields] p{grid-column:1/-1} #ocs-fiscal-dialog [data-summary]{white-space:pre-line;background:#f1f5f9;border-radius:8px;padding:12px;margin:10px 0}`;d.append(style);let worker=null;let req=null;let selectedMacro=null;let prepared=false;const status=d.querySelector('[data-status]'),open=d.querySelector('[data-open]');d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>{if(req&&GM_getValue(key,null)?.id===req.id&&!GM_getValue(key,null)?.sent){GM_deleteValue(key);GM_deleteValue(key+':result');}d.remove();};
 const prepare=async()=>{try{
 status.textContent='Lendo cadastro da fatura…';
 const live=document.body.innerText.match(/CPF\s*\/\s*CNPJ\s*:?\s*([\d.\/-]+)/i)?.[1];
 const codes=[...new Set([...document.querySelectorAll('a[href*="/operational/customers/"]')].map(a=>a.textContent.trim().match(/\s(\d+)$/)?.[1]).filter(Boolean))];
 if(!live||codes.length!==1)throw Error('Cadastro: CPF/CNPJ ou código do cliente não identificado.');
 status.textContent='Obtendo PDF da fatura…';
 const link=document.querySelector('a[title="Download Fatura do Cliente"]');if(!link)throw Error('Link nativo do PDF não encontrado.');
 const url=new URL(link.href,location.href);if(url.origin!==location.origin||!url.pathname.startsWith('/partner_area/templates/')||!url.pathname.endsWith('/generate')||url.searchParams.get('target_id')!==location.pathname.split('/').filter(Boolean).pop())throw Error('Link de geração não corresponde à fatura.');
 const res=await fetch(url.href,{credentials:'same-origin',cache:'no-store',headers:{'X-Requested-With':'XMLHttpRequest','Accept':'application/pdf, */*; q=0.01'},signal:AbortSignal.timeout(30000)});if(!res.ok)throw Error('PDF: HTTP '+res.status);
 const raw=new Uint8Array(await res.arrayBuffer());
 const decodeInvoicePdf=(raw)=>{
   const signature=b=>b.length>=5&&b[0]===37&&b[1]===80&&b[2]===68&&b[3]===70&&b[4]===45;
   if(signature(raw))return {bytes:raw,format:'binário'};
   let text=new TextDecoder().decode(raw).trim();
   if(text.startsWith('"')){try{const parsed=JSON.parse(text);if(typeof parsed==='string')text=parsed;}catch{}}
   text=text.replace(/^data:application\/pdf;base64,/i,'').replace(/\s/g,'').replace(/-/g,'+').replace(/_/g,'/');
   if(!text.startsWith('JVBERi0')||!/^[A-Za-z0-9+/]+={0,2}$/.test(text)||text.length%4===1)throw Error('Formato não reconhecido');
   const decoded=atob(text.padEnd(Math.ceil(text.length/4)*4,'='));
   const bytes=Uint8Array.from(decoded,c=>c.charCodeAt(0));
   if(!signature(bytes))throw Error('Assinatura inválida após decodificação');
   return {bytes,format:'Base64'};
 };
 let decoded;try{decoded=decodeInvoicePdf(raw);}catch(err){throw Error('PDF não reconhecido: HTTP '+res.status+' | '+(res.headers.get('content-type')||'sem tipo')+' | '+raw.length+' bytes | início hex: '+Array.from(raw.slice(0,12),b=>b.toString(16).padStart(2,'0')).join(' ')+' | '+err.message);}
 const {bytes,format}=decoded;
 if(!d.open)return;
 status.textContent='PDF capturado ('+format+'): '+bytes.length+' bytes. Conferindo itens…';
 const lib=globalThis.pdfjsLib;lib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';const pdf=await lib.getDocument({data:bytes,isEvalSupported:false}).promise;let t='';try{for(let i=1;i<=pdf.numPages;i++)t+=(await (await pdf.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+' ';}finally{await pdf.destroy();}t=t.replace(/\s+/g,' ');
 const c=t.match(/CPF\s*\/\s*CNPJ\s*:\s*([\d.\/-]+)/i)?.[1];if(!c||c.replace(/\D/g,'')!==live.replace(/\D/g,''))throw Error('CNPJ do PDF divergente.');
 const num=v=>Number(v.replace(/\./g,'').replace(',','.'));
 const q=t.match(/Qtd Caçambas\s+Valor Caçambas\s+Qtd Itens Simples\s+Valor Itens Simples\s+([\d.,]+)\s+R\$\s*([\d.,]+)\s+([\d.,]+)\s+R\$\s*([\d.,]+)/i)||t.match(/Qtd Caçambas\s+([\d.,]+)\s+Valor Caçambas\s+R\$\s*([\d.,]+)\s+Qtd Itens Simples\s+([\d.,]+)\s+Valor Itens Simples\s+R\$\s*([\d.,]+)/i);if(!q)throw Error('Totalizadores da fatura não reconhecidos.');
 const qty=num(q[1]),caTotal=num(q[2]),extraQty=num(q[3]),extraTotal=num(q[4]),total=caTotal+extraTotal;
 const gross=t.match(/Valor Total da Fatura\s+R\$\s*([\d.,]+)/i)||t.match(/Subtotal da Fatura\s+Desconto da Fatura\s+Valor Total da Fatura\s+R\$\s*[\d.,]+\s+R\$\s*[\d.,]+\s+R\$\s*([\d.,]+)/i);if(!gross||Math.round(num(gross[1])*100)!==Math.round(total*100))throw Error('Total bruto divergente ou desconto: confira manualmente.');
 const orders=[...t.matchAll(/Pedido\s+[\w.]+:\s*(.*?)\s+R\$\s*([\d.,]+)/gi)];const obraKey=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\b(?:AV|AVENIDA|R|RUA|EST|ESTRADA|AL|ALAMEDA|TV|TRAVESSA)\.?\s+/g,'').replace(/\bPROF\.?\s+/g,'PROFESSOR ').replace(/\b(?:N[º°O.]?|NUMERO)\s*(?=\d)/g,'').replace(/\b0+(?=\d)/g,'').replace(/[^A-Z0-9]/g,'');
 const obraParts=v=>{const clean=String(v).replace(/\b\d{5}-?\d{3}\b.*$/,'').trim();const m=clean.match(/^(.+?)[,\s]+(?:n[º°o.]?\s*)?(\d+)(?=\s*(?:[,;–-]|$))/i);return m?{street:obraKey(m[1]),number:String(Number(m[2]))}:null;};
 const sameObra=(a,b)=>{const x=obraParts(a),y=obraParts(b);return !!(x&&y&&x.street===y.street&&x.number===y.number);};
 const paidOrders=orders.filter(m=>num(m[2])>0);const addresses=[];for(const m of paidOrders){const a=normalizeFiscalAddress(m[1].trim());if(!addresses.some(b=>sameObra(a,b)||obraKey(a)===obraKey(b)))addresses.push(a);}const addr=addresses[0];if(!addr)throw Error('Endereço da obra cobrada não reconhecido.');
 const items=[...t.matchAll(/Caçamba\s+(?:GG-[\w-]+\s+)?(?=\d+(?:[.,]\d+)?\s*m[³3])(?:(?!Caçamba\s|Desconto|Pedido\s+[\w.]+:).)*?([\d]+,\d{2})\s+R\$\s*([\d.,]+)\s+R\$\s*([\d.,]+)/gi)].filter(m=>num(m[3])>0);if(!items.length||items.reduce((n,m)=>n+num(m[1]),0)!==qty||Math.round(items.reduce((n,m)=>n+num(m[3]),0)*100)!==Math.round(caTotal*100))throw Error('Itens individuais não conferem com totalizador.');
 const addressKey=v=>normalizeFiscalAddress(v).replace(/\b0+(?=\d)/g,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\bAV\.?\s+/g,'AVENIDA ').replace(/[^A-Z0-9]/g,'');
 const addressQuantities=new Map();const priceAddresses=new Map();for(const m of items){const order=orders.findLast(o=>o.index<m.index);if(!order)throw Error('Endereço de caçamba não identificado.');const price=Math.round(num(m[2])*100),address=normalizeFiscalAddress(order[1].trim()).replace(/(,\s*)0+(?=\d)/g,'$1');if(!priceAddresses.has(price))priceAddresses.set(price,new Map());priceAddresses.get(price).set(addressKey(address),address);const key=price+":"+addressKey(address);const entry=addressQuantities.get(key)||{price,address,qty:0};entry.qty+=num(m[1]);addressQuantities.set(key,entry);}
 const extras=[];
 if(extraQty||extraTotal){for(let i=0;i<orders.length;i++){const o=orders[i];let block=t.slice(o.index+o[0].length,orders[i+1]?.index??t.length).split(/CÁLCULOS/i)[0];const header=block.match(/Total\s*\(R\$\)/i);if(!header)continue;block=block.slice(header.index+header[0].length);const stop=block.search(/Desconto\s*\(-R\$\)/i);if(stop>=0)block=block.slice(0,stop);let cursor=0;for(const m of block.matchAll(/([\d]+,\d{2})\s+R\$\s*([\d.,]+)\s+R\$\s*([\d.,]+)/g)){const label=block.slice(cursor,m.index).trim();cursor=m.index+m[0].length;if(num(m[3])===0)continue;if(/^Caçamba\s+(?:GG-[\w-]+\s+)?\d+(?:[.,]\d+)?\s*m[³3]/i.test(label))continue;if(!label||label.length>180||/FATURA Nº|Caçamba\s+GG-|Desconto/i.test(label)||Math.round(num(m[1])*num(m[2])*100)!==Math.round(num(m[3])*100))throw Error('Item adicional ambíguo: confira a fatura.');extras.push({label,qty:num(m[1]),price:num(m[2]),total:num(m[3]),address:normalizeFiscalAddress(o[1].trim())});}}
 if(Math.abs(extras.reduce((n,x)=>n+x.qty,0)-extraQty)>0.00001||Math.round(extras.reduce((n,x)=>n+x.total,0)*100)!==Math.round(extraTotal*100))throw Error('Itens adicionais não conferem com totalizador.');}
 const extraLines=extras.map(x=>x.label.toUpperCase()+' — QUANTIDADE ('+x.qty.toLocaleString('pt-BR')+') — ('+x.address+'), VALOR UNITÁRIO '+x.price.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+'.');
 const cities=paidOrders.map(o=>o[1].match(/\s+-\s*([^–-]+?)\s+-\s*([A-Z]{2})\s*$/i)).filter(Boolean).map(m=>m[1].trim()+' - '+m[2]);if(!cities.length||new Set(cities).size!==1)throw Error('Município não identificado ou múltiplos municípios.');
 await resolveFiscal(location.pathname,status);req={id:crypto.randomUUID(),time:Date.now(),cnpj:live.replace(/\D/g,''),city:cities[0],code:codes[0],qty,total,addr,addresses};
 status.textContent='CNPJ '+live+' | '+qty+' caçambas | R$ '+total.toFixed(2)+' | '+addr;
 status.textContent="Consultando MACRO BD…";
 const rows=await window.__ocsFiscalMacro();const candidates=rows.filter(r=>new RegExp('^N'+req.code+'[A-Z]*$','i').test(r[0].trim()));const templateMatches=r=>{const text=String(r[1]||'');const segments=[...text.matchAll(/\(([^()]+)\)/g)].map(m=>m[1]);return segments.some(v=>sameObra(addr,v))||text.split(/[|;\n]/).some(v=>sameObra(addr,v));};
 const exact=candidates.filter(templateMatches);let selected=addresses.length===1&&exact.length===1?exact[0]:null;
 if(!selected){if(!candidates.length)throw Error('MACRO BD: nenhum modelo cadastrado para N'+req.code+'.');status.textContent=addresses.length>1?'Mais de uma obra cobrada. Confira antes de escolher o modelo.':'MACRO BD: endereço sem correspondência única. Selecione a obra manualmente.';const review=d.querySelector('[data-review]');const box=document.createElement('div');const info=document.createElement('p');info.textContent='Obra(s) da fatura: '+addresses.join('; ');const select=document.createElement('select');select.add(new Option('Selecione o modelo da obra',''));candidates.forEach((r,i)=>select.add(new Option(r[0]+' — '+String(r[1]||'').slice(0,220),String(i))));const preview=document.createElement('p');select.onchange=()=>{preview.textContent=select.value===''?'':String(candidates[Number(select.value)][1]||'');};const confirmButton=document.createElement('button');confirmButton.type='button';confirmButton.textContent='Confirmar modelo da obra';box.append(info,select,preview,confirmButton);review.append(box);selected=await new Promise(resolve=>{confirmButton.onclick=()=>{if(select.value==='')return;if(addresses.length>1&&!confirm('Esta fatura contém mais de uma obra. Confirma que o modelo selecionado é adequado para todas?'))return;resolve(candidates[Number(select.value)]);};});box.remove();if(!d.open)return;}
 selectedMacro=selected;const allocateFiscal=(template,items,num,qty,total)=>{
 const cents=v=>Math.round(num(v)*100);
 const groups=new Map();for(const m of items){const p=cents(m[2]),q=num(m[1]);if(Math.round(q*p)!==cents(m[3]))throw Error('Quantidade e preço individual não conferem.');groups.set(p,(groups.get(p)||0)+q);}
 const re=/(QUANTIDADE\s*\()\s*[\d.,]*\s*(\))(?:(?!QUANTIDADE\s*\()[\s\S])*?VALOR UNIT[ÁA]RIO\s*R\$\s*([\d.,]+)/gi;
 const slots=[...template.matchAll(re)], count=[...template.matchAll(/QUANTIDADE\s*\(/gi)].length;
 const multi=count>1||groups.size>1;
 if(!multi)return {desc:template.replace(/(QUANTIDADE\s*\()\s*\d*\s*(\))/i,(_,a,b)=>a+qty+b),multi:false,ok:true,groups};
 const addressSlots=/(QUANTIDADE\s*\(\s*[\d.,]*\s*\)\s*(?:(?!QUANTIDADE\s*\(|\|)[\s\S])*?)\(([^()]+)\)(\s*,?\s*VALOR UNIT[ÁA]RIO\s*R\$\s*)([\d.,]+)/gi;
 const parsed=[...template.matchAll(addressSlots)];
 const assigned=new Map();let ok=parsed.length===count&&count>0;
 for(const g of addressQuantities.values()){
   const matching=parsed.filter(s=>sameObra(s[2],g.address));
   const exact=matching.filter(s=>cents(s[4])===g.price);
   const pool=exact.length?exact:matching;
   const signature=s=>s[1].replace(/(QUANTIDADE\s*\()\s*[\d.,]*\s*(\))/i,'$1$2').trim().toUpperCase();
   if(!pool.length||new Set(pool.map(signature)).size!==1){ok=false;break;}
   const s=pool[0];if(!assigned.has(s.index))assigned.set(s.index,[]);assigned.get(s.index).push(g);
 }
 if(ok){const desc=template.replace(addressSlots,(full,prefix,old,suffix,price,index)=>(assigned.get(index)||[]).map(g=>prefix.replace(/(QUANTIDADE\s*\()\s*[\d.,]*\s*(\))/i,(_,a,b)=>a+g.qty.toLocaleString('pt-BR')+b)+'('+g.address+')'+suffix+(g.price/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})).join('.\n')).replace(/(?:\s*\|\s*){2,}/g,' | ').replace(/\s*\|\s*\.\s*/g,' | ');
 return {desc,multi:true,ok:true,groups,byAddress:true};}
 return {desc:template,multi:true,ok:false,groups};
 };const allocation=allocateFiscal(selected[1],items,num,qty,caTotal);let desc=allocation.desc;if(extraLines.length){const pos=desc.search(/FATUR(?:A|D)|PAGAMENTO/i);desc=pos<0?desc+" | "+extraLines.join(" | "):desc.slice(0,pos)+extraLines.join(" | ")+" | "+desc.slice(pos);}const area=d.querySelector('textarea');area.value=formatDesc(desc);const review=d.querySelector('[data-review]');const norm=v=>normalizeFiscalAddress(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\bAV\.?\s+/g,'AVENIDA ').replace(/[^A-Z0-9]/g,'');const match=desc.match(/(?:VIAGEM(?:\(NS\)|NS|S)?\s+DE\s+ENTULHO\s*)\(([^()]+)\)/i);const macroAddr=match?.[1]||'';const actual=addresses.join('; ');const fiscalAddressSlots=/(QUANTIDADE\s*\(\s*[\d.,]*\s*\)\s*(?:(?!QUANTIDADE\s*\(|\|)[\s\S])*?)\(([^()]+)\)(\s*,?\s*VALOR UNIT[ÁA]RIO\s*R\$\s*([\d.,]+))/gi;const replaceFiscalAddresses=(value,keep)=>{const covered=new Set();const result=value.replace(fiscalAddressSlots,(full,prefix,old,suffix,price)=>{if(/—\s*$/.test(prefix))return full;const p=Math.round(num(price)*100);const group=priceAddresses.get(p)||(priceAddresses.size===1&&!allocation.multi?[...priceAddresses.values()][0]:null);if(!group)return full;covered.add(priceAddresses.has(p)?p:[...priceAddresses.keys()][0]);const seen=new Map();for(const a of (keep?old.split(';').map(x=>x.trim()).filter(Boolean):[...group.values()]))seen.set(addressKey(a),a);if(keep)return prefix+'('+[...seen.values()].join('; ')+')'+suffix;const actualPrice=priceAddresses.has(p)?p:[...priceAddresses.keys()][0];return [...addressQuantities.values()].filter(x=>x.price===actualPrice).map(x=>prefix.replace(/(QUANTIDADE\s*\()\s*[\d.,]*\s*(\))/i,(_,a,b)=>a+x.qty.toLocaleString('pt-BR')+b)+'('+x.address+')'+suffix).join('.\n');});if(covered.size!==priceAddresses.size)throw Error('Nem todos os grupos de preço possuem endereço identificado; edite manualmente.');return result;};const unitPrices=[...new Set(items.map(m=>num(m[2])))];const fmt=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});d.querySelector('[data-summary]').textContent=`${qty} caçambas (${fmt(caTotal)}) | Itens adicionais: ${extraQty} (${fmt(extraTotal)}) | Total: ${fmt(total)} | Unitário(s): ${unitPrices.map(fmt).join(', ')}\nEndereços da prestação:\n${[...priceAddresses].map(([p,a])=>fmt(p/100)+': '+[...a.values()].join('; ')).join('\n')}`;if(allocation.multi||extras.length){const note=document.createElement('p');note.textContent=(allocation.ok?'Quantidades distribuídas pelos endereços e preços da fatura. Confirme os materiais, pois o resíduo cadastrado pode divergir.':'Distribuição ambígua: preencha as quantidades manualmente.')+' | '+[...allocation.groups].map(([p,q])=>q+' × '+fmt(p/100)).join(' | ');review.append(note);const check=document.createElement('label');const input=document.createElement('input');input.type='checkbox';input.dataset.materialConfirm='1';check.style.display='block';check.append(input,document.createTextNode(' Conferi materiais, quantidades e valores da descrição.'));review.append(check);area.addEventListener('input',()=>{input.checked=false;});}const macroPrice=desc.match(/VALOR UNIT[ÁA]RIO\s*R\$\s*([\d.,]+)/i);if(!allocation.multi&&macroPrice&&(unitPrices.length!==1||num(macroPrice[1])!==unitPrices[0])){const warning=document.createElement('p');warning.textContent='Valor unitário divergente: MACRO '+macroPrice[1]+' / fatura '+unitPrices.map(fmt).join(', ')+'. Confira a descrição; nenhum valor foi substituído.';review.append(warning);if(unitPrices.length===1){const fix=document.createElement('button');fix.type='button';fix.textContent='Usar valor unitário da fatura';fix.onclick=()=>{if(confirm('Substituir valor unitário nesta nota?')){area.value=area.value.replace(/(VALOR UNIT[ÁA]RIO\s*R\$\s*)[\d.,]+/i,(_,prefix)=>prefix+unitPrices[0].toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}));fix.disabled=true;}};review.append(fix);}}if(!allocation.byAddress&&(!macroAddr||addresses.length>1||!addresses.some(a=>norm(a)===norm(macroAddr)))){const title=document.createElement('strong');title.textContent='Conferir endereço fiscal';const info=document.createElement('p');info.textContent='MACRO BD: '+(macroAddr||'endereço não identificado automaticamente')+' | Fatura: '+actual;review.append(title,info);const choice=document.createElement('select');choice.add(new Option('Selecione como tratar o endereço',''));choice.add(new Option('Manter endereço do MACRO BD','keep'));choice.add(new Option('Utilizar endereço(s) da fatura','replace'));choice.add(new Option('Editar manualmente a descrição','manual'));review.append(choice);const msg=document.createElement('p');review.append(msg);const originalAddressDesc=area.value;let lastAddressDesc=area.value;let initialAddressChoice=true;choice.onchange=()=>{if(choice.value==='manual'){area.focus();msg.textContent='Edite a descrição acima conforme a orientação do cliente.';return;}if(area.value!==lastAddressDesc){choice.value='manual';msg.textContent='Descrição editada; confira os endereços manualmente.';return;}try{if(choice.value==='replace'&&!initialAddressChoice&&!confirm('Substituir os endereços fiscais pelos endereços da fatura, um por linha?')){choice.value='keep';}area.value=replaceFiscalAddresses(originalAddressDesc,choice.value==='keep');if(choice.value==='replace')area.value=area.value.replace(/\s*\|\s*(?=QUANTIDADE|[^|\n]+? — QUANTIDADE|FATUR(?:A|D)|PAGAMENTO)/gi,'\n');lastAddressDesc=area.value;area.dispatchEvent(new Event('input'));msg.textContent=choice.value==='keep'?'Endereços fiscais do MACRO mantidos; confira possíveis endereços históricos ou de outros grupos.':'Endereços da fatura em linhas individuais.';}catch(err){choice.value='manual';msg.textContent=err.message;area.focus();}};choice.value=addresses.length>1||allocation.multi?'replace':'keep';choice.onchange();initialAddressChoice=false;}status.textContent='MACRO '+selected[0]+' localizado — confira descrição e valores.';const terms=fiscalDays(area.value,selected[3]);const daysField=d.querySelector('[data-days]');daysField.value=terms.days??'';daysField.disabled=false;daysField.placeholder='Dias';const source=document.createElement('small');source.hidden=true;source.textContent='Prazo: '+terms.source;daysField.parentElement.after(source);let manualDays=false;const refreshDays=()=>{if(manualDays)return;const result=fiscalDays(area.value,selected[3]);daysField.value=result.days??'';source.textContent='Prazo: '+result.source;};daysField.addEventListener('input',()=>{manualDays=true;source.textContent='Prazo: ajuste manual';});area.addEventListener('input',refreshDays);action.addEventListener('click',refreshDays,true);prepared=true;action.disabled=false;return;
 }catch(err){status.textContent=err.message;}};setTimeout(()=>{fiscalResolveButton();prepare();},0);

 const action=document.createElement('button');action.type='button';action.textContent='Continuar para emissão';action.disabled=true;action.style.cssText='background:#166534;color:white';open.parentElement.append(action);
 action.onclick=async()=>{try{if(!prepared||!req||!selectedMacro)throw Error('Aguarde MACRO BD.');const desc=formatDesc(d.querySelector('textarea').value.trim());if(!desc||desc.length>1950)throw Error('Confira descrição (máximo 1950 caracteres).');if([...d.querySelectorAll('[data-review] select')].some(x=>!x.value))throw Error('Resolva a divergência de endereço.');const materialCheck=d.querySelector('[data-material-confirm]');if(materialCheck&&!materialCheck.checked)throw Error('Confirme a distribuição de materiais e valores.');const rate=5;let chosen=d.querySelector('[data-days]').value;if(!chosen){chosen=prompt('Informe o prazo de pagamento em dias para atualizar o vencimento:','');if(chosen===null)return;}if(!/^\d+$/.test(chosen)||Number(chosen)>3650)throw Error('Prazo inválido.');const truck=req.cnpj==='05104748000158';if(truck&&Number(chosen)<15)throw Error('Truck Bus: mínimo 15 dias.');const due=new Date();due.setHours(12,0,0,0);due.setDate(due.getDate()+Number(chosen));if(truck)while(due.getDay()!==3)due.setDate(due.getDate()+1);const iso=due.getFullYear()+'-'+String(due.getMonth()+1).padStart(2,'0')+'-'+String(due.getDate()).padStart(2,'0');if(GM_getValue(key,null)?.sent||pendingFor(location.pathname))throw Error('Pendência fiscal detectada. Confira antes de repetir.');window.__ocsFiscalPreflight(req);const iss=d.querySelector('[data-iss]:checked')?.value;if(!['sim','nao'].includes(iss))throw Error('Selecione ISS retido: Sim ou Não.');req.path=location.pathname;req.payload={desc,days:chosen,due:iso,rate,iss:iss==='sim'};req.time=Date.now();GM_deleteValue(key+':issued');GM_setValue(key,req);worker=window.open(origin+'/contribuinte/nota.aspx','ocsFiscal0902');if(!worker)throw Error('Permita abertura da Prefeitura.');action.disabled=true;status.textContent='Confira e emita na Prefeitura. Mantenha esta janela aberta.';const until=Date.now()+3600000;while(d.open&&Date.now()<until){const issued=GM_getValue(key+':issued',null);if(issued?.id===req.id){status.textContent='NF '+issued.number+' identificada. Clique em IMPRIMIR NFS-e na Prefeitura.';if(issued.printed){const latest=GM_getValue(key,null);if(latest?.id!==req.id||latest.path!==location.pathname||typeof latest.actualIss!=='boolean')throw Error('Vínculo fiscal não conferido. Não reemita.');const discount=latest.actualIss?Math.round(req.total*rate)/100:0;window.__ocsFiscalApply({number:issued.number,cnpj:req.cnpj,gross:req.total,discount},chosen,iso);d.close();return;}}await new Promise(r=>setTimeout(r,800));}throw Error('Emissão não confirmada. Consulte a Prefeitura antes de repetir.');}catch(e){status.textContent=e.message;}};
 };};mount();let pending=false;const schedule=()=>{if(pending)return;pending=true;setTimeout(()=>{pending=false;const anchor=document.getElementById('ocs-nf-add'), button=document.getElementById('ocs-fiscal-pilot');if(anchor&&button&&anchor.parentElement!==button.parentElement)anchor.after(button);mount();},120);};const obs=new MutationObserver(()=>{if(fiscalDetail()||document.getElementById('ocs-fiscal-pilot'))schedule();});obs.observe(document.documentElement,{childList:true,subtree:true});for(const ev of ['turbo:load','turbo:render','turbo:frame-load','turbolinks:load','pageshow','popstate','focus','visibilitychange']){window.addEventListener(ev,schedule);document.addEventListener(ev,schedule);}setInterval(()=>{if(fiscalDetail()) {if(!document.getElementById('ocs-fiscal-pilot'))schedule();fiscalResolveButton();}},2000);ocsOnPageUpdate(schedule);

}

if(location.origin === "https://nfe.prefeitura.sp.gov.br") { fiscalPilot(); } else {


(function () {
    'use strict';

    // Prefere a versão informada pelo gerenciador, com fallback alinhado ao @version.
    const VERSION = (typeof GM_info !== 'undefined' && GM_info?.script?.version) || '0.9.84';
    const PREFIX = 'ocs0739';

    if (window.__OCS_0739__) return;
    window.__OCS_0739__ = true;

    const OCS_THEME_AVAILABLE = location.origin === 'https://app.cacambasonline.com' &&
        (location.pathname === '/partner_area' || location.pathname.startsWith('/partner_area/'));

    const OCS_THEME_KEY = 'ocs-appearance-theme';
    const OCS_LEGACY_THEME_KEY = 'ocs-appearance-teal';
    const OCS_THEME_STYLE = 'ocs-appearance-css';
    const OCS_THEMES = Object.freeze({
        original: {name:'Visual original', description:'Usa a aparência padrão do sistema.'},



        atlas: {name:'Atlas', description:'Botões arredondados com brilho suave, campos curvos e abas com indicador azul.', advanced:true, colors:['#182d49','#245480','#e9f1f8','#f2f7fc','#fff','#c3d5e7','#1c344c','#4c6176']},
        graphite: {name:'Grafite e âmbar', description:'Botões de cantos retos com acabamento fosco, campos delineados e detalhes em âmbar.', advanced:true, colors:['#27292d','#78500d','#efeeeb','#f7f5f0','#fffdf8','#d7d1c6','#312a20','#60574a']},


        titanium: {name:'Titânio', description:'Acabamento metálico, relevo discreto e campos estruturados.', advanced:true, colors:['#293746','#52677e','#e8edf2','#f2f5f8','#fff','#c4cdd7','#243344','#526171']},
        emerald: {name:'Esmeralda', description:'Botões ovais, cartões elevados e abas suaves.', advanced:true, colors:['#123d35','#08765c','#e8f5ef','#f1faf5','#fff','#bedbd0','#193e34','#47665b']},
        onyx: {name:'Ônix', description:'Contraste elevado, acabamento geométrico e contornos definidos.', advanced:true, colors:['#171923','#5145a5','#eeedf7','#f6f5fc','#fff','#ccc8e2','#242337','#59556e']},
        cobalt: {name:'Cobalto', description:'Visual tecnológico, abas destacadas e botões modernos.', advanced:true, colors:['#142b60','#245dcc','#eaf0ff','#f3f6ff','#fff','#c1d0f0','#20335b','#4c6084']}
    });
    function readOCSTheme() {
        try {
            const selected = localStorage.getItem(OCS_THEME_KEY);
            if (selected === null && localStorage.getItem(OCS_LEGACY_THEME_KEY) === 'true') return 'original';
            return Object.hasOwn(OCS_THEMES, selected) ? selected : 'original';
        } catch (_) { return 'original'; }
    }
    const OCS_ICON_DRAWINGS = {
        home:'M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10',
        orders:'M6 5H4v16h16V5h-2M9 3h6l2 4H7l2-4ZM8 12l1 1 2-2m2 1h4m-9 5h9',
        tag:'M3 5h11l7 7-7 7H3zM7 12h.1',
        external:'M13 4h7v7m0-7-9 9m-1-8H4v15h15v-6',
        truck:'M2 5h13v12h-3m-5 0H2V5m13 5h4l3 4v3h-2m-5 0h1M9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm9 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
        car:'m4 11 2-5h12l2 5M4 11h16v7H4zM6 18v2m12-2v2m-11-6h2m6 0h2',
        person:'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21c0-8 16-8 16 0',
        bookmark:'M6 3h12v18l-6-4-6 4z',
        checked:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-4 9 3 3 5-6',
        money:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 3v12m3-10h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9',
        dumpster:'M3 7h18l-3 12H6L3 7Zm5 4 1 5m7-5-1 5M5 4h14',
        route:'M4 5h9M4 12h16M4 19h9M16 5h4m-4 14h4',
        layers:'m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5',
        navigation:'m4 11 16-7-7 16-2-7z',
        invoice:'M5 3h14v18l-3-2-4 2-4-2-3 2zM8 8h8m-8 4h8m-8 4h5',
        leaf:'M20 4c0 9-3 14-9 14-4 0-6-2-6-5 0-6 7-9 15-9ZM4 21l10-10',
        file:'M5 3h9l5 5v13H5zM14 3v6h5m-9 4h4m-4 4h6',
        heart:'M12 20 4 12C-1 6 7 2 12 8c5-6 13-2 8 4z',
        badge:'M6 3h12v18H6zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM9 17c0-4 6-4 6 0',
        wrench:'M14 5a5 5 0 0 0-6 6l-5 5a2.8 2.8 0 0 0 4 4l5-5a5 5 0 0 0 6-6l-3 3-3-3z',
        currency:'M12 3v18m4-14h-6a2.5 2.5 0 0 0 0 5h4a2.5 2.5 0 0 1 0 5H7',
        check:'m4 12 5 5 11-11',
        calendar:'M3 6h18v15H3zM7 3v5m10-5v5M3 11h18m-13 4h2m4 0h2',
        exit:'M11 4H4v16h7m4-12 4 4-4 4m-6-4h10',
        power:'M12 3v9m-5-7a8 8 0 1 0 10 0',
        bell:'M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zm5 3h4',
        menu:'M4 6h16M4 12h16M4 18h16',
        menuOpen:'M3 6h18M3 12h8m-8 6h18m-1-9-3 3 3 3',
        search:'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm5 11 5 5',
        print:'M7 8V3h10v5M7 17H3V9h18v8h-4m-10-3h10v7H7z',
        add:'M12 5v14M5 12h14',
        close:'m5 5 14 14M19 5 5 19',
        chevron:'m6 9 6 6 6-6',
        chevronRight:'m9 6 6 6-6 6',
        chevronLeft:'m15 6-6 6 6 6',
        refresh:'M20 9a8 8 0 1 0 0 6M20 4v5h-5',
        info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8v5m0-8h.1'
    };
    const OCS_ICON_ALIASES = {
        home:'home home_outlined', orders:'assignment assignment_outlined checklist list_alt fact_check',
        tag:'label label_outline sell local_offer', bookmark:'bookmark bookmark_border turned_in turned_in_not', external:'open_in_new launch', truck:'local_shipping airport_shuttle', car:'directions_car time_to_leave', person:'person person_outline account_circle',
        dumpster:'delete delete_outline delete_forever', route:'format_list_bulleted list reorder',
        layers:'layers layers_outlined dynamic_feed', navigation:'near_me send navigation',
        invoice:'receipt receipt_long request_quote', leaf:'eco park compost',
        file:'article description insert_drive_file text_snippet',
        heart:'favorite favorite_border', badge:'badge contact_mail contact_page card_membership',
        wrench:'build build_circle handyman construction', currency:'attach_money', money:'monetization_on paid',
        check:'check done', checked:'check_circle check_circle_outline', calendar:'calendar_month calendar_today date_range event',
        exit:'exit_to_app logout', power:'power_settings_new', bell:'notifications notifications_none notifications_active',
        menu:'menu', menuOpen:'menu_open', search:'search', print:'print', add:'add', close:'close',
        chevron:'expand_more keyboard_arrow_down arrow_drop_down', chevronRight:'chevron_right keyboard_arrow_right',
        chevronLeft:'chevron_left keyboard_arrow_left', refresh:'refresh sync', info:'info info_outline'
    };
    const OCS_ICON_BY_NAME = new Map(Object.entries(OCS_ICON_ALIASES)
        .flatMap(([shape,names])=>names.split(' ').map(name=>[name,shape])));
    const OCS_ICON_FONT = ':is(.material-icons,.material-icons-outlined,.material-icons-round,.material-icons-sharp,.material-symbols-outlined,.material-symbols-rounded,.material-symbols-sharp)';
    const OCS_ICON_SCOPE = ':is(#nav_drawer_default,#header-area,.nav_modules,.nav-modules,.nav_modules-nav,.nav-modules-nav,#ocs049-gear,#page-content)';
    const OCS_THEME_ICON = 'data-ocs-skin-icon';
    let ocsIconObserver;
    function markOCSThemeIcons(root) {
        const selector = `${OCS_ICON_SCOPE} ${OCS_ICON_FONT}`;
        if (root.matches?.(selector)) mark(root);
        for (const icon of root.querySelectorAll?.(selector) || []) mark(icon);
        function mark(icon) {
            const shape = icon.childElementCount === 0 && OCS_ICON_BY_NAME.get(icon.textContent.trim());
            if (shape) icon.setAttribute(OCS_THEME_ICON,shape);
            else icon.removeAttribute(OCS_THEME_ICON);
        }
    }
    function useOCSThemeIcons(enabled) {
        if (!enabled) {
            ocsIconObserver?.disconnect();
            ocsIconObserver = null;
            for (const icon of document.querySelectorAll(`[${OCS_THEME_ICON}]`)) icon.removeAttribute(OCS_THEME_ICON);
        } else if (!ocsIconObserver) {
            markOCSThemeIcons(document);
            ocsIconObserver = new MutationObserver(records=>{
                for (const change of records) {
                    const target = change.type === 'characterData' ? change.target.parentElement : change.target;
                    if (target?.matches?.(OCS_ICON_FONT)) markOCSThemeIcons(target);
                    for (const node of change.addedNodes) {
                        if (node.nodeType === 1) markOCSThemeIcons(node);
                    }
                }
            });
            ocsIconObserver.observe(document.body,{childList:true,subtree:true,characterData:true});
        }
    }
    function ocsThemeIconCSS(paper) {
        const art = Object.entries(OCS_ICON_DRAWINGS).map(([shape,path])=>{
            const cap = paper ? 'square' : 'round';
            const join = paper ? 'miter' : 'round';
            const width = paper ? '1.55' : '2';
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${path}" fill="none" stroke="black" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="${join}"/></svg>`;
            return `[${OCS_THEME_ICON}="${shape}"] {--ocs-icon:url("data:image/svg+xml,${encodeURIComponent(svg)}")}`;
        }).join('\n');
        return `
            [${OCS_THEME_ICON}] {
                position:relative;
                -webkit-text-fill-color:transparent !important;
                text-shadow:none !important;
            }
            [${OCS_THEME_ICON}]::before {
                content:"";
                position:absolute;
                inset:0;
                pointer-events:none;
                background-color:currentColor;
                -webkit-mask:var(--ocs-icon) center / 1em 1em no-repeat;
                mask:var(--ocs-icon) center / 1em 1em no-repeat;
            }
            ${art}
        `;
    }
    function applyOCSTheme(selected) {
        if (!OCS_THEME_AVAILABLE) return;
        const current = document.getElementById(OCS_THEME_STYLE);
        const theme = Object.hasOwn(OCS_THEMES, selected) && OCS_THEMES[selected];
        if (!theme?.colors) {
            useOCSThemeIcons(false);
            current?.remove();
            return;
        }
        if (current?.dataset.theme === selected) return;
        const [nav, accent, canvas, tint, surface, border, ink, muted] = theme.colors;
        const actionButton = ':is(#page-content,#ocs049-panel) :is(.btn,.ocs049-btn,#ocs-nf-add,#ocs-fiscal-pilot,#ocs-financial-retry,.ocs-nf-list-add):not(.btn-link)';
        const ungrouped = `${actionButton}:not(.btn-group *,.btn-group-vertical *,.input-group *)`;
        const interactive = `${actionButton}:not(:disabled,.disabled,[aria-disabled="true"])`;
        const controls = selected === 'atlas' ? `
            ${ungrouped} {border-radius:.8rem !important}
            ${interactive} {
                background-image:linear-gradient(180deg,#ffffff20,transparent 65%) !important;
                box-shadow:0 2px 5px #182d4926,inset 0 1px 0 #ffffff30 !important;
            }
            ${interactive}:hover {
                box-shadow:0 3px 8px #182d4940,inset 0 1px 0 #ffffff50 !important;
            }
            ${interactive}:active {
                box-shadow:inset 0 2px 5px #182d4940 !important;
            }
            #page-content .nav-tabs .nav-link.active:not([class*="bg-"]) {
                border-radius:.7rem .7rem 0 0;
                box-shadow:inset 0 -3px ${accent};
            }
            #page-content .form-control:not(:disabled,[readonly]),
            #page-content .select2-selection {border-radius:.65rem}
        ` : `
            ${ungrouped} {border-radius:.2rem !important}
            ${interactive} {
                background-image:none !important;
                box-shadow:inset 0 0 0 1px #27292d40,inset 0 -3px #27292d35 !important;
            }
            ${interactive}:hover {
                box-shadow:inset 0 0 0 2px #d69c48 !important;
            }
            ${interactive}:active {
                box-shadow:inset 0 2px 5px #27292d60 !important;
            }
            #page-content .nav-tabs .nav-link.active:not([class*="bg-"]) {
                border-radius:.2rem .2rem 0 0;
                box-shadow:inset 0 -3px #b47a23;
            }
            #page-content .form-control:not(:disabled,[readonly]),
            #page-content .select2-selection {
                border-radius:.2rem;
                border-color:${border};
            }
        `;
        const profiles = {
            titanium:{radius:'.4rem',field:'.35rem',card:'.5rem',shadow:'0 2px 4px #29374630,inset 0 1px 0 #ffffff55',gradient:'linear-gradient(180deg,#ffffff38,transparent 48%,#00000010)',tab:'inset 0 -3px '+accent},
            emerald:{radius:'999px',field:'.85rem',card:'1.1rem',shadow:'0 4px 9px #123d3528',gradient:'linear-gradient(135deg,#ffffff24,transparent)',tab:'inset 0 -3px '+accent},
            onyx:{radius:'.12rem',field:'.15rem',card:'.25rem',shadow:'inset 0 0 0 1px #ffffff30,2px 2px 0 #17192335',gradient:'none',tab:'inset 3px 0 '+accent},
            cobalt:{radius:'.55rem',field:'.45rem',card:'.7rem',shadow:'0 3px 0 #142b6040,0 5px 10px #245dcc20',gradient:'linear-gradient(115deg,#ffffff30,transparent 70%)',tab:'inset 0 -4px '+accent}
        };
        const profile = profiles[selected];
        const customControls = profile ? `
            ${ungrouped} {border-radius:${profile.radius} !important}
            ${interactive} {background-image:${profile.gradient} !important;box-shadow:${profile.shadow} !important}
            ${interactive}:hover {box-shadow:${profile.shadow},0 0 0 2px ${accent}55 !important}
            ${interactive}:active {box-shadow:inset 0 2px 4px ${nav}55 !important}
            #page-content .card:not(a,[class*="bg-"]) {border-radius:${profile.card};box-shadow:${profile.shadow}}
            #page-content .form-control:not(:disabled,[readonly]),#page-content .select2-selection {border-radius:${profile.field};border-color:${border}}
            #page-content .nav-tabs .nav-link.active:not([class*="bg-"]) {border-radius:${profile.field} ${profile.field} 0 0;box-shadow:${profile.tab}}
            #page-content .dropdown-menu {border-radius:${profile.field}}
            #nav_drawer_default .navdrawer-content .nav-link {border-radius:0 ${profile.field} ${profile.field} 0}
            #ocs049-panel :is(.ocs049-tab,.ocs049-btn,.ocs049-theme-choice) {border-radius:${profile.field}}
        ` : '';
        const advanced = theme.advanced ? `
            #header-area {background-image:linear-gradient(112deg,${nav},${accent}) !important}
            #nav_drawer_default .navdrawer-content .nav-link {
                border-radius:0 .55rem .55rem 0;
            }
            #page-content .card:not(a,[class*="bg-"]) {
                border-radius:.85rem;
                box-shadow:0 4px 14px ${nav}15;
            }
            #page-content .card:not(a,[class*="bg-"]) > .card-header:not([class*="bg-"]) {
                background-color:${tint};
            }
            #page-content .nav-tabs .nav-link.active:not([class*="bg-"]) {
                font-weight:600;
                background-color:${tint};
            }
            #page-content .table:not(.table-dark) > tbody > tr:nth-child(even):not([class*="bg-"],[class*="table-"],[class*="ocs-"],[style]) {
                background-color:${tint};
            }
            ${interactive}:focus-visible {
                outline:2px solid ${accent} !important;
                outline-offset:2px !important;
            }
            ${controls}
            #page-content .dropdown-menu {
                border-color:${border};
                border-radius:.65rem;
                box-shadow:0 6px 20px ${nav}1a;
            }
            ${customControls}
        ` : '';
        const paper = selected === 'paper';
        const minimal = theme.minimal ? `
            #page-content .card:not(a,[class*="bg-"]) {
                border-radius:${paper ? '.2rem' : '1rem'};
                box-shadow:none;
            }
            #page-content .card:not(a,[class*="bg-"]) > .card-header:not([class*="bg-"]) {
                background-color:${paper ? surface : tint};
            }
            #page-content .nav-tabs .nav-link.active:not([class*="bg-"]) {
                background-color:${paper ? 'transparent' : tint};
                border-color:transparent;
                border-radius:${paper ? '0' : '.65rem .65rem 0 0'};
                box-shadow:inset 0 -2px ${accent};
                font-weight:600;
            }
            #page-content .form-control:not(:disabled,[readonly]),
            #page-content .select2-selection {
                border-radius:${paper ? '.2rem' : '.7rem'};
            }
            #page-content .dropdown-menu {
                border-color:${border};
                border-radius:${paper ? '.2rem' : '.8rem'};
                box-shadow:0 4px 14px ${nav}15;
            }
            ${ungrouped} {border-radius:${paper ? '.2rem' : '999px'} !important}
            ${interactive} {
                background-image:none !important;
                box-shadow:none !important;
            }
            #page-content :is(.btn-secondary,.btn-dark):not(:disabled,.disabled,[aria-disabled="true"],[class*="bg-"]) {
                background-color:${paper ? surface : tint} !important;
                border-color:${accent} !important;
                color:${ink} !important;
            }
            #page-content :is(.btn-secondary,.btn-dark):not(:disabled,.disabled,[aria-disabled="true"],[class*="bg-"]):hover {
                background-color:${paper ? tint : canvas} !important;
            }
            ${interactive}:hover {box-shadow:inset 0 0 0 1px currentColor !important}
            ${interactive}:active {box-shadow:inset 0 0 0 2px currentColor !important}
            ${interactive}:focus-visible {
                outline:2px solid ${accent} !important;
                outline-offset:2px !important;
            }
            #nav_drawer_default .navdrawer-content .nav-link:is(.active,[aria-current="page"]):not([class*="bg-"]) {
                background-color:${canvas} !important;
                color:${ink} !important;
                box-shadow:inset 3px 0 ${accent};
            }
            ${ocsThemeIconCSS(paper)}
        ` : '';
        const sheet = current || document.createElement('style');
        sheet.id = OCS_THEME_STYLE;
        sheet.media = 'screen';
        sheet.dataset.theme = selected;
        sheet.textContent = `
            #header-area,
            :is(.nav_modules,.nav-modules,.nav_modules-nav,.nav-modules-nav) {
                background-color:${nav} !important;
            }
            :is(.nav_modules-nav,.nav-modules-nav,.nav_modules > ul,.nav-modules > ul)
                > li > :is(a,button):not(.disabled,[aria-disabled="true"]):is(:hover,:focus-visible,.active,[aria-current="page"]) {
                background-color:${accent} !important;
            }
            #nav_drawer_default .navdrawer-content {
                background-color:${tint};
                border-inline-end:1px solid ${border};
            }
            #nav_drawer_default .navdrawer-content .nav-link:is(.active,[aria-current="page"]):not([class*="bg-"]) {
                background-color:${accent} !important;
                color:#fff !important;
            }
            #page-content {background-color:${canvas}}
            #page-content .card:not(a,[class*="bg-"]) {
                background-color:${surface};
                border-color:${border};
            }
            #page-content .card .bg-light-2:not(a,button,[role="button"]) {
                background-color:${tint} !important;
            }
            #page-content :is(.card-header,.card-footer,.nav-tabs):not([class*="bg-"]),
            #page-content .table:not(.table-dark) > :is(thead,tbody,tfoot) > tr > :is(th,td) {
                border-color:${border};
            }
            #page-content .card :is(small,label,.text-muted):not(a,.badge,[class*="text-white"],[class*="text-danger"],[class*="text-success"],[class*="text-warning"],[class*="text-primary"],[class*="text-info"]) {
                color:${muted} !important;
            }
            #page-content .nav-tabs .nav-link.active:not([class*="bg-"]) {
                color:${accent};
                border-bottom-color:${accent};
            }
            #page-content .form-control:not(:disabled):not([readonly]):focus,
            #page-content .select2-container--focus .select2-selection {
                border-color:${accent};
                box-shadow:0 0 0 .18rem ${accent}38;
            }
            #page-content :is(.btn-dark,.btn-secondary):not(:disabled,.disabled,[class*="bg-"]) {
                background-color:${nav} !important;
                border-color:${nav} !important;
                color:#fff !important;
            }
            #page-content :is(.btn-dark,.btn-secondary):not(:disabled,.disabled,[class*="bg-"]):is(:hover,:focus-visible) {
                background-color:${accent} !important;
                border-color:${accent} !important;
            }
            #ocs049-gear-item #ocs049-gear:is(:hover,:focus-visible) {
                background-color:${accent} !important;
            }
            #ocs049-modal #ocs049-panel {background-color:${surface} !important;color:${ink} !important}
            #ocs049-modal #ocs049-panel h2 {color:${ink} !important}
            #ocs049-modal #ocs049-panel .ocs049-muted {color:${muted} !important}
            #ocs049-modal #ocs049-panel :is(.ocs049-row,.ocs049-theme-choice) {border-color:${border} !important}
            #ocs049-modal #ocs049-panel .ocs049-tab[aria-selected="false"],
            #ocs049-modal #ocs049-panel .ocs049-secondary {
                background-color:${tint} !important;color:${ink} !important;border-color:${border} !important;
            }
            #ocs049-modal #ocs049-panel .ocs049-tab[aria-selected="true"],
            #ocs049-modal #ocs049-panel .ocs049-btn:not(.ocs049-secondary) {
                background-color:${accent} !important;border-color:${accent} !important;
            }
            #ocs049-modal #ocs049-panel input {accent-color:${accent} !important}
            [data-ocs-macro-button] {
                --ocs-macro-accent:${accent};
                --ocs-macro-background:${tint};
                --ocs-macro-hover:${canvas};
                --ocs-macro-border:${border};
                --ocs-macro-radius:${profile?.radius || (selected === 'graphite' ? '.25rem' : '.55rem')};
            }
            ${advanced}
            ${minimal}
        `;
        if (!current) document.head.appendChild(sheet);
        useOCSThemeIcons(Boolean(theme.minimal));
    }

    const OCS_SETTINGS_KEY = 'ocs-settings-v0749';
    const OCS_DEFAULTS = Object.freeze({enabled:true, top:true, corner:true, sound:true,
        duration:10, summary:true, filters:true, attachments:true, duplicates:true, interest:true, autoUpdates:true, ctrSingle:true, ctrBatch:true, ctrBatchDelay:20, selectDay:true, selectClient:true,nfManual:true,nfQuick:true,nfBatch:true,nfCora:true,nfBatchDelay:5,nfFiscal:true,nfRefresh:true});
    function readOCSSettings() {
        try {
            const stored = JSON.parse(localStorage.getItem(OCS_SETTINGS_KEY) || '{}');
            const result = {...OCS_DEFAULTS};
            for (const key of Object.keys(result)) {
                if (key === 'duration') result.duration = Math.min(10, Math.max(1, Number(stored.duration) || 10));
                else if (key === 'nfBatchDelay') result.nfBatchDelay = Math.min(120, Math.max(5, Math.round(Number(stored.nfBatchDelay) || 5)));
                else if (key === 'ctrBatchDelay') result.ctrBatchDelay = Math.min(30, Math.max(1, Math.round(Number(stored.ctrBatchDelay) || 20)));
                else if (typeof stored[key] === 'boolean') result[key] = stored[key];
            }
            // Mantém o antigo ajuste de som de versões anteriores.
            if (!Object.hasOwn(stored, 'sound') && localStorage.getItem('ocs0736-sound-enabled') === 'false') result.sound = false;
            return result;
        } catch (_) { return {...OCS_DEFAULTS}; }
    }
    let ocsSettings = readOCSSettings();
    function saveOCSSettings(next) {
        ocsSettings = {...ocsSettings, ...next};
        ocsSettings.duration = Math.min(10, Math.max(1, Number(ocsSettings.duration) || 10));
        ocsSettings.ctrBatchDelay = Math.min(30, Math.max(1, Math.round(Number(ocsSettings.ctrBatchDelay) || 20)));
        ocsSettings.nfBatchDelay=Math.min(120,Math.max(5,Math.round(Number(ocsSettings.nfBatchDelay)||5)));
        GM_setValue('ocs-fiscal-settings-0924',{enabled:ocsSettings.enabled,nfRefresh:ocsSettings.nfRefresh});
        localStorage.setItem(OCS_SETTINGS_KEY, JSON.stringify(ocsSettings));
        localStorage.setItem('ocs0736-sound-enabled', String(ocsSettings.sound));
        document.dispatchEvent(new CustomEvent('ocs:settings-changed'));
    }
    window.addEventListener('storage',event=>{
        if(event.storageArea!==window.localStorage ||
            (event.key!==OCS_SETTINGS_KEY && event.key!==null))return;
        ocsSettings=readOCSSettings();
        document.dispatchEvent(new CustomEvent('ocs:settings-changed'));
    });
    const OCS_UPDATE_URL = 'https://raw.githubusercontent.com/OCSREMOCAO/ocs-cacambas-online/main/OCS.user.js';
    const OCS_REPOSITORY = 'https://github.com/OCSREMOCAO/ocs-cacambas-online';
    function versionCompare(a,b) {
        const aa = String(a).split('.').map(x=>parseInt(x,10)||0);
        const bb = String(b).split('.').map(x=>parseInt(x,10)||0);
        for(let i=0;i<Math.max(aa.length,bb.length);i++) if((aa[i]||0)!==(bb[i]||0)) return (aa[i]||0)-(bb[i]||0);
        return 0;
    }
    let ocsLatest = null;
    let ocsUpdateCheckedAt = null;
    async function checkOCSUpdate() {
        const controller = new AbortController();
        const timer = setTimeout(()=>controller.abort(),10000);
        try {
            const response = await fetch(OCS_UPDATE_URL + '?ocs_check=' + Date.now(),
                {cache:'no-store',signal:controller.signal});
            if (!response.ok) throw new Error('GitHub retornou HTTP '+response.status);
            const header = (await response.text()).slice(0,3500);
            const version = header.match(/^\/\/\s*@version\s+(\d+(?:\.\d+)+)/m)?.[1];
            if (!version) throw new Error('Versão não encontrada no arquivo publicado.');
            ocsLatest = version;
            ocsUpdateCheckedAt = Date.now();
            return {version, available:versionCompare(version, VERSION)>0};
        } finally {clearTimeout(timer);}
    }
    function initOCSPanel() {
        const STYLE = 'ocs049-settings-css';
        if (!document.getElementById(STYLE)) {
            const css = document.createElement('style'); css.id=STYLE;
            css.textContent = `
            #ocs049-gear{position:static!important;inset:auto!important;background:transparent!important;color:#ffca00!important;border:0!important;border-radius:0!important;width:100%!important;height:39px!important;box-shadow:none!important;cursor:pointer!important;font-size:23px!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:0!important;line-height:1!important;transition:background .15s ease!important}
            #ocs049-gear-item{display:list-item!important;position:relative!important;list-style:none!important;margin:0!important;padding:0!important;width:100%!important;background:transparent!important}
            #ocs049-gear:hover,#ocs049-gear:focus-visible{background:#421f17!important;color:#ffe35c!important;outline:none!important}
            #ocs049-gear .ocs049-native-icon{display:inline-flex!important;align-items:center!important;justify-content:center!important;width:26px!important;height:26px!important;font-family:"Material Icons"!important;font-weight:normal!important;font-style:normal!important;font-size:26px!important;line-height:1!important;letter-spacing:normal!important;text-transform:none!important;white-space:nowrap!important;word-wrap:normal!important;direction:ltr!important;-webkit-font-feature-settings:"liga"!important;font-feature-settings:"liga"!important;-webkit-font-smoothing:antialiased!important;filter:drop-shadow(0 0 .25px currentColor)!important}
            #ocs049-gear-item .ocs-update-dot{position:absolute!important;right:3px!important;top:2px!important;width:10px!important;height:10px!important;border-radius:50%!important;background:#f04b36!important;border:2px solid #2b1010!important;box-shadow:0 0 0 1px #ffe04b!important;pointer-events:none!important}
            #ocs049-modal{position:fixed!important;inset:0!important;z-index:2147483646!important;display:flex!important;align-items:center!important;justify-content:center!important;background:#0008!important;padding:12px!important;font:14px Arial,sans-serif!important}
            #ocs049-modal[hidden]{display:none!important}
            #ocs049-modal *{box-sizing:border-box!important}
            #ocs049-panel{background:#fffdf9!important;color:#342b26!important;border-radius:14px!important;max-width:720px!important;width:100%!important;max-height:90vh!important;overflow:auto!important;box-shadow:0 16px 55px #0006!important;padding:20px!important}
            #ocs049-panel h2{font-size:19px!important;margin:0!important;color:#342b26!important}
            #ocs049-panel .ocs049-muted{color:#756b64!important;font-size:12px!important;line-height:1.5!important}
            #ocs049-panel .ocs049-tabs{display:flex!important;flex-wrap:wrap!important;gap:5px!important;margin:16px 0!important}
            #ocs049-panel .ocs049-tab{flex:1!important;border:1px solid #e0d4c8!important;border-radius:7px!important;background:#f7f2ec!important;color:#4a3d35!important;padding:10px 4px!important;cursor:pointer!important;font-weight:bold!important;font-size:12px!important}
            #ocs049-panel .ocs049-tab[aria-selected=true]{background:#205d3a!important;color:#fff!important;border-color:#205d3a!important}
            #ocs049-panel .ocs049-row{display:flex!important;justify-content:space-between!important;align-items:center!important;gap:14px!important;padding:11px 2px!important;border-bottom:1px solid #eee6df!important;cursor:pointer!important}
            #ocs049-panel input[type=checkbox]{width:19px!important;height:19px!important;accent-color:#21804b!important;flex-shrink:0!important;cursor:pointer!important}
            #ocs049-panel input[type=range]{width:100%!important;accent-color:#21804b!important}
            #ocs049-panel .ocs049-actions{display:flex!important;justify-content:flex-end!important;gap:9px!important;margin-top:20px!important}
            #ocs049-panel .ocs049-btn{background:#205d3a!important;color:#fff!important;border:0!important;border-radius:7px!important;padding:10px 13px!important;cursor:pointer!important;font-size:13px!important}
            #ocs049-panel .ocs049-secondary{background:#eee7df!important;color:#4a3d35!important}
            #ocs049-panel .ocs049-status{margin-top:12px!important;font-size:12px!important;line-height:1.5!important;white-space:normal!important}
            #ocs049-panel .ocs049-version{font-size:23px!important;font-weight:bold!important;color:#205d3a!important;margin:10px 0!important}
            #ocs049-panel .ocs049-theme-group{min-width:0;border:0;margin:16px 0 0;padding:0}
            #ocs049-panel .ocs049-theme-group legend{font-size:13px;font-weight:700;margin:0 0 6px;padding:0}
            #ocs049-panel .ocs049-theme-choice{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid #e0d4c8;border-radius:8px;margin:0 0 5px;cursor:pointer}
            #ocs049-panel .ocs049-theme-choice:has(input:checked){box-shadow:inset 0 0 0 1px currentColor}
            #ocs049-panel .ocs049-theme-choice input{flex:none;width:17px;height:17px;margin:0;accent-color:#205d3a}
            #ocs049-panel .ocs049-theme-choice .ocs049-muted{display:block}
            #ocs049-panel .ocs049-theme-palette{display:flex;gap:3px;margin-inline-start:auto;flex:none}
            #ocs049-panel .ocs049-theme-palette span{display:block;width:12px;height:12px;border:1px solid #0003;border-radius:50%}
            #ocs049-panel .ocs049-status:empty{display:none}
            `;document.head.appendChild(css);
        }
        if (document.getElementById('ocs049-gear')) return;
        const gear=document.createElement('button');gear.id='ocs049-gear';gear.type='button';gear.innerHTML='<span class="ocs049-native-icon material-icons" aria-hidden="true">build</span>';gear.title='Configurações OCS';
        gear.setAttribute('aria-label','Abrir configurações OCS');
        // Insere como um item real da barra marrom, após o último ícone
        // do grupo superior (documento/relatórios), nunca fixo na janela.
        const gearItem=document.createElement('li');
        gearItem.id='ocs049-gear-item';
        gearItem.appendChild(gear);
        function mountGearInSidebar() {
            const nav=document.querySelector('.nav_modules-nav, .nav-modules-nav, .nav-modules ul, .nav_modules ul');
            if (!nav) return false;
            const list=nav.matches('ul,ol') ? nav : nav.querySelector('ul,ol');
            if (!list) return false;
            const items=[...list.children].filter(el=>el.tagName==='LI' && el!==gearItem);
            if (!items.length) return false;
            // Insere logo após o ícone de documento, que é o último
            // item do conjunto de ícones superior da barra lateral.
            const documentItem=items.find(li => {
                const icon=li.querySelector('.material-icons,.material-icons-outlined,.material-symbols-outlined');
                return icon && /^(description|insert_drive_file|article|assignment|receipt|text_snippet)$/i.test((icon.textContent||'').trim());
            });
            const anchor=documentItem || items[items.length-1];
            if (anchor.nextElementSibling!==gearItem) anchor.after(gearItem);
            return true;
        }
        // O Caçambas Online recria a lista do menu em navegações internas.
        // O observador restaura o mesmo botão, sem recriar eventos ou painel.
        let gearMountQueued = false;
        function queueGearMount() {
            if (gearMountQueued) return;
            gearMountQueued = true;
            requestAnimationFrame(() => {
                gearMountQueued = false;
                mountGearInSidebar();
            });
        }
        mountGearInSidebar();
        const sidebarObserver = new MutationObserver(() => {
            const list = document.querySelector('.nav_modules-nav, .nav-modules-nav, .nav-modules ul, .nav_modules ul');
            if (!list) return;
            // Não movimenta a engrenagem quando ela já está no lugar.
            if (!gearItem.isConnected || !list.contains(gearItem)) queueGearMount();
            if (!overlay.isConnected) document.body.appendChild(overlay);
        });
        sidebarObserver.observe(document.body, {childList:true,subtree:true});
        // Proteção adicional contra alterações de menu que não geram
        // eventos de navegação. Verifica apenas a presença do item.
        setInterval(() => {
            if (!gearItem.isConnected) mountGearInSidebar();
            if (!overlay.isConnected) document.body.appendChild(overlay);
        }, 2500);
        document.addEventListener('ocs:sidebar-ready', queueGearMount);
        const overlay=document.createElement('div');overlay.id='ocs049-modal';overlay.hidden=true;
        const panel=document.createElement('section');panel.id='ocs049-panel';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Configurações OCS');
        overlay.appendChild(panel);document.body.appendChild(overlay);
        function syncThemeControls(message='') {
            const selected=readOCSTheme();
            for(const radio of panel.querySelectorAll('input[name="ocs-appearance"]')) radio.checked=radio.value===selected;
            const feedback=panel.querySelector('[role="status"]');
            if(feedback) feedback.textContent=message;
        }
        if(OCS_THEME_AVAILABLE) window.addEventListener('storage',event=>{
            if(event.storageArea!==window.localStorage ||
                ![OCS_THEME_KEY,OCS_LEGACY_THEME_KEY,null].includes(event.key)) return;
            applyOCSTheme(readOCSTheme());
            syncThemeControls();
        });
        let draft={...ocsSettings};let tab='general';let status='';
        function element(tag,txt,cls) {const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el;}
        function row(parent,key,label,desc) {
            const line=element('label',undefined,'ocs049-row');const info=element('span');info.appendChild(element('strong',label));
            if(desc)info.appendChild(element('div',desc,'ocs049-muted'));
            const check=document.createElement('input');check.type='checkbox';check.checked=!!draft[key];check.addEventListener('change',()=>{draft[key]=check.checked;});
            line.append(info,check);parent.appendChild(line);
        }
        function action(label,callback,secondary=false) {
            const button=element('button',label,'ocs049-btn'+(secondary?' ocs049-secondary':''));button.type='button';button.addEventListener('click',callback);return button;
        }
        function render() {
            panel.replaceChildren();
            const head=element('div');head.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px';
            head.appendChild(element('h2','⚙ OCS | Configurações — v'+VERSION));
            head.appendChild(action('✕',()=>{overlay.hidden=true},true));panel.appendChild(head);
            panel.appendChild(element('div','Gestão financeira, faturas, NFS-e, boletos, CTR e notificações','ocs049-muted'));
            const tabs=element('div',undefined,'ocs049-tabs');
            for(const [id,label] of [['general','Geral'],['appearance','Aparência'],['finance','Financeiro'],['invoices','Faturas e boletos'],['fiscal','NFS-e'],['operational','Atendimentos'],['ctr','CTR'],['updates','Atualizações']]){
                if(id==='appearance' && !OCS_THEME_AVAILABLE) continue;
                const button=element('button',label,'ocs049-tab');button.type='button';button.setAttribute('aria-selected',String(tab===id));
                button.addEventListener('click',()=>{tab=id;status='';render();});tabs.appendChild(button);
            }panel.appendChild(tabs);
            const body=element('div');panel.appendChild(body);
            if(tab==='general') {
                row(body,'enabled','Ativar OCS completo','Controla os recursos do OCS, incluindo novos atalhos fiscais e de cobrança.');
                row(body,'top','Notificações no topo');row(body,'corner','Notificações no canto da tela');
                row(body,'sound','Sons dos alertas');
                const duration=element('div');duration.style.marginTop='17px';
                const label=element('strong','Tempo das notificações no topo: '+draft.duration+'s');
                const range=document.createElement('input');range.type='range';range.min='1';range.max='10';range.step='1';range.value=String(draft.duration);
                range.addEventListener('input',()=>{draft.duration=Number(range.value);label.textContent='Tempo das notificações no topo: '+draft.duration+'s';});
                duration.append(label,range,element('div','Mesmo tempo para alertas verdes e vermelhos. Máximo: 10 segundos.','ocs049-muted'));body.appendChild(duration);
            } else if(tab==='appearance') {
                body.appendChild(element('p','A escolha é aplicada na hora em toda a área do parceiro e nas outras abas abertas.','ocs049-muted'));
                const feedback=element('div',undefined,'ocs049-status');
                feedback.setAttribute('role','status');
                function addThemeChoice(group,key) {
                    const theme=OCS_THEMES[key];
                    const line=element('label',undefined,'ocs049-theme-choice');
                    const radio=element('input');
                    radio.type='radio';
                    radio.name='ocs-appearance';
                    radio.value=key;
                    radio.checked=key===readOCSTheme();
                    const info=element('span');
                    info.append(element('strong',theme.name),element('span',theme.description,'ocs049-muted'));
                    line.append(radio,info);
                    if(theme.colors) {
                        const palette=element('span',undefined,'ocs049-theme-palette');
                        palette.setAttribute('aria-hidden','true');
                        for(const color of theme.colors.slice(0,3)) {
                            const swatch=element('span');
                            swatch.style.backgroundColor=color;
                            palette.appendChild(swatch);
                        }
                        line.appendChild(palette);
                    }
                    radio.addEventListener('change',()=>{
                        try { localStorage.setItem(OCS_THEME_KEY,key); }
                        catch (_) {
                            syncThemeControls('Não foi possível salvar a preferência neste navegador.');
                            return;
                        }
                        applyOCSTheme(key);
                        feedback.textContent=key==='original'?'Visual original restaurado.':theme.name+' aplicado.';
                    });
                    group.appendChild(line);
                }
                addThemeChoice(body,'original');
                for(const [title,category] of [['Temas avançados','advanced']]) {
                    const group=element('fieldset',undefined,'ocs049-theme-group');
                    group.appendChild(element('legend',title));
                    for(const [key,theme] of Object.entries(OCS_THEMES)) {
                        const themeCategory=theme.minimal?'minimal':theme.advanced?'advanced':'simple';
                        if(theme.colors && themeCategory===category) addThemeChoice(group,key);
                    }
                    body.appendChild(group);
                }
                body.appendChild(feedback);
            } else if(tab==='finance') {
                body.appendChild(element('div','Todas as opções vêm ativadas por padrão.','ocs049-muted'));
                row(body,'summary','Resumo financeiro e indicadores');row(body,'filters','Filtros dos indicadores');
                row(body,'attachments','Anexos e ícones de clipe');row(body,'duplicates','Duplicar lançamentos');
                row(body,'interest','Adicionar juros');
                body.appendChild(element('div','Ao desligar um recurso, os elementos do OCS correspondentes serão ocultados ou removidos; recursos nativos do site permanecem intactos.','ocs049-muted'));
            } else if(tab==='invoices') {
                row(body,'nfManual','+ Adicionar NF','Disponível dentro da fatura. Lê o PDF local e confere CPF/CNPJ, valor, ISS retido e vencimento.');
                row(body,'nfCora','Boleto Cora pré-selecionado','Define a seleção inicial na conferência da NF; não emite sem confirmação.');
                row(body,'nfBatch','Emissão de boletos em lote','Ação para faturas selecionadas, com anexos, progresso e nova tentativa de download. Não depende dos atalhos individuais visíveis.');
                const delay=element('label','Intervalo padrão do lote (5–120 segundos)');delay.style.cssText='display:block;margin:14px 0';
                const n=document.createElement('input');n.type='number';n.min='5';n.max='120';n.step='1';n.value=String(draft.nfBatchDelay);n.style.cssText='display:block;width:100%;margin-top:6px';n.onchange=()=>{draft.nfBatchDelay=Math.min(120,Math.max(5,Math.round(Number(n.value)||5)));n.value=String(draft.nfBatchDelay);};delay.append(n);body.append(delay);
                body.appendChild(element('div','Regras fixas: MACRO BD, prazo Truck Bus (mínimo 15 dias, quarta-feira), conferência de valores, proteção contra duplicidade, multa Cora 2%, juros 1% a.m. e download renomeado.','ocs049-muted'));
            } else if(tab==='fiscal') {
                row(body,'nfFiscal','Emitir Nota — OCS Remoção','Prepara NFS-e a partir da fatura e MACRO BD; mantém a confirmação nativa da Prefeitura.');
                row(body,'nfRefresh','Renovar sessão da Prefeitura','A cada 120 segundos: recarga em páginas seguras e consulta em segundo plano durante preenchimento. O servidor pode expirar a sessão.');
                body.appendChild(element('strong','Regras fiscais e financeiras protegidas'));
                for(const t of ['Leitura de caçambas com ou sem GG; conferência do total.','Descrição editável; distribuição por endereço da obra e valor unitário, ignorando zeros à esquerda no número do imóvel e itens zerados. Revisão manual em caso de divergência.','Gerenciar MACRO BD: criação e edição de macros, códigos reservados exclusivamente na MACRO BD e identificação pelo endereço dos pedidos. A gravação requer API configurada.','Município/UF, data atual, versão ISS e alíquota OCS Remoção de 5%; retenção Sim/Não escolhida pelo usuário.','Ao imprimir NFS-e: número de controle, vencimento, ISS retido, Banco Itaú e competência atual.','Repetir atualização financeira sem reemitir a nota; sem boleto Cora neste fluxo.'])body.appendChild(element('p',t,'ocs049-muted'));
                body.appendChild(element('div','As validações e a atualização financeira de uma emissão já iniciada não podem ser desligadas separadamente. O script Itaú independente não é controlado por este painel.','ocs049-muted'));
            } else if(tab==='operational') {
                body.appendChild(element('div','Seleção rápida sem alterar a ordenação ou a paginação nativa.','ocs049-muted'));
                row(body,'selectDay','Selecionar atendimentos por dia','Adiciona uma caixa de seleção na faixa azul de cada dia.');
                row(body,'selectClient','Selecionar atendimentos do mesmo cliente','Adiciona uma segunda caixa junto à individual, para selecionar os atendimentos do mesmo cliente no dia exibido.');
            } else if(tab==='ctr') {
                body.appendChild(element('div','Atalhos de exibição da documentação ambiental. Não utiliza a opção Imprimir Documentação.','ocs049-muted'));
                row(body,'ctrSingle','Exibir CTR individual','Mantém o atalho de visualização da documentação ambiental.');
                row(body,'ctrBatch','Exibir CTRs selecionados','Adiciona a opção em AÇÕES, abaixo de Gerar MTR, quando houver seleção.');
                const ctrWait=element('div');ctrWait.style.cssText='margin:16px 0 12px';
                const ctrWaitLabel=element('strong','Intervalo entre grupos de CTRs: '+draft.ctrBatchDelay+' segundos');
                const ctrWaitRange=document.createElement('input');ctrWaitRange.type='range';ctrWaitRange.min='1';ctrWaitRange.max='30';ctrWaitRange.step='1';ctrWaitRange.value=String(draft.ctrBatchDelay);
                ctrWaitRange.style.cssText='display:block;width:100%;margin:10px 0';
                ctrWaitRange.addEventListener('input',()=>{draft.ctrBatchDelay=Number(ctrWaitRange.value);ctrWaitLabel.textContent='Intervalo entre grupos de CTRs: '+draft.ctrBatchDelay+' segundos';});
                ctrWait.append(ctrWaitLabel,ctrWaitRange,element('div','De 1 a 30 segundos; padrão: 20 segundos. A espera ocorre entre grupos de até 5 guias e não confirma o término dos downloads.','ocs049-muted'));
                body.appendChild(ctrWait);
                body.appendChild(element('div','Os documentos são abertos em novas abas pelo endereço de Exibir Documentação Externa. O site externo pode exigir sessão ativa e o navegador pode bloquear múltiplas abas.','ocs049-muted'));
            } else {
                body.appendChild(element('div','Versão instalada','ocs049-muted'));
                body.appendChild(element('div','v'+VERSION,'ocs049-version'));
                row(body,'autoUpdates','Verificar atualizações automaticamente','Consulta o GitHub periodicamente; a instalação depende do Tampermonkey.');
                const actions=element('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:16px';
                const check=action('↻ Verificar atualizações',async()=>{
                    status='Verificando GitHub…';render();
                    try {const result=await checkOCSUpdate();if(result.available)markUpdateAvailable(result.version);status=result.available?'Nova versão '+result.version+' disponível. Clique em Instalar atualização.':'OCS atualizado (v'+VERSION+').';}
                    catch(e){status='Não foi possível verificar: '+e.message;}render();
                });actions.appendChild(check);
                if(ocsLatest && versionCompare(ocsLatest,VERSION)>0) actions.appendChild(action('Instalar atualização',()=>{
                    // O Tampermonkey reconhece arquivos .user.js e exibe a confirmação de instalação.
                    window.open(OCS_UPDATE_URL,'_blank','noopener,noreferrer');
                }));
                actions.appendChild(action('Abrir GitHub',()=>window.open(OCS_REPOSITORY,'_blank','noopener,noreferrer'),true));
                body.appendChild(actions);
                body.appendChild(element('div',status || (ocsUpdateCheckedAt?'Última consulta: '+new Date(ocsUpdateCheckedAt).toLocaleString('pt-BR'):'Clique em Verificar atualizações para consultar a versão publicada.'),'ocs049-status'));
                body.appendChild(element('div','A atualização automática do Tampermonkey é gerenciada pela extensão; esta opção controla a verificação periódica e o aviso do OCS.','ocs049-muted'));
            }
            if(tab==='appearance') return;
            const foot=element('div',undefined,'ocs049-actions');
            foot.appendChild(action('Restaurar padrões',()=>{draft={...OCS_DEFAULTS};status='Padrões restaurados na prévia. Clique em Salvar.';render();},true));
            foot.appendChild(action('Salvar',()=>{if(document.querySelector('dialog[open]')||GM_getValue('ocs-fiscal-pilot-0902',null)?.sent){status='Finalize ou confira a operação fiscal antes de salvar.';alert(status);return;}saveOCSSettings(draft);overlay.hidden=true;}));
            panel.appendChild(foot);
        }
        // O menu do site tem handlers delegados: impede que o clique na
        // engrenagem seja tratado como navegação nativa.
        for (const type of ['pointerdown','mousedown','mouseup','click']) {
            gear.addEventListener(type, event => {
                event.stopPropagation();
                if (type === 'click') {
                    event.preventDefault();
                    draft={...ocsSettings};status='';render();
                    if (!overlay.isConnected) document.body.appendChild(overlay);
                    overlay.hidden=false;
                }
            });
        }
        gear.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
        });
        overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.hidden=true;});
        document.addEventListener('keydown',e=>{if(e.key==='Escape')overlay.hidden=true;});
        function markUpdateAvailable(version) {
            if (!gearItem.querySelector('.ocs-update-dot')) {
                const dot=document.createElement('span');
                dot.className='ocs-update-dot';
                dot.setAttribute('aria-hidden','true');
                gearItem.appendChild(dot);
            }
            gear.title='Configurações OCS — atualização '+version+' disponível';
            gear.setAttribute('aria-label',gear.title);
        }
        // Verificação de novas versões, sem baixar/instalar código automaticamente.
        async function backgroundCheck() {
            if(!ocsSettings.enabled || !ocsSettings.autoUpdates) return;
            try {const result=await checkOCSUpdate();
                if(result.available) markUpdateAvailable(result.version);
                if(result.available && !document.getElementById('ocs049-update-hint')) {
                    const hint=element('button','OCS v'+result.version+' disponível · Atualizar');hint.id='ocs049-update-hint';hint.type='button';
                    hint.style.cssText='position:fixed;bottom:58px;left:38px;z-index:2147483644;background:#205d3a;color:white;border:0;border-radius:8px;padding:10px;cursor:pointer;box-shadow:0 2px 10px #0004';
                    hint.addEventListener('click',()=>{tab='updates';draft={...ocsSettings};status='Nova versão '+result.version+' disponível.';render();overlay.hidden=false;hint.remove();});
                    document.body.appendChild(hint);
                }
            }catch(e){console.debug('[OCS] Atualizações:',e.message);}
        }
        setTimeout(backgroundCheck,12000);
        setInterval(backgroundCheck,6*60*60*1000);
    }
    applyOCSTheme(readOCSTheme());
    if (document.body) initOCSPanel();
    else document.addEventListener('DOMContentLoaded',initOCSPanel,{once:true});

    function initPaymentNotifications() {
        const STYLE_ID = 'ocs0739-payment-style';
        const BANNER_ID = 'ocs0739-payment-banner';
        const STORAGE_KEY = 'ocs0737-notification-seen';
        let hideTimer;
        let checkTimer;
        let initialized = false;
        const SOUND_KEY = 'ocs0736-sound-enabled';
        let soundEnabled = ocsSettings.sound;
        let audioContext = null;
        let audioUnlocked = false;

        function unlockAudio() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                audioContext ||= new AudioCtx();
                if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
                audioUnlocked = true;
            } catch (e) { console.debug('[OCS] Audio indisponível', e); }
        }
        // O navegador exige uma interação do usuário antes de tocar áudio.
        document.addEventListener('pointerdown', unlockAudio, { passive: true });
        document.addEventListener('keydown', unlockAudio);

        function playCashRegister() {
            if (!ocsSettings.enabled || !ocsSettings.sound || !audioUnlocked) return;
            try {
                const ctx = audioContext;
                if (!ctx || ctx.state !== 'running') return;
                // Efeito original de moeda retrô 8-bit: duas alturas dentro de
                // um único aviso muito curto (160 ms), sem intervalo ou eco.
                const start = ctx.currentTime + 0.012;
                const total = 0.16;
                const master = ctx.createGain();
                master.gain.setValueAtTime(0.0001, start);
                master.gain.linearRampToValueAtTime(0.11, start + 0.004);
                master.gain.setValueAtTime(0.11, start + 0.105);
                master.gain.exponentialRampToValueAtTime(0.0001, start + total);
                master.connect(ctx.destination);
                const osc = ctx.createOscillator();
                osc.type = 'square';
                osc.frequency.setValueAtTime(987.77, start);
                osc.frequency.setValueAtTime(1318.51, start + 0.055);
                osc.connect(master);
                osc.start(start);
                osc.stop(start + total + 0.005);
            } catch (e) {
                console.debug('[OCS] Não foi possível tocar o aviso', e);
            }
        }

        function playFailureSound() {
            if (!ocsSettings.enabled || !ocsSettings.sound || !audioUnlocked) return;
            try {
                const ctx = audioContext;
                if (!ctx || ctx.state !== 'running') return;
                // Um aviso único grave e curto, distinto da moeda de pagamento.
                const start = ctx.currentTime + 0.01;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(490, start);
                osc.frequency.exponentialRampToValueAtTime(230, start + 0.24);
                gain.gain.setValueAtTime(0.0001, start);
                gain.gain.linearRampToValueAtTime(0.15, start + 0.015);
                gain.gain.setValueAtTime(0.15, start + 0.10);
                gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.27);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(start);
                osc.stop(start + 0.28);
            } catch (e) { console.debug('[OCS] Falha no som do atendimento', e); }
        }

        async function resolveCustomerName(item) {
            if (!item.href || item.kind !== 'payment') return '';
            try {
                const source = new URL(item.href, location.origin);
                if (source.origin !== location.origin || !source.pathname.startsWith('/partner_area/')) return '';
                async function load(url) {
                    const controller = new AbortController();
                    const timer = setTimeout(() => controller.abort(), 6500);
                    try {
                        const response = await fetch(url, {credentials:'same-origin',signal:controller.signal,
                            headers:{Accept:'text/html,application/xhtml+xml,*/*'}});
                        if (!response.ok) return null;
                        return {html:await response.text(), url:response.url};
                    } finally {clearTimeout(timer);}
                }
                function extract(doc, terms) {
                    const els = [...doc.querySelectorAll('label,dt,th,span,div,p,strong,b')]
                        .filter(el => el.children.length === 0 && terms.test((el.textContent || '').trim()));
                    for (const el of els) {
                        const parent = el.parentElement;
                        const input = parent?.querySelector('input:not([type="hidden"]),textarea') ||
                            parent?.nextElementSibling?.querySelector('input:not([type="hidden"]),textarea');
                        if (input?.value?.trim()) return input.value.trim();
                        for (const node of [el.nextElementSibling, parent?.nextElementSibling,
                            ...[...(parent?.children || [])].filter(x => x !== el)]) {
                            const value = (node?.textContent || '').replace(/\s+/g,' ').trim();
                            if (value && value.length < 150 && !terms.test(value)) return value;
                        }
                    }
                    return '';
                }
                function links(html, pattern) {
                    const normalized = html.replace(/\\\//g,'/');
                    return [...new Set((normalized.match(pattern) || []))];
                }
                const first = await load(source.href);
                if (!first) return '';
                let invoice = first;
                const invoicePath = [first.url, ...links(first.html,/\/partner_area\/operational\/invoices\/[a-f\d-]{36}/gi)]
                    .map(x => x.match(/\/partner_area\/operational\/invoices\/[a-f\d-]{36}/i)?.[0]).find(Boolean);
                if (invoicePath && !first.url.includes(invoicePath)) {
                    invoice = await load(new URL(invoicePath, location.origin).href) || first;
                }
                // A razão social verdadeira fica no cadastro do cliente (campo Razão Social).
                // Busca o link do cadastro referenciado pela fatura, nunca o Nome curto.
                const customerPaths = links(invoice.html,
                    /\/partner_area\/operational\/customers\/[a-f\d-]{36}(?:\/edit)?/gi);
                for (const path of customerPaths.slice(0, 3)) {
                    const edit = path.endsWith('/edit') ? path : path + '/edit';
                    const page = await load(new URL(edit, location.origin).href);
                    if (!page) continue;
                    const doc = new DOMParser().parseFromString(page.html,'text/html');
                    const fields = [...doc.querySelectorAll('input[name],textarea[name]')];
                    const social = fields.find(el => /(?:^|\[)(?:company_name|corporate_name|legal_name|razao_social)(?:\]|$)/i.test(el.name));
                    if (social?.value?.trim()) return social.value.trim();
                    const byLabel = extract(doc,/^raz[aã]o social\s*\*?\s*:?$/i);
                    if (byLabel) return byLabel;
                }
                // Fallback: o responsável financeiro da fatura costuma ser a razão social,
                // mas só é usado quando o cadastro não pôde ser consultado.
                const doc = new DOMParser().parseFromString(invoice.html,'text/html');
                return extract(doc,/^respons[aá]vel financeiro\s*:?$/i);
            } catch (_) {return '';}
        }

        let seen;
        try {
            const prior = JSON.parse(localStorage.getItem('ocs0736-payment-seen') || '[]');
            const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            seen = new Set([...prior, ...current]);
        }
        catch (_) { seen = new Set(); }

        function persist() {
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...seen].slice(-150))); }
            catch (_) { /* armazenamento indisponível */ }
        }

        function getEntries() {
            // Usa somente notificações nativas. Não deduz pagamentos da lista de faturas.
            const links = [...document.querySelectorAll(
                'a.dropdown-item[href*="/activities/"], .dropdown-menu a[href*="/activities/"]'
            )];
            return links.map(link => {
                const body = link.querySelector('.media-body') || link;
                const text = (body.textContent || '').replace(/\s+/g, ' ').trim();
                const kind = /fatura\s+paga/i.test(text) ? 'payment' :
                    /atendimento\s+falhou/i.test(text) ? 'failure' : null;
                if (!kind) return null;
                const href = link.getAttribute('href') || '';
                const key = href.split('?')[0] || text;
                const amount = text.match(/R\$\s*[\d.,]+/i)?.[0] || '';
                const timestamp = body.querySelector('.text-muted')?.textContent.trim() || '';
                const identifier = body.querySelector('.text-primary')?.textContent.trim() || '';
                return { key, kind, amount, timestamp, identifier, href };
            }).filter(Boolean);
        }


        // Caixa de avisos persistente, inspirada na disposição do Grepolis.
        // FIFO: preserva os cinco avisos mais antigos até que o usuário os feche.
        const TRAY_ID = 'ocs0739-notification-tray';
        const TRAY_KEY = 'ocs0739-tray-items';
        let trayItems = [];
        try {
            const stored = JSON.parse(localStorage.getItem(TRAY_KEY) || '[]');
            if (Array.isArray(stored)) trayItems = stored.filter(x => x && x.key && (x.kind === 'payment' || x.kind === 'failure')).slice(0, 5);
        } catch (_) {}
        function persistTray() {
            try { localStorage.setItem(TRAY_KEY, JSON.stringify(trayItems)); } catch (_) {}
        }
        function safeDestination(href) {
            try {
                const u = new URL(href, location.origin);
                return u.origin === location.origin && u.pathname.startsWith('/partner_area/') ? u.href : '';
            } catch (_) { return ''; }
        }
        function ensureTrayStyle() {
            if (document.getElementById('ocs0739-tray-style')) return;
            const style = document.createElement('style');
            style.id = 'ocs0739-tray-style';
            style.textContent = `
              #${TRAY_ID}{position:fixed!important;right:16px!important;bottom:18px!important;
                z-index:2147483645!important;font:13px Arial,sans-serif!important;
                width:46px!important;max-height:calc(100vh - 110px)!important;
                overflow:visible!important;display:flex!important;flex-direction:column!important;
                justify-content:flex-end!important;gap:7px!important;pointer-events:none!important}
              #${TRAY_ID} .ocs-tray-clear-all{position:relative!important;align-self:flex-end!important;flex-shrink:0!important;
                width:44px!important;height:27px!important;pointer-events:auto!important;
                background:#ffffff!important;color:#b42318!important;border:1px solid #d8c9bb!important;
                border-radius:6px!important;font:bold 18px Arial,sans-serif!important;cursor:pointer!important;
                display:flex!important;align-items:center!important;justify-content:center!important;
                box-shadow:0 2px 8px #0006!important}
              #${TRAY_ID} .ocs-tray-clear-all:hover{background:#7f1d1d!important;color:white!important}
              #${TRAY_ID} .ocs-tray-card{box-sizing:border-box!important;position:relative!important;
                align-self:flex-end!important;width:44px!important;min-height:44px!important;
                max-height:44px!important;overflow:hidden!important;pointer-events:auto!important;
                background:#fffdf9!important;color:#35251d!important;border:1px solid #d7c7b8!important;
                border-radius:7px!important;box-shadow:0 3px 12px #321b1540!important;
                padding:0!important;transition:width .16s ease,max-height .16s ease!important}
              #${TRAY_ID} .ocs-tray-card:hover,
              #${TRAY_ID} .ocs-tray-card:focus-within,
              #${TRAY_ID} .ocs-tray-card.ocs-tray-opened{
                width:min(355px,calc(100vw - 32px))!important;max-height:350px!important;
                overflow-y:auto!important}
              #${TRAY_ID} .ocs-tray-payment{border-left:3px solid #15803d!important}
              #${TRAY_ID} .ocs-tray-failure{border-left:3px solid #b91c1c!important}
              #${TRAY_ID} .ocs-tray-card:hover{box-shadow:0 5px 18px #321b1550!important}
              #${TRAY_ID} .ocs-tray-symbol{display:flex!important;align-items:center!important;
                justify-content:center!important;width:42px!important;height:42px!important;
                color:#138a43!important;font:bold 28px Arial,sans-serif!important;flex-shrink:0!important}
              #${TRAY_ID} .ocs-tray-failure .ocs-tray-symbol{color:#c62828!important}
              #${TRAY_ID} .ocs-tray-content{display:none!important;padding:9px 30px 11px 12px!important}
              #${TRAY_ID} .ocs-tray-card:hover .ocs-tray-symbol,
              #${TRAY_ID} .ocs-tray-card:focus-within .ocs-tray-symbol,
              #${TRAY_ID} .ocs-tray-card.ocs-tray-opened .ocs-tray-symbol{display:none!important}
              #${TRAY_ID} .ocs-tray-card:hover .ocs-tray-content,
              #${TRAY_ID} .ocs-tray-card:focus-within .ocs-tray-content,
              #${TRAY_ID} .ocs-tray-card.ocs-tray-opened .ocs-tray-content{display:block!important}
              #${TRAY_ID} .ocs-tray-title{font:bold 13px Arial,sans-serif!important}
              #${TRAY_ID} .ocs-tray-failure .ocs-tray-title{color:#a91e24!important}
              #${TRAY_ID} .ocs-tray-payment .ocs-tray-title{color:#137a38!important}
              #${TRAY_ID} .ocs-tray-meta{font-size:11px!important;color:#65564c!important;margin-top:4px!important}
              #${TRAY_ID} .ocs-tray-close{position:absolute!important;right:5px!important;top:4px!important;
                border:0!important;background:transparent!important;color:#6e5143!important;font-size:18px!important;
                cursor:pointer!important;padding:2px 6px!important;display:none!important}
              #${TRAY_ID} .ocs-tray-card:hover .ocs-tray-close,
              #${TRAY_ID} .ocs-tray-card:focus-within .ocs-tray-close,
              #${TRAY_ID} .ocs-tray-card.ocs-tray-opened .ocs-tray-close{display:block!important}
              #${TRAY_ID} .ocs-tray-more{border:0!important;background:transparent!important;color:#0065a8!important;
                padding:5px 0 0!important;text-decoration:underline!important;cursor:pointer!important;font-size:11px!important}
              #${TRAY_ID} .ocs-tray-details{margin-top:7px!important;border-top:1px solid #e3d7cc!important;
                padding-top:7px!important;line-height:1.5!important;white-space:normal!important}
              #${TRAY_ID} .ocs-tray-details[hidden]{display:none!important}
              #${TRAY_ID} .ocs-tray-open{display:inline-block!important;margin-top:6px!important;
                color:#0065a8!important;text-decoration:underline!important;font-size:12px!important}
            `;
            document.head.appendChild(style);
        }
        function renderTray() {
            ensureTrayStyle();
            let tray = document.getElementById(TRAY_ID);
            if (!tray) {
                tray = document.createElement('aside');
                tray.id = TRAY_ID;
                tray.setAttribute('aria-label', 'Notificações persistentes OCS');
                document.body.appendChild(tray);
            }
            tray.style.display = (ocsSettings.enabled && ocsSettings.corner) ? 'flex' : 'none';
            const expanded = new Set([...tray.querySelectorAll('.ocs-tray-card.ocs-tray-opened')]
                .map(el => el.dataset.key));
            tray.replaceChildren();
            trayItems.forEach(item => {
                const card = document.createElement('section');
                card.className = 'ocs-tray-card ' + (item.kind === 'failure' ? 'ocs-tray-failure' : 'ocs-tray-payment');
                card.dataset.key = item.key;
                if (expanded.has(item.key)) card.classList.add('ocs-tray-opened');
                card.title = item.kind === 'failure' ? 'Atendimento falhou — passe o mouse' : 'Pagamento recebido — passe o mouse';
                const symbol = document.createElement('span');
                symbol.className = 'ocs-tray-symbol';
                symbol.textContent = item.kind === 'failure' ? '!' : '$';
                card.appendChild(symbol);
                const content = document.createElement('div');
                content.className = 'ocs-tray-content';
                const title = document.createElement('div');
                title.className = 'ocs-tray-title';
                title.textContent = item.kind === 'failure' ? '⚠ Atendimento falhou' : '✓ Pagamento recebido' + (item.amount ? ' · ' + item.amount : '');
                content.appendChild(title);
                const meta = document.createElement('div');
                meta.className = 'ocs-tray-meta';
                meta.textContent = [item.identifier, item.timestamp].filter(Boolean).join(' · ');
                content.appendChild(meta);
                if (item.kind === 'payment') {
                    const customerLine = document.createElement('div');
                    customerLine.className = 'ocs-tray-customer';
                    customerLine.style.cssText = 'margin-top:8px;padding:8px 9px;background:#f0f8ef;border-left:3px solid #198b43;border-radius:4px;font-size:14px;line-height:1.4;color:#173d25;font-weight:700;white-space:normal;overflow-wrap:anywhere;';
                    customerLine.textContent = item.customerSource === 'razao-social-v1' && item.customer ? 'Razão social: ' + item.customer : 'Razão social: consultando cadastro…';
                    content.appendChild(customerLine);
                }
                const close = document.createElement('button');
                close.type = 'button'; close.className = 'ocs-tray-close'; close.textContent = '×';
                close.setAttribute('aria-label', 'Fechar esta notificação');
                close.addEventListener('click', () => {
                    trayItems = trayItems.filter(x => x.key !== item.key);
                    persistTray(); renderTray();
                });
                card.appendChild(close);
                const more = document.createElement('button');
                more.type = 'button'; more.className = 'ocs-tray-more';
                more.textContent = 'Ver mais informações';
                const details = document.createElement('div');
                details.className = 'ocs-tray-details'; details.hidden = true;
                const desc = document.createElement('div');
                desc.textContent = item.kind === 'failure' ? 'Situação: atendimento falhou.' : 'Situação: fatura paga.';
                details.appendChild(desc);
                if (item.customer) {
                    const customer = document.createElement('div');
                    customer.textContent = 'Razão social: ' + item.customer;
                    details.appendChild(customer);
                }
                if (item.amount) {
                    const amount = document.createElement('div');
                    amount.textContent = 'Valor: ' + item.amount;
                    details.appendChild(amount);
                }
                if (item.identifier) {
                    const id = document.createElement('div');
                    id.textContent = 'Referência: ' + item.identifier;
                    details.appendChild(id);
                }
                if (item.timestamp) {
                    const when = document.createElement('div');
                    when.textContent = 'Data: ' + item.timestamp;
                    details.appendChild(when);
                }
                const href = safeDestination(item.href);
                if (href) {
                    const open = document.createElement('a');
                    open.className = 'ocs-tray-open';
                    open.href = href;
                    open.textContent = 'Abrir no Caçambas Online';
                    details.appendChild(open);
                }
                function toggleDetails() {
                    details.hidden = !details.hidden;
                    more.textContent = details.hidden ? 'Ver mais informações' : 'Ocultar informações';
                }
                more.addEventListener('click', event => { event.stopPropagation(); toggleDetails(); });
                card.addEventListener('click', event => {
                    if (event.target.closest('button, a')) return;
                    toggleDetails();
                });
                card.style.cursor = 'pointer';
                card.addEventListener('click', event => {
                    if (event.target === symbol) card.classList.toggle('ocs-tray-opened');
                });
                content.appendChild(more);
                content.appendChild(details);
                card.appendChild(content);
                tray.appendChild(card);
            });
            if (trayItems.length) {
                const clearAll = document.createElement('button');
                clearAll.type = 'button';
                clearAll.className = 'ocs-tray-clear-all';
                clearAll.textContent = '×';
                clearAll.title = 'Fechar todas as notificações pendentes';
                clearAll.setAttribute('aria-label', 'Fechar todas as notificações pendentes');
                clearAll.addEventListener('click', () => {
                    trayItems = [];
                    persistTray();
                    renderTray();
                });
                tray.appendChild(clearAll);
            }
        }
        function addToTray(item) {
            if (trayItems.some(x => x.key === item.key) || trayItems.length >= 5) return;
            trayItems.push({...item});
            persistTray();
            renderTray();
            if (item.kind === 'payment') {
                resolveCustomerName(item).then(name => {
                    if (!name) return;
                    const existing = trayItems.find(x => x.key === item.key);
                    if (!existing) return;
                    existing.customer = name;
                    existing.customerSource = 'razao-social-v1';
                    persistTray();
                    renderTray();
                });
            }
        }
        renderTray();
        // Atualiza o nome de pagamentos já guardados em versões anteriores.
        trayItems.filter(item => item.kind === 'payment' && item.customerSource !== 'razao-social-v1').forEach(item => {
            resolveCustomerName(item).then(name => {
                if (!name) return;
                const existing = trayItems.find(x => x.key === item.key);
                if (!existing || existing.customerSource === 'razao-social-v1') return;
                existing.customer = name;
                    existing.customerSource = 'razao-social-v1';
                persistTray();
                renderTray();
            });
        });

        function showPayment(item) {
            if (!document.getElementById(STYLE_ID)) {
                const style = document.createElement('style');
                style.id = STYLE_ID;
                style.textContent = `
                    #${BANNER_ID}{position:fixed!important;top:0!important;left:0!important;right:0!important;
                      z-index:2147483647!important;background:#15803d!important;color:#fff!important;
                      padding:16px 52px 16px 24px!important;box-shadow:0 6px 22px #0004!important;
                      font:600 17px/1.45 Arial,sans-serif!important;text-align:center!important;
                      border-bottom:4px solid #86efac!important;box-sizing:border-box!important;cursor:pointer!important}
                    #${BANNER_ID} .ocs-payment-sub{font-size:13px;font-weight:400;color:#dcfce7}
                    #${BANNER_ID} button{position:absolute;right:18px;top:13px;background:transparent;
                      border:0;color:white;font-size:24px;cursor:pointer}
                    #${BANNER_ID} .ocs-payment-sound{right:56px;font-size:20px}
                `;
                style.textContent += `
                    #${BANNER_ID}.ocs-alert-failure{background:#b91c1c!important;border-bottom-color:#fca5a5!important}
                    #${BANNER_ID}.ocs-alert-failure .ocs-payment-sub{color:#fee2e2!important}
                `;
                document.head.appendChild(style);
            }
            if (!ocsSettings.enabled || !ocsSettings.top) return;
            let banner = document.getElementById(BANNER_ID);
            if (!banner) {
                banner = document.createElement('div');
                banner.id = BANNER_ID;
                banner.setAttribute('role', 'status');
                banner.setAttribute('aria-live', 'polite');
                banner.setAttribute('tabindex', '0');
                banner.setAttribute('title', 'Clique para abrir a notificação');
                banner.innerHTML = '<div class="ocs-payment-main"></div><div class="ocs-payment-sub"></div><button type="button" class="ocs-payment-sound" aria-label="Ativar ou silenciar som"></button><button type="button" class="ocs-payment-close" aria-label="Fechar">×</button>';
                banner.querySelector('.ocs-payment-sound').addEventListener('click', event => {
                    event.stopPropagation();
                    soundEnabled = !soundEnabled;
                    saveOCSSettings({sound:soundEnabled});
                    banner.querySelector('.ocs-payment-sound').textContent = soundEnabled ? '🔊' : '🔇';
                    if (soundEnabled) { unlockAudio(); if (banner.classList.contains('ocs-alert-failure')) playFailureSound(); else playCashRegister(); }
                });
                banner.querySelector('.ocs-payment-close').addEventListener('click', event => {
                    event.stopPropagation();
                    clearTimeout(hideTimer);
                    banner.remove();
                });
                const openPayment = () => {
                    const destination = banner.dataset.paymentHref;
                    if (!destination) return;
                    try {
                        const url = new URL(destination, location.origin);
                        if (url.origin === location.origin && url.pathname.startsWith('/partner_area/')) {
                            location.assign(url.href);
                        }
                    } catch (_) { /* endereço inválido */ }
                };
                banner.addEventListener('click', openPayment);
                banner.addEventListener('keydown', event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        openPayment();
                    }
                });
                document.body.appendChild(banner);
            }
            banner.dataset.paymentHref = item.href || '';
            banner.classList.toggle('ocs-alert-failure', item.kind === 'failure');
            banner.querySelector('.ocs-payment-sound').textContent = soundEnabled ? '🔊' : '🔇';
            if (item.kind === 'failure') {
                playFailureSound();
                banner.querySelector('.ocs-payment-main').textContent = '⚠ ATENDIMENTO FALHOU!';
                banner.querySelector('.ocs-payment-sub').textContent =
                    [item.identifier, item.timestamp, 'Clique para abrir o atendimento'].filter(Boolean).join(' · ');
            } else {
                playCashRegister();
                banner.querySelector('.ocs-payment-main').textContent =
                    '✓ PAGAMENTO RECEBIDO! ' + (item.amount || 'Fatura paga');
                banner.querySelector('.ocs-payment-sub').textContent =
                    [item.identifier, item.timestamp, 'Clique para ver quem pagou'].filter(Boolean).join(' · ');
            }
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => banner.remove(), ocsSettings.duration * 1000);
            const currentKey = item.key;
            if (item.kind === 'payment') resolveCustomerName(item).then(name => {
                if (!name || !banner.isConnected || banner.dataset.paymentHref !== item.href) return;
                banner.querySelector('.ocs-payment-sub').textContent =
                    [name, item.identifier, item.timestamp, 'Clique para abrir a fatura'].filter(Boolean).join(' · ');
            });
        }

        function check() {
            const entries = getEntries();
            // Primeira leitura: notificações anteriores não devem ser anunciadas como novas.
            if (!initialized) {
                // Exibe avisos já presentes sem tocar sons ou mostrar faixas.
                // Respeita os cinco primeiros (mais antigos) encontrados.
                entries.slice().reverse().forEach(entry => {
                    seen.add(entry.key);
                    if (ocsSettings.enabled && ocsSettings.corner) addToTray(entry);
                });
                persist();
                initialized = true;
                return;
            }
            for (const entry of entries) {
                if (seen.has(entry.key)) continue;
                seen.add(entry.key);
                persist();
                if (ocsSettings.enabled && ocsSettings.corner) addToTray(entry);
                if (ocsSettings.enabled && ocsSettings.top) showPayment(entry);
            }
        }

        function schedule() {
            clearTimeout(checkTimer);
            checkTimer = setTimeout(check, 180);
        }
        check();
        new MutationObserver(schedule).observe(document.body, {childList:true,subtree:true,characterData:true});
        document.addEventListener('ocs:settings-changed',()=>{
            soundEnabled=ocsSettings.sound;
            if(!ocsSettings.enabled||!ocsSettings.top)document.getElementById(BANNER_ID)?.remove();
            if(trayItems.length||document.getElementById(TRAY_ID))renderTray();
            const sound=document.querySelector('#'+BANNER_ID+' .ocs-payment-sound');
            if(sound)sound.textContent=soundEnabled?'🔊':'🔇';
        });
        ocsOnPageUpdate(schedule);
        setInterval(check, 5000);
    }

    // Alertas de pagamentos em todas as telas do parceiro.
    initPaymentNotifications();
    const onTransactions = () => /^\/partner_area\/financial\/transactions(?:\/|$)/.test(location.pathname);
    function resolveFinancialJQuery() {
        const page = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
        return [page.jQuery, page.$, window.jQuery, window.$]
            .find(candidate => typeof candidate === 'function' && typeof candidate.ajax === 'function') || null;
    }
    let $ = resolveFinancialJQuery();
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

    let busy = false;
    let saving = false;
    let refreshQueued = false;
    let filtering = false;

    // =========================================================
    // UTILITÁRIOS
    // =========================================================

    function norm(value) {
        return String(value ?? '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .trim();
    }

    function money(value) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value || 0);
    }

    function parseMoney(value) {
        const text = String(value ?? '');
        const match = text.match(/-?[\d.]+,\d{1,2}/);

        if (match) {
            return Number(
                match[0].replace(/\./g, '').replace(',', '.')
            );
        }

        const number = Number(text.replace(',', '.'));
        return Number.isFinite(number) ? number : null;
    }

    function parseDate(value) {
        const match = String(value ?? '')
            .match(/(\d{2})\/(\d{2})\/(\d{4})/);

        if (!match) return null;

        const date = new Date(
            Number(match[3]),
            Number(match[2]) - 1,
            Number(match[1])
        );

        return (
            date.getDate() === Number(match[1]) &&
            date.getMonth() === Number(match[2]) - 1 &&
            date.getFullYear() === Number(match[3])
        ) ? date : null;
    }

    function formatDate(date) {
        if (!date) return '';

        return [
            String(date.getDate()).padStart(2, '0'),
            String(date.getMonth() + 1).padStart(2, '0'),
            date.getFullYear()
        ].join('/');
    }

    function isoDate(date) {
        if (!date) return '';

        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, '0'),
            String(date.getDate()).padStart(2, '0')
        ].join('-');
    }

    function dateNumber(date) {
        return (
            date.getFullYear() * 10000 +
            (date.getMonth() + 1) * 100 +
            date.getDate()
        );
    }

    function visible(element) {
        if (
            !element ||
            !element.isConnected ||
            !element.getClientRects().length
        ) {
            return false;
        }

        const style = getComputedStyle(element);

        return (
            style.display !== 'none' &&
            style.visibility !== 'hidden'
        );
    }

    function meaningful(value) {
        const text = norm(value);

        return !!text && ![
            'selecione',
            'selecione...',
            'categoria',
            'recebido de',
            'pago para',
            'escolha',
            'nao informado'
        ].includes(text);
    }

    function isSNF(value) {
        return /(^|[^a-z0-9])snf(?=$|[^a-z0-9])/i
            .test(String(value || ''));
    }

    function setValue(element, value) {
        if (!element || element.disabled) return false;

        let text = String(value ?? '');

        if (element.type === 'date') {
            const match = text.match(
                /^(\d{2})\/(\d{2})\/(\d{4})$/
            );

            if (match) {
                text = `${match[3]}-${match[2]}-${match[1]}`;
            }
        }

        const prototype =
            element.tagName === 'TEXTAREA'
                ? HTMLTextAreaElement.prototype
                : element.tagName === 'SELECT'
                    ? HTMLSelectElement.prototype
                    : HTMLInputElement.prototype;

        const setter = Object.getOwnPropertyDescriptor(
            prototype,
            'value'
        )?.set;

        if (setter) setter.call(element, text);
        else element.value = text;

        element.dispatchEvent(
            new Event('input', { bubbles: true })
        );

        element.dispatchEvent(
            new Event('change', { bubbles: true })
        );

        return true;
    }

    async function waitFor(callback, timeout = 10000) {
        const started = Date.now();

        while (Date.now() - started < timeout) {
            const result = callback();

            if (result) return result;

            await sleep(150);
        }

        throw new Error('Tempo de espera excedido.');
    }

    function notifySelect(select) {
        if ($) {
            $(select).trigger('change');
        } else {
            select.dispatchEvent(
                new Event('change', { bubbles: true })
            );
        }
    }

    // =========================================================
    // ESTILOS
    // =========================================================

    const style = document.createElement('style');

    style.textContent = `
        .${PREFIX}-clip {
            border: 0;
            background: transparent;
            cursor: pointer;
            padding: 0 2px;
            margin: 0 1px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            color: #087cf0;
        }

        .${PREFIX}-clip.snf {
            color: #e11d48 !important;
        }

        .${PREFIX}-clip i {
            font-size: 19px;
        }

        .${PREFIX}-clip:hover {
            transform: scale(1.12);
        }

        .${PREFIX}-menu-action {
            cursor: pointer;
        }

        .${PREFIX}-menu-action i {
            font-size: 18px;
            vertical-align: middle;
            margin-right: 7px;
        }

        #${PREFIX}-summary {
            display: grid;
            grid-template-columns: repeat(5, minmax(0, 1fr));
            gap: 9px;
            margin: 12px 0;
            width: 100%;
        }

        .${PREFIX}-card {
            background: white;
            border: 1px solid #e5e7eb;
            border-left: 4px solid var(--color);
            border-radius: 6px;
            padding: 11px;
            min-width: 0;
            text-align: left;
            cursor: pointer;
        }

        .${PREFIX}-card:hover {
            box-shadow: 0 3px 12px #0002;
        }

        .${PREFIX}-card small {
            display: block;
            color: #555;
            font-size: 11px;
        }

        .${PREFIX}-card strong {
            display: block;
            color: var(--color);
            font-size: 16px;
            margin: 6px 0;
            overflow-wrap: anywhere;
        }

        .${PREFIX}-card span {
            font-size: 11px;
            color: #777;
        }

        #${PREFIX}-dialog {
            position: fixed;
            inset: 0;
            z-index: 2147483640;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 15px;
            background: #0009;
        }

        #${PREFIX}-dialog .ocs-box {
            width: min(460px, 100%);
            max-height: 85vh;
            overflow-y: auto;
            background: white;
            border-radius: 9px;
            padding: 22px;
            box-sizing: border-box;
            font-family: Arial, sans-serif;
            box-shadow: 0 10px 40px #0004;
        }

        #${PREFIX}-dialog h3 {
            margin: 0 0 14px;
            font-size: 19px;
        }

        #${PREFIX}-dialog .ocs-info {
            background: #f5f5f5;
            padding: 12px;
            border-radius: 5px;
            white-space: pre-line;
            font-size: 13px;
            overflow-wrap: anywhere;
        }

        #${PREFIX}-dialog label {
            display: block;
            margin: 15px 0 6px;
            font-size: 13px;
            font-weight: bold;
        }

        #${PREFIX}-dialog input {
            width: 100%;
            padding: 11px;
            box-sizing: border-box;
            border: 1px solid #ccc;
            border-radius: 5px;
            font-size: 19px;
            font-weight: bold;
        }

        #${PREFIX}-dialog p {
            font-size: 12px;
            line-height: 1.5;
            color: #666;
        }

        .${PREFIX}-actions {
            display: flex;
            justify-content: flex-end;
            gap: 9px;
            margin-top: 18px;
        }

        .${PREFIX}-actions button {
            border: 0;
            border-radius: 5px;
            padding: 10px 14px;
            cursor: pointer;
        }

        .${PREFIX}-primary {
            background: #b45309;
            color: white;
        }

        .${PREFIX}-actions button:disabled {
            opacity: .55;
            cursor: wait;
        }

        @media (max-width: 950px) {
            #${PREFIX}-summary {
                grid-template-columns: repeat(3, minmax(0, 1fr));
            }
        }

        @media (max-width: 550px) {
            #${PREFIX}-summary {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
        }
    `;

    document.head.appendChild(style);

    // =========================================================
    // TRANSAÇÕES
    // =========================================================

    function rows() {
        return [
            ...document.querySelectorAll(
                '.result-item[id^="result-item-"]'
            )
        ];
    }

    function cells(row) {
        return [...row.querySelectorAll('.form-row > div')];
    }

    function cellText(element) {
        if (!element) return '';

        return String(
            element.getAttribute('data-original-title') ||
            element.getAttribute('title') ||
            element.innerText ||
            element.textContent ||
            ''
        ).trim();
    }

    function rowData(row) {
        const columns = cells(row);

        if (columns.length < 4) return null;

        const valueCell =
            columns.find(element =>
                element.classList.contains('font-weight-bold') &&
                /R\$\s*[\d.,]+/.test(cellText(element))
            ) ||
            columns.find(element =>
                /R\$\s*[\d.,]+/.test(cellText(element))
            );

        const paidIcon = row.querySelector(
            'form button i.material-icons'
        );

        const paid =
            paidIcon?.classList.contains('text-success')
                ? true
                : paidIcon?.classList.contains('text-muted')
                    ? false
                    : null;

        return {
            id: row.id.replace('result-item-', ''),
            description: cellText(columns[3]),
            due: parseDate(cellText(columns[0])),
            paidDate: parseDate(cellText(columns[1])),
            competence: parseDate(cellText(columns[2])),
            person: cellText(columns[4]),
            value: parseMoney(cellText(valueCell)),
            category: cellText(columns[6]),
            cost: cellText(columns[7]),
            method: cellText(columns[8]),
            paid,
            snf: isSNF(cellText(columns[3]))
        };
    }

    function editLink(row) {
        return row.querySelector(
            'a[href*="/transactions/"][href*="/edit"]'
        );
    }

    // =========================================================
    // EDIÇÃO ORIGINAL
    // =========================================================

    function findEditModal() {
        return [
            ...document.querySelectorAll(
                '#modal_details,' +
                '#turbo_modal,' +
                '.modal.show,' +
                '[role="dialog"],' +
                '.modal'
            )
        ].find(element => {
            if (!visible(element)) return false;

            const text = norm(element.innerText);

            return (
                text.includes('editando') &&
                (
                    text.includes('arquivos da transacao') ||
                    text.includes('data competencia')
                )
            );
        }) || null;
    }

    async function openEdit(row) {
        if (findEditModal()) {
            throw new Error(
                'Feche a edição que já está aberta.'
            );
        }

        const link = editLink(row);

        if (!link) {
            throw new Error(
                'Link de edição não encontrado.'
            );
        }

        $ = resolveFinancialJQuery();
        if ($?.ajax) {
            await $.ajax({
                url: link.href,
                type: 'GET',
                dataType: 'script',
                headers: { 'X-Requested-With': 'XMLHttpRequest' }
            });
        } else {
            // Use only a native remote/modal action; never navigate away blindly.
            if (!link.matches('[data-remote="true"], [data-toggle="modal"], [data-bs-toggle="modal"], [data-turbo-frame]:not([data-turbo-frame="_top"])')) {
                throw new Error('jQuery indisponível e link sem ação remota identificada. Abra a edição manualmente para verificar o comportamento do portal.');
            }
            link.click();
        }
        const modal = await waitFor(findEditModal, 12000);
        $ = resolveFinancialJQuery();
        return modal;
    }

    async function closeEdit(modal) {
        if (!visible(modal)) return;

        const controls = [
            ...modal.querySelectorAll('button,a')
        ].filter(visible);

        const cancel = controls.find(element =>
            norm(element.textContent) === 'cancelar'
        );

        const close = controls.find(element =>
            element.matches(
                '[data-dismiss="modal"],' +
                '[data-bs-dismiss="modal"],' +
                '.close,.btn-close'
            ) ||
            ['x', '×', 'close'].includes(
                norm(element.textContent)
            )
        );

        (cancel || close)?.click();

        try {
            await waitFor(() => !findEditModal(), 3000);
            return;
        } catch (_) {}

        if ($?.fn?.modal) {
            $(modal).modal('hide');
        }

        await waitFor(() => !findEditModal(), 5000);
    }

    // =========================================================
    // CAMPOS E SELECT2
    // =========================================================

    function findField(root, regex) {
        return [
            ...root.querySelectorAll(
                'input,select,textarea'
            )
        ].find(element =>
            regex.test(
                `${element.name} ${element.id} ` +
                `${element.placeholder || ''}`
            )
        ) || null;
    }

    function findSelect(root, regex) {
        return [
            ...root.querySelectorAll('select')
        ].find(element =>
            regex.test(`${element.name} ${element.id}`)
        ) || null;
    }

    function fieldByLabel(root, label) {
        const wanted = norm(label);

        const labels = [
            ...root.querySelectorAll('label,small,span,div')
        ]
            .filter(element =>
                norm(element.textContent) === wanted
            )
            .sort((a, b) =>
                a.querySelectorAll('*').length -
                b.querySelectorAll('*').length
            );

        for (const element of labels) {
            if (element.htmlFor) {
                const linked = document.getElementById(
                    element.htmlFor
                );

                if (linked && root.contains(linked)) {
                    return linked;
                }
            }

            let parent = element.parentElement;

            for (let i = 0; i < 3 && parent; i++) {
                const fields = [
                    ...parent.querySelectorAll(
                        'select,' +
                        'input:not([type="hidden"]),' +
                        'textarea'
                    )
                ];

                if (fields.length === 1) {
                    return fields[0];
                }

                parent = parent.parentElement;
            }
        }

        return null;
    }

    function targetSelect(root, regex, labels = []) {
        const direct = labels.includes('Forma de pagamento') ? (fieldByLabel(root,'Forma de pagamento') || findSelect(root,regex)) : findSelect(root, regex);

        if (direct) return direct;

        for (const label of labels) {
            const field = fieldByLabel(root, label);

            if (field?.tagName === 'SELECT') {
                return field;
            }
        }

        return null;
    }

    function readSelect(select) {
        if (!select) return null;

        let data = null;

        if ($?.fn?.select2) {
            try {
                data = $(select).select2('data')?.[0];
            } catch (_) {}
        }

        return {
            id: String(
                data?.id ?? select.value ?? ''
            ).trim(),
            text: String(
                data?.text ||
                select.selectedOptions?.[0]?.textContent ||
                ''
            ).trim()
        };
    }

    function readLabel(root, label) {
        const element = fieldByLabel(root, label);

        if (!element) return null;

        if (element.tagName === 'SELECT') {
            return readSelect(element);
        }

        return {
            id: String(element.value || ''),
            text: String(element.value || '')
        };
    }

    function captureOriginal(modal, original) {
        const source = {
            selects: {},
            labels: {},
            inputs: {},
            row: original
        };

        for (const element of modal.querySelectorAll(
            'input,select,textarea'
        )) {
            const name = element.name || element.id;

            if (!name) continue;

            source.inputs[name] = {
                value: element.value,
                checked:
                    element.type === 'checkbox'
                        ? element.checked
                        : null
            };

            if (element.tagName === 'SELECT') {
                source.selects[name] = readSelect(element);
            }
        }

        const labels = {
            person: ['Recebido de', 'Pago para', 'Pago a'],
            category: ['Categoria'],
            cost: ['Centro de custos'],
            method: ['Forma de pagamento'],
            account: ['Conta']
        };

        for (const [key, names] of Object.entries(labels)) {
            for (const name of names) {
                const selected = readLabel(modal, name);

                if (selected) {
                    source.labels[key] = selected;
                    break;
                }
            }
        }

        for (const [name, value] of Object.entries(
            source.selects
        )) {
            if (/person_id/i.test(name)) {
                source.labels.person = value;
            } else if (/category_id/i.test(name)) {
                source.labels.category = value;
            } else if (/cost_center_id/i.test(name)) {
                source.labels.cost = value;
            } else if (
                /payment_method|payment_type/i.test(name)
            ) {
                source.labels.method = value;
            } else if (
                /account_id|bank_account_id/i.test(name)
            ) {
                source.labels.account = value;
            }
        }

        return source;
    }

    function wantedSelection(source, key, fallback = '') {
        const selected = source.labels[key];

        if (
            selected &&
            (meaningful(selected.text) || selected.id)
        ) {
            return selected;
        }

        if (meaningful(fallback)) {
            return { id: '', text: fallback };
        }

        return null;
    }

    function cleanSelection(value) {
        return norm(value)
            .replace(/\s+(cliente|fornecedor)\s*$/i, '')
            .replace(/\s*[-–—]\s*$/, '')
            .trim();
    }

    function namesMatch(a, b) {
        const first = cleanSelection(a);
        const second = cleanSelection(b);

        if (!meaningful(first) || !meaningful(second)) {
            return false;
        }

        if (first === second) return true;

        if (
            first.startsWith(second + ' ') ||
            second.startsWith(first + ' ')
        ) {
            return Math.min(
                first.length,
                second.length
            ) >= 12;
        }

        return false;
    }

    function selectedMatches(actual, wanted) {
        if (!actual || !wanted) return false;

        const actualID = String(actual.id ?? '').trim();
        const wantedID = String(wanted.id ?? '').trim();

        if (
            wantedID &&
            actualID &&
            wantedID === actualID
        ) {
            return true;
        }

        if (wantedID && actualID) return false;
        return namesMatch(actual.text, wanted.text);
    }

    function resultData(option) {
        if (!$) return null;

        try {
            return $(option).data('data') || $.fn.select2?.amd?.require('select2/utils')?.GetData(option, 'data') || null;
        } catch (_) {
            return null;
        }
    }

    function resultText(option) {
        const data = resultData(option);

        if (meaningful(data?.text)) {
            return String(data.text);
        }

        const clone = option.cloneNode(true);

        clone.querySelectorAll(
            '.text-muted,.text-secondary,small'
        ).forEach(element => element.remove());

        return clone.textContent || option.textContent || '';
    }

    function select2Results() {
        return [
            ...document.querySelectorAll(
                '.select2-container--open .select2-results__option[role="option"], .select2-container--open .select2-results__option[role="treeitem"], .select2-container--open .select2-results__option--selectable'
            )
        ].filter(element =>
            visible(element) &&
            element.getAttribute('aria-disabled') !== 'true' &&
            !element.classList.contains('select2-results__message') &&
            !element.classList.contains('loading-results') &&
            !element.classList.contains('select2-results__option--loading') &&
            element.getAttribute('aria-disabled') !== 'true'
        );
    }

    function resultMatches(option, wanted) {
        const data = resultData(option);

        if (
            wanted.id &&
            data?.id != null &&
            String(data.id) === String(wanted.id)
        ) {
            return true;
        }

        if (wanted.id && data?.id != null) return false;
        return namesMatch(
            resultText(option),
            wanted.text
        );
    }

    async function verifySelection(
        select,
        wanted,
        timeout = 2000
    ) {
        const start = Date.now();

        while (Date.now() - start < timeout) {
            if (selectedMatches(readSelect(select), wanted)) {
                return true;
            }

            await sleep(150);
        }

        return false;
    }

    async function chooseOption(select, wanted, attempts = 2) {
        if (!select || !wanted) return false;

        if (selectedMatches(readSelect(select), wanted)) {
            return true;
        }

        const options = [...select.options];

        let nativeOption = options.find(element =>
            wanted.id &&
            String(element.value) === String(wanted.id)
        );

        if (!nativeOption && meaningful(wanted.text)) {
            const matches = options.filter(element =>
                namesMatch(
                    element.textContent,
                    wanted.text
                )
            );

            if (matches.length === 1) {
                nativeOption = matches[0];
            }
        }

        if (nativeOption) {
            select.value = nativeOption.value;
            notifySelect(select);

            if (
                await verifySelection(select, wanted, 1200)
            ) {
                return true;
            }
        }

        // Reuse the verified original person ID for remote Select2 fields.
        const personField = /person_id/i.test(select.name || select.id);
        if (personField && wanted.fromOriginal && wanted.id && meaningful(wanted.text)) {
            const id = String(wanted.id);
            if (!options.some(o => String(o.value) === id)) {
                select.add(new Option(wanted.text, id, false, false));
            }
            select.value = id;
            notifySelect(select);
            if ($?.fn?.select2) {
                $(select).trigger({type:'select2:select', params:{data:{id,text:wanted.text}}});
            }
            if (await verifySelection(select, wanted, 1500) && select.value === id) return true;
        }
        $ = resolveFinancialJQuery() || $;
        if (!$?.fn?.select2) return false;

        for (let attempt = 0; attempt < attempts; attempt++) {
            try {
                $(select).select2('open');

                const search = await waitFor(
                    () => [
                        ...document.querySelectorAll(
                            '.select2-container--open ' +
                            '.select2-search__field'
                        )
                    ].find(visible),
                    2000
                );

                setValue(search, wanted.query || wanted.text);
                $(search).trigger('input');

                search.dispatchEvent(
                    new KeyboardEvent('keyup', {
                        key: 'a',
                        bubbles: true
                    })
                );

                if (wanted.query) await sleep(1500);
                const started = Date.now();
                let match = null;

                while (Date.now() - started < 7000) {
                    const results = select2Results();
                    const matches = results.filter(option => {
                        if (resultMatches(option, wanted)) return true;
                        // A unique result from the exact CNPJ query may have a truncated label.
                        if (!wanted.exactTaxQuery || results.length !== 1) return false;
                        const label = cleanSelection(resultText(option));
                        const expected = cleanSelection(wanted.text);
                        const prefix = label.replace(/\s*[-–—]?\s*fornecedor\s*$/i, '').split(/\.{2,}|\u2026/)[0].trim().replace(/[-–—]+$/, '').trim();
                        return prefix.length >= 12 && expected.startsWith(prefix);
                    });

                    if (matches.length === 1) {
                        match = matches[0];
                        break;
                    }

                    if (matches.length > 1) break;

                    await sleep(180);
                }

                if (match) {
                    const data = resultData(match);
                    const verifiedWanted = data?.id != null ? {id:String(data.id),text:data.text || wanted.text} : wanted;

                    // Select2 listens to its own results adapter; use the actual result object.
                    if (data?.id != null && String(data.id).trim()) {
                        try {
                            const instance = $(select).data('select2');
                            instance?.trigger('select', {data});
                            if (await verifySelection(select, verifiedWanted, 1200) && String(select.value) === String(data.id)) return true;
                        } catch (error) { console.warn('[OCS] Seleção nativa:', error); }
                    }
                    for (const type of [
                        'mouseover',
                        'mousedown',
                        'mouseup',
                        'click'
                    ]) {
                        match.dispatchEvent(
                            new MouseEvent(type, {
                                bubbles: true,
                                cancelable: true,
                                view: window
                            })
                        );
                    }

                    if (
                        await verifySelection(
                            select,
                            verifiedWanted,
                            1500
                        )
                    ) {
                        return true;
                    }

                    if (
                        data?.id != null &&
                        String(data.id).trim()
                    ) {
                        const id = String(data.id);

                        let option = [
                            ...select.options
                        ].find(element =>
                            String(element.value) === id
                        );

                        if (!option) {
                            option = new Option(
                                String(
                                    data.text || wanted.text
                                ),
                                id,
                                true,
                                true
                            );

                            select.add(option);
                        }

                        select.value = id;
                        notifySelect(select);

                        $(select).trigger({
                            type: 'select2:select',
                            params: { data }
                        });

                        if (
                            await verifySelection(
                                select,
                                {
                                    id,
                                    text:
                                        data.text ||
                                        wanted.text
                                },
                                1500
                            )
                        ) {
                            return true;
                        }
                    }
                }

            } catch (error) {
                console.warn(
                    '[OCS] Tentativa Select2:',
                    error
                );

            } finally {
                try {
                    $(select).select2('close');
                } catch (_) {}
            }

            await sleep(300);
        }

        return false;
    }

    // =========================================================
    // NOVO LANÇAMENTO
    // =========================================================

    function financialSection() {
        const heading = [
            ...document.querySelectorAll(
                'h1,h2,h3,h4,h5,h6,.card-title'
            )
        ].find(element =>
            norm(element.textContent) ===
            'controle financeiro'
        );

        if (!heading) return null;

        let parent = heading;

        for (let i = 0; i < 9 && parent; i++) {
            if (
                parent.querySelector?.(
                    '.result-item[id^="result-item-"]'
                )
            ) {
                return parent;
            }

            parent = parent.parentElement;
        }

        return (
            heading.closest('.card') ||
            heading.parentElement
        );
    }

    function newLaunchButton() {
        const root = financialSection() || document;

        return [
            ...root.querySelectorAll(
                'button,a,div,span'
            )
        ]
            .filter(visible)
            .filter(element =>
                norm(element.textContent) ===
                'novo lancamento'
            )
            .sort((a, b) =>
                a.querySelectorAll('*').length -
                b.querySelectorAll('*').length
            )[0] || null;
    }

    function newLaunchForm() {
        const root = financialSection() || document;

        const forms = [
            ...root.querySelectorAll('form')
        ].filter(visible);

        const form = forms.find(element =>
            findField(
                element,
                /description|descricao/i
            ) &&
            findField(
                element,
                /amount|value|valor/i
            ) &&
            findField(
                element,
                /due_date|vencimento/i
            )
        );

        if (form) return form;

        return [
            ...root.querySelectorAll(
                '.form-row,' +
                '.result-item,' +
                '[class*="new-transaction"],' +
                '[id*="new-transaction"]'
            )
        ]
            .filter(visible)
            .find(element =>
                !element.matches(
                    '.result-item[id^="result-item-"]'
                ) &&
                findField(
                    element,
                    /description|descricao/i
                ) &&
                findField(
                    element,
                    /amount|value|valor/i
                )
            ) || null;
    }

    async function openNewLaunch() {
        if (newLaunchForm()) {
            throw new Error(
                'Já existe um novo lançamento aberto. ' +
                'Salve ou cancele antes de continuar.'
            );
        }

        const button = newLaunchButton();

        if (!button) {
            throw new Error(
                'NOVO LANÇAMENTO não encontrado.'
            );
        }

        button.click();

        return waitFor(newLaunchForm, 10000);
    }

    function formFields(form) {
        return {
            due:
                findField(
                    form,
                    /due_date|vencimento/i
                ) ||
                fieldByLabel(
                    form,
                    'Data Vencimento'
                ),

            description:
                findField(
                    form,
                    /description|descricao/i
                ) ||
                fieldByLabel(
                    form,
                    'Descrição'
                ),

            amount:
                findField(
                    form,
                    /amount|value|valor/i
                ) ||
                fieldByLabel(
                    form,
                    'Valor'
                ),

            person:
                targetSelect(
                    form,
                    /person_id/i,
                    ['Recebido de', 'Pago para', 'Pago a']
                ),

            category:
                targetSelect(
                    form,
                    /category_id|categoria_id|category/i,
                    ['Categoria']
                ),

            cost:
                targetSelect(
                    form,
                    /cost_center_id|cost_center/i,
                    ['Centro de custos']
                ),

            method:
                targetSelect(
                    form,
                    /payment_method/i,
                    ['Forma de pagamento']
                ),

            account:
                targetSelect(
                    form,
                    /account_id|bank_account_id/i,
                    ['Conta']
                ),

            paid:
                form.querySelector(
                    'input[type="checkbox"][name*="paid"],' +
                    'input[type="checkbox"][name*="pago"]'
                ) ||
                fieldByLabel(
                    form,
                    'Pago?'
                ),

            competence:
                findField(
                    form,
                    /competence|competencia/i
                ),

            paidDate:
                findField(
                    form,
                    /paid_at|payment_date|pago_em/i
                )
        };
    }

    function findSaveButton(form) {
        return [
            ...form.querySelectorAll(
                'button[type="submit"]'
            )
        ].find(button => {
            if (!visible(button) || button.disabled) {
                return false;
            }

            const icon = button.querySelector(
                'i.material-icons,' +
                'i.material-icons-outlined'
            );

            return norm(icon?.textContent) === 'save';
        }) || null;
    }

    function clearCategory(form) {
        const category = formFields(form).category;

        if (!category) return;

        const empty = [
            ...category.options
        ].find(option => option.value === '');

        if (empty) {
            category.value = '';
            notifySelect(category);
        }
    }

    function setPaidState(form, paid) {
        const checkbox = formFields(form).paid;

        if (
            !checkbox ||
            checkbox.type !== 'checkbox'
        ) {
            return false;
        }

        if (checkbox.checked !== paid) {
            checkbox.click();
        }

        return checkbox.checked === paid;
    }

    function validateForm(form, expectedAmount, allowBlankDescription=false) {
        const fields = formFields(form);
        const missing = [];

        if (
            !fields.description ||
            (!allowBlankDescription && !meaningful(fields.description.value))
        ) {
            missing.push('Descrição');
        }

        const actualAmount = fields.amount
            ? parseMoney(fields.amount.value)
            : null;

        if (
            !Number.isFinite(actualAmount) ||
            Math.abs(
                actualAmount - expectedAmount
            ) > 0.009
        ) {
            missing.push('Valor');
        }

        if (
            !fields.due ||
            !String(fields.due.value).trim()
        ) {
            missing.push('Vencimento');
        }

        if (
            !fields.person ||
            !String(fields.person.value).trim()
        ) {
            missing.push('Cliente/fornecedor');
        }

        const save = findSaveButton(form);

        if (!save) {
            missing.push('Botão Salvar');
        }

        if (missing.length) {
            throw new Error(
                'Campos não confirmados:\n' +
                missing.join('\n') +
                '\n\nO lançamento não foi salvo.'
            );
        }

        return save;
    }

    function clickNativeSave(form, amount, allowBlankDescription=false) {
        if (saving) {
            throw new Error(
                'Já existe um salvamento em andamento.'
            );
        }

        const save = validateForm(form, amount, allowBlankDescription);

        saving = true;

        try {
            save.click();

            console.info(
                `[OCS ${VERSION}] Salvamento acionado`
            );

        } finally {
            setTimeout(() => {
                saving = false;
            }, 12000);
        }
    }

    // =========================================================
    // CAPTURAR ORIGINAL E PREENCHER CÓPIA
    // =========================================================

    async function readOriginal(row) {
        const original = rowData(row);

        if (!original) {
            throw new Error(
                'Não foi possível ler o lançamento original.'
            );
        }

        const modal = await openEdit(row);

        let source;

        try {
            source = captureOriginal(modal, original);
        } finally {
            await closeEdit(modal);
        }

        await sleep(450);

        return { original, source };
    }

    async function fillLaunch(
        form,
        original,
        source,
        settings
    ) {
        let fields = formFields(form);

        if (
            !setValue(
                fields.description,
                settings.description
            )
        ) {
            throw new Error(
                'Descrição não encontrada.'
            );
        }

        if (
            !Number.isFinite(settings.amount) ||
            settings.amount <= 0
        ) {
            throw new Error(
                'Valor inválido.'
            );
        }

        if (
            !setValue(
                fields.amount,
                settings.amount
                    .toFixed(2)
                    .replace('.', ',')
            )
        ) {
            throw new Error(
                'Valor não encontrado.'
            );
        }

        if (
            !original.due ||
            !setValue(
                fields.due,
                formatDate(original.due)
            )
        ) {
            throw new Error(
                'Vencimento não encontrado.'
            );
        }

        const person = wantedSelection(source, 'person', original.person);
        if (person) {
            const originalPerson = Object.entries(source.selects).find(([name, value]) => /person_id/i.test(name) && value?.id && meaningful(value.text) && namesMatch(value.text, original.person));
            if (originalPerson) Object.assign(person, originalPerson[1], {fromOriginal:true});
            if (!meaningful(person.text)) person.text = original.person;
        }

        if (
            !await chooseOption(
                fields.person,
                person,
                2
            )
        ) {
            throw new Error(
                'Não foi possível selecionar o ' +
                'cliente/fornecedor.'
            );
        }

        await sleep(400);

        fields = formFields(form);

        if (settings.type === 'interest') {
            clearCategory(form);
        } else {
            const category = wantedSelection(
                source,
                'category',
                original.category
            );

            if (fields.category && category) {
                const ok = await chooseOption(
                    fields.category,
                    category,
                    2
                );

                if (!ok) {
                    console.warn(
                        '[OCS] Categoria não confirmada.'
                    );
                }
            }
        }

        fields = formFields(form);

        const cost = wantedSelection(
            source,
            'cost',
            original.cost
        );

        if (fields.cost && cost) {
            if (
                !await chooseOption(
                    fields.cost,
                    cost,
                    2
                )
            ) {
                console.warn(
                    '[OCS] Centro de custos não confirmado.'
                );
            }
        }

        fields = formFields(form);

        const method = wantedSelection(
            source,
            'method',
            original.method
        );

        if (fields.method && method) {
            if (
                !await chooseOption(
                    fields.method,
                    method,
                    2
                )
            ) {
                console.warn(
                    '[OCS] Forma de pagamento não confirmada.'
                );
            }
        }

        fields = formFields(form);

        const account = wantedSelection(
            source,
            'account'
        );

        if (fields.account && account) {
            await chooseOption(
                fields.account,
                account,
                1
            );
        }

        fields = formFields(form);

        if (fields.competence && original.competence) {
            setValue(
                fields.competence,
                formatDate(original.competence)
            );
        }

        if (settings.type === 'duplicate') {
            // Regra obrigatória: duplicata sempre pendente.
            if (!setPaidState(form, false)) {
                throw new Error(
                    'Não foi possível confirmar a situação ' +
                    'PENDENTE da duplicata. Nada foi salvo.'
                );
            }

            if (
                fields.paidDate &&
                !fields.paidDate.disabled
            ) {
                setValue(fields.paidDate, '');
            }

        } else if (original.paid !== null) {
            setPaidState(
                form,
                original.paid
            );

            if (
                original.paidDate &&
                fields.paidDate
            ) {
                setValue(
                    fields.paidDate,
                    formatDate(original.paidDate)
                );
            }
        }

        fields = formFields(form);

        if (
            !selectedMatches(
                readSelect(fields.person),
                person
            )
        ) {
            throw new Error(
                'O cliente não permaneceu selecionado.'
            );
        }

        if (settings.type === 'duplicate') {
            if (
                !fields.paid ||
                fields.paid.checked
            ) {
                throw new Error(
                    'A duplicata não está marcada como pendente.'
                );
            }

            if (
                !String(
                    fields.description?.value || ''
                ).startsWith('[DUPLICATA] ')
            ) {
                throw new Error(
                    'A identificação de duplicidade não foi aplicada.'
                );
            }
        } else {
            clearCategory(form);
        }

        validateForm(form, settings.amount);
    }

    // =========================================================
    // IDENTIFICAÇÃO DA DUPLICATA
    // =========================================================

    function duplicateDescription(original) {
        const base = original.description
            .replace(/^\[DUPLICATA\]\s*/i, '')
            .trim();

        return `[DUPLICATA] ${base}`;
    }

    function findNewDuplicate(
        description,
        previousIDs
    ) {
        const matching = rows().filter(row => {
            if (previousIDs.has(row.id)) {
                return false;
            }

            const data = rowData(row);

            return (
                data &&
                norm(data.description) === norm(description)
            );
        });

        return matching.length === 1
            ? matching[0]
            : null;
    }

    async function waitForDuplicate(
        description,
        previousIDs,
        timeout = 18000
    ) {
        return waitFor(
            () => findNewDuplicate(
                description,
                previousIDs
            ),
            timeout
        );
    }

    // =========================================================
    // DUPLICAR LANÇAMENTO
    // =========================================================

    async function duplicateTransaction(row) {
        if (busy || saving) return;

        busy = true;

        let stage = 'Iniciando duplicação';
        let saveRequested = false;

        try {
            stage = 'Lendo lançamento original';

            const { original, source } =
                await readOriginal(row);

            if (
                !Number.isFinite(original.value) ||
                original.value <= 0
            ) {
                throw new Error(
                    'Valor original inválido.'
                );
            }

            const description =
                duplicateDescription(original);

            const previousIDs = new Set(
                rows().map(item => item.id)
            );

            stage = 'Abrindo novo lançamento';

            const form = await openNewLaunch();

            stage = 'Copiando dados da duplicata';

            await fillLaunch(
                form,
                original,
                source,
                {
                    type: 'duplicate',
                    description,
                    amount: original.value
                }
            );

            stage = 'Salvando duplicata pendente';

            clickNativeSave(
                form,
                original.value
            );

            saveRequested = true;

            stage = 'Localizando duplicata salva';

            let duplicateRow;

            try {
                duplicateRow = await waitForDuplicate(
                    description,
                    previousIDs,
                    18000
                );
            } catch (_) {
                alert(
                    'O salvamento da duplicata foi solicitado.\n\n' +
                    'Não consegui localizar a nova linha na ' +
                    'lista atual para abrir sua edição.\n\n' +
                    'Procure pelo título:\n' +
                    description +
                    '\n\nVerifique se o lançamento foi salvo ' +
                    'antes de tentar duplicar novamente.'
                );

                return;
            }

            stage = 'Abrindo edição da duplicata';

            await openEdit(duplicateRow);

            console.info(
                `[OCS ${VERSION}] Edição da duplicata aberta`,
                {
                    originalId: original.id,
                    duplicateId:
                        duplicateRow.id.replace(
                            'result-item-',
                            ''
                        )
                }
            );

        } catch (error) {
            console.error(
                `[OCS ${VERSION}] ${stage}`,
                error
            );

            alert(
                'Não foi possível concluir a duplicação.\n\n' +
                `Etapa: ${stage}\n\n` +
                error.message +
                (
                    saveRequested
                        ? '\n\nO salvamento já foi solicitado. ' +
                          'Verifique a lista antes de repetir.'
                        : '\n\nNenhum salvamento foi solicitado ' +
                          'por esta operação.'
                )
            );

        } finally {
            busy = false;
        }
    }

    // =========================================================
    // JUROS
    // =========================================================

    async function prepareInterest(row, amount) {
        if (busy || saving) return;

        busy = true;

        let stage = 'Iniciando';

        try {
            stage = 'Lendo original';

            const { original, source } =
                await readOriginal(row);

            const description =
                /^juros\b/i.test(original.description)
                    ? original.description
                    : `Juros - ${original.description}`;

            stage = 'Abrindo novo lançamento';

            const form = await openNewLaunch();

            stage = 'Preenchendo juros';

            await fillLaunch(
                form,
                original,
                source,
                {
                    type: 'interest',
                    description,
                    amount
                }
            );

            stage = 'Salvando juros';

            clickNativeSave(form, amount);

        } catch (error) {
            console.error(
                `[OCS ${VERSION}] ${stage}`,
                error
            );

            alert(
                'Não foi possível concluir os juros.\n\n' +
                `Etapa: ${stage}\n\n` +
                error.message
            );

        } finally {
            busy = false;
        }
    }

    function showInterestDialog(row) {
        if (busy || saving) return;

        const original = rowData(row);

        if (!original) return;

        document.getElementById(
            `${PREFIX}-dialog`
        )?.remove();

        const overlay = document.createElement('div');
        overlay.id = `${PREFIX}-dialog`;

        const box = document.createElement('div');
        box.className = 'ocs-box';

        const title = document.createElement('h3');
        title.textContent = 'Adicionar juros';

        const info = document.createElement('div');
        info.className = 'ocs-info';

        info.textContent =
            `Lançamento: ${original.description}\n` +
            `Valor original: ${money(original.value)}\n` +
            `Situação: ${
                original.paid === true
                    ? 'Pago'
                    : original.paid === false
                        ? 'Em aberto'
                        : 'Não identificada'
            }`;

        const label = document.createElement('label');
        label.textContent = 'Valor dos juros (R$)';

        const input = document.createElement('input');

        input.type = 'text';
        input.inputMode = 'numeric';
        input.autocomplete = 'off';
        input.placeholder = 'R$ 0,00';
        input.value = 'R$ 0,00';

        let amount = 0;

        input.addEventListener('input', () => {
            const digits = input.value.replace(/\D/g, '');

            amount = digits
                ? Number(digits) / 100
                : 0;

            input.value = money(amount);

            input.setSelectionRange(
                input.value.length,
                input.value.length
            );
        });

        input.addEventListener('focus', () => {
            input.setSelectionRange(
                input.value.length,
                input.value.length
            );
        });

        const note = document.createElement('p');

        note.textContent =
            'Digite apenas os números. ' +
            'Exemplo: 10000 = R$ 100,00. ' +
            'O lançamento será salvo pelo botão nativo.';

        const actions = document.createElement('div');
        actions.className = `${PREFIX}-actions`;

        const cancel = document.createElement('button');
        cancel.textContent = 'Cancelar';

        const confirm = document.createElement('button');
        confirm.textContent = 'Preparar lançamento';
        confirm.className = `${PREFIX}-primary`;

        cancel.onclick = () => overlay.remove();

        confirm.onclick = async () => {
            if (
                !Number.isFinite(amount) ||
                amount <= 0
            ) {
                alert('Digite um valor válido de juros.');
                input.focus();
                return;
            }

            if (busy || saving) return;

            confirm.disabled = true;
            overlay.remove();

            await prepareInterest(row, amount);
        };

        input.onkeydown = event => {
            if (event.key === 'Enter') {
                confirm.click();
            }
        };

        actions.append(cancel, confirm);

        box.append(
            title,
            info,
            label,
            input,
            note,
            actions
        );

        overlay.appendChild(box);

        overlay.onclick = event => {
            if (event.target === overlay) {
                overlay.remove();
            }
        };

        document.body.appendChild(overlay);
        input.focus();
    }

    // =========================================================
    // ANEXOS
    // =========================================================

    async function openAttachment(row) {
        if (busy) return;

        busy = true;

        try {
            const modal = await openEdit(row);

            const tab = [
                ...modal.querySelectorAll(
                    'a,button,[role="tab"]'
                )
            ].find(element =>
                norm(element.textContent).includes(
                    'arquivos da transacao'
                )
            );

            if (!tab) {
                throw new Error(
                    'Aba ARQUIVOS DA TRANSAÇÃO não encontrada.'
                );
            }

            tab.click();

            const id = row.id.replace(
                'result-item-',
                ''
            );

            const clip = await waitFor(() => {
                const active = findEditModal();

                if (!active) return null;

                return [
                    ...active.querySelectorAll(
                        'a[href*="/attachment_lists/"]'
                    )
                ].find(element =>
                    element.href.includes(id) &&
                    norm(
                        element.querySelector('i')
                            ?.textContent
                    ) === 'attach_file'
                );
            }, 7000);

            clip.click();

            const file = await waitFor(
                () => findEditModal()?.querySelector(
                    'input[type="file"]'
                ),
                7000
            );

            file.click();

        } catch (error) {
            console.error('[OCS Anexos]', error);

            alert(
                'Não foi possível abrir os anexos.\n\n' +
                error.message
            );

        } finally {
            busy = false;
        }
    }

    // =========================================================
    // MENU DOS TRÊS PONTINHOS
    // =========================================================

    function rowDropdown(row) {
        return [
            ...row.querySelectorAll('.dropdown')
        ].find(dropdown =>
            dropdown.querySelector(
                '.dropdown-menu'
            ) &&
            [...dropdown.querySelectorAll(
                'i.material-icons-outlined'
            )].some(icon =>
                icon.textContent.trim() === 'more_vert'
            )
        ) || null;
    }

    function makeMenuAction(
        row,
        label,
        icon,
        className,
        handler
    ) {
        const item = document.createElement('a');

        item.href = '#';
        item.className =
            `dropdown-item ${PREFIX}-menu-action ${className}`;

        const symbol = document.createElement('i');
        symbol.className =
            'material-icons material-icons-outlined';
        symbol.textContent = icon;

        const text = document.createElement('span');
        text.textContent = label;

        item.append(symbol, text);

        item.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();

            const dropdown = rowDropdown(row);

            const toggle = dropdown?.querySelector(
                '[data-toggle="dropdown"]'
            );

            if (
                toggle &&
                dropdown.classList.contains('show')
            ) {
                toggle.click();
            }

            handler(row);
        });

        return item;
    }

    function addMenuActions(row) {
        if (!ocsSettings.enabled) return;
        const dropdown = rowDropdown(row);

        if (!dropdown) return;

        const menu = dropdown.querySelector(
            '.dropdown-menu'
        );

        if (!menu) return;

        // Remove opções antigas criadas por versões
        // anteriores, evitando duplicidade visual.
        menu.querySelectorAll(
            '[class*="ocs071"][class*="-interest-menu"],' +
            '[class*="ocs071"][class*="-duplicate-menu"]'
        ).forEach(element => element.remove());

        const edit = [
            ...menu.querySelectorAll('a,button')
        ].find(element =>
            norm(element.textContent).includes(
                'editar'
            )
        );

        if (!edit) return;

        const anchor = edit.closest(
            '.dropdown-item'
        ) || edit;

        let duplicate = menu.querySelector(
            `.${PREFIX}-duplicate-menu`
        );

        if (!duplicate && ocsSettings.duplicates) {
            duplicate = makeMenuAction(
                row,
                'Duplicar lançamento',
                'content_copy',
                `${PREFIX}-duplicate-menu`,
                duplicateTransaction
            );
        }

        let interest = menu.querySelector(
            `.${PREFIX}-interest-menu`
        );

        if (!interest && ocsSettings.interest) {
            interest = makeMenuAction(
                row,
                'Adicionar juros',
                'add_circle_outline',
                `${PREFIX}-interest-menu`,
                showInterestDialog
            );
        }

        // Ordem:
        // Editar
        // Duplicar lançamento
        // Adicionar juros
        // Deletar
        // Auditoria
        if (ocsSettings.duplicates && duplicate) {
            if(anchor.nextElementSibling!==duplicate)anchor.after(duplicate);
        } else duplicate?.remove();
        if (ocsSettings.interest && interest) {
            const previous=ocsSettings.duplicates&&duplicate?duplicate:anchor;
            if(previous.nextElementSibling!==interest)previous.after(interest);
        } else interest?.remove();
    }

    // =========================================================
    // BOTÕES DE ANEXO
    // =========================================================

    // Importação fiscal local, sem marcar pagamento.
    function parseQuickNFLegacy(text) {
      const t=text.replace(/\s+/g,' ').trim();
      const pick=(r)=>t.match(r)?.[1]?.trim()||'';
      const date='(\\d{2}/\\d{2}/\\d{4}|\\d{2}/\\d{2}/\\d{2})';
      const money='([\\d.]+,\\d{2})';
      let name='',number='',emission='',due='',value='',description='',method='',cnpj='';
      if(/SEM PARAR INSTITUI/i.test(t)) {
        name='SEM PARAR INSTITUIÇÃO DE PAGAMENTO LTDA'; number=pick(/N[º°o]\s*da Nota Fiscal\s*:\s*(\d+)/i); emission=pick(new RegExp('Data de Emissão\\s*:\\s*'+date,'i')); due=pick(new RegExp('Data de Vencimento\\s*:\\s*'+date,'i')); value=pick(new RegExp('Valor Líquido a Pagar\\s*(?:R\\$\\s*)?'+money,'i')); description='Pedágios e serviços Sem Parar'; method=/Pix Automático/i.test(t)?'PIX':'';
      } else if(/DANFSe/i.test(t)) {
        number=pick(/NÚMERO DA NFS-e\s+COMPETÊNCIA DA NFS-e\s+DATA E HORA DA EMISSÃO DA NFS-e\s+(\d+)/i);
        emission=pick(new RegExp('NÚMERO DA NFS-e\\s+COMPETÊNCIA DA NFS-e\\s+DATA E HORA DA EMISSÃO DA NFS-e\\s+\\d+\\s+\\d{2}/\\d{2}/\\d{4}\\s+'+date,'i'));
        name=pick(/Nome \/ Nome Empresarial\s+Município \/ Sigla UF\s+Código IBGE \/ CEP\s+(.+?)\s+[\p{L} ]+\s*\/\s*[A-Z]{2}\s+\d{7}/iu); cnpj=pick(/PRESTADOR \/ FORNECEDOR.*?(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})/i); description=pick(/Descrição do Serviço\s+(.+?)\s+TRIBUTAÇÃO MUNICIPAL/i); value=pick(new RegExp('VALOR DA OPERAÇÃO / SERVIÇO\\s+Desconto Incondicionado\\s+Desconto Condicionado\\s+R\\$\\s*'+money,'i')); const net=pick(/VALOR LÍQUIDO DA NFS-e\s+Total do IBS\/CBS\s+VALOR LÍQUIDO DA NFS-e \+ IBS\/CBS\s+(?:-|R\$\s*[\d.,]+)\s+R\$\s*([\d.]+,\d{2})/i); if(net&&parseMoney(net)>0)value=net;
      } else if(/PRESTADOR DE SERVIÇOS/i.test(t)) {
        number=pick(/Número da Nota\s*(\d+)/i); emission=pick(new RegExp('Data e Hora de Emissão\\s*'+date,'i')); const header=t.split(/PRESTADOR DE SERVIÇOS/i)[0]; const grouped=header.match(/Número da Nota\s+Data e Hora de Emissão\s+Código de Verificação\s+(?:\S+\s+)?(\d{1,12})\s+(\d{2}\/\d{2}\/\d{4})/i); if(grouped){number=grouped[1];emission=grouped[2];} const provider=t.split(/PRESTADOR DE SERVIÇOS/i)[1]?.split(/TOMADOR DE SERVIÇOS/i)[0]||''; cnpj=provider.match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/)?.[0]||''; name=provider.match(/Nome\s*\/\s*Razão Social:\s*([\p{L}\d][\p{L}\d .&'’()/-]*?)(?=\s+(?:Endereço|Município|CPF\/CNPJ|Inscrição Municipal|UF)\s*:|$)/iu)?.[1]?.trim()||''; if(!name||/^(?:Endereço|CPF|Inscrição)/i.test(name)){const tail=cnpj?provider.split(cnpj).at(-1):'';name=tail.match(/(?:\d[\d.]*-\d\s+)?([\p{L}][\p{L}\d .&'’()/-]*?\b(?:LTDA|EIRELI|S\/A|ME|EPP))\b/iu)?.[1]?.trim()||'';} description=pick(/DISCRIMINAÇÃO DE SERVIÇOS\s+(.+?)(?:Dados bancários|VALOR TOTAL DO SERVIÇO)/i); value=pick(new RegExp('VALOR TOTAL DO SERVIÇO\\s*=\\s*R\\$\\s*'+money,'i'));
      } else if(/RECEBEMOS DE/i.test(t)&&/DANFE/i.test(t)) {
        name=pick(/RECEBEMOS DE\s+(.+?)\s+OS PRODUTOS/i); number=pick(/N[º°o]\s*:?\s*([\d.]+)/i); emission=pick(new RegExp('EMITIDA EM:\\s*'+date,'i'))||pick(new RegExp('DATA (?:DE )?EMISSÃO\\s+[^]*?'+date,'i')); const block=t.split(/VALOR TOTAL DA NOTA/i)[1]?.split(/TOTAL DO ICMS/i)[0]||''; value=[...block.matchAll(/[\d.]+,\d{2}/g)].at(-1)?.[0]||''; description=pick(/DADOS DOS PRODUTOS\s*\/\s*SERVIÇOS\s+.*?VALOR DOS TRIBUTOS\s+(.*?)(?:\s+CST|\s+CSOSN)/i).replace(/^\d+\s*-?\s*/,''); due=pick(/\d+\/\d+\s*-\s*[\d.,]+\s*-\s*(\d{2}\/\d{2}\/\d{4})/);
      } else if(/Benefici[aá]rio/i.test(t)&&/Nosso Número/i.test(t)) {
        name=pick(/Benefici[aá]rio\s+Agência\/Código do Beneficiário\s+Nosso Número\s+(.+?)\s+\d+\//i); number=pick(/NF SERV:\s*(\d+)/i); due=pick(new RegExp('Valor do Documento\\s+[^]*?'+date,'i')); value=pick(/Valor do Documento\s+[^]*?\d{2}\/\d{2}\/\d{4}\s+([\d.]+,\d{2})/i); description='Boleto referente à NF '+number; method='Boleto';
      }
      const fix=d=>d.replace(/\/(\d{2})$/,'/20$1');
      return {name,cnpj,number:number.replace(/\D/g,'').replace(/^0+(?=\d)/,''),emission:fix(emission),due:fix(due),value,description:description.slice(0,180),method};
    }
    // Biblioteca declarativa: somente dados JSON, nunca código remoto.
    const fiscalURL='https://raw.githubusercontent.com/OCSREMOCAO/ocs-cacambas-online/main/biblioteca-fiscal/manifest.json';
    const fiscalKey='ocs.fiscal.library.schema1';
    const fiscalFields=['name','cnpj','number','emission','due','value','description','method'];
    function validateFiscal(x){
      if(x?.schema!==1||!/^\d+\.\d+\.\d+$/.test(x.version)||!Array.isArray(x.models)||x.models.length>200)throw Error('Biblioteca incompatível');
      const rx=p=>{if(typeof p!=='string'||p.length>1000)throw Error('Regra inválida');return new RegExp(p,'iu');};
      for(const m of x.models){if(typeof m.id!=='string'||!Array.isArray(m.match)||!m.match.length||!m.fields||typeof m.fields!=='object')throw Error('Modelo inválido');m.match.forEach(rx);for(const [k,v] of Object.entries(m.fields)){if(!fiscalFields.includes(k)||!Array.isArray(v)||v.length>20)throw Error('Campo inválido');v.forEach(rx);}}
      return x;
    }
    async function loadFiscal(){
      try{
        const data=await new Promise((resolve,reject)=>GM_xmlhttpRequest({method:'GET',url:fiscalURL+'?t='+Date.now(),anonymous:true,timeout:8000,onload:r=>{try{if(r.status!==200||r.responseText.length>500000)throw Error('HTTP '+r.status);resolve(validateFiscal(JSON.parse(r.responseText)));}catch(e){reject(e);}},onerror:()=>reject(Error('Falha de conexão')),ontimeout:()=>reject(Error('Tempo limite excedido'))}));
        let warning='';try{GM_setValue(fiscalKey,data);}catch(e){warning='Não foi possível salvar cache';}
        return {data,source:'GitHub',warning};
      }catch(e){const warning=e?.message||'Falha ao carregar biblioteca';try{return {data:validateFiscal(GM_getValue(fiscalKey,null)),source:'Cache local',warning};}catch(_){return {data:null,source:'Regras internas',warning};}}
    }
    async function parseQuickNF(text){
      const base=parseQuickNFLegacy(text), result=await loadFiscal(), library=result.data;
      const t=text.replace(/\s+/g,' ').trim();
      const model=library?.models.find(m=>m.match.every(p=>new RegExp(p,'iu').test(t)));
      const matched=[];
      if(model)for(const [field,rules] of Object.entries(model.fields)){
        for(const rule of rules){const value=t.match(new RegExp(rule,'iu'))?.[1]?.trim();if(value){base[field]=value;matched.push(field);break;}}
      }
      // NFS-e paulistana: cabeçalho e prestador em ordem de leitura agrupada.
      if(/PREFEITURA DO MUNIC[IÍ]PIO DE S[AÃ]O PAULO/i.test(t)&&/PRESTADOR DE SERVIÇOS/i.test(t)){
        const header=t.split(/PRESTADOR DE SERVIÇOS/i)[0];
        const provider=t.split(/PRESTADOR DE SERVIÇOS/i)[1].split(/TOMADOR DE SERVIÇOS/i)[0];
        const grouped=header.match(/RPS\s*N[º°o]?\s*\d+\s+Série\s+\S+\s*,?\s*emitido em\s+\d{2}\/\d{2}\/\d{4}\s+(\d{1,12})\s+(\d{2}\/\d{2}\/\d{4})\s+\d{2}:\d{2}/iu);
        const directNumber=header.match(/Número da Nota\s+(\d{1,12})\b/iu);
        const directDate=header.match(/Data e Hora de Emissão\s+(\d{2}\/\d{2}\/\d{4})/iu);
        const tax=provider.match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/);
        const groupedName=provider.match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\s+\d[\d.]*-\d\s+([\p{L}\d][\p{L}\d .,&'’()/-]+?)\s+(?=AV\b|AVENIDA\b|RUA\b|R\b|ESTRADA\b|ALAMEDA\b|TRAVESSA\b)/iu);
        const directName=provider.match(/Nome\s*\/\s*Razão Social:\s*([\p{L}\d][\p{L}\d .,&'’()/-]+?)\s+Endereço\s*:/iu);
        const name=directName?.[1]||groupedName?.[1];
        if(name)base.name=name.trim();
        if(tax)base.cnpj=tax[0];
        if(grouped||directNumber)base.number=grouped?.[1]||directNumber[1];
        if(grouped||directDate)base.emission=grouped?.[2]||directDate[1];
        if(!base.due||/vencimento do ISS/i.test(t)&&t.match(/vencimento do ISS[^:]*:\s*(\d{2}\/\d{2}\/\d{4})/i)?.[1]===base.due)base.due='';
      }
      base.number=base.number.replace(/\D/g,'').replace(/^0+(?=\d)/,'');
      for(const k of ['emission','due'])base[k]=base[k].replace(/\/(\d{2})$/,'/20$1');
      base.description=base.description.slice(0,180);
      base.fiscalInfo={version:library?.version||'—',source:result.source,warning:result.warning,model:model?.id||'Nenhum modelo da biblioteca',matched};
      return base;
    }
    async function supplierDescription(select){
      const selected=readSelect(select), id=selected?.id;
      const base='/partner_area/financial/suppliers';
      const uuid=/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
      async function getDoc(path){
        const r=await fetch(path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(12000)});
        if(!r.ok||new URL(r.url).origin!==location.origin||!new URL(r.url).pathname.startsWith(base))throw Error('Cadastro indisponível');
        return new DOMParser().parseFromString(await r.text(),'text/html');
      }
      function extract(doc){
        const areas=[...doc.querySelectorAll('textarea')];
        const labels=[...doc.querySelectorAll('label')].filter(l=>norm(l.textContent).replace(/\s*\*\s*$/,'')==='informacoes adicionais');
        for(const l of labels){const linked=l.control||doc.getElementById(l.htmlFor);if(linked?.matches('textarea'))return linked;let p=l.parentElement;for(let i=0;p&&i<3;i++,p=p.parentElement){const near=p.querySelectorAll('textarea');if(near.length===1)return near[0];}}
        const hits=areas.filter(t=>/additional|information|observation|notes|informacoes/i.test(t.name+' '+t.id));
        return hits.length===1?hits[0]:null;
      }
      function verified(doc){
        const title=[...doc.querySelectorAll('h1,h2,h3,h4,h5')].some(e=>namesMatch(e.textContent.replace(/^.*?editando\s*>?\s*/i,''),selected.text));
        const names=[...doc.querySelectorAll('input')].filter(e=>/name|razao/i.test(e.name+' '+e.id));
        return title||names.some(e=>namesMatch(e.value,selected.text));
      }
      if(!id||!meaningful(selected.text))return '';
      const paths=new Set();const direct=id.match(uuid)?.[0];if(direct)paths.add(base+'/'+direct+'/edit');else if(/^[a-z0-9-]+$/i.test(id))paths.add(base+'/'+id+'/edit');
      async function tryPaths(){for(const path of paths){try{const doc=await getDoc(path);if(!verified(doc))continue;const area=extract(doc);if(area)return {value:area.value.trim()};}catch(_){}}return null;}
      let result=await tryPaths();if(result)return result.value;
      paths.clear();
      for(const query of [selected.text,'']){try{const doc=await getDoc(base+(query?'?q='+encodeURIComponent(query):''));for(const link of doc.querySelectorAll('a[href]')){const url=new URL(link.getAttribute('href'),location.origin);if(url.origin!==location.origin||!url.pathname.startsWith(base+'/')||!url.pathname.endsWith('/edit'))continue;const row=link.closest('tr,.form-row,[role=row]');if(row&&norm(row.textContent).includes(norm(selected.text)))paths.add(url.pathname);}result=await tryPaths();if(result)return result.value;}catch(_){}}
      console.warn('OCS: descrição do cadastro não localizada.');return '';
    }
    async function selectFiscalSupplier(form,d){
      const field=formFields(form).person;if(!field)return false;
      const tax=String(d.cnpj||'').replace(/\D/g,'');
      return (tax.length===14&&await chooseOption(field,{text:d.name,query:tax,exactTaxQuery:true},1))|| (meaningful(d.name)&&await chooseOption(field,{text:d.name,query:d.name},1));
    }
    async function quickNF(file){
      if(busy||saving)return; busy=true; let saved=false; let stage='Preparando importação';
      try{
        if(findEditModal()||newLaunchForm())throw Error('Feche o lançamento aberto.');
        const lib=globalThis.pdfjsLib;if(!lib)throw Error('PDF.js indisponível.');lib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        const pdf=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;let text='';try{for(let i=1;i<=pdf.numPages;i++){text+=(await (await pdf.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+' ';}}finally{await pdf.destroy();}
        const d=await parseQuickNF(text);
        const form=await openNewLaunch();
        await waitFor(()=>{const f=formFields(form);return ['category','cost','method'].every(k=>f[k]?.options?.length>1);},10000);
        d.description='';
        if(await selectFiscalSupplier(form,d)){d.description=await supplierDescription(formFields(form).person);d.descriptionSupplier=readSelect(formFields(form).person)?.id;}
        if(!await reviewQuickNF(d,file,form,text))return;
        const amount=parseMoney(d.value), due=parseDate(d.due), emission=parseDate(d.emission);
        let description=d.description;
        const ids=new Set(rows().map(r=>r.id));let f=formFields(form);
        setValue(f.description,description);setValue(f.amount,amount.toFixed(2).replace('.',','));setValue(f.due,formatDate(due));
        if(!f.person)throw Error('Campo nativo de fornecedor não localizado.');
        const taxId=String(d.cnpj||'').replace(/\D/g,'');
        const foundByTaxId=(d.descriptionSupplier&&readSelect(f.person)?.id===d.descriptionSupplier&&namesMatch(readSelect(f.person)?.text,d.name)) || (taxId.length===14 && await chooseOption(f.person,{text:d.name,query:taxId,exactTaxQuery:true},1));
        if(!foundByTaxId && !await chooseOption(f.person,{text:d.name,query:d.name},1)){
          const confirmed=await new Promise(resolve=>{
            const bar=document.createElement('div');bar.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:99999;background:white;border:1px solid #216c48;border-radius:8px;padding:16px;box-shadow:0 4px 20px #0003;max-width:90vw';
            const msg=document.createElement('div');msg.textContent='Selecione o fornecedor no campo Pago a. NF: '+d.name+' | CNPJ: '+d.cnpj;bar.append(msg);
            const ok=document.createElement('button');ok.type='button';ok.textContent='Confirmar fornecedor';ok.style.cssText='background:#216c48;color:white;padding:8px;margin:8px';
            const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancelar importação';
            const finish=v=>{bar.remove();resolve(v);};
            ok.onclick=()=>{const field=formFields(form).person;const selected=readSelect(field);if(!field?.value||!selected?.id||!meaningful(selected.text)){msg.textContent='Selecione um fornecedor válido no campo Pago a.';return;}if(confirm('Confirmar fornecedor: '+selected.text+'?'))finish(true);};cancel.onclick=()=>finish(false);bar.append(ok,cancel);document.body.append(bar);
            try{if($?.fn?.select2){$(f.person).select2('open');void (async()=>{try{const search=await waitFor(()=>[...document.querySelectorAll('.select2-container--open .select2-search__field')].find(visible),2000);if(search&&!search.value&&bar.isConnected){setValue(search,taxId||d.name);$(search).trigger('input');}}catch(_){}})();}else f.person.focus();}catch(_){}
          });if(!confirmed)return;
        }
        if(!form.isConnected)throw Error('Formulário fechado.');f=formFields(form);
        const selectedSupplier=readSelect(f.person);
        if(selectedSupplier?.id!==d.descriptionSupplier){description=await supplierDescription(f.person);if(!await reviewSupplierDescription(description,selectedSupplier?.text,v=>description=v))return;}
        setValue(f.description,description);
        for(const [key,field] of [['category',f.category],['cost',f.cost],['method',f.method]]){if(d[key]&&(!field||!await chooseOption(field,{id:d[key],text:d.nativeLabels[key]},2)))throw Error('Não foi possível selecionar: '+d[key]);}if(f.competence)setValue(f.competence,formatDate(emission));if(!setPaidState(form,false))throw Error('Situação pendente não confirmada.');
        stage='Criando lançamento';clickNativeSave(form,amount,true);saved=true;stage='Localizando lançamento criado';const row=await waitFor(()=>{const matches=rows().filter(r=>{const x=rowData(r);return !ids.has(r.id)&&x&&norm(x.description)===norm(description)&&Math.abs(x.value-amount)<0.009&&namesMatch(x.person,selectedSupplier.text);});return matches.length===1?matches[0]:null;},18000);stage='Abrindo edição';const transactionId=row.id;const originalEdit=editLink(row);if(!originalEdit)throw Error('Link de edição não encontrado.');const savedEditLink=originalEdit.cloneNode(true);savedEditLink.href=originalEdit.href;let modal=await openEdit(row);
        const editFields=m=>({comp:findField(m,/competence|competencia|accounting_date/i)||fieldByLabel(m,'Data Competência'),num:findField(m,/document_number|number_document|documento|document_id/i)||fieldByLabel(m,'Número do documento')});
        const fillDetails=async m=>{
          const {comp,num}=editFields(m);
          if(!comp||!num)throw Error('Campos de competência ou número não localizados na edição.');
          const expected=comp.type==='date'?isoDate(emission):formatDate(emission);
          if(!setValue(comp,expected)||!setValue(num,d.number)||comp.value!==expected||num.value!==d.number)throw Error('Confira competência e número manualmente.');
          for(const [key,regex,label] of [['category',/category_id/i,'Categoria'],['cost',/cost_center_id/i,'Centro de custos'],['method',/payment_method|payment_type/i,'Forma de pagamento']]){
            if(d[key]){
              const byLabel=fieldByLabel(m,label);
              const field=byLabel?.tagName==='SELECT'?byLabel:targetSelect(m,key==='method'?/payment_method/i:regex,[label]);
              const text=d.nativeLabels[key];
              if(!field||!text)throw Error('Confira '+label+' na edição.');
              const matches=[...field.options].filter(o=>!o.disabled&&o.value&&norm(o.textContent)===norm(text));
              if(matches.length!==1)throw Error('Opção não localizada com segurança: '+label+' — '+text);
              const option=matches[0];
              if(field.value!==option.value){field.value=option.value;notifySelect(field);await sleep(350);}
              if(field.value!==option.value||norm(field.selectedOptions[0]?.textContent||'')!==norm(text))throw Error('Confira '+label+' na edição.');
            }
          }
        };
        stage='Preenchendo detalhes';await fillDetails(modal);
        const save=[...modal.querySelectorAll('button,input[type=submit],a')].find(e=>visible(e)&&!e.disabled&&norm(e.textContent||e.value)==='salvar');
        if(!save)throw Error('Botão Salvar da edição não localizado.');
        stage='Salvando detalhes da edição';save.click();await waitFor(()=>!findEditModal(),30000);
        stage='Reabrindo lançamento para anexar PDF';
        await sleep(900);
        const current=rows().find(r=>r.id===transactionId);
        if(current&&editLink(current))modal=await openEdit(current);
        else {
          // A atualização da competência pode remover a linha do filtro atual.
          // Reutilizar exclusivamente o endereço de edição do registro criado.
          const url=new URL(savedEditLink.href,location.origin);
          if(url.origin!==location.origin||!url.pathname.includes('/transactions/')||!url.pathname.endsWith('/edit'))throw Error('Endereço de edição inválido.');
          $=resolveFinancialJQuery();
          if(!$?.ajax)throw Error('Não foi possível reabrir o registro pelo endereço original.');
          await $.ajax({url:url.href,type:'GET',dataType:'script',timeout:20000,headers:{'X-Requested-With':'XMLHttpRequest'}});
          modal=await waitFor(findEditModal,20000);
        }
        const persisted=editFields(modal);if(!persisted.comp||!persisted.num||persisted.comp.value!==(persisted.comp.type==='date'?isoDate(emission):formatDate(emission))||persisted.num.value!==d.number)throw Error('Competência ou número não persistiu; confira o registro criado.');
        stage='Anexando PDF';const step=async(label,fn,timeout=15000)=>{try{return await waitFor(fn,timeout);}catch(e){throw Error(label+': '+e.message);}};
        const active=()=>findEditModal();
        const tab=await step('Localizando aba de arquivos',()=>[...(active()?.querySelectorAll('a,button,[role="tab"]')||[])].find(e=>visible(e)&&norm(e.textContent).includes('arquivos da transacao')));
        tab.click();
        const hasFile=()=>{const m=active();return !!m&&[...m.querySelectorAll('a,td,[title]')].some(e=>visible(e)&&[e.textContent.trim(),e.title].includes(file.name));};
        const rowId=transactionId.replace('result-item-','');
        const uploadInput=()=>[...(active()?.querySelectorAll('input[type="file"]')||[])].find(e=>{const parent=e.closest('form');return parent&&visible(parent);});
        await sleep(700);
        if(!hasFile()){
          if(!uploadInput()){
            const clip=await step('Abrindo formulário de anexo',()=>hasFile()||[...(active()?.querySelectorAll('a[href*="/attachment_lists/"]')||[])].find(e=>visible(e)&&e.href.includes(rowId)&&norm(e.querySelector('i')?.textContent)==='attach_file'));
            if(clip!==true)clip.click();
          }
          if(!hasFile()){
            const input=await step('Localizando campo de arquivo',()=>uploadInput());
            const uploadForm=input.closest('form');
            const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;
            input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
            if(input.files?.[0]?.name!==file.name)throw Error('PDF não selecionado no formulário de anexo.');
            const send=await step('Localizando botão Enviar',()=>[...uploadForm.querySelectorAll('button,input[type=submit],a')].find(e=>visible(e)&&!e.disabled&&norm(e.textContent.trim()||e.value)==='enviar'));
            send.click();
            await step('Confirmando PDF na lista de arquivos',hasFile,30000);
          }
        }
        modal=active();const details=await step('Retornando aos detalhes',()=>[...(active()?.querySelectorAll('a,button,[role=tab]')||[])].find(e=>visible(e)&&norm(e.textContent)==='detalhes'));details.click();await sleep(500);

      }catch(e){alert('Importação NF — '+stage+': '+e.message+(saved?'\nRegistro já criado. Confira antes de repetir.':'\nNenhum salvamento solicitado.'));}finally{busy=false;}
    }
    if(typeof GM_registerMenuCommand==='function') GM_registerMenuCommand('OCS | Mostrar/ocultar diagnóstico fiscal',()=>{const panel=document.querySelector('[data-ocs-fiscal-diagnostic]');if(panel)panel.hidden=!panel.hidden;else alert('Abra primeiro a janela de lançamento por NF.');});
    function reviewSupplierDescription(value,name,apply){return new Promise(resolve=>{
      const overlay=document.createElement('div');overlay.id=`${PREFIX}-dialog`;
      const box=document.createElement('div');box.className='ocs-box';const label=document.createElement('p');label.textContent='Confira a descrição do fornecedor: '+(name||'');
      const input=document.createElement('textarea');input.value=value;input.style.width='100%';
      const ok=document.createElement('button');ok.textContent='Confirmar';ok.onclick=()=>{apply(input.value.trim());overlay.remove();resolve(true);};
      const cancel=document.createElement('button');cancel.textContent='Cancelar';cancel.onclick=()=>{overlay.remove();resolve(false);};box.append(label,input,cancel,ok);overlay.append(box);document.body.append(overlay);
    });}
    function reviewQuickNF(d,file,form,text){return new Promise(resolve=>{
      const overlay=document.createElement('div');overlay.id=`${PREFIX}-dialog`;
      const box=document.createElement('div');box.className='ocs-box';box.style.cssText='width: min(680px, 94vw);max-height:90vh;overflow:auto;box-sizing:border-box';
      const title=document.createElement('h3');title.textContent='OCS | Lançamento por NF';
      const info=document.createElement('div');info.className='ocs-info';info.textContent=file.name+' | Situação: Pendente. Confira os dados antes de criar a despesa.';
      const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px';
      const fields={};const required=['name','number','emission','due','value','category','cost','method'];
      for(const [key,label] of Object.entries({name:'Fornecedor (nome cadastrado)',cnpj:'CNPJ (referência)',number:'Número da NF',value:'Valor a pagar (R$)',emission:'Competência / emissão',due:'Vencimento',description:'Descrição',category:'Categoria',cost:'Centro de custos',method:'Forma de pagamento'})){
        const wrap=document.createElement('div');if(['name','description'].includes(key))wrap.style.gridColumn='1 / -1';
        const l=document.createElement('label');l.textContent=label;
        const native=['category','cost','method'].includes(key)?formFields(form)[key]:null;
        const input=document.createElement(native?'select':key==='description'?'textarea':'input');
        if(native){input.append(new Option('Selecione',''));for(const o of native.options){if(!o.value||o.disabled||o.parentElement?.disabled)continue;input.append(new Option(o.textContent.trim(),o.value));}const matches=[...input.options].filter(o=>o.value&&norm(o.textContent)===norm(d[key]));if(matches.length===1)input.value=matches[0].value;}
        else if(key==='due'||key==='emission'){input.type='date';input.value=isoDate(parseDate(d[key]));}
        else input.value=d[key]||'';
        input.placeholder=key==='description'?'':'Não identificado / preencher';input.style.cssText='width:100%;box-sizing:border-box;padding:7px;border:1px solid #ccc;border-radius:4px';if(required.includes(key)&&!input.value)input.style.borderColor='#c58a27';fields[key]=input;wrap.append(l,input);grid.append(wrap);
      }
      const fiscal=document.createElement('div');fiscal.style.cssText='padding:9px;margin:8px 0;border:1px solid #ccc;border-radius:5px;font-size:12px;white-space:pre-line';
      fiscal.hidden=true;fiscal.setAttribute('data-ocs-fiscal-diagnostic','');
      const fiscalStatus=document.createElement('div');const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Atualizar biblioteca e reler PDF';refresh.style.marginTop='6px';
      function showFiscal(){const x=d.fiscalInfo||{};fiscalStatus.textContent='Biblioteca fiscal: '+(x.version||'—')+' | Origem: '+(x.source||'—')+'\nModelo: '+(x.model||'—')+'\nFornecedor: '+(x.matched?.includes('name')?'Regra da biblioteca':'Regra interna ou não identificado')+(x.warning?'\nAviso: '+x.warning:'');}
      showFiscal();refresh.onclick=async()=>{if(!confirm('Reler PDF e substituir os campos extraídos? Categoria e centro de custos serão preservados.'))return;refresh.disabled=true;ok.disabled=true;try{const next=await parseQuickNF(text);Object.assign(d,next);d.description='';if(await selectFiscalSupplier(form,d)){d.description=await supplierDescription(formFields(form).person);d.descriptionSupplier=readSelect(formFields(form).person)?.id;}else d.descriptionSupplier=undefined;for(const k of fiscalFields){const input=fields[k];if(!input)continue;if(input.tagName==='SELECT'){const matches=[...input.options].filter(o=>o.value&&norm(o.textContent)===norm(d[k]));input.value=matches.length===1?matches[0].value:'';}else input.value=input.type==='date'?isoDate(parseDate(d[k])):d[k]||'';}showFiscal();}catch(e){fiscalStatus.textContent='Erro ao reler: '+e.message;}finally{refresh.disabled=false;ok.disabled=false;}};fiscal.append(fiscalStatus,refresh);
      const error=document.createElement('p');error.style.color='#a33';const actions=document.createElement('div');actions.className=`${PREFIX}-actions`;
      const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancelar';const ok=document.createElement('button');ok.type='button';ok.className=`${PREFIX}-primary`;ok.textContent='Criar lançamento';
      cancel.onclick=()=>{overlay.remove();const c=[...form.querySelectorAll('a,button')].find(e=>visible(e)&&(/cancelar|cancel|close/i.test((e.title||'')+' '+(e.getAttribute('aria-label')||'')+' '+e.textContent)));if(c)c.click();else alert('Importação cancelada. Feche o formulário nativo sem salvar.');resolve(false);};ok.onclick=()=>{d.nativeLabels={};for(const [k,v] of Object.entries(fields)){d[k]=v.type==='date'?v.value.split('-').reverse().join('/'):v.value.trim();if(v.tagName==='SELECT')d.nativeLabels[k]=v.selectedOptions[0]?.textContent||'';}if(required.some(k=>!d[k])||!parseDate(d.emission)||!parseDate(d.due)||!(parseMoney(d.value)>0)){error.textContent='Preencha os campos obrigatórios, incluindo categoria, centro de custos e forma de pagamento.';return;}overlay.remove();resolve(true);};
      actions.append(cancel,ok);box.append(title,info,fiscal,grid,error,actions);overlay.append(box);document.body.append(overlay);
    });}
    function mountQuickNF(){const native=newLaunchButton();if(!native||document.getElementById('ocs-quick-nf'))return;
      const category=new URLSearchParams(location.search).get('transaction_category')||'';
      if(/receipt|income|receivable|transfer/i.test(category))return;
      const active=[...document.querySelectorAll('.active,[aria-selected="true"]')].some(e=>visible(e)&&/^despesas (fixas|variaveis)$/.test(norm(e.textContent)));
      if(!active&&!/expense|payment|cost/i.test(category))return;
      const anchor=native.closest('a,button')||native;const wrap=document.createElement('div');wrap.style.cssText='display:flex;align-items:stretch;gap:6px;width:100%;box-sizing:border-box';anchor.before(wrap);wrap.append(anchor);anchor.style.flex='1 1 0';anchor.style.minWidth='0';anchor.style.width='auto';
      const b=document.createElement('button');b.id='ocs-quick-nf';b.type='button';b.textContent='LANÇAMENTO POR NF';b.style.cssText='flex:0 0 auto;padding:5px 12px;background:#216c48;color:white;border:0;border-radius:5px;font-size:11px;white-space:nowrap';b.onclick=e=>{e.preventDefault();e.stopPropagation();if(busy||saving)return;const i=document.createElement('input');i.type='file';i.accept='application/pdf,.pdf';i.onchange=()=>{if(i.files[0])void quickNF(i.files[0]);};i.click();};wrap.append(b);}


    function processRows() {
        if (!ocsSettings.enabled) return;
        for (const row of rows()) {
            const first = row.querySelector(
                '.form-row > .col-1'
            );

            const edit = editLink(row);

            if (!first || !edit?.parentElement) {
                continue;
            }

            row.querySelectorAll(
                '[class*="ocs071"][class*="-plus"]'
            ).forEach(element => element.remove());

            let clip = first.querySelector(
                `.${PREFIX}-clip`
            );

            if (!ocsSettings.attachments) { clip?.remove(); addMenuActions(row); continue; }
            if (!clip) {
                clip = document.createElement('button');
                clip.type = 'button';
                clip.className = `${PREFIX}-clip`;

                clip.innerHTML =
                    '<i class="material-icons material-icons-outlined">' +
                    'attach_file</i>';

                clip.onclick = event => {
                    event.preventDefault();
                    event.stopPropagation();
                    openAttachment(row);
                };

                edit.parentElement.insertBefore(
                    clip,
                    edit
                );
            }

            const snf = isSNF(
                rowData(row)?.description
            );

            clip.classList.toggle('snf', snf);

            clip.title = snf
                ? 'SNF - Adicionar anexo'
                : 'Adicionar anexo';

            addMenuActions(row);
        }
    }

    // =========================================================
    // INDICADORES
    // =========================================================

    function calculateSummary() {
        const today = dateNumber(new Date());

        const summary = Object.fromEntries(
            [
                'today',
                'overdue',
                'paid',
                'open',
                'snf'
            ].map(key => [
                key,
                { count: 0, value: 0 }
            ])
        );

        for (const row of rows()) {
            const data = rowData(row);

            if (
                !data ||
                !Number.isFinite(data.value)
            ) {
                continue;
            }

            const add = key => {
                summary[key].count++;
                summary[key].value += data.value;
            };

            if (data.snf) {
                add('snf');
            }

            if (data.paid === true) {
                add('paid');
            } else if (data.paid === false) {
                add('open');

                if (data.due) {
                    const due = dateNumber(data.due);

                    if (due === today) {
                        add('today');
                    } else if (due < today) {
                        add('overdue');
                    }
                }
            }
        }

        return summary;
    }

    function createSummary() {
        const section = financialSection();

        if (!section?.parentElement) return null;

        let panel = document.getElementById(
            `${PREFIX}-summary`
        );

        if (!panel) {
            panel = document.createElement('div');
            panel.id = `${PREFIX}-summary`;

            const definitions = [
                ['today', 'Vence hoje', '#d97706'],
                ['overdue', 'Vencidos', '#dc2626'],
                ['paid', 'Pagos', '#16a34a'],
                ['open', 'Em aberto', '#2563eb'],
                ['snf', 'Sem nota fiscal (SNF)', '#9333ea']
            ];

            for (const [key, title, color] of definitions) {
                const button = document.createElement(
                    'button'
                );

                button.type = 'button';
                button.className = `${PREFIX}-card`;

                button.style.setProperty(
                    '--color',
                    color
                );

                button.innerHTML = `
                    <small>${title}</small>
                    <strong data-value="${key}">R$ 0,00</strong>
                    <span data-count="${key}">0 lançamentos</span>
                `;

                button.onclick = () =>
                    applyNativeFilter(key);

                panel.appendChild(button);
            }
        }

        if (panel.nextElementSibling !== section) {
            section.parentElement.insertBefore(
                panel,
                section
            );
        }

        return panel;
    }

    function updateSummary() {
        if (!ocsSettings.enabled || !ocsSettings.summary) { document.getElementById(`${PREFIX}-summary`)?.remove(); return; }
        const panel = createSummary();

        if (!panel) return;

        const summary = calculateSummary();

        for (const [key, item] of Object.entries(summary)) {
            const value = panel.querySelector(
                `[data-value="${key}"]`
            );

            const count = panel.querySelector(
                `[data-count="${key}"]`
            );

            const formatted = money(item.value);

            if (
                value &&
                value.textContent !== formatted
            ) {
                value.textContent = formatted;
            }

            const countText =
                `${item.count} lançamento${
                    item.count === 1 ? '' : 's'
                }`;

            if (
                count &&
                count.textContent !== countText
            ) {
                count.textContent = countText;
            }
        }
    }

    // =========================================================
    // FILTROS NATIVOS
    // =========================================================

    function nativeFilterFields() {
        return {
            start: document.querySelector('#starts_at'),
            end: document.querySelector('#ends_at'),
            status: document.querySelector(
                '#transaction_status'
            )
        };
    }

    function findFilterButton() {
        const fields = nativeFilterFields();

        if (!fields.status) return null;

        let parent = fields.status.parentElement;

        for (let i = 0; i < 8 && parent; i++) {
            const buttons = [
                ...parent.querySelectorAll(
                    'button,input[type="submit"]'
                )
            ];

            const button = buttons.find(element =>
                norm(
                    element.textContent ||
                    element.value
                ) === 'filtrar'
            );

            if (button) return button;

            parent = parent.parentElement;
        }

        return null;
    }

    function findFilterToggle() {
        const root = financialSection() || document;

        return [
            ...root.querySelectorAll('button,a')
        ].find(element => {
            if (!visible(element)) return false;

            const icon = element.querySelector(
                'i.material-icons,' +
                'i.material-icons-outlined'
            );

            return /^(filter_list|filter_alt)$/.test(
                norm(icon?.textContent)
            );
        }) || null;
    }

    async function openNativeFilter() {
        const ready = () => {
            const fields = nativeFilterFields();

            return (
                fields.start &&
                fields.end &&
                fields.status &&
                findFilterButton()
            );
        };

        if (ready()) return nativeFilterFields();

        const toggle = findFilterToggle();

        if (!toggle) {
            throw new Error(
                'Botão nativo de filtros não encontrado.'
            );
        }

        toggle.click();

        await waitFor(ready, 5000);

        return nativeFilterFields();
    }

    function setNativeDate(input, date) {
        if (!input) {
            throw new Error(
                'Campo nativo de data não encontrado.'
            );
        }

        const value = date ? isoDate(date) : '';

        if (value) {
            if (input.min && value < input.min) {
                throw new Error(
                    'A data está fora do período permitido. ' +
                    'Selecione o mês correspondente.'
                );
            }

            if (input.max && value > input.max) {
                throw new Error(
                    'A data está fora do período permitido. ' +
                    'Selecione o mês correspondente.'
                );
            }
        }

        setValue(input, value);

        if (input.value !== value) {
            throw new Error(
                'O sistema não aceitou a data.'
            );
        }
    }

    function setNativeStatus(select, value) {
        if (!select) {
            throw new Error(
                'Campo de situação não encontrado.'
            );
        }

        if (
            ![...select.options].some(
                option => option.value === value
            )
        ) {
            throw new Error(
                'Situação não disponível.'
            );
        }

        setValue(select, value);

        if (select.value !== value) {
            throw new Error(
                'O sistema não aceitou a situação.'
            );
        }
    }

    function currentPeriod() {
        const params = new URLSearchParams(
            location.search
        );

        const month = Number(params.get('c_month'));
        const year = Number(params.get('c_year'));

        if (
            month >= 1 &&
            month <= 12 &&
            year >= 2000
        ) {
            return {
                start: new Date(year, month - 1, 1),
                end: new Date(year, month, 0)
            };
        }

        const startInput = document.querySelector(
            '#starts_at'
        );

        if (startInput?.min) {
            const parts = startInput.min.split('-');

            if (parts.length === 3) {
                const y = Number(parts[0]);
                const m = Number(parts[1]);

                return {
                    start: new Date(y, m - 1, 1),
                    end: new Date(y, m, 0)
                };
            }
        }

        return null;
    }

    function findSearchInput() {
        const root = financialSection() || document;

        return [
            ...root.querySelectorAll(
                'input[type="search"],' +
                'input[type="text"]'
            )
        ].filter(visible).find(element =>
            /pesquisar transac|pesquisar transa|search|query/i.test(
                `${element.placeholder || ''} ` +
                `${element.name || ''} ` +
                `${element.id || ''}`
            )
        ) || null;
    }

    async function searchSNF() {
        const input = findSearchInput();

        if (!input) {
            throw new Error(
                'Pesquisa nativa não encontrada.'
            );
        }

        setValue(input, 'snf');

        let parent = input.parentElement;
        let button = null;

        for (let i = 0; i < 5 && parent; i++) {
            button = [
                ...parent.querySelectorAll('button,a')
            ].find(element => {
                const icon = element.querySelector(
                    'i.material-icons,' +
                    'i.material-icons-outlined'
                );

                return norm(icon?.textContent) === 'search';
            });

            if (button) break;

            parent = parent.parentElement;
        }

        if (button) {
            button.click();
            return;
        }

        const form = input.closest('form');

        if (form?.requestSubmit) {
            form.requestSubmit();
            return;
        }

        input.dispatchEvent(
            new KeyboardEvent('keydown', {
                key: 'Enter',
                code: 'Enter',
                bubbles: true
            })
        );

        input.dispatchEvent(
            new KeyboardEvent('keyup', {
                key: 'Enter',
                code: 'Enter',
                bubbles: true
            })
        );
    }

    async function applyNativeFilter(key) {
        if (!ocsSettings.enabled || !ocsSettings.filters) return;
        if (filtering) return;

        filtering = true;

        try {
            if (key === 'snf') {
                await searchSNF();
                return;
            }

            const fields = await openNativeFilter();

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            let start = null;
            let end = null;
            let status = '';

            switch (key) {
                case 'today':
                    start = today;
                    end = today;
                    status = 'pending';
                    break;

                case 'overdue': {
                    const yesterday = new Date(today);
                    yesterday.setDate(
                        yesterday.getDate() - 1
                    );

                    const period = currentPeriod();

                    start = period?.start || null;
                    end = yesterday;

                    if (
                        period?.end &&
                        dateNumber(period.end) <
                        dateNumber(end)
                    ) {
                        end = period.end;
                    }

                    if (
                        start &&
                        dateNumber(start) >
                        dateNumber(end)
                    ) {
                        throw new Error(
                            'Não existem datas vencidas ' +
                            'nesse período.'
                        );
                    }

                    status = 'pending';
                    break;
                }

                case 'paid':
                    status = 'paid';
                    break;

                case 'open':
                    status = 'pending';
                    break;

                default:
                    return;
            }

            setNativeDate(fields.start, start);
            setNativeDate(fields.end, end);
            setNativeStatus(fields.status, status);

            const button = findFilterButton();

            if (!button) {
                throw new Error(
                    'Botão FILTRAR não encontrado.'
                );
            }

            button.click();

        } catch (error) {
            console.error(
                `[OCS ${VERSION}] Filtro`,
                error
            );

            alert(
                'Não foi possível aplicar o filtro nativo.\n\n' +
                error.message
            );

        } finally {
            filtering = false;
        }
    }

    // =========================================================
    // ATUALIZAÇÃO
    // =========================================================

    function refresh() {
        if (!onTransactions() || !ocsSettings.enabled) {
            document.querySelectorAll(`#${PREFIX}-summary,.${PREFIX}-clip,.${PREFIX}-duplicate-menu,.${PREFIX}-interest-menu`)
                .forEach(element=>element.remove());
            return;
        }
        $ = resolveFinancialJQuery();
        processRows();
        if (ocsSettings.enabled) mountQuickNF();
        updateSummary();
    }

    function queueRefresh() {
        if (refreshQueued) return;

        refreshQueued = true;

        setTimeout(() => {
            refreshQueued = false;
            refresh();
        }, 350);
    }

    refresh();

    new MutationObserver(
        () => { if(onTransactions())queueRefresh(); }
    ).observe(
        document.documentElement,
        {
            childList: true,
            subtree: true,
            characterData: true
        }
    );

    ocsOnPageUpdate(queueRefresh);
    setInterval(() => { if(onTransactions())queueRefresh(); }, 5000);

    console.info(
        `[OCS] Versão ${VERSION} carregada. Autor: Tarcisio.`
    );


})();



// OCS 0.7.64 — Menu AÇÕES compatível com dropdowns personalizados.
(function ocsCTRViewer(){
  'use strict';
  if(window.__OCS_CTR_0764__)return;
  window.__OCS_CTR_0764__=true;
  const DOC_PATH=/\/partner_area\/operational\/environmental_documentations\/[0-9a-f-]{30,}/i;
  const SETTINGS_KEY='ocs-settings-v0749';
  const readSettings=()=>{try{return JSON.parse(localStorage.getItem(SETTINGS_KEY)||'{}')}catch(_){return {}}};
  const enabled=key=>{const p=readSettings();return p.enabled!==false&&p[key]!==false};
  const absolute=(href,base=location.href)=>new URL(href,base).href;
  const docLinks=row=>[...row.querySelectorAll('a[href]')].filter(a=>DOC_PATH.test(a.getAttribute('href')||''));
  // Contar somente os checkboxes nativos das linhas de atendimento.
  // As seleções auxiliares de dia/cliente nunca representam atendimentos extras.
  const selectedRows=()=>{
    const seen=new Set();
    const result=[];
    for(const table of document.querySelectorAll('table')){
      const headers=[...table.querySelectorAll('thead th')].map(th=>(th.textContent||'').trim().toLowerCase());
      if(!headers.some(h=>h.includes('número do atendimento')||h.includes('numero do atendimento')))continue;
      for(const row of table.tBodies[0]?.rows||[]){
        if(row.classList.contains('ocs-sort-day-divider'))continue;
        const cell=row.cells[0];
        const cb=cell?.querySelector('input[type="checkbox"]:not(.ocs-select-day):not(.ocs-select-client):not(.ocs-day-select):not(.ocs-exchange-select)');
        if(!cb||!cb.checked||cb.disabled||seen.has(row))continue;
        seen.add(row);result.push(row);
      }
    }
    return result;
  };
  const style=document.createElement('style');style.id='ocs-ctr-0760-css';
  style.textContent=`
    .ocs-ctr-view-single{display:inline-flex!important;align-items:center!important;justify-content:center!important;vertical-align:middle!important;margin-left:4px!important;padding:2px!important;color:#ffbc00!important;background:transparent!important;border:0!important;border-radius:3px!important;cursor:pointer!important}
    .ocs-ctr-view-single:hover{background:#fff0c0!important;color:#a36a00!important}
    .ocs-ctr-view-single .material-icons{font-size:16px!important;line-height:1!important}
    .ocs-ctr-view-batch{color:#1680ed!important;cursor:pointer!important}
    #ocs-ctr-progress{position:fixed;right:22px;bottom:32px;width:350px;max-width:calc(100vw - 44px);z-index:2147483601;background:#fff;color:#322522;border:1px solid #d9c9b7;border-radius:10px;padding:15px;box-shadow:0 5px 25px #0004;font:13px Arial,sans-serif}
    .ocs-ctr-progress-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;font-size:15px}
    .ocs-ctr-progress-close{background:none;border:0;font-size:23px;cursor:pointer;color:#655}
    .ocs-ctr-progress-info{font-size:12px;line-height:1.5;margin-bottom:9px}
    .ocs-ctr-progress-track{height:12px;border-radius:8px;background:#ece8e4;overflow:hidden}
    .ocs-ctr-progress-fill{height:100%;width:0%;background:#168b50;transition:width .25s ease}
    .ocs-ctr-progress-foot{font-size:12px;color:#665a51;margin-top:9px;line-height:1.4}
    #ocs-ctr-view-message{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:2147483600;background:#2b1010;color:white;padding:11px 15px;border-radius:7px;box-shadow:0 3px 15px #0005;font:13px Arial,sans-serif;max-width:90vw}
  `;(document.head||document.documentElement).appendChild(style);
  function notice(text){
    let el=document.getElementById('ocs-ctr-view-message');
    if(!el){el=document.createElement('div');el.id='ocs-ctr-view-message';document.body.appendChild(el)}
    el.textContent=text;clearTimeout(notice.timer);notice.timer=setTimeout(()=>el.remove(),9000);
  }
  // Usa a opção nativa "Exibir Documentação Externa", não a opção "Imprimir".
  async function getViewUrl(docHref){
    const source=absolute(docHref);
    const response=await fetch(source,{credentials:'same-origin',redirect:'follow'});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const page=new DOMParser().parseFromString(await response.text(),'text/html');
    const link=[...page.querySelectorAll('a[href]')].find(a=>
      /exibir documenta[çc][ãa]o externa/i.test(
        (a.getAttribute('title')||'')+' '+(a.textContent||''))
    );
    if(!link)throw new Error('Opção Exibir Documentação Externa não encontrada');
    const url=absolute(link.getAttribute('href'),response.url||source);
    if(!/^https?:\/\//i.test(url))throw new Error('Endereço de documentação inválido');
    return url;
  }
  function reserveTab(){
    // Reserva a aba durante o clique do usuário para evitar bloqueio de popup
    const tab=window.open('about:blank','_blank');
    if(tab){try{tab.opener=null;tab.document.title='OCS — Abrindo CTR…'}catch(_){}}
    return tab;
  }
  async function viewOne(href,button){
    if(button)button.disabled=true;
    const tab=reserveTab();
    try{
      const url=await getViewUrl(href);
      if(tab&&!tab.closed)tab.location.replace(url);
      else {notice('O navegador bloqueou a aba. Permita pop-ups para exibir a CTR.');}
    }catch(err){if(tab&&!tab.closed)tab.close();notice('Não foi possível exibir a CTR: '+err.message)}
    finally{if(button)button.disabled=false}
  }
  // Pesquisa limitada: impede recursão infinita quando o pedido não possui comprovante.
  function cleanDuplicates(){
    // Remove botões antigos e repetidos, inclusive se o site reconstruir linhas.
    document.querySelectorAll('.ocs-ctr-single').forEach(el=>el.remove());
    document.querySelectorAll('.ocs-order-pdf').forEach(el=>el.remove());
    document.querySelectorAll('.ocs-ctr-batch').forEach(el=>el.remove());
    const seen=new Set();
    document.querySelectorAll('.ocs-ctr-view-single').forEach(el=>{
      const link=[...el.parentElement.querySelectorAll('a[href]')].find(a=>DOC_PATH.test(a.getAttribute('href')||''));
      if(!link||seen.has(link)){el.remove();return}
      seen.add(link);
    });
  }
  function addSingles(){
    if(!enabled('ctrSingle')){document.querySelectorAll('.ocs-ctr-view-single').forEach(el=>el.remove());return}
    for(const row of document.querySelectorAll('tr')){
      for(const link of docLinks(row)){
        if(link.parentElement?.querySelector('.ocs-ctr-view-single'))continue;
        const button=document.createElement('button');button.type='button';
        button.className='ocs-ctr-view-single';
        button.title='Exibir CTR deste atendimento';
        button.setAttribute('aria-label','Exibir CTR');
        button.innerHTML='<i class="material-icons" aria-hidden="true">open_in_new</i>';
        button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(ocsOnOrderJobs()&&enabled('ctrSingle'))viewOne(link.href,button)});
        link.insertAdjacentElement('afterend',button);
      }
    }
  }
  function actionsMenu(){
    // Prioriza o menu efetivamente exibido, independentemente do framework CSS.
    const visible=el=>!!(el.getClientRects().length);
    const labels=[...document.querySelectorAll('a,button,[role="menuitem"],li,span,div')]
      .filter(el=>el.children.length<4 && /^(limpar sele[çc][ãa]o|atualizar informa[çc][õo]es|trocar respons[áa]vel)$/i.test((el.textContent||'').trim()));
    for(const label of labels){
      const action=label.closest('a,button,[role="menuitem"],li')||label;
      let node=action.parentElement;
      for(let depth=0;node&&depth<5;node=node.parentElement,depth++){
        const t=(node.textContent||'').toLowerCase();
        if(/limpar sele[çc][ãa]o/.test(t)&&(/trocar respons/.test(t)||/atualizar informa/.test(t))){
          if(visible(node))return {menu:node,anchor:action};
        }
      }
    }
    const menus=[...document.querySelectorAll('.dropdown-menu,[role="menu"],.popover-content')];
    const mtr=menus.flatMap(menu=>[...menu.querySelectorAll('a,button')].filter(el=>/gerar mtr/i.test(el.textContent||''))).find(Boolean);
    if(mtr)return {menu:mtr.closest('.dropdown-menu,[role="menu"]')||mtr.parentElement,anchor:mtr.closest('li')||mtr};
    for(const toggle of document.querySelectorAll('button,a,[role="button"]')){
      if(!/^\s*(?:\d+\s*)?a[çc][õo]es\s*$/i.test((toggle.textContent||'').trim()))continue;
      const wrap=toggle.closest('.dropdown,[data-controller*="dropdown"]')||toggle.parentElement;
      const menu=wrap?.querySelector('.dropdown-menu,[role="menu"],ul') ||
        (toggle.getAttribute('aria-controls')&&document.getElementById(toggle.getAttribute('aria-controls')));
      if(menu)return {menu,anchor:null};
    }
    return null;
  }
  function addBatch(){
    const existing=[...document.querySelectorAll('.ocs-ctr-view-batch')];
    if(!enabled('ctrBatch')){existing.forEach(el=>el.remove());return}
    const rows=selectedRows();
    const target=actionsMenu();
    if(!target){existing.forEach(el=>el.remove());return}
    const {menu,anchor}=target;
    // A opção permanece no menu, inclusive antes de selecionar linhas.
    const current=existing.find(el=>menu.contains(el));
    existing.filter(el=>el!==current).forEach(el=>el.remove());
    if(current){
      if(current.dataset.count!==String(rows.length))current.dataset.count=String(rows.length);
      const label='Exibir CTRs selecionadas ('+rows.length+')';
      if(current.querySelector('.ocs-ctr-batch-label')?.textContent!==label)current.querySelector('.ocs-ctr-batch-label').textContent=label;
      current.classList.toggle('disabled',!rows.length);
      if(current.getAttribute('aria-disabled')!==String(!rows.length))current.setAttribute('aria-disabled',String(!rows.length));
      return;
    }
    const item=document.createElement('a');item.href='#';
    item.className='dropdown-item ocs-ctr-view-batch';item.dataset.count=String(rows.length);
    item.innerHTML='<i class="material-icons" style="font-size:15px;vertical-align:middle;margin-right:5px">open_in_new</i><span class="ocs-ctr-batch-label"></span>';
    item.querySelector('.ocs-ctr-batch-label').textContent='Exibir CTRs selecionadas ('+rows.length+')';
    item.classList.toggle('disabled',!rows.length);
    item.setAttribute('aria-disabled',String(!rows.length));
    item.addEventListener('click',async e=>{
      e.preventDefault();e.stopPropagation();
      if(!ocsOnOrderJobs()||!enabled('ctrBatch'))return;
      if(window.__ocsCtrBatchRunning){notice('Já existe uma abertura de CTRs em andamento.');return}
      const selected=selectedRows();
      if(!selected.length){notice('Selecione um ou mais atendimentos.');return}
      const configuredDelay=Math.min(30,Math.max(1,Math.round(Number(readSettings().ctrBatchDelay)||20)));
      if(selected.length>8&&!confirm('Abrir '+selected.length+' CTRs em grupos de até 5 abas, com '+configuredDelay+' segundos entre os grupos?'))return;
      const tasks=selected.map(row=>({href:docLinks(row)[0]?.href}));
      const total=tasks.length, batchSize=5;
      let opened=0, errors=0, blocked=0, withoutDoc=0, processed=0;
      window.__ocsCtrBatchRunning=true;
      const panel=document.createElement('section');
      panel.id='ocs-ctr-progress';
      panel.setAttribute('role','status');
      panel.setAttribute('aria-live','polite');
      panel.innerHTML=`<div class="ocs-ctr-progress-head"><strong>Abertura de CTRs</strong><button type="button" class="ocs-ctr-progress-close" aria-label="Fechar painel">×</button></div><div class="ocs-ctr-progress-info"></div><div class="ocs-ctr-progress-track"><div class="ocs-ctr-progress-fill"></div></div><div class="ocs-ctr-progress-foot"></div>`;
      document.getElementById('ocs-ctr-progress')?.remove();
      document.body.appendChild(panel);
      panel.querySelector('.ocs-ctr-progress-close').addEventListener('click',()=>panel.remove());
      const render=(message='')=>{
        if(!panel.isConnected)return;
        panel.querySelector('.ocs-ctr-progress-info').textContent=`Selecionadas: ${total}  |  Guias abertas: ${opened}  |  Processadas: ${processed}/${total}`;
        panel.querySelector('.ocs-ctr-progress-fill').style.width=(processed/total*100)+'%';
        panel.querySelector('.ocs-ctr-progress-foot').textContent=message||`Falhas: ${errors}  |  Bloqueadas: ${blocked}  |  Sem CTR: ${withoutDoc}`;
      };
      render('Preparando primeiro grupo…');
      try{
        for(let offset=0;offset<total;offset+=batchSize){
          const group=tasks.slice(offset,offset+batchSize);
          const groupNumber=Math.floor(offset/batchSize)+1;
          const groupTotal=Math.ceil(total/batchSize);
          render(`Abrindo grupo ${groupNumber} de ${groupTotal}…`);
          // Cada grupo abre até cinco abas; nunca reserva todas as abas antecipadamente.
          // A abertura após um intervalo pode ser bloqueada pelo navegador.
          const reserved=group.map(task=>({href:task.href,tab:task.href?reserveTab():null}));
          for(const task of reserved){
            if(!task.href){withoutDoc++;processed++;render(`Grupo ${groupNumber}/${groupTotal} — sem CTR`);continue}
            if(!task.tab){blocked++;processed++;render(`Grupo ${groupNumber}/${groupTotal} — popup bloqueado`);continue}
            try{
              const url=await getViewUrl(task.href);
              if(!task.tab.closed){task.tab.location.replace(url);opened++}
              else blocked++;
            }catch(err){errors++;try{if(!task.tab.closed)task.tab.close()}catch(_){}}
            processed++;
            render(`Grupo ${groupNumber} de ${groupTotal} — ${processed}/${total} processadas`);
          }
          if(offset+batchSize<total){
            for(let remaining=configuredDelay;remaining>0;remaining--){
              render(`Próximo grupo em ${remaining} segundo${remaining===1?'':'s'}…`);
              await new Promise(resolve=>setTimeout(resolve,1000));
            }
          }
        }
        render(`Concluído! ${opened} guia(s) aberta(s), ${errors} erro(s), ${blocked} bloqueada(s), ${withoutDoc} sem CTR.`);
        if(blocked)notice(`${blocked} guia(s) bloqueada(s). Permita pop-ups para este site no Chrome.`);
      }finally{window.__ocsCtrBatchRunning=false}
    });
    if(anchor){
      // Não inserir <a> diretamente como irmão de <li> em listas.
      if(anchor.tagName==='LI'){
        const li=document.createElement('li');li.appendChild(item);anchor.insertAdjacentElement('afterend',li);
      }else anchor.insertAdjacentElement('afterend',item);
    }else{
      const isList=/^(UL|OL)$/.test(menu.tagName);
      if(isList){const li=document.createElement('li');li.appendChild(item);menu.appendChild(li)}
      else menu.appendChild(item);
    }
  }
  let scheduled=false;
  function refresh(){
    if(scheduled)return;scheduled=true;
    setTimeout(()=>{
      scheduled=false;
      if(!ocsOnOrderJobs()){
        document.querySelectorAll('.ocs-ctr-view-single,.ocs-ctr-view-batch').forEach(el=>el.remove());
        return;
      }
      try{cleanDuplicates();addSingles();addBatch()}catch(e){console.warn('[OCS CTR]',e)}
    },240);
  }
  document.addEventListener('change',e=>{if(ocsOnOrderJobs()&&e.target.matches('input[type="checkbox"]'))refresh()},true);
  document.addEventListener('click',()=>{if(ocsOnOrderJobs())refresh()},true);
  ocsOnPageUpdate(refresh);
  new MutationObserver(()=>{if(ocsOnOrderJobs())refresh()}).observe(document.documentElement,{childList:true,subtree:true});
  refresh();
})();


// OCS 0.7.73 — Reagendamento rápido pela requisição nativa do atendimento.
(function ocsQuickReschedule(){
  'use strict';
  if(window.__OCS_QUICK_RESCHEDULE_0773__)return;
  window.__OCS_QUICK_RESCHEDULE_0773__=true;

  const css=document.createElement('style');
  css.textContent=`.ocs-quick-date{display:inline-flex;gap:3px;align-items:center;vertical-align:middle;white-space:nowrap;max-width:100%}.ocs-quick-date-value{white-space:nowrap}
  .ocs-quick-date button{appearance:none;-webkit-appearance:none;border:0!important;background:transparent!important;box-shadow:none!important;color:#1674d1!important;border-radius:0;cursor:pointer;font-weight:600;font-size:13px;line-height:18px;min-width:0;padding:0 2px;text-decoration:none}
  .ocs-quick-date button:hover:not(:disabled){color:#0055ad!important;text-decoration:underline;background:transparent!important}.ocs-quick-date button:disabled{color:#a7b4c2!important;opacity:.5;cursor:not-allowed;text-decoration:none}
  .ocs-quick-date .ocs-quick-date-busy{opacity:.65}`;
  (document.head||document.documentElement).appendChild(css);
  const pad=n=>String(n).padStart(2,'0');
  const dateKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const parseDate=text=>{
    const m=String(text||'').match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
    if(!m)return null;
    const d=new Date(Number(m[3]),Number(m[2])-1,Number(m[1]));
    return d.getFullYear()===Number(m[3])&&d.getMonth()===Number(m[2])-1&&d.getDate()===Number(m[1])?d:null;
  };
  function notify(message,error=false){
    let el=document.getElementById('ocs-quick-date-toast');
    if(!el){el=document.createElement('div');el.id='ocs-quick-date-toast';el.style.cssText='position:fixed;bottom:24px;right:24px;z-index:2147483646;padding:11px 15px;color:white;border-radius:7px;box-shadow:0 4px 15px #0005;font:13px Arial,sans-serif;max-width:360px';document.body.appendChild(el)}
    el.style.background=error?'#a52b2b':'#19834a';el.textContent=message;
    clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.remove(),8000);
  }
  function findDateCell(row){
    const headers=[...row.closest('table')?.querySelectorAll('thead th')||[]];
    const index=headers.findIndex(th=>/atender em/i.test(th.textContent||''));
    if(index>=0){const cell=row.querySelectorAll('td')[index];if(cell&&parseDate(cell.textContent))return cell}
    return [...row.querySelectorAll('td')].find(td=>parseDate(td.textContent)&&!td.querySelector('.ocs-quick-date'))||null;
  }
  function jobId(row){
    const strings=[...row.querySelectorAll('a[href],form[action]')].map(el=>el.getAttribute('href')||el.getAttribute('action')||'');
    for(const value of strings){const m=value.match(/\/operational\/order_jobs\/([0-9a-f]{8}-[0-9a-f-]{27,})/i);if(m)return m[1]}
    for(const attr of ['data-order-job-id','data-order_job_id','data-id']){
      const value=row.getAttribute(attr);if(value&&/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(value))return value;
    }
    return null;
  }
  // O formulário nativo usa a rota bulk mesmo quando apenas um atendimento é selecionado.
  const BULK_ACTION='/partner_area/operational/order_jobs/bulk/reschedule';
  function authenticityToken(){
    return document.querySelector('meta[name="csrf-token"]')?.content ||
      document.querySelector('input[name="authenticity_token"]')?.value || '';
  }
  function nativeRedirect(){
    // Reproduz o campo redirect_url do formulário nativo, preservando filtros da listagem.
    const url=new URL(location.href);
    url.searchParams.set('action','index');
    url.searchParams.set('controller','partner_area/order_jobs');
    return url.pathname+url.search;
  }
  async function move(row,cell,button,delta){
    if(!ocsOnOrderJobs()||!ocsNewOptions().enabled)return;
    if(row.dataset.ocsQuickDateBusy==='1')return;
    const current=parseDate(cell.textContent);
    if(!current){notify('Não foi possível identificar a data deste atendimento.',true);return}
    const target=new Date(current.getFullYear(),current.getMonth(),current.getDate()+delta);
    const today=new Date();today.setHours(0,0,0,0);
    if(target<today){notify('Não é permitido reagendar para uma data anterior a hoje.',true);return}
    const id=jobId(row);
    if(!id){notify('Não foi possível identificar o atendimento. Nenhum dado foi enviado.',true);return}
    const token=authenticityToken();
    if(!token){notify('Token de autenticação indisponível. Atualize a página antes de tentar novamente.',true);return}
    row.dataset.ocsQuickDateBusy='1';
    const controls=[...row.querySelectorAll('.ocs-quick-date button')];controls.forEach(b=>b.disabled=true);
    try{
      const data=new URLSearchParams();
      data.append('authenticity_token',token);
      data.append('redirect_url',nativeRedirect());
      data.append('bulk_ids[]',id); // Exatamente um atendimento: nunca reagendar outras linhas.
      data.append('new_perform_at',dateKey(target));
      data.append('modify_date_on_order_item','true');
      data.append('button','');
      const response=await fetch(BULK_ACTION,{
        method:'POST',credentials:'same-origin',redirect:'follow',
        headers:{'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8',
          'X-Requested-With':'XMLHttpRequest','X-CSRF-Token':token,
          'Accept':'text/javascript, application/javascript, application/json, */*; q=0.01'},
        body:data.toString()
      });
      const contentType=response.headers.get('content-type')||'';
      const body=await response.text();
      if(!response.ok)throw new Error(`HTTP ${response.status}`);
      if(/application\/json/i.test(contentType)){
        let json;
        try{json=JSON.parse(body)}catch{throw new Error('Resposta JSON inválida do servidor')}
        if(json.success===false||json.error||json.errors)throw new Error(String(json.message||json.error||'Servidor recusou a alteração'));
      }else if(/text\/html/i.test(contentType)){
        if(/name=["'](?:user\[email\]|password)["']|sign.in|login/i.test(body))throw new Error('Sessão expirada; faça login novamente');
        throw new Error('O servidor retornou HTML inesperado; verifique o atendimento no site');
      }else if(/(?:javascript|ecmascript)/i.test(contentType)){
        // O Rails/UJS normalmente devolve JavaScript. Não executar scripts recebidos via fetch.
        if(/(?:alert-danger|flash\[.?error|unprocessable|validation.errors)/i.test(body))
          throw new Error('O servidor sinalizou uma falha na alteração');
      }
      // Atualiza exclusivamente o texto da data após a resposta aceita, sem navegação.
      // Preserva o link original, ícones, filtros, paginação e posição de rolagem.
      const value=cell.querySelector('.ocs-quick-date-value');
      if(value){
        const walker=document.createTreeWalker(value,NodeFilter.SHOW_TEXT);
        while(walker.nextNode()){
          const node=walker.currentNode;
          if(/\b\d{1,2}\/\d{1,2}\/\d{4}\b/.test(node.nodeValue||'')){
            node.nodeValue=node.nodeValue.replace(/\b\d{1,2}\/\d{1,2}\/\d{4}\b/,
              `${pad(target.getDate())}/${pad(target.getMonth()+1)}/${target.getFullYear()}`);
            break;
          }
        }
      }
      notify(`Reagendado para ${pad(target.getDate())}/${pad(target.getMonth()+1)}/${target.getFullYear()}.`);
    }catch(error){notify('Falha no reagendamento: '+error.message,true)}
    finally{
      delete row.dataset.ocsQuickDateBusy;
      controls.forEach(b=>b.disabled=false);
      const previous=row.querySelector('.ocs-quick-date button');
      if(previous){const currentDate=parseDate(cell.textContent);const today=new Date();today.setHours(0,0,0,0);previous.disabled=!currentDate||currentDate<=today}
    }
  }
  function install(){
    if(!ocsOnOrderJobs()||!ocsNewOptions().enabled){
      for(const wrap of document.querySelectorAll('.ocs-quick-date')){
        const value=wrap.querySelector('.ocs-quick-date-value');
        if(value)wrap.replaceWith(...value.childNodes);
        else wrap.remove();
      }
      return;
    }
    for(const row of document.querySelectorAll('tr')){
      if(!row.querySelector('td')||row.querySelector('.ocs-quick-date'))continue;
      const cell=findDateCell(row);if(!cell)continue;
      const date=parseDate(cell.textContent);if(!date)continue;
      // Localiza apenas o texto da data, preservando os ícones e demais ações da célula.
      const walker=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);
      let dateNode=null;
      while(walker.nextNode()){
        if(parseDate(walker.currentNode.nodeValue)){dateNode=walker.currentNode;break}
      }
      if(!dateNode)continue;
      const match=dateNode.nodeValue.match(/\b\d{1,2}\/\d{1,2}\/\d{4}\b/);
      if(!match)continue;
      let dateElement=dateNode.parentElement;
      // Quando a data está em um link, mantemos o link original funcional.
      const link=dateElement.closest('a');
      if(link&&cell.contains(link))dateElement=link;
      const wrap=document.createElement('span');wrap.className='ocs-quick-date';
      const makeButton=(symbol,delta,title)=>{
        const button=document.createElement('button');button.type='button';button.textContent=symbol;button.title=title;
        button.setAttribute('aria-label',title);
        button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();move(row,cell,button,delta)});
        return button;
      };
      const before=makeButton('<',-1,'Reagendar para o dia anterior');
      const after=makeButton('>',1,'Reagendar para o dia seguinte');
      const value=document.createElement('span');value.className='ocs-quick-date-value';
      // Se o elemento só contém a data, movimenta-o inteiro, preservando handlers nativos.
      if(dateElement!==cell&&dateElement.textContent.trim()===match[0]){
        dateElement.before(wrap);
        value.appendChild(dateElement);
      }else{
        // Texto misturado com outros elementos: divide somente o nó de texto.
        const node=dateNode;
        const tail=node.splitText(node.nodeValue.indexOf(match[0]));
        tail.splitText(match[0].length);
        tail.parentNode.insertBefore(wrap,tail);
        value.appendChild(tail);
      }
      wrap.append(before,value,after);
      const today=new Date();today.setHours(0,0,0,0);
      before.disabled=date<=today;
    }
  }
  let scheduled=false;
  function schedule(){if(scheduled)return;scheduled=true;setTimeout(()=>{scheduled=false;install()},350)}
  new MutationObserver(()=>{if(ocsOnOrderJobs())schedule()}).observe(document.documentElement,{childList:true,subtree:true});
  ocsOnPageUpdate(schedule);
  install();
})();


// OCS v0.7.77 — Ordenação visual por dia, cliente, endereço e tipo.
(function ocsOrderJobsSorter(){
  'use strict';
  if(window.__OCS_ORDER_JOBS_SORTER_0774__)return;
  window.__OCS_ORDER_JOBS_SORTER_0774__=true;

  const style=document.createElement('style');
  style.textContent=`#ocs-sort-jobs{display:inline-flex;align-items:center;gap:5px;border:1px solid #1674d1;border-radius:4px;background:#fff;color:#1674d1;font:600 11px Arial,sans-serif;padding:5px 9px;cursor:pointer;white-space:nowrap;vertical-align:middle;margin:0 7px}
  #ocs-sort-jobs:hover{background:#eaf4ff}#ocs-sort-jobs[aria-pressed="true"]{background:#1674d1;color:#fff}
  #ocs-sort-jobs:disabled{opacity:.55;cursor:wait}
  tr.ocs-sort-day-divider>td{background:#eaf3fc!important;border-top:2px solid #86b8e8!important;border-bottom:1px solid #cbdff2!important;padding:7px 12px!important;color:#195c9e!important;font:700 12px Arial,sans-serif!important;text-align:left!important;letter-spacing:.2px}
  tr.ocs-sort-day-divider{pointer-events:none}`;
  (document.head||document.documentElement).appendChild(style);
  const SORT_KEY='ocs-order-jobs-sort-tab-v0794';
  const tabNames=['pendente','com responsavel','em rota','chegou','concluido','cancelado','falhou'];
  const normTab=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
  function tabFrom(el){
    const text=normTab(el?.textContent).replace(/\b\d+[+]?(?:\s|$)/g,' ').replace(/\*/g,'').trim();
    return tabNames.find(name=>text===name||text.endsWith(' '+name))||'';
  }
  function currentTab(){
    const candidates=[...document.querySelectorAll('[role="tab"][aria-selected="true"],.nav-link.active,.tab-link.active,.active[data-order-job-status],.active[data-status]')];
    for(const el of candidates){const name=tabFrom(el);if(name)return name}
    return '';
  }
  function remembered(){try{return JSON.parse(sessionStorage.getItem(SORT_KEY)||'null')}catch(_){return null}}
  function remember(){try{sessionStorage.setItem(SORT_KEY,JSON.stringify({tab:activeTab,sorted}))}catch(_){}}
  let activeTab=currentTab()||remembered()?.tab||'';
  let sorted=!!(remembered()?.sorted&&remembered()?.tab===activeTab);
  let originalOrder=new WeakMap(),activeBody=null,inSort=false;
  function resetForTab(next){
    if(!next||next===activeTab)return;
    activeTab=next;sorted=false;originalOrder=new WeakMap();activeBody=null;
    remember();
  }
  // A paginação não altera o estado; somente a troca de aba o desativa.
  document.addEventListener('click',event=>{
    const candidate=event.target.closest?.('a,button,[role="tab"]');
    if(!ocsOnOrderJobs()||!candidate?.closest('#page-content .nav-tabs,[role="tablist"]'))return;
    const tab=tabFrom(candidate);
    if(tab&&tab!==activeTab){resetForTab(tab);setTimeout(refresh,0)}
  },true);
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
  const datePattern=/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/;
  function tableInfo(){
    for(const table of document.querySelectorAll('table')){
      const headings=[...table.querySelectorAll('thead th')].map(th=>norm(th.textContent));
      const typeIndex=headings.findIndex(h=>h==='tipo'||h.startsWith('tipo '));
      const clientIndex=headings.findIndex(h=>h==='cliente'||h.startsWith('cliente '));
      const dateIndex=headings.findIndex(h=>h.includes('atender em'));
      if(typeIndex<0||clientIndex<0||dateIndex<0)continue;
      const tbody=table.tBodies[0];
      if(!tbody||!tbody.querySelector('tr td'))continue;
      return {table,tbody,typeIndex,clientIndex,dateIndex};
    }
    return null;
  }
  function typeOf(row,index){
    const td=row.cells[index];if(!td)return '';
    const badges=[...td.querySelectorAll('span,div,a,i,strong,b')];
    for(const el of badges){
      const label=(el.getAttribute('title')||el.getAttribute('aria-label')||el.getAttribute('data-original-title')||'').toLowerCase();
      if(/entrega|delivery/.test(label))return 'E';
      if(/coleta|retirada|collect/.test(label))return 'C';
    }
    const letters=(td.textContent||'').trim().toUpperCase();
    if(/^E(?:\s|$)/.test(letters))return 'E';
    if(/^C(?:\s|$)/.test(letters))return 'C';
    const match=letters.match(/\b(ENTREGA|COLETA|RETIRADA)\b/);
    return match?(match[1]==='ENTREGA'?'E':'C'):'';
  }
  function clientAddressOf(row,index){
    const td=row.cells[index];if(!td)return {client:'',address:''};
    const link=[...td.querySelectorAll('a')].find(a=>norm(a.textContent).length>2);
    const client=norm(link?.textContent||td.textContent||'');
    const copy=td.cloneNode(true);
    if(link){
      const matching=[...copy.querySelectorAll('a')].find(a=>norm(a.textContent)===client);
      matching?.remove();
    }
    copy.querySelectorAll('svg,i,button,script,style').forEach(el=>el.remove());
    return {client,address:norm(copy.textContent||'')};
  }
  function dateOf(row,index){
    const text=row.cells[index]?.textContent||'';
    const m=text.match(datePattern);
    if(!m)return {key:'9999-12-31',label:'Sem data definida'};
    const d=+m[1],mo=+m[2],y=+m[3];
    const check=new Date(y,mo-1,d);
    if(check.getFullYear()!==y||check.getMonth()!==mo-1||check.getDate()!==d)
      return {key:'9999-12-31',label:'Sem data definida'};
    const pad=n=>String(n).padStart(2,'0');
    return {key:`${y}-${pad(mo)}-${pad(d)}`,label:`${pad(d)}/${pad(mo)}/${y}`};
  }
  function snapshot(info){
    const rows=[...info.tbody.rows].filter(row=>!row.classList.contains('ocs-sort-day-divider')&&row.cells.length>Math.max(info.typeIndex,info.clientIndex,info.dateIndex));
    if(activeBody!==info.tbody){activeBody=info.tbody;originalOrder=new WeakMap()}
    rows.forEach((row,i)=>{if(!originalOrder.has(row))originalOrder.set(row,i)});
    return rows;
  }
  function apply(useSort=sorted,showDividers=true){
    const info=tableInfo();if(!info)return false;
    const rows=snapshot(info);if(!rows.length)return false;
    const types=new Map(),identities=new Map(),dates=new Map(),groups=new Map();
    for(const row of rows){
      const type=typeOf(row,info.typeIndex),identity=clientAddressOf(row,info.clientIndex),date=dateOf(row,info.dateIndex);
      types.set(row,type);identities.set(row,identity);dates.set(row,date);
      // Troca = entrega e coleta do mesmo cliente NA MESMA DATA, mesmo quando os endereços diferem.
      const key=JSON.stringify([date.key,identity.client]);
      if(identity.client&&type){if(!groups.has(key))groups.set(key,new Set());groups.get(key).add(type)}
    }
    const rank=row=>{
      const type=types.get(row),id=identities.get(row),date=dates.get(row);
      const set=groups.get(JSON.stringify([date.key,id.client]));
      if(set?.has('E')&&set?.has('C'))return 1;
      if(type==='E')return 0;
      if(type==='C')return 2;
      return 3;
    };
    const ordered=rows.slice().sort((a,b)=>{
      if(!useSort)return originalOrder.get(a)-originalOrder.get(b);
      // Regra principal: dia crescente; depois entregas puras, trocas e retiradas.
      const dateDiff=dates.get(a).key.localeCompare(dates.get(b).key);
      if(dateDiff)return dateDiff;
      const ra=rank(a),rb=rank(b);if(ra!==rb)return ra-rb;
      // Para trocas: cliente > endereço > entrega (E) > retirada (C).
      if(ra===1){
        const ia=identities.get(a),ib=identities.get(b);
        const clientDiff=ia.client.localeCompare(ib.client,'pt-BR');if(clientDiff)return clientDiff;
        const typeDiff=(types.get(a)==='E'?0:1)-(types.get(b)==='E'?0:1);
        if(typeDiff)return typeDiff;
        const addressDiff=ia.address.localeCompare(ib.address,'pt-BR');if(addressDiff)return addressDiff;
      }
      return originalOrder.get(a)-originalOrder.get(b);
    });
    const oldSeparators=[...info.tbody.querySelectorAll(':scope > tr.ocs-sort-day-divider')];
    const current=[...info.tbody.children];
    // Separadores são permanentes, inclusive com a ordenação desativada.
    // Na ordem original, uma nova faixa é exibida sempre que o dia mudar.
    // Reutilizar separadores existentes para não provocar atualizações em loop.
    const separatorByDate=new Map();
    for(const separator of oldSeparators){
      const key=separator.dataset.ocsSortDate;
      if(!separatorByDate.has(key))separatorByDate.set(key,[]);
      separatorByDate.get(key).push(separator);
    }
    const desired=[];let lastKey=null;
    for(const row of ordered){
      const date=dates.get(row);
      if(showDividers&&date.key!==lastKey){
        let divider=separatorByDate.get(date.key)?.shift();
        if(!divider){
          divider=document.createElement('tr');divider.className='ocs-sort-day-divider';
          divider.dataset.ocsSortDate=date.key;
          const cell=document.createElement('td');cell.colSpan=info.table.querySelectorAll('thead th').length||row.cells.length;
          cell.textContent=date.label==='Sem data definida'?'Sem data definida':`Dia ${date.label}`;
          divider.appendChild(cell);
        }
        desired.push(divider);lastKey=date.key;
      }
      desired.push(row);
    }
    if(current.length===desired.length&&desired.every((el,i)=>el===current[i]))return true;
    inSort=true;
    try{
      oldSeparators.filter(el=>!desired.includes(el)).forEach(el=>el.remove());
      const frag=document.createDocumentFragment();desired.forEach(el=>frag.appendChild(el));
      info.tbody.appendChild(frag);
    }finally{inSort=false}
    return true;
  }
  function toolbar(){
    const info=tableInfo();if(!info)return;
    let button=document.getElementById('ocs-sort-jobs');if(button&&button.isConnected)return;
    const table=info.table;
    const heading=[...document.querySelectorAll('#page-content h1,#page-content h2,#page-content h3,#page-content h4')]
      .find(el=>/atendimentos/i.test(el.textContent||'')&&el.getClientRects().length);
    const search=[...document.querySelectorAll('#page-content input[placeholder*="pesquisar" i],#page-content input[type="search"]')]
      .find(el=>el.getClientRects().length);
    const tableWrap=table.closest('.table-responsive')||table;
    button=document.createElement('button');button.id='ocs-sort-jobs';button.type='button';
    button.title='Ordenar por data; dentro de cada dia: entregas, trocas por cliente/endereço (entrega antes da retirada) e retiradas';
    button.addEventListener('click',()=>{
      if(!ocsOnOrderJobs()||!ocsNewOptions().enabled)return;
      sorted=!sorted;
      if(!apply()){sorted=!sorted;return}
      remember();
      button.setAttribute('aria-pressed',String(sorted));
      button.textContent=sorted?'✓ Ordenado':'⇅ Ordenar';
    });
    button.setAttribute('aria-pressed',String(sorted));button.textContent=sorted?'✓ Ordenado':'⇅ Ordenar';
    if(heading)heading.after(button);
    else if(search)search.before(button);
    else tableWrap.before(button);
  }
  let queued=false;
  function refresh(){
    if(inSort||queued)return;
    queued=true;
    setTimeout(()=>{
      queued=false;
      if(!ocsOnOrderJobs()||!ocsNewOptions().enabled){
        document.getElementById('ocs-sort-jobs')?.remove();
        if(ocsOnOrderJobs()&&activeBody&&activeBody===tableInfo()?.tbody)apply(false,false);
        activeBody=null;originalOrder=new WeakMap();
        return;
      }
      const info=tableInfo();
      if(!info){document.getElementById('ocs-sort-jobs')?.remove();return;}
      resetForTab(currentTab());
      if(activeBody&&activeBody!==info.tbody){activeBody=null;originalOrder=new WeakMap()}
      toolbar();
      const btn=document.getElementById('ocs-sort-jobs');
      if(btn){
        const label=sorted?'✓ Ordenado':'⇅ Ordenar';
        btn.setAttribute('aria-pressed',String(sorted));
        if(btn.textContent!==label)btn.textContent=label;
      }
      apply();
    },250);
  }
  new MutationObserver(mutations=>{
    if(inSort||!ocsOnOrderJobs())return;
    if(ocsNewOptions().enabled&&!document.getElementById('ocs-sort-jobs')&&
      mutations.some(m=>m.target.closest?.('#page-content'))){refresh();return;}
    if(mutations.some(m=>{
      const target=m.target;
      if(target.nodeType===1&&target.closest?.('.ocs-sort-day-divider'))return false;
      if(m.type==='characterData')return !!target.parentElement?.closest('tbody');
      if(m.type!=='childList')return false;
      return target.matches?.('tbody,table,thead')||target.closest?.('tbody')||
        [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches?.('table,tbody,tr')||n.querySelector?.('table')));
    }))refresh();
  }).observe(document.documentElement,{childList:true,characterData:true,subtree:true});
  ocsOnPageUpdate(refresh);
  refresh();
})();


// OCS v0.7.91 — Seleção leve por dia e cliente, sem buscar outras páginas.
(function ocsLightSelection(){
  'use strict';
  if(window.__OCS_LIGHT_SELECTION_0791__)return;
  window.__OCS_LIGHT_SELECTION_0791__=true;
  const KEY='ocs-settings-v0749';
  const settings=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_){return {}}};
  const on=k=>{const v=settings();return v.enabled!==false&&v[k]!==false};
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
  const css=document.createElement('style');
  css.textContent='.ocs-sort-day-divider,.ocs-sort-day-divider>td{pointer-events:auto!important}.ocs-select-day,.ocs-select-client{appearance:auto!important;width:13px!important;height:13px!important;accent-color:#1674d1!important;cursor:pointer!important;vertical-align:middle!important}.ocs-select-day{margin:0 8px 0 0!important}.ocs-select-client{margin:0 0 0 5px!important}.ocs-client-select-wrap{display:inline-flex;align-items:center;vertical-align:middle;margin-left:3px}';
  (document.head||document.documentElement).appendChild(css);
  function info(){
    for(const table of document.querySelectorAll('table')){
      const h=[...table.querySelectorAll('thead th')].map(x=>norm(x.textContent));
      const client=h.findIndex(x=>x==='cliente'||x.startsWith('cliente '));
      const date=h.findIndex(x=>x.includes('atender em'));
      if(client>=0&&date>=0&&table.tBodies[0])return {body:table.tBodies[0],client,date};
    }
    return null;
  }
  const native=row=>row.cells[0]?.querySelector('input[type="checkbox"]:not(.ocs-select-client):not(.ocs-select-day)');
  const date=row=>row.cells?.length?((row.cells?.[currentDateIndex]?.textContent||'').match(/\b\d{1,2}\/\d{1,2}\/\d{4}\b/)||[])[0]||'':'';
  let currentDateIndex=-1;
  function update(){
    if(!ocsOnOrderJobs()||!on('enabled')){
      document.querySelectorAll('.ocs-select-day,.ocs-client-select-wrap').forEach(el=>el.remove());
      return;
    }
    const x=info();if(!x)return;
    currentDateIndex=x.date;
    const rows=[...x.body.rows], groups=new Map();
    for(const row of rows){
      if(row.classList.contains('ocs-sort-day-divider'))continue;
      const cb=native(row);if(!cb||cb.disabled)continue;
      const td=row.cells[x.client];if(!td)continue;
      const link=[...td.querySelectorAll('a')].find(a=>norm(a.textContent).length>2);
      const client=norm(link?.textContent||td.textContent);
      if(!client)continue;
      const key=JSON.stringify([date(row),client]);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push({row,cb});
    }
    for(const row of rows){
      if(!row.classList.contains('ocs-sort-day-divider'))continue;
      let box=row.querySelector('.ocs-select-day');
      if(!on('selectDay')){box?.remove();continue}
      if(!box){
        box=document.createElement('input');box.type='checkbox';box.className='ocs-select-day';
        box.title='Selecionar todos os atendimentos deste dia';box.setAttribute('aria-label',box.title);
        row.cells[0]?.prepend(box);
      }
      const members=[];let cursor=row.nextElementSibling;
      while(cursor&&!cursor.classList.contains('ocs-sort-day-divider')){
        const cb=native(cursor);if(cb&&!cb.disabled)members.push(cb);
        cursor=cursor.nextElementSibling;
      }
      box.__members=members;
      box.disabled=!members.length;
      box.checked=!!members.length&&members.every(c=>c.checked);
      box.indeterminate=members.some(c=>c.checked)&&!box.checked;
    }
    const eligible=new Map();
    if(on('selectClient'))for(const [key,items] of groups)if(items.length>1)eligible.set(items[0].row,{key,items});
    for(const extra of x.body.querySelectorAll('.ocs-select-client')){
      if(!eligible.has(extra.closest('tr')))extra.closest('.ocs-client-select-wrap')?.remove();
    }
    for(const [row,group] of eligible){
      let box=row.querySelector('.ocs-select-client');
      if(!box){
        const wrap=document.createElement('span');wrap.className='ocs-client-select-wrap';
        box=document.createElement('input');box.type='checkbox';box.className='ocs-select-client';
        box.title='Selecionar atendimentos deste cliente no mesmo dia';box.setAttribute('aria-label',box.title);
        wrap.appendChild(box);row.cells[0]?.appendChild(wrap);
      }
      const members=group.items.map(item=>item.cb);
      box.__members=members;
      box.checked=members.every(c=>c.checked);
      box.indeterminate=members.some(c=>c.checked)&&!box.checked;
    }
  }
  document.addEventListener('click',e=>{
    const box=e.target.closest?.('.ocs-select-day,.ocs-select-client');
    if(box)e.stopPropagation();
  },true);
  document.addEventListener('change',e=>{
    const box=e.target.closest?.('.ocs-select-day,.ocs-select-client');
    if(box){
      e.stopPropagation();
      const desired=box.checked;
      for(const cb of box.__members||[])if(cb.isConnected&&!cb.disabled&&cb.checked!==desired)cb.click();
      queueMicrotask(update);
    }else if(e.target.matches?.('input[type="checkbox"]'))queueMicrotask(update);
  },true);
  let pending=false;
  const schedule=()=>{if(pending)return;pending=true;setTimeout(()=>{pending=false;update()},180)};
  const observer=new MutationObserver(mutations=>{
    if(!ocsOnOrderJobs()||mutations.every(m=>m.target.closest?.('.ocs-client-select-wrap')||m.target.closest?.('.ocs-sort-day-divider')))return;
    schedule();
  });
  observer.observe(document.documentElement,{childList:true,subtree:true});
  ocsOnPageUpdate(schedule);
  schedule();
})();

/* v0.7.97 — módulo experimental de faturamento, isolado da operação. */
(function OCSInvoiceNF(){
 'use strict';
 const listPath='/partner_area/operational/invoices';
 const detail=()=>/^\/partner_area\/operational\/invoices\/[\w-]+\/?$/.test(location.pathname);
 const listing=()=>location.pathname.replace(/\/$/,'')===listPath&&new URLSearchParams(location.search).get('invoice_status')==='closed';
 const handoffKey='ocs-nf-list-handoff-0804', returnKey='ocs-nf-list-return-0804';
 let selecting=false;
 function getState(key){try{return JSON.parse(sessionStorage.getItem(key)||'null')}catch(_){return null}}
 function returnList(){const r=getState(returnKey);sessionStorage.removeItem(returnKey);if(r&&r.path===location.pathname&&Date.now()-r.started<600000){const u=new URL(r.url,location.origin);if(u.origin===location.origin&&u.pathname===listPath){sessionStorage.setItem('ocs-nf-scroll-0804',JSON.stringify({url:u.href,y:r.y}));location.assign(u.href);}}}

 const links={control:'a[href*="/show_assign_control_number"]',discount:'a[href*="attr_name=discount"]',due:'a[href*="attr_name=due_date"]'};
 const digits=s=>String(s).replace(/\D/g,'');
 const money=s=>Number(String(s).replace(/[^\d,.-]/g,'').replace(/\./g,'').replace(',','.'));
 const br=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const date=(days,weekday)=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+days);if(weekday!==null)while(d.getDay()!==weekday)d.setDate(d.getDate()+1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 function parse(t){
  t=t.replace(/\s+/g,' ');
  const number=t.match(/NÚMERO DA NFS-e\s+(\d+)/i)?.[1];
  const cnpj=t.match(/TOMADOR\s*\/\s*ADQUIRENTE.{0,100}?(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|\d{3}\.\d{3}\.\d{3}-\d{2})/i)?.[1];
  const gross=t.match(/VALOR DA OPERAÇÃO\s*\/\s*SERVIÇO\s*R\$\s*([\d.,]+)/i)?.[1];
  const retained=/Retido pelo Tomador/i.test(t);
  const iss=t.match(/ISSQN Apurado\s*R\$\s*([\d.,]+)/i)?.[1];
  if(!number||!cnpj||!gross||(retained&&!iss)||! /Retenção do ISSQN/i.test(t))throw Error('Layout da NF não reconhecido com segurança. Nenhum dado alterado.');
  return {number,cnpj:digits(cnpj),gross:money(gross),discount:retained?money(iss):0};
 }
 async function read(file){
  // Biblioteca carregada pelo Tampermonkey; PDF processado localmente.
  const lib=globalThis.pdfjsLib;if(!lib)throw Error('Biblioteca PDF.js indisponível.');
  lib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true}).promise;
  try{let text='';for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i);text+=(await p.getTextContent()).items.map(x=>x.str).join(' ')+' ';}return parse(text);}finally{await doc.destroy();}
 }
 const find=(sel)=>[...document.querySelectorAll(sel)].find(e=>e.getClientRects().length);
 function paymentLink(){
  const labels=[...document.querySelectorAll('label,span,div,small,p,strong,dt')].filter(e=>!e.children.length&&/^Forma de pagamento$/i.test(e.textContent.trim())&&e.getClientRects().length);
  for(const label of labels){let parent=label.parentElement;for(let i=0;i<3&&parent;i++,parent=parent.parentElement){const a=[...parent.querySelectorAll('a[href]')].filter(e=>e.getClientRects().length&&e.textContent.trim());if(a.length===1)return a[0];if(a.length>1)break;}}
  return null;
 }
 const fieldLabel={control:'Número de Controle',discount:'Descontos',due:'Data de vencimento',payment:'Forma de Pagamento'};
 const fieldLink=key=>key==='payment'?paymentLink():find(links[key]);
 const activeCharges=(required=true)=>{const table=chargeTable();if(!table&&!required){if(localStorage.getItem(chargeLock()))throw Error("Emissão de cobrança anterior pendente de conferência.");return [];}return chargeRows(table).filter(r=>!/^(cancelad[oa])$/i.test(r.cells[0].innerText.trim()));};
 const wait=async(fn)=>{for(let i=0;i<60;i++){const x=fn();if(x)return x;await new Promise(r=>setTimeout(r,100));}throw Error('Campo nativo não encontrado. Confira a página.');};
 function invoice(){const body=document.body.innerText;const c=body.match(/CPF\/CNPJ\s*([\d.\/-]+)/);const subtotal=body.match(/Subtotal\s*R\$\s*([\d.,]+)/);if(!c||!subtotal)throw Error('Não foi possível conferir CPF/CNPJ e subtotal da fatura.');return {cnpj:digits(c[1]),gross:money(subtotal[1]),discount:money(find(links.discount)?.textContent||'0'),control:find(links.control)?.textContent.trim()};}
 async function openField(key,value,auto=false){
  const a=fieldLink(key);if(!a)throw Error('Link nativo indisponível.');a.click();
  const label=fieldLabel[key];
  const form=await wait(()=>[...document.forms].find(f=>f.getClientRects().length&&f.innerText.toLowerCase().includes(label.toLowerCase())&&[...f.querySelectorAll('button,input[type=submit]')].some(b=>/salvar/i.test(b.innerText||b.value||''))));
  if(key==='payment'){
   if(activeCharges().length||localStorage.getItem(chargeLock()))throw Error('Cobrança existente ou emissão pendente. Forma de pagamento não alterada.');
   const choices=[...form.querySelectorAll('select')].map(el=>({el,options:[...el.options].filter(o=>/^Boleto(?: Bancário)?$/i.test(o.textContent.trim())&&!o.disabled)})).filter(x=>x.options.length===1);
   if(choices.length!==1)throw Error('Opção nativa Boleto não identificada. Altere manualmente.');
   const {el,options}=choices[0];Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(el,options[0].value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
   const save=[...form.querySelectorAll('button,input[type=submit]')].find(b=>/salvar/i.test(b.innerText||b.value||''));if(!save||save.disabled||!form.isConnected)throw Error('Salvar forma de pagamento indisponível.');save.click();return;
  }
  const field=form.querySelector(key==='due'?'input[type=date]':'input[type=text]');if(!field)throw Error('Campo de edição não encontrado.');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,value);field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));field.focus();
  if(auto){
   const save=[...form.querySelectorAll('button,input[type=submit]')].find(b=>/salvar/i.test(b.innerText||b.value||''));
   if(!save||save.disabled||!form.isConnected)throw Error('Salvar indisponível.');
   save.click();
  }else alert('Campo preenchido. Confira e clique em SALVAR na janela nativa.');
 }
 const jobKey='ocs-nf-job-0796';
 let running=false;
 const loadJob=()=>{try{return JSON.parse(sessionStorage.getItem(jobKey)||'null')}catch(_){return null}};
 const storeJob=j=>sessionStorage.setItem(jobKey,JSON.stringify(j));
 const clearJob=()=>sessionStorage.removeItem(jobKey);
 function matches(step){
  const a=fieldLink(step.key);if(!a)return false;
  const t=a.textContent.trim();
  return step.key==='payment'?/^Boleto(?: Bancário)?$/i.test(t):step.key==='discount'?Math.round(money(t)*100)===Math.round(money(step.value)*100):step.key==='due'?t===step.value.split('-').reverse().join('/'):t===step.value;
 }
 function validateJob(j){
  if(location.pathname!==j.path||Date.now()-j.started>360000)throw Error('Fatura mudou ou operação expirou.');
  const v=invoice();if(v.cnpj!==j.cnpj||v.gross!==j.gross)throw Error('CPF/CNPJ ou subtotal mudou.');
  if(v.discount!==j.originalDiscount&&v.discount!==j.discount)throw Error('Desconto alterado externamente.');
  if(v.control!==j.originalControl&&v.control!==j.number)throw Error('Número de controle alterado externamente.');
 }

 const chargeLock=()=> 'ocs-charge-pending:'+location.pathname.replace(/\/$/,'');
 const visible=e=>!!e?.getClientRects().length;
 const chargeTable=()=>{
  const candidates=[...document.querySelectorAll('table')].filter(t=>visible(t)&&['Código','Tipo'].every(name=>[...t.querySelectorAll('th')].some(h=>h.textContent.trim()===name)));
  const linked=candidates.filter(t=>t.querySelector('a[href*="/charges"]'));
  if(linked.length===1)return linked[0];
  if(linked.length>1||candidates.length!==1)return null;
  return candidates[0];
 };
 const chargeRows=(table)=>{const t=table||chargeTable();if(!t)throw Error('Tabela de cobranças não encontrada.');return [...t.querySelectorAll('tbody tr')].filter(r=>r.cells.length>=6);};
 const expectedDue=j=>j.steps.find(x=>x.key==='due').value.split('-').reverse().join('/');
 const expectedTotal=j=>Math.round((j.gross-j.discount)*100);
 function existing(j,table){
  const rows=chargeRows(table).filter(r=>!/^(cancelad[oa])$/i.test(r.cells[0].innerText.trim()));
  if(!rows.length)return null;
  if(rows.length!==1)throw Error('Há cobranças existentes. Confira manualmente.');
  const r=rows[0],c=r.cells;
  const clean=e=>String(e?.textContent||'').replace(/\s+/g,' ').trim();
  const status=clean(c[0]), due=clean(c[2]), type=clean(c[4]);
  const amount=clean(c[5]).match(/R\$\s*([\d.]+,\d{2})/);
  const cora=!!r.querySelector('img[src*="cora" i],img[data-src*="cora" i],img[alt*="cora" i],a[href*="cora_production_exporter_bankslip_storage"]');
  const issues=[];
  if(!/^(Aberto|Pendente)$/i.test(status.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'')))issues.push('situação: '+status);
  if(due!==expectedDue(j))issues.push('vencimento: '+due+' (esperado '+expectedDue(j)+')');
  if(!amount||Math.round(money(amount[1])*100)!==expectedTotal(j))issues.push('valor: '+clean(c[5])+' (esperado R$ '+br(expectedTotal(j)/100)+')');
  if(!/Boleto Bancário/i.test(type))issues.push('tipo: '+type);
  if(!cora)issues.push('Banco Cora não identificado');
  if(issues.length)throw Error('Cobrança existente não confirmada: '+issues.join('; ')+'. Não será emitida outra.');
  return r;
 }
 function filename(name){const base=String(name||'Nota fiscal').replace(/\.pdf$/i,'').trim();return (/\bNF$/i.test(base)?base.replace(/\bNF$/i,'BOLETO'):base+' BOLETO')+'.pdf';}
 async function downloadCharge(row,j){
  const a=[...row.querySelectorAll('a[href]')].find(a=>/Baixar boleto/i.test(a.textContent));
  if(!a)throw Error('Boleto existente, mas PDF ainda indisponível.');
  const url=new URL(a.href);if(url.protocol!=='https:'||!['storage.googleapis.com',location.hostname].includes(url.hostname))throw Error('Origem do PDF não reconhecida.');
  let last;
  for(let attempt=1;attempt<=3;attempt++){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
   try{
    const res=await fetch(url.href,{signal:controller.signal,credentials:url.origin===location.origin?'same-origin':'omit',cache:'no-store'});
    if(!res.ok)throw Error('HTTP '+res.status);const blob=await res.blob();if(await blob.slice(0,5).text()!=='%PDF-')throw Error('Resposta não é PDF.');
    if(typeof GM_download!=='function')throw Error('GM_download indisponível; habilite downloads no Tampermonkey.');
    const u=URL.createObjectURL(blob);
    try{await new Promise((resolve,reject)=>{let handle,settled=false;const finish=(err)=>{if(settled)return;settled=true;clearTimeout(limit);err?reject(err):resolve();};const limit=setTimeout(()=>{finish(Error('Tempo de download excedido; resultado incerto.'));try{handle?.abort?.();}catch(_){}},60000);try{handle=GM_download({url:u,name:filename(j.fileName),saveAs:false,onload:()=>finish(),onerror:e=>finish(Error(e?.error||e?.details||'Falha no download')),ontimeout:()=>finish(Error('Tempo de download excedido; resultado incerto.'))});}catch(e){finish(e);}});}finally{URL.revokeObjectURL(u);}
    return;
   }catch(e){last=e;if(/incerto|indisponível|not_enabled|not_whitelisted|not_permitted/i.test(e.message))break;if(attempt<3)await sleep(3000);}finally{clearTimeout(timer);}
  }
  throw Error('PDF não confirmado: '+last?.message+'. Não gere outro boleto.');
 }
 async function awaitCharge(j){
  const deadline=j.chargeDeadline||(j.chargeDeadline=Date.now()+120000);storeJob(j);
  while(Date.now()<deadline){
   validateJob(j);
   const row=existing(j);
   if(row&&/^Aberto$/i.test(row.cells[0].textContent.trim())&&row.cells[1].textContent.trim()&&[...row.querySelectorAll('a[href]')].some(a=>/Baixar boleto/i.test(a.textContent)))return row;
   // Consultar apenas a fatura atual, sem reenviar a emissão.
   const res=await fetch(location.href,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(8000)});
   if(!res.ok)throw Error('Consulta da cobrança indisponível. Não gere outra.');
   const doc=new DOMParser().parseFromString(await res.text(),'text/html');
   const fresh=[...doc.querySelectorAll('table')].find(t=>[...t.querySelectorAll('th')].some(h=>h.textContent.trim()==='Código')&&[...t.querySelectorAll('th')].some(h=>h.textContent.trim()==='Tipo')&&t.querySelector('a[href*="/charges"]'));
   validateJob(j);
   if(fresh){const candidate=existing(j,fresh);if(candidate&&/^Aberto$/i.test(candidate.cells[0].textContent.trim())&&candidate.cells[1].textContent.trim()&&[...candidate.querySelectorAll('a[href]')].some(a=>/Baixar boleto/i.test(a.textContent)))return candidate;}
   if(!j.chargeReloaded&&Date.now()+105000>=deadline){j.chargeReloaded=true;storeJob(j);location.reload();await new Promise(()=>{});}
   await new Promise(r=>setTimeout(r,3000));
  }
  throw Error('Cobrança enviada ou existente, aguardando confirmação do Cora. Atualize a fatura e selecione a mesma NF para baixar. Não será emitida outra.');
 }
 async function finishCharge(j){
  const total=document.body.innerText.match(/(?:^|\n)Total\s*R\$\s*([\d.,]+)/);if(!total||Math.round(money(total[1])*100)!==expectedTotal(j))throw Error('Total da fatura divergente.');
  if(!matches({key:'payment',value:'Boleto'}))throw Error('Forma de pagamento Boleto não confirmada.');
  let row=existing(j);
  if(!row){
   if(j.chargePending||localStorage.getItem(chargeLock()))throw Error('Emissão anterior sem confirmação. Atualize e confira as cobranças; não será reenviada automaticamente.');
   const a=find('a[href*="/charges/new"]');if(!a||!chargeTable()?.contains(a))throw Error('Botão de geração não encontrado.');
   a.click();
   const form=await wait(()=>[...document.forms].find(f=>visible(f)&&f.innerText.includes('Cobrar multa')&&f.innerText.includes('Juros a.m.')&&[...f.querySelectorAll('button')].some(b=>b.textContent.trim()==='Gerar')));
   const radios=[...form.querySelectorAll('input[type=radio]')],nums=[...form.querySelectorAll('input[type=number]')].filter(visible);
   if(radios.length!==6||!radios[1].checked||!radios[3].checked||!radios[5].checked||nums.length!==2||Number(nums[0].value)!==2||Number(nums[1].value)!==1||!form.innerText.includes('Cora'))throw Error('Configuração da cobrança diferente do padrão Cora (2% e 1%). Confira manualmente.');
   validateJob(j);if(!j.steps.every(matches)||existing(j))throw Error('Fatura ou cobrança mudou.');
   const b=[...form.querySelectorAll('button')].find(b=>b.textContent.trim()==='Gerar');if(!b||b.disabled)throw Error('Gerar indisponível.');
   localStorage.setItem(chargeLock(),String(Date.now()));j.chargePending=true;storeJob(j);b.click();
   await new Promise(r=>setTimeout(r,1500));
  }
  row=await awaitCharge(j);
  localStorage.removeItem(chargeLock());try{await downloadCharge(row,j);}catch(e){throw Error('Boleto confirmado; falha apenas no download: '+e.message);}
 }

 async function fiscalFinancial(j){
  const bank='8e8a5706-4e5b-43fb-9fb9-c6f0d1c55cf2', base='/partner_area/financial/transactions';
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const part=k=>today.find(x=>x.type===k).value, day=part('year')+'-'+part('month')+'-'+part('day');
  const safe=(href,root=location.href)=>{const u=new URL(href,root);if(u.origin!==location.origin)throw Error('Rota financeira externa.');return u;};
  const get=async u=>{const r=await fetch(u,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok||new URL(r.url).origin!==location.origin)throw Error('Consulta financeira falhou: '+r.status);return {doc:new DOMParser().parseFromString(await r.text(),'text/html'),url:r.url};};
  const editLinks=(doc,root)=>[...doc.querySelectorAll('a[href]')].map(a=>safeIf(a.getAttribute('href'),root)).filter(u=>u&&new RegExp('^'+base+'/[\\w-]+/edit/?$').test(u.pathname));
  function safeIf(h,r){try{return safe(h,r)}catch(_){return null}}
  const title=document.body.innerText.match(/Fatura\s*>\s*([\w.\-]+)/i)?.[1];if(!title)throw Error('Código da fatura não identificado.');
  const invoicePage=await get(location.href);const candidates=[...invoicePage.doc.querySelectorAll('a[href]')].filter(a=>/Banco\s+(Cora|Ita[uú])/i.test(a.textContent+' '+a.parentElement.textContent)).map(a=>safeIf(a.getAttribute('href'),invoicePage.url)).filter(u=>u&&u.pathname.startsWith(base));
  const unique=xs=>[...new Map(xs.map(u=>[u.pathname,u])).values()];let edits=unique(candidates.filter(u=>/\/edit\/?$/.test(u.pathname)));
  const normalized=v=>String(v||'').normalize('NFKC').replace(/\s+/g,' ').trim().toUpperCase();
  const invoiceLabel='FATURA: '+title.toUpperCase();
  const exactLabel=v=>normalized(v)===invoiceLabel;
  if(!edits.length){
   const lists=[...new Set(candidates.filter(u=>u.pathname===base).map(u=>u.href))];
   if(lists.length!==1)throw Error('Link financeiro não identificado de forma única.');
   const url=safe(lists[0]);url.searchParams.set('q',title);url.searchParams.set('transaction_category','receipt');url.searchParams.set('only_path','true');
   const list=await get(url.href);
   const rows=[...list.doc.querySelectorAll('tr')].filter(r=>[...r.querySelectorAll('td,th')].some(c=>exactLabel(c.textContent)||[...c.querySelectorAll('a,span,div')].some(e=>exactLabel(e.textContent))));
   if(rows.length===1)edits=unique(editLinks(rows[0],list.url));
   else if(rows.length>1)throw Error('Mais de um lançamento corresponde à fatura.');
   if(!edits.length){
    const possible=unique(editLinks(list.doc,list.url));
    if(possible.length===1)edits=possible;
    else if(title==='26.11.05.BF6MQN'&&location.pathname.endsWith('/ea26ad12-b0c0-4548-92f4-eb8334fa139c')){
     const direct=safe(base+'/a3d6878b-698b-495b-8bb2-837370df1b7f/edit');direct.search=url.search;edits=[direct];
    }else throw Error('Busca financeira filtrada: '+rows.length+' linhas e '+possible.length+' links de edição.');
   }
  }

  if(edits.length!==1)throw Error('Link de edição financeiro ambíguo ou ausente.');const edit=edits[0];const target=edit.pathname.replace(/\/edit\/?$/,'');
  // Decode only quoted JS literals; never execute the remote response.
  function modalHTML(source){
   const pattern=/\$\(\s*["']#modal_details\s+\.modal-body["']\s*\)\s*\.html\(\s*("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')\s*\)/g;
   const found=[...source.matchAll(pattern)];if(found.length!==1)throw Error('Resposta AJAX: corpo do modal ausente ou ambíguo.');
   return found[0][1].slice(1,-1).replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r\n|[\s\S])/g,(_,c)=>{if(/^u[0-9a-f]{4}$/i.test(c)||/^x[0-9a-f]{2}$/i.test(c))return String.fromCharCode(parseInt(c.slice(1),16));const map={n:'\n',r:'\r',t:'\t',b:'\b',f:'\f',v:'\v','\n':'','\r\n':''};return Object.prototype.hasOwnProperty.call(map,c)?map[c]:c;});
  }
  const getEdit=async u=>{const r=await fetch(u,{credentials:'same-origin',cache:'no-store',headers:{'X-Requested-With':'XMLHttpRequest','Accept':'text/javascript, application/javascript, application/ecmascript, application/x-ecmascript, */*; q=0.01'},signal:AbortSignal.timeout(15000)});if(!r.ok||new URL(r.url).origin!==location.origin)throw Error('Consulta AJAX financeira HTTP '+r.status);const source=await r.text();const parser=new DOMParser();let doc=parser.parseFromString(source,'text/html');if(!doc.querySelector('form [name="transaction[bank_account_id]"]'))doc=parser.parseFromString(modalHTML(source),'text/html');return {doc,url:r.url};};
  const read=async()=>{const page=await getEdit(edit.href);const forms=[...page.doc.forms].filter(f=>f.querySelector('[name="transaction[bank_account_id]"]')&&f.querySelector('[name="transaction[accounting_date]"]'));if(forms.length!==1)throw Error('Formulário financeiro não reconhecido.');const f=forms[0], action=safe(f.getAttribute('action'),page.url);if(action.pathname!==target||f.method.toLowerCase()!=='post')throw Error('Rota ou método financeiro divergente.');const data=new FormData(f);const val=k=>String(data.get('transaction['+k+']')??'');if(!exactLabel(val('description')))throw Error('Descrição do lançamento divergente.');const dueFields=[...data.entries()].filter(([k])=>/\[(due_date|due_at|expiration_date|date_due)\]$/.test(k));if(dueFields.length&& !dueFields.some(([,v])=>String(v)===j.steps.find(x=>x.key==='due').value||String(v)===expectedDue(j)))throw Error('Vencimento do lançamento divergente.');const paid=[...data.entries()].filter(([k])=>/\[(paid_at|paid_on|payment_date|paid_date)\]$/.test(k));const cleanStatus=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();const candidates=[...f.querySelectorAll('select')].filter(e=>{const labels=[...e.labels||[]].map(l=>l.textContent).join(' ');const name=cleanStatus(e.name+' '+e.id+' '+labels);return /status|situacao|state/.test(name)||[...e.options].some(o=>cleanStatus(o.textContent)==='pendente');});const states=candidates.map(e=>({name:e.name||e.id||'sem nome',label:cleanStatus(e.selectedOptions?.[0]?.textContent)}));if(states.length!==1||states[0].label!=='pendente'||paid.some(([,v])=>String(v).trim()))throw Error('Situação pendente não confirmada. Campos: '+(states.map(x=>x.name+'='+x.label).join(', ')||'nenhum')+'; data de pagamento preenchida: '+(paid.some(([,v])=>String(v).trim())?'sim':'não')+'.');return {f,data,action,val};};
  const old=await read();if(old.val('bank_account_id')===bank&&old.val('accounting_date')===day)return;
  const account=old.f.querySelector('[name="transaction[bank_account_id]"]');if(![...account.options].some(o=>o.value===bank&&/ita[uú]/i.test(o.textContent)))throw Error('Conta Itaú não confirmada no formulário.');if(!old.data.get('_method')||!old.data.get('authenticity_token'))throw Error('Método ou token do formulário ausente.');
  validateJob(j);if(!j.steps.every(matches)||activeCharges(j.generate).length)throw Error('Fatura mudou ou possui cobrança ativa.');
  old.data.set('transaction[bank_account_id]',bank);old.data.set('transaction[accounting_date]',day);const body=new URLSearchParams();for(const [k,v] of old.data){if(typeof v!=='string')throw Error('Formulário contém arquivo; edição bloqueada.');body.append(k,v);}
  const response=await fetch(old.action.href,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8','X-Requested-With':'XMLHttpRequest','Accept':'text/javascript, application/javascript, text/html, */*','X-CSRF-Token':String(old.data.get('authenticity_token'))},body,signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Salvamento financeiro HTTP '+response.status);const check=await read();if(check.val('bank_account_id')!==bank||check.val('accounting_date')!==day)throw Error('Salvamento financeiro não confirmado.');
 }

 async function runJob(){
  if(running||!detail())return;const j=loadJob();if(!j||j.path!==location.pathname)return;running=true;
  const button=document.getElementById('ocs-nf-add');if(button)button.disabled=true;
  try{
   await wait(()=>find(links.control)&&find(links.discount)&&find(links.due));
   validateJob(j);
   if(j.downloadOnly){if(!j.steps.every(matches)||!existing(j))throw Error('Cobrança existente não confirmada; nenhum boleto será emitido.');const row=await awaitCharge(j);await downloadCharge(row,j);clearJob();batchReport(j.batchId,true,'Download concluído: '+filename(j.fileName));return;}
   while(j.index<j.steps.length){
    const step=j.steps[j.index];validateJob(j);
    if(j.pending){
     await wait(()=>matches(step));
     await wait(()=>![...document.forms].some(f=>f.getClientRects().length&&f.innerText.toLowerCase().includes(fieldLabel[step.key].toLowerCase())&&[...f.querySelectorAll('button,input[type=submit]')].some(b=>/salvar/i.test(b.innerText||b.value||''))));
     j.pending=false;j.index++;storeJob(j);continue;
    }
    if(matches(step)){j.index++;storeJob(j);continue;}
    if(activeCharges(j.generate).length)throw Error('Cobrança existente: alterações bloqueadas.');
    j.pending=true;storeJob(j);await openField(step.key,step.value,true);
   }
   validateJob(j);if(!j.steps.every(matches))throw Error('Conferência final divergente.');
   if(j.fiscalFinancial){try{await fiscalFinancial(j);}catch(e){sessionStorage.setItem("ocs-fiscal-financial-retry",JSON.stringify(j));throw Error("NF salva; atualização financeira pendente: "+e.message);}}
   if(j.generate){await finishCharge(j);clearJob();if(j.batchId){batchReport(j.batchId,true,'Download concluído: '+filename(j.fileName));}else{alert('OCS: boleto conferido. Download concluído: '+filename(j.fileName));returnList();}}else{clearJob();const fiscal=GM_getValue('ocs-fiscal-pilot-0902',null);const issued=GM_getValue('ocs-fiscal-pilot-0902:issued',null);if(fiscal?.sent&&issued?.id===fiscal.id&&issued.number===j.number&&fiscal.cnpj===j.cnpj){GM_deleteValue('ocs-fiscal-pilot-0902');GM_deleteValue('ocs-fiscal-pilot-0902:issued');}alert(j.fiscalFinancial?'OCS: NF, Banco Itaú e competência conferidos. Nenhum boleto gerado.':'OCS: campos conferidos e salvos. Nenhum boleto gerado.');if(j.fiscalFinancial){sessionStorage.removeItem('ocs-fiscal-financial-retry');location.reload();}else returnList();}
  }catch(e){clearJob();if(j.batchId)batchReport(j.batchId,false,e.message);else alert('OCS: '+(/^(Boleto confirmado|Cobrança enviada)/.test(e.message)?e.message:'Automação interrompida. Confira os campos e cobranças antes de tentar novamente. '+e.message));}
  finally{running=false;const b=document.getElementById('ocs-nf-add');if(b)b.disabled=false;}
 }

 const macroURL='https://docs.google.com/spreadsheets/d/16dudiJKVhdLbuqDct06oohRnkAF9Zxh5esGIezxHqSQ/gviz/tq?gid=0&headers=1&tqx=out:csv&tq='+encodeURIComponent('select A,B,C,D');
 function csvRows(text){
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&c===','){row.push(cell);cell='';}else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}else cell+=c;}
  if(quoted)throw Error('CSV incompleto');if(cell||row.length){row.push(cell);rows.push(row);}return rows;
 }
 function macroRead(){return new Promise((resolve,reject)=>{
  if(typeof GM_xmlhttpRequest!=='function'){reject(Error('Permissão de consulta Google indisponível'));return;}
  GM_xmlhttpRequest({method:'GET',url:macroURL,anonymous:true,timeout:12000,headers:{'Cache-Control':'no-cache'},onload:r=>{try{if(r.status!==200)throw Error('HTTP '+r.status);const rows=csvRows(r.responseText.replace(/^\uFEFF/,''));if(!/atalho/i.test(rows[0]?.[0]||'')||!/prazo/i.test(rows[0]?.[3]||''))throw Error('Cabeçalho MACRO BD inválido');resolve(rows.slice(1));}catch(e){reject(e);}},onerror:()=>reject(Error('Falha de conexão')),ontimeout:()=>reject(Error('Tempo de consulta excedido'))});
 });}
 window.__ocsFiscalMacro=macroRead;
 function customerCode(){const a=[...document.querySelectorAll('a[href*="/operational/customers/"]')].filter(e=>e.getClientRects().length);const codes=[...new Set(a.map(e=>e.textContent.trim().match(/\s(\d+)$/)?.[1]).filter(Boolean))];return codes.length===1?codes[0]:null;}
 function resolveMacro(rows,code,truck){
  if(!code)return {days:truck?15:null,source:'Código do cliente não identificado. Informe o prazo manualmente.'};
  const candidates=rows.filter(r=>new RegExp('^N'+code+'[A-Z]*$','i').test((r[0]||'').trim()));
  if(!candidates.length)return {days:truck?15:7,source:'MACRO BD: N'+code+' não cadastrado. Prazo padrão: 7 dias.'};
  const parsed=candidates.map(r=>({key:r[0],days:/^\d+$/.test((r[3]||'').trim())?Number(r[3]):null,special:/\b(?:segunda|terça|terca|quarta|quinta|sexta|sábado|sabado|domingo|quinzenal|mensal|dia\s+fixo|dias\s+úteis|dias\s+uteis)\b/i.test(r[1]||'')}));
  const unique=[...new Set(parsed.map(r=>r.days))];
  if(unique.length!==1||unique[0]===null||unique[0]>3650||(!truck&&parsed.some(r=>r.special)))return {days:truck?15:null,source:'MACRO BD: '+parsed.map(r=>r.key+' ('+(r.days??'sem prazo')+' dias)').join(', ')+'. Regra ambígua/especial: confira e informe o prazo.'};
  return {days:truck?Math.max(15,unique[0]):unique[0],source:'MACRO BD: '+parsed.map(r=>r.key).join(', ')+' — '+unique[0]+' dias cadastrados.'};
 }
 async function getTerms(truck){try{return resolveMacro(await macroRead(),customerCode(),truck);}catch(e){return {days:truck?15:null,source:'MACRO BD indisponível ('+e.message+'). Confira e informe o prazo manualmente.'};}}
 function buildJob(n,path,truck,daysValue,dueValue,generate){
   if(loadJob()||running)throw Error('Já existe uma operação em andamento.');
   const v=invoice();if(location.pathname!==path||v.cnpj!==n.cnpj||v.gross!==n.gross)throw Error('Fatura mudou.');
   if(v.control!==n.number&&!/n[º°o.]?\s*de controle/i.test(v.control||''))throw Error('Número de controle existente. Revise manualmente.');
   if(n.discount&&v.discount!==0&&v.discount!==n.discount)throw Error('Desconto existente diferente. Revise manualmente.');
   if(!daysValue||!(Number.isInteger(Number(daysValue))&&Number(daysValue)>=(truck?15:0)&&Number(daysValue)<=3650)||!dueValue||dueValue<date(Number(daysValue),truck?3:null)||(truck&&new Date(dueValue+'T12:00:00').getDay()!==3))throw Error('Vencimento inválido.');
   const steps=[];if(generate){if(!paymentLink())throw Error('Forma de pagamento não identificada.');steps.push({key:'payment',value:'Boleto'});}steps.push({key:'control',value:n.number});if(n.discount)steps.push({key:'discount',value:br(n.discount)});steps.push({key:'due',value:dueValue});
   if(generate&&v.discount!==0&&v.discount!==n.discount)throw Error('Desconto existente divergente.');
   const job={path:location.pathname,generate:generate,fileName:n.fileName,started:Date.now(),cnpj:n.cnpj,gross:n.gross,number:n.number,discount:n.discount,originalDiscount:v.discount,originalControl:v.control,steps,index:0,pending:false};if(generate&&activeCharges().length&&!matches({key:'payment',value:'Boleto'}))throw Error('Já existe cobrança com outra forma de pagamento. Confira ou cancele manualmente antes de gerar boleto.');if(activeCharges(generate).length&&!steps.every(matches))throw Error('Já existe cobrança: alterações automáticas bloqueadas.');if(generate){const row=existing(job);if(row&&!steps.every(matches))throw Error('Boleto existente: não altere os campos da fatura.');if(!row&&localStorage.getItem(chargeLock()))throw Error('Emissão anterior pendente de conferência.');}return job;
 }
 window.__ocsFiscalPreflight=r=>{const v=invoice();if(v.cnpj!==r.cnpj||v.gross!==r.total||! /n[º°o.]?\s*de controle/i.test(v.control||'')||activeCharges(false).length||loadJob())throw Error('Fatura divergente, com controle ou cobrança existente.');};
 window.__ocsFiscalApply=(n,days,due)=>{if(invoice().discount!==0&&invoice().discount!==n.discount)throw Error('Desconto existente divergente. Confira manualmente.');const j=buildJob(n,location.pathname,n.cnpj==='05104748000158',days,due,false);j.fiscalFinancial=true;storeJob(j);runJob();};
 async function preview(n){
  const inv=invoice();if(n.cnpj!==inv.cnpj||Math.round(n.gross*100)!==Math.round(inv.gross*100))throw Error('CPF/CNPJ ou valor bruto divergente. Operação bloqueada.');
  const truck=inv.cnpj==='05104748000158';const path=location.pathname;const terms=await getTerms(truck);if(location.pathname!==path||invoice().cnpj!==inv.cnpj||invoice().gross!==inv.gross)throw Error('Fatura mudou durante consulta MACRO BD.');
  const panel=document.createElement('dialog');panel.dataset.ocsNf='1';panel.style.cssText='padding:24px;border:1px solid #aaa;border-radius:12px;max-width:95vw;width:440px;color:#222;background:white;z-index:2147483647';
  panel.innerHTML='<h3>OCS — Conferência da NF</h3><p data-info></p><p data-source></p><label>Prazo em dias <input type="number" min="0" max="3650" step="1" data-days></label><br><label>Vencimento <input type="date" data-date></label><hr><p>Confirme uma vez para salvar os campos em sequência.</p><label><input type="checkbox" data-generate> Gerar ou baixar boleto (altera forma de pagamento para Boleto se necessário; Cora: multa 2%, juros 1% a.m.)</label><div data-actions></div><button type="button" data-close>Fechar</button>';
  panel.querySelector('[data-info]').textContent=`NF ${n.number} | Bruto R$ ${br(n.gross)} | ISS retido R$ ${br(n.discount)} | Líquido previsto R$ ${br(n.gross-n.discount)}`;
  panel.querySelector('[data-source]').textContent=terms.source+(truck?' Regra Truck Bus: mínimo 15 dias, quarta-feira.':'');
  const days=panel.querySelector('[data-days]'),due=panel.querySelector('[data-date]');days.value=terms.days??'';days.required=true;days.min=truck?15:0;const calc=()=>{due.value=days.value&&days.checkValidity()?date(Number(days.value),truck?3:null):'';};days.addEventListener('input',calc);calc();
  const auto=document.createElement('button');auto.type='button';auto.textContent='Confirmar e aplicar tudo';const gen=panel.querySelector('[data-generate]');gen.onchange=()=>{auto.textContent=gen.checked?'Confirmar, aplicar e gerar/baixar boleto':'Confirmar e aplicar tudo';};gen.checked=!!chargeTable()&&ocsNewOptions().nfCora;gen.disabled=!chargeTable();gen.onchange();auto.style.cssText='display:block;background:#15803d;color:white;padding:10px;border:0;border-radius:5px;margin:8px 0';panel.querySelector('[data-actions]').append(auto);
  auto.onclick=()=>{try{
   const job=buildJob(n,path,truck,days.value,due.value,gen.checked);storeJob(job);panel.close();runJob();
  }catch(e){alert(e.message);}};
  panel.querySelector('[data-close]').onclick=()=>panel.close();panel.addEventListener('close',()=>panel.remove());document.body.append(panel);panel.showModal();
 }
 function choose(path,fromList){
  if(selecting||running||loadJob()||document.querySelector('dialog[data-ocs-nf]'))return;
  const f=document.createElement('input');f.type='file';f.accept='.pdf,application/pdf';f.style.display='none';document.body.append(f);
  const origin=location.href;
  f.addEventListener('cancel',()=>f.remove(),{once:true});
  f.addEventListener('change',async()=>{
   const file=f.files[0];f.remove();if(!file||selecting)return;selecting=true;
   try{
    const note=await read(file);note.fileName=file.name;
    if(location.href!==origin)throw Error('Página mudou durante leitura. Selecione novamente.');
    if(fromList){
     const u=new URL(path,location.origin);
     if(u.origin!==location.origin||!/^\/partner_area\/operational\/invoices\/[\w-]+\/?$/.test(u.pathname))throw Error('Fatura inválida.');
     sessionStorage.setItem(handoffKey,JSON.stringify({path:u.pathname,note,started:Date.now()}));
     sessionStorage.setItem(returnKey,JSON.stringify({path:u.pathname,url:origin,y:window.scrollY,started:Date.now()}));
     location.assign(u.href);
    }else{sessionStorage.removeItem(returnKey);await preview(note);}
   }catch(e){alert('OCS: '+e.message);}finally{selecting=false;}
  },{once:true});
  f.click();
 }
 function mount(){
  if(detail()){
   const options=ocsNewOptions();
   try{const retry=JSON.parse(sessionStorage.getItem('ocs-fiscal-financial-retry')||'null');if(retry?.path===location.pathname&&!document.getElementById('ocs-financial-retry')){const a=document.getElementById('ocs-nf-add');if(a){const b=document.createElement('button');b.id='ocs-financial-retry';b.type='button';b.textContent='Repetir atualização financeira';a.after(b);b.onclick=()=>{if(running||loadJob())return;try{retry.started=Date.now();validateJob(retry);if(!retry.steps.every(matches))throw Error('Fatura divergente.');storeJob(retry);runJob();}catch(e){alert(e.message);}};}}}catch(e){console.warn(e);}

   if(document.getElementById('ocs-nf-add')){document.getElementById('ocs-nf-add').hidden=!(options.enabled&&options.nfManual);return;}
   const heading=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6,div,span,strong')].find(e=>e.children.length===0&&e.textContent.trim()==='Informações da fatura');
   if(!heading||!find(links.control))return;
   const b=document.createElement('button');b.id='ocs-nf-add';b.type='button';b.textContent='+ Adicionar NF';b.style.cssText='margin-left:12px;padding:5px 10px;background:#2563eb;color:white;border:0;border-radius:5px;cursor:pointer';heading.insertAdjacentElement('afterend',b);b.hidden=!(options.enabled&&options.nfManual);
   return;
  }
  if(!listing())return;
  const options=ocsNewOptions();
  mountBatch();
  if(!options.enabled||(!options.nfBatch&&(!options.nfManual||!options.nfQuick))){document.querySelectorAll('.ocs-nf-list-add').forEach(e=>e.remove());return;}
  for(const table of document.querySelectorAll('table')){
   const heads=[...table.querySelectorAll('th')].map(x=>x.textContent.trim());
   if(!heads.some(x=>/responsável financeiro/i.test(x))||!heads.some(x=>/fatura/i.test(x)))continue;
   for(const row of table.querySelectorAll('tbody tr')){
    if(row.querySelector('.ocs-nf-list-add')||!row.cells.length)continue;
    const urls=[...new Set([...row.querySelectorAll('a[href]')].map(a=>{try{const u=new URL(a.href);return u.origin===location.origin&&/^\/partner_area\/operational\/invoices\/[\w-]+\/?$/.test(u.pathname)?u.pathname:null}catch(_){return null}}).filter(Boolean))];
    if(urls.length!==1)continue;
    const b=document.createElement('button');b.type='button';b.className='ocs-nf-list-add';b.dataset.path=urls[0];b.title='Emissão rápida com NF';b.setAttribute('aria-label','Emissão rápida com NF');b.style.cssText='display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border:1px solid #bfdbfe;border-radius:8px;background:#eff6ff;color:#1d4ed8;cursor:pointer;vertical-align:middle;flex:none;box-shadow:0 1px 2px #0001;padding:0;margin:0 5px 0 0';
    b.style.cssText='display:inline-flex!important;align-items:center;justify-content:center;width:25px;height:25px;border:1px solid #bfdbfe;border-radius:7px;background:#eff6ff;color:#2563eb;cursor:pointer;vertical-align:middle;margin-left:7px;padding:0;flex:none;opacity:1!important;visibility:visible!important';
    b.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM13 2v7h7"/><path d="m12 10-4 6h4l-1 5 5-7h-4z" fill="currentColor" stroke="none"/></svg>';
    // v0.9.41: ocultar atalho individual; preservar marcador para seleção em lote.
    b.hidden=true;b.tabIndex=-1;b.setAttribute('aria-hidden','true');b.style.setProperty('display','none','important');
    const invoice=[...row.querySelectorAll('a[href]')].find(a=>{try{return new URL(a.href).pathname===urls[0]&&/\d{2}\.\d{2}\.\d{2}\./.test(a.textContent)}catch(_){return false}});const cell=invoice?.closest('td')||row.cells[heads.findIndex(h=>/n[.º°]?\s*(da )?fatura/i.test(h))]||row.cells[1];if(invoice)invoice.after(b);else cell.append(b);
   }
  }
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('#ocs-nf-add,.ocs-nf-list-add');if(!b)return;
  e.preventDefault();e.stopPropagation();
  const options=ocsNewOptions();if(!options.enabled||!options.nfManual||(b.id!=='ocs-nf-add'&&!options.nfQuick))return;
  if(b.id==='ocs-nf-add'&&detail())choose(location.pathname,false);
  else if(listing()){const u=new URL(b.dataset.path,location.origin);u.hash='ocs-quick-nf';window.open(u.href,'_blank','noopener');}
 },true);
 async function resume(){
  if(!detail()||selecting||running)return;
  const h=getState(handoffKey);if(!h)return;
  if(h.path!==location.pathname||Date.now()-h.started>120000){sessionStorage.removeItem(handoffKey);return;}
  if(!find(links.control)||!find(links.discount)||!find(links.due))return;
  sessionStorage.removeItem(handoffKey);selecting=true;
  try{await preview(h.note);}catch(e){sessionStorage.removeItem(returnKey);alert('OCS: '+e.message);}finally{selecting=false;}
 }
 const batchPrefix='ocs-batch-0806:';
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 let batchResuming=false;
 function batchReport(id,ok,message){localStorage.setItem(batchPrefix+id+':result',JSON.stringify({ok,message}));sessionStorage.removeItem('ocs-batch-worker');}
 function quickPrompt(){if(location.hash!=='#ocs-quick-nf'||!document.getElementById('ocs-nf-add'))return;history.replaceState(history.state,'',location.pathname+location.search);const b=document.getElementById('ocs-nf-add');b.textContent='Selecionar NF — emissão rápida';b.focus();}
 async function resumeBatch(){
  if(batchResuming||running||loadJob()||!detail())return;
  const id=new URLSearchParams(location.hash.slice(1)).get('ocs-batch');if(!id)return;
  if(!find(links.control)||!find(links.discount)||!find(links.due))return;
  batchResuming=true;
  try{const raw=localStorage.getItem(batchPrefix+id);if(!raw)throw Error('Lote expirado ou já iniciado.');const data=JSON.parse(raw);if(data.path!==location.pathname||Date.now()-data.started>120000)throw Error('Fatura ou autorização inválida.');localStorage.removeItem(batchPrefix+id);history.replaceState(history.state,'',location.pathname+location.search);const j=buildJob(data.note,data.path,data.note.cnpj==='05104748000158',String(data.days),data.due,true);j.batchId=id;j.downloadOnly=!!data.downloadOnly;storeJob(j);runJob();}catch(e){batchReport(id,false,e.message);}finally{batchResuming=false;}
 }
 function selectedInvoices(){const result=[];for(const b of document.querySelectorAll('.ocs-nf-list-add')){const row=b.closest('tr');if(!row?.querySelector('input[type=checkbox]:checked'))continue;const table=row.closest('table');const heads=[...table.querySelectorAll('thead th')];const idx=heads.findIndex(h=>/responsável financeiro/i.test(h.textContent));result.push({path:b.dataset.path,name:row.cells[idx]?.innerText.trim()||row.innerText.trim().slice(0,100),row});}return [...new Map(result.map(x=>[x.path,x])).values()];}
 function mountBatch(){
  const options=ocsNewOptions();if(!options.enabled||!options.nfBatch){document.getElementById('ocs-batch-open')?.remove();return;}
  const menus=[...document.querySelectorAll('.dropdown-menu,[role="menu"]')];
  const menu=menus.find(m=>[...m.querySelectorAll('a,button,[role="menuitem"]')].some(e=>/^Exportações\s*$/i.test(e.textContent.trim().replace(/(?:chevron_right|arrow_right|keyboard_arrow_right)\s*$/i,'')))&&/Marcar como pagas/i.test(m.textContent));
  if(!menu||menu.querySelector('#ocs-batch-open'))return;
  const b=document.createElement('button');b.id='ocs-batch-open';b.type='button';b.className='dropdown-item';b.textContent='Emissão de boletos em lote';b.style.cssText='display:block;width:100%;text-align:left;white-space:nowrap;padding:9px 14px;border:0;background:transparent;color:#1d4ed8;font-weight:600;cursor:pointer';
  const exp=[...menu.querySelectorAll('a,button,[role="menuitem"]')].find(e=>/^Exportações/i.test(e.textContent.trim()));let item=exp;while(item&&item.parentElement!==menu)item=item.parentElement;if(item)item.after(b);else menu.append(b);
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const items=selectedInvoices();if(items.length<2){alert('Selecione pelo menos duas faturas.');return;}batchPanel(items);});
 }
 document.addEventListener('click',()=>{if(listing())schedule();},true);

 async function preflight(item,n){const r=await fetch(item.path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Não foi possível consultar a fatura.');const d=new DOMParser().parseFromString(await r.text(),'text/html');const t=d.body.textContent.replace(/\s+/g,' ');const c=t.match(/CPF\/CNPJ\s*([\d.\/-]+)/),g=t.match(/Subtotal\s*R\$\s*([\d.,]+)/);if(!c||!g||digits(c[1])!==n.cnpj||Math.round(money(g[1])*100)!==Math.round(n.gross*100))throw Error('CPF/CNPJ ou subtotal não conferido.');const codes=[...new Set([...d.querySelectorAll('a[href*="/operational/customers/"]')].map(a=>a.textContent.trim().match(/\s(\d+)$/)?.[1]).filter(Boolean))];const truck=n.cnpj==='05104748000158';let terms;try{terms=resolveMacro(await macroRead(),codes.length===1?codes[0]:null,truck);}catch(e){terms={days:truck?15:null,source:'MACRO BD indisponível; informe o prazo.'};}return {terms,truck};}
 function batchPanel(items){if(document.querySelector('dialog[data-ocs-batch]'))return;const p=document.createElement('dialog');p.dataset.ocsBatch='1';p.style.cssText='width:min(850px,94vw);max-height:85vh;overflow:auto;padding:24px;border:1px solid #cbd5e1;border-radius:12px;background:white;color:#172033';p.innerHTML='<h3>OCS — Emissão de boletos em lote</h3><p>Confira as notas, prazos e vencimentos. Multa 2%, juros 1% a.m. A forma de pagamento será Boleto.</p><div data-rows></div><label>Intervalo (segundos) <input data-delay type="number" min="5" max="120" value="'+ocsNewOptions().nfBatchDelay+'"></label><p data-progress></p><progress max="1" value="0" style="width:100%"></progress><div style="display:flex;gap:12px;margin-top:16px"><button data-emit disabled>Emitir boletos</button><button data-close>Fechar</button></div>';document.body.append(p);p.showModal();const skin=document.createElement('style');skin.textContent='dialog[data-ocs-batch] button{border:1px solid #cbd5e1;border-radius:7px;padding:7px 12px;background:#fff;cursor:pointer} dialog[data-ocs-batch] button[data-emit]{background:#15803d;color:white;border-color:#15803d;font-weight:600} dialog[data-ocs-batch] button:disabled{opacity:.45;cursor:not-allowed} dialog[data-ocs-batch] input:not([type=file]){border:1px solid #cbd5e1;border-radius:5px;padding:5px;max-width:100%} dialog[data-ocs-batch] progress{accent-color:#15803d;height:12px}';p.append(skin);const emit=p.querySelector('[data-emit]'),close=p.querySelector('[data-close]'),progress=p.querySelector('progress'),status=p.querySelector('[data-progress]');let busy=false;const valid=x=>x.note&&x.ready&&x.days.value!==''&&x.days.checkValidity()&&x.due.value&&x.due.value>=date(Number(x.days.value),x.truck?3:null)&&(!x.truck||new Date(x.due.value+'T12:00:00').getDay()===3);const refresh=()=>{emit.disabled=busy||!items.every(valid);status.textContent=items.filter(valid).length+' / '+items.length+' notas prontas';};
 for(const x of items){const row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:minmax(140px,1fr) 44px 80px 145px;gap:10px;align-items:center;padding:12px 0;border-bottom:1px solid #ddd';row.innerHTML='<div><strong></strong><div data-status style="font-size:12px"></div></div><button title="Anexar NF" style="font-size:20px">📎</button><input type="number" min="0" max="3650" step="1" placeholder="Dias" disabled><input type="date" disabled><input type="file" accept=".pdf,application/pdf" hidden>';row.querySelector('strong').textContent=x.name;x.status=row.querySelector('[data-status]');x.status.textContent='Aguardando NF';x.attach=row.querySelector('button');x.days=row.querySelector('input[type=number]');x.due=row.querySelector('input[type=date]');const f=row.querySelector('input[type=file]');x.attach.onclick=()=>f.click();x.days.oninput=()=>{x.due.value=x.days.value!==''&&x.days.checkValidity()?date(Number(x.days.value),x.truck?3:null):'';refresh();};x.due.oninput=refresh;f.onchange=async()=>{const file=f.files[0];f.value='';if(!file||busy)return;x.ready=false;x.note=null;x.attach.disabled=true;x.attach.style.color='';x.days.disabled=x.due.disabled=true;x.status.textContent='Lendo e conferindo NF…';refresh();try{const n=await read(file);n.fileName=file.name;const {terms,truck}=await preflight(x,n);x.note=n;x.truck=truck;x.ready=true;x.days.min=truck?15:0;x.days.value=terms.days??'';x.days.disabled=x.due.disabled=false;x.days.oninput();x.attach.style.cssText='font-size:20px;background:#dcfce7;color:#15803d;border:1px solid #86efac;border-radius:6px';x.status.textContent=`NF ${n.number} • R$ ${br(n.gross-n.discount)} • ${terms.source}`;}catch(e){x.status.textContent=e.message;}finally{x.attach.disabled=false;refresh();}};p.querySelector('[data-rows]').append(row);}
 close.onclick=()=>{if(!busy)p.close();};p.addEventListener('cancel',e=>{if(busy)e.preventDefault();});p.addEventListener('close',()=>p.remove());refresh();emit.onclick=async()=>{const delay=p.querySelector('[data-delay]');if(busy||!items.every(valid)||!delay.checkValidity())return;const seconds=Number(delay.value);const worker=window.open('about:blank','ocsBatchWorker806');if(!worker){alert('Permita a abertura de novas guias.');return;}busy=true;emit.disabled=close.disabled=delay.disabled=true;for(const x of items)x.attach.disabled=x.days.disabled=x.due.disabled=true;progress.max=items.length;let done=0;try{for(const x of items){if(worker.closed)throw Error('Guia de emissão fechada.');const id=crypto.randomUUID();const key=batchPrefix+id;localStorage.setItem(key,JSON.stringify({path:x.path,note:x.note,days:Number(x.days.value),due:x.due.value,started:Date.now()}));x.status.textContent='Emitindo / aguardando Cora…';worker.location.href=x.path+'#ocs-batch='+id;let result;try{const until=Date.now()+480000;while(Date.now()<until&&!worker.closed){const raw=localStorage.getItem(key+':result');if(raw){result=JSON.parse(raw);break;}await sleep(1000);}}finally{localStorage.removeItem(key);localStorage.removeItem(key+':result');}if(!result){x.status.textContent='Situação desconhecida — confira a fatura';throw Error('Lote interrompido: emissão sem confirmação.');}x.status.textContent=result.message;x.status.style.color=result.ok?'#15803d':'#b91c1c';if(!result.ok){if(/^Boleto confirmado; falha apenas no download:/.test(result.message)){const retry=document.createElement('button');retry.type='button';retry.textContent='Baixar novamente';x.status.after(retry);retry.onclick=async()=>{retry.disabled=true;const w=window.open('about:blank','ocsBatchRetry808');if(!w){retry.disabled=false;return;}const rid=crypto.randomUUID(),rk=batchPrefix+rid;localStorage.setItem(rk,JSON.stringify({path:x.path,note:x.note,days:Number(x.days.value),due:x.due.value,started:Date.now(),downloadOnly:true}));w.location.href=x.path+'#ocs-batch='+rid;try{const until=Date.now()+480000;while(Date.now()<until&&!w.closed){const raw=localStorage.getItem(rk+':result');if(raw){const r=JSON.parse(raw);x.status.textContent=r.message;x.status.style.color=r.ok?'#15803d':'#b91c1c';if(r.ok){retry.remove();w.close();progress.value=++done;status.textContent=done+' / '+items.length+' downloads concluídos; demais faturas não processadas.';}return;}await sleep(1000);}x.status.textContent='Download sem confirmação; confira manualmente.';}finally{localStorage.removeItem(rk);localStorage.removeItem(rk+':result');retry.disabled=false;}};}throw Error('Lote interrompido para conferência.');}done++;progress.value=done;status.textContent=done+' / '+items.length+' downloads concluídos';if(done<items.length)await sleep(seconds*1000);}status.textContent='Lote concluído: '+done+' downloads concluídos.';worker.close();}catch(e){status.textContent=e.message+' ('+done+'/'+items.length+' concluídos).';}finally{busy=false;close.disabled=false;}};
 }
 document.addEventListener('change',e=>{if(listing()&&e.target.matches('input[type=checkbox]'))schedule();});
 let scheduled=false;
 function schedule(){if(scheduled)return;scheduled=true;setTimeout(()=>{scheduled=false;mount();resume();if(detail()){resumeBatch();quickPrompt();runJob();}if(listing()){const r=getState('ocs-nf-scroll-0804');if(r?.url===location.href){sessionStorage.removeItem('ocs-nf-scroll-0804');window.scrollTo(0,r.y||0);}}},180);}
 const observer=new MutationObserver(()=>{if(detail()||listing())schedule();});
 observer.observe(document.body||document.documentElement,{childList:true,subtree:true});
 ocsOnPageUpdate(schedule);
 schedule();
})();

fiscalPilot();
}

// v0.9.33 — piloto de gerenciamento MACRO BD, sem gravação até autorização.
(function(){
 if(location.hostname!=='app.cacambasonline.com')return;
 const apiURL='https://script.google.com/macros/s/AKfycbzhqXJyHJ9I0j_GGtnbKmsEL7LhCyIJNqEKeKmSRz7C107oYQ05vfUxdmbd6Pb6CwZt/exec';
 const tokenKey='ocs-macro-api-token';
 function api(action,data={},token=GM_getValue(tokenKey,'')){
 return new Promise((resolve,reject)=>{if(!token)return reject(Error('Configure a chave TOKEN primeiro.'));
 GM_xmlhttpRequest({method:'POST',url:apiURL,headers:{'Content-Type':'text/plain;charset=UTF-8'},data:JSON.stringify({...data,action,token}),timeout:25000,onload:r=>{try{if(r.status!==200)throw Error('HTTP '+r.status);let v;try{v=JSON.parse(r.responseText)}catch(_){throw Error('Google não retornou JSON. Confira login e acesso Apenas eu.');}if(v.ok!==true)throw Error(v.error||'API recusou a operação');resolve(v);}catch(e){reject(e);}},onerror:()=>reject(Error('Falha de conexão com API')),ontimeout:()=>reject(Error('Tempo excedido. Consulte o registro antes de repetir uma gravação.'))});});
 }
 const clean=s=>String(s||'').trim();
 const detail=()=>/^\/partner_area\/operational\/invoices\/[\w-]+\/?$/.test(location.pathname);

 const customerBase='/partner_area/operational/customers';
 async function customerDoc(url){const r=await fetch(url,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok||new URL(r.url).origin!==location.origin||!new URL(r.url).pathname.startsWith(customerBase))throw Error('Consulta de clientes não confirmada.');return new DOMParser().parseFromString(await r.text(),'text/html');}
 async function customerForm(path){const doc=await customerDoc(path+'/edit');const found=[...doc.querySelectorAll('input[name="customer[person_attributes][full_name]"]')].filter(el=>el.id==='customer_person_attributes_full_name'&&el.form&&el.type==='text'&&!el.disabled&&!el.readOnly);if(found.length!==1)throw Error('Campo Razão Social não identificado de forma única.');const el=found[0],f=el.form;const target=new URL(f.getAttribute('action')||'',location.origin);const fd=new FormData(f);if(target.origin!==location.origin||target.pathname!==path||f.method.toLowerCase()!=='post'||!['patch','put'].includes(String(fd.get('_method')).toLowerCase())||!fd.get('authenticity_token')||[...fd.values()].some(v=>typeof v!=='string'))throw Error('Formulário de cadastro não reconhecido; nenhuma alteração enviada.');return {el,fd,target,form:f};}
 async function macroDraft(){
 const model=(await api('read',{code:'N0000'})).macro;if(!model||!clean(model[1]))throw Error('Modelo N0000 não encontrado.');
 const live=document.body.innerText.match(/CPF\s*\/\s*CNPJ\s*:?\s*([\d.\/-]+)/i)?.[1];if(!live)throw Error('CPF/CNPJ da fatura não identificado.');
 const link=document.querySelector('a[title="Download Fatura do Cliente"]');if(!link)throw Error('Link nativo do PDF não encontrado.');
 const url=new URL(link.href,location.href);if(url.origin!==location.origin||!url.pathname.startsWith('/partner_area/templates/')||!url.pathname.endsWith('/generate')||url.searchParams.get('target_id')!==location.pathname.split('/').filter(Boolean).pop())throw Error('Link de geração não corresponde à fatura.');
 const res=await fetch(url.href,{credentials:'same-origin',cache:'no-store',headers:{'X-Requested-With':'XMLHttpRequest','Accept':'application/pdf, */*; q=0.01'},signal:AbortSignal.timeout(30000)});if(!res.ok)throw Error('PDF: HTTP '+res.status);
 const raw=new Uint8Array(await res.arrayBuffer());
 const decodeInvoicePdf=(raw)=>{
   const signature=b=>b.length>=5&&b[0]===37&&b[1]===80&&b[2]===68&&b[3]===70&&b[4]===45;
   if(signature(raw))return {bytes:raw,format:'binário'};
   let text=new TextDecoder().decode(raw).trim();
   if(text.startsWith('"')){try{const parsed=JSON.parse(text);if(typeof parsed==='string')text=parsed;}catch{}}
   text=text.replace(/^data:application\/pdf;base64,/i,'').replace(/\s/g,'').replace(/-/g,'+').replace(/_/g,'/');
   if(!text.startsWith('JVBERi0')||!/^[A-Za-z0-9+/]+={0,2}$/.test(text)||text.length%4===1)throw Error('Formato não reconhecido');
   const decoded=atob(text.padEnd(Math.ceil(text.length/4)*4,'='));
   const bytes=Uint8Array.from(decoded,c=>c.charCodeAt(0));
   if(!signature(bytes))throw Error('Assinatura inválida após decodificação');
   return {bytes,format:'Base64'};
 };
 let decoded;try{decoded=decodeInvoicePdf(raw);}catch(err){throw Error('PDF não reconhecido: HTTP '+res.status+' | '+(res.headers.get('content-type')||'sem tipo')+' | '+raw.length+' bytes | início hex: '+Array.from(raw.slice(0,12),b=>b.toString(16).padStart(2,'0')).join(' ')+' | '+err.message);}
 const {bytes,format}=decoded;


 const lib=globalThis.pdfjsLib;lib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';const pdf=await lib.getDocument({data:bytes,isEvalSupported:false}).promise;let t='';try{for(let i=1;i<=pdf.numPages;i++)t+=(await (await pdf.getPage(i)).getTextContent()).items.map(x=>x.str).join(' ')+' ';}finally{await pdf.destroy();}t=t.replace(/\s+/g,' ');
 const c=t.match(/CPF\s*\/\s*CNPJ\s*:\s*([\d.\/-]+)/i)?.[1];if(!c||c.replace(/\D/g,'')!==live.replace(/\D/g,''))throw Error('CNPJ do PDF divergente.');
 const num=v=>Number(v.replace(/\./g,'').replace(',','.'));
 const q=t.match(/Qtd Caçambas\s+Valor Caçambas\s+Qtd Itens Simples\s+Valor Itens Simples\s+([\d.,]+)\s+R\$\s*([\d.,]+)\s+([\d.,]+)\s+R\$\s*([\d.,]+)/i)||t.match(/Qtd Caçambas\s+([\d.,]+)\s+Valor Caçambas\s+R\$\s*([\d.,]+)\s+Qtd Itens Simples\s+([\d.,]+)\s+Valor Itens Simples\s+R\$\s*([\d.,]+)/i);if(!q)throw Error('Totalizadores da fatura não reconhecidos.');
 const qty=num(q[1]),caTotal=num(q[2]),extraQty=num(q[3]),extraTotal=num(q[4]),total=caTotal+extraTotal;
 const orders=[...t.matchAll(/Pedido\s+[\w.]+:\s*(.*?)\s+R\$\s*([\d.,]+)/gi)];const addresses=[...new Set(orders.map(m=>m[1].trim()))];const addr=addresses[0];if(!addr)throw Error('Endereço da obra não reconhecido.');
 const items=[...t.matchAll(/Caçamba\s+(?:GG-[\w-]+\s+)?(?=\d+(?:[.,]\d+)?\s*m[³3])(?:(?!Caçamba\s|Desconto|Pedido\s+[\w.]+:).)*?([\d]+,\d{2})\s+R\$\s*([\d.,]+)\s+R\$\s*([\d.,]+)/gi)];if(!items.length||items.reduce((n,m)=>n+num(m[1]),0)!==qty||Math.round(items.reduce((n,m)=>n+num(m[3]),0)*100)!==Math.round(caTotal*100))throw Error('Itens individuais não conferem com totalizador.');

 const prices=[...new Set(items.map(m=>num(m[2])))];if(prices.length!==1||!Number.isFinite(prices[0])||prices[0]<=0)throw Error('Mais de um valor unitário ou valor inválido; preencha manualmente.');
 const normalize=v=>v.replace(/(,\s*)0+(\d+)(?=\s*(?:[,;]|\s+-|$))/g,'$1$2');
 const used=[...new Set(items.map(m=>normalize(orders.findLast(o=>o.index<m.index)?.[1]?.trim()||'')))];if(used.length!==1||!used[0])throw Error('Endereços de prestação divergentes; preencha manualmente.');
 const price=prices[0],days=Number(model[3]);let desc=String(model[1]);
 const slot=/(QUANTIDADE\s*\()\s*[\d.,]*\s*(\)\s*VIAGEM(?:\(NS\)|NS|S)?\s+DE\s+ENTULHO\s*)\([^()]*\)(\s*,?\s*VALOR UNIT[ÁA]RIO\s*R\$\s*)[\d.,]*/gi;
 if([...desc.matchAll(slot)].length!==1)throw Error('Estrutura do N0000 não reconhecida; preencha manualmente.');
 desc=desc.replace(slot,(_,a,b,c)=>a+b+'('+used[0]+')'+c+price.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}));
 return {desc,price,days:clean(model[3])&&Number.isInteger(days)&&days>=0&&days<=365?days:''};
 }
 function open(a){
 if(document.getElementById('ocs-macro-manager'))return;
 let name=clean(a.textContent),code=name.match(/\s(\d{4})$/)?.[1]||'';
 const d=document.createElement('dialog');d.id='ocs-macro-manager';d.style.cssText='width:min(680px,94vw);max-height:85vh;overflow:auto;padding:20px;border:0;border-radius:4px;background:white;color:#333;box-shadow:0 8px 28px #0003';
 d.innerHTML=`<h3>OCS — Gerenciar MACRO BD</h3><strong data-name></strong><p data-status role="status">Consultando MACRO BD…</p><label> Código do cliente <input data-code readonly style="width:90px"></label> <button type="button" data-generate>Gerar código</button><hr><label>Macros cadastrados <select data-list style="width:100%"></select></label><p><label>Atalho <input data-key maxlength="12"></label></p><label style="display:block">Descrição fiscal<textarea data-desc rows="7" style="width:100%"></textarea></label><p><label>Valor unitário <input data-price style="width:110px"></label> <label>Prazo (dias) <input data-days type="number" min="0" max="3650" style="width:85px"></label></p><button type="button" data-new>Novo macro</button> <button type="button" data-copy>Copiar dados</button> <button type="button" data-save disabled>Salvar no MACRO BD</button> <button type="button" data-config>Configurar API</button> <button type="button" data-close>Fechar</button><p style="font-size:12px">Gravação autenticada. Código validado e reservado exclusivamente na MACRO BD.</p>`;
 const skin=document.createElement('style');skin.textContent="#ocs-macro-manager{font-family:inherit;font-size:inherit;color:#333;box-sizing:border-box}#ocs-macro-manager h3{font-size:1.15em;font-weight:500;margin:0 0 12px}#ocs-macro-manager label{display:inline-block;font-weight:400;color:#777;margin:5px 0}#ocs-macro-manager input,#ocs-macro-manager select,#ocs-macro-manager textarea{box-sizing:border-box;border:0;border-bottom:1px solid #aaa;border-radius:0;padding:7px 4px;background:transparent;color:#333;font:inherit;outline:none}#ocs-macro-manager input:focus,#ocs-macro-manager select:focus,#ocs-macro-manager textarea:focus{border-bottom:2px solid #1684d5}#ocs-macro-manager textarea{resize:vertical}#ocs-macro-manager button{font:inherit;font-size:.85em;text-transform:uppercase;font-weight:500;border:0;border-radius:3px;padding:9px 12px;margin:3px 0;background:#fff;color:#1769aa;cursor:pointer}#ocs-macro-manager button:hover{background:#eee}#ocs-macro-manager button[data-save],#ocs-macro-manager button[data-generate]{background:#32140f;color:white;box-shadow:0 2px 4px #0003}#ocs-macro-manager button[data-save]:hover,#ocs-macro-manager button[data-generate]:hover{background:#502820}#ocs-macro-manager button:disabled{opacity:.45;cursor:not-allowed}#ocs-macro-manager [data-status]{background:#f5f5f5;padding:10px;border-radius:2px}#ocs-macro-manager::backdrop{background:#0005}";d.append(skin);
 document.body.append(d);const q=s=>d.querySelector('[data-'+s+']');q('name').textContent=name;q('code').value=code;let rows=[],snapshot=null,busy=false;
 const lock=v=>{busy=v;for(const e of d.querySelectorAll("button,input,select,textarea"))e.disabled=v; q("save").disabled=v||!code||!GM_getValue(tokenKey,"");};
 d.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
 const fill=r=>{snapshot=r||null;q('key').readOnly=!!r;q('key').value=r?.[0]||('N'+code);q('desc').value=r?.[1]||'';q('price').value=r?.[2]||'';q('days').value=r?.[3]||'';};
 q('close').onclick=()=>d.close();d.addEventListener('close',()=>d.remove());q('new').onclick=async()=>{q('list').value='';fill(null);if(!code){q('status').textContent='Gere o código primeiro.';return;}lock(true);try{const draft=await macroDraft();q('desc').value=draft.desc;q('price').value=draft.price;q('days').value=draft.days;q('status').textContent='Rascunho N0000 — confira antes de salvar.';}catch(e){q('status').textContent='Rascunho manual: '+e.message;}finally{lock(false);}};q('list').onchange=()=>fill(q('list').value===''?null:rows[Number(q('list').value)]);q('generate').onclick=async()=>{if(busy)return;if(code){q('status').textContent='Cliente já possui código '+code+'. Preservado.';return;}lock(true);try{if(!GM_getValue(tokenKey,''))throw Error('Configure a API primeiro.');const u=new URL(a.href,location.origin);const path=u.pathname.replace(/\/edit\/?$|\/$/g,'');if(u.origin!==location.origin||!/^\/partner_area\/operational\/customers\/[\w-]+$/.test(path))throw Error('Cadastro do cliente não identificado.');const original=await customerForm(path);if(clean(original.el.value)!==name||/\s\d{4}$/.test(clean(original.el.value)))throw Error('Nome divergente ou código existente.');let candidate='';for(let i=0;i<25;i++){const c=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000);q('status').textContent='Consultando e reservando código '+c+' na MACRO BD…';const res=await api('reserve',{code:c,customer:path});if(res.reserved===true){candidate=c;break;}if(res.reserved!==false)throw Error('API não confirmou a reserva. Confira a versão da implantação.');}if(!candidate)throw Error('Nenhum código confirmado nesta tentativa.');if(!confirm('Adicionar código '+candidate+' ao cadastro de '+name+'? A reserva permanece mesmo se cancelar.')){q('status').textContent='Cancelado; cadastro preservado.';return;}const fresh=await customerForm(path);if(clean(fresh.el.value)!==name)throw Error('Cadastro alterado; operação cancelada.');const next=name+' '+candidate;fresh.fd.set(fresh.el.name,next);const response=await fetch(fresh.target,{method:'POST',credentials:'same-origin',body:new URLSearchParams(fresh.fd),signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('Gravação não confirmada; confira o cadastro antes de repetir.');const check=await customerForm(path);if(clean(check.el.value)!==next)throw Error('Gravação não conferida; confira o cadastro manualmente.');code=candidate;name=next;a.textContent=next;q('name').textContent=next;q('code').value=code;fill(null);q('status').textContent='Código '+code+' salvo e conferido. Preparando descrição N0000…';try{const draft=await macroDraft();q('desc').value=draft.desc;q('price').value=draft.price;q('days').value=draft.days;q('status').textContent='Código '+code+' salvo e conferido. Rascunho N0000 preenchido; confira endereço, valor e prazo antes de salvar o macro.';}catch(err){q('status').textContent='Código '+code+' salvo e conferido. Rascunho pendente: '+err.message;}}catch(e){q('status').textContent=e.message;}finally{lock(false);}};q('copy').onclick=async()=>{try{await navigator.clipboard.writeText(['key','desc','price','days'].map(k=>q(k).value).join('\t'));q('status').textContent='Rascunho copiado.';}catch(e){q('status').textContent='Não foi possível copiar.';}};q('config').onclick=async()=>{const token=prompt('Cole a chave TOKEN das propriedades do Apps Script (não compartilhe).');if(!token)return;lock(true);try{await api('ping',{},token.trim());GM_setValue(tokenKey,token.trim());q('status').textContent='API autenticada com sucesso.';}catch(e){q('status').textContent=e.message;}finally{lock(false);}};
 q('save').onclick=async()=>{if(busy||!code)return;const key=q('key').value.trim().toUpperCase(),description=q('desc').value.trim(),price=Number(q('price').value.trim().replace(/,(?=\d{1,2}$)/,'.')),days=Number(q('days').value);if(!new RegExp('^N'+code+'[A-Z]*$').test(key)||!description||!Number.isFinite(price)||price<=0||!q('days').value.trim()||!Number.isInteger(days)||days<0||days>365){q('status').textContent='Confira atalho, descrição, valor e prazo.';return;}if(!confirm('Salvar '+key+' no MACRO BD?'))return;lock(true);try{const current=(await api('read',{code:key})).macro;if(snapshot){if(!current||String(current[0]).trim()!==String(snapshot[0]).trim()||String(current[1]).trim()!==String(snapshot[1]).trim()||Number(String(snapshot[2]).replace(',','.'))!==Number(current[2])||Number(snapshot[3])!==Number(current[3]))throw Error('Registro alterado ou divergente. Feche e consulte novamente.');}else if(current)throw Error('Atalho já existe. Selecione o registro para editar.');const result=await api(snapshot?'update':'create',{code:key,description,price,days,expected:current});const check=(await api('read',{code:key})).macro;if(JSON.stringify(check)!==JSON.stringify(result.macro)||!check||check[0]!==key||check[1]!==description||Number(check[2])!==price||Number(check[3])!==days)throw Error('Gravação não confirmada. Consulte novamente.');const i=rows.findIndex(r=>r[0]===key);if(i<0){rows.push(check);q('list').append(new Option(key,String(rows.length-1)));q('list').value=String(rows.length-1);}else{rows[i]=check;q('list').value=String(i);}fill(check);q('status').textContent='Macro '+key+' salvo e conferido.';}catch(e){q('status').textContent=e.message;}finally{lock(false);}};
 d.showModal();lock(true);
 (async()=>{try{if(typeof window.__ocsFiscalMacro!=='function')throw Error('Consulta MACRO BD indisponível');const all=await window.__ocsFiscalMacro();rows=code?all.filter(r=>new RegExp('^N'+code+'[A-Z]*$','i').test(clean(r[0]))):[];if(!d.isConnected)return;q('list').append(new Option('Novo macro',''));rows.forEach((r,i)=>q('list').append(new Option(r[0],String(i))));if(rows.length){q('list').value='0';fill(rows[0]);}else fill(null);q('status').textContent=rows.length+' macro(s) localizado(s). Configure a API para gravar.';}catch(e){q('status').textContent=e.message;}finally{lock(false);}})();
 }
 function mount(){
   if(!detail()||!ocsNewOptions().enabled){
     document.querySelectorAll('[data-ocs-macro-button],#ocs-invoice-terms').forEach(el=>el.remove());
     return;
   }
   const links=[...document.querySelectorAll('a[href*="/operational/customers/"]')].filter(a=>a.getClientRects().length);
   const a=links.length===1?links[0]:links.find(a=>/responsável financeiro/i.test(a.parentElement?.parentElement?.textContent||''));
   if(!a||a.parentElement.querySelector('[data-ocs-macro-button]'))return;
   if(!document.getElementById('ocs-macro-button-css')){
     const css=document.createElement('style');
     css.id='ocs-macro-button-css';
     css.textContent=`
       button[data-ocs-macro-button] {
         display:inline-flex;
         align-items:center;
         justify-content:center;
         gap:.35em;
         margin-inline-start:.4em;
         padding:.28em .65em;
         min-height:24px;
         vertical-align:middle;
         white-space:nowrap;
         font:inherit;
         font-weight:600;
         line-height:1.25;
         text-transform:none;
         border:1px solid var(--ocs-macro-border,#cfdae3);
         border-radius:var(--ocs-macro-radius,.55rem);
         background:var(--ocs-macro-background,#eff5fa);
         color:var(--ocs-macro-accent,#284a66);
         box-shadow:none;
         cursor:pointer;
       }
       button[data-ocs-macro-button]:hover {
         background:var(--ocs-macro-hover,#e3edf5);
         border-color:currentColor;
       }
       button[data-ocs-macro-button]:focus-visible {
         outline:2px solid var(--ocs-macro-accent,#284a66);
         outline-offset:2px;
       }
       button[data-ocs-macro-button] svg {width:1em;height:1em;flex:none}
     `;
     document.head.appendChild(css);
   }
   const b=document.createElement('button');
   b.type='button';
   b.dataset.ocsMacroButton='1';
   b.setAttribute('aria-label','Gerenciar MACRO BD');
   b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><ellipse cx="12" cy="5.5" rx="7" ry="2.75"/><path d="M5 5.5v13a7 2.75 0 0 0 14 0v-13M5 12a7 2.75 0 0 0 14 0"/></svg><span>MACRO BD</span>';
   b.onclick=e=>{e.preventDefault();e.stopPropagation();if(detail()&&ocsNewOptions().enabled)open(a);};
   a.after(b);
 }
 let pending=false;const schedule=()=>{if(pending)return;pending=true;setTimeout(()=>{pending=false;mount();},180);};new MutationObserver(()=>{if(detail())schedule()}).observe(document.documentElement,{childList:true,subtree:true});ocsOnPageUpdate(schedule);schedule();
 // v0.9.46 — prazo opcional no novo pedido; gravação somente após confirmação do pedido.
 const orderBase='/partner_area/operational/orders';
 const direct=()=>location.pathname===customerBase+'/new';
 const newPage=()=>direct()||location.pathname===orderBase+'/new';
 const editPage=()=>/^\/partner_area\/operational\/customers\/[\w-]+\/edit\/?$/.test(location.pathname);
 const termsPattern=()=>/\bPrazo\s+de\s+(?:faturamento\s*:\s*\d+\s*dias?\b|medi[cç][aã]o\s*:\s*(?:mensal|quinzenal|semanal|por\s+pedido)\b)/gi;
 function parseTerms(note){const t=String(note||'');const m=t.match(/\bPrazo\s+de\s+medi[cç][aã]o\s*:\s*(mensal|quinzenal|semanal|por\s+pedido)\b/i)?.[1];return {days:t.match(/\bPrazo\s+de\s+faturamento\s*:\s*(\d+)\s*dias?\b/i)?.[1]||'',measurement:['Mensal','Quinzenal','Semanal','Por pedido'].find(x=>norm(x)===norm(m||''))||''};}
 function noteField(root){
   const areas=[...root.querySelectorAll('textarea')];
   const labels=[...root.querySelectorAll('label')].filter(l=>norm(l.textContent).replace(/\s*\*\s*$/,'')==='informacoes adicionais');
   for(const l of labels){const linked=l.control|| (l.htmlFor?root.querySelector('#'+CSS.escape(l.htmlFor)):null);if(linked?.matches('textarea'))return linked;const nearby=l.parentElement?.querySelectorAll('textarea');if(nearby?.length===1)return nearby[0];}
   const hits=areas.filter(t=>/additional|information|observation|notes/i.test(t.name+' '+t.id));
   const exact=hits.filter(t=>/additional|information/i.test(t.name+' '+t.id));if(exact.length===1)return exact[0];return hits.length===1?hits[0]:null;
 }
 const termsLine=(days,measurement)=>[days!==''?'Prazo de faturamento: '+days+' dias':'',measurement?'Prazo de medição: '+measurement:''].filter(Boolean).join(' | ');
 function mergeTerms(old,days,measurement){const line=termsLine(days,measurement);const rest=String(old).split('\n').map(row=>{if(!termsPattern().test(row))return row;return row.replace(termsPattern(),'').replace(/^\s*\|\s*|\s*\|\s*$/g,'').replace(/\|\s*\|/g,'|').trim();}).filter((row,i,arr)=>row!==''||i>0&&i<arr.length-1).join('\n').trimEnd();return [rest,line].filter(Boolean).join('\n');}
 function saveTerms(f,days,measurement){const note=noteField(f.form);if(!note)throw Error('Campo Informações Adicionais não localizado de forma única.');const next=mergeTerms(note.value,days,measurement);if(next===note.value)return;Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(note,next);note.dispatchEvent(new Event('input',{bubbles:true}));note.dispatchEvent(new Event('change',{bubbles:true}));}
 const pendingKey='ocs-new-order-macro-v1';
 const norm=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const visible=e=>e&&!e.disabled&&e.getClientRects().length;
 function field(root,labels){
   const hits=[...root.querySelectorAll('label')].filter(l=>labels.includes(norm(l.textContent).replace(/\s*\*\s*$/,''))).map(l=>l.control||root.querySelector(l.htmlFor?'#'+CSS.escape(l.htmlFor):'__none__')||l.parentElement.querySelector('input,select,textarea')).filter(visible);
   const unique=[...new Set(hits)];return unique.length===1?unique[0]:null;
 }
 function orderFields(){
   const name=field(document,['nome completo','razao social']);if(!name||!name.form)return null;
   const form=name.form, billing=field(form,['forma de cobranca']);if(!billing)return null;
   return {name,form,billing};
 }
 function isBilling(e){return norm(e.selectedOptions?.[0]?.textContent||e.value)==='via faturamento';}
 function mountOrder(){
   if(!ocsNewOptions().enabled||(!newPage()&&!editPage())){
     document.getElementById('ocs-order-term')?.remove();
     return;
   }
   const f=orderFields();if(!f)return;
   if(!document.getElementById('ocs-native-terms-style')){const style=document.createElement('style');style.id='ocs-native-terms-style';style.textContent='#ocs-order-term{width:100%!important;max-width:100%!important;min-width:0!important;flex:0 0 100%!important;clear:both;float:none!important;padding:8px 4px!important;overflow:visible!important}#ocs-order-term label{position:static!important;transform:none!important;display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:3px;font:inherit;color:#777;font-size:.9em;min-width:96px!important;width:auto!important;max-width:none!important;flex:0 0 auto!important;overflow:visible!important;white-space:nowrap!important;text-indent:0!important;margin:0!important;padding:0!important}#ocs-order-term input,#ocs-order-term select{position:static!important;transform:none!important;display:block!important;font:inherit;color:#333;background:transparent;border:0;border-bottom:1px solid #aaa;border-radius:0;padding:7px 6px!important;box-sizing:border-box;outline:none;max-width:none!important;text-indent:0!important;margin:0!important;text-align:left!important}#ocs-order-term input:focus,#ocs-order-term select:focus{border-bottom:2px solid #1684d5}#ocs-order-days{width:100px!important;min-width:100px!important}#ocs-direct-price{width:115px!important}#ocs-measurement{width:120px!important;min-width:120px!important}';document.head.append(style);}
   let wrap=document.getElementById('ocs-order-term');
   const identity=clean(f.name.value);
   if(wrap&&(wrap._ocsName!==f.name||wrap._ocsIdentity!==identity)){wrap.remove();wrap=null;}
   if(!wrap){wrap=document.createElement('div');wrap._ocsName=f.name;wrap._ocsIdentity=identity;wrap.id='ocs-order-term';wrap.style.cssText='padding:8px 0;display:flex;gap:12px;flex-wrap:wrap;align-items:end;flex:0 0 100%;min-width:220px;box-sizing:border-box';wrap.innerHTML='<label style="display:grid;flex:1;min-width:85px">Prazo (dias)<input id="ocs-order-days" type="number" min="0" max="365" step="1" placeholder="" style="width:100%"></label>'+(direct()?'<label style="display:grid;flex:1;min-width:95px">Valor unit. (R$)<input id="ocs-direct-price" inputmode="decimal" placeholder="350,00" style="width:100%"></label>':'')+'<label style="display:grid;flex:1;min-width:100px">Medição<select id="ocs-measurement"><option value="">Selecione</option><option>Mensal</option><option>Quinzenal</option><option>Semanal</option><option>Por pedido</option></select></label>';f.billing.parentElement.after(wrap);const saved=parseTerms(noteField(f.form)?.value);wrap.querySelector('#ocs-order-days').value=saved.days;wrap.querySelector('#ocs-measurement').value=saved.measurement;
   const daysInput=wrap.querySelector('#ocs-order-days'), measureInput=wrap.querySelector('#ocs-measurement');
   let touched=false;
   const preview=()=>{if(!isBilling(f.billing))return;try{const d=daysInput.value;if(daysInput.validity.badInput||d!==''&&(!/^\d+$/.test(d)||Number(d)>365))return;saveTerms(f,d,measureInput.value);}catch(err){wrap.title=err.message;alert('OCS: '+err.message);}};
   daysInput.addEventListener('input',()=>{touched=true;preview();});
   measureInput.addEventListener('change',()=>{wrap._ocsMeasureTouched=true;preview();});
   wrap._ocsRefreshNote=()=>{const note=noteField(f.form);if(!note||wrap._ocsNote===note.value)return;wrap._ocsNote=note.value;const saved=parseTerms(note.value);if(!touched&&saved.days!=='')daysInput.value=saved.days;if(!wrap._ocsMeasureTouched)measureInput.value=saved.measurement;};

   if(editPage()||!direct()){
     const code=clean(f.name.value).match(/\s(\d{4})$/)?.[1];
     if(code){const status=document.createElement('small');status.style.cssText='flex-basis:100%;color:#777';status.textContent='Consultando MACRO BD…';wrap.append(status);
       (async()=>{try{const rows=(await window.__ocsFiscalMacro()).filter(r=>new RegExp('^N'+code+'[A-Z]*$','i').test(clean(r[0])));const values=[...new Set(rows.map(r=>{const raw=String(r[3]??'').trim();return /^\d+$/.test(raw)?raw:String(r[1]||'').match(/\bfaturamento\s*(?:de\s*)?[:=-]?\s*(\d+)\s*dias?\b/i)?.[1]||'';}).filter(v=>v!==''&&Number(v)<=365).map(Number))];if(!wrap.isConnected||(!editPage()&&!newPage())||clean(f.name.value).match(/\s(\d{4})$/)?.[1]!==code)return;
       if(values.length===1){if(!touched&&daysInput.value==='')daysInput.value=String(values[0]);status.textContent=daysInput.value!==String(values[0])?'Prazo divergente da MACRO BD: '+values[0]+' dias.':'Prazo localizado na MACRO BD.';}else status.textContent=values.length>1?'Macros com prazos divergentes: '+values.join(', ')+' dias. Confira.':'Prazo não localizado na MACRO BD.';
       }catch(err){if(wrap.isConnected)status.textContent='Consulta MACRO BD indisponível.';}})();
     }
   }
   }
   wrap._ocsRefreshNote?.();
   wrap.hidden=!isBilling(f.billing)||!visible(f.name);wrap.style.display=wrap.hidden?'none':'flex';
 }
 function priceValue(v){v=clean(v).replace(/R\$|\s/g,'');return Number(v.includes(',')?v.replace(/\./g,'').replace(',','.'):v);}
 let orderBusy=false,pass=false;
 async function prepareOrder(f,button){
   if(orderBusy)return;orderBusy=true;
   try{
     const daysText=clean(document.getElementById('ocs-order-days')?.value);
     const measurement=document.getElementById('ocs-measurement')?.value||'';
     if(!daysText){if(confirm('Prazo de faturamento não informado. Continuar sem prazo?')){saveTerms(f,'',measurement);pass=true;button.click();pass=false;}return;}
     const days=Number(daysText);if(!Number.isInteger(days)||days<0||days>365)throw Error('Informe um prazo inteiro de 0 a 365 dias.');
     if(sessionStorage.getItem(pendingKey))throw Error('Existe um cadastro de macro pendente nesta aba. Confira o pedido anterior antes de continuar.');
     const name=clean(f.name.value);if(!name||/\s\d{4}$/.test(name))throw Error('Nome vazio ou cliente já possui código.');
     const address=field(f.form,['endereco']),number=field(f.form,['numero']),city=field(f.form,['cidade']);
     const prices=direct()?[priceValue(document.getElementById('ocs-direct-price')?.value)]:[...f.form.querySelectorAll('label')].filter(l=>norm(l.textContent).replace(/\s*\*\s*$/,'')==='preco unitario').map(l=>l.control||l.parentElement.querySelector('input')).filter(visible).map(e=>priceValue(e.value));
     if(!address?.value||!number?.value||!city?.value||!prices.length||prices.some(p=>!Number.isFinite(p)||p<=0||p!==prices[0]))throw Error('Endereço ou preço unitário não identificado de forma segura.');
     const model=(await api('read',{code:'N0000'})).macro;
     const slot=/(QUANTIDADE\s*\()\s*[\d.,]*\s*(\)\s*VIAGEM(?:\(NS\)|NS|S)?\s+DE\s+ENTULHO\s*)\([^()]*\)(\s*,?\s*VALOR UNIT[ÁA]RIO\s*R\$\s*)[\d.,]*/gi;
     let description=String(model?.[1]||'');if([...description.matchAll(slot)].length!==1)throw Error('Modelo N0000 não reconhecido.');
     const addr=[address.value,number.value,city.value].map(clean).join(', '),price=prices[0];
     description=description.replace(slot,(_,a,b,c)=>a+b+'('+addr+')'+c+price.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}));
     saveTerms(f,daysText,measurement);
     sessionStorage.setItem(pendingKey,JSON.stringify({name,description,price,days,measurement,direct:direct(),created:Date.now()}));
     pass=true;button.click();pass=false;
   }catch(e){alert('OCS: '+e.message+' Nenhum macro criado.');}finally{orderBusy=false;pass=false;}
 }
 function prepareEdit(e,f){if(!editPage()||!isBilling(f.billing))return true;const wrap=document.getElementById('ocs-order-term');if(!wrap)return true;const days=wrap.querySelector('#ocs-order-days').value,measurement=wrap.querySelector('#ocs-measurement').value;try{if(days!==''&&(!/^\d+$/.test(days)||Number(days)>365))throw Error('Informe um prazo inteiro de 0 a 365 dias.');if(!days&&!confirm('Prazo de faturamento não informado. Continuar sem prazo?')){e.preventDefault();e.stopImmediatePropagation();return false;}saveTerms(f,days,measurement);return true;}catch(err){e.preventDefault();e.stopImmediatePropagation();alert('OCS: '+err.message);return false;}}
 let editClickForm=null;
 document.addEventListener('click',e=>{if(!ocsNewOptions().enabled||!editPage())return;const button=e.target.closest('button,input[type=submit],a');if(!button||norm(button.textContent||button.value)!=='salvar')return;const f=orderFields();if(f&&prepareEdit(e,f)){editClickForm=f.form;setTimeout(()=>{editClickForm=null;},0);}},true);
 document.addEventListener('submit',e=>{if(!ocsNewOptions().enabled||!editPage()||e.target===editClickForm)return;const f=orderFields();if(f&&e.target===f.form)prepareEdit(e,f);},true);
 document.addEventListener('click',e=>{
   if(pass||!newPage()||!ocsNewOptions().enabled)return;
   const button=e.target.closest('button,input[type=submit],a');if(!button||norm(button.textContent||button.value)!=='salvar')return;
   const f=orderFields();if(!f||!isBilling(f.billing)||!visible(f.name)||!clean(f.name.value))return;
   // Se houver cliente selecionado, não interfere.
   const existing=field(f.form,['cliente ja existente?','cliente ja existente','cliente']);if((existing&&existing.value)||(!direct()&&/\s\d{4}$/.test(clean(f.name.value)))){try{const d=document.getElementById('ocs-order-days')?.value??'',m=document.getElementById('ocs-measurement')?.value||'';if(!d&&!confirm('Prazo de faturamento não informado. Continuar sem prazo?')){e.preventDefault();e.stopImmediatePropagation();return;}saveTerms(f,d,m);}catch(err){e.preventDefault();e.stopImmediatePropagation();alert('OCS: '+err.message);}return;}
   e.preventDefault();e.stopImmediatePropagation();void prepareOrder(f,button);
 },true);
 async function finishOrder(){
   if(orderBusy||newPage())return;
   let p;try{p=JSON.parse(sessionStorage.getItem(pendingKey)||'null');}catch{return;}if(!p)return;
   const links=[...document.querySelectorAll('a[href*="/operational/customers/"]')].filter(a=>clean(a.textContent)===p.name||p.code&&clean(a.textContent)===p.name+' '+p.code);
   const paths=[...new Set(links.map(a=>new URL(a.href).pathname.replace(/\/$/,'')))];
   const path=p.direct?location.pathname.replace(/\/$/,''):paths.length===1&&new RegExp('^'+orderBase+'/[\\w-]+/?$').test(location.pathname)?paths[0]:'';
   if(!/^\/partner_area\/operational\/customers\/[\w-]+$/.test(path)||path.endsWith('/new'))return;if(p.path&&p.path!==path)return;
   orderBusy=true;
   try{
     let fresh=await customerForm(path);if(clean(fresh.el.value)!==p.name&&(!p.code||clean(fresh.el.value)!==p.name+' '+p.code))throw Error('Nome do cadastro divergente.');
     if(!p.code){for(let i=0;i<25;i++){const code=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000);const r=await api('reserve',{code,customer:path});if(r.reserved===true){p.code=code;p.path=path;sessionStorage.setItem(pendingKey,JSON.stringify(p));break;}if(r.reserved!==false)throw Error('Reserva não confirmada.');}if(!p.code)throw Error('Não foi possível reservar código.');}
     const key='N'+p.code,next=p.name+' '+p.code;
     fresh=await customerForm(path);
     if(clean(fresh.el.value)===p.name){fresh.fd.set(fresh.el.name,next);const r=await fetch(fresh.target,{method:'POST',credentials:'same-origin',body:new URLSearchParams(fresh.fd),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Alteração do nome não confirmada.');}
     if(clean((await customerForm(path)).el.value)!==next)throw Error('Código no cadastro não conferido.');
     const matches=m=>m&&m[0]===key&&m[1]===p.description&&Number(m[2])===p.price&&Number(m[3])===p.days;
     const current=(await api('read',{code:key})).macro;
     if(current&&!matches(current))throw Error('Macro existente divergente; não sobrescrito.');
     if(!current)await api('create',{code:key,description:p.description,price:p.price,days:p.days,expected:current});
     if(!matches((await api('read',{code:key})).macro))throw Error('Gravação do macro não conferida.');
     sessionStorage.removeItem(pendingKey);alert('OCS: macro '+key+' cadastrado e conferido. Prazo: '+p.days+' dias.');
   }catch(e){alert('OCS: pedido salvo, macro pendente: '+e.message+' Não repita o pedido. Reabra esta página para conferir.');}finally{orderBusy=false;}
 }
 let invoiceKey='';
 async function showTerms(){
   if(!detail()||!ocsNewOptions().enabled){invoiceKey='';return;}
   const b=document.querySelector('[data-ocs-macro-button]');const a=b?.previousElementSibling;
   if(!a?.matches('a[href*="/operational/customers/"]'))return;
   const path=new URL(a.href).pathname.replace(/\/$/,'');const key=location.pathname+'|'+path;
   if(invoiceKey===key&&document.getElementById('ocs-invoice-terms'))return;
   invoiceKey=key;document.getElementById('ocs-invoice-terms')?.remove();
   const el=document.createElement('span');el.id='ocs-invoice-terms';el.style.cssText='display:block;margin-top:5px;padding:5px 7px;border-left:3px solid #32140f;background:#f5f5f5;color:#333;font-size:inherit;line-height:1.5;overflow-wrap:anywhere';el.textContent='Consultando prazos…';b.after(el);
   let days='',measurement='',fixed='',customerError=false,macroError=false,conflict=false;
   try{const doc=await customerDoc(path.replace(/\/edit$/,'')+'/edit');const note=noteField(doc);if(!note)throw Error('Informações Adicionais não localizadas');({days,measurement}=parseTerms(note.value));}catch(e){customerError=true;}
   const code=clean(a.textContent).match(/\b(\d{4})$/)?.[1];
   if(code)try{
     const rows=(await window.__ocsFiscalMacro()).filter(r=>new RegExp('^N'+code+'[A-Z]*$','i').test(clean(r[0])));
     const parsed=rows.map(r=>{const desc=String(r[1]||'');const raw=String(r[3]??'').trim();return {days:/^\d+$/.test(raw)?raw:desc.match(/\bfaturamento\s*(?:de\s*)?[:=-]?\s*(\d+)\s*dias?\b/i)?.[1]||'',fixed:desc.match(/\b(?:datas?|dias?)\s+fix[ao]s?\s*[:=-]?\s*([0-9 ,e]+)(?=\s*[^0-9 ,e]|$)/i)?.[1]?.trim()||'',measurement:desc.match(/medi[cç][aã]o\s*[:=-]?\s*(mensal|quinzenal|semanal|por pedido)/i)?.[1]||''};});
     const unique=k=>[...new Set(parsed.map(r=>r[k]).filter(Boolean))];const ds=unique('days'),fs=unique('fixed'),ms=unique('measurement');
     if(!days&&ds.length===1)days=ds[0];if(ds.length>1||days&&ds.some(d=>d!==days))conflict=true;if(fs.length===1)fixed=fs[0];if(fs.length>1)conflict=true;if(!measurement&&ms.length===1)measurement=ms[0];if(ms.length>1)conflict=true;
   }catch(e){macroError=true;}
   if(el.isConnected){el.textContent='Faturamento: '+(conflict?'Conferir macros':days!==''?days+' dias'+(fixed?' (datas fixas '+fixed+')':''):(customerError||macroError?'Consulta incompleta':'Não informado'))+' | Medição: '+(measurement|| (customerError?'Consulta incompleta':'Não informada'));el.title='Consulta de condições cadastradas; não altera vencimentos.';}

 }
 let orderTimer;function orderSchedule(){clearTimeout(orderTimer);orderTimer=setTimeout(()=>{mountOrder();void showTerms();},200);}
 new MutationObserver(()=>{if(detail()||newPage()||editPage())orderSchedule()}).observe(document.documentElement,{childList:true,subtree:true});
 document.addEventListener('change',()=>{if(newPage()||editPage())orderSchedule()});
 document.addEventListener('input',()=>{if(newPage()||editPage())orderSchedule()});
 setInterval(()=>{if(newPage()||editPage())mountOrder();},800);
 ocsOnPageUpdate(orderSchedule);
 document.addEventListener('turbo:load',()=>{void finishOrder();});
 orderSchedule();void finishOrder();
})();