import { createServer } from 'node:http'
import { createHmac, randomUUID, randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import pg from 'pg'
import { heroes, quote } from './catalogue.mjs'
import { providers } from './providers.mjs'
import { sender } from './sender.mjs'
import { mailer, shopEmail } from './mail.mjs'

const guide = 'https://ascendance-box-guide.onrender.com'
const pages = new Map(['/admin','/track','/admin.js','/track.js','/desk.css'].map(path => {
  const file = path.includes('.') ? path : path+'.html'
  const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html'
  return [path,{type,data:readFileSync(new URL('./public'+file,import.meta.url))}]
}))
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const states = ['Paid','Printing','Painting','Packing','Shipped','Delivered','On hold']
const same = (a,b) => typeof a==='string' && typeof b==='string' &&
  Buffer.byteLength(a)===Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a),Buffer.from(b))
const timestamp = d => new Date(d).toISOString()
// Store tax as a receipt line, never a purchasable item. A zero-value line
// identifies an automatic-tax session even while the address is unknown.
// Older sessions have no such line. All amounts are in cents.
// A custom reference is a constrained list of pen strokes, never a file, URL,
// free text or an instruction to the payment provider. One design per painted
// hero also covers copies in sets. Validate the original cart before bundling.
const inRange = (n,min,max) => Number.isInteger(n) && min<=n && n<=max
const fields = (o,names) => o && typeof o==='object' && !Array.isArray(o) &&
  Object.keys(o).every(k=>names.includes(k))
