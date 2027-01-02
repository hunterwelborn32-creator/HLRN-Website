/* A single, race-ID-based source for all Hosted tabs. Also used by the data sync.
   Keep iRacing display-name suffixes; no speculative name merges or finishes. */
(function(root, factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.HLRNHostedVerified=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const nameKey=v=>String(v??"").trim().toLowerCase().replace(/\s+/g," ");
  const val=v=>String(v??"").trim();
  const dateNumber=v=>Date.parse(val(v));
  const number=v=>Number(val(v).replace(/,/g,""));
  const validInteger=v=>val(v)!==""&&Number.isSafeInteger(number(v))&&number(v)>=0;
  const columns=["Race ID","Race Date","Track","Driver","Finish Position","Car #","Start Position","Laps","Laps Led","Incidents","Best Lap","Average Lap","iRating"];
  function build(payload){
    if(payload?.schemaVersion!==1||!Array.isArray(payload.rows)||!payload.rows.length)throw Error("Missing Hosted DRIVER DATA");
    const drivers=new Map(),races=new Map();
    const rows=payload.rows.map((row,i)=>{
      if(!Array.isArray(row)||row.length<13)throw Error("Malformed Hosted result row "+(i+1));
      const r=row.slice(0,13).map(val);
      if(!/^\d+$/.test(r[0])||!Number.isFinite(dateNumber(r[1]))||!r[2]||!r[3]||
        !validInteger(r[4])||number(r[4])<1||![6,7,8,9].every(c=>validInteger(r[c]))||number(r[8])>number(r[7]))
        throw Error("Invalid Hosted result row "+(i+1));
      return r;
    });
    for(const r of rows){
      const [id,date,track,driver,finish]=r;
      const key=nameKey(driver);
      if(!races.has(id))races.set(id,{id,date,track,rows:[],positions:new Set(),drivers:new Set()});
      const race=races.get(id);
      if(race.date!==date||nameKey(race.track)!==nameKey(track))throw Error("Inconsistent date/track for race "+id);
      if(race.positions.has(number(finish))||race.drivers.has(key))throw Error("Duplicate driver or finish in race "+id);
      race.rows.push(r);race.positions.add(number(finish));race.drivers.add(key);
      if(!drivers.has(key))drivers.set(key,{driver,rows:[]});
      drivers.get(key).rows.push(r);
    }
    const order=(a,b)=>dateNumber(b[1])-dateNumber(a[1])||Number(b[0])-Number(a[0]);
    function stats(items){
      const starts=items.length,finishes=items.map(r=>number(r[4]));
      const sum=col=>items.reduce((s,r)=>s+number(r[col]),0);
      return {races:starts,wins:finishes.filter(f=>f===1).length,
        top5:finishes.filter(f=>f<=5).length,top10:finishes.filter(f=>f<=10).length,
        averageFinish:(finishes.reduce((s,f)=>s+f,0)/starts).toFixed(2),
        laps:sum(7),lapsLed:sum(8),incidents:sum(9),averageIncidents:(sum(9)/starts).toFixed(2)};
    }
    const rankings=[...drivers.values()].map(d=>{
      d.rows.sort(order);return {driver:d.driver,...stats(d.rows)};
    }).sort((a,b)=>b.wins-a.wins||b.top5-a.top5||b.top10-a.top10||Number(a.averageFinish)-Number(b.averageFinish)||a.driver.localeCompare(b.driver))
      .map((d,i)=>({...d,rank:String(i+1)}));
    const missingWinnerRaceIds=[],incompleteRaceIds=[];
    const sessions=[...races.values()].map(race=>{
      const winner=race.rows.find(r=>number(r[4])===1);
      if(!winner)missingWinnerRaceIds.push(race.id);
      const max=Math.max(...race.positions);
      if(race.positions.size!==max)incompleteRaceIds.push(race.id);
      return {raceId:race.id,date:race.date,track:race.track,
        driver:winner?winner[3]:"Winner unverified",carNumber:winner?winner[5]:"",
        start:winner?winner[6]:"",lapsLed:winner?winner[8]:"",
        incidents:winner?winner[9]:"",averageLap:winner?winner[11]:"",
        winnerVerified:!!winner,recordCount:race.rows.length};
    }).sort((a,b)=>dateNumber(b.date)-dateNumber(a.date)||Number(b.raceId)-Number(a.raceId));
    const audit={recordCount:rows.length,driverCount:drivers.size,raceCount:races.size,
      verifiedWinnerCount:sessions.length-missingWinnerRaceIds.length,
      missingWinnerRaceIds:missingWinnerRaceIds.sort(),incompleteRaceIds:incompleteRaceIds.sort(),
      latestRecordedDate:sessions[0].date};
    function profile(driver){
      const d=drivers.get(nameKey(driver));
      if(!d)return null;
      const tracks=new Map();
      for(const r of d.rows){
        const key=nameKey(r[2]);
        if(!tracks.has(key))tracks.set(key,[]);
        tracks.get(key).push(r);
      }
      return {driver:d.driver,...stats(d.rows),
        last5:d.rows.slice(0,5).map(r=>({raceId:r[0],date:r[1],track:r[2],finish:r[4],incidents:r[9]})),
        trackHistory:[...tracks.values()].map(r=>({track:r[0][2],...stats(r)}))};
    }
    const objects=()=>rows.map(row=>Object.fromEntries(columns.map((key,i)=>[key,row[i]])));
    return {rows,rankings,sessions,audit,profile,objects,drivers,races};
  }
  let readPromise;
  function load(){
    if(!readPromise)readPromise=(async()=>{
      const response=await fetch("/data/hosted-results.json",{cache:"no-cache"});
      if(!response.ok)throw Error("Verified Hosted race archive unavailable");
      return build(await response.json());
    })().catch(error=>{readPromise=null;throw error;});
    return readPromise;
  }
  return {build,load,nameKey,columns};
});
