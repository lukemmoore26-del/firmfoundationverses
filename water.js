/* Moving water, drawn over the still photo. If anything here fails, the photo simply stays still. */
(function(){
  var hero=document.querySelector('.hero'),cv=hero.querySelector('.water'),img=hero.querySelector('.falls img'),calm=matchMedia('(prefers-reduced-motion: reduce)');
  var gl; try{gl=cv.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'low-power'})}catch(e){} if(!gl)return;
  var VS='attribute vec2 p;varying vec2 s;void main(){s=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}';
  /* q: place on the whole photo, 0 to 1. box: the part of the photo in this picture file. view: the part of the file on screen. */
  var FS='precision highp float;varying vec2 s;uniform vec4 view,box;uniform float t;uniform sampler2D photo,map,noise;'+
  'vec3 P(vec2 q){return texture2D(photo,(q-box.xy)/box.zw).rgb;}'+
  'float M(vec2 q){return texture2D(map,q).r;}'+
  'float N(vec2 q){return texture2D(noise,q).r;}'+
  'void main(){vec2 q=box.xy+(view.xy+s*view.zw)*box.zw;vec3 mp=texture2D(map,q).rgb;float m=mp.r,v=mp.g,e0=mp.b;'+
  'float mist=exp(-pow((q.y-.948)/.026,2.)-pow((q.x-.528)/.085,2.))*.5+exp(-pow((q.y-.553)/.02,2.)-pow((q.x-.49)/.055,2.))*.2+exp(-pow((q.y-.383)/.03,2.)-pow((q.x-.475)/.05,2.))*.22;'+
  'float pool=smoothstep(.951,.962,q.y);'+
  'if(m<.004&&mist<.01&&pool<.01)discard;'+
  'float V=.13*v;vec3 a=vec3(0.);float w=0.;'+
  'for(int i=0;i<2;i++){float ph=fract(t*.8+float(i)*.5),k=1.-abs(2.*ph-1.);vec2 o=q-vec2(0.,V*e0*(ph-.5)/.8);float g=k*pow(M(o),2.);a+=P(o)*g;w+=g;}'+
  'vec3 still=P(q);vec3 c=(a+still*.12)/(w+.12);'+
  'float x=q.x-.47;x=.47+x*(1.-.12*smoothstep(.56,.95,q.y));'+
  'float n1=N(vec2(x*1.5,q.y*.075-t*V*.15)),n2=N(vec2(x*.62+.37,q.y*.042-t*V*.075)),n3=N(vec2(x*3.1+.11,q.y*.16-t*V*.3));'+
  'float n=n1*.4+n2*.42+n3*.18;'+
  'float L=dot(still,vec3(.3,.6,.1));c*=1.+(smoothstep(.2,.8,n)-.5)*.42*(.35+.65*e0);c+=.1*smoothstep(.58,.82,n)*smoothstep(.3,.7,L)*vec3(.95,.98,1.);'+
  'c=mix(still,c,.45+.45*e0);'+
  'if(pool>.01){float d=(q.y-.95)*18.;vec2 r=vec2(.0022*sin(q.y*520.-t*3.2+q.x*20.),.0011*sin(q.y*700.-t*4.+q.x*34.))*pool;float e=pool*(1.-smoothstep(.985,1.,q.y))*smoothstep(.36,.42,q.x)*(1.-smoothstep(.68,.76,q.x));c=mix(c,P(q+r)*(1.+.12*sin(q.y*620.-t*3.6+d)),step(m,.01));m=max(m,e);}'+
  'float f=N(q*vec2(.045,.06)+vec2(t*.0016,-t*.0026))*.6+N(q*vec2(.1,.12)+vec2(-t*.003,-t*.004))*.4;mist*=smoothstep(.25,.75,f);'+
  'vec3 o=c*m;float A=m;o=mix(o,vec3(.9,.95,.95),mist);A=A+(1.-A)*mist;gl_FragColor=vec4(o,A);}';
  function sh(k,s){var o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o}
  function tex(u,src,wrap,mip){gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
    [[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap],[gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(function(p){gl.texParameteri(gl.TEXTURE_2D,p[0],p[1])});if(mip)gl.generateMipmap(gl.TEXTURE_2D)}
  var map=new Image(),U,on=true,raf=0,cur='',t0=performance.now(),W,H;
  function setup(){
    var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw 'link';gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);gl.useProgram(p);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    U=function(n){return gl.getUniformLocation(p,n)};gl.uniform1i(U('photo'),0);gl.uniform1i(U('map'),1);gl.uniform1i(U('noise'),2);
    tex(1,map,gl.CLAMP_TO_EDGE);
    var c=document.createElement('canvas');c.width=c.height=256;var x=c.getContext('2d'),d=x.createImageData(256,256),s=7;for(var i=0;i<d.data.length;i+=4){s=(s*16807)%2147483647;d.data[i]=d.data[i+1]=d.data[i+2]=s%256;d.data[i+3]=255}x.putImageData(d,0,0);tex(2,c,gl.REPEAT,true);
  }
  function fit(){
    if(!img.naturalWidth)return false;
    if(cur!==img.currentSrc){cur=img.currentSrc;tex(0,img,gl.CLAMP_TO_EDGE);var wide=/wide/.test(cur);gl.uniform4f(U('box'),0,0,1,wide?.5:1)}
    W=hero.clientWidth;H=hero.clientHeight;var r=Math.min(devicePixelRatio||1,2);cv.width=Math.round(W*r);cv.height=Math.round(H*r);gl.viewport(0,0,cv.width,cv.height);
    var cs=getComputedStyle(hero),px=+cs.getPropertyValue('--px'),py=+cs.getPropertyValue('--py'),k=Math.max(W/img.naturalWidth,H/img.naturalHeight),vw=W/(img.naturalWidth*k),vh=H/(img.naturalHeight*k);
    gl.uniform4f(U('view'),(1-vw)*px,(1-vh)*py,vw,vh);return true;
  }
  function draw(now){raf=0;if(calm.matches){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return}gl.uniform1f(U('t'),(now-t0)/1000%3600+20);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);kick()}
  function kick(){if(!raf&&on&&!document.hidden)raf=requestAnimationFrame(draw)}
  function go(){try{setup();if(!fit())return}catch(e){cv.remove();return}
    img.addEventListener('load',function(){fit();kick()});new ResizeObserver(function(){fit();kick()}).observe(hero);
    new IntersectionObserver(function(e){on=e[0].isIntersecting;kick()}).observe(hero);document.addEventListener('visibilitychange',kick);calm.addEventListener('change',kick);kick()}
  cv.addEventListener('webglcontextlost',function(){on=false;cv.remove()});
  map.onload=function(){img.decode().then(go,go)};map.src='images/water.webp';
})();
