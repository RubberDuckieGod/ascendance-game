'use strict';
const fs=require('node:fs'),E=require('./effect-evidence.cjs');
const reference=JSON.parse(fs.readFileSync('audit/workbook-reference-v10.52.json','utf8'));
const contracts=E.contracts();
const reviewed=new Map(contracts.records.map(record=>[record.sheet+' :: '+record.id,record]));
const evidencePath=process.argv[2]||'test-results/effect-evidence.json';
const reportPath=process.argv[3]||'audit/coverage.json';
const evidence=fs.existsSync(evidencePath)?JSON.parse(fs.readFileSync(evidencePath,'utf8')):null;
const verify=E.evidenceVerifier(evidence,contracts);
const sheets=['Hero Deck Cards','Equipment','Loot Deck'];
const rows=sheets.flatMap(sheet=>reference.sheets[sheet].map(c=>{
 const id=c['Card ID'],record=reviewed.get(sheet+' :: '+id);
 const overrides=sheet==='Loot Deck'?reference.userOverrides?.LootRules:reference.userOverrides?.HeroCardRules;
 const rules=overrides?.[id]||c['Rules Text']||c.Effect||[c['Ability 1'],c['Ability 2']].filter(Boolean).join('\n');
 const problem=!record?'No reviewed complete-effect contract.':record.rules!==rules?'Reviewed printed rules differ from the current workbook and overrides.':verify(record);
 return {id,kind:sheet,name:c.Name,status:problem?'UNVERIFIED':'VERIFIED',note:problem||'All reviewed printed clauses have passing oracles for the current source fingerprint.',...(problem?{}:{sourceFingerprint:evidence.sourceFingerprint,clauses:record.clauses})};
}));
fs.writeFileSync(reportPath,JSON.stringify(rows,null,2)+'\n');
const unverified=rows.filter(r=>r.status!=='VERIFIED').length;
console.error('Full-effect item coverage: '+(rows.length-unverified)+' verified; '+unverified+' unverified; '+rows.length+' total. Status, Enemy, Location and campaign certification are separate outstanding scopes.');
for(const sheet of sheets){
 const entries=rows.filter(row=>row.kind===sheet);
 console.error(sheet+' coverage: '+entries.filter(row=>row.status==='VERIFIED').length+' verified of '+entries.length+'.');
}
process.exitCode=unverified?1:0;
