const crypto=require('crypto'),fs=require('fs'),path=require('path');
for(const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n')){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);if(m)process.env[m[1]]=m[2].trim();}
const KEY=process.env.SCHOOLOGY_KEY,SECRET=process.env.SCHOOLOGY_SECRET,BASE='https://api.schoology.com/v1';
const auth=()=>`OAuth realm="Schoology API",oauth_consumer_key="${KEY}",oauth_token="",oauth_nonce="${crypto.randomBytes(20).toString('hex')}",oauth_timestamp="${Math.floor(Date.now()/1000)}",oauth_signature_method="PLAINTEXT",oauth_version="1.0",oauth_signature="${encodeURIComponent(SECRET+'&')}"`;
async function call(method,p){let url=p.startsWith('http')?p:BASE+p;const r=await fetch(url,{method,headers:{Authorization:auth(),Accept:'application/json'},redirect:'manual'});const t=await r.text();return{status:r.status,body:t.slice(0,120)};}
(async()=>{
  const sb=JSON.parse(fs.readFileSync(path.join(__dirname,'.sandbox'),'utf8'));
  let s=await call('DELETE',`/sections/${sb.sectionId}`);
  console.log('DELETE section '+sb.sectionId+' -> status',s.status, s.status<300?'✓':s.body);
  let c=await call('DELETE',`/courses/${sb.courseId}`);
  console.log('DELETE course '+sb.courseId+' -> status',c.status, c.status<300?'✓ (removed)':c.body);
})();
