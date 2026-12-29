import React,{useEffect,useMemo,useRef,useState}from'react';import{createClient}from'@supabase/supabase-js';import{Canvas,useFrame}from'@react-three/fiber';import{Text,Html,Environment}from'@react-three/drei';import{Church,Users,MessageCircle,BookOpen,Heart,HandHeart,Send,X,UserRound,Volume2}from'lucide-react';import*as THREE from'three';
const colors=['#dca878','#8faec8','#a6bd91','#c99cac','#d6c17e'];
const avatarCatalog={male:[{name:'내추럴',hair:'#55443b',color:'#8faec8',mark:'👦'},{name:'스파이크',hair:'#3f3532',color:'#a6bd91',mark:'🧑'},{name:'가르마',hair:'#72513e',color:'#d6c17e',mark:'👨'},{name:'짧은 머리',hair:'#493b36',color:'#c99cac',mark:'👦'},{name:'올림머리',hair:'#5b4035',color:'#dca878',mark:'🧑'}],female:[{name:'긴 머리',hair:'#765044',color:'#c99cac',mark:'👩'},{name:'단발',hair:'#594039',color:'#dca878',mark:'👩‍🦰'},{name:'포니테일',hair:'#80533e',color:'#8faec8',mark:'👱‍♀️'},{name:'묶은 머리',hair:'#49352f',color:'#a6bd91',mark:'👩‍🦱'},{name:'양갈래',hair:'#95654d',color:'#d6c17e',mark:'👧'}]};

