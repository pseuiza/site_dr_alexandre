import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

(() => {
  const host = document.querySelector('.liquid-ring-scene');
  const canvas = document.getElementById('liquid-ring-canvas');
  const wrapper = document.querySelector('.closing-experience');
  if (!host || !canvas || !wrapper) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = window.matchMedia('(max-width: 760px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 8.6);

  const vertexShader = `
    varying vec3 vNormal; varying vec3 vView; varying vec3 vPos;
    uniform float uTime; uniform vec2 uMouse; uniform float uScroll;
    vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
    vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
    float snoise(vec3 v){
      const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
      vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
      vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
      vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
      i=mod289(i); vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
      float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
      vec4 j=p-49.0*floor(p*ns.z*ns.z);
      vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
      vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
      vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
      vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
      vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
      vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
      vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
      p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
      vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
      return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
    }
    void main(){
      vec3 p=position;
      float n1=snoise(normal*0.75+vec3(uTime*0.10,uTime*0.07,0.0));
      float n2=snoise(normal*1.9+vec3(-uTime*0.08,uTime*0.12,1.7));
      float mousePull=dot(normal.xy, uMouse)*0.045;
      p+=normal*((n1*0.105+n2*0.055+mousePull)*(1.0+uScroll*0.8));
      vec4 mv=modelViewMatrix*vec4(p,1.0);
      vNormal=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);vPos=p;
      gl_Position=projectionMatrix*mv;
    }
  `;
  const fragmentShader = `
    varying vec3 vNormal; varying vec3 vView; varying vec3 vPos;
    uniform float uTime;
    void main(){
      vec3 N=normalize(vNormal);vec3 V=normalize(vView);
      float fres=pow(1.0-max(dot(N,V),0.0),3.0);
      float band=pow(max(0.0,sin((vPos.y*2.8+vPos.x*1.35+uTime*0.22)*3.1)),13.0);
      float ridge=smoothstep(0.24,0.82,abs(vPos.z)+abs(vPos.x)*0.22);
      vec3 dark=vec3(0.055,0.061,0.054);
      vec3 gold=vec3(0.78,0.61,0.34);
      vec3 pale=vec3(0.98,0.87,0.62);
      vec3 col=mix(dark,gold,clamp(fres*1.3+band*0.75+ridge*0.12,0.0,1.0));
      col=mix(col,pale,clamp(band*0.85+fres*0.48,0.0,0.9));
      float alpha=clamp(0.48+fres*0.55+band*0.35,0.0,0.96);
      gl_FragColor=vec4(col,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
  const uniforms={uTime:{value:0},uMouse:{value:new THREE.Vector2()},uScroll:{value:0}};
  const metal=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.1,0.028,16,180),metal);
  ring.rotation.set(0.42,0.15,-0.28);scene.add(ring);
  const orbitMaterial=new THREE.MeshBasicMaterial({color:0xc6a66f,transparent:true,opacity:0.55});
  const orbitA=new THREE.Mesh(new THREE.TorusGeometry(2.1,0.006,4,180),orbitMaterial);
  const orbitB=new THREE.Mesh(new THREE.TorusGeometry(2.1,0.006,4,180),orbitMaterial.clone());
  orbitA.rotation.set(0.5,0.2,0.3);orbitB.rotation.set(1.05,-0.35,-0.4);orbitB.scale.setScalar(1.08);scene.add(orbitA,orbitB);

  const count=mobile?260:700;const positions=new Float32Array(count*3);const phases=new Float32Array(count);
  for(let i=0;i<count;i++){const r=2.45+Math.random()*1.05;const a=Math.random()*Math.PI*2;const y=(Math.random()-.5)*5.3;positions[i*3]=Math.cos(a)*r;positions[i*3+1]=y;positions[i*3+2]=Math.sin(a)*r*.36;phases[i]=Math.random()*Math.PI*2;}
  const sparkGeo=new THREE.BufferGeometry();sparkGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));sparkGeo.setAttribute('aPhase',new THREE.BufferAttribute(phases,1));
  const sparkMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0}},vertexShader:`attribute float aPhase;uniform float uTime;varying float vAlpha;void main(){vec3 p=position;p.y=mod(p.y+uTime*0.12+3.0,6.0)-3.0;vAlpha=0.22+0.58*(0.5+0.5*sin(uTime*1.4+aPhase));vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=1.2+1.8*vAlpha;}`,fragmentShader:`varying float vAlpha;void main(){float d=length(gl_PointCoord-0.5);float a=(1.0-smoothstep(0.12,0.5,d))*vAlpha;gl_FragColor=vec4(0.82,0.69,0.43,a);}`});
  const sparks=new THREE.Points(sparkGeo,sparkMat);scene.add(sparks);

  let width=1,height=1,visible=true,raf=0,last=0,scrollTarget=0,scrollCurrent=0;const pointer=new THREE.Vector2();const targetRotation=new THREE.Vector2(0,0);
  const resize=()=>{const rect=wrapper.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();camera.position.x=mobile?0:1.45;camera.position.y=mobile?0:0.12;camera.position.z=8.6;ring.scale.setScalar(mobile?0.78:1);};
  const onPointer=e=>{const r=wrapper.getBoundingClientRect();pointer.set(((e.clientX-r.left)/r.width-.5)*2,((e.clientY-r.top)/r.height-.5)*2);targetRotation.set(pointer.y*.22,pointer.x*.28);};
  const onScroll=()=>{const r=wrapper.getBoundingClientRect();scrollTarget=Math.max(0,Math.min(1,(-r.top)/(Math.max(1,r.height)*.75)));};
  const render=now=>{raf=0;if(!visible||document.hidden)return;const t=now*.001;uniforms.uTime.value=t;sparkMat.uniforms.uTime.value=t;scrollCurrent+=(scrollTarget-scrollCurrent)*.035;uniforms.uScroll.value=scrollCurrent;ring.rotation.x+=(targetRotation.x-ring.rotation.x)*.04;ring.rotation.y+=(targetRotation.y-ring.rotation.y)*.04;ring.rotation.z-=0.0007;orbitA.rotation.z+=0.0005;orbitB.rotation.x+=0.00035;orbitB.rotation.z-=0.00045;ring.position.y=scrollCurrent*.22;ring.scale.setScalar((mobile?.78:1)-scrollCurrent*.08);renderer.render(scene,camera);if(!host.classList.contains('ready'))host.classList.add('ready');if(!reduced)raf=requestAnimationFrame(render);};
  const start=()=>{if(!visible||document.hidden||raf||reduced&&host.classList.contains('ready'))return;raf=requestAnimationFrame(render);};
  const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(visible)start();else if(raf){cancelAnimationFrame(raf);raf=0;}},{threshold:0.01});observer.observe(wrapper);
  const onVisibility=()=>{if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0;}else if(!document.hidden)start();};
  const cleanup=()=>{observer.disconnect();window.removeEventListener('resize',resize);window.removeEventListener('pointermove',onPointer);window.removeEventListener('scroll',onScroll);document.removeEventListener('visibilitychange',onVisibility);if(raf)cancelAnimationFrame(raf);ring.geometry.dispose();orbitA.geometry.dispose();orbitB.geometry.dispose();metal.dispose();orbitMaterial.dispose();orbitB.material.dispose();sparkGeo.dispose();sparkMat.dispose();renderer.dispose();};
  resize();onScroll();window.addEventListener('resize',resize,{passive:true});if(!reduced)window.addEventListener('pointermove',onPointer,{passive:true});window.addEventListener('scroll',onScroll,{passive:true});document.addEventListener('visibilitychange',onVisibility);window.addEventListener('pagehide',cleanup,{once:true});start();
})();
