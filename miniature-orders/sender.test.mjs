import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sender } from './sender.mjs'
import { shopEmail } from './mail.mjs'
import { createShop } from './server.mjs'
import { once } from 'node:events'

const origin='https://ascendance-orders.onrender.com'
const env={PUBLIC_URL:origin,GMAIL_CLIENT_ID:'local',GMAIL_CLIENT_SECRET:'mock',SHOP_SECRET:'t'.repeat(40),
  ADMIN_PASSWORD:'local-test-owner-credential',WORKSHOP_PASSWORD:'local-test-fulfilment-credential'}
test('Gmail checks the mailbox, verified address, send scope, session and single-use consent',async()=>{
  let saved,identity='wrong@example.com',verified=true,scope='https://www.googleapis.com/auth/gmail.send'
  const db={async query(sql,p){
    if(sql.startsWith('INSERT'))saved=p[1]
    return {rows:saved?[{credential:saved}]:[]}
  }}
  const fetchImpl=async path=>Response.json(path.endsWith('/token')?
      {scope,access_token:'fake-access',refresh_token:'private-fixture'}:
      {email:identity,email_verified:verified})
  const gmail=sender({env,db,origin,fetchImpl})
  const flow=()=>{
    const params=new URL(gmail.start('staff-session')).searchParams
    assert.equal(params.get('redirect_uri'),origin+'/oauth/google')
    assert.equal(params.get('scope'),'openid email https://www.googleapis.com/auth/gmail.send')
    assert.equal(params.get('login_hint'),shopEmail)
    assert.equal(params.get('code_challenge_method'),'S256')
    return new URLSearchParams({state:params.get('state'),code:'example'})
  }
  assert.equal(await gmail.finish('staff-session',flow()),false)
  identity=shopEmail;verified=false
  assert.equal(await gmail.finish('staff-session',flow()),false)
  verified=true
  const req=flow()
  assert.equal(await gmail.finish('unknown',req),false)
  assert.equal(await gmail.finish('staff-session',req),true)
  assert.equal(await gmail.finish('staff-session',req),false)
  assert.equal(saved.includes('private-fixture'),false)
  assert.equal((await gmail.current()).gmail,'connected')
  scope='openid email'
  assert.equal(await gmail.finish('staff-session',flow()),false)
})
test('Only the owner may start Google authorization. Off mode does not start payments.',async t=>{
  const server=createShop({db:{},env})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const api='http://127.0.0.1:'+server.address().port+'/api'
  const post=(path,data,cookie='')=>fetch(api+path,{method:'POST',headers:{'Content-Type':'application/json',origin,cookie},body:JSON.stringify(data)})
  const login=async password=>(await post('/login',{password})).headers.get('set-cookie').split(';')[0]
  const staff=await login(env.WORKSHOP_PASSWORD)
  assert.equal((await post('/gmail/start',{},staff)).status,403)
  const owner=await login(env.ADMIN_PASSWORD)
  assert.equal((await post('/gmail/start',{},owner)).status,200)
  await post('/logout',{},owner)
  assert.equal((await post('/gmail/start',{},owner)).status,403)
  assert.deepEqual(await (await fetch(api+'/config')).json(),{stripe:false,paypal:false,mode:'off',stripeTax:false,paintVersion:1})
})
