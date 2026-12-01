const {defineConfig}=require('@playwright/test');

module.exports=defineConfig({
 testDir:'./tests/audit',
 projects:[
  {name:'blight-patch',testMatch:'**/blight-patch.spec.cjs'},
  {name:'downtime',testMatch:['**/downtime.spec.cjs','**/masterworks-downtime-production.spec.cjs']}
 ],
 workers:1,
 timeout:75000,
 outputDir:'test-results/focused-audits/browser',
 reporter:[['list'],['json',{outputFile:process.env.AUDIT_RESULTS||'test-results/focused-audits/results.json'}]],
 use:{headless:true,launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}}
});
