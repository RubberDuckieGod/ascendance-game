const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'./tests/audit',testMatch:'iphone-layout-v1074.spec.cjs',
 outputDir:'./test-results/iphone-v1074-output',workers:1,timeout:45000,
 expect:{timeout:10000},reporter:[['list'],['json',{outputFile:process.env.AUDIT_RESULTS||'test-results/iphone-v1074-results.json'}]],
 use:{headless:true,actionTimeout:10000,navigationTimeout:20000,launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}}
});
