attribute vec3 folded;
attribute vec3 feather;
attribute vec4 plumage;
attribute vec4 wing;
attribute vec4 neck;
varying vec3 p;
varying vec3 n;
varying vec3 albedo;
varying vec3 part;
mat2 turn(float a){
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c);
}
void main(){
    float joint=plumage.a;
    float spread=wing.x;
    vec3 v=mix(folded,position,spread);
    vec3 normalLocal=normalize(mix(feather,normal,spread));
    if(joint==2.){
        float side=sign(position.x);
        float wrist=smoothstep(.356,.456,abs(position.x));
        mat2 elbow=turn(side*wrist*wing.w);
        vec2 axis=vec2(side*.39,.24);
        v.xy=axis+elbow*(v.xy-axis);
        normalLocal.xy=elbow*normalLocal.xy;
        float influence=smoothstep(.018,.143,abs(position.x));
        mat2 shoulder=turn(side*wing.z*influence);
        vec2 base=vec2(side*.047,.242);
        v.xy=base+shoulder*(v.xy-base);
        normalLocal.xy=shoulder*normalLocal.xy;
        // The outer webs trail the wrist, particularly as they recover.
        v.z-=wrist*(.023+.039*max(wing.z,0.))*spread;
    }else if(joint==1.||joint==5.){
        vec3 pivot=vec3(0.,.307,.109);
        v-=pivot;
        mat2 pitch=turn(neck.y);
        mat2 yaw=turn(-neck.x);
        v.yz=pitch*v.yz;
        normalLocal.yz=pitch*normalLocal.yz;
        v.xz=yaw*v.xz;
        normalLocal.xz=yaw*normalLocal.xz;
        v+=pivot+vec3(0.,-.072,.061)*spread;
        v.y+=.0024*neck.z;
        if(joint==5.)v.y-=smoothstep(.17,.246,position.z)*.016*neck.w;
    }else if(joint==3.){
        vec2 hip=vec2(.151,-.003);
        mat2 tuck=turn(1.32*wing.y);
        v.yz=hip+tuck*(v.yz-hip);
        normalLocal.yz=tuck*normalLocal.yz;
    }else if(joint==4.){
        v.x*=.69+spread*.38;
        v.y+=.104*(v.z+.106)*spread;
    }else if(joint==0.)v.y+=.0021*neck.z;
    if((joint==0.||joint==1.||joint==6.)&&plumage.b>.65){
        // Fit a continuous feather surface across the three moving parts.
        // The neck joins at the throat, where it meets a finer head profile.
        vec3 axis=vec3(0.,.105-.072*spread,.057+.061*spread);
        vec3 from=v-vec3(0.,.224,.07);
        float s=clamp(dot(from,axis)/dot(axis,axis),0.,1.);
        vec3 delta=from-s*axis;
        vec3 tube=normalize(delta+.008*normalize(axis));
        vec3 crown=normalize((from-axis)*vec3(1.,1.,.762));
        vec3 breast=normalize((v-vec3(0.,.207,.021))*vec3(1.07,1.,.484));
        vec3 outline=normalize(mix(mix(breast,tube,smoothstep(.012,.38,s)),crown,smoothstep(.623,.982,s)));
        float join=smoothstep(.008,.158,s)*(1.-smoothstep(.84,1.,s));
        normalLocal=normalize(mix(normalLocal,outline,.17+.829*join));
    }
    v.y-=.2;
    p=(instanceMatrix*vec4(v,1.)).xyz;
    n=normalize(mat3(instanceMatrix)*normalLocal);
    part=vec3(uv,joint);
    albedo=plumage.rgb;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
