#include <X11/Xlib.h>
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
typedef struct __GLXFBConfigRec *FB; typedef struct __GLXcontextRec *CX; typedef XID PB;
FB *glXChooseFBConfig(Display*,int,const int*,int*); PB glXCreatePbuffer(Display*,FB,const int*); int glXMakeContextCurrent(Display*,XID,XID,CX);
void (*glXGetProcAddressARB(const unsigned char*))(void); const unsigned char *glGetString(unsigned);
static Display *d; static FB fb; static CX (*mk)(Display*,FB,CX,int,const int*);
typedef struct { CX x; PB b; } Ctx;
void *newctx(void){
  if(!d){ d=XOpenDisplay(0); if(!d) return 0; int a[]={0x8010,4,0x8011,1,8,8,9,8,10,8,11,8,12,24,13,8,0}; int n; FB *f=glXChooseFBConfig(d,DefaultScreen(d),a,&n); if(!f||!n) return 0; fb=f[0]; mk=(void*)glXGetProcAddressARB((const unsigned char*)"glXCreateContextAttribsARB"); }
  int c[]={0x2091,3,0x2092,2,0x9126,4,0}; Ctx *r=malloc(sizeof *r); r->x=mk(d,fb,0,1,c); if(!r->x) return 0; int p[]={0x8041,16,0x8040,16,0}; r->b=glXCreatePbuffer(d,fb,p); return r;
}
int cur(Ctx *r){return glXMakeContextCurrent(d,r->b,r->b,r->x);}
void info(void){printf("%s | %s | %s\n",glGetString(0x1F01),glGetString(0x1F02),glGetString(0x8B8C));fflush(stdout);}
void *proc(const char*n){return (void*)glXGetProcAddressARB((const unsigned char*)n);}
/* cairo ARGB32 premul (BGRA в памяти) <-> RGBA */
void bgra2rgba(const uint8_t*s,uint8_t*o,int w,int h,int stride,int flip,int pre){
  for(int y=0;y<h;y++){const uint8_t*p=s+(size_t)stride*(flip?h-1-y:y);uint8_t*q=o+(size_t)w*4*y;
    for(int x=0;x<w;x++,p+=4,q+=4){unsigned a=p[3];if(a==255||pre||!a){q[0]=p[2];q[1]=p[1];q[2]=p[0];}else{for(int k=0;k<3;k++){unsigned v=(p[2-k]*255+a/2)/a;q[k]=v>255?255:v;}}q[3]=a;}}
}
void rgba2bgra(const uint8_t*s,uint8_t*o,int w,int h,int stride){
  for(int y=0;y<h;y++){const uint8_t*p=s+(size_t)w*4*y;uint8_t*q=o+(size_t)stride*y;
    for(int x=0;x<w;x++,p+=4,q+=4){unsigned a=p[3];q[0]=(p[2]*a+127)/255;q[1]=(p[1]*a+127)/255;q[2]=(p[0]*a+127)/255;q[3]=a;}}
}
void flipcopy(const uint8_t*s,uint8_t*o,int w,int h,int flip,int pre){
  for(int y=0;y<h;y++){const uint8_t*p=s+(size_t)w*4*(flip?h-1-y:y);uint8_t*q=o+(size_t)w*4*y;if(!pre){memcpy(q,p,w*4);continue;}
    for(int x=0;x<w;x++,p+=4,q+=4){unsigned a=p[3];q[0]=(p[0]*a+127)/255;q[1]=(p[1]*a+127)/255;q[2]=(p[2]*a+127)/255;q[3]=a;}}
}
void cp(const void*s,void*o,double n){memcpy(o,s,(size_t)n);}
