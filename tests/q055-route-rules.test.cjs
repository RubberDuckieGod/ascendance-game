'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const L=require('../public/location-quest-rules-33627.js');

const campaign=fs.readFileSync(require.resolve('../public/campaign56-3350.js'),'utf8');
const source=campaign.split('\n').find(line=>line.startsWith('const C56_LOCATIONS='));
const authored=Object.fromEntries(JSON.parse(source.slice(source.indexOf('=')+1,-1)).map(tile=>[tile.id,tile]));
const tile=id=>structuredClone(authored[id]);
const at=(g,id,x,y)=>{const placed=tile(id);g.tiles[`${x},${y}`]=placed;return placed;};
function quest(){
 const flags={gated:{L189:{...tile('L189'),c56GateNeed:3}}};
 const g={phase:'Hero Phase',round:2,hero:{x:0,y:0},partyHeroes:['Aldric','Lyra'],pool:[tile('L180'),tile('L187')],tiles:{'0,0':tile('L179')},
  campaign:{instanceId32537:'maelstrom',day:1,currentQuest:'Q055',activeEvent:'WE019',questStatus:{Q055:'Available'},c56Quest:{id:'Q055',resolved:false,flags}}};
 return {g,flags};
}
function browserLegal(g){
 const html=fs.readFileSync(require.resolve('../public/index.html'),'utf8');
 const ctx={g,window:{ascLocationQuestRules33627:L},DIR:['N','E','S','W'],V:{N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},OP:{N:'S',E:'W',S:'N',W:'E'},
  key:(x,y)=>`${x},${y}`,activePos:()=>g.hero};
 vm.createContext(ctx);vm.runInContext(html.slice(html.indexOf('function rot(e,n)'),html.indexOf('function terms(t)')),ctx);
 return ctx.legal;
}

test('Q055 normal placement can reach Maelstrom Rim from either actual authored neighbor',()=>{
 const {g}=quest(),rim=tile('L186'),legal=browserLegal(g);
 const fromIsle=legal(rim,{x:0,y:0}).find(p=>p.dir==='N');
 assert.ok(fromIsle);assert.equal(L.q055RoutePlacementIssue(g,'Aldric',rim,fromIsle.x,fromIsle.y,fromIsle.edges),'');
 at(g,'L185',0,-1);g.hero.y=-1;
 const fromChannel=legal(rim,g.hero).find(p=>p.dir==='N');
 assert.ok(fromChannel);assert.equal(L.q055RoutePlacementIssue(g,'Aldric',rim,fromChannel.x,fromChannel.y,fromChannel.edges),'');
 g.tiles['0,-1'].edges.N={open:true,fractured:true};
 assert.match(L.q055RoutePlacementIssue(g,'Aldric',rim,fromChannel.x,fromChannel.y,fromChannel.edges),/required revealed route/);
 g.tiles['0,-1']=tile('L180');
 assert.equal(legal(rim,g.hero).length,0);
});

test('Q055 Broken Lighthouse and Chainworks use actual connected Maelstrom Rim and keep other placement checks',()=>{
 const {g}=quest(),legal=browserLegal(g),lighthouse=tile('L187'),chainworks=tile('L189');
 at(g,'L186',0,-1);g.hero.y=-1;
 assert.equal(legal(chainworks,g.hero).length,0);
 const lighthousePlace=legal(lighthouse,g.hero).find(p=>p.dir==='N');assert.ok(lighthousePlace);
 assert.equal(L.q055RoutePlacementIssue(g,'Aldric',lighthouse,lighthousePlace.x,lighthousePlace.y,lighthousePlace.edges),'');
 at(g,'L187',0,-2);at(g,'L185',1,-1);
 const endpoint=legal(chainworks,g.hero).find(p=>p.dir==='W');
 // The printed west edge is closed, so choose a different legal branch on the Rim.
 assert.equal(endpoint,undefined);
 delete g.tiles['1,-1'];at(g,'L185',-1,0);
 const east=legal(chainworks,g.hero).find(p=>p.dir==='E');assert.ok(east);
 assert.equal(L.q055RoutePlacementIssue(g,'Aldric',chainworks,east.x,east.y,east.edges),'');
 assert.match(L.q055RoutePlacementIssue(g,'Aldric',chainworks,east.x,east.y,{N:1,E:1,S:1,W:1}),/authored open edge/);
 g.hero={x:-1,y:0};
 assert.match(L.q055RoutePlacementIssue(g,'Aldric',chainworks,east.x,east.y,east.edges),/from your Hero/);
});

test('Q055 releases the existing Chainworks once after three distinct physical route reveals',()=>{
 const {g,flags}=quest(),held=flags.gated.L189;
 at(g,'L185',0,-1);at(g,'L186',1,-1);const lighthouse=at(g,'L187',2,-1);lighthouse.faceDown=true;
 at(g,'L185',-1,0);
 assert.deepEqual(L.releaseQ055Chainworks(g),{changed:false,released:false,routeIds:['L185','L186']});
 lighthouse.faceDown=false;
 assert.deepEqual(L.releaseQ055Chainworks(g),{changed:true,released:true,routeIds:['L185','L186','L187']});
 assert.deepEqual(g.pool.map(t=>t.id),['L180','L187','L189']);assert.equal(g.pool[2],held);
 assert.equal(held.c56GateNeed,undefined);assert.equal(flags.gated.L189,undefined);
 assert.deepEqual(flags.q055ChainworksReleased33627,{round:2,routeIds:['L185','L186','L187']});
 assert.equal(L.releaseQ055Chainworks(g).changed,false);assert.equal(g.pool.filter(t=>t.id==='L189').length,1);
});

test('Q055 old snapshots cannot delete a held Chainworks or resurrect its reservation after release',()=>{
 const {g,flags}=quest(),stale=structuredClone(g);
 delete stale.campaign.c56Quest.flags.gated;
 stale.campaign.c56Quest.flags.q055ChainworksReleased33627={round:1,routeIds:['L180','L185','L186']};
 L.preserveQ055Route(g,stale);
 assert.deepEqual(stale.campaign.c56Quest.flags.gated,flags.gated);
 assert.equal(stale.campaign.c56Quest.flags.q055ChainworksReleased33627,undefined);
 const preRelease=structuredClone(g);
 at(g,'L180',0,-2);at(g,'L185',0,-1);at(g,'L186',1,-1);L.releaseQ055Chainworks(g);
 L.preserveQ055Route(g,preRelease);
 assert.equal(preRelease.campaign.c56Quest.flags.gated.L189,undefined);
 assert.deepEqual(preRelease.campaign.c56Quest.flags.q055ChainworksReleased33627,flags.q055ChainworksReleased33627);
});
