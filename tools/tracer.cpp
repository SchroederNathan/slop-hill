// Static diffuse path tracing in common units with the forward shader.
// A white Lambertian facing the unobstructed sun contributes one before grading.
#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <limits>
#include <thread>
#include <vector>
using namespace std;
struct V {
    float x=0,y=0,z=0;
    float operator[](int i) const {return i==0?x:(i==1?y:z);}
    V operator+(V v) const{return {x+v.x,y+v.y,z+v.z};}
    V operator-(V v) const{return {x-v.x,y-v.y,z-v.z};}
    V operator*(V v) const{return {x*v.x,y*v.y,z*v.z};}
    V operator*(float a) const{return {x*a,y*a,z*a};}
    V minv(V v) const{return {min(x,v.x),min(y,v.y),min(z,v.z)};}
    V maxv(V v) const{return {max(x,v.x),max(y,v.y),max(z,v.z)};}
    float high() const{return max(x,max(y,z));}
    float low() const{return min(x,min(y,z));}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V norm(V a){return a*(1.f/sqrtf(max(1.e-20f,dot(a,a))));}

struct RNG{
    uint32_t state;
    float next(){
        uint32_t x=(state=state*747796405u+2891336453u);
        x=((x>>((x>>28u)+4u))^x)*277803737u;
        return (((x>>22u)^x)>>8u)*0x1p-24f;
    }
};
struct Box{
    V lo{1e15f,1e15f,1e15f},hi{-1e15f,-1e15f,-1e15f};
    void insert(V a){lo=lo.minv(a);hi=hi.maxv(a);}
    void merge(Box b){lo=lo.minv(b.lo);hi=hi.maxv(b.hi);}
    float area() const{ V r=hi-lo;return r.x*r.y+r.y*r.z+r.z*r.x;}
    bool intersects(V p,V inv,float end) const {
        V a=(lo-p)*inv,b=(hi-p)*inv;
        return max(.0002f,a.minv(b).high())<=min(end,a.maxv(b).low());
    }
};
struct Tri {
    V p,a,b,colour;
    V centroid()const{return p+(a+b)*(1.f/3.f);}
    Box bounds()const{Box q;q.insert(p);q.insert(p+a);q.insert(p+b);return q;}
};
struct Node {Box box; int left=0,right=0,offset=0,n=0,axis=0;};
struct Bin {Box b;int n=0;};
struct Tree{
    vector<Node> nodes;
    vector<Tri> tri;
    int build(int first,int n,int depth=0){
        int me=int(nodes.size());
        nodes.emplace_back();
        Box bounds,centre;
        auto start=tri.begin()+first;
        for(int j=0;j<n;j++){
            bounds.merge(start[j].bounds());
            centre.insert(start[j].centroid());
        }
        nodes[me].box=bounds;
        if (n>5 && depth<55) {
            // Binned surface area heuristic, favouring compact leaves over count.
            constexpr int K=12;
            int axis=-1;
            float position=0,score=bounds.area()*n;
            for(int k=0;k<3;k++){
                float extent=centre.hi[k]-centre.lo[k];
                if(extent<.00001f)continue;
                array<Bin,K> bins;
                for(int j=0;j<n;j++){
                    Tri& t=start[j];
                    int i=clamp(int((t.centroid()[k]-centre.lo[k])*K/extent),0,K-1);
                    bins[i].n++;bins[i].b.merge(t.bounds());
                }
                Bin left,right;
                float costs[K-1]={};
                for(int j=0;j<K-1;j++){
                    left.b.merge(bins[j].b);left.n+=bins[j].n;
                    costs[j]=left.n?left.n*left.b.area():0;
                }
                for(int j=K-1;j>0;j--){
                    right.b.merge(bins[j].b);right.n+=bins[j].n;
                    float cost=costs[j-1]+(right.n?right.n*right.b.area():0);
                    if(cost<score&&costs[j-1]>0&&right.n){
                        axis=k;position=centre.lo[k]+extent*j/K;score=cost;
                    }
                }
            }
            if(axis!=-1){
                int split=int(partition(start,start+n,[=](const Tri& t){return t.centroid()[axis]<position;})-start);
                if(split>0&&split<n){
                    int l=build(first,split,depth+1),r=build(first+split,n-split,depth+1);
                    nodes[me].left=l;nodes[me].right=r;nodes[me].axis=axis;
                    return me;
                }
            }
        }
        nodes[me].offset=first;
        nodes[me].n=n;
        return me;
    }
    template<bool any=false>
    const Tri* ray(V p,V d,float& closest)const{
        V inv{1.f/(d.x==0?1.e-16f:d.x),1.f/(d.y==0?1.e-16f:d.y),1.f/(d.z==0?1.e-16f:d.z)};
        const Tri* result=nullptr;
        int stack[64],top=1;
        stack[0]=0;
        while(top){
            const Node& n=nodes[stack[--top]];
            if(!n.box.intersects(p,inv,closest))continue;
            if(!n.n){
                bool reverse=d[n.axis]<0;
                stack[top++]=reverse?n.left:n.right;
                stack[top++]=reverse?n.right:n.left;
                continue;
            }
            for(int i=n.offset;i<n.offset+n.n;i++){
                const Tri& t=tri[i];
                V h=cross(d,t.b);
                float det=dot(t.a,h);
                if(abs(det)<1.e-9f)continue;
                float f=1.f/det;
                V s=p-t.p;
                float u=f*dot(s,h);
                if(u<0||u>1)continue;
                V q=cross(s,t.a);
                float v=f*dot(d,q);
                if(v<0||u+v>1)continue;
                float dist=f*dot(t.b,q);
                if(dist<.00022f||dist>=closest)continue;
                if constexpr(any)return &t;
                closest=dist;
                result=&t;
            }
        }
        return result;
    }
} scene;

// Local lights are binned before tracing. A bounce inside a room only
// considers nearby emitters. Trace a finite shadow ray to each bulb.
struct Light { V pos,colour; float range2; };
constexpr int CELLS=38;
constexpr float CELL=8.f;
array<vector<Light>,CELLS*CELLS> bulbs;
int cell(float x){return clamp(int(x/CELL+19),0,CELLS-1);}
void place(Light l){
    float r=sqrtf(l.range2);
    for(int z=cell(l.pos.z-r);z<=cell(l.pos.z+r);z++)
        for(int x=cell(l.pos.x-r);x<=cell(l.pos.x+r);x++)
            bulbs[x+CELLS*z].push_back(l);
}
V localLight(V p,V n){
    V result;
    for(const auto& l:bulbs[cell(p.x)+CELLS*cell(p.z)]){
        V d=l.pos-p;
        float d2=dot(d,d);
        if(d2>=l.range2||d2<1.e-6f||dot(n,d)<=0) continue;
        float length=sqrtf(d2);
        V dir=d*(1.f/length);
        length-=.055f;
        if(scene.ray<true>(p,dir,length))continue;
        float q=d2/l.range2,k=1.f-q*q;
        result=result+l.colour*(dot(n,dir)*k*k/(.158f+d2));
    }
    return result;
}

struct Frame {
    V x,y,z;
    explicit Frame(V n):z(n){
        x=norm(cross(n,abs(n.y)<.95f?V{0,1,0}:V{0,0,1}));
        y=cross(n,x);
    }
    V hemisphere(float u,float v)const {
        float angle=6.28318530718f*v,r=sqrtf(u);
        return x*(r*cosf(angle))+y*(r*sinf(angle))+z*sqrtf(1-u);
    }
};
struct Irradiance {
    // Keep linear path contributions independent all the way through
    // filtering. Clouds must never dim a filament or a candle.
    V dome,solar,bulbs;
    float sky=0;
    V indirect()const{return dome+solar+bulbs;}
    Irradiance operator+(Irradiance a)const{return {dome+a.dome,solar+a.solar,bulbs+a.bulbs,sky+a.sky};}
    Irradiance operator*(float k)const{return {dome*k,solar*k,bulbs*k,sky*k};}
};
struct Pixel{uint8_t r,g,b,a;};
using Layers=array<Pixel,3>;
Layers pack(Irradiance q){
    auto byte=[](float f){return uint8_t(255*sqrtf(clamp(f,0.f,1.f))+.5f);};
    auto rgb=[&](V a,unsigned char channel){
        V i=a*2.f;
        return Pixel{byte(i.x),byte(i.y),byte(i.z),channel};
    };
    return {rgb(q.dome,byte(q.sky)),rgb(q.solar,255),rgb(q.bulbs,255)};
}
#include "moments.h"
V sun,emission;
struct Rose {
    V p,n;
    float scale;
    unsigned char pane[256][256][3];
    V transmittance[256][256];
    void prepare(){
        for(int y=0;y<256;y++)for(int x=0;x<256;x++){
            auto t=pane[y][x];
            transmittance[y][x]={.822f*powf(t[0]/255.f,2.32f),
                                .86f*powf(t[1]/255.f,2.32f),.916f*powf(t[2]/255.f,2.32f)};
        }
    }
    V sample(V pos,V d,float end)const{
        const V clear{1,1,1};
        if(pos.x<87.f||pos.z<78.f||pos.y>24.f)return clear;
        V delta=p-pos;
        float denom=dot(d,n);
        if(abs(denom)<.0001f)return clear;
        float t=dot(delta,n)/denom;
        if(t<=.002f||t>=end)return clear;
        V q=delta-d*t;
        float x=(q.x*n.z-q.z*n.x)*scale,y=q.y*scale;
        if(x*x+y*y>.25f)return clear;
        return transmittance[min(255,int((.5f+y)*256.f))][min(255,int((.5f+x)*256.f))];
    }
} rose;

constexpr V sky{.178f,.227f,.264f};
int bounces;
Irradiance trace(V origin,V normal,int samples,uint32_t seed,Moments *field=nullptr,Tilt *tilt=nullptr){
    RNG rng{seed};
    Irradiance sum;
    Frame tangent(normal);
    float offset=rng.next();
    for(int j=0;j<samples;j++){
        float u=(j+rng.next())/samples;
        float phi=j*.61803398875f+offset;
        V d,p=origin;
        if(field){
            // Equal solid angles. A cosine-weighted hemisphere would
            // oversample vertical rays and miss many horizontal windows.
            float y=1.f-2.f*u;
            float radius=sqrtf(max(0.f,1.f-y*y));
            float angle=6.28318530718f*(phi-floorf(phi));
            d=V{radius*cosf(angle),y,radius*sinf(angle)};
        }else d=tangent.hemisphere(u,phi-floorf(phi));
        const V incoming=d;
        Irradiance path;
        V throughput{1,1,1};
        for(int k=0;k<=bounces;k++){
            float dist=1000.f;
            const Tri *s=scene.ray(p,d,dist);
            V tint=rose.sample(p,d,dist);
            throughput=throughput*tint;
            if(!s){
                float dome=.38f+.62f*max(0.f,d.y);
                if(k==0&&tint.x==1.f)path.sky+=dome;
                else path.dome=path.dome+throughput*sky*dome;
                break;
            }
            if(k==bounces)break;
            V n=norm(cross(s->a,s->b));
            if(dot(n,d)>0)n=n*(-1.f);
            p=p+d*dist+n*.002f;
            throughput=throughput*s->colour;
            path.bulbs=path.bulbs+throughput*localLight(p,n);
            float weight=dot(n,sun);
            if(weight>0){
                float end=1000.f;
                if(!scene.ray<true>(p,sun,end))path.solar=path.solar+throughput*emission*rose.sample(p,sun,end)*weight;
            }
            if(k>0){
                float survival=clamp(throughput.high()*3.f,.1f,.8f);
                if(rng.next()>=survival)break;
                throughput=throughput*(1.f/survival);
            }
            d=Frame(n).hemisphere(rng.next(),rng.next());
        }
        sum=sum+path;
        if(field)field->add(incoming,path);
        if(tilt)tilt->add(incoming,tangent,path);
    }
    return sum*(1.f/samples);
}
struct Chart{int x,y,w,h;V corner,u,v,n;};
template<class F>void parallel(int jobs,int threads,F work){
    atomic<int> next{0};
    vector<thread> pool;
    for(int i=0;i<threads;i++)pool.emplace_back([&]{
        for(;;){int j=next.fetch_add(1);if(j>=jobs)break;work(j);}
    });
    for(auto& t:pool)t.join();
}

// Project an entire sphere onto a square. Put the negative Y pole in the
// middle to maximise resolution on the surfaces below overhead fixtures.
// Store a square-root distance so nearby objects get extra precision.
void fixtureShadows(const vector<Light>& lamps,int threads){
    constexpr int side=256;
    vector<uint8_t> depth(side*side*lamps.size());
    parallel(int(lamps.size())*side,threads,[&](int row){
        const auto& light=lamps[row/side];
        float radius=sqrtf(light.range2);
        for(int col=0;col<side;col++){
            float x=2.f*(col+.5f)/side-1.f,z=2.f*(row%side+.5f)/side-1.f;
            float y=abs(x)+abs(z)-1.f;
            V dir{x-copysignf(max(0.f,y),x),y,z-copysignf(max(0.f,y),z)};
            dir=norm(dir);
            // Avoid including the filament and its glass in the blocker.
            float near=.111f,end=radius-near;
            scene.ray(light.pos+dir*near,dir,end);
            float value=clamp((end+near)/radius,0.f,1.f);
            depth[row*side+col]=uint8_t(255.f*sqrtf(value)+.5f);
        }
    });
    ofstream(".work/bulbs.raw",ios::binary).write((char*)depth.data(),depth.size());
    cout<<"Projected "<<lamps.size()<<" lamps with "<<depth.size()<<" shadow rays"<<endl;
}
int main(int argc,char**argv){
    if(argc!=5&&argc!=6)return 2;
    auto zero=chrono::steady_clock::now();
    int samples=stoi(argv[1]),nprobe=stoi(argv[2]),threads=stoi(argv[3]);
    bounces=stoi(argv[4]);
    ifstream file(".work/bake.bin",ios::binary);
    file.exceptions(ios::failbit|ios::badbit);
    static_assert(sizeof(Chart)==64 && sizeof(Tri)==48);
    auto get=[&](auto& v){file.read((char*)&v,sizeof(v));};
    int size,count,nfaces,px,py,pz;
    V start,spacing;
    get(size);get(count);get(nfaces);get(sun);get(emission);
    get(rose.p);get(rose.n);get(rose.scale);get(rose.pane);rose.prepare();
    get(px);get(py);get(pz);get(start);get(spacing);
    int lights;
    get(lights);
    vector<Light> sources(lights);
    for(auto& l:sources){
        int station;
        get(l);get(station);
        if(station<0)place(l);
    }
    vector<Chart> faces(nfaces);
    for(auto& q:faces)get(q);
    scene.tri.resize(count);
    file.read((char*)scene.tri.data(),count*sizeof(Tri));
    for(auto& t:scene.tri){t.a=t.a-t.p;t.b=t.b-t.p;}
    scene.nodes.reserve(count);
    scene.build(0,count);
    cout<<"Tracing "<<count<<" triangles, "<<lights<<" lamps, "<<nfaces<<" charts, "<<samples<<" samples, "<<bounces<<" bounces"<<endl;
    if(argc==6){
        if(string(argv[5])!="--verify")return 2;
        // Independent cosine-weighted estimates for normals read from
        // stdin, at exactly the same points as the compressed fields.
        int m,n;
        cin>>m>>n;
        vector<V> positions(m),normals(n);
        for(V& p:positions)cin>>p.x>>p.y>>p.z;
        for(V& d:normals){cin>>d.x>>d.y>>d.z;d=norm(d);}
        vector<Probe> test(m);
        vector<Irradiance> reference(m*n);
        vector<Layers> tilted(m*n);
        parallel(m,threads,[&](int i){
            Moments field;
            V p=positions[i];
            auto value=trace(p,{0,1,0},nprobe,i+77,&field);
            test[i]=packProbe(value,field,nprobe);
            for(int j=0;j<n;j++){
                int k=i*n+j;
                Tilt slope;
                reference[k]=trace(p,normals[j],samples,93751+k,nullptr,&slope);
                tilted[k]=pack(reference[k]);
                slope.store(tilted[k],reference[k],samples);
            }
        });
        ofstream(".work/probe-audit.rgba",ios::binary).write((char*)test.data(),test.size()*sizeof(Probe));
        ofstream(".work/probe-audit.tilt",ios::binary).write((char*)tilted.data(),tilted.size()*sizeof(Layers));
        ofstream(".work/probe-audit.rgb",ios::binary).write((char*)reference.data(),reference.size()*sizeof(Irradiance));
        return 0;
    }
    fixtureShadows(sources,threads);
    if(!samples)return 0;
    vector<Layers> atlas(size*size);
    vector<Irradiance> field(size*size);
    vector<Tilt> slopes(size*size);
    vector<pair<int,int>> rows;
    for(int j=0;j<nfaces;j++)for(int y=0;y<faces[j].h;y++)rows.emplace_back(j,y);
    atomic<int> done{0};
    parallel(int(rows.size()),threads,[&](int i){
        auto [j,y]=rows[i];
        auto q=faces[j];
        for(int x=0;x<q.w;x++){
            V p=q.corner+q.u*((x+.5f)/q.w)+q.v*((y+.5f)/q.h)+q.n*.004f;
            int index=q.x+x+size*(q.y+y);
            field[index]=trace(p,q.n,samples,index,nullptr,&slopes[index]);
        }
        if(++done%3500==0)cout<<done<<" / "<<rows.size()<<" chart rows"<<endl;
    });
    // Filter within each surface only. Retain contact edges even on the draft bake.
    parallel(nfaces,threads,[&](int j){
        Chart q=faces[j];
        auto at=[&](int x,int y){return q.x+clamp(x,0,q.w-1)+size*(q.y+clamp(y,0,q.h-1));};
        for(int y=-2;y<q.h+2;y++)for(int x=-2;x<q.w+2;x++){
            auto a=field[at(x,y)];
            Irradiance colour;
            Tilt tilt;
            float total=0;
            for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
                int index=at(x+i,y+j);
                auto b=field[index];
                V d=b.indirect()-a.indirect();
                float err=(b.sky-a.sky)*(b.sky-a.sky)+9*dot(d,d);
                float k=expf(-.57f*(i*i+j*j)-min(100.f,err*(samples<128?22.f:62.f)));
                colour=colour+b*k;total+=k;
                tilt=tilt+slopes[index]*k;
            }
            auto& pixel=atlas[q.x+x+size*(q.y+y)];
            auto result=colour*(1.f/total);
            pixel=pack(result);
            (tilt*(1.f/total)).store(pixel,result,samples);
        }
    });
    ofstream(".work/atlas.rgba",ios::binary).write((char*)atlas.data(),atlas.size()*sizeof(Layers));
    cout<<"Tracing "<<px*py*pz<<" free-space probes at "<<nprobe<<" samples"<<endl;
    vector<Probe> probes(px*py*pz);
    parallel(py*pz,threads,[&](int row){
        for(int x=0;x<px;x++){
            V p=start+V{float(x),float(row/pz),float(row%pz)}*spacing;
            int id=x+px*row;
            Moments field;
            auto value=trace(p,{0,1,0},nprobe,id+79,&field);
            probes[id]=packProbe(value,field,nprobe);
        }
    });
    ofstream(".work/probes.rgba",ios::binary).write((char*)probes.data(),probes.size()*sizeof(Probe));
    cout<<"Completed in "<<chrono::duration<float>(chrono::steady_clock::now()-zero).count()<<" s"<<endl;
}
