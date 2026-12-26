/* Filmic oil-paint finish. The scene remains fully rendered 3D; this pass
 * only treats the light and the fine surface grain, keeping edges legible. */
import * as T from "../../timewalk/three.module.min.js";
export class ArtPass{
 constructor(renderer){
  this.renderer=renderer;
  const type=renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType;
  this.target=new T.WebGLRenderTarget(1,1,{type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false});
  this.target.texture.colorSpace=T.LinearSRGBColorSpace;
  // Small multisample buffer only on GPUs with a floating-point color target.
  this.target.samples=type===T.HalfFloatType?2:0;
  this.uniforms={sceneColor:{value:this.target.texture},resolution:{value:new T.Vector2(1,1)},strength:{value:1},hdr:{value:type===T.HalfFloatType?1:0}};
  this.material=new T.ShaderMaterial({uniforms:this.uniforms,depthWrite:false,depthTest:false,toneMapped:true,vertexShader:`
   varying vec2 uvScreen;
   void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.0,1.0);}
  `,fragmentShader:`
   uniform sampler2D sceneColor;
   uniform vec2 resolution;
   uniform float strength;
   uniform float hdr;
   varying vec2 uvScreen;
   float pigmentLuma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
   float noise(vec2 p){return fract(sin(dot(p,vec2(123.34,456.21)))*43758.54);}
   void main(){
    vec2 st=uvScreen;vec2 pixel=1.0/resolution;
    // A low-amplitude, stable brush displacement gives straight CG boundaries
    // a slightly irregular painted contour without distorting the architecture.
    vec2 pp=st*resolution;
    vec2 brushCell=floor(pp/vec2(9.0,4.0));
    vec2 brushJitter=vec2(noise(brushCell),noise(brushCell+vec2(27.0,83.0)))-.5;
    vec2 brushUV=st+brushJitter*pixel*vec2(2.8,1.3)*strength;
    vec3 base=mix(texture2D(sceneColor,st).rgb,texture2D(sceneColor,brushUV).rgb,.60);
    float lum=pigmentLuma(base);
    // Respect contrast boundaries: strokes follow planes, not indiscriminate blur.
    vec2 b=vec2(3.8,1.7)*pixel;
    vec3 sum=base*2.5;float weight=2.5;
    for(int i=0;i<4;i++){
     vec2 direction=i==0?vec2(b.x,b.y):i==1?vec2(-b.x,b.y):i==2?vec2(b.x,-b.y):vec2(-b.x,-b.y);
     vec3 sampleColor=texture2D(sceneColor,st+direction).rgb;
     float w=exp(-abs(pigmentLuma(sampleColor)-lum)*15.0);
     sum+=sampleColor*w;weight+=w;
    }
    vec3 c=mix(base,sum/weight,.69*strength);
    // A tight warm halation around practical lights, not a neon bloom.
    vec3 halo=vec3(0.0);float threshold=mix(.65,.93,hdr);
    for(int i=0;i<8;i++){
     float a=6.2831853*float(i)/8.0;vec2 o=vec2(cos(a),sin(a))*pixel*9.5;
     vec3 q=texture2D(sceneColor,st+o).rgb;
     halo+=max(q-vec3(threshold),vec3(0.0));
    }
    c+=halo*(.024*strength);
    // Cool muted ultramarine and viridian shadows; ivory and ochre light.
    float l=pigmentLuma(c);float shadow=1.0-smoothstep(.045,.48,l);
    c*=mix(vec3(1.035,1.007,.940),vec3(.83,.99,1.105),shadow*.76);
    c=mix(c,vec3(l),.025+shadow*.045);
    float edge=length((st-.5)*vec2(.86,1.0));
    c*=1.0-.12*smoothstep(.27,.70,edge)*strength;
    // Fine, static canvas tooth and broad irregular pigment density.
    vec2 p=st*resolution;
    float tooth=noise(floor(p*.8))-.5;
    float weave=sin(p.x*1.76)*sin(p.y*1.86);
    float pigment=noise(floor(p/vec2(6.0,3.0)))-.5;
    float loadedBrush=noise(floor((p+vec2(p.y*.37,0.0))/vec2(18.0,5.0)))-.5;
    float broadPigment=noise(floor((p+vec2(0.0,p.x*.13))/vec2(37.0,16.0)))-.5;
    c*=1.0+(tooth*.044+weave*.022+pigment*.043+loadedBrush*.052+broadPigment*.027)*strength;
    gl_FragColor=vec4(max(c,0.0),1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `});
  this.scene=new T.Scene();this.camera=new T.Camera();this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.material);this.quad.frustumCulled=false;this.scene.add(this.quad);this.size=new T.Vector2();
 }
 resize(){this.renderer.getDrawingBufferSize(this.size);this.target.setSize(this.size.x,this.size.y);this.uniforms.resolution.value.copy(this.size)}
 render(scene,camera){
  const r=this.renderer;r.setRenderTarget(this.target);r.render(scene,camera);r.setRenderTarget(null);r.render(this.scene,this.camera)
 }
 dispose(){this.target.dispose();this.quad.geometry.dispose();this.material.dispose()}
}
