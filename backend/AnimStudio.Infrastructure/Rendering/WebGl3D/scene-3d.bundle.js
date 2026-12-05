"use strict";(()=>{var eh=0,Rl=1,th=2;var Cl=1,Fo=2,Vn=3,ni=0,en=1,Tt=2,ri=0,ki=1,Wn=2,Al=3,Hl=4,nh=5,Ti=100,ih=101,sh=102,rh=103,oh=104,ah=200,lh=201,ch=202,hh=203,ao=204,lo=205,dh=206,uh=207,fh=208,ph=209,mh=210,Eh=211,gh=212,Mh=213,yh=214,No=0,ko=1,Oo=2,Oi=3,zo=4,Vo=5,Wo=6,Xo=7,Pl=0,xh=1,Th=2,oi=0,wh=1,_h=2,Sh=3,Yo=4,vh=5,bh=6,Rh=7;var Il=300,$i=301,Qi=302,qo=303,Zo=304,xr=306,ii=1e3,xi=1001,co=1002,mn=1003,Ch=1004;var Tr=1005;var Gn=1006,Jo=1007;var Ri=1008;var Xn=1009,Dl=1010,Ll=1011,Is=1012,Ko=1013,Ci=1014,Yn=1015,Ai=1016,$o=1017,Qo=1018,Ds=1020,Bl=35902,Gl=1021,Ul=1022,gn=1023,Fl=1024,Nl=1025,_s=1026,Ls=1027,kl=1028,jo=1029,Ol=1030,ea=1031;var ta=1033,wr=33776,_r=33777,Sr=33778,vr=33779,na=35840,ia=35841,sa=35842,ra=35843,oa=36196,aa=37492,la=37496,ca=37808,ha=37809,da=37810,ua=37811,fa=37812,pa=37813,ma=37814,Ea=37815,ga=37816,Ma=37817,ya=37818,xa=37819,Ta=37820,wa=37821,br=36492,_a=36494,Sa=36495,zl=36283,va=36284,ba=36285,Ra=36286;var Ks=2300,ho=2301,oo=2302,ml=2400,El=2401,gl=2402;var Ah=3200,Hh=3201;var Vl=0,Ph=1,ai="",Ct="srgb",zi="srgb-linear",$s="linear",Rt="srgb";var Ni=7680;var Ml=519,Ih=512,Dh=513,Lh=514,Wl=515,Bh=516,Gh=517,Uh=518,Fh=519,yl=35044;var Xl="300 es",Nn=2e3,Qs=2001;var si=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){let i=this._listeners;return i===void 0?!1:i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){let i=this._listeners;if(i===void 0)return;let s=i[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let i=t[e.type];if(i!==void 0){e.target=this;let s=i.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}},sn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Sc=1234567,Ys=Math.PI/180,Vi=180/Math.PI;function Bs(){let n=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(sn[n&255]+sn[n>>8&255]+sn[n>>16&255]+sn[n>>24&255]+"-"+sn[e&255]+sn[e>>8&255]+"-"+sn[e>>16&15|64]+sn[e>>24&255]+"-"+sn[t&63|128]+sn[t>>8&255]+"-"+sn[t>>16&255]+sn[t>>24&255]+sn[i&255]+sn[i>>8&255]+sn[i>>16&255]+sn[i>>24&255]).toLowerCase()}function ht(n,e,t){return Math.max(e,Math.min(t,n))}function Yl(n,e){return(n%e+e)%e}function Qd(n,e,t,i,s){return i+(n-e)*(s-i)/(t-e)}function jd(n,e,t){return n!==e?(t-n)/(e-n):0}function qs(n,e,t){return(1-t)*n+t*e}function eu(n,e,t,i){return qs(n,e,1-Math.exp(-t*i))}function tu(n,e=1){return e-Math.abs(Yl(n,e*2)-e)}function nu(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*(3-2*n))}function iu(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*n*(n*(n*6-15)+10))}function su(n,e){return n+Math.floor(Math.random()*(e-n+1))}function ru(n,e){return n+Math.random()*(e-n)}function ou(n){return n*(.5-Math.random())}function au(n){n!==void 0&&(Sc=n);let e=Sc+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function lu(n){return n*Ys}function cu(n){return n*Vi}function hu(n){return(n&n-1)===0&&n!==0}function du(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))}function uu(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))}function fu(n,e,t,i,s){let r=Math.cos,o=Math.sin,a=r(t/2),c=o(t/2),l=r((e+i)/2),h=o((e+i)/2),d=r((e-i)/2),f=o((e-i)/2),E=r((i-e)/2),p=o((i-e)/2);switch(s){case"XYX":n.set(a*h,c*d,c*f,a*l);break;case"YZY":n.set(c*f,a*h,c*d,a*l);break;case"ZXZ":n.set(c*d,c*f,a*h,a*l);break;case"XZX":n.set(a*h,c*p,c*E,a*l);break;case"YXY":n.set(c*E,a*h,c*p,a*l);break;case"ZYZ":n.set(c*p,c*E,a*h,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function Ts(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("Invalid component type.")}}function ln(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return Math.round(n*4294967295);case Uint16Array:return Math.round(n*65535);case Uint8Array:return Math.round(n*255);case Int32Array:return Math.round(n*2147483647);case Int16Array:return Math.round(n*32767);case Int8Array:return Math.round(n*127);default:throw new Error("Invalid component type.")}}var Rr={DEG2RAD:Ys,RAD2DEG:Vi,generateUUID:Bs,clamp:ht,euclideanModulo:Yl,mapLinear:Qd,inverseLerp:jd,lerp:qs,damp:eu,pingpong:tu,smoothstep:nu,smootherstep:iu,randInt:su,randFloat:ru,randFloatSpread:ou,seededRandom:au,degToRad:lu,radToDeg:cu,isPowerOfTwo:hu,ceilPowerOfTwo:du,floorPowerOfTwo:uu,setQuaternionFromProperEuler:fu,normalize:ln,denormalize:Ts},Ge=class n{constructor(e=0,t=0){n.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,i=this.y,s=e.elements;return this.x=s[0]*t+s[3]*i+s[6],this.y=s[1]*t+s[4]*i+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ht(this.x,e.x,t.x),this.y=ht(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ht(this.x,e,t),this.y=ht(this.y,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ht(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(ht(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let i=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*i-o*s+e.x,this.y=r*s+o*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},at=class n{constructor(e,t,i,s,r,o,a,c,l){n.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,s,r,o,a,c,l)}set(e,t,i,s,r,o,a,c,l){let h=this.elements;return h[0]=e,h[1]=s,h[2]=a,h[3]=t,h[4]=r,h[5]=c,h[6]=i,h[7]=o,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,s=t.elements,r=this.elements,o=i[0],a=i[3],c=i[6],l=i[1],h=i[4],d=i[7],f=i[2],E=i[5],p=i[8],m=s[0],M=s[3],u=s[6],T=s[1],w=s[4],y=s[7],b=s[2],v=s[5],R=s[8];return r[0]=o*m+a*T+c*b,r[3]=o*M+a*w+c*v,r[6]=o*u+a*y+c*R,r[1]=l*m+h*T+d*b,r[4]=l*M+h*w+d*v,r[7]=l*u+h*y+d*R,r[2]=f*m+E*T+p*b,r[5]=f*M+E*w+p*v,r[8]=f*u+E*y+p*R,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],o=e[4],a=e[5],c=e[6],l=e[7],h=e[8];return t*o*h-t*a*l-i*r*h+i*a*c+s*r*l-s*o*c}invert(){let e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],o=e[4],a=e[5],c=e[6],l=e[7],h=e[8],d=h*o-a*l,f=a*c-h*r,E=l*r-o*c,p=t*d+i*f+s*E;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=d*m,e[1]=(s*l-h*i)*m,e[2]=(a*i-s*o)*m,e[3]=f*m,e[4]=(h*t-s*c)*m,e[5]=(s*r-a*t)*m,e[6]=E*m,e[7]=(i*c-l*t)*m,e[8]=(o*t-i*r)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,s,r,o,a){let c=Math.cos(r),l=Math.sin(r);return this.set(i*c,i*l,-i*(c*o+l*a)+o+e,-s*l,s*c,-s*(-l*o+c*a)+a+t,0,0,1),this}scale(e,t){return this.premultiply(Va.makeScale(e,t)),this}rotate(e){return this.premultiply(Va.makeRotation(-e)),this}translate(e,t){return this.premultiply(Va.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,i=e.elements;for(let s=0;s<9;s++)if(t[s]!==i[s])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Va=new at;function ql(n){for(let e=n.length-1;e>=0;--e)if(n[e]>=65535)return!0;return!1}function js(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function Nh(){let n=js("canvas");return n.style.display="block",n}var vc={};function Cr(n){n in vc||(vc[n]=!0,console.warn(n))}function kh(n,e,t){return new Promise(function(i,s){function r(){switch(n.clientWaitSync(e,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:s();break;case n.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:i()}}setTimeout(r,t)})}function Oh(n){let e=n.elements;e[2]=.5*e[2]+.5*e[3],e[6]=.5*e[6]+.5*e[7],e[10]=.5*e[10]+.5*e[11],e[14]=.5*e[14]+.5*e[15]}function zh(n){let e=n.elements;e[11]===-1?(e[10]=-e[10]-1,e[14]=-e[14]):(e[10]=-e[10],e[14]=-e[14]+1)}var bc=new at().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Rc=new at().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function pu(){let n={enabled:!0,workingColorSpace:zi,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===Rt&&(s.r=ti(s.r),s.g=ti(s.g),s.b=ti(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===Rt&&(s.r=ws(s.r),s.g=ws(s.g),s.b=ws(s.b))),s},fromWorkingColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},toWorkingColorSpace:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===ai?$s:this.spaces[s].transfer},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[zi]:{primaries:e,whitePoint:i,transfer:$s,toXYZ:bc,fromXYZ:Rc,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:Ct},outputColorSpaceConfig:{drawingBufferColorSpace:Ct}},[Ct]:{primaries:e,whitePoint:i,transfer:Rt,toXYZ:bc,fromXYZ:Rc,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:Ct}}}),n}var _t=pu();function ti(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function ws(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var cs,uo=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let i;if(e instanceof HTMLCanvasElement)i=e;else{cs===void 0&&(cs=js("canvas")),cs.width=e.width,cs.height=e.height;let s=cs.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),i=cs}return i.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=js("canvas");t.width=e.width,t.height=e.height;let i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);let s=i.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=ti(r[o]/255)*255;return i.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(ti(t[i]/255)*255):t[i]=ti(t[i]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},mu=0,Ss=class{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:mu++}),this.uuid=Bs(),this.data=e,this.dataReady=!0,this.version=0}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(Wa(s[o].image)):r.push(Wa(s[o]))}else r=Wa(s);i.url=r}return t||(e.images[this.uuid]=i),i}};function Wa(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?uo.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var Eu=0,cn=class n extends si{constructor(e=n.DEFAULT_IMAGE,t=n.DEFAULT_MAPPING,i=xi,s=xi,r=Gn,o=Ri,a=gn,c=Xn,l=n.DEFAULT_ANISOTROPY,h=ai){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Eu++}),this.uuid=Bs(),this.name="",this.source=new Ss(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new Ge(0,0),this.repeat=new Ge(1,1),this.center=new Ge(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new at,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Il)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case ii:e.x=e.x-Math.floor(e.x);break;case xi:e.x=e.x<0?0:1;break;case co:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case ii:e.y=e.y-Math.floor(e.y);break;case xi:e.y=e.y<0?0:1;break;case co:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};cn.DEFAULT_IMAGE=null;cn.DEFAULT_MAPPING=Il;cn.DEFAULT_ANISOTROPY=1;var bt=class n{constructor(e=0,t=0,i=0,s=1){n.prototype.isVector4=!0,this.x=e,this.y=t,this.z=i,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,s){return this.x=e,this.y=t,this.z=i,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,i=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*i+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*i+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*i+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*i+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,i,s,r,c=e.elements,l=c[0],h=c[4],d=c[8],f=c[1],E=c[5],p=c[9],m=c[2],M=c[6],u=c[10];if(Math.abs(h-f)<.01&&Math.abs(d-m)<.01&&Math.abs(p-M)<.01){if(Math.abs(h+f)<.1&&Math.abs(d+m)<.1&&Math.abs(p+M)<.1&&Math.abs(l+E+u-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let w=(l+1)/2,y=(E+1)/2,b=(u+1)/2,v=(h+f)/4,R=(d+m)/4,C=(p+M)/4;return w>y&&w>b?w<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(w),s=v/i,r=R/i):y>b?y<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(y),i=v/s,r=C/s):b<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(b),i=R/r,s=C/r),this.set(i,s,r,t),this}let T=Math.sqrt((M-p)*(M-p)+(d-m)*(d-m)+(f-h)*(f-h));return Math.abs(T)<.001&&(T=1),this.x=(M-p)/T,this.y=(d-m)/T,this.z=(f-h)/T,this.w=Math.acos((l+E+u-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ht(this.x,e.x,t.x),this.y=ht(this.y,e.y,t.y),this.z=ht(this.z,e.z,t.z),this.w=ht(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ht(this.x,e,t),this.y=ht(this.y,e,t),this.z=ht(this.z,e,t),this.w=ht(this.w,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ht(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},fo=class extends si{constructor(e=1,t=1,i={}){super(),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=1,this.scissor=new bt(0,0,e,t),this.scissorTest=!1,this.viewport=new bt(0,0,e,t);let s={width:e,height:t,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Gn,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);let r=new cn(s,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);r.flipY=!1,r.generateMipmaps=i.generateMipmaps,r.internalFormat=i.internalFormat,this.textures=[];let o=i.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this._depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,i=1){if(this.width!==e||this.height!==t||this.depth!==i){this.width=e,this.height=t,this.depth=i;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=i;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,i=e.textures.length;t<i;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new Ss(s)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},Cn=class extends fo{constructor(e=1,t=1,i={}){super(e,t,i),this.isWebGLRenderTarget=!0}},er=class extends cn{constructor(e=null,t=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:i,depth:s},this.magFilter=mn,this.minFilter=mn,this.wrapR=xi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var po=class extends cn{constructor(e=null,t=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:i,depth:s},this.magFilter=mn,this.minFilter=mn,this.wrapR=xi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Nt=class{constructor(e=0,t=0,i=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=s}static slerpFlat(e,t,i,s,r,o,a){let c=i[s+0],l=i[s+1],h=i[s+2],d=i[s+3],f=r[o+0],E=r[o+1],p=r[o+2],m=r[o+3];if(a===0){e[t+0]=c,e[t+1]=l,e[t+2]=h,e[t+3]=d;return}if(a===1){e[t+0]=f,e[t+1]=E,e[t+2]=p,e[t+3]=m;return}if(d!==m||c!==f||l!==E||h!==p){let M=1-a,u=c*f+l*E+h*p+d*m,T=u>=0?1:-1,w=1-u*u;if(w>Number.EPSILON){let b=Math.sqrt(w),v=Math.atan2(b,u*T);M=Math.sin(M*v)/b,a=Math.sin(a*v)/b}let y=a*T;if(c=c*M+f*y,l=l*M+E*y,h=h*M+p*y,d=d*M+m*y,M===1-a){let b=1/Math.sqrt(c*c+l*l+h*h+d*d);c*=b,l*=b,h*=b,d*=b}}e[t]=c,e[t+1]=l,e[t+2]=h,e[t+3]=d}static multiplyQuaternionsFlat(e,t,i,s,r,o){let a=i[s],c=i[s+1],l=i[s+2],h=i[s+3],d=r[o],f=r[o+1],E=r[o+2],p=r[o+3];return e[t]=a*p+h*d+c*E-l*f,e[t+1]=c*p+h*f+l*d-a*E,e[t+2]=l*p+h*E+a*f-c*d,e[t+3]=h*p-a*d-c*f-l*E,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,s){return this._x=e,this._y=t,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let i=e._x,s=e._y,r=e._z,o=e._order,a=Math.cos,c=Math.sin,l=a(i/2),h=a(s/2),d=a(r/2),f=c(i/2),E=c(s/2),p=c(r/2);switch(o){case"XYZ":this._x=f*h*d+l*E*p,this._y=l*E*d-f*h*p,this._z=l*h*p+f*E*d,this._w=l*h*d-f*E*p;break;case"YXZ":this._x=f*h*d+l*E*p,this._y=l*E*d-f*h*p,this._z=l*h*p-f*E*d,this._w=l*h*d+f*E*p;break;case"ZXY":this._x=f*h*d-l*E*p,this._y=l*E*d+f*h*p,this._z=l*h*p+f*E*d,this._w=l*h*d-f*E*p;break;case"ZYX":this._x=f*h*d-l*E*p,this._y=l*E*d+f*h*p,this._z=l*h*p-f*E*d,this._w=l*h*d+f*E*p;break;case"YZX":this._x=f*h*d+l*E*p,this._y=l*E*d+f*h*p,this._z=l*h*p-f*E*d,this._w=l*h*d-f*E*p;break;case"XZY":this._x=f*h*d-l*E*p,this._y=l*E*d-f*h*p,this._z=l*h*p+f*E*d,this._w=l*h*d+f*E*p;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let i=t/2,s=Math.sin(i);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,i=t[0],s=t[4],r=t[8],o=t[1],a=t[5],c=t[9],l=t[2],h=t[6],d=t[10],f=i+a+d;if(f>0){let E=.5/Math.sqrt(f+1);this._w=.25/E,this._x=(h-c)*E,this._y=(r-l)*E,this._z=(o-s)*E}else if(i>a&&i>d){let E=2*Math.sqrt(1+i-a-d);this._w=(h-c)/E,this._x=.25*E,this._y=(s+o)/E,this._z=(r+l)/E}else if(a>d){let E=2*Math.sqrt(1+a-i-d);this._w=(r-l)/E,this._x=(s+o)/E,this._y=.25*E,this._z=(c+h)/E}else{let E=2*Math.sqrt(1+d-i-a);this._w=(o-s)/E,this._x=(r+l)/E,this._y=(c+h)/E,this._z=.25*E}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<Number.EPSILON?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ht(this.dot(e),-1,1)))}rotateTowards(e,t){let i=this.angleTo(e);if(i===0)return this;let s=Math.min(1,t/i);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let i=e._x,s=e._y,r=e._z,o=e._w,a=t._x,c=t._y,l=t._z,h=t._w;return this._x=i*h+o*a+s*l-r*c,this._y=s*h+o*c+r*a-i*l,this._z=r*h+o*l+i*c-s*a,this._w=o*h-i*a-s*c-r*l,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);let i=this._x,s=this._y,r=this._z,o=this._w,a=o*e._w+i*e._x+s*e._y+r*e._z;if(a<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,a=-a):this.copy(e),a>=1)return this._w=o,this._x=i,this._y=s,this._z=r,this;let c=1-a*a;if(c<=Number.EPSILON){let E=1-t;return this._w=E*o+t*this._w,this._x=E*i+t*this._x,this._y=E*s+t*this._y,this._z=E*r+t*this._z,this.normalize(),this}let l=Math.sqrt(c),h=Math.atan2(l,a),d=Math.sin((1-t)*h)/l,f=Math.sin(t*h)/l;return this._w=o*d+this._w*f,this._x=i*d+this._x*f,this._y=s*d+this._y*f,this._z=r*d+this._z*f,this._onChangeCallback(),this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),i=Math.random(),s=Math.sqrt(1-i),r=Math.sqrt(i);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},D=class n{constructor(e=0,t=0,i=0){n.prototype.isVector3=!0,this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Cc.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Cc.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,i=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*i+r[6]*s,this.y=r[1]*t+r[4]*i+r[7]*s,this.z=r[2]*t+r[5]*i+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,i=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*i+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*i+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*i+r[10]*s+r[14])*o,this}applyQuaternion(e){let t=this.x,i=this.y,s=this.z,r=e.x,o=e.y,a=e.z,c=e.w,l=2*(o*s-a*i),h=2*(a*t-r*s),d=2*(r*i-o*t);return this.x=t+c*l+o*d-a*h,this.y=i+c*h+a*l-r*d,this.z=s+c*d+r*h-o*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,i=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*i+r[8]*s,this.y=r[1]*t+r[5]*i+r[9]*s,this.z=r[2]*t+r[6]*i+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ht(this.x,e.x,t.x),this.y=ht(this.y,e.y,t.y),this.z=ht(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ht(this.x,e,t),this.y=ht(this.y,e,t),this.z=ht(this.z,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ht(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let i=e.x,s=e.y,r=e.z,o=t.x,a=t.y,c=t.z;return this.x=s*c-r*a,this.y=r*o-i*c,this.z=i*a-s*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return Xa.copy(this).projectOnVector(e),this.sub(Xa)}reflect(e){return this.sub(Xa.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(ht(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y,s=this.z-e.z;return t*t+i*i+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){let s=Math.sin(t)*e;return this.x=s*Math.sin(i),this.y=Math.cos(t)*e,this.z=s*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,i=Math.sqrt(1-t*t);return this.x=i*Math.cos(e),this.y=t,this.z=i*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Xa=new D,Cc=new Nt,kn=class{constructor(e=new D(1/0,1/0,1/0),t=new D(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(Dn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(Dn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let i=Dn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let i=e.geometry;if(i!==void 0){let r=i.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,Dn):Dn.fromBufferAttribute(r,o),Dn.applyMatrix4(e.matrixWorld),this.expandByPoint(Dn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Ur.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Ur.copy(i.boundingBox)),Ur.applyMatrix4(e.matrixWorld),this.union(Ur)}let s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Dn),Dn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(ks),Fr.subVectors(this.max,ks),hs.subVectors(e.a,ks),ds.subVectors(e.b,ks),us.subVectors(e.c,ks),fi.subVectors(ds,hs),pi.subVectors(us,ds),Bi.subVectors(hs,us);let t=[0,-fi.z,fi.y,0,-pi.z,pi.y,0,-Bi.z,Bi.y,fi.z,0,-fi.x,pi.z,0,-pi.x,Bi.z,0,-Bi.x,-fi.y,fi.x,0,-pi.y,pi.x,0,-Bi.y,Bi.x,0];return!Ya(t,hs,ds,us,Fr)||(t=[1,0,0,0,1,0,0,0,1],!Ya(t,hs,ds,us,Fr))?!1:(Nr.crossVectors(fi,pi),t=[Nr.x,Nr.y,Nr.z],Ya(t,hs,ds,us,Fr))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Dn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Dn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Kn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Kn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Kn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Kn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Kn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Kn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Kn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Kn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Kn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}},Kn=[new D,new D,new D,new D,new D,new D,new D,new D],Dn=new D,Ur=new kn,hs=new D,ds=new D,us=new D,fi=new D,pi=new D,Bi=new D,ks=new D,Fr=new D,Nr=new D,Gi=new D;function Ya(n,e,t,i,s){for(let r=0,o=n.length-3;r<=o;r+=3){Gi.fromArray(n,r);let a=s.x*Math.abs(Gi.x)+s.y*Math.abs(Gi.y)+s.z*Math.abs(Gi.z),c=e.dot(Gi),l=t.dot(Gi),h=i.dot(Gi);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>a)return!1}return!0}var gu=new kn,Os=new D,qa=new D,On=class{constructor(e=new D,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let i=this.center;t!==void 0?i.copy(t):gu.setFromPoints(e).getCenter(i);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,i.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Os.subVectors(e,this.center);let t=Os.lengthSq();if(t>this.radius*this.radius){let i=Math.sqrt(t),s=(i-this.radius)*.5;this.center.addScaledVector(Os,s/i),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(qa.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Os.copy(e.center).add(qa)),this.expandByPoint(Os.copy(e.center).sub(qa))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}},$n=new D,Za=new D,kr=new D,mi=new D,Ja=new D,Or=new D,Ka=new D,Wi=class{constructor(e=new D,t=new D(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,$n)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let i=t.dot(this.direction);return i<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=$n.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):($n.copy(this.origin).addScaledVector(this.direction,t),$n.distanceToSquared(e))}distanceSqToSegment(e,t,i,s){Za.copy(e).add(t).multiplyScalar(.5),kr.copy(t).sub(e).normalize(),mi.copy(this.origin).sub(Za);let r=e.distanceTo(t)*.5,o=-this.direction.dot(kr),a=mi.dot(this.direction),c=-mi.dot(kr),l=mi.lengthSq(),h=Math.abs(1-o*o),d,f,E,p;if(h>0)if(d=o*c-a,f=o*a-c,p=r*h,d>=0)if(f>=-p)if(f<=p){let m=1/h;d*=m,f*=m,E=d*(d+o*f+2*a)+f*(o*d+f+2*c)+l}else f=r,d=Math.max(0,-(o*f+a)),E=-d*d+f*(f+2*c)+l;else f=-r,d=Math.max(0,-(o*f+a)),E=-d*d+f*(f+2*c)+l;else f<=-p?(d=Math.max(0,-(-o*r+a)),f=d>0?-r:Math.min(Math.max(-r,-c),r),E=-d*d+f*(f+2*c)+l):f<=p?(d=0,f=Math.min(Math.max(-r,-c),r),E=f*(f+2*c)+l):(d=Math.max(0,-(o*r+a)),f=d>0?r:Math.min(Math.max(-r,-c),r),E=-d*d+f*(f+2*c)+l);else f=o>0?-r:r,d=Math.max(0,-(o*f+a)),E=-d*d+f*(f+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,d),s&&s.copy(Za).addScaledVector(kr,f),E}intersectSphere(e,t){$n.subVectors(e.center,this.origin);let i=$n.dot(this.direction),s=$n.dot($n)-i*i,r=e.radius*e.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=i-o,c=i+o;return c<0?null:a<0?this.at(c,t):this.at(a,t)}intersectsSphere(e){return this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(e.normal)+e.constant)/t;return i>=0?i:null}intersectPlane(e,t){let i=this.distanceToPlane(e);return i===null?null:this.at(i,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let i,s,r,o,a,c,l=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,f=this.origin;return l>=0?(i=(e.min.x-f.x)*l,s=(e.max.x-f.x)*l):(i=(e.max.x-f.x)*l,s=(e.min.x-f.x)*l),h>=0?(r=(e.min.y-f.y)*h,o=(e.max.y-f.y)*h):(r=(e.max.y-f.y)*h,o=(e.min.y-f.y)*h),i>o||r>s||((r>i||isNaN(i))&&(i=r),(o<s||isNaN(s))&&(s=o),d>=0?(a=(e.min.z-f.z)*d,c=(e.max.z-f.z)*d):(a=(e.max.z-f.z)*d,c=(e.min.z-f.z)*d),i>c||a>s)||((a>i||i!==i)&&(i=a),(c<s||s!==s)&&(s=c),s<0)?null:this.at(i>=0?i:s,t)}intersectsBox(e){return this.intersectBox(e,$n)!==null}intersectTriangle(e,t,i,s,r){Ja.subVectors(t,e),Or.subVectors(i,e),Ka.crossVectors(Ja,Or);let o=this.direction.dot(Ka),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;mi.subVectors(this.origin,e);let c=a*this.direction.dot(Or.crossVectors(mi,Or));if(c<0)return null;let l=a*this.direction.dot(Ja.cross(mi));if(l<0||c+l>o)return null;let h=-a*mi.dot(Ka);return h<0?null:this.at(h/o,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},yt=class n{constructor(e,t,i,s,r,o,a,c,l,h,d,f,E,p,m,M){n.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,s,r,o,a,c,l,h,d,f,E,p,m,M)}set(e,t,i,s,r,o,a,c,l,h,d,f,E,p,m,M){let u=this.elements;return u[0]=e,u[4]=t,u[8]=i,u[12]=s,u[1]=r,u[5]=o,u[9]=a,u[13]=c,u[2]=l,u[6]=h,u[10]=d,u[14]=f,u[3]=E,u[7]=p,u[11]=m,u[15]=M,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){let t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){let t=this.elements,i=e.elements,s=1/fs.setFromMatrixColumn(e,0).length(),r=1/fs.setFromMatrixColumn(e,1).length(),o=1/fs.setFromMatrixColumn(e,2).length();return t[0]=i[0]*s,t[1]=i[1]*s,t[2]=i[2]*s,t[3]=0,t[4]=i[4]*r,t[5]=i[5]*r,t[6]=i[6]*r,t[7]=0,t[8]=i[8]*o,t[9]=i[9]*o,t[10]=i[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,i=e.x,s=e.y,r=e.z,o=Math.cos(i),a=Math.sin(i),c=Math.cos(s),l=Math.sin(s),h=Math.cos(r),d=Math.sin(r);if(e.order==="XYZ"){let f=o*h,E=o*d,p=a*h,m=a*d;t[0]=c*h,t[4]=-c*d,t[8]=l,t[1]=E+p*l,t[5]=f-m*l,t[9]=-a*c,t[2]=m-f*l,t[6]=p+E*l,t[10]=o*c}else if(e.order==="YXZ"){let f=c*h,E=c*d,p=l*h,m=l*d;t[0]=f+m*a,t[4]=p*a-E,t[8]=o*l,t[1]=o*d,t[5]=o*h,t[9]=-a,t[2]=E*a-p,t[6]=m+f*a,t[10]=o*c}else if(e.order==="ZXY"){let f=c*h,E=c*d,p=l*h,m=l*d;t[0]=f-m*a,t[4]=-o*d,t[8]=p+E*a,t[1]=E+p*a,t[5]=o*h,t[9]=m-f*a,t[2]=-o*l,t[6]=a,t[10]=o*c}else if(e.order==="ZYX"){let f=o*h,E=o*d,p=a*h,m=a*d;t[0]=c*h,t[4]=p*l-E,t[8]=f*l+m,t[1]=c*d,t[5]=m*l+f,t[9]=E*l-p,t[2]=-l,t[6]=a*c,t[10]=o*c}else if(e.order==="YZX"){let f=o*c,E=o*l,p=a*c,m=a*l;t[0]=c*h,t[4]=m-f*d,t[8]=p*d+E,t[1]=d,t[5]=o*h,t[9]=-a*h,t[2]=-l*h,t[6]=E*d+p,t[10]=f-m*d}else if(e.order==="XZY"){let f=o*c,E=o*l,p=a*c,m=a*l;t[0]=c*h,t[4]=-d,t[8]=l*h,t[1]=f*d+m,t[5]=o*h,t[9]=E*d-p,t[2]=p*d-E,t[6]=a*h,t[10]=m*d+f}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Mu,e,yu)}lookAt(e,t,i){let s=this.elements;return xn.subVectors(e,t),xn.lengthSq()===0&&(xn.z=1),xn.normalize(),Ei.crossVectors(i,xn),Ei.lengthSq()===0&&(Math.abs(i.z)===1?xn.x+=1e-4:xn.z+=1e-4,xn.normalize(),Ei.crossVectors(i,xn)),Ei.normalize(),zr.crossVectors(xn,Ei),s[0]=Ei.x,s[4]=zr.x,s[8]=xn.x,s[1]=Ei.y,s[5]=zr.y,s[9]=xn.y,s[2]=Ei.z,s[6]=zr.z,s[10]=xn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,s=t.elements,r=this.elements,o=i[0],a=i[4],c=i[8],l=i[12],h=i[1],d=i[5],f=i[9],E=i[13],p=i[2],m=i[6],M=i[10],u=i[14],T=i[3],w=i[7],y=i[11],b=i[15],v=s[0],R=s[4],C=s[8],_=s[12],x=s[1],I=s[5],G=s[9],F=s[13],k=s[2],q=s[6],W=s[10],se=s[14],O=s[3],re=s[7],ee=s[11],be=s[15];return r[0]=o*v+a*x+c*k+l*O,r[4]=o*R+a*I+c*q+l*re,r[8]=o*C+a*G+c*W+l*ee,r[12]=o*_+a*F+c*se+l*be,r[1]=h*v+d*x+f*k+E*O,r[5]=h*R+d*I+f*q+E*re,r[9]=h*C+d*G+f*W+E*ee,r[13]=h*_+d*F+f*se+E*be,r[2]=p*v+m*x+M*k+u*O,r[6]=p*R+m*I+M*q+u*re,r[10]=p*C+m*G+M*W+u*ee,r[14]=p*_+m*F+M*se+u*be,r[3]=T*v+w*x+y*k+b*O,r[7]=T*R+w*I+y*q+b*re,r[11]=T*C+w*G+y*W+b*ee,r[15]=T*_+w*F+y*se+b*be,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[4],s=e[8],r=e[12],o=e[1],a=e[5],c=e[9],l=e[13],h=e[2],d=e[6],f=e[10],E=e[14],p=e[3],m=e[7],M=e[11],u=e[15];return p*(+r*c*d-s*l*d-r*a*f+i*l*f+s*a*E-i*c*E)+m*(+t*c*E-t*l*f+r*o*f-s*o*E+s*l*h-r*c*h)+M*(+t*l*d-t*a*E-r*o*d+i*o*E+r*a*h-i*l*h)+u*(-s*a*h-t*c*d+t*a*f+s*o*d-i*o*f+i*c*h)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=i),this}invert(){let e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],o=e[4],a=e[5],c=e[6],l=e[7],h=e[8],d=e[9],f=e[10],E=e[11],p=e[12],m=e[13],M=e[14],u=e[15],T=d*M*l-m*f*l+m*c*E-a*M*E-d*c*u+a*f*u,w=p*f*l-h*M*l-p*c*E+o*M*E+h*c*u-o*f*u,y=h*m*l-p*d*l+p*a*E-o*m*E-h*a*u+o*d*u,b=p*d*c-h*m*c-p*a*f+o*m*f+h*a*M-o*d*M,v=t*T+i*w+s*y+r*b;if(v===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let R=1/v;return e[0]=T*R,e[1]=(m*f*r-d*M*r-m*s*E+i*M*E+d*s*u-i*f*u)*R,e[2]=(a*M*r-m*c*r+m*s*l-i*M*l-a*s*u+i*c*u)*R,e[3]=(d*c*r-a*f*r-d*s*l+i*f*l+a*s*E-i*c*E)*R,e[4]=w*R,e[5]=(h*M*r-p*f*r+p*s*E-t*M*E-h*s*u+t*f*u)*R,e[6]=(p*c*r-o*M*r-p*s*l+t*M*l+o*s*u-t*c*u)*R,e[7]=(o*f*r-h*c*r+h*s*l-t*f*l-o*s*E+t*c*E)*R,e[8]=y*R,e[9]=(p*d*r-h*m*r-p*i*E+t*m*E+h*i*u-t*d*u)*R,e[10]=(o*m*r-p*a*r+p*i*l-t*m*l-o*i*u+t*a*u)*R,e[11]=(h*a*r-o*d*r-h*i*l+t*d*l+o*i*E-t*a*E)*R,e[12]=b*R,e[13]=(h*m*s-p*d*s+p*i*f-t*m*f-h*i*M+t*d*M)*R,e[14]=(p*a*s-o*m*s-p*i*c+t*m*c+o*i*M-t*a*M)*R,e[15]=(o*d*s-h*a*s+h*i*c-t*d*c-o*i*f+t*a*f)*R,this}scale(e){let t=this.elements,i=e.x,s=e.y,r=e.z;return t[0]*=i,t[4]*=s,t[8]*=r,t[1]*=i,t[5]*=s,t[9]*=r,t[2]*=i,t[6]*=s,t[10]*=r,t[3]*=i,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,s))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let i=Math.cos(t),s=Math.sin(t),r=1-i,o=e.x,a=e.y,c=e.z,l=r*o,h=r*a;return this.set(l*o+i,l*a-s*c,l*c+s*a,0,l*a+s*c,h*a+i,h*c-s*o,0,l*c-s*a,h*c+s*o,r*c*c+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,s,r,o){return this.set(1,i,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,i){let s=this.elements,r=t._x,o=t._y,a=t._z,c=t._w,l=r+r,h=o+o,d=a+a,f=r*l,E=r*h,p=r*d,m=o*h,M=o*d,u=a*d,T=c*l,w=c*h,y=c*d,b=i.x,v=i.y,R=i.z;return s[0]=(1-(m+u))*b,s[1]=(E+y)*b,s[2]=(p-w)*b,s[3]=0,s[4]=(E-y)*v,s[5]=(1-(f+u))*v,s[6]=(M+T)*v,s[7]=0,s[8]=(p+w)*R,s[9]=(M-T)*R,s[10]=(1-(f+m))*R,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,i){let s=this.elements,r=fs.set(s[0],s[1],s[2]).length(),o=fs.set(s[4],s[5],s[6]).length(),a=fs.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),e.x=s[12],e.y=s[13],e.z=s[14],Ln.copy(this);let l=1/r,h=1/o,d=1/a;return Ln.elements[0]*=l,Ln.elements[1]*=l,Ln.elements[2]*=l,Ln.elements[4]*=h,Ln.elements[5]*=h,Ln.elements[6]*=h,Ln.elements[8]*=d,Ln.elements[9]*=d,Ln.elements[10]*=d,t.setFromRotationMatrix(Ln),i.x=r,i.y=o,i.z=a,this}makePerspective(e,t,i,s,r,o,a=Nn){let c=this.elements,l=2*r/(t-e),h=2*r/(i-s),d=(t+e)/(t-e),f=(i+s)/(i-s),E,p;if(a===Nn)E=-(o+r)/(o-r),p=-2*o*r/(o-r);else if(a===Qs)E=-o/(o-r),p=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=h,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=E,c[14]=p,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,i,s,r,o,a=Nn){let c=this.elements,l=1/(t-e),h=1/(i-s),d=1/(o-r),f=(t+e)*l,E=(i+s)*h,p,m;if(a===Nn)p=(o+r)*d,m=-2*d;else if(a===Qs)p=r*d,m=-1*d;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-f,c[1]=0,c[5]=2*h,c[9]=0,c[13]=-E,c[2]=0,c[6]=0,c[10]=m,c[14]=-p,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,i=e.elements;for(let s=0;s<16;s++)if(t[s]!==i[s])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}},fs=new D,Ln=new yt,Mu=new D(0,0,0),yu=new D(1,1,1),Ei=new D,zr=new D,xn=new D,Ac=new yt,Hc=new Nt,hn=class n{constructor(e=0,t=0,i=0,s=n.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,s=this._order){return this._x=e,this._y=t,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){let s=e.elements,r=s[0],o=s[4],a=s[8],c=s[1],l=s[5],h=s[9],d=s[2],f=s[6],E=s[10];switch(t){case"XYZ":this._y=Math.asin(ht(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,E),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-ht(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,E),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(ht(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-d,E),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-ht(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(f,E),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(ht(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(a,E));break;case"XZY":this._z=Math.asin(-ht(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,E),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return Ac.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Ac,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Hc.setFromEuler(this),this.setFromQuaternion(Hc,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};hn.DEFAULT_ORDER="XYZ";var vs=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},xu=0,Pc=new D,ps=new Nt,Qn=new yt,Vr=new D,zs=new D,Tu=new D,wu=new Nt,Ic=new D(1,0,0),Dc=new D(0,1,0),Lc=new D(0,0,1),Bc={type:"added"},_u={type:"removed"},ms={type:"childadded",child:null},$a={type:"childremoved",child:null},Gt=class n extends si{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:xu++}),this.uuid=Bs(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let e=new D,t=new hn,i=new Nt,s=new D(1,1,1);function r(){i.setFromEuler(t,!1)}function o(){t.setFromQuaternion(i,void 0,!1)}t._onChange(r),i._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new yt},normalMatrix:{value:new at}}),this.matrix=new yt,this.matrixWorld=new yt,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new vs,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return ps.setFromAxisAngle(e,t),this.quaternion.multiply(ps),this}rotateOnWorldAxis(e,t){return ps.setFromAxisAngle(e,t),this.quaternion.premultiply(ps),this}rotateX(e){return this.rotateOnAxis(Ic,e)}rotateY(e){return this.rotateOnAxis(Dc,e)}rotateZ(e){return this.rotateOnAxis(Lc,e)}translateOnAxis(e,t){return Pc.copy(e).applyQuaternion(this.quaternion),this.position.add(Pc.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Ic,e)}translateY(e){return this.translateOnAxis(Dc,e)}translateZ(e){return this.translateOnAxis(Lc,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Qn.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?Vr.copy(e):Vr.set(e,t,i);let s=this.parent;this.updateWorldMatrix(!0,!1),zs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Qn.lookAt(zs,Vr,this.up):Qn.lookAt(Vr,zs,this.up),this.quaternion.setFromRotationMatrix(Qn),s&&(Qn.extractRotation(s.matrixWorld),ps.setFromRotationMatrix(Qn),this.quaternion.premultiply(ps.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Bc),ms.child=e,this.dispatchEvent(ms),ms.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(_u),$a.child=e,this.dispatchEvent($a),$a.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Qn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Qn.multiply(e.parent.matrixWorld)),e.applyMatrix4(Qn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Bc),ms.child=e,this.dispatchEvent(ms),ms.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,s=this.children.length;i<s;i++){let o=this.children[i].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(zs,e,Tu),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(zs,wu,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);let t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].updateMatrixWorld(e)}updateWorldMatrix(e,t){let i=this.parent;if(e===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(e){let t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(e)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let c=a.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let d=c[l];r(e.shapes,d)}else r(e.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(r(e.materials,this.material[c]));s.material=a}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let c=this.animations[a];s.animations.push(r(e.animations,c))}}if(t){let a=o(e.geometries),c=o(e.materials),l=o(e.textures),h=o(e.images),d=o(e.shapes),f=o(e.skeletons),E=o(e.animations),p=o(e.nodes);a.length>0&&(i.geometries=a),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),h.length>0&&(i.images=h),d.length>0&&(i.shapes=d),f.length>0&&(i.skeletons=f),E.length>0&&(i.animations=E),p.length>0&&(i.nodes=p)}return i.object=s,i;function o(a){let c=[];for(let l in a){let h=a[l];delete h.metadata,c.push(h)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){let s=e.children[i];this.add(s.clone())}return this}};Gt.DEFAULT_UP=new D(0,1,0);Gt.DEFAULT_MATRIX_AUTO_UPDATE=!0;Gt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Bn=new D,jn=new D,Qa=new D,ei=new D,Es=new D,gs=new D,Gc=new D,ja=new D,el=new D,tl=new D,nl=new bt,il=new bt,sl=new bt,yi=class n{constructor(e=new D,t=new D,i=new D){this.a=e,this.b=t,this.c=i}static getNormal(e,t,i,s){s.subVectors(i,t),Bn.subVectors(e,t),s.cross(Bn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,i,s,r){Bn.subVectors(s,t),jn.subVectors(i,t),Qa.subVectors(e,t);let o=Bn.dot(Bn),a=Bn.dot(jn),c=Bn.dot(Qa),l=jn.dot(jn),h=jn.dot(Qa),d=o*l-a*a;if(d===0)return r.set(0,0,0),null;let f=1/d,E=(l*c-a*h)*f,p=(o*h-a*c)*f;return r.set(1-E-p,p,E)}static containsPoint(e,t,i,s){return this.getBarycoord(e,t,i,s,ei)===null?!1:ei.x>=0&&ei.y>=0&&ei.x+ei.y<=1}static getInterpolation(e,t,i,s,r,o,a,c){return this.getBarycoord(e,t,i,s,ei)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,ei.x),c.addScaledVector(o,ei.y),c.addScaledVector(a,ei.z),c)}static getInterpolatedAttribute(e,t,i,s,r,o){return nl.setScalar(0),il.setScalar(0),sl.setScalar(0),nl.fromBufferAttribute(e,t),il.fromBufferAttribute(e,i),sl.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(nl,r.x),o.addScaledVector(il,r.y),o.addScaledVector(sl,r.z),o}static isFrontFacing(e,t,i,s){return Bn.subVectors(i,t),jn.subVectors(e,t),Bn.cross(jn).dot(s)<0}set(e,t,i){return this.a.copy(e),this.b.copy(t),this.c.copy(i),this}setFromPointsAndIndices(e,t,i,s){return this.a.copy(e[t]),this.b.copy(e[i]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,i,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,i),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Bn.subVectors(this.c,this.b),jn.subVectors(this.a,this.b),Bn.cross(jn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return n.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return n.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,i,s,r){return n.getInterpolation(e,this.a,this.b,this.c,t,i,s,r)}containsPoint(e){return n.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return n.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let i=this.a,s=this.b,r=this.c,o,a;Es.subVectors(s,i),gs.subVectors(r,i),ja.subVectors(e,i);let c=Es.dot(ja),l=gs.dot(ja);if(c<=0&&l<=0)return t.copy(i);el.subVectors(e,s);let h=Es.dot(el),d=gs.dot(el);if(h>=0&&d<=h)return t.copy(s);let f=c*d-h*l;if(f<=0&&c>=0&&h<=0)return o=c/(c-h),t.copy(i).addScaledVector(Es,o);tl.subVectors(e,r);let E=Es.dot(tl),p=gs.dot(tl);if(p>=0&&E<=p)return t.copy(r);let m=E*l-c*p;if(m<=0&&l>=0&&p<=0)return a=l/(l-p),t.copy(i).addScaledVector(gs,a);let M=h*p-E*d;if(M<=0&&d-h>=0&&E-p>=0)return Gc.subVectors(r,s),a=(d-h)/(d-h+(E-p)),t.copy(s).addScaledVector(Gc,a);let u=1/(M+m+f);return o=m*u,a=f*u,t.copy(i).addScaledVector(Es,o).addScaledVector(gs,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Vh={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},gi={h:0,s:0,l:0},Wr={h:0,s:0,l:0};function rl(n,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?n+(e-n)*6*t:t<1/2?e:t<2/3?n+(e-n)*6*(2/3-t):n}var ke=class{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Ct){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,_t.toWorkingColorSpace(this,t),this}setRGB(e,t,i,s=_t.workingColorSpace){return this.r=e,this.g=t,this.b=i,_t.toWorkingColorSpace(this,s),this}setHSL(e,t,i,s=_t.workingColorSpace){if(e=Yl(e,1),t=ht(t,0,1),i=ht(i,0,1),t===0)this.r=this.g=this.b=i;else{let r=i<=.5?i*(1+t):i+t-i*t,o=2*i-r;this.r=rl(o,r,e+1/3),this.g=rl(o,r,e),this.b=rl(o,r,e-1/3)}return _t.toWorkingColorSpace(this,s),this}setStyle(e,t=Ct){function i(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,t);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Ct){let i=Vh[e.toLowerCase()];return i!==void 0?this.setHex(i,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ti(e.r),this.g=ti(e.g),this.b=ti(e.b),this}copyLinearToSRGB(e){return this.r=ws(e.r),this.g=ws(e.g),this.b=ws(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Ct){return _t.fromWorkingColorSpace(rn.copy(this),e),Math.round(ht(rn.r*255,0,255))*65536+Math.round(ht(rn.g*255,0,255))*256+Math.round(ht(rn.b*255,0,255))}getHexString(e=Ct){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=_t.workingColorSpace){_t.fromWorkingColorSpace(rn.copy(this),t);let i=rn.r,s=rn.g,r=rn.b,o=Math.max(i,s,r),a=Math.min(i,s,r),c,l,h=(a+o)/2;if(a===o)c=0,l=0;else{let d=o-a;switch(l=h<=.5?d/(o+a):d/(2-o-a),o){case i:c=(s-r)/d+(s<r?6:0);break;case s:c=(r-i)/d+2;break;case r:c=(i-s)/d+4;break}c/=6}return e.h=c,e.s=l,e.l=h,e}getRGB(e,t=_t.workingColorSpace){return _t.fromWorkingColorSpace(rn.copy(this),t),e.r=rn.r,e.g=rn.g,e.b=rn.b,e}getStyle(e=Ct){_t.fromWorkingColorSpace(rn.copy(this),e);let t=rn.r,i=rn.g,s=rn.b;return e!==Ct?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(e,t,i){return this.getHSL(gi),this.setHSL(gi.h+e,gi.s+t,gi.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(gi),e.getHSL(Wr);let i=qs(gi.h,Wr.h,t),s=qs(gi.s,Wr.s,t),r=qs(gi.l,Wr.l,t);return this.setHSL(i,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,i=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*i+r[6]*s,this.g=r[1]*t+r[4]*i+r[7]*s,this.b=r[2]*t+r[5]*i+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},rn=new ke;ke.NAMES=Vh;var Su=0,Un=class extends si{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Su++}),this.uuid=Bs(),this.name="",this.type="Material",this.blending=ki,this.side=ni,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=ao,this.blendDst=lo,this.blendEquation=Ti,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new ke(0,0,0),this.blendAlpha=0,this.depthFunc=Oi,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Ml,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ni,this.stencilZFail=Ni,this.stencilZPass=Ni,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let i=e[t];if(i===void 0){console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[t]=i}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(e).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(e).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(e).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(e).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(e).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==ki&&(i.blending=this.blending),this.side!==ni&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==ao&&(i.blendSrc=this.blendSrc),this.blendDst!==lo&&(i.blendDst=this.blendDst),this.blendEquation!==Ti&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==Oi&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Ml&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Ni&&(i.stencilFail=this.stencilFail),this.stencilZFail!==Ni&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==Ni&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){let o=[];for(let a in r){let c=r[a];delete c.metadata,o.push(c)}return o}if(t){let r=s(e.textures),o=s(e.images);r.length>0&&(i.textures=r),o.length>0&&(i.images=o)}return i}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,i=null;if(t!==null){let s=t.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=t[r].clone()}return this.clippingPlanes=i,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}},De=class extends Un{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new ke(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new hn,this.combine=Pl,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}};var Wt=new D,Xr=new Ge,vu=0,$t=class{constructor(e,t,i=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:vu++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=yl,this.updateRanges=[],this.gpuType=Yn,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[i+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)Xr.fromBufferAttribute(this,t),Xr.applyMatrix3(e),this.setXY(t,Xr.x,Xr.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)Wt.fromBufferAttribute(this,t),Wt.applyMatrix3(e),this.setXYZ(t,Wt.x,Wt.y,Wt.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)Wt.fromBufferAttribute(this,t),Wt.applyMatrix4(e),this.setXYZ(t,Wt.x,Wt.y,Wt.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)Wt.fromBufferAttribute(this,t),Wt.applyNormalMatrix(e),this.setXYZ(t,Wt.x,Wt.y,Wt.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)Wt.fromBufferAttribute(this,t),Wt.transformDirection(e),this.setXYZ(t,Wt.x,Wt.y,Wt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=Ts(i,this.array)),i}setComponent(e,t,i){return this.normalized&&(i=ln(i,this.array)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=Ts(t,this.array)),t}setX(e,t){return this.normalized&&(t=ln(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=Ts(t,this.array)),t}setY(e,t){return this.normalized&&(t=ln(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=Ts(t,this.array)),t}setZ(e,t){return this.normalized&&(t=ln(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=Ts(t,this.array)),t}setW(e,t){return this.normalized&&(t=ln(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=ln(t,this.array),i=ln(i,this.array)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,s){return e*=this.itemSize,this.normalized&&(t=ln(t,this.array),i=ln(i,this.array),s=ln(s,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=s,this}setXYZW(e,t,i,s,r){return e*=this.itemSize,this.normalized&&(t=ln(t,this.array),i=ln(i,this.array),s=ln(s,this.array),r=ln(r,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==yl&&(e.usage=this.usage),e}};var tr=class extends $t{constructor(e,t,i){super(new Uint16Array(e),t,i)}};var nr=class extends $t{constructor(e,t,i){super(new Uint32Array(e),t,i)}};var ut=class extends $t{constructor(e,t,i){super(new Float32Array(e),t,i)}},bu=0,bn=new yt,ol=new Gt,Ms=new D,Tn=new kn,Vs=new kn,Jt=new D,Ut=class n extends si{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:bu++}),this.uuid=Bs(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(ql(e)?nr:tr)(e,1):this.index=e,this}setIndirect(e){return this.indirect=e,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let r=new at().getNormalMatrix(e);i.applyNormalMatrix(r),i.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return bn.makeRotationFromQuaternion(e),this.applyMatrix4(bn),this}rotateX(e){return bn.makeRotationX(e),this.applyMatrix4(bn),this}rotateY(e){return bn.makeRotationY(e),this.applyMatrix4(bn),this}rotateZ(e){return bn.makeRotationZ(e),this.applyMatrix4(bn),this}translate(e,t,i){return bn.makeTranslation(e,t,i),this.applyMatrix4(bn),this}scale(e,t,i){return bn.makeScale(e,t,i),this.applyMatrix4(bn),this}lookAt(e){return ol.lookAt(e),ol.updateMatrix(),this.applyMatrix4(ol.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ms).negate(),this.translate(Ms.x,Ms.y,Ms.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let i=[];for(let s=0,r=e.length;s<r;s++){let o=e[s];i.push(o.x,o.y,o.z||0)}this.setAttribute("position",new ut(i,3))}else{let i=Math.min(e.length,t.count);for(let s=0;s<i;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new kn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new D(-1/0,-1/0,-1/0),new D(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,s=t.length;i<s;i++){let r=t[i];Tn.setFromBufferAttribute(r),this.morphTargetsRelative?(Jt.addVectors(this.boundingBox.min,Tn.min),this.boundingBox.expandByPoint(Jt),Jt.addVectors(this.boundingBox.max,Tn.max),this.boundingBox.expandByPoint(Jt)):(this.boundingBox.expandByPoint(Tn.min),this.boundingBox.expandByPoint(Tn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new On);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new D,1/0);return}if(e){let i=this.boundingSphere.center;if(Tn.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){let a=t[r];Vs.setFromBufferAttribute(a),this.morphTargetsRelative?(Jt.addVectors(Tn.min,Vs.min),Tn.expandByPoint(Jt),Jt.addVectors(Tn.max,Vs.max),Tn.expandByPoint(Jt)):(Tn.expandByPoint(Vs.min),Tn.expandByPoint(Vs.max))}Tn.getCenter(i);let s=0;for(let r=0,o=e.count;r<o;r++)Jt.fromBufferAttribute(e,r),s=Math.max(s,i.distanceToSquared(Jt));if(t)for(let r=0,o=t.length;r<o;r++){let a=t[r],c=this.morphTargetsRelative;for(let l=0,h=a.count;l<h;l++)Jt.fromBufferAttribute(a,l),c&&(Ms.fromBufferAttribute(e,l),Jt.add(Ms)),s=Math.max(s,i.distanceToSquared(Jt))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=t.position,s=t.normal,r=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new $t(new Float32Array(4*i.count),4));let o=this.getAttribute("tangent"),a=[],c=[];for(let C=0;C<i.count;C++)a[C]=new D,c[C]=new D;let l=new D,h=new D,d=new D,f=new Ge,E=new Ge,p=new Ge,m=new D,M=new D;function u(C,_,x){l.fromBufferAttribute(i,C),h.fromBufferAttribute(i,_),d.fromBufferAttribute(i,x),f.fromBufferAttribute(r,C),E.fromBufferAttribute(r,_),p.fromBufferAttribute(r,x),h.sub(l),d.sub(l),E.sub(f),p.sub(f);let I=1/(E.x*p.y-p.x*E.y);isFinite(I)&&(m.copy(h).multiplyScalar(p.y).addScaledVector(d,-E.y).multiplyScalar(I),M.copy(d).multiplyScalar(E.x).addScaledVector(h,-p.x).multiplyScalar(I),a[C].add(m),a[_].add(m),a[x].add(m),c[C].add(M),c[_].add(M),c[x].add(M))}let T=this.groups;T.length===0&&(T=[{start:0,count:e.count}]);for(let C=0,_=T.length;C<_;++C){let x=T[C],I=x.start,G=x.count;for(let F=I,k=I+G;F<k;F+=3)u(e.getX(F+0),e.getX(F+1),e.getX(F+2))}let w=new D,y=new D,b=new D,v=new D;function R(C){b.fromBufferAttribute(s,C),v.copy(b);let _=a[C];w.copy(_),w.sub(b.multiplyScalar(b.dot(_))).normalize(),y.crossVectors(v,_);let I=y.dot(c[C])<0?-1:1;o.setXYZW(C,w.x,w.y,w.z,I)}for(let C=0,_=T.length;C<_;++C){let x=T[C],I=x.start,G=x.count;for(let F=I,k=I+G;F<k;F+=3)R(e.getX(F+0)),R(e.getX(F+1)),R(e.getX(F+2))}}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new $t(new Float32Array(t.count*3),3),this.setAttribute("normal",i);else for(let f=0,E=i.count;f<E;f++)i.setXYZ(f,0,0,0);let s=new D,r=new D,o=new D,a=new D,c=new D,l=new D,h=new D,d=new D;if(e)for(let f=0,E=e.count;f<E;f+=3){let p=e.getX(f+0),m=e.getX(f+1),M=e.getX(f+2);s.fromBufferAttribute(t,p),r.fromBufferAttribute(t,m),o.fromBufferAttribute(t,M),h.subVectors(o,r),d.subVectors(s,r),h.cross(d),a.fromBufferAttribute(i,p),c.fromBufferAttribute(i,m),l.fromBufferAttribute(i,M),a.add(h),c.add(h),l.add(h),i.setXYZ(p,a.x,a.y,a.z),i.setXYZ(m,c.x,c.y,c.z),i.setXYZ(M,l.x,l.y,l.z)}else for(let f=0,E=t.count;f<E;f+=3)s.fromBufferAttribute(t,f+0),r.fromBufferAttribute(t,f+1),o.fromBufferAttribute(t,f+2),h.subVectors(o,r),d.subVectors(s,r),h.cross(d),i.setXYZ(f+0,h.x,h.y,h.z),i.setXYZ(f+1,h.x,h.y,h.z),i.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)Jt.fromBufferAttribute(e,t),Jt.normalize(),e.setXYZ(t,Jt.x,Jt.y,Jt.z)}toNonIndexed(){function e(a,c){let l=a.array,h=a.itemSize,d=a.normalized,f=new l.constructor(c.length*h),E=0,p=0;for(let m=0,M=c.length;m<M;m++){a.isInterleavedBufferAttribute?E=c[m]*a.data.stride+a.offset:E=c[m]*h;for(let u=0;u<h;u++)f[p++]=l[E++]}return new $t(f,h,d)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new n,i=this.index.array,s=this.attributes;for(let a in s){let c=s[a],l=e(c,i);t.setAttribute(a,l)}let r=this.morphAttributes;for(let a in r){let c=[],l=r[a];for(let h=0,d=l.length;h<d;h++){let f=l[h],E=e(f,i);c.push(E)}t.morphAttributes[a]=c}t.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,c=o.length;a<c;a++){let l=o[a];t.addGroup(l.start,l.count,l.materialIndex)}return t}toJSON(){let e={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(e[l]=c[l]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let i=this.attributes;for(let c in i){let l=i[c];e.data.attributes[c]=l.toJSON(e.data)}let s={},r=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let d=0,f=l.length;d<f;d++){let E=l[d];h.push(E.toJSON(e.data))}h.length>0&&(s[c]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(e.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let i=e.index;i!==null&&this.setIndex(i.clone());let s=e.attributes;for(let l in s){let h=s[l];this.setAttribute(l,h.clone(t))}let r=e.morphAttributes;for(let l in r){let h=[],d=r[l];for(let f=0,E=d.length;f<E;f++)h.push(d[f].clone(t));this.morphAttributes[l]=h}this.morphTargetsRelative=e.morphTargetsRelative;let o=e.groups;for(let l=0,h=o.length;l<h;l++){let d=o[l];this.addGroup(d.start,d.count,d.materialIndex)}let a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());let c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},Uc=new yt,Ui=new Wi,Yr=new On,Fc=new D,qr=new D,Zr=new D,Jr=new D,al=new D,Kr=new D,Nc=new D,$r=new D,g=class extends Gt{constructor(e=new Ut,t=new De){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let s=t[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){let i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,o=i.morphTargetsRelative;t.fromBufferAttribute(s,e);let a=this.morphTargetInfluences;if(r&&a){Kr.set(0,0,0);for(let c=0,l=r.length;c<l;c++){let h=a[c],d=r[c];h!==0&&(al.fromBufferAttribute(d,e),o?Kr.addScaledVector(al,h):Kr.addScaledVector(al.sub(t),h))}t.add(Kr)}return t}raycast(e,t){let i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Yr.copy(i.boundingSphere),Yr.applyMatrix4(r),Ui.copy(e.ray).recast(e.near),!(Yr.containsPoint(Ui.origin)===!1&&(Ui.intersectSphere(Yr,Fc)===null||Ui.origin.distanceToSquared(Fc)>(e.far-e.near)**2))&&(Uc.copy(r).invert(),Ui.copy(e.ray).applyMatrix4(Uc),!(i.boundingBox!==null&&Ui.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(e,t,Ui)))}_computeIntersections(e,t,i){let s,r=this.geometry,o=this.material,a=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,f=r.groups,E=r.drawRange;if(a!==null)if(Array.isArray(o))for(let p=0,m=f.length;p<m;p++){let M=f[p],u=o[M.materialIndex],T=Math.max(M.start,E.start),w=Math.min(a.count,Math.min(M.start+M.count,E.start+E.count));for(let y=T,b=w;y<b;y+=3){let v=a.getX(y),R=a.getX(y+1),C=a.getX(y+2);s=Qr(this,u,e,i,l,h,d,v,R,C),s&&(s.faceIndex=Math.floor(y/3),s.face.materialIndex=M.materialIndex,t.push(s))}}else{let p=Math.max(0,E.start),m=Math.min(a.count,E.start+E.count);for(let M=p,u=m;M<u;M+=3){let T=a.getX(M),w=a.getX(M+1),y=a.getX(M+2);s=Qr(this,o,e,i,l,h,d,T,w,y),s&&(s.faceIndex=Math.floor(M/3),t.push(s))}}else if(c!==void 0)if(Array.isArray(o))for(let p=0,m=f.length;p<m;p++){let M=f[p],u=o[M.materialIndex],T=Math.max(M.start,E.start),w=Math.min(c.count,Math.min(M.start+M.count,E.start+E.count));for(let y=T,b=w;y<b;y+=3){let v=y,R=y+1,C=y+2;s=Qr(this,u,e,i,l,h,d,v,R,C),s&&(s.faceIndex=Math.floor(y/3),s.face.materialIndex=M.materialIndex,t.push(s))}}else{let p=Math.max(0,E.start),m=Math.min(c.count,E.start+E.count);for(let M=p,u=m;M<u;M+=3){let T=M,w=M+1,y=M+2;s=Qr(this,o,e,i,l,h,d,T,w,y),s&&(s.faceIndex=Math.floor(M/3),t.push(s))}}}};function Ru(n,e,t,i,s,r,o,a){let c;if(e.side===en?c=i.intersectTriangle(o,r,s,!0,a):c=i.intersectTriangle(s,r,o,e.side===ni,a),c===null)return null;$r.copy(a),$r.applyMatrix4(n.matrixWorld);let l=t.ray.origin.distanceTo($r);return l<t.near||l>t.far?null:{distance:l,point:$r.clone(),object:n}}function Qr(n,e,t,i,s,r,o,a,c,l){n.getVertexPosition(a,qr),n.getVertexPosition(c,Zr),n.getVertexPosition(l,Jr);let h=Ru(n,e,t,i,qr,Zr,Jr,Nc);if(h){let d=new D;yi.getBarycoord(Nc,qr,Zr,Jr,d),s&&(h.uv=yi.getInterpolatedAttribute(s,a,c,l,d,new Ge)),r&&(h.uv1=yi.getInterpolatedAttribute(r,a,c,l,d,new Ge)),o&&(h.normal=yi.getInterpolatedAttribute(o,a,c,l,d,new D),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));let f={a,b:c,c:l,normal:new D,materialIndex:0};yi.getNormal(qr,Zr,Jr,f.normal),h.face=f,h.barycoord=d}return h}var X=class n extends Ut{constructor(e=1,t=1,i=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:i,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let c=[],l=[],h=[],d=[],f=0,E=0;p("z","y","x",-1,-1,i,t,e,o,r,0),p("z","y","x",1,-1,i,t,-e,o,r,1),p("x","z","y",1,1,e,i,t,s,o,2),p("x","z","y",1,-1,e,i,-t,s,o,3),p("x","y","z",1,-1,e,t,i,s,r,4),p("x","y","z",-1,-1,e,t,-i,s,r,5),this.setIndex(c),this.setAttribute("position",new ut(l,3)),this.setAttribute("normal",new ut(h,3)),this.setAttribute("uv",new ut(d,2));function p(m,M,u,T,w,y,b,v,R,C,_){let x=y/R,I=b/C,G=y/2,F=b/2,k=v/2,q=R+1,W=C+1,se=0,O=0,re=new D;for(let ee=0;ee<W;ee++){let be=ee*I-F;for(let ce=0;ce<q;ce++){let fe=ce*x-G;re[m]=fe*T,re[M]=be*w,re[u]=k,l.push(re.x,re.y,re.z),re[m]=0,re[M]=0,re[u]=v>0?1:-1,h.push(re.x,re.y,re.z),d.push(ce/R),d.push(1-ee/C),se+=1}}for(let ee=0;ee<C;ee++)for(let be=0;be<R;be++){let ce=f+be+q*ee,fe=f+be+q*(ee+1),$=f+(be+1)+q*(ee+1),Ee=f+(be+1)+q*ee;c.push(ce,fe,Ee),c.push(fe,$,Ee),O+=6}a.addGroup(E,O,_),E+=O,f+=se}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};function ji(n){let e={};for(let t in n){e[t]={};for(let i in n[t]){let s=n[t][i];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=s.clone():Array.isArray(s)?e[t][i]=s.slice():e[t][i]=s}}return e}function on(n){let e={};for(let t=0;t<n.length;t++){let i=ji(n[t]);for(let s in i)e[s]=i[s]}return e}function Cu(n){let e=[];for(let t=0;t<n.length;t++)e.push(n[t].clone());return e}function Zl(n){let e=n.getRenderTarget();return e===null?n.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:_t.workingColorSpace}var Ca={clone:ji,merge:on},Au=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Hu=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Qt=class extends Un{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Au,this.fragmentShader=Hu,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=ji(e.uniforms),this.uniformsGroups=Cu(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?t.uniforms[s]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[s]={type:"m4",value:o.toArray()}:t.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let i={};for(let s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(t.extensions=i),t}},ir=class extends Gt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new yt,this.projectionMatrix=new yt,this.projectionMatrixInverse=new yt,this.coordinateSystem=Nn}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},Mi=new D,kc=new Ge,Oc=new Ge,Bt=class extends ir{constructor(e=50,t=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=Vi*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(Ys*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Vi*2*Math.atan(Math.tan(Ys*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,i){Mi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Mi.x,Mi.y).multiplyScalar(-e/Mi.z),Mi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(Mi.x,Mi.y).multiplyScalar(-e/Mi.z)}getViewSize(e,t){return this.getViewBounds(e,kc,Oc),t.subVectors(Oc,kc)}setViewOffset(e,t,i,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(Ys*.5*this.fov)/this.zoom,i=2*t,s=this.aspect*i,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let c=o.fullWidth,l=o.fullHeight;r+=o.offsetX*s/c,t-=o.offsetY*i/l,s*=o.width/c,i*=o.height/l}let a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-i,e,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},ys=-90,xs=1,mo=class extends Gt{constructor(e,t,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Bt(ys,xs,e,t);s.layers=this.layers,this.add(s);let r=new Bt(ys,xs,e,t);r.layers=this.layers,this.add(r);let o=new Bt(ys,xs,e,t);o.layers=this.layers,this.add(o);let a=new Bt(ys,xs,e,t);a.layers=this.layers,this.add(a);let c=new Bt(ys,xs,e,t);c.layers=this.layers,this.add(c);let l=new Bt(ys,xs,e,t);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[i,s,r,o,a,c]=t;for(let l of t)this.remove(l);if(e===Nn)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(e===Qs)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let l of t)this.add(l),l.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,c,l,h]=this.children,d=e.getRenderTarget(),f=e.getActiveCubeFace(),E=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,e.setRenderTarget(i,0,s),e.render(t,r),e.setRenderTarget(i,1,s),e.render(t,o),e.setRenderTarget(i,2,s),e.render(t,a),e.setRenderTarget(i,3,s),e.render(t,c),e.setRenderTarget(i,4,s),e.render(t,l),i.texture.generateMipmaps=m,e.setRenderTarget(i,5,s),e.render(t,h),e.setRenderTarget(d,f,E),e.xr.enabled=p,i.texture.needsPMREMUpdate=!0}},sr=class extends cn{constructor(e=[],t=$i,i,s,r,o,a,c,l,h){super(e,t,i,s,r,o,a,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Eo=class extends Cn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let i={width:e,height:e,depth:1},s=[i,i,i,i,i,i];this.texture=new sr(s,t.mapping,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.format,t.type,t.anisotropy,t.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=t.generateMipmaps!==void 0?t.generateMipmaps:!1,this.texture.minFilter=t.minFilter!==void 0?t.minFilter:Gn}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new X(5,5,5),r=new Qt({name:"CubemapFromEquirect",uniforms:ji(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:en,blending:ri});r.uniforms.tEquirect.value=t;let o=new g(s,r),a=t.minFilter;return t.minFilter===Ri&&(t.minFilter=Gn),new mo(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t=!0,i=!0,s=!0){let r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,i,s);e.setRenderTarget(r)}},le=class extends Gt{constructor(){super(),this.isGroup=!0,this.type="Group"}},Pu={type:"move"},bs=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new le,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new le,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new D,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new D),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new le,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new D,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new D),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let s=null,r=null,o=null,a=this._targetRay,c=this._grip,l=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(l&&e.hand){o=!0;for(let m of e.hand.values()){let M=t.getJointPose(m,i),u=this._getHandJoint(l,m);M!==null&&(u.matrix.fromArray(M.transform.matrix),u.matrix.decompose(u.position,u.rotation,u.scale),u.matrixWorldNeedsUpdate=!0,u.jointRadius=M.radius),u.visible=M!==null}let h=l.joints["index-finger-tip"],d=l.joints["thumb-tip"],f=h.position.distanceTo(d.position),E=.02,p=.005;l.inputState.pinching&&f>E+p?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!l.inputState.pinching&&f<=E-p&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,i),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(s=t.getPose(e.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(Pu)))}return a!==null&&(a.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let i=new le;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}},rr=class n{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new ke(e),this.density=t}clone(){return new n(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var Xi=class extends Gt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new hn,this.environmentIntensity=1,this.environmentRotation=new hn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}};var or=class extends cn{constructor(e=null,t=1,i=1,s,r,o,a,c,l=mn,h=mn,d,f){super(null,o,a,c,l,h,s,r,d,f),this.isDataTexture=!0,this.image={data:e,width:t,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var ll=new D,Iu=new D,Du=new at,Rn=class{constructor(e=new D(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,i,s){return this.normal.set(e,t,i),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,i){let s=ll.subVectors(i,t).cross(Iu.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){let i=e.delta(ll),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let r=-(e.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:t.copy(e.start).addScaledVector(i,r)}intersectsLine(e){let t=this.distanceToPoint(e.start),i=this.distanceToPoint(e.end);return t<0&&i>0||i<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let i=t||Du.getNormalMatrix(e),s=this.coplanarPoint(ll).applyMatrix4(e),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}},Fi=new On,jr=new D,wi=class{constructor(e=new Rn,t=new Rn,i=new Rn,s=new Rn,r=new Rn,o=new Rn){this.planes=[e,t,i,s,r,o]}set(e,t,i,s,r,o){let a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(i),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(e){let t=this.planes;for(let i=0;i<6;i++)t[i].copy(e.planes[i]);return this}setFromProjectionMatrix(e,t=Nn){let i=this.planes,s=e.elements,r=s[0],o=s[1],a=s[2],c=s[3],l=s[4],h=s[5],d=s[6],f=s[7],E=s[8],p=s[9],m=s[10],M=s[11],u=s[12],T=s[13],w=s[14],y=s[15];if(i[0].setComponents(c-r,f-l,M-E,y-u).normalize(),i[1].setComponents(c+r,f+l,M+E,y+u).normalize(),i[2].setComponents(c+o,f+h,M+p,y+T).normalize(),i[3].setComponents(c-o,f-h,M-p,y-T).normalize(),i[4].setComponents(c-a,f-d,M-m,y-w).normalize(),t===Nn)i[5].setComponents(c+a,f+d,M+m,y+w).normalize();else if(t===Qs)i[5].setComponents(a,d,m,w).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Fi.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Fi.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Fi)}intersectsSprite(e){return Fi.center.set(0,0,0),Fi.radius=.7071067811865476,Fi.applyMatrix4(e.matrixWorld),this.intersectsSphere(Fi)}intersectsSphere(e){let t=this.planes,i=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let i=0;i<6;i++){let s=t[i];if(jr.x=s.normal.x>0?e.max.x:e.min.x,jr.y=s.normal.y>0?e.max.y:e.min.y,jr.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(jr)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let i=0;i<6;i++)if(t[i].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};var ar=class extends Un{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new ke(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},go=new D,Mo=new D,zc=new yt,Ws=new Wi,eo=new On,cl=new D,Vc=new D,yo=class extends Gt{constructor(e=new Ut,t=new ar){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,i=[0];for(let s=1,r=t.count;s<r;s++)go.fromBufferAttribute(t,s-1),Mo.fromBufferAttribute(t,s),i[s]=i[s-1],i[s]+=go.distanceTo(Mo);e.setAttribute("lineDistance",new ut(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(e,t){let i=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,o=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),eo.copy(i.boundingSphere),eo.applyMatrix4(s),eo.radius+=r,e.ray.intersectsSphere(eo)===!1)return;zc.copy(s).invert(),Ws.copy(e.ray).applyMatrix4(zc);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=this.isLineSegments?2:1,h=i.index,f=i.attributes.position;if(h!==null){let E=Math.max(0,o.start),p=Math.min(h.count,o.start+o.count);for(let m=E,M=p-1;m<M;m+=l){let u=h.getX(m),T=h.getX(m+1),w=to(this,e,Ws,c,u,T,m);w&&t.push(w)}if(this.isLineLoop){let m=h.getX(p-1),M=h.getX(E),u=to(this,e,Ws,c,m,M,p-1);u&&t.push(u)}}else{let E=Math.max(0,o.start),p=Math.min(f.count,o.start+o.count);for(let m=E,M=p-1;m<M;m+=l){let u=to(this,e,Ws,c,m,m+1,m);u&&t.push(u)}if(this.isLineLoop){let m=to(this,e,Ws,c,p-1,E,p-1);m&&t.push(m)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let s=t[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function to(n,e,t,i,s,r,o){let a=n.geometry.attributes.position;if(go.fromBufferAttribute(a,s),Mo.fromBufferAttribute(a,r),t.distanceSqToSegment(go,Mo,cl,Vc)>i)return;cl.applyMatrix4(n.matrixWorld);let l=e.ray.origin.distanceTo(cl);if(!(l<e.near||l>e.far))return{distance:l,point:Vc.clone().applyMatrix4(n.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:n}}var Wc=new D,Xc=new D,xo=class extends yo{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,i=[];for(let s=0,r=t.count;s<r;s+=2)Wc.fromBufferAttribute(t,s),Xc.fromBufferAttribute(t,s+1),i[s]=s===0?0:i[s-1],i[s+1]=i[s]+Wc.distanceTo(Xc);e.setAttribute("lineDistance",new ut(i,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var Yi=class extends Un{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new ke(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Yc=new yt,xl=new Wi,no=new On,io=new D,Rs=class extends Gt{constructor(e=new Ut,t=new Yi){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}raycast(e,t){let i=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,o=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),no.copy(i.boundingSphere),no.applyMatrix4(s),no.radius+=r,e.ray.intersectsSphere(no)===!1)return;Yc.copy(s).invert(),xl.copy(e.ray).applyMatrix4(Yc);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=i.index,d=i.attributes.position;if(l!==null){let f=Math.max(0,o.start),E=Math.min(l.count,o.start+o.count);for(let p=f,m=E;p<m;p++){let M=l.getX(p);io.fromBufferAttribute(d,M),qc(io,M,c,s,e,t,this)}}else{let f=Math.max(0,o.start),E=Math.min(d.count,o.start+o.count);for(let p=f,m=E;p<m;p++)io.fromBufferAttribute(d,p),qc(io,p,c,s,e,t,this)}}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let s=t[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function qc(n,e,t,i,s,r,o){let a=xl.distanceSqToPoint(n);if(a<t){let c=new D;xl.closestPointToPoint(n,c),c.applyMatrix4(i);let l=s.ray.origin.distanceTo(c);if(l<s.near||l>s.far)return;r.push({distance:l,distanceToRay:Math.sqrt(a),point:c,index:e,face:null,faceIndex:null,barycoord:null,object:o})}}var jt=class extends cn{constructor(e,t,i,s,r,o,a,c,l){super(e,t,i,s,r,o,a,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}},lr=class extends cn{constructor(e,t,i=Ci,s,r,o,a=mn,c=mn,l,h=_s){if(h!==_s&&h!==Ls)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");super(null,s,r,o,a,c,h,i,l),this.isDepthTexture=!0,this.image={width:e,height:t},this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Ss(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}},wn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){console.warn("THREE.Curve: .getPoint() not implemented.")}getPointAt(e,t){let i=this.getUtoTmapping(e);return this.getPoint(i,t)}getPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return t}getSpacedPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPointAt(i/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],i,s=this.getPoint(0),r=0;t.push(0);for(let o=1;o<=e;o++)i=this.getPoint(o/e),r+=i.distanceTo(s),t.push(r),s=i;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let i=this.getLengths(),s=0,r=i.length,o;t?o=t:o=e*i[r-1];let a=0,c=r-1,l;for(;a<=c;)if(s=Math.floor(a+(c-a)/2),l=i[s]-o,l<0)a=s+1;else if(l>0)c=s-1;else{c=s;break}if(s=c,i[s]===o)return s/(r-1);let h=i[s],f=i[s+1]-h,E=(o-h)/f;return(s+E)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),c=t||(o.isVector2?new Ge:new D);return c.copy(a).sub(o).normalize(),c}getTangentAt(e,t){let i=this.getUtoTmapping(e);return this.getTangent(i,t)}computeFrenetFrames(e,t=!1){let i=new D,s=[],r=[],o=[],a=new D,c=new yt;for(let E=0;E<=e;E++){let p=E/e;s[E]=this.getTangentAt(p,new D)}r[0]=new D,o[0]=new D;let l=Number.MAX_VALUE,h=Math.abs(s[0].x),d=Math.abs(s[0].y),f=Math.abs(s[0].z);h<=l&&(l=h,i.set(1,0,0)),d<=l&&(l=d,i.set(0,1,0)),f<=l&&i.set(0,0,1),a.crossVectors(s[0],i).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let E=1;E<=e;E++){if(r[E]=r[E-1].clone(),o[E]=o[E-1].clone(),a.crossVectors(s[E-1],s[E]),a.length()>Number.EPSILON){a.normalize();let p=Math.acos(ht(s[E-1].dot(s[E]),-1,1));r[E].applyMatrix4(c.makeRotationAxis(a,p))}o[E].crossVectors(s[E],r[E])}if(t===!0){let E=Math.acos(ht(r[0].dot(r[e]),-1,1));E/=e,s[0].dot(a.crossVectors(r[0],r[e]))>0&&(E=-E);for(let p=1;p<=e;p++)r[p].applyMatrix4(c.makeRotationAxis(s[p],E*p)),o[p].crossVectors(s[p],r[p])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){let e={metadata:{version:4.6,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}},Cs=class extends wn{constructor(e=0,t=0,i=1,s=1,r=0,o=Math.PI*2,a=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=i,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=c}getPoint(e,t=new Ge){let i=t,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+e*r,c=this.aX+this.xRadius*Math.cos(a),l=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),d=Math.sin(this.aRotation),f=c-this.aX,E=l-this.aY;c=f*h-E*d+this.aX,l=f*d+E*h+this.aY}return i.set(c,l)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},To=class extends Cs{constructor(e,t,i,s,r,o){super(e,t,i,i,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};function Jl(){let n=0,e=0,t=0,i=0;function s(r,o,a,c){n=r,e=a,t=-3*r+3*o-2*a-c,i=2*r-2*o+a+c}return{initCatmullRom:function(r,o,a,c,l){s(o,a,l*(a-r),l*(c-o))},initNonuniformCatmullRom:function(r,o,a,c,l,h,d){let f=(o-r)/l-(a-r)/(l+h)+(a-o)/h,E=(a-o)/h-(c-o)/(h+d)+(c-a)/d;f*=h,E*=h,s(o,a,f,E)},calc:function(r){let o=r*r,a=o*r;return n+e*r+t*o+i*a}}}var so=new D,hl=new Jl,dl=new Jl,ul=new Jl,En=class extends wn{constructor(e=[],t=!1,i="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=i,this.tension=s}getPoint(e,t=new D){let i=t,s=this.points,r=s.length,o=(r-(this.closed?0:1))*e,a=Math.floor(o),c=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:c===0&&a===r-1&&(a=r-2,c=1);let l,h;this.closed||a>0?l=s[(a-1)%r]:(so.subVectors(s[0],s[1]).add(s[0]),l=so);let d=s[a%r],f=s[(a+1)%r];if(this.closed||a+2<r?h=s[(a+2)%r]:(so.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=so),this.curveType==="centripetal"||this.curveType==="chordal"){let E=this.curveType==="chordal"?.5:.25,p=Math.pow(l.distanceToSquared(d),E),m=Math.pow(d.distanceToSquared(f),E),M=Math.pow(f.distanceToSquared(h),E);m<1e-4&&(m=1),p<1e-4&&(p=m),M<1e-4&&(M=m),hl.initNonuniformCatmullRom(l.x,d.x,f.x,h.x,p,m,M),dl.initNonuniformCatmullRom(l.y,d.y,f.y,h.y,p,m,M),ul.initNonuniformCatmullRom(l.z,d.z,f.z,h.z,p,m,M)}else this.curveType==="catmullrom"&&(hl.initCatmullRom(l.x,d.x,f.x,h.x,this.tension),dl.initCatmullRom(l.y,d.y,f.y,h.y,this.tension),ul.initCatmullRom(l.z,d.z,f.z,h.z,this.tension));return i.set(hl.calc(c),dl.calc(c),ul.calc(c)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let s=e.points[t];this.points.push(new D().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Zc(n,e,t,i,s){let r=(i-e)*.5,o=(s-t)*.5,a=n*n,c=n*a;return(2*t-2*i+r+o)*c+(-3*t+3*i-2*r-o)*a+r*n+t}function Lu(n,e){let t=1-n;return t*t*e}function Bu(n,e){return 2*(1-n)*n*e}function Gu(n,e){return n*n*e}function Zs(n,e,t,i){return Lu(n,e)+Bu(n,t)+Gu(n,i)}function Uu(n,e){let t=1-n;return t*t*t*e}function Fu(n,e){let t=1-n;return 3*t*t*n*e}function Nu(n,e){return 3*(1-n)*n*n*e}function ku(n,e){return n*n*n*e}function Js(n,e,t,i,s){return Uu(n,e)+Fu(n,t)+Nu(n,i)+ku(n,s)}var cr=class extends wn{constructor(e=new Ge,t=new Ge,i=new Ge,s=new Ge){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=i,this.v3=s}getPoint(e,t=new Ge){let i=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return i.set(Js(e,s.x,r.x,o.x,a.x),Js(e,s.y,r.y,o.y,a.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},wo=class extends wn{constructor(e=new D,t=new D,i=new D,s=new D){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=i,this.v3=s}getPoint(e,t=new D){let i=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return i.set(Js(e,s.x,r.x,o.x,a.x),Js(e,s.y,r.y,o.y,a.y),Js(e,s.z,r.z,o.z,a.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},hr=class extends wn{constructor(e=new Ge,t=new Ge){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Ge){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Ge){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},_o=class extends wn{constructor(e=new D,t=new D){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new D){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new D){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},dr=class extends wn{constructor(e=new Ge,t=new Ge,i=new Ge){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new Ge){let i=t,s=this.v0,r=this.v1,o=this.v2;return i.set(Zs(e,s.x,r.x,o.x),Zs(e,s.y,r.y,o.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ur=class extends wn{constructor(e=new D,t=new D,i=new D){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new D){let i=t,s=this.v0,r=this.v1,o=this.v2;return i.set(Zs(e,s.x,r.x,o.x),Zs(e,s.y,r.y,o.y),Zs(e,s.z,r.z,o.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},fr=class extends wn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Ge){let i=t,s=this.points,r=(s.length-1)*e,o=Math.floor(r),a=r-o,c=s[o===0?o:o-1],l=s[o],h=s[o>s.length-2?s.length-1:o+1],d=s[o>s.length-3?s.length-1:o+2];return i.set(Zc(a,c.x,l.x,h.x,d.x),Zc(a,c.y,l.y,h.y,d.y)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let s=e.points[t];this.points.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let s=e.points[t];this.points.push(new Ge().fromArray(s))}return this}},Tl=Object.freeze({__proto__:null,ArcCurve:To,CatmullRomCurve3:En,CubicBezierCurve:cr,CubicBezierCurve3:wo,EllipseCurve:Cs,LineCurve:hr,LineCurve3:_o,QuadraticBezierCurve:dr,QuadraticBezierCurve3:ur,SplineCurve:fr}),So=class extends wn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let i=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new Tl[i](t,e))}return this}getPoint(e,t){let i=e*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=i){let o=s[r]-i,a=this.curves[r],c=a.getLength(),l=c===0?0:1-o/c;return a.getPointAt(l,t)}r++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let i=0,s=this.curves.length;i<s;i++)t+=this.curves[i].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],i;for(let s=0,r=this.curves;s<r.length;s++){let o=r[s],a=o.isEllipseCurve?e*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?e*o.points.length:e,c=o.getPoints(a);for(let l=0;l<c.length;l++){let h=c[l];i&&i.equals(h)||(t.push(h),i=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,i=this.curves.length;t<i;t++){let s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let s=e.curves[t];this.curves.push(new Tl[s.type]().fromJSON(s))}return this}},vo=class extends So{constructor(e){super(),this.type="Path",this.currentPoint=new Ge,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,i=e.length;t<i;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let i=new hr(this.currentPoint.clone(),new Ge(e,t));return this.curves.push(i),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,i,s){let r=new dr(this.currentPoint.clone(),new Ge(e,t),new Ge(i,s));return this.curves.push(r),this.currentPoint.set(i,s),this}bezierCurveTo(e,t,i,s,r,o){let a=new cr(this.currentPoint.clone(),new Ge(e,t),new Ge(i,s),new Ge(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),i=new fr(t);return this.curves.push(i),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,i,s,r,o){let a=this.currentPoint.x,c=this.currentPoint.y;return this.absarc(e+a,t+c,i,s,r,o),this}absarc(e,t,i,s,r,o){return this.absellipse(e,t,i,i,s,r,o),this}ellipse(e,t,i,s,r,o,a,c){let l=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+l,t+h,i,s,r,o,a,c),this}absellipse(e,t,i,s,r,o,a,c){let l=new Cs(e,t,i,s,r,o,a,c);if(this.curves.length>0){let d=l.getPoint(0);d.equals(this.currentPoint)||this.lineTo(d.x,d.y)}this.curves.push(l);let h=l.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},_i=class n extends Ut{constructor(e=[new Ge(0,-.5),new Ge(.5,0),new Ge(0,.5)],t=12,i=0,s=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:i,phiLength:s},t=Math.floor(t),s=ht(s,0,Math.PI*2);let r=[],o=[],a=[],c=[],l=[],h=1/t,d=new D,f=new Ge,E=new D,p=new D,m=new D,M=0,u=0;for(let T=0;T<=e.length-1;T++)switch(T){case 0:M=e[T+1].x-e[T].x,u=e[T+1].y-e[T].y,E.x=u*1,E.y=-M,E.z=u*0,m.copy(E),E.normalize(),c.push(E.x,E.y,E.z);break;case e.length-1:c.push(m.x,m.y,m.z);break;default:M=e[T+1].x-e[T].x,u=e[T+1].y-e[T].y,E.x=u*1,E.y=-M,E.z=u*0,p.copy(E),E.x+=m.x,E.y+=m.y,E.z+=m.z,E.normalize(),c.push(E.x,E.y,E.z),m.copy(p)}for(let T=0;T<=t;T++){let w=i+T*h*s,y=Math.sin(w),b=Math.cos(w);for(let v=0;v<=e.length-1;v++){d.x=e[v].x*y,d.y=e[v].y,d.z=e[v].x*b,o.push(d.x,d.y,d.z),f.x=T/t,f.y=v/(e.length-1),a.push(f.x,f.y);let R=c[3*v+0]*y,C=c[3*v+1],_=c[3*v+0]*b;l.push(R,C,_)}}for(let T=0;T<t;T++)for(let w=0;w<e.length-1;w++){let y=w+T*e.length,b=y,v=y+e.length,R=y+e.length+1,C=y+1;r.push(b,v,C),r.push(R,C,v)}this.setIndex(r),this.setAttribute("position",new ut(o,3)),this.setAttribute("uv",new ut(a,2)),this.setAttribute("normal",new ut(l,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.points,e.segments,e.phiStart,e.phiLength)}},xt=class n extends _i{constructor(e=1,t=1,i=4,s=8){let r=new vo;r.absarc(0,-t/2,e,Math.PI*1.5,0),r.absarc(0,t/2,e,0,Math.PI*.5),super(r.getPoints(i),s),this.type="CapsuleGeometry",this.parameters={radius:e,length:t,capSegments:i,radialSegments:s}}static fromJSON(e){return new n(e.radius,e.length,e.capSegments,e.radialSegments)}},At=class n extends Ut{constructor(e=1,t=32,i=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:i,thetaLength:s},t=Math.max(3,t);let r=[],o=[],a=[],c=[],l=new D,h=new Ge;o.push(0,0,0),a.push(0,0,1),c.push(.5,.5);for(let d=0,f=3;d<=t;d++,f+=3){let E=i+d/t*s;l.x=e*Math.cos(E),l.y=e*Math.sin(E),o.push(l.x,l.y,l.z),a.push(0,0,1),h.x=(o[f]/e+1)/2,h.y=(o[f+1]/e+1)/2,c.push(h.x,h.y)}for(let d=1;d<=t;d++)r.push(d,d+1,0);this.setIndex(r),this.setAttribute("position",new ut(o,3)),this.setAttribute("normal",new ut(a,3)),this.setAttribute("uv",new ut(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.segments,e.thetaStart,e.thetaLength)}},ve=class n extends Ut{constructor(e=1,t=1,i=1,s=32,r=1,o=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:i,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:c};let l=this;s=Math.floor(s),r=Math.floor(r);let h=[],d=[],f=[],E=[],p=0,m=[],M=i/2,u=0;T(),o===!1&&(e>0&&w(!0),t>0&&w(!1)),this.setIndex(h),this.setAttribute("position",new ut(d,3)),this.setAttribute("normal",new ut(f,3)),this.setAttribute("uv",new ut(E,2));function T(){let y=new D,b=new D,v=0,R=(t-e)/i;for(let C=0;C<=r;C++){let _=[],x=C/r,I=x*(t-e)+e;for(let G=0;G<=s;G++){let F=G/s,k=F*c+a,q=Math.sin(k),W=Math.cos(k);b.x=I*q,b.y=-x*i+M,b.z=I*W,d.push(b.x,b.y,b.z),y.set(q,R,W).normalize(),f.push(y.x,y.y,y.z),E.push(F,1-x),_.push(p++)}m.push(_)}for(let C=0;C<s;C++)for(let _=0;_<r;_++){let x=m[_][C],I=m[_+1][C],G=m[_+1][C+1],F=m[_][C+1];(e>0||_!==0)&&(h.push(x,I,F),v+=3),(t>0||_!==r-1)&&(h.push(I,G,F),v+=3)}l.addGroup(u,v,0),u+=v}function w(y){let b=p,v=new Ge,R=new D,C=0,_=y===!0?e:t,x=y===!0?1:-1;for(let G=1;G<=s;G++)d.push(0,M*x,0),f.push(0,x,0),E.push(.5,.5),p++;let I=p;for(let G=0;G<=s;G++){let k=G/s*c+a,q=Math.cos(k),W=Math.sin(k);R.x=_*W,R.y=M*x,R.z=_*q,d.push(R.x,R.y,R.z),f.push(0,x,0),v.x=q*.5+.5,v.y=W*.5*x+.5,E.push(v.x,v.y),p++}for(let G=0;G<s;G++){let F=b+G,k=I+G;y===!0?h.push(k,k+1,F):h.push(k+1,k,F),C+=3}l.addGroup(u,C,y===!0?1:2),u+=C}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},$e=class n extends ve{constructor(e=1,t=1,i=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,e,t,i,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:i,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(e){return new n(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},As=class n extends Ut{constructor(e=[],t=[],i=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:i,detail:s};let r=[],o=[];a(s),l(i),h(),this.setAttribute("position",new ut(r,3)),this.setAttribute("normal",new ut(r.slice(),3)),this.setAttribute("uv",new ut(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(T){let w=new D,y=new D,b=new D;for(let v=0;v<t.length;v+=3)E(t[v+0],w),E(t[v+1],y),E(t[v+2],b),c(w,y,b,T)}function c(T,w,y,b){let v=b+1,R=[];for(let C=0;C<=v;C++){R[C]=[];let _=T.clone().lerp(y,C/v),x=w.clone().lerp(y,C/v),I=v-C;for(let G=0;G<=I;G++)G===0&&C===v?R[C][G]=_:R[C][G]=_.clone().lerp(x,G/I)}for(let C=0;C<v;C++)for(let _=0;_<2*(v-C)-1;_++){let x=Math.floor(_/2);_%2===0?(f(R[C][x+1]),f(R[C+1][x]),f(R[C][x])):(f(R[C][x+1]),f(R[C+1][x+1]),f(R[C+1][x]))}}function l(T){let w=new D;for(let y=0;y<r.length;y+=3)w.x=r[y+0],w.y=r[y+1],w.z=r[y+2],w.normalize().multiplyScalar(T),r[y+0]=w.x,r[y+1]=w.y,r[y+2]=w.z}function h(){let T=new D;for(let w=0;w<r.length;w+=3){T.x=r[w+0],T.y=r[w+1],T.z=r[w+2];let y=M(T)/2/Math.PI+.5,b=u(T)/Math.PI+.5;o.push(y,1-b)}p(),d()}function d(){for(let T=0;T<o.length;T+=6){let w=o[T+0],y=o[T+2],b=o[T+4],v=Math.max(w,y,b),R=Math.min(w,y,b);v>.9&&R<.1&&(w<.2&&(o[T+0]+=1),y<.2&&(o[T+2]+=1),b<.2&&(o[T+4]+=1))}}function f(T){r.push(T.x,T.y,T.z)}function E(T,w){let y=T*3;w.x=e[y+0],w.y=e[y+1],w.z=e[y+2]}function p(){let T=new D,w=new D,y=new D,b=new D,v=new Ge,R=new Ge,C=new Ge;for(let _=0,x=0;_<r.length;_+=9,x+=6){T.set(r[_+0],r[_+1],r[_+2]),w.set(r[_+3],r[_+4],r[_+5]),y.set(r[_+6],r[_+7],r[_+8]),v.set(o[x+0],o[x+1]),R.set(o[x+2],o[x+3]),C.set(o[x+4],o[x+5]),b.copy(T).add(w).add(y).divideScalar(3);let I=M(b);m(v,x+0,T,I),m(R,x+2,w,I),m(C,x+4,y,I)}}function m(T,w,y,b){b<0&&T.x===1&&(o[w]=T.x-1),y.x===0&&y.z===0&&(o[w]=b/2/Math.PI+.5)}function M(T){return Math.atan2(T.z,-T.x)}function u(T){return Math.atan2(-T.y,Math.sqrt(T.x*T.x+T.z*T.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.vertices,e.indices,e.radius,e.details)}},Si=class n extends As{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2,s=1/i,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-s,-i,0,-s,i,0,s,-i,0,s,i,-s,-i,0,-s,i,0,s,-i,0,s,i,0,-i,0,-s,i,0,-s,-i,0,s,i,0,s],o=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,o,e,t),this.type="DodecahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}};var pr=class n extends As{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2,s=[-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,r,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},kt=class n extends As{constructor(e=1,t=0){let i=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],s=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(i,s,e,t),this.type="OctahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},rt=class n extends Ut{constructor(e=1,t=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:i,heightSegments:s};let r=e/2,o=t/2,a=Math.floor(i),c=Math.floor(s),l=a+1,h=c+1,d=e/a,f=t/c,E=[],p=[],m=[],M=[];for(let u=0;u<h;u++){let T=u*f-o;for(let w=0;w<l;w++){let y=w*d-r;p.push(y,-T,0),m.push(0,0,1),M.push(w/a),M.push(1-u/c)}}for(let u=0;u<c;u++)for(let T=0;T<a;T++){let w=T+l*u,y=T+l*(u+1),b=T+1+l*(u+1),v=T+1+l*u;E.push(w,y,v),E.push(y,b,v)}this.setIndex(E),this.setAttribute("position",new ut(p,3)),this.setAttribute("normal",new ut(m,3)),this.setAttribute("uv",new ut(M,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.widthSegments,e.heightSegments)}},zn=class n extends Ut{constructor(e=.5,t=1,i=32,s=1,r=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:i,phiSegments:s,thetaStart:r,thetaLength:o},i=Math.max(3,i),s=Math.max(1,s);let a=[],c=[],l=[],h=[],d=e,f=(t-e)/s,E=new D,p=new Ge;for(let m=0;m<=s;m++){for(let M=0;M<=i;M++){let u=r+M/i*o;E.x=d*Math.cos(u),E.y=d*Math.sin(u),c.push(E.x,E.y,E.z),l.push(0,0,1),p.x=(E.x/t+1)/2,p.y=(E.y/t+1)/2,h.push(p.x,p.y)}d+=f}for(let m=0;m<s;m++){let M=m*(i+1);for(let u=0;u<i;u++){let T=u+M,w=T,y=T+i+1,b=T+i+2,v=T+1;a.push(w,y,v),a.push(y,b,v)}}this.setIndex(a),this.setAttribute("position",new ut(c,3)),this.setAttribute("normal",new ut(l,3)),this.setAttribute("uv",new ut(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}};var ue=class n extends Ut{constructor(e=1,t=32,i=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:i,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),i=Math.max(2,Math.floor(i));let c=Math.min(o+a,Math.PI),l=0,h=[],d=new D,f=new D,E=[],p=[],m=[],M=[];for(let u=0;u<=i;u++){let T=[],w=u/i,y=0;u===0&&o===0?y=.5/t:u===i&&c===Math.PI&&(y=-.5/t);for(let b=0;b<=t;b++){let v=b/t;d.x=-e*Math.cos(s+v*r)*Math.sin(o+w*a),d.y=e*Math.cos(o+w*a),d.z=e*Math.sin(s+v*r)*Math.sin(o+w*a),p.push(d.x,d.y,d.z),f.copy(d).normalize(),m.push(f.x,f.y,f.z),M.push(v+y,1-w),T.push(l++)}h.push(T)}for(let u=0;u<i;u++)for(let T=0;T<t;T++){let w=h[u][T+1],y=h[u][T],b=h[u+1][T],v=h[u+1][T+1];(u!==0||o>0)&&E.push(w,y,v),(u!==i-1||c<Math.PI)&&E.push(y,b,v)}this.setIndex(E),this.setAttribute("position",new ut(p,3)),this.setAttribute("normal",new ut(m,3)),this.setAttribute("uv",new ut(M,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};var Ve=class n extends Ut{constructor(e=1,t=.4,i=12,s=48,r=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:i,tubularSegments:s,arc:r},i=Math.floor(i),s=Math.floor(s);let o=[],a=[],c=[],l=[],h=new D,d=new D,f=new D;for(let E=0;E<=i;E++)for(let p=0;p<=s;p++){let m=p/s*r,M=E/i*Math.PI*2;d.x=(e+t*Math.cos(M))*Math.cos(m),d.y=(e+t*Math.cos(M))*Math.sin(m),d.z=t*Math.sin(M),a.push(d.x,d.y,d.z),h.x=e*Math.cos(m),h.y=e*Math.sin(m),f.subVectors(d,h).normalize(),c.push(f.x,f.y,f.z),l.push(p/s),l.push(E/i)}for(let E=1;E<=i;E++)for(let p=1;p<=s;p++){let m=(s+1)*E+p-1,M=(s+1)*(E-1)+p-1,u=(s+1)*(E-1)+p,T=(s+1)*E+p;o.push(m,M,T),o.push(M,u,T)}this.setIndex(o),this.setAttribute("position",new ut(a,3)),this.setAttribute("normal",new ut(c,3)),this.setAttribute("uv",new ut(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc)}};var An=class n extends Ut{constructor(e=new ur(new D(-1,-1,0),new D(-1,1,0),new D(1,1,0)),t=64,i=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:i,radialSegments:s,closed:r};let o=e.computeFrenetFrames(t,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new D,c=new D,l=new Ge,h=new D,d=[],f=[],E=[],p=[];m(),this.setIndex(p),this.setAttribute("position",new ut(d,3)),this.setAttribute("normal",new ut(f,3)),this.setAttribute("uv",new ut(E,2));function m(){for(let w=0;w<t;w++)M(w);M(r===!1?t:0),T(),u()}function M(w){h=e.getPointAt(w/t,h);let y=o.normals[w],b=o.binormals[w];for(let v=0;v<=s;v++){let R=v/s*Math.PI*2,C=Math.sin(R),_=-Math.cos(R);c.x=_*y.x+C*b.x,c.y=_*y.y+C*b.y,c.z=_*y.z+C*b.z,c.normalize(),f.push(c.x,c.y,c.z),a.x=h.x+i*c.x,a.y=h.y+i*c.y,a.z=h.z+i*c.z,d.push(a.x,a.y,a.z)}}function u(){for(let w=1;w<=t;w++)for(let y=1;y<=s;y++){let b=(s+1)*(w-1)+(y-1),v=(s+1)*w+(y-1),R=(s+1)*w+y,C=(s+1)*(w-1)+y;p.push(b,v,C),p.push(v,R,C)}}function T(){for(let w=0;w<=t;w++)for(let y=0;y<=s;y++)l.x=w/t,l.y=y/s,E.push(l.x,l.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new n(new Tl[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}};var mr=class extends Un{constructor(e){super(),this.isShadowMaterial=!0,this.type="ShadowMaterial",this.color=new ke(0),this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.fog=e.fog,this}};var P=class extends Un{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new ke(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new ke(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Vl,this.normalScale=new Ge(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new hn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var bo=class extends Un{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Ah,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Ro=class extends Un{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function ro(n,e){return!n||n.constructor===e?n:typeof e.BYTES_PER_ELEMENT=="number"?new e(n):Array.prototype.slice.call(n)}function Ou(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}var qi=class{constructor(e,t,i,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(i),this.sampleValues=t,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,i=this._cachedIndex,s=t[i],r=t[i-1];n:{e:{let o;t:{i:if(!(e<s)){for(let a=i+2;;){if(s===void 0){if(e<r)break i;return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===a)break;if(r=s,s=t[++i],e<s)break e}o=t.length;break t}if(!(e>=r)){let a=t[1];e<a&&(i=2,r=a);for(let c=i-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===c)break;if(s=r,r=t[--i-1],e>=r)break e}o=i,i=0;break t}break n}for(;i<o;){let a=i+o>>>1;e<t[a]?o=a:i=a+1}if(s=t[i],r=t[i-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,r,s)}return this.interpolate_(i,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,s=this.valueSize,r=e*s;for(let o=0;o!==s;++o)t[o]=i[r+o];return t}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},Co=class extends qi{constructor(e,t,i,s){super(e,t,i,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ml,endingEnd:ml}}intervalChanged_(e,t,i){let s=this.parameterPositions,r=e-2,o=e+1,a=s[r],c=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case El:r=e,a=2*t-i;break;case gl:r=s.length-2,a=t+s[r]-s[r+1];break;default:r=e,a=i}if(c===void 0)switch(this.getSettings_().endingEnd){case El:o=e,c=2*i-t;break;case gl:o=1,c=i+s[1]-s[0];break;default:o=e-1,c=t}let l=(i-t)*.5,h=this.valueSize;this._weightPrev=l/(t-a),this._weightNext=l/(c-i),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(e,t,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=e*a,l=c-a,h=this._offsetPrev,d=this._offsetNext,f=this._weightPrev,E=this._weightNext,p=(i-t)/(s-t),m=p*p,M=m*p,u=-f*M+2*f*m-f*p,T=(1+f)*M+(-1.5-2*f)*m+(-.5+f)*p+1,w=(-1-E)*M+(1.5+E)*m+.5*p,y=E*M-E*m;for(let b=0;b!==a;++b)r[b]=u*o[h+b]+T*o[l+b]+w*o[c+b]+y*o[d+b];return r}},Ao=class extends qi{constructor(e,t,i,s){super(e,t,i,s)}interpolate_(e,t,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=e*a,l=c-a,h=(i-t)/(s-t),d=1-h;for(let f=0;f!==a;++f)r[f]=o[l+f]*d+o[c+f]*h;return r}},Ho=class extends qi{constructor(e,t,i,s){super(e,t,i,s)}interpolate_(e){return this.copySampleValue_(e-1)}},_n=class{constructor(e,t,i,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=ro(t,this.TimeBufferType),this.values=ro(i,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,i;if(t.toJSON!==this.toJSON)i=t.toJSON(e);else{i={name:e.name,times:ro(e.times,Array),values:ro(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(i.interpolation=s)}return i.type=e.ValueTypeName,i}InterpolantFactoryMethodDiscrete(e){return new Ho(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Ao(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Co(this.times,this.values,this.getValueSize(),e)}setInterpolation(e){let t;switch(e){case Ks:t=this.InterpolantFactoryMethodDiscrete;break;case ho:t=this.InterpolantFactoryMethodLinear;break;case oo:t=this.InterpolantFactoryMethodSmooth;break}if(t===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return console.warn("THREE.KeyframeTrack:",i),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Ks;case this.InterpolantFactoryMethodLinear:return ho;case this.InterpolantFactoryMethodSmooth:return oo}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let i=0,s=t.length;i!==s;++i)t[i]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let i=0,s=t.length;i!==s;++i)t[i]*=e}return this}trim(e,t){let i=this.times,s=i.length,r=0,o=s-1;for(;r!==s&&i[r]<e;)++r;for(;o!==-1&&i[o]>t;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=i.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),e=!1);let i=this.times,s=this.values,r=i.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==r;a++){let c=i[a];if(typeof c=="number"&&isNaN(c)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,c),e=!1;break}if(o!==null&&o>c){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,c,o),e=!1;break}o=c}if(s!==void 0&&Ou(s))for(let a=0,c=s.length;a!==c;++a){let l=s[a];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,l),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),i=this.getValueSize(),s=this.getInterpolation()===oo,r=e.length-1,o=1;for(let a=1;a<r;++a){let c=!1,l=e[a],h=e[a+1];if(l!==h&&(a!==1||l!==e[0]))if(s)c=!0;else{let d=a*i,f=d-i,E=d+i;for(let p=0;p!==i;++p){let m=t[d+p];if(m!==t[f+p]||m!==t[E+p]){c=!0;break}}}if(c){if(a!==o){e[o]=e[a];let d=a*i,f=o*i;for(let E=0;E!==i;++E)t[f+E]=t[d+E]}++o}}if(r>0){e[o]=e[r];for(let a=r*i,c=o*i,l=0;l!==i;++l)t[c+l]=t[a+l];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*i)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),i=this.constructor,s=new i(this.name,e,t);return s.createInterpolant=this.createInterpolant,s}};_n.prototype.ValueTypeName="";_n.prototype.TimeBufferType=Float32Array;_n.prototype.ValueBufferType=Float32Array;_n.prototype.DefaultInterpolation=ho;var vi=class extends _n{constructor(e,t,i){super(e,t,i)}};vi.prototype.ValueTypeName="bool";vi.prototype.ValueBufferType=Array;vi.prototype.DefaultInterpolation=Ks;vi.prototype.InterpolantFactoryMethodLinear=void 0;vi.prototype.InterpolantFactoryMethodSmooth=void 0;var Po=class extends _n{constructor(e,t,i,s){super(e,t,i,s)}};Po.prototype.ValueTypeName="color";var Io=class extends _n{constructor(e,t,i,s){super(e,t,i,s)}};Io.prototype.ValueTypeName="number";var Do=class extends qi{constructor(e,t,i,s){super(e,t,i,s)}interpolate_(e,t,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=(i-t)/(s-t),l=e*a;for(let h=l+a;l!==h;l+=4)Nt.slerpFlat(r,0,o,l-a,o,l,c);return r}},Er=class extends _n{constructor(e,t,i,s){super(e,t,i,s)}InterpolantFactoryMethodLinear(e){return new Do(this.times,this.values,this.getValueSize(),e)}};Er.prototype.ValueTypeName="quaternion";Er.prototype.InterpolantFactoryMethodSmooth=void 0;var bi=class extends _n{constructor(e,t,i){super(e,t,i)}};bi.prototype.ValueTypeName="string";bi.prototype.ValueBufferType=Array;bi.prototype.DefaultInterpolation=Ks;bi.prototype.InterpolantFactoryMethodLinear=void 0;bi.prototype.InterpolantFactoryMethodSmooth=void 0;var Lo=class extends _n{constructor(e,t,i,s){super(e,t,i,s)}};Lo.prototype.ValueTypeName="vector";var Bo=class{constructor(e,t,i){let s=this,r=!1,o=0,a=0,c,l=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,d){return l.push(h,d),this},this.removeHandler=function(h){let d=l.indexOf(h);return d!==-1&&l.splice(d,2),this},this.getHandler=function(h){for(let d=0,f=l.length;d<f;d+=2){let E=l[d],p=l[d+1];if(E.global&&(E.lastIndex=0),E.test(h))return p}return null}}},Wh=new Bo,Go=class{constructor(e){this.manager=e!==void 0?e:Wh,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(e,t){let i=this;return new Promise(function(s,r){i.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}};Go.DEFAULT_MATERIAL_NAME="__DEFAULT";var Zi=class extends Gt{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new ke(e),this.intensity=t}dispose(){}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,this.groundColor!==void 0&&(t.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(t.object.distance=this.distance),this.angle!==void 0&&(t.object.angle=this.angle),this.decay!==void 0&&(t.object.decay=this.decay),this.penumbra!==void 0&&(t.object.penumbra=this.penumbra),this.shadow!==void 0&&(t.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(t.object.target=this.target.uuid),t}},gr=class extends Zi{constructor(e,t,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Gt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new ke(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}},fl=new yt,Jc=new D,Kc=new D,Mr=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ge(512,512),this.map=null,this.mapPass=null,this.matrix=new yt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new wi,this._frameExtents=new Ge(1,1),this._viewportCount=1,this._viewports=[new bt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera,i=this.matrix;Jc.setFromMatrixPosition(e.matrixWorld),t.position.copy(Jc),Kc.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Kc),t.updateMatrixWorld(),fl.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(fl),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(fl)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.mapSize.copy(e.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},wl=class extends Mr{constructor(){super(new Bt(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1}updateMatrices(e){let t=this.camera,i=Vi*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height,r=e.distance||t.far;(i!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=i,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this}},Ji=class extends Zi{constructor(e,t,i=0,s=Math.PI/3,r=0,o=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(Gt.DEFAULT_UP),this.updateMatrix(),this.target=new Gt,this.distance=i,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new wl}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}},$c=new yt,Xs=new D,pl=new D,_l=class extends Mr{constructor(){super(new Bt(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new Ge(4,2),this._viewportCount=6,this._viewports=[new bt(2,1,1,1),new bt(0,1,1,1),new bt(3,1,1,1),new bt(1,1,1,1),new bt(3,0,1,1),new bt(1,0,1,1)],this._cubeDirections=[new D(1,0,0),new D(-1,0,0),new D(0,0,1),new D(0,0,-1),new D(0,1,0),new D(0,-1,0)],this._cubeUps=[new D(0,1,0),new D(0,1,0),new D(0,1,0),new D(0,1,0),new D(0,0,1),new D(0,0,-1)]}updateMatrices(e,t=0){let i=this.camera,s=this.matrix,r=e.distance||i.far;r!==i.far&&(i.far=r,i.updateProjectionMatrix()),Xs.setFromMatrixPosition(e.matrixWorld),i.position.copy(Xs),pl.copy(i.position),pl.add(this._cubeDirections[t]),i.up.copy(this._cubeUps[t]),i.lookAt(pl),i.updateMatrixWorld(),s.makeTranslation(-Xs.x,-Xs.y,-Xs.z),$c.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse),this._frustum.setFromProjectionMatrix($c)}},Ft=class extends Zi{constructor(e,t,i=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=i,this.decay=s,this.shadow=new _l}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}},Ki=class extends ir{constructor(e=-1,t=1,i=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=i,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,i,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=i-e,o=i+e,a=s+t,c=s-t;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,o=r+l*this.view.width,a-=h*this.view.offsetY,c=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Sl=class extends Mr{constructor(){super(new Ki(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Hs=class extends Zi{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Gt.DEFAULT_UP),this.updateMatrix(),this.target=new Gt,this.shadow=new Sl}dispose(){this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}};var Uo=class extends Bt{constructor(e=[]){super(),this.isArrayCamera=!0,this.cameras=e,this.index=0}};var Kl="\\[\\]\\.:\\/",zu=new RegExp("["+Kl+"]","g"),$l="[^"+Kl+"]",Vu="[^"+Kl.replace("\\.","")+"]",Wu=/((?:WC+[\/:])*)/.source.replace("WC",$l),Xu=/(WCOD+)?/.source.replace("WCOD",Vu),Yu=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",$l),qu=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",$l),Zu=new RegExp("^"+Wu+Xu+Yu+qu+"$"),Ju=["material","materials","bones","map"],vl=class{constructor(e,t,i){let s=i||Pt.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let i=this._targetGroup.nCachedObjects_,s=this._bindings[i];s!==void 0&&s.getValue(e,t)}setValue(e,t){let i=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=i.length;s!==r;++s)i[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].unbind()}},Pt=class n{constructor(e,t,i){this.path=t,this.parsedPath=i||n.parseTrackName(t),this.node=n.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,i){return e&&e.isAnimationObjectGroup?new n.Composite(e,t,i):new n(e,t,i)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(zu,"")}static parseTrackName(e){let t=Zu.exec(e);if(t===null)throw new Error("PropertyBinding: Cannot parse trackName: "+e);let i={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=i.nodeName&&i.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=i.nodeName.substring(s+1);Ju.indexOf(r)!==-1&&(i.nodeName=i.nodeName.substring(0,s),i.objectName=r)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+e);return i}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let i=e.skeleton.getBoneByName(t);if(i!==void 0)return i}if(e.children){let i=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===t||a.uuid===t)return a;let c=i(a.children);if(c)return c}return null},s=i(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)e[t++]=i[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,i=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=n.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let l=t.objectIndex;switch(i){case"materials":if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===l){l=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[i]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[i]}if(l!==void 0){if(e[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[l]}}let o=e[s];if(o===void 0){let l=t.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?a=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Pt.Composite=vl;Pt.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Pt.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Pt.prototype.GetterByBindingType=[Pt.prototype._getValue_direct,Pt.prototype._getValue_array,Pt.prototype._getValue_arrayElement,Pt.prototype._getValue_toArray];Pt.prototype.SetterByBindingTypeAndVersioning=[[Pt.prototype._setValue_direct,Pt.prototype._setValue_direct_setNeedsUpdate,Pt.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Pt.prototype._setValue_array,Pt.prototype._setValue_array_setNeedsUpdate,Pt.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Pt.prototype._setValue_arrayElement,Pt.prototype._setValue_arrayElement_setNeedsUpdate,Pt.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Pt.prototype._setValue_fromArray,Pt.prototype._setValue_fromArray_setNeedsUpdate,Pt.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Ag=new Float32Array(1);var Qc=new yt,yr=class{constructor(e,t,i=0,s=1/0){this.ray=new Wi(e,t),this.near=i,this.far=s,this.camera=null,this.layers=new vs,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,(t.near+t.far)/(t.near-t.far)).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):console.error("THREE.Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Qc.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Qc),this}intersectObject(e,t=!0,i=[]){return bl(e,this,i,t),i.sort(jc),i}intersectObjects(e,t=!0,i=[]){for(let s=0,r=e.length;s<r;s++)bl(e[s],this,i,t);return i.sort(jc),i}};function jc(n,e){return n.distance-e.distance}function bl(n,e,t,i){let s=!0;if(n.layers.test(e.layers)&&n.raycast(e,t)===!1&&(s=!1),s===!0&&i===!0){let r=n.children;for(let o=0,a=r.length;o<a;o++)bl(r[o],e,t,!0)}}var Ps=class extends xo{constructor(e=10,t=10,i=4473924,s=8947848){i=new ke(i),s=new ke(s);let r=t/2,o=e/t,a=e/2,c=[],l=[];for(let f=0,E=0,p=-a;f<=t;f++,p+=o){c.push(-a,0,p,a,0,p),c.push(p,0,-a,p,0,a);let m=f===r?i:s;m.toArray(l,E),E+=3,m.toArray(l,E),E+=3,m.toArray(l,E),E+=3,m.toArray(l,E),E+=3}let h=new Ut;h.setAttribute("position",new ut(c,3)),h.setAttribute("color",new ut(l,3));let d=new ar({vertexColors:!0,toneMapped:!1});super(h,d),this.type="GridHelper"}dispose(){this.geometry.dispose(),this.material.dispose()}};function Ql(n,e,t,i){let s=Ku(i);switch(t){case Gl:return n*e;case Fl:return n*e;case Nl:return n*e*2;case kl:return n*e/s.components*s.byteLength;case jo:return n*e/s.components*s.byteLength;case Ol:return n*e*2/s.components*s.byteLength;case ea:return n*e*2/s.components*s.byteLength;case Ul:return n*e*3/s.components*s.byteLength;case gn:return n*e*4/s.components*s.byteLength;case ta:return n*e*4/s.components*s.byteLength;case wr:case _r:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case Sr:case vr:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case ia:case ra:return Math.max(n,16)*Math.max(e,8)/4;case na:case sa:return Math.max(n,8)*Math.max(e,8)/2;case oa:case aa:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case la:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case ca:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case ha:return Math.floor((n+4)/5)*Math.floor((e+3)/4)*16;case da:return Math.floor((n+4)/5)*Math.floor((e+4)/5)*16;case ua:return Math.floor((n+5)/6)*Math.floor((e+4)/5)*16;case fa:return Math.floor((n+5)/6)*Math.floor((e+5)/6)*16;case pa:return Math.floor((n+7)/8)*Math.floor((e+4)/5)*16;case ma:return Math.floor((n+7)/8)*Math.floor((e+5)/6)*16;case Ea:return Math.floor((n+7)/8)*Math.floor((e+7)/8)*16;case ga:return Math.floor((n+9)/10)*Math.floor((e+4)/5)*16;case Ma:return Math.floor((n+9)/10)*Math.floor((e+5)/6)*16;case ya:return Math.floor((n+9)/10)*Math.floor((e+7)/8)*16;case xa:return Math.floor((n+9)/10)*Math.floor((e+9)/10)*16;case Ta:return Math.floor((n+11)/12)*Math.floor((e+9)/10)*16;case wa:return Math.floor((n+11)/12)*Math.floor((e+11)/12)*16;case br:case _a:case Sa:return Math.ceil(n/4)*Math.ceil(e/4)*16;case zl:case va:return Math.ceil(n/4)*Math.ceil(e/4)*8;case ba:case Ra:return Math.ceil(n/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function Ku(n){switch(n){case Xn:case Dl:return{byteLength:1,components:1};case Is:case Ll:case Ai:return{byteLength:2,components:1};case $o:case Qo:return{byteLength:2,components:4};case Ci:case Ko:case Yn:return{byteLength:4,components:1};case Bl:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${n}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"175"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="175");function pd(){let n=null,e=!1,t=null,i=null;function s(r,o){t(r,o),i=n.requestAnimationFrame(s)}return{start:function(){e!==!0&&t!==null&&(i=n.requestAnimationFrame(s),e=!0)},stop:function(){n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){n=r}}}function Qu(n){let e=new WeakMap;function t(a,c){let l=a.array,h=a.usage,d=l.byteLength,f=n.createBuffer();n.bindBuffer(c,f),n.bufferData(c,l,h),a.onUploadCallback();let E;if(l instanceof Float32Array)E=n.FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?E=n.HALF_FLOAT:E=n.UNSIGNED_SHORT;else if(l instanceof Int16Array)E=n.SHORT;else if(l instanceof Uint32Array)E=n.UNSIGNED_INT;else if(l instanceof Int32Array)E=n.INT;else if(l instanceof Int8Array)E=n.BYTE;else if(l instanceof Uint8Array)E=n.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)E=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:E,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:d}}function i(a,c,l){let h=c.array,d=c.updateRanges;if(n.bindBuffer(l,a),d.length===0)n.bufferSubData(l,0,h);else{d.sort((E,p)=>E.start-p.start);let f=0;for(let E=1;E<d.length;E++){let p=d[f],m=d[E];m.start<=p.start+p.count+1?p.count=Math.max(p.count,m.start+m.count-p.start):(++f,d[f]=m)}d.length=f+1;for(let E=0,p=d.length;E<p;E++){let m=d[E];n.bufferSubData(l,m.start*h.BYTES_PER_ELEMENT,h,m.start,m.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let c=e.get(a);c&&(n.deleteBuffer(c.buffer),e.delete(a))}function o(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=e.get(a);(!h||h.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let l=e.get(a);if(l===void 0)e.set(a,t(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(l.buffer,a,c),l.version=a.version}}return{get:s,remove:r,update:o}}var ju=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,ef=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,tf=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,nf=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,sf=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,rf=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,of=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,af=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,lf=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,cf=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,hf=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,df=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,uf=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,ff=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,pf=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,mf=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Ef=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,gf=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Mf=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,yf=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,xf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Tf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,wf=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,_f=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Sf=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,vf=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,bf=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Rf=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Cf=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Af=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Hf="gl_FragColor = linearToOutputTexel( gl_FragColor );",Pf=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,If=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,Df=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Lf=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Bf=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Gf=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Uf=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Ff=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Nf=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,kf=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Of=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,zf=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Vf=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Wf=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Xf=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,Yf=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,qf=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Zf=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Jf=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Kf=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,$f=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Qf=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,jf=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,ep=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,tp=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,np=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,ip=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,sp=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,rp=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,op=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,ap=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,lp=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,cp=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,hp=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,dp=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,up=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,fp=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,pp=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,mp=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Ep=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,gp=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Mp=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,yp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,xp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Tp=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,wp=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,_p=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Sp=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,vp=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,bp=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Rp=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Cp=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Ap=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Hp=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Pp=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Ip=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Dp=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Lp=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Bp=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,Gp=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Up=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Fp=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Np=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,kp=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Op=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,zp=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Vp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Wp=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Xp=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Yp=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,qp=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Zp=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Jp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Kp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,$p=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Qp=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,jp=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,e0=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,t0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,n0=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,i0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,s0=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,r0=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,o0=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,a0=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,l0=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,c0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,h0=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,d0=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,u0=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,f0=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,p0=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,m0=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,E0=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,g0=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,M0=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,y0=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,x0=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,T0=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,w0=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,_0=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,S0=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,v0=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,b0=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,R0=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,C0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,A0=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,H0=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,P0=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,I0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,ct={alphahash_fragment:ju,alphahash_pars_fragment:ef,alphamap_fragment:tf,alphamap_pars_fragment:nf,alphatest_fragment:sf,alphatest_pars_fragment:rf,aomap_fragment:of,aomap_pars_fragment:af,batching_pars_vertex:lf,batching_vertex:cf,begin_vertex:hf,beginnormal_vertex:df,bsdfs:uf,iridescence_fragment:ff,bumpmap_pars_fragment:pf,clipping_planes_fragment:mf,clipping_planes_pars_fragment:Ef,clipping_planes_pars_vertex:gf,clipping_planes_vertex:Mf,color_fragment:yf,color_pars_fragment:xf,color_pars_vertex:Tf,color_vertex:wf,common:_f,cube_uv_reflection_fragment:Sf,defaultnormal_vertex:vf,displacementmap_pars_vertex:bf,displacementmap_vertex:Rf,emissivemap_fragment:Cf,emissivemap_pars_fragment:Af,colorspace_fragment:Hf,colorspace_pars_fragment:Pf,envmap_fragment:If,envmap_common_pars_fragment:Df,envmap_pars_fragment:Lf,envmap_pars_vertex:Bf,envmap_physical_pars_fragment:Yf,envmap_vertex:Gf,fog_vertex:Uf,fog_pars_vertex:Ff,fog_fragment:Nf,fog_pars_fragment:kf,gradientmap_pars_fragment:Of,lightmap_pars_fragment:zf,lights_lambert_fragment:Vf,lights_lambert_pars_fragment:Wf,lights_pars_begin:Xf,lights_toon_fragment:qf,lights_toon_pars_fragment:Zf,lights_phong_fragment:Jf,lights_phong_pars_fragment:Kf,lights_physical_fragment:$f,lights_physical_pars_fragment:Qf,lights_fragment_begin:jf,lights_fragment_maps:ep,lights_fragment_end:tp,logdepthbuf_fragment:np,logdepthbuf_pars_fragment:ip,logdepthbuf_pars_vertex:sp,logdepthbuf_vertex:rp,map_fragment:op,map_pars_fragment:ap,map_particle_fragment:lp,map_particle_pars_fragment:cp,metalnessmap_fragment:hp,metalnessmap_pars_fragment:dp,morphinstance_vertex:up,morphcolor_vertex:fp,morphnormal_vertex:pp,morphtarget_pars_vertex:mp,morphtarget_vertex:Ep,normal_fragment_begin:gp,normal_fragment_maps:Mp,normal_pars_fragment:yp,normal_pars_vertex:xp,normal_vertex:Tp,normalmap_pars_fragment:wp,clearcoat_normal_fragment_begin:_p,clearcoat_normal_fragment_maps:Sp,clearcoat_pars_fragment:vp,iridescence_pars_fragment:bp,opaque_fragment:Rp,packing:Cp,premultiplied_alpha_fragment:Ap,project_vertex:Hp,dithering_fragment:Pp,dithering_pars_fragment:Ip,roughnessmap_fragment:Dp,roughnessmap_pars_fragment:Lp,shadowmap_pars_fragment:Bp,shadowmap_pars_vertex:Gp,shadowmap_vertex:Up,shadowmask_pars_fragment:Fp,skinbase_vertex:Np,skinning_pars_vertex:kp,skinning_vertex:Op,skinnormal_vertex:zp,specularmap_fragment:Vp,specularmap_pars_fragment:Wp,tonemapping_fragment:Xp,tonemapping_pars_fragment:Yp,transmission_fragment:qp,transmission_pars_fragment:Zp,uv_pars_fragment:Jp,uv_pars_vertex:Kp,uv_vertex:$p,worldpos_vertex:Qp,background_vert:jp,background_frag:e0,backgroundCube_vert:t0,backgroundCube_frag:n0,cube_vert:i0,cube_frag:s0,depth_vert:r0,depth_frag:o0,distanceRGBA_vert:a0,distanceRGBA_frag:l0,equirect_vert:c0,equirect_frag:h0,linedashed_vert:d0,linedashed_frag:u0,meshbasic_vert:f0,meshbasic_frag:p0,meshlambert_vert:m0,meshlambert_frag:E0,meshmatcap_vert:g0,meshmatcap_frag:M0,meshnormal_vert:y0,meshnormal_frag:x0,meshphong_vert:T0,meshphong_frag:w0,meshphysical_vert:_0,meshphysical_frag:S0,meshtoon_vert:v0,meshtoon_frag:b0,points_vert:R0,points_frag:C0,shadow_vert:A0,shadow_frag:H0,sprite_vert:P0,sprite_frag:I0},ze={common:{diffuse:{value:new ke(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new at},alphaMap:{value:null},alphaMapTransform:{value:new at},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new at}},envmap:{envMap:{value:null},envMapRotation:{value:new at},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new at}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new at}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new at},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new at},normalScale:{value:new Ge(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new at},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new at}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new at}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new at}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new ke(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new ke(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new at},alphaTest:{value:0},uvTransform:{value:new at}},sprite:{diffuse:{value:new ke(16777215)},opacity:{value:1},center:{value:new Ge(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new at},alphaMap:{value:null},alphaMapTransform:{value:new at},alphaTest:{value:0}}},qn={basic:{uniforms:on([ze.common,ze.specularmap,ze.envmap,ze.aomap,ze.lightmap,ze.fog]),vertexShader:ct.meshbasic_vert,fragmentShader:ct.meshbasic_frag},lambert:{uniforms:on([ze.common,ze.specularmap,ze.envmap,ze.aomap,ze.lightmap,ze.emissivemap,ze.bumpmap,ze.normalmap,ze.displacementmap,ze.fog,ze.lights,{emissive:{value:new ke(0)}}]),vertexShader:ct.meshlambert_vert,fragmentShader:ct.meshlambert_frag},phong:{uniforms:on([ze.common,ze.specularmap,ze.envmap,ze.aomap,ze.lightmap,ze.emissivemap,ze.bumpmap,ze.normalmap,ze.displacementmap,ze.fog,ze.lights,{emissive:{value:new ke(0)},specular:{value:new ke(1118481)},shininess:{value:30}}]),vertexShader:ct.meshphong_vert,fragmentShader:ct.meshphong_frag},standard:{uniforms:on([ze.common,ze.envmap,ze.aomap,ze.lightmap,ze.emissivemap,ze.bumpmap,ze.normalmap,ze.displacementmap,ze.roughnessmap,ze.metalnessmap,ze.fog,ze.lights,{emissive:{value:new ke(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ct.meshphysical_vert,fragmentShader:ct.meshphysical_frag},toon:{uniforms:on([ze.common,ze.aomap,ze.lightmap,ze.emissivemap,ze.bumpmap,ze.normalmap,ze.displacementmap,ze.gradientmap,ze.fog,ze.lights,{emissive:{value:new ke(0)}}]),vertexShader:ct.meshtoon_vert,fragmentShader:ct.meshtoon_frag},matcap:{uniforms:on([ze.common,ze.bumpmap,ze.normalmap,ze.displacementmap,ze.fog,{matcap:{value:null}}]),vertexShader:ct.meshmatcap_vert,fragmentShader:ct.meshmatcap_frag},points:{uniforms:on([ze.points,ze.fog]),vertexShader:ct.points_vert,fragmentShader:ct.points_frag},dashed:{uniforms:on([ze.common,ze.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ct.linedashed_vert,fragmentShader:ct.linedashed_frag},depth:{uniforms:on([ze.common,ze.displacementmap]),vertexShader:ct.depth_vert,fragmentShader:ct.depth_frag},normal:{uniforms:on([ze.common,ze.bumpmap,ze.normalmap,ze.displacementmap,{opacity:{value:1}}]),vertexShader:ct.meshnormal_vert,fragmentShader:ct.meshnormal_frag},sprite:{uniforms:on([ze.sprite,ze.fog]),vertexShader:ct.sprite_vert,fragmentShader:ct.sprite_frag},background:{uniforms:{uvTransform:{value:new at},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ct.background_vert,fragmentShader:ct.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new at}},vertexShader:ct.backgroundCube_vert,fragmentShader:ct.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ct.cube_vert,fragmentShader:ct.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ct.equirect_vert,fragmentShader:ct.equirect_frag},distanceRGBA:{uniforms:on([ze.common,ze.displacementmap,{referencePosition:{value:new D},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ct.distanceRGBA_vert,fragmentShader:ct.distanceRGBA_frag},shadow:{uniforms:on([ze.lights,ze.fog,{color:{value:new ke(0)},opacity:{value:1}}]),vertexShader:ct.shadow_vert,fragmentShader:ct.shadow_frag}};qn.physical={uniforms:on([qn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new at},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new at},clearcoatNormalScale:{value:new Ge(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new at},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new at},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new at},sheen:{value:0},sheenColor:{value:new ke(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new at},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new at},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new at},transmissionSamplerSize:{value:new Ge},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new at},attenuationDistance:{value:0},attenuationColor:{value:new ke(0)},specularColor:{value:new ke(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new at},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new at},anisotropyVector:{value:new Ge},anisotropyMap:{value:null},anisotropyMapTransform:{value:new at}}]),vertexShader:ct.meshphysical_vert,fragmentShader:ct.meshphysical_frag};var Aa={r:0,b:0,g:0},es=new hn,D0=new yt;function L0(n,e,t,i,s,r,o){let a=new ke(0),c=r===!0?0:1,l,h,d=null,f=0,E=null;function p(w){let y=w.isScene===!0?w.background:null;return y&&y.isTexture&&(y=(w.backgroundBlurriness>0?t:e).get(y)),y}function m(w){let y=!1,b=p(w);b===null?u(a,c):b&&b.isColor&&(u(b,1),y=!0);let v=n.xr.getEnvironmentBlendMode();v==="additive"?i.buffers.color.setClear(0,0,0,1,o):v==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,o),(n.autoClear||y)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function M(w,y){let b=p(y);b&&(b.isCubeTexture||b.mapping===xr)?(h===void 0&&(h=new g(new X(1,1,1),new Qt({name:"BackgroundCubeMaterial",uniforms:ji(qn.backgroundCube.uniforms),vertexShader:qn.backgroundCube.vertexShader,fragmentShader:qn.backgroundCube.fragmentShader,side:en,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(v,R,C){this.matrixWorld.copyPosition(C.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),es.copy(y.backgroundRotation),es.x*=-1,es.y*=-1,es.z*=-1,b.isCubeTexture&&b.isRenderTargetTexture===!1&&(es.y*=-1,es.z*=-1),h.material.uniforms.envMap.value=b,h.material.uniforms.flipEnvMap.value=b.isCubeTexture&&b.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=y.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(D0.makeRotationFromEuler(es)),h.material.toneMapped=_t.getTransfer(b.colorSpace)!==Rt,(d!==b||f!==b.version||E!==n.toneMapping)&&(h.material.needsUpdate=!0,d=b,f=b.version,E=n.toneMapping),h.layers.enableAll(),w.unshift(h,h.geometry,h.material,0,0,null)):b&&b.isTexture&&(l===void 0&&(l=new g(new rt(2,2),new Qt({name:"BackgroundMaterial",uniforms:ji(qn.background.uniforms),vertexShader:qn.background.vertexShader,fragmentShader:qn.background.fragmentShader,side:ni,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=b,l.material.uniforms.backgroundIntensity.value=y.backgroundIntensity,l.material.toneMapped=_t.getTransfer(b.colorSpace)!==Rt,b.matrixAutoUpdate===!0&&b.updateMatrix(),l.material.uniforms.uvTransform.value.copy(b.matrix),(d!==b||f!==b.version||E!==n.toneMapping)&&(l.material.needsUpdate=!0,d=b,f=b.version,E=n.toneMapping),l.layers.enableAll(),w.unshift(l,l.geometry,l.material,0,0,null))}function u(w,y){w.getRGB(Aa,Zl(n)),i.buffers.color.setClear(Aa.r,Aa.g,Aa.b,y,o)}function T(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(w,y=1){a.set(w),c=y,u(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(w){c=w,u(a,c)},render:m,addToRenderList:M,dispose:T}}function B0(n,e){let t=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},s=f(null),r=s,o=!1;function a(x,I,G,F,k){let q=!1,W=d(F,G,I);r!==W&&(r=W,l(r.object)),q=E(x,F,G,k),q&&p(x,F,G,k),k!==null&&e.update(k,n.ELEMENT_ARRAY_BUFFER),(q||o)&&(o=!1,y(x,I,G,F),k!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.get(k).buffer))}function c(){return n.createVertexArray()}function l(x){return n.bindVertexArray(x)}function h(x){return n.deleteVertexArray(x)}function d(x,I,G){let F=G.wireframe===!0,k=i[x.id];k===void 0&&(k={},i[x.id]=k);let q=k[I.id];q===void 0&&(q={},k[I.id]=q);let W=q[F];return W===void 0&&(W=f(c()),q[F]=W),W}function f(x){let I=[],G=[],F=[];for(let k=0;k<t;k++)I[k]=0,G[k]=0,F[k]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:I,enabledAttributes:G,attributeDivisors:F,object:x,attributes:{},index:null}}function E(x,I,G,F){let k=r.attributes,q=I.attributes,W=0,se=G.getAttributes();for(let O in se)if(se[O].location>=0){let ee=k[O],be=q[O];if(be===void 0&&(O==="instanceMatrix"&&x.instanceMatrix&&(be=x.instanceMatrix),O==="instanceColor"&&x.instanceColor&&(be=x.instanceColor)),ee===void 0||ee.attribute!==be||be&&ee.data!==be.data)return!0;W++}return r.attributesNum!==W||r.index!==F}function p(x,I,G,F){let k={},q=I.attributes,W=0,se=G.getAttributes();for(let O in se)if(se[O].location>=0){let ee=q[O];ee===void 0&&(O==="instanceMatrix"&&x.instanceMatrix&&(ee=x.instanceMatrix),O==="instanceColor"&&x.instanceColor&&(ee=x.instanceColor));let be={};be.attribute=ee,ee&&ee.data&&(be.data=ee.data),k[O]=be,W++}r.attributes=k,r.attributesNum=W,r.index=F}function m(){let x=r.newAttributes;for(let I=0,G=x.length;I<G;I++)x[I]=0}function M(x){u(x,0)}function u(x,I){let G=r.newAttributes,F=r.enabledAttributes,k=r.attributeDivisors;G[x]=1,F[x]===0&&(n.enableVertexAttribArray(x),F[x]=1),k[x]!==I&&(n.vertexAttribDivisor(x,I),k[x]=I)}function T(){let x=r.newAttributes,I=r.enabledAttributes;for(let G=0,F=I.length;G<F;G++)I[G]!==x[G]&&(n.disableVertexAttribArray(G),I[G]=0)}function w(x,I,G,F,k,q,W){W===!0?n.vertexAttribIPointer(x,I,G,k,q):n.vertexAttribPointer(x,I,G,F,k,q)}function y(x,I,G,F){m();let k=F.attributes,q=G.getAttributes(),W=I.defaultAttributeValues;for(let se in q){let O=q[se];if(O.location>=0){let re=k[se];if(re===void 0&&(se==="instanceMatrix"&&x.instanceMatrix&&(re=x.instanceMatrix),se==="instanceColor"&&x.instanceColor&&(re=x.instanceColor)),re!==void 0){let ee=re.normalized,be=re.itemSize,ce=e.get(re);if(ce===void 0)continue;let fe=ce.buffer,$=ce.type,Ee=ce.bytesPerElement,Ae=$===n.INT||$===n.UNSIGNED_INT||re.gpuType===Ko;if(re.isInterleavedBufferAttribute){let ye=re.data,J=ye.stride,ge=re.offset;if(ye.isInstancedInterleavedBuffer){for(let j=0;j<O.locationSize;j++)u(O.location+j,ye.meshPerAttribute);x.isInstancedMesh!==!0&&F._maxInstanceCount===void 0&&(F._maxInstanceCount=ye.meshPerAttribute*ye.count)}else for(let j=0;j<O.locationSize;j++)M(O.location+j);n.bindBuffer(n.ARRAY_BUFFER,fe);for(let j=0;j<O.locationSize;j++)w(O.location+j,be/O.locationSize,$,ee,J*Ee,(ge+be/O.locationSize*j)*Ee,Ae)}else{if(re.isInstancedBufferAttribute){for(let ye=0;ye<O.locationSize;ye++)u(O.location+ye,re.meshPerAttribute);x.isInstancedMesh!==!0&&F._maxInstanceCount===void 0&&(F._maxInstanceCount=re.meshPerAttribute*re.count)}else for(let ye=0;ye<O.locationSize;ye++)M(O.location+ye);n.bindBuffer(n.ARRAY_BUFFER,fe);for(let ye=0;ye<O.locationSize;ye++)w(O.location+ye,be/O.locationSize,$,ee,be*Ee,be/O.locationSize*ye*Ee,Ae)}}else if(W!==void 0){let ee=W[se];if(ee!==void 0)switch(ee.length){case 2:n.vertexAttrib2fv(O.location,ee);break;case 3:n.vertexAttrib3fv(O.location,ee);break;case 4:n.vertexAttrib4fv(O.location,ee);break;default:n.vertexAttrib1fv(O.location,ee)}}}}T()}function b(){C();for(let x in i){let I=i[x];for(let G in I){let F=I[G];for(let k in F)h(F[k].object),delete F[k];delete I[G]}delete i[x]}}function v(x){if(i[x.id]===void 0)return;let I=i[x.id];for(let G in I){let F=I[G];for(let k in F)h(F[k].object),delete F[k];delete I[G]}delete i[x.id]}function R(x){for(let I in i){let G=i[I];if(G[x.id]===void 0)continue;let F=G[x.id];for(let k in F)h(F[k].object),delete F[k];delete G[x.id]}}function C(){_(),o=!0,r!==s&&(r=s,l(r.object))}function _(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:C,resetDefaultState:_,dispose:b,releaseStatesOfGeometry:v,releaseStatesOfProgram:R,initAttributes:m,enableAttribute:M,disableUnusedAttributes:T}}function G0(n,e,t){let i;function s(l){i=l}function r(l,h){n.drawArrays(i,l,h),t.update(h,i,1)}function o(l,h,d){d!==0&&(n.drawArraysInstanced(i,l,h,d),t.update(h,i,d))}function a(l,h,d){if(d===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,h,0,d);let E=0;for(let p=0;p<d;p++)E+=h[p];t.update(E,i,1)}function c(l,h,d,f){if(d===0)return;let E=e.get("WEBGL_multi_draw");if(E===null)for(let p=0;p<l.length;p++)o(l[p],h[p],f[p]);else{E.multiDrawArraysInstancedWEBGL(i,l,0,h,0,f,0,d);let p=0;for(let m=0;m<d;m++)p+=h[m]*f[m];t.update(p,i,1)}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function U0(n,e,t,i){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let R=e.get("EXT_texture_filter_anisotropic");s=n.getParameter(R.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(R){return!(R!==gn&&i.convert(R)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(R){let C=R===Ai&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(R!==Xn&&i.convert(R)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&R!==Yn&&!C)}function c(R){if(R==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";R="mediump"}return R==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=t.precision!==void 0?t.precision:"highp",h=c(l);h!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let d=t.logarithmicDepthBuffer===!0,f=t.reverseDepthBuffer===!0&&e.has("EXT_clip_control"),E=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),p=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),m=n.getParameter(n.MAX_TEXTURE_SIZE),M=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),u=n.getParameter(n.MAX_VERTEX_ATTRIBS),T=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),w=n.getParameter(n.MAX_VARYING_VECTORS),y=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),b=p>0,v=n.getParameter(n.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:d,reverseDepthBuffer:f,maxTextures:E,maxVertexTextures:p,maxTextureSize:m,maxCubemapSize:M,maxAttributes:u,maxVertexUniforms:T,maxVaryings:w,maxFragmentUniforms:y,vertexTextures:b,maxSamples:v}}function F0(n){let e=this,t=null,i=0,s=!1,r=!1,o=new Rn,a=new at,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(d,f){let E=d.length!==0||f||i!==0||s;return s=f,i=d.length,E},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,f){t=h(d,f,0)},this.setState=function(d,f,E){let p=d.clippingPlanes,m=d.clipIntersection,M=d.clipShadows,u=n.get(d);if(!s||p===null||p.length===0||r&&!M)r?h(null):l();else{let T=r?0:i,w=T*4,y=u.clippingState||null;c.value=y,y=h(p,f,w,E);for(let b=0;b!==w;++b)y[b]=t[b];u.clippingState=y,this.numIntersection=m?this.numPlanes:0,this.numPlanes+=T}};function l(){c.value!==t&&(c.value=t,c.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0}function h(d,f,E,p){let m=d!==null?d.length:0,M=null;if(m!==0){if(M=c.value,p!==!0||M===null){let u=E+m*4,T=f.matrixWorldInverse;a.getNormalMatrix(T),(M===null||M.length<u)&&(M=new Float32Array(u));for(let w=0,y=E;w!==m;++w,y+=4)o.copy(d[w]).applyMatrix4(T,a),o.normal.toArray(M,y),M[y+3]=o.constant}c.value=M,c.needsUpdate=!0}return e.numPlanes=m,e.numIntersection=0,M}}function N0(n){let e=new WeakMap;function t(o,a){return a===qo?o.mapping=$i:a===Zo&&(o.mapping=Qi),o}function i(o){if(o&&o.isTexture){let a=o.mapping;if(a===qo||a===Zo)if(e.has(o)){let c=e.get(o).texture;return t(c,o.mapping)}else{let c=o.image;if(c&&c.height>0){let l=new Eo(c.height);return l.fromEquirectangularTexture(n,o),e.set(o,l),o.addEventListener("dispose",s),t(l.texture,o.mapping)}else return null}}return o}function s(o){let a=o.target;a.removeEventListener("dispose",s);let c=e.get(a);c!==void 0&&(e.delete(a),c.dispose())}function r(){e=new WeakMap}return{get:i,dispose:r}}var Us=4,Xh=[.125,.215,.35,.446,.526,.582],is=20,jl=new Ki,Yh=new ke,ec=null,tc=0,nc=0,ic=!1,ns=(1+Math.sqrt(5))/2,Gs=1/ns,qh=[new D(-ns,Gs,0),new D(ns,Gs,0),new D(-Gs,0,ns),new D(Gs,0,ns),new D(0,ns,-Gs),new D(0,ns,Gs),new D(-1,1,-1),new D(1,1,-1),new D(-1,1,1),new D(1,1,1)],k0=new D,Ia=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,i=.1,s=100,r={}){let{size:o=256,position:a=k0}=r;ec=this._renderer.getRenderTarget(),tc=this._renderer.getActiveCubeFace(),nc=this._renderer.getActiveMipmapLevel(),ic=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);let c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(e,i,s,c,a),t>0&&this._blur(c,0,0,t),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Kh(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Jh(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(ec,tc,nc),this._renderer.xr.enabled=ic,e.scissorTest=!1,Ha(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===$i||e.mapping===Qi?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),ec=this._renderer.getRenderTarget(),tc=this._renderer.getActiveCubeFace(),nc=this._renderer.getActiveMipmapLevel(),ic=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=t||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,i={magFilter:Gn,minFilter:Gn,generateMipmaps:!1,type:Ai,format:gn,colorSpace:zi,depthBuffer:!1},s=Zh(e,t,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Zh(e,t,i);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=O0(r)),this._blurMaterial=z0(r,e,t)}return s}_compileMaterial(e){let t=new g(this._lodPlanes[0],e);this._renderer.compile(t,jl)}_sceneToCubeUV(e,t,i,s,r){let c=new Bt(90,1,t,i),l=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],d=this._renderer,f=d.autoClear,E=d.toneMapping;d.getClearColor(Yh),d.toneMapping=oi,d.autoClear=!1;let p=new De({name:"PMREM.Background",side:en,depthWrite:!1,depthTest:!1}),m=new g(new X,p),M=!1,u=e.background;u?u.isColor&&(p.color.copy(u),e.background=null,M=!0):(p.color.copy(Yh),M=!0);for(let T=0;T<6;T++){let w=T%3;w===0?(c.up.set(0,l[T],0),c.position.set(r.x,r.y,r.z),c.lookAt(r.x+h[T],r.y,r.z)):w===1?(c.up.set(0,0,l[T]),c.position.set(r.x,r.y,r.z),c.lookAt(r.x,r.y+h[T],r.z)):(c.up.set(0,l[T],0),c.position.set(r.x,r.y,r.z),c.lookAt(r.x,r.y,r.z+h[T]));let y=this._cubeSize;Ha(s,w*y,T>2?y:0,y,y),d.setRenderTarget(s),M&&d.render(m,c),d.render(e,c)}m.geometry.dispose(),m.material.dispose(),d.toneMapping=E,d.autoClear=f,e.background=u}_textureToCubeUV(e,t){let i=this._renderer,s=e.mapping===$i||e.mapping===Qi;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Kh()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Jh());let r=s?this._cubemapMaterial:this._equirectMaterial,o=new g(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=e;let c=this._cubeSize;Ha(t,0,0,3*c,2*c),i.setRenderTarget(t),i.render(o,jl)}_applyPMREM(e){let t=this._renderer,i=t.autoClear;t.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=qh[(s-r-1)%qh.length];this._blur(e,r-1,r,o,a)}t.autoClear=i}_blur(e,t,i,s,r){let o=this._pingPongRenderTarget;this._halfBlur(e,o,t,i,s,"latitudinal",r),this._halfBlur(o,e,i,i,s,"longitudinal",r)}_halfBlur(e,t,i,s,r,o,a){let c=this._renderer,l=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,d=new g(this._lodPlanes[s],l),f=l.uniforms,E=this._sizeLods[i]-1,p=isFinite(r)?Math.PI/(2*E):2*Math.PI/(2*is-1),m=r/p,M=isFinite(r)?1+Math.floor(h*m):is;M>is&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${M} samples when the maximum is set to ${is}`);let u=[],T=0;for(let R=0;R<is;++R){let C=R/m,_=Math.exp(-C*C/2);u.push(_),R===0?T+=_:R<M&&(T+=2*_)}for(let R=0;R<u.length;R++)u[R]=u[R]/T;f.envMap.value=e.texture,f.samples.value=M,f.weights.value=u,f.latitudinal.value=o==="latitudinal",a&&(f.poleAxis.value=a);let{_lodMax:w}=this;f.dTheta.value=p,f.mipInt.value=w-i;let y=this._sizeLods[s],b=3*y*(s>w-Us?s-w+Us:0),v=4*(this._cubeSize-y);Ha(t,b,v,3*y,2*y),c.setRenderTarget(t),c.render(d,jl)}};function O0(n){let e=[],t=[],i=[],s=n,r=n-Us+1+Xh.length;for(let o=0;o<r;o++){let a=Math.pow(2,s);t.push(a);let c=1/a;o>n-Us?c=Xh[o-n+Us-1]:o===0&&(c=0),i.push(c);let l=1/(a-2),h=-l,d=1+l,f=[h,h,d,h,d,d,h,h,d,d,h,d],E=6,p=6,m=3,M=2,u=1,T=new Float32Array(m*p*E),w=new Float32Array(M*p*E),y=new Float32Array(u*p*E);for(let v=0;v<E;v++){let R=v%3*2/3-1,C=v>2?0:-1,_=[R,C,0,R+2/3,C,0,R+2/3,C+1,0,R,C,0,R+2/3,C+1,0,R,C+1,0];T.set(_,m*p*v),w.set(f,M*p*v);let x=[v,v,v,v,v,v];y.set(x,u*p*v)}let b=new Ut;b.setAttribute("position",new $t(T,m)),b.setAttribute("uv",new $t(w,M)),b.setAttribute("faceIndex",new $t(y,u)),e.push(b),s>Us&&s--}return{lodPlanes:e,sizeLods:t,sigmas:i}}function Zh(n,e,t){let i=new Cn(n,e,t);return i.texture.mapping=xr,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Ha(n,e,t,i,s){n.viewport.set(e,t,i,s),n.scissor.set(e,t,i,s)}function z0(n,e,t){let i=new Float32Array(is),s=new D(0,1,0);return new Qt({name:"SphericalGaussianBlur",defines:{n:is,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${n}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:fc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:ri,depthTest:!1,depthWrite:!1})}function Jh(){return new Qt({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:fc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:ri,depthTest:!1,depthWrite:!1})}function Kh(){return new Qt({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:fc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:ri,depthTest:!1,depthWrite:!1})}function fc(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function V0(n){let e=new WeakMap,t=null;function i(a){if(a&&a.isTexture){let c=a.mapping,l=c===qo||c===Zo,h=c===$i||c===Qi;if(l||h){let d=e.get(a),f=d!==void 0?d.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==f)return t===null&&(t=new Ia(n)),d=l?t.fromEquirectangular(a,d):t.fromCubemap(a,d),d.texture.pmremVersion=a.pmremVersion,e.set(a,d),d.texture;if(d!==void 0)return d.texture;{let E=a.image;return l&&E&&E.height>0||h&&E&&s(E)?(t===null&&(t=new Ia(n)),d=l?t.fromEquirectangular(a):t.fromCubemap(a),d.texture.pmremVersion=a.pmremVersion,e.set(a,d),a.addEventListener("dispose",r),d.texture):null}}}return a}function s(a){let c=0,l=6;for(let h=0;h<l;h++)a[h]!==void 0&&c++;return c===l}function r(a){let c=a.target;c.removeEventListener("dispose",r);let l=e.get(c);l!==void 0&&(e.delete(c),l.dispose())}function o(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:i,dispose:o}}function W0(n){let e={};function t(i){if(e[i]!==void 0)return e[i];let s;switch(i){case"WEBGL_depth_texture":s=n.getExtension("WEBGL_depth_texture")||n.getExtension("MOZ_WEBGL_depth_texture")||n.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=n.getExtension("EXT_texture_filter_anisotropic")||n.getExtension("MOZ_EXT_texture_filter_anisotropic")||n.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=n.getExtension("WEBGL_compressed_texture_s3tc")||n.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=n.getExtension("WEBGL_compressed_texture_pvrtc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=n.getExtension(i)}return e[i]=s,s}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){let s=t(i);return s===null&&Cr("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function X0(n,e,t,i){let s={},r=new WeakMap;function o(d){let f=d.target;f.index!==null&&e.remove(f.index);for(let p in f.attributes)e.remove(f.attributes[p]);f.removeEventListener("dispose",o),delete s[f.id];let E=r.get(f);E&&(e.remove(E),r.delete(f)),i.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,t.memory.geometries--}function a(d,f){return s[f.id]===!0||(f.addEventListener("dispose",o),s[f.id]=!0,t.memory.geometries++),f}function c(d){let f=d.attributes;for(let E in f)e.update(f[E],n.ARRAY_BUFFER)}function l(d){let f=[],E=d.index,p=d.attributes.position,m=0;if(E!==null){let T=E.array;m=E.version;for(let w=0,y=T.length;w<y;w+=3){let b=T[w+0],v=T[w+1],R=T[w+2];f.push(b,v,v,R,R,b)}}else if(p!==void 0){let T=p.array;m=p.version;for(let w=0,y=T.length/3-1;w<y;w+=3){let b=w+0,v=w+1,R=w+2;f.push(b,v,v,R,R,b)}}else return;let M=new(ql(f)?nr:tr)(f,1);M.version=m;let u=r.get(d);u&&e.remove(u),r.set(d,M)}function h(d){let f=r.get(d);if(f){let E=d.index;E!==null&&f.version<E.version&&l(d)}else l(d);return r.get(d)}return{get:a,update:c,getWireframeAttribute:h}}function Y0(n,e,t){let i;function s(f){i=f}let r,o;function a(f){r=f.type,o=f.bytesPerElement}function c(f,E){n.drawElements(i,E,r,f*o),t.update(E,i,1)}function l(f,E,p){p!==0&&(n.drawElementsInstanced(i,E,r,f*o,p),t.update(E,i,p))}function h(f,E,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,E,0,r,f,0,p);let M=0;for(let u=0;u<p;u++)M+=E[u];t.update(M,i,1)}function d(f,E,p,m){if(p===0)return;let M=e.get("WEBGL_multi_draw");if(M===null)for(let u=0;u<f.length;u++)l(f[u]/o,E[u],m[u]);else{M.multiDrawElementsInstancedWEBGL(i,E,0,r,f,0,m,0,p);let u=0;for(let T=0;T<p;T++)u+=E[T]*m[T];t.update(u,i,1)}}this.setMode=s,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=h,this.renderMultiDrawInstances=d}function q0(n){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,o,a){switch(t.calls++,o){case n.TRIANGLES:t.triangles+=a*(r/3);break;case n.LINES:t.lines+=a*(r/2);break;case n.LINE_STRIP:t.lines+=a*(r-1);break;case n.LINE_LOOP:t.lines+=a*r;break;case n.POINTS:t.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:i}}function Z0(n,e,t){let i=new WeakMap,s=new bt;function r(o,a,c){let l=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,d=h!==void 0?h.length:0,f=i.get(a);if(f===void 0||f.count!==d){let _=function(){R.dispose(),i.delete(a),a.removeEventListener("dispose",_)};f!==void 0&&f.texture.dispose();let E=a.morphAttributes.position!==void 0,p=a.morphAttributes.normal!==void 0,m=a.morphAttributes.color!==void 0,M=a.morphAttributes.position||[],u=a.morphAttributes.normal||[],T=a.morphAttributes.color||[],w=0;E===!0&&(w=1),p===!0&&(w=2),m===!0&&(w=3);let y=a.attributes.position.count*w,b=1;y>e.maxTextureSize&&(b=Math.ceil(y/e.maxTextureSize),y=e.maxTextureSize);let v=new Float32Array(y*b*4*d),R=new er(v,y,b,d);R.type=Yn,R.needsUpdate=!0;let C=w*4;for(let x=0;x<d;x++){let I=M[x],G=u[x],F=T[x],k=y*b*4*x;for(let q=0;q<I.count;q++){let W=q*C;E===!0&&(s.fromBufferAttribute(I,q),v[k+W+0]=s.x,v[k+W+1]=s.y,v[k+W+2]=s.z,v[k+W+3]=0),p===!0&&(s.fromBufferAttribute(G,q),v[k+W+4]=s.x,v[k+W+5]=s.y,v[k+W+6]=s.z,v[k+W+7]=0),m===!0&&(s.fromBufferAttribute(F,q),v[k+W+8]=s.x,v[k+W+9]=s.y,v[k+W+10]=s.z,v[k+W+11]=F.itemSize===4?s.w:1)}}f={count:d,texture:R,size:new Ge(y,b)},i.set(a,f),a.addEventListener("dispose",_)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)c.getUniforms().setValue(n,"morphTexture",o.morphTexture,t);else{let E=0;for(let m=0;m<l.length;m++)E+=l[m];let p=a.morphTargetsRelative?1:1-E;c.getUniforms().setValue(n,"morphTargetBaseInfluence",p),c.getUniforms().setValue(n,"morphTargetInfluences",l)}c.getUniforms().setValue(n,"morphTargetsTexture",f.texture,t),c.getUniforms().setValue(n,"morphTargetsTextureSize",f.size)}return{update:r}}function J0(n,e,t,i){let s=new WeakMap;function r(c){let l=i.render.frame,h=c.geometry,d=e.get(c,h);if(s.get(d)!==l&&(e.update(d),s.set(d,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),s.get(c)!==l&&(t.update(c.instanceMatrix,n.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,n.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){let f=c.skeleton;s.get(f)!==l&&(f.update(),s.set(f,l))}return d}function o(){s=new WeakMap}function a(c){let l=c.target;l.removeEventListener("dispose",a),t.remove(l.instanceMatrix),l.instanceColor!==null&&t.remove(l.instanceColor)}return{update:r,dispose:o}}var md=new cn,$h=new lr(1,1),Ed=new er,gd=new po,Md=new sr,Qh=[],jh=[],ed=new Float32Array(16),td=new Float32Array(9),nd=new Float32Array(4);function Ns(n,e,t){let i=n[0];if(i<=0||i>0)return n;let s=e*t,r=Qh[s];if(r===void 0&&(r=new Float32Array(s),Qh[s]=r),e!==0){i.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,n[o].toArray(r,a)}return r}function Yt(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function qt(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function La(n,e){let t=jh[e];t===void 0&&(t=new Int32Array(e),jh[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function K0(n,e){let t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function $0(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Yt(t,e))return;n.uniform2fv(this.addr,e),qt(t,e)}}function Q0(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Yt(t,e))return;n.uniform3fv(this.addr,e),qt(t,e)}}function j0(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Yt(t,e))return;n.uniform4fv(this.addr,e),qt(t,e)}}function em(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Yt(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),qt(t,e)}else{if(Yt(t,i))return;nd.set(i),n.uniformMatrix2fv(this.addr,!1,nd),qt(t,i)}}function tm(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Yt(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),qt(t,e)}else{if(Yt(t,i))return;td.set(i),n.uniformMatrix3fv(this.addr,!1,td),qt(t,i)}}function nm(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Yt(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),qt(t,e)}else{if(Yt(t,i))return;ed.set(i),n.uniformMatrix4fv(this.addr,!1,ed),qt(t,i)}}function im(n,e){let t=this.cache;t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function sm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Yt(t,e))return;n.uniform2iv(this.addr,e),qt(t,e)}}function rm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Yt(t,e))return;n.uniform3iv(this.addr,e),qt(t,e)}}function om(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Yt(t,e))return;n.uniform4iv(this.addr,e),qt(t,e)}}function am(n,e){let t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function lm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Yt(t,e))return;n.uniform2uiv(this.addr,e),qt(t,e)}}function cm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Yt(t,e))return;n.uniform3uiv(this.addr,e),qt(t,e)}}function hm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Yt(t,e))return;n.uniform4uiv(this.addr,e),qt(t,e)}}function dm(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);let r;this.type===n.SAMPLER_2D_SHADOW?($h.compareFunction=Wl,r=$h):r=md,t.setTexture2D(e||r,s)}function um(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTexture3D(e||gd,s)}function fm(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTextureCube(e||Md,s)}function pm(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTexture2DArray(e||Ed,s)}function mm(n){switch(n){case 5126:return K0;case 35664:return $0;case 35665:return Q0;case 35666:return j0;case 35674:return em;case 35675:return tm;case 35676:return nm;case 5124:case 35670:return im;case 35667:case 35671:return sm;case 35668:case 35672:return rm;case 35669:case 35673:return om;case 5125:return am;case 36294:return lm;case 36295:return cm;case 36296:return hm;case 35678:case 36198:case 36298:case 36306:case 35682:return dm;case 35679:case 36299:case 36307:return um;case 35680:case 36300:case 36308:case 36293:return fm;case 36289:case 36303:case 36311:case 36292:return pm}}function Em(n,e){n.uniform1fv(this.addr,e)}function gm(n,e){let t=Ns(e,this.size,2);n.uniform2fv(this.addr,t)}function Mm(n,e){let t=Ns(e,this.size,3);n.uniform3fv(this.addr,t)}function ym(n,e){let t=Ns(e,this.size,4);n.uniform4fv(this.addr,t)}function xm(n,e){let t=Ns(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function Tm(n,e){let t=Ns(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function wm(n,e){let t=Ns(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function _m(n,e){n.uniform1iv(this.addr,e)}function Sm(n,e){n.uniform2iv(this.addr,e)}function vm(n,e){n.uniform3iv(this.addr,e)}function bm(n,e){n.uniform4iv(this.addr,e)}function Rm(n,e){n.uniform1uiv(this.addr,e)}function Cm(n,e){n.uniform2uiv(this.addr,e)}function Am(n,e){n.uniform3uiv(this.addr,e)}function Hm(n,e){n.uniform4uiv(this.addr,e)}function Pm(n,e,t){let i=this.cache,s=e.length,r=La(t,s);Yt(i,r)||(n.uniform1iv(this.addr,r),qt(i,r));for(let o=0;o!==s;++o)t.setTexture2D(e[o]||md,r[o])}function Im(n,e,t){let i=this.cache,s=e.length,r=La(t,s);Yt(i,r)||(n.uniform1iv(this.addr,r),qt(i,r));for(let o=0;o!==s;++o)t.setTexture3D(e[o]||gd,r[o])}function Dm(n,e,t){let i=this.cache,s=e.length,r=La(t,s);Yt(i,r)||(n.uniform1iv(this.addr,r),qt(i,r));for(let o=0;o!==s;++o)t.setTextureCube(e[o]||Md,r[o])}function Lm(n,e,t){let i=this.cache,s=e.length,r=La(t,s);Yt(i,r)||(n.uniform1iv(this.addr,r),qt(i,r));for(let o=0;o!==s;++o)t.setTexture2DArray(e[o]||Ed,r[o])}function Bm(n){switch(n){case 5126:return Em;case 35664:return gm;case 35665:return Mm;case 35666:return ym;case 35674:return xm;case 35675:return Tm;case 35676:return wm;case 5124:case 35670:return _m;case 35667:case 35671:return Sm;case 35668:case 35672:return vm;case 35669:case 35673:return bm;case 5125:return Rm;case 36294:return Cm;case 36295:return Am;case 36296:return Hm;case 35678:case 36198:case 36298:case 36306:case 35682:return Pm;case 35679:case 36299:case 36307:return Im;case 35680:case 36300:case 36308:case 36293:return Dm;case 36289:case 36303:case 36311:case 36292:return Lm}}var rc=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=mm(t.type)}},oc=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Bm(t.type)}},ac=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(e,t[a.id],i)}}},sc=/(\w+)(\])?(\[|\.)?/g;function id(n,e){n.seq.push(e),n.map[e.id]=e}function Gm(n,e,t){let i=n.name,s=i.length;for(sc.lastIndex=0;;){let r=sc.exec(i),o=sc.lastIndex,a=r[1],c=r[2]==="]",l=r[3];if(c&&(a=a|0),l===void 0||l==="["&&o+2===s){id(t,l===void 0?new rc(a,n,e):new oc(a,n,e));break}else{let d=t.map[a];d===void 0&&(d=new ac(a),id(t,d)),t=d}}}var Fs=class{constructor(e,t){this.seq=[],this.map={};let i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){let r=e.getActiveUniform(t,s),o=e.getUniformLocation(t,r.name);Gm(r,o,this)}}setValue(e,t,i,s){let r=this.map[t];r!==void 0&&r.setValue(e,i,s)}setOptional(e,t,i){let s=t[i];s!==void 0&&this.setValue(e,i,s)}static upload(e,t,i,s){for(let r=0,o=t.length;r!==o;++r){let a=t[r],c=i[a.id];c.needsUpdate!==!1&&a.setValue(e,c.value,s)}}static seqWithValue(e,t){let i=[];for(let s=0,r=e.length;s!==r;++s){let o=e[s];o.id in t&&i.push(o)}return i}};function sd(n,e,t){let i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}var Um=37297,Fm=0;function Nm(n,e){let t=n.split(`
`),i=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=s;o<r;o++){let a=o+1;i.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return i.join(`
`)}var rd=new at;function km(n){_t._getMatrix(rd,_t.workingColorSpace,n);let e=`mat3( ${rd.elements.map(t=>t.toFixed(4))} )`;switch(_t.getTransfer(n)){case $s:return[e,"LinearTransferOETF"];case Rt:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",n),[e,"LinearTransferOETF"]}}function od(n,e,t){let i=n.getShaderParameter(e,n.COMPILE_STATUS),s=n.getShaderInfoLog(e).trim();if(i&&s==="")return"";let r=/ERROR: 0:(\d+)/.exec(s);if(r){let o=parseInt(r[1]);return t.toUpperCase()+`

`+s+`

`+Nm(n.getShaderSource(e),o)}else return s}function Om(n,e){let t=km(e);return[`vec4 ${n}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}function zm(n,e){let t;switch(e){case wh:t="Linear";break;case _h:t="Reinhard";break;case Sh:t="Cineon";break;case Yo:t="ACESFilmic";break;case bh:t="AgX";break;case Rh:t="Neutral";break;case vh:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),t="Linear"}return"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var Pa=new D;function Vm(){_t.getLuminanceCoefficients(Pa);let n=Pa.x.toFixed(4),e=Pa.y.toFixed(4),t=Pa.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Wm(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Ar).join(`
`)}function Xm(n){let e=[];for(let t in n){let i=n[t];i!==!1&&e.push("#define "+t+" "+i)}return e.join(`
`)}function Ym(n,e){let t={},i=n.getProgramParameter(e,n.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){let r=n.getActiveAttrib(e,s),o=r.name,a=1;r.type===n.FLOAT_MAT2&&(a=2),r.type===n.FLOAT_MAT3&&(a=3),r.type===n.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:n.getAttribLocation(e,o),locationSize:a}}return t}function Ar(n){return n!==""}function ad(n,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function ld(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var qm=/^[ \t]*#include +<([\w\d./]+)>/gm;function lc(n){return n.replace(qm,Jm)}var Zm=new Map;function Jm(n,e){let t=ct[e];if(t===void 0){let i=Zm.get(e);if(i!==void 0)t=ct[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i);else throw new Error("Can not resolve #include <"+e+">")}return lc(t)}var Km=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function cd(n){return n.replace(Km,$m)}function $m(n,e,t,i){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function hd(n){let e=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	precision ${n.precision} sampler3D;
	precision ${n.precision} sampler2DArray;
	precision ${n.precision} sampler2DShadow;
	precision ${n.precision} samplerCubeShadow;
	precision ${n.precision} sampler2DArrayShadow;
	precision ${n.precision} isampler2D;
	precision ${n.precision} isampler3D;
	precision ${n.precision} isamplerCube;
	precision ${n.precision} isampler2DArray;
	precision ${n.precision} usampler2D;
	precision ${n.precision} usampler3D;
	precision ${n.precision} usamplerCube;
	precision ${n.precision} usampler2DArray;
	`;return n.precision==="highp"?e+=`
#define HIGH_PRECISION`:n.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function Qm(n){let e="SHADOWMAP_TYPE_BASIC";return n.shadowMapType===Cl?e="SHADOWMAP_TYPE_PCF":n.shadowMapType===Fo?e="SHADOWMAP_TYPE_PCF_SOFT":n.shadowMapType===Vn&&(e="SHADOWMAP_TYPE_VSM"),e}function jm(n){let e="ENVMAP_TYPE_CUBE";if(n.envMap)switch(n.envMapMode){case $i:case Qi:e="ENVMAP_TYPE_CUBE";break;case xr:e="ENVMAP_TYPE_CUBE_UV";break}return e}function eE(n){let e="ENVMAP_MODE_REFLECTION";if(n.envMap)switch(n.envMapMode){case Qi:e="ENVMAP_MODE_REFRACTION";break}return e}function tE(n){let e="ENVMAP_BLENDING_NONE";if(n.envMap)switch(n.combine){case Pl:e="ENVMAP_BLENDING_MULTIPLY";break;case xh:e="ENVMAP_BLENDING_MIX";break;case Th:e="ENVMAP_BLENDING_ADD";break}return e}function nE(n){let e=n.envMapCubeUVHeight;if(e===null)return null;let t=Math.log2(e)-2,i=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:i,maxMip:t}}function iE(n,e,t,i){let s=n.getContext(),r=t.defines,o=t.vertexShader,a=t.fragmentShader,c=Qm(t),l=jm(t),h=eE(t),d=tE(t),f=nE(t),E=Wm(t),p=Xm(r),m=s.createProgram(),M,u,T=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(M=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(Ar).join(`
`),M.length>0&&(M+=`
`),u=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(Ar).join(`
`),u.length>0&&(u+=`
`)):(M=[hd(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Ar).join(`
`),u=[hd(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+l:"",t.envMap?"#define "+h:"",t.envMap?"#define "+d:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor||t.batchingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==oi?"#define TONE_MAPPING":"",t.toneMapping!==oi?ct.tonemapping_pars_fragment:"",t.toneMapping!==oi?zm("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",ct.colorspace_pars_fragment,Om("linearToOutputTexel",t.outputColorSpace),Vm(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Ar).join(`
`)),o=lc(o),o=ad(o,t),o=ld(o,t),a=lc(a),a=ad(a,t),a=ld(a,t),o=cd(o),a=cd(a),t.isRawShaderMaterial!==!0&&(T=`#version 300 es
`,M=[E,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+M,u=["#define varying in",t.glslVersion===Xl?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Xl?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+u);let w=T+M+o,y=T+u+a,b=sd(s,s.VERTEX_SHADER,w),v=sd(s,s.FRAGMENT_SHADER,y);s.attachShader(m,b),s.attachShader(m,v),t.index0AttributeName!==void 0?s.bindAttribLocation(m,0,t.index0AttributeName):t.morphTargets===!0&&s.bindAttribLocation(m,0,"position"),s.linkProgram(m);function R(I){if(n.debug.checkShaderErrors){let G=s.getProgramInfoLog(m).trim(),F=s.getShaderInfoLog(b).trim(),k=s.getShaderInfoLog(v).trim(),q=!0,W=!0;if(s.getProgramParameter(m,s.LINK_STATUS)===!1)if(q=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(s,m,b,v);else{let se=od(s,b,"vertex"),O=od(s,v,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(m,s.VALIDATE_STATUS)+`

Material Name: `+I.name+`
Material Type: `+I.type+`

Program Info Log: `+G+`
`+se+`
`+O)}else G!==""?console.warn("THREE.WebGLProgram: Program Info Log:",G):(F===""||k==="")&&(W=!1);W&&(I.diagnostics={runnable:q,programLog:G,vertexShader:{log:F,prefix:M},fragmentShader:{log:k,prefix:u}})}s.deleteShader(b),s.deleteShader(v),C=new Fs(s,m),_=Ym(s,m)}let C;this.getUniforms=function(){return C===void 0&&R(this),C};let _;this.getAttributes=function(){return _===void 0&&R(this),_};let x=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return x===!1&&(x=s.getProgramParameter(m,Um)),x},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(m),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=Fm++,this.cacheKey=e,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=v,this}var sE=0,cc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){let t=e.vertexShader,i=e.fragmentShader,s=this._getShaderStage(t),r=this._getShaderStage(i),o=this._getShaderCacheForMaterial(e);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){let t=this.shaderCache,i=t.get(e);return i===void 0&&(i=new hc(e),t.set(e,i)),i}},hc=class{constructor(e){this.id=sE++,this.code=e,this.usedTimes=0}};function rE(n,e,t,i,s,r,o){let a=new vs,c=new cc,l=new Set,h=[],d=s.logarithmicDepthBuffer,f=s.vertexTextures,E=s.precision,p={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function m(_){return l.add(_),_===0?"uv":`uv${_}`}function M(_,x,I,G,F){let k=G.fog,q=F.geometry,W=_.isMeshStandardMaterial?G.environment:null,se=(_.isMeshStandardMaterial?t:e).get(_.envMap||W),O=se&&se.mapping===xr?se.image.height:null,re=p[_.type];_.precision!==null&&(E=s.getMaxPrecision(_.precision),E!==_.precision&&console.warn("THREE.WebGLProgram.getParameters:",_.precision,"not supported, using",E,"instead."));let ee=q.morphAttributes.position||q.morphAttributes.normal||q.morphAttributes.color,be=ee!==void 0?ee.length:0,ce=0;q.morphAttributes.position!==void 0&&(ce=1),q.morphAttributes.normal!==void 0&&(ce=2),q.morphAttributes.color!==void 0&&(ce=3);let fe,$,Ee,Ae;if(re){let it=qn[re];fe=it.vertexShader,$=it.fragmentShader}else fe=_.vertexShader,$=_.fragmentShader,c.update(_),Ee=c.getVertexShaderID(_),Ae=c.getFragmentShaderID(_);let ye=n.getRenderTarget(),J=n.state.buffers.depth.getReversed(),ge=F.isInstancedMesh===!0,j=F.isBatchedMesh===!0,te=!!_.map,_e=!!_.matcap,he=!!se,B=!!_.aoMap,xe=!!_.lightMap,N=!!_.bumpMap,Ue=!!_.normalMap,H=!!_.displacementMap,ae=!!_.emissiveMap,He=!!_.metalnessMap,L=!!_.roughnessMap,S=_.anisotropy>0,z=_.clearcoat>0,oe=_.dispersion>0,me=_.iridescence>0,pe=_.sheen>0,We=_.transmission>0,Be=S&&!!_.anisotropyMap,de=z&&!!_.clearcoatMap,Ke=z&&!!_.clearcoatNormalMap,Te=z&&!!_.clearcoatRoughnessMap,Le=me&&!!_.iridescenceMap,Je=me&&!!_.iridescenceThicknessMap,je=pe&&!!_.sheenColorMap,Oe=pe&&!!_.sheenRoughnessMap,Pe=!!_.specularMap,we=!!_.specularColorMap,Ie=!!_.specularIntensityMap,U=We&&!!_.transmissionMap,Me=We&&!!_.thicknessMap,Z=!!_.gradientMap,K=!!_.alphaMap,Se=_.alphaTest>0,Ce=!!_.alphaHash,Ne=!!_.extensions,ot=oi;_.toneMapped&&(ye===null||ye.isXRRenderTarget===!0)&&(ot=n.toneMapping);let ft={shaderID:re,shaderType:_.type,shaderName:_.name,vertexShader:fe,fragmentShader:$,defines:_.defines,customVertexShaderID:Ee,customFragmentShaderID:Ae,isRawShaderMaterial:_.isRawShaderMaterial===!0,glslVersion:_.glslVersion,precision:E,batching:j,batchingColor:j&&F._colorsTexture!==null,instancing:ge,instancingColor:ge&&F.instanceColor!==null,instancingMorph:ge&&F.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:ye===null?n.outputColorSpace:ye.isXRRenderTarget===!0?ye.texture.colorSpace:zi,alphaToCoverage:!!_.alphaToCoverage,map:te,matcap:_e,envMap:he,envMapMode:he&&se.mapping,envMapCubeUVHeight:O,aoMap:B,lightMap:xe,bumpMap:N,normalMap:Ue,displacementMap:f&&H,emissiveMap:ae,normalMapObjectSpace:Ue&&_.normalMapType===Ph,normalMapTangentSpace:Ue&&_.normalMapType===Vl,metalnessMap:He,roughnessMap:L,anisotropy:S,anisotropyMap:Be,clearcoat:z,clearcoatMap:de,clearcoatNormalMap:Ke,clearcoatRoughnessMap:Te,dispersion:oe,iridescence:me,iridescenceMap:Le,iridescenceThicknessMap:Je,sheen:pe,sheenColorMap:je,sheenRoughnessMap:Oe,specularMap:Pe,specularColorMap:we,specularIntensityMap:Ie,transmission:We,transmissionMap:U,thicknessMap:Me,gradientMap:Z,opaque:_.transparent===!1&&_.blending===ki&&_.alphaToCoverage===!1,alphaMap:K,alphaTest:Se,alphaHash:Ce,combine:_.combine,mapUv:te&&m(_.map.channel),aoMapUv:B&&m(_.aoMap.channel),lightMapUv:xe&&m(_.lightMap.channel),bumpMapUv:N&&m(_.bumpMap.channel),normalMapUv:Ue&&m(_.normalMap.channel),displacementMapUv:H&&m(_.displacementMap.channel),emissiveMapUv:ae&&m(_.emissiveMap.channel),metalnessMapUv:He&&m(_.metalnessMap.channel),roughnessMapUv:L&&m(_.roughnessMap.channel),anisotropyMapUv:Be&&m(_.anisotropyMap.channel),clearcoatMapUv:de&&m(_.clearcoatMap.channel),clearcoatNormalMapUv:Ke&&m(_.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Te&&m(_.clearcoatRoughnessMap.channel),iridescenceMapUv:Le&&m(_.iridescenceMap.channel),iridescenceThicknessMapUv:Je&&m(_.iridescenceThicknessMap.channel),sheenColorMapUv:je&&m(_.sheenColorMap.channel),sheenRoughnessMapUv:Oe&&m(_.sheenRoughnessMap.channel),specularMapUv:Pe&&m(_.specularMap.channel),specularColorMapUv:we&&m(_.specularColorMap.channel),specularIntensityMapUv:Ie&&m(_.specularIntensityMap.channel),transmissionMapUv:U&&m(_.transmissionMap.channel),thicknessMapUv:Me&&m(_.thicknessMap.channel),alphaMapUv:K&&m(_.alphaMap.channel),vertexTangents:!!q.attributes.tangent&&(Ue||S),vertexColors:_.vertexColors,vertexAlphas:_.vertexColors===!0&&!!q.attributes.color&&q.attributes.color.itemSize===4,pointsUvs:F.isPoints===!0&&!!q.attributes.uv&&(te||K),fog:!!k,useFog:_.fog===!0,fogExp2:!!k&&k.isFogExp2,flatShading:_.flatShading===!0,sizeAttenuation:_.sizeAttenuation===!0,logarithmicDepthBuffer:d,reverseDepthBuffer:J,skinning:F.isSkinnedMesh===!0,morphTargets:q.morphAttributes.position!==void 0,morphNormals:q.morphAttributes.normal!==void 0,morphColors:q.morphAttributes.color!==void 0,morphTargetsCount:be,morphTextureStride:ce,numDirLights:x.directional.length,numPointLights:x.point.length,numSpotLights:x.spot.length,numSpotLightMaps:x.spotLightMap.length,numRectAreaLights:x.rectArea.length,numHemiLights:x.hemi.length,numDirLightShadows:x.directionalShadowMap.length,numPointLightShadows:x.pointShadowMap.length,numSpotLightShadows:x.spotShadowMap.length,numSpotLightShadowsWithMaps:x.numSpotLightShadowsWithMaps,numLightProbes:x.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:_.dithering,shadowMapEnabled:n.shadowMap.enabled&&I.length>0,shadowMapType:n.shadowMap.type,toneMapping:ot,decodeVideoTexture:te&&_.map.isVideoTexture===!0&&_t.getTransfer(_.map.colorSpace)===Rt,decodeVideoTextureEmissive:ae&&_.emissiveMap.isVideoTexture===!0&&_t.getTransfer(_.emissiveMap.colorSpace)===Rt,premultipliedAlpha:_.premultipliedAlpha,doubleSided:_.side===Tt,flipSided:_.side===en,useDepthPacking:_.depthPacking>=0,depthPacking:_.depthPacking||0,index0AttributeName:_.index0AttributeName,extensionClipCullDistance:Ne&&_.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ne&&_.extensions.multiDraw===!0||j)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:_.customProgramCacheKey()};return ft.vertexUv1s=l.has(1),ft.vertexUv2s=l.has(2),ft.vertexUv3s=l.has(3),l.clear(),ft}function u(_){let x=[];if(_.shaderID?x.push(_.shaderID):(x.push(_.customVertexShaderID),x.push(_.customFragmentShaderID)),_.defines!==void 0)for(let I in _.defines)x.push(I),x.push(_.defines[I]);return _.isRawShaderMaterial===!1&&(T(x,_),w(x,_),x.push(n.outputColorSpace)),x.push(_.customProgramCacheKey),x.join()}function T(_,x){_.push(x.precision),_.push(x.outputColorSpace),_.push(x.envMapMode),_.push(x.envMapCubeUVHeight),_.push(x.mapUv),_.push(x.alphaMapUv),_.push(x.lightMapUv),_.push(x.aoMapUv),_.push(x.bumpMapUv),_.push(x.normalMapUv),_.push(x.displacementMapUv),_.push(x.emissiveMapUv),_.push(x.metalnessMapUv),_.push(x.roughnessMapUv),_.push(x.anisotropyMapUv),_.push(x.clearcoatMapUv),_.push(x.clearcoatNormalMapUv),_.push(x.clearcoatRoughnessMapUv),_.push(x.iridescenceMapUv),_.push(x.iridescenceThicknessMapUv),_.push(x.sheenColorMapUv),_.push(x.sheenRoughnessMapUv),_.push(x.specularMapUv),_.push(x.specularColorMapUv),_.push(x.specularIntensityMapUv),_.push(x.transmissionMapUv),_.push(x.thicknessMapUv),_.push(x.combine),_.push(x.fogExp2),_.push(x.sizeAttenuation),_.push(x.morphTargetsCount),_.push(x.morphAttributeCount),_.push(x.numDirLights),_.push(x.numPointLights),_.push(x.numSpotLights),_.push(x.numSpotLightMaps),_.push(x.numHemiLights),_.push(x.numRectAreaLights),_.push(x.numDirLightShadows),_.push(x.numPointLightShadows),_.push(x.numSpotLightShadows),_.push(x.numSpotLightShadowsWithMaps),_.push(x.numLightProbes),_.push(x.shadowMapType),_.push(x.toneMapping),_.push(x.numClippingPlanes),_.push(x.numClipIntersection),_.push(x.depthPacking)}function w(_,x){a.disableAll(),x.supportsVertexTextures&&a.enable(0),x.instancing&&a.enable(1),x.instancingColor&&a.enable(2),x.instancingMorph&&a.enable(3),x.matcap&&a.enable(4),x.envMap&&a.enable(5),x.normalMapObjectSpace&&a.enable(6),x.normalMapTangentSpace&&a.enable(7),x.clearcoat&&a.enable(8),x.iridescence&&a.enable(9),x.alphaTest&&a.enable(10),x.vertexColors&&a.enable(11),x.vertexAlphas&&a.enable(12),x.vertexUv1s&&a.enable(13),x.vertexUv2s&&a.enable(14),x.vertexUv3s&&a.enable(15),x.vertexTangents&&a.enable(16),x.anisotropy&&a.enable(17),x.alphaHash&&a.enable(18),x.batching&&a.enable(19),x.dispersion&&a.enable(20),x.batchingColor&&a.enable(21),_.push(a.mask),a.disableAll(),x.fog&&a.enable(0),x.useFog&&a.enable(1),x.flatShading&&a.enable(2),x.logarithmicDepthBuffer&&a.enable(3),x.reverseDepthBuffer&&a.enable(4),x.skinning&&a.enable(5),x.morphTargets&&a.enable(6),x.morphNormals&&a.enable(7),x.morphColors&&a.enable(8),x.premultipliedAlpha&&a.enable(9),x.shadowMapEnabled&&a.enable(10),x.doubleSided&&a.enable(11),x.flipSided&&a.enable(12),x.useDepthPacking&&a.enable(13),x.dithering&&a.enable(14),x.transmission&&a.enable(15),x.sheen&&a.enable(16),x.opaque&&a.enable(17),x.pointsUvs&&a.enable(18),x.decodeVideoTexture&&a.enable(19),x.decodeVideoTextureEmissive&&a.enable(20),x.alphaToCoverage&&a.enable(21),_.push(a.mask)}function y(_){let x=p[_.type],I;if(x){let G=qn[x];I=Ca.clone(G.uniforms)}else I=_.uniforms;return I}function b(_,x){let I;for(let G=0,F=h.length;G<F;G++){let k=h[G];if(k.cacheKey===x){I=k,++I.usedTimes;break}}return I===void 0&&(I=new iE(n,x,_,r),h.push(I)),I}function v(_){if(--_.usedTimes===0){let x=h.indexOf(_);h[x]=h[h.length-1],h.pop(),_.destroy()}}function R(_){c.remove(_)}function C(){c.dispose()}return{getParameters:M,getProgramCacheKey:u,getUniforms:y,acquireProgram:b,releaseProgram:v,releaseShaderCache:R,programs:h,dispose:C}}function oE(){let n=new WeakMap;function e(o){return n.has(o)}function t(o){let a=n.get(o);return a===void 0&&(a={},n.set(o,a)),a}function i(o){n.delete(o)}function s(o,a,c){n.get(o)[a]=c}function r(){n=new WeakMap}return{has:e,get:t,remove:i,update:s,dispose:r}}function aE(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.z!==e.z?n.z-e.z:n.id-e.id}function dd(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function ud(){let n=[],e=0,t=[],i=[],s=[];function r(){e=0,t.length=0,i.length=0,s.length=0}function o(d,f,E,p,m,M){let u=n[e];return u===void 0?(u={id:d.id,object:d,geometry:f,material:E,groupOrder:p,renderOrder:d.renderOrder,z:m,group:M},n[e]=u):(u.id=d.id,u.object=d,u.geometry=f,u.material=E,u.groupOrder=p,u.renderOrder=d.renderOrder,u.z=m,u.group=M),e++,u}function a(d,f,E,p,m,M){let u=o(d,f,E,p,m,M);E.transmission>0?i.push(u):E.transparent===!0?s.push(u):t.push(u)}function c(d,f,E,p,m,M){let u=o(d,f,E,p,m,M);E.transmission>0?i.unshift(u):E.transparent===!0?s.unshift(u):t.unshift(u)}function l(d,f){t.length>1&&t.sort(d||aE),i.length>1&&i.sort(f||dd),s.length>1&&s.sort(f||dd)}function h(){for(let d=e,f=n.length;d<f;d++){let E=n[d];if(E.id===null)break;E.id=null,E.object=null,E.geometry=null,E.material=null,E.group=null}}return{opaque:t,transmissive:i,transparent:s,init:r,push:a,unshift:c,finish:h,sort:l}}function lE(){let n=new WeakMap;function e(i,s){let r=n.get(i),o;return r===void 0?(o=new ud,n.set(i,[o])):s>=r.length?(o=new ud,r.push(o)):o=r[s],o}function t(){n=new WeakMap}return{get:e,dispose:t}}function cE(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new D,color:new ke};break;case"SpotLight":t={position:new D,direction:new D,color:new ke,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new D,color:new ke,distance:0,decay:0};break;case"HemisphereLight":t={direction:new D,skyColor:new ke,groundColor:new ke};break;case"RectAreaLight":t={color:new ke,position:new D,halfWidth:new D,halfHeight:new D};break}return n[e.id]=t,t}}}function hE(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ge};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ge};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ge,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[e.id]=t,t}}}var dE=0;function uE(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function fE(n){let e=new cE,t=hE(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)i.probe.push(new D);let s=new D,r=new yt,o=new yt;function a(l){let h=0,d=0,f=0;for(let _=0;_<9;_++)i.probe[_].set(0,0,0);let E=0,p=0,m=0,M=0,u=0,T=0,w=0,y=0,b=0,v=0,R=0;l.sort(uE);for(let _=0,x=l.length;_<x;_++){let I=l[_],G=I.color,F=I.intensity,k=I.distance,q=I.shadow&&I.shadow.map?I.shadow.map.texture:null;if(I.isAmbientLight)h+=G.r*F,d+=G.g*F,f+=G.b*F;else if(I.isLightProbe){for(let W=0;W<9;W++)i.probe[W].addScaledVector(I.sh.coefficients[W],F);R++}else if(I.isDirectionalLight){let W=e.get(I);if(W.color.copy(I.color).multiplyScalar(I.intensity),I.castShadow){let se=I.shadow,O=t.get(I);O.shadowIntensity=se.intensity,O.shadowBias=se.bias,O.shadowNormalBias=se.normalBias,O.shadowRadius=se.radius,O.shadowMapSize=se.mapSize,i.directionalShadow[E]=O,i.directionalShadowMap[E]=q,i.directionalShadowMatrix[E]=I.shadow.matrix,T++}i.directional[E]=W,E++}else if(I.isSpotLight){let W=e.get(I);W.position.setFromMatrixPosition(I.matrixWorld),W.color.copy(G).multiplyScalar(F),W.distance=k,W.coneCos=Math.cos(I.angle),W.penumbraCos=Math.cos(I.angle*(1-I.penumbra)),W.decay=I.decay,i.spot[m]=W;let se=I.shadow;if(I.map&&(i.spotLightMap[b]=I.map,b++,se.updateMatrices(I),I.castShadow&&v++),i.spotLightMatrix[m]=se.matrix,I.castShadow){let O=t.get(I);O.shadowIntensity=se.intensity,O.shadowBias=se.bias,O.shadowNormalBias=se.normalBias,O.shadowRadius=se.radius,O.shadowMapSize=se.mapSize,i.spotShadow[m]=O,i.spotShadowMap[m]=q,y++}m++}else if(I.isRectAreaLight){let W=e.get(I);W.color.copy(G).multiplyScalar(F),W.halfWidth.set(I.width*.5,0,0),W.halfHeight.set(0,I.height*.5,0),i.rectArea[M]=W,M++}else if(I.isPointLight){let W=e.get(I);if(W.color.copy(I.color).multiplyScalar(I.intensity),W.distance=I.distance,W.decay=I.decay,I.castShadow){let se=I.shadow,O=t.get(I);O.shadowIntensity=se.intensity,O.shadowBias=se.bias,O.shadowNormalBias=se.normalBias,O.shadowRadius=se.radius,O.shadowMapSize=se.mapSize,O.shadowCameraNear=se.camera.near,O.shadowCameraFar=se.camera.far,i.pointShadow[p]=O,i.pointShadowMap[p]=q,i.pointShadowMatrix[p]=I.shadow.matrix,w++}i.point[p]=W,p++}else if(I.isHemisphereLight){let W=e.get(I);W.skyColor.copy(I.color).multiplyScalar(F),W.groundColor.copy(I.groundColor).multiplyScalar(F),i.hemi[u]=W,u++}}M>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=ze.LTC_FLOAT_1,i.rectAreaLTC2=ze.LTC_FLOAT_2):(i.rectAreaLTC1=ze.LTC_HALF_1,i.rectAreaLTC2=ze.LTC_HALF_2)),i.ambient[0]=h,i.ambient[1]=d,i.ambient[2]=f;let C=i.hash;(C.directionalLength!==E||C.pointLength!==p||C.spotLength!==m||C.rectAreaLength!==M||C.hemiLength!==u||C.numDirectionalShadows!==T||C.numPointShadows!==w||C.numSpotShadows!==y||C.numSpotMaps!==b||C.numLightProbes!==R)&&(i.directional.length=E,i.spot.length=m,i.rectArea.length=M,i.point.length=p,i.hemi.length=u,i.directionalShadow.length=T,i.directionalShadowMap.length=T,i.pointShadow.length=w,i.pointShadowMap.length=w,i.spotShadow.length=y,i.spotShadowMap.length=y,i.directionalShadowMatrix.length=T,i.pointShadowMatrix.length=w,i.spotLightMatrix.length=y+b-v,i.spotLightMap.length=b,i.numSpotLightShadowsWithMaps=v,i.numLightProbes=R,C.directionalLength=E,C.pointLength=p,C.spotLength=m,C.rectAreaLength=M,C.hemiLength=u,C.numDirectionalShadows=T,C.numPointShadows=w,C.numSpotShadows=y,C.numSpotMaps=b,C.numLightProbes=R,i.version=dE++)}function c(l,h){let d=0,f=0,E=0,p=0,m=0,M=h.matrixWorldInverse;for(let u=0,T=l.length;u<T;u++){let w=l[u];if(w.isDirectionalLight){let y=i.directional[d];y.direction.setFromMatrixPosition(w.matrixWorld),s.setFromMatrixPosition(w.target.matrixWorld),y.direction.sub(s),y.direction.transformDirection(M),d++}else if(w.isSpotLight){let y=i.spot[E];y.position.setFromMatrixPosition(w.matrixWorld),y.position.applyMatrix4(M),y.direction.setFromMatrixPosition(w.matrixWorld),s.setFromMatrixPosition(w.target.matrixWorld),y.direction.sub(s),y.direction.transformDirection(M),E++}else if(w.isRectAreaLight){let y=i.rectArea[p];y.position.setFromMatrixPosition(w.matrixWorld),y.position.applyMatrix4(M),o.identity(),r.copy(w.matrixWorld),r.premultiply(M),o.extractRotation(r),y.halfWidth.set(w.width*.5,0,0),y.halfHeight.set(0,w.height*.5,0),y.halfWidth.applyMatrix4(o),y.halfHeight.applyMatrix4(o),p++}else if(w.isPointLight){let y=i.point[f];y.position.setFromMatrixPosition(w.matrixWorld),y.position.applyMatrix4(M),f++}else if(w.isHemisphereLight){let y=i.hemi[m];y.direction.setFromMatrixPosition(w.matrixWorld),y.direction.transformDirection(M),m++}}}return{setup:a,setupView:c,state:i}}function fd(n){let e=new fE(n),t=[],i=[];function s(h){l.camera=h,t.length=0,i.length=0}function r(h){t.push(h)}function o(h){i.push(h)}function a(){e.setup(t)}function c(h){e.setupView(t,h)}let l={lightsArray:t,shadowsArray:i,camera:null,lights:e,transmissionRenderTarget:{}};return{init:s,state:l,setupLights:a,setupLightsView:c,pushLight:r,pushShadow:o}}function pE(n){let e=new WeakMap;function t(s,r=0){let o=e.get(s),a;return o===void 0?(a=new fd(n),e.set(s,[a])):r>=o.length?(a=new fd(n),o.push(a)):a=o[r],a}function i(){e=new WeakMap}return{get:t,dispose:i}}var mE=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,EE=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function gE(n,e,t){let i=new wi,s=new Ge,r=new Ge,o=new bt,a=new bo({depthPacking:Hh}),c=new Ro,l={},h=t.maxTextureSize,d={[ni]:en,[en]:ni,[Tt]:Tt},f=new Qt({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ge},radius:{value:4}},vertexShader:mE,fragmentShader:EE}),E=f.clone();E.defines.HORIZONTAL_PASS=1;let p=new Ut;p.setAttribute("position",new $t(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let m=new g(p,f),M=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Cl;let u=this.type;this.render=function(v,R,C){if(M.enabled===!1||M.autoUpdate===!1&&M.needsUpdate===!1||v.length===0)return;let _=n.getRenderTarget(),x=n.getActiveCubeFace(),I=n.getActiveMipmapLevel(),G=n.state;G.setBlending(ri),G.buffers.color.setClear(1,1,1,1),G.buffers.depth.setTest(!0),G.setScissorTest(!1);let F=u!==Vn&&this.type===Vn,k=u===Vn&&this.type!==Vn;for(let q=0,W=v.length;q<W;q++){let se=v[q],O=se.shadow;if(O===void 0){console.warn("THREE.WebGLShadowMap:",se,"has no shadow.");continue}if(O.autoUpdate===!1&&O.needsUpdate===!1)continue;s.copy(O.mapSize);let re=O.getFrameExtents();if(s.multiply(re),r.copy(O.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/re.x),s.x=r.x*re.x,O.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/re.y),s.y=r.y*re.y,O.mapSize.y=r.y)),O.map===null||F===!0||k===!0){let be=this.type!==Vn?{minFilter:mn,magFilter:mn}:{};O.map!==null&&O.map.dispose(),O.map=new Cn(s.x,s.y,be),O.map.texture.name=se.name+".shadowMap",O.camera.updateProjectionMatrix()}n.setRenderTarget(O.map),n.clear();let ee=O.getViewportCount();for(let be=0;be<ee;be++){let ce=O.getViewport(be);o.set(r.x*ce.x,r.y*ce.y,r.x*ce.z,r.y*ce.w),G.viewport(o),O.updateMatrices(se,be),i=O.getFrustum(),y(R,C,O.camera,se,this.type)}O.isPointLightShadow!==!0&&this.type===Vn&&T(O,C),O.needsUpdate=!1}u=this.type,M.needsUpdate=!1,n.setRenderTarget(_,x,I)};function T(v,R){let C=e.update(m);f.defines.VSM_SAMPLES!==v.blurSamples&&(f.defines.VSM_SAMPLES=v.blurSamples,E.defines.VSM_SAMPLES=v.blurSamples,f.needsUpdate=!0,E.needsUpdate=!0),v.mapPass===null&&(v.mapPass=new Cn(s.x,s.y)),f.uniforms.shadow_pass.value=v.map.texture,f.uniforms.resolution.value=v.mapSize,f.uniforms.radius.value=v.radius,n.setRenderTarget(v.mapPass),n.clear(),n.renderBufferDirect(R,null,C,f,m,null),E.uniforms.shadow_pass.value=v.mapPass.texture,E.uniforms.resolution.value=v.mapSize,E.uniforms.radius.value=v.radius,n.setRenderTarget(v.map),n.clear(),n.renderBufferDirect(R,null,C,E,m,null)}function w(v,R,C,_){let x=null,I=C.isPointLight===!0?v.customDistanceMaterial:v.customDepthMaterial;if(I!==void 0)x=I;else if(x=C.isPointLight===!0?c:a,n.localClippingEnabled&&R.clipShadows===!0&&Array.isArray(R.clippingPlanes)&&R.clippingPlanes.length!==0||R.displacementMap&&R.displacementScale!==0||R.alphaMap&&R.alphaTest>0||R.map&&R.alphaTest>0){let G=x.uuid,F=R.uuid,k=l[G];k===void 0&&(k={},l[G]=k);let q=k[F];q===void 0&&(q=x.clone(),k[F]=q,R.addEventListener("dispose",b)),x=q}if(x.visible=R.visible,x.wireframe=R.wireframe,_===Vn?x.side=R.shadowSide!==null?R.shadowSide:R.side:x.side=R.shadowSide!==null?R.shadowSide:d[R.side],x.alphaMap=R.alphaMap,x.alphaTest=R.alphaTest,x.map=R.map,x.clipShadows=R.clipShadows,x.clippingPlanes=R.clippingPlanes,x.clipIntersection=R.clipIntersection,x.displacementMap=R.displacementMap,x.displacementScale=R.displacementScale,x.displacementBias=R.displacementBias,x.wireframeLinewidth=R.wireframeLinewidth,x.linewidth=R.linewidth,C.isPointLight===!0&&x.isMeshDistanceMaterial===!0){let G=n.properties.get(x);G.light=C}return x}function y(v,R,C,_,x){if(v.visible===!1)return;if(v.layers.test(R.layers)&&(v.isMesh||v.isLine||v.isPoints)&&(v.castShadow||v.receiveShadow&&x===Vn)&&(!v.frustumCulled||i.intersectsObject(v))){v.modelViewMatrix.multiplyMatrices(C.matrixWorldInverse,v.matrixWorld);let F=e.update(v),k=v.material;if(Array.isArray(k)){let q=F.groups;for(let W=0,se=q.length;W<se;W++){let O=q[W],re=k[O.materialIndex];if(re&&re.visible){let ee=w(v,re,_,x);v.onBeforeShadow(n,v,R,C,F,ee,O),n.renderBufferDirect(C,null,F,ee,v,O),v.onAfterShadow(n,v,R,C,F,ee,O)}}}else if(k.visible){let q=w(v,k,_,x);v.onBeforeShadow(n,v,R,C,F,q,null),n.renderBufferDirect(C,null,F,q,v,null),v.onAfterShadow(n,v,R,C,F,q,null)}}let G=v.children;for(let F=0,k=G.length;F<k;F++)y(G[F],R,C,_,x)}function b(v){v.target.removeEventListener("dispose",b);for(let C in l){let _=l[C],x=v.target.uuid;x in _&&(_[x].dispose(),delete _[x])}}}var ME={[No]:ko,[Oo]:Wo,[zo]:Xo,[Oi]:Vo,[ko]:No,[Wo]:Oo,[Xo]:zo,[Vo]:Oi};function yE(n,e){function t(){let U=!1,Me=new bt,Z=null,K=new bt(0,0,0,0);return{setMask:function(Se){Z!==Se&&!U&&(n.colorMask(Se,Se,Se,Se),Z=Se)},setLocked:function(Se){U=Se},setClear:function(Se,Ce,Ne,ot,ft){ft===!0&&(Se*=ot,Ce*=ot,Ne*=ot),Me.set(Se,Ce,Ne,ot),K.equals(Me)===!1&&(n.clearColor(Se,Ce,Ne,ot),K.copy(Me))},reset:function(){U=!1,Z=null,K.set(-1,0,0,0)}}}function i(){let U=!1,Me=!1,Z=null,K=null,Se=null;return{setReversed:function(Ce){if(Me!==Ce){let Ne=e.get("EXT_clip_control");Ce?Ne.clipControlEXT(Ne.LOWER_LEFT_EXT,Ne.ZERO_TO_ONE_EXT):Ne.clipControlEXT(Ne.LOWER_LEFT_EXT,Ne.NEGATIVE_ONE_TO_ONE_EXT),Me=Ce;let ot=Se;Se=null,this.setClear(ot)}},getReversed:function(){return Me},setTest:function(Ce){Ce?ye(n.DEPTH_TEST):J(n.DEPTH_TEST)},setMask:function(Ce){Z!==Ce&&!U&&(n.depthMask(Ce),Z=Ce)},setFunc:function(Ce){if(Me&&(Ce=ME[Ce]),K!==Ce){switch(Ce){case No:n.depthFunc(n.NEVER);break;case ko:n.depthFunc(n.ALWAYS);break;case Oo:n.depthFunc(n.LESS);break;case Oi:n.depthFunc(n.LEQUAL);break;case zo:n.depthFunc(n.EQUAL);break;case Vo:n.depthFunc(n.GEQUAL);break;case Wo:n.depthFunc(n.GREATER);break;case Xo:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}K=Ce}},setLocked:function(Ce){U=Ce},setClear:function(Ce){Se!==Ce&&(Me&&(Ce=1-Ce),n.clearDepth(Ce),Se=Ce)},reset:function(){U=!1,Z=null,K=null,Se=null,Me=!1}}}function s(){let U=!1,Me=null,Z=null,K=null,Se=null,Ce=null,Ne=null,ot=null,ft=null;return{setTest:function(it){U||(it?ye(n.STENCIL_TEST):J(n.STENCIL_TEST))},setMask:function(it){Me!==it&&!U&&(n.stencilMask(it),Me=it)},setFunc:function(it,Dt,Xt){(Z!==it||K!==Dt||Se!==Xt)&&(n.stencilFunc(it,Dt,Xt),Z=it,K=Dt,Se=Xt)},setOp:function(it,Dt,Xt){(Ce!==it||Ne!==Dt||ot!==Xt)&&(n.stencilOp(it,Dt,Xt),Ce=it,Ne=Dt,ot=Xt)},setLocked:function(it){U=it},setClear:function(it){ft!==it&&(n.clearStencil(it),ft=it)},reset:function(){U=!1,Me=null,Z=null,K=null,Se=null,Ce=null,Ne=null,ot=null,ft=null}}}let r=new t,o=new i,a=new s,c=new WeakMap,l=new WeakMap,h={},d={},f=new WeakMap,E=[],p=null,m=!1,M=null,u=null,T=null,w=null,y=null,b=null,v=null,R=new ke(0,0,0),C=0,_=!1,x=null,I=null,G=null,F=null,k=null,q=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),W=!1,se=0,O=n.getParameter(n.VERSION);O.indexOf("WebGL")!==-1?(se=parseFloat(/^WebGL (\d)/.exec(O)[1]),W=se>=1):O.indexOf("OpenGL ES")!==-1&&(se=parseFloat(/^OpenGL ES (\d)/.exec(O)[1]),W=se>=2);let re=null,ee={},be=n.getParameter(n.SCISSOR_BOX),ce=n.getParameter(n.VIEWPORT),fe=new bt().fromArray(be),$=new bt().fromArray(ce);function Ee(U,Me,Z,K){let Se=new Uint8Array(4),Ce=n.createTexture();n.bindTexture(U,Ce),n.texParameteri(U,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(U,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let Ne=0;Ne<Z;Ne++)U===n.TEXTURE_3D||U===n.TEXTURE_2D_ARRAY?n.texImage3D(Me,0,n.RGBA,1,1,K,0,n.RGBA,n.UNSIGNED_BYTE,Se):n.texImage2D(Me+Ne,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,Se);return Ce}let Ae={};Ae[n.TEXTURE_2D]=Ee(n.TEXTURE_2D,n.TEXTURE_2D,1),Ae[n.TEXTURE_CUBE_MAP]=Ee(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ae[n.TEXTURE_2D_ARRAY]=Ee(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),Ae[n.TEXTURE_3D]=Ee(n.TEXTURE_3D,n.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),ye(n.DEPTH_TEST),o.setFunc(Oi),N(!1),Ue(Rl),ye(n.CULL_FACE),B(ri);function ye(U){h[U]!==!0&&(n.enable(U),h[U]=!0)}function J(U){h[U]!==!1&&(n.disable(U),h[U]=!1)}function ge(U,Me){return d[U]!==Me?(n.bindFramebuffer(U,Me),d[U]=Me,U===n.DRAW_FRAMEBUFFER&&(d[n.FRAMEBUFFER]=Me),U===n.FRAMEBUFFER&&(d[n.DRAW_FRAMEBUFFER]=Me),!0):!1}function j(U,Me){let Z=E,K=!1;if(U){Z=f.get(Me),Z===void 0&&(Z=[],f.set(Me,Z));let Se=U.textures;if(Z.length!==Se.length||Z[0]!==n.COLOR_ATTACHMENT0){for(let Ce=0,Ne=Se.length;Ce<Ne;Ce++)Z[Ce]=n.COLOR_ATTACHMENT0+Ce;Z.length=Se.length,K=!0}}else Z[0]!==n.BACK&&(Z[0]=n.BACK,K=!0);K&&n.drawBuffers(Z)}function te(U){return p!==U?(n.useProgram(U),p=U,!0):!1}let _e={[Ti]:n.FUNC_ADD,[ih]:n.FUNC_SUBTRACT,[sh]:n.FUNC_REVERSE_SUBTRACT};_e[rh]=n.MIN,_e[oh]=n.MAX;let he={[ah]:n.ZERO,[lh]:n.ONE,[ch]:n.SRC_COLOR,[ao]:n.SRC_ALPHA,[mh]:n.SRC_ALPHA_SATURATE,[fh]:n.DST_COLOR,[dh]:n.DST_ALPHA,[hh]:n.ONE_MINUS_SRC_COLOR,[lo]:n.ONE_MINUS_SRC_ALPHA,[ph]:n.ONE_MINUS_DST_COLOR,[uh]:n.ONE_MINUS_DST_ALPHA,[Eh]:n.CONSTANT_COLOR,[gh]:n.ONE_MINUS_CONSTANT_COLOR,[Mh]:n.CONSTANT_ALPHA,[yh]:n.ONE_MINUS_CONSTANT_ALPHA};function B(U,Me,Z,K,Se,Ce,Ne,ot,ft,it){if(U===ri){m===!0&&(J(n.BLEND),m=!1);return}if(m===!1&&(ye(n.BLEND),m=!0),U!==nh){if(U!==M||it!==_){if((u!==Ti||y!==Ti)&&(n.blendEquation(n.FUNC_ADD),u=Ti,y=Ti),it)switch(U){case ki:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Wn:n.blendFunc(n.ONE,n.ONE);break;case Al:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Hl:n.blendFuncSeparate(n.ZERO,n.SRC_COLOR,n.ZERO,n.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",U);break}else switch(U){case ki:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Wn:n.blendFunc(n.SRC_ALPHA,n.ONE);break;case Al:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Hl:n.blendFunc(n.ZERO,n.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",U);break}T=null,w=null,b=null,v=null,R.set(0,0,0),C=0,M=U,_=it}return}Se=Se||Me,Ce=Ce||Z,Ne=Ne||K,(Me!==u||Se!==y)&&(n.blendEquationSeparate(_e[Me],_e[Se]),u=Me,y=Se),(Z!==T||K!==w||Ce!==b||Ne!==v)&&(n.blendFuncSeparate(he[Z],he[K],he[Ce],he[Ne]),T=Z,w=K,b=Ce,v=Ne),(ot.equals(R)===!1||ft!==C)&&(n.blendColor(ot.r,ot.g,ot.b,ft),R.copy(ot),C=ft),M=U,_=!1}function xe(U,Me){U.side===Tt?J(n.CULL_FACE):ye(n.CULL_FACE);let Z=U.side===en;Me&&(Z=!Z),N(Z),U.blending===ki&&U.transparent===!1?B(ri):B(U.blending,U.blendEquation,U.blendSrc,U.blendDst,U.blendEquationAlpha,U.blendSrcAlpha,U.blendDstAlpha,U.blendColor,U.blendAlpha,U.premultipliedAlpha),o.setFunc(U.depthFunc),o.setTest(U.depthTest),o.setMask(U.depthWrite),r.setMask(U.colorWrite);let K=U.stencilWrite;a.setTest(K),K&&(a.setMask(U.stencilWriteMask),a.setFunc(U.stencilFunc,U.stencilRef,U.stencilFuncMask),a.setOp(U.stencilFail,U.stencilZFail,U.stencilZPass)),ae(U.polygonOffset,U.polygonOffsetFactor,U.polygonOffsetUnits),U.alphaToCoverage===!0?ye(n.SAMPLE_ALPHA_TO_COVERAGE):J(n.SAMPLE_ALPHA_TO_COVERAGE)}function N(U){x!==U&&(U?n.frontFace(n.CW):n.frontFace(n.CCW),x=U)}function Ue(U){U!==eh?(ye(n.CULL_FACE),U!==I&&(U===Rl?n.cullFace(n.BACK):U===th?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):J(n.CULL_FACE),I=U}function H(U){U!==G&&(W&&n.lineWidth(U),G=U)}function ae(U,Me,Z){U?(ye(n.POLYGON_OFFSET_FILL),(F!==Me||k!==Z)&&(n.polygonOffset(Me,Z),F=Me,k=Z)):J(n.POLYGON_OFFSET_FILL)}function He(U){U?ye(n.SCISSOR_TEST):J(n.SCISSOR_TEST)}function L(U){U===void 0&&(U=n.TEXTURE0+q-1),re!==U&&(n.activeTexture(U),re=U)}function S(U,Me,Z){Z===void 0&&(re===null?Z=n.TEXTURE0+q-1:Z=re);let K=ee[Z];K===void 0&&(K={type:void 0,texture:void 0},ee[Z]=K),(K.type!==U||K.texture!==Me)&&(re!==Z&&(n.activeTexture(Z),re=Z),n.bindTexture(U,Me||Ae[U]),K.type=U,K.texture=Me)}function z(){let U=ee[re];U!==void 0&&U.type!==void 0&&(n.bindTexture(U.type,null),U.type=void 0,U.texture=void 0)}function oe(){try{n.compressedTexImage2D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function me(){try{n.compressedTexImage3D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function pe(){try{n.texSubImage2D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function We(){try{n.texSubImage3D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Be(){try{n.compressedTexSubImage2D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function de(){try{n.compressedTexSubImage3D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Ke(){try{n.texStorage2D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Te(){try{n.texStorage3D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Le(){try{n.texImage2D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Je(){try{n.texImage3D(...arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function je(U){fe.equals(U)===!1&&(n.scissor(U.x,U.y,U.z,U.w),fe.copy(U))}function Oe(U){$.equals(U)===!1&&(n.viewport(U.x,U.y,U.z,U.w),$.copy(U))}function Pe(U,Me){let Z=l.get(Me);Z===void 0&&(Z=new WeakMap,l.set(Me,Z));let K=Z.get(U);K===void 0&&(K=n.getUniformBlockIndex(Me,U.name),Z.set(U,K))}function we(U,Me){let K=l.get(Me).get(U);c.get(Me)!==K&&(n.uniformBlockBinding(Me,K,U.__bindingPointIndex),c.set(Me,K))}function Ie(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),o.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),h={},re=null,ee={},d={},f=new WeakMap,E=[],p=null,m=!1,M=null,u=null,T=null,w=null,y=null,b=null,v=null,R=new ke(0,0,0),C=0,_=!1,x=null,I=null,G=null,F=null,k=null,fe.set(0,0,n.canvas.width,n.canvas.height),$.set(0,0,n.canvas.width,n.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:ye,disable:J,bindFramebuffer:ge,drawBuffers:j,useProgram:te,setBlending:B,setMaterial:xe,setFlipSided:N,setCullFace:Ue,setLineWidth:H,setPolygonOffset:ae,setScissorTest:He,activeTexture:L,bindTexture:S,unbindTexture:z,compressedTexImage2D:oe,compressedTexImage3D:me,texImage2D:Le,texImage3D:Je,updateUBOMapping:Pe,uniformBlockBinding:we,texStorage2D:Ke,texStorage3D:Te,texSubImage2D:pe,texSubImage3D:We,compressedTexSubImage2D:Be,compressedTexSubImage3D:de,scissor:je,viewport:Oe,reset:Ie}}function xE(n,e,t,i,s,r,o){let a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Ge,h=new WeakMap,d,f=new WeakMap,E=!1;try{E=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(L,S){return E?new OffscreenCanvas(L,S):js("canvas")}function m(L,S,z){let oe=1,me=He(L);if((me.width>z||me.height>z)&&(oe=z/Math.max(me.width,me.height)),oe<1)if(typeof HTMLImageElement<"u"&&L instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&L instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&L instanceof ImageBitmap||typeof VideoFrame<"u"&&L instanceof VideoFrame){let pe=Math.floor(oe*me.width),We=Math.floor(oe*me.height);d===void 0&&(d=p(pe,We));let Be=S?p(pe,We):d;return Be.width=pe,Be.height=We,Be.getContext("2d").drawImage(L,0,0,pe,We),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+me.width+"x"+me.height+") to ("+pe+"x"+We+")."),Be}else return"data"in L&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+me.width+"x"+me.height+")."),L;return L}function M(L){return L.generateMipmaps}function u(L){n.generateMipmap(L)}function T(L){return L.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:L.isWebGL3DRenderTarget?n.TEXTURE_3D:L.isWebGLArrayRenderTarget||L.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function w(L,S,z,oe,me=!1){if(L!==null){if(n[L]!==void 0)return n[L];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+L+"'")}let pe=S;if(S===n.RED&&(z===n.FLOAT&&(pe=n.R32F),z===n.HALF_FLOAT&&(pe=n.R16F),z===n.UNSIGNED_BYTE&&(pe=n.R8)),S===n.RED_INTEGER&&(z===n.UNSIGNED_BYTE&&(pe=n.R8UI),z===n.UNSIGNED_SHORT&&(pe=n.R16UI),z===n.UNSIGNED_INT&&(pe=n.R32UI),z===n.BYTE&&(pe=n.R8I),z===n.SHORT&&(pe=n.R16I),z===n.INT&&(pe=n.R32I)),S===n.RG&&(z===n.FLOAT&&(pe=n.RG32F),z===n.HALF_FLOAT&&(pe=n.RG16F),z===n.UNSIGNED_BYTE&&(pe=n.RG8)),S===n.RG_INTEGER&&(z===n.UNSIGNED_BYTE&&(pe=n.RG8UI),z===n.UNSIGNED_SHORT&&(pe=n.RG16UI),z===n.UNSIGNED_INT&&(pe=n.RG32UI),z===n.BYTE&&(pe=n.RG8I),z===n.SHORT&&(pe=n.RG16I),z===n.INT&&(pe=n.RG32I)),S===n.RGB_INTEGER&&(z===n.UNSIGNED_BYTE&&(pe=n.RGB8UI),z===n.UNSIGNED_SHORT&&(pe=n.RGB16UI),z===n.UNSIGNED_INT&&(pe=n.RGB32UI),z===n.BYTE&&(pe=n.RGB8I),z===n.SHORT&&(pe=n.RGB16I),z===n.INT&&(pe=n.RGB32I)),S===n.RGBA_INTEGER&&(z===n.UNSIGNED_BYTE&&(pe=n.RGBA8UI),z===n.UNSIGNED_SHORT&&(pe=n.RGBA16UI),z===n.UNSIGNED_INT&&(pe=n.RGBA32UI),z===n.BYTE&&(pe=n.RGBA8I),z===n.SHORT&&(pe=n.RGBA16I),z===n.INT&&(pe=n.RGBA32I)),S===n.RGB&&z===n.UNSIGNED_INT_5_9_9_9_REV&&(pe=n.RGB9_E5),S===n.RGBA){let We=me?$s:_t.getTransfer(oe);z===n.FLOAT&&(pe=n.RGBA32F),z===n.HALF_FLOAT&&(pe=n.RGBA16F),z===n.UNSIGNED_BYTE&&(pe=We===Rt?n.SRGB8_ALPHA8:n.RGBA8),z===n.UNSIGNED_SHORT_4_4_4_4&&(pe=n.RGBA4),z===n.UNSIGNED_SHORT_5_5_5_1&&(pe=n.RGB5_A1)}return(pe===n.R16F||pe===n.R32F||pe===n.RG16F||pe===n.RG32F||pe===n.RGBA16F||pe===n.RGBA32F)&&e.get("EXT_color_buffer_float"),pe}function y(L,S){let z;return L?S===null||S===Ci||S===Ds?z=n.DEPTH24_STENCIL8:S===Yn?z=n.DEPTH32F_STENCIL8:S===Is&&(z=n.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):S===null||S===Ci||S===Ds?z=n.DEPTH_COMPONENT24:S===Yn?z=n.DEPTH_COMPONENT32F:S===Is&&(z=n.DEPTH_COMPONENT16),z}function b(L,S){return M(L)===!0||L.isFramebufferTexture&&L.minFilter!==mn&&L.minFilter!==Gn?Math.log2(Math.max(S.width,S.height))+1:L.mipmaps!==void 0&&L.mipmaps.length>0?L.mipmaps.length:L.isCompressedTexture&&Array.isArray(L.image)?S.mipmaps.length:1}function v(L){let S=L.target;S.removeEventListener("dispose",v),C(S),S.isVideoTexture&&h.delete(S)}function R(L){let S=L.target;S.removeEventListener("dispose",R),x(S)}function C(L){let S=i.get(L);if(S.__webglInit===void 0)return;let z=L.source,oe=f.get(z);if(oe){let me=oe[S.__cacheKey];me.usedTimes--,me.usedTimes===0&&_(L),Object.keys(oe).length===0&&f.delete(z)}i.remove(L)}function _(L){let S=i.get(L);n.deleteTexture(S.__webglTexture);let z=L.source,oe=f.get(z);delete oe[S.__cacheKey],o.memory.textures--}function x(L){let S=i.get(L);if(L.depthTexture&&(L.depthTexture.dispose(),i.remove(L.depthTexture)),L.isWebGLCubeRenderTarget)for(let oe=0;oe<6;oe++){if(Array.isArray(S.__webglFramebuffer[oe]))for(let me=0;me<S.__webglFramebuffer[oe].length;me++)n.deleteFramebuffer(S.__webglFramebuffer[oe][me]);else n.deleteFramebuffer(S.__webglFramebuffer[oe]);S.__webglDepthbuffer&&n.deleteRenderbuffer(S.__webglDepthbuffer[oe])}else{if(Array.isArray(S.__webglFramebuffer))for(let oe=0;oe<S.__webglFramebuffer.length;oe++)n.deleteFramebuffer(S.__webglFramebuffer[oe]);else n.deleteFramebuffer(S.__webglFramebuffer);if(S.__webglDepthbuffer&&n.deleteRenderbuffer(S.__webglDepthbuffer),S.__webglMultisampledFramebuffer&&n.deleteFramebuffer(S.__webglMultisampledFramebuffer),S.__webglColorRenderbuffer)for(let oe=0;oe<S.__webglColorRenderbuffer.length;oe++)S.__webglColorRenderbuffer[oe]&&n.deleteRenderbuffer(S.__webglColorRenderbuffer[oe]);S.__webglDepthRenderbuffer&&n.deleteRenderbuffer(S.__webglDepthRenderbuffer)}let z=L.textures;for(let oe=0,me=z.length;oe<me;oe++){let pe=i.get(z[oe]);pe.__webglTexture&&(n.deleteTexture(pe.__webglTexture),o.memory.textures--),i.remove(z[oe])}i.remove(L)}let I=0;function G(){I=0}function F(){let L=I;return L>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+L+" texture units while this GPU supports only "+s.maxTextures),I+=1,L}function k(L){let S=[];return S.push(L.wrapS),S.push(L.wrapT),S.push(L.wrapR||0),S.push(L.magFilter),S.push(L.minFilter),S.push(L.anisotropy),S.push(L.internalFormat),S.push(L.format),S.push(L.type),S.push(L.generateMipmaps),S.push(L.premultiplyAlpha),S.push(L.flipY),S.push(L.unpackAlignment),S.push(L.colorSpace),S.join()}function q(L,S){let z=i.get(L);if(L.isVideoTexture&&H(L),L.isRenderTargetTexture===!1&&L.version>0&&z.__version!==L.version){let oe=L.image;if(oe===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(oe.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{$(z,L,S);return}}t.bindTexture(n.TEXTURE_2D,z.__webglTexture,n.TEXTURE0+S)}function W(L,S){let z=i.get(L);if(L.version>0&&z.__version!==L.version){$(z,L,S);return}t.bindTexture(n.TEXTURE_2D_ARRAY,z.__webglTexture,n.TEXTURE0+S)}function se(L,S){let z=i.get(L);if(L.version>0&&z.__version!==L.version){$(z,L,S);return}t.bindTexture(n.TEXTURE_3D,z.__webglTexture,n.TEXTURE0+S)}function O(L,S){let z=i.get(L);if(L.version>0&&z.__version!==L.version){Ee(z,L,S);return}t.bindTexture(n.TEXTURE_CUBE_MAP,z.__webglTexture,n.TEXTURE0+S)}let re={[ii]:n.REPEAT,[xi]:n.CLAMP_TO_EDGE,[co]:n.MIRRORED_REPEAT},ee={[mn]:n.NEAREST,[Ch]:n.NEAREST_MIPMAP_NEAREST,[Tr]:n.NEAREST_MIPMAP_LINEAR,[Gn]:n.LINEAR,[Jo]:n.LINEAR_MIPMAP_NEAREST,[Ri]:n.LINEAR_MIPMAP_LINEAR},be={[Ih]:n.NEVER,[Fh]:n.ALWAYS,[Dh]:n.LESS,[Wl]:n.LEQUAL,[Lh]:n.EQUAL,[Uh]:n.GEQUAL,[Bh]:n.GREATER,[Gh]:n.NOTEQUAL};function ce(L,S){if(S.type===Yn&&e.has("OES_texture_float_linear")===!1&&(S.magFilter===Gn||S.magFilter===Jo||S.magFilter===Tr||S.magFilter===Ri||S.minFilter===Gn||S.minFilter===Jo||S.minFilter===Tr||S.minFilter===Ri)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(L,n.TEXTURE_WRAP_S,re[S.wrapS]),n.texParameteri(L,n.TEXTURE_WRAP_T,re[S.wrapT]),(L===n.TEXTURE_3D||L===n.TEXTURE_2D_ARRAY)&&n.texParameteri(L,n.TEXTURE_WRAP_R,re[S.wrapR]),n.texParameteri(L,n.TEXTURE_MAG_FILTER,ee[S.magFilter]),n.texParameteri(L,n.TEXTURE_MIN_FILTER,ee[S.minFilter]),S.compareFunction&&(n.texParameteri(L,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(L,n.TEXTURE_COMPARE_FUNC,be[S.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(S.magFilter===mn||S.minFilter!==Tr&&S.minFilter!==Ri||S.type===Yn&&e.has("OES_texture_float_linear")===!1)return;if(S.anisotropy>1||i.get(S).__currentAnisotropy){let z=e.get("EXT_texture_filter_anisotropic");n.texParameterf(L,z.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(S.anisotropy,s.getMaxAnisotropy())),i.get(S).__currentAnisotropy=S.anisotropy}}}function fe(L,S){let z=!1;L.__webglInit===void 0&&(L.__webglInit=!0,S.addEventListener("dispose",v));let oe=S.source,me=f.get(oe);me===void 0&&(me={},f.set(oe,me));let pe=k(S);if(pe!==L.__cacheKey){me[pe]===void 0&&(me[pe]={texture:n.createTexture(),usedTimes:0},o.memory.textures++,z=!0),me[pe].usedTimes++;let We=me[L.__cacheKey];We!==void 0&&(me[L.__cacheKey].usedTimes--,We.usedTimes===0&&_(S)),L.__cacheKey=pe,L.__webglTexture=me[pe].texture}return z}function $(L,S,z){let oe=n.TEXTURE_2D;(S.isDataArrayTexture||S.isCompressedArrayTexture)&&(oe=n.TEXTURE_2D_ARRAY),S.isData3DTexture&&(oe=n.TEXTURE_3D);let me=fe(L,S),pe=S.source;t.bindTexture(oe,L.__webglTexture,n.TEXTURE0+z);let We=i.get(pe);if(pe.version!==We.__version||me===!0){t.activeTexture(n.TEXTURE0+z);let Be=_t.getPrimaries(_t.workingColorSpace),de=S.colorSpace===ai?null:_t.getPrimaries(S.colorSpace),Ke=S.colorSpace===ai||Be===de?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,S.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,S.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,S.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ke);let Te=m(S.image,!1,s.maxTextureSize);Te=ae(S,Te);let Le=r.convert(S.format,S.colorSpace),Je=r.convert(S.type),je=w(S.internalFormat,Le,Je,S.colorSpace,S.isVideoTexture);ce(oe,S);let Oe,Pe=S.mipmaps,we=S.isVideoTexture!==!0,Ie=We.__version===void 0||me===!0,U=pe.dataReady,Me=b(S,Te);if(S.isDepthTexture)je=y(S.format===Ls,S.type),Ie&&(we?t.texStorage2D(n.TEXTURE_2D,1,je,Te.width,Te.height):t.texImage2D(n.TEXTURE_2D,0,je,Te.width,Te.height,0,Le,Je,null));else if(S.isDataTexture)if(Pe.length>0){we&&Ie&&t.texStorage2D(n.TEXTURE_2D,Me,je,Pe[0].width,Pe[0].height);for(let Z=0,K=Pe.length;Z<K;Z++)Oe=Pe[Z],we?U&&t.texSubImage2D(n.TEXTURE_2D,Z,0,0,Oe.width,Oe.height,Le,Je,Oe.data):t.texImage2D(n.TEXTURE_2D,Z,je,Oe.width,Oe.height,0,Le,Je,Oe.data);S.generateMipmaps=!1}else we?(Ie&&t.texStorage2D(n.TEXTURE_2D,Me,je,Te.width,Te.height),U&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,Te.width,Te.height,Le,Je,Te.data)):t.texImage2D(n.TEXTURE_2D,0,je,Te.width,Te.height,0,Le,Je,Te.data);else if(S.isCompressedTexture)if(S.isCompressedArrayTexture){we&&Ie&&t.texStorage3D(n.TEXTURE_2D_ARRAY,Me,je,Pe[0].width,Pe[0].height,Te.depth);for(let Z=0,K=Pe.length;Z<K;Z++)if(Oe=Pe[Z],S.format!==gn)if(Le!==null)if(we){if(U)if(S.layerUpdates.size>0){let Se=Ql(Oe.width,Oe.height,S.format,S.type);for(let Ce of S.layerUpdates){let Ne=Oe.data.subarray(Ce*Se/Oe.data.BYTES_PER_ELEMENT,(Ce+1)*Se/Oe.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,Z,0,0,Ce,Oe.width,Oe.height,1,Le,Ne)}S.clearLayerUpdates()}else t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,Z,0,0,0,Oe.width,Oe.height,Te.depth,Le,Oe.data)}else t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,Z,je,Oe.width,Oe.height,Te.depth,0,Oe.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else we?U&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,Z,0,0,0,Oe.width,Oe.height,Te.depth,Le,Je,Oe.data):t.texImage3D(n.TEXTURE_2D_ARRAY,Z,je,Oe.width,Oe.height,Te.depth,0,Le,Je,Oe.data)}else{we&&Ie&&t.texStorage2D(n.TEXTURE_2D,Me,je,Pe[0].width,Pe[0].height);for(let Z=0,K=Pe.length;Z<K;Z++)Oe=Pe[Z],S.format!==gn?Le!==null?we?U&&t.compressedTexSubImage2D(n.TEXTURE_2D,Z,0,0,Oe.width,Oe.height,Le,Oe.data):t.compressedTexImage2D(n.TEXTURE_2D,Z,je,Oe.width,Oe.height,0,Oe.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):we?U&&t.texSubImage2D(n.TEXTURE_2D,Z,0,0,Oe.width,Oe.height,Le,Je,Oe.data):t.texImage2D(n.TEXTURE_2D,Z,je,Oe.width,Oe.height,0,Le,Je,Oe.data)}else if(S.isDataArrayTexture)if(we){if(Ie&&t.texStorage3D(n.TEXTURE_2D_ARRAY,Me,je,Te.width,Te.height,Te.depth),U)if(S.layerUpdates.size>0){let Z=Ql(Te.width,Te.height,S.format,S.type);for(let K of S.layerUpdates){let Se=Te.data.subarray(K*Z/Te.data.BYTES_PER_ELEMENT,(K+1)*Z/Te.data.BYTES_PER_ELEMENT);t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,K,Te.width,Te.height,1,Le,Je,Se)}S.clearLayerUpdates()}else t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,Te.width,Te.height,Te.depth,Le,Je,Te.data)}else t.texImage3D(n.TEXTURE_2D_ARRAY,0,je,Te.width,Te.height,Te.depth,0,Le,Je,Te.data);else if(S.isData3DTexture)we?(Ie&&t.texStorage3D(n.TEXTURE_3D,Me,je,Te.width,Te.height,Te.depth),U&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,Te.width,Te.height,Te.depth,Le,Je,Te.data)):t.texImage3D(n.TEXTURE_3D,0,je,Te.width,Te.height,Te.depth,0,Le,Je,Te.data);else if(S.isFramebufferTexture){if(Ie)if(we)t.texStorage2D(n.TEXTURE_2D,Me,je,Te.width,Te.height);else{let Z=Te.width,K=Te.height;for(let Se=0;Se<Me;Se++)t.texImage2D(n.TEXTURE_2D,Se,je,Z,K,0,Le,Je,null),Z>>=1,K>>=1}}else if(Pe.length>0){if(we&&Ie){let Z=He(Pe[0]);t.texStorage2D(n.TEXTURE_2D,Me,je,Z.width,Z.height)}for(let Z=0,K=Pe.length;Z<K;Z++)Oe=Pe[Z],we?U&&t.texSubImage2D(n.TEXTURE_2D,Z,0,0,Le,Je,Oe):t.texImage2D(n.TEXTURE_2D,Z,je,Le,Je,Oe);S.generateMipmaps=!1}else if(we){if(Ie){let Z=He(Te);t.texStorage2D(n.TEXTURE_2D,Me,je,Z.width,Z.height)}U&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,Le,Je,Te)}else t.texImage2D(n.TEXTURE_2D,0,je,Le,Je,Te);M(S)&&u(oe),We.__version=pe.version,S.onUpdate&&S.onUpdate(S)}L.__version=S.version}function Ee(L,S,z){if(S.image.length!==6)return;let oe=fe(L,S),me=S.source;t.bindTexture(n.TEXTURE_CUBE_MAP,L.__webglTexture,n.TEXTURE0+z);let pe=i.get(me);if(me.version!==pe.__version||oe===!0){t.activeTexture(n.TEXTURE0+z);let We=_t.getPrimaries(_t.workingColorSpace),Be=S.colorSpace===ai?null:_t.getPrimaries(S.colorSpace),de=S.colorSpace===ai||We===Be?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,S.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,S.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,S.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,de);let Ke=S.isCompressedTexture||S.image[0].isCompressedTexture,Te=S.image[0]&&S.image[0].isDataTexture,Le=[];for(let K=0;K<6;K++)!Ke&&!Te?Le[K]=m(S.image[K],!0,s.maxCubemapSize):Le[K]=Te?S.image[K].image:S.image[K],Le[K]=ae(S,Le[K]);let Je=Le[0],je=r.convert(S.format,S.colorSpace),Oe=r.convert(S.type),Pe=w(S.internalFormat,je,Oe,S.colorSpace),we=S.isVideoTexture!==!0,Ie=pe.__version===void 0||oe===!0,U=me.dataReady,Me=b(S,Je);ce(n.TEXTURE_CUBE_MAP,S);let Z;if(Ke){we&&Ie&&t.texStorage2D(n.TEXTURE_CUBE_MAP,Me,Pe,Je.width,Je.height);for(let K=0;K<6;K++){Z=Le[K].mipmaps;for(let Se=0;Se<Z.length;Se++){let Ce=Z[Se];S.format!==gn?je!==null?we?U&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Se,0,0,Ce.width,Ce.height,je,Ce.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Se,Pe,Ce.width,Ce.height,0,Ce.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):we?U&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Se,0,0,Ce.width,Ce.height,je,Oe,Ce.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Se,Pe,Ce.width,Ce.height,0,je,Oe,Ce.data)}}}else{if(Z=S.mipmaps,we&&Ie){Z.length>0&&Me++;let K=He(Le[0]);t.texStorage2D(n.TEXTURE_CUBE_MAP,Me,Pe,K.width,K.height)}for(let K=0;K<6;K++)if(Te){we?U&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,0,0,Le[K].width,Le[K].height,je,Oe,Le[K].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,Pe,Le[K].width,Le[K].height,0,je,Oe,Le[K].data);for(let Se=0;Se<Z.length;Se++){let Ne=Z[Se].image[K].image;we?U&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Se+1,0,0,Ne.width,Ne.height,je,Oe,Ne.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Se+1,Pe,Ne.width,Ne.height,0,je,Oe,Ne.data)}}else{we?U&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,0,0,je,Oe,Le[K]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,Pe,je,Oe,Le[K]);for(let Se=0;Se<Z.length;Se++){let Ce=Z[Se];we?U&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Se+1,0,0,je,Oe,Ce.image[K]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Se+1,Pe,je,Oe,Ce.image[K])}}}M(S)&&u(n.TEXTURE_CUBE_MAP),pe.__version=me.version,S.onUpdate&&S.onUpdate(S)}L.__version=S.version}function Ae(L,S,z,oe,me,pe){let We=r.convert(z.format,z.colorSpace),Be=r.convert(z.type),de=w(z.internalFormat,We,Be,z.colorSpace),Ke=i.get(S),Te=i.get(z);if(Te.__renderTarget=S,!Ke.__hasExternalTextures){let Le=Math.max(1,S.width>>pe),Je=Math.max(1,S.height>>pe);me===n.TEXTURE_3D||me===n.TEXTURE_2D_ARRAY?t.texImage3D(me,pe,de,Le,Je,S.depth,0,We,Be,null):t.texImage2D(me,pe,de,Le,Je,0,We,Be,null)}t.bindFramebuffer(n.FRAMEBUFFER,L),Ue(S)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,oe,me,Te.__webglTexture,0,N(S)):(me===n.TEXTURE_2D||me>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&me<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,oe,me,Te.__webglTexture,pe),t.bindFramebuffer(n.FRAMEBUFFER,null)}function ye(L,S,z){if(n.bindRenderbuffer(n.RENDERBUFFER,L),S.depthBuffer){let oe=S.depthTexture,me=oe&&oe.isDepthTexture?oe.type:null,pe=y(S.stencilBuffer,me),We=S.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Be=N(S);Ue(S)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,Be,pe,S.width,S.height):z?n.renderbufferStorageMultisample(n.RENDERBUFFER,Be,pe,S.width,S.height):n.renderbufferStorage(n.RENDERBUFFER,pe,S.width,S.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,We,n.RENDERBUFFER,L)}else{let oe=S.textures;for(let me=0;me<oe.length;me++){let pe=oe[me],We=r.convert(pe.format,pe.colorSpace),Be=r.convert(pe.type),de=w(pe.internalFormat,We,Be,pe.colorSpace),Ke=N(S);z&&Ue(S)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,Ke,de,S.width,S.height):Ue(S)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,Ke,de,S.width,S.height):n.renderbufferStorage(n.RENDERBUFFER,de,S.width,S.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function J(L,S){if(S&&S.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(n.FRAMEBUFFER,L),!(S.depthTexture&&S.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let oe=i.get(S.depthTexture);oe.__renderTarget=S,(!oe.__webglTexture||S.depthTexture.image.width!==S.width||S.depthTexture.image.height!==S.height)&&(S.depthTexture.image.width=S.width,S.depthTexture.image.height=S.height,S.depthTexture.needsUpdate=!0),q(S.depthTexture,0);let me=oe.__webglTexture,pe=N(S);if(S.depthTexture.format===_s)Ue(S)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,me,0,pe):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,me,0);else if(S.depthTexture.format===Ls)Ue(S)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,me,0,pe):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,me,0);else throw new Error("Unknown depthTexture format")}function ge(L){let S=i.get(L),z=L.isWebGLCubeRenderTarget===!0;if(S.__boundDepthTexture!==L.depthTexture){let oe=L.depthTexture;if(S.__depthDisposeCallback&&S.__depthDisposeCallback(),oe){let me=()=>{delete S.__boundDepthTexture,delete S.__depthDisposeCallback,oe.removeEventListener("dispose",me)};oe.addEventListener("dispose",me),S.__depthDisposeCallback=me}S.__boundDepthTexture=oe}if(L.depthTexture&&!S.__autoAllocateDepthBuffer){if(z)throw new Error("target.depthTexture not supported in Cube render targets");J(S.__webglFramebuffer,L)}else if(z){S.__webglDepthbuffer=[];for(let oe=0;oe<6;oe++)if(t.bindFramebuffer(n.FRAMEBUFFER,S.__webglFramebuffer[oe]),S.__webglDepthbuffer[oe]===void 0)S.__webglDepthbuffer[oe]=n.createRenderbuffer(),ye(S.__webglDepthbuffer[oe],L,!1);else{let me=L.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,pe=S.__webglDepthbuffer[oe];n.bindRenderbuffer(n.RENDERBUFFER,pe),n.framebufferRenderbuffer(n.FRAMEBUFFER,me,n.RENDERBUFFER,pe)}}else if(t.bindFramebuffer(n.FRAMEBUFFER,S.__webglFramebuffer),S.__webglDepthbuffer===void 0)S.__webglDepthbuffer=n.createRenderbuffer(),ye(S.__webglDepthbuffer,L,!1);else{let oe=L.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,me=S.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,me),n.framebufferRenderbuffer(n.FRAMEBUFFER,oe,n.RENDERBUFFER,me)}t.bindFramebuffer(n.FRAMEBUFFER,null)}function j(L,S,z){let oe=i.get(L);S!==void 0&&Ae(oe.__webglFramebuffer,L,L.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),z!==void 0&&ge(L)}function te(L){let S=L.texture,z=i.get(L),oe=i.get(S);L.addEventListener("dispose",R);let me=L.textures,pe=L.isWebGLCubeRenderTarget===!0,We=me.length>1;if(We||(oe.__webglTexture===void 0&&(oe.__webglTexture=n.createTexture()),oe.__version=S.version,o.memory.textures++),pe){z.__webglFramebuffer=[];for(let Be=0;Be<6;Be++)if(S.mipmaps&&S.mipmaps.length>0){z.__webglFramebuffer[Be]=[];for(let de=0;de<S.mipmaps.length;de++)z.__webglFramebuffer[Be][de]=n.createFramebuffer()}else z.__webglFramebuffer[Be]=n.createFramebuffer()}else{if(S.mipmaps&&S.mipmaps.length>0){z.__webglFramebuffer=[];for(let Be=0;Be<S.mipmaps.length;Be++)z.__webglFramebuffer[Be]=n.createFramebuffer()}else z.__webglFramebuffer=n.createFramebuffer();if(We)for(let Be=0,de=me.length;Be<de;Be++){let Ke=i.get(me[Be]);Ke.__webglTexture===void 0&&(Ke.__webglTexture=n.createTexture(),o.memory.textures++)}if(L.samples>0&&Ue(L)===!1){z.__webglMultisampledFramebuffer=n.createFramebuffer(),z.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,z.__webglMultisampledFramebuffer);for(let Be=0;Be<me.length;Be++){let de=me[Be];z.__webglColorRenderbuffer[Be]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,z.__webglColorRenderbuffer[Be]);let Ke=r.convert(de.format,de.colorSpace),Te=r.convert(de.type),Le=w(de.internalFormat,Ke,Te,de.colorSpace,L.isXRRenderTarget===!0),Je=N(L);n.renderbufferStorageMultisample(n.RENDERBUFFER,Je,Le,L.width,L.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Be,n.RENDERBUFFER,z.__webglColorRenderbuffer[Be])}n.bindRenderbuffer(n.RENDERBUFFER,null),L.depthBuffer&&(z.__webglDepthRenderbuffer=n.createRenderbuffer(),ye(z.__webglDepthRenderbuffer,L,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if(pe){t.bindTexture(n.TEXTURE_CUBE_MAP,oe.__webglTexture),ce(n.TEXTURE_CUBE_MAP,S);for(let Be=0;Be<6;Be++)if(S.mipmaps&&S.mipmaps.length>0)for(let de=0;de<S.mipmaps.length;de++)Ae(z.__webglFramebuffer[Be][de],L,S,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,de);else Ae(z.__webglFramebuffer[Be],L,S,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,0);M(S)&&u(n.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(We){for(let Be=0,de=me.length;Be<de;Be++){let Ke=me[Be],Te=i.get(Ke);t.bindTexture(n.TEXTURE_2D,Te.__webglTexture),ce(n.TEXTURE_2D,Ke),Ae(z.__webglFramebuffer,L,Ke,n.COLOR_ATTACHMENT0+Be,n.TEXTURE_2D,0),M(Ke)&&u(n.TEXTURE_2D)}t.unbindTexture()}else{let Be=n.TEXTURE_2D;if((L.isWebGL3DRenderTarget||L.isWebGLArrayRenderTarget)&&(Be=L.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(Be,oe.__webglTexture),ce(Be,S),S.mipmaps&&S.mipmaps.length>0)for(let de=0;de<S.mipmaps.length;de++)Ae(z.__webglFramebuffer[de],L,S,n.COLOR_ATTACHMENT0,Be,de);else Ae(z.__webglFramebuffer,L,S,n.COLOR_ATTACHMENT0,Be,0);M(S)&&u(Be),t.unbindTexture()}L.depthBuffer&&ge(L)}function _e(L){let S=L.textures;for(let z=0,oe=S.length;z<oe;z++){let me=S[z];if(M(me)){let pe=T(L),We=i.get(me).__webglTexture;t.bindTexture(pe,We),u(pe),t.unbindTexture()}}}let he=[],B=[];function xe(L){if(L.samples>0){if(Ue(L)===!1){let S=L.textures,z=L.width,oe=L.height,me=n.COLOR_BUFFER_BIT,pe=L.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,We=i.get(L),Be=S.length>1;if(Be)for(let de=0;de<S.length;de++)t.bindFramebuffer(n.FRAMEBUFFER,We.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+de,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,We.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+de,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,We.__webglMultisampledFramebuffer),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,We.__webglFramebuffer);for(let de=0;de<S.length;de++){if(L.resolveDepthBuffer&&(L.depthBuffer&&(me|=n.DEPTH_BUFFER_BIT),L.stencilBuffer&&L.resolveStencilBuffer&&(me|=n.STENCIL_BUFFER_BIT)),Be){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,We.__webglColorRenderbuffer[de]);let Ke=i.get(S[de]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,Ke,0)}n.blitFramebuffer(0,0,z,oe,0,0,z,oe,me,n.NEAREST),c===!0&&(he.length=0,B.length=0,he.push(n.COLOR_ATTACHMENT0+de),L.depthBuffer&&L.resolveDepthBuffer===!1&&(he.push(pe),B.push(pe),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,B)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,he))}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),Be)for(let de=0;de<S.length;de++){t.bindFramebuffer(n.FRAMEBUFFER,We.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+de,n.RENDERBUFFER,We.__webglColorRenderbuffer[de]);let Ke=i.get(S[de]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,We.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+de,n.TEXTURE_2D,Ke,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,We.__webglMultisampledFramebuffer)}else if(L.depthBuffer&&L.resolveDepthBuffer===!1&&c){let S=L.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[S])}}}function N(L){return Math.min(s.maxSamples,L.samples)}function Ue(L){let S=i.get(L);return L.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&S.__useRenderToTexture!==!1}function H(L){let S=o.render.frame;h.get(L)!==S&&(h.set(L,S),L.update())}function ae(L,S){let z=L.colorSpace,oe=L.format,me=L.type;return L.isCompressedTexture===!0||L.isVideoTexture===!0||z!==zi&&z!==ai&&(_t.getTransfer(z)===Rt?(oe!==gn||me!==Xn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",z)),S}function He(L){return typeof HTMLImageElement<"u"&&L instanceof HTMLImageElement?(l.width=L.naturalWidth||L.width,l.height=L.naturalHeight||L.height):typeof VideoFrame<"u"&&L instanceof VideoFrame?(l.width=L.displayWidth,l.height=L.displayHeight):(l.width=L.width,l.height=L.height),l}this.allocateTextureUnit=F,this.resetTextureUnits=G,this.setTexture2D=q,this.setTexture2DArray=W,this.setTexture3D=se,this.setTextureCube=O,this.rebindTextures=j,this.setupRenderTarget=te,this.updateRenderTargetMipmap=_e,this.updateMultisampleRenderTarget=xe,this.setupDepthRenderbuffer=ge,this.setupFrameBufferTexture=Ae,this.useMultisampledRTT=Ue}function TE(n,e){function t(i,s=ai){let r,o=_t.getTransfer(s);if(i===Xn)return n.UNSIGNED_BYTE;if(i===$o)return n.UNSIGNED_SHORT_4_4_4_4;if(i===Qo)return n.UNSIGNED_SHORT_5_5_5_1;if(i===Bl)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===Dl)return n.BYTE;if(i===Ll)return n.SHORT;if(i===Is)return n.UNSIGNED_SHORT;if(i===Ko)return n.INT;if(i===Ci)return n.UNSIGNED_INT;if(i===Yn)return n.FLOAT;if(i===Ai)return n.HALF_FLOAT;if(i===Gl)return n.ALPHA;if(i===Ul)return n.RGB;if(i===gn)return n.RGBA;if(i===Fl)return n.LUMINANCE;if(i===Nl)return n.LUMINANCE_ALPHA;if(i===_s)return n.DEPTH_COMPONENT;if(i===Ls)return n.DEPTH_STENCIL;if(i===kl)return n.RED;if(i===jo)return n.RED_INTEGER;if(i===Ol)return n.RG;if(i===ea)return n.RG_INTEGER;if(i===ta)return n.RGBA_INTEGER;if(i===wr||i===_r||i===Sr||i===vr)if(o===Rt)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===wr)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===_r)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Sr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===vr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===wr)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===_r)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Sr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===vr)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===na||i===ia||i===sa||i===ra)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===na)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===ia)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===sa)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===ra)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===oa||i===aa||i===la)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(i===oa||i===aa)return o===Rt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===la)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===ca||i===ha||i===da||i===ua||i===fa||i===pa||i===ma||i===Ea||i===ga||i===Ma||i===ya||i===xa||i===Ta||i===wa)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(i===ca)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===ha)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===da)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===ua)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===fa)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===pa)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===ma)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===Ea)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===ga)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===Ma)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===ya)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===xa)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===Ta)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===wa)return o===Rt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===br||i===_a||i===Sa)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(i===br)return o===Rt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===_a)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===Sa)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===zl||i===va||i===ba||i===Ra)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(i===br)return r.COMPRESSED_RED_RGTC1_EXT;if(i===va)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===ba)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Ra)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Ds?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:t}}var wE=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,_E=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,dc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t,i){if(this.texture===null){let s=new cn,r=e.properties.get(s);r.__webglTexture=t.texture,(t.depthNear!==i.depthNear||t.depthFar!==i.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=s}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,i=new Qt({vertexShader:wE,fragmentShader:_E,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new g(new rt(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},uc=class extends si{constructor(e,t){super();let i=this,s=null,r=1,o=null,a="local-floor",c=1,l=null,h=null,d=null,f=null,E=null,p=null,m=new dc,M=t.getContextAttributes(),u=null,T=null,w=[],y=[],b=new Ge,v=null,R=new Bt;R.viewport=new bt;let C=new Bt;C.viewport=new bt;let _=[R,C],x=new Uo,I=null,G=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function($){let Ee=w[$];return Ee===void 0&&(Ee=new bs,w[$]=Ee),Ee.getTargetRaySpace()},this.getControllerGrip=function($){let Ee=w[$];return Ee===void 0&&(Ee=new bs,w[$]=Ee),Ee.getGripSpace()},this.getHand=function($){let Ee=w[$];return Ee===void 0&&(Ee=new bs,w[$]=Ee),Ee.getHandSpace()};function F($){let Ee=y.indexOf($.inputSource);if(Ee===-1)return;let Ae=w[Ee];Ae!==void 0&&(Ae.update($.inputSource,$.frame,l||o),Ae.dispatchEvent({type:$.type,data:$.inputSource}))}function k(){s.removeEventListener("select",F),s.removeEventListener("selectstart",F),s.removeEventListener("selectend",F),s.removeEventListener("squeeze",F),s.removeEventListener("squeezestart",F),s.removeEventListener("squeezeend",F),s.removeEventListener("end",k),s.removeEventListener("inputsourceschange",q);for(let $=0;$<w.length;$++){let Ee=y[$];Ee!==null&&(y[$]=null,w[$].disconnect(Ee))}I=null,G=null,m.reset(),e.setRenderTarget(u),E=null,f=null,d=null,s=null,T=null,fe.stop(),i.isPresenting=!1,e.setPixelRatio(v),e.setSize(b.width,b.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function($){r=$,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function($){a=$,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function($){l=$},this.getBaseLayer=function(){return f!==null?f:E},this.getBinding=function(){return d},this.getFrame=function(){return p},this.getSession=function(){return s},this.setSession=async function($){if(s=$,s!==null){if(u=e.getRenderTarget(),s.addEventListener("select",F),s.addEventListener("selectstart",F),s.addEventListener("selectend",F),s.addEventListener("squeeze",F),s.addEventListener("squeezestart",F),s.addEventListener("squeezeend",F),s.addEventListener("end",k),s.addEventListener("inputsourceschange",q),M.xrCompatible!==!0&&await t.makeXRCompatible(),v=e.getPixelRatio(),e.getSize(b),typeof XRWebGLBinding<"u"&&"createProjectionLayer"in XRWebGLBinding.prototype){let Ae=null,ye=null,J=null;M.depth&&(J=M.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Ae=M.stencil?Ls:_s,ye=M.stencil?Ds:Ci);let ge={colorFormat:t.RGBA8,depthFormat:J,scaleFactor:r};d=new XRWebGLBinding(s,t),f=d.createProjectionLayer(ge),s.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),T=new Cn(f.textureWidth,f.textureHeight,{format:gn,type:Xn,depthTexture:new lr(f.textureWidth,f.textureHeight,ye,void 0,void 0,void 0,void 0,void 0,void 0,Ae),stencilBuffer:M.stencil,colorSpace:e.outputColorSpace,samples:M.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}else{let Ae={antialias:M.antialias,alpha:!0,depth:M.depth,stencil:M.stencil,framebufferScaleFactor:r};E=new XRWebGLLayer(s,t,Ae),s.updateRenderState({baseLayer:E}),e.setPixelRatio(1),e.setSize(E.framebufferWidth,E.framebufferHeight,!1),T=new Cn(E.framebufferWidth,E.framebufferHeight,{format:gn,type:Xn,colorSpace:e.outputColorSpace,stencilBuffer:M.stencil,resolveDepthBuffer:E.ignoreDepthValues===!1,resolveStencilBuffer:E.ignoreDepthValues===!1})}T.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await s.requestReferenceSpace(a),fe.setContext(s),fe.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function q($){for(let Ee=0;Ee<$.removed.length;Ee++){let Ae=$.removed[Ee],ye=y.indexOf(Ae);ye>=0&&(y[ye]=null,w[ye].disconnect(Ae))}for(let Ee=0;Ee<$.added.length;Ee++){let Ae=$.added[Ee],ye=y.indexOf(Ae);if(ye===-1){for(let ge=0;ge<w.length;ge++)if(ge>=y.length){y.push(Ae),ye=ge;break}else if(y[ge]===null){y[ge]=Ae,ye=ge;break}if(ye===-1)break}let J=w[ye];J&&J.connect(Ae)}}let W=new D,se=new D;function O($,Ee,Ae){W.setFromMatrixPosition(Ee.matrixWorld),se.setFromMatrixPosition(Ae.matrixWorld);let ye=W.distanceTo(se),J=Ee.projectionMatrix.elements,ge=Ae.projectionMatrix.elements,j=J[14]/(J[10]-1),te=J[14]/(J[10]+1),_e=(J[9]+1)/J[5],he=(J[9]-1)/J[5],B=(J[8]-1)/J[0],xe=(ge[8]+1)/ge[0],N=j*B,Ue=j*xe,H=ye/(-B+xe),ae=H*-B;if(Ee.matrixWorld.decompose($.position,$.quaternion,$.scale),$.translateX(ae),$.translateZ(H),$.matrixWorld.compose($.position,$.quaternion,$.scale),$.matrixWorldInverse.copy($.matrixWorld).invert(),J[10]===-1)$.projectionMatrix.copy(Ee.projectionMatrix),$.projectionMatrixInverse.copy(Ee.projectionMatrixInverse);else{let He=j+H,L=te+H,S=N-ae,z=Ue+(ye-ae),oe=_e*te/L*He,me=he*te/L*He;$.projectionMatrix.makePerspective(S,z,oe,me,He,L),$.projectionMatrixInverse.copy($.projectionMatrix).invert()}}function re($,Ee){Ee===null?$.matrixWorld.copy($.matrix):$.matrixWorld.multiplyMatrices(Ee.matrixWorld,$.matrix),$.matrixWorldInverse.copy($.matrixWorld).invert()}this.updateCamera=function($){if(s===null)return;let Ee=$.near,Ae=$.far;m.texture!==null&&(m.depthNear>0&&(Ee=m.depthNear),m.depthFar>0&&(Ae=m.depthFar)),x.near=C.near=R.near=Ee,x.far=C.far=R.far=Ae,(I!==x.near||G!==x.far)&&(s.updateRenderState({depthNear:x.near,depthFar:x.far}),I=x.near,G=x.far),R.layers.mask=$.layers.mask|2,C.layers.mask=$.layers.mask|4,x.layers.mask=R.layers.mask|C.layers.mask;let ye=$.parent,J=x.cameras;re(x,ye);for(let ge=0;ge<J.length;ge++)re(J[ge],ye);J.length===2?O(x,R,C):x.projectionMatrix.copy(R.projectionMatrix),ee($,x,ye)};function ee($,Ee,Ae){Ae===null?$.matrix.copy(Ee.matrixWorld):($.matrix.copy(Ae.matrixWorld),$.matrix.invert(),$.matrix.multiply(Ee.matrixWorld)),$.matrix.decompose($.position,$.quaternion,$.scale),$.updateMatrixWorld(!0),$.projectionMatrix.copy(Ee.projectionMatrix),$.projectionMatrixInverse.copy(Ee.projectionMatrixInverse),$.isPerspectiveCamera&&($.fov=Vi*2*Math.atan(1/$.projectionMatrix.elements[5]),$.zoom=1)}this.getCamera=function(){return x},this.getFoveation=function(){if(!(f===null&&E===null))return c},this.setFoveation=function($){c=$,f!==null&&(f.fixedFoveation=$),E!==null&&E.fixedFoveation!==void 0&&(E.fixedFoveation=$)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(x)};let be=null;function ce($,Ee){if(h=Ee.getViewerPose(l||o),p=Ee,h!==null){let Ae=h.views;E!==null&&(e.setRenderTargetFramebuffer(T,E.framebuffer),e.setRenderTarget(T));let ye=!1;Ae.length!==x.cameras.length&&(x.cameras.length=0,ye=!0);for(let j=0;j<Ae.length;j++){let te=Ae[j],_e=null;if(E!==null)_e=E.getViewport(te);else{let B=d.getViewSubImage(f,te);_e=B.viewport,j===0&&(e.setRenderTargetTextures(T,B.colorTexture,B.depthStencilTexture),e.setRenderTarget(T))}let he=_[j];he===void 0&&(he=new Bt,he.layers.enable(j),he.viewport=new bt,_[j]=he),he.matrix.fromArray(te.transform.matrix),he.matrix.decompose(he.position,he.quaternion,he.scale),he.projectionMatrix.fromArray(te.projectionMatrix),he.projectionMatrixInverse.copy(he.projectionMatrix).invert(),he.viewport.set(_e.x,_e.y,_e.width,_e.height),j===0&&(x.matrix.copy(he.matrix),x.matrix.decompose(x.position,x.quaternion,x.scale)),ye===!0&&x.cameras.push(he)}let J=s.enabledFeatures;if(J&&J.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&d){let j=d.getDepthInformation(Ae[0]);j&&j.isValid&&j.texture&&m.init(e,j,s.renderState)}}for(let Ae=0;Ae<w.length;Ae++){let ye=y[Ae],J=w[Ae];ye!==null&&J!==void 0&&J.update(ye,Ee,l||o)}be&&be($,Ee),Ee.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:Ee}),p=null}let fe=new pd;fe.setAnimationLoop(ce),this.setAnimationLoop=function($){be=$},this.dispose=function(){}}},ts=new hn,SE=new yt;function vE(n,e){function t(M,u){M.matrixAutoUpdate===!0&&M.updateMatrix(),u.value.copy(M.matrix)}function i(M,u){u.color.getRGB(M.fogColor.value,Zl(n)),u.isFog?(M.fogNear.value=u.near,M.fogFar.value=u.far):u.isFogExp2&&(M.fogDensity.value=u.density)}function s(M,u,T,w,y){u.isMeshBasicMaterial||u.isMeshLambertMaterial?r(M,u):u.isMeshToonMaterial?(r(M,u),d(M,u)):u.isMeshPhongMaterial?(r(M,u),h(M,u)):u.isMeshStandardMaterial?(r(M,u),f(M,u),u.isMeshPhysicalMaterial&&E(M,u,y)):u.isMeshMatcapMaterial?(r(M,u),p(M,u)):u.isMeshDepthMaterial?r(M,u):u.isMeshDistanceMaterial?(r(M,u),m(M,u)):u.isMeshNormalMaterial?r(M,u):u.isLineBasicMaterial?(o(M,u),u.isLineDashedMaterial&&a(M,u)):u.isPointsMaterial?c(M,u,T,w):u.isSpriteMaterial?l(M,u):u.isShadowMaterial?(M.color.value.copy(u.color),M.opacity.value=u.opacity):u.isShaderMaterial&&(u.uniformsNeedUpdate=!1)}function r(M,u){M.opacity.value=u.opacity,u.color&&M.diffuse.value.copy(u.color),u.emissive&&M.emissive.value.copy(u.emissive).multiplyScalar(u.emissiveIntensity),u.map&&(M.map.value=u.map,t(u.map,M.mapTransform)),u.alphaMap&&(M.alphaMap.value=u.alphaMap,t(u.alphaMap,M.alphaMapTransform)),u.bumpMap&&(M.bumpMap.value=u.bumpMap,t(u.bumpMap,M.bumpMapTransform),M.bumpScale.value=u.bumpScale,u.side===en&&(M.bumpScale.value*=-1)),u.normalMap&&(M.normalMap.value=u.normalMap,t(u.normalMap,M.normalMapTransform),M.normalScale.value.copy(u.normalScale),u.side===en&&M.normalScale.value.negate()),u.displacementMap&&(M.displacementMap.value=u.displacementMap,t(u.displacementMap,M.displacementMapTransform),M.displacementScale.value=u.displacementScale,M.displacementBias.value=u.displacementBias),u.emissiveMap&&(M.emissiveMap.value=u.emissiveMap,t(u.emissiveMap,M.emissiveMapTransform)),u.specularMap&&(M.specularMap.value=u.specularMap,t(u.specularMap,M.specularMapTransform)),u.alphaTest>0&&(M.alphaTest.value=u.alphaTest);let T=e.get(u),w=T.envMap,y=T.envMapRotation;w&&(M.envMap.value=w,ts.copy(y),ts.x*=-1,ts.y*=-1,ts.z*=-1,w.isCubeTexture&&w.isRenderTargetTexture===!1&&(ts.y*=-1,ts.z*=-1),M.envMapRotation.value.setFromMatrix4(SE.makeRotationFromEuler(ts)),M.flipEnvMap.value=w.isCubeTexture&&w.isRenderTargetTexture===!1?-1:1,M.reflectivity.value=u.reflectivity,M.ior.value=u.ior,M.refractionRatio.value=u.refractionRatio),u.lightMap&&(M.lightMap.value=u.lightMap,M.lightMapIntensity.value=u.lightMapIntensity,t(u.lightMap,M.lightMapTransform)),u.aoMap&&(M.aoMap.value=u.aoMap,M.aoMapIntensity.value=u.aoMapIntensity,t(u.aoMap,M.aoMapTransform))}function o(M,u){M.diffuse.value.copy(u.color),M.opacity.value=u.opacity,u.map&&(M.map.value=u.map,t(u.map,M.mapTransform))}function a(M,u){M.dashSize.value=u.dashSize,M.totalSize.value=u.dashSize+u.gapSize,M.scale.value=u.scale}function c(M,u,T,w){M.diffuse.value.copy(u.color),M.opacity.value=u.opacity,M.size.value=u.size*T,M.scale.value=w*.5,u.map&&(M.map.value=u.map,t(u.map,M.uvTransform)),u.alphaMap&&(M.alphaMap.value=u.alphaMap,t(u.alphaMap,M.alphaMapTransform)),u.alphaTest>0&&(M.alphaTest.value=u.alphaTest)}function l(M,u){M.diffuse.value.copy(u.color),M.opacity.value=u.opacity,M.rotation.value=u.rotation,u.map&&(M.map.value=u.map,t(u.map,M.mapTransform)),u.alphaMap&&(M.alphaMap.value=u.alphaMap,t(u.alphaMap,M.alphaMapTransform)),u.alphaTest>0&&(M.alphaTest.value=u.alphaTest)}function h(M,u){M.specular.value.copy(u.specular),M.shininess.value=Math.max(u.shininess,1e-4)}function d(M,u){u.gradientMap&&(M.gradientMap.value=u.gradientMap)}function f(M,u){M.metalness.value=u.metalness,u.metalnessMap&&(M.metalnessMap.value=u.metalnessMap,t(u.metalnessMap,M.metalnessMapTransform)),M.roughness.value=u.roughness,u.roughnessMap&&(M.roughnessMap.value=u.roughnessMap,t(u.roughnessMap,M.roughnessMapTransform)),u.envMap&&(M.envMapIntensity.value=u.envMapIntensity)}function E(M,u,T){M.ior.value=u.ior,u.sheen>0&&(M.sheenColor.value.copy(u.sheenColor).multiplyScalar(u.sheen),M.sheenRoughness.value=u.sheenRoughness,u.sheenColorMap&&(M.sheenColorMap.value=u.sheenColorMap,t(u.sheenColorMap,M.sheenColorMapTransform)),u.sheenRoughnessMap&&(M.sheenRoughnessMap.value=u.sheenRoughnessMap,t(u.sheenRoughnessMap,M.sheenRoughnessMapTransform))),u.clearcoat>0&&(M.clearcoat.value=u.clearcoat,M.clearcoatRoughness.value=u.clearcoatRoughness,u.clearcoatMap&&(M.clearcoatMap.value=u.clearcoatMap,t(u.clearcoatMap,M.clearcoatMapTransform)),u.clearcoatRoughnessMap&&(M.clearcoatRoughnessMap.value=u.clearcoatRoughnessMap,t(u.clearcoatRoughnessMap,M.clearcoatRoughnessMapTransform)),u.clearcoatNormalMap&&(M.clearcoatNormalMap.value=u.clearcoatNormalMap,t(u.clearcoatNormalMap,M.clearcoatNormalMapTransform),M.clearcoatNormalScale.value.copy(u.clearcoatNormalScale),u.side===en&&M.clearcoatNormalScale.value.negate())),u.dispersion>0&&(M.dispersion.value=u.dispersion),u.iridescence>0&&(M.iridescence.value=u.iridescence,M.iridescenceIOR.value=u.iridescenceIOR,M.iridescenceThicknessMinimum.value=u.iridescenceThicknessRange[0],M.iridescenceThicknessMaximum.value=u.iridescenceThicknessRange[1],u.iridescenceMap&&(M.iridescenceMap.value=u.iridescenceMap,t(u.iridescenceMap,M.iridescenceMapTransform)),u.iridescenceThicknessMap&&(M.iridescenceThicknessMap.value=u.iridescenceThicknessMap,t(u.iridescenceThicknessMap,M.iridescenceThicknessMapTransform))),u.transmission>0&&(M.transmission.value=u.transmission,M.transmissionSamplerMap.value=T.texture,M.transmissionSamplerSize.value.set(T.width,T.height),u.transmissionMap&&(M.transmissionMap.value=u.transmissionMap,t(u.transmissionMap,M.transmissionMapTransform)),M.thickness.value=u.thickness,u.thicknessMap&&(M.thicknessMap.value=u.thicknessMap,t(u.thicknessMap,M.thicknessMapTransform)),M.attenuationDistance.value=u.attenuationDistance,M.attenuationColor.value.copy(u.attenuationColor)),u.anisotropy>0&&(M.anisotropyVector.value.set(u.anisotropy*Math.cos(u.anisotropyRotation),u.anisotropy*Math.sin(u.anisotropyRotation)),u.anisotropyMap&&(M.anisotropyMap.value=u.anisotropyMap,t(u.anisotropyMap,M.anisotropyMapTransform))),M.specularIntensity.value=u.specularIntensity,M.specularColor.value.copy(u.specularColor),u.specularColorMap&&(M.specularColorMap.value=u.specularColorMap,t(u.specularColorMap,M.specularColorMapTransform)),u.specularIntensityMap&&(M.specularIntensityMap.value=u.specularIntensityMap,t(u.specularIntensityMap,M.specularIntensityMapTransform))}function p(M,u){u.matcap&&(M.matcap.value=u.matcap)}function m(M,u){let T=e.get(u).light;M.referencePosition.value.setFromMatrixPosition(T.matrixWorld),M.nearDistance.value=T.shadow.camera.near,M.farDistance.value=T.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function bE(n,e,t,i){let s={},r={},o=[],a=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function c(T,w){let y=w.program;i.uniformBlockBinding(T,y)}function l(T,w){let y=s[T.id];y===void 0&&(p(T),y=h(T),s[T.id]=y,T.addEventListener("dispose",M));let b=w.program;i.updateUBOMapping(T,b);let v=e.render.frame;r[T.id]!==v&&(f(T),r[T.id]=v)}function h(T){let w=d();T.__bindingPointIndex=w;let y=n.createBuffer(),b=T.__size,v=T.usage;return n.bindBuffer(n.UNIFORM_BUFFER,y),n.bufferData(n.UNIFORM_BUFFER,b,v),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,w,y),y}function d(){for(let T=0;T<a;T++)if(o.indexOf(T)===-1)return o.push(T),T;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(T){let w=s[T.id],y=T.uniforms,b=T.__cache;n.bindBuffer(n.UNIFORM_BUFFER,w);for(let v=0,R=y.length;v<R;v++){let C=Array.isArray(y[v])?y[v]:[y[v]];for(let _=0,x=C.length;_<x;_++){let I=C[_];if(E(I,v,_,b)===!0){let G=I.__offset,F=Array.isArray(I.value)?I.value:[I.value],k=0;for(let q=0;q<F.length;q++){let W=F[q],se=m(W);typeof W=="number"||typeof W=="boolean"?(I.__data[0]=W,n.bufferSubData(n.UNIFORM_BUFFER,G+k,I.__data)):W.isMatrix3?(I.__data[0]=W.elements[0],I.__data[1]=W.elements[1],I.__data[2]=W.elements[2],I.__data[3]=0,I.__data[4]=W.elements[3],I.__data[5]=W.elements[4],I.__data[6]=W.elements[5],I.__data[7]=0,I.__data[8]=W.elements[6],I.__data[9]=W.elements[7],I.__data[10]=W.elements[8],I.__data[11]=0):(W.toArray(I.__data,k),k+=se.storage/Float32Array.BYTES_PER_ELEMENT)}n.bufferSubData(n.UNIFORM_BUFFER,G,I.__data)}}}n.bindBuffer(n.UNIFORM_BUFFER,null)}function E(T,w,y,b){let v=T.value,R=w+"_"+y;if(b[R]===void 0)return typeof v=="number"||typeof v=="boolean"?b[R]=v:b[R]=v.clone(),!0;{let C=b[R];if(typeof v=="number"||typeof v=="boolean"){if(C!==v)return b[R]=v,!0}else if(C.equals(v)===!1)return C.copy(v),!0}return!1}function p(T){let w=T.uniforms,y=0,b=16;for(let R=0,C=w.length;R<C;R++){let _=Array.isArray(w[R])?w[R]:[w[R]];for(let x=0,I=_.length;x<I;x++){let G=_[x],F=Array.isArray(G.value)?G.value:[G.value];for(let k=0,q=F.length;k<q;k++){let W=F[k],se=m(W),O=y%b,re=O%se.boundary,ee=O+re;y+=re,ee!==0&&b-ee<se.storage&&(y+=b-ee),G.__data=new Float32Array(se.storage/Float32Array.BYTES_PER_ELEMENT),G.__offset=y,y+=se.storage}}}let v=y%b;return v>0&&(y+=b-v),T.__size=y,T.__cache={},this}function m(T){let w={boundary:0,storage:0};return typeof T=="number"||typeof T=="boolean"?(w.boundary=4,w.storage=4):T.isVector2?(w.boundary=8,w.storage=8):T.isVector3||T.isColor?(w.boundary=16,w.storage=12):T.isVector4?(w.boundary=16,w.storage=16):T.isMatrix3?(w.boundary=48,w.storage=48):T.isMatrix4?(w.boundary=64,w.storage=64):T.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",T),w}function M(T){let w=T.target;w.removeEventListener("dispose",M);let y=o.indexOf(w.__bindingPointIndex);o.splice(y,1),n.deleteBuffer(s[w.id]),delete s[w.id],delete r[w.id]}function u(){for(let T in s)n.deleteBuffer(s[T]);o=[],s={},r={}}return{bind:c,update:l,dispose:u}}var Da=class{constructor(e={}){let{canvas:t=Nh(),context:i=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reverseDepthBuffer:f=!1}=e;this.isWebGLRenderer=!0;let E;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");E=i.getContextAttributes().alpha}else E=o;let p=new Uint32Array(4),m=new Int32Array(4),M=null,u=null,T=[],w=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=oi,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let y=this,b=!1;this._outputColorSpace=Ct;let v=0,R=0,C=null,_=-1,x=null,I=new bt,G=new bt,F=null,k=new ke(0),q=0,W=t.width,se=t.height,O=1,re=null,ee=null,be=new bt(0,0,W,se),ce=new bt(0,0,W,se),fe=!1,$=new wi,Ee=!1,Ae=!1,ye=new yt,J=new yt,ge=new D,j=new bt,te={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},_e=!1;function he(){return C===null?O:1}let B=i;function xe(A,Y){return t.getContext(A,Y)}try{let A={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"175"}`),t.addEventListener("webglcontextlost",K,!1),t.addEventListener("webglcontextrestored",Se,!1),t.addEventListener("webglcontextcreationerror",Ce,!1),B===null){let Y="webgl2";if(B=xe(Y,A),B===null)throw xe(Y)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(A){throw console.error("THREE.WebGLRenderer: "+A.message),A}let N,Ue,H,ae,He,L,S,z,oe,me,pe,We,Be,de,Ke,Te,Le,Je,je,Oe,Pe,we,Ie,U;function Me(){N=new W0(B),N.init(),we=new TE(B,N),Ue=new U0(B,N,e,we),H=new yE(B,N),Ue.reverseDepthBuffer&&f&&H.buffers.depth.setReversed(!0),ae=new q0(B),He=new oE,L=new xE(B,N,H,He,Ue,we,ae),S=new N0(y),z=new V0(y),oe=new Qu(B),Ie=new B0(B,oe),me=new X0(B,oe,ae,Ie),pe=new J0(B,me,oe,ae),je=new Z0(B,Ue,L),Te=new F0(He),We=new rE(y,S,z,N,Ue,Ie,Te),Be=new vE(y,He),de=new lE,Ke=new pE(N),Je=new L0(y,S,z,H,pe,E,c),Le=new gE(y,pe,Ue),U=new bE(B,ae,Ue,H),Oe=new G0(B,N,ae),Pe=new Y0(B,N,ae),ae.programs=We.programs,y.capabilities=Ue,y.extensions=N,y.properties=He,y.renderLists=de,y.shadowMap=Le,y.state=H,y.info=ae}Me();let Z=new uc(y,B);this.xr=Z,this.getContext=function(){return B},this.getContextAttributes=function(){return B.getContextAttributes()},this.forceContextLoss=function(){let A=N.get("WEBGL_lose_context");A&&A.loseContext()},this.forceContextRestore=function(){let A=N.get("WEBGL_lose_context");A&&A.restoreContext()},this.getPixelRatio=function(){return O},this.setPixelRatio=function(A){A!==void 0&&(O=A,this.setSize(W,se,!1))},this.getSize=function(A){return A.set(W,se)},this.setSize=function(A,Y,ie=!0){if(Z.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}W=A,se=Y,t.width=Math.floor(A*O),t.height=Math.floor(Y*O),ie===!0&&(t.style.width=A+"px",t.style.height=Y+"px"),this.setViewport(0,0,A,Y)},this.getDrawingBufferSize=function(A){return A.set(W*O,se*O).floor()},this.setDrawingBufferSize=function(A,Y,ie){W=A,se=Y,O=ie,t.width=Math.floor(A*ie),t.height=Math.floor(Y*ie),this.setViewport(0,0,A,Y)},this.getCurrentViewport=function(A){return A.copy(I)},this.getViewport=function(A){return A.copy(be)},this.setViewport=function(A,Y,ie,Q){A.isVector4?be.set(A.x,A.y,A.z,A.w):be.set(A,Y,ie,Q),H.viewport(I.copy(be).multiplyScalar(O).round())},this.getScissor=function(A){return A.copy(ce)},this.setScissor=function(A,Y,ie,Q){A.isVector4?ce.set(A.x,A.y,A.z,A.w):ce.set(A,Y,ie,Q),H.scissor(G.copy(ce).multiplyScalar(O).round())},this.getScissorTest=function(){return fe},this.setScissorTest=function(A){H.setScissorTest(fe=A)},this.setOpaqueSort=function(A){re=A},this.setTransparentSort=function(A){ee=A},this.getClearColor=function(A){return A.copy(Je.getClearColor())},this.setClearColor=function(){Je.setClearColor(...arguments)},this.getClearAlpha=function(){return Je.getClearAlpha()},this.setClearAlpha=function(){Je.setClearAlpha(...arguments)},this.clear=function(A=!0,Y=!0,ie=!0){let Q=0;if(A){let V=!1;if(C!==null){let Re=C.texture.format;V=Re===ta||Re===ea||Re===jo}if(V){let Re=C.texture.type,Fe=Re===Xn||Re===Ci||Re===Is||Re===Ds||Re===$o||Re===Qo,Xe=Je.getClearColor(),Ye=Je.getClearAlpha(),nt=Xe.r,tt=Xe.g,Qe=Xe.b;Fe?(p[0]=nt,p[1]=tt,p[2]=Qe,p[3]=Ye,B.clearBufferuiv(B.COLOR,0,p)):(m[0]=nt,m[1]=tt,m[2]=Qe,m[3]=Ye,B.clearBufferiv(B.COLOR,0,m))}else Q|=B.COLOR_BUFFER_BIT}Y&&(Q|=B.DEPTH_BUFFER_BIT),ie&&(Q|=B.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),B.clear(Q)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",K,!1),t.removeEventListener("webglcontextrestored",Se,!1),t.removeEventListener("webglcontextcreationerror",Ce,!1),Je.dispose(),de.dispose(),Ke.dispose(),He.dispose(),S.dispose(),z.dispose(),pe.dispose(),Ie.dispose(),U.dispose(),We.dispose(),Z.dispose(),Z.removeEventListener("sessionstart",an),Z.removeEventListener("sessionend",Hi),Mn.stop()};function K(A){A.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),b=!0}function Se(){console.log("THREE.WebGLRenderer: Context Restored."),b=!1;let A=ae.autoReset,Y=Le.enabled,ie=Le.autoUpdate,Q=Le.needsUpdate,V=Le.type;Me(),ae.autoReset=A,Le.enabled=Y,Le.autoUpdate=ie,Le.needsUpdate=Q,Le.type=V}function Ce(A){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",A.statusMessage)}function Ne(A){let Y=A.target;Y.removeEventListener("dispose",Ne),ot(Y)}function ot(A){ft(A),He.remove(A)}function ft(A){let Y=He.get(A).programs;Y!==void 0&&(Y.forEach(function(ie){We.releaseProgram(ie)}),A.isShaderMaterial&&We.releaseShaderCache(A))}this.renderBufferDirect=function(A,Y,ie,Q,V,Re){Y===null&&(Y=te);let Fe=V.isMesh&&V.matrixWorld.determinant()<0,Xe=Pn(A,Y,ie,Q,V);H.setMaterial(Q,Fe);let Ye=ie.index,nt=1;if(Q.wireframe===!0){if(Ye=me.getWireframeAttribute(ie),Ye===void 0)return;nt=2}let tt=ie.drawRange,Qe=ie.attributes.position,lt=tt.start*nt,pt=(tt.start+tt.count)*nt;Re!==null&&(lt=Math.max(lt,Re.start*nt),pt=Math.min(pt,(Re.start+Re.count)*nt)),Ye!==null?(lt=Math.max(lt,0),pt=Math.min(pt,Ye.count)):Qe!=null&&(lt=Math.max(lt,0),pt=Math.min(pt,Qe.count));let It=pt-lt;if(It<0||It===1/0)return;Ie.setup(V,Q,Xe,ie,Ye);let Ht,Mt=Oe;if(Ye!==null&&(Ht=oe.get(Ye),Mt=Pe,Mt.setIndex(Ht)),V.isMesh)Q.wireframe===!0?(H.setLineWidth(Q.wireframeLinewidth*he()),Mt.setMode(B.LINES)):Mt.setMode(B.TRIANGLES);else if(V.isLine){let et=Q.linewidth;et===void 0&&(et=1),H.setLineWidth(et*he()),V.isLineSegments?Mt.setMode(B.LINES):V.isLineLoop?Mt.setMode(B.LINE_LOOP):Mt.setMode(B.LINE_STRIP)}else V.isPoints?Mt.setMode(B.POINTS):V.isSprite&&Mt.setMode(B.TRIANGLES);if(V.isBatchedMesh)if(V._multiDrawInstances!==null)Cr("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),Mt.renderMultiDrawInstances(V._multiDrawStarts,V._multiDrawCounts,V._multiDrawCount,V._multiDrawInstances);else if(N.get("WEBGL_multi_draw"))Mt.renderMultiDraw(V._multiDrawStarts,V._multiDrawCounts,V._multiDrawCount);else{let et=V._multiDrawStarts,Ot=V._multiDrawCounts,St=V._multiDrawCount,fn=Ye?oe.get(Ye).bytesPerElement:1,di=He.get(Q).currentProgram.getUniforms();for(let nn=0;nn<St;nn++)di.setValue(B,"_gl_DrawID",nn),Mt.render(et[nn]/fn,Ot[nn])}else if(V.isInstancedMesh)Mt.renderInstances(lt,It,V.count);else if(ie.isInstancedBufferGeometry){let et=ie._maxInstanceCount!==void 0?ie._maxInstanceCount:1/0,Ot=Math.min(ie.instanceCount,et);Mt.renderInstances(lt,It,Ot)}else Mt.render(lt,It)};function it(A,Y,ie){A.transparent===!0&&A.side===Tt&&A.forceSinglePass===!1?(A.side=en,A.needsUpdate=!0,un(A,Y,ie),A.side=ni,A.needsUpdate=!0,un(A,Y,ie),A.side=Tt):un(A,Y,ie)}this.compile=function(A,Y,ie=null){ie===null&&(ie=A),u=Ke.get(ie),u.init(Y),w.push(u),ie.traverseVisible(function(V){V.isLight&&V.layers.test(Y.layers)&&(u.pushLight(V),V.castShadow&&u.pushShadow(V))}),A!==ie&&A.traverseVisible(function(V){V.isLight&&V.layers.test(Y.layers)&&(u.pushLight(V),V.castShadow&&u.pushShadow(V))}),u.setupLights();let Q=new Set;return A.traverse(function(V){if(!(V.isMesh||V.isPoints||V.isLine||V.isSprite))return;let Re=V.material;if(Re)if(Array.isArray(Re))for(let Fe=0;Fe<Re.length;Fe++){let Xe=Re[Fe];it(Xe,ie,V),Q.add(Xe)}else it(Re,ie,V),Q.add(Re)}),u=w.pop(),Q},this.compileAsync=function(A,Y,ie=null){let Q=this.compile(A,Y,ie);return new Promise(V=>{function Re(){if(Q.forEach(function(Fe){He.get(Fe).currentProgram.isReady()&&Q.delete(Fe)}),Q.size===0){V(A);return}setTimeout(Re,10)}N.get("KHR_parallel_shader_compile")!==null?Re():setTimeout(Re,10)})};let Dt=null;function Xt(A){Dt&&Dt(A)}function an(){Mn.stop()}function Hi(){Mn.start()}let Mn=new pd;Mn.setAnimationLoop(Xt),typeof self<"u"&&Mn.setContext(self),this.setAnimationLoop=function(A){Dt=A,Z.setAnimationLoop(A),A===null?Mn.stop():Mn.start()},Z.addEventListener("sessionstart",an),Z.addEventListener("sessionend",Hi),this.render=function(A,Y){if(Y!==void 0&&Y.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(b===!0)return;if(A.matrixWorldAutoUpdate===!0&&A.updateMatrixWorld(),Y.parent===null&&Y.matrixWorldAutoUpdate===!0&&Y.updateMatrixWorld(),Z.enabled===!0&&Z.isPresenting===!0&&(Z.cameraAutoUpdate===!0&&Z.updateCamera(Y),Y=Z.getCamera()),A.isScene===!0&&A.onBeforeRender(y,A,Y,C),u=Ke.get(A,w.length),u.init(Y),w.push(u),J.multiplyMatrices(Y.projectionMatrix,Y.matrixWorldInverse),$.setFromProjectionMatrix(J),Ae=this.localClippingEnabled,Ee=Te.init(this.clippingPlanes,Ae),M=de.get(A,T.length),M.init(),T.push(M),Z.enabled===!0&&Z.isPresenting===!0){let Re=y.xr.getDepthSensingMesh();Re!==null&&dn(Re,Y,-1/0,y.sortObjects)}dn(A,Y,0,y.sortObjects),M.finish(),y.sortObjects===!0&&M.sort(re,ee),_e=Z.enabled===!1||Z.isPresenting===!1||Z.hasDepthSensing()===!1,_e&&Je.addToRenderList(M,A),this.info.render.frame++,Ee===!0&&Te.beginShadows();let ie=u.state.shadowsArray;Le.render(ie,A,Y),Ee===!0&&Te.endShadows(),this.info.autoReset===!0&&this.info.reset();let Q=M.opaque,V=M.transmissive;if(u.setupLights(),Y.isArrayCamera){let Re=Y.cameras;if(V.length>0)for(let Fe=0,Xe=Re.length;Fe<Xe;Fe++){let Ye=Re[Fe];Kt(Q,V,A,Ye)}_e&&Je.render(A);for(let Fe=0,Xe=Re.length;Fe<Xe;Fe++){let Ye=Re[Fe];ci(M,A,Ye,Ye.viewport)}}else V.length>0&&Kt(Q,V,A,Y),_e&&Je.render(A),ci(M,A,Y);C!==null&&R===0&&(L.updateMultisampleRenderTarget(C),L.updateRenderTargetMipmap(C)),A.isScene===!0&&A.onAfterRender(y,A,Y),Ie.resetDefaultState(),_=-1,x=null,w.pop(),w.length>0?(u=w[w.length-1],Ee===!0&&Te.setGlobalState(y.clippingPlanes,u.state.camera)):u=null,T.pop(),T.length>0?M=T[T.length-1]:M=null};function dn(A,Y,ie,Q){if(A.visible===!1)return;if(A.layers.test(Y.layers)){if(A.isGroup)ie=A.renderOrder;else if(A.isLOD)A.autoUpdate===!0&&A.update(Y);else if(A.isLight)u.pushLight(A),A.castShadow&&u.pushShadow(A);else if(A.isSprite){if(!A.frustumCulled||$.intersectsSprite(A)){Q&&j.setFromMatrixPosition(A.matrixWorld).applyMatrix4(J);let Fe=pe.update(A),Xe=A.material;Xe.visible&&M.push(A,Fe,Xe,ie,j.z,null)}}else if((A.isMesh||A.isLine||A.isPoints)&&(!A.frustumCulled||$.intersectsObject(A))){let Fe=pe.update(A),Xe=A.material;if(Q&&(A.boundingSphere!==void 0?(A.boundingSphere===null&&A.computeBoundingSphere(),j.copy(A.boundingSphere.center)):(Fe.boundingSphere===null&&Fe.computeBoundingSphere(),j.copy(Fe.boundingSphere.center)),j.applyMatrix4(A.matrixWorld).applyMatrix4(J)),Array.isArray(Xe)){let Ye=Fe.groups;for(let nt=0,tt=Ye.length;nt<tt;nt++){let Qe=Ye[nt],lt=Xe[Qe.materialIndex];lt&&lt.visible&&M.push(A,Fe,lt,ie,j.z,Qe)}}else Xe.visible&&M.push(A,Fe,Xe,ie,j.z,null)}}let Re=A.children;for(let Fe=0,Xe=Re.length;Fe<Xe;Fe++)dn(Re[Fe],Y,ie,Q)}function ci(A,Y,ie,Q){let V=A.opaque,Re=A.transmissive,Fe=A.transparent;u.setupLightsView(ie),Ee===!0&&Te.setGlobalState(y.clippingPlanes,ie),Q&&H.viewport(I.copy(Q)),V.length>0&&Hn(V,Y,ie),Re.length>0&&Hn(Re,Y,ie),Fe.length>0&&Hn(Fe,Y,ie),H.buffers.depth.setTest(!0),H.buffers.depth.setMask(!0),H.buffers.color.setMask(!0),H.setPolygonOffset(!1)}function Kt(A,Y,ie,Q){if((ie.isScene===!0?ie.overrideMaterial:null)!==null)return;u.state.transmissionRenderTarget[Q.id]===void 0&&(u.state.transmissionRenderTarget[Q.id]=new Cn(1,1,{generateMipmaps:!0,type:N.has("EXT_color_buffer_half_float")||N.has("EXT_color_buffer_float")?Ai:Xn,minFilter:Ri,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:_t.workingColorSpace}));let Re=u.state.transmissionRenderTarget[Q.id],Fe=Q.viewport||I;Re.setSize(Fe.z*y.transmissionResolutionScale,Fe.w*y.transmissionResolutionScale);let Xe=y.getRenderTarget();y.setRenderTarget(Re),y.getClearColor(k),q=y.getClearAlpha(),q<1&&y.setClearColor(16777215,.5),y.clear(),_e&&Je.render(ie);let Ye=y.toneMapping;y.toneMapping=oi;let nt=Q.viewport;if(Q.viewport!==void 0&&(Q.viewport=void 0),u.setupLightsView(Q),Ee===!0&&Te.setGlobalState(y.clippingPlanes,Q),Hn(A,ie,Q),L.updateMultisampleRenderTarget(Re),L.updateRenderTargetMipmap(Re),N.has("WEBGL_multisampled_render_to_texture")===!1){let tt=!1;for(let Qe=0,lt=Y.length;Qe<lt;Qe++){let pt=Y[Qe],It=pt.object,Ht=pt.geometry,Mt=pt.material,et=pt.group;if(Mt.side===Tt&&It.layers.test(Q.layers)){let Ot=Mt.side;Mt.side=en,Mt.needsUpdate=!0,Zn(It,ie,Q,Ht,Mt,et),Mt.side=Ot,Mt.needsUpdate=!0,tt=!0}}tt===!0&&(L.updateMultisampleRenderTarget(Re),L.updateRenderTargetMipmap(Re))}y.setRenderTarget(Xe),y.setClearColor(k,q),nt!==void 0&&(Q.viewport=nt),y.toneMapping=Ye}function Hn(A,Y,ie){let Q=Y.isScene===!0?Y.overrideMaterial:null;for(let V=0,Re=A.length;V<Re;V++){let Fe=A[V],Xe=Fe.object,Ye=Fe.geometry,nt=Fe.group,tt=Fe.material;tt.allowOverride===!0&&Q!==null&&(tt=Q),Xe.layers.test(ie.layers)&&Zn(Xe,Y,ie,Ye,tt,nt)}}function Zn(A,Y,ie,Q,V,Re){A.onBeforeRender(y,Y,ie,Q,V,Re),A.modelViewMatrix.multiplyMatrices(ie.matrixWorldInverse,A.matrixWorld),A.normalMatrix.getNormalMatrix(A.modelViewMatrix),V.onBeforeRender(y,Y,ie,Q,A,Re),V.transparent===!0&&V.side===Tt&&V.forceSinglePass===!1?(V.side=en,V.needsUpdate=!0,y.renderBufferDirect(ie,Y,Q,V,A,Re),V.side=ni,V.needsUpdate=!0,y.renderBufferDirect(ie,Y,Q,V,A,Re),V.side=Tt):y.renderBufferDirect(ie,Y,Q,V,A,Re),A.onAfterRender(y,Y,ie,Q,V,Re)}function un(A,Y,ie){Y.isScene!==!0&&(Y=te);let Q=He.get(A),V=u.state.lights,Re=u.state.shadowsArray,Fe=V.state.version,Xe=We.getParameters(A,V.state,Re,Y,ie),Ye=We.getProgramCacheKey(Xe),nt=Q.programs;Q.environment=A.isMeshStandardMaterial?Y.environment:null,Q.fog=Y.fog,Q.envMap=(A.isMeshStandardMaterial?z:S).get(A.envMap||Q.environment),Q.envMapRotation=Q.environment!==null&&A.envMap===null?Y.environmentRotation:A.envMapRotation,nt===void 0&&(A.addEventListener("dispose",Ne),nt=new Map,Q.programs=nt);let tt=nt.get(Ye);if(tt!==void 0){if(Q.currentProgram===tt&&Q.lightsStateVersion===Fe)return Pi(A,Xe),tt}else Xe.uniforms=We.getUniforms(A),A.onBeforeCompile(Xe,y),tt=We.acquireProgram(Xe,Ye),nt.set(Ye,tt),Q.uniforms=Xe.uniforms;let Qe=Q.uniforms;return(!A.isShaderMaterial&&!A.isRawShaderMaterial||A.clipping===!0)&&(Qe.clippingPlanes=Te.uniform),Pi(A,Xe),Q.needsLights=Di(A),Q.lightsStateVersion=Fe,Q.needsLights&&(Qe.ambientLightColor.value=V.state.ambient,Qe.lightProbe.value=V.state.probe,Qe.directionalLights.value=V.state.directional,Qe.directionalLightShadows.value=V.state.directionalShadow,Qe.spotLights.value=V.state.spot,Qe.spotLightShadows.value=V.state.spotShadow,Qe.rectAreaLights.value=V.state.rectArea,Qe.ltc_1.value=V.state.rectAreaLTC1,Qe.ltc_2.value=V.state.rectAreaLTC2,Qe.pointLights.value=V.state.point,Qe.pointLightShadows.value=V.state.pointShadow,Qe.hemisphereLights.value=V.state.hemi,Qe.directionalShadowMap.value=V.state.directionalShadowMap,Qe.directionalShadowMatrix.value=V.state.directionalShadowMatrix,Qe.spotShadowMap.value=V.state.spotShadowMap,Qe.spotLightMatrix.value=V.state.spotLightMatrix,Qe.spotLightMap.value=V.state.spotLightMap,Qe.pointShadowMap.value=V.state.pointShadowMap,Qe.pointShadowMatrix.value=V.state.pointShadowMatrix),Q.currentProgram=tt,Q.uniformsList=null,tt}function hi(A){if(A.uniformsList===null){let Y=A.currentProgram.getUniforms();A.uniformsList=Fs.seqWithValue(Y.seq,A.uniforms)}return A.uniformsList}function Pi(A,Y){let ie=He.get(A);ie.outputColorSpace=Y.outputColorSpace,ie.batching=Y.batching,ie.batchingColor=Y.batchingColor,ie.instancing=Y.instancing,ie.instancingColor=Y.instancingColor,ie.instancingMorph=Y.instancingMorph,ie.skinning=Y.skinning,ie.morphTargets=Y.morphTargets,ie.morphNormals=Y.morphNormals,ie.morphColors=Y.morphColors,ie.morphTargetsCount=Y.morphTargetsCount,ie.numClippingPlanes=Y.numClippingPlanes,ie.numIntersection=Y.numClipIntersection,ie.vertexAlphas=Y.vertexAlphas,ie.vertexTangents=Y.vertexTangents,ie.toneMapping=Y.toneMapping}function Pn(A,Y,ie,Q,V){Y.isScene!==!0&&(Y=te),L.resetTextureUnits();let Re=Y.fog,Fe=Q.isMeshStandardMaterial?Y.environment:null,Xe=C===null?y.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:zi,Ye=(Q.isMeshStandardMaterial?z:S).get(Q.envMap||Fe),nt=Q.vertexColors===!0&&!!ie.attributes.color&&ie.attributes.color.itemSize===4,tt=!!ie.attributes.tangent&&(!!Q.normalMap||Q.anisotropy>0),Qe=!!ie.morphAttributes.position,lt=!!ie.morphAttributes.normal,pt=!!ie.morphAttributes.color,It=oi;Q.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(It=y.toneMapping);let Ht=ie.morphAttributes.position||ie.morphAttributes.normal||ie.morphAttributes.color,Mt=Ht!==void 0?Ht.length:0,et=He.get(Q),Ot=u.state.lights;if(Ee===!0&&(Ae===!0||A!==x)){let Et=A===x&&Q.id===_;Te.setState(Q,A,Et)}let St=!1;Q.version===et.__version?(et.needsLights&&et.lightsStateVersion!==Ot.state.version||et.outputColorSpace!==Xe||V.isBatchedMesh&&et.batching===!1||!V.isBatchedMesh&&et.batching===!0||V.isBatchedMesh&&et.batchingColor===!0&&V.colorTexture===null||V.isBatchedMesh&&et.batchingColor===!1&&V.colorTexture!==null||V.isInstancedMesh&&et.instancing===!1||!V.isInstancedMesh&&et.instancing===!0||V.isSkinnedMesh&&et.skinning===!1||!V.isSkinnedMesh&&et.skinning===!0||V.isInstancedMesh&&et.instancingColor===!0&&V.instanceColor===null||V.isInstancedMesh&&et.instancingColor===!1&&V.instanceColor!==null||V.isInstancedMesh&&et.instancingMorph===!0&&V.morphTexture===null||V.isInstancedMesh&&et.instancingMorph===!1&&V.morphTexture!==null||et.envMap!==Ye||Q.fog===!0&&et.fog!==Re||et.numClippingPlanes!==void 0&&(et.numClippingPlanes!==Te.numPlanes||et.numIntersection!==Te.numIntersection)||et.vertexAlphas!==nt||et.vertexTangents!==tt||et.morphTargets!==Qe||et.morphNormals!==lt||et.morphColors!==pt||et.toneMapping!==It||et.morphTargetsCount!==Mt)&&(St=!0):(St=!0,et.__version=Q.version);let fn=et.currentProgram;St===!0&&(fn=un(Q,Y,V));let di=!1,nn=!1,ui=!1,ne=fn.getUniforms(),qe=et.uniforms;if(H.useProgram(fn.program)&&(di=!0,nn=!0,ui=!0),Q.id!==_&&(_=Q.id,nn=!0),di||x!==A){H.buffers.depth.getReversed()?(ye.copy(A.projectionMatrix),Oh(ye),zh(ye),ne.setValue(B,"projectionMatrix",ye)):ne.setValue(B,"projectionMatrix",A.projectionMatrix),ne.setValue(B,"viewMatrix",A.matrixWorldInverse);let gt=ne.map.cameraPosition;gt!==void 0&&gt.setValue(B,ge.setFromMatrixPosition(A.matrixWorld)),Ue.logarithmicDepthBuffer&&ne.setValue(B,"logDepthBufFC",2/(Math.log(A.far+1)/Math.LN2)),(Q.isMeshPhongMaterial||Q.isMeshToonMaterial||Q.isMeshLambertMaterial||Q.isMeshBasicMaterial||Q.isMeshStandardMaterial||Q.isShaderMaterial)&&ne.setValue(B,"isOrthographic",A.isOrthographicCamera===!0),x!==A&&(x=A,nn=!0,ui=!0)}if(V.isSkinnedMesh){ne.setOptional(B,V,"bindMatrix"),ne.setOptional(B,V,"bindMatrixInverse");let Et=V.skeleton;Et&&(Et.boneTexture===null&&Et.computeBoneTexture(),ne.setValue(B,"boneTexture",Et.boneTexture,L))}V.isBatchedMesh&&(ne.setOptional(B,V,"batchingTexture"),ne.setValue(B,"batchingTexture",V._matricesTexture,L),ne.setOptional(B,V,"batchingIdTexture"),ne.setValue(B,"batchingIdTexture",V._indirectTexture,L),ne.setOptional(B,V,"batchingColorTexture"),V._colorsTexture!==null&&ne.setValue(B,"batchingColorTexture",V._colorsTexture,L));let dt=ie.morphAttributes;if((dt.position!==void 0||dt.normal!==void 0||dt.color!==void 0)&&je.update(V,ie,fn),(nn||et.receiveShadow!==V.receiveShadow)&&(et.receiveShadow=V.receiveShadow,ne.setValue(B,"receiveShadow",V.receiveShadow)),Q.isMeshGouraudMaterial&&Q.envMap!==null&&(qe.envMap.value=Ye,qe.flipEnvMap.value=Ye.isCubeTexture&&Ye.isRenderTargetTexture===!1?-1:1),Q.isMeshStandardMaterial&&Q.envMap===null&&Y.environment!==null&&(qe.envMapIntensity.value=Y.environmentIntensity),nn&&(ne.setValue(B,"toneMappingExposure",y.toneMappingExposure),et.needsLights&&Ii(qe,ui),Re&&Q.fog===!0&&Be.refreshFogUniforms(qe,Re),Be.refreshMaterialUniforms(qe,Q,O,se,u.state.transmissionRenderTarget[A.id]),Fs.upload(B,hi(et),qe,L)),Q.isShaderMaterial&&Q.uniformsNeedUpdate===!0&&(Fs.upload(B,hi(et),qe,L),Q.uniformsNeedUpdate=!1),Q.isSpriteMaterial&&ne.setValue(B,"center",V.center),ne.setValue(B,"modelViewMatrix",V.modelViewMatrix),ne.setValue(B,"normalMatrix",V.normalMatrix),ne.setValue(B,"modelMatrix",V.matrixWorld),Q.isShaderMaterial||Q.isRawShaderMaterial){let Et=Q.uniformsGroups;for(let gt=0,zt=Et.length;gt<zt;gt++){let Zt=Et[gt];U.update(Zt,fn),U.bind(Zt,fn)}}return fn}function Ii(A,Y){A.ambientLightColor.needsUpdate=Y,A.lightProbe.needsUpdate=Y,A.directionalLights.needsUpdate=Y,A.directionalLightShadows.needsUpdate=Y,A.pointLights.needsUpdate=Y,A.pointLightShadows.needsUpdate=Y,A.spotLights.needsUpdate=Y,A.spotLightShadows.needsUpdate=Y,A.rectAreaLights.needsUpdate=Y,A.hemisphereLights.needsUpdate=Y}function Di(A){return A.isMeshLambertMaterial||A.isMeshToonMaterial||A.isMeshPhongMaterial||A.isMeshStandardMaterial||A.isShadowMaterial||A.isShaderMaterial&&A.lights===!0}this.getActiveCubeFace=function(){return v},this.getActiveMipmapLevel=function(){return R},this.getRenderTarget=function(){return C},this.setRenderTargetTextures=function(A,Y,ie){let Q=He.get(A);Q.__autoAllocateDepthBuffer=A.resolveDepthBuffer===!1,Q.__autoAllocateDepthBuffer===!1&&(Q.__useRenderToTexture=!1),He.get(A.texture).__webglTexture=Y,He.get(A.depthTexture).__webglTexture=Q.__autoAllocateDepthBuffer?void 0:ie,Q.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(A,Y){let ie=He.get(A);ie.__webglFramebuffer=Y,ie.__useDefaultFramebuffer=Y===void 0};let os=B.createFramebuffer();this.setRenderTarget=function(A,Y=0,ie=0){C=A,v=Y,R=ie;let Q=!0,V=null,Re=!1,Fe=!1;if(A){let Ye=He.get(A);if(Ye.__useDefaultFramebuffer!==void 0)H.bindFramebuffer(B.FRAMEBUFFER,null),Q=!1;else if(Ye.__webglFramebuffer===void 0)L.setupRenderTarget(A);else if(Ye.__hasExternalTextures)L.rebindTextures(A,He.get(A.texture).__webglTexture,He.get(A.depthTexture).__webglTexture);else if(A.depthBuffer){let Qe=A.depthTexture;if(Ye.__boundDepthTexture!==Qe){if(Qe!==null&&He.has(Qe)&&(A.width!==Qe.image.width||A.height!==Qe.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");L.setupDepthRenderbuffer(A)}}let nt=A.texture;(nt.isData3DTexture||nt.isDataArrayTexture||nt.isCompressedArrayTexture)&&(Fe=!0);let tt=He.get(A).__webglFramebuffer;A.isWebGLCubeRenderTarget?(Array.isArray(tt[Y])?V=tt[Y][ie]:V=tt[Y],Re=!0):A.samples>0&&L.useMultisampledRTT(A)===!1?V=He.get(A).__webglMultisampledFramebuffer:Array.isArray(tt)?V=tt[ie]:V=tt,I.copy(A.viewport),G.copy(A.scissor),F=A.scissorTest}else I.copy(be).multiplyScalar(O).floor(),G.copy(ce).multiplyScalar(O).floor(),F=fe;if(ie!==0&&(V=os),H.bindFramebuffer(B.FRAMEBUFFER,V)&&Q&&H.drawBuffers(A,V),H.viewport(I),H.scissor(G),H.setScissorTest(F),Re){let Ye=He.get(A.texture);B.framebufferTexture2D(B.FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_CUBE_MAP_POSITIVE_X+Y,Ye.__webglTexture,ie)}else if(Fe){let Ye=He.get(A.texture),nt=Y;B.framebufferTextureLayer(B.FRAMEBUFFER,B.COLOR_ATTACHMENT0,Ye.__webglTexture,ie,nt)}else if(A!==null&&ie!==0){let Ye=He.get(A.texture);B.framebufferTexture2D(B.FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_2D,Ye.__webglTexture,ie)}_=-1},this.readRenderTargetPixels=function(A,Y,ie,Q,V,Re,Fe){if(!(A&&A.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Xe=He.get(A).__webglFramebuffer;if(A.isWebGLCubeRenderTarget&&Fe!==void 0&&(Xe=Xe[Fe]),Xe){H.bindFramebuffer(B.FRAMEBUFFER,Xe);try{let Ye=A.texture,nt=Ye.format,tt=Ye.type;if(!Ue.textureFormatReadable(nt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Ue.textureTypeReadable(tt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}Y>=0&&Y<=A.width-Q&&ie>=0&&ie<=A.height-V&&B.readPixels(Y,ie,Q,V,we.convert(nt),we.convert(tt),Re)}finally{let Ye=C!==null?He.get(C).__webglFramebuffer:null;H.bindFramebuffer(B.FRAMEBUFFER,Ye)}}},this.readRenderTargetPixelsAsync=async function(A,Y,ie,Q,V,Re,Fe){if(!(A&&A.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Xe=He.get(A).__webglFramebuffer;if(A.isWebGLCubeRenderTarget&&Fe!==void 0&&(Xe=Xe[Fe]),Xe)if(Y>=0&&Y<=A.width-Q&&ie>=0&&ie<=A.height-V){H.bindFramebuffer(B.FRAMEBUFFER,Xe);let Ye=A.texture,nt=Ye.format,tt=Ye.type;if(!Ue.textureFormatReadable(nt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Ue.textureTypeReadable(tt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Qe=B.createBuffer();B.bindBuffer(B.PIXEL_PACK_BUFFER,Qe),B.bufferData(B.PIXEL_PACK_BUFFER,Re.byteLength,B.STREAM_READ),B.readPixels(Y,ie,Q,V,we.convert(nt),we.convert(tt),0);let lt=C!==null?He.get(C).__webglFramebuffer:null;H.bindFramebuffer(B.FRAMEBUFFER,lt);let pt=B.fenceSync(B.SYNC_GPU_COMMANDS_COMPLETE,0);return B.flush(),await kh(B,pt,4),B.bindBuffer(B.PIXEL_PACK_BUFFER,Qe),B.getBufferSubData(B.PIXEL_PACK_BUFFER,0,Re),B.deleteBuffer(Qe),B.deleteSync(pt),Re}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(A,Y=null,ie=0){let Q=Math.pow(2,-ie),V=Math.floor(A.image.width*Q),Re=Math.floor(A.image.height*Q),Fe=Y!==null?Y.x:0,Xe=Y!==null?Y.y:0;L.setTexture2D(A,0),B.copyTexSubImage2D(B.TEXTURE_2D,ie,0,0,Fe,Xe,V,Re),H.unbindTexture()};let Li=B.createFramebuffer(),In=B.createFramebuffer();this.copyTextureToTexture=function(A,Y,ie=null,Q=null,V=0,Re=null){Re===null&&(V!==0?(Cr("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),Re=V,V=0):Re=0);let Fe,Xe,Ye,nt,tt,Qe,lt,pt,It,Ht=A.isCompressedTexture?A.mipmaps[Re]:A.image;if(ie!==null)Fe=ie.max.x-ie.min.x,Xe=ie.max.y-ie.min.y,Ye=ie.isBox3?ie.max.z-ie.min.z:1,nt=ie.min.x,tt=ie.min.y,Qe=ie.isBox3?ie.min.z:0;else{let dt=Math.pow(2,-V);Fe=Math.floor(Ht.width*dt),Xe=Math.floor(Ht.height*dt),A.isDataArrayTexture?Ye=Ht.depth:A.isData3DTexture?Ye=Math.floor(Ht.depth*dt):Ye=1,nt=0,tt=0,Qe=0}Q!==null?(lt=Q.x,pt=Q.y,It=Q.z):(lt=0,pt=0,It=0);let Mt=we.convert(Y.format),et=we.convert(Y.type),Ot;Y.isData3DTexture?(L.setTexture3D(Y,0),Ot=B.TEXTURE_3D):Y.isDataArrayTexture||Y.isCompressedArrayTexture?(L.setTexture2DArray(Y,0),Ot=B.TEXTURE_2D_ARRAY):(L.setTexture2D(Y,0),Ot=B.TEXTURE_2D),B.pixelStorei(B.UNPACK_FLIP_Y_WEBGL,Y.flipY),B.pixelStorei(B.UNPACK_PREMULTIPLY_ALPHA_WEBGL,Y.premultiplyAlpha),B.pixelStorei(B.UNPACK_ALIGNMENT,Y.unpackAlignment);let St=B.getParameter(B.UNPACK_ROW_LENGTH),fn=B.getParameter(B.UNPACK_IMAGE_HEIGHT),di=B.getParameter(B.UNPACK_SKIP_PIXELS),nn=B.getParameter(B.UNPACK_SKIP_ROWS),ui=B.getParameter(B.UNPACK_SKIP_IMAGES);B.pixelStorei(B.UNPACK_ROW_LENGTH,Ht.width),B.pixelStorei(B.UNPACK_IMAGE_HEIGHT,Ht.height),B.pixelStorei(B.UNPACK_SKIP_PIXELS,nt),B.pixelStorei(B.UNPACK_SKIP_ROWS,tt),B.pixelStorei(B.UNPACK_SKIP_IMAGES,Qe);let ne=A.isDataArrayTexture||A.isData3DTexture,qe=Y.isDataArrayTexture||Y.isData3DTexture;if(A.isDepthTexture){let dt=He.get(A),Et=He.get(Y),gt=He.get(dt.__renderTarget),zt=He.get(Et.__renderTarget);H.bindFramebuffer(B.READ_FRAMEBUFFER,gt.__webglFramebuffer),H.bindFramebuffer(B.DRAW_FRAMEBUFFER,zt.__webglFramebuffer);for(let Zt=0;Zt<Ye;Zt++)ne&&(B.framebufferTextureLayer(B.READ_FRAMEBUFFER,B.COLOR_ATTACHMENT0,He.get(A).__webglTexture,V,Qe+Zt),B.framebufferTextureLayer(B.DRAW_FRAMEBUFFER,B.COLOR_ATTACHMENT0,He.get(Y).__webglTexture,Re,It+Zt)),B.blitFramebuffer(nt,tt,Fe,Xe,lt,pt,Fe,Xe,B.DEPTH_BUFFER_BIT,B.NEAREST);H.bindFramebuffer(B.READ_FRAMEBUFFER,null),H.bindFramebuffer(B.DRAW_FRAMEBUFFER,null)}else if(V!==0||A.isRenderTargetTexture||He.has(A)){let dt=He.get(A),Et=He.get(Y);H.bindFramebuffer(B.READ_FRAMEBUFFER,Li),H.bindFramebuffer(B.DRAW_FRAMEBUFFER,In);for(let gt=0;gt<Ye;gt++)ne?B.framebufferTextureLayer(B.READ_FRAMEBUFFER,B.COLOR_ATTACHMENT0,dt.__webglTexture,V,Qe+gt):B.framebufferTexture2D(B.READ_FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_2D,dt.__webglTexture,V),qe?B.framebufferTextureLayer(B.DRAW_FRAMEBUFFER,B.COLOR_ATTACHMENT0,Et.__webglTexture,Re,It+gt):B.framebufferTexture2D(B.DRAW_FRAMEBUFFER,B.COLOR_ATTACHMENT0,B.TEXTURE_2D,Et.__webglTexture,Re),V!==0?B.blitFramebuffer(nt,tt,Fe,Xe,lt,pt,Fe,Xe,B.COLOR_BUFFER_BIT,B.NEAREST):qe?B.copyTexSubImage3D(Ot,Re,lt,pt,It+gt,nt,tt,Fe,Xe):B.copyTexSubImage2D(Ot,Re,lt,pt,nt,tt,Fe,Xe);H.bindFramebuffer(B.READ_FRAMEBUFFER,null),H.bindFramebuffer(B.DRAW_FRAMEBUFFER,null)}else qe?A.isDataTexture||A.isData3DTexture?B.texSubImage3D(Ot,Re,lt,pt,It,Fe,Xe,Ye,Mt,et,Ht.data):Y.isCompressedArrayTexture?B.compressedTexSubImage3D(Ot,Re,lt,pt,It,Fe,Xe,Ye,Mt,Ht.data):B.texSubImage3D(Ot,Re,lt,pt,It,Fe,Xe,Ye,Mt,et,Ht):A.isDataTexture?B.texSubImage2D(B.TEXTURE_2D,Re,lt,pt,Fe,Xe,Mt,et,Ht.data):A.isCompressedTexture?B.compressedTexSubImage2D(B.TEXTURE_2D,Re,lt,pt,Ht.width,Ht.height,Mt,Ht.data):B.texSubImage2D(B.TEXTURE_2D,Re,lt,pt,Fe,Xe,Mt,et,Ht);B.pixelStorei(B.UNPACK_ROW_LENGTH,St),B.pixelStorei(B.UNPACK_IMAGE_HEIGHT,fn),B.pixelStorei(B.UNPACK_SKIP_PIXELS,di),B.pixelStorei(B.UNPACK_SKIP_ROWS,nn),B.pixelStorei(B.UNPACK_SKIP_IMAGES,ui),Re===0&&Y.generateMipmaps&&B.generateMipmap(Ot),H.unbindTexture()},this.copyTextureToTexture3D=function(A,Y,ie=null,Q=null,V=0){return Cr('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(A,Y,ie,Q,V)},this.initRenderTarget=function(A){He.get(A).__webglFramebuffer===void 0&&L.setupRenderTarget(A)},this.initTexture=function(A){A.isCubeTexture?L.setTextureCube(A,0):A.isData3DTexture?L.setTexture3D(A,0):A.isDataArrayTexture||A.isCompressedArrayTexture?L.setTexture2DArray(A,0):L.setTexture2D(A,0),H.unbindTexture()},this.resetState=function(){v=0,R=0,C=null,H.reset(),Ie.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Nn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=_t._getDrawingBufferColorSpace(e),t.unpackColorSpace=_t._getUnpackColorSpace()}};function pc(n){switch(n){case"hazardWire":return"wireSpark";case"hazardTruck":return"truckRickshaw";case"hazardTank":return"waterTank";case"hazardPit":return"roadPit";case"hazardSnake":return"giantSnake";case"hazardFood":return"chokeFood";case"hazardPhone":return"nightPhone";default:return"none"}}var mc={punching:{rate:2.2,impact:.35},kicking:{rate:1.6,impact:.4}};function li(n,e){let{rate:t,impact:i}=mc[e],s=(n*t%1+1)%1,r=s<i?1-Math.pow(1-s/i,3):Math.max(0,1-(s-i)/(1-i))**2,o=s>=i?Math.exp(-(s-i)*9):0;return{extend:r,recoil:o}}function Ec(n,e,t){let i=new le;i.position.set(0,-.24,.05),n.add(i);let s=new le;s.position.set(0,-.24,.05),e.add(s);let r=new le;r.visible=!1;let o=new P({color:16317180,roughness:.65,side:Tt}),a=new P({color:14427686,roughness:.55}),c=new g(new ve(.18,.34,.44,18,1,!1,-Math.PI*.65,Math.PI*1.3),o);c.position.set(0,.36,.03),c.castShadow=!0,r.add(c);let l=new g(new Ve(.165,.025,8,20),a);l.rotation.x=Math.PI/2+.14,l.position.set(0,.57,.02),r.add(l),t.add(r);let h=new le;h.visible=!1;let d=new P({color:16708551,roughness:.88}),f=new P({color:165063,roughness:.72}),E=new g(new Ve(.142,.022,8,20),d);E.rotation.x=Math.PI/2+.22,E.position.set(0,.505,-.01),h.add(E);let p=new g(new ve(.165,.255,.34,14,1,!1,-Math.PI*.45,Math.PI*.9),d);p.position.set(0,.35,.03),p.rotation.y=Math.PI*.02,h.add(p);for(let Q of[-.095,.095]){let V=new g(new X(.072,.19,.014),d);V.position.set(Q,.34,.145),V.rotation.x=-.16,V.rotation.z=Q<0?.18:-.18,h.add(V);let Re=new g(new X(.074,.024,.016),f);Re.position.set(Q*1.06,.245,.16),Re.rotation.x=-.16,Re.rotation.z=Q<0?.18:-.18,h.add(Re)}t.add(h);let m=new P({color:14870768,metalness:.9,roughness:.14}),M=new P({color:7877903,roughness:.52}),u=new P({color:16096779,metalness:.85,roughness:.22}),T=new P({color:14427686,roughness:.38}),w=new P({color:959977,roughness:.35}),y=new P({color:1976635,roughness:.45}),b={},v=new P({color:16317180,metalness:.72,roughness:.16,emissive:3359061,emissiveIntensity:.35}),R=new le,C=new le,_=new g(new X(.042,.32,.016),v);_.position.set(0,.16,0),C.add(_);let x=new g(new Ve(.048,.014,8,16),T);x.position.set(-.028,-.06,0),C.add(x),R.add(C);let I=new le,G=new g(new X(.042,.32,.016),v);G.position.set(0,.16,.008),I.add(G);let F=new g(new Ve(.048,.014,8,16),T);F.position.set(.028,-.06,.008),I.add(F),R.add(I);let k=new g(new ve(.018,.018,.032,10),u);k.rotation.x=Math.PI/2,k.position.set(0,.02,.004),R.add(k),R.rotation.x=Math.PI*1.16,R.visible=!1,i.add(R),b.scissors=R;let q=()=>{let Q=new le,V=new g(new X(.028,.22,.016),w);V.position.set(0,.1,0),Q.add(V);for(let Re=-3;Re<=3;Re++){let Fe=new g(new X(.042,.012,.012),w);Fe.position.set(.024,.1+Re*.026,0),Q.add(Fe)}return Q},W=q();W.rotation.x=Math.PI*1.12,W.visible=!1,i.add(W),b.comb=W;let se=q();se.rotation.x=Math.PI*1.12,se.visible=!1,s.add(se);let O=new le,re=new g(new Ve(.055,.014,8,16),u);re.position.y=.03,O.add(re);let ee=new g(new ve(.014,.014,.22,8),u);ee.position.y=.16,O.add(ee);let be=new g(new X(.055,.045,.016),u);be.position.set(.032,.24,0),O.add(be),O.rotation.x=Math.PI*.35,O.visible=!1,i.add(O),b.key=O;let ce=new le,fe=new g(new X(.11,.2,.018),y);fe.position.set(0,.08,.02),ce.add(fe);let $=new De({color:3718648}),Ee=new g(new rt(.09,.16),$);Ee.position.set(0,.08,.03),ce.add(Ee),ce.visible=!1,i.add(ce),b.phone=ce;let Ae=new le,ye=new g(new ve(.018,.02,.28,10),M);ye.position.y=.14,Ae.add(ye);let J=new g(new ve(.052,.052,.16,12),M);J.rotation.z=Math.PI/2,J.position.y=.26,Ae.add(J);let ge=new g(new ve(.055,.055,.03,12),u);ge.rotation.z=Math.PI/2,ge.position.y=.26,Ae.add(ge),Ae.rotation.x=Math.PI*.42,Ae.visible=!1,i.add(Ae),b.gavel=Ae;let j=new le,te=new g(new ve(.02,.016,.22,10),y);te.position.y=.11,j.add(te);let _e=new g(new ue(.048,12,10),m);_e.position.y=.23,j.add(_e),j.rotation.x=Math.PI*.25,j.visible=!1,i.add(j),b.mic=j;let he=new le,B=new g(new ve(.068,.048,.11,14),new P({color:14251782,roughness:.72}));B.position.y=.06,he.add(B);let xe=new g(new At(.058,12),new P({color:11817737,roughness:.25}));xe.rotation.x=-Math.PI/2,xe.position.y=.112,he.add(xe),he.visible=!1,i.add(he),b.teacup=he;let N=new le,Ue=new g(new ve(.014,.014,.36,8),m);Ue.position.y=.18,N.add(Ue);let H=new g(new ue(.065,12,8,0,Math.PI*2,0,Math.PI*.55),m);H.rotation.x=Math.PI,H.position.set(0,.36,.03),N.add(H),N.rotation.x=Math.PI*.35,N.visible=!1,i.add(N),b.ladle=N;let ae=new le,He=new g(new Ve(.08,.012,8,16,Math.PI*1.4),y);He.position.y=.12,ae.add(He);let L=new g(new ve(.045,.045,.025,12),m);L.rotation.x=Math.PI/2,L.position.set(0,.22,.03),ae.add(L),ae.visible=!1,i.add(ae),b.stethoscope=ae;let S=new le,z=new g(new ve(.038,.038,.22,12),w);z.position.y=.14,S.add(z);let oe=new g(new $e(.012,.12,8),m);oe.position.y=.31,S.add(oe),S.rotation.x=Math.PI*.45,S.visible=!1,i.add(S),b.syringe=S;let me=new le,pe=new g(new $e(.085,.055,14),u);pe.rotation.x=Math.PI,pe.position.y=.04,me.add(pe);let We=new g(new $e(.025,.08,10),new De({color:16707722}));We.position.y=.1,me.add(We),me.visible=!1,i.add(me),b.diya=me;let Be=new le,de=new g(new ve(.018,.018,.46,10),u);de.rotation.z=Math.PI/2,de.position.set(.14,.04,.04),Be.add(de),Be.visible=!1,i.add(Be),b.flute=Be;let Ke=new le,Te=new g(new X(.18,.24,.045),T);Te.position.set(0,.1,.04),Ke.add(Te);let Le=new g(new X(.16,.22,.036),new P({color:16710888}));Le.position.set(.01,.1,.04),Ke.add(Le),Ke.visible=!1,i.add(Ke),b.book=Ke;let Je=new le,je=new g(new ve(.018,.022,.56,10),M);je.position.y=.28,Je.add(je),Je.rotation.x=Math.PI*.25,Je.visible=!1,i.add(Je),b.baton=Je;let Oe=new le,Pe=new g(new ve(.012,.012,.11,8),new P({color:16777215}));Pe.position.y=.06,Oe.add(Pe),Oe.rotation.x=Math.PI*.35,Oe.visible=!1,i.add(Oe),b.chalk=Oe;let we=new le,Ie=new g(new ve(.016,.016,.92,10),u);Ie.position.y=.36,we.add(Ie);let U=new g(new $e(.032,.16,8),u);U.position.y=.88,we.add(U);for(let Q of[-1,1]){let V=new g(new $e(.022,.14,8),u);V.position.set(Q*.065,.82,0),V.rotation.z=-Q*.25,we.add(V)}we.visible=!1,i.add(we),b.trishul=we;let Me=new le,Z=new g(new Ve(.32,.02,8,22,Math.PI),u);Z.rotation.z=-Math.PI/2,Z.position.set(0,.18,.05),Me.add(Z),Me.visible=!1,i.add(Me),b.bow=Me;let K=new le,Se=new g(new ve(.02,.028,.56,10),u);Se.position.y=.24,K.add(Se);let Ce=new g(new ue(.115,14,12),u);Ce.scale.set(1,1.18,1),Ce.position.y=.56,K.add(Ce);let Ne=new g(new Ve(.112,.016,6,14),u);Ne.rotation.x=Math.PI/2,Ne.position.y=.56,K.add(Ne),K.rotation.x=Math.PI*.28,K.visible=!1,i.add(K),b.gada=K;let ot=new le,ft=new g(new X(.14,.08,.025),new P({color:2278750,roughness:.45}));ft.position.set(0,.05,.04),ot.add(ft),ot.visible=!1,i.add(ot),b.money=ot;let it=new le,Dt=new g(new ve(.016,.016,.65,8),M);Dt.position.y=.22,it.add(Dt);let Xt=new g(new $e(.09,.22,10),new P({color:16638023,roughness:.9}));Xt.position.y=-.14,it.add(Xt),it.visible=!1,i.add(it),b.broom=it;let an=new le,Hi=new g(new ve(.014,.014,.55,8),y);Hi.position.y=.26,an.add(Hi);let Mn=new g(new $e(.32,.14,14),T);Mn.position.y=.52,an.add(Mn),an.visible=!1,i.add(an),b.umbrella=an;let dn=new le,ci=new g(new ve(.12,.09,.022,14),m);ci.position.y=.02,dn.add(ci);for(let Q of[-.04,.04,0]){let V=new g(new ue(.036,10,8),new P({color:16096779,roughness:.45}));V.position.set(Q,.055,Q===0?.035:-.02),dn.add(V)}dn.visible=!1,i.add(dn),b.sweetplate=dn;let Kt=new le,Hn=new g(new X(.11,.22,.02),d);Hn.position.set(.01,-.15,.015),Hn.rotation.x=.04,Kt.add(Hn);let Zn=new g(new X(.114,.035,.023),f);Zn.position.set(.01,-.23,.018),Zn.rotation.x=.04,Kt.add(Zn),Kt.visible=!1,i.add(Kt),b.towel=Kt;let un=new le,hi=new g(new ve(.055,.068,.18,12),w);hi.position.y=.09,un.add(hi);let Pi=new g(new X(.09,.04,.035),v);Pi.position.set(.025,.2,0),un.add(Pi),un.rotation.x=Math.PI*.42,un.visible=!1,i.add(un),b.sprayBottle=un;let Pn=new le,Ii=new g(new ve(.014,.018,.24,8),new P({color:1409085,roughness:.65}));Ii.position.y=.08,Pn.add(Ii);let Di=new P({color:16638023,emissive:16096779,emissiveIntensity:.42,roughness:.28}),os=new P({color:16020150,emissive:14362487,emissiveIntensity:.25,roughness:.34});for(let Q=0;Q<8;Q++){let V=Q/8*Math.PI*2,Re=new g(new $e(.042,.13,6),Q%2===0?os:Di);Re.position.set(Math.cos(V)*.068,.22,Math.sin(V)*.068),Re.rotation.z=-Math.cos(V)*.62,Re.rotation.x=Math.sin(V)*.62,Pn.add(Re)}let Li=new g(new ue(.048,10,8),Di);Li.position.y=.22,Pn.add(Li),Pn.rotation.x=Math.PI*.18,Pn.visible=!1,i.add(Pn),b.lotus=Pn;let In=new le,A=new P({color:16498468,emissive:16096779,emissiveIntensity:.78,metalness:.85,roughness:.14}),Y=new g(new Ve(.14,.022,8,22),A);Y.position.y=.2,In.add(Y);let ie=new g(new kt(.055,0),A);ie.position.y=.2,In.add(ie);for(let Q=0;Q<10;Q++){let V=Q/10*Math.PI*2,Re=new g(new $e(.022,.065,4),A);Re.position.set(Math.cos(V)*.165,.2+Math.sin(V)*.165,0),Re.rotation.z=V-Math.PI/2,In.add(Re)}return In.visible=!1,i.add(In),b.chakra=In,{rightGroup:i,leftGroup:s,capeGroup:r,towelNeckGroup:h,rightMeshes:b,leftComb:se,scissorUpper:C,scissorLower:I,phoneScreen:$,diyaFlame:We}}function yd(n,e,t,i,s,r){if(!n)return;let o=t==="removingTowel"?"towel":e&&e!=="none"?e:null;for(let a of Object.keys(n.rightMeshes))n.rightMeshes[a].visible=a===o;if(n.leftComb.visible=o==="scissors"||o==="comb",n.capeGroup.visible=r&&o!=="scissors",n.towelNeckGroup.visible=r&&o!=="scissors"&&t!=="removingTowel",o==="scissors"&&n.scissorUpper&&n.scissorLower){let c=.05+Math.pow(.5+.5*Math.sin(i*(t==="cutting"||s?18:8.5)),2)*.42;n.scissorUpper.rotation.z=c,n.scissorLower.rotation.z=-c}if(o==="phone"&&n.phoneScreen&&n.phoneScreen.color.setHex(Math.sin(i*9)>0?3718648:8246268),o==="diya"&&n.diyaFlame){let a=.85+.25*Math.sin(i*14);n.diyaFlame.scale.set(a,.9+.3*Math.cos(i*11),a)}o==="chakra"&&n.rightMeshes.chakra&&(n.rightMeshes.chakra.rotation.z=i*5.2)}function xd(n,e,t,i){if(i||n==="BrainrotLog"||n==="CupDancer"||n==="CartoonTank"||n==="ComicBobble")return null;let s=(e||"").toLowerCase();return/narasimha|narsimha|narsingh|नरसिंह|नृसिंह/.test(s)?"narasimha":/hiranyakashipu|hiranyakashyap|ravan|kansa|kans|mahishasur|asur|daitya|हिरण्यकशिपु|हिरण्यकश्यप|रावण|कंस|महिषासुर|असुर|दैत्य/.test(s)?"asuraKing":/hanuman|maruti|bajrang|pavanputra|हनुमान|मारुति|बजरंग/.test(s)?"hanuman":/shiv|mahadev|neelkanth|shambho|rudra|शिव|महादेव|नीलकंठ|शंभो/.test(s)?"shiv":/krishna|madhav|govind|keshav|gopal|murlidhar|कृष्ण|माधव|गोविंद|गोपाल/.test(s)?"krishna":/ram|raghav|raghunath|राम|राघव/.test(s)?"ram":/vishnu|hari|narayan|vasudev|विष्णु|हरि|नारायण|वासुदेव/.test(s)?"vishnu":n==="NobleWoman"?"devi":n==="ChildDevotee"?"prahladChild":n==="SageRishi"?"rishi":(t==="Temple"||t==="ForestAshram"||t==="RiverGhat"||t==="Himalaya"||t==="PalaceCourt"||t==="Cosmos")&&(n==="KingCrown"||n==="Divine"||n==="Warrior")?"genericSacred":null}function Td(n,e){switch(n){case"narasimha":return{skin:14261851,robe:14251782,sash:12131356,scale:1.18};case"asuraKing":return{skin:8867380,robe:8330525,sash:16096779,scale:1.07};case"hanuman":return{skin:14711612,robe:15357964,sash:16436245,scale:1.08};case"shiv":return{skin:13358561,robe:9584654,sash:16347926,scale:1.1};case"krishna":return{skin:6000370,robe:15381256,sash:14427686,scale:1.04};case"ram":return{skin:8234216,robe:14251782,sash:12131356,scale:1.05};case"vishnu":return{skin:6788331,robe:16096779,sash:14427686,scale:1.12};case"prahladChild":return{skin:15250056,robe:15357964,sash:16498468,scale:.78};case"rishi":return{skin:e.skin,robe:12735506,sash:16638082,scale:.98};default:return{skin:e.skin,robe:e.robe,sash:e.sash,scale:1}}}function wd(n,e,t){let i=new P({color:t,roughness:.44,metalness:.04}),s=new P({color:15119740,roughness:.48}),r=new P({color:5972257,roughness:.35}),o=new P({color:8138002,roughness:.62}),a=new P({color:14251782,emissive:7877903,emissiveIntensity:.18,roughness:.52}),c=new P({color:16498468,emissive:11817737,emissiveIntensity:.25,roughness:.42}),l=new P({color:16776693,roughness:.18,metalness:.05}),h=new P({color:16236088,metalness:.88,roughness:.2}),d=new g(new ue(e*1.04,24,18),i);d.scale.set(1.06,1.04,1.04),d.castShadow=!0,n.add(d);for(let se of[-1,1]){let O=new g(new ue(e*.42,12,10),s);O.scale.set(1.05,.82,.95),O.position.set(se*e*.54,-e*.12,e*.68),n.add(O);let re=new g(new $e(e*.24,e*.44,8),i);re.position.set(se*e*.88,e*.72,-e*.04),re.rotation.z=-se*.48,re.rotation.x=.12,n.add(re)}let f=new g(new X(e*.52,e*.54,e*.62),s);f.position.set(0,-e*.04,e*.86),f.rotation.x=.22,n.add(f);for(let se of[-1,1]){let O=new g(new ue(e*.27,14,10),s);O.scale.set(1.1,.78,1.15),O.position.set(se*e*.24,-e*.25,e*1.08),n.add(O);for(let re=0;re<3;re++){let ee=new g(new ve(.004,.0015,e*.65,4),l);ee.rotation.z=se*(Math.PI*.44+(re-1)*.16),ee.rotation.y=se*-.22,ee.position.set(se*e*.58,-e*(.2+re*.06),e*1.12),n.add(ee)}}let E=new g(new $e(e*.22,e*.24,4),r);E.rotation.x=Math.PI*.52,E.rotation.z=Math.PI*.25,E.position.set(0,-e*.11,e*1.26),n.add(E);let p=-e*.46,m=new g(new ue(e*.34,14,10),new De({color:7016218}));m.scale.set(1.05,.48,.85),m.position.set(0,p+e*.04,e*.96),n.add(m);let M=new g(new xt(e*.052,e*.42,4,8),s);M.rotation.z=Math.PI/2,M.position.set(0,p+e*.14,e*1.16),n.add(M);let u=new le;u.position.set(0,p+e*.02,e*.72),n.add(u);let T=new g(new ue(e*.32,14,10),s);T.scale.set(1.06,.65,1.18),T.position.set(0,-e*.14,e*.34),u.add(T);let w=new g(new xt(e*.052,e*.38,4,8),s);w.rotation.z=Math.PI/2,w.position.set(0,-e*.04,e*.46),u.add(w);for(let se of[-1,1]){let O=new g(new $e(e*.068,e*.3,8),l);O.rotation.x=Math.PI,O.position.set(se*e*.24,p+e*.02,e*1.22),n.add(O);let re=new g(new $e(e*.056,e*.24,8),l);re.position.set(se*e*.2,e*.02,e*.48),u.add(re)}let y=new P({color:16707722,emissive:16096779,emissiveIntensity:.72,roughness:.15}),b=new P({color:1705218,emissive:8133904,emissiveIntensity:.25,roughness:.1}),v=new P({color:t,roughness:.46}),R=new P({color:8138002,roughness:.55}),C=se=>{let O=se*e*.4,re=e*.14,ee=e*.92,be=new g(new ue(e*.175,14,12),y);be.scale.set(1.05,.92,.65),be.position.set(O,re,ee),n.add(be);let ce=new g(new ue(e*.095,12,10),b);ce.scale.set(.68,1.15,.7),ce.position.set(O,re,ee+e*.125),n.add(ce);let fe=new g(new ue(e*.185,12,10,0,Math.PI*2,0,Math.PI*.52),v);fe.scale.set(1.05,.95,.68),fe.position.set(O,re,ee),fe.rotation.x=-Math.PI*.56,n.add(fe);let $=new g(new xt(e*.06,e*.28,5,8),R);return $.rotation.z=Math.PI/2-se*.38,$.position.set(O,re+e*.24,ee+e*.1),n.add($),{sclera:be,pupil:ce,eyelid:fe,brow:$}},_=C(-1),x=C(1),I=new P({color:16776171,emissive:16639626,emissiveIntensity:.45}),G=new P({color:14427686,emissive:10033947,emissiveIntensity:.35});for(let se of[-1,1]){let O=new g(new X(e*.055,e*.44,e*.05),I);O.position.set(se*e*.095,e*.48,e*.96),O.rotation.z=-se*.1,n.add(O)}let F=new g(new X(e*.22,e*.07,e*.05),I);F.position.set(0,e*.27,e*.98),n.add(F);let k=new g(new xt(e*.032,e*.32,4,8),G);k.position.set(0,e*.48,e*.99),n.add(k);let q=new le;for(let se=0;se<2;se++){let O=se===0?16:14,re=e*(se===0?1.18:1.02),ee=se===0?-e*.08:-e*.34;for(let be=0;be<O;be++){let ce=be/O*Math.PI*2;if(Math.sin(ce)<-.78&&Math.abs(Math.cos(ce))<.38&&se===0)continue;let fe=(be+se)%3===0?c:be%2===0?a:o,$=new g(new $e(e*(se===0?.32:.36),e*(se===0?.88:1.04),7),fe);$.position.set(Math.cos(ce)*re,Math.sin(ce)*re*1.04,ee),$.rotation.z=ce-Math.PI/2,$.rotation.x=se===0?-.18:-.35,$.castShadow=!0,q.add($)}}let W=new g(new ue(e*1.16,16,12),o);return W.scale.set(1.22,1.26,.82),W.position.set(0,-e*.12,-e*.48),q.add(W),n.add(q),gc(n,e*.96,h,"narasimha"),{leftEye:_,rightEye:x,mouthCavity:m,upperLip:M,lowerLip:w,mouthBaseY:p,lowerJawPivot:u}}function gc(n,e,t,i){let s=new le;s.position.y=i==="narasimha"?e*.84:e*.86;let r=i==="asuraKing",o=r?new P({color:11817737,metalness:.88,roughness:.24}):t,a=new g(new ve(e*.78,e*.86,e*.3,20),o);a.castShadow=!0,s.add(a);let c=r?7:5;for(let p=0;p<c;p++){let m=(p-(c-1)/2)/c*Math.PI*.85,M=r?e*(.45+p%2*.22):e*(.42-Math.abs(p-2)*.08),u=new g(new $e(e*.13,M,8),t);u.position.set(Math.sin(m)*e*.76,e*.22,Math.cos(m)*e*.76),u.rotation.z=-Math.sin(m)*(r?.42:.16),s.add(u)}if(r){let p=new P({color:16096779,metalness:.9,roughness:.18});for(let m of[-1,1]){let M=new g(new $e(e*.16,e*.92,10),p);M.position.set(m*e*.88,e*.48,0),M.rotation.z=-m*.62,M.rotation.x=-.18,s.add(M)}}let l=new g(new ve(e*.46,e*.68,e*.34,16),o);l.position.y=e*.3,s.add(l);let h=new g(new $e(e*.42,e*.56,16),t);h.position.y=e*.7,s.add(h);let d=new g(new ue(e*.11,10,8),t);d.position.y=e*1,s.add(d);let f=r?14427686:i==="narasimha"?16096779:i==="krishna"?1096065:2282478,E=new g(new kt(e*.16,0),new P({color:f,emissive:f,emissiveIntensity:.65,metalness:.25,roughness:.1}));if(E.position.set(0,e*.06,e*.84),s.add(E),i==="krishna"){let p=new g(new ve(.012,.012,e*1.1,6),t);p.position.set(e*.28,e*.85,e*.12),p.rotation.z=-.35,s.add(p);let m=new g(new ue(e*.2,12,10),new P({color:366185,emissive:959977,emissiveIntensity:.45}));m.scale.set(.85,1.3,.35),m.position.set(e*.46,e*1.32,e*.14),m.rotation.z=-.35,s.add(m)}n.add(s)}function _d(n,e,t,i){let s=new P({color:1315098,roughness:.68}),r=new P({color:16776171,roughness:.22}),o=new P({color:4528669,metalness:.65,roughness:.32});for(let h of[-1,1]){let d=new g(new $e(t*.14,t*.36,8),o);d.position.set(h*t*1.02,t*.04,0),d.rotation.z=-h*.95,n.add(d)}for(let h of[-1,1]){let d=new g(new xt(t*.055,t*.26,4,8),s);d.rotation.z=Math.PI*.5+h*.38,d.position.set(h*t*.19,-t*.2,t*.94),n.add(d);let f=new g(new $e(t*.045,t*.19,8),r);f.position.set(h*t*.24,-t*.29,t*.92),f.rotation.z=-h*.22,n.add(f)}let a=new g(new $e(t*.28,t*.54,10),s);a.rotation.x=Math.PI,a.position.set(0,-t*.72,t*.58),n.add(a);let c=new g(new X(t*.42,t*.075,t*.04),new P({color:14427686,emissive:8330525,emissiveIntensity:.4}));c.position.set(0,t*.26,t*.95),n.add(c);for(let h of[-1,1]){let d=new g(new ue(.145,14,10,0,Math.PI*2,0,Math.PI*.58),i);d.scale.set(1.15,.82,1.05),d.position.set(h*.26,.57,.02),d.rotation.z=-h*.32,e.add(d)}let l=new g(new ve(.275,.225,.34,16),o);l.position.set(0,.4,.015),e.add(l)}function Sd(n,e,t,i,s,r,o,a,c,l,h){let d={pattaEnds:[]};if(!o)return d;let f=o==="narasimha"?12131356:o==="prahladChild"?16498468:c,E=o==="narasimha"||o==="vishnu"||o==="krishna"?16096779:a,p=new P({color:f,roughness:.46,metalness:.14,side:Tt}),m=new P({color:E,roughness:.5,metalness:.12});if(h&&t&&i){for(let v of[t,i]){let R=new g(new ve(.122,.114,.28,14),m);R.position.y=-.14,R.castShadow=!0,v.add(R);let C=new g(new Ve(.114,.015,6,16),l);C.rotation.x=Math.PI/2,C.position.y=-.27,v.add(C)}let y=new g(new ve(.06,.135,.42,12,1,!1,-Math.PI*.35,Math.PI*.7),m);y.position.set(0,.02,.16),e.add(y);let b=new g(new X(.055,.42,.02),l);b.position.set(0,.02,.21),e.add(b)}let M=new En([new D(-.28,.05,.18),new D(-.25,.48,.08),new D(0,.62,-.18),new D(.25,.48,.08),new D(.28,.05,.18)]),u=new g(new An(M,24,.036,8,!1),p);u.castShadow=!0,e.add(u);for(let y of[-1,1]){let b=new g(new X(.08,.36,.015),p);b.position.set(y*.26,.16,.15),b.rotation.z=y*.12;let v=new g(new X(.085,.045,.018),l);v.position.y=-.16,b.add(v),e.add(b),d.pattaEnds.push(b)}let T=new g(new ue(.055,10,8),new P({color:14427686,emissive:8330525,emissiveIntensity:.45}));T.scale.set(1.2,1,.55),T.position.set(0,.24,.235),e.add(T);let w=new g(new Ve(.17,.019,8,22),l);w.rotation.x=Math.PI/2+.38,w.position.set(0,.46,.08),e.add(w);for(let y of[s,r]){let b=new g(new Ve(.068,.016,8,16),l);b.rotation.x=Math.PI/2,b.position.y=-.18,y.add(b)}if(o==="vishnu"||o==="narasimha"){let y=new g(new kt(.056,0),new P({color:14753096,emissive:10424889,emissiveIntensity:.65,metalness:.35,roughness:.14}));y.scale.set(1,1.25,.55),y.position.set(0,.44,.255),e.add(y)}if(o==="shiv"){let y=new g(new Ve(.098,.022,8,20),new P({color:2450411,emissive:1920728,emissiveIntensity:.72,roughness:.28}));y.rotation.x=Math.PI/2+.15,y.position.set(0,.64,.02),e.add(y);let b=new P({color:1976635,metalness:.35,roughness:.32}),v=new g(new Ve(.165,.026,8,22,Math.PI*1.48),b);v.rotation.x=Math.PI/2+.22,v.rotation.z=-.35,v.position.set(0,.59,.02),e.add(v);let R=new g(new ue(.055,10,8),b);R.scale.set(.95,1.35,.55),R.position.set(.165,.68,.08),e.add(R);for(let x of[-.016,.016]){let I=new g(new ue(.009,6,6),l);I.position.set(.165+x,.695,.11),e.add(I)}let C=new P({color:8138002,roughness:.62});for(let x=0;x<14;x++){let I=x/14*Math.PI*2,G=new g(new ue(.022,8,6),C);G.position.set(Math.sin(I)*.155,.5-Math.cos(I)*.06,Math.cos(I)*.18),e.add(G)}let _=new P({color:2694420,roughness:.78});for(let[x,I,G]of[[-.14,.14,.22],[.12,.1,.23],[-.04,.02,.24],[.16,-.02,.18]]){let F=new g(new ue(.036,8,6),_);F.scale.set(1.2,.7,.35),F.position.set(x,I,G),e.add(F)}}if(o==="narasimha"||o==="vishnu"||o==="krishna"||o==="ram"||o==="hanuman"){let b=new En([new D(-.18,.58,.11),new D(-.22,.22,.24),new D(0,-.02,.27),new D(.22,.22,.24),new D(.18,.58,.11)]).getPoints(18),v=new P({color:16710888,roughness:.55}),R=new P({color:16007006,roughness:.45});b.forEach((C,_)=>{let x=new g(new ue(_%3===0?.038:.026,8,6),_%3===0?R:v);x.position.copy(C),e.add(x)})}if(o==="narasimha"||o==="vishnu"){let y=o==="vishnu"?6788331:14261851,b=new P({color:y,roughness:.44}),v=new P({color:16776693,emissive:16708551,emissiveIntensity:.2,metalness:.25,roughness:.2});if(o==="narasimha")for(let R of[s,r])for(let C=-2;C<=2;C++){let _=new g(new $e(.012,.095,6),v);_.position.set(C*.022,-.31,.035),_.rotation.x=Math.PI+.35,R.add(_)}for(let R of[-1,1]){let C=new le;C.position.set(R*.27,.54,-.1),C.rotation.set(-.22,0,-R*.48),e.add(C);let _=new g(new xt(.056,.28,6,8),b);_.position.y=.22,C.add(_);let x=new le;if(x.position.set(0,.44,.02),C.add(x),R===1){let I=new le,G=new g(new Ve(.18,.025,8,24),new P({color:16498468,emissive:16096779,emissiveIntensity:.72,metalness:.85,roughness:.15}));I.add(G);for(let F=0;F<12;F++){let k=F/12*Math.PI*2,q=new g(new $e(.026,.07,4),l);q.position.set(Math.cos(k)*.21,Math.sin(k)*.21,0),q.rotation.z=k-Math.PI/2,I.add(q)}x.add(I),d.chakraWheel=I}else{let I=new le,G=new P({color:16710888,emissive:16708551,emissiveIntensity:.18,roughness:.28}),F=new g(new $e(.095,.26,14),G);F.rotation.x=.35,I.add(F);let k=new g(new Ve(.088,.015,6,14),l);k.rotation.x=Math.PI/2,I.add(k),x.add(I)}}}return d}var Ad=["devi","mata","durga","lakshmi","laxmi","saraswati","parvati","sita","radha","\u0926\u0947\u0935\u0940","\u092E\u093E\u0924\u093E","\u0926\u0941\u0930\u094D\u0917\u093E","\u0932\u0915\u094D\u0937\u094D\u092E\u0940","\u0938\u0930\u0938\u094D\u0935\u0924\u0940","\u092A\u093E\u0930\u094D\u0935\u0924\u0940","\u0938\u0940\u0924\u093E","\u0930\u093E\u0927\u093E"];function RE(n,e){return e==="Warrior"||e==="KingCrown"||e==="BrainrotLog"||e==="CupDancer"||e==="CartoonTank"||e==="ComicBobble"||e!=="Narrator"&&(n==="Temple"||n==="ForestAshram"||n==="RiverGhat"||n==="Himalaya")?!0:n==="ComedyStage"||n==="ChaiStall"||n==="SkyGauntlet"||n==="TankArena"||n==="DoorwaySet"||n==="Bedroom"||n==="LivingRoom"||n==="Kitchen"||n==="SweetShop"||n==="BarberShop"||n==="Courtroom"||n==="DoctorClinic"||n==="Classroom"||n==="QuizStudio"||n==="NeighborhoodGate"||n==="Battlefield"||n==="PalaceCourt"||n==="ModernCity"||n==="Village"||n==="Archive"}function yc(n){return n==="ComedyStage"||n==="ChaiStall"||n==="SkyGauntlet"||n==="TankArena"||n==="DoorwaySet"||n==="Bedroom"||n==="LivingRoom"||n==="Kitchen"||n==="SweetShop"||n==="BarberShop"||n==="Courtroom"||n==="DoctorClinic"||n==="Classroom"||n==="QuizStudio"||n==="NeighborhoodGate"||n==="ModernCity"}function CE(n,e,t){let i=2907274,s=new ke(t).getHex(),r=15250056,o=!1;switch(n){case"KingCrown":i=10036282,s=16105016;break;case"SageRishi":i=14247960,s=16638082;break;case"Divine":i=2974425,s=16767040,r=6000111,o=!0;break;case"ChildDevotee":i=15376156,s=14239782;break;case"NobleWoman":i=12725078,s=16303174;break;case"Warrior":i=7557683,s=12962774;break;case"BrainrotLog":i=10115880,s=16436245,r=12088894;break;case"CupDancer":i=16317180,s=16020150,r=16777215;break;case"CartoonTank":i=5078079,s=16436245,r=3560212;break;case"ComicBobble":i=16347926,s=3718648,r=15843995;break;default:i=3104660;break}return e&&/^#?[0-9a-fA-F]{6}$/.test(e.trim())&&(i=new ke(e.startsWith("#")?e:`#${e}`).getHex()),{robe:i,sash:s,skin:r,isDivine:o}}function AE(n,e,t,i){let s=[new Ge(n*.68,-.05),new Ge(n,.02),new Ge(n*.98,i*.22),new Ge(e,i*.48),new Ge(t,i*.82),new Ge(t*.62,i*.98),new Ge(.01,i)];return new _i(s,24)}function HE(n){let e=new le,t=new P({color:3876421,roughness:.45,metalness:.3}),i=new g(new ve(.42,.48,.08,24),t);i.position.y=.04,i.receiveShadow=!0,i.castShadow=!0,e.add(i);let s=new P({color:16020150,emissive:n,emissiveIntensity:.22,roughness:.35});for(let a=0;a<12;a++){let c=a/12*Math.PI*2,l=new g(new ue(.11,10,8),s);l.scale.set(1.2,.45,2),l.position.set(Math.cos(c)*.36,.08,Math.sin(c)*.36),l.rotation.y=-c+Math.PI*.5,l.rotation.x=.22,e.add(l)}let r=new De({color:n,transparent:!0,opacity:.35,side:Tt,depthWrite:!1}),o=new g(new zn(.32,.52,32),r);return o.rotation.x=-Math.PI/2,o.position.y=.015,e.add(o),{group:e,glowMesh:o}}function PE(n,e,t,i,s,r,o,a,c){let l=new P({color:c&&/^#?[0-9a-fA-F]{6}$/.test(c.trim())?new ke(c.startsWith("#")?c:`#${c}`):1972516,roughness:.72}),h=new P({color:14277862,roughness:.6}),d=new P({color:16103470,metalness:.85,roughness:.22}),f=t.toLowerCase(),E=e==="SageRishi"&&(f.includes("narad")||f.includes("\u0928\u093E\u0930\u0926")),p=e==="NobleWoman"&&Ad.some(u=>f.includes(u)),m=/hiranyakashipu|hiranyakashyap|ravan|kansa|kans|mahishasur|asur|daitya|harishchandra|dashrath|yudhishthir|duryodhan|bali|bhasmasur|हिरण्यकशिपु|हिरण्यकश्यप|रावण|कंस|महिषासुर|असुर|दैत्य|हरिश्चंद्र|दशरथ|युधिष्ठिर|दुर्योधन|बलि/i.test(f);if(e==="KingCrown"&&!m&&(o==="turban"||i==="PalaceCourt"||/sartaaj|sufi|shayar|prince|dulha|singer/i.test(f))&&!/maharaj|raja|samrat|emperor/i.test(f)){let u=new g(new ue(s*1.02,20,14,0,Math.PI*2,0,Math.PI*.42),l);u.rotation.x=-.32,n.add(u);let T=new le,w=i==="PalaceCourt"?16117734:r??10036282,y=new P({color:w,roughness:.62}),b=new g(new ue(s*1.08,22,16,0,Math.PI*2,0,Math.PI*.52),y);b.scale.set(1.04,.78,1.06),b.position.set(0,s*.48,-s*.06),b.castShadow=!0,T.add(b);for(let x=0;x<3;x++){let I=new g(new Ve(s*(.94+(x===1?.04:0)),s*.105,10,24),x===1?y:new P({color:w,roughness:.55}));I.rotation.x=Math.PI/2-.28+x*.1,I.rotation.z=(x-1)*.14,I.position.set(0,s*(.6+x*.14),-s*.02),I.castShadow=!0,T.add(I)}let v=new g(new kt(s*.15,0),d);v.position.set(s*.16,s*1.02,s*.74),T.add(v);let R=new g(new $e(s*.12,s*.44,8),new P({color:16708551,emissive:14251782,emissiveIntensity:.25,roughness:.45}));R.position.set(s*.19,s*1.26,s*.64),R.rotation.z=-.2,R.rotation.x=-.16,T.add(R),n.add(T);let C=new g(new ue(s*.46,14,10),l);C.scale.set(1.22,.65,.78),C.position.set(0,-s*.72,s*.54),n.add(C);let _=new g(new xt(s*.036,s*.28,4,8),l);_.rotation.z=Math.PI/2,_.position.set(0,-s*.2,s*.94),n.add(_);return}if(e==="Divine"&&/shiv|mahadev|neelkanth|shambho|rudra|शिव|महादेव|नीलकंठ|शंभो/i.test(f)){let u=new P({color:3875604,roughness:.72}),T=new g(new ue(s*1.04,20,14,0,Math.PI*2,0,Math.PI*.48),u);T.scale.set(1.02,1.12,1),T.rotation.x=-.34,n.add(T);let w=new g(new ue(s*.46,16,14),u);w.scale.set(.88,1.32,.88),w.position.set(0,s*1.24,-s*.12),w.castShadow=!0,n.add(w);let y=new P({color:16317180,emissive:14742270,emissiveIntensity:.85,metalness:.45,roughness:.15}),b=new g(new Ve(s*.25,s*.048,8,20,Math.PI*1.22),y);b.position.set(-s*.36,s*1.12,s*.26),b.rotation.z=Math.PI*.68,b.rotation.y=.22,n.add(b);let v=new P({color:3718648,emissive:8246268,emissiveIntensity:.65,roughness:.18}),R=new En([new D(.02,s*1.62,-s*.08),new D(s*.22,s*1.78,-s*.16),new D(s*.42,s*1.48,-s*.34),new D(s*.48,s*.96,-s*.56)]);n.add(new g(new An(R,16,s*.055,8,!1),v));let C=new g(new Ve(s*.42,s*.042,8,16),d);C.rotation.x=Math.PI/2,C.position.set(0,s*.96,-s*.12),n.add(C);return}if(e==="KingCrown"||e==="Divine"||e==="NobleWoman"&&(p||i!=="PalaceCourt"&&(f.includes("rani")||f.includes("\u0930\u093E\u0928\u0940")))){let u=new g(new ue(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.48),l);u.scale.set(1.01,1.11,.99),u.rotation.x=-.34,n.add(u);let w=/hiranyakashipu|hiranyakashyap|ravan|kansa|kans|mahishasur|asur|daitya|हिरण्यकशिपु|हिरण्यकश्यप|रावण|कंस|महिषासुर|असुर|दैत्य/i.test(f)?"asuraKing":/krishna|madhav|govind|keshav|gopal|murlidhar|कृष्ण|माधव|गोविंद|गोपाल/i.test(f)?"krishna":/ram|raghav|raghunath|राम|राघव/i.test(f)?"ram":e==="Divine"?"vishnu":"sacred";if(gc(n,s,d,w),e==="NobleWoman"){let y=new g(new xt(s*.22,s*1.4,8,12),l);y.position.set(0,-s*.85,-s*.82),y.rotation.x=.24,n.add(y)}return}if(e==="SageRishi"){let u=E?new P({color:2892339,roughness:.7}):h,T=new g(new ue(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.47),u);T.scale.set(1.01,1.11,.99),T.rotation.x=-.36,n.add(T);let w=new g(new ue(s*.42,14,12),u);if(w.scale.set(.9,1.15,.9),w.position.set(0,s*1.24,-s*.16),w.castShadow=!0,n.add(w),!E){let y=new g(new $e(s*.52,s*.95,14),u);y.rotation.x=Math.PI,y.position.set(0,-s*.88,s*.48),n.add(y)}return}if(e==="ChildDevotee"){let u=new g(new ue(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.47),l);u.scale.set(1.01,1.11,.99),u.rotation.x=-.36,n.add(u);let T=new g(new ue(s*.22,10,8),l);if(T.scale.set(1.3,.65,.85),T.position.set(-s*.12,s*.78,s*.68),n.add(T),!yc(i)){let w=new g(new Ve(s*.9,s*.065,10,24),d);w.rotation.x=Math.PI/2-.34,w.position.set(0,s*.55,s*.06),n.add(w);let y=new g(new kt(s*.13,0),new P({color:1096065,emissive:366185,emissiveIntensity:.6}));y.position.set(0,s*.62,s*.92),n.add(y)}return}if(e==="NobleWoman"){let u=new g(new ue(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.48),l);u.scale.set(1.01,1.11,.99),u.rotation.x=-.34,n.add(u);let T=new g(new xt(s*.24,s*1.45,8,12),l);T.position.set(0,-s*.85,-s*.85),T.rotation.x=.25,n.add(T);let w=new g(new ue(s*.1,10,8),d);w.position.set(0,s*.5,s*.94),n.add(w);return}if(e==="Warrior"){let u=new P({color:10594485,metalness:.78,roughness:.28}),T=new g(new ue(s*1.05,20,14,0,Math.PI*2,0,Math.PI*.47),u);T.scale.set(1.02,1.12,1),T.rotation.x=-.32,n.add(T);let w=new g(new Ve(s*.7,s*.12,8,16,Math.PI),new P({color:14427686,roughness:.6}));w.rotation.y=Math.PI/2,w.position.y=s*.86,n.add(w);return}if(e==="ComicBobble"||yc(i)){let u=new le,T=(a??"").trim().toLowerCase();if(e==="ComicBobble"&&T==="bald"){for(let x of[-1,1]){let I=new g(new ue(s*.26,12,10),l);I.scale.set(.38,.8,1.2),I.position.set(x*s*.92,-s*.06,-s*.26),u.add(I)}let _=new g(new ue(s*.6,14,10),l);return _.scale.set(1.25,.42,.55),_.position.set(0,-s*.2,-s*.66),u.add(_),n.add(u),{hairFullGroup:u}}let w=new g(new ue(s*1.06,20,14,0,Math.PI*2,0,Math.PI*.5),l);if(w.scale.set(1.04,1.15,1.05),w.position.set(0,s*.06,-s*.02),w.rotation.x=-.15,u.add(w),e==="ComicBobble"&&T==="parted"){let _=new g(new ue(s*.5,14,10),l);_.scale.set(1.5,.5,1),_.position.set(s*.22,s*.9,s*.5),_.rotation.z=-.25,u.add(_)}else if(e==="ComicBobble"&&T==="curly"){for(let x=0;x<14;x++){let I=x/14*Math.PI*2,G=new g(new ue(s*.22,10,8),l);G.position.set(Math.cos(I)*s*.78,s*(.78+.12*Math.sin(x*1.7)),Math.sin(I)*s*.78),u.add(G)}let _=new g(new ue(s*.42,12,10),l);_.position.set(0,s*1.08,0),u.add(_)}else if(e==="ComicBobble"&&T==="ponytail"){let _=new g(new xt(s*.16,s*.7,6,10),l);_.position.set(0,s*.55,-s*1.05),_.rotation.x=.55,u.add(_);let x=new g(new Ve(s*.17,s*.05,6,12),new P({color:14753096,roughness:.5}));x.position.set(0,s*.86,-s*.86),x.rotation.x=.9,u.add(x);for(let I of[-1,1]){let G=new g(new xt(s*.09,s*.5,4,8),l);G.position.set(I*s*.78,s*.15,s*.42),u.add(G)}}else if(e==="ComicBobble"&&T==="short"){let _=new g(new ue(s*.4,12,10),l);_.scale.set(1.5,.4,1),_.position.set(0,s*.88,s*.5),u.add(_)}else if(e==="ComicBobble"){for(let x of[-.35,0,.35]){let I=new g(new $e(s*.15,s*.4,8),l);I.position.set(x*s*.85,s*1.14,s*.2),I.rotation.z=-x*.65,I.rotation.x=.24,u.add(I)}let _=new g(new ue(s*.38,12,10),l);_.scale.set(1.38,.56,.98),_.position.set(0,s*.92,s*.52),u.add(_)}else{let _=new g(new ue(s*.46,14,12),l);_.scale.set(1.48,.78,1.38),_.position.set(0,s*1.1,s*.36),u.add(_);let x=new g(new ue(s*.36,12,10),l);x.scale.set(1.42,.54,.96),x.position.set(0,s*.92,s*.56),u.add(x);for(let I of[-1,1]){let G=new g(new $e(s*.14,s*.34,8),l);G.position.set(I*s*.42,s*1.16,s*.26),G.rotation.z=-I*.48,G.rotation.x=.28,u.add(G)}}n.add(u);let y=new le;y.visible=!1;let b=new g(new Ve(s*.88,s*.11,8,22,Math.PI*1.15),l);b.rotation.x=Math.PI/2+.18,b.rotation.z=-Math.PI*.075,b.position.set(0,s*.16,-s*.1),y.add(b);let v=new g(new $e(s*.06,s*.16,6),l);v.position.set(0,s*1.08,-s*.12),y.add(v);let R=new P({color:16775399,emissive:16770229,emissiveIntensity:.48,roughness:.1}),C=new g(new ue(s*.25,12,10),R);return C.scale.set(1.3,.32,.92),C.position.set(.08*s,s*.92,s*.34),C.rotation.z=-.18,C.rotation.x=.28,y.add(C),n.add(y),{hairFullGroup:u,hairShavedGroup:y}}else{let u=new g(new ue(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.48),l);u.scale.set(1.01,1.11,.99),u.rotation.x=-.35,n.add(u)}}function Hd(n,e,t,i,s,r){let o=new P({color:16317180,roughness:.18}),a=new P({color:1971218,roughness:.12}),c=new P({color:t,roughness:.48}),l=new P({color:i,roughness:.55}),h=r?1.38:1,d=R=>{let C=R*e*(r?.38:.36),_=e*.09,x=s,I=new g(new ue(e*.165*h,14,12),o);I.scale.set(1.06,.9,.56),I.position.set(C,_,x),n.add(I);let G=new g(new ue(e*.098*(r?1.15:1),12,10),a);G.scale.set(1,.95,.62),G.position.set(C,_,x+e*.068*h),n.add(G);let F=new g(new ue(e*.036*h,8,6),new De({color:16777215}));F.position.set(C+e*.032,_+e*.035,x+e*.115*h),n.add(F);let k=new g(new ue(e*.18*h,12,10,0,Math.PI*2,0,Math.PI*.52),c);k.scale.set(1.02,1.05,.65),k.position.set(C,_,x),k.rotation.x=-Math.PI*.48,n.add(k);let q=new g(new xt(e*.034*h,e*.22*h,4,8),l);return q.rotation.z=Math.PI/2,q.position.set(C,_+e*.25*h,x+e*.08*h),n.add(q),{sclera:I,pupil:G,eyelid:k,brow:q}},f=d(-1),E=d(1),p=new P({color:t,roughness:.45}),m=new g(new ue(e*.085,10,8),p);m.scale.set(.8,1.15,.9),m.position.set(0,-e*.08,s+e*.065),n.add(m);let M=new P({color:16172100,metalness:.85,roughness:.22});for(let R of[-1,1]){let C=new g(new Ve(e*.085,e*.025,8,14),M);C.position.set(R*e*.94,-e*.14,e*.04),C.rotation.y=R*Math.PI*.42,n.add(C)}let u=-e*.36,T=s+e*.02,w=new g(new ue(e*(r?.22:.16),12,10),new De({color:5509406}));w.scale.set(1.1,.2,.45),w.position.set(0,u,T-.01),n.add(w);let y=new P({color:10896452,roughness:.42}),b=new g(new xt(e*.032,e*.22,4,8),y);b.rotation.z=Math.PI/2,b.position.set(0,u+e*.03,T+.03),n.add(b);let v=new g(new xt(e*.034,e*.19,4,8),y);return v.rotation.z=Math.PI/2,v.position.set(0,u-e*.03,T+.03),n.add(v),{leftEye:f,rightEye:E,mouthCavity:w,upperLip:b,lowerLip:v,mouthBaseY:u}}function IE(n,e,t,i,s,r,o,a){let c=new le,l=new le;c.add(l);let h=new g(new zn(.46,.58,36),new De({color:a,transparent:!0,opacity:.22,side:Tt,depthWrite:!1}));h.rotation.x=-Math.PI/2,h.position.y=.012,c.add(h);let d=new g(new At(.45,32),new De({color:a,transparent:!0,opacity:.08,side:Tt,depthWrite:!1}));d.rotation.x=-Math.PI/2,d.position.y=.01,c.add(d);let f=new P({color:s,roughness:.48,metalness:n==="CartoonTank"?.35:.06}),E=new P({color:r,roughness:.35,metalness:.35}),p=new P({color:2042167,roughness:.72}),m=new le,M=n==="CartoonTank"?.26:.44;m.position.y=M,l.add(m);let u=new le,T,w,y,b,v;if(n==="CartoonTank"){for(let fe of[-.36,.36]){let $=new g(new X(.22,.26,.92),p);$.position.set(fe,-.1,0),$.castShadow=!0,m.add($);for(let Ee of[-.3,0,.3]){let Ae=new g(new ve(.11,.11,.25,12),E);Ae.rotation.z=Math.PI/2,Ae.position.set(fe,-.12,Ee),m.add(Ae)}}let ee=new g(new X(.68,.3,.84),f);ee.position.set(0,.14,0),ee.castShadow=!0,m.add(ee),T=new le,T.position.set(0,.42,-.02),m.add(T);let be=new g(new X(.56,.34,.56),f);be.castShadow=!0,T.add(be);let ce=new g(new X(.58,.07,.58),E);ce.position.y=-.1,T.add(ce),w=new g(new ve(.065,.08,.66,14),p),w.rotation.x=Math.PI/2,w.position.set(0,.04,.5),w.castShadow=!0,T.add(w),u.position.set(0,.1,0),T.add(u)}else if(n==="BrainrotLog"){let ee=$=>{let Ee=new le;Ee.position.set($*.14,-.05,0),m.add(Ee);let Ae=new g(new xt(.065,.28,6,8),f);Ae.position.set(0,-.17,0),Ee.add(Ae);let ye=new g(new ue(.1,10,8),E);return ye.scale.set(.9,.5,1.5),ye.position.set(0,-.34,.05),Ee.add(ye),Ee};b=ee(-1),v=ee(1);let be=new g(new ve(.21,.25,.96,18),f);be.position.y=.44,be.castShadow=!0,m.add(be);let ce=new g(new ve(.18,.18,.04,16),new P({color:16639626}));ce.position.y=.93,m.add(ce);let fe=new g(new ve(.025,.04,.18,8),f);fe.position.set(.06,1,0),fe.rotation.z=-.35,m.add(fe),u.position.set(0,.72,0),m.add(u)}else{let ee=Ee=>{let Ae=new le;Ae.position.set(Ee*.13,-.05,0),m.add(Ae);let ye=new g(new xt(.055,.3,6,8),p);ye.position.set(0,-.17,0),Ae.add(ye);let J=new g(new ue(.095,10,8),E);return J.scale.set(.95,.5,1.45),J.position.set(0,-.34,.05),Ae.add(J),Ae};b=ee(-1),v=ee(1);let be=new g(new ve(.32,.22,.62,24),f);be.position.y=.34,be.castShadow=!0,m.add(be);let ce=new g(new Ve(.315,.025,10,24),E);ce.rotation.x=Math.PI/2,ce.position.y=.65,m.add(ce);let fe=new g(new At(.295,24),new P({color:4137748,roughness:.2}));fe.rotation.x=-Math.PI/2,fe.position.y=.62,m.add(fe);let $=new g(new Ve(.14,.034,8,16,Math.PI),f);$.rotation.z=-Math.PI/2,$.position.set(-.3,.36,0),m.add($),u.position.set(0,.42,0),m.add(u)}let _=Hd(u,n==="CartoonTank"?.26:.24,o,1120295,n==="CartoonTank"?.29:n==="CupDancer"?.28:.21,!0),x=n==="CupDancer"?new P({color:16777215,roughness:.4}):f,I=new xt(.048,.2,6,8),G=new xt(.042,.18,6,8),F=ee=>{let be=new le;be.position.set(ee*(n==="CartoonTank"?.33:.27),n==="CartoonTank"?.24:.45,0),m.add(be);let ce=new g(I,x);ce.position.y=-.11,be.add(ce);let fe=new le;fe.position.y=-.22,be.add(fe);let $=new g(G,x);$.position.y=-.1,fe.add($);let Ee=new g(new ue(.068,10,8),E);return Ee.position.y=-.22,fe.add(Ee),{shoulder:be,elbow:fe,glove:Ee}},k=F(-1),q=F(1),W=new le;W.position.set(0,-.25,.06);let se=new g(new ve(.11,.07,.08,14),new P({color:16317180,roughness:.35}));W.add(se);let O=new g(new ue(.075,10,8),new P({color:16707722,roughness:.45}));O.scale.set(1.1,.55,1.1),O.position.y=.035,W.add(O),W.visible=!1,q.elbow.add(W);let re=Ec(q.elbow,k.elbow,m);if(n==="BrainrotLog"){y=new le,y.position.set(0,-.22,.04);let ee=new g(new ve(.065,.025,.65,10),new P({color:14251782,roughness:.45}));ee.position.y=-.28,ee.castShadow=!0,y.add(ee),q.elbow.add(y)}return c.rotation.y=t*.36,{root:c,bodyPivot:l,torsoGroup:m,headPivot:u,leftShoulder:k.shoulder,leftElbow:k.elbow,rightShoulder:q.shoulder,rightElbow:q.elbow,leftHip:b,rightHip:v,snackProp:W,handProps:re,headY:n==="CartoonTank"?.78:n==="CupDancer"?.86:1.16,leftEyelid:_.leftEye.eyelid,rightEyelid:_.rightEye.eyelid,leftBrow:_.leftEye.brow,rightBrow:_.rightEye.brow,leftSclera:_.leftEye.sclera,rightSclera:_.rightEye.sclera,leftPupil:_.leftEye.pupil,rightPupil:_.rightEye.pupil,mouthCavity:_.mouthCavity,upperLip:_.upperLip,lowerLip:_.lowerLip,auraRing:h,auraDisc:d,turretGroup:T,cannonBarrel:w,propPivot:y,mouthBaseY:_.mouthBaseY,baseTorsoY:M,restScale:1,topY:n==="CartoonTank"?1.05:n==="CupDancer"?1.14:1.54,role:n,name:e,facingSign:t,standing:!0,seedOffset:i}}function Ba(n,e,t,i,s){let r=n.role,o=RE(t,r),a=CE(r,n.robeHex,e);n.skinHex&&/^#?[0-9a-fA-F]{6}$/.test(n.skinHex.trim())&&(a.skin=new ke(n.skinHex.startsWith("#")?n.skinHex:`#${n.skinHex}`).getHex());let{isDivine:c}=a,l=new ke(e);if(r==="BrainrotLog"||r==="CupDancer"||r==="CartoonTank")return IE(r,n.name,i,s,a.robe,a.sash,a.skin,l);let h=new le,d=new le;h.add(d);let E=yc(t),p=xd(r,n.name,t,E),m=Td(p,a),M=m.robe,u=m.sash,T=m.skin,w=n.scale&&n.scale>0?n.scale:p?m.scale:r==="ChildDevotee"?.82:1;d.scale.setScalar(w);let y=(Pe,we)=>{let Ie=document.createElement("canvas");Ie.width=256,Ie.height=256;let U=Ie.getContext("2d"),Me="#"+new ke(we).getHexString();if(U.fillStyle=Me,U.fillRect(0,0,256,256),Pe==="colorful"){let K=["#ef4444","#f59e0b","#22c55e","#3b82f6","#a855f7","#ec4899","#14b8a6","#eab308"];for(let Se=0;Se<42;Se++){U.fillStyle=K[Se%K.length];let Ce=Se*53%240,Ne=Se*79%240;U.beginPath(),U.moveTo(Ce,Ne),U.lineTo(Ce+36,Ne+12),U.lineTo(Ce+22,Ne+42),U.lineTo(Ce-10,Ne+28),U.closePath(),U.fill()}}else if(Pe==="striped"){U.fillStyle="rgba(255,255,255,0.28)";for(let K=0;K<256;K+=28)U.fillRect(K,0,10,256)}else if(Pe==="checked"){U.fillStyle="rgba(255,255,255,0.22)";for(let K=0;K<256;K+=32)U.fillRect(K,0,12,256);for(let K=0;K<256;K+=32)U.fillRect(0,K,256,12)}let Z=new jt(Ie);return Z.colorSpace=Ct,Z},b=n.shirtPattern??"solid",v=b!=="solid"?new P({map:y(b,M),roughness:.56,metalness:.05}):new P({color:M,roughness:.58,metalness:.08}),R=new P({color:new ke(M).multiplyScalar(.75),roughness:.65}),C=new P({color:u,roughness:.42,metalness:.25}),_=new P({color:T,roughness:.48,metalness:.02}),x=new P({color:16236088,metalness:.85,roughness:.22}),I=new g(new zn(.46,.58,36),new De({color:l,transparent:!0,opacity:E?0:.22,side:Tt,depthWrite:!1}));I.rotation.x=-Math.PI/2,I.position.y=.012,I.visible=!E,h.add(I);let G=new g(new At(.45,32),new De({color:l,transparent:!0,opacity:E?0:.08,side:Tt,depthWrite:!1}));G.rotation.x=-Math.PI/2,G.position.y=.01,G.visible=!E,h.add(G);let F,k,q,W,se,O=.14,re=E?new P({color:i>0?1976635:3223169,roughness:.72}):R;if(o){O=.66;let Pe=new g(new ue(.245,16,12),re);Pe.scale.set(1.06,.65,.88),Pe.position.set(0,O-.01,0),Pe.castShadow=!0,d.add(Pe);let we=new xt(.104,.2,6,10),Ie=new xt(.092,.18,6,10),U=new P({color:E?16317180:3875862,roughness:.45}),Me=Se=>{let Ce=new le;Ce.position.set(Se*.13,O-.04,0),d.add(Ce);let Ne=new g(we,re);Ne.position.set(0,-.15,0),Ne.castShadow=!0,Ne.receiveShadow=!0,Ce.add(Ne);let ot=new le;ot.position.set(0,-.3,0),Ce.add(ot);let ft=new g(Ie,re);ft.position.set(0,-.14,0),ft.castShadow=!0,ft.receiveShadow=!0,ot.add(ft);let it=new g(new ue(.105,12,8),U);return it.scale.set(.95,.55,1.55),it.position.set(0,-.265,.05),it.castShadow=!0,ot.add(it),{hip:Ce,knee:ot}},Z=Me(-1),K=Me(1);k=Z.hip,W=Z.knee,q=K.hip,se=K.knee}else{let Pe=HE(l);F=Pe.glowMesh,d.add(Pe.group),O=.15;let we=new g(new ue(.36,20,12),R);we.scale.set(1.15,.45,.92),we.position.set(0,O+.06,.03),we.castShadow=!0,we.receiveShadow=!0,d.add(we)}let ee=new le;ee.position.y=O,d.add(ee);let be=AE(.28,.21,.27,.62),ce=p==="narasimha"||p==="hanuman"||p==="shiv"||p==="vishnu"||p==="krishna"||p==="ram",fe=new g(be,ce?_:v);if(fe.castShadow=!0,fe.receiveShadow=!0,ee.add(fe),E){let Pe=new g(new Ve(.132,.026,8,20),C);Pe.rotation.x=Math.PI/2+.2,Pe.position.set(0,.58,.03),ee.add(Pe);let we=new g(new Ve(.255,.022,8,22),new P({color:988970,roughness:.65}));we.rotation.x=Math.PI/2,we.position.y=.04,ee.add(we)}else{if(t!=="PalaceCourt"){let Ie=new En([new D(-.16,.55,.1),new D(-.02,.39,.21),new D(.18,.22,.14),new D(.14,.18,-.16)]),U=new g(new An(Ie,18,.024,8,!1),C);U.castShadow=!0,ee.add(U)}let Pe=new g(new Ve(.22,.022,8,22),x);Pe.rotation.x=Math.PI/2,Pe.position.y=.24,ee.add(Pe);let we=new g(new Ve(.142,.018,8,20),x);if(we.rotation.x=Math.PI/2+.25,we.position.set(0,.57,.04),ee.add(we),o&&r==="NobleWoman"){let Ie=[new Ge(.18,.25),new Ge(.24,.08),new Ge(.36,-.18),new Ge(.45,-.44),new Ge(.42,-.46)],U=new _i(Ie,28),Me=new P({color:M,roughness:.45,metalness:.14,side:Tt}),Z=new g(U,Me);Z.castShadow=!0,Z.receiveShadow=!0,ee.add(Z);let K=new g(new Ve(.44,.024,8,32),x);K.rotation.x=Math.PI/2,K.position.y=-.44,ee.add(K)}else if(o&&r==="KingCrown"&&(!p||p==="genericSacred")&&(t==="PalaceCourt"||n.attire==="turban")){let Ie=[new Ge(.22,.24),new Ge(.27,.02),new Ge(.31,-.26),new Ge(.32,-.34)],U=new g(new _i(Ie,24),new P({color:M,roughness:.5,metalness:.12,side:Tt}));U.castShadow=!0,ee.add(U);for(let Me=0;Me<4;Me++){let Z=new g(new ue(.022,8,8),x);Z.position.set(0,.5-Me*.075,Me<2?.248:.225),ee.add(Z)}}}let $=n.name.toLowerCase();if(r==="SageRishi"&&($.includes("narad")||$.includes("\u0928\u093E\u0930\u0926"))){let Pe=new le,we=new P({color:9584654,roughness:.42}),Ie=new g(new ve(.025,.025,.85,10),we);Ie.rotation.z=-.68,Pe.add(Ie);let U=new g(new ue(.11,14,10),we);U.position.set(-.26,-.32,.04),Pe.add(U);let Me=new g(new ue(.08,12,10),we);Me.position.set(.24,.3,.04),Pe.add(Me),Pe.position.set(0,.34,.28),ee.add(Pe)}else if(r==="Warrior"){let Pe=new g(new ve(.22,.22,.04,20),x);Pe.rotation.x=Math.PI/2,Pe.position.set(-.34,.28,.08),ee.add(Pe);let we=new g(new ve(.016,.016,1.45,8),new P({color:7029795}));we.position.set(.36,.55,.02),ee.add(we);let Ie=new g(new $e(.04,.14,8),new P({color:14870768,metalness:.85}));Ie.position.set(.36,1.32,.02),ee.add(Ie)}let Ee=new xt(.072,.21,6,10),Ae=new xt(.06,.19,6,10),ye=ce||p==="asuraKing"?_:v,J=Pe=>{let we=new le;we.position.set(Pe*.245,.52,0),ee.add(we);let Ie=new g(new ue(.088,12,10),ye);Ie.castShadow=!0,we.add(Ie);let U=new g(Ee,ye);U.position.y=-.13,U.castShadow=!0,we.add(U);let Me=new le;Me.position.y=-.26,we.add(Me);let Z=new g(new ue(.062,10,8),ye);Z.castShadow=!0,Me.add(Z);let K=new g(Ae,ye);K.position.y=-.115,K.castShadow=!0,Me.add(K);let Se=new g(new ue(.066,12,10),_);return Se.scale.set(.95,1.15,.8),Se.position.y=-.24,Se.castShadow=!0,Me.add(Se),{shoulder:we,elbow:Me}},ge=J(-1),j=J(1),te=Sd(d,ee,k,q,ge.elbow,j.elbow,p,M,u,x,o),_e=new le;_e.position.set(0,-.25,.06);let he=new g(new ve(.11,.07,.08,14),new P({color:16317180,roughness:.35}));_e.add(he);let B=new g(new ue(.075,10,8),new P({color:16707722,roughness:.45}));B.scale.set(1.1,.55,1.1),B.position.y=.035,_e.add(B),_e.visible=!1,j.elbow.add(_e);let xe=Ec(j.elbow,ge.elbow,ee),N=r==="ComicBobble"?.345:r==="ChildDevotee"?.265:.245,Ue=new g(new ve(.075,.095,.14,14),_);Ue.position.y=.65,ee.add(Ue);let H=new le;H.position.y=.68+N*.92,ee.add(H);let ae,He=N*.08,L,S,z,oe,me,pe,We,Be,de;if(p==="narasimha"){let Pe=wd(H,N,T);de=Pe,Be=Pe.lowerJawPivot}else{let Pe=new g(new ue(N,26,20),_);Pe.scale.set(.98,1.08,.95),Pe.castShadow=!0,Pe.receiveShadow=!0,H.add(Pe);let we=new g(new ue(N*.14,10,8),_);we.scale.set(.85,1.05,1.2),we.position.set(0,-N*.04,N*.94),H.add(we);for(let Z of[-1,1]){let K=new g(new ue(N*.18,10,8),_);if(K.scale.set(.5,1.2,.8),K.position.set(Z*N*.96,-N*.04,0),H.add(K),!E){let Se=new g(new Ve(N*.1,N*.025,8,14),x);Se.rotation.y=Math.PI/2,Se.position.set(Z*N*.98,-N*.2,.01),H.add(Se)}}let Ie=Z=>{let K=new g(new ue(N*.19,10,8),new De({color:15680580,transparent:!0,opacity:0,depthWrite:!1}));return K.scale.set(1.2,.75,.35),K.position.set(Z*N*.56,-N*.16,N*.84),H.add(K),K};if(L=E?Ie(-1):void 0,S=E?Ie(1):void 0,E){let Z=new De({color:3718648,transparent:!0,opacity:.92,depthWrite:!1}),K=ot=>{let ft=new g(new ue(N*.056,8,8),Z);return ft.scale.set(.75,1.38,.46),ft.position.set(ot*N*.34,-N*.02,N*.93),ft.visible=!1,H.add(ft),ft};z=K(-1),oe=K(1),me=new le;let Se=new g(new ue(N*.075,8,8),Z);Se.scale.set(.85,1.05,.55);let Ce=new g(new $e(N*.068,N*.14,8),Z);Ce.position.y=N*.085,me.add(Se,Ce),me.position.set(N*.58,N*.42,N*.8),me.visible=!1,H.add(me),pe=new le;let Ne=new De({color:15680580});for(let[ot,ft,it]of[[.45,-N*.055,N*.045],[-.45,N*.055,N*.045],[-.45,-N*.055,-N*.045],[.45,N*.055,-N*.045]]){let Dt=new g(new X(N*.11,N*.032,N*.03),Ne);Dt.rotation.z=ot,Dt.position.set(ft,it,0),pe.add(Dt)}pe.position.set(-N*.46,N*.44,N*.86),pe.visible=!1,H.add(pe)}if(E){ae=new le,ae.position.set(0,He,N*.97);let Z=new P({color:988970,metalness:.45,roughness:.25}),K=new De({color:12248829,transparent:!0,opacity:.24}),Se=new g(new X(N*1.18,N*.09,N*.05),Z);Se.position.set(0,N*.16,.01),ae.add(Se);for(let Ne of[-1,1]){let ot=new g(new Ve(N*.19,N*.028,8,18),Z);ot.position.set(Ne*N*.36,0,0),ae.add(ot);let ft=new g(new At(N*.175,16),K);ft.position.set(Ne*N*.36,0,-.005),ae.add(ft);let it=new g(new X(N*.03,N*.035,N*.5),Z);it.position.set(Ne*N*.58,N*.06,-N*.22),ae.add(it)}let Ce=new g(new ve(N*.022,N*.022,N*.36,6),Z);Ce.rotation.z=Math.PI/2,Ce.position.set(0,N*.02,0),ae.add(Ce),ae.visible=n.hasGlasses!==void 0&&n.hasGlasses!==null?!!n.hasGlasses:i>0,ae.userData.wearsByDefault=ae.visible,H.add(ae)}if(n.mustache&&n.mustache!=="none"){let Z=new P({color:1120295,roughness:.65});if(n.mustache==="brush"){let K=new g(new X(N*.42,N*.14,N*.08),Z);K.position.set(0,-N*.18,N*.96),H.add(K)}else if(n.mustache==="handlebar")for(let K of[-1,1]){let Se=new g(new xt(N*.04,N*.22,4,8),Z);Se.rotation.z=K*1.15,Se.position.set(K*N*.16,-N*.19,N*.95),H.add(Se)}}if(r==="NobleWoman"){let Z=new g(new ue(N*.08,10,8),new P({color:14427686,roughness:.4}));Z.scale.z=.4,Z.position.set(0,N*.24,N*.96),H.add(Z)}else if(r==="Divine"&&/shiv|mahadev|neelkanth|shambho|rudra|शिव|महादेव|नीलकंठ|शंभो/i.test($)){let Z=new P({color:16317180,emissive:14870768,emissiveIntensity:.45,roughness:.6});for(let Ce of[-.045,0,.045]){let Ne=new g(new X(N*.36,N*.025,N*.04),Z);Ne.position.set(0,N*(.28+Ce),N*.95),H.add(Ne)}let K=new g(new xt(N*.028,N*.09,4,8),new P({color:16096779,emissive:14427686,emissiveIntensity:.65}));K.position.set(0,N*.42,N*.965),H.add(K);let Se=new g(new ue(N*.045,8,8),new P({color:14427686}));Se.position.set(0,N*.28,N*.975),H.add(Se)}else if(p==="vishnu"||p==="krishna"||p==="ram"){let Z=new P({color:16710888,emissive:16708551,emissiveIntensity:.25}),K=new P({color:14427686,emissive:10033947,emissiveIntensity:.35});for(let Ce of[-1,1]){let Ne=new g(new X(N*.042,N*.28,N*.04),Z);Ne.position.set(Ce*N*.072,N*.36,N*.955),Ne.rotation.z=-Ce*.09,H.add(Ne)}let Se=new g(new xt(N*.022,N*.2,4,8),K);Se.position.set(0,N*.36,N*.97),H.add(Se)}else if(r!=="Warrior"&&!E&&p!=="asuraKing"){let Z=new g(new xt(N*.036,N*.16,4,8),new P({color:r==="Divine"?16498468:15357964,emissive:8138002,emissiveIntensity:.2}));Z.position.set(0,N*.28,N*.95),H.add(Z)}We=PE(H,r,n.name,t,N,M,n.attire,n.hairStyle,n.hairHex),p==="asuraKing"&&_d(H,ee,N,x);let U=r==="SageRishi"?14277862:1840930,Me=r==="ComicBobble"||t==="DoorwaySet"||t==="SkyGauntlet";de=Hd(H,N,T,U,N*.85,Me)}let Ke,Te,Le=r==="NobleWoman"&&Ad.some(Pe=>$.includes(Pe));if(c||r==="SageRishi"||Le||p==="narasimha"){Ke=new le,Ke.position.set(0,.04,-N*(p==="narasimha"?.92:.72)),Te=new De({color:c||p==="narasimha"?16769126:l,transparent:!0,opacity:c||p==="narasimha"?.65:.28,side:Tt,depthWrite:!1});let Pe=new g(new zn(N*1.45,N*1.62,32),Te);Ke.add(Pe);for(let we=0;we<8;we++){let Ie=new g(new rt(N*.08,N*.45),Te),U=we/8*Math.PI*2;Ie.position.set(Math.cos(U)*N*1.54,Math.sin(U)*N*1.54,0),Ie.rotation.z=U+Math.PI/2,Ke.add(Ie)}H.add(Ke)}h.rotation.y=i*.42;let Je=O+.68+N*.92,je=(o?Je:1.04)*w,Oe=(o?Je+N*1.48:1.4)*w;return{root:h,bodyPivot:d,torsoGroup:ee,headPivot:H,leftShoulder:ge.shoulder,leftElbow:ge.elbow,rightShoulder:j.shoulder,rightElbow:j.elbow,leftHip:k,rightHip:q,leftKnee:W,rightKnee:se,snackProp:_e,handProps:xe,headY:je,leftEyelid:de.leftEye.eyelid,rightEyelid:de.rightEye.eyelid,leftBrow:de.leftEye.brow,rightBrow:de.rightEye.brow,leftSclera:de.leftEye.sclera,rightSclera:de.rightEye.sclera,leftPupil:de.leftEye.pupil,rightPupil:de.rightEye.pupil,mouthCavity:de.mouthCavity,upperLip:de.upperLip,lowerLip:de.lowerLip,glassesGroup:ae,glassesBaseY:He,hairFullGroup:We?.hairFullGroup,hairShavedGroup:We?.hairShavedGroup,leftCheekFlush:L,rightCheekFlush:S,leftTearBead:z,rightTearBead:oe,sweatDropGroup:me,angerMarkGroup:pe,haloGroup:Ke,haloMaterial:Te,auraRing:I,auraDisc:G,pedestalGlow:F,chakraWheel:te.chakraWheel,lowerJawPivot:Be,pattaEnds:te.pattaEnds,isNarasimha:p==="narasimha",isAsuraKing:p==="asuraKing",isHolika:/holika|होलिका/i.test(n.name),mouthBaseY:de.mouthBaseY,baseTorsoY:o?.66:.15,restScale:w,topY:Oe,role:r,name:n.name,facingSign:i,standing:o,hasFloorAura:!E,seedOffset:s}}function Ga(n,e,t,i,s,r,o="none",a=.5,c=!1,l=null,h=!1,d=!1,f=null,E=0){let p=e+n.seedOffset,m=o||"none",M=n.role==="BrainrotLog"||n.role==="CupDancer"||n.role==="CartoonTank"||n.role==="ComicBobble";if(n.snackProp&&(n.snackProp.visible=m==="eating"&&(!l||l==="none")),yd(n.handProps,l,m,p,t,d),n.hairFullGroup&&n.hairShavedGroup&&(n.hairFullGroup.visible=E<2,n.hairShavedGroup.visible=E>=2,E===1?(n.hairFullGroup.scale.set(.96,.95,.96),n.hairFullGroup.position.set(.015,.01,0),n.hairFullGroup.rotation.z=.22):(n.hairFullGroup.scale.setScalar(1),n.hairFullGroup.position.set(0,0,0),n.hairFullGroup.rotation.z=0)),n.glassesGroup){let H=(f??"normal").trim().toLowerCase(),ae=n.glassesGroup.userData.wearsByDefault!==!1;if(H==="none"||!f&&!ae)n.glassesGroup.visible=!1;else{n.glassesGroup.visible=!0;let He=n.glassesBaseY??.028,L=0,S=0,z=He;if(H==="ulta")L=Math.PI,z=He-.012;else if(H==="flipping"){let oe=Math.max(0,Math.min(1,(a-.35)/.25)),me=oe*oe*(3-2*oe);L=Math.PI*(1-me),z=He-.012*(1-me)+Math.sin(me*Math.PI)*.04}else H==="crooked"?(L=.28+Math.sin(p*9)*.04,z=He-.01):H==="forehead"&&(S=-.35,z=He+.105);n.glassesGroup.rotation.z=L,n.glassesGroup.rotation.x=S,n.glassesGroup.position.y=z}}if(n.leftCheekFlush&&n.rightCheekFlush){let H=s==="angry"||m==="corpseSnapUp",ae=s==="scared"||m==="brakeStop"||m==="lapSubdued",He=H?.78:s==="laughing"||m==="celebrate"?.44:s==="surprised"||m==="shockedFall"||ae?.3:s==="proud"||s==="happy"||s==="smug"?.22:0,L=H?14427686:s==="laughing"||m==="celebrate"||s==="proud"?16478597:ae?6333946:16281969;[n.leftCheekFlush,n.rightCheekFlush].forEach(S=>{let z=S.material;z.opacity=He,z.color.setHex(L)})}let u=n.role==="ComicBobble"?.345:n.role==="ChildDevotee"?.265:.245;if(n.leftTearBead&&n.rightTearBead){let H=s==="sad";if(n.leftTearBead.visible=H,n.rightTearBead.visible=H,H){let ae=p*1.65%1,He=(p*1.65+.42)%1;n.leftTearBead.position.y=-u*(.02+ae*.24),n.rightTearBead.position.y=-u*(.02+He*.24),n.leftTearBead.scale.setScalar(.65+Math.sin(ae*Math.PI)*.65),n.rightTearBead.scale.setScalar(.65+Math.sin(He*Math.PI)*.65)}}if(n.sweatDropGroup){let H=s==="scared"||m==="brakeStop"||m==="lapSubdued";if(n.sweatDropGroup.visible=H,H){let ae=p*2.15%1;n.sweatDropGroup.position.y=u*(.44-ae*.16),n.sweatDropGroup.scale.setScalar(.82+Math.sin(ae*Math.PI)*.42)}}if(n.angerMarkGroup){let H=s==="angry"||m==="corpseSnapUp";if(n.angerMarkGroup.visible=H,H){let ae=.86+.34*Math.abs(Math.sin(p*11.5));n.angerMarkGroup.scale.setScalar(ae)}}let T=0,w=0,y=0,b=0,v=0,R=0,C=0,_=0,x=0,I=0,G=0,F=0,k=0,q=Math.sin(p*2.1)*(t?.018:.008);n.torsoGroup.position.y=n.baseTorsoY+q;let W=n.hasFloorAura!==!1;if(m==="sleeping"||m==="lyingShroud")T=-Math.PI*.48,v=m==="lyingShroud"?.14:n.standing?.06:.16,_=m==="lyingShroud"?.04:.14,x=m==="lyingShroud"?.04:.08,F=m==="lyingShroud"?.06:.28,k=m==="lyingShroud"?.06:.16,n.auraRing.visible=!1,n.auraDisc.visible=!1;else if(n.auraRing.visible=W,n.auraDisc.visible=W,m==="corpseSnapUp"){let H=Math.max(0,Math.min(1,a/.24)),ae=1-Math.pow(1-H,3);T=-Math.PI*.48*(1-ae)+.08*Math.sin(H*Math.PI),v=.14*(1-ae)+Math.sin(H*Math.PI)*.18,R=.1*ae}else if(m==="wakingUp"){let H=Math.max(0,Math.min(1,(a-.04)/.36)),ae=1-Math.pow(1-H,3);T=-Math.PI*.48*(1-ae)-.1*Math.sin(H*Math.PI),v=(n.standing?.06:.16)*(1-ae)+Math.sin(H*Math.PI)*.12,R=-.14*Math.sin(H*Math.PI)}else if(m==="sitting"||m==="placingBook"||m==="deskSleep"||h)v=n.standing?-.26:0,_=-Math.PI*.46,x=-Math.PI*.46,F=Math.PI*.46,k=Math.PI*.46,R=m==="deskSleep"?.5+Math.sin(p*1.6)*.02:m==="placingBook"?.18:t?Math.sin(p*2.4)*.05:-.05;else if(m==="walking"||m==="running"){let H=m==="running"?14:7.5,ae=Math.sin(e*H),He=m==="running"?.85:.52,L=m==="running"?1.05:.55;_=ae*He,x=-ae*He,F=Math.max(0,-ae)*L,k=Math.max(0,ae)*L,v=Math.abs(Math.cos(e*H))*(m==="running"?.095:.045),R=m==="running"?.24:.1,C=ae*.06}else if(m==="praying")R=.16+Math.sin(p*2.2)*.035,v=0;else if(m==="shockedFall"){let H=Math.max(0,Math.min(1,a/.35));T=.18*Math.sin(H*Math.PI*.7),w=n.facingSign*-.05*H,v=H<.35?Math.sin(H/.35*Math.PI)*.12:-.04*H,_=-.18*H,x=.14*H,F=.24*H}else if(m==="jumping"||m==="dancing"||m==="adaab"||m==="sufiSpin")if(m==="jumping"){let H=Math.abs(Math.sin(p*6.2));v=H*.22,_=-H*.35,x=-H*.35,F=H*.55,k=H*.55}else{let ae=Rd(p,M?"viralBounce":"sufiKathak",m,n.facingSign<0,0);v=ae.liftY,w=ae.bodyRotZ,R=ae.torsoRotX,C=ae.torsoRotZ,_=ae.leftHipX,x=ae.rightHipX,F=ae.leftKneeX,k=ae.rightKneeX,n.bodyPivot.rotation.y+=(ae.bodyRotY-n.bodyPivot.rotation.y)*(c?1:.35)}else if(m==="punching"){let{extend:H}=li(e,"punching");R=.1+H*.2,w=n.facingSign*-.05*H,v=-.03+H*.02,_=-.22,x=.16,F=.3,k=.22}else if(m==="kicking"){let{extend:H}=li(e,"kicking");x=-1.25*H,k=1.1*(1-H)*Math.min(1,H*3),F=.18,R=-.16*H,v=.02*H}else if(m==="hitReact"){let{recoil:H}=li(e,"punching");T=-.24*H,R=-.2*H,w=n.facingSign*.1*H+Math.sin(p*11)*.03,v=-.02*H,F=.22*H,k=.18*H}else if(m==="lapSubdue")v=-.22,_=-1.36,x=-1.36,I=-.44,G=.44,F=1.42,k=1.42,R=.14+Math.sin(p*7.5)*.03;else if(m==="lapSubdued"){let H=Math.sin(p*9)*.04;w=Math.PI*.48+H*.45,T=-.26,y=.92,b=.25,v=.7+Math.sin(p*11)*.015,_=.25+H*2.2,x=-.15-H*2.2,F=.85,k=1.05,R=-.1}else if(m==="pillarBurst")v=.02,_=-.28,x=.22,I=-.18,G=.18,F=.36,k=.18,R=-.06;else if(m==="clubStrike"){let H=Math.sin(a*Math.PI);v=-.04*H,_=-.24*H,x=.2*H,F=.28*H,R=.24*H}else if(m==="cliffRescue")n.role==="ChildDevotee"?(v=.32+Math.sin(p*3.4)*.08,R=.06):R=.14;else if(m==="fireTrial")(n.role==="ChildDevotee"||n.isHolika)&&(v=n.standing?-.24:0,_=-Math.PI*.46,x=-Math.PI*.46,F=Math.PI*.46,k=Math.PI*.46,R=n.isHolika&&s!=="proud"?-.18+Math.sin(p*16)*.06:.08);else if(m==="blessing")v=t?Math.abs(Math.sin(p*4.5))*.02:0,R=.04;else if(m==="brakeStop"){let H=a<.34?Math.sin(a/.34*Math.PI):0;R=a<.34?.26*H:-.14*Math.exp(-(a-.34)*3.5),C=Math.sin(p*26)*.045,b=a<.34?.12*H:-.14,v=-.05,F=.34,k=.24}else m==="celebrate"?(v=Math.abs(Math.sin(p*8.4))*.16,R=-.09,C=Math.sin(p*4.2)*.07):m==="pointing"||m==="hazardWire"||m==="hazardTruck"||m==="hazardTank"||m==="hazardPit"||m==="hazardSnake"||m==="hazardFood"||m==="hazardPhone"?m==="hazardPit"?(v=Math.abs(Math.sin(p*5.6))*.16,R=.12):m==="hazardWire"?(R=.08,C=Math.sin(p*26)*.06,v=t?Math.abs(Math.sin(p*8.5))*.04:0):(R=.1+Math.sin(p*5.8)*.04,v=t?Math.abs(Math.sin(p*7.5))*.038:0):s==="scared"?(v=n.standing?-.04:0,R=.07,C=Math.sin(p*28)*.045):s==="smug"?(R=-.06,C=n.facingSign*.07,v=t?Math.abs(Math.sin(p*6))*.03:0):s==="proud"?(R=-.09,v=t?Math.abs(Math.sin(p*7.2))*.045:.02):v=t&&n.standing?Math.abs(Math.sin(p*(M?9.2:7.2)))*(M?.055:.035):0;let O=c?1:m==="punching"||m==="kicking"||m==="hitReact"||m==="lapSubdue"||m==="lapSubdued"||m==="pillarBurst"||m==="corpseSnapUp"?.68:m==="wakingUp"||m==="shockedFall"||m==="walking"||m==="running"?.45:.28;if(n.bodyPivot.rotation.x+=(T-n.bodyPivot.rotation.x)*O,n.bodyPivot.rotation.z+=(w-n.bodyPivot.rotation.z)*O,n.bodyPivot.position.x+=(y-n.bodyPivot.position.x)*O,n.bodyPivot.position.z+=(b-n.bodyPivot.position.z)*O,n.bodyPivot.position.y+=(v-n.bodyPivot.position.y)*O,n.torsoGroup.rotation.x+=(R-n.torsoGroup.rotation.x)*O,n.torsoGroup.rotation.z+=(C-n.torsoGroup.rotation.z)*O,n.leftHip&&(n.leftHip.rotation.x+=(_-n.leftHip.rotation.x)*O,n.leftHip.rotation.z+=(I-n.leftHip.rotation.z)*O),n.rightHip&&(n.rightHip.rotation.x+=(x-n.rightHip.rotation.x)*O,n.rightHip.rotation.z+=(G-n.rightHip.rotation.z)*O),n.leftKnee&&(n.leftKnee.rotation.x+=(F-n.leftKnee.rotation.x)*O),n.rightKnee&&(n.rightKnee.rotation.x+=(k-n.rightKnee.rotation.x)*O),m!=="dancing"&&m!=="adaab"&&m!=="sufiSpin"&&(n.bodyPivot.rotation.y+=(0-n.bodyPivot.rotation.y)*O),m==="sleeping"){let H=1+Math.sin(p*2.2)*.025;n.bodyPivot.scale.set(n.restScale,n.restScale*H,n.restScale)}else if(m==="fireTrial"&&n.isHolika&&s!=="proud"){let H=Math.max(.28,1-Math.max(0,a-.25)*.85);n.bodyPivot.scale.setScalar(n.restScale*H)}else if(M&&t){let H=1+Math.max(0,v)*.85,ae=1-Math.max(0,v)*.35;n.bodyPivot.scale.set(n.restScale*ae,n.restScale*H,n.restScale*ae)}else n.bodyPivot.scale.setScalar(n.restScale);let re=m==="fireTrial"&&(n.role==="ChildDevotee"||n.isHolika),ee=m==="corpseSnapUp"&&a<.24;if(n.standing&&m!=="sleeping"&&m!=="lyingShroud"&&!ee&&m!=="wakingUp"&&m!=="sitting"&&m!=="lapSubdued"&&!h&&!re&&DE(n,Math.max(0,v)),n.turretGroup&&(n.turretGroup.rotation.y=t?Math.sin(p*2.4)*.18:n.facingSign*-.15,n.turretGroup.rotation.x=m==="sleeping"?.28:0),n.cannonBarrel){let H=t&&(s==="angry"||s==="proud")?Math.max(0,Math.sin(p*10.5))*.14:0;n.cannonBarrel.position.z=.5-H}n.propPivot&&(n.propPivot.rotation.x=t?Math.sin(p*8.5)*.65:Math.sin(p*2)*.12);let be=s==="surprised"||s==="scared"||m==="brakeStop"||m==="shockedFall"||m==="hitReact"||m==="corpseSnapUp"||m==="wakingUp"&&a>.25,ce=s==="scared"||m==="brakeStop"?1.44:be?1.4:s==="angry"||m==="punching"||m==="kicking"?1.24:1;n.leftSclera.scale.set(ce,ce*1.08,.5),n.rightSclera.scale.set(ce,ce*1.08,.5);let fe=s==="confused"||s==="scared"||m==="slapForehead"?Math.sin(p*(s==="scared"?16:9))*.02:s==="smug"?n.facingSign*.012:0,$=s==="scared"||m==="brakeStop"?.58:be?.86:s==="angry"?.88:s==="smug"?.94:1;if(n.leftPupil.scale.set($,$,.92),n.rightPupil.scale.set($,$,.92),n.leftPupil.rotation.y=fe*8,n.rightPupil.rotation.y=-fe*8,m==="sleeping")n.headPivot.rotation.set(.18,n.facingSign*.28,.24);else if(m==="deskSleep")n.headPivot.rotation.set(.32,0,.32+Math.sin(p*1.6)*.03);else if(m==="lyingShroud"){let H=s==="angry"?Math.sin(p*8)*.08:0;n.headPivot.rotation.set(.14,.52+H,Math.sin(p*1.2)*.04)}else if(m==="corpseSnapUp")n.headPivot.rotation.set(.12+Math.sin(p*20)*.04,0,Math.sin(p*24)*.05);else if(m==="brakeStop")n.headPivot.rotation.set(-.22+Math.sin(p*24)*.05,n.facingSign*-.14,Math.sin(p*30)*.06);else if(m==="celebrate")n.headPivot.rotation.set(-.1+Math.sin(p*8.4)*.09,n.facingSign*-.06,Math.sin(p*4.2)*.09);else if(m==="lookInMirror"){let H=Math.sin(a*Math.PI*1.4);n.headPivot.rotation.set(.06,-n.facingSign*(.68+H*.28),H*.08)}else if(m==="eating")n.headPivot.rotation.set(.14+Math.sin(p*5.4)*.12,0,Math.sin(p*2.7)*.08);else if(m==="slapForehead")n.headPivot.rotation.set(.18,n.facingSign*-.1,-.22+Math.sin(p*6.5)*.06);else if(m==="lapSubdue"||m==="pillarBurst"){let H=Math.sin(p*10.5)*.05;n.headPivot.rotation.set(m==="lapSubdue"?.24+H:-.1+H,0,Math.sin(p*7.2)*.04)}else if(m==="lapSubdued"){let H=Math.sin(p*13)*.14;n.headPivot.rotation.set(-.22+H,-.35+H*.5,.12)}else if(m==="hitReact"){let{recoil:H}=li(e,"punching");n.headPivot.rotation.set(-.3*H,n.facingSign*.35*H,n.facingSign*.18*H)}else if(m==="punching"||m==="kicking")n.headPivot.rotation.set(.1,n.facingSign*-.12,0);else if(s==="laughing")n.headPivot.rotation.set(-.18+Math.abs(Math.sin(p*13.5))*.16,n.facingSign*-.06,Math.sin(p*6.8)*.11);else if(s==="angry")n.headPivot.rotation.set(.14+(t?Math.sin(p*3.2)*.05:0),n.facingSign*-.14,Math.sin(p*1.3)*.02);else if(s==="scared")n.headPivot.rotation.set(-.08,n.facingSign*-.18+Math.sin(p*1.9)*.16,Math.sin(p*1.1)*.03);else if(s==="smug")n.headPivot.rotation.set(-.08+(t?Math.sin(p*4.5)*.04:0),n.facingSign*-.08,n.facingSign*.13);else if(s==="proud")n.headPivot.rotation.set(-.07+(t?Math.sin(p*5)*.06:0),n.facingSign*(t?-.1:.06),0);else{let H=t?Math.sin(p*3.4)*.055:Math.sin(p*.9)*.012,ae=s==="confused"?.16:t?Math.sin(p*1.7)*.045:0;n.headPivot.rotation.x=H,n.headPivot.rotation.z=ae,n.headPivot.rotation.y=m==="walking"||m==="running"?Math.sin(p*3)*.08:n.facingSign*(t?-.14:.1)}let Ae=p*.28%1>.955,ye=-Math.PI*.48;m==="sleeping"||m==="praying"||m==="deskSleep"?ye=.26:m==="lyingShroud"?ye=s==="angry"?-.18:.28:m==="corpseSnapUp"?ye=-Math.PI*.66:m==="wakingUp"&&a<.2?ye=.24:m==="lapSubdue"||m==="pillarBurst"?ye=-Math.PI*.64:Ae?ye=.15:s==="laughing"?ye=.12:s==="sad"?ye=-Math.PI*.28:s==="smug"?ye=-.1:s==="scared"||m==="brakeStop"?ye=-Math.PI*.68:(be||s==="angry")&&(ye=-Math.PI*.64),n.leftEyelid.rotation.x=s==="smug"?-.06:ye,n.rightEyelid.rotation.x=s==="smug"?-.16:ye;let J=.085,ge=t?.014:0,j=ge,te=0,_e=0;s==="angry"||m==="corpseSnapUp"?(ge=j=-.032,te=_e=.62):s==="scared"||m==="brakeStop"?(ge=j=.062,te=_e=-.34):be?(ge=j=.054,te=_e=-.1):s==="smug"?(ge=.052,j=-.012,te=-.2,_e=.26):s==="sad"||m==="slapForehead"?(ge=j=.012,te=_e=-.34):(s==="laughing"||s==="happy"||s==="proud")&&(ge=j=.042,te=_e=-.08),n.leftBrow.position.y=J+ge,n.rightBrow.position.y=J+j,n.leftBrow.rotation.z=Math.PI/2-te,n.rightBrow.rotation.z=Math.PI/2+_e;let he=t&&i>.028,B=he?Math.min(1,i*1.5):0,xe=.5+.5*Math.sin(e*24+n.seedOffset),N=he?.16+B*(.7+.3*xe):.02;m==="sleeping"&&!he?N=.04+.14*Math.max(0,Math.sin(p*2.1)):m==="eating"&&!he?N=.08+.32*Math.max(0,Math.sin(p*5.2)):m==="corpseSnapUp"||s==="angry"&&t?N=Math.max(N,m==="corpseSnapUp"?.88:.52):be&&!t&&a<.16||m==="brakeStop"?N=Math.max(N,.72):s==="laughing"||m==="celebrate"?N=Math.max(N,.44+.18*Math.abs(Math.sin(p*11))):s==="proud"&&!t?N=Math.max(N,.22):s==="smug"&&!t?N=.08:s==="sad"&&t&&(N=Math.max(N,.12));let Ue=he?.9+.36*(1-xe):s==="happy"||s==="laughing"||s==="proud"||m==="celebrate"?1.44:s==="smug"?1.24:s==="scared"||m==="brakeStop"?.74:s==="angry"||m==="corpseSnapUp"?1.22:.96;if(n.mouthCavity.scale.set(1.16*Ue,N*1.22,.58),n.mouthCavity.rotation.z=s==="smug"?n.facingSign*.1:0,n.upperLip.position.y=n.mouthBaseY+N*.028,n.lowerLip.position.y=n.mouthBaseY-N*.056,m==="deskSleep")n.leftShoulder.rotation.set(-1.25,0,.18),n.leftElbow.rotation.set(-1.1,0,-.5),n.rightShoulder.rotation.set(-1.25,0,-.18),n.rightElbow.rotation.set(-1.1,0,.5);else if(m==="sleeping")n.leftShoulder.rotation.set(-.2,0,.25),n.leftElbow.rotation.set(-.6,0,-.35),n.rightShoulder.rotation.set(-.2,0,-.25),n.rightElbow.rotation.set(-.6,0,.35);else if(m==="lyingShroud")n.leftShoulder.rotation.set(-.52,.24,.34),n.leftElbow.rotation.set(-.88,0,-.26),n.rightShoulder.rotation.set(-.52,-.24,-.34),n.rightElbow.rotation.set(-.88,0,.26);else if(m==="corpseSnapUp"){let H=Math.sin(p*16)*.26;n.leftShoulder.rotation.set(-1.45+H,.22,.55),n.leftElbow.rotation.set(-.62,0,-.12),n.rightShoulder.rotation.set(-1.45-H,-.22,-.55),n.rightElbow.rotation.set(-.62,0,.12)}else if(m==="wakingUp"||m==="shockedFall"){let H=Math.sin(p*14)*.22;n.leftShoulder.rotation.set(-1.38+H,.25,.62),n.leftElbow.rotation.set(-.55,0,0),n.rightShoulder.rotation.set(-1.38-H,-.25,-.62),n.rightElbow.rotation.set(-.55,0,0)}else if(m==="praying"||r&&!n.standing)n.leftShoulder.rotation.set(-.95,.25,-.42),n.leftElbow.rotation.set(-1.35,0,-.5),n.rightShoulder.rotation.set(-.95,-.25,.42),n.rightElbow.rotation.set(-1.35,0,.5);else if(m==="slapForehead")n.rightShoulder.rotation.set(-1.85,-.35,.32),n.rightElbow.rotation.set(-1.45,0,.45),n.leftShoulder.rotation.set(-.25,.2,.42),n.leftElbow.rotation.set(-.9,0,-.55);else if(m==="eating"){let H=.5+.5*Math.sin(p*5.2);n.rightShoulder.rotation.set(-.55-H*.78,-.22,.22),n.rightElbow.rotation.set(-.85-H*.72,0,.24),n.leftShoulder.rotation.set(-.32,.15,.22),n.leftElbow.rotation.set(-.85,0,-.2)}else if(m==="walking"||m==="running"){let ae=Math.sin(e*(m==="running"?14:7.5))*(m==="running"?.95:.55);n.leftShoulder.rotation.set(-ae,.1,.16),n.leftElbow.rotation.set(m==="running"?-1.45:-.45,0,0),n.rightShoulder.rotation.set(ae,-.1,-.16),n.rightElbow.rotation.set(m==="running"?-1.45:-.45,0,0)}else if(m==="pointing"){let H=Math.sin(p*8.5)*.14;n.rightShoulder.rotation.set(-1.42+H,-.15*n.facingSign,-.22),n.rightElbow.rotation.set(-.22,0,0),n.leftShoulder.rotation.set(-.25,.18,.42),n.leftElbow.rotation.set(-.95,0,-.48)}else if(m==="punching"){let H=Math.floor(e*mc.punching.rate),{extend:ae}=li(e,"punching"),He=H%2===0,L=He?n.rightShoulder:n.leftShoulder,S=He?n.rightElbow:n.leftElbow,z=He?n.leftShoulder:n.rightShoulder,oe=He?n.leftElbow:n.rightElbow,me=He?-1:1;L.rotation.set(-.9-ae*.68,me*.18*(1-ae),me*-.12),S.rotation.set(-1.55*(1-ae)-.08,0,0),z.rotation.set(-1.05,-me*.3,-me*.3),oe.rotation.set(-1.75,0,-me*.25)}else if(m==="kicking")n.leftShoulder.rotation.set(-1,.3,.38),n.leftElbow.rotation.set(-1.7,0,.25),n.rightShoulder.rotation.set(-.95,-.3,-.38),n.rightElbow.rotation.set(-1.7,0,-.25);else if(m==="hitReact"){let{recoil:H}=li(e,"punching"),ae=Math.sin(p*15)*.18*H;n.leftShoulder.rotation.set(-.55-H*.75+ae,.25,.55+H*.35),n.leftElbow.rotation.set(-.5,0,0),n.rightShoulder.rotation.set(-.55-H*.75-ae,-.25,-.55-H*.35),n.rightElbow.rotation.set(-.5,0,0)}else if(m==="cutting"||l==="scissors"){let H=Math.sin(p*8)*.11;n.rightShoulder.rotation.set(-2.06+H,.1,.14),n.rightElbow.rotation.set(-.24+Math.cos(p*16)*.08,0,-.06),n.leftShoulder.rotation.set(-1.76,.18,.18),n.leftElbow.rotation.set(-.42+Math.sin(p*4.8)*.1,0,-.1)}else if(m==="combing"||l==="comb"){let H=Math.sin(p*6.5)*.24;n.rightShoulder.rotation.set(-1.82+H,.12,.18),n.rightElbow.rotation.set(-.48-H*.35,0,-.08),n.leftShoulder.rotation.set(-.4,.12,.2),n.leftElbow.rotation.set(-.85,0,-.2)}else if(m==="removingTowel"){let H=Math.sin(Math.min(1,a*1.35)*Math.PI*.82);n.leftShoulder.rotation.set(-.62-H*.22,.25,.55),n.leftElbow.rotation.set(-.72,0,-.22),n.rightShoulder.rotation.set(-.92-H*.26,-.36,-.68-H*.34),n.rightElbow.rotation.set(-.56,0,.24)}else if(m==="adjustingGlasses"){let H=Math.sin(a*Math.PI);n.rightShoulder.rotation.set(-1.72-H*.25,.18,.38),n.rightElbow.rotation.set(-1.42,0,.28),n.leftShoulder.rotation.set(-.42,.14,.22),n.leftElbow.rotation.set(-.9,0,-.22)}else if(m==="spraying"||l==="sprayBottle"){let H=Math.sin(p*14)*.12;n.rightShoulder.rotation.set(-1.58+H,.14,.18),n.rightElbow.rotation.set(-.46,0,-.1),n.leftShoulder.rotation.set(-.85,.18,.25),n.leftElbow.rotation.set(-.85,0,-.15)}else if(m==="lookInMirror"){let H=Math.sin(p*6)*.12;n.leftShoulder.rotation.set(-1.78+H,.25,.28),n.leftElbow.rotation.set(-1.55,0,-.2),n.rightShoulder.rotation.set(-1.78-H,-.25,-.28),n.rightElbow.rotation.set(-1.55,0,.2)}else if(m==="callingPhone"||l==="phone")n.rightShoulder.rotation.set(-1.08,-.22,.25),n.rightElbow.rotation.set(-1.95,0,.25),n.leftShoulder.rotation.set(-.38,.14,.2),n.leftElbow.rotation.set(-.88,0,-.22);else if(m==="showingKey"||l==="key"){let H=Math.sin(p*6.5)*.18;n.rightShoulder.rotation.set(-1.28,-.15,-.18+H),n.rightElbow.rotation.set(-.42,0,0),n.leftShoulder.rotation.set(-.32,.12,.2),n.leftElbow.rotation.set(-.85,0,-.22)}else if(m==="bangingGavel"||l==="gavel"){let H=Math.pow(Math.max(0,Math.sin(p*7.2)),3);n.rightShoulder.rotation.set(-.65-H*.85,-.15,-.18),n.rightElbow.rotation.set(-.85+H*.45,0,0),n.leftShoulder.rotation.set(-.35,.14,.22),n.leftElbow.rotation.set(-.85,0,-.22)}else if(m==="holdingMic"||l==="mic"){let H=t?Math.sin(p*5.2)*.08:0;n.rightShoulder.rotation.set(-.92+H,-.25,.28),n.rightElbow.rotation.set(-1.62,0,.22),n.leftShoulder.rotation.set(-.42,.18,.22),n.leftElbow.rotation.set(-.9,0,-.22)}else if(m==="examining"||l==="stethoscope"||l==="syringe"){let H=Math.sin(p*4.5)*.16;n.rightShoulder.rotation.set(-1.18+H,-.16,-.22),n.rightElbow.rotation.set(-.55-H*.4,0,0),n.leftShoulder.rotation.set(-.38,.15,.2),n.leftElbow.rotation.set(-.88,0,-.2)}else if(m==="stirring"||l==="ladle"){let H=Math.sin(p*7)*.26,ae=Math.cos(p*7)*.18;n.rightShoulder.rotation.set(-.95+ae,-.18+H,-.24),n.rightElbow.rotation.set(-.78-ae*.5,0,H*.5),n.leftShoulder.rotation.set(-.35,.15,.24),n.leftElbow.rotation.set(-.88,0,-.2)}else if(m==="sipping"||l==="teacup"){let H=.5+.5*Math.sin(p*3.8);n.rightShoulder.rotation.set(-.68-H*.52,-.18,.22),n.rightElbow.rotation.set(-1.05-H*.65,0,.18),n.leftShoulder.rotation.set(-.34,.12,.2),n.leftElbow.rotation.set(-.85,0,-.22)}else if(m==="aarti"||l==="diya"){let H=Math.cos(p*3.6)*.26,ae=Math.sin(p*3.6)*.28;n.rightShoulder.rotation.set(-1.15+ae,-.15,-.18+H),n.rightElbow.rotation.set(-.65,0,0),n.leftShoulder.rotation.set(-.52,.2,.3),n.leftElbow.rotation.set(-1.1,0,-.35)}else if(m==="playingFlute"||l==="flute")n.rightShoulder.rotation.set(-1.15,-.28,.35),n.rightElbow.rotation.set(-1.75,0,.28),n.leftShoulder.rotation.set(-1.08,.28,-.15),n.leftElbow.rotation.set(-1.65,0,.22);else if(m==="sweeping"||l==="broom"){let H=Math.sin(p*6)*.38;n.rightShoulder.rotation.set(-.65,-.15,-.22+H),n.rightElbow.rotation.set(-.8,0,H*.4),n.leftShoulder.rotation.set(-.55,.15,.22+H*.5),n.leftElbow.rotation.set(-.85,0,0)}else if(m==="lapSubdue"){let H=Math.sin(p*7.5)*.08;n.leftShoulder.rotation.set(-1.12+H,.12,.1),n.leftElbow.rotation.set(-.75,0,-.14),n.rightShoulder.rotation.set(-1.12-H,-.12,-.1),n.rightElbow.rotation.set(-.75,0,.14)}else if(m==="lapSubdued"){let H=Math.sin(p*14.5)*.28;n.leftShoulder.rotation.set(-1.45+H,.25,.65),n.leftElbow.rotation.set(-.65,0,0),n.rightShoulder.rotation.set(-1.45-H,-.25,-.65),n.rightElbow.rotation.set(-.65,0,0)}else if(m==="pillarBurst"){let H=Math.sin(p*5.5)*.1;n.leftShoulder.rotation.set(-.85,.22,.92+H),n.leftElbow.rotation.set(-.55,0,-.18),n.rightShoulder.rotation.set(-.85,-.22,-.92-H),n.rightElbow.rotation.set(-.55,0,.18)}else if(m==="clubStrike"){let H=Math.sin(Math.min(1,a*1.45)*Math.PI);n.rightShoulder.rotation.set(-2.15+H*1.55,-.14,-.22),n.rightElbow.rotation.set(-.35,0,0),n.leftShoulder.rotation.set(-.65,.2,.35),n.leftElbow.rotation.set(-.85,0,-.22)}else if(m==="fireTrial"||m==="serpentAttack"||m==="elephantCharge"||m==="cliffRescue")if(n.isHolika&&s!=="proud"){let H=Math.sin(p*15)*.26;n.leftShoulder.rotation.set(-1.55+H,.22,.52),n.leftElbow.rotation.set(-.65,0,0),n.rightShoulder.rotation.set(-1.55-H,-.22,-.52),n.rightElbow.rotation.set(-.65,0,0)}else if(n.role==="ChildDevotee")n.leftShoulder.rotation.set(-.95,.25,-.42),n.leftElbow.rotation.set(-1.35,0,-.5),n.rightShoulder.rotation.set(-.95,-.25,.42),n.rightElbow.rotation.set(-1.35,0,.5);else{let H=Math.sin(p*7.5)*.14;n.rightShoulder.rotation.set(-1.38+H,-.15*n.facingSign,-.22),n.rightElbow.rotation.set(-.22,0,0),n.leftShoulder.rotation.set(-.28,.18,.38),n.leftElbow.rotation.set(-.9,0,-.45)}else if(m==="blessing")n.rightShoulder.rotation.set(-1.35,-.14,-.16),n.rightElbow.rotation.set(-1.05,0,.14),n.leftShoulder.rotation.set(-.32,.12,.18),n.leftElbow.rotation.set(-.85,0,-.2);else if(m==="dancing"||m==="adaab"||m==="sufiSpin"){let ae=Rd(p,M?"viralBounce":"sufiKathak",m,n.facingSign<0,0);n.leftShoulder.rotation.set(ae.leftShoulder[0],ae.leftShoulder[1],ae.leftShoulder[2]),n.leftElbow.rotation.set(ae.leftElbow[0],ae.leftElbow[1],ae.leftElbow[2]),n.rightShoulder.rotation.set(ae.rightShoulder[0],ae.rightShoulder[1],ae.rightShoulder[2]),n.rightElbow.rotation.set(ae.rightElbow[0],ae.rightElbow[1],ae.rightElbow[2]),n.torsoGroup.rotation.y+=(ae.torsoRotY-n.torsoGroup.rotation.y)*.35,n.headPivot.rotation.z+=(ae.headRotZ-n.headPivot.rotation.z)*.35}else if(m==="celebrate"){let H=Math.sin(p*9)*.3;n.leftShoulder.rotation.set(-2.42+H,.18,.3),n.leftElbow.rotation.set(-.38,0,-.1),n.rightShoulder.rotation.set(-2.42-H,-.18,-.3),n.rightElbow.rotation.set(-.38,0,.1)}else if(m==="brakeStop"){let H=Math.sin(p*22)*.07;n.leftShoulder.rotation.set(-1.32+H,.18,.26),n.leftElbow.rotation.set(-.26,0,-.12),n.rightShoulder.rotation.set(-1.32-H,-.18,-.26),n.rightElbow.rotation.set(-.26,0,.12)}else if(m==="jumping"){let H=Math.sin(p*8.5)*.48;n.leftShoulder.rotation.set(-1.4+H,.2,.48),n.leftElbow.rotation.set(-.6,0,.2),n.rightShoulder.rotation.set(-1.4-H,-.2,-.48),n.rightElbow.rotation.set(-.6,0,-.2)}else if(t)if(s==="surprised"||s==="scared"){let H=s==="scared"?Math.sin(p*19)*.12:0;n.leftShoulder.rotation.set(-1.3+H,.2,.55),n.leftElbow.rotation.set(-.65,0,0),n.rightShoulder.rotation.set(-1.35-H,-.2,-.55),n.rightElbow.rotation.set(-.65,0,0)}else if(s==="angry"){let H=Math.sin(p*16)*.26;n.leftShoulder.rotation.set(-1.25+H,.25,.38),n.leftElbow.rotation.set(-1.28,0,-.24),n.rightShoulder.rotation.set(-1.25-H,-.25,-.38),n.rightElbow.rotation.set(-1.28,0,.24)}else if(s==="laughing"){let H=Math.sin(p*14)*.24;n.leftShoulder.rotation.set(-1.05+H*.5,.22,.32),n.leftElbow.rotation.set(-.52,0,-.12),n.rightShoulder.rotation.set(-.58+H,-.22,-.28),n.rightElbow.rotation.set(-1.25-H*.4,0,-.32)}else if(s==="smug")n.leftShoulder.rotation.set(-.48,.22,-.25),n.leftElbow.rotation.set(-1.28,0,-.45),n.rightShoulder.rotation.set(-.92+Math.sin(p*4.2)*.16,-.18,-.28),n.rightElbow.rotation.set(-.85,0,.12);else if(s==="proud")n.leftShoulder.rotation.set(-.42,.22,.36),n.leftElbow.rotation.set(-1.05,0,-.45),n.rightShoulder.rotation.set(-1.22+Math.sin(p*5)*.15,-.18,-.3),n.rightElbow.rotation.set(-.62,0,.18);else{let H=Math.sin(p*4.8)*.32,ae=Math.cos(p*3.9)*.24;n.rightShoulder.rotation.set(-.85+H,-.2,-.26),n.rightElbow.rotation.set(-.95+ae,0,0),n.leftShoulder.rotation.set(-.42+ae*.4,.15,.18),n.leftElbow.rotation.set(-.85,0,-.15)}else if(s==="scared"||s==="surprised"){let H=Math.sin(p*18)*.08;n.leftShoulder.rotation.set(-.95+H,.2,.38),n.leftElbow.rotation.set(-1.12,0,-.18),n.rightShoulder.rotation.set(-.95-H,-.2,-.38),n.rightElbow.rotation.set(-1.12,0,.18)}else s==="angry"?(n.leftShoulder.rotation.set(-.42,.2,.42),n.leftElbow.rotation.set(-1.08,0,-.46),n.rightShoulder.rotation.set(-.42,-.2,-.42),n.rightElbow.rotation.set(-1.08,0,.46)):s==="smug"?(n.leftShoulder.rotation.set(-.48,.24,-.32),n.leftElbow.rotation.set(-1.35,0,-.52),n.rightShoulder.rotation.set(-.48,-.24,.32),n.rightElbow.rotation.set(-1.35,0,.52)):s==="sad"?(n.leftShoulder.rotation.set(-.18,.06,.14),n.leftElbow.rotation.set(-.55,0,-.15),n.rightShoulder.rotation.set(-.18,-.06,-.14),n.rightElbow.rotation.set(-.55,0,.15)):(n.leftShoulder.rotation.set(-.32,.12,.18),n.leftElbow.rotation.set(-.85,0,-.25),n.rightShoulder.rotation.set(-.32,-.12,-.18),n.rightElbow.rotation.set(-.85,0,.25));if(W){let H=n.auraRing.material,ae=n.auraDisc.material;H.opacity=t?.55+.15*Math.sin(p*5):.18,ae.opacity=t?.22:.06;let He=t?1.08+.06*Math.sin(p*4.5):.92;n.auraRing.scale.setScalar(He)}if(n.haloGroup&&n.haloMaterial&&(n.haloGroup.visible=n.hasFloorAura!==!1,n.haloGroup.rotation.z=e*.45,n.haloMaterial.opacity=n.role==="Divine"?.72:t?.42:.18),n.pedestalGlow){let H=n.pedestalGlow.material;H.opacity=t?.48:.22}if(n.chakraWheel&&(n.chakraWheel.rotation.z=e*(m==="lapSubdue"||m==="pillarBurst"?6.5:2.8)),n.lowerJawPivot){let H=m==="lapSubdue"||m==="pillarBurst"?Math.max(.26,N*.42):N*.36;n.lowerJawPivot.rotation.x=H}n.pattaEnds&&n.pattaEnds.length>0&&n.pattaEnds.forEach((H,ae)=>{if(m==="lapSubdued"){H.visible=!1;return}H.visible=!0;let He=ae===0?-1:1,L=m==="pillarBurst"||m==="lapSubdue"?.14:.05;H.rotation.z=He*(.14+Math.sin(p*3.4+ae)*L),H.rotation.x=Math.cos(p*2.8+ae)*L*.7})}var vd=(n,e,t)=>n+(e-n)*t,bd=n=>{let e=Math.max(0,Math.min(1,n));return e*e*(3-2*e)};function Rd(n,e,t="dancing",i=!1,s=0){let r=i?-1:1;if(e==="viralBounce"){let p=Math.abs(Math.sin(n*7.2)),m=Math.sin(n*3.6);return{hipOffsetX:m*.14*r,liftY:Math.pow(p,2.4)*.06,bodyRotY:Math.sin(n*1.8)*.24*r,bodyRotZ:m*.08*r,torsoRotX:.06+p*.06,torsoRotY:-m*.14*r,torsoRotZ:-m*.07*r,headRotZ:m*.1*r,leftHipX:-p*.24+m*.16,rightHipX:-p*.24-m*.16,leftKneeX:p*.44,rightKneeX:p*.44,leftShoulder:[-.95+m*.55,.22*r,.52*r],leftElbow:[-.85+p*.35,0,.22*r],rightShoulder:[-.95-m*.55,-.22*r,-.52*r],rightElbow:[-.85+p*.35,0,-.22*r]}}let o=e==="bhangra"?1.32:.92,a=n*o%4,c=t==="adaab"?0:t==="sufiSpin"?3:Math.floor(a),l=t==="dancing"?a-Math.floor(a):n*o%1,h=s>0?Math.pow(1-s,2)*.16:Math.abs(Math.sin(n*Math.PI*o*2))*.14,d=Math.sin(l*Math.PI*2);if(c===0){let p=bd(Math.sin(l*Math.PI));return{hipOffsetX:-.09*r*p,liftY:0,bodyRotY:.16*r*p,bodyRotZ:.04*r*p,torsoRotX:.09*p,torsoRotY:-.12*r*p,torsoRotZ:-.07*r*p,headRotZ:.1*r*p,leftHipX:-.14-h*.25,rightHipX:-.06-h*.15,leftKneeX:.24+h*.55,rightKneeX:.12+h*.35,leftShoulder:[-.78*p-.24,.28*r,(.42+.18*p)*r],leftElbow:[-.48-.28*p,0,-.18*r],rightShoulder:[vd(-.45,-1.42,p),-.32*r,(-.36-.16*p)*r],rightElbow:[vd(-.55,-1.28,p),0,.24*p*r]}}if(c===1){let p=Math.sin(l*Math.PI*2);return{hipOffsetX:p*.15*r,liftY:0,bodyRotY:p*.22*r,bodyRotZ:p*.05*r,torsoRotX:.05,torsoRotY:-p*.22*r,torsoRotZ:-p*.09*r,headRotZ:p*.14*r,leftHipX:-.16+Math.max(0,p)*.18,rightHipX:-.16+Math.max(0,-p)*.18,leftKneeX:.26+Math.abs(p)*.24+h,rightKneeX:.26+Math.abs(p)*.24+h,leftShoulder:[-1.18+p*.52,.32*r,(.58+p*.32)*r],leftElbow:[-.72+Math.cos(l*Math.PI*2)*.35,0,.26*r],rightShoulder:[-1.18-p*.52,-.32*r,(-.58+p*.32)*r],rightElbow:[-.72-Math.cos(l*Math.PI*2)*.35,0,-.26*r]}}if(c===2){let p=d,m=e==="bhangra"?.35:0;return{hipOffsetX:p*.16*r,liftY:e==="bhangra"?Math.max(0,Math.abs(p)-.6)*.12:0,bodyRotY:p*.2*r,bodyRotZ:p*.06*r,torsoRotX:.08+h*.25,torsoRotY:-p*.18*r,torsoRotZ:-p*.07*r,headRotZ:p*.11*r,leftHipX:-.12+p*.28,rightHipX:-.12-p*.28,leftKneeX:.2+Math.max(0,-p)*.48+h,rightKneeX:.2+Math.max(0,p)*.48+h,leftShoulder:[-1.45-m+p*.38,.24*r,(.64+p*.24)*r],leftElbow:[-.88+p*.24,0,.18*r],rightShoulder:[-1.05-m-p*.42,-.24*r,(-.52+p*.24)*r],rightElbow:[-.88-p*.24,0,-.18*r]}}let f=bd(l),E=Math.sin(f*Math.PI);return{hipOffsetX:Math.sin(f*Math.PI)*.08*r,liftY:e==="bhangra"?E*.08:0,bodyRotY:f*Math.PI*2*r,bodyRotZ:.04*r*E,torsoRotX:-.05*E,torsoRotY:0,torsoRotZ:0,headRotZ:-.08*r*E,leftHipX:-.12,rightHipX:-.12,leftKneeX:.22+h*.4,rightKneeX:.22+h*.4,leftShoulder:[-1.55-.35*E,.28*r,(.68+.32*E)*r],leftElbow:[-.42-.22*E,0,.24*r],rightShoulder:[-1.55-.35*E,-.28*r,(-.68-.32*E)*r],rightElbow:[-.42-.22*E,0,-.24*r]}}function DE(n,e=0){let t=BE(n);n.bodyPivot.position.y=0,n.bodyPivot.updateMatrixWorld(!0);let i=1/0;for(let r of[t.left,t.right])r&&(r.getWorldPosition(Mc),n.root.worldToLocal(Mc),i=Math.min(i,Mc.y));let s=Number.isFinite(i)?Math.max(-.55,Math.min(.45,-i)):0;n.bodyPivot.position.y=s+Math.max(0,Math.min(.6,e))}var Hx=new D(0,-1,0),Px=new D(0,1,0),LE=new D(1,0,0),Ix=new Nt,Dx=new Nt().setFromAxisAngle(LE,-.3),Lx=new Nt().setFromEuler(new hn(-.1,0,-.18)),Bx=new Nt().setFromEuler(new hn(-.1,0,.18)),Gx=new Nt().setFromEuler(new hn(-.25,0,0)),Ux=new Nt,Fx=new Nt,Nx=new Nt,kx=new Nt,Ox=new Nt,zx=new Nt,Vx=new D,Wx=new D,Xx=new D,Yx=new D,qx=new D,Mc=new D,Zx=new yt,Cd=new WeakMap;function BE(n){let e=Cd.get(n);if(!e){let t=(i,s)=>{let r=s??i;if(!r)return null;let o=new Gt;return o.position.set(0,s?-.323:-.39,.04),r.add(o),o};e={left:t(n.leftHip,n.leftKnee),right:t(n.rightHip,n.rightKnee)},Cd.set(n,e)}return e}function Pd(n){let e=n.width/n.height,t=n.height>n.width,i=t?37:36,s=new Bt(i,e,.1,100),r=t?4.65:4.8,o=t?1.24:1.05,a=t?1.04:.92;return s.position.set(0,o,r),s.lookAt(0,a,0),{camera:s,currentPos:new D(0,o,r),currentLook:new D(0,a,0),baseFov:i}}function Id(n,e,t,i,s,r,o,a,c,l="auto",h="none",d=!1,f=.5,E=1.38,p="Auto",m,M){let u=e.height>e.width,T=p==="PalaceCourt",w=T?u?5.95:5.45:u?4.65:4.8,y=T?u?1.32:1.18:u?1.24:1.05,b=T?u?1.04:.96:u?1.04:.92;if(e.stageLayout?.templateBackdrop&&!e.sceneBlueprint&&p!=="Classroom"){n.camera.position.set(0,y,w),n.camera.lookAt(0,b,0);return}let v=(r+o)*.45,R=y,C=w,_=(r+o)*.48,x=b,I=0,G=(r+o)*.5;if(!e.enableDynamicCamera||c){let ce=c?Math.min(1,t/2.6)*.45:0;C=w-ce,R=y+(c?(1-Math.min(1,t/2.6))*.25:0)}else i>.88?(C=w+.35,R=y+.12):s==="Left"?(v=G*.72+r*.28,C=w*.92,R=y+.03,_=G*.65+r*.35,x=b+.05):s==="Right"&&(v=G*.72+o*.28,C=w*.92,R=y+.03,_=G*.65+o*.35,x=b+.05);let F=!!e.isComedyMode,k=Math.sin(t*.35)*.006,q=Math.cos(t*.28)*.004,W=0;if(a==="surprised"||a==="angry"){let ce=F&&l==="auto"&&!c&&s!=="Narrator"&&h!=="cutting"&&h!=="lookInMirror";if(C*=F?a==="angry"&&ce?.66:.72:.93,F){let fe=s==="Left"?r:s==="Right"?o:G;ce&&a==="angry"?(v=G*.4+fe*.6,_=G*.25+fe*.75,x=Math.max(u?1.08:1.18,E*.94)):(v=G*.65+fe*.35,_=G*.55+fe*.45,x=u?1.08:1.18),R=u?1.24:1.25}}else F&&a==="laughing"&&(C*=.82);let se=h==="lapSubdue"||h==="lapSubdued"||h==="pillarBurst",O=h==="serpentAttack"||h==="elephantCharge"||h==="fireTrial"||h==="cliffRescue";(T||O)&&!se&&(C=Math.max(C,u?5.65:5.05),R=Math.max(R,y),x=Math.min(x,1.04),O&&(v=0,_=0));let re=!!e.stageLayout?.templateBackdrop;if(!re&&!c&&(!T&&!O||se)){let ce=s==="Left"?r:s==="Right"?o:(r+o)*.5;if(h==="corpseSnapUp"){let fe=Math.max(0,1-Math.min(1,f/.28));v=0,R=Math.max(u?1.18:1.06,E*.96),C=(u?2.48:2.32)-fe*.24,_=0,x=Math.max(.88,E*.88),W+=Math.sin(t*28)*.024*fe,k+=Math.cos(t*42)*.026*fe,q+=Math.sin(t*36)*.02*fe}else if(F&&p==="LivingRoom"&&h.startsWith("hazard"))v=G*.12,R=u?1.8:1.62,C=u?5.35:4.25,_=G*.12,x=u?1.18:1.04;else if(F&&p==="LivingRoom"&&u&&(l==="twoShot"||l==="wideEstablishing"))v=G*.12,R=1.66,C=5.1,_=G*.12,x=1.06;else if(se)v=0,R=u?1.16:1.04,C=u?5.2:4.45,_=0,x=1.06;else if(l==="closeUpSpeaker"&&s!=="Narrator"){let fe=p==="Temple"||p==="RiverGhat"||p==="PalaceCourt";v=fe?ce*.65:ce,R=fe?1.16:Math.max(u?1.08:.92,E*.98),C=fe?u?3.25:3.15:u?2.68:2.55,_=fe?ce*.55:ce,x=fe?.92:Math.max(.76,E*.88)}else if(l==="crashPunch"&&s!=="Narrator"){let fe=Math.max(0,1-Math.min(1,f/.28));v=ce,R=Math.max(u?1.08:.92,E*.98),C=(u?2.48:2.35)-fe*.28,_=ce,x=Math.max(.78,E*.88),W+=Math.sin(t*28)*.025*fe,k+=Math.cos(t*42)*.028*fe,q+=Math.sin(t*36)*.022*fe}else if(l==="twoShot")v=G,R=u?1.2:1.18,C=u?3.35:3.05,_=G,x=u?1.05:1;else if(l==="reactionZoom"){let fe=ce*.65+G*.35;v=fe*.9,R=u?1.22:1.26,C=u?2.85:2.45,_=fe,x=Math.max(u?1.06:1.14,E*.94)}else if(l==="wideEstablishing")v=(r+o)*.25,R=u?1.32:1.44,C=u?4.85:4.45,_=(r+o)*.35,x=u?1.02:.92;else if(l==="lowDramatic")v=ce*.45,R=u?.92:.68,C=u?2.85:2.95,_=ce*.8,x=Math.max(1.12,E*.9);else if(l==="overShoulder"&&s!=="Narrator"){let fe=s==="Left"?o:r;v=u?(r+o)*.45:fe*.9,R=u?1.24:1.38,C=u?3.25:2.75,_=u?ce*.68+fe*.32:ce,x=Math.max(u?1.04:.9,E*.92)}(h==="walking"||h==="running")&&(v=ce*.65,_=ce*.85)}if(c&&F&&p==="LivingRoom"&&u&&(v=0,R=1.62,C=5.15,_=0,x=1.04),m){let ce=m,fe=M??{x:ce.x,y:ce.y,z:ce.z+2.2,rotY:ce.rotY+Math.PI},$=Math.sin(ce.rotY),Ee=Math.cos(ce.rotY),Ae=Math.max(.85,ce.y+E-.08);if(l==="closeUpSpeaker"||l==="crashPunch"||l==="reactionZoom"){let ye=l==="crashPunch"?1.35:1.62;v=ce.x+$*ye,R=Ae+.02,C=ce.z+Ee*ye,_=ce.x,x=Ae-.04,I=ce.z}else if(l==="lowDramatic")v=ce.x+$*1.78+.22,R=Math.max(.62,Ae-.62),C=ce.z+Ee*1.78,_=ce.x,x=Ae+.04,I=ce.z;else if(l==="overShoulder"){let ye=Math.sin(fe.rotY),J=Math.cos(fe.rotY),ge=Math.cos(fe.rotY),j=-Math.sin(fe.rotY);v=fe.x-ye*.92+ge*.85,R=Math.max(1.42,fe.y+1.46),C=fe.z-J*.92+j*.85,_=ce.x*.85+fe.x*.15,x=Ae*.88,I=ce.z*.88+fe.z*.12}else if(l==="twoShot"){let ye=(ce.x+fe.x)*.5,J=(ce.z+fe.z)*.5;v=ye+2.25,R=1.48,C=J+2.35,_=ye,x=.98,I=J}else v=.35,R=1.85,C=3.55,_=-.15,x=1.05,I=-1.15}let ee=new D(v+k,R+q,C),be=new D(_,x,I);if(e.isSeamlessLoop){let ce=new D(0,y,w),fe=new D(0,b,0);if(i>.86){let $=Math.min(1,(i-.86)/.14);ee.lerp(ce,$),be.lerp(fe,$),W*=1-$}else if(i<.06){let $=1-i/.06;ee.lerp(ce,$),be.lerp(fe,$),W*=1-$}}if(d&&!re&&(F||l==="crashPunch"||l==="closeUpSpeaker"))n.currentPos.lerp(ee,.94),n.currentLook.lerp(be,.94);else{let fe=1-Math.exp(-(F?13:l==="wideEstablishing"?4.2:6.4)/Math.max(1,e.fps));n.currentPos.lerp(ee,fe),n.currentLook.lerp(be,fe)}n.camera.position.copy(n.currentPos),n.camera.lookAt(n.currentLook),n.camera.rotation.z+=W}function Ld(n){return{plan:null}}var Ua=new yr,Hr=new kn,Fa=new D,Sn=new Bt,xc=new wi,Dd=new yt,ss=new D(0,1,0);function GE(n,e){let t=n;for(;t;){if(t===e)return!0;t=t.parent}return!1}function UE(n){let e=n;for(;e;){if(!e.visible)return!1;e=e.parent}return!0}function Tc(n){if(n.headPivot.updateWorldMatrix(!0,!0),Hr.makeEmpty(),n.headPivot.traverseVisible(i=>{let s=i;if(!s.isMesh||!s.geometry)return;s.geometry.boundingBox||s.geometry.computeBoundingBox();let r=s.geometry.boundingBox.clone().applyMatrix4(s.matrixWorld);[r.min.x,r.min.y,r.min.z,r.max.x,r.max.y,r.max.z].every(Number.isFinite)&&Hr.union(r)}),Hr.isEmpty())return{rig:n,center:n.headPivot.getWorldPosition(new D),radius:.28};let e=Hr.getCenter(new D);Hr.getSize(Fa);let t=Math.max(.12,Math.min(.6,Math.max(Fa.x,Fa.y,Fa.z)*.5));return{rig:n,center:e,radius:t}}function Bd(n){return n.root.rotation.y+n.bodyPivot.rotation.y}function Na(n){let e=Bd(n);return new D(Math.sin(e),0,Math.cos(e))}function FE(n,e){return Math.abs(n.x)<e.halfWidth-.25&&Math.abs(n.z)<e.halfDepth-.25&&n.y>.35&&n.y<e.height-.15}function NE(n,e,t,i,s){let r=t.clone().sub(e),o=r.length();if(o<.001)return!0;r.divideScalar(o),Ua.set(e,r),Ua.near=.05,Ua.far=Math.max(.1,o-i);for(let a of Ua.intersectObjects(n.children,!0)){let c=a.object;if(c.isPoints||c.isSprite||!UE(c))continue;let l=c.material,h=Array.isArray(l)?l[0]:l;if(!(h&&h.transparent&&(h.opacity??1)<.5)&&!s.some(d=>GE(c,d)))return!1}return!0}function kE(n,e,t,i){let s=t.radius;return[t.center,t.center.clone().addScaledVector(ss,s*.55),t.center.clone().addScaledVector(ss,-s*.85)].every(o=>NE(n,e,o,s*.45,i))}function ka(n,e,t,i,s,r,o={}){if(!FE(e,n.room))return null;let a=o.allowNear??[],l=[...i.map(f=>f.rig.root),...a.map(f=>f.root)];Sn.fov=r,Sn.aspect=n.aspect,Sn.near=.05,Sn.far=60,Sn.position.copy(e),Sn.up.copy(ss),Sn.lookAt(t),Sn.updateMatrixWorld(!0),Sn.updateProjectionMatrix(),Dd.multiplyMatrices(Sn.projectionMatrix,Sn.matrixWorldInverse),xc.setFromProjectionMatrix(Dd);let h=0,d=1/0;for(let f of i){if(!xc.containsPoint(f.center))return null;let E=e.clone().sub(f.center),p=E.length();if(o.maxElevation!==void 0){let M=Math.hypot(E.x,E.z);if(Math.atan2(E.y,Math.max(.001,M))>o.maxElevation)return null}d=Math.min(d,p),E.y=0,E.normalize();let m=Na(f.rig).dot(E);if(m<(o.minFacing??.15)||(h+=m,!kE(n.scene,e,f,l)))return null}for(let f of s){if(i.some(p=>p.rig===f.rig)||a.includes(f.rig))continue;let E=e.distanceTo(f.center);if(o.relaxed?.includes(f.rig)){if(E<f.radius*2.8)return null;continue}if(E<f.radius*(o.master?4.5:3.6))return null;if(!o.master&&xc.intersectsSphere(new On(f.center,f.radius))){if(E<d*.8)return null;if(E<d*(o.foreground??.8)){let p=Math.tan(Rr.degToRad(r*.5)),m=f.center.clone().project(Sn),M=f.radius/E/p;if(Math.abs(m.x)+M/n.aspect>.96||Math.abs(m.y)+M>.96)return null;for(let u of i){let T=u.center.clone().project(Sn),w=u.radius/e.distanceTo(u.center)/p,y=(m.x-T.x)*n.aspect,b=m.y-T.y;if(Math.hypot(y,b)<(M+w)*.9)return null}}}}return h/Math.max(1,i.length)}function Pr(n,e,t,i,s,r){let o=e.radius,a=Math.tan(Rr.degToRad(r*.5)),c=i*o/a,l=Bd(e.rig),h=new D(0,-o*.35,0),d=e.center.clone().add(h),f=[.22,-.22,.45,-.45,0,.7,-.7,.95,-.95],E=[1,.86,1.15,.74,.62],p=[0,o*.5,o*1.1,o*1.9,o*3];for(let m of p)for(let M of E)for(let u of f){let T=l+u,w=c*M,y=new D(d.x+Math.sin(T)*w,d.y+o*s+m,d.z+Math.cos(T)*w);if(ka(n,y,d,[e],t,r,{minFacing:.3,foreground:1.08,maxElevation:.42,relaxed:n.listener?[n.listener]:[]})!==null)return{offset:y.sub(e.center),lookOffset:h,pushIn:.05,punch:!1}}return null}function OE(n,e,t,i,s){let r=e.center.clone().add(t.center).multiplyScalar(.5),o=new D(t.center.x-e.center.x,0,t.center.z-e.center.z),a=o.length(),c=a>.001?new D(-o.z,0,o.x).divideScalar(a):Na(e.rig);c.dot(Na(e.rig))+c.dot(Na(t.rig))<0&&c.negate();let l=Math.max(e.radius,t.radius),h=Math.tan(Rr.degToRad(s*.5)),d=h*n.aspect,f=Math.max((a*.5+l*2.4)/d,(Math.abs(e.center.y-t.center.y)*.5+l*2.6)/h),E=r.clone().addScaledVector(ss,-l*.6),p=null;for(let m of[0,.25,-.25,.5,-.5,.75,-.75]){for(let M of[1,1.15,.9])for(let u of[l*.5,l*1.6,l*2.8]){let T=c.clone().applyAxisAngle(ss,m),w=E.clone().addScaledVector(T,f*M);w.y+=u;let y=ka(n,w,E,[e,t],i,s,{minFacing:-.05});if(y===null)continue;let b=y-Math.abs(m)*.2;(!p||b>p.score)&&(p={pos:w,score:b})}if(p&&p.score>.5)break}return p?{offset:p.pos.sub(e.center),lookOffset:E.sub(e.center),pushIn:.03,punch:!1}:null}function zE(n,e,t,i,s){let r=t.center.clone().sub(e.center);if(r.y=0,r.lengthSq()<1e-4)return null;r.normalize();let o=new D(r.z,0,-r.x),a=e.center.clone().addScaledVector(ss,-e.radius*.3);for(let c of[1,-1])for(let l of[2.8,3.4]){let h=t.center.clone().addScaledVector(r,t.radius*l).addScaledVector(o,c*t.radius*1.6);if(h.y+=t.radius*.6,ka(n,h,a,[e],i,s,{allowNear:[t.rig],minFacing:.2})!==null)return{offset:h.sub(e.center),lookOffset:a.sub(e.center),pushIn:.02,punch:!1}}return null}function VE(n,e,t,i){let{room:s}=n,r=s.height-.45,o=s.halfWidth-.5,a=s.halfDepth-.5,c=[new D(o,r,a),new D(-o,r,a),new D(.6,r,a),new D(o,r,-a),new D(-o,r,-a),new D(-.6,r,-a+.2),new D(o,r-.4,0),new D(-o,r-.4,0)],l=t.reduce((d,f)=>d.add(f.center),new D).divideScalar(Math.max(1,t.length)),h=null;for(let d of c){let f=e.center.clone().multiplyScalar(.6).add(l.clone().multiplyScalar(.4));f.y=Math.min(e.center.y,1.05);let E=ka(n,d,f,[e],t,i,{minFacing:.2,master:!0});E!==null&&(!h||E>h.score)&&(h={pos:d,look:f,score:E})}if(!h){let d=c[0],f=e.center.clone();f.y=1,h={pos:d,look:f,score:0}}return{offset:new D,lookOffset:new D,fixedPos:h.pos,fixedLook:h.look,pushIn:.025,punch:!1}}function Gd(n,e,t,i){let s=n.baseFov;i.scene.updateMatrixWorld(!0);let r=Tc(i.speaker),o=i.shot||"auto";if(i.cut||!e.plan){let f=i.everyone.filter(m=>m.root.visible).map(Tc),E=i.listener?Tc(i.listener):void 0,p=null;o==="closeUpSpeaker"?p=Pr(i,r,f,1.6,.1,s):o==="reactionZoom"?p=Pr(i,r,f,1.3,.05,s):o==="crashPunch"?(p=Pr(i,r,f,1.4,.05,s),p&&(p.punch=!0)):o==="lowDramatic"?p=Pr(i,r,f,1.9,-1.2,s):o==="twoShot"&&E?p=OE(i,r,E,f,s):o==="overShoulder"&&E&&(p=zE(i,r,E,f,s)),!p&&o!=="wideEstablishing"&&o!=="auto"&&(p=Pr(i,r,f,2.2,.3,s)),e.plan=p??VE(i,r,f,s)}let a=e.plan,c,l;a.fixedPos&&a.fixedLook?(c=a.fixedPos.clone(),l=a.fixedLook.clone()):(c=r.center.clone().add(a.offset),l=r.center.clone().add(a.lookOffset));let h=f=>f*f*(3-2*f),d=a.pushIn*h(Math.max(0,Math.min(1,i.turnLocal)));if(a.punch){let f=Math.min(1,i.turnLocal/.2);d=-.25+.31*(1-Math.pow(1-f,3))}if(c.lerp(l,d),i.cut)n.currentPos.copy(c),n.currentLook.copy(l);else{let f=1-Math.exp(-2.2/Math.max(1,t.fps));n.currentPos.lerp(c,f),n.currentLook.lerp(l,f)}n.camera.fov=s,n.camera.updateProjectionMatrix(),n.camera.position.copy(n.currentPos),n.camera.up.copy(ss),n.camera.lookAt(n.currentLook)}var Ir=class n extends g{constructor(e,t={}){super(e),this.isReflector=!0,this.type="Reflector",this.forceUpdate=!1,this.camera=new Bt;let i=this,s=t.color!==void 0?new ke(t.color):new ke(8355711),r=t.textureWidth||512,o=t.textureHeight||512,a=t.clipBias||0,c=t.shader||n.ReflectorShader,l=t.multisample!==void 0?t.multisample:4,h=new Rn,d=new D,f=new D,E=new D,p=new yt,m=new D(0,0,-1),M=new bt,u=new D,T=new D,w=new bt,y=new yt,b=this.camera,v=new Cn(r,o,{samples:l,type:Ai}),R=new Qt({name:c.name!==void 0?c.name:"unspecified",uniforms:Ca.clone(c.uniforms),fragmentShader:c.fragmentShader,vertexShader:c.vertexShader});R.uniforms.tDiffuse.value=v.texture,R.uniforms.color.value=s,R.uniforms.textureMatrix.value=y,this.material=R,this.onBeforeRender=function(C,_,x){if(f.setFromMatrixPosition(i.matrixWorld),E.setFromMatrixPosition(x.matrixWorld),p.extractRotation(i.matrixWorld),d.set(0,0,1),d.applyMatrix4(p),u.subVectors(f,E),u.dot(d)>0===!0&&this.forceUpdate===!1)return;u.reflect(d).negate(),u.add(f),p.extractRotation(x.matrixWorld),m.set(0,0,-1),m.applyMatrix4(p),m.add(E),T.subVectors(f,m),T.reflect(d).negate(),T.add(f),b.position.copy(u),b.up.set(0,1,0),b.up.applyMatrix4(p),b.up.reflect(d),b.lookAt(T),b.far=x.far,b.updateMatrixWorld(),b.projectionMatrix.copy(x.projectionMatrix),y.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),y.multiply(b.projectionMatrix),y.multiply(b.matrixWorldInverse),y.multiply(i.matrixWorld),h.setFromNormalAndCoplanarPoint(d,f),h.applyMatrix4(b.matrixWorldInverse),M.set(h.normal.x,h.normal.y,h.normal.z,h.constant);let G=b.projectionMatrix;w.x=(Math.sign(M.x)+G.elements[8])/G.elements[0],w.y=(Math.sign(M.y)+G.elements[9])/G.elements[5],w.z=-1,w.w=(1+G.elements[10])/G.elements[14],M.multiplyScalar(2/M.dot(w)),G.elements[2]=M.x,G.elements[6]=M.y,G.elements[10]=M.z+1-a,G.elements[14]=M.w,i.visible=!1;let F=C.getRenderTarget(),k=C.xr.enabled,q=C.shadowMap.autoUpdate;C.xr.enabled=!1,C.shadowMap.autoUpdate=!1,C.setRenderTarget(v),C.state.buffers.depth.setMask(!0),C.autoClear===!1&&C.clear(),C.render(_,b),C.xr.enabled=k,C.shadowMap.autoUpdate=q,C.setRenderTarget(F);let W=x.viewport;W!==void 0&&C.state.viewport(W),i.visible=!0,this.forceUpdate=!1},this.getRenderTarget=function(){return v},this.dispose=function(){v.dispose(),i.material.dispose()}}};Ir.ReflectorShader={name:"ReflectorShader",uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`
		uniform mat4 textureMatrix;
		varying vec4 vUv;

		#include <common>
		#include <logdepthbuf_pars_vertex>

		void main() {

			vUv = textureMatrix * vec4( position, 1.0 );

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#include <logdepthbuf_vertex>

		}`,fragmentShader:`
		uniform vec3 color;
		uniform sampler2D tDiffuse;
		varying vec4 vUv;

		#include <logdepthbuf_pars_fragment>

		float blendOverlay( float base, float blend ) {

			return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

		}

		vec3 blendOverlay( vec3 base, vec3 blend ) {

			return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

		}

		void main() {

			#include <logdepthbuf_fragment>

			vec4 base = texture2DProj( tDiffuse, vUv );
			gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};function WE(n){let e=document.createElement("canvas");e.width=256,e.height=256;let t=e.getContext("2d");t.fillStyle=n,t.fillRect(0,0,256,256);for(let s=0;s<420;s++)t.fillStyle=s%2===0?"rgba(255,255,255,0.08)":"rgba(0,0,0,0.08)",t.fillRect(s*73%256,s*137%256,3,3);t.strokeStyle="rgba(0,0,0,0.16)",t.lineWidth=3;for(let s=0;s<=256;s+=64)t.beginPath(),t.moveTo(s,0),t.lineTo(s,256),t.stroke(),t.beginPath(),t.moveTo(0,s),t.lineTo(256,s),t.stroke();let i=new jt(e);return i.wrapS=ii,i.wrapT=ii,i.repeat.set(5,5),i.colorSpace=Ct,i}function XE(n="#9a6234"){let e=document.createElement("canvas");e.width=256,e.height=256;let t=e.getContext("2d");t.fillStyle=n,t.fillRect(0,0,256,256);for(let s=0;s<256;s+=4)t.fillStyle=s%8===0?"rgba(60,30,10,0.12)":"rgba(255,220,175,0.06)",t.fillRect(0,s,256,2);let i=new jt(e);return i.wrapS=ii,i.wrapT=ii,i.colorSpace=Ct,i}function YE(){let n=document.createElement("canvas");n.width=256,n.height=256;let e=n.getContext("2d");e.fillStyle="#f8fafc",e.beginPath(),e.arc(128,128,122,0,Math.PI*2),e.fill(),e.strokeStyle="#334155",e.lineWidth=8,e.stroke(),e.fillStyle="#0f172a",e.font="bold 24px sans-serif",e.textAlign="center",e.textBaseline="middle";for(let i=1;i<=12;i++){let s=i/12*Math.PI*2-Math.PI/2;e.fillText(String(i),128+Math.cos(s)*90,128+Math.sin(s)*90)}e.strokeStyle="#0f172a",e.lineWidth=6,e.beginPath(),e.moveTo(128,128),e.lineTo(84,88),e.stroke(),e.lineWidth=4,e.beginPath(),e.moveTo(128,128),e.lineTo(186,98),e.stroke(),e.strokeStyle="#dc2626",e.lineWidth=2,e.beginPath(),e.moveTo(128,128),e.lineTo(175,165),e.stroke();let t=new jt(n);return t.colorSpace=Ct,t}function qE(){let n=document.createElement("canvas");n.width=512,n.height=256;let e=n.getContext("2d");e.fillStyle="#182420",e.fillRect(0,0,512,256);for(let i=0;i<18;i++)e.fillStyle="rgba(255,255,255,0.03)",e.beginPath(),e.arc(i*67%512,i*43%256,34,0,Math.PI*2),e.fill();e.strokeStyle="rgba(241,245,249,0.55)",e.lineWidth=3,e.beginPath(),e.moveTo(60,190),e.lineTo(150,190),e.lineTo(60,95),e.closePath(),e.stroke(),e.beginPath(),e.arc(380,130,48,0,Math.PI*2),e.stroke(),e.fillStyle="rgba(248,250,252,0.75)",e.font="bold 26px sans-serif",e.fillText("EXAM HALL \u2014 NO CHEATING",120,46);let t=new jt(n);return t.colorSpace=Ct,t}function ZE(){let n=document.createElement("canvas");n.width=256,n.height=192;let e=n.getContext("2d");e.fillStyle="#4a321f",e.fillRect(0,0,256,192);let t=[[26,26,42,46,"#fde047"],[92,34,40,44,"#fef08a"],[164,24,44,48,"#bbf7d0"],[40,96,46,48,"#fed7aa"],[118,102,42,46,"#fde047"],[182,92,40,44,"#bfdbfe"]];for(let[s,r,o,a,c]of t)e.fillStyle=c,e.fillRect(s,r,o,a);let i=new jt(n);return i.colorSpace=Ct,i}function JE(n,e){let t=new le;t.position.set(e.x,e.y,e.z),t.rotation.y=e.rotY??0;let i=e.width??1.2,s=e.height??1;if(e.kind==="blackboard"){let r=new g(new X(i+.16,s+.16,.08),new P({color:6044193,roughness:.65}));t.add(r);let o=new g(new rt(i,s),new P({map:qE(),roughness:.92}));o.position.z=.045,t.add(o);let a=new g(new X(i+.16,.06,.14),new P({color:6044193,roughness:.65}));a.position.set(0,-s/2-.05,.05),t.add(a)}else if(e.kind==="clock"){let r=new g(new ve(i*.52,i*.52,.06,28),new P({color:4674921,metalness:.5,roughness:.35}));r.rotation.x=Math.PI/2,t.add(r);let o=new g(new At(i*.48,28),new De({map:YE()}));o.position.z=.035,t.add(o)}else if(e.kind==="portraitFrame"){let r=new g(new X(i+.08,s+.08,.05),new P({color:7028251,roughness:.55}));t.add(r);let o=new g(new rt(i,s),new P({color:e.color??"#cbd5e1",roughness:.8}));o.position.z=.03,t.add(o);let a=new g(new At(Math.min(i,s)*.22,16),new P({color:10105874,roughness:.7}));a.position.set(0,s*.06,.035),t.add(a)}else if(e.kind==="noticeBoard"){let r=new g(new X(i+.08,s+.08,.05),new P({color:3876374,roughness:.65}));t.add(r);let o=new g(new rt(i,s),new P({map:ZE(),roughness:.9}));o.position.z=.03,t.add(o)}else if(e.kind==="window"){let r=new P({color:7877903,roughness:.55}),o=new g(new rt(i,s),new De({color:16710083}));o.position.z=.01,t.add(o);let a=new g(new X(i+.1,.07,.08),r);a.position.y=s/2;let c=a.clone();c.position.y=-s/2;let l=new g(new X(.05,s,.07),r);t.add(a,c,l)}else if(e.kind==="door"){let r=new g(new X(i,s,.08),new P({color:e.color??"#94a3b8",roughness:.5}));t.add(r);let o=new g(new X(i+.12,s+.08,.05),new P({color:4674921,roughness:.6}));o.position.z=-.02,t.add(o)}n.add(t)}function KE(n,e,t){let i=new le;i.position.set(e.x,e.y??0,e.z),i.rotation.y=e.rotY??0;let s=new P({map:t,color:e.color??"#c88a55",roughness:.62}),r=new P({color:3359061,metalness:.55,roughness:.45}),o=e.width??1.1,a=e.height??.72,c=e.depth??.55;if(e.kind==="desk"||e.kind==="table"){let l=new g(new X(o,.05,c),s);l.position.y=a,l.castShadow=!0,l.receiveShadow=!0,i.add(l);let h=new g(new X(o-.08,.22,.04),s);h.position.set(0,a-.14,c/2-.06),i.add(h);let d=new X(.05,a,.05);for(let f of[-o/2+.06,o/2-.06])for(let E of[-c/2+.06,c/2-.06]){let p=new g(d,r);p.position.set(f,a/2,E),p.castShadow=!0,i.add(p)}}else if(e.kind==="bench"||e.kind==="chair"){let l=e.seatHeight??.42,h=new g(new X(o,.045,c),s);h.position.y=l,h.castShadow=!0,h.receiveShadow=!0,i.add(h);let d=new g(new X(o,.36,.04),s);d.position.set(0,l+.22,-c/2+.03),d.castShadow=!0,i.add(d);let f=new X(.045,l,.045);for(let E of[-o/2+.06,o/2-.06])for(let p of[-c/2+.06,c/2-.06]){let m=new g(f,r);m.position.set(E,l/2,p),i.add(m)}}else if(e.kind==="podium"){let l=new g(new X(o,a,c),s);l.position.y=a/2,l.castShadow=!0,l.receiveShadow=!0,i.add(l)}n.add(i)}function $E(n,e){let t=new le;t.position.set(e.x,e.y,e.z),t.rotation.y=e.rotY??0;let i=e.scale??1;if(t.scale.setScalar(i),e.kind==="examPaper"){let s=new g(new X(.24,.006,.3),new P({color:16317180,roughness:.9}));t.add(s)}else if(e.kind==="pen"){let s=new g(new ve(.008,.006,.14,8),new P({color:e.color??"#0284c7",roughness:.4}));s.rotation.z=Math.PI/2,s.position.y=.01,t.add(s)}else if(e.kind==="book"){let s=new g(new X(.22,.04,.28),new P({color:e.color??"#1d4ed8",roughness:.7}));s.position.y=.02,t.add(s)}else if(e.kind==="duster"){let s=new g(new X(.14,.04,.06),new P({color:7877903,roughness:.8}));s.position.y=.02,t.add(s)}n.add(t)}function wc(n,e,t){let i=e.room??{},s=i.width??9.6,r=i.depth??8.4,o=i.height??3.6,a=-r/2,c=r/2,l=WE(i.floorColor??"#d6b4a1"),h=XE("#a86b3a"),d=new g(new rt(s,r),new P({map:l,roughness:.78}));d.rotation.x=-Math.PI/2,d.receiveShadow=!0,n.add(d);let f=new P({color:i.wallColor??"#dcd795",roughness:.88}),E=new P({color:i.wallTrimColor??"#a3a86b",roughness:.85}),p=new g(new rt(s,o),f);p.position.set(0,o/2,a),n.add(p);let m=new g(new rt(s,o),f);m.position.set(0,o/2,c),m.rotation.y=Math.PI,n.add(m);let M=new g(new rt(r,o),f);M.position.set(-s/2,o/2,0),M.rotation.y=Math.PI/2,n.add(M);let u=new g(new rt(r,o),f);u.position.set(s/2,o/2,0),u.rotation.y=-Math.PI/2,n.add(u);let T=new g(new X(s,.25,.04),E);T.position.set(0,.125,a+.02),n.add(T);let w=new g(new rt(s,r),new P({color:i.ceilingColor??"#b4c6b8",roughness:.92}));w.rotation.x=Math.PI/2,w.position.y=o,n.add(w);let y=new Ft(16776171,1.35,14);y.position.set(0,o-.35,0),n.add(y);for(let b of e.wallFixtures??[])JE(n,b);for(let b of e.furniture??[])KE(n,b,h);for(let b of e.props??[])$E(n,b);e.spots&&Object.assign(t,e.spots)}function Ud(){let n=[{id:"teacher_podium",kind:"podium",x:.85,z:-2.05,width:1.05,height:.84,depth:.62,color:"#8b4513"}],e=[{kind:"book",x:.72,y:.85,z:-2.02,rotY:.15,color:"#991b1b"},{kind:"duster",x:1.1,y:.85,z:-2.05,rotY:-.2}],t=[-1.55,1.35],i=[-.45,1.05,2.55],s={teacher_podium:{x:.15,y:0,z:-2.55,rotY:.05,pose:"standing"},teacher_aisle:{x:-.1,y:0,z:-1.35,rotY:0,pose:"standing"},door_exit:{x:4.1,y:1.15,z:-4.05,rotY:Math.PI,pose:"standing"}},r=1;return i.forEach((o,a)=>{t.forEach((c,l)=>{n.push({id:`desk_r${a}_c${l}`,kind:"desk",x:c,z:o,width:1.5,height:.72,depth:.56,color:"#b4743e"}),n.push({id:`bench_r${a}_c${l}`,kind:"bench",x:c,z:o+.52,rotY:Math.PI,width:1.5,depth:.42,seatHeight:.42,color:"#b4743e"});for(let h of[-.38,.38])e.push({kind:"examPaper",x:c+h,y:.73,z:o+.04,rotY:h*.12}),e.push({kind:"pen",x:c+h+.16,y:.73,z:o+.02,rotY:.4}),s[`student_${r}`]={x:c+h,y:0,z:o+.38,rotY:Math.PI,pose:"sitting",seatHeight:.42},r++})}),i.forEach((o,a)=>{s[`aisle_r${a}_faceLeft`]={x:-.32,y:0,z:o+.42,rotY:-Math.PI/2,pose:"standing"},s[`aisle_r${a}_faceRight`]={x:.12,y:0,z:o+.42,rotY:Math.PI/2,pose:"standing"},s[`aisle_r${a}_faceFront`]={x:-.1,y:0,z:o+.42,rotY:Math.PI,pose:"standing"}}),s.door_inside={x:3.55,y:0,z:-3.2,rotY:-.8,pose:"standing"},s.front_center={x:-.1,y:0,z:-1.75,rotY:0,pose:"standing"},s.student_front_left=s.student_1,s.student_front_right=s.student_2,s.student_side_left=s.student_3,s.student_side_right=s.student_4,s.student_back_left=s.student_5,s.student_back_right=s.student_6,{room:{width:9.6,depth:8.4,height:3.6,floorColor:"#caa594",floorPattern:"tiles",wallColor:"#dcd795",wallTrimColor:"#a3a86b",ceilingColor:"#9fb4a6"},wallFixtures:[{kind:"blackboard",x:-.35,y:1.85,z:-4.16,width:4,height:1.55},{kind:"clock",x:-2.05,y:2.95,z:-4.15,width:.62,height:.62},{kind:"portraitFrame",x:-.75,y:2.98,z:-4.15,width:.48,height:.62,color:"#fde68a"},{kind:"portraitFrame",x:.05,y:2.98,z:-4.15,width:.48,height:.62,color:"#e2e8f0"},{kind:"noticeBoard",x:2.45,y:2.05,z:-4.16,width:1.35,height:1.05},{kind:"door",x:4.1,y:1.25,z:-4.15,width:1.15,height:2.45,color:"#cbd5e1"},{kind:"window",x:-4.76,y:1.95,z:-1.4,rotY:Math.PI/2,width:1.5,height:1.3},{kind:"window",x:-4.76,y:1.95,z:1.3,rotY:Math.PI/2,width:1.5,height:1.3}],furniture:n,props:e,spots:s}}function Fd(n){let e=new P({color:16236088,metalness:.85,roughness:.2}),t=new le;t.visible=!1;let i=new P({color:1976635,roughness:.35,metalness:.25}),s=new P({color:14251782,emissive:7877903,emissiveIntensity:.35}),r=new De({color:16707722}),o=new De({color:16777215}),a=new De({color:15680580}),c=[],l=[{side:-1,z:.36,scale:1.05,phase:0},{side:1,z:.28,scale:.96,phase:1.9},{side:-1,z:-.18,scale:1.15,phase:3.4}];for(let J of l){let ge=new le;ge.position.set(J.side*1.15,0,J.z),ge.scale.setScalar(J.scale);let j=new En([new D(-J.side*.26,.05,-.1),new D(0,.07,.16),new D(J.side*.22,.08,-.08),new D(0,.16,-.12),new D(0,.42,.02)]),te=new g(new An(j,22,.052,10,!1),i);te.castShadow=!0,ge.add(te);let _e=new le;_e.position.set(0,.42,.02);let he=new g(new ve(.048,.062,.44,10),i);he.position.y=.2,_e.add(he);let B=new g(new ue(.16,14,10),i);B.scale.set(1.28,1.48,.38),B.position.set(0,.44,.02),B.castShadow=!0,_e.add(B);let xe=new g(new Ve(.08,.015,6,14),s);xe.position.set(0,.44,-.04),_e.add(xe);let N=new g(new ue(.082,12,10),i);N.scale.set(1.05,.72,1.45),N.position.set(0,.56,.11),_e.add(N);for(let H of[-1,1]){let ae=new g(new ue(.022,8,6),r);ae.position.set(H*.048,.58,.19),_e.add(ae);let He=new g(new $e(.01,.045,5),o);He.rotation.x=Math.PI,He.position.set(H*.028,.5,.21),_e.add(He)}let Ue=new g(new X(.016,.008,.12),a);Ue.position.set(0,.52,.27),_e.add(Ue),ge.add(_e),ge.rotation.y=-J.side*.95,t.add(ge),c.push({root:ge,neckPivot:_e,sideSign:J.side,phase:J.phase})}n.add(t);let h=new le;h.visible=!1;let d=new P({color:5396582,roughness:.78}),f=new P({color:3883085,roughness:.84}),E=new P({color:12131356,roughness:.52}),p=new P({color:16776171,roughness:.22}),m=new g(new ue(.56,20,16),d);m.scale.set(1.38,1.05,.96),m.position.set(0,.96,0),m.castShadow=!0,h.add(m);let M=new g(new ve(.58,.62,.65,16,1,!1,-Math.PI*.45,Math.PI*.9),E);M.rotation.z=Math.PI/2,M.position.set(0,1.02,0),h.add(M);let u=new g(new X(.76,.08,1.12),e);u.position.set(0,.74,0),h.add(u);let T=[];for(let[J,ge]of[[-.44,-.28],[-.44,.28],[.42,-.28],[.42,.28]]){let j=new g(new ve(.145,.165,.74,12),f);j.position.set(J,.37,ge),j.castShadow=!0;let te=new g(new Ve(.165,.022,6,14),e);te.rotation.x=Math.PI/2,te.position.y=-.28,j.add(te),h.add(j),T.push(j)}let w=new le;w.position.set(.78,1.18,0),h.add(w);let y=new g(new ue(.38,18,14),d);y.scale.set(1.06,1.15,.96),y.castShadow=!0,w.add(y);let b=new g(new X(.28,.42,.42),e);b.position.set(.24,.06,0),b.rotation.z=-.22,w.add(b);let v=new g(new $e(.12,.28,12),e);v.position.set(.06,.46,0),w.add(v);for(let J of[-1,1]){let ge=new g(new ue(.042,8,6),r);ge.position.set(.28,.08,J*.24),w.add(ge)}let R=[];for(let J of[-1,1]){let ge=new g(new ue(.32,12,10),f);ge.scale.set(.18,1.12,.92),ge.position.set(-.08,.02,J*.42),ge.rotation.y=J*.35,w.add(ge),R.push(ge);let j=new En([new D(.24,-.18,J*.16),new D(.56,-.26,J*.2),new D(.76,-.05,J*.18)]),te=new g(new An(j,14,.036,8,!1),p);te.castShadow=!0,w.add(te)}let C=new le;C.position.set(.34,-.1,0);let _=new En([new D(0,0,0),new D(.24,-.28,0),new D(.36,-.62,0),new D(.52,-.58,0)]),x=new g(new An(_,18,.085,10,!1),d);x.castShadow=!0,C.add(x),w.add(C);let I=new g(new ve(.022,.015,.55,6),f);I.position.set(-.76,.72,0),I.rotation.z=-.35,h.add(I),h.position.set(-1.35,0,.12),n.add(h);let G=new le;G.visible=!1,G.position.set(0,0,.16);let F=new P({color:7893356,roughness:.85}),k=new P({color:16347926,emissive:14427686,emissiveIntensity:1.4,roughness:.4}),q=new g(new Ve(.95,.12,8,28),F);q.rotation.x=Math.PI/2,q.position.y=.08,q.castShadow=!0,G.add(q);let W=new g(new ve(.9,.94,.1,24),k);W.position.y=.05,G.add(W);let se=[];for(let J=0;J<16;J++){let ge=J/16*Math.PI*2,j=Math.sin(ge)>.2,te=j?1.02:J%2===0?.88:1.08,_e=j?.28+J%3*.08:.95+J%4*.25,he=new De({color:J%3===0?16707722:J%2===0?16347926:15680580,transparent:!0,opacity:j?.65:.84,depthWrite:!1}),B=new g(new $e(j?.14:.2+J%3*.05,_e,7),he);B.position.set(Math.cos(ge)*te,_e*.5+.06,Math.sin(ge)*te),G.add(B),se.push({mesh:B,baseH:_e,phase:J*.85,radius:te,angle:ge})}let O=new Ft(16743196,0,8.5,1.5);O.position.set(0,1.45,.45),G.add(O),n.add(G);let re=new le;re.visible=!1;let ee=new P({color:4674921,roughness:.92});for(let[J,ge,j,te]of[[-1.3,.22,-.35,1.1],[1.25,.16,-.25,.95],[0,.1,-.65,1.35]]){let _e=new g(new Si(.45*te,0),ee);_e.position.set(J,ge,j),_e.scale.set(1.4,.75,1.1),re.add(_e)}let be=[],ce=new De({color:14742270,transparent:!0,opacity:.32,depthWrite:!1});for(let J=0;J<6;J++){let ge=new g(new ue(.48,12,10),ce);ge.scale.set(1.9,.42,1.3),ge.position.set((J-2.5)*.85,.14+J%2*.12,.25-J%3*.35),re.add(ge),be.push(ge)}n.add(re);let fe=new le;fe.visible=!1;let $=new De({color:16638023,transparent:!0,opacity:.2,side:Tt,depthWrite:!1}),Ee=new g(new ue(.58,24,18),$);Ee.scale.set(1,1.35,1),Ee.position.y=.78,fe.add(Ee);let Ae=new De({color:16498468,transparent:!0,opacity:.72,side:Tt,depthWrite:!1}),ye=new g(new Ve(.62,.024,8,36),Ae);ye.rotation.x=Math.PI/2,ye.position.y=.1,fe.add(ye);for(let J=0;J<8;J++){let ge=J/8*Math.PI*2,j=new g(new ue(.14,10,8),new P({color:16020150,emissive:16498468,emissiveIntensity:.4}));j.scale.set(1.1,.38,1.8),j.position.set(Math.cos(ge)*.42,.08,Math.sin(ge)*.42),j.rotation.y=-ge+Math.PI/2,fe.add(j)}return n.add(fe),{serpentGroup:t,cobras:c,elephantGroup:h,elephantTrunk:C,elephantHead:w,elephantEars:R,elephantLegs:T,fireTrialGroup:G,flames:se,fireLight:O,cliffGroup:re,cliffClouds:be,devoteeShieldGroup:fe,shieldDome:Ee,shieldRing:ye}}function Nd(n,e,t,i,s){let r=t!=="none";if(n.devoteeShieldGroup.visible=r,r){n.devoteeShieldGroup.position.set(i,0,.16),n.shieldRing.rotation.z=e*1.4;let o=.96+Math.sin(e*5)*.05;n.shieldDome.scale.setScalar(o)}if(n.serpentGroup.visible=t==="serpentAttack",t==="serpentAttack"&&n.cobras.forEach(o=>{let a=Math.max(0,Math.sin(e*4.2+o.phase)),c=Math.exp(-Math.pow(a-.85,2)*8)*.24;o.root.position.x=i+o.sideSign*(.98-a*.16+c),o.neckPivot.rotation.x=.38*a-.18,o.neckPivot.rotation.z=Math.sin(e*7.5+o.phase)*.14}),n.elephantGroup.visible=t==="elephantCharge",t==="elephantCharge"){let o=i>=0?1:-1,a=i-o*(1.75-Math.min(1,s*1.6)*.65);n.elephantGroup.position.x=a,n.elephantGroup.rotation.y=o>=0?0:Math.PI;let c=Math.sin(e*8.5)*(s<.65?.25:.05);n.elephantLegs.forEach((h,d)=>{h.rotation.z=(d%2===0?1:-1)*c}),n.elephantEars.forEach((h,d)=>{h.rotation.y=(d===0?-1:1)*(.35+Math.sin(e*6)*.25)});let l=s>.45?Math.min(1,(s-.45)*2.4)*.65:Math.sin(e*4.5)*.18;n.elephantTrunk.rotation.z=l,n.elephantHead.rotation.z=Math.sin(e*3.5)*.08}n.fireTrialGroup.visible=t==="fireTrial",n.fireLight.intensity=t==="fireTrial"?3.2+Math.sin(e*14)*.7:0,t==="fireTrial"&&(n.fireTrialGroup.position.x=0,n.flames.forEach(o=>{let a=.8+.32*Math.sin(e*13.5+o.phase);o.mesh.scale.set(.92+.12*Math.cos(e*9+o.phase),a,1),o.mesh.position.y=o.baseH*a*.5+.05,o.mesh.position.x=Math.cos(o.angle)*o.radius,o.mesh.position.z=Math.sin(o.angle)*o.radius})),n.cliffGroup.visible=t==="cliffRescue",t==="cliffRescue"&&n.cliffClouds.forEach((o,a)=>{o.position.x=(a-2.5)*.85+Math.sin(e*1.4+a)*.22})}function kd(n){let e=new le;e.visible=!1;let t=new P({color:16317180,roughness:.78}),i=new P({color:16708551,roughness:.72}),s=new P({color:16096779,roughness:.55}),r=new P({color:15357964,roughness:.58}),o=new P({color:14251782,metalness:.75,roughness:.25}),a=new g(new X(1.56,.12,.86),t);a.position.set(.08,.06,.25),a.receiveShadow=!0,e.add(a);let c=new g(new X(.36,.14,.62),i);c.position.set(-.44,.18,.25),c.castShadow=!0,e.add(c);let l=new g(new ve(.08,.1,.05,12),o);l.position.set(-.68,.025,.56),e.add(l);let h=new g(new ve(.008,.008,.24,6),new P({color:4140577}));h.position.set(-.68,.15,.56),h.rotation.z=-.15,e.add(h);let d=new g(new ue(.016,8,6),new De({color:16347926}));d.position.set(-.66,.265,.56),e.add(d);let f=new le,E=new g(new ve(.3,.27,1.04,18,1,!1,-Math.PI*.5,Math.PI),t);E.rotation.z=-Math.PI/2,E.scale.set(.92,1,1.15),E.position.set(.24,.26,.25),E.castShadow=!0,f.add(E);let p=new g(new X(1.06,.24,.64),t);p.position.set(.24,.22,.25),f.add(p);let m=new le;for(let S=0;S<9;S++){let z=(S-4)/4,oe=new g(new ue(.044,8,6),S%2===0?s:r);oe.position.set(.14+Math.abs(z)*.14,.54-Math.abs(z)*.1,.25+z*.22),m.add(oe)}f.add(m),e.add(f),n.add(e);let M=new le;M.position.set(0,2.22,-1.16),M.visible=!1;let u=new g(new At(.72,32),new De({color:988970,transparent:!0,opacity:.84}));u.position.z=-.18,M.add(u);let T=new g(new Ve(.74,.04,12,40),new De({color:16436245}));T.position.z=-.16,M.add(T);let w=()=>{let S=new le;return S.visible=!1,M.add(S),S},y=w(),b=new P({color:4674921,metalness:.4,roughness:.5});for(let S of[-.36,.36]){let z=new g(new ve(.032,.036,.65,8),b);z.position.set(S,-.05,0),y.add(z)}let v=new g(new Ve(.36,.025,8,20,Math.PI*.72),new P({color:1120295,roughness:.7}));v.position.set(0,.25,0),v.rotation.z=Math.PI*1.14,y.add(v);let R=new g(new ve(.024,.024,.16,8),new P({color:14251782,metalness:.85,roughness:.2}));R.rotation.z=Math.PI/2,R.position.set(0,-.08,.04),y.add(R);let C=[],_=new De({color:3718648}),x=new De({color:16707722});for(let S=0;S<6;S++){let z=new g(new kt(.058,0),S%2===0?x:_);y.add(z),C.push(z)}let I=w(),G=new le;G.position.set(-.22,-.08,0);let F=new g(new X(.36,.34,.32),new P({color:16347926,roughness:.45}));F.position.y=.08,G.add(F);let k=new g(new X(.3,.13,.34),new De({color:12248829}));k.position.set(0,.15,.01),G.add(k);for(let S of[-.11,.11]){let z=new g(new ue(.036,8,6),x);z.position.set(S,-.02,.17),G.add(z)}let q=new g(new X(.4,.4,.32),new P({color:15381256,roughness:.55}));q.position.set(-.18,.12,-.18),G.add(q),I.add(G);let W=new le;W.position.set(.28,-.12,.14);let se=new g(new X(.24,.16,.24),new P({color:1483594,roughness:.45}));W.add(se);let O=new g(new $e(.18,.18,4),new P({color:16436245,roughness:.5}));O.rotation.y=Math.PI/4,O.position.y=.16,W.add(O),I.add(W);let re=w(),ee=new P({color:165063,roughness:.4}),be=new g(new ve(.24,.24,.48,18),ee);be.position.set(.06,.04,0),re.add(be);for(let S of[-.08,.04,.16]){let z=new g(new Ve(.245,.014,8,20),ee);z.rotation.x=Math.PI/2,z.position.set(.06,S,0),re.add(z)}let ce=new g(new ve(.12,.12,.05,12),new P({color:988970}));ce.position.set(.06,.3,0),re.add(ce);let fe=new g(new At(.4,20),new De({color:8246268,transparent:!0,opacity:.85}));fe.rotation.x=-Math.PI/2,fe.position.set(0,-.24,0),re.add(fe);for(let S of[-.3,-.18]){let z=new g(new ve(.015,.015,.56,8),b);z.position.set(S,-.02,.08),z.rotation.z=-.24,re.add(z)}let $=w(),Ee=new g(new ve(.46,.46,.06,20),new P({color:3359061,roughness:.8}));Ee.position.set(0,-.22,0),$.add(Ee);let Ae=new g(new At(.28,20),new De({color:132631}));Ae.rotation.x=-Math.PI/2,Ae.position.set(0,-.185,0),$.add(Ae);for(let S of[-.32,.32]){let z=new g(new $e(.085,.24,12),r);z.position.set(S,-.06,.12),$.add(z);let oe=new g(new Ve(.055,.012,6,12),new De({color:16777215}));oe.rotation.x=Math.PI/2,oe.position.set(S,-.06,.12),$.add(oe)}let ye=w(),J=new P({color:1483594,roughness:.35}),ge=new P({color:16638023,roughness:.45}),j=[];for(let S=0;S<8;S++){let z=.075-S*.0055,oe=new g(new ue(Math.max(.025,z),10,8),S%2===0?J:ge);ye.add(oe),j.push(oe)}let te=new g(new ue(.11,12,10),J);te.scale.set(1.25,1.35,.65),te.position.set(-.24,.16,.08),ye.add(te);for(let S of[-.048,.048]){let z=new g(new ue(.032,8,6),new De({color:16777215}));z.position.set(S,.04,.09),te.add(z);let oe=new g(new ue(.016,6,6),new De({color:593174}));oe.position.set(S,.04,.115),te.add(oe)}let _e=new g(new X(.018,.01,.14),new De({color:15680580}));_e.position.set(-.24,.12,.22),ye.add(_e),j.push(te);let he=w(),B=new g(new ve(.32,.26,.04,24),new P({color:14870768,metalness:.85,roughness:.2}));B.position.set(-.08,-.14,.04),he.add(B);let xe=new g(new ue(.11,14,10),s);xe.position.set(-.08,-.02,.06),he.add(xe);let N=new g(new ve(.09,.065,.28,16),new P({color:3718648,transparent:!0,opacity:.78,roughness:.15}));N.position.set(.28,-.02,.08),he.add(N);let Ue=w(),H=new g(new X(.28,.48,.045),new P({color:988970,roughness:.3}));H.rotation.z=-.12,Ue.add(H);let ae=new De({color:3718648}),He=new g(new rt(.24,.42),ae);He.position.set(0,0,.026),He.rotation.z=-.12,Ue.add(He);let L=new g(new ue(.11,12,10),x);return L.position.set(-.32,.24,-.05),Ue.add(L),n.add(M),{funeralGroup:e,shroudMesh:f,shroudGarland:m,bubbleGroup:M,hazards:{wireSpark:y,truckRickshaw:I,waterTank:re,roadPit:$,giantSnake:ye,chokeFood:he,nightPhone:Ue},wireSparks:C,truckGroup:G,rickshawGroup:W,snakeBody:j,snakeTongue:_e,phoneGlowMat:ae}}function Od(n,e,t,i,s,r){if(n.funeralGroup.visible=t,n.shroudMesh.visible=t&&!i,s==="none"){n.bubbleGroup.visible=!1;return}n.bubbleGroup.visible=!0,n.bubbleGroup.position.y=2.22+Math.sin(e*3.2)*.045;let o=r<.16?.65+r/.16*.38:1+Math.sin(e*5)*.025;n.bubbleGroup.scale.setScalar(o);for(let[a,c]of Object.entries(n.hazards))c.visible=a===s;s==="wireSpark"?n.wireSparks.forEach((a,c)=>{let l=e*9+c/n.wireSparks.length*Math.PI*2,h=.08+(e*3.2+c*.2)%.22;a.position.set(Math.cos(l)*h,-.08+Math.sin(l)*h,.06),a.scale.setScalar(.65+.55*Math.abs(Math.sin(e*22+c)))}):s==="truckRickshaw"&&n.truckGroup&&n.rickshawGroup?(n.truckGroup.position.y=-.08+Math.abs(Math.sin(e*14))*.022,n.rickshawGroup.position.y=-.12+Math.abs(Math.sin(e*16+.8))*.028,n.truckGroup.rotation.y=Math.sin(e*2.5)*.15,n.rickshawGroup.rotation.y=Math.sin(e*2.5)*.15):s==="giantSnake"?(n.snakeBody.forEach((a,c)=>{if(c===n.snakeBody.length-1)a.position.set(-.22,.14+Math.sin(e*5.2)*.04,.08),a.rotation.z=Math.sin(e*4.2)*.14;else{let l=-.14+c*.068,h=-.12+Math.sin(e*6-c*.7)*.075,d=Math.cos(e*6-c*.7)*.1;a.position.set(l,h,d)}}),n.snakeTongue&&(n.snakeTongue.visible=Math.sin(e*14)>0,n.snakeTongue.position.y=.1+Math.sin(e*5.2)*.04)):s==="nightPhone"&&n.phoneGlowMat&&n.phoneGlowMat.color.setHex(Math.sin(e*8)>0?3718648:8246268)}function QE(n,e){let t=new ke(e.topBackdropHex),i=new ke(e.midBackdropHex),s=new ke(e.botBackdropHex);return n==="Night"?(t.lerp(new ke(1448251),.58),i.lerp(new ke(3482974),.58),s.lerp(new ke(2495785),.58),{top:t.getHex(),mid:i.getHex(),bot:s.getHex(),sunColor:15127807,sunIntensity:1.48,fogDensity:.024}):n==="Sunset"?(t.lerp(new ke(2756672),.68),i.lerp(new ke(14242598),.68),s.lerp(new ke(3805978),.62),{top:t.getHex(),mid:i.getHex(),bot:s.getHex(),sunColor:16752196,sunIntensity:1.92,fogDensity:.036}):n==="Day"?(t.lerp(new ke(3718648),.55),i.lerp(new ke(9684477),.55),s.lerp(new ke(1981023),.55),{top:t.getHex(),mid:i.getHex(),bot:s.getHex(),sunColor:16774624,sunIntensity:2,fogDensity:.025}):(t.lerp(new ke(1970486),.48),i.lerp(new ke(12076580),.42),s.lerp(new ke(1707800),.48),{top:t.getHex(),mid:i.getHex(),bot:s.getHex(),sunColor:16764807,sunIntensity:1.85,fogDensity:.036})}function tn(n,e,t,i,s,r,o){let a=new P({color:14251782,metalness:.8,roughness:.25}),c=new g(new $e(.11,.07,14),a);c.rotation.x=Math.PI,c.position.set(e,t+.035,i),n.add(c);let l=new g(new $e(.032,.1,10),new De({color:16768875}));l.position.set(e,t+.11,i),n.add(l);let h=new g(new ue(.11,10,8),new De({color:16752412,transparent:!0,opacity:.3,depthWrite:!1}));if(h.position.set(e,t+.11,i),n.add(h),r.animatedProps.push({object:l,kind:"diya",baseY:t+.11,phase:s,speed:7.5}),o){let d=new Ft(16752440,1.4,5.5,1.6);d.position.set(e,t+.22,i),n.add(d),r.ambientFireLights.push({light:d,baseIntensity:1.4,phase:s})}}function Dr(n,e,t,i,s,r,o){let a=new le;a.position.set(e,0,t);let c=new P({color:4861725,roughness:.85}),l=new g(new ve(.08*i,.15*i,1.5*i,10),c);l.position.y=.75*i,l.castShadow=!0,a.add(l);let h=new P({color:s,roughness:.72}),d=[[0,1.65,0,.65],[-.36,1.42,.15,.48],[.38,1.45,-.1,.48],[0,1.95,.08,.44]];for(let[f,E,p,m]of d){let M=new g(new pr(m*i,1),h);M.position.set(f*i,E*i,p*i),M.castShadow=!0,M.receiveShadow=!0,a.add(M)}n.add(a),o.animatedProps.push({object:a,kind:"sway",baseRotZ:0,phase:r,speed:1.1})}function jE(n,e){let t=new P({color:10380100,roughness:.68}),i=new P({color:15261649,roughness:.42,metalness:.08}),s=new P({color:16172100,metalness:.85,roughness:.22}),r=new P({color:2278750,roughness:.45}),o=new g(new ve(5.6,5.9,.26,36),t);o.position.y=-.13,o.receiveShadow=!0,n.add(o);let a=new g(new zn(1.38,1.56,48),new De({color:16172100,transparent:!0,opacity:.58,side:Tt}));a.rotation.x=-Math.PI/2,a.position.y=.012,n.add(a);for(let G of[-2.45,-1.68,1.68,2.45]){let F=Math.abs(G)>2?-1.45:-2.45,k=new g(new X(.42,.26,.42),s);k.position.set(G,.13,F),n.add(k);let q=new g(new ve(.15,.19,3.55,14),t);q.position.set(G,1.88,F),q.castShadow=!0,q.receiveShadow=!0,n.add(q);let W=new g(new ve(.27,.18,.22,14),s);W.position.set(G,3.56,F),n.add(W)}let c=new g(new Ve(1.75,.085,10,32,Math.PI),s);c.position.set(0,2.55,-2.35),n.add(c);let l=new g(new X(1.75,.95,1.55),t);l.position.set(0,.48,-4.45),n.add(l);for(let G=0;G<3;G++){let F=1.42-G*.28,k=new g(new X(F,.48,F),G===2?s:t);k.position.set(0,1.15+G*.46,-4.45),n.add(k)}let h=new g(new ue(.19,12,10),s);h.position.set(0,2.48,-4.45),n.add(h);let d=new g(new $e(.09,.28,12),s);d.position.set(0,2.74,-4.45),n.add(d);for(let G of[-1.42,1.42]){let F=new g(new ve(.032,.075,1.05,10),s);F.position.set(G,.52,-.88),n.add(F),tn(n,G,1.04,-.88,G>0?1.4:.3,e,!0)}for(let[G,F]of[[-1.35,0],[1.35,1.3]]){let k=new le;k.position.set(G,3.35,-.6);let q=new g(new ve(.014,.014,.65,8),s);q.position.y=-.32,k.add(q);let W=new g(new $e(.16,.25,16,1,!0),s);W.position.y=-.72,W.castShadow=!0,k.add(W),n.add(k),e.animatedProps.push({object:k,kind:"bell",baseRotZ:0,phase:F,speed:1.5})}let f=new le;f.position.set(0,1.92,-3.05);let E=new g(new Ve(1.18,.028,10,48),s),p=new g(new Ve(.84,.024,10,36),s);f.add(E,p),n.add(f),e.animatedProps.push({object:E,kind:"ring",phase:0,speed:.35}),e.animatedProps.push({object:p,kind:"ring",phase:1.4,speed:-.52}),tn(n,-1.12,0,-.45,.2,e,!0),tn(n,1.12,0,-.45,1.9,e,!0),tn(n,-.52,0,-1.05,3.1,e,!1),tn(n,.52,0,-1.05,4.4,e,!1);let m=new le;m.position.set(0,.14,-1.32);let M=new P({color:2500922,metalness:.42,roughness:.18}),u=new g(new ve(.56,.64,.14,24),i);u.position.y=-.07,m.add(u);let T=new g(new ve(.4,.48,.26,24),i);T.position.y=.13,T.castShadow=!0,T.receiveShadow=!0,m.add(T);let w=new g(new Ve(.32,.055,10,24),s);w.rotation.x=Math.PI/2,w.position.y=.27,m.add(w);let y=new g(new xt(.17,.4,12,20),M);y.position.y=.54,y.castShadow=!0,m.add(y);let b=new g(new ve(.025,.032,.88,10),s);b.position.set(0,.54,-.22),m.add(b);let v=new g(new ue(.2,14,10),s);v.scale.set(1.25,.72,.42),v.position.set(0,.98,-.1),v.rotation.x=.35,m.add(v);for(let G of[.58,.62,.66]){let F=new g(new X(.16,.016,.022),new De({color:16708551}));F.position.set(0,G,.165),m.add(F)}let R=new P({color:16638023,emissive:16096779,emissiveIntensity:.42,roughness:.26}),C=new P({color:16020150,emissive:14362487,emissiveIntensity:.3,roughness:.32});for(let G=0;G<14;G++){let F=G/14*Math.PI*2,k=new g(new ue(G%2===0?.068:.06,8,6),G%2===0?R:C);k.position.set(Math.cos(F)*.3,.31,Math.sin(F)*.3),m.add(k)}let _=new g(new kt(.09,1),R);_.scale.set(1.25,.55,1.25),_.position.set(0,.77,0),m.add(_);let x=new g(new ue(.055,8,6),r);x.scale.set(1.2,.35,1.2),x.position.set(.08,.76,.06),m.add(x);for(let G of[-.58,.58]){let F=new g(new ve(.24,.18,.045,20),s);F.position.set(G,-.1,.24),m.add(F);for(let k=0;k<7;k++){let q=k/7*Math.PI*2,W=k===0?0:.12,se=k===0?.04:0,O=new g(new kt(.068,1),k%2===0?R:C);O.scale.set(1.2,.62,1.2),O.position.set(G+Math.cos(q)*W,-.04+se,.24+Math.sin(q)*W),m.add(O)}}let I=new Ft(16763750,2.35,6.2,1.4);I.position.set(0,1.25,.45),m.add(I),n.add(m)}function eg(n,e){let t=new P({color:2507300,roughness:.92}),i=new g(new At(9,40),t);i.rotation.x=-Math.PI/2,i.receiveShadow=!0,n.add(i);let s=new le;s.position.set(.1,0,-3.2);let r=new g(new ve(.95,1,1.05,18),new P({color:10251846,roughness:.85}));r.position.y=.52,r.castShadow=!0,r.receiveShadow=!0,s.add(r);let o=new g(new $e(1.38,.95,20),new P({color:12558414,roughness:.9}));o.position.y=1.42,o.castShadow=!0,s.add(o);let a=new g(new rt(.42,.65),new De({color:16758605}));a.position.set(0,.34,.96),s.add(a),n.add(s),Dr(n,-2.1,-1.8,1.45,3108407,.3,e),Dr(n,2.2,-1.9,1.38,3635775,1.6,e),Dr(n,-1.65,-3.9,1.65,2314793,2.8,e),Dr(n,1.75,-4.1,1.55,2711344,4.1,e),tn(n,0,0,-1.4,.5,e,!0)}function tg(n,e){let t=new P({color:10186830,roughness:.72}),i=new P({color:16096779,metalness:.78,roughness:.28}),s=new g(new X(8.5,.3,2.2),t);s.position.set(0,-.15,.1),s.receiveShadow=!0,n.add(s);let r=new g(new X(8.5,.16,.6),t);r.position.set(0,-.16,-1.25),n.add(r);let o=new g(new X(8.5,.12,.55),t);o.position.set(0,-.22,-1.75),n.add(o);for(let l of[-2.4,2.4]){let h=new g(new ve(.14,.17,2.45,12),t);h.position.set(l,1.15,-2.1),n.add(h);let d=new g(new $e(.42,.55,12),i);d.position.set(l,2.55,-2.1),n.add(d)}let a=new P({color:1994655,emissive:799826,emissiveIntensity:.45,metalness:.72,roughness:.18}),c=new g(new rt(20,11,24,16),a);c.rotation.x=-Math.PI/2,c.position.set(0,-.09,-7.2),c.receiveShadow=!0,n.add(c),e.animatedProps.push({object:c,kind:"water",phase:0,speed:1.8}),tn(n,-1.2,0,-.65,.4,e,!0),tn(n,1.2,0,-.65,2.1,e,!0),tn(n,-.75,-.07,-2.4,3.4,e,!1),tn(n,.85,-.07,-3.1,4.9,e,!1),tn(n,-.15,-.07,-3.8,1.5,e,!1),tn(n,1.45,-.07,-4.4,5.2,e,!1)}function ng(n,e,t){let i=new P({color:1053482,metalness:.7,roughness:.24}),s=new g(new ve(5.5,5.5,.2,48),i);s.position.y=-.1,s.receiveShadow=!0,n.add(s);let r=new De({color:t,transparent:!0,opacity:.75}),o=new P({color:16498468,metalness:.85,roughness:.2}),a=new le;a.position.set(0,2.05,-3.3);let c=new g(new Ve(1.58,.032,10,64),o),l=new g(new Ve(1.16,.026,10,48),r),h=new g(new Ve(.76,.022,10,48),o);l.rotation.x=.7,h.rotation.y=.55;let d=new g(new ue(.28,20,16),new De({color:16638023}));a.add(c,l,h,d),n.add(a);let f=new Ft(16498468,3,9,1.4);f.position.set(0,2.1,-2.5),n.add(f),e.ambientFireLights.push({light:f,baseIntensity:3,phase:.3}),e.animatedProps.push({object:c,kind:"ring",phase:.2,speed:.35}),e.animatedProps.push({object:l,kind:"ring",phase:1.5,speed:-.55}),e.animatedProps.push({object:h,kind:"ring",phase:.9,speed:.48});let E=new le;E.position.set(0,2.75,-2.8);let p=new De({color:16774589,transparent:!0,opacity:0}),m=new g(new kt(.18,0),p),M=new g(new $e(.95,3.6,24,1,!0),new De({color:16770180,transparent:!0,opacity:0,side:Tt,depthWrite:!1,blending:Wn}));M.position.y=-1.6,E.add(m,M),n.add(E),e.poleStarGroup=E,e.poleStarMat=M.material}function ig(n,e){let t=new P({color:6371360,roughness:.45,metalness:.1}),i=new g(new ve(5.2,5.4,.25,40),t);i.position.y=-.125,i.receiveShadow=!0,n.add(i);let s=new g(new X(8.5,4.5,.25),new P({color:4528676,roughness:.85}));s.position.set(0,2.1,-3.5),s.receiveShadow=!0,n.add(s);let r=new P({color:10033947,roughness:.8});for(let E of[-1,1])for(let p=0;p<3;p++){let m=new g(new ve(.24,.28,4.4,12),r);m.position.set(E*(2.2+p*.36),2.1,-2.8+p*.12),m.castShadow=!0,n.add(m)}let o=new P({color:14870768,metalness:.92,roughness:.15}),a=new g(new ve(.016,.024,1.18,8),o);a.position.set(0,.59,.58),a.castShadow=!0,n.add(a);let c=new g(new ve(.14,.15,.04,16),o);c.position.set(0,.02,.58),n.add(c);let l=new g(new ue(.055,12,10),o);l.position.set(0,1.21,.58),n.add(l);let h=new g(new Ve(.65,.028,10,40),new De({color:16486972}));h.position.set(0,2.25,-3.3),n.add(h);let d=new Ji(16638023,4.2,12,.42,.55,1.2);d.position.set(-1.6,4.2,2.2),n.add(d,d.target),e.animatedProps.push({object:d,kind:"spotlight",phase:0,speed:1.3});let f=new Ji(16020150,3.6,12,.42,.55,1.2);f.position.set(1.6,4.2,2.2),n.add(f,f.target),e.animatedProps.push({object:f,kind:"spotlight",phase:1.7,speed:1.5})}function sg(n,e){let t=new P({color:2959666,roughness:.9}),i=new g(new rt(14,14),t);i.rotation.x=-Math.PI/2,i.receiveShadow=!0,n.add(i);let s=new P({color:8145446,roughness:.72}),r=new le;r.position.set(0,0,-2);let o=new g(new X(2.1,.85,.7),s);o.position.y=.425,o.castShadow=!0,o.receiveShadow=!0,r.add(o);for(let f of[-.98,.98]){let E=new g(new X(.08,2.15,.08),s);E.position.set(f,1.075,-.25),r.add(E)}let a=new g(new X(2.4,.08,1.1),new P({color:14251782,roughness:.75}));a.position.set(0,2.15,.05),a.rotation.x=.2,a.castShadow=!0,r.add(a);let c=new P({color:16096779,metalness:.75,roughness:.25}),l=new g(new ue(.14,14,12),c);l.position.set(-.35,.98,.05),r.add(l);let h=new P({color:11817737,roughness:.85});for(let f of[.1,.28,.46]){let E=new g(new ve(.05,.035,.09,12),h);E.position.set(f,.9,.08),r.add(E)}for(let f=0;f<4;f++){let E=new g(new ue(.06,8,8),new De({color:16708551,transparent:!0,opacity:.28,depthWrite:!1}));E.position.set(-.35+f%2*.06,1.18+f*.14,.05),r.add(E),e.animatedProps.push({object:E,kind:"steam",baseY:1.16,phase:f*1.4,speed:1.8})}e.spots.counter={x:.25,y:0,z:-.9,rotY:.12};let d=new Ft(16758605,2.6,7,1.5);d.position.set(0,1.88,.25),r.add(d),e.ambientFireLights.push({light:d,baseIntensity:2.6,phase:.4}),n.add(r)}function rg(n,e){let t=new g(new At(9,32),new P({color:13358561,roughness:.85}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new P({color:3359061,roughness:.82}),s=new P({color:15857145,roughness:.55}),r=[[-2.4,-4.5,2.6,1.8],[0,-5.6,3.8,2.3],[2.5,-4.4,2.4,1.7]];for(let[o,a,c,l]of r){let h=new g(new $e(l,c,7),i);h.position.set(o,c*.5-.1,a),n.add(h);let d=new g(new $e(l*.45,c*.42,7),s);d.position.set(o,c*.78-.1,a),n.add(d)}tn(n,0,0,-1.1,.8,e,!0)}function og(n,e,t=!1){let i=new P({color:15127221,roughness:.72}),s=new P({color:13284758,roughness:.58}),r=new P({color:16041038,metalness:.85,roughness:.22}),o=new P({color:7017510,roughness:.8}),a=new P({color:2822922,emissive:14251782,emissiveIntensity:.42,roughness:.6}),c=new g(new At(10.5,48),s);c.rotation.x=-Math.PI/2,c.receiveShadow=!0,n.add(c);let l=new g(new X(8.8,.06,5.2),i);l.position.set(0,-.02,-.6),l.receiveShadow=!0,n.add(l);let h=new g(new X(3.75,.016,2.35),r);h.position.set(0,.012,.15),h.receiveShadow=!0,n.add(h);let d=new g(new X(3.45,.022,2.08),o);d.position.set(0,.015,.15),d.receiveShadow=!0,n.add(d);let f=new g(new X(10.8,4.4,.28),s);f.position.set(0,2.2,-3.55),f.receiveShadow=!0,n.add(f);let E=new g(new X(10.4,.24,.72),i);E.position.set(0,.12,-2.55),E.receiveShadow=!0,n.add(E);let p=[-3.6,-1.25,1.25,3.6];for(let u of p){let T=new g(new X(.42,.34,.42),i);T.position.set(u,.26,-2.55),T.castShadow=!0,n.add(T);let w=new g(new ve(.15,.17,2.75,14),i);w.position.set(u,1.78,-2.55),w.castShadow=!0,n.add(w);let y=new g(new X(.46,.22,.46),r);y.position.set(u,3.2,-2.55),n.add(y)}let m=[-2.42,0,2.42];for(let u=0;u<m.length;u++){let T=m[u],w=u===1?2.42:2.28,y=new g(new X(w,.65,.26),i);y.position.set(T,3.55,-2.55),y.castShadow=!0,n.add(y);let b=new g(new Ve(.88,.065,8,20,Math.PI),i);b.position.set(T,2.52,-2.52),n.add(b);let v=new g(new X(1.18,1.72,.08),r);v.position.set(T,1.56,-3.38),n.add(v);let R=new g(new X(1.02,1.56,.1),a);R.position.set(T,1.56,-3.35),n.add(R);for(let _ of[-1,1]){let x=new g(new ve(.09,.14,1.95,10),o);x.position.set(T+_*.54,1.55,-3.28),x.rotation.z=_*.06,n.add(x)}let C=new g(new X(1.22,.56,.12),a);C.position.set(T,3.12,-3.32),n.add(C)}let M=[-2.18,2.18];for(let u=0;u<M.length;u++){let T=M[u],w=-.35,y=new le;y.position.set(T,0,w);let b=new g(new ve(.1,.22,.16,14),r);b.position.y=.08,y.add(b);let v=new g(new ve(.025,.036,1.18,10),r);v.position.y=.74,v.castShadow=!0,y.add(v);for(let[C,_]of[[-.14,0],[.14,0],[0,.12],[0,-.1]]){let x=new g(new ve(.042,.024,.05,8),r);x.position.set(C,1.34,_),y.add(x);let I=new g(new $e(.022,.09,8),new De({color:16707722}));I.position.set(C,1.4,_),y.add(I),e.animatedProps.push({object:I,kind:"diya",phase:u*1.4+C*3,speed:12.5})}let R=new Ft(16757844,1.9,6.2,1.6);R.position.set(0,1.48,0),y.add(R),e.ambientFireLights.push({light:R,baseIntensity:1.9,phase:u*1.7}),n.add(y)}if(tn(n,-1.65,.24,-2.2,.3,e,!1),tn(n,1.65,.24,-2.2,1.9,e,!0),t){let u=new g(new X(3.2,.042,.62),i);u.position.set(0,.021,.08),u.receiveShadow=!0,n.add(u);let T=new g(new X(3.08,.014,.06),r);T.position.set(0,.045,.34),n.add(T);for(let F of[-2.95,2.95]){let k=new g(new X(.3,3.2,.34),i);k.position.set(F,1.6,-1.45),k.castShadow=!0,n.add(k);let q=new g(new X(.38,.16,.42),r);q.position.set(F,3.22,-1.45),n.add(q)}let w=new le;w.position.set(0,0,-.78);let y=new g(new X(.68,.38,.68),i);y.position.y=.19,y.castShadow=!0,w.add(y);let b=new g(new ve(.24,.28,2.75,10),i);b.position.y=1.72,b.castShadow=!0,w.add(b);for(let F of[.85,1.72,2.58]){let k=new g(new Ve(.27,.032,8,16),r);k.rotation.x=Math.PI/2,k.position.y=F,w.add(k)}let v=new g(new X(.64,.28,.64),r);v.position.y=3.16,w.add(v),n.add(w),e.stambhaWholeGroup=w;let R=new le;R.position.set(0,0,-.78),R.visible=!1;let C=new g(new X(.72,.38,.72),i);C.position.y=.19,R.add(C);let _=new g(new ve(.2,.28,.72,9),i);_.position.y=.72,R.add(_);let x=new P({color:16707722,emissive:16347926,emissiveIntensity:1.55,roughness:.2}),I=new g(new Si(.32,1),x);I.position.y=1.06,I.scale.set(1.2,1.5,.85),R.add(I);for(let F of[-1,1]){let k=new g(new Si(.24,0),i);k.position.set(F*.78,.14,.18),k.scale.set(1.25,.65,.95),k.rotation.set(.18,.55*F,F*.35),R.add(k);let q=new g(new X(.26,.16,.22),i);q.position.set(F*1.12,.09,-.1),q.rotation.y=F*.48,R.add(q)}let G=new Ft(16758578,0,7.5,1.4);G.position.set(0,1.35,.35),R.add(G),e.stambhaFireLights=[G],n.add(R),e.stambhaBrokenGroup=R}}function ag(n,e,t,i){if(e==="ModernCity"){let c=new g(new rt(24,24),new P({color:593183,roughness:.35,metalness:.6}));c.rotation.x=-Math.PI/2,c.receiveShadow=!0,n.add(c);let l=new Ps(20,28,new ke(i),1976635);l.position.y=.01,n.add(l);let h=new g(new kt(.55,0),new P({color:i,wireframe:!0,emissive:i,emissiveIntensity:.6}));h.position.set(0,1.9,-2.5),n.add(h),t.animatedProps.push({object:h,kind:"ring",phase:0,speed:.6});return}let s=e==="PalaceCourt"?6038067:e==="Battlefield"?4140322:4535592,r=new g(new At(8.5,36),new P({color:s,roughness:.78}));r.rotation.x=-Math.PI/2,r.receiveShadow=!0,n.add(r);let o=e==="PalaceCourt"?14264170:e==="Archive"?6898214:7033664,a=new P({color:o,roughness:.72});for(let c of[-2.1,2.1]){let l=new g(new X(.35,3.4,.35),a);l.position.set(c,1.7,-2.4),l.castShadow=!0,n.add(l)}tn(n,-1.5,0,-1.2,.4,t,!0),tn(n,1.5,0,-1.2,2,t,!0)}function lg(n,e,t){let i=new P({color:1976635,roughness:.35,metalness:.55}),s=new P({color:t%2===0?2282478:11032055,emissive:959977,emissiveIntensity:.55}),r=new g(new X(3.8,.22,9.5),i);r.position.set(0,-.11,-1.5),r.receiveShadow=!0,n.add(r);for(let l of[-1.85,1.85]){let h=new g(new X(.12,.25,9.5),s);h.position.set(l,-.09,-1.5),n.add(h)}let o=[[-1.08,2282478],[1.08,16007006]];for(let l=0;l<o.length;l++){let[h,d]=o[l],f=new le;f.position.set(h,1.15,-2.5);let E=new g(new Ve(.75,.08,12,32),new P({color:d,emissive:d,emissiveIntensity:.85,roughness:.2}));f.add(E);let p=new g(new At(.7,24),new De({color:d,transparent:!0,opacity:.24,side:Tt}));f.add(p),n.add(f),e.animatedProps.push({object:E,kind:"portal",phase:l*1.4,speed:1.6})}let a=new P({color:16317180,roughness:.9});for(let l=0;l<6;l++){let h=(l-2.5)*2.1,d=-1.2+l%2*.45,f=new g(new ue(.95+l%3*.25,12,10),a);f.scale.set(1.8,.55,1.1),f.position.set(h,d,-5.2-l%2*1.2),n.add(f)}let c=new g(new ve(.14,.14,1.6,12),new P({color:16436245,roughness:.35}));c.rotation.z=Math.PI/2,c.position.set(0,.35,-1),n.add(c),e.animatedProps.push({object:c,kind:"hazard",phase:0,speed:1.9})}function cg(n,e){let t=new P({color:10576438,roughness:.92}),i=new g(new At(11,36),t);i.rotation.x=-Math.PI/2,i.receiveShadow=!0,n.add(i);let s=new P({color:8142627,roughness:.88});for(let[c,l,h,d]of[[-3.4,-4.6,2.2,1.4],[.4,-5.8,2.8,1.9],[3.5,-4.3,2,1.3]]){let f=new g(new ve(d*.72,d,h,8),s);f.position.set(c,h*.5-.1,l),f.castShadow=!0,n.add(f)}let r=new P({color:12753761,roughness:.85});for(let c=-2;c<=2;c++){let l=new g(new xt(.18,.34,6,8),r);l.rotation.z=Math.PI/2,l.position.set(c*.56,.18,-2.3),l.castShadow=!0,n.add(l)}let o=new P({color:16436245,roughness:.5});for(let c of[-2.2,2.2]){let l=new g(new $e(.22,.58,12),o);l.position.set(c,.29,-1.6),l.castShadow=!0,n.add(l)}let a=new Ft(16347926,2.4,8,1.5);a.position.set(0,1.4,-2.6),n.add(a),e.ambientFireLights.push({light:a,baseIntensity:2.4,phase:.6})}function hg(n,e,t){let i=new P({color:15857145,roughness:.55}),s=new P({color:t%2===0?3359061:4988309,roughness:.55});for(let f=-4;f<=4;f++)for(let E=-3;E<=3;E++){let p=new g(new X(.98,.06,.98),(f+E)%2===0?i:s);p.position.set(f,-.03,E),p.receiveShadow=!0,n.add(p)}let r=new P({color:t%3===0?5195493:t%3===1?1013358:11817737,roughness:.78});for(let f of[-2.45,2.45]){let E=new g(new X(3.4,4.2,.25),r);E.position.set(f,2.1,-2.8),E.receiveShadow=!0,n.add(E)}let o=new g(new X(1.7,1.4,.25),r);o.position.set(0,3.5,-2.8),n.add(o);let a=new P({color:8138002,roughness:.6});for(let f of[-.78,.78]){let E=new g(new X(.14,2.85,.34),a);E.position.set(f,1.425,-2.8),n.add(E)}let c=new g(new X(1.72,.16,.36),a);c.position.set(0,2.86,-2.8),n.add(c);let l=new le;l.position.set(-.7,0,-2.76);let h=new g(new X(1.38,2.75,.08),new P({color:14251782,roughness:.5}));h.position.set(.69,1.375,0),h.castShadow=!0,l.add(h);let d=new g(new ue(.08,12,10),new P({color:16436245,metalness:.85,roughness:.2}));d.position.set(1.22,1.25,.07),l.add(d),n.add(l),e.animatedProps.push({object:l,kind:"door",phase:.3,speed:2.2})}function rs(n,e){let t=e.width??12.6,i=e.height??5.4,s=e.backZ??-2.9,r=e.depth??10.5,o=new P({color:e.backColor,roughness:.82}),a=new P({color:e.sideColor??e.backColor,roughness:.84}),c=new g(new X(t,i,.18),o);c.position.set(0,i*.5,s),c.receiveShadow=!0,n.add(c);let l=new g(new X(.18,i,r),a);l.position.set(-t*.5+.09,i*.5,s+r*.5-.1),l.receiveShadow=!0,n.add(l);let h=new g(new X(.18,i,r),a);h.position.set(t*.5-.09,i*.5,s+r*.5-.1),h.receiveShadow=!0,n.add(h);let d=e.trimColor??4674921,f=new P({color:d,roughness:.65}),E=new g(new X(t,.16,.22),f);E.position.set(0,.08,s+.04),n.add(E);let p=new g(new X(t,.35,r),f);p.position.set(0,i+.1,s+r*.5-.1),n.add(p);let m=new g(new X(t,i,.2),o);m.position.set(0,i*.5,s+r-.15),n.add(m);let M=new g(new X(t,.72,.22),f);return M.position.set(0,.36,s+r-.16),n.add(M),o}function dg(n,e){let t=new P({color:6044968,roughness:.78}),i=new g(new rt(14,14),t);i.rotation.x=-Math.PI/2,i.receiveShadow=!0,n.add(i);let s=new g(new X(3.6,.02,2.6),new P({color:10424889,roughness:.88}));s.position.set(0,.01,-.4),s.receiveShadow=!0,n.add(s),rs(n,{backColor:3878738,sideColor:3221063,trimColor:6044968,backZ:-2.9});let r=new Ft(14412542,2.2,9.5,1.3);r.position.set(.75,2.65,.65),n.add(r),e.ambientFireLights.push({light:r,baseIntensity:2.2,phase:.1});let o=new g(new X(1.5,1.55,.08),new P({color:8145446,roughness:.65}));o.position.set(1.15,2.25,-2.78),n.add(o);let a=new g(new rt(1.28,1.32),new De({color:12248829}));a.position.set(1.15,2.25,-2.73),n.add(a);let c=new P({color:7877903,roughness:.62}),l=new le;l.position.set(-.88,0,-.58);let h=new g(new X(1.52,.14,2.1),c);h.position.y=.24,h.castShadow=!0,h.receiveShadow=!0,l.add(h);for(let[T,w]of[[-.68,-.95],[.68,-.95],[-.68,.95],[.68,.95]]){let y=new g(new ve(.055,.045,.26,8),c);y.position.set(T,.13,w),y.castShadow=!0,l.add(y)}let d=new g(new X(1.54,.72,.1),c);d.position.set(0,.56,-1),d.castShadow=!0,l.add(d);let f=new g(new X(1.42,.16,1.94),new P({color:16708551,roughness:.8}));f.position.set(0,.38,.02),f.receiveShadow=!0,l.add(f);let E=new g(new X(1.44,.18,1.24),new P({color:15357964,roughness:.75}));E.position.set(0,.39,.34),E.castShadow=!0,l.add(E);let p=new g(new X(1.04,.14,.42),new P({color:16777215,roughness:.68}));p.position.set(0,.51,-.72),l.add(p),n.add(l);let m=new g(new X(.55,.52,.52),c);m.position.set(-1.98,.26,-.82),m.castShadow=!0,n.add(m);let M=new g(new $e(.18,.24,16,1,!0),new P({color:16638023,emissive:16096779,emissiveIntensity:.55,side:Tt}));M.position.set(-1.98,.72,-.82),n.add(M);let u=new Ft(16758605,2.4,6.5,1.5);u.position.set(-1.98,.66,-.82),n.add(u),e.ambientFireLights.push({light:u,baseIntensity:2.4,phase:.7}),e.spots.bed={x:-.88,y:.47,z:.16,rotY:.16},e.spots.door={x:1.45,y:0,z:-1.35,rotY:-.35}}function ug(n,e){let t=new g(new rt(14,14),new P({color:4141901,roughness:.72}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new g(new X(4,.02,2.8),new P({color:1013358,roughness:.86}));i.position.set(0,.01,-.2),i.receiveShadow=!0,n.add(i),rs(n,{backColor:3359061,sideColor:2503236,trimColor:7027230,backZ:-2.95});let s=new P({color:14251782,roughness:.7}),r=new P({color:16707722,roughness:.68}),o=new le;o.position.set(-.78,0,-1.28);let a=new g(new X(1.9,.36,.85),s);a.position.y=.22,a.castShadow=!0,a.receiveShadow=!0,o.add(a);let c=new g(new X(1.9,.68,.22),s);c.position.set(0,.56,-.34),c.castShadow=!0,o.add(c);for(let T of[-.92,.92]){let w=new g(new X(.18,.48,.86),s);w.position.set(T,.38,0),o.add(w)}let l=new g(new X(.32,.28,.14),r);l.position.set(-.55,.48,-.14),l.rotation.z=.18,o.add(l),n.add(o);let h=new P({color:7027230,roughness:.55}),d=new le,f=new g(new X(1.15,.08,.65),h);f.position.set(.08,.34,.12),f.castShadow=!0,d.add(f);let E=new g(new ve(.14,.09,.08,16),new P({color:16317180,roughness:.35}));E.position.set(.08,.42,.12),d.add(E),n.add(d),e.livingRoomTableGroup=d;let p=new g(new X(1.1,.78,.06),h);p.position.set(-.7,2.15,-2.84),n.add(p);let m=new g(new rt(.92,.62),new P({color:16498468,roughness:.5}));m.position.set(-.7,2.15,-2.8),n.add(m);let M=new le;M.position.set(1.25,0,-2.7);let u=new g(new X(.95,2.25,.08),h);u.position.set(.475,1.125,0),u.castShadow=!0,M.add(u),n.add(M),e.animatedProps.push({object:M,kind:"door",phase:.4,speed:.85}),e.spots.sofa={x:-.78,y:.38,z:-.74,rotY:.25},e.spots.door={x:1.45,y:0,z:-1.4,rotY:-.4}}function fg(n,e){let t=new g(new rt(14,14),new P({color:3359061,roughness:.6}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new Ps(12,16,9741240,4674921);i.position.y=.01,n.add(i),rs(n,{backColor:10105874,sideColor:8138002,trimColor:16639626,backZ:-2.85});let s=new g(new X(6.8,.92,.05),new P({color:16708551,roughness:.55}));s.position.set(0,1.32,-2.74),n.add(s);let r=new P({color:4674921,roughness:.55}),o=new P({color:14870768,roughness:.3}),a=new g(new X(3.2,.88,.9),r);a.position.set(0,.44,-1.45),a.castShadow=!0,a.receiveShadow=!0,n.add(a);let c=new g(new X(3.28,.07,.96),o);c.position.set(0,.91,-1.45),n.add(c);let l=new De({color:3718648}),h=new g(new Ve(.18,.025,8,20),l);h.rotation.x=Math.PI/2,h.position.set(-.22,.96,-1.4),n.add(h),e.animatedProps.push({object:h,kind:"diya",phase:0,speed:9});let d=new P({color:14251782,metalness:.72,roughness:.25}),f=new g(new ve(.32,.22,.26,20),d);f.position.set(-.22,1.1,-1.4),f.castShadow=!0,n.add(f);let E=new g(new At(.3,20),new P({color:16708551,roughness:.28}));E.rotation.x=-Math.PI/2,E.position.set(-.22,1.22,-1.4),n.add(E);for(let M=0;M<5;M++){let u=new g(new ue(.075,8,8),new De({color:16777215,transparent:!0,opacity:.3,depthWrite:!1}));u.position.set(-.22+(M%3-1)*.08,1.32+M*.14,-1.4),n.add(u),e.animatedProps.push({object:u,kind:"steam",baseY:1.28,phase:M*1.1,speed:1.7})}let p=new g(new X(2.6,.08,.32),new P({color:7877903,roughness:.65}));p.position.set(0,1.85,-2.6),n.add(p);for(let M=-2;M<=2;M++){let u=[15680580,16096779,2278750,3900150,15381256][M+2],T=new g(new ve(.075,.075,.22,12),new P({color:u,roughness:.35}));T.position.set(M*.42,2,-2.58),n.add(T)}let m=new Ft(16775149,3.3,9.5,1.25);m.position.set(0,2.75,.45),n.add(m),e.ambientFireLights.push({light:m,baseIntensity:3.3,phase:.2}),e.spots.counter={x:-.42,y:0,z:-.68,rotY:.3},e.spots.door={x:1.35,y:0,z:-1.15,rotY:-.45}}function Lr(n,e,t,i,s,r,o="#0f172a",a="#f59e0b"){let c=document.createElement("canvas");c.width=512,c.height=192;let l=c.getContext("2d");l.fillStyle=o,l.fillRect(0,0,512,192),l.strokeStyle=a,l.lineWidth=10,l.strokeRect(10,10,492,172),l.fillStyle=a,l.font="bold 42px sans-serif",l.textAlign="center",l.fillText(e,256,86),l.fillStyle="#e2e8f0",l.font="600 24px sans-serif",l.fillText(t,256,138);let h=new jt(c);h.colorSpace=Ct;let d=new g(new X(1.48,.56,.05),new P({color:1976635,roughness:.45,metalness:.4}));d.position.set(i,s,r-.02),n.add(d);let f=new g(new rt(1.38,.48),new De({map:h}));f.position.set(i,s,r+.01),n.add(f)}function pg(n,e){let t=new g(new rt(14,14),new P({color:4860970,roughness:.75}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t),rs(n,{backColor:8138002,sideColor:6037518,trimColor:16096779,backZ:-2.9}),Lr(n,"MITHAI & KESHAV","FRESH SHAHI HALWAI",0,2.75,-2.76,"#431407","#fbbf24");let i=new P({color:8138002,roughness:.58}),s=new g(new X(2.8,.92,.85),i);s.position.set(0,.46,-1.45),s.castShadow=!0,s.receiveShadow=!0,n.add(s);let r=new P({color:14870768,metalness:.85,roughness:.2}),o=new P({color:16096779,roughness:.45}),a=new P({color:16708551,roughness:.38});for(let h of[-.65,0,.65]){let d=new g(new X(.52,.04,.48),r);d.position.set(h,.94,-1.42),n.add(d);for(let f=-.14;f<=.15;f+=.14)for(let E=-.1;E<=.12;E+=.14){let p=h===0?new g(new X(.11,.08,.11),a):new g(new ue(.06,10,8),o);p.position.set(h+f,1,-1.42+E),n.add(p)}}let c=new g(new X(3.2,.1,1.2),new P({color:15357964,roughness:.65}));c.position.set(0,2.35,-1.35),c.rotation.x=.18,n.add(c);for(let h=-5;h<=5;h++){let d=new g(new ue(.075,10,8),new P({color:h%2===0?16096779:16436245,roughness:.6}));d.position.set(h*.28,2.15-Math.cos(h*.35)*.14,-.82),n.add(d)}let l=new Ft(16758605,3,8,1.4);l.position.set(0,2.15,-1),n.add(l),e.ambientFireLights.push({light:l,baseIntensity:3,phase:.5}),e.spots.counter={x:.38,y:0,z:-.62,rotY:.22}}function zd(n,e,t,i,s,r,o,a,c=512,l=256){let h=new le;h.position.set(i,s,r),h.rotation.y=o;let d=new g(new X(e+.2,t+.2,.08),a);d.position.z=-.045,h.add(d);let f=new Ir(new rt(e,t),{clipBias:.003,textureWidth:c,textureHeight:l,color:14412542,multisample:0});f.position.z=.002,h.add(f);let E=new g(new rt(.07,t*.92),new De({color:16777215,transparent:!0,opacity:.16}));E.position.set(-e*.34,0,.006),E.rotation.z=-.35,h.add(E),n.add(h)}function mg(n,e){let t=new P({color:3359061,roughness:.42,metalness:.12}),i=new P({color:6583435,roughness:.45,metalness:.08}),s=new g(new rt(14,14),t);s.rotation.x=-Math.PI/2,s.receiveShadow=!0,n.add(s);for(let O=-4;O<=4;O++)for(let re=-4;re<=3;re++){if((O+re)%2!==0)continue;let ee=new g(new rt(.95,.95),i);ee.rotation.x=-Math.PI/2,ee.position.set(O*1,.004,re*1),ee.receiveShadow=!0,n.add(ee)}rs(n,{backColor:16051425,sideColor:15129288,trimColor:1013358,backZ:-2.9});let r=new g(new X(12.6,1.02,.21),new P({color:1013358,roughness:.45}));r.position.set(0,.51,-2.86),n.add(r),Lr(n,"SHAHI SALON","KESHAV STUDIO \u2022 VIP CUTS",2.34,2.26,-2.75,"#0f172a","#f59e0b"),Lr(n,"STYLE CHART","1. BAHUBALI  2. FADE  3. KATORA",2.34,1.64,-2.75,"#1e293b","#38bdf8");let o=new P({color:14870768,metalness:.88,roughness:.16});zd(n,3.25,1.38,-.25,1.92,-2.7,0,o,512,256);let a=new g(new ve(.032,.032,.65,10),o);a.rotation.z=Math.PI/2,a.position.set(-2.5,1.62,-.88),n.add(a),zd(n,1.42,1.18,-2.14,1.62,-.78,1.04,o,384,320);let c=new g(new X(2.8,.08,.14),new De({color:16776171}));c.position.set(-.25,2.78,-2.7),n.add(c);let l=new Ft(16776171,3.2,9.5,1.3);l.position.set(-.25,2.65,-1.25),n.add(l);let h=new g(new X(3.6,.08,.22),new De({color:16708551}));h.position.set(0,3.85,1.2),n.add(h);let d=new P({color:1013358,roughness:.48}),f=new g(new X(6.4,1.2,.12),d);f.position.set(0,1.85,7.25),n.add(f);let E=new g(new X(2.6,.015,2.2),new P({color:1013358,roughness:.9}));E.position.set(-.55,.008,-.78),E.receiveShadow=!0,n.add(E);let p=new le;p.position.set(3.48,1.68,-2.55);let m=new g(new ve(.11,.11,.92,16),new P({color:16317180,roughness:.25}));p.add(m),[14427686,2450411,14427686].forEach((O,re)=>{let ee=new g(new Ve(.112,.028,8,18),new P({color:O,roughness:.3}));ee.rotation.x=Math.PI/2+.42,ee.position.y=-.26+re*.26,p.add(ee)});let M=new P({color:13948120,metalness:.85,roughness:.2});for(let O of[-.5,.5]){let re=new g(new ue(.125,12,10),M);re.position.y=O,p.add(re)}n.add(p),e.animatedProps.push({object:p,kind:"hazard",phase:0,speed:3.2});let u=new g(new X(.75,.72,.56),new P({color:16317180,roughness:.32}));u.position.set(-2.98,.36,-2.42),n.add(u);let T=new g(new ve(.28,.2,.18,16),new P({color:16777215,roughness:.22}));T.position.set(-2.98,.78,-2.38),n.add(T);let w=new g(new ve(.02,.02,.24,8),o);w.position.set(-2.98,.92,-2.58),n.add(w);let y=new g(new X(3.3,.08,.36),new P({color:7029795,roughness:.6}));y.position.set(-.25,1.02,-2.6),n.add(y),[14753096,959977,16096779,1096065,9133302].forEach((O,re)=>{let ee=new g(new ve(.055,.055,.22,10),new P({color:O,roughness:.3}));ee.position.set(-1.2+re*.48,1.17,-2.55),n.add(ee)});let b=new le;b.position.set(.96,0,-1.26);let v=new g(new X(.46,.8,.36),new P({color:1976635,roughness:.5}));v.position.y=.42,b.add(v);let R=new g(new X(.5,.05,.4),o);R.position.y=.84,b.add(R);let C=new g(new ve(.04,.052,.16,10),new P({color:959977,roughness:.3}));C.position.set(-.14,.94,.04),b.add(C);let _=new g(new X(.05,.05,.14),o);_.position.set(0,.89,.06),b.add(_),[16708551,14742270].forEach((O,re)=>{let ee=new g(new X(.2,.055,.22),new P({color:O,roughness:.85}));ee.position.set(.11,.895+re*.056,-.02),b.add(ee)}),n.add(b);let x=new le;x.position.set(-.44,0,-.78),x.rotation.y=.2;let I=new P({color:12131356,roughness:.42}),G=new g(new ve(.36,.4,.08,18),o);G.position.y=.04,x.add(G);let F=new g(new ve(.08,.1,.42,12),o);F.position.y=.25,x.add(F);let k=new g(new X(.76,.16,.72),I);k.position.y=.46,k.castShadow=!0,x.add(k);let q=new g(new X(.74,.76,.14),I);q.position.set(0,.84,-.32),q.rotation.x=-.14,q.castShadow=!0,x.add(q);for(let O of[-.41,.41]){let re=new g(new X(.08,.08,.62),o);re.position.set(O,.68,0),x.add(re)}let W=new g(new X(.46,.05,.22),o);W.position.set(0,.22,.48),x.add(W),n.add(x);let se=new g(new X(1.9,.42,.68),new P({color:2450411,roughness:.6}));se.position.set(1.76,.21,-1.68),se.castShadow=!0,n.add(se),e.spots.sofa={x:-.44,y:.28,z:-.66,rotY:.18},e.spots.counter={x:.34,y:0,z:-.96,rotY:-.36},e.spots.door={x:1.76,y:0,z:-1.45,rotY:-.35}}function Eg(n,e){let t=new g(new rt(14,14),new P({color:4927003,roughness:.68}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new P({color:7029795,roughness:.62});rs(n,{backColor:7029795,sideColor:5715482,trimColor:9584654,backZ:-2.9}),Lr(n,"SATYAMEVA JAYATE","KESHAV DISTRICT COURT",0,3.05,-2.76,"#451a03","#f59e0b");let s=new g(new X(3.4,1.25,1),i);s.position.set(0,.62,-1.9),s.castShadow=!0,n.add(s);let r=new g(new Ve(.32,.04,10,24),new P({color:16096779,metalness:.85,roughness:.2}));r.position.set(0,2.4,-2.76),n.add(r);let o=new g(new X(1.1,.92,.9),i);o.position.set(-.95,.46,-.55),o.castShadow=!0,n.add(o),e.spots.sofa={x:0,y:.42,z:-1.45,rotY:.08},e.spots.counter={x:-.95,y:.1,z:-.35,rotY:.38}}function gg(n,e){let t=new g(new rt(14,14),new P({color:14412542,roughness:.52}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t),rs(n,{backColor:16317180,sideColor:14870768,trimColor:165063,backZ:-2.9}),Lr(n,"CITY CLINIC","DR. DIAGNOSTICS \u2022 OPD 1",2.25,2.35,-2.75,"#0c4a6e","#38bdf8");let i=new De({color:15680580}),s=new g(new X(.22,.72,.05),i);s.position.set(0,2.35,-2.78),n.add(s);let r=new g(new X(.72,.22,.05),i);r.position.set(0,2.35,-2.78),n.add(r);let o=new g(new X(1.8,.52,.88),new P({color:959977,roughness:.6}));o.position.set(-.95,.26,-.88),o.castShadow=!0,n.add(o);let a=new g(new X(1.4,.75,.72),new P({color:6583435,roughness:.5}));a.position.set(.85,.38,-.85),a.castShadow=!0,n.add(a),e.spots.bed={x:-.95,y:.52,z:-.82,rotY:.32},e.spots.sofa={x:.85,y:0,z:-.45,rotY:-.35}}function Mg(n,e){let t=new g(new rt(14,14),new P({color:593188,roughness:.35,metalness:.3}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new De({color:3718648}),s=new g(new Ve(2.15,.06,12,48),i);s.rotation.x=Math.PI/2,s.position.set(0,.04,0),n.add(s),e.animatedProps.push({object:s,kind:"ring",phase:0,speed:.4});let r=new g(new Ve(2.7,.08,12,48),new De({color:11032055}));r.position.set(0,1.9,-2.5),n.add(r),e.animatedProps.push({object:r,kind:"portal",phase:.4,speed:.8});let o=new P({color:1976635,metalness:.55,roughness:.3});[-.95,.95].forEach(c=>{let l=new g(new ve(.38,.44,.82,16),o);l.position.set(c,.41,-.35),l.castShadow=!0,n.add(l)});let a=new Ji(3718648,8.5,16,Math.PI/5,.4);a.position.set(0,4.6,1.5),n.add(a),n.add(a.target),e.animatedProps.push({object:a,kind:"spotlight",phase:0,speed:1.5})}function yg(n,e){let t=new g(new rt(14,14),new P({color:7041664,roughness:.85}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new P({color:10105874,roughness:.82}),s=new P({color:16708551,roughness:.55}),r=new De({color:16638023});[-2.6,2.6].forEach(h=>{let d=new g(new X(3,2.2,.28),i);d.position.set(h,1.1,-2.4),d.castShadow=!0,n.add(d)}),[-1.08,1.08].forEach(h=>{let d=new g(new X(.38,2.55,.38),i);d.position.set(h,1.28,-2.35),d.castShadow=!0,n.add(d);let f=new g(new X(.46,.12,.46),s);f.position.set(h,2.58,-2.35),n.add(f);let E=new g(new ue(.11,10,8),r);E.position.set(h,2.74,-2.35),n.add(E)});let o=new le;o.position.set(-.92,0,-2.35);let a=new P({color:1976635,metalness:.65,roughness:.35});for(let h of[.35,1.85]){let d=new g(new X(1.84,.08,.08),a);d.position.set(.92,h,0),o.add(d)}for(let h=0;h<=7;h++){let d=new g(new ve(.025,.025,2.05,8),a);d.position.set(.08+h*.24,1.05,0),d.castShadow=!0,o.add(d)}let c=new g(new X(.14,.16,.08),new P({color:16096779,metalness:.85,roughness:.2}));c.position.set(1.72,1.12,.08),o.add(c),n.add(o),e.animatedProps.push({object:o,kind:"door",phase:.1,speed:.7});let l=new g(new ve(.09,.11,3.8,12),new P({color:4674921,metalness:.5,roughness:.5}));l.position.set(2.15,1.9,-1.6),n.add(l),Dr(n,-2.75,-1.25,1.05,1409085,.3,e),e.spots.door={x:0,y:0,z:-1.35,rotY:.1}}function xg(n,e){let t=new P({color:3875606,roughness:.72}),i=new P({color:6042653,roughness:.65}),s=new P({color:16041038,metalness:.85,roughness:.25}),r=new P({color:1920728,roughness:.45,metalness:.2}),o=new P({color:8330525,roughness:.82}),a=new g(new At(10,44),t);a.rotation.x=-Math.PI/2,a.receiveShadow=!0,n.add(a);let c=new g(new X(3.6,.02,2.2),o);c.position.set(0,.015,.1),c.receiveShadow=!0,n.add(c);for(let m of[-2.4,2.4]){let M=new g(new X(2,3.1,.45),i);M.position.set(m,1.55,-2.9),M.castShadow=!0,n.add(M);for(let u of[.85,1.65,2.45]){let T=new g(new X(1.75,.22,.48),s);T.position.set(m,u,-2.9),n.add(T)}}let l=new g(new ve(.42,.56,1.05,20),i);l.position.set(0,.525,-2.35),l.castShadow=!0,n.add(l);let h=new le;h.position.set(0,1.55,-2.35);let d=new g(new ue(.46,24,18),r);h.add(d);let f=new g(new Ve(.55,.032,10,42),s);h.add(f);let E=new g(new Ve(.51,.024,10,42),s);E.rotation.x=Math.PI/2,h.add(E),n.add(h),e.animatedProps.push({object:h,kind:"ring",phase:0,speed:.45});let p=new Ft(16639626,3.2,8,1.4);p.position.set(0,2.65,-1.65),n.add(p),e.ambientFireLights.push({light:p,baseIntensity:3.2,phase:.4})}function Tg(n,e,t){let i=new P({color:988970,roughness:.5,metalness:.25}),s=new P({color:1976635,roughness:.45,metalness:.35}),r=new De({color:t||"#38bdf8"}),o=new g(new At(10,44),i);o.rotation.x=-Math.PI/2,o.receiveShadow=!0,n.add(o);let a=new g(new Ve(2.3,.04,10,48),r);a.rotation.x=Math.PI/2,a.position.y=.02,n.add(a);let c=[[-3.6,-4.2,1.1,4.2],[-2.1,-4.6,1,5.1],[-.4,-5,1.25,5.8],[1.4,-4.6,1,4.8],[3.1,-4.2,1.15,4]];for(let[d,f,E,p]of c){let m=new g(new X(E,p,.9),s);m.position.set(d,p*.5,f),n.add(m);for(let M=1;M<p-.5;M+=.95){let u=new g(new X(E*.72,.14,.94),r);u.position.set(d,M,f),n.add(u)}}let l=new g(new Ve(1.8,.035,10,48),r);l.position.set(0,2.6,-3.1),n.add(l),e.animatedProps.push({object:l,kind:"ring",phase:.4,speed:.35});let h=new Ft(t||"#38bdf8",2.8,9,1.4);h.position.set(0,2.8,-1.8),n.add(h),e.ambientFireLights.push({light:h,baseIntensity:2.8,phase:.6})}function Vd(n,e,t,i,s){let{top:r,mid:o,bot:a,sunColor:c,sunIntensity:l,fogDensity:h}=QE(i,e.palette);n.fog=new rr(o,h);let d=new ue(28,32,20),f=new Qt({side:en,depthWrite:!1,uniforms:{uTop:{value:new ke(r)},uMid:{value:new ke(o)},uBot:{value:new ke(a)}},vertexShader:`
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBot;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y * 1.4 + 0.35, 0.0, 1.0);
        vec3 col = h < 0.5 ? mix(uBot, uMid, h * 2.0) : mix(uMid, uTop, (h - 0.5) * 2.0);
        gl_FragColor = vec4(col, 1.0);
      }
    `}),E=new g(d,f);n.add(E);let p=new gr(c,a,.85);n.add(p);let m=new Hs(c,l);m.position.set(2.8,5.2,3.8),m.castShadow=!0,m.shadow.mapSize.set(1024,1024),m.shadow.camera.near=.5,m.shadow.camera.far=16,m.shadow.camera.left=-4,m.shadow.camera.right=4,m.shadow.camera.top=4,m.shadow.camera.bottom=-4,m.shadow.bias=-8e-4,n.add(m);let M=new Hs(e.palette.secondaryHex,.65);M.position.set(-3,3.4,-3.5),n.add(M);let u=new le;n.add(u);let T={group:u,skyMaterial:f,keyLight:m,hemiLight:p,ambientFireLights:[],animatedProps:[],backdropTextures:s,spots:{},dynamicSpots:{}};if(e.sceneBlueprint)return wc(u,e.sceneBlueprint,T.dynamicSpots),T;if(s.length>0){let w=new g(new rt(14,14),new mr({opacity:.42}));w.rotation.x=-Math.PI/2,w.receiveShadow=!0,u.add(w);let y=!!e.stageLayout?.templateBackdrop,b=e.width/e.height,v=y?6.2:9.4,R=v*b,C=new g(new rt(R,v),new De({map:s[0],depthWrite:!1,fog:!1}));return C.position.set(0,y?1.32:2.15,y?-2.1:-4.8),u.add(C),T.backdropMesh=C,T}switch(t){case"Temple":jE(u,T);break;case"ForestAshram":eg(u,T);break;case"RiverGhat":tg(u,T);break;case"Cosmos":ng(u,T,e.palette.primaryHex);break;case"ComedyStage":ig(u,T);break;case"ChaiStall":sg(u,T);break;case"SkyGauntlet":lg(u,T,e.uniqueVariant??e.seed??0);break;case"TankArena":cg(u,T);break;case"DoorwaySet":hg(u,T,e.uniqueVariant??e.seed??0);break;case"Himalaya":rg(u,T);break;case"PalaceCourt":{let w=[e.title,e.leftCharacter?.name,e.rightCharacter?.name,...e.supportingCast.map(b=>b.name)].join(" "),y=/narasimha|narsimha|hiranyakashipu|prahlad|नरसिंह|नृसिंह|हिरण्यकशिपु|प्रह्लाद|खंभ|स्तंभ/i.test(w);og(u,T,y);break}case"Bedroom":dg(u,T);break;case"LivingRoom":ug(u,T);break;case"Kitchen":fg(u,T);break;case"SweetShop":pg(u,T);break;case"BarberShop":mg(u,T);break;case"Courtroom":Eg(u,T);break;case"DoctorClinic":gg(u,T);break;case"Classroom":wc(u,Ud(),T.dynamicSpots);break;case"QuizStudio":Mg(u,T);break;case"Archive":xg(u,T);break;case"ModernCity":Tg(u,T,e.palette.primaryHex);break;case"NeighborhoodGate":yg(u,T);break;default:ag(u,t,T,e.palette.primaryHex);break}return(t==="Temple"||t==="PalaceCourt"||t==="Himalaya"||t==="ForestAshram"||t==="RiverGhat"||t==="Cosmos")&&(T.trialProps=Fd(u)),t==="LivingRoom"&&(T.comedyGags=kd(u)),T}function Wd(n,e,t,i,s,r,o=!1,a="none",c=0,l=.5,h){for(let d of n.ambientFireLights)d.light.intensity=d.baseIntensity*(.86+.14*Math.sin(e*9.5+d.phase));for(let d of n.animatedProps)if(d.kind==="bell")d.object.rotation.z=Math.sin(e*d.speed+d.phase)*.16;else if(d.kind==="sway")d.object.rotation.z=Math.sin(e*d.speed+d.phase)*.035;else if(d.kind==="ring")d.object.rotation.z=e*d.speed+d.phase,d.object.rotation.y=Math.sin(e*.4+d.phase)*.25;else if(d.kind==="diya")d.object.scale.y=.85+.22*Math.sin(e*d.speed+d.phase),d.object.scale.x=.92+.12*Math.cos(e*d.speed*1.1+d.phase);else if(d.kind==="steam"){let f=(e*.55+d.phase)%1;d.object.position.y=(d.baseY??1.16)+f*.65,d.object.scale.setScalar(.75+f*1.15);let E=d.object.material;E.opacity=Math.sin(f*Math.PI)*.28}else if(d.kind==="spotlight"){let f=d.object;f.target.position.set(Math.sin(e*d.speed+d.phase)*1.1,.8,0),f.target.updateMatrixWorld()}else if(d.kind==="portal"){d.object.rotation.z=e*d.speed+d.phase;let f=.94+.08*Math.sin(e*3.8+d.phase);d.object.scale.setScalar(f)}else d.kind==="door"?d.object.rotation.y=.35+Math.sin(e*d.speed+d.phase)*.48:d.kind==="hazard"&&(d.object.rotation.y=e*d.speed+d.phase);if(n.poleStarGroup&&n.poleStarMat){let d=Math.max(0,Math.min(1,(t-.55)/.35));n.poleStarGroup.visible=d>.02,n.poleStarGroup.rotation.y=e*.8,n.poleStarMat.opacity=d*.28}if(n.stambhaWholeGroup&&n.stambhaBrokenGroup&&(n.stambhaWholeGroup.visible=!o,n.stambhaBrokenGroup.visible=o),n.stambhaFireLights){let d=o?3.8+Math.sin(e*14)*.55:0;n.stambhaFireLights.forEach(f=>{f.intensity=d})}if(n.trialProps&&Nd(n.trialProps,e,a,c,l),n.livingRoomTableGroup&&(n.livingRoomTableGroup.visible=!h?.hasFuneralShroud),n.comedyGags&&Od(n.comedyGags,e,h?.hasFuneralShroud??!1,h?.shroudOpen??!1,h?.hazardMode??"none",l),n.backdropMesh&&n.backdropTextures.length>0){let d=Math.max(0,i)%n.backdropTextures.length,f=n.backdropMesh.material;if(f.map!==n.backdropTextures[d]&&(f.map=n.backdropTextures[d],f.needsUpdate=!0),r?.templateBackdrop){let E=r.templateMotion==="AutoSmooth"?["GentleZoom","OrbitRound","ZoomOut","SlowPan","GentleRotate"][Math.max(0,i>=0?i:Math.floor(e/5.5))%5]:r.templateMotion;if(n.backdropMesh.rotation.z=0,n.backdropMesh.position.y=1.32,E==="GentleZoom"){let p=1+.06*(.5-.5*Math.cos(e*Math.PI*2/20));n.backdropMesh.scale.setScalar(p),n.backdropMesh.position.x=0}else if(E==="ZoomOut"){let p=1.1-.09*(.5-.5*Math.cos(e*Math.PI*2/20));n.backdropMesh.scale.setScalar(p),n.backdropMesh.position.x=0}else if(E==="SlowPan")n.backdropMesh.scale.setScalar(1.08),n.backdropMesh.position.x=Math.sin(e*Math.PI*2/32)*.16;else if(E==="OrbitRound"){let p=e*Math.PI*2/22;n.backdropMesh.scale.setScalar(1.1),n.backdropMesh.position.x=Math.sin(p)*.13,n.backdropMesh.position.y=1.32+(Math.sin(p+1.25)-Math.sin(1.25))*.055}else if(E==="GentleRotate"){let p=1.08+.03*(.5-.5*Math.cos(e*Math.PI*2/20));n.backdropMesh.scale.setScalar(p),n.backdropMesh.position.x=0,n.backdropMesh.rotation.z=.032*Math.sin(e*Math.PI*2/18)}else n.backdropMesh.scale.setScalar(1),n.backdropMesh.position.x=0}else{let E=s*s*(3-2*s);n.backdropMesh.scale.setScalar(1.04+.09*E),n.backdropMesh.position.x=(d%2===0?1:-1)*.14*(E-.5)}}}function Xd(n,e,t,i,s,r){let o=new le;n.add(o);let a=document.createElement("canvas");a.width=64,a.height=64;let c=a.getContext("2d"),l=c.createRadialGradient(32,32,2,32,32,30);l.addColorStop(0,"rgba(255,255,255,1)"),l.addColorStop(.35,"rgba(255,255,255,0.75)"),l.addColorStop(1,"rgba(255,255,255,0)"),c.fillStyle=l,c.fillRect(0,0,64,64);let h=new jt(a),d="upward";t==="ComedyBurst"||e==="ComedyStage"?d="star":e==="ForestAshram"?d="firefly":e==="Himalaya"?d="snow":(t==="DivineAura"||e==="PalaceCourt")&&(d="petal");let f=110,E=new Float32Array(f*3),p=new Float32Array(f*3),m=new Float32Array(f*3),M=new ke(i),u=new ke(s),T=new ke(16775126),w=(r^2654435769)>>>0,y=()=>(w=Math.imul(1664525,w)+1013904223>>>0,w/4294967296);for(let xe=0;xe<f;xe++){let N=(y()-.5)*6.2,Ue=y()*4.2,H=(y()-.5)*4.5-.4;E[xe*3]=N,E[xe*3+1]=Ue,E[xe*3+2]=H,m[xe*3]=y()*6.283,m[xe*3+1]=.4+y()*.9,m[xe*3+2]=N;let ae=xe%3===0?M:xe%3===1?u:T;p[xe*3]=ae.r,p[xe*3+1]=ae.g,p[xe*3+2]=ae.b}let b=new Ut;b.setAttribute("position",new $t(E,3)),b.setAttribute("color",new $t(p,3));let v=new Yi({size:d==="star"?.065:.12,map:h,vertexColors:!0,transparent:!0,opacity:d==="star"?.16:.78,blending:Wn,depthWrite:!1}),R=new Rs(b,v);d==="star"&&(R.visible=!1),o.add(R);let C=36,_=new Float32Array(C*3),x=new Ut;x.setAttribute("position",new $t(_,3));let I=new Yi({size:.16,map:h,color:16638023,transparent:!0,opacity:0,blending:Wn,depthWrite:!1}),G=new Rs(x,I);o.add(G);let F=[];if(e!=="ModernCity"&&d!=="star")for(let xe=0;xe<4;xe++){let N=new Qt({transparent:!0,depthWrite:!1,side:Tt,blending:Wn,uniforms:{uColor:{value:new ke(i)},uOpacity:{value:.08}},vertexShader:`
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewDir = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,fragmentShader:`
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float rim = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
            float vertFade = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
            gl_FragColor = vec4(uColor, uOpacity * rim * vertFade);
          }
        `}),Ue=new g(new $e(.85,7.2,20,1,!0),N);Ue.position.set(-1.6+xe*1.05,2.6,-1.9),Ue.rotation.z=-.32+xe*.1,o.add(Ue),F.push(Ue)}let k=[];for(let xe=0;xe<7;xe++){let N=new g(new ue(.036,10,8),new De({color:s,transparent:!0,opacity:0,blending:Wn,depthWrite:!1}));o.add(N),k.push(N)}let q=new le,W=new De({color:8246268,transparent:!0,opacity:.85});for(let xe=0;xe<3;xe++){let N=new le,Ue=.06+xe*.028,H=new g(new X(Ue*1.6,Ue*.35,Ue*.35),W);H.position.y=Ue*.7;let ae=new g(new X(Ue*1.8,Ue*.32,Ue*.35),W);ae.rotation.z=.72;let He=new g(new X(Ue*1.6,Ue*.35,Ue*.35),W);He.position.y=-Ue*.7,N.add(H,ae,He),q.add(N)}q.visible=!1,o.add(q);let se=new le,O=new De({color:16436245,side:Tt});for(let xe=0;xe<6;xe++){let N=xe/6*Math.PI*2,Ue=new g(new $e(.036,.16,4),O);Ue.position.set(Math.cos(N)*.22,Math.sin(N)*.22,0),Ue.rotation.z=N-Math.PI/2,se.add(Ue)}se.visible=!1,o.add(se);let re=new le,ee=new De({color:16638023});for(let xe=0;xe<3;xe++){let N=new g(new kt(.068,0),ee);re.add(N)}re.visible=!1,o.add(re);let be=new le,ce=new De({color:14870768,transparent:!0,opacity:.55});for(let xe=0;xe<4;xe++){let N=new g(new ue(.085,8,6),ce);be.add(N)}be.visible=!1,o.add(be);let fe=new le,$=new De({color:1120295,transparent:!0,opacity:.94});for(let xe=0;xe<12;xe++){let N=new g(new X(.068,.022,.024),$);fe.add(N)}fe.visible=!1,o.add(fe);let Ee=new le,Ae=new De({color:16708338,transparent:!0,opacity:.85}),ye=new De({color:15680580,transparent:!0,opacity:.92});for(let xe=0;xe<6;xe++){let N=new g(new ue(.065+xe%2*.022,8,6),xe%3===2?ye:Ae);Ee.add(N)}Ee.visible=!1,o.add(Ee);let J=new le,ge=new De({color:8246268,transparent:!0,opacity:.82});for(let xe=0;xe<10;xe++){let N=new g(new ue(.024,6,5),ge);J.add(N)}J.visible=!1,o.add(J);let j=new le,te=[16436245,16638023,3718648,16020150,4906624];for(let xe=0;xe<10;xe++){let N=new g(new kt(.062+xe%2*.025,0),new De({color:te[xe%te.length],transparent:!0,opacity:.94}));j.add(N)}j.visible=!1,o.add(j);let _e=new le,he=new De({color:13358561,transparent:!0,opacity:.72}),B=new De({color:15857145,transparent:!0,opacity:.78});for(let xe=0;xe<8;xe++){let N=new g(new ue(.095+xe%3*.028,8,6),xe%2===0?he:B);_e.add(N)}return _e.visible=!1,o.add(_e),{group:o,ambientPoints:R,ambientPositions:E,ambientSeeds:m,burstPoints:G,burstPositions:_,burstMat:I,streamDots:k,godRays:F,particleMode:d,sleepZGroup:q,shockBurstGroup:se,dizzyStarsGroup:re,dustGroup:be,hairCutGroup:fe,angrySteamGroup:Ee,sprayMistGroup:J,celebrateStarsGroup:j,brakeSmokeGroup:_e}}function Yd(n,e,t,i,s,r,o,a,c,l,h="none",d="none",f=0,E=0,p=!1,m="calm",M="calm",u=!1,T=null){let w=n.ambientPositions.length/3,y=n.particleMode==="snow"||n.particleMode==="petal"&&t>.6;for(let j=0;j<w;j++){let te=n.ambientSeeds[j*3],_e=n.ambientSeeds[j*3+1],he=n.ambientSeeds[j*3+2];if(n.particleMode==="firefly")n.ambientPositions[j*3]=he+Math.sin(e*.9*_e+te)*.45,n.ambientPositions[j*3+1]=.4+((j*.17+Math.sin(e*.65+te)*.6)%2.8+2.8)%2.8;else{let B=((e*.14*_e+te*.15)%1+1)%1;n.ambientPositions[j*3]=he+Math.sin(e*1.1+te)*.25,n.ambientPositions[j*3+1]=y?3.9-B*3.8:.15+B*3.8}}n.ambientPoints.geometry.attributes.position.needsUpdate=!0;for(let j=0;j<n.godRays.length;j++){let _e=n.godRays[j].material;_e.uniforms.uOpacity.value=.075+.04*Math.sin(e*.8+j*1.1)}let b=n.particleMode==="star",v=i==="Left"||i==="Right",R=i==="Left"?c:l;for(let j=0;j<n.streamDots.length;j++){let te=n.streamDots[j],_e=te.material;if(!v||b){_e.opacity=0;continue}let he=i==="Left"?s+.2:r-.2,B=i==="Left"?r-.2:s+.2,xe=(e*1.35+j/n.streamDots.length)%1;te.position.set(he+(B-he)*xe,1.38+Math.sin(xe*Math.PI)*.42+Math.sin(e*7+j)*.03,-.38+Math.cos(e*6+j)*.06),_e.color.set(R),_e.opacity=Math.sin(xe*Math.PI)*.22}if(v&&(b?p:(o==="laughing"||o==="surprised"||o==="proud"||p)&&(a<.4||p))){let j=Math.min(1,a/.4),te=i==="Left"?s:r;n.burstMat.color.setHex(o==="angry"?16347926:16638023);let _e=n.burstPositions.length/3;for(let he=0;he<_e;he++){let B=he/_e*Math.PI*2,xe=.68+j*.92;n.burstPositions[he*3]=te+Math.cos(B)*xe,n.burstPositions[he*3+1]=1.55+Math.sin(B)*xe*.85-j*.16,n.burstPositions[he*3+2]=b?-1.08:-.42}n.burstPoints.geometry.attributes.position.needsUpdate=!0,n.burstMat.opacity=(1-j*.82)*(b?.36:.45)}else n.burstMat.opacity=0;let _=h==="sleeping";if(_||d==="sleeping"){n.sleepZGroup.visible=!0;let j=_?s:r,te=(_?f:E)+.62,_e=_&&f>.25?-.78:-.35;n.sleepZGroup.children.forEach((he,B)=>{let xe=(e*.55+B*.33)%1;he.position.set(j+Math.sin(e*2.2+B)*.12+xe*.14,te+xe*.65,_e),he.rotation.z=Math.sin(e*1.8+B)*.22;let N=Math.sin(xe*Math.PI)*.85;he.scale.setScalar(Math.max(.01,N))})}else n.sleepZGroup.visible=!1;let I=u?0:i==="Right"?r:s,G=u?.04:i==="Right"?E:f,F=u?"corpseSnapUp":i==="Right"?d:h,k=b&&(u||p||(F==="shockedFall"||F==="wakingUp"||o==="surprised")&&a<.42),q=b&&(h==="punching"||h==="kicking"),W=b&&(d==="punching"||d==="kicking"),se=q?h:d,O=q||W?li(e,se).recoil:0;if(O>.08){let j=q?r:s,te=q?E:f;n.shockBurstGroup.visible=!0,n.shockBurstGroup.position.set(j+(q?-.28:.28),te+(se==="kicking"?.95:1.45),-.05),n.shockBurstGroup.rotation.z=e*3.1,n.shockBurstGroup.scale.setScalar(.45+O*.85)}else if(k){n.shockBurstGroup.visible=!0,n.shockBurstGroup.position.set(I,G+2.08,-.18),n.shockBurstGroup.rotation.z=e*2.2;let j=.88+.18*Math.sin(e*16);n.shockBurstGroup.scale.setScalar(j)}else n.shockBurstGroup.visible=!1;if(h==="slapForehead"||d==="slapForehead"||o==="confused"){n.dizzyStarsGroup.visible=!0;let j=d==="slapForehead"?r:h==="slapForehead"?s:I,te=(d==="slapForehead"?E:h==="slapForehead"?f:G)+1.82;n.dizzyStarsGroup.children.forEach((_e,he)=>{let B=e*4.5+he/3*Math.PI*2;_e.position.set(j+Math.cos(B)*.28,te+Math.sin(B*2)*.04,Math.sin(B)*.24),_e.rotation.y=e*5})}else n.dizzyStarsGroup.visible=!1;let ee=h==="walking"||h==="running";if(ee||(d==="walking"||d==="running")){n.dustGroup.visible=!0;let j=ee?s:r,te=(ee?f:E)+.06;n.dustGroup.children.forEach((_e,he)=>{let B=(e*(h==="running"||d==="running"?3.2:1.8)+he*.25)%1;_e.position.set(j-B*.35+(he%2===0?-.1:.1),te+B*.28,-.05),_e.scale.setScalar(Math.max(.01,Math.sin(B*Math.PI)*1.25))})}else n.dustGroup.visible=!1;let ce=h==="cutting";if(ce||d==="cutting"){n.hairCutGroup.visible=!0;let j=ce?r:s,te=(ce?E:f)+1.44,_e=-.6;n.hairCutGroup.children.forEach((he,B)=>{let xe=(e*2.25+B*.13)%1,N=(B%2===0?1:-1)*(.09+xe*.28);he.position.set(j+N+Math.sin(e*7+B)*.04,te-xe*1.12,_e+.08),he.rotation.set(e*6+B,B*.9,e*8),he.scale.setScalar(Math.max(.08,Math.sin(xe*Math.PI)*1.25))})}else n.hairCutGroup.visible=!1;let $=m==="angry",Ee=M==="angry";if($||Ee||u){n.angrySteamGroup.visible=!0;let j=u?0:Ee?r:s,te=(u?.06:Ee?E:f)+1.54,_e=u?-.06:Ee?-.68:-.58;n.angrySteamGroup.children.forEach((he,B)=>{let xe=B%2===0?-1:1,N=(e*2.4+Math.floor(B/2)*.34)%1;he.position.set(j+xe*(.24+N*.22),te+N*.36,_e),he.scale.setScalar(Math.max(.05,Math.sin(N*Math.PI)*.68))})}else n.angrySteamGroup.visible=!1;let Ae=h==="spraying";if(Ae||d==="spraying"){n.sprayMistGroup.visible=!0;let j=Ae?r:s,te=(Ae?E:f)+1.48,_e=Ae?s:r;n.sprayMistGroup.children.forEach((he,B)=>{let xe=(e*3.6+B*.1)%1,N=(B%5-2)*.055;he.position.set(_e+(j-_e)*(.35+xe*.65),te+N+Math.sin(xe*3)*.04,-.62),he.scale.setScalar(Math.max(.1,(1-xe*.4)*1.15))})}else n.sprayMistGroup.visible=!1;if(h==="celebrate"||d==="celebrate"||m==="proud"||M==="proud"||T==="tada"||T==="coin"){n.celebrateStarsGroup.visible=!0;let j=d==="celebrate"||M==="proud"?r:h==="celebrate"||m==="proud"?s:I,te=(d==="celebrate"||M==="proud"?E:h==="celebrate"||m==="proud"?f:G)+1.55;n.celebrateStarsGroup.children.forEach((_e,he)=>{let B=(e*1.9+he*.12)%1,xe=he/10*Math.PI*2+e*2.2,N=.24+B*.46;_e.position.set(j+Math.cos(xe)*N,te+Math.sin(xe)*.22+B*.44,-.46+Math.sin(xe)*.16),_e.rotation.set(e*4+he,e*5,he),_e.scale.setScalar(Math.max(.05,Math.sin(B*Math.PI)*1.25))})}else n.celebrateStarsGroup.visible=!1;if(h==="brakeStop"||d==="brakeStop"||h==="hazardTruck"||d==="hazardTruck"||T==="brake"){n.brakeSmokeGroup.visible=!0;let j=d==="brakeStop"||d==="hazardTruck"?r:h==="brakeStop"||h==="hazardTruck"?s:I,te=(d==="brakeStop"||d==="hazardTruck"?E:h==="brakeStop"||h==="hazardTruck"?f:G)+.12;n.brakeSmokeGroup.children.forEach((_e,he)=>{let B=(e*2.8+he*.14)%1,xe=he%2===0?-1:1;_e.position.set(j+xe*(.14+B*.62),te+B*.42,-.45+he%3*.08),_e.scale.setScalar(Math.max(.08,Math.sin(B*Math.PI)*1.55))})}else n.brakeSmokeGroup.visible=!1}function qd(n){let e=(n??"calm").trim().toLowerCase();return e==="laugh"||e==="laughing"||e==="excited"?"laughing":e==="smug"||e==="sarcastic"||e==="mischievous"||e==="deadpan"||e==="playful"?"smug":e==="scared"||e==="panicked"||e==="panic"||e==="nervous"||e==="terrified"?"scared":e==="surprised"||e==="shocked"||e==="gasp"?"surprised":e==="angry"||e==="shouting"||e==="determined"?"angry":e==="sad"||e==="worried"?"sad":e==="happy"||e==="loving"||e==="hopeful"||e==="relieved"?"happy":e==="proud"||e==="dramatic"?"proud":e==="confused"||e==="shy"?"confused":"calm"}function Zd(n){switch(n){case"CosmosSacred3D":return"Cosmos";case"HistoryChronicle3D":return"Archive";case"NeonCyberGrid3D":return"ModernCity";case"SereneNatureGlow":return"ForestAshram";case"ComedyStage3D":return"ComedyStage";default:return"Temple"}}function wg(n,e){let t=n.sceneRuns??[];if(t.length===0){let c=Math.max(0,Math.min(1,e/Math.max(1,n.durationSeconds))),l=Zd(n.theme);return n.hasCharacters&&n.turns.length>=5&&n.theme==="VedicTempleSunrise3D"&&(l=c<.34?"Temple":c<.68?"ForestAshram":"Cosmos"),{setting:l,timeOfDay:"Dawn",sceneIndex:0,startSeconds:0,localProgress:c}}let i=0;for(;i+1<t.length&&e>=t[i+1].startSeconds;)i++;let s=t[i],r=s.endSeconds>0?s.endSeconds:n.durationSeconds,o=Math.max(0,Math.min(1,(e-s.startSeconds)/Math.max(.5,r-s.startSeconds)));return{setting:s.setting==="Auto"?Zd(n.theme):s.setting,timeOfDay:s.timeOfDay==="Auto"?"Dawn":s.timeOfDay,sceneIndex:Math.max(0,s.sceneIndex),startSeconds:s.startSeconds,localProgress:o,activeCharacters:s.activeCharacters,characterEntryAt:s.characterEntryAt}}async function _g(n){let e=[];for(let t=0;t<n.backdropCount;t++){let i=await fetch(`/backdrop/${t}.rgba`);if(!i.ok)continue;let s=new Uint8Array(await i.arrayBuffer());if(s.byteLength!==n.width*n.height*4)continue;let r=new or(s,n.width,n.height,gn);r.flipY=!0,r.colorSpace=Ct,r.needsUpdate=!0,e.push(r)}return e}function Sg(n,e){let t=n.speechEnvelope;if(!t||t.length===0)return .35;let i=Math.max(0,Math.min(t.length-1,e));return t[i]??0}function vg(n,e){return n.turns.find(t=>!t.isTitleHook&&e>=t.startSeconds-.005&&e<=t.endSeconds+.005)}function Jd(n,e,t,i){if(t)return t;let s=n.turns.filter(r=>!r.isTitleHook);if(s.length!==0){if(e<s[0].startSeconds)return s[0].action==="sleeping"||s[0].action==="sitting"?s[0]:void 0;for(let r=s.length-1;r>=0;r--)if(s[r].endSeconds<=e){let o=s[r],a=r+1<s.length?s[r+1]:void 0;return a&&a.sceneBackdropCue!==o.sceneBackdropCue&&e>=a.startSeconds-.1?a:!o.sceneBackdropCue||o.sceneBackdropCue.startsWith(i)?o:void 0}}}function Kd(n,e){let t=e?1.55:2.55,i=(n.x-.5)*2*t,s=Math.max(0,(.72-n.y)*2.2);return{x:i,y:s,scale:Math.max(.5,Math.min(1.8,n.scale||1))}}function bg(n){n.traverse(e=>{let t=e;t.isReflector&&t.dispose&&t.dispose();let i=e;i.geometry&&i.geometry.dispose();let s=i.material;Array.isArray(s)?s.forEach(r=>r?.dispose()):s&&s.dispose()})}async function Rg(){try{let n=await fetch("/job.json");if(!n.ok)throw new Error(`Failed to load /job.json: ${n.status}`);let e=await n.json(),t=document.getElementById("stage");t.width=e.width,t.height=e.height;let i=new Da({canvas:t,antialias:!0,preserveDrawingBuffer:!0,powerPreference:"high-performance"});i.setSize(e.width,e.height,!1),i.setPixelRatio(1),i.shadowMap.enabled=!0,i.shadowMap.type=Fo,i.toneMapping=Yo,i.toneMappingExposure=1.08,i.outputColorSpace=Ct;let s=await _g(e),r=i.getContext(),o=e.width*e.height*4,a=new Uint8Array(o),c=e.height>e.width,l=Pd(e),h=null,d=null;if(e.showWatermark!==!1&&(e.footerLabel||e.isComedyMode)){let J=Math.round(Math.max(158,Math.min(212,e.width*.17))),ge=Math.round(J*.26),j=document.createElement("canvas");j.width=512,j.height=132;let te=j.getContext("2d");te.fillStyle="rgba(15, 23, 42, 0.78)",te.beginPath(),te.roundRect(6,6,500,120,26),te.fill(),te.strokeStyle="#f59e0b",te.lineWidth=4,te.stroke(),te.fillStyle="#f59e0b",te.beginPath(),te.arc(64,66,36,0,Math.PI*2),te.fill(),te.fillStyle="#0f172a",te.font="bold 34px sans-serif",te.textAlign="center",te.textBaseline="middle",te.fillText("KS",64,68);let _e=(e.footerLabel&&e.footerLabel.trim().length>0?e.footerLabel.trim():"KESHAV STUDIO").toUpperCase().slice(0,18);te.fillStyle="#f8fafc",te.font="bold 28px sans-serif",te.textAlign="left",te.fillText(_e,118,54),te.fillStyle="#fbbf24",te.font="600 18px sans-serif",te.fillText("ANIMSTUDIO 3D",118,90);let he=new jt(j);he.colorSpace=Ct;let B=new De({map:he,transparent:!0,depthTest:!1,depthWrite:!1}),xe=new g(new rt(J,ge),B),N=c?18:22,Ue=c?62:16;xe.position.set(e.width-J*.5-N,e.height-ge*.5-Ue,0),h=new Xi,h.add(xe),d=new Ki(0,e.width,e.height,0,-10,10),i.autoClear=!1}let f=null,E=null,p=new Xi,m=null,M=null,u=null,T=null,w=[],y=c?-.6:-1.05,b=c?.6:1.05,v=0,R=(J,ge)=>{p&&bg(p);let j=new Xi,te=Vd(j,e,J,ge,s),_e=Xd(j,J,e.vfxStyle,e.palette.primaryHex,e.palette.secondaryHex,e.seed),he=null,B=null,xe=[];if(e.hasCharacters&&e.leftCharacter&&e.rightCharacter){let N=e.stageLayout?.left,Ue=e.stageLayout?.right,H=N?Kd(N,c):{x:y,y:v,scale:1},ae=Ue?Kd(Ue,c):{x:b,y:v,scale:1},He=.12,L=.12,S=.42,z=-.42;if(J==="BarberShop"&&!e.stageLayout?.templateBackdrop&&te.spots.sofa&&te.spots.counter){let Be=/नाई|barber|salon|amrendra|अमरेंद्र|stylist|कटिंग मास्टर|हेयर/i.test(e.leftCharacter.name??""),de=/नाई|barber|salon|amrendra|अमरेंद्र|stylist|कटिंग मास्टर|हेयर/i.test(e.rightCharacter.name??""),Ke=Be&&!de,Te=te.spots.counter,Le=te.spots.sofa;H=Ke?{x:Te.x,y:Te.y,scale:1}:{x:Le.x,y:Le.y,scale:1},ae=Ke?{x:Le.x,y:Le.y,scale:1}:{x:Te.x,y:Te.y,scale:1},He=Ke?Te.z:Le.z,L=Ke?Le.z:Te.z,S=Ke?Te.rotY??-.92:Le.rotY??.22,z=Ke?Le.rotY??.22:Te.rotY??-.92}let oe=H.x<=ae.x?1:-1;he=Ba(e.leftCharacter,e.palette.speakerAHex,J,oe,0),he.root.position.set(H.x,H.y,He),he.root.rotation.y=S,he.root.scale.setScalar(H.scale),j.add(he.root),B=Ba(e.rightCharacter,e.palette.speakerBHex,J,-oe,1.7),B.root.position.set(ae.x,ae.y,L),B.root.rotation.y=z,B.root.scale.setScalar(ae.scale),j.add(B.root);let me=J==="BarberShop"?c?e.supportingCast.length===1?[.78]:e.supportingCast.length===2?[.68,-1.22]:[.68,-1.22,1.08,-1.48,.34]:e.supportingCast.length===1?[1.76]:e.supportingCast.length===2?[1.38,2.12]:e.supportingCast.length===3?[1.14,1.72,2.3]:[.92,1.4,1.88,2.36,.48]:e.supportingCast.length===1?[0]:e.supportingCast.length===2?[-.48,.48]:e.supportingCast.length===3?[0,-.68,.68]:[-.36,.36,-.96,.96,0],pe=J==="BarberShop"?c?-1.62:-1.48:-.86,We=[-.66,.66,0,-1.26,1.26];xe=e.supportingCast.slice(0,16).map((Be,de)=>{let Ke=de>=5&&J!=="BarberShop",Te=Ke?We[de-5]??(de%2===0?-1:1)*(.9+.42*Math.floor((de-5)/2)):me[de]??(de%2===0?-1:1)*(.6+.42*Math.floor(de/2)),Le=Ba(Be,e.palette.secondaryHex,J,Te<=0?1:-1,3.1+de*1.4),Je=Ke?-.82:de>=3?-.34:0;return Le.root.position.set(Te,v+(J==="BarberShop"?.36:Ke?.09:.05),pe+Je),Le.root.scale.setScalar(Ke?.66:de>=3?.72:.76),j.add(Le.root),Le})}p=j,m=te,M=_e,u=he,T=B,w=xe,f=J,E=ge},C=e.turns.find(J=>!J.isTitleHook&&J.action==="cutting")??e.turns.find(J=>!J.isTitleHook&&J.listenerAction==="cutting"),_=e.turns.find(J=>!J.isTitleHook&&(J.action==="removingTowel"||/तौलिया तो हटा|तौलिया हटा|remove towel/i.test(J.text??""))),x=e.turns.find(J=>!J.isTitleHook&&(J.action==="lookInMirror"||J.action==="removingTowel"||/टकला|कटोरा|मैदान साफ़|चाँद|चांद|शीशे में|mirror/i.test(J.text??""))),I=C?C.endSeconds:9999,G=_?_.startSeconds:9999,F=x?x.startSeconds+.08:Math.max(I+2.5,e.durationSeconds*.56),k=e.turns.find(J=>!J.isTitleHook&&(J.action==="pillarBurst"||J.action==="lapSubdue"||J.action==="lapSubdued"||J.listenerAction==="lapSubdue"||J.listenerAction==="lapSubdued")),q=k?k.startSeconds:Number.POSITIVE_INFINITY,W=e.turns.filter(J=>!J.isTitleHook&&(J.action==="lapSubdue"||J.action==="lapSubdued"||J.listenerAction==="lapSubdue"||J.listenerAction==="lapSubdued")),se=W.length>0?W[0].startSeconds:Number.POSITIVE_INFINITY,O=W.length>0?W[W.length-1].endSeconds:-1,re=e.turns.some(J=>J.action==="lyingShroud"||J.listenerAction==="lyingShroud"||J.action==="corpseSnapUp"||J.listenerAction==="corpseSnapUp"),ee=e.turns.find(J=>J.action==="corpseSnapUp"||J.listenerAction==="corpseSnapUp"),be=ee?ee.startSeconds:Number.POSITIVE_INFINITY,ce=-1,fe=-2,$=Ld(l),Ee=Math.max(1,e.totalFrames),Ae=Math.max(0,Math.min(Ee,e.startFrame??0)),ye=Math.max(Ae,Math.min(Ee,e.endFrame??Ee));for(let J=Ae;J<ye;J++){let ge=J/e.fps,j=Math.max(0,Math.min(1,ge/Math.max(1,e.durationSeconds))),te=wg(e,ge),_e=te.setting!==f||te.timeOfDay!==E;_e&&R(te.setting,te.timeOfDay);let he=vg(e,ge),B=Jd(e,ge,he,te.setting),xe=!he&&e.turns.some(ne=>ne.isTitleHook&&ge>=ne.startSeconds&&ge<=ne.endSeconds)&&ge<(e.turns.find(ne=>!ne.isTitleHook)?.startSeconds??99),N=he?he.index:-1,Ue=N!==ce,H=Object.keys(m?.dynamicSpots??{}).length>0,ae=(he??Jd(e,ge,he,te.setting))?.index??-1,He=H&&ae!==fe;ce=N;let L=Sg(e,J),S=qd((he??B)?.emotion),z=(he??B)?.action||"none",oe=(he??B)?.listenerAction||"none",me=(he??B)?.speakerProp??null,pe=(he??B)?.listenerProp??null,We=(he??B)?.cameraShot||"auto",Be=(he??B)?.stageTarget||"default",de=he??B,Ke=de?Math.max(.2,de.endSeconds-de.startSeconds):1,Te=de?Math.max(0,Math.min(1,(ge-de.startSeconds)/Ke)):0,Le=de?w.findIndex(ne=>ne.name.toLowerCase()===de.speakerName.toLowerCase()):-1,Je=Le<0&&!!he&&he.slot==="Left",je=Le<0&&!!he&&he.slot==="Right",Oe=Le<0&&de?.slot==="Left"?"Left":Le<0&&de?.slot==="Right"?"Right":"Narrator",Pe=de?.slot,we=u,Ie=T,U=Pe==="Left"?z:Pe==="Right"?oe:"none",Me=Pe==="Right"?z:Pe==="Left"?oe:"none";if(te.setting==="PalaceCourt"&&(U==="dancing"||Me==="dancing"||U==="sufiSpin"||Me==="sufiSpin"||U==="adaab"||Me==="adaab")){let qe=U==="dancing"||U==="adaab"||U==="sufiSpin"?U:Me;U==="none"&&(U=qe),Me==="none"&&(Me=qe)}let Z=ge>=q-.04,K=z==="pillarBurst"||oe==="pillarBurst",Se=z==="lapSubdue"||z==="lapSubdued"||oe==="lapSubdue"||oe==="lapSubdued"||!K&&z!=="blessing"&&ge>=se-.04&&ge<=O+.04,Ce=z==="serpentAttack"||oe==="serpentAttack"?"serpentAttack":z==="elephantCharge"||oe==="elephantCharge"?"elephantCharge":z==="fireTrial"||oe==="fireTrial"?"fireTrial":z==="cliffRescue"||oe==="cliffRescue"?"cliffRescue":"none",Ne=ge>=be-.04,ot=pc(z),ft=ot!=="none"?ot:pc(oe),it=(ne,qe)=>{if(!ne)return qe;if(Se){if(ne.isNarasimha)return"lapSubdue";if(ne.isAsuraKing)return"lapSubdued";if(ne.role==="ChildDevotee")return"praying"}else if(K){if(ne.isNarasimha)return"pillarBurst";if(ne.isAsuraKing)return"shockedFall";if(ne.role==="ChildDevotee")return"praying"}else if(Z&&!Se&&!K){if(ne.isNarasimha)return"blessing";if(ne.role==="ChildDevotee"&&(qe==="none"||qe==="praying"))return"praying"}else{if(Ce==="fireTrial"&&ne.role==="ChildDevotee")return"fireTrial";if(Ce==="cliffRescue"&&ne.role==="ChildDevotee")return"cliffRescue"}return qe};U=it(we,U),Me=it(Ie,Me);let Dt=de?.characterActions??{};we&&Pe!=="Left"&&Dt[we.name]&&(U=Dt[we.name]),Ie&&Pe!=="Right"&&Dt[Ie.name]&&(Me=Dt[Ie.name]);let Xt=Pe==="Left"?me:Pe==="Right"?pe:null,an=Pe==="Right"?me:Pe==="Left"?pe:null,Hi=/नाई|barber|salon|amrendra|अमरेंद्र|stylist|कटिंग मास्टर|हेयर/i.test(we?.name??""),Mn=/नाई|barber|salon|amrendra|अमरेंद्र|stylist|कटिंग मास्टर|हेयर/i.test(Ie?.name??""),dn=Hi&&!Mn?"Left":Mn?"Right":Be==="barberStand"&&Pe==="Left"?"Left":"Right";te.setting==="BarberShop"&&(dn==="Left"?(Xt||(Xt="scissors"),(an==="scissors"||an==="comb")&&(an="cape"),(U==="lookInMirror"||Me==="lookInMirror")&&(Me="lookInMirror",U==="lookInMirror"&&(U="pointing"))):(an||(an="scissors"),(Xt==="scissors"||Xt==="comb")&&(Xt="cape"),(U==="lookInMirror"||Me==="lookInMirror")&&(U="lookInMirror",Me==="lookInMirror"&&(Me="pointing"))));let ci=(ne,qe,dt,Et,gt)=>{let zt=m?.dynamicSpots??{},Zt=ne==="Left"?e.leftCharacter:e.rightCharacter,pn=Zt?.name??"",st=pn&&de?.characterSpots?.[pn]||(dt?de?.speakerSpot:de?.listenerSpot)||Zt?.defaultSpot||"";if(st==="hidden"||st==="outside")return{x:99,y:-99,z:99,rotY:0,seated:!1,showCape:!1};if(st&&zt[st]){let Vt=zt[st];return{x:Vt.x,y:Vt.y??0,z:Vt.z,rotY:Vt.rotY??gt,seated:Vt.pose==="sitting"||qe==="sitting"||qe==="placingBook",showCape:!1}}let wt=v;if(e.stageLayout?.templateBackdrop)return{x:Et,y:wt,z:.12,rotY:gt,seated:!1,showCape:!1};let Ze=m?.spots??{},mt=dt?Be:"default";if(te.setting==="BarberShop"){if(ne===dn)return{x:Ze.counter?.x??-.22,y:wt,z:Ze.counter?.z??-.92,rotY:Ze.counter?.rotY??-.92,seated:!1,showCape:!1};if(Ze.sofa){let vt=qe!=="removingTowel"&&ge<G-.1,Lt=qe==="lookInMirror"||z==="lookInMirror"||oe==="lookInMirror",yn=Te<.45?-.64+Math.sin(Te*Math.PI*2.2)*.22:.28;return{x:Ze.sofa.x,y:Ze.sofa.y,z:Ze.sofa.z,rotY:Lt?yn:Ze.sofa.rotY??.22,seated:!0,showCape:vt}}}if(te.setting==="Courtroom"){if(mt==="judgeBench"&&Ze.sofa)return{x:Ze.sofa.x,y:Ze.sofa.y,z:Ze.sofa.z,rotY:Ze.sofa.rotY??.08,seated:!0,showCape:!1};if(mt==="witnessStand"&&Ze.counter)return{x:Ze.counter.x,y:Ze.counter.y,z:Ze.counter.z,rotY:Ze.counter.rotY??.38,seated:!1,showCape:!1}}if(te.setting==="DoctorClinic"){if(mt==="doctorDesk"&&Ze.sofa)return{x:Ze.sofa.x,y:Ze.sofa.y,z:Ze.sofa.z,rotY:Ze.sofa.rotY??-.35,seated:!1,showCape:!1};if(mt==="patientBed"&&Ze.bed)return{x:Ze.bed.x+.15,y:.32,z:-.32,rotY:.32,seated:!0,showCape:!1}}if(qe==="sleeping"&&Ze.bed)return{x:Ze.bed.x,y:Ze.bed.y,z:Ze.bed.z,rotY:Ze.bed.rotY??gt,seated:!1,showCape:!1};if(mt==="bed"&&(qe==="wakingUp"||qe==="sitting")&&Ze.bed)return{x:Ze.bed.x+.28,y:.34,z:-.05,rotY:.35,seated:!0,showCape:!1};if((qe==="sitting"||mt==="sofa")&&Ze.sofa)return{x:Ze.sofa.x,y:Ze.sofa.y,z:Ze.sofa.z,rotY:Ze.sofa.rotY??gt,seated:!0,showCape:!1};if((mt==="counter"||qe==="eating"||qe==="stirring")&&Ze.counter)return ne==="Left"?{x:Ze.counter.x,y:Ze.counter.y,z:Ze.counter.z,rotY:Ze.counter.rotY??.3,seated:!1,showCape:!1}:{x:Math.max(.55,Ze.counter.x+.96),y:Ze.counter.y,z:-.22,rotY:-.48,seated:!1,showCape:!1};if(te.setting==="Kitchen"||te.setting==="SweetShop")return ne==="Left"?{x:Ze.counter?.x??-.45,y:wt,z:-.52,rotY:.34,seated:!1,showCape:!1}:{x:.6,y:wt,z:-.18,rotY:-.46,seated:!1,showCape:!1};if(qe==="walking"||qe==="running"){let Vt=Te<.85?Math.min(1,Te/.85):1,vt=Vt*Vt*(3-2*Vt),Lt=mt==="door"&&Ze.door?Ze.door.x:Et*1.45,yn=mt==="door"&&Ze.door?Ze.door.z:-.35,vn=mt==="center"?Et*.45:Et,as=.22,Oa=Lt+(vn-Lt)*vt,ls=yn+(as-yn)*vt,Br=vn-Lt,Jn=Math.abs(Br)>.05?Math.atan2(Br,as-yn)*.65:gt;return{x:Oa,y:wt,z:ls,rotY:Jn,seated:!1,showCape:!1}}return qe==="lapSubdue"?{x:-.04,y:.04,z:.08,rotY:.06,seated:!1,showCape:!1}:qe==="lapSubdued"?{x:-.04,y:.04,z:.08,rotY:0,seated:!1,showCape:!1}:qe==="pillarBurst"?{x:0,y:.04,z:-.04,rotY:.04,seated:!1,showCape:!1}:Se?{x:c?.72:1.18,y:wt,z:.16,rotY:-.58,seated:!1,showCape:!1}:te.setting==="LivingRoom"&&re?{x:ne==="Left"?c?-.78:-1.16:c?.78:1.16,y:wt,z:-.36,rotY:ne==="Left"?.44:-.44,seated:!1,showCape:!1}:mt==="center"||dt&&qe==="pointing"?{x:Et*.84,y:wt,z:.18,rotY:gt*.78,seated:!1,showCape:!1}:{x:Et,y:wt,z:.12,rotY:gt,seated:!1,showCape:!1}},Kt=1-Math.exp(-(e.isComedyMode?13.5:8.5)/Math.max(1,e.fps)),Hn=!1,Zn=!1;if(we&&!e.stageLayout?.templateBackdrop){let ne=ci("Left",U,Pe==="Left",y,.42);Hn=ne.seated,Zn=ne.showCape;let qe=_e||He||Ue&&(U==="sleeping"||U==="sitting"||ne.seated)?1:Kt;we.root.position.x+=(ne.x-we.root.position.x)*qe,we.root.position.y+=(ne.y-we.root.position.y)*qe,we.root.position.z+=(ne.z-we.root.position.z)*qe,we.root.rotation.y+=(ne.rotY-we.root.rotation.y)*qe}let un=!1,hi=!1;if(Ie&&!e.stageLayout?.templateBackdrop){let ne=ci("Right",Me,Pe==="Right",b,-.42);un=ne.seated,hi=ne.showCape;let qe=_e||He||Ue&&(Me==="sleeping"||Me==="sitting"||ne.seated)?1:Kt;Ie.root.position.x+=(ne.x-Ie.root.position.x)*qe,Ie.root.position.y+=(ne.y-Ie.root.position.y)*qe,Ie.root.position.z+=(ne.z-Ie.root.position.z)*qe,Ie.root.rotation.y+=(ne.rotY-Ie.root.rotation.y)*qe}let Pi=we?we.root.position.x:y,Pn=Ie?Ie.root.position.x:b,Ii=we?we.root.position.y:v,Di=Ie?Ie.root.position.y:v,os=de?.listenerEmotion?qd(de.listenerEmotion):"calm",Li=(ne,qe,dt)=>ne==="lapSubdue"||ne==="pillarBurst"?"angry":ne==="lapSubdued"?"surprised":qe?S:ne==="brakeStop"?"scared":ne==="celebrate"?"proud":ne==="lookInMirror"||ne==="shockedFall"?"surprised":dt&&os!=="calm"?os:"calm",In=Li(U,Je,je),A=Li(Me,je,Je),Y=e.turns.find(ne=>!ne.isTitleHook),ie=de&&!de.isTitleHook?de:Y,Q=ie?.slot,V=Q==="Left"?ie?.speakerGlasses??null:Q==="Right"?ie?.listenerGlasses??null:null,Re=Q==="Right"?ie?.speakerGlasses??null:Q==="Left"?ie?.listenerGlasses??null:null,Fe=te.setting!=="BarberShop"?0:ge>=F||U==="lookInMirror"||Me==="lookInMirror"?2:C&&ge>=C.startSeconds?1:0,Xe=dn==="Left"?0:Fe,Ye=dn==="Right"?0:Fe,nt=!e.isComedyMode&&!e.stageLayout?.templateBackdrop&&(e.sceneRuns?.length??0)>1;if(we){let ne=we.name&&de?.characterSpots?.[we.name]||(Pe==="Left"?de?.speakerSpot:de?.listenerSpot)||e.leftCharacter?.defaultSpot||"";we.root.visible=ne!=="hidden"&&ne!=="outside",we.root.rotation.z=ne==="door_exit"?Math.min(1,Te*1.4)*Math.PI:0,Ga(we,ge,Je,L,In,xe,U,Te,_e,Xt,Hn,Zn,V,Xe)}if(Ie){let ne=Ie.name&&de?.characterSpots?.[Ie.name]||(Pe==="Right"?de?.speakerSpot:de?.listenerSpot)||e.rightCharacter?.defaultSpot||"";Ie.root.visible=ne!=="hidden"&&ne!=="outside",Ie.root.rotation.z=ne==="door_exit"?Math.min(1,Te*1.4)*Math.PI:0,Ga(Ie,ge,je,L,A,xe,Me,Te,_e,an,un,hi,Re,Ye)}w.forEach((ne,qe)=>{let dt=qe===Le,Et=!nt&&te.setting==="LivingRoom"&&re&&qe===0,gt=!nt&&te.setting==="LivingRoom"&&re&&qe===1,zt=m?.dynamicSpots??{},Zt=e.supportingCast[qe],pn=ne.name&&de?.characterSpots?.[ne.name]||Zt?.defaultSpot||"",st=pn?zt[pn]:void 0,wt=!1;if(pn==="hidden"||pn==="outside")ne.root.visible=!1;else if(st){ne.root.visible=!0;let vn=_e||He?1:Kt;ne.root.position.x+=(st.x-ne.root.position.x)*vn,ne.root.position.y+=((st.y??0)-ne.root.position.y)*vn,ne.root.position.z+=(st.z-ne.root.position.z)*vn,ne.root.rotation.y+=((st.rotY??Math.PI)-ne.root.rotation.y)*vn,ne.root.rotation.z=pn==="door_exit"?Math.min(1,Te*1.4)*Math.PI:0,ne.root.scale.setScalar(1),wt=st.pose==="sitting"}else if(Et)Ne?(ne.root.position.x+=(0-ne.root.position.x)*Math.max(Kt,.55),ne.root.position.y+=(.02-ne.root.position.y)*Math.max(Kt,.55),ne.root.position.z=.25,ne.root.rotation.y+=(0-ne.root.rotation.y)*Math.max(Kt,.55)):(ne.root.position.set(.68,.14,.25),ne.root.rotation.y=Math.PI*.5),ne.root.scale.setScalar(.92);else if(gt)ne.root.position.set(.02,.38,-1.24),ne.root.rotation.y=.05,ne.root.scale.setScalar(.84);else if(Se&&ne.isNarasimha)ne.root.position.set(-.04,.04,.08),ne.root.rotation.y=.06,ne.root.scale.setScalar(1);else if(Se&&ne.isAsuraKing)ne.root.position.set(-.04,.04,.08),ne.root.rotation.y=0,ne.root.scale.setScalar(1);else if(K&&ne.isNarasimha)ne.root.position.set(0,.04,-.04),ne.root.rotation.y=.04,ne.root.scale.setScalar(1);else if(!nt)if(te.setting==="BarberShop")ne.root.position.z=-1.52,ne.root.position.y=dt?.34:.3,ne.root.scale.setScalar(dt?.8:.76);else if(te.setting==="PalaceCourt"){let vn=qe%2===0?-1:1,as=Math.floor(qe/2);ne.root.position.x=vn*(1.82+as*.72),ne.root.position.z=-.68-as*.44,ne.root.position.y=0,ne.root.scale.setScalar(.94)}else ne.root.position.z=dt?-.35:-.82,ne.root.scale.setScalar(dt?.94:.88);let Ze=U==="dancing"||Me==="dancing"||U==="adaab"||U==="sufiSpin",mt=dt?void 0:de?.characterActions?.[ne.name],Vt=mt||(Et?Ne?"corpseSnapUp":"lyingShroud":gt?Ne?"shockedFall":"sitting":dt?z:Ze&&te.setting==="PalaceCourt"?U==="dancing"||U==="adaab"||U==="sufiSpin"?U:Me:z==="punching"||z==="kicking"?"shockedFall":wt?"sitting":"none"),vt=it(ne,Vt),Lt=Et?Ne||j>.54?"angry":"happy":gt?Ne?"surprised":dt?S:"sad":vt==="lapSubdue"||vt==="pillarBurst"?"angry":vt==="lapSubdued"?"surprised":vt==="blessing"?"proud":dt?S:S==="angry"||S==="surprised"?"surprised":S==="laughing"?"laughing":"calm",yn=dt&&te.setting!=="BarberShop"?me:null;wt=wt||te.setting==="BarberShop"||gt&&!Ne,Ga(ne,ge,dt,L,Lt,!1,vt,Te,_e,yn,wt,!1,null,0)});let tt=Pi,Qe=Pn,lt=Oe,pt=Oe==="Left"?Ii+(we?.headY??1.4):Oe==="Right"?Di+(Ie?.headY??1.4):1.38;if(nt){let ne=e.sceneRuns?.[1]?.activeCharacters?.slice(0,2)??[we?.name,Ie?.name].filter(st=>!!st),qe=(te.activeCharacters?.length??0)>0?te.activeCharacters:ne,dt=te.characterEntryAt??{},Et=st=>{let wt=st.name;if((K||Se)&&(st.isNarasimha||st.isAsuraKing))return q;if(Ce!=="none"&&(st.role==="ChildDevotee"||Ce==="fireTrial"&&st.isHolika)||Z&&!Se&&!K&&(st.isNarasimha||st.role==="ChildDevotee")&&qe.some(vt=>/प्रह्लाद|prahlad|नरसिंह|नृसिंह|narasimha|narsimha/i.test(vt)))return te.startSeconds;let Ze=qe.find(vt=>vt.toLowerCase()===wt.toLowerCase()),mt=!!he&&he.speakerName.toLowerCase()===wt.toLowerCase();return!Ze&&!mt?null:Object.entries(dt).find(([vt])=>vt.toLowerCase()===wt.toLowerCase())?.[1]??te.startSeconds},gt=[...we?[we]:[],...Ie?[Ie]:[],...w],zt=[];for(let st of gt){let wt=Et(st),Ze=wt!==null&&ge>=wt-.04;st.root.visible=Ze,Ze&&wt!==null&&zt.push({rig:st,entryAt:wt})}let Zt=zt.length,pn=c?.56:.88;if(zt.forEach(({rig:st,entryAt:wt},Ze)=>{let mt=0,Vt=0,vt=.14,Lt=0;if(Se)st.isNarasimha?(mt=-.04,Vt=.04,vt=.08,Lt=.06):st.isAsuraKing?(mt=-.04,Vt=.04,vt=.08,Lt=0):(mt=c?.72:1.18,Vt=0,vt=.16,Lt=-.58);else if(K&&st.isNarasimha)mt=0,Vt=.04,vt=-.04,Lt=.04;else if(Ce==="elephantCharge")st.role==="ChildDevotee"?(mt=c?.62:.96,vt=.16,Lt=-.35):(mt=c?-.78:-1.52,vt=-.24,Lt=.45);else if(Ce==="fireTrial")st.role==="ChildDevotee"?(mt=.42,vt=.24,Lt=-.25):st.isHolika?(mt=-.42,vt=.2,Lt=.25):(mt=-1.38,vt=.05,Lt=.48);else if(Zt===1)mt=0,vt=.16,Lt=.12;else if(Zt===2)mt=Ze===0?-pn:pn,vt=.16,Lt=Ze===0?.42:-.42;else if(Zt===3)mt=[-pn*1.15,.04,pn*1.15][Ze],vt=Ze===1?-.18:.16,Lt=mt<-.1?.44:mt>.1?-.44:.08;else{let Jn=Math.min(Zt,5),za=pn*(c?1.3:1.5);if(Ze<Jn){let Gr=Jn===1?.5:Ze/(Jn-1);mt=-za+2*za*Gr,vt=.16-.22*Math.abs(Gr-.5)*2}else{let Gr=Zt-Jn,$d=Ze-Jn,_c=2*za/Math.max(1,Jn-1);mt=-(Math.max(0,Gr-1)*_c)/2+$d*_c,vt=-.62}Lt=mt<-.1?.38:mt>.1?-.38:.06}let yn=Math.max(0,ge-wt),vn=yn<.72?Math.sin(yn/.72*Math.PI*.5):1,Oa=!Se&&!K&&st.role==="Divine"&&wt>te.startSeconds+.25&&yn<.9?(1-vn)*.85:0,ls=_e||yn<.06?1:Se?Math.max(Kt,.55):Kt;st.root.position.x+=(mt-st.root.position.x)*ls,st.root.position.y+=(Vt+Oa-st.root.position.y)*ls,st.root.position.z+=(vt-st.root.position.z)*ls,st.root.rotation.y+=(Lt-st.root.rotation.y)*ls;let Br=yn<.55?.78+.22*vn:1;st.root.scale.setScalar(Br)}),Se||K)tt=-.55,Qe=.55,lt="Narrator",pt=1.48;else if(zt.length>0){tt=Math.min(...zt.map(wt=>wt.rig.root.position.x)),Qe=Math.max(...zt.map(wt=>wt.rig.root.position.x));let st=de?zt.find(wt=>wt.rig.name.toLowerCase()===de.speakerName.toLowerCase())?.rig:void 0;st?(lt=st.root.position.x<=.05?"Left":"Right",pt=st.root.position.y+st.headY):(lt="Narrator",pt=zt[0].rig.root.position.y+zt[0].rig.headY)}}let It=re&&(z==="corpseSnapUp"||Ne&&Le===0);if(It&&w[0]&&(pt=w[0].root.position.y+w[0].headY),m){let ne=[we,Ie,...w].find(dt=>!!dt&&dt.role==="ChildDevotee"),qe=ne?ne.root.position.x:0;Wd(m,ge,j,te.sceneIndex,te.localProgress,e.stageLayout,Z,Ce,qe,Te,{hasFuneralShroud:re,shroudOpen:Ne,hazardMode:ft})}let Ht=!!e.memeCues?.some(ne=>ge>=ne.startSeconds-.05&&ge<=ne.startSeconds+Math.min(.75,ne.seconds));M&&Yd(M,ge,j,lt,tt,Qe,S,Te,e.palette.primaryHex,e.palette.secondaryHex,U,Me,Ii,Di,Ht,In,A,It,de?.sfxCue??null);let Mt=Se?"lapSubdue":K?"pillarBurst":It?"corpseSnapUp":Ce!=="none"?Ce:z,et=m,Ot=M,St=!!et&&Object.keys(et.dynamicSpots).length>0,fn=de?de.index:-1,di=fn!==fe;fe=fn;let nn=!1;if(St){Ot&&(Ot.group.visible=!1);let ne=[...we?[we]:[],...Ie?[Ie]:[],...w].filter(Et=>Et.root.visible),qe=Et=>Et?ne.find(gt=>gt.name.toLowerCase()===Et.trim().toLowerCase()):void 0,dt=qe(de?.speakerName)??(lt==="Left"?we:lt==="Right"?Ie:null)??ne[0];if(dt){let Et=qe(de?.listenerName)??ne.find(zt=>zt!==dt),gt=e.sceneBlueprint?.room;Gd(l,$,e,{shot:xe?"wideEstablishing":Ht?"crashPunch":We,speaker:dt,listener:Et,everyone:ne,aspect:e.width/e.height,scene:p,room:{halfWidth:(gt?.width??9.6)/2,halfDepth:(gt?.depth??8.4)/2,height:gt?.height??3.6},turnLocal:Te,cut:di||_e}),nn=!0}}nn||Id(l,e,ge,j,lt,tt,Qe,S,xe,Ht?"crashPunch":We,Mt,Ue||_e,Te,pt,te.setting),h&&d?(i.clear(),i.render(p,l.camera),i.clearDepth(),i.render(h,d)):i.render(p,l.camera),r.readPixels(0,0,e.width,e.height,r.RGBA,r.UNSIGNED_BYTE,a);let ui=await fetch(`/frame/${J}`,{method:"POST",headers:{"Content-Type":"application/octet-stream"},body:a});if(!ui.ok)throw new Error(`Frame ${J} upload failed: ${ui.status}`)}await fetch("/done",{method:"POST"}),document.title="DONE"}catch(n){let e=n instanceof Error?n.stack||n.message:String(n);await fetch("/error",{method:"POST",body:e}).catch(()=>{}),document.title="ERROR"}}Rg();})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2025 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
