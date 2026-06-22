const crypto=require('crypto'),fs=require('fs'),path=require('path');
for(const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n')){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);if(m)process.env[m[1]]=m[2].trim();}
const KEY=process.env.SCHOOLOGY_KEY,SECRET=process.env.SCHOOLOGY_SECRET,BASE='https://api.schoology.com/v1';
const auth=()=>`OAuth realm="Schoology API",oauth_consumer_key="${KEY}",oauth_token="",oauth_nonce="${crypto.randomBytes(20).toString('hex')}",oauth_timestamp="${Math.floor(Date.now()/1000)}",oauth_signature_method="PLAINTEXT",oauth_version="1.0",oauth_signature="${encodeURIComponent(SECRET+'&')}"`;
async function get(p){let url=p.startsWith('http')?p:BASE+p;for(let h=0;h<4;h++){const r=await fetch(url,{headers:{Authorization:auth(),Accept:'application/json'},redirect:'manual'});if(r.status>=300&&r.status<400&&r.headers.get('location')){url=r.headers.get('location');continue;}const t=await r.text();try{return{status:r.status,body:JSON.parse(t)};}catch{return{status:r.status,body:t};}}}
(async()=>{
  const c=await get('/courses?limit=50');
  if(Array.isArray(c.body&&c.body.course)){
    console.log(`Courses in your instance (${c.body.course.length} shown):`);
    for(const co of c.body.course){console.log(`  course id=${co.id}  "${co.title}"  (building ${co.building_id||'-'})`);}
    if(c.body.course.length===0)console.log('  (none — no courses exist yet)');
  } else { console.log('status',c.status); console.log(JSON.stringify(c.body).slice(0,400)); }
})();
