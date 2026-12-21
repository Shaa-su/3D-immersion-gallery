// Keep animation time independent of the number of frames actually submitted.
export function frameLoop(light:boolean,reduce:MediaQueryList,signal:AbortSignal,
  draw:(dt:number,refreshDt:number)=>void){
  let frame:number|null=null
  let last:number|null=null
  let previousTick:number|null=null
  let due=0,activeUntil=0

  function queue(){
    if(frame===null&&!signal.aborted&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  function wake(){
    activeUntil=performance.now()+1300
    due=0
    queue()
  }
  function cancel(){
    if(frame!==null)cancelAnimationFrame(frame)
    frame=null
    last=previousTick=null
    due=0
  }
  function tick(now:number){
    frame=null
    if(signal.aborted||document.hidden)return
    // Adaptive resolution needs the display cadence, excluding intentional skips.
    const refreshDt=previousTick===null?0:(now-previousTick)/1000
    previousTick=now
    const paced=!reduce.matches && now>=activeUntil
    if(paced && now+1<due){queue();return}
    const interval=1000/(light?30:60)
    // Carry fractional frame time across refreshes (e.g. a 90 Hz screen).
    if(!paced)due=0
    else if(!due || now-due>=interval)due=now+interval
    else due+=interval
    const dt=last===null?0:Math.max(0,now-last)/1000
    last=now
    draw(dt,refreshDt)
    if(!reduce.matches)queue()
    else last=previousTick=null
  }
  function reset(){
    cancel()
    queue()
  }
  signal.addEventListener('abort',cancel,{once:true})
  document.addEventListener('visibilitychange',reset,{signal})
  reduce.addEventListener('change',reset,{signal})
  return {wake,start(){
    if(light)queue()
    else tick(performance.now())
  }}
}
