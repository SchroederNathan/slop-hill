#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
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
};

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
