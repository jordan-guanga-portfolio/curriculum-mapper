const crypto=require('crypto'),fs=require('fs'),path=require('path');
for(const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n')){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);if(m)process.env[m[1]]=m[2].trim();}
const KEY=process.env.SCHOOLOGY_KEY,SECRET=process.env.SCHOOLOGY_SECRET,BASE='https://api.schoology.com/v1';
const SID=process.env.SECTION_ID;
const auth=()=>`OAuth realm="Schoology API",oauth_consumer_key="${KEY}",oauth_token="",oauth_nonce="${crypto.randomBytes(20).toString('hex')}",oauth_timestamp="${Math.floor(Date.now()/1000)}",oauth_signature_method="PLAINTEXT",oauth_version="1.0",oauth_signature="${encodeURIComponent(SECRET+'&')}"`;
async function raw(method,p,body){let url=p.startsWith('http')?p:BASE+p;const headers={Authorization:auth(),Accept:'application/json'};if(body)headers['Content-Type']='application/json';const r=await fetch(url,{method,headers,body:body?JSON.stringify(body):undefined,redirect:'manual'});const t=await r.text();return{status:r.status,allow:r.headers.get('allow'),loc:r.headers.get('location'),body:t.replace(/\s+/g,' ').slice(0,160)};}
(async()=>{
  const body={title:'ZZZ Spike Test Folder (safe to delete)'};
  const candidates=[
    ['POST',`/courses/${SID}/folders`],
    ['POST',`/courses/${SID}/folder`],
    ['POST',`/sections/${SID}/folder`],
    ['POST',`/courses/${SID}/folder/0`],
  ];
  for(const [m,p] of candidates){
    const r=await raw(m,p,body);
    console.log(`${m} ${p}\n   status=${r.status} allow=${r.allow||'-'}\n   body=${r.body}\n`);
    await new Promise(x=>setTimeout(x,200));
  }
  // also ask the read endpoints what methods they allow
  for(const p of [`/courses/${SID}/folder/0`,`/courses/${SID}/folders`,`/sections/${SID}/folders`]){
    const r=await raw('OPTIONS',p);
    console.log(`OPTIONS ${p} -> status=${r.status} allow=${r.allow||'-'}`);
    await new Promise(x=>setTimeout(x,150));
  }
})();
