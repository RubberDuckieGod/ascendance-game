import { createCipheriv, createDecipheriv, createHash, randomBytes, hkdfSync } from 'node:crypto'
import { shopEmail, mailer } from './mail.mjs'

const sendScope='https://www.googleapis.com/auth/gmail.send'
const nonce=()=>randomBytes(32).toString('base64url')
export function sender({db,env,origin,fetchImpl=fetch}){
  const attempts=new Map()
  const client_id=env.GMAIL_CLIENT_ID
  const configured=Boolean(client_id && env.GMAIL_CLIENT_SECRET && env.SHOP_SECRET?.length>=32)
  const redirect_uri=origin+'/oauth/google'
  const key=()=>hkdfSync('sha256',env.SHOP_SECRET,shopEmail,'gmail-refresh-v1',32)
  function encrypt(token){
    const iv=randomBytes(12)
    const cipher=createCipheriv('aes-256-gcm',key(),iv)
    cipher.setAAD(Buffer.from(shopEmail))
    const data=Buffer.concat([cipher.update(token,'utf8'),cipher.final()])
    return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64url')
  }
  function decrypt(token){
    const data=Buffer.from(token,'base64url')
    const decipher=createDecipheriv('aes-256-gcm',key(),data.subarray(0,12))
    decipher.setAuthTag(data.subarray(12,28))
    decipher.setAAD(Buffer.from(shopEmail))
    return Buffer.concat([decipher.update(data.subarray(28)),decipher.final()]).toString('utf8')
  }
  async function get(){
    if(!configured)return null
    const result=await db.query('SELECT credential FROM shop_sender WHERE mailbox=$1',[shopEmail])
    if(!result.rows.length) return null
    try{return decrypt(result.rows[0].credential)}catch{return null}
  }
  function start(sid){
    if(!configured)return null
    for(const [s,old] of attempts)if(old.expires<Date.now()||old.sid===sid)attempts.delete(s)
    const state=nonce(),verifier=nonce()
    attempts.set(state,{sid,verifier,expires:Date.now()+600000})
    const query=new URLSearchParams({client_id,redirect_uri,state,response_type:'code',
      scope:'openid email '+sendScope,login_hint:shopEmail,prompt:'consent select_account',
      access_type:'offline',code_challenge_method:'S256',
      code_challenge:createHash('sha256').update(verifier).digest('base64url')})
    return 'https://accounts.google.com/o/oauth2/v2/auth?'+query
  }
  async function finish(sid,query){
    const code=query.get('code'),state=query.get('state')
    const a=attempts.get(state)
    if(!configured||!code||!a||a.expires<=Date.now()||a.sid!==sid)return false
    attempts.delete(state)
    const options={redirect:'error',signal:AbortSignal.timeout(12000)}
    const tokens=await fetchImpl('https://oauth2.googleapis.com/token',{...options,method:'POST',
      body:new URLSearchParams({client_id,client_secret:env.GMAIL_CLIENT_SECRET,code,
        redirect_uri,grant_type:'authorization_code',code_verifier:a.verifier})})
    if(!tokens.ok)return false
    const {refresh_token,access_token,scope}=await tokens.json()
    if(!access_token||!refresh_token||!scope?.split(' ').includes(sendScope))return false
    const info=await fetchImpl('https://openidconnect.googleapis.com/v1/userinfo',{...options,headers:{Authorization:'Bearer '+access_token}})
    if(!info.ok)return false
    const profile=await info.json()
    if(profile.email_verified!==true||profile.email?.toLowerCase()!==shopEmail)return false
    await db.query('INSERT INTO shop_sender(mailbox,credential) VALUES($1,$2) ON CONFLICT (mailbox) DO UPDATE SET credential=$2,updated=now()',[shopEmail,encrypt(refresh_token)])
    return true
  }
  async function current(){
    const token=await get()
    if(token)return {gmail:'connected',send:mailer({...env,GMAIL_REFRESH_TOKEN:token})}
    return {gmail:configured?'available':'unconfigured',send:null}
  }
  return {start,finish,current}
}
