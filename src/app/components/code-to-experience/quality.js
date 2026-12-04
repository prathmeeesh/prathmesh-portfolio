// A bounded scheduling probe selects a conservative cap, not a claim of sustained GPU performance.
export function measuredQuality(intervals) {
  const sample=intervals.filter(value=>Number.isFinite(value)&&value>0).sort((a,b)=>a-b);
  return sample.length>=30 && sample[Math.floor(sample.length*.95)]<=22 ? 'auto' : 'low';
}

export function probeQuality(report, environment=window) {
  let frame=0,last=0,disposed=false;const intervals=[];
  const tick=now=>{
    if(disposed||environment.document.hidden)return;
    if(last)intervals.push(now-last);last=now;
    if(intervals.length>=60){report(measuredQuality(intervals));return}
    frame=environment.requestAnimationFrame(tick);
  };
  const visibility=()=>{
    environment.cancelAnimationFrame(frame);last=0;intervals.length=0;
    if(!environment.document.hidden&&!disposed)frame=environment.requestAnimationFrame(tick);
  };
  environment.document.addEventListener('visibilitychange',visibility);
  frame=environment.requestAnimationFrame(tick);
  return()=>{disposed=true;environment.cancelAnimationFrame(frame);environment.document.removeEventListener('visibilitychange',visibility)};
}
