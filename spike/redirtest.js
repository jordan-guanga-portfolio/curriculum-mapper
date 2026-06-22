const crypto=require('crypto'),fs=require('fs'),path=require('path');
for(const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n')){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);if(m)process.env[m[1]]=m[2].trim();}
const KEY=process.env.SCHOOLOGY_KEY,SECRET=process.env.SCHOOLOGY_SECRET,BASE='https://api.schoology.com/v1';
const h=()=>`OAuth realm="Schoology API",oauth_consumer_key="${KEY}",oauth_token="",oauth_nonce="${crypto.randomBytes(20).toString('hex')}",oauth_timestamp="${Math.floor(Date.now()/1000)}",oauth_signature_method="PLAINTEXT",oauth_version="1.0",oauth_signature="${encodeURIComponent(SECRET+'&')}"`;
(async()=>{
  // do NOT auto-follow redirects
  let r=await fetch(`${BASE}/users/me`,{headers:{Authorization:h(),Accept:'application/json'},redirect:'manual'});
  console.log('users/me status:',r.status,'location:',r.headers.get('location'));
  if(r.status>=300&&r.status<400){
    const loc=r.headers.get('location');
    console.log('\n✓ AUTH WORKS — redirect means we authenticated. Following with a FRESH signature...');
    const r2=await fetch(loc.startsWith('http')?loc:BASE.replace('/v1','')+loc,{headers:{Authorization:h(),Accept:'application/json'},redirect:'manual'});
    const t2=await r2.text();
    console.log('target status:',r2.status);
    try{const u=JSON.parse(t2);console.log('  name:',u.name_display,' uid:',u.uid,' email:',u.primary_email);}catch{console.log('  body:',t2.slice(0,200));}
  } else {
    const t=await r.text();console.log('body:',t.replace(/\s+/g,' ').slice(0,150));
  }
})();
