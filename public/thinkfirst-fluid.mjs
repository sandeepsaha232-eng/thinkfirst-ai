/* GPU stable-fluid passes, adapted from Pavel Dobryakov's MIT-licensed WebGL Fluid Simulation. */
export function fluidSimulation(canvas) {
  const gl = canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,antialias:false});
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('Float buffers unavailable');
  const linear = gl.getExtension('OES_texture_float_linear');
  const vertex = `#version 300 es
  layout(location=0) in vec2 p;
  out vec2 uv;
  void main(){uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
  const common = `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 pixel;
  uniform sampler2D a,b;
  uniform vec2 texel,point,sourceSize;
  uniform vec3 ink;
  uniform float value,aspect;
  #define L (uv-vec2(texel.x,0))
  #define R (uv+vec2(texel.x,0))
  #define T (uv+vec2(0,texel.y))
  #define B (uv-vec2(0,texel.y))
  `;
  const shade = (type,code) => {
    const s=gl.createShader(type);
    gl.shaderSource(s,code);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const vs=shade(gl.VERTEX_SHADER,vertex);
  const programs={};
  const bodies={
    splat:'vec2 p=uv-point;p.x*=aspect;pixel=texture(a,uv)+vec4(ink*exp(-dot(p,p)/.0022),0);',
    curl:'pixel=vec4(.5*(texture(a,R).y-texture(a,L).y-texture(a,T).x+texture(a,B).x),0,0,1);',
    swirl:'vec2 f=.5*vec2(abs(texture(b,T).x)-abs(texture(b,B).x),abs(texture(b,R).x)-abs(texture(b,L).x));f/=length(f)+.0001;f.y*=-1.;pixel=vec4(texture(a,uv).xy+f*42.*texture(b,uv).x*.016,0,1);',
    divergence:'vec2 c=texture(a,uv).xy;float l=L.x<0.?-c.x:texture(a,L).x;float r=R.x>1.?-c.x:texture(a,R).x;float t=T.y>1.?-c.y:texture(a,T).y;float btm=B.y<0.?-c.y:texture(a,B).y;pixel=vec4(.5*(r-l+t-btm),0,0,1);',
    decay:'pixel=texture(a,uv)*value;',
    pressure:'pixel=vec4((texture(a,L).x+texture(a,R).x+texture(a,T).x+texture(a,B).x-texture(b,uv).x)*.25,0,0,1);',
    gradient:'pixel=vec4(texture(a,uv).xy-vec2(texture(b,R).x-texture(b,L).x,texture(b,T).x-texture(b,B).x),0,1);',
    advect:'vec2 p=uv-.016*sampleFluid(a,uv,texel).xy*texel;pixel=sampleFluid(b,p,sourceSize)*value;',
    display:'vec3 c=texture(a,uv).rgb;if(value>0.){vec2 d=vec2(length(texture(a,R).rgb)-length(texture(a,L).rgb),length(texture(a,T).rgb)-length(texture(a,B).rgb));c*=clamp(normalize(vec3(d,length(texel))).z+.7,.7,1.);}pixel=vec4(c+vec3(8,10,16)/255.*(1.-clamp(max(c.r,max(c.g,c.b)),0.,1.)),1);'
  };
  const sample = linear ? 'return texture(s,p);' : 'vec2 q=p/h-.5;vec2 i=(floor(q)+.5)*h;vec2 f=fract(q);return mix(mix(texture(s,i),texture(s,i+vec2(h.x,0)),f.x),mix(texture(s,i+vec2(0,h.y)),texture(s,i+h),f.x),f.y);';
  for(const [name,body] of Object.entries(bodies)){
    const p=gl.createProgram();
    const fs=shade(gl.FRAGMENT_SHADER,common+`vec4 sampleFluid(sampler2D s,vec2 p,vec2 h){${sample}}void main(){${body}}`);
    gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(fs);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    programs[name]={p,u:Object.fromEntries(['a','b','texel','point','sourceSize','ink','value','aspect'].map(key=>[key,gl.getUniformLocation(p,key)]))};
  }
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  let allocations=[],velocity,dye,pressure,curl,divergence,aspect,texel,dyeTexel;
  function target(res,channels,filter=gl.NEAREST){
    const w=Math.round(res*Math.max(1,aspect)),h=Math.round(res*Math.max(1,1/aspect));
    const tex=gl.createTexture(),fbo=gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,filter);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    gl.texStorage2D(gl.TEXTURE_2D,1,channels,w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw new Error('Incomplete fluid buffer');
    const result={w,h,tex,fbo};allocations.push(result);return result;
  }
  const pair=(...args)=>[target(...args),target(...args)];
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    if(velocity && w===canvas.width && h===canvas.height)return;
    const old=allocations,oldDye=dye,oldVelocity=velocity;
    allocations=[];canvas.width=w;canvas.height=h;aspect=w/h;
    const filter=linear?gl.LINEAR:gl.NEAREST;
    velocity=pair(112,gl.RG16F,filter);dye=pair(320,gl.RGBA16F,filter);pressure=pair(112,gl.R16F);
    curl=target(112,gl.R16F);divergence=target(112,gl.R16F);
    texel=[1/curl.w,1/curl.h];dyeTexel=[1/dye[0].w,1/dye[0].h];
    if(oldDye){pass('decay',dye[0],oldDye[0],null,{value:1});pass('decay',velocity[0],oldVelocity[0],null,{value:1});}
    for(const {tex,fbo} of old){gl.deleteTexture(tex);gl.deleteFramebuffer(fbo);}
  }
  function pass(name,dest,a,b,options={}){
    const {p,u}=programs[name];
    gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,a?.tex??null);gl.uniform1i(u.a,0);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,b?.tex??null);gl.uniform1i(u.b,1);
    gl.uniform2fv(u.texel,options.texel??texel);
    if(options.sourceSize)gl.uniform2fv(u.sourceSize,options.sourceSize);
    if(options.point)gl.uniform2fv(u.point,options.point);
    if(options.ink)gl.uniform3fv(u.ink,options.ink);
    gl.uniform1f(u.value,options.value??0);gl.uniform1f(u.aspect,aspect);
    gl.bindFramebuffer(gl.FRAMEBUFFER,dest?.fbo??null);
    gl.viewport(0,0,dest?.w??canvas.width,dest?.h??canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  function swapPass(name,pair,a,b,opts){pass(name,pair[1],a,b,opts);pair.reverse();}
  function splat(x,y,dx,dy,color){
    const point=[x/canvas.width,1-y/canvas.height];
    swapPass('splat',velocity,velocity[0],null,{point,ink:[dx,-dy,1]});
    swapPass('splat',dye,dye[0],null,{point,ink:color});
  }
  function generateColor(scale=1){
    const h=(Math.random()<.47 ? .035+Math.random()*.055 : .55+Math.random()*.095)*6;
    return [5,3,1].map(n=>.92*scale*(1-.95*Math.max(0,Math.min((n+h)%6,4-(n+h)%6,1))));
  }
  function multipleSplats(amount){
    for(let i=0;i<amount;i++)splat(canvas.width*Math.random(),canvas.height*Math.random(),1000*(Math.random()-.5),1000*(Math.random()-.5),generateColor(10));
  }
  function step(){
    pass('curl',curl,velocity[0]);
    swapPass('swirl',velocity,velocity[0],curl);
    pass('divergence',divergence,velocity[0]);
    swapPass('decay',pressure,pressure[0],null,{value:.8});
    for(let i=0;i<12;i++)swapPass('pressure',pressure,pressure[0],divergence);
    swapPass('gradient',velocity,velocity[0],pressure[0]);
    swapPass('advect',velocity,velocity[0],velocity[0],{sourceSize:texel,value:.96});
    swapPass('advect',dye,velocity[0],dye[0],{sourceSize:dyeTexel,value:.958});
  }
  resize();multipleSplats(34);
  const waves=Array.from({length:8},()=>10+Math.floor(Math.random()*10));
  const start=performance.now(),shading=linear&&!/Mobi|Android/i.test(navigator.userAgent)?1:0;
  let angle=0,previous,orbitColor,lastColor=0,frame=0;
  const pointers=new Map(),pending=new Map();
  function pointer(event){
    const rect=canvas.getBoundingClientRect();
    const p=[event.clientX-rect.left,event.clientY-rect.top],old=pointers.get(event.pointerId);
    if(old){
      const force=event.pointerType==='touch'?8:5;
      pending.set(event.pointerId,[...p,(p[0]-old[0])*force,(p[1]-old[1])*force]);
    }
    pointers.set(event.pointerId,p);
  }
  function release(event){if(event.pointerType!=='mouse')pointers.delete(event.pointerId);}
  function update(now){
    resize();
    if(waves.length)multipleSplats(waves.pop());
    if(now-start>=700){
      const r=Math.min(300,canvas.width*.35,canvas.height*.35)*(.72+.28*Math.sin(angle*.37));
      angle+=.026;
      const p=[canvas.width/2+Math.cos(angle)*r,canvas.height/2+Math.sin(angle)*r];
      if(!orbitColor||now-lastColor>120){orbitColor=generateColor(3.2);lastColor=now;}
      if(previous)splat(...p,(p[0]-previous[0])*9,(p[1]-previous[1])*9,orbitColor);
      previous=p;
    }
    for(const p of pending.values())splat(...p,generateColor());
    pending.clear();
    step();
    pass('display',null,dye[0],null,{texel:[1/canvas.width,1/canvas.height],value:shading});
    frame=requestAnimationFrame(update);
  }
  const events=[['pointerdown',pointer],['pointermove',pointer],['pointerup',release],['pointercancel',release]];
  for(const [type,handler] of events)window.addEventListener(type,handler,{passive:true});
  frame=requestAnimationFrame(update);
  return ()=>{
    cancelAnimationFrame(frame);
    for(const [type,handler] of events)window.removeEventListener(type,handler);
    for(const {tex,fbo} of allocations){gl.deleteTexture(tex);gl.deleteFramebuffer(fbo);}
    for(const {p} of Object.values(programs))gl.deleteProgram(p);
    gl.deleteShader(vs);gl.deleteBuffer(buffer);
  };
}
