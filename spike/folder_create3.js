const crypto=require('crypto'),fs=require('fs'),path=require('path');
for(const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n')){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);if(m)process.env[m[1]]=m[2].trim();}
const KEY=process.env.SCHOOLOGY_KEY,SECRET=process.env.SCHOOLOGY_SECRET,BASE='https://api.schoology.com/v1';
const SID=process.env.SECTION_ID;
const auth=()=>`OAuth realm="Schoology API",oauth_consumer_key="${KEY}",oauth_token="",oauth_nonce="${crypto.randomBytes(20).toString('hex')}",oauth_timestamp="${Math.floor(Date.now()/1000)}",oauth_signature_method="PLAINTEXT",oauth_version="1.0",oauth_signature="${encodeURIComponent(SECRET+'&')}"`;
async function call(method,p,body){let url=p.startsWith('http')?p:BASE+p;const headers={Authorization:auth(),Accept:'application/json'};if(body)headers['Content-Type']='application/json';const r=await fetch(url,{method,headers,body:body?JSON.stringify(body):undefined,redirect:'manual'});const t=await r.text();let parsed;try{parsed=JSON.parse(t);}catch{parsed=t;}return{status:r.status,ok:r.ok,raw:t,body:parsed};}
const A=[
  ['PUT',`/courses/${SID}/folders`,{folder:{title:'ZZZ E',parent_id:0,available:1,published:1,grading_period:0,color:'blue',body:''}}],
  ['POST',`/courses/${SID}/folders`,{folder:{title:'ZZZ F',parent_id:0}}],
  ['PUT',`/courses/${SID}/folders`,{folders:{folder:[{title:'ZZZ G',parent_id:0}]}}],
  ['PUT',`/courses/${SID}/folders`,{title:'ZZZ H',parent_id:0,id:0,type:'folder',self:1}],
];
(async()=>{
  for(const [m,p,b] of A){
    const r=await call(m,p,b);
    console.log(`${m} ${p}\n   body=${JSON.stringify(b).slice(0,90)}\n   -> ${r.status}  resp=${(r.raw||'').replace(/\s+/g,' ').slice(0,200)}\n`);
    await new Promise(x=>setTimeout(x,250));
  }
  const rd=await call('GET',`/courses/${SID}/folder/0`);
  const items=rd.body&&(rd.body['folder-item']||rd.body.folder);
  console.log('root now contains folder-items:',items?JSON.stringify(items).slice(0,300):'(none)');
})();
