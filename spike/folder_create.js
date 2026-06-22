const crypto=require('crypto'),fs=require('fs'),path=require('path');
for(const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n')){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);if(m)process.env[m[1]]=m[2].trim();}
const KEY=process.env.SCHOOLOGY_KEY,SECRET=process.env.SCHOOLOGY_SECRET,BASE='https://api.schoology.com/v1';
const SID=process.env.SECTION_ID;
const auth=()=>`OAuth realm="Schoology API",oauth_consumer_key="${KEY}",oauth_token="",oauth_nonce="${crypto.randomBytes(20).toString('hex')}",oauth_timestamp="${Math.floor(Date.now()/1000)}",oauth_signature_method="PLAINTEXT",oauth_version="1.0",oauth_signature="${encodeURIComponent(SECRET+'&')}"`;
async function call(method,p,body){let url=p.startsWith('http')?p:BASE+p;const headers={Authorization:auth(),Accept:'application/json'};if(body)headers['Content-Type']='application/json';const r=await fetch(url,{method,headers,body:body?JSON.stringify(body):undefined,redirect:'manual'});const t=await r.text();let parsed;try{parsed=JSON.parse(t);}catch{parsed=t;}return{status:r.status,ok:r.ok,body:parsed};}
(async()=>{
  console.log('PUT /courses/'+SID+'/folders  {title}');
  let r=await call('PUT',`/courses/${SID}/folders`,{title:'ZZZ Spike Test Folder (safe to delete)'});
  console.log('  status',r.status);
  console.log('  body:',JSON.stringify(r.body).slice(0,400));
  // read back the tree to confirm it appears
  console.log('\nRe-reading root folder to confirm creation:');
  let rd=await call('GET',`/courses/${SID}/folder/0`);
  const folders=(rd.body&&rd.body['folder-item'])||rd.body&&rd.body.folder||null;
  console.log('  root contents:',JSON.stringify(rd.body).slice(0,500));
})();
