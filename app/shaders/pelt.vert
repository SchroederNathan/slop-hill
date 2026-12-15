#include <common>
#include <skinning_pars_vertex>
attribute vec4 _surface;
#ifdef OPERATOR
varying vec3 casePoint;
varying vec3 caseEye;
#endif
varying vec3 ws;
varying vec3 norm;
varying vec3 rest;
varying vec3 painted;
varying vec4 tissue;
varying mat3 warp;
#ifdef MOTION
uniform highp sampler2D previousSkin;
uniform mat4 previousVP;
uniform bool tracked;
varying vec3 priorClip;
mat4 oldJoint(float index){
    int y=int(index);
    return mat4(texelFetch(previousSkin,ivec2(0,y),0),texelFetch(previousSkin,ivec2(1,y),0),
                texelFetch(previousSkin,ivec2(2,y),0),texelFetch(previousSkin,ivec2(3,y),0));
}
#endif
void main(){
    #include <skinbase_vertex>
    vec3 objectNormal=normal;
    #include <skinnormal_vertex>
    vec3 transformed=position;
    #include <skinning_vertex>
    rest=position;
    norm=normal;
    warp=mat3(modelMatrix)*mat3(skinMatrix);
    tissue=_surface;
    painted=color.rgb;
    vec4 w=modelMatrix*vec4(transformed,1.);
#ifdef OPERATOR
    // The three hands rotate independently, but the cover glass, paint and
    // water stay on the cuff. Use its rigid local axes in millimetres.
    mat4 cuff=modelMatrix*bindMatrixInverse*getBoneMatrix(float(CUFF))*bindMatrix;
    vec3 pivot=(cuff*vec4(.301,.9005,.02,1.)).xyz;
    mat3 dial=mat3(-cuff[1].xyz,-cuff[2].xyz,cuff[0].xyz);
    casePoint=(w.xyz-pivot)*dial*1000.;
    caseEye=(cameraPosition-pivot)*dial*1000.;
    #endif
    ws=w.xyz;
    gl_Position=projectionMatrix*viewMatrix*w;
    #ifdef MOTION
    priorClip=vec3(0.);
    if(tracked){
        // In attached bind mode skinned positions are in world space.
        // Keep w until after interpolation, even for foreshortened arms.
        vec4 prior=oldJoint(skinIndex.x)*skinVertex*skinWeight.x;
        if(skinWeight.y>0.)prior+=oldJoint(skinIndex.y)*skinVertex*skinWeight.y;
        if(skinWeight.z>0.)prior+=oldJoint(skinIndex.z)*skinVertex*skinWeight.z;
        if(skinWeight.w>0.)prior+=oldJoint(skinIndex.w)*skinVertex*skinWeight.w;
        priorClip=(previousVP*prior).xyw;
    }
    #endif
}
