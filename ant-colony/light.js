// Shader code shared by everything in the scene: light, tree-shade dapple, noise and the final colour curve.
export const COMMON = `
uniform float uTime, uWet, uWind, uFlash, uShade, uHaze; uniform vec3 uSunDir, uSunCol, uSkyCol, uLamp, uLampCol;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}
float dapple(vec3 w){vec2 p=(w.xz+w.y*.6)*.17+vec2(sin(uTime*.5),cos(uTime*.37))*.05*uWind;return .25+.95*smoothstep(.36,.62,noise(p)*.65+noise(p*2.7+5.)*.35);}
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec3 tone(vec3 c){c*=1.25;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
