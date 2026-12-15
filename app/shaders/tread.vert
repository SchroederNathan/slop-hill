// A stamp retains the origin and orientation of the planted joint, even
// after the foot has rolled forward or the character has changed heading.
attribute vec4 plant;
attribute vec4 sole;
attribute vec4 load;
uniform vec4 treadArea;
uniform float time;
uniform float wash;
varying vec2 sheet;
varying vec4 pressure;
varying vec2 street;
void main(){
    gl_Position=vec4(0.,0.,2.,1.);
    float age=time-plant.w;
    float height=plant.y-treadArea.w;
    if(age<0.||age>43.||abs(height)>1.94)return;
    float dryness=(age+max(0.,wash-load.x)*load.y)/load.z;
    if(dryness>=1.)return;
    vec2 v=position.xy;
    sheet=vec2((v.x*sign(sole.z)+.5+sole.w)*.25,v.y+.5);
    vec2 offset=(v*vec2(.256,.512)+vec2(0.,.08))*abs(sole.z);
    street=plant.xz+mat2(sole.x,-sole.y,sole.y,sole.x)*offset;
    vec2 xy=(street-treadArea.xy)*treadArea.z;
    gl_Position=vec4(2.*xy,0.,1.);
    float fresh=smoothstep(0.,.075,age);
    float density=(1.-smoothstep(.053,1.,dryness))*load.w*fresh;
    pressure=vec4(density,.5+height*.25,step(.5,sole.w),1.-dryness);
}
