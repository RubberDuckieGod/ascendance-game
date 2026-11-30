'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),R=require('../server/party-chat-v1078.js');
const peer=(room,role)=>({room,role,joinReady:true,readyState:1,messages:[]});
const send=(ws,m)=>ws.messages.push(structuredClone(m));
const packet=(r,a,id,text,now=100000)=>R.handle(r,a.room,a,'PARTY_CHAT_SEND1078',{id,text,hero:'Forged',from:'Forged'},send,now);
test('party messages are room-only, server-attributed, plain text and independent of the active turn',()=>{
 const a=peer('ROOM-A','Lyra'),b=peer('ROOM-A','Mira'),outside=peer('ROOM-B','Aldric'),notJoined={...peer('ROOM-A','Rowan'),joinReady:false},game={gold:37,round:4};const r={clients:new Set([a,b,outside,notJoined]),latestState:{game},revision:8,turnAuthority3300:{turnHero:'Mira',resolving:true},enemyActivation1074:{token:'busy'}};
 packet(r,a,'one','<img src=x onerror=alert(1)>');
 assert.equal(a.messages.length,1);assert.deepEqual(a.messages,b.messages);assert.equal(outside.messages.length,0);assert.equal(notJoined.messages.length,0);
 assert.deepEqual(a.messages[0].data.message,{seq:1,hero:'Lyra',clientId:'one',text:'<img src=x onerror=alert(1)>',at:new Date(100000).toISOString()});
 assert.equal(r.latestState.game,game);assert.equal(r.revision,8);assert.deepEqual(game,{gold:37,round:4});
 packet(r,a,'one','<img src=x onerror=alert(1)>');assert.equal(a.messages.length,2);assert.equal(b.messages.length,1);
 packet(r,a,'one','changed');assert.equal(a.messages.at(-1).type,'PARTY_CHAT_REJECTED1078');assert.equal(b.messages.length,1);
 packet(r,notJoined,'two','not joined');assert.equal(b.messages.length,1);
});
test('empty/oversized/invalid messages and flooding are rejected; rate survives reconnect',()=>{
 const a=peer('ROOM','Rowan'),b=peer('ROOM','Mira'),r={clients:new Set([a,b])};
 for(const [id,text] of [['blank','   '],['long','x'.repeat(501)],['bad|id','hello'],['control','hello\u0000']]){packet(r,a,id,text);assert.equal(a.messages.at(-1).type,'PARTY_CHAT_REJECTED1078')}
 for(let i=0;i<R.RATE_COUNT;i++)packet(r,a,'msg-'+i,'hello',100000);
 assert.equal(b.messages.length,R.RATE_COUNT);r.clients.delete(a);const c=peer('ROOM','Rowan');r.clients.add(c);
 packet(r,c,'new','rate limited',100001);assert.match(c.messages.at(-1).data.reason,/quickly/);
 packet(r,c,'new','after window',110001);assert.equal(b.messages.length,R.RATE_COUNT+1);
});
test('history survives reconnect in the room, is bounded, and resets with a new campaign',()=>{
 const a=peer('ROOM','Aldric'),r={clients:new Set([a])};
 for(let i=0;i<125;i++)packet(r,a,'id-'+i,'line '+i,100000+i*10000);
 r.clients.delete(a);const b=peer('ROOM','Aldric');r.clients.add(b);
 R.handle(r,'ROOM',b,'PARTY_CHAT_HISTORY_REQUEST1078',{},send);const before=b.messages.at(-1).data;
 assert.equal(before.messages.length,100);assert.equal(before.messages[0].text,'line 25');assert.equal(before.messages.at(-1).seq,125);
 R.reset(r,'ROOM',send);const after=b.messages.at(-1).data;assert.notEqual(after.epoch,before.epoch);assert.deepEqual(after.messages,[]);
 packet(r,b,'fresh','new story',1400000);assert.equal(b.messages.at(-1).data.message.seq,1);
});
