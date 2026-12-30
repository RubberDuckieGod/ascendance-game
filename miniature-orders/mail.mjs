export const shopEmail='twocoppergoblins@gmail.com'
const post=async (url,headers,body)=>fetch(url,{method:'POST',headers,body,signal:AbortSignal.timeout(9000),redirect:'error'})
const b64=s=>Buffer.from(s).toString('base64')
export function mailer(env) {
  if(env.GMAIL_CLIENT_ID && env.GMAIL_CLIENT_SECRET && env.GMAIL_REFRESH_TOKEN){
    return async ({to,title,content})=>{
      const r=await post('https://oauth2.googleapis.com/token',{},new URLSearchParams({
        client_id:env.GMAIL_CLIENT_ID, client_secret:env.GMAIL_CLIENT_SECRET,
        refresh_token:env.GMAIL_REFRESH_TOKEN,grant_type:'refresh_token'
      }))
      if(!r.ok || /[\r\n]/.test(to))return false
      const {access_token}=await r.json()
      const message=['From: The Two Copper Goblins <'+shopEmail+'>','To: '+to,'Reply-To: '+shopEmail,
        'Subject: =?UTF-8?B?'+b64(title)+'?=','MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64','',b64(content).match(/.{1,76}/g).join('\r\n')].join('\r\n')
      const response=await post('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
        {Authorization:'Bearer '+access_token,'Content-Type':'application/json'},
        JSON.stringify({raw:Buffer.from(message).toString('base64url')}))
      return response.ok
    }
  }
  if(env.RESEND_API_KEY && env.ORDER_FROM){
    return async ({to,title,content,key})=>{
      const r=await post('https://api.resend.com/emails',
        {Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},
        JSON.stringify({from:env.ORDER_FROM,to:[to],reply_to:shopEmail,subject:title,text:content}))
      return r.ok && Boolean((await r.json()).id)
    }
  }
  return null
}