function validStroke(s) {
  if(!Array.isArray(s) || s.length!==7) return false
  const [tool,color,width,opacity,shade,protect,xy]=s
  return (tool==='p' || tool==='e') && typeof color==='string' && /^#[0-9a-f]{6}$/i.test(color) &&
    inRange(width,1,160) && inRange(opacity,5,100) && inRange(shade,0,1) && inRange(protect,0,1) &&
    Array.isArray(xy) && xy.length>=2 && xy.length%2===0 &&
    xy.every((n,i)=>inRange(n,0,i%2===0?1199:1799))
}
function validSide(side) {
  return fields(side,['mask','strokes']) && inRange(side.mask,0,63) &&
    Array.isArray(side.strokes) && side.strokes.length<=4000 && side.strokes.every(validStroke)
}
function validPaint(paint,cart) {
  if(!Array.isArray(paint) || !inRange(paint.length,1,heroes.length)) return false
  const seen=new Set()
  for(const entry of paint) {
    if(!fields(entry,['hero','f','b']) || typeof entry.hero!=='string' || !/^H\d{3}$/.test(entry.hero) ||
       !cart[Number(entry.hero.slice(1))-1]?.[1] || seen.has(entry.hero) ||
       (entry.f===undefined && entry.b===undefined) ||
       (entry.f!==undefined && !validSide(entry.f)) || (entry.b!==undefined && !validSide(entry.b))) return false
    seen.add(entry.hero)
  }
  return true
}
// Attach this snapshot once to the first merchandise line of the existing
// JSONB document. Strip it before pricing, emailing or returning any receipt.
const orderPaint = o => o.items[0]?.paint
function invoiceLines(items, stripeTax, tax=0, paint) {
  const lines=items.slice()
  if(paint) lines[0]={...lines[0],paint}
  if(stripeTax) lines.push({kind:'sales_tax',name:'Sales tax',unit:tax,quantity:1})
  return lines
}
function breakdown(o) {
  const last=o.items.at(-1)
  const stripeTax=last?.kind==='sales_tax'
  const items=(stripeTax ? o.items.slice(0,-1) : o.items).map(({name,unit,quantity})=>({name,unit,quantity}))
  const tax=stripeTax ? last.unit : 0
  const shipping=o.amount-tax-items.reduce((n,x)=>n+x.unit*x.quantity,0)
  return {items,stripeTax,tax,shipping}
}
function receipt(o) {
  const {items,tax,shipping}=breakdown(o)
  return {
    number:'CG-'+String(o.number).padStart(5,'0'), created:timestamp(o.created), updated:timestamp(o.updated),
    provider:o.provider, amount:o.amount, shipping, tax, items, status:o.status, note:o.note, tracking:o.tracking
  }
}
function reply(res,status,body={}) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
  res.end(JSON.stringify(body))
}
function orderArgs(o) {
  const {items,tax,shipping,stripeTax}=breakdown(o)
  return {id:o.id,amount:o.amount-tax,provider:o.provider,providerId:o.provider_id,items,shipping,stripeTax}
}
function textOK(s,n) {
  return typeof s==='string' && s.length<=n && !/[\0-\x08\x0b-\x1f\x7f]/.test(s)
}
export function createShop({db,env=process.env,pay=providers(env),sendMail=mailer(env)}) {
  const origin = env.PUBLIC_URL || env.RENDER_EXTERNAL_URL || 'https://ascendance-orders.onrender.com'
  const mode = env.PAYMENTS_MODE==='test' ? 'test' : 'live'
  const enabled = env.PAYMENTS_MODE===mode
  const passwords = [env.ADMIN_PASSWORD,env.WORKSHOP_PASSWORD].filter(p=>p && p.length>=16)
  const ready = Boolean(db && passwords.length && env.SHOP_SECRET?.length>=32)
  const gmail=sender({db,env,origin})
  async function emailStatus(){
    const g=await gmail.current()
    const send=mode==='live' ? (g.send || sendMail) : null
    return {gmail:g.gmail,send,emailEnabled:Boolean(send)}
  }
  const available = p => Boolean(ready && enabled && ['stripe','paypal'].includes(p) && pay.available[p]===true)
  const stripeTax = env.STRIPE_TAX_ENABLED==='true'
  // Never route a new tax-enabled order through an untaxed provider. Keep
  // earlier sessions verifiable even if the shop's tax setting has changed.
  const canStart = p => available(p) && (!stripeTax || p==='stripe')
  const sign = v => createHmac('sha256',env.SHOP_SECRET).update(v).digest('base64url')
  const token = id => id+'.'+sign('track:'+mode+':'+id)
  const url = o => origin+'/track#'+token(o.id)
  const staff = o => ({...receipt(o), id:o.id,name:o.name,email:o.email,address:o.address,trackUrl:url(o),notified:o.notified,
    customHeroes:(o.paint_heroes || orderPaint(o)?.map(entry=>entry.hero) || []).map(id=>heroes[Number(id.slice(1))-1])})
  const one = async (sql,params) => (await db.query(sql,params)).rows[0]
  const byId = id => one('SELECT * FROM miniature_orders WHERE mode=$1 AND id=$2',[mode,id])
  const sessions = new Map(), rates = new Map()
  function limited(key,limit) {
    const now=Date.now()
    let item=rates.get(key)
    if(!item || item.until<now) rates.set(key,item={until:now+60000,n:0})
    if(rates.size>5000) for(const [k,v] of rates) if(v.until<now) rates.delete(k)
    return ++item.n>limit
  }
  async function notify(o,workshop=false) {
    const {send}=await emailStatus()
    if(!send) return false
    const {number,status,note,tracking,amount,items,updated,tax,shipping}=receipt(o)
    const title=workshop ? 'New miniature order '+number : 'Your miniature order '+number+' - '+status
    const content = [
      'The Two Copper Goblins', title, '',
      ...items.map(x=>x.quantity+' x '+x.name),
      'Miniatures $'+((amount-shipping-tax)/100).toFixed(2),
      'US shipping $'+(shipping/100).toFixed(2),
      'Sales tax $'+(tax/100).toFixed(2),
      'Total paid $'+(amount/100).toFixed(2)+' USD',
      '',note,tracking ? 'Tracking number '+tracking : '',
      workshop ? 'View this paid order in the shop dashboard' : 'Follow your order with this private link',
      workshop ? origin+'/admin' : url(o)
    ].filter(x=>x!=='').join('\n')
    const sent=await send({to:workshop?shopEmail:o.email,title,content,
      key:o.id+'-'+(workshop?'shop':updated)}).catch(()=>false)
    if(sent) {
      const field=workshop?'shop_notified':'notified'
      await db.query('UPDATE miniature_orders SET '+field+'=true WHERE id=$1 AND updated=$2',[o.id,o.updated])
    }
    return sent
  }
  async function settle(o) {
    if(o.payment_id || !o.provider_id || !available(o.provider)) return o
    const quote=orderArgs(o)
    const verified=await pay.confirm(quote)
    if(!verified) return o
    const {amount,currency,name,address,email,paymentId}=verified
    const tax=quote.stripeTax ? verified.tax : (verified.tax ?? 0)
    if(!Number.isSafeInteger(tax) || tax<0 || (!quote.stripeTax && tax!==0) ||
       !Number.isSafeInteger(amount) || amount!==quote.amount+tax || currency!=='USD' ||
       !name || !address || !email || !paymentId) throw Error('Provider mismatch')
    // A signed webhook and the buyer's return can race. Only the winner notifies.
    const changed=await one("UPDATE miniature_orders SET payment_id=$1, name=$2, address=$3, email=$4, amount=$6, items=$7, status='Paid', checkout_url=NULL, updated=now() WHERE id=$5 AND payment_id IS NULL RETURNING *",
      [paymentId,name,address,email,o.id,amount,JSON.stringify(invoiceLines(quote.items,quote.stripeTax,tax,orderPaint(o)))])
    if(changed && mode==='live') await Promise.allSettled([notify(changed),notify(changed,true)])
    return byId(o.id)
  }
  async function checkout(body,res) {
    const {cart,requestId,provider,paint}=body
    const product=quote(cart)
    if(!product || typeof requestId!=='string' || !uuid.test(requestId)) return reply(res,400)
    if(paint!==undefined) {
      if(!validPaint(paint,cart)) return reply(res,400,{error:'invalid_paint'})
      if(Buffer.byteLength(JSON.stringify(paint))>512*1024) return reply(res,413,{error:'paint_too_large'})
    }
    if(!canStart(provider)) return reply(res,503)
    const {items,amount}=product
    const args=[randomUUID(),mode,requestId,provider,JSON.stringify(invoiceLines(items,stripeTax,0,paint)),amount]
    let o=await one('INSERT INTO miniature_orders(id,mode,request_id,provider,items,amount) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(mode,request_id) DO NOTHING RETURNING *',args)
    if(!o) {
      o=await one('SELECT * FROM miniature_orders WHERE mode=$1 AND request_id=$2 AND provider=$3',[mode,requestId,provider])
      if(!o) return reply(res,409)
      const previous=orderArgs(o)
      if(previous.amount!==amount || !isDeepStrictEqual(previous.items,items) ||
         !isDeepStrictEqual(orderPaint(o),paint)) return reply(res,409)
      if(o.payment_id) return reply(res,200,{url:url(o)})
      if(previous.stripeTax!==stripeTax || Date.now()-new Date(o.created).getTime()>2*3600000) return reply(res,409,{error:'expired'})
      if(o.checkout_url) return reply(res,200,{url:o.checkout_url})
    }
    const hosted=await pay.start({...orderArgs(o),returnUrl:url(o),cancelUrl:guide+'/order.html?cancelled=1'})
    await db.query('UPDATE miniature_orders SET provider_id=$1,checkout_url=$2 WHERE id=$3 AND provider_id IS NULL',
      [hosted.id,hosted.url,o.id])
    return reply(res,200,{url:hosted.url})
  }
  async function update(id,b,res) {
    if(!states.includes(b.status)||!textOK(b.note,500)||!textOK(b.tracking,100)||
       !Number.isFinite(Date.parse(b.updated))||typeof b.notify!=='boolean') return reply(res,400)
    const o=await byId(id)
    if(!o?.payment_id) return reply(res,404)
    if(timestamp(o.updated)!==b.updated) return reply(res,409)
    const changed=b.status!==o.status || b.note!==o.note || b.tracking!==o.tracking
    if(!changed && o.notified) return reply(res,200,{order:staff(o),sent:true})
    const saved=await one("UPDATE miniature_orders SET status=$1,note=$2,tracking=$3,notified=false,updated=greatest(now(),updated+interval '1 millisecond') WHERE id=$4 AND updated=$5 RETURNING *",
      [b.status,b.note,b.tracking,id,b.updated])
    if(!saved) return reply(res,409)
    const sent=b.notify && await notify(saved)
    return reply(res,200,{order:staff(await byId(id)),sent})
  }

  async function handle(req,res) {
    const {pathname:p,searchParams}=new URL(req.url,origin)
    const post=req.method==='POST'
    const from=req.headers.origin
    const apiPublic=p==='/api/config'||p==='/api/checkout'
    const hook=/^\/api\/webhooks\/(stripe|paypal)$/.exec(p)
    const peer=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1).trim()
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('X-Frame-Options','DENY')
    const frame=p==='/admin' ? guide+'/paint.html' : "'none'"
    res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; frame-src "+frame)
    if(apiPublic && from===guide) {
      res.setHeader('Access-Control-Allow-Origin',guide)
      res.setHeader('Vary','Origin')
      res.setHeader('Access-Control-Allow-Methods','POST, GET, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers','Content-Type')
      if(req.method==='OPTIONS') return reply(res,204)
    }
    if(req.method==='GET'){
      if(p==='/healthz') return reply(res,200,{ok:true})
      if(p==='/') {res.writeHead(302,{Location:guide+'/order.html'}); return res.end()}
      if(pages.has(p)){
        const file=pages.get(p)
        res.writeHead(200,{'Content-Type':file.type+'; charset=utf-8','X-Robots-Tag':'noindex, nofollow'})
        return res.end(file.data)
      }
      if(p==='/api/config') return reply(res,200,{mode:enabled&&ready?mode:'off',stripe:canStart('stripe'),
        paypal:canStart('paypal'),stripeTax:stripeTax&&canStart('stripe'),paintVersion:1})
    } else if(!post) return reply(res,405)
    if(!ready) return reply(res,503)
    if(post && !hook && (from!==(p==='/api/checkout'?guide:origin) ||
        req.headers['content-type']?.split(';')[0].trim()!=='application/json')) return reply(res,403)
    if(!hook && limited(peer,160)) return reply(res,429)
    const sid=req.headers.cookie?.match(/(?:^|;\s*)__Host-shop=([a-f0-9]{64})(?:;|$)/)?.[1]
    const cookie=(val,age)=>res.setHeader('Set-Cookie','__Host-shop='+val+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age)
    const auth=sessions.get(sid)
    const logged=auth?.until>Date.now()
    const owner=Boolean(logged && auth.owner)
    if(req.method==='GET' && p==='/oauth/google'){
      const ok=owner && await gmail.finish(sid,searchParams).catch(()=>false)
      res.writeHead(303,{Location:'/admin?gmail='+(ok?'connected':'error')})
      return res.end()
    }
    if(p.startsWith('/api/orders') && !logged) return reply(res,401)
    if(post && p==='/api/checkout' && (limited('buy:'+peer,18) || limited('buy-total',100))) return reply(res,429)
    let b={}
    if(post) {
      let size=0
      const maxBytes=hook ? 524288 : p==='/api/checkout' ? 544*1024 : 8192
      const chunks=[]
      for await(const part of req){
        if((size+=part.length)>maxBytes) return reply(res,413)
        chunks.push(part)
      }
      const raw=Buffer.concat(chunks)
      if(hook){
        const provider=hook[1]
        if(!available(provider)) return reply(res,503)
        let event
        try{event=await pay.webhook(provider,raw,req.headers)}catch{return reply(res,400)}
        if(event){
          const order=await one('SELECT * FROM miniature_orders WHERE mode=$1 AND provider=$2 AND provider_id=$3',[mode,provider,event.providerId])
          if(order) await settle(order)
        }
        return reply(res,200)
      }
      try{b=JSON.parse(raw.toString('utf8'))}catch{return reply(res,400)}
      if(!b || Array.isArray(b) || typeof b!=='object') return reply(res,400)
      if(size>8192 && b.paint===undefined) return reply(res,413)
    }
    if(post && p==='/api/login'){
      if(limited('login:'+peer,8) || limited('login-total',60)) return reply(res,429)
      const supplied=sign('login:'+String(b.password))
      if(typeof b.password!=='string' || !passwords.some(v=>same(sign('login:'+v),supplied))) return reply(res,401)
      for(const [key,expires] of sessions) if(expires.until<Date.now()) sessions.delete(key)
      const id=randomBytes(32).toString('hex')
      sessions.delete(sid)
      sessions.set(id,{until:Date.now()+8*3600000,owner:same(b.password,env.ADMIN_PASSWORD)})
      cookie(id,28800)
      return reply(res,200)
    }
    if(post && p==='/api/gmail/start'){
      if(!owner)return reply(res,403)
      const location=gmail.start(sid)
      return location ? reply(res,200,{url:location}) : reply(res,503)
    }
    if(post && p==='/api/logout'){sessions.delete(sid);cookie('',0);return reply(res,200)}
    if(post && p==='/api/checkout') return checkout(b,res)
    if(post && p==='/api/track'){
      if(typeof b.token!=='string') return reply(res,400)
      const id=b.token.split('.')[0]
      if(!uuid.test(id) || !same(token(id),b.token)) return reply(res,404)
      const row=await byId(id)
      if(!row) return reply(res,404)
      const o=await settle(row)
      return o.payment_id ? reply(res,200,{order:receipt(o),mode}) : reply(res,202,{pending:true})
    }
    if(!post && p==='/api/orders'){
      const {emailEnabled,gmail:status}=await emailStatus()
      const before=searchParams.get('before')||'9999-12-31T00:00:00.000Z'
      if(!Number.isFinite(Date.parse(before)))return reply(res,400)
      // Even a full page of large designs should fetch only the hero IDs.
      const {rows}=await db.query(`SELECT id,number,name,email,address,provider,amount,status,note,tracking,
        created,updated,notified,items #- '{0,paint}' AS items,
        jsonb_path_query_array(items,'$[0].paint[*].hero') AS paint_heroes
        FROM miniature_orders WHERE payment_id IS NOT NULL AND mode=$1 AND created<$2
        ORDER BY created DESC,number DESC LIMIT 51`,[mode,before])
      return reply(res,200,{orders:rows.slice(0,50).map(staff),emailEnabled,mode,owner,gmail:status,next:rows.length>50?timestamp(rows[49].created):null})
    }
    if(!post && p.startsWith('/api/orders/') && p.endsWith('/paint') && uuid.test(p.slice(12,-6))) {
      const o=await byId(p.slice(12,-6))
      if(!o?.payment_id || !orderPaint(o)) return reply(res,404)
      return reply(res,200,{paint:orderPaint(o)})
    }
    if(post && p.startsWith('/api/orders/') && uuid.test(p.slice(12))) return update(p.slice(12),b,res)
    return reply(res,404)
  }
  return createServer((req,res)=>handle(req,res).catch(()=>{
    console.error('Order request failed. Check provider configuration and database availability.')
    if(!res.headersSent)reply(res,503,{error:'unavailable'})
    else res.end()
  }))
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const env=process.env
  const db=env.DATABASE_URL?new pg.Pool({connectionString:env.DATABASE_URL,max:4,connectionTimeoutMillis:12000,idleTimeoutMillis:15000}):null
  db?.on('error',()=>console.error('Idle database connection closed.'))
  if(db) {
    try{await db.query('SELECT id FROM miniature_orders LIMIT 0')}
    catch{console.error('Could not open order database. Check the service role and schema.'); process.exit(1)}
  }
  createShop({db}).listen(Number(env.PORT||10000),'0.0.0.0',()=>console.log('Order desk ready'))
}
