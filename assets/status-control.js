'use strict';

const modes=new Set(['normal','restricted','history-paused','maintenance','update-required','support-ended']);
const reasons=new Set(['none','source-load','maintenance','safety','compatibility','support']);
const fields=new Set(['schema','revision','issuedAt','expiresAt','mode','reason','minVersionCode','generalMs','pdfMs','message']);
const numberFields=new Set(['schema','revision','minVersionCode','generalMs','pdfMs']);
const maxValidity=86_400_000;

function flatObject(raw,keys,numeric=new Set()){
 const object=JSON.parse(raw);
 if(!object||Array.isArray(object)||typeof object!=='object')throw Error('Invalid control object');
 const start=/\s*\{\s*/y,string=/"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y;
 const integer=/[0-9]{1,16}/y,mark=/\s*([,:}])\s*/y;
 if(!start.exec(raw))throw Error('Invalid control object');
 let index=start.lastIndex;
 const seen=new Set();
 while(index<raw.length){
  string.lastIndex=index;
  let token=string.exec(raw);
  if(!token)throw Error('Invalid control field');
  const key=JSON.parse(token[0]);
  if(!keys.has(key)||seen.has(key))throw Error('Unknown or repeated control field');
  seen.add(key);
  mark.lastIndex=string.lastIndex;
  if(mark.exec(raw)?.[1]!==':')throw Error('Invalid control field');
  const reader=numeric.has(key)?integer:string;
  reader.lastIndex=mark.lastIndex;
  token=reader.exec(raw);
  if(!token)throw Error('Invalid control field type');
  mark.lastIndex=reader.lastIndex;
  const next=mark.exec(raw)?.[1];
  if(next==='}'&&mark.lastIndex===raw.length)return object;
  if(next!==',')throw Error('Invalid control separator');
  index=mark.lastIndex;
 }
 throw Error('Invalid control object');
}

function decode64(text){
 const raw=atob(text);
 if(raw.length===0||btoa(raw)!==text)throw Error('Noncanonical base64');
 return Uint8Array.from(raw,s=>s.charCodeAt(0));
}
function utc(text){
 if(!/^20\d{2}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(text))throw Error('Expected UTC time');
 const value=Date.parse(text);
 if(!Number.isFinite(value)||new Date(value).toISOString().replace('.000Z','Z')!==text)throw Error('Invalid UTC date');
 return value;
}
function readPayload(raw){
 const p=flatObject(raw,fields,numberFields);
 if(p.schema!==1||!Number.isSafeInteger(p.revision)||p.revision<1||!modes.has(p.mode)||!reasons.has(p.reason))
  throw Error('Invalid schema, revision or mode');
 const issued=utc(p.issuedAt),expires=utc(p.expiresAt),message=p.message??'';
 if(issued>=expires||expires-issued>maxValidity||message.length>160||/[<>\p{Cc}\p{Cf}]/u.test(message)||message.includes('://')
    ||(p.mode==='normal')!==(p.reason==='none')||p.mode==='normal'&&message)throw Error('Invalid control fields');
 const update=p.mode==='update-required',restricted=p.mode==='restricted';
 if(Object.hasOwn(p,'minVersionCode')!==update
    ||update&&(p.minVersionCode<1||p.minVersionCode>2_100_000_000)
    ||!restricted&&(p.generalMs!==undefined||p.pdfMs!==undefined)
    ||restricted&&(p.generalMs??5000)===5000&&(p.pdfMs??15000)===15000
    ||p.generalMs!==undefined&&(p.generalMs<5000||p.generalMs>120000)
    ||p.pdfMs!==undefined&&(p.pdfMs<15000||p.pdfMs>300000))throw Error('Invalid control limits');
 return {...p,issued,expires};
}

