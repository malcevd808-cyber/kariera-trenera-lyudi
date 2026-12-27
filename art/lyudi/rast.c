// Маленький растеризатор для снимков без видеокарты: глубина, номер треугольника и барицентрики
#include <math.h>
#include <stdlib.h>
void rast(const float*P,const int*I,int n,int W,int H,float*Z,int*T,float*B,const unsigned char*mask){
 for(int t=0;t<n;t++){const float*a=P+3*I[3*t],*b=P+3*I[3*t+1],*c=P+3*I[3*t+2];
  float d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(fabsf(d)<1e-9f)continue;
  int x0=(int)floorf(fminf(a[0],fminf(b[0],c[0]))),x1=(int)ceilf(fmaxf(a[0],fmaxf(b[0],c[0])));
  int y0=(int)floorf(fminf(a[1],fminf(b[1],c[1]))),y1=(int)ceilf(fmaxf(a[1],fmaxf(b[1],c[1])));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>W-1)x1=W-1;if(y1>H-1)y1=H-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float X=x+.5f,Y=y+.5f;
   float u=((c[0]-b[0])*(Y-b[1])-(c[1]-b[1])*(X-b[0]))/d,v=((a[0]-c[0])*(Y-c[1])-(a[1]-c[1])*(X-c[0]))/d,w=1-u-v;
   if(u<-1e-5f||v<-1e-5f||w<-1e-5f)continue;float z=u*a[2]+v*b[2]+w*c[2];int i=y*W+x;
   if(z>Z[i]){Z[i]=z;T[i]=t;B[3*i]=u;B[3*i+1]=v;B[3*i+2]=w;}}}}
