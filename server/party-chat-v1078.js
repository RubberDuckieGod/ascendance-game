'use strict';
// Transient, room-scoped chat. Never enters campaign state, save files, game
// commands, or gameplay revisions. A room code grants the existing room access.
const {randomUUID}=require('node:crypto');
const MAX_MESSAGES=100,MAX_TEXT=500,MAX_RECEIPTS=512,RATE_COUNT=8,RATE_MS=10000;
const TYPES=new Set(['PARTY_CHAT_HISTORY_REQUEST1078','PARTY_CHAT_SEND1078']);
function member(room,roomName,ws){return !!ws&&ws.room===roomName&&ws.joinReady===true&&ws.readyState===1&&room.clients.has(ws)&&typeof ws.role==='string'&&ws.role.length>0;}
function state(room){return room.partyChat1078||(room.partyChat1078={epoch:randomUUID(),seq:0,messages:[],receipts:new Map(),rate:new Map()});}
const envelope=(roomName,type,data)=>({type,room:roomName,from:'SERVER',data});
function history(room,rn,ws,send){const s=state(room);send(ws,envelope(rn,'PARTY_CHAT_HISTORY1078',{epoch:s.epoch,messages:s.messages}));}
function reset(room,rn,send){delete room.partyChat1078;state(room);for(const ws of room.clients)if(member(room,rn,ws))history(room,rn,ws,send);}
function handle(room,rn,ws,type,data,send,now=Date.now()){
 if(!TYPES.has(type))return false;
 if(!member(room,rn,ws))return true;
 if(type==='PARTY_CHAT_HISTORY_REQUEST1078'){history(room,rn,ws,send);return true;}
 const id=typeof data?.id==='string'?data.id:'',text=typeof data?.text==='string'?data.text.trim():'';
 const reject=reason=>send(ws,envelope(rn,'PARTY_CHAT_REJECTED1078',{id:/^[A-Za-z0-9_-]{1,96}$/.test(id)?id:null,reason}));
 if(!/^[A-Za-z0-9_-]{1,96}$/.test(id)){reject('Invalid message identifier.');return true;}
 if(!text||text.length>MAX_TEXT||/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)){reject('Enter a message of 1–500 characters.');return true;}
 const s=state(room),key=ws.role+'|'+id,existing=s.receipts.get(key);
 if(existing){if(existing.text!==text){reject('Message identifier already used.');return true;}send(ws,envelope(rn,'PARTY_CHAT_MESSAGE1078',{epoch:s.epoch,message:existing}));return true;}
 const recent=(s.rate.get(ws.role)||[]).filter(t=>now-t<RATE_MS);
 if(recent.length>=RATE_COUNT){reject('You are sending messages too quickly. Try again in a few seconds.');return true;}
 recent.push(now);s.rate.set(ws.role,recent);
 const message={seq:++s.seq,hero:ws.role,clientId:id,text,at:new Date(now).toISOString()};
 s.messages.push(message);if(s.messages.length>MAX_MESSAGES)s.messages.shift();
 s.receipts.set(key,message);while(s.receipts.size>MAX_RECEIPTS)s.receipts.delete(s.receipts.keys().next().value);
 for(const peer of room.clients)if(member(room,rn,peer))send(peer,envelope(rn,'PARTY_CHAT_MESSAGE1078',{epoch:s.epoch,message}));
 return true;
}
module.exports={handle,reset,MAX_MESSAGES,MAX_TEXT,RATE_COUNT,RATE_MS};
