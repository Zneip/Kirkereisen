export const workshopStyle = `<style>
#repair {
  --frame:#113e39;--rim:#c59655;--gold:#ffda7a;--plate:#24574e;--light:#fff7d9;
  --row:clamp(44px,10dvh,58px);--tray:clamp(55px,15.5dvh,104px);
  --status:clamp(35px,8.6dvh,50px);
  --height:min(98dvh,58vw,672px);
  position:fixed;inset:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);padding:0;margin:auto;border:2px solid var(--rim);border-radius:21px;
  width:min(1100px,97vw,213dvh);height:var(--height);max-width:calc(100vw - env(safe-area-inset-left) - env(safe-area-inset-right) - 6px);
  max-height:calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 4px);
  color:var(--light);background:var(--frame);box-shadow:0 12px 50px #041f25aa;touch-action:none;
  overflow:hidden;-webkit-touch-callout:none;user-select:none
}
#repair[open]{display:grid;grid-template-rows:var(--row) minmax(0,1fr) var(--tray) var(--status)}
#repair[data-paper=true]{--frame:#193446;--rim:#8eb5ba;--plate:#2e5062;--light:#eefbff;--gold:#ffcf68}
#repair::backdrop{background:#081d25bc}
#repair header{padding:0 9px 0 2%;gap:7px;background:linear-gradient(var(--plate),var(--frame));border-bottom:2px solid #0004}
#repair h2{font:700 clamp(17px,3vw,29px) Georgia,serif;white-space:nowrap;letter-spacing:-.03em}
#repairLevel{margin-right:auto;background:#0003;color:var(--gold);border:1px solid #fff3;padding:3px 9px;border-radius:12px;font-size:clamp(11px,1.55vw,16px)}
#repair button{padding:0;display:grid;place-items:center;touch-action:none;line-height:1.07;min-height:0;color:inherit;background:var(--plate);border:1px solid #ffffff40;border-radius:11px}
#repair button:disabled{opacity:.43;cursor:default}
#repair header button{width:clamp(40px,9.2vh,50px);height:90%;font:600 26px system-ui}
#repair #driveClear,#repair #driveRemove{font:700 clamp(12px,1.7vw,16px) system-ui;width:auto;padding:0 10px}
#repair #driveHint{font:bold 14px system-ui;color:var(--gold);width:56px}
#repair #repairClose{border-radius:50%;background:#0002}
#repair .driveMain{display:grid;grid-template-columns:minmax(0,1fr) 19%;min-height:0}
#workbench{position:relative;overflow:hidden;isolation:isolate;background:linear-gradient(90deg,#0e2827,#27524c 18% 82%,#0e2827);box-shadow:inset 0 3px 15px #0006}
#repair[data-paper=true] #workbench{background:linear-gradient(90deg,#102932,#335563 18% 82%,#102932)}
#workbench svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;touch-action:none}
#workbench [role=button]{cursor:pointer;outline:none}
#workbench [data-hover] circle:last-child,#workbench [role=button]:focus-visible circle:last-child,#workbench [role=button]:hover circle:last-child{stroke:#ffe897;stroke-width:3}
#workbench [data-wait] circle:last-child{stroke:#ffdc6f;stroke-width:5;stroke-dasharray:214;animation:hookBelt .18s linear}
@keyframes hookBelt{from{stroke-dashoffset:214}to{stroke-dashoffset:0}}
#beltGuide{color:#ffcb62}
#beltGuide[data-state=ready]{color:#87f3b9}
#beltGuide[data-state=short]{color:#ff5443}
#beltGuide>#beltLoop{stroke:#0b171d;stroke-width:13}
#beltGuide[data-state=short]>#beltLoop{stroke:#7d1e21}
#workbench .jolt{animation:driveJolt .065s linear 8 alternate}
@keyframes driveJolt{from{transform:translate(-2px,-1px)}to{transform:translate(3px,2px)}}
#repair .drivePanel{display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:clamp(4px,1.6vh,16px);padding:5% 7%;background:linear-gradient(110deg,var(--plate),var(--frame));border-left:3px solid #0003;min-height:0}
#driveDials{min-height:0;flex:1}
#driveDials svg{width:100%;height:100%}
#repair #driveTest,#repair #mechanicFinish{background:linear-gradient(#ffdf7c,#f4b13d);box-shadow:0 3px 0 #9d5626,0 6px 12px #031b2266;color:#302917;min-height:clamp(41px,10vh,64px);font-size:clamp(13px,1.85vw,21px);font-weight:800;padding:0 3px;text-wrap:balance}
#repair #mechanicFinish{background:#a3ec9d;color:#103329;box-shadow:0 3px #3f9859}
#repair .driveStatus{display:flex;align-items:center;gap:6px;padding:0 2%;justify-content:center;background:#fff6df;color:#173832;box-shadow:inset 0 -2px #42281944}
#repair #mechanicHint{font-size:clamp(12px,1.9vw,18px);line-height:1.12;text-align:center;text-wrap:balance}
#repair #driveRemove{background:#913e29;color:white;white-space:nowrap}
#parts{display:flex;gap:clamp(2px,.65vw,9px);justify-content:center;align-items:stretch;padding:clamp(3px,1vh,10px) 1%;background:#0a23254d}
#repair #parts button{flex:1;max-width:calc(var(--tray) * 1.42);position:relative;min-width:0;border-radius:10px;background:linear-gradient(#fff6d9,#dabb8b);box-shadow:inset 0 -3px #74422466;cursor:grab;border:1px solid #ffffed}
#repair[data-paper=true] #parts button{background:linear-gradient(#f5fafa,#a0bfcc)}
#parts svg{position:absolute;inset:0;height:100%;width:100%}
#repair #parts button:disabled{opacity:.22;background:#0004;box-shadow:inset 0 3px #0004}
#repair #parts button[aria-pressed=true],#repair #parts button.tip{background:#ffe589;box-shadow:inset 0 0 0 3px #ffae2b,0 0 12px #ffdb7a;opacity:1}
#repair #parts button.tip{outline:2px solid #fff5ac}
#driveGhost{position:fixed;width:clamp(56px,10vw,100px);transform:translate(-50%,-65%);filter:drop-shadow(0 3px 6px #0008);pointer-events:none;z-index:4}
#repair #driveEdit{width:auto;padding:0 10px;font:bold clamp(12px,1.7vw,16px) system-ui;background:var(--gold);color:#153b35}
#repair[data-trial=true] .drivePanel{gap:clamp(4px,1.2dvh,9px);padding:3% 5% 5%}
#repair #driveSolution,#repair #driveSave,#repair #driveTrim{font-size:clamp(12px,1.7vw,19px);font-weight:750;padding:2px 3px;min-height:clamp(37px,10vh,62px);text-wrap:balance}
#repair #driveSave{background:#ffda77;box-shadow:0 3px 0 #93612e;color:#193028}
#repair[data-editor=true] .drivePanel{justify-content:center;gap:clamp(6px,2vh,16px)}
#repair[data-editor=true] .drivePanel button{min-height:clamp(39px,13vh,72px)}
#repair[data-editor=true] #workbench [data-belt]{pointer-events:none}
#repair[data-editor=true] #parts button.inUse:not([aria-pressed=true]){opacity:.44}
#repair[data-editor=true] #parts button{cursor:pointer}
#repair[data-invalid=true] .driveStatus{background:#ffe0ce;color:#7c2718}
@media(max-width:710px){
  #repair[data-trial=true] header{gap:3px;padding:0 5px}
  #repair[data-trial=true] header button{width:35px}
  #repair #driveEdit{padding:0 5px}
  #repair[data-trial=true] #repairLevel{padding:3px 5px}
}
@media(max-height:348px),(max-width:590px){
  #repair{--row:40px;--tray:49px;--status:33px;border-radius:13px}
  #repair header{gap:4px}
  #repair header button{width:36px}
  #repair #driveClear,#repair #driveRemove{padding:0 6px}
  #repair .drivePanel{padding:3% 4% 6%}
  #repair #driveTest,#repair #mechanicFinish{min-height:37px;font-size:13px}
  #repair #mechanicHint{font-size:12px}
}
@media(max-width:550px){#repair[data-trial=false] #repairLevel{visibility:hidden;width:0;padding:0}#repair h2{font-size:15px}}
@media(prefers-reduced-motion:reduce){#workbench .jolt{animation:none}}
</style>`
