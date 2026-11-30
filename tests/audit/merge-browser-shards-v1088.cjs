'use strict';
// Merge isolated file-level Playwright shards without accepting missing, duplicated,
// stale or cross-commit test evidence. Never use test counts as a substitute for
// the complete list of registered test identities.
const fs=require('node:fs'),path=require('node:path'),E=require('./effect-evidence.cjs');
function index(report){
 if(!report||!Array.isArray(report.suites))throw Error('Missing Playwright suites');
 const rows=new Map();
 function visit(s,parents=[]){
  const trail=[...parents,s.title||''];
  for(const spec of s.specs||[])for(const t of spec.tests||[]){
   const key=JSON.stringify([spec.file||s.file||'',spec.line??null,spec.column??null,trail,spec.title,t.projectName??t.projectId??'']);
   if(rows.has(key))throw Error('Duplicate browser test identity: '+key);
   rows.set(key,{spec,test:t});
  }
  for(const child of s.suites||[])visit(child,trail);
 }
 for(const suite of report.suites)visit(suite);
 return rows;
}
function merge(manifest,parts){
 if(manifest.errors?.length)throw Error('Browser collection failed');
 const expected=index(manifest),actual=new Map();
 if(!expected.size)throw Error('Browser manifest is empty');
 if(!parts.length)throw Error('No browser shard reports');
 for(const part of parts){
  if(part.errors?.length)throw Error('A browser shard reported a global execution error');
  for(const [key,row]of index(part)){
   if(!expected.has(key))throw Error('Unexpected browser test: '+key);
   if(actual.has(key))throw Error('Duplicate test across shards: '+key);
   if(!Array.isArray(row.test.results)||!row.test.results.length)throw Error('No execution record: '+key);
   actual.set(key,row);
  }
 }
 const missing=[...expected.keys()].filter(key=>!actual.has(key));
 if(missing.length)throw Error('Missing '+missing.length+' browser test(s): '+missing.slice(0,5).join('; '));
 const stats={expected:0,unexpected:0,flaky:0,skipped:0,duration:0,startTime:parts[0]?.stats?.startTime};
 for(const part of parts){
  for(const k of ['expected','unexpected','flaky','skipped'])stats[k]+=Number(part.stats?.[k]||0);
  stats.duration=Math.max(stats.duration,Number(part.stats?.duration||0));
 }
 return {report:{config:parts[0].config,suites:parts.flatMap(p=>p.suites),errors:[],stats},rows:actual,count:expected.size};
}
function validateReceipt(receipt,{sha,fingerprint,shard,total}){
 if(receipt?.sha!==sha||receipt?.fingerprint!==fingerprint||receipt?.shard!==shard||receipt?.total!==total)
  throw Error('Stale or mismatched browser shard receipt '+shard);
 if(receipt.outcome!=='success')throw Error('Browser shard '+shard+' did not pass: '+receipt.outcome);
}
function diagnostics(rows){
 const attachments=new Map();
 for(const {test}of rows.values()){
  const run=test.results.at(-1);
  if(run?.status!=='passed')continue;
  for(const a of run.attachments||[]){
   if(!['complete-rule-catalog','all-card-observations','runtime-items'].includes(a.name))continue;
   if(!a.body)throw Error('Missing JSON attachment body: '+a.name);
   const data=JSON.parse(Buffer.from(a.body,'base64').toString('utf8'));
   if(!attachments.has(a.name))attachments.set(a.name,[]);
   attachments.get(a.name).push(data);
  }
 }
 const catalog=attachments.get('complete-rule-catalog')||[],items=attachments.get('runtime-items')||[],observations=attachments.get('all-card-observations')||[];
 if(catalog.length!==1||items.length!==1||observations.length!==16)throw Error('Missing or duplicate runtime catalog/observation evidence');
 const cards=catalog[0]['Hero Deck Cards']||[],observed=observations.flat(),ids=new Set(observed.map(r=>r.id));
 if(ids.size!==observed.length||ids.size!==cards.length||cards.some(c=>!ids.has(c['Card ID'])))throw Error('Incomplete or duplicated Hero observation evidence');
 return {catalog:catalog[0],items:items[0],observations:observed};
}
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const write=(p,v)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n')};
function run(){
 const [mode,n,m]=process.argv.slice(2);
 const sha=process.env.GITHUB_SHA||require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),fingerprint=E.fingerprint();
 if(mode==='receipt'){
  const shard=Number(n),total=Number(m);
  if(!Number.isSafeInteger(shard)||!Number.isSafeInteger(total)||shard<1||shard>total)throw Error('Invalid shard coordinates');
  write('test-results/browser-receipt.json',{sha,fingerprint,shard,total,outcome:process.env.SHARD_OUTCOME||'unknown'});
  return;
 }
 if(mode!=='merge')throw Error('Expected receipt or merge');
 const total=Number(n);
 if(!Number.isSafeInteger(total)||total<1)throw Error('Invalid shard total');
 const parts=[],receipts=[];
 // Keep whatever valid browser report files exist for diagnostics if any job fails.
 for(let shard=1;shard<=total;shard++){
  const dir=path.join('test-results','shards','mechanics-browser-'+shard);
  if(fs.existsSync(path.join(dir,'results.json')))parts.push(read(path.join(dir,'results.json')));
  if(fs.existsSync(path.join(dir,'browser-receipt.json')))receipts.push([shard,read(path.join(dir,'browser-receipt.json'))]);
 }
 if(parts.length)write('test-results/results.json',{suites:parts.flatMap(p=>p.suites||[]),errors:parts.flatMap(p=>p.errors||[])});
 if(parts.length!==total||receipts.length!==total)throw Error('Missing browser shard report or receipt');
 for(const [shard,receipt]of receipts)validateReceipt(receipt,{sha,fingerprint,shard,total});
 const native=read('test-results/effect-native.json');
 if(native.sourceFingerprint!==fingerprint||native.exitCode!==0)throw Error('Foundation evidence is missing or stale');
 const result=merge(read('test-results/browser-manifest.json'),parts);
 write('test-results/results.json',result.report);
 const data=diagnostics(result.rows);
 write('audit/catalog.json',data.catalog);write('audit/runtime-items.json',data.items);write('audit/card-observations.json',data.observations);
 write('test-results/browser-shard-completeness.json',{sha,fingerprint,shards:total,registered:result.count,executed:result.count,stats:result.report.stats});
 console.log('Merged '+result.count+' unique registered browser tests across '+total+' isolated shards.');
}
module.exports={index,merge,validateReceipt,diagnostics};
if(require.main===module)run();
