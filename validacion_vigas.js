"use strict";
// Validación del módulo de vigas frente a soluciones analíticas (Euler–Bernoulli).
// Se carga solo al abrir vigas.html?validar y usa el solver real de la página (solve, supports, loads, last).
// Funciona sin internet: no descarga nada.
//
// Convenios comprobados (con signo):
//  · Cargas puntuales y distribuidas positivas hacia abajo; momentos aplicados positivos en sentido horario.
//  · Reacción vertical positiva hacia arriba; momento de empotramiento positivo en sentido horario.
//  · Flector positivo = tracción en la fibra inferior; flecha positiva hacia abajo.
(function(){
 const E_GPA=210,I_CM4=8000,EI=E_GPA*1e6*I_CM4*1e-8; // 16 800 kN·m²
 const s3=Math.sqrt(3);
 // Cada caso: L, apoyos [tipo,x], cargas [tipo,x0,x1,v0,v1] y comprobaciones.
 // R: reacciones verticales (orden de los apoyos); Mr: momentos de empotramiento (orden de los empotrados);
 // V y M: [x, valor, lado] con lado -1/+1 para leer justo antes/después de un salto; v: [x, flecha en mm];
 // th: [x, giro en rad]; Mmax: |M| máximo; vmax: |v| máximo en mm (o función analítica en m).
 const cases=[
  {n:"Biapoyada, q = 10 kN/m uniforme",L:6,s:[["Pin",0],["Roller",6]],l:[["Distributed",0,6,10,10]],
   R:[30,30],V:[[0,30],[3,0],[6,-30]],M:[[3,45],[6,0]],v:[[3,5*10*6**4/(384*EI)*1e3]],th:[[0,10*6**3/(24*EI)]],Mmax:45},
  {n:"Biapoyada, P = 20 kN en el centro",L:6,s:[["Pin",0],["Roller",6]],l:[["Point",3,3,20,0]],
   R:[10,10],M:[[3,30]],v:[[3,20*6**3/(48*EI)*1e3]],th:[[0,20*36/(16*EI)]],Mmax:30},
  {n:"Biapoyada, P = 20 kN en x = 2,5 (fuera de la rejilla)",L:6,s:[["Pin",0],["Roller",6]],l:[["Point",2.5,2.5,20,0]],
   R:[20*3.5/6,20*2.5/6],M:[[2.5,20*2.5*3.5/6]],v:[[2.5,20*2.5**2*3.5**2/(3*EI*6)*1e3]],Mmax:20*2.5*3.5/6},
  {n:"Biapoyada, triangular 0 → 12 kN/m",L:6,s:[["Pin",0],["Roller",6]],l:[["Distributed",0,6,0,12]],
   R:[12,24],M:[[6/s3,12*36/(9*s3)]],Mmax:12*36/(9*s3),vmax:x=>12*x*(7*6**4-10*36*x*x+3*x**4)/(360*EI*6)},
  {n:"Biapoyada, q = 10 kN/m parcial en [0, 3]",L:6,s:[["Pin",0],["Roller",6]],l:[["Distributed",0,3,10,10]],
   R:[22.5,7.5],M:[[2.25,22.5**2/20]],Mmax:22.5**2/20},
  {n:"Biapoyada, momento 12 kN·m horario en el centro",L:6,s:[["Pin",0],["Roller",6]],l:[["Moment",3,3,12,0]],
   R:[-2,2],M:[[3,-6,-1],[3,6,1],[6,0]],v:[[3,0]],Mmax:6},
  {n:"Biapoyada, momento 12 kN·m horario en x = 2",L:6,s:[["Pin",0],["Roller",6]],l:[["Moment",2,2,12,0]],
   R:[-2,2],M:[[2,-4,-1],[2,8,1],[6,0]],Mmax:8},
  {n:"Voladizo, P = 10 kN en el extremo",L:6,s:[["Fixed",0]],l:[["Point",6,6,10,0]],
   R:[10],Mr:[-60],M:[[0,-60],[3,-30]],v:[[6,10*216/(3*EI)*1e3]],th:[[6,10*36/(2*EI)]],Mmax:60},
  {n:"Voladizo, q = 10 kN/m uniforme",L:6,s:[["Fixed",0]],l:[["Distributed",0,6,10,10]],
   R:[60],Mr:[-180],M:[[0,-180]],v:[[6,10*6**4/(8*EI)*1e3]],th:[[6,10*216/(6*EI)]],Mmax:180},
  {n:"Voladizo, momento 12 kN·m horario en el extremo",L:6,s:[["Fixed",0]],l:[["Moment",6,6,12,0]],
   R:[0],Mr:[-12],M:[[3,-12]],v:[[6,12*36/(2*EI)*1e3]]}, // M horario en la punta: flector negativo, la punta baja.
  {n:"Vano 4 m + voladizo 2 m, P = 10 kN en la punta",L:6,s:[["Pin",0],["Roller",4]],l:[["Point",6,6,10,0]],
   R:[-5,15],M:[[4,-20]],v:[[6,10*4*6/(3*EI)*1e3]],Mmax:20},
  {n:"Biempotrada, q = 10 kN/m uniforme",L:6,s:[["Fixed",0],["Fixed",6]],l:[["Distributed",0,6,10,10]],
   R:[30,30],Mr:[-30,30],V:[[0,30],[6,-30]],M:[[0,-30],[3,15],[6,-30]],v:[[3,10*6**4/(384*EI)*1e3]],Mmax:30},
  {n:"Biempotrada, P = 20 kN en el centro",L:6,s:[["Fixed",0],["Fixed",6]],l:[["Point",3,3,20,0]],
   R:[10,10],Mr:[-15,15],M:[[0,-15],[3,15]],v:[[3,20*216/(192*EI)*1e3]],Mmax:15},
  {n:"Biempotrada, momento 12 kN·m horario en el centro",L:6,s:[["Fixed",0],["Fixed",6]],l:[["Moment",3,3,12,0]],
   R:[-3,3],Mr:[3,3],M:[[0,3],[3,-6,-1],[3,6,1],[6,-3]],v:[[3,0]],Mmax:6},
  {n:"Empotrada–apoyada, q = 10 kN/m",L:6,s:[["Fixed",0],["Roller",6]],l:[["Distributed",0,6,10,10]],
   R:[37.5,22.5],Mr:[-45],M:[[0,-45],[3.75,9*10*36/128]],Mmax:45,
   vmax:x=>{const k=6-x;return 10*k*(216-18*k*k+2*k**3)/(48*EI)}},
  {n:"Empotrada–apoyada, momento 12 kN·m en el extremo apoyado",L:6,s:[["Fixed",0],["Roller",6]],l:[["Moment",6,6,12,0]],
   R:[-3,3],Mr:[6],M:[[0,6],[6,-12,-1]],Mmax:12},
  {n:"Continua 2 vanos de 3 m, q = 10 kN/m",L:6,s:[["Pin",0],["Roller",3],["Roller",6]],l:[["Distributed",0,6,10,10]],
   R:[11.25,37.5,11.25],M:[[3,-11.25],[1.125,9*10*9/128]],Mmax:11.25},
  {n:"Continua 2 vanos de 3 m, P = 20 kN en cada centro de vano",L:6,s:[["Pin",0],["Roller",3],["Roller",6]],l:[["Point",1.5,1.5,20,0],["Point",4.5,4.5,20,0]],
   R:[6.25,27.5,6.25],M:[[3,-11.25],[1.5,9.375]],Mmax:11.25},
  {n:"Continua 3 vanos de 2 m, q = 10 kN/m",L:6,s:[["Pin",0],["Roller",2],["Roller",4],["Roller",6]],l:[["Distributed",0,6,10,10]],
   R:[8,22,22,8],M:[[2,-4],[4,-4],[0.8,3.2]],Mmax:4},
  {n:"Biempotrada con apoyo central, q = 10 kN/m",L:6,s:[["Fixed",0],["Roller",3],["Fixed",6]],l:[["Distributed",0,6,10,10]],
   R:[15,30,15],Mr:[-7.5,7.5],M:[[3,-7.5],[1.5,3.75]]},
 ];

 const tolOk=(got,exp)=>Math.abs(got-exp)<=1e-3*Math.abs(exp)+1e-6;
 const results=[];
 for(const c of cases){
  $("length").value=c.L;$("elasticity").value=E_GPA;$("inertia").value=I_CM4;
  supports=c.s.map((v,i)=>({id:i+1,type:v[0],x:v[1]}));
  loads=c.l.map((v,i)=>({id:i+1,type:v[0],x0:v[1],x1:v[2],v0:v[3],v1:v[4]}));
  last=null;
  const res={n:c.n,checks:[]};results.push(res);
  try{solve()}catch(e){res.error=String(e);continue}
  if(!last){res.error=$("errorBox").textContent||"Sin resultado";continue}
  const eps=c.L*2e-7;
  const at=x=>last.samples.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x)?b:a);
  const add=(what,got,exp)=>res.checks.push({what,got,exp,ok:tolOk(got,exp)});
  (c.R||[]).forEach((v,i)=>add("R"+(i+1)+" (x = "+c.s[i][1]+") [kN]",last.reactions[i].ry,v));
  const fixedR=last.reactions.filter(r=>r.type==="Fixed");
  (c.Mr||[]).forEach((v,i)=>add("M empotr. (x = "+fixedR[i].x+") [kN·m]",fixedR[i].m,v));
  (c.V||[]).forEach(([x,v,side])=>add("V("+x.toFixed(3)+(side<0?"⁻":side>0?"⁺":"")+") [kN]",at(x+(side||0)*eps).V,v));
  (c.M||[]).forEach(([x,v,side])=>add("M("+x.toFixed(3)+(side<0?"⁻":side>0?"⁺":"")+") [kN·m]",at(x+(side||0)*eps).M,v));
  (c.v||[]).forEach(([x,v])=>add("v("+x+") [mm]",at(x).v*1e3,v));
  (c.th||[]).forEach(([x,v])=>add("θ("+x+") [rad]",at(x).theta,v));
  if(c.Mmax!==undefined)add("|M| máx. [kN·m]",Math.abs(last.extM.abs.M),c.Mmax);
  if(c.vmax){let m=0;for(let i=0;i<=20000;i++)m=Math.max(m,Math.abs(c.vmax(c.L*i/20000)));add("|v| máx. [mm]",Math.abs(last.extv.abs.v)*1e3,m*1e3)}
  add("Error equilibrio vertical [kN]",last.errV,0);
  add("Error equilibrio de momentos [kN·m]",last.errM,0);
  // Procedimiento manual (método de las fuerzas / equilibrio): debe dar las reacciones analíticas
  // y coincidir con el cálculo matricial, que es el que produce los resultados.
  const man=last.manual;
  if(!man||!man.ok){res.checks.push({what:"Procedimiento manual",got:NaN,exp:0,ok:false})}
  else{
   (c.R||[]).forEach((v,i)=>add("R"+(i+1)+" manual [kN]",man.final[i].R,v));
   const fixedM=man.final.filter(r=>r.fixed);
   (c.Mr||[]).forEach((v,i)=>add("M empotr. manual (x = "+fixedM[i].x+") [kN·m]",fixedM[i].M,v));
   const mm=manualMatchesMatrix(man);add("Manual − matricial (dif. máx.)",mm.ok?0:mm.diff,0);
  }
 }
 example(); // Deja la página con el ejemplo por defecto.

 const passed=results.filter(r=>!r.error&&r.checks.every(k=>k.ok)).length;
 window.validacionVigas={passed,total:results.length,results};
 const f=v=>Math.abs(v)<1e-9?"0":Math.abs(v)<1e-3?v.toExponential(4):v.toFixed(4);
 const esc=s=>String(s).replace(/[&<>]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[ch]));
 const panel=document.createElement("section");
 panel.className="card";panel.id="validacionVigas";
 panel.style.cssText="position:fixed;inset:16px;z-index:1000;overflow:auto;background:#fff;box-shadow:0 10px 40px rgba(0,0,0,.25);padding:16px 20px;font-size:13px";
 const ok=passed===results.length;
 panel.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h2 style="margin:0">Validación analítica del módulo de vigas</h2><button class="btn" id="cerrarValidacion">Cerrar</button></div>'+
  '<p style="font-size:15px;font-weight:700;color:'+(ok?'#15803d':'#dc2626')+'">'+passed+' / '+results.length+' casos correctos</p>'+
  '<p class="hint">E = '+E_GPA+' GPa, I = '+I_CM4+' cm⁴ (EI = '+EI+' kN·m²). Tolerancia: 0,1 % relativo. Cargas y flechas positivas hacia abajo; momentos aplicados y de empotramiento positivos en sentido horario; flector positivo con tracción inferior.</p>'+
  results.map(r=>{
   const good=!r.error&&r.checks.every(k=>k.ok);
   return '<details'+(good?'':' open')+' style="margin:6px 0"><summary style="cursor:pointer;font-weight:600;color:'+(good?'#15803d':'#dc2626')+'">'+(good?'✓ ':'✗ ')+esc(r.n)+'</summary>'+
    (r.error?'<p style="color:#dc2626">'+esc(r.error)+'</p>':
    '<table style="margin:6px 0 10px 18px;border-collapse:collapse"><tr><th style="text-align:left;padding:2px 10px">Magnitud</th><th style="text-align:right;padding:2px 10px">Programa</th><th style="text-align:right;padding:2px 10px">Analítico</th><th></th></tr>'+
    r.checks.map(k=>'<tr><td style="padding:2px 10px">'+esc(k.what)+'</td><td style="text-align:right;padding:2px 10px;font-family:monospace">'+f(k.got)+'</td><td style="text-align:right;padding:2px 10px;font-family:monospace">'+f(k.exp)+'</td><td style="color:'+(k.ok?'#15803d':'#dc2626')+'">'+(k.ok?'✓':'✗')+'</td></tr>').join('')+'</table>')+
    '</details>';
  }).join('');
 document.body.appendChild(panel);
 document.getElementById("cerrarValidacion").addEventListener("click",()=>panel.remove());
})();
