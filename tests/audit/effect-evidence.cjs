'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
function fingerprint(){
 const paths=[...fs.readdirSync('.').filter(p=>/\.(?:js|cjs|html)$/.test(p)),...files('public').filter(p=>/\.(?:js|html|json)$/.test(p)),...files('server').filter(p=>/\.js$/.test(p)),...files('tests').filter(p=>/\.(?:js|cjs|py)$/.test(p)),'audit/workbook-reference-v10.52.json','audit/effect-contracts.json','package.json','package-lock.json'];
 return hash([...new Set(paths)].sort().map(p=>p+'\0'+hash(fs.readFileSync(p))).join('\n'));
}
function contracts(){return JSON.parse(fs.readFileSync('audit/effect-contracts.json','utf8'));}
function required(kind){return [...new Set(contracts().records.flatMap(r=>r.clauses.flatMap(c=>c[kind]||[])))];}
function browserPassed(report){
 const passed=[];
 function visit(s){for(const spec of s.specs||[])for(const t of spec.tests||[]){
  if(t.expectedStatus==='passed'&&t.results?.length&&t.results.every(r=>r.status==='passed'))passed.push(path.basename(spec.file||s.file||'')+' :: '+spec.title);
 }for(const child of s.suites||[])visit(child);}
 visit(report);return passed;
}
function evidenceVerifier(evidence,reviewed=contracts()){
 if(!evidence||evidence.schema!==1)return ()=> 'No current full-effect evidence.';
 if(evidence.sourceFingerprint!==fingerprint())return ()=> 'Evidence source fingerprint is stale.';
 if(evidence.contractHash!==hash(JSON.stringify(reviewed)))return ()=> 'Reviewed effect contracts changed.';
 if(evidence.native?.exitCode!==0||evidence.native?.command!=='npm test')return ()=> 'Foundation suite did not pass.';
 if(evidence.native.sourceFingerprint!==evidence.sourceFingerprint)return ()=> 'Native and browser evidence refer to different sources.';
 const browser=new Set(Array.isArray(evidence.browserPassed)?evidence.browserPassed:[]);
 const native=new Set(Array.isArray(evidence.native.passed)?evidence.native.passed:[]);
 return record=>{
  if(!Array.isArray(record.clauses)||!record.clauses.length)return 'No reviewed effect clauses.';
  for(const clause of record.clauses){
   if(!clause.text||!((clause.browser||[]).length+(clause.native||[]).length))return 'A clause lacks an independent oracle.';
   for(const title of clause.browser||[])if(!browser.has(title))return 'Missing passing browser oracle: '+title;
   for(const title of clause.native||[])if(!native.has(title))return 'Missing passing native oracle: '+title;
  }
  return null;
 };
}
function evidenceProblem(record,evidence){return evidenceVerifier(evidence)(record);}
module.exports={hash,fingerprint,contracts,required,browserPassed,evidenceProblem,evidenceVerifier};
if(require.main===module){
 const native=JSON.parse(fs.readFileSync('test-results/effect-native.json','utf8'));
 const focusedReport='test-results/effect-browser.json';
 const reportPath=process.argv[2]||focusedReport;
 const bytes=fs.readFileSync(reportPath);
 const sourceFingerprint=fingerprint();
 if(path.resolve(reportPath)===path.resolve(focusedReport)){
  const provenance=JSON.parse(fs.readFileSync('test-results/effect-browser-source.json','utf8'));
  if(provenance.sourceFingerprint!==sourceFingerprint||provenance.reportHash!==hash(bytes))throw Error('Focused browser evidence differs from the tested source or report.');
 }
 const report=JSON.parse(bytes);
 const reviewed=contracts();
 const evidence={schema:1,sourceFingerprint,contractHash:hash(JSON.stringify(reviewed)),native,browserPassed:browserPassed(report),workflowRun:process.env.GITHUB_RUN_ID||null,headSha:process.env.GITHUB_SHA||null};
 const verify=evidenceVerifier(evidence,reviewed);
 for(const record of reviewed.records){const problem=verify(record);if(problem)throw Error(record.id+': '+problem);}
 fs.writeFileSync('test-results/effect-evidence.json',JSON.stringify(evidence,null,2)+'\n');
 console.log('Current full-effect evidence: '+reviewed.records.map(r=>r.id).join(', '));
}