const readStored=(key,fallback='')=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
const readStoredArray=key=>{try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[]}catch{return[]}};
const writeStored=(key,value)=>{try{localStorage.setItem(key,value)}catch(error){console.warn('Local storage unavailable:',error)}};
const WORLD_SCALE=.52;
const MAP_SIZE_SCALE=.5;
const Block=React.memo(function Block({p,s,c,name,opacity=1}){return <mesh name={name} position={p} castShadow receiveShadow><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={.82} transparent={opacity<1} opacity={opacity} depthWrite={opacity>=1}/></mesh>});
const sanctuaryFloorShape=(()=>{const shape=new THREE.Shape();shape.absellipse(0,0,29.5,27.5,0,Math.PI*2,false,0);return shape})();
function SeatField(){const matrices=useMemo(()=>{const groups=Array.from({length:9},()=>[]);const parts=[{p:[0,.43,-.025],s:[.9,.14,.82],rot:[0,0,0]},{p:[0,.91,.345],s:[.9,.72,.14],rot:[-.06,0,0]},{p:[-.41,.43,-.02],s:[.055,.78,.055],rot:[0,0,-.08]},{p:[.41,.43,-.02],s:[.055,.78,.055],rot:[0,0,.08]},{p:[-.41,.22,-.29],s:[.055,.42,.055],rot:[0,0,-.12]},{p:[.41,.22,-.29],s:[.055,.42,.055],rot:[0,0,.12]},{p:[-.41,.22,.31],s:[.055,.42,.055],rot:[0,0,.12]},{p:[.41,.22,.31],s:[.055,.42,.055],rot:[0,0,-.12]},{p:[0,.16,-.29],s:[.82,.055,.055],rot:[0,0,0]}];const dummy=new THREE.Object3D();for(const seat of seatPositions){for(let j=0;j<parts.length;j++){const part=parts[j],local=new THREE.Vector3(...part.p);local.applyAxisAngle(new THREE.Vector3(0,1,0),seat.rotation);dummy.position.set(seat.x+local.x,part.p[1],seat.z+local.z);dummy.rotation.set(part.rot[0],seat.rotation+part.rot[1],part.rot[2]);dummy.scale.set(...part.s);dummy.updateMatrix();groups[j].push(dummy.matrix.clone())}}return groups},[]);const refs=useMemo(()=>Array.from({length:9},()=>React.createRef()),[]);useEffect(()=>{refs.forEach((r,j)=>{if(!r.current)return;matrices[j].forEach((m,i)=>r.current.setMatrixAt(i,m));r.current.instanceMatrix.needsUpdate=true})},[matrices]);return <>{['#79594f','#369bb3','#684a36','#684a36','#684a36','#684a36','#684a36','#684a36','#684a36'].map((c,j)=><instancedMesh key={j} ref={refs[j]} args={[new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:c,roughness:.88}),matrices[j].length]} castShadow receiveShadow frustumCulled={false}/>)}</>}
function Person({p,positionRef}){
 const g=useRef(),leftArm=useRef(),rightArm=useRef(),body=useRef(),legs=useRef(),leftLeg=useRef(),rightLeg=useRef();
 const target=useMemo(()=>new THREE.Vector3(p.x,0,p.z),[p.x,p.z]);
 useFrame((state,d)=>{
  if(!g.current)return;
  if(positionRef){g.current.position.x=positionRef.current.x;g.current.position.z=positionRef.current.z;}
  else g.current.position.lerp(target,1-Math.exp(-d*7));
  const targetFacing=positionRef?(positionRef.current.facing||0):(p.facing||0),angleDelta=Math.atan2(Math.sin(targetFacing-g.current.rotation.y),Math.cos(targetFacing-g.current.rotation.y));
  g.current.rotation.y+=angleDelta*(1-Math.exp(-d*8.0));
  const t=state.clock.elapsedTime,walking=p.action==='walk',praying=p.action==='pray',waving=p.action==='wave',sitting=p.action==='sit',kneeling=sitting&&p.sitType==='kneel',breath=Math.sin(t*2.1),stride=Math.sin(t*9.5);
  const floorY=positionRef?(positionRef.current.floorY||0):(p.floorY||0);
  g.current.position.y=floorY+(sitting?(p.sitType==='chair'?.27:kneeling?.02:.055):walking?Math.abs(stride)*.055:0);
  g.current.scale.y=THREE.MathUtils.damp(g.current.scale.y,.9*(sitting?(p.sitType==='chair'?.76:.7):1),12,d);
  if(legs.current)legs.current.rotation.x=THREE.MathUtils.damp(legs.current.rotation.x,kneeling?1.34:sitting&&p.sitType==='chair'?-Math.PI/2:0,10,d);
  if(leftLeg.current&&rightLeg.current){const gait=walking?stride*.68:0;leftLeg.current.rotation.x=THREE.MathUtils.damp(leftLeg.current.rotation.x,gait,walking?20:12,d);rightLeg.current.rotation.x=THREE.MathUtils.damp(rightLeg.current.rotation.x,-gait,walking?20:12,d)}
  if(body.current){body.current.scale.y=THREE.MathUtils.damp(body.current.scale.y,1+(walking?0:breath*.012),walking?14:5,d);body.current.rotation.x=THREE.MathUtils.damp(body.current.rotation.x,praying?-.13:walking?-.045:breath*.008,8,d);body.current.rotation.z=THREE.MathUtils.damp(body.current.rotation.z,waving?Math.sin(t*2.1)*.008:walking?Math.sin(t*4.75)*.012:0,8,d)}
  if(leftArm.current){leftArm.current.position.x=THREE.MathUtils.damp(leftArm.current.position.x,praying?-.22:-.235,10,d);leftArm.current.rotation.x=THREE.MathUtils.damp(leftArm.current.rotation.x,praying?-.92:sitting?-.5:walking?-stride*.58:Math.sin(t*1.7)*.025,walking?18:10,d);leftArm.current.rotation.z=THREE.MathUtils.damp(leftArm.current.rotation.z,praying?.43:walking?-.055:Math.sin(t*1.7)*.018,walking?18:10,d)}
  if(rightArm.current){rightArm.current.position.x=THREE.MathUtils.damp(rightArm.current.position.x,praying?.22:.235,10,d);rightArm.current.rotation.x=THREE.MathUtils.damp(rightArm.current.rotation.x,praying?-.92:sitting?-.5:walking?stride*.58:waving?-.22:Math.sin(t*1.7+Math.PI)*.025,walking?18:10,d);rightArm.current.rotation.z=THREE.MathUtils.damp(rightArm.current.rotation.z,praying?-.43:waving?2.28+Math.sin(t*2.1)*.11:walking?-.09:Math.sin(t*1.7+Math.PI)*.018,walking?18:10,d)}
 });
 const female=p.gender==='female',variant=Math.max(0,Math.min(4,Number(p.avatarStyle)||0)),skin='#f4d9c8',hair=avatarCatalog[female?'female':'male'][variant].hair,shirt=p.color||avatarCatalog[female?'female':'male'][variant].color,shoe='#66575a';
 return <group ref={g} position={[p.x,0,p.z]} scale={.82}>
  <group ref={body}>
   {/* A slightly taller, softer silhouette: less oversized head, fuller hoodie */}
   <mesh position={[0,.55,0]} scale={[.305,.385,.255]} castShadow><sphereGeometry args={[1,32,28]}/><meshStandardMaterial color={shirt} roughness={.9}/></mesh>
   <mesh position={[0,.315,.018]} scale={[.235,.105,.195]} castShadow><sphereGeometry args={[1,24,18]}/><meshStandardMaterial color={shirt} roughness={.9}/></mesh>
   {/* Clean rebuilt face: one face layer, one pair of eyes, one mouth */}
   <mesh position={[0,1.105,0]} scale={[.385,.405,.355]} castShadow><sphereGeometry args={[1,48,40]}/><meshStandardMaterial color="#f8dfd2" roughness={.94}/></mesh>
   {/* Ears */}
   {[-1,1].map(side=><mesh key={side} position={[side*.374,1.075,-.005]} scale={[.065,.082,.06]}><sphereGeometry args={[1,24,18]}/><meshStandardMaterial color="#f4d5c8" roughness={.95}/></mesh>)}
   {/* Hair silhouettes are deliberately distinct from the front view */}
   <mesh position={[0,1.255,-.075]} scale={female?(variant===1?[.394,.23,.344]:[.394,.29,.344]):variant===3?[.394,.19,.344]:[.394,.275,.344]} castShadow><sphereGeometry args={[1,40,32]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>
   {female&&<>
    {variant!==1&&<><mesh position={[-.13,1.345,.225]} rotation={[0,0,-.22]} scale={[.235,.105,.145]} castShadow><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh><mesh position={[.105,1.35,.24]} rotation={[0,0,.16]} scale={[.205,.095,.135]} castShadow><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh></>}
    {[-1,1].map(side=><mesh key={side} position={[side*.337,1.045,.045]} rotation={[0,0,side*-.08]} scale={[.075,.245,.105]} castShadow><capsuleGeometry args={[1,.22,8,16]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>)}
    {variant!==1&&[-1,1].map(side=><mesh key={side} position={[side*.365,.91,-.07]} scale={[.082,variant===4?.19:.255,.12]} castShadow><capsuleGeometry args={[1,.22,8,16]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>)}
    {variant===2&&<mesh position={[0,1.04,-.38]} scale={[.13,.34,.13]} castShadow><capsuleGeometry args={[1,.24,8,16]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>}
    {variant===3&&<mesh position={[0,1.49,-.08]} scale={[.17,.17,.17]} castShadow><sphereGeometry args={[1,24,18]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>}
    {variant===4&&[-1,1].map(side=><mesh key={side} position={[side*.43,.93,-.04]} rotation={[0,0,side*.16]} scale={[.09,.24,.11]} castShadow><capsuleGeometry args={[1,.22,8,16]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>)}
   </>}
   {!female&&variant===0&&<>
    <mesh position={[-.13,1.34,.235]} rotation={[0,0,-.22]} scale={[.24,.105,.15]} castShadow><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>
    <mesh position={[.105,1.325,.245]} rotation={[0,0,.12]} scale={[.19,.085,.14]} castShadow><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>
    {[-1,1].map(side=><mesh key={side} position={[side*.337,1.055,.025]} scale={[.055,.17,.075]} castShadow><capsuleGeometry args={[1,.16,8,14]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>)}
   </>}
   {!female&&variant===1&&<>
    {[-.29,-.15,0,.15,.29].map((x,i)=><mesh key={x} position={[x,1.48+(i%2)*.055,.015]} rotation={[0,0,(i-2)*-.16]} scale={[1,1+(i%2)*.16,1]} castShadow><coneGeometry args={[.115,.38,7]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>)}
    {[-1,1].map(side=><mesh key={side} position={[side*.337,1.06,.02]} scale={[.05,.15,.07]} castShadow><capsuleGeometry args={[1,.15,8,14]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>)}
   </>}
   {!female&&variant===2&&<>
    <mesh position={[-.12,1.385,.235]} rotation={[0,0,.42]} scale={[.31,.105,.15]} castShadow><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>
    <mesh position={[.19,1.31,.205]} rotation={[0,0,-.3]} scale={[.16,.12,.13]} castShadow><sphereGeometry args={[1,28,20]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>
    <mesh position={[.06,1.51,-.015]} rotation={[0,0,-.22]} scale={[.018,.19,.025]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#302522" roughness={1}/></mesh>
    {[-1,1].map(side=><mesh key={side} position={[side*.337,1.06,.02]} scale={[.052,.17,.07]} castShadow><capsuleGeometry args={[1,.16,8,14]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>)}
   </>}
   {!female&&variant===3&&<>
    {[-1,1].map(side=><mesh key={side} position={[side*.337,1.09,-.005]} scale={[.048,.12,.065]} castShadow><capsuleGeometry args={[1,.12,8,14]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>)}
   </>}
   {!female&&variant===4&&<>
    <mesh position={[0,1.47,.015]} rotation={[0,0,-.08]} scale={[.29,.205,.22]} castShadow><sphereGeometry args={[1,36,28]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>
    <mesh position={[0,1.39,.225]} rotation={[0,0,.08]} scale={[.28,.13,.14]} castShadow><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>
    {[-1,1].map(side=><mesh key={side} position={[side*.337,1.055,.02]} scale={[.052,.17,.07]} castShadow><capsuleGeometry args={[1,.16,8,14]}/><meshStandardMaterial color={hair} roughness={.96}/></mesh>)}
   </>}
   {/* Small, evenly spaced eyes with a single subtle highlight */}
   {[-1,1].map(side=><React.Fragment key={side}>
    <mesh position={[side*.135,1.115,.329]} scale={[.039,.052,.018]}><sphereGeometry args={[1,28,20]}/><meshStandardMaterial color="#49332e" roughness={.42}/></mesh>
    <mesh position={[side*.135-.009,1.134,.344]} scale={[.009,.011,.006]}><sphereGeometry args={[1,16,12]}/><meshBasicMaterial color="#fffaf5"/></mesh>
    <mesh position={[side*.135,1.205,.326]} rotation={[0,0,side*-.06]}><capsuleGeometry args={[.006,.042,4,8]}/><meshStandardMaterial color={hair}/></mesh>
    <mesh position={[side*.235,1.015,.302]} scale={[.052,.022,.008]}><sphereGeometry args={[1,20,14]}/><meshBasicMaterial color="#eea6a0" transparent opacity={.38}/></mesh>
   </React.Fragment>)}
   {/* Tiny nose and simple curved smile */}
   <mesh position={[0,1.055,.354]} scale={[.012,.01,.008]}><sphereGeometry args={[1,16,12]}/><meshStandardMaterial color="#d9a897" roughness={.95}/></mesh>
   <mesh position={[0,1.012,.352]}><tubeGeometry args={[new THREE.CatmullRomCurve3([new THREE.Vector3(-.034,0,0),new THREE.Vector3(-.018,-.012,0),new THREE.Vector3(0,-.015,0),new THREE.Vector3(.018,-.012,0),new THREE.Vector3(.034,0,0)]),12,.005,.9,false]}/><meshStandardMaterial color="#a96f68" roughness={.9}/></mesh>
   {/* Hood collar, drawstrings and a softly shaped front pocket */}
   <mesh position={[0,.805,-.105]} scale={[.205,.19,.12]} castShadow><torusGeometry args={[.72,.18,10,28]}/><meshStandardMaterial color={shirt} roughness={.92}/></mesh>
   <mesh position={[0,.79,.205]} scale={[.15,.055,.045]}><sphereGeometry args={[1,24,18]}/><meshStandardMaterial color="#f1e6da" roughness={.95}/></mesh>
   {[-1,1].map(side=><mesh key={side} position={[side*.052,.685,.252]}><capsuleGeometry args={[.008,.12,4,8]}/><meshStandardMaterial color="#e8ddd0" roughness={.9}/></mesh>)}
   <mesh position={[0,.465,.244]} scale={[.135,.075,.018]} castShadow><sphereGeometry args={[1,24,18]}/><meshStandardMaterial color={shirt} roughness={.94}/></mesh>
   <mesh position={[0,.465,.263]} scale={[.105,.047,.009]}><sphereGeometry args={[1,20,14]}/><meshStandardMaterial color={shirt} roughness={.94}/></mesh>
  </group>
  {/* Relaxed rounded sleeves and hands */}
  <group ref={leftArm} position={[-.285,.7,0]}><mesh position={[0,-.105,0]} rotation={[0,0,-.2]}><capsuleGeometry args={[.09,.16,8,16]}/><meshStandardMaterial color={shirt} roughness={.9}/></mesh><mesh position={[-.018,-.22,.035]} scale={[.078,.078,.075]}><sphereGeometry args={[1,20,16]}/><meshStandardMaterial color={skin}/></mesh></group>
  <group ref={rightArm} position={[.285,.7,0]}><mesh position={[0,-.105,0]} rotation={[0,0,.2]}><capsuleGeometry args={[.09,.16,8,16]}/><meshStandardMaterial color={shirt} roughness={.9}/></mesh><mesh position={[.018,-.22,.035]} scale={[.078,.078,.075]}><sphereGeometry args={[1,20,16]}/><meshStandardMaterial color={skin}/></mesh></group>
  {/* Short legs and understated soft shoes */}
  <group ref={legs}>
   <group ref={leftLeg} position={[-.125,.18,0]}><mesh position={[0,-.005,0]}><capsuleGeometry args={[.083,.13,7,14]}/><meshStandardMaterial color="#f0d8c8" roughness={.94}/></mesh><mesh position={[-.012,-.095,.075]} scale={[1,.62,1.18]}><sphereGeometry args={[.095,20,16]}/><meshStandardMaterial color={shoe} roughness={.88}/></mesh></group>
   <group ref={rightLeg} position={[.125,.18,0]}><mesh position={[0,-.005,0]}><capsuleGeometry args={[.083,.13,7,14]}/><meshStandardMaterial color="#f0d8c8" roughness={.94}/></mesh><mesh position={[.012,-.095,.075]} scale={[1,.62,1.18]}><sphereGeometry args={[.095,20,16]}/><meshStandardMaterial color={shoe} roughness={.88}/></mesh></group>
  </group>
  {p.carryingCushion&&<group position={[0,.3,.43]} rotation={[-.22,0,0]}><mesh castShadow><boxGeometry args={[.52,.12,.4]}/><meshStandardMaterial color="#eee9df" roughness={.94}/></mesh><mesh position={[0,.066,0]}><boxGeometry args={[.47,.012,.35]}/><meshStandardMaterial color="#d2c8b8" roughness={.9}/></mesh></group>}
  <Html position={[0,1.92,0]} center distanceFactor={4} zIndexRange={[30,0]}><div className="avatar-name">{p.name}</div></Html>
  {(p.action==='pray'||p.action==='wave')&&<Html position={[0,2.17,0]} center distanceFactor={4} zIndexRange={[30,0]}><div className="avatar-greeting">{p.action==='pray'?'✦':'👋'}</div></Html>}
  {p.chatText&&p.chatUntil>Date.now()&&<Html position={[0,2.43,0]} center distanceFactor={4} zIndexRange={[20,0]}><div className="avatar-bubble">{p.chatText}</div></Html>}
 </group>
}
function PrayerCushions({items}){return <>{items.map(item=><group key={item.id} position={[item.x,.72+(item.level||0)*.14,item.z]} rotation={[0,item.rotation||0,0]}><mesh castShadow receiveShadow><boxGeometry args={[.72,.13,.56]}/><meshStandardMaterial color="#eee9df" roughness={.96}/></mesh><mesh position={[0,.071,0]}><boxGeometry args={[.66,.012,.50]}/><meshStandardMaterial color="#fffdf8" roughness={.94}/></mesh><mesh position={[0,.079,0]}><boxGeometry args={[.12,.004,.36]}/><meshStandardMaterial color="#c8bda9" roughness={.8}/></mesh></group>)}</>}
function SoundBooth(){return <group position={[0,0,6.2]} rotation={[0,0,0]} scale={.65}>
{/* Rear-center sound and lighting control booth, aligned with the central seating aisle */}
<Block p={[0,.13,8.05]} s={[12.8,.26,5.7]} c="#51463b"/>
<Block p={[0,.275,8.05]} s={[12.5,.035,5.4]} c="#292d32"/>
<Block p={[0,.92,10.72]} s={[12.2,1.25,.18]} c="#51483f"/>
{/* Side access openings: each side has a clear character-width passage */}
{[-1,1].map(side=><group key={"entry"+side}>
<Block p={[side*6.18,.9,6.35]} s={[.18,1.15,1.55]} c="#655747"/>
<Block p={[side*6.18,.9,9.75]} s={[.18,1.15,1.55]} c="#655747"/>
<Block p={[side*6.18,1.78,8.05]} s={[.18,.18,1.85]} c="#8b765e"/>
<Block p={[side*6.18,.08,8.05]} s={[.2,.12,1.85]} c="#9b8062"/>
<Block p={[side*6.18,.94,7.12]} s={[.12,1.8,.12]} c="#b69a72"/>
<Block p={[side*6.18,.94,8.98]} s={[.12,1.8,.12]} c="#b69a72"/>
</group>)}
{/* Audio mixing desk */}
<group position={[-2.15,.72,6.18]}>
<Block p={[0,0,0]} s={[4.85,.18,1.28]} c="#171b20"/>
<Block p={[0,-.34,-.02]} s={[.12,.68,.12]} c="#777b7e"/>
<Block p={[-2.05,-.34,-.02]} s={[.12,.68,.12]} c="#777b7e"/>
<Block p={[2.05,-.34,-.02]} s={[.12,.68,.12]} c="#777b7e"/>
<Block p={[0,.115,-.12]} s={[4.55,.045,.96]} c="#343b43"/>
{Array.from({length:18},(_,i)=><Block key={i} p={[-2.05+i*.24,.15,-.12]} s={[.035,.035,.58]} c={i%3===0?"#d6bd83":"#a9b0b5"}/>)}
{Array.from({length:18},(_,i)=><Block key={i} p={[-2.05+i*.24,.19,.18]} s={[.085,.035,.085]} c={i%4===0?"#b54b4b":"#d1d5d8"}/>)}
{Array.from({length:10},(_,i)=><Block key={i} p={[-1.72+i*.38,.19,-.39]} s={[.07,.04,.07]} c="#5b9a83"/>)}
</group>
{/* Lighting controller with illuminated scene buttons */}
<group position={[3.05,.72,6.18]}>
<Block p={[0,0,0]} s={[2.65,.18,1.28]} c="#171b20"/>
<Block p={[0,-.34,-.02]} s={[.12,.68,.12]} c="#777b7e"/>
<Block p={[-1.05,-.34,-.02]} s={[.12,.68,.12]} c="#777b7e"/>
<Block p={[1.05,-.34,-.02]} s={[.12,.68,.12]} c="#777b7e"/>
<Block p={[0,.115,-.12]} s={[2.42,.045,.96]} c="#303943"/>
{Array.from({length:4},(_,i)=><Block key={i} p={[-.84+i*.56,.17,-.16]} s={[.34,.055,.28]} c={["#bd4851","#d4a64e","#5c9c84","#5683b7"][i]}/>)}
{Array.from({length:8},(_,i)=><Block key={i} p={[-.91+i*.26,.18,.28]} s={[.12,.06,.12]} c={i%2?"#c4cbd0":"#8b9aa5"}/>)}
</group>
{/* Operator display screens */}
{[-2.7,0,2.7].map((x,i)=><group key={i} position={[x,1.48,5.55]}>
<Block p={[0,0,0]} s={[1.72,1.02,.12]} c="#11161c"/>
<Block p={[0,0,-.071]} s={[1.54,.82,.025]} c={i===1?"#24434b":"#26323d"}/>
{Array.from({length:5},(_,j)=><Block key={j} p={[-.55+j*.27,-.12,-.09]} s={[.13,.23,.018]} c={["#59a6a0","#d2b15c","#7296bd","#b46c65","#6b9b80"][j]}/>)}
<Block p={[0,-.55,0]} s={[.18,.12,.18]} c="#777b7e"/>
</group>)}
{/* Equipment rack with audio processors and status meters */}
<group position={[-5.25,.3,8.0]}>
<Block p={[0,1.08,0]} s={[1.25,2.16,1.15]} c="#171a1e"/>
{Array.from({length:5},(_,i)=><group key={i} position={[0,.32+i*.36,.59]}>
<Block p={[0,0,0]} s={[1.08,.27,.035]} c="#343b42"/>
{Array.from({length:5},(_,j)=><Block key={j} p={[-.39+j*.19,0,.025]} s={[.07,.07,.025]} c={j===i%5?"#65b88e":"#b0a98e"}/>)}
</group>)}
</group>
{/* Near-field monitor speakers */}
{[-5.1,5.1].map(x=><group key={x} position={[x,.65,6.05]}>
<Block p={[0,.58,0]} s={[.82,1.16,.72]} c="#202428"/>
<Block p={[0,.58,-.38]} s={[.68,.98,.035]} c="#343a40"/>
<mesh position={[0,.42,-.405]}><circleGeometry args={[.22,24]}/><meshStandardMaterial color="#111519"/></mesh>
<mesh position={[0,.82,-.405]}><circleGeometry args={[.11,24]}/><meshStandardMaterial color="#aeb7bd" metalness={.35}/></mesh>
</group>)}
</group>}
function BandSetup(){const white='#eee9df',black='#25282b',metal='#777b7e',red='#8f1735';return <group>
{/* One raised platform for the complete worship band */}
<Block p={[19.35,.16,-29.35]} s={[14.2,.32,10.2]} c="#812b3b"/>
<Block p={[19.35,.335,-29.35]} s={[13.95,.035,9.95]} c="#812b3b"/>
{/* Two broad access steps from the sanctuary floor to the band riser */}
<Block p={[11.25,.088,-29.35]} s={[.5,.176,2.8]} c="#8d293b"/>
<Block p={[11.875,.176,-29.35]} s={[.75,.352,2.8]} c="#8d293b"/>
{/* Main keyboard: rotated into a front-to-back position, toward the pulpit */}
<group position={[14.1,.66+.34,-26.8]} rotation={[0,-Math.PI/2,0]}><Block p={[0,0,0]} s={[2.65,.18,.62]} c={black}/><Block p={[0,-.15,0]} s={[2.55,.08,.58]} c="#55585b"/>{[-1,1].map(side=><Block key={side} p={[side*.92,-.34,0]} s={[.09,.58,.09]} c={metal}/>)}{Array.from({length:22},(_,i)=><Block key={i} p={[-1.18+i*.112,.105,.19]} s={[.095,.035,.27]} c={white}/>)}{Array.from({length:15},(_,i)=><Block key={i} p={[-1.12+i*.16,.13,.015]} s={[.075,.045,.15]} c={black}/>)}</group>
{/* Secondary two-tier keyboard, same orientation */}
<group position={[14.1,.72+.34,-30.15]} rotation={[0,-Math.PI/2,0]}><Block p={[0,-.28,0]} s={[2.7,.1,.7]} c={metal}/>{[-1,1].map(side=><Block key={side} p={[side*1.18,-.02,0]} s={[.08,.62,.08]} c={metal}/>)}<Block p={[0,.22,0]} s={[2.55,.16,.58]} c={black}/>{Array.from({length:21},(_,i)=><Block key={i} p={[-1.16+i*.112,.315,.18]} s={[.095,.035,.25]} c={white}/>)}{Array.from({length:14},(_,i)=><Block key={i} p={[-1.1+i*.17,.34,.015]} s={[.075,.04,.14]} c={black}/>)}<Block p={[0,.76,-.02]} s={[2.55,.16,.58]} c={black}/>{Array.from({length:21},(_,i)=><Block key={i} p={[-1.16+i*.112,.855,.18]} s={[.095,.035,.25]} c={white}/>)}{Array.from({length:14},(_,i)=><Block key={i} p={[-1.1+i*.17,.88,.015]} s={[.075,.04,.14]} c={black}/>)}</group>
{/* Bass amplifier stack */}
<group position={[17.65,.95+.34,-32.0]}><Block p={[0,0,0]} s={[1.65,1.9,1.02]} c="#202326"/><Block p={[0,0,.525]} s={[1.48,1.68,.035]} c="#3e4449"/>{[-.43,.43].map((x,i)=><group key={i} position={[x,-.08,.56]}><mesh><circleGeometry args={[.39,36]}/><meshStandardMaterial color="#151719"/></mesh><mesh position={[0,0,.018]}><circleGeometry args={[.31,36]}/><meshStandardMaterial color={i===0?"#9b9fa1":"#777e82"} metalness={.45}/></mesh></group>)}<Block p={[0,.78,.57]} s={[.82,.12,.05]} c="#c5a45e"/></group>
{/* Guitar amplifier */}
<group position={[17.5,.52+.34,-27.1]}><Block p={[0,0,0]} s={[1.02,1.02,.78]} c="#27292c"/><Block p={[0,0,.4]} s={[.9,.84,.025]} c="#514a43"/><mesh position={[0,-.05,.425]}><circleGeometry args={[.31,32]}/><meshStandardMaterial color="#17191b"/></mesh><mesh position={[0,-.05,.445]}><circleGeometry args={[.22,32]}/><meshStandardMaterial color="#a09a8d"/></mesh><Block p={[0,.38,.43]} s={[.48,.07,.035]} c="#c2a66f"/></group>
{/* Rectangular acoustic drum booth with a solid lid and a side entrance */}
<group position={[22.8,.34,-28.55]}>
{/* Clear enclosure walls */}
<mesh position={[0,1.62,-2.78]}><boxGeometry args={[5.65,3.18,.075]}/><meshStandardMaterial color="#a9c9d2" transparent opacity={.2} roughness={.14} metalness={.18}/></mesh>
<mesh position={[-2.82,1.62,0]}><boxGeometry args={[.075,3.18,5.6]}/><meshStandardMaterial color="#a9c9d2" transparent opacity={.2} roughness={.14} metalness={.18}/></mesh>
<mesh position={[2.82,1.62,-1.35]}><boxGeometry args={[.075,3.18,2.9]}/><meshStandardMaterial color="#a9c9d2" transparent opacity={.2} roughness={.14}/></mesh>
<mesh position={[2.82,1.62,1.9]}><boxGeometry args={[.075,3.18,1.75]}/><meshStandardMaterial color="#a9c9d2" transparent opacity={.2} roughness={.14}/></mesh>
<mesh position={[0,1.62,2.78]}><boxGeometry args={[5.65,3.18,.075]}/><meshStandardMaterial color="#a9c9d2" transparent opacity={.2} roughness={.14}/></mesh>
{/* Frame and flat roof lid */}
{[-1,1].flatMap(s=>[-1,1].map(t=><Block key={s+'-'+t} p={[s*2.82,1.62,t*2.78]} s={[.12,3.25,.12]} c="#9a815e"/>))}
<Block p={[0,3.25,0]} s={[5.85,.16,5.82]} c="#8b765c"/>
<Block p={[0,.13,0]} s={[5.72,.14,5.72]} c="#b49a72"/>
{/* Hinged glass door at the side opening */}
<group position={[2.79,.18,.1]} rotation={[0,-.58,0]}>
<mesh position={[0,1.43,.52]}><boxGeometry args={[.055,2.82,1.02]}/><meshStandardMaterial color="#a9c9d2" transparent opacity={.28} roughness={.14} metalness={.18}/></mesh>
<Block p={[-.045,1.43,1.02]} s={[.07,2.9,.07]} c="#d2b66e"/>
<Block p={[-.045,1.43,.04]} s={[.07,2.9,.07]} c="#d2b66e"/>
</group>
{/* Realistic acoustic drum kit: shells, heads, hoops, lugs, stands and pedals */}
<group rotation={[0,-.32,0]}>
{/* Bass drum: lacquered shell, front resonant head, hoop and tension hardware */}
<mesh position={[0,.88,.88]} rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[.72,.72,.66,64]}/><meshStandardMaterial color="#751c2c" metalness={.42} roughness={.24}/></mesh>
<mesh position={[0,.88,.535]}><circleGeometry args={[.69,64]}/><meshStandardMaterial color="#e9e5dc" roughness={.42}/></mesh>
<mesh position={[0,.88,.518]}><ringGeometry args={[.665,.715,64]}/><meshStandardMaterial color="#c6a45f" metalness={.82} roughness={.2}/></mesh>
<mesh position={[0,.88,1.215]}><circleGeometry args={[.69,64]}/><meshStandardMaterial color="#282b2e" roughness={.5}/></mesh>
{Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return <group key={'kick-lug-'+i} position={[.69*Math.sin(a),.88+.69*Math.cos(a),.55]}><Block p={[0,0,0]} s={[.045,.12,.07]} c="#c4c8ca"/><Block p={[0,0,-.22]} s={[.035,.11,.06]} c="#c4c8ca"/></group>})}
{/* Rack toms with chrome rims and tension lugs */}
{[[-.55,1.55,.24,.34],[.35,1.62,.20,.36]].map(([x,y,z,r],i)=><group key={'rack-tom-'+i} position={[x,y,z]}>
<mesh rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[r,r,.42,48]}/><meshStandardMaterial color={i===0?'#751c2c':'#8d2437'} metalness={.4} roughness={.25}/></mesh>
<mesh position={[0,0,.218]}><circleGeometry args={[r*.94,48]}/><meshStandardMaterial color="#e9e5dc" roughness={.4}/></mesh>
<mesh position={[0,0,.232]}><ringGeometry args={[r*.88,r,48]}/><meshStandardMaterial color="#c6a45f" metalness={.8}/></mesh>
{Array.from({length:8},(_,j)=>{const a=j*Math.PI/4;return <Block key={j} p={[Math.sin(a)*(r+.015),Math.cos(a)*(r+.015),-.12]} s={[.035,.07,.045]} c="#c4c8ca"/>})}
</group>)}
{/* Floor tom with three chrome legs */}
<group position={[1.05,.94,-.28]}>
<mesh rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[.43,.43,.52,48]}/><meshStandardMaterial color="#751c2c" metalness={.42} roughness={.25}/></mesh>
<mesh position={[0,0,.27]}><circleGeometry args={[.405,48]}/><meshStandardMaterial color="#e9e5dc" roughness={.4}/></mesh>
<mesh position={[0,0,.285]}><ringGeometry args={[.38,.44,48]}/><meshStandardMaterial color="#c6a45f" metalness={.8}/></mesh>
{[0,2.094,4.188].map((a,i)=><mesh key={i} position={[Math.cos(a)*.31,-.48,0]}><cylinderGeometry args={[.022,.028,.88,12]}/><meshStandardMaterial color="#aeb4b7" metalness={.8}/></mesh>)}
</group>
{/* Snare drum, basket stand and throw-off */}
<group position={[-1.05,1.02,.48]}>
<mesh rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[.31,.31,.22,48]}/><meshStandardMaterial color="#b8bec1" metalness={.72} roughness={.26}/></mesh>
<mesh position={[0,0,.12]}><circleGeometry args={[.298,48]}/><meshStandardMaterial color="#f1eee7" roughness={.36}/></mesh>
<mesh position={[0,0,.135]}><ringGeometry args={[.28,.32,48]}/><meshStandardMaterial color="#c6a45f" metalness={.82}/></mesh>
<Block p={[.31,0,-.02]} s={[.055,.14,.06]} c="#c4c8ca"/>
</group>
<mesh position={[-1.05,.52,.48]}><cylinderGeometry args={[.025,.035,.82,12]}/><meshStandardMaterial color="#aeb4b7" metalness={.85}/></mesh>
{[0,2.094,4.188].map((a,i)=><mesh key={'snare-leg-'+i} position={[-1.05+Math.cos(a)*.27,.18,.48+Math.sin(a)*.27]}><cylinderGeometry args={[.018,.025,.38,10]}/><meshStandardMaterial color="#aeb4b7" metalness={.85}/></mesh>)}
{/* Drum throne */}
<mesh position={[0,.94,-1.0]}><cylinderGeometry args={[.38,.38,.13,40]}/><meshStandardMaterial color="#24272a" roughness={.8}/></mesh>
<mesh position={[0,.48,-1.0]}><cylinderGeometry args={[.035,.045,.82,12]}/><meshStandardMaterial color="#aeb4b7" metalness={.85}/></mesh>
{/* Kick pedal and footboard */}
<Block p={[0,.09,1.42]} s={[.18,.07,.58]} c="#aeb4b7"/>
<mesh position={[0,.39,1.17]} rotation={[-.28,0,0]}><boxGeometry args={[.055,.58,.055]}/><meshStandardMaterial color="#aeb4b7" metalness={.85}/></mesh>
{/* Cymbal stands with tripod feet, felt washers and brass cymbals */}
{[[-1.8,2.02,-.42,.48],[1.85,2.12,-.48,.5],[.18,2.24,-1.48,.56]].map(([x,y,z,r],i)=><group key={'cymbal-'+i} position={[x,0,z]}>
<mesh position={[0,y/2,0]}><cylinderGeometry args={[.022,.032,y,12]}/><meshStandardMaterial color="#aeb4b7" metalness={.88}/></mesh>
{[0,2.094,4.188].map((a,j)=><mesh key={j} position={[Math.cos(a)*.23,.045,Math.sin(a)*.23]} rotation={[0,0,Math.cos(a)*.5]}><boxGeometry args={[.46,.035,.045]}/><meshStandardMaterial color="#aeb4b7" metalness={.85}/></mesh>)}
<mesh position={[0,y,0]}><cylinderGeometry args={[r*.22,r*.22,.09,32]}/><meshStandardMaterial color="#b9a16b" metalness={.8}/></mesh>
<mesh position={[0,y+.045,0]}><cylinderGeometry args={[r*.18,r*.18,.025,32]}/><meshStandardMaterial color="#c6a45f" metalness={.85}/></mesh>
<mesh position={[0,y+.02,0]}><cylinderGeometry args={[r,r*.23,.045,64]}/><meshStandardMaterial color="#d9a92e" metalness={.88} roughness={.22}/></mesh>
<mesh position={[0,y+.055,0]}><cylinderGeometry args={[.055,.09,.08,24]}/><meshStandardMaterial color="#e4c46c" metalness={.85}/></mesh>
</group>)}
{/* Hi-hat stand: paired cymbals, clutch and pedal */}
<group position={[-1.9,0,1.0]}>
<mesh position={[0,1.02,0]}><cylinderGeometry args={[.018,.028,2.04,12]}/><meshStandardMaterial color="#aeb4b7" metalness={.9}/></mesh>
<mesh position={[0,1.9,0]}><cylinderGeometry args={[.38,.38,.035,48]}/><meshStandardMaterial color="#d9a92e" metalness={.88} roughness={.22}/></mesh>
<mesh position={[0,1.78,0]}><cylinderGeometry args={[.38,.38,.035,48]}/><meshStandardMaterial color="#d9a92e" metalness={.88} roughness={.22}/></mesh>
<mesh position={[0,1.96,0]}><cylinderGeometry args={[.055,.08,.12,20]}/><meshStandardMaterial color="#c6a45f" metalness={.85}/></mesh>
<Block p={[0,.08,.24]} s={[.14,.06,.48]} c="#aeb4b7"/>
</group>
</group>
</group>
</group>}
function FollowCamera({positionRef,zoom,cameraMode}){const target=new THREE.Vector3(),desired=new THREE.Vector3(),ahead=useRef(new THREE.Vector3()),lookTarget=useRef(new THREE.Vector3()),initialized=useRef(false);useFrame(({camera},d)=>{const p=positionRef.current;const seated=p.sitType==='chair';const facing=p.facing??Math.PI;const front=cameraMode==='front';const distance=(seated?3.8:4.35)*zoom*WORLD_SCALE;const height=(seated?.62:.82)*zoom*WORLD_SCALE;const worldScale=WORLD_SCALE*MAP_SIZE_SCALE;const centerZ=-10*worldScale;target.set(p.x*worldScale,(seated?.82:1.18)*worldScale,p.z*worldScale);const sideOffset=front? .62*WORLD_SCALE:0;desired.set(target.x+(front?1:-1)*Math.sin(facing)*distance-Math.cos(facing)*sideOffset,target.y+height,target.z+(front?1:-1)*Math.cos(facing)*distance+Math.sin(facing)*sideOffset);desired.x=THREE.MathUtils.clamp(desired.x,-24.2*worldScale,24.2*worldScale);desired.z=THREE.MathUtils.clamp(desired.z,-32.2*worldScale,12.2*worldScale);if(p.z<-16&&p.z>-22.5&&Math.cos(facing)>.35){desired.z=Math.max(desired.z,-23.15*worldScale);}ahead.current.set(front?target.x:target.x+Math.sin(facing)*.42*WORLD_SCALE,target.y,front?target.z:target.z+Math.cos(facing)*.42*WORLD_SCALE);if(!initialized.current){camera.position.copy(desired);lookTarget.current.copy(ahead.current);initialized.current=true}else{camera.position.lerp(desired,1-Math.exp(-d*9.0));lookTarget.current.lerp(ahead.current,1-Math.exp(-d*9.0));}camera.fov=front?40:46;camera.updateProjectionMatrix();camera.lookAt(lookTarget.current)});return null}
const seatPositions=(()=>{const seats=[];const outerLeft=Array.from({length:7},(_,i)=>-20+i*.9);const innerLeft=Array.from({length:7},(_,i)=>-10+i*.9);const innerRight=Array.from({length:7},(_,i)=>4.6+i*.9);const outerRight=Array.from({length:7},(_,i)=>14.6+i*.9);const xs=[...outerLeft,...innerLeft,...innerRight,...outerRight];const rows=Array.from({length:12},(_,i)=>5.4-i*1.62);for(let r=0;r<rows.length;r++)for(let c=0;c<xs.length;c++){const x=xs[c],z=rows[r]+1.55*(Math.abs(x)/20)**2;seats.push({x,z,rotation:Math.atan2(x,z+33)});}return seats})();
const stageObstacles=[{x:-7.35,z:.8,r:.95},{x:0,z:-18.33,r:.78},{x:9.17,z:-17.42,r:.78},{x:9.17,z:-19.6,r:.78},{x:11.47,z:-20.8,r:.68},{x:11.38,z:-17.62,r:.58},{x:14.82,z:-18.56,r:1.72},{x:7.6,z:1.82,r:1.48},{x:11.0,z:1.82,r:.92}];

const sanctuaryFlags=[
{name:'대한민국',colors:['#ffffff','#c8323e','#244b8f']},
{name:'미국',colors:['#b8323b','#ffffff','#24416f']},
{name:'일본',colors:['#ffffff','#c8323e','#ffffff']},
{name:'중국',colors:['#c83232','#e8c34f','#c83232']},
{name:'영국',colors:['#24416f','#ffffff','#b8323b']},
{name:'독일',colors:['#242424','#b83232','#d9b34c']},
{name:'프랑스',colors:['#244b8f','#ffffff','#b8323b']},
{name:'캐나다',colors:['#b8323b','#ffffff','#b8323b']},
{name:'호주',colors:['#24416f','#ffffff','#b8323b']},
{name:'필리핀',colors:['#ffffff','#244b8f','#b8323b']},
{name:'인도',colors:['#e18b35','#ffffff','#39845a']},
{name:'브라질',colors:['#39845a','#e4c54d','#244b8f']},
{name:'케냐',colors:['#242424','#b8323b','#39845a']},
{name:'네팔',colors:['#b8323b','#244b8f','#b8323b']},
{name:'인도네시아',colors:['#b8323b','#ffffff','#ffffff']},
{name:'이스라엘',colors:['#ffffff','#244b8f','#ffffff']},
{name:'멕시코',colors:['#39845a','#ffffff','#b8323b']},
{name:'이탈리아',colors:['#39845a','#ffffff','#b8323b']},
{name:'스페인',colors:['#b83232','#e4c45a','#b83232']},
{name:'스위스',colors:['#b83232','#ffffff','#b83232']},
{name:'스웨덴',colors:['#244b8f','#e4c34b','#244b8f']},
{name:'노르웨이',colors:['#b83232','#ffffff','#24416f']},
{name:'태국',colors:['#b83232','#ffffff','#24416f']},
{name:'베트남',colors:['#b83232','#e8c34f','#b83232']},
{name:'남아공',colors:['#39845a','#ffffff','#24416f']},
{name:'아르헨티나',colors:['#75aadb','#ffffff','#75aadb']},
{name:'포르투갈',colors:['#39845a','#b83232','#b83232']},
{name:'폴란드',colors:['#ffffff','#b83232','#b83232']},
{name:'벨기에',colors:['#242424','#e4c34b','#b83232']},
{name:'네덜란드',colors:['#b83232','#ffffff','#24416f']},
{name:'덴마크',colors:['#b83232','#ffffff','#b83232']},
{name:'핀란드',colors:['#ffffff','#244b8f','#ffffff']},
{name:'그리스',colors:['#244b8f','#ffffff','#244b8f']},
{name:'아일랜드',colors:['#39845a','#ffffff','#e18b35']},
{name:'오스트리아',colors:['#b83232','#ffffff','#b83232']},
{name:'체코',colors:['#ffffff','#b83232','#24416f']},
{name:'튀르키예',colors:['#b83232','#ffffff','#b83232']},
{name:'사우디아라비아',colors:['#39845a','#ffffff','#39845a']},
{name:'아랍에미리트',colors:['#b83232','#39845a','#ffffff']},
{name:'이집트',colors:['#b83232','#ffffff','#242424']},
{name:'모로코',colors:['#b83232','#39845a','#b83232']},
{name:'나이지리아',colors:['#39845a','#ffffff','#39845a']},
{name:'가나',colors:['#b83232','#e4c34b','#39845a']},
{name:'에티오피아',colors:['#39845a','#e4c34b','#b83232']},
{name:'탄자니아',colors:['#39845a','#24416f','#242424']},
{name:'우크라이나',colors:['#244b8f','#e4c34b','#244b8f']},
{name:'칠레',colors:['#ffffff','#b83232','#24416f']},
{name:'말레이시아',colors:['#b83232','#ffffff','#24416f']},
{name:'싱가포르',colors:['#b83232','#ffffff','#ffffff']},
{name:'파키스탄',colors:['#39845a','#ffffff','#39845a']},
{name:'루마니아',colors:['#244b8f','#e4c34b','#b83232']},
{name:'불가리아',colors:['#ffffff','#39845a','#b83232']},
{name:'헝가리',colors:['#b83232','#ffffff','#39845a']},
{name:'세르비아',colors:['#b83232','#24416f','#ffffff']},
{name:'크로아티아',colors:['#b83232','#ffffff','#24416f']},
{name:'슬로바키아',colors:['#ffffff','#24416f','#b83232']},
{name:'슬로베니아',colors:['#ffffff','#24416f','#b83232']},
{name:'리투아니아',colors:['#e4c34b','#39845a','#b83232']},
{name:'라트비아',colors:['#b83232','#ffffff','#b83232']},
{name:'에스토니아',colors:['#24416f','#ffffff','#242424']},
{name:'아이슬란드',colors:['#24416f','#ffffff','#b83232']},
{name:'룩셈부르크',colors:['#b83232','#ffffff','#75aadb']},
{name:'몰타',colors:['#ffffff','#b83232','#ffffff']},
{name:'키프로스',colors:['#ffffff','#d9a84a','#ffffff']},
{name:'알바니아',colors:['#b83232','#242424','#b83232']},
{name:'북마케도니아',colors:['#b83232','#e4a832','#b83232']},
{name:'몬테네그로',colors:['#b83232','#e4c34b','#b83232']},
{name:'보스니아 헤르체고비나',colors:['#24416f','#e4c34b','#ffffff']},
{name:'벨라루스',colors:['#b83232','#39845a','#ffffff']},
{name:'몰도바',colors:['#244b8f','#e4c34b','#b83232']},
{name:'조지아',colors:['#ffffff','#b83232','#ffffff']},
{name:'아르메니아',colors:['#b83232','#244b8f','#e18b35']},
{name:'아제르바이잔',colors:['#244b8f','#b83232','#39845a']},
{name:'카자흐스탄',colors:['#75aadb','#e4c34b','#75aadb']},
{name:'우즈베키스탄',colors:['#244b8f','#ffffff','#39845a']},
{name:'몽골',colors:['#b83232','#24416f','#b83232']},
{name:'스리랑카',colors:['#e4a832','#39845a','#b83232']},
{name:'방글라데시',colors:['#39845a','#b83232','#39845a']},
{name:'미얀마',colors:['#e4c34b','#39845a','#b83232']},
{name:'캄보디아',colors:['#24416f','#b83232','#24416f']},
{name:'라오스',colors:['#b83232','#24416f','#b83232']},
{name:'브루나이',colors:['#e4c34b','#ffffff','#242424']},
{name:'동티모르',colors:['#b83232','#ffffff','#242424']},
{name:'파푸아뉴기니',colors:['#242424','#b83232','#e4c34b']},
{name:'뉴질랜드',colors:['#24416f','#b83232','#24416f']},
{name:'피지',colors:['#75aadb','#ffffff','#b83232']},
{name:'쿠바',colors:['#24416f','#ffffff','#b83232']},
{name:'자메이카',colors:['#39845a','#e4c34b','#242424']},
{name:'도미니카공화국',colors:['#ffffff','#b83232','#24416f']},
{name:'코스타리카',colors:['#24416f','#ffffff','#b83232']},
{name:'파나마',colors:['#ffffff','#244b8f','#b83232']},
{name:'콜롬비아',colors:['#e4c34b','#244b8f','#b83232']},
{name:'페루',colors:['#b83232','#ffffff','#b83232']},
{name:'에콰도르',colors:['#e4c34b','#244b8f','#b83232']},
{name:'우루과이',colors:['#ffffff','#75aadb','#ffffff']},
{name:'볼리비아',colors:['#b83232','#e4c34b','#39845a']},
{name:'파라과이',colors:['#b83232','#ffffff','#244b8f']},
{name:'베네수엘라',colors:['#e4c34b','#244b8f','#b83232']},
{name:'코트디부아르',colors:['#e18b35','#ffffff','#39845a']},
{name:'세네갈',colors:['#39845a','#e4c34b','#b83232']}
];

const flagWallPositions=(()=>{
 const radius=28.7,depth=27.0,steps=2000;
 const start=Math.asin((-34+10)/depth),end=Math.asin((14-10)/depth);
 const points=[];
 let total=0,previous=null;
 for(let i=0;i<=steps;i++){
  const angle=start+(end-start)*i/steps;
  const point={angle,x:radius*Math.cos(angle),z:-10+depth*Math.sin(angle)};
  if(previous) total+=Math.hypot(point.x-previous.x,point.z-previous.z);
  points.push({ ...point,distance:total });
  previous=point;
 }
 return Array.from({length:50},(_,i)=>{
  const target=total*i/49;
  let low=0,high=points.length-1;
  while(low<high){const mid=(low+high)>>1;if(points[mid].distance<target)low=mid+1;else high=mid;}
  const b=points[low],a=points[Math.max(0,low-1)];
  const t=b.distance===a.distance?0:(target-a.distance)/(b.distance-a.distance);
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
 });
})();
function FlagArtwork({flag}){const texture=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=320;canvas.height=200;const c=canvas.getContext('2d');const fill=(color,x=0,y=0,w=320,h=200)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};const star=(x,y,r,color,points=5)=>{c.fillStyle=color;c.beginPath();for(let i=0;i<points*2;i++){const a=-Math.PI/2+i*Math.PI/points,rr=i%2?r*.42:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath();c.fill()};const h=(a,b,d)=>{fill(a,0,0,320,67);fill(b,0,67,320,66);fill(d,0,133,320,67)};switch(flag.name){
case'대한민국':fill('#fff');c.fillStyle='#c8323e';c.beginPath();c.arc(160,100,43,Math.PI,0);c.fill();c.fillStyle='#244b8f';c.beginPath();c.arc(160,100,43,0,Math.PI);c.fill();c.fillStyle='#c8323e';c.beginPath();c.arc(160,79,21,0,Math.PI*2);c.fill();c.fillStyle='#244b8f';c.beginPath();c.arc(160,121,21,0,Math.PI*2);c.fill();[[55,48,0],[265,48,1],[55,152,2],[265,152,3]].forEach(([x,y,k])=>{c.save();c.translate(x,y);c.rotate(k%2?.65:-.65);for(let i=0;i<3;i++){if(k===1||k===2){fill('#171717',-19,-18+i*12,38,7);if(i===1)fill('#fff',-19,-18+i*12,13,7)}else fill('#171717',-19,-18+i*12,38,7)}c.restore()});break;
case'미국':for(let i=0;i<13;i++)fill(i%2?'#fff':'#b8323b',0,i*200/13,320,200/13);fill('#24416f',0,0,132,108);for(let y=12;y<100;y+=18)for(let x=12;x<125;x+=20)star(x,y,6,'#fff');break;
case'일본':fill('#fff');c.fillStyle='#c8323e';c.beginPath();c.arc(160,100,55,0,Math.PI*2);c.fill();break;
case'중국':fill('#c83232');star(58,55,28,'#f5d34f');[[112,28],[135,58],[135,91],[112,117]].forEach(([x,y])=>star(x,y,11,'#f5d34f'));break;
case'영국':fill('#24416f');c.strokeStyle='#fff';c.lineWidth=38;c.beginPath();c.moveTo(0,0);c.lineTo(320,200);c.moveTo(320,0);c.lineTo(0,200);c.stroke();c.strokeStyle='#b8323b';c.lineWidth=15;c.beginPath();c.moveTo(0,0);c.lineTo(320,200);c.moveTo(320,0);c.lineTo(0,200);c.stroke();fill('#fff',0,78,320,44);fill('#fff',138,0,44,200);fill('#b8323b',0,88,320,24);fill('#b8323b',148,0,24,200);break;
case'독일':h('#242424','#b83232','#d9b34c');break;
case'프랑스':fill('#244b8f',0,0,107,200);fill('#fff',107,0,106,200);fill('#b8323b',213,0,107,200);break;
case'캐나다':fill('#fff');fill('#b8323b',0,0,78,200);fill('#b8323b',242,0,78,200);c.fillStyle='#b8323b';c.beginPath();c.moveTo(160,40);c.lineTo(177,76);c.lineTo(202,64);c.lineTo(193,95);c.lineTo(220,108);c.lineTo(181,119);c.lineTo(187,158);c.lineTo(160,139);c.lineTo(133,158);c.lineTo(139,119);c.lineTo(100,108);c.lineTo(127,95);c.lineTo(118,64);c.lineTo(143,76);c.closePath();c.fill();break;
case'호주':fill('#24416f');fill('#fff',0,0,142,100);c.strokeStyle='#b8323b';c.lineWidth=18;c.beginPath();c.moveTo(0,0);c.lineTo(142,100);c.moveTo(142,0);c.lineTo(0,100);c.stroke();fill('#fff',0,38,142,24);fill('#fff',59,0,24,100);fill('#b8323b',0,45,142,10);fill('#b8323b',66,0,10,100);[[220,40],[270,90],[205,145],[275,160],[165,120]].forEach(([x,y])=>star(x,y,12,'#fff'));break;
case'필리핀':fill('#244b8f',0,0,320,100);fill('#b8323b',0,100,320,100);c.fillStyle='#fff';c.beginPath();c.moveTo(0,0);c.lineTo(135,100);c.lineTo(0,200);c.closePath();c.fill();star(42,100,23,'#e4bd43');[[35,35],[35,165],[105,100]].forEach(([x,y])=>star(x,y,9,'#e4bd43'));break;
case'인도':h('#e18b35','#fff','#39845a');c.strokeStyle='#244b8f';c.lineWidth=5;c.beginPath();c.arc(160,100,24,0,Math.PI*2);c.stroke();for(let i=0;i<24;i++){const a=i*Math.PI/12;c.beginPath();c.moveTo(160,100);c.lineTo(160+24*Math.cos(a),100+24*Math.sin(a));c.stroke()}break;
case'브라질':fill('#39845a');c.fillStyle='#e4c54d';c.beginPath();c.moveTo(160,25);c.lineTo(285,100);c.lineTo(160,175);c.lineTo(35,100);c.closePath();c.fill();c.fillStyle='#244b8f';c.beginPath();c.arc(160,100,43,0,Math.PI*2);c.fill();break;
case'케냐':h('#242424','#b83232','#39845a');fill('#fff',0,60,320,12);fill('#fff',0,128,320,12);fill('#242424',0,72,320,56);c.fillStyle='#d8d1b9';c.beginPath();c.ellipse(160,100,18,42,0,0,Math.PI*2);c.fill();c.strokeStyle='#d8d1b9';c.lineWidth=6;c.beginPath();c.moveTo(160,54);c.lineTo(160,146);c.stroke();break;
case'네팔':fill('#244b8f');c.fillStyle='#b83232';c.beginPath();c.moveTo(28,12);c.lineTo(230,12);c.lineTo(125,93);c.lineTo(225,180);c.lineTo(28,180);c.closePath();c.fill();c.strokeStyle='#fff';c.lineWidth=4;c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(85,60,20,0,Math.PI*2);c.fill();star(90,135,24,'#fff');break;
case'인도네시아':fill('#b8323b',0,0,320,100);fill('#fff',0,100,320,100);break;
case'이스라엘':fill('#fff');fill('#244b8f',0,30,320,18);fill('#244b8f',0,152,320,18);c.strokeStyle='#244b8f';c.lineWidth=7;c.beginPath();c.moveTo(160,62);c.lineTo(197,128);c.lineTo(123,128);c.closePath();c.stroke();c.beginPath();c.moveTo(160,138);c.lineTo(123,72);c.lineTo(197,72);c.closePath();c.stroke();break;
case'멕시코':fill('#fff');fill('#39845a',0,0,107,200);fill('#b8323b',213,0,107,200);c.fillStyle='#8b9a53';c.beginPath();c.arc(160,100,23,0,Math.PI*2);c.fill();break;
case'이탈리아':fill('#39845a',0,0,107,200);fill('#fff',107,0,106,200);fill('#b8323b',213,0,107,200);break;
case'스페인':fill('#b83232');fill('#e4c45a',0,48,320,104);c.fillStyle='#a88945';c.fillRect(82,77,25,38);break;
case'스위스':fill('#b83232');fill('#fff',126,48,68,104);fill('#fff',108,66,104,68);break;
case'스웨덴':fill('#244b8f');fill('#e4c34b',92,0,27,200);fill('#e4c34b',0,86,320,27);break;
case'노르웨이':fill('#b83232');fill('#fff',82,0,54,200);fill('#fff',0,73,320,54);fill('#24416f',94,0,30,200);fill('#24416f',0,85,320,30);break;
case'태국':h('#b83232','#fff','#24416f');fill('#fff',0,55,320,90);fill('#24416f',0,75,320,50);break;
case'베트남':fill('#b83232');star(160,100,53,'#f5d34f');break;
case'남아공':fill('#24416f');fill('#b83232',0,0,320,66);fill('#39845a',0,66,320,68);fill('#fff',0,132,320,68);c.fillStyle='#e4c34b';c.beginPath();c.moveTo(0,0);c.lineTo(120,100);c.lineTo(0,200);c.closePath();c.fill();c.fillStyle='#b83232';c.beginPath();c.moveTo(0,20);c.lineTo(105,100);c.lineTo(0,180);c.closePath();c.fill();break;
default:h(...flag.colors)}
return new THREE.CanvasTexture(canvas)},[flag]);return <mesh position={[0,0,.078]}><planeGeometry args={[.72,.45]}/><meshBasicMaterial map={texture} side={THREE.DoubleSide}/></mesh>}
function FlagGallery(){return <>{[-1,1].map(side=>{const wallFlags=sanctuaryFlags;return <group key={side}>{wallFlags.map((flag,i)=>{const row=Math.floor(i/50),index=i%50,{x,z}=flagWallPositions[index],wallAngle=Math.atan2(-side*x,-(z+10));return <group key={flag.name} position={[side*(x-.12),row===0?4.15:3.32,z]} rotation={[0,wallAngle,0]}><Block p={[0,0,0]} s={[.78,.51,.07]} c="#6d513a"/><Block p={[0,0,.042]} s={[.74,.47,.025]} c="#e7dfd1"/><FlagArtwork flag={flag}/></group>})}</group>})}</>}

function RevivalBanner({side}){const texture=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1792;const c=canvas.getContext('2d');const bg=c.createLinearGradient(0,0,0,1792);bg.addColorStop(0,'#08090c');bg.addColorStop(.48,'#190b0d');bg.addColorStop(1,'#08090c');c.fillStyle=bg;c.fillRect(0,0,1024,1792);const glow=c.createRadialGradient(512,1080,30,512,1080,850);glow.addColorStop(0,'rgba(255,65,18,.52)');glow.addColorStop(.48,'rgba(150,22,8,.32)');glow.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=glow;c.fillRect(0,0,1024,1792);c.save();c.globalCompositeOperation='screen';for(let layer=0;layer<3;layer++){for(let i=0;i<13;i++){const x=28+i*81+(layer%2)*17,base=1785-(i%4)*20,height=390+(i%5)*95+layer*85,width=48+(i%3)*24;const flame=c.createLinearGradient(0,base-height,0,base);flame.addColorStop(0,'rgba(255,235,155,0)');flame.addColorStop(.22,'rgba(255,190,65,.20)');flame.addColorStop(.58,'rgba(255,78,18,.42)');flame.addColorStop(1,'rgba(130,12,5,.08)');c.fillStyle=flame;c.beginPath();c.moveTo(x-width,base);c.bezierCurveTo(x-width*.85,base-height*.28,x+width*.95,base-height*.55,x,base-height);c.bezierCurveTo(x+width*.15,base-height*.55,x+width*1.2,base-height*.22,x+width,base);c.closePath();c.fill()}}for(let i=0;i<9;i++){const x=i<5?45+i*28:979-(i-5)*28,y=1040+(i%4)*175;const flame=c.createLinearGradient(x,y-250,x,y+240);flame.addColorStop(0,'rgba(255,225,130,0)');flame.addColorStop(.45,'rgba(255,110,28,.24)');flame.addColorStop(1,'rgba(255,40,8,.02)');c.fillStyle=flame;c.beginPath();c.moveTo(x-42,y+210);c.bezierCurveTo(x-65,y+90,x+35,y-90,x,y-245);c.bezierCurveTo(x+10,y-75,x+85,y+90,x+42,y+210);c.closePath();c.fill()}c.restore();for(let i=0;i<150;i++){const x=(i*173)%1024,y=(i*293)%1792;c.fillStyle=i%4===0?'rgba(255,242,184,.92)':i%3?'rgba(255,145,48,.55)':'rgba(255,220,155,.78)';c.beginPath();c.arc(x,y,1.5+(i%5)*1.2,0,Math.PI*2);c.fill()}c.strokeStyle='rgba(220,167,91,.72)';c.lineWidth=9;c.strokeRect(34,34,956,1724);c.strokeStyle='rgba(220,167,91,.28)';c.lineWidth=2;c.strokeRect(54,54,916,1714);c.textAlign='center';c.textBaseline='middle';c.shadowColor='#ff4a1c';c.shadowBlur=35;if(side<0){c.fillStyle='#e7c88c';c.font='bold 82px sans-serif';c.fillText('광 명 교 회',512,300);c.fillStyle='#fff0cf';c.font='900 280px sans-serif';c.fillText('3년',512,760);c.fillStyle='#f6d08b';c.font='900 210px sans-serif';c.fillText('대부흥',512,1080);c.shadowBlur=0;c.fillStyle='rgba(255,224,174,.9)';c.font='bold 48px sans-serif';c.fillText('G W A N G M Y E O N G   C H U R C H',512,1510)}else{const draw=(t,y,size,color)=>{c.fillStyle=color;c.font='900 '+size+'px sans-serif';c.shadowBlur=30;c.fillText(t,512,y)};draw('어디한번',310,105,'#fff0d2');draw('죽어보자 !',435,112,'#ffd08a');c.shadowBlur=0;c.fillStyle='rgba(239,178,95,.75)';c.fillRect(170,565,684,4);draw('삶으로 살아내자 !',735,88,'#fff0d2');c.fillRect(170,870,684,4);draw('끝까지 이겨내자 !',1040,88,'#fff0d2');c.fillRect(170,1175,684,4);c.shadowColor='#ff4a1c';c.shadowBlur=38;draw('GOD IS',1390,116,'#f7d18d');draw('WONDER !!!',1535,120,'#fff0cf')}const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true;return map},[side]);return <group position={[side*11.5,4.15,-36.05]}><Block p={[0,0,0]} s={[4.25,6.7,.22]} c="#171114"/><mesh position={[0,0,.125]}><planeGeometry args={[4.05,6.48]}/><meshBasicMaterial map={texture} side={THREE.DoubleSide} toneMapped={false}/></mesh></group>}
const OvalShell=React.memo(function OvalShell(){const outer=new THREE.Shape();outer.absellipse(0,0,29.5,27.5,0,Math.PI*2,false,0);const inner=new THREE.Path();inner.absellipse(0,0,29.05,27.05,0,Math.PI*2,true,0);outer.holes.push(inner);const ceiling=new THREE.Shape();ceiling.absellipse(0,0,29.5,27.5,0,Math.PI*2,false,0);const ceilingHole=new THREE.Path();ceilingHole.absellipse(0,0,13.8,11.8,0,Math.PI*2,true,0);ceiling.holes.push(ceilingHole);const grid=new THREE.Shape();grid.absellipse(0,0,13.8,11.8,0,Math.PI*2,false,0);return <><mesh position={[0,0,-10]} rotation={[-Math.PI/2,0,0]} castShadow receiveShadow><extrudeGeometry args={[outer,{depth:6.25,bevelEnabled:false,steps:1,curveSegments:96}]}/><meshStandardMaterial color="#8e7154" roughness={.88} side={THREE.DoubleSide}/></mesh>{[.72,1.48,2.24,3,3.76,4.52,5.28].map((y,i)=><mesh key={i} position={[0,y,-10]} rotation={[-Math.PI/2,0,0]} scale={[29.5,27.5,1]}><torusGeometry args={[1,.0018,6,128]}/><meshStandardMaterial color={i%2?"#6e543d":"#b08d67"} roughness={.82}/></mesh>)}<mesh position={[0,6.25,-10]} rotation={[-Math.PI/2,0,0]}><shapeGeometry args={[ceiling]}/><meshStandardMaterial color="#d0c4b0" roughness={.96} side={THREE.DoubleSide}/></mesh><mesh position={[0,6.29,-10]} rotation={[-Math.PI/2,0,0]}><shapeGeometry args={[grid]}/><meshStandardMaterial color="#171b20" roughness={.9} side={THREE.DoubleSide}/></mesh>{Array.from({length:11},(_,i)=>{const x=-12.8+i*2.56,half=11.8*Math.sqrt(Math.max(0,1-(x/13.8)**2));return <Block key={"v"+i} p={[x,6.34,-10]} s={[.065,.065,half*2]} c="#343b42"/>})}{Array.from({length:11},(_,i)=>{const z=-10.7+i*2.14,half=13.8*Math.sqrt(Math.max(0,1-(z/11.8)**2));return <Block key={"h"+i} p={[0,6.34,-10+z]} s={[half*2,.065,.065]} c="#343b42"/>})}</>});
function StageRig(){return <group scale={.65}>
<Block p={[0,9.0,-30.2]} s={[34,.18,.22]} c="#171a1d"/>
{[-15,-10,-5,0,5,10,15].map(x=><Block key={"cross"+x} p={[x,9.0,-30.2]} s={[.09,.22,5.8]} c="#252a2f"/>)}
{[-1,1].map(side=><group key={side} position={[side*14.2,5.45,-34.1]} rotation={[0,side<0?.12:-.12,0]}><Block p={[0,0,0]} s={[1.55,2.9,1.05]} c="#171a1d"/>{[-1,0,1].map((y,i)=><group key={i} position={[0,y*.82,-.54]}><mesh><circleGeometry args={[.34,24]}/><meshStandardMaterial color="#050607"/></mesh><mesh position={[0,0,.018]}><ringGeometry args={[.22,.28,24]}/><meshStandardMaterial color="#555b60" metalness={.4}/></mesh></group>)}</group>)}
{[-12,-8,-4,0,4,8,12].map((x,i)=><group key={i} position={[x,8.75,-31.2]}><mesh><cylinderGeometry args={[.23,.16,.42,16]}/><meshStandardMaterial color="#22272c" metalness={.55}/></mesh><mesh position={[0,-.25,0]}><circleGeometry args={[.13,20]}/><meshBasicMaterial color={i%2?"#fff1d8":"#dcecff"}/></mesh><pointLight position={[0,-.3,.45]} intensity={1.2} distance={10} color={i%2?"#ffe4c0":"#dcecff"}/></group>)}
{[-1,1].map(side=><group key={"fill"+side} position={[side*19.5,4.8,-29.6]}><Block p={[0,0,0]} s={[1.15,2.35,.9]} c="#171a1d"/><mesh position={[0,0,.47]}><circleGeometry args={[.36,24]}/><meshStandardMaterial color="#090b0d"/></mesh></group>)}
</group>}
const FixedArchitecture=React.memo(function FixedArchitecture(){return <><ambientLight intensity={1.05}/><directionalLight position={[-12,18,16]} intensity={1.65} castShadow/><pointLight position={[0,8,-34]} intensity={24} distance={42} color="#ffe3c2"/>
<mesh position={[0,.005,-10]} rotation={[-Math.PI/2,0,0]} receiveShadow><shapeGeometry args={[sanctuaryFloorShape]}/><meshStandardMaterial color="#b6a58e" roughness={.94} side={THREE.DoubleSide}/></mesh>
<OvalShell/><group scale={.65}><Block p={[0,.28,-29.25]} s={[22,.72,7.4]} c="#8b293b"/><Block p={[0,.28,-34.7]} s={[22,.72,3.6]} c="#8b293b"/><mesh position={[0,.641,-31.025]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[22,11.1]}/><meshStandardMaterial color="#8b293b" roughness={.96} side={THREE.DoubleSide}/></mesh>
<Block p={[0,4.15,-37.5]} s={[28,7.8,.22]} c="#9b8062"/>{Array.from({length:13},(_,i)=><Block key={i} p={[0,.85+i*.55,-37.36]} s={[27.5,.055,.08]} c={i%2?"#765b42":"#b08c65"}/>)}
<Block p={[0,2.05,-37.205]} s={[23,2.15,.055]} c="#a83e50"/><Block p={[0,2.05,-37.16]} s={[21.9,1.88,.025]} c="#b94b5b"/>
<Block p={[0,5.85,-36.6]} s={[14.2,4.15,.16]} c="#171a1d"/><Block p={[0,5.85,-36.49]} s={[13.75,3.72,.04]} c="#030303"/><Block p={[0,7.17,-36.455]} s={[13.35,.045,.02]} c="#343434"/>
<RevivalBanner side={-1}/><RevivalBanner side={1}/>
<Block p={[0,.72,-27.1]} s={[22,.32,.24]} c="#5e202e"/><Block p={[-6.6,.12,-25.1]} s={[8.8,.24,1.05]} c="#762638"/><Block p={[6.6,.12,-25.1]} s={[8.8,.24,1.05]} c="#762638"/><Block p={[-6.6,.28,-25.65]} s={[8.8,.16,.72]} c="#8b293b"/><Block p={[6.6,.28,-25.65]} s={[8.8,.16,.72]} c="#8b293b"/>
<group>
<mesh position={[0,1.28,-28.2]} castShadow><boxGeometry args={[1.95,1.9,1.05]}/><meshPhysicalMaterial color="#dff5ff" metalness={.08} roughness={.055} transmission={.76} thickness={.52} ior={1.46} transparent opacity={.46}/></mesh>
<mesh position={[0,2.28,-27.72]} castShadow><boxGeometry args={[3.05,.22,1.38]}/><meshPhysicalMaterial color="#e7f7ff" metalness={.08} roughness={.045} transmission={.72} thickness={.42} ior={1.46} transparent opacity={.5}/></mesh>
<mesh position={[0,1.42,-27.64]}><boxGeometry args={[1.72,1.42,.16]}/><meshPhysicalMaterial color="#eaf8ff" metalness={.06} roughness={.06} transmission={.68} thickness={.3} ior={1.46} transparent opacity={.38}/></mesh>
<Text position={[0,1.98,-27.545]} fontSize={.43} maxWidth={1.8} anchorX="center" anchorY="middle" textAlign="center" color="#fff2cf" outlineColor="#26333b" outlineWidth={.018}>BFWorld</Text>
</group><BandSetup/></group>
<FlagGallery/><SoundBooth/><SeatField/><StageRig/></>});
function Hall({players,positionRef,cushions,zoom,cameraMode}){return <><color attach="background" args={['#d9d8cf']}/><fog attach="fog" args={['#d9d8cf',18,42]}/><group scale={WORLD_SCALE*MAP_SIZE_SCALE}><FixedArchitecture/><PrayerCushions items={cushions}/>{players.map((p,i)=><Person key={p.id} p={p} positionRef={i===0?positionRef:null}/>)}</group><Environment preset="apartment"/><FollowCamera positionRef={positionRef} zoom={zoom} cameraMode={cameraMode}/></>}
function formatMusicTime(seconds){if(!Number.isFinite(seconds)||seconds<0)return'0:00';const minutes=Math.floor(seconds/60);const remainder=Math.floor(seconds%60);return`${minutes}:${String(remainder).padStart(2,'0')}`}
function createPrayerMusic(initialVolume){const audio=new Audio('/music/heavens-whisper.mp3.mp3');audio.loop=true;audio.preload='auto';audio.volume=Math.max(0,Math.min(1,initialVolume));return{play:()=>audio.play(),setVolume:v=>{audio.volume=Math.max(0,Math.min(1,v))},pause:()=>audio.pause(),resume:()=>audio.play(),seek:time=>{if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(audio.duration,time))},get currentTime(){return audio.currentTime},get duration(){return Number.isFinite(audio.duration)?audio.duration:0},stop:()=>{audio.pause();audio.currentTime=0}}}
const verses=['내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라. (빌립보서 4:13)','여호와는 나의 목자시니 내게 부족함이 없으리로다. (시편 23:1)','항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라. (데살로니가전서 5:16-18)'];
const supabaseUrl=import.meta.env.VITE_SUPABASE_URL;const supabaseAnonKey=import.meta.env.VITE_SUPABASE_ANON_KEY;const realtimeClient=supabaseUrl&&supabaseAnonKey?createClient(supabaseUrl,supabaseAnonKey):null;
export default function App(){
 const [profile,setProfile]=useState({name:readStored('gm-name',''),gender:readStored('gm-gender','male'),avatarStyle:Math.max(0,Math.min(4,Number(readStored('gm-avatar-style','0'))||0)),color:readStored('gm-color',avatarCatalog[readStored('gm-gender','male')==='female'?'female':'male'][Math.max(0,Math.min(4,Number(readStored('gm-avatar-style','0'))||0))].color)});
 const [entered,setEntered]=useState(false);
 const updateProfile=(key,value)=>setProfile(current=>({...current,[key]:value}));
 const join=event=>{
  event.preventDefault();
  const name=profile.name.trim().replace(/[\\x00-\\x1f\\x7f]/g,'').slice(0,12);
  if(!name)return;
  const selected={...profile,name};
  writeStored('gm-name',name);writeStored('gm-gender',selected.gender);writeStored('gm-avatar-style',String(selected.avatarStyle));writeStored('gm-color',selected.color);
  setProfile(selected);setEntered(true);
 };
 if(entered)return <SanctuaryApp profile={profile}/>;
 return <main className="entry-shell">
  <section className="entry-card">
   <div className="entry-mark"><Church size={27}/></div>
   <p className="entry-eyebrow">광명교회</p>
   <h1>로드스피어스 D.R</h1>
   <form className="entry-form" onSubmit={join}>
    <p className="entry-message">입장할 이름과 아바타를 선택해 주세요.</p>
    <label htmlFor="entry-name">닉네임</label>
    <input id="entry-name" value={profile.name} onChange={e=>updateProfile('name',e.target.value)} maxLength={12} required placeholder="닉네임 (최대 12자)" autoComplete="nickname"/>
    <label>성별 선택</label>
    <div className="entry-gender-tabs">
     <button type="button" className={profile.gender==='male'?'selected':''} onClick={()=>{updateProfile('gender','male');updateProfile('avatarStyle',0);updateProfile('color',avatarCatalog.male[0].color)}}>남성</button>
     <button type="button" className={profile.gender==='female'?'selected':''} onClick={()=>{updateProfile('gender','female');updateProfile('avatarStyle',0);updateProfile('color',avatarCatalog.female[0].color)}}>여성</button>
    </div>
    <label>캐릭터 선택</label>
    <div className="entry-avatar-grid">{avatarCatalog[profile.gender].map((avatar,index)=><button type="button" key={avatar.name} className={profile.avatarStyle===index?'selected':''} aria-pressed={profile.avatarStyle===index} onClick={()=>{updateProfile('avatarStyle',index);updateProfile('color',avatar.color)}}><span className="entry-avatar-preview" style={{background:avatar.color}}>{avatar.mark}</span><span>{avatar.name}</span></button>)}</div>
    <button className="entry-submit" type="submit">기도 공간 입장하기</button>
   </form>
   <p className="entry-foot">함께 머물고, 기도하고, 나누는 곳</p>
  </section>
 </main>;
}

function SanctuaryApp({profile}){const[me,setMe]=useState({id:readStored('gm-id')||(()=>{const id=crypto.randomUUID();writeStored('gm-id',id);return id})(),name:profile.name,gender:profile.gender,avatarStyle:profile.avatarStyle??0,x:0,z:3,facing:Math.PI,color:profile.color,action:'idle'}),[others,setOthers]=useState([]),[online,setOnline]=useState(false),[connectionStatus,setConnectionStatus]=useState('연결 준비 중'),[panel,setPanel]=useState(''),[chat,setChat]=useState(''),[messages,setMessages]=useState([{id:'welcome',name:'안내',text:'광명교회 온라인 기도 공간에 오신 것을 환영합니다. 편안히 머물며 기도해 보세요.',time:Date.now()}]),[gratitude,setGratitude]=useState(''),[records,setRecords]=useState(()=>readStoredArray('gm-gratitude')),[verse,setVerse]=useState(verses[0]),[prayerRequests,setPrayerRequests]=useState([]),[prayerDraft,setPrayerDraft]=useState(''),[prayerLoading,setPrayerLoading]=useState(true),[prayerSaving,setPrayerSaving]=useState(false),[prayerError,setPrayerError]=useState('');const ws=useRef(null),channelRef=useRef(null),channelReady=useRef(false),pos=useRef({x:0,z:3,facing:Math.PI}),keys=useRef({}),end=useRef(null),stickRef=useRef(null),touchMove=useRef({x:0,z:0}),moveVelocity=useRef({x:0,z:0}),lastMotion=useRef('idle'),chatTimers=useRef({}),musicRef=useRef(null),moveBasis=useRef(Math.PI);const[musicOn,setMusicOn]=useState(false),[musicVolume,setMusicVolume]=useState(.35),[musicMessage,setMusicMessage]=useState(''),[musicCurrentTime,setMusicCurrentTime]=useState(0),[musicDuration,setMusicDuration]=useState(0);const[zoom,setZoom]=useState(1),[worldReady,setWorldReady]=useState(false),[cameraMode,setCameraMode]=useState('follow');const orbitRef=useRef({dragging:false,startX:0,offset:0});const[stick,setStick]=useState({x:0,y:0}),[cushions,setCushions]=useState(()=>[-1,1].flatMap(side=>[-20.475,-19.76,-19.045,-18.33,-17.615].flatMap((z,pile)=>Array.from({length:6},(_,level)=>({id:`stage-cushion-${side}-${pile}-${level}`,x:side*5.85,z,level,rotation:side<0?0:Math.PI}))))),[carryingCushion,setCarryingCushion]=useState(false);
useEffect(()=>{if(!realtimeClient){setOnline(false);setConnectionStatus('Supabase 환경변수 누락');return}let active=true,retryTimer=null,retryCount=0,currentChannel=null;const scheduleReconnect=status=>{if(!active||retryTimer)return;channelReady.current=false;setOnline(false);setConnectionStatus(status+' · 자동 재연결 중');const delay=Math.min(15000,1000*Math.pow(2,retryCount++));retryTimer=setTimeout(async()=>{retryTimer=null;if(!active)return;if(currentChannel){const old=currentChannel;currentChannel=null;if(channelRef.current===old)channelRef.current=null;await realtimeClient.removeChannel(old)}if(active)connect()},delay)};const connect=()=>{if(!active)return;setConnectionStatus('연결 시도 중');const channel=realtimeClient.channel('gwangmyeong-sanctuary',{config:{presence:{key:me.id},broadcast:{self:false}}});currentChannel=channel;channelRef.current=channel;channel.on('presence',{event:'sync'},()=>{if(!active||currentChannel!==channel)return;const state=channel.presenceState();setOthers(Object.values(state).flat().filter(p=>p.id!==me.id))}).on('broadcast',{event:'state'},({payload:m})=>{if(!active||currentChannel!==channel)return;const p=m.player;if(m.type==='move'||m.type==='action'||m.type==='name'){if(p)setOthers(prev=>[...prev.filter(x=>x.id!==p.id),p])}if(m.type==='chat'&&p){const now=Date.now();setMessages(prev=>[...prev,{id:`remote-${now}-${Math.random().toString(36).slice(2)}`,name:p.name,text:m.text,time:now}].slice(-60));setOthers(prev=>[...prev.filter(x=>x.id!==p.id),{...p,chatText:m.text,chatUntil:now+5000}]);clearTimeout(chatTimers.current[p.id]);chatTimers.current[p.id]=setTimeout(()=>setOthers(prev=>prev.map(x=>x.id===p.id?{...x,chatText:'',chatUntil:0}:x)),5000)}}).subscribe(async status=>{if(!active||currentChannel!==channel)return;setConnectionStatus(status);if(status==='SUBSCRIBED'){retryCount=0;if(retryTimer){clearTimeout(retryTimer);retryTimer=null}channelReady.current=true;setOnline(true);try{const result=await channel.track(me);if(result==='error')console.warn('Supabase presence tracking returned error')}catch(error){console.error('Supabase presence tracking failed:',error);setConnectionStatus('접속은 됐지만 사용자 등록 실패')}}else{channelReady.current=false;setOnline(false);scheduleReconnect(status)}})};ws.current={get readyState(){return channelReady.current?1:0},send:(raw)=>{const channel=channelRef.current;if(!channelReady.current||!channel)return;try{const m=JSON.parse(raw);const player={...me,...(m.type==='chat'?{name:m.name||me.name,x:m.x??pos.current.x,z:m.z??pos.current.z,chatText:m.text,chatUntil:m.chatUntil}:{}),...(m.type==='move'?{x:m.x,z:m.z,facing:m.facing,floorY:m.floorY??0,sitType:null,action:m.action}:{}),...(m.type==='action'?{action:m.action,sitType:m.sitType,floorY:m.floorY??0,x:m.x??me.x,z:m.z??me.z,facing:m.facing??me.facing}:{}),...(m.type==='name'?{name:m.name,gender:m.gender,color:m.color,avatarStyle:m.avatarStyle??me.avatarStyle}:{})};channel.send({type:'broadcast',event:'state',payload:{...m,player}}).catch(error=>console.warn('Supabase broadcast failed:',error))}catch(error){console.warn('실시간 메시지 처리 실패:',error)}}};connect();return()=>{active=false;if(retryTimer)clearTimeout(retryTimer);channelReady.current=false;channelRef.current=null;ws.current=null;setOnline(false);Object.values(chatTimers.current).forEach(timer=>clearTimeout(timer));chatTimers.current={};if(currentChannel)realtimeClient.removeChannel(currentChannel)}},[me.id]);useEffect(()=>{if(channelReady.current&&channelRef.current){channelRef.current.track(me).catch(error=>console.warn('Presence profile update failed:',error))}},[me.name,me.gender,me.color]);
useEffect(()=>{const down=e=>{if(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable="true"]'))return;if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase())){e.preventDefault();keys.current[e.key.toLowerCase()]=true}};const up=e=>keys.current[e.key.toLowerCase()]=false;const clearInput=()=>{keys.current={};touchMove.current={x:0,z:0};moveVelocity.current={x:0,z:0};};window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clearInput);let id,last=performance.now(),lastSent=0;const tick=now=>{let dt=Math.min((now-last)/1000,.05);last=now;let k=keys.current;const strafe=(k.d||k.arrowright?1:0)-(k.a||k.arrowleft?1:0)+touchMove.current.x,forward=(k.w||k.arrowup?1:0)-(k.s||k.arrowdown?1:0)+touchMove.current.z;if(lastMotion.current!=='walk')moveBasis.current=pos.current.facing??moveBasis.current;const basis=moveBasis.current;let desiredX=Math.sin(basis)*forward-Math.cos(basis)*strafe,desiredZ=Math.cos(basis)*forward+Math.sin(basis)*strafe;let desiredLength=Math.hypot(desiredX,desiredZ);if(desiredLength>1){desiredX/=desiredLength;desiredZ/=desiredLength;}const inputActive=desiredLength>.055;const deadZone=.055;let inputPower=desiredLength<=deadZone?0:Math.min(1,(desiredLength-deadZone)/(1-deadZone));if(inputPower>0){desiredX=desiredX/Math.max(desiredLength,.0001)*inputPower;desiredZ=desiredZ/Math.max(desiredLength,.0001)*inputPower;}else{desiredX=0;desiredZ=0;}moveVelocity.current.x=THREE.MathUtils.damp(moveVelocity.current.x,desiredX,inputActive?16:28,dt);moveVelocity.current.z=THREE.MathUtils.damp(moveVelocity.current.z,desiredZ,inputActive?12:24,dt);let dx=moveVelocity.current.x,dz=moveVelocity.current.z;const velocityPower=Math.hypot(dx,dz);if(velocityPower>.012){let n=velocityPower;let moveSpeed=3.5*Math.min(1,velocityPower);let nextX=THREE.MathUtils.clamp(pos.current.x+dx/n*moveSpeed*dt,-24.2,24.2),nextZ=THREE.MathUtils.clamp(pos.current.z+dz/n*moveSpeed*dt,-32.0,12.0);const insideSanctuary=(x,z)=>(x/24.0)**2+((z+10)/22.0)**2<=1;if(!insideSanctuary(nextX,nextZ)){if(insideSanctuary(nextX,pos.current.z))nextZ=pos.current.z;else if(insideSanctuary(pos.current.x,nextZ))nextX=pos.current.x;else{nextX=pos.current.x;nextZ=pos.current.z}}const hitsSeat=(x,z)=>seatPositions.some(seat=>{const before=Math.hypot(pos.current.x-seat.x,pos.current.z-seat.z),after=Math.hypot(x-seat.x,z-seat.z);return after<.65&&after<=before});if(hitsSeat(nextX,nextZ)){if(!hitsSeat(nextX,pos.current.z))nextZ=pos.current.z;else if(!hitsSeat(pos.current.x,nextZ))nextX=pos.current.x;else{nextX=pos.current.x;nextZ=pos.current.z}}const hitsStageObject=(x,z)=>stageObstacles.some(item=>{const before=Math.hypot(pos.current.x-item.x,pos.current.z-item.z),after=Math.hypot(x-item.x,z-item.z);return after<item.r&&after<=before});if(hitsStageObject(nextX,nextZ)){if(!hitsStageObject(nextX,pos.current.z))nextZ=pos.current.z;else if(!hitsStageObject(pos.current.x,nextZ))nextX=pos.current.x;else{nextX=pos.current.x;nextZ=pos.current.z}}if(Math.abs(nextX)<13.4&&nextZ<-23.2&&!(Math.abs(pos.current.x)<13.4&&pos.current.z<-23.2))nextZ=pos.current.z;pos.current.x=nextX;pos.current.z=nextZ;const desiredFacing=Math.atan2(dx,dz),facingDelta=Math.atan2(Math.sin(desiredFacing-pos.current.facing),Math.cos(desiredFacing-pos.current.facing));pos.current.facing+=facingDelta*(1-Math.exp(-dt*2.0));const onMainStairs=Math.abs(nextX)<2.8&&nextZ<=-15.55&&nextZ>=-17.05;const onStage=Math.abs(nextX)<7.2&&nextZ<-16.6&&nextZ>=-21.5;const onBandSteps=nextZ>-20.05&&nextZ<-18.15&&nextX>=7.15&&nextX<8.05;const onBandFloor=nextX>=7.9&&nextX<=17.25&&nextZ>=-22.5&&nextZ<=-15.6;pos.current.floorY=onBandFloor?.22:onBandSteps?(nextX<7.55?.11:.22):onStage?.42:onMainStairs?(nextZ>-16.05?.13:nextZ>-16.55?.25:.37):0;pos.current.sitType=null;if(lastMotion.current!=='walk'){setMe(p=>({...p,action:'walk'}));}lastMotion.current='walk';if(ws.current?.readyState===1&&now-lastSent>350){ws.current.send(JSON.stringify({type:'move',x:pos.current.x,z:pos.current.z,facing:pos.current.facing,floorY:pos.current.floorY||0,action:'walk'}));lastSent=now}}else if(lastMotion.current==='walk'){setMe(p=>({...p,action:'idle'}));lastMotion.current='idle';if(ws.current?.readyState===1)ws.current.send(JSON.stringify({type:'action',action:'idle',x:pos.current.x,z:pos.current.z,facing:pos.current.facing,floorY:pos.current.floorY||0}))}id=requestAnimationFrame(tick)};id=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(id);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clearInput)}},[]);useEffect(()=>{if(end.current&&typeof end.current.scrollIntoView==='function'){end.current.scrollIntoView({behavior:'auto',block:'end'});}},[messages]);
const updateStick=e=>{if(!stickRef.current)return;const r=stickRef.current.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,limit=r.width*.34,dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy),scale=len>limit?limit/len:1,x=dx*scale,y=dy*scale;touchMove.current={x:x/limit,z:-y/limit};setStick({x,y})};const endStick=e=>{if(e?.currentTarget?.hasPointerCapture?.(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);touchMove.current={x:0,z:0};setStick({x:0,y:0})};const stopMovement=()=>{keys.current={};touchMove.current={x:0,z:0};moveVelocity.current={x:0,z:0};lastMotion.current='idle'};const sendAction=a=>{stopMovement();if(chatTimers.current.localGreeting)clearTimeout(chatTimers.current.localGreeting);setMe(p=>({...p,action:a}));if(ws.current?.readyState===1)ws.current.send(JSON.stringify({type:'action',action:a,x:pos.current.x,z:pos.current.z,facing:pos.current.facing,floorY:pos.current.floorY||0}));if(a==='wave'){chatTimers.current.localGreeting=setTimeout(()=>{setMe(p=>p.action==='wave'?({...p,action:'idle'}):p);if(ws.current?.readyState===1)ws.current.send(JSON.stringify({type:'action',action:'idle',x:pos.current.x,z:pos.current.z,facing:pos.current.facing,floorY:pos.current.floorY||0}))},1500)}};const handleCushion=()=>{stopMovement();if(carryingCushion){const f=pos.current.facing||0;setCushions(p=>{const x=pos.current.x+Math.sin(f)*1.05,z=pos.current.z+Math.cos(f)*1.05;const q=(x/31.1)**2+((z+10)/18.95)**2;const k=q>1?1/Math.sqrt(q):1;return [...p,{id:`placed-${Date.now()}`,x:x*k,z:-10+(z+10)*k,level:0,rotation:f}]});setCarryingCushion(false);setMe(p=>({...p,carryingCushion:false}));return}let nearest=null,best=Infinity;for(const item of cushions){const d=Math.hypot(pos.current.x-item.x,pos.current.z-item.z);if(d<best||(Math.abs(d-best)<.001&&(item.level||0)>(nearest?.level||0))){best=d;nearest=item}}if(nearest&&best<2.4){stopMovement();setCushions(p=>p.filter(item=>item.id!==nearest.id));setCarryingCushion(true);setMe(p=>({...p,carryingCushion:true,action:'idle'}))}};const prayOnCushion=()=>{if(carryingCushion)return;let nearest=null,best=Infinity;for(const item of cushions){const d=Math.hypot(pos.current.x-item.x,pos.current.z-item.z);if(d<best||(Math.abs(d-best)<.001&&(item.level||0)>(nearest?.level||0))){best=d;nearest=item}}if(nearest&&best<2.2){stopMovement();pos.current.x=nearest.x;pos.current.z=nearest.z;pos.current.facing=nearest.rotation;const kneelY=.81+(nearest.level||0)*.14;pos.current.floorY=kneelY;pos.current.sitType='kneel';setMe(p=>({...p,x:nearest.x,z:nearest.z,facing:nearest.rotation,floorY:kneelY,action:'sit',sitType:'kneel'}));if(ws.current?.readyState===1)ws.current.send(JSON.stringify({type:'action',action:'sit',sitType:'kneel',floorY:kneelY,x:nearest.x,z:nearest.z,facing:nearest.rotation}))}};const toggleSit=()=>{stopMovement();if(me.action==='sit'){pos.current.sitType=null;pos.current.floorY=0;setMe(p=>({...p,action:'idle',sitType:null,floorY:0}));if(ws.current?.readyState===1)ws.current.send(JSON.stringify({type:'action',action:'idle',floorY:0,x:pos.current.x,z:pos.current.z,facing:pos.current.facing}));return}let cushion=null,cushionDistance=Infinity;for(const item of cushions){const d=Math.hypot(pos.current.x-item.x,pos.current.z-item.z);if(d<cushionDistance||(Math.abs(d-cushionDistance)<.001&&(item.level||0)>(cushion?.level||0))){cushionDistance=d;cushion=item}}if(cushion&&cushionDistance<1.55){pos.current.x=cushion.x;pos.current.z=cushion.z;pos.current.facing=cushion.rotation;const kneelY=.81+(cushion.level||0)*.14;pos.current.floorY=kneelY;pos.current.sitType='kneel';setMe(p=>({...p,x:cushion.x,z:cushion.z,facing:cushion.rotation,floorY:kneelY,action:'sit',sitType:'kneel'}));if(ws.current?.readyState===1)ws.current.send(JSON.stringify({type:'action',action:'sit',sitType:'kneel',floorY:kneelY,x:cushion.x,z:cushion.z,facing:cushion.rotation}));return}let nearest=null,best=Infinity;for(const s of seatPositions){const d=Math.hypot(pos.current.x-s.x,pos.current.z-s.z);if(d<best){best=d;nearest=s}}const sitType=best<1.9?'chair':'kneel';if(sitType==='chair'){pos.current.x=nearest.x+Math.sin(nearest.rotation)*.10;pos.current.z=nearest.z+Math.cos(nearest.rotation)*.10;pos.current.facing=nearest.rotation+Math.PI;pos.current.floorY=0;pos.current.sitType='chair';setMe(p=>({...p,x:pos.current.x,z:pos.current.z,facing:pos.current.facing,action:'sit',sitType,floorY:0}))}else{pos.current.floorY=0;pos.current.sitType='kneel';setMe(p=>({...p,action:'sit',sitType,floorY:0}))}if(ws.current?.readyState===1)ws.current.send(JSON.stringify({type:'action',action:'sit',sitType,floorY:pos.current.floorY,x:pos.current.x,z:pos.current.z,facing:pos.current.facing}))};const rename=(v)=>{let name=v.trim().slice(0,12)||'새가족';const updated={...me,name};setMe(updated);writeStored('gm-name',name);writeStored('gm-gender',updated.gender);writeStored('gm-avatar-style',String(updated.avatarStyle));writeStored('gm-color',updated.color);if(ws.current?.readyState===1)ws.current.send(JSON.stringify({type:'name',name,gender:updated.gender,color:updated.color,avatarStyle:updated.avatarStyle}));setPanel('')};const sendChat=e=>{e.preventDefault();const text=chat.trim();if(!text)return;const now=Date.now(),m={id:`local-${now}-${Math.random().toString(36).slice(2)}`,name:me.name,text,time:now};setMessages(p=>[...p,m].slice(-60));setMe(p=>({...p,chatText:text,chatUntil:now+5000}));clearTimeout(chatTimers.current[me.id]);chatTimers.current[me.id]=setTimeout(()=>setMe(p=>({...p,chatText:'',chatUntil:0})),5000);if(ws.current?.readyState===1){try{ws.current.send(JSON.stringify({type:'chat',text,name:me.name,x:pos.current.x,z:pos.current.z,chatUntil:now+5000}))}catch(err){console.error('채팅 전송 실패',err)}}setChat('')};const addThanks=e=>{e.preventDefault();let a=[{text:gratitude,at:Date.now()},...records];setRecords(a);writeStored('gm-gratitude',JSON.stringify(a));setGratitude('')};const submitPrayerRequest=async e=>{e.preventDefault();const content=prayerDraft.trim().replace(/[\\x00-\\x1f\\x7f]/g,' ').slice(0,240);if(!content||prayerSaving)return;if(!realtimeClient){setPrayerError('Supabase 연결을 확인할 수 없습니다.');return}setPrayerSaving(true);setPrayerError('');try{const{data,error}=await realtimeClient.from('prayer_requests').insert({nickname:me.name,content}).select('id,nickname,content,created_at').single();if(error)throw error;setPrayerRequests(current=>[data,...current.filter(item=>item.id!==data.id)].slice(0,30));setPrayerDraft('')}catch(error){console.error('기도제목 저장 실패:',error);setPrayerError('저장하지 못했습니다. 잠시 후 다시 시도해 주세요.')}finally{setPrayerSaving(false)}};const people=[me,...others];const toggleMusic=async()=>{if(musicRef.current){musicRef.current.stop();musicRef.current=null;setMusicOn(false);setMusicMessage('');return}const player=createPrayerMusic(musicVolume);try{await player.play();musicRef.current=player;setMusicOn(true);setMusicMessage('')}catch(error){player.stop();setMusicOn(false);setMusicMessage(error?.name==='NotAllowedError'?'재생 버튼을 다시 눌러 음악을 시작해 주세요.':'음원 파일이 아직 등록되지 않았습니다.');console.warn('Prayer music playback failed:',error)}};const changeMusicVolume=v=>{const volume=Number(v);setMusicVolume(volume);musicRef.current?.setVolume(volume)};const seekMusic=v=>{const time=Number(v);musicRef.current?.seek(time);setMusicCurrentTime(time)};useEffect(()=>{if(!musicOn||!musicRef.current)return;const timer=setInterval(()=>{const player=musicRef.current;if(player){setMusicCurrentTime(player.currentTime);setMusicDuration(player.duration)}},300);return()=>clearInterval(timer)},[musicOn]);useEffect(()=>{if(!realtimeClient){setPrayerLoading(false);setPrayerError('Supabase 연결 설정을 확인해 주세요.');return}let active=true;const loadPrayerRequests=async()=>{const{data,error}=await realtimeClient.from('prayer_requests').select('id,nickname,content,created_at').order('created_at',{ascending:false}).limit(30);if(!active)return;if(error){console.error('기도제목 불러오기 실패:',error);setPrayerError('기도제목 저장소를 준비해야 합니다. 관리자에게 문의해 주세요.')}else{setPrayerRequests(data||[]);setPrayerError('')}setPrayerLoading(false)};loadPrayerRequests();const prayerChannel=realtimeClient.channel('gwangmyeong-prayer-requests').on('postgres_changes',{event:'INSERT',schema:'public',table:'prayer_requests'},({new:record})=>{if(active&&record)setPrayerRequests(current=>[record,...current.filter(item=>item.id!==record.id)].slice(0,30))}).subscribe(status=>{if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')console.warn('기도제목 실시간 연결 상태:',status)});return()=>{active=false;realtimeClient.removeChannel(prayerChannel)}},[]);useEffect(()=>{if(!online)return;let active=true;const player=createPrayerMusic(musicVolume);player.play().then(()=>{if(active){musicRef.current=player;setMusicOn(true);setMusicMessage('')}}).catch(error=>{player.stop();if(active&&error?.name!=='NotAllowedError')setMusicMessage('음원 파일이 아직 등록되지 않았습니다.');console.info('Prayer music autoplay unavailable:',error?.name||error)});return()=>{active=false;player.stop();if(musicRef.current===player){musicRef.current=null;setMusicOn(false)}}},[online]);useEffect(()=>{const handleVisibility=()=>{const player=musicRef.current;if(!player)return;if(document.hidden)player.pause();else if(musicOn)player.resume().catch(error=>console.info('Audio resume requires interaction:',error?.name))};document.addEventListener('visibilitychange',handleVisibility);return()=>document.removeEventListener('visibilitychange',handleVisibility)},[musicOn]);useEffect(()=>()=>{musicRef.current?.stop();musicRef.current=null},[]);
if(!online)return <main className="shell" style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,background:'#f3f0e9',color:'#292722'}}><section style={{width:'min(100%,420px)',padding:28,borderRadius:20,background:'#fff',boxShadow:'0 12px 40px rgba(0,0,0,.09)',textAlign:'center'}}><div style={{fontSize:32,marginBottom:12}}>✦</div><h2 style={{margin:'0 0 12px',fontSize:21}}>온라인 연결이 필요합니다</h2><p style={{lineHeight:1.7,margin:'0 0 10px'}}>{realtimeClient?'실시간 서버에 연결하고 있습니다.':'서버 연결 설정을 확인할 수 없습니다.'}</p><p style={{fontSize:12,color:'#8a5b39',margin:'0 0 10px'}}>연결 상태: {connectionStatus}</p><p style={{fontSize:13,lineHeight:1.6,color:'#6b675f',margin:'0 0 20px'}}>다른 사람과 함께 접속할 수 있는 연결이 확인되기 전에는 기도 공간을 열지 않습니다.</p><button type="button" onClick={()=>window.location.reload()} style={{border:0,borderRadius:10,padding:'12px 20px',background:'#51463b',color:'#fff',fontWeight:700,cursor:'pointer'}}>다시 연결</button></section></main>;return <main className="shell"><header><div className="brand"><span className="logo"><Church/></span><div><b>광명교회</b><small>ONLINE PRAYER SPACE</small></div></div><div className="status"><i className={online?'on':''}/>{online?'실시간 연결':realtimeClient?'접속 중':'개인 체험 모드'} · {people.length}명</div><button className="user" onClick={()=>setPanel('profile')}><UserRound size={17}/>{me.name}</button></header><section className="world" onWheel={e=>{e.preventDefault();setZoom(v=>THREE.MathUtils.clamp(v*Math.exp(e.deltaY*.00055),.85,1.25))}}>{!worldReady&&<div className="world-loading" role="status" aria-live="polite"><span className="world-loading-mark">✦</span><b>기도할 공간을 준비하고 있어요</b><small>잠시만 기다려 주세요.</small></div>}<Canvas camera={{position:[0,1.2*WORLD_SCALE,4.3*WORLD_SCALE],fov:43,near:.05,far:30}} dpr={[1,1.35]} gl={{antialias:true,powerPreference:"high-performance"}} onCreated={()=>setWorldReady(true)}><Hall players={people.map(p=>p.id===me.id?{...p,carryingCushion}:p)} positionRef={pos} cushions={cushions} zoom={zoom} cameraMode={cameraMode}/></Canvas><div className="tag">B2 광명교회 본당</div><div className="tip">WASD / 방향키 이동 · 조이스틱 이동 · {cameraMode==='front'?'캐릭터 정면 보기':'캐릭터 뒤 시점'} · 휠 확대/축소</div><button type="button" aria-label={cameraMode==='front'?'뒤에서 보기':'내 캐릭터 정면 보기'} title={cameraMode==='front'?'뒤에서 보기':'내 캐릭터 정면 보기'} onClick={()=>setCameraMode(v=>v==='front'?'follow':'front')} style={{position:'absolute',top:52,right:14,zIndex:5,display:'flex',alignItems:'center',gap:7,border:'1px solid rgba(255,255,255,.72)',borderRadius:22,padding:'9px 13px',background:'rgba(35,43,38,.78)',color:'#fff',fontSize:12,fontWeight:600,backdropFilter:'blur(8px)',cursor:'pointer',boxShadow:'0 2px 10px rgba(0,0,0,.15)'}}><span aria-hidden="true">{cameraMode==='front'?'↩':'◉'}</span>{cameraMode==='front'?'뒤에서 보기':'내 캐릭터 보기'}</button><div className="music-control"><div className="music-control-top"><button className="music-toggle" onClick={toggleMusic}><Volume2 size={16}/><span>{musicOn?'기도 음악 끄기':'기도 음악 재생'}</span></button><label className="music-volume" title="음악 볼륨"><input aria-label="기도 음악 볼륨" type="range" min="0" max="1" step="0.01" value={musicVolume} onChange={e=>changeMusicVolume(e.target.value)}/></label></div><div className="music-seek"><span>{formatMusicTime(musicCurrentTime)}</span><input aria-label="기도 음악 재생 위치" type="range" min="0" max={musicDuration||0} step="0.1" value={Math.min(musicCurrentTime,musicDuration||0)} disabled={!musicDuration} onChange={e=>seekMusic(e.target.value)}/><span>{formatMusicTime(musicDuration)}</span></div>{musicMessage&&<small className="music-message">{musicMessage}</small>}</div><div className="joystick" ref={stickRef} onPointerDown={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);updateStick(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){e.preventDefault();e.stopPropagation();updateStick(e)}}} onPointerUp={endStick} onPointerCancel={endStick} onLostPointerCapture={endStick}><div className="joystick-knob" style={{transform:`translate(${stick.x}px, ${stick.y}px)`}}/></div><div className="actions"><button onClick={toggleSit}>🪑<small>{me.action==='sit'?'일어나기':'앉기'}</small></button><button onClick={()=>sendAction('pray')}>🙏<small>기도</small></button><button onClick={()=>sendAction('wave')}>👋<small>인사</small></button><button onClick={handleCushion}>🧎<small>{carryingCushion?'방석 놓기':'방석 들기'}</small></button><button onClick={prayOnCushion}>🙏<small>방석 기도</small></button><button onClick={()=>setPanel('people')}>👥<small>성도</small></button></div><button className="chat-toggle" onClick={()=>setPanel(panel==='chat'?'':'chat')}><MessageCircle/></button></section><nav><button onClick={()=>{setVerse(verses[Math.floor(Math.random()*verses.length)]);setPanel('bible')}}><BookOpen/>성경 읽기</button><button onClick={()=>setPanel('thanks')}><Heart/>오늘의 감사</button><button onClick={()=>setPanel('chat')}><MessageCircle/>공동체</button></nav>
{panel&&<div className="shade" onClick={()=>setPanel('')}><section className={`drawer ${panel==='chat'?'chat-drawer':''}`} onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setPanel('')}><X/></button>{panel==='profile'&&<><h2>내 모습 꾸미기</h2><label>이름</label><input id="nickname" defaultValue={me.name} maxLength="12"/><label>헤어스타일</label><select aria-label="헤어스타일 선택" value={me.avatarStyle} onChange={e=>setMe(p=>({...p,avatarStyle:Number(e.target.value)}))}>{avatarCatalog[me.gender].map((avatar,index)=><option key={avatar.name} value={index}>{avatar.name}</option>)}</select><label>아바타 색상</label><div className="swatches">{colors.map(c=><button key={c} aria-label={c} style={{background:c}} onClick={()=>setMe(p=>({...p,color:c}))}/>)}</div><button className="primary" onClick={()=>rename(document.querySelector('#nickname').value)}>저장하기</button></>}{panel==='people'&&<><h2>함께 기도 공간에 머무는 사람들</h2>{people.map(p=><p className="person" key={p.id}><i style={{background:p.color}}/>{p.name}{p.id===me.id?' (나)':''}</p>)}</>}{panel==='bible'&&<><h2>오늘의 말씀</h2><p className="scripture">“{verse}”</p><button className="primary" onClick={()=>setVerse(verses[Math.floor(Math.random()*verses.length)])}>다른 말씀 보기</button></>}{panel==='thanks'&&<><h2>오늘의 감사</h2><p>오늘 하나님께 감사한 일을 기록해 보세요.</p><form onSubmit={addThanks}><textarea required value={gratitude} onChange={e=>setGratitude(e.target.value)} placeholder="오늘의 마음을 적어 주세요..."/><button className="primary">감사 기록하기</button></form><div className="records">{records.map((r,i)=><article key={r.id||i}>{r.text}<small>{r.name?`${r.name} · `:''}{new Date(r.at).toLocaleDateString('ko-KR')}</small></article>)}</div></>}{panel==='prayers'&&<><h2>기도제목 나눔</h2><p>함께 기도하고 싶은 제목을 남겨 주세요. 작성한 닉네임과 기도제목은 모든 접속자에게 공유됩니다.</p><form onSubmit={submitPrayerRequest}><textarea required value={prayerDraft} onChange={e=>setPrayerDraft(e.target.value)} maxLength={240} placeholder="기도제목을 적어 주세요. (최대 240자)"/><small className="prayer-count">{prayerDraft.length}/240</small><button className="primary" type="submit" disabled={prayerSaving||!prayerDraft.trim()}>{prayerSaving?'저장 중...':'기도제목 남기기'}</button></form>{prayerError&&<p className="prayer-error" role="alert">{prayerError}</p>}<div className="records prayer-records">{prayerLoading?<p>기도제목을 불러오는 중입니다.</p>:prayerRequests.length?prayerRequests.map(item=><article key={item.id}><b>{item.nickname}</b><p>{item.content}</p><small>{new Date(item.created_at).toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'})}</small></article>):<p>아직 등록된 기도제목이 없습니다.</p>}</div></>}{panel==='chat'&&<><h2>공동체 대화</h2><div className="messages">{messages.map(m=><article key={m.id}><b>{m.name}</b><p>{m.text}</p><small>{new Date(m.time).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})}</small></article>)}<div ref={end}/></div><form className="compose" onSubmit={sendChat}><input type="text" enterKeyHint="send" autoComplete="off" autoCorrect="off" spellCheck={false} value={chat} onChange={e=>setChat(e.target.value)} placeholder="따뜻한 인사를 나눠 보세요" maxLength="180"/><button type="submit" aria-label="채팅 보내기"><Send/></button></form></>}</section></div>}<footer>고요히 머물며 기도하는 공간 <span>광명교회 온라인 기도 공간 · 함께 머물고, 기도하고, 나누는 곳</span></footer></main>}
