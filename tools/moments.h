// Four independent distributions at each free-space sample. Averaging
// across emitters here would make a night lamp follow the direction of
// daylight through a window.
float luma(V v){return dot(v,{.213f,.715f,.072f});}
struct Moments {
    V sky,dome,solar,bulbs;
    V square; // Diagonal of the second sky moment
    void add(V wi,const Irradiance& ray){
        sky=sky+wi*ray.sky;
        square=square+wi*wi*ray.sky;
        dome=dome+wi*luma(ray.dome);
        solar=solar+wi*luma(ray.solar);
        bulbs=bulbs+wi*luma(ray.bulbs);
    }
};
using Probe=array<Pixel,6>;
Probe packProbe(const Irradiance& value,const Moments& field,int count){
    auto base=pack(value);
    auto direction=[&](V v,float energy){
        // Weight the directional coefficients by sqrt(radiance), to
        // match the RGB interpolation at the edge of a light pool.
        float gain=1.f/(count*sqrtf(max(energy,1.e-12f)));
        return v*gain;
    };
    auto byte=[](float v){return uint8_t(128+roundf(clamp(v,-1.f,1.f)*120.f));};
    V sky=direction(field.sky,value.sky);
    V second=direction(field.square,value.sky);
    V dome=direction(field.dome,luma(value.dome));
    V solar=direction(field.solar,luma(value.solar));
    V bulbs=direction(field.bulbs,luma(value.bulbs));
    base[1].a=byte(1.73205f*second.x-.57735f*sqrtf(value.sky));
    base[2].a=byte(1.73205f*second.y-.57735f*sqrtf(value.sky));
    auto pixel=[&](V axis,float extra){
        return Pixel{byte(axis.x),byte(axis.y),byte(axis.z),byte(extra)};
    };
    return {base[0],base[1],base[2],
        pixel(sky,bulbs.x*3.f),pixel(dome*3.f,bulbs.y*3.f),pixel(solar*3.f,bulbs.z*3.f)};
}

// Derivative of the cosine integral with respect to a small tilt of
// the surface normal, expressed along the two axes of the chart frame.
// The reciprocal PDF near the horizon is capped to limit noise.
struct Tilt {
    float x=0,y=0;
    static float energy(const Irradiance& q){return .219f*q.sky+1.58f*luma(q.indirect());}
    void add(V wi,const Frame& basis,const Irradiance& q){
        float k=energy(q)/max(.092f,dot(wi,basis.z));
        x+=dot(wi,basis.x)*k;
        y+=dot(wi,basis.y)*k;
    }
    Tilt operator+(Tilt b)const{return {x+b.x,y+b.y};}
    Tilt operator*(float k)const{return {x*k,y*k};}
    void store(Layers& texel,const Irradiance& q,int samples)const{
        float gain=1.f/(samples*(.0019f+energy(q)));
        auto encode=[&](float v){return uint8_t(128+8*roundf(8.f*clamp(v*gain,-1.875f,1.875f)));};
        texel[1].a=encode(x);
        texel[2].a=encode(y);
    }
};
