/* Real-time painterly rendering. No flat painting is pasted over the game:
 * the color, brush directions and occlusion respond to the moving 3D scene.
 * Deliberately avoids hard posterization and artificial edge outlines. */
import * as T from "../../timewalk/three.module.min.js";
export class ArtPass{
 constructor(renderer){
  this.renderer=renderer;
  const type=renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType;
  this.target=new T.WebGLRenderTarget(1,1,{type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false});
  this.target.texture.colorSpace=T.LinearSRGBColorSpace;
  this.target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  this.target.depthTexture.minFilter=T.NearestFilter;this.target.depthTexture.magFilter=T.NearestFilter;
  this.target.samples=type===T.HalfFloatType&&renderer.capabilities.maxSamples>=2&&!matchMedia("(pointer: coarse)").matches?2:0;
  this.uniforms={sceneColor:{value:this.target.texture},sceneDepth:{value:this.target.depthTexture},resolution:{value:new T.Vector2(1,1)},strength:{value:1},hdr:{value:type===T.HalfFloatType?1:0},nearPlane:{value:.05},farPlane:{value:100}};
  this.material=new T.ShaderMaterial({uniforms:this.uniforms,depthWrite:false,depthTest:false,toneMapped:true,vertexShader:`
   varying vec2 uvScreen;
   void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.0,1.0);}
  `,fragmentShader:`
   uniform sampler2D sceneColor;
   uniform sampler2D sceneDepth;
   uniform vec2 resolution;
   uniform float strength,hdr,nearPlane,farPlane;
   varying vec2 uvScreen;
   float pigmentLuma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
   float noise(vec2 p){return fract(sin(dot(p,vec2(123.34,456.21)))*43758.54);}
   float distanceAt(vec2 p){float d=texture2D(sceneDepth,p).x;return nearPlane*farPlane/(farPlane-d*(farPlane-nearPlane));}
   vec3 readColor(vec2 p){return texture2D(sceneColor,p).rgb;}
   void main(){
    vec2 st=uvScreen,px=1.0/resolution,p=st*resolution;
    vec3 base=readColor(st);
    float lum=pigmentLuma(base);
    vec3 r=readColor(st+vec2(px.x*2.0,0.0)),l=readColor(st-vec2(px.x*2.0,0.0));
    vec3 u=readColor(st+vec2(0.0,px.y*2.0)),d=readColor(st-vec2(0.0,px.y*2.0));
    vec2 grad=vec2(pigmentLuma(r)-pigmentLuma(l),pigmentLuma(u)-pigmentLuma(d));
    float contrast=length(grad);
    // Brush strokes follow the direction of the form and taper in dark areas.
    vec2 tangent=normalize(vec2(-grad.y,grad.x)+vec2(.00085,.00025));
    float orient=noise(floor(p/vec2(24.0,16.0)))*.6-.30;
    vec2 quiet=normalize(vec2(1.0,orient));
    tangent=normalize(mix(quiet,tangent,smoothstep(.015,.19,contrast)));
    vec2 normal=vec2(-tangent.y,tangent.x);
    float size=1.3+noise(floor(p/vec2(12.0,7.0)))*1.3;
    vec3 sum=base*3.8;float weight=3.8;
    for(int i=0;i<8;i++){
      float fi=float(i);float along=i<4?(fi-1.5)*size:(fi<6.0?-1.6:1.6);
      float across=i<4?0.0:(mod(fi,2.0)-.5)*2.2;
      vec3 q=readColor(st+(tangent*along+normal*across)*px);
      float w=exp(-abs(pigmentLuma(q)-lum)*17.0);
      sum+=q*w;weight+=w;
    }
    vec3 c=mix(base,sum/weight,.66*strength);
    // Real geometry-aware contact occlusion. Limits are in world-space depth,
    // which prevents a fake black halo around the silhouette of a window or hat.
    float depth=distanceAt(st),ao=0.0;
    if(depth<40.0){
     for(int i=0;i<8;i++){
      float a=6.2831853*float(i)/8.0;
      float radius=i<4?4.0:8.0;
      float diff=depth-distanceAt(st+vec2(cos(a),sin(a))*px*radius);
      ao+=smoothstep(.012,.065,diff)*(1.0-smoothstep(.18+.025*depth,.44+.03*depth,diff));
     }
    }
    c*=1.0-.18*ao/8.0;
    // Gentle practical-light halation. Never turns a cream wall into a neon sign.
    vec3 halo=vec3(0.0);float threshold=mix(.65,.93,hdr);
    for(int i=0;i<6;i++){
     float a=6.2831853*float(i)/6.0;
     vec3 q=readColor(st+vec2(cos(a),sin(a))*px*8.0);
     halo+=max(q-vec3(threshold),vec3(0.0));
    }
    c+=halo*.020;
    // Deliberate night palette: green-blue masses in shade, golden ochre and
    // ivory in lamplight, and a very low reflected blue in the deepest blacks.
    float light=pigmentLuma(c),shadow=1.0-smoothstep(.035,.38,light);
    c*=mix(vec3(1.075,1.019,.904),vec3(.87,1.045,1.045),shadow*.84);
    c+=vec3(.0015,.0038,.0031)*shadow;
    c=mix(c,vec3(pigmentLuma(c)),.012+shadow*.022);
    float v=length((st-.5)*vec2(.80,1.0));
    c*=1.0-.075*smoothstep(.37,.84,v)*strength;
    // Screen-scale paint tooth and broad layering remain subtle and steady.
    float weave=sin(p.x*1.75)*sin(p.y*1.87),tooth=noise(floor(p*.85))-.5;
    float stroke=noise(floor((p+vec2(p.y*.41,0.0))/vec2(17.0,3.4)))-.5;
    float broad=noise(floor((p+vec2(0.0,p.x*.14))/vec2(39.0,15.0)))-.5;
    c*=1.0+(weave*.022+tooth*.038+stroke*.044+broad*.032)*strength;
    gl_FragColor=vec4(max(c,0.0),1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `});
  this.scene=new T.Scene();this.camera=new T.Camera();this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.material);this.quad.frustumCulled=false;this.scene.add(this.quad);this.size=new T.Vector2();
 }
 resize(){this.renderer.getDrawingBufferSize(this.size);this.target.setSize(this.size.x,this.size.y);this.uniforms.resolution.value.copy(this.size)}
 render(scene,camera){
  const r=this.renderer;this.uniforms.nearPlane.value=camera.near;this.uniforms.farPlane.value=camera.far;
  r.setRenderTarget(this.target);r.render(scene,camera);r.setRenderTarget(null);r.render(this.scene,this.camera)
 }
 dispose(){this.target.dispose();this.quad.geometry.dispose();this.material.dispose()}
}
