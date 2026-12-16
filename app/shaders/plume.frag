precision highp sampler3D;
uniform sampler3D turbulence;
uniform sampler2D solid;
uniform mat4 projectionMatrix;
uniform float time;
uniform float mirrorPass;
varying vec2 st;
varying float age;
varying float heat;
varying vec3 airLight;
varying float depth;
varying float size;
void main(){
    float r=dot(st,st);
    if(r>=1.||heat<.001)discard;
    #ifdef EMBER
        float spark=heat*(1.-.473*age);
        vec3 colour=mix(vec3(.917,.053,.001),vec3(7.2,1.78,.049),spark);
        float falloff=(1.-smoothstep(.028,1.,r))*heat;
        gl_FragColor=vec4(colour*falloff,0.);
    #else
        float clear=1.;
        if(mirrorPass<.5){
            float z=texelFetch(solid,ivec2(gl_FragCoord.xy),0).r;
            if(gl_FragCoord.z>z)discard;
            float scene=projectionMatrix[3][2]/(2.*z-1.+projectionMatrix[2][2]);
            clear=smoothstep(0.,size*.521,scene-depth);
        }
        if(clear<=0.)discard;
        // Evolve the slice through the eddy as it expands. Small folds
        // become translucent first, leaving only the heavier soot behind.
        vec3 q=vec3(st*2.247+21.487*heat,age*3.86+heat*17.9);
        vec2 swirl=vec2(texture(turbulence,q/64.).r,texture(turbulence,(q.yzx+2.581)/64.).r)-.5;
        q.xy+=swirl*.744;
        float knots=texture(turbulence,q*.0451).r-.5;
        float lace=texture(turbulence,q*.1059).r-.5;
        float density=swirl.x+.51*knots+.241*lace;
        float fill=smoothstep(-.486,.412,density+.338-.678*r);
        float fade=smoothstep(.006,.121,age)*(1.-smoothstep(.167,.953,age));
        float alpha=fill*heat*fade*.139*(1.-smoothstep(.32,.982,r))*clear;
        vec3 colour=airLight*max(.236,.693-.562*density+.241*swirl.y);
        gl_FragColor=vec4(colour*alpha,alpha);
    #endif
}
