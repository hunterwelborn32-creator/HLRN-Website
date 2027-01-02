import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build,parseDriverSheet,verifyArchive,verifiedHosted} from '../tools/hosted-verified.mjs';
const read=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8'));
const row=(id,name,finish,date='12/13/2026')=>[id,date,'Track',name,String(finish),'66','1','10','1','2','0:40.000','0:41.000','2000'];
const payload=rows=>({schemaVersion:1,source:'HLRN Hosted Session / DRIVER DATA',rows});
test('one result per race ID and driver, suffixes remain separate',()=>{
  const rows=[row('123','Driver',1),row('123','Driver2',2),row('124','Driver',2),row('124','Driver2',1)];
  const db=build(payload(rows));
  assert.equal(db.audit.raceCount,2);
  assert.equal(db.audit.driverCount,2);
  assert.equal(db.profile('Driver').wins,1);
  assert.equal(db.profile('Driver2').wins,1);
  assert.equal(db.profile('Driver').averageFinish,'1.50');
  assert.equal(db.sessions[0].raceId,'124');
  assert.throws(()=>build(payload([...rows,row('123','Other',1)])),/Duplicate/);
  assert.throws(()=>build(payload([...rows,row('123','driver',3)])),/Duplicate/);
});
test('a missing first place must never promote the runner-up',()=>{
  const db=build(payload([row('123','Driver',2)]));
  assert.equal(db.sessions[0].driver,'Winner unverified');
  assert.equal(db.sessions[0].winnerVerified,false);
  assert.equal(db.profile('Driver').wins,0);
  assert.deepEqual(db.audit.missingWinnerRaceIds,['123']);
});
test('refresh cannot silently remove a previously published result',()=>{
  const before=payload([row('123','Driver',1),row('123','Other',2)]);
  assert.throws(()=>verifyArchive(before,payload([row('123','Driver',1)])),/omitted/);
  assert.equal(verifyArchive(before,payload([...before.rows,row('124','Driver',1)])).audit.recordCount,3);
});
test('Google visualization feed reads formatted dates and headers without losing first row',()=>{
  const labels=['Race ID','Race Date','Track','Driver','Finish Position','Car #','Start Position','Laps','Laps Led','Incidents','Best Lap','Average Lap','iRating'];
  const cells=row('123','Driver',1).map(v=>({v}));
  cells[1]={v:'Date(2026,11,13,21,0,0)',f:'12/13/2026'};
  const text='google.visualization.Query.setResponse('+JSON.stringify({status:'ok',table:{cols:labels.map(label=>({label})),rows:[{c:cells}]}})+');';
  assert.equal(parseDriverSheet(text).rows[0][1],'12/13/2026');
  assert.equal(build(parseDriverSheet(text)).audit.recordCount,1);
  assert.throws(()=>parseDriverSheet('google.visualization.Query.setResponse({"status":"error"});'),/schema/);
});
test('published archive reconciles every driver, latest finish and unique race history',async()=>{
  const [archive,snapshot]=await Promise.all([read('data/hosted-results.json'),read('data/hlrn.json')]);
  const db=build(archive),hosted=verifiedHosted(snapshot.hosted,archive);
  assert.deepEqual(hosted.audit,snapshot.hosted.audit);
  assert.deepEqual(hosted.sessions,snapshot.hosted.sessions);
  assert.equal(new Set(hosted.sessions.map(r=>r.raceId)).size,hosted.audit.raceCount);
  assert.equal(db.rankings.reduce((n,r)=>n+r.races,0),db.audit.recordCount);
  assert.equal(db.rankings.reduce((n,r)=>n+r.wins,0),db.audit.verifiedWinnerCount);
  for(const r of hosted.rankings){
    const p=db.profile(r.driver);
    for(const k of ['races','wins','top5','top10','averageFinish'])assert.equal(Number(r[k]),Number(p[k]));
  }
});
test('all four Hosted tabs read the same canonical archive; H2H matches race IDs',async()=>{
  const html=await readFile(new URL('../standings/hosted.html',import.meta.url),'utf8');
  for(const key of ['racing','drivers','records','h2h']){
    const match=html.match(new RegExp('\\b'+key+':"([A-Za-z0-9+/=]+)"'));
    assert.ok(match);
    const doc=Buffer.from(match[1],'base64').toString('utf8');
    assert.match(doc,/hosted-verified-data\.js/);
    assert.match(doc,/HLRNHostedVerified\.load\(\)/);
    if(key==='h2h'){assert.match(doc,/race:\["Race ID"/);assert.doesNotMatch(doc,/return track\+"\|"\+date/);}
  }
});
