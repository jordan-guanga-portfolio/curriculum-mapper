const crypto=require('crypto'),fs=require('fs'),path=require('path');
for(const l of fs.readFileSync(path.join(__dirname,'.env'),'utf8').split('\n')){const m=l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);if(m)process.env[m[1]]=m[2].trim();}
const KEY=process.env.SCHOOLOGY_KEY,SECRET=process.env.SECRET||process.env.SCHOOLOGY_SECRET,BASE='https://api.schoology.com/v1';
const auth=()=>`OAuth realm="Schoology API",oauth_consumer_key="${KEY}",oauth_token="",oauth_nonce="${crypto.randomBytes(20).toString('hex')}",oauth_timestamp="${Math.floor(Date.now()/1000)}",oauth_signature_method="PLAINTEXT",oauth_version="1.0",oauth_signature="${encodeURIComponent(SECRET+'&')}"`;
async function call(method,p,body){let url=p.startsWith('http')?p:BASE+p;for(let h=0;h<4;h++){const headers={Authorization:auth(),Accept:'application/json'};if(body)headers['Content-Type']='application/json';const r=await fetch(url,{method,headers,body:body?JSON.stringify(body):undefined,redirect:'manual'});if(r.status>=300&&r.status<400&&r.headers.get('location')){url=r.headers.get('location');continue;}const t=await r.text();let parsed;try{parsed=JSON.parse(t);}catch{parsed=t;}return{status:r.status,ok:r.ok,body:parsed};}}
(async()=>{
  const code='ZZZSANDBOX'+Date.now();
  console.log('1) Creating course...');
  let c=await call('POST','/courses',{title:'ZZZ API Sandbox (safe to delete)',course_code:code,subject_area:5});
  console.log('   status',c.status, c.ok?('course id='+c.body.id):JSON.stringify(c.body).slice(0,300));
  if(!c.ok)return;
  const courseId=c.body.id;
  console.log('2) Creating section...');
  let s=await call('POST',`/courses/${courseId}/sections`,{title:'Sandbox Section',section_title:'Sandbox Section'});
  if(!s.ok){
    console.log('   first section attempt status',s.status,JSON.stringify(s.body).slice(0,200));
    console.log('   fetching grading periods to retry...');
    const gp=await call('GET','/gradingperiods');
    const ids=(gp.body&&gp.body.gradingperiods||[]).map(g=>g.id);
    console.log('   grading periods:',ids.slice(0,5));
    s=await call('POST',`/courses/${courseId}/sections`,{title:'Sandbox Section',grading_periods:ids.slice(0,1)});
  }
  console.log('   status',s.status, s.ok?('section id='+s.body.id):JSON.stringify(s.body).slice(0,300));
  if(s.ok){
    console.log('\n✓ SANDBOX READY');
    console.log('   course id =',courseId);
    console.log('   SECTION_ID =',s.body.id,'  <-- this is what we use');
    // write SECTION_ID into .env
    const envPath=path.join(__dirname,'.env');
    let env=fs.readFileSync(envPath,'utf8');
    env=env.replace(/^SECTION_ID=.*$/m,'SECTION_ID='+s.body.id);
    fs.writeFileSync(envPath,env);
    fs.writeFileSync(path.join(__dirname,'.sandbox'),JSON.stringify({courseId,sectionId:s.body.id}));
    console.log('   (saved SECTION_ID to .env and course id to spike/.sandbox for cleanup)');
  }
})();
