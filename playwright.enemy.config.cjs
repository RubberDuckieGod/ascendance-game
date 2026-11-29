const {defineConfig}=require('@playwright/test');

// The Enemy consumers own an isolated room server and their evidence directory.
// Do not invoke the broad audit or its generated-file cleanup for this gate.
module.exports=defineConfig({
 testDir:'./tests/audit',
 testMatch:'enemy-mechanics-v1074.spec.cjs',
 outputDir:'./test-results/enemy-v1074-output',
 workers:1,
 timeout:45000,
 expect:{timeout:10000},
 reporter:[['list'],['json',{outputFile:process.env.AUDIT_RESULTS||'test-results/enemy-v1074-results.json'}]],
 use:{headless:true,actionTimeout:10000,navigationTimeout:20000,launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}},
});
