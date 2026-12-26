// CPU light transport for static geometry. Build with Embree 4.
// Generic scene bounds and no site-specific ground shading; used by the
// 2026 WUUS house collection. The original bake.cpp remains untouched.
#include <cmath>
#include <algorithm>
#include <cstdio>
#include <vector>
#include <cstdlib>
#include <omp.h>
using namespace std;
struct V{
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float s)const{return{x*s,y*s,z*s};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V unit()const{return *this*(1/sqrtf(max(1e-10f,dot(*this))));}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
};
struct alignas(16) Ray{V p;float near;V d;float time,far;unsigned mask,id,flags;};
extern "C" {
 void* rtcNewDevice(const char*);
 void* rtcNewScene(void*);
 void* rtcNewGeometry(void*,unsigned);
 void* rtcSetNewGeometryBuffer(void*,unsigned,unsigned,unsigned,size_t,size_t);
 void rtcCommitGeometry(void*);
 unsigned rtcAttachGeometry(void*,void*);
 void rtcCommitScene(void*);
 void rtcOccluded1(void*,Ray*,void*);
}
void *scene;
bool open(V p,V d,float len){
 Ray r={p,.0015f,d,0,len,~0u,0,0};
 rtcOccluded1(scene,&r,nullptr);return r.far>0;
}
struct Point{V p,n;float kind;};
struct Lamp{V p,col;float power,size,down;};
vector<Lamp> lamps;
float frac(float a){return a-floorf(a);}
float sq(float a){return a*a;}
thread_local unsigned rs=13;
float rnd(){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return (rs>>8)*5.96046448e-8f;}
float mask(float x,float y){
 return sinf(x*1.2f+y*.6f)+sinf(4*x-3*y)*.55f+sinf(8*y+7*x)*.39f+sinf(23*x-21*y)*.25f+sinf(58*y+19*x)*.17f+sinf(45*x-69*y)*.14f;
}
V sample(Point pt,int N){
 V n=pt.n,p=pt.p+n*.005f;
 if(pt.kind==3)return {1,0,0};
 if(pt.kind==4)return {.4f,0,1.46f};
 V u=n.cross(fabs(n.y)>.8?V{1,0,0}:V{0,1,0}).unit(),v=n.cross(u);
 float ambient=0,sky=0;
 float theta=rnd()*6.283f,dx=cosf(theta),dy=sinf(theta);
 for(int i=0;i<N;i++){
  float t=(i+.45f)/N,r=sqrtf(t);
  V d=n*sqrtf(1-t)+u*(dx*r)+v*(dy*r);
  float ox=dx; dx=-.737369f*dx-.67549f*dy;dy=.67549f*ox-.737369f*dy;
  if(open(p,d,.025f+2.3f*sq(rnd()))){ambient+=1;if(d.y>-.48f&&open(p,d,15))sky+=d.y*.56f+.78f;}
 }
 ambient/=N;sky/=N;
 bool out=p.z<0||p.z>5.99||abs(p.x)>3.02;
 float a=.027f+(.172f+.07f*max(0.f,-n.y))*ambient*ambient+.058f*ambient;
 V col={a+.54f*sky,0,0};
 V sun=V{-.58f,.49f,-.83f}.unit();
 float ns=n.dot(sun);
 if(ns>0){
  float vis=0;
  int m=max(4,N/4);
  for(int i=0;i<m;i++){
   V d=sun+V{rnd()-.5f,rnd()-.5f,rnd()-.5f}*.042f;
   if(open(p,d,25))vis+=1.f/m;
  }
  float x=p.x-.699f*p.z,y=p.y+.59f*p.z;
  float shade=clamp(.76f+1.54f*mask(x+1.2f,y-.35f),.12f,1.f);
  col.y=ns*vis*shade*1.09f;
 }
 for(auto &lamp:lamps){
   V reverse=lamp.p-p;
   float l2=reverse.dot(reverse);
   if(l2>22)continue;
   V dir=reverse.unit();
   float cosi=max(.0f,n.dot(dir)); if(cosi<=0)continue;
   float coeff=lamp.power*cosi/(l2+.25f);
   if(lamp.down==1)coeff*=.12f+.88f*max(0.f,dir.y);
   if(lamp.down==2)coeff*=powf(fabs(dir.y),6)*1.8f;
   if(coeff<.006f)continue;
   int count=coeff<.08?2:max(4,N/5);
   float visible=0;
   for(int i=0;i<count;i++){
    V d=reverse+V{rnd()-.5f,(rnd()-.5f)*.28f,rnd()-.5f}*lamp.size;
    if(open(p,d.unit(),sqrtf(d.dot(d))-.015f))visible+=1.f/count;
   }
   if(lamp.col.z>1)col.x+=coeff*visible*.91f;else col.z+=coeff*visible;
 }
 auto tone=[](float t){return sqrtf(max(.0f,t));};
 return {tone(col.x),tone(col.y),tone(col.z)};
}
int main(int argc,char**argv){
 auto device=rtcNewDevice(nullptr); scene=rtcNewScene(device);auto g=rtcNewGeometry(device,0);
 int nverts,nidx,npoints,nlights;
 int h[4];fread(h,4,4,stdin);nverts=h[0];nidx=h[1];npoints=h[2];nlights=h[3];
 auto verts=(V*)rtcSetNewGeometryBuffer(g,1,0,0x9003,12,nverts);
 auto idx=rtcSetNewGeometryBuffer(g,0,0,0x5003,12,nidx/3);
 fread(verts,12,nverts,stdin);fread(idx,4,nidx,stdin);
 rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcCommitScene(scene);
 vector<Point> pts(npoints);fread(pts.data(),sizeof(Point),npoints,stdin);
 lamps.resize(nlights);fread(lamps.data(),sizeof(Lamp),nlights,stdin);
 vector<V> res(npoints);
 int samples=atoi(argv[1]);
 fprintf(stderr,"Baking %d points on %d triangles with %d lamps @ %d samples\n",npoints,nidx/3,nlights,samples);
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<npoints;i++){
  rs=3624324u+i*72367u;
  res[i]=sample(pts[i],samples);
 }
 fwrite(res.data(),12,npoints,stdout);
}