async function verifyEnvelope(raw,pinnedPublicKey,now=Date.now(),prior=null){
 if(!pinnedPublicKey||typeof raw!=='string'||new TextEncoder().encode(raw).length>4096)throw Error('Policy unavailable');
 const envelope=flatObject(raw,new Set(['payload','signature']));
 if(typeof envelope.payload!=='string'||typeof envelope.signature!=='string')throw Error('Invalid control envelope');
 const payload=decode64(envelope.payload),signature=decode64(envelope.signature);
 if(payload.length>2048||signature.length!==64)throw Error('Invalid control envelope size');
 const key=await crypto.subtle.importKey('spki',decode64(pinnedPublicKey),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,payload))throw Error('Invalid control signature');
 const p=readPayload(new TextDecoder('utf-8',{fatal:true}).decode(payload));
 if(p.issued>now+300_000||p.expires<=now||prior&&now+300_000<prior.clock)throw Error('Control freshness');
 if(prior&&(p.revision<prior.revision||p.revision===prior.revision&&envelope.payload!==prior.payload))
  throw Error('Control replay');
 return {...p,payload:envelope.payload,clock:Math.max(now,prior?.clock||0)};
}

if(typeof module==='object')module.exports={readPayload,verifyEnvelope};
else void (async()=>{
 const root=document.getElementById('service-status');
 if(!root)return;
 const pinnedPublicKey=root.dataset.publicKey;
 if(!pinnedPublicKey)return;
 const fi=document.documentElement.lang==='fi';
 const labels=fi?{
  normal:['Normaalitila','Lähdehaut ovat käytössä tavallisin hakuvälein.'],
  restricted:['Hakuja hidastettu','Lähdehaut ovat käytössä tavallista harvemmin.'],
  'history-paused':['Historiahaku tauolla','Kilpailupäivän seuranta voi jatkua.'],
  maintenance:['Lähdehaut huoltotauolla','Tallennetut tiedot ovat käytettävissä.'],
  'update-required':['Päivitys tarvitaan osalle versioista','Lähdehakujen vähimmäisversiokoodi'],
  'support-ended':['Lähdehakujen tuki on päättynyt','Tallennetut tiedot ovat käytettävissä.']
 }:{
  normal:['Normal','Source requests use the usual intervals.'],
  restricted:['Requests slowed','Source requests are less frequent than usual.'],
  'history-paused':['History search paused','Competition-day tracking can continue.'],
  maintenance:['Source requests paused for maintenance','Saved records remain available.'],
  'update-required':['Some versions require an update','Minimum version code for source requests'],
  'support-ended':['Support for source requests has ended','Saved records remain available.']
 };
 const reasonLabels=fi?{'source-load':'Lähteen kuormitus',maintenance:'Huoltotoimet',safety:'Turvallisuustoimet',compatibility:'Yhteensopivuus',support:'Tuen muutos'}
  :{'source-load':'Source load',maintenance:'Maintenance',safety:'Safety measures',compatibility:'Compatibility',support:'Support change'};
 const title=root.querySelector('[data-policy-title]'),detail=root.querySelector('[data-policy-detail]');
 const storageKey='jp-published-control',previous=detail.textContent;
 let prior=null;
 try{prior=JSON.parse(localStorage.getItem(storageKey));}catch(_){}
 async function loadPolicy(){
  try{
   const response=await fetch('/judopulse/control.json',{credentials:'omit',redirect:'error',cache:'no-cache',
    referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)});
   if(!response.ok||Number(response.headers.get('content-length'))>4096)throw Error('Policy response');
   const reader=response.body.getReader();
   const chunks=[];
   let length=0;
   for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    length+=value.byteLength;
    if(length>4096){await reader.cancel();throw Error('Policy response size');}
    chunks.push(value);
   }
   const bytes=new Uint8Array(length);
   let offset=0;
   for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
   const policy=await verifyEnvelope(new TextDecoder('utf-8',{fatal:true}).decode(bytes),pinnedPublicKey,Date.now(),prior);
   prior={revision:policy.revision,payload:policy.payload,clock:policy.clock};
   try{localStorage.setItem(storageKey,JSON.stringify(prior));}catch(_){}
   const [label,effect]=labels[policy.mode];
   title.textContent=label;
   detail.textContent=[effect+(policy.minVersionCode?' '+policy.minVersionCode+'.':''),reasonLabels[policy.reason],policy.message].filter(Boolean).join(' ');
   setTimeout(()=>{if(policy.expires<=Date.now()){title.textContent=fi?'Tilaa ei voitu varmentaa':'Status unavailable';detail.textContent=previous;}},Math.max(1,policy.expires-Date.now()));
  }catch(_){
   title.textContent=fi?'Tilaa ei voitu varmentaa':'Status unavailable';
   detail.textContent=previous;
  }
 }
 await loadPolicy();
})();
