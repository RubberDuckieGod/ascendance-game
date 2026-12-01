'use strict';
const fs=require('node:fs');

const reportPath=process.argv[2]||'test-results/results.json';
const observationPath='audit/card-observations.json';
const runtimePath='audit/runtime-items.json';
const catalogPath='audit/catalog.json';

// The checkout contains historical observations. Use only this run's attachments.
for(const file of [observationPath,runtimePath])fs.rmSync(file,{force:true});
if(!fs.existsSync(reportPath)){
 console.log('No merged browser report is available for observations.');
 process.exit(0);
}

const report=JSON.parse(fs.readFileSync(reportPath,'utf8'));
const observations=new Map();
const catalogs=new Map();
const catalogAttachments=new Map([['complete-rule-catalog',catalogPath],['runtime-items',runtimePath]]);

function collect(suite){
 for(const spec of suite.specs||[])for(const test of spec.tests||[]){
  const result=test.results?.at(-1);
  if(result?.status!=='passed')continue;
  for(const attachment of result.attachments||[]){
   if(attachment.name==='all-card-observations'){
    const rows=JSON.parse(Buffer.from(attachment.body,'base64').toString('utf8'));
    for(const row of rows)observations.set(row.id,row);
   }else if(catalogAttachments.has(attachment.name)){
    catalogs.set(catalogAttachments.get(attachment.name),Buffer.from(attachment.body,'base64'));
   }
  }
 }
 for(const child of suite.suites||[])collect(child);
}
collect(report);

if(observations.size){
 const rows=[...observations.values()].sort((left,right)=>left.id.localeCompare(right.id));
 fs.writeFileSync(observationPath,JSON.stringify(rows,null,2)+'\n');
}
for(const [file,body] of catalogs)fs.writeFileSync(file,body);
console.log(`Recovered ${observations.size} card observations and ${catalogs.size} catalogs from browser reports.`);
