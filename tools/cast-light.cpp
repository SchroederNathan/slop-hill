// Short-range visibility and translucency in bind space. The live body
// shadows handle large-scale motion. Creases and nail beds travel with skin.
#include <atomic>
#include <cstdio>
#include <thread>
#include "trace-tree.hpp"

template<class T> static void input(T *dst,size_t n){
    if(fread(dst,sizeof(T),n,stdin)!=n)exit(2);
}

struct Pigment {float visibility,thin;};

int main(){
    uint32_t count,faces,samples;
    input(&count,1);
    input(&faces,1);
    input(&samples,1);
    if(!count||!faces||!samples||samples>1024||count>4000000||faces>5000000)return 1;
    vector<V> position(count),normal(count);
    input(position.data(),count);
    input(normal.data(),count);
    vector<array<uint32_t,3>> index(faces);
    input(index.data(),faces);
    Tree body;
    body.tri.reserve(faces);
    for(auto [i,j,k]:index){
        V p=position.at(i);
        body.tri.push_back({p,position.at(j)-p,position.at(k)-p,{}});
    }
    body.build(0,int(faces));
    vector<Pigment> fields(count);
    atomic<unsigned> next=0;
    auto job=[&](){
        for(;;){
            unsigned start=next.fetch_add(128);
            if(start>=count)return;
            for(unsigned i=start;i<min(start+128,count);i++){
                V p=position[i],n=norm(normal[i]);
                Frame frame(n);
                RNG rnd{i*71u+1417u};
                float angle=rnd.next(),occ=0,thin=0;
                for(unsigned k=0;k<samples;k++){
                    float u=(k+rnd.next())/samples,t=k*.61803398875f+angle;
                    V d=frame.hemisphere(u,t-floorf(t));
                    float length=.157f;
                    if(body.ray(p+n*.00049f,d,length))occ+=expf(-length*28.4f);
                    if(k%4==0){
                        // Reverse the direction through the object. Limit
                        // diffusion in thick places and behind other layers.
                        float thickness=.065f;
                        V inward=norm(n*(-1.f)+d*(-.831f));
                        if(body.ray(p-n*.00048f,inward,thickness))thin+=expf(-thickness*82.f);
                        else thin+=.57f;
                    }
                }
                fields[i]={1.f-occ/samples,thin/((samples+3)/4)};
            }
        }
    };
    vector<thread> threads;
    for(unsigned i=0;i<min(6u,max(1u,thread::hardware_concurrency()));i++)threads.emplace_back(job);
    for(auto &th:threads)th.join();
    return fwrite(fields.data(),sizeof(Pigment),count,stdout)==count?0:3;
}
