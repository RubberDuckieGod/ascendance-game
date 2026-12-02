'use strict';
const fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {required,fingerprint,hash}=require('./effect-evidence.cjs');
const testDir='tests/audit';
const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const available=fs.readdirSync(testDir,{recursive:true}).filter(file=>file.endsWith('.spec.cjs'));
const requested=new Set(process.argv.slice(2).map(file=>path.normalize(file)));
const names=new Map();
for(const file of available){
 const name=path.basename(file),matches=names.get(name)||[];
 matches.push(path.join(testDir,file));names.set(name,matches);
}
const filters=[];
for(const identity of required('browser')){
 const separator=identity.indexOf(' :: ');
 const file=identity.slice(0,separator),title=identity.slice(separator+4);
 const matching=names.get(file);
 if(separator<=0||!title||matching?.length!==1)throw Error('Unknown or ambiguous browser oracle: '+identity);
 if(!requested.has(matching[0]))filters.push(escape(file)+' .*'+escape(title)+'$');
}
for(const file of requested){
 if(!(names.get(path.basename(file))||[]).includes(file))throw Error('Unknown audit spec: '+file);
 filters.push(escape(path.basename(file))+' ');
}
if(!filters.length)throw Error('No browser oracles are registered.');
const env={...process.env,PLAYWRIGHT_JSON_OUTPUT_NAME:'test-results/effect-browser.json'};
const sourcePath='test-results/effect-browser-source.json';
fs.rmSync(env.PLAYWRIGHT_JSON_OUTPUT_NAME,{force:true});
fs.rmSync(sourcePath,{force:true});
const sourceFingerprint=fingerprint();
const result=spawnSync(process.execPath,[require.resolve('@playwright/test/cli'),'test','--grep',filters.join('|'),
 '--workers',process.env.ASC_EFFECT_BROWSER_WORKERS||'1','--timeout','90000','--reporter=list,json','--output=test-results/effect-browser-output'],{env,stdio:'inherit'});
if(result.error)throw result.error;
if(result.status!==0)process.exit(result.status??1);
if(fingerprint()!==sourceFingerprint)throw Error('The tested source changed during the browser run. Run the effect browser checks again.');
const reportHash=hash(fs.readFileSync(env.PLAYWRIGHT_JSON_OUTPUT_NAME));
fs.writeFileSync(sourcePath,JSON.stringify({sourceFingerprint,reportHash},null,2)+'\n');
