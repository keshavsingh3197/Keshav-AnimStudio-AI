"use strict";(()=>{var nh=0,Cl=1,ih=2;var Al=1,No=2,Zn=3,ai=0,cn=1,vt=2,hi=0,ki=1,Jn=2,Hl=3,Pl=4,sh=5,_i=100,rh=101,oh=102,ah=103,lh=104,ch=200,hh=201,dh=202,uh=203,lo=204,co=205,fh=206,ph=207,mh=208,Eh=209,gh=210,Mh=211,yh=212,xh=213,Th=214,ko=0,Oo=1,zo=2,Oi=3,Vo=4,Wo=5,Xo=6,Yo=7,Il=0,wh=1,_h=2,di=0,Sh=1,vh=2,bh=3,qo=4,Rh=5,Ch=6,Ah=7;var Dl=300,$i=301,Qi=302,Zo=303,Jo=304,Tr=306,li=1e3,wi=1001,ho=1002,yn=1003,Hh=1004;var wr=1005;var Fn=1006,Ko=1007;var Ai=1008;var Kn=1009,Ll=1010,Bl=1011,Is=1012,$o=1013,Hi=1014,$n=1015,Pi=1016,Qo=1017,jo=1018,Ds=1020,Gl=35902,Ul=1021,Fl=1022,Tn=1023,Nl=1024,kl=1025,_s=1026,Ls=1027,Ol=1028,ea=1029,zl=1030,ta=1031;var na=1033,_r=33776,Sr=33777,vr=33778,br=33779,ia=35840,sa=35841,ra=35842,oa=35843,aa=36196,la=37492,ca=37496,ha=37808,da=37809,ua=37810,fa=37811,pa=37812,ma=37813,Ea=37814,ga=37815,Ma=37816,ya=37817,xa=37818,Ta=37819,wa=37820,_a=37821,Rr=36492,Sa=36494,va=36495,Vl=36283,ba=36284,Ra=36285,Ca=36286;var $s=2300,uo=2301,ao=2302,El=2400,gl=2401,Ml=2402;var Ph=3200,Ih=3201;var Wl=0,Dh=1,ui="",Gt="srgb",zi="srgb-linear",Qs="linear",It="srgb";var Ni=7680;var yl=519,Lh=512,Bh=513,Gh=514,Xl=515,Uh=516,Fh=517,Nh=518,kh=519,xl=35044;var Yl="300 es",Wn=2e3,js=2001;var ci=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){let i=this._listeners;return i===void 0?!1:i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){let i=this._listeners;if(i===void 0)return;let s=i[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let i=t[e.type];if(i!==void 0){e.target=this;let s=i.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}},un=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],bc=1234567,qs=Math.PI/180,Vi=180/Math.PI;function Bs(){let n=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(un[n&255]+un[n>>8&255]+un[n>>16&255]+un[n>>24&255]+"-"+un[e&255]+un[e>>8&255]+"-"+un[e>>16&15|64]+un[e>>24&255]+"-"+un[t&63|128]+un[t>>8&255]+"-"+un[t>>16&255]+un[t>>24&255]+un[i&255]+un[i>>8&255]+un[i>>16&255]+un[i>>24&255]).toLowerCase()}function mt(n,e,t){return Math.max(e,Math.min(t,n))}function ql(n,e){return(n%e+e)%e}function nu(n,e,t,i,s){return i+(n-e)*(s-i)/(t-e)}function iu(n,e,t){return n!==e?(t-n)/(e-n):0}function Zs(n,e,t){return(1-t)*n+t*e}function su(n,e,t,i){return Zs(n,e,1-Math.exp(-t*i))}function ru(n,e=1){return e-Math.abs(ql(n,e*2)-e)}function ou(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*(3-2*n))}function au(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*n*(n*(n*6-15)+10))}function lu(n,e){return n+Math.floor(Math.random()*(e-n+1))}function cu(n,e){return n+Math.random()*(e-n)}function hu(n){return n*(.5-Math.random())}function du(n){n!==void 0&&(bc=n);let e=bc+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function uu(n){return n*qs}function fu(n){return n*Vi}function pu(n){return(n&n-1)===0&&n!==0}function mu(n){return Math.pow(2,Math.ceil(Math.log(n)/Math.LN2))}function Eu(n){return Math.pow(2,Math.floor(Math.log(n)/Math.LN2))}function gu(n,e,t,i,s){let r=Math.cos,o=Math.sin,a=r(t/2),l=o(t/2),c=r((e+i)/2),h=o((e+i)/2),d=r((e-i)/2),m=o((e-i)/2),p=r((i-e)/2),u=o((i-e)/2);switch(s){case"XYX":n.set(a*h,l*d,l*m,a*c);break;case"YZY":n.set(l*m,a*h,l*d,a*c);break;case"ZXZ":n.set(l*d,l*m,a*h,a*c);break;case"XZX":n.set(a*h,l*u,l*p,a*c);break;case"YXY":n.set(l*p,a*h,l*u,a*c);break;case"ZYZ":n.set(l*u,l*p,a*h,a*c);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function Ts(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return n/4294967295;case Uint16Array:return n/65535;case Uint8Array:return n/255;case Int32Array:return Math.max(n/2147483647,-1);case Int16Array:return Math.max(n/32767,-1);case Int8Array:return Math.max(n/127,-1);default:throw new Error("Invalid component type.")}}function mn(n,e){switch(e.constructor){case Float32Array:return n;case Uint32Array:return Math.round(n*4294967295);case Uint16Array:return Math.round(n*65535);case Uint8Array:return Math.round(n*255);case Int32Array:return Math.round(n*2147483647);case Int16Array:return Math.round(n*32767);case Int8Array:return Math.round(n*127);default:throw new Error("Invalid component type.")}}var Gs={DEG2RAD:qs,RAD2DEG:Vi,generateUUID:Bs,clamp:mt,euclideanModulo:ql,mapLinear:nu,inverseLerp:iu,lerp:Zs,damp:su,pingpong:ru,smoothstep:ou,smootherstep:au,randInt:lu,randFloat:cu,randFloatSpread:hu,seededRandom:du,degToRad:uu,radToDeg:fu,isPowerOfTwo:pu,ceilPowerOfTwo:mu,floorPowerOfTwo:Eu,setQuaternionFromProperEuler:gu,normalize:mn,denormalize:Ts},Fe=class n{constructor(e=0,t=0){n.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,i=this.y,s=e.elements;return this.x=s[0]*t+s[3]*i+s[6],this.y=s[1]*t+s[4]*i+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=mt(this.x,e.x,t.x),this.y=mt(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=mt(this.x,e,t),this.y=mt(this.y,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(mt(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(mt(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let i=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*i-o*s+e.x,this.y=r*s+o*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},dt=class n{constructor(e,t,i,s,r,o,a,l,c){n.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,s,r,o,a,l,c)}set(e,t,i,s,r,o,a,l,c){let h=this.elements;return h[0]=e,h[1]=s,h[2]=a,h[3]=t,h[4]=r,h[5]=l,h[6]=i,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,s=t.elements,r=this.elements,o=i[0],a=i[3],l=i[6],c=i[1],h=i[4],d=i[7],m=i[2],p=i[5],u=i[8],f=s[0],M=s[3],E=s[6],_=s[1],T=s[4],x=s[7],v=s[2],b=s[5],R=s[8];return r[0]=o*f+a*_+l*v,r[3]=o*M+a*T+l*b,r[6]=o*E+a*x+l*R,r[1]=c*f+h*_+d*v,r[4]=c*M+h*T+d*b,r[7]=c*E+h*x+d*R,r[2]=m*f+p*_+u*v,r[5]=m*M+p*T+u*b,r[8]=m*E+p*x+u*R,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8];return t*o*h-t*a*c-i*r*h+i*a*l+s*r*c-s*o*l}invert(){let e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],d=h*o-a*c,m=a*l-h*r,p=c*r-o*l,u=t*d+i*m+s*p;if(u===0)return this.set(0,0,0,0,0,0,0,0,0);let f=1/u;return e[0]=d*f,e[1]=(s*c-h*i)*f,e[2]=(a*i-s*o)*f,e[3]=m*f,e[4]=(h*t-s*l)*f,e[5]=(s*r-a*t)*f,e[6]=p*f,e[7]=(i*l-c*t)*f,e[8]=(o*t-i*r)*f,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,s,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(i*l,i*c,-i*(l*o+c*a)+o+e,-s*c,s*l,-s*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return this.premultiply(Wa.makeScale(e,t)),this}rotate(e){return this.premultiply(Wa.makeRotation(-e)),this}translate(e,t){return this.premultiply(Wa.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,i=e.elements;for(let s=0;s<9;s++)if(t[s]!==i[s])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Wa=new dt;function Zl(n){for(let e=n.length-1;e>=0;--e)if(n[e]>=65535)return!0;return!1}function er(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function Oh(){let n=er("canvas");return n.style.display="block",n}var Rc={};function Cr(n){n in Rc||(Rc[n]=!0,console.warn(n))}function zh(n,e,t){return new Promise(function(i,s){function r(){switch(n.clientWaitSync(e,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:s();break;case n.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:i()}}setTimeout(r,t)})}function Vh(n){let e=n.elements;e[2]=.5*e[2]+.5*e[3],e[6]=.5*e[6]+.5*e[7],e[10]=.5*e[10]+.5*e[11],e[14]=.5*e[14]+.5*e[15]}function Wh(n){let e=n.elements;e[11]===-1?(e[10]=-e[10]-1,e[14]=-e[14]):(e[10]=-e[10],e[14]=-e[14]+1)}var Cc=new dt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ac=new dt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Mu(){let n={enabled:!0,workingColorSpace:zi,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===It&&(s.r=oi(s.r),s.g=oi(s.g),s.b=oi(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===It&&(s.r=ws(s.r),s.g=ws(s.g),s.b=ws(s.b))),s},fromWorkingColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},toWorkingColorSpace:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===ui?Qs:this.spaces[s].transfer},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[zi]:{primaries:e,whitePoint:i,transfer:Qs,toXYZ:Cc,fromXYZ:Ac,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:Gt},outputColorSpaceConfig:{drawingBufferColorSpace:Gt}},[Gt]:{primaries:e,whitePoint:i,transfer:It,toXYZ:Cc,fromXYZ:Ac,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:Gt}}}),n}var Ct=Mu();function oi(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function ws(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var cs,fo=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let i;if(e instanceof HTMLCanvasElement)i=e;else{cs===void 0&&(cs=er("canvas")),cs.width=e.width,cs.height=e.height;let s=cs.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),i=cs}return i.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=er("canvas");t.width=e.width,t.height=e.height;let i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);let s=i.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=oi(r[o]/255)*255;return i.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(oi(t[i]/255)*255):t[i]=oi(t[i]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},yu=0,Ss=class{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:yu++}),this.uuid=Bs(),this.data=e,this.dataReady=!0,this.version=0}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(Xa(s[o].image)):r.push(Xa(s[o]))}else r=Xa(s);i.url=r}return t||(e.images[this.uuid]=i),i}};function Xa(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?fo.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var xu=0,En=class n extends ci{constructor(e=n.DEFAULT_IMAGE,t=n.DEFAULT_MAPPING,i=wi,s=wi,r=Fn,o=Ai,a=Tn,l=Kn,c=n.DEFAULT_ANISOTROPY,h=ui){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:xu++}),this.uuid=Bs(),this.name="",this.source=new Ss(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Fe(0,0),this.repeat=new Fe(1,1),this.center=new Fe(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new dt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Dl)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case li:e.x=e.x-Math.floor(e.x);break;case wi:e.x=e.x<0?0:1;break;case ho:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case li:e.y=e.y-Math.floor(e.y);break;case wi:e.y=e.y<0?0:1;break;case ho:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};En.DEFAULT_IMAGE=null;En.DEFAULT_MAPPING=Dl;En.DEFAULT_ANISOTROPY=1;var Pt=class n{constructor(e=0,t=0,i=0,s=1){n.prototype.isVector4=!0,this.x=e,this.y=t,this.z=i,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,s){return this.x=e,this.y=t,this.z=i,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,i=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*i+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*i+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*i+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*i+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,i,s,r,l=e.elements,c=l[0],h=l[4],d=l[8],m=l[1],p=l[5],u=l[9],f=l[2],M=l[6],E=l[10];if(Math.abs(h-m)<.01&&Math.abs(d-f)<.01&&Math.abs(u-M)<.01){if(Math.abs(h+m)<.1&&Math.abs(d+f)<.1&&Math.abs(u+M)<.1&&Math.abs(c+p+E-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let T=(c+1)/2,x=(p+1)/2,v=(E+1)/2,b=(h+m)/4,R=(d+f)/4,C=(u+M)/4;return T>x&&T>v?T<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(T),s=b/i,r=R/i):x>v?x<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(x),i=b/s,r=C/s):v<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(v),i=R/r,s=C/r),this.set(i,s,r,t),this}let _=Math.sqrt((M-u)*(M-u)+(d-f)*(d-f)+(m-h)*(m-h));return Math.abs(_)<.001&&(_=1),this.x=(M-u)/_,this.y=(d-f)/_,this.z=(m-h)/_,this.w=Math.acos((c+p+E-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=mt(this.x,e.x,t.x),this.y=mt(this.y,e.y,t.y),this.z=mt(this.z,e.z,t.z),this.w=mt(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=mt(this.x,e,t),this.y=mt(this.y,e,t),this.z=mt(this.z,e,t),this.w=mt(this.w,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(mt(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},po=class extends ci{constructor(e=1,t=1,i={}){super(),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=1,this.scissor=new Pt(0,0,e,t),this.scissorTest=!1,this.viewport=new Pt(0,0,e,t);let s={width:e,height:t,depth:1};i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Fn,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},i);let r=new En(s,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace);r.flipY=!1,r.generateMipmaps=i.generateMipmaps,r.internalFormat=i.internalFormat,this.textures=[];let o=i.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this._depthTexture=i.depthTexture,this.samples=i.samples}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,i=1){if(this.width!==e||this.height!==t||this.depth!==i){this.width=e,this.height=t,this.depth=i;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=e,this.textures[s].image.height=t,this.textures[s].image.depth=i;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,i=e.textures.length;t<i;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let s=Object.assign({},e.textures[t].image);this.textures[t].source=new Ss(s)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},Pn=class extends po{constructor(e=1,t=1,i={}){super(e,t,i),this.isWebGLRenderTarget=!0}},tr=class extends En{constructor(e=null,t=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:i,depth:s},this.magFilter=yn,this.minFilter=yn,this.wrapR=wi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var mo=class extends En{constructor(e=null,t=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:i,depth:s},this.magFilter=yn,this.minFilter=yn,this.wrapR=wi,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Zt=class{constructor(e=0,t=0,i=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=s}static slerpFlat(e,t,i,s,r,o,a){let l=i[s+0],c=i[s+1],h=i[s+2],d=i[s+3],m=r[o+0],p=r[o+1],u=r[o+2],f=r[o+3];if(a===0){e[t+0]=l,e[t+1]=c,e[t+2]=h,e[t+3]=d;return}if(a===1){e[t+0]=m,e[t+1]=p,e[t+2]=u,e[t+3]=f;return}if(d!==f||l!==m||c!==p||h!==u){let M=1-a,E=l*m+c*p+h*u+d*f,_=E>=0?1:-1,T=1-E*E;if(T>Number.EPSILON){let v=Math.sqrt(T),b=Math.atan2(v,E*_);M=Math.sin(M*b)/v,a=Math.sin(a*b)/v}let x=a*_;if(l=l*M+m*x,c=c*M+p*x,h=h*M+u*x,d=d*M+f*x,M===1-a){let v=1/Math.sqrt(l*l+c*c+h*h+d*d);l*=v,c*=v,h*=v,d*=v}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=d}static multiplyQuaternionsFlat(e,t,i,s,r,o){let a=i[s],l=i[s+1],c=i[s+2],h=i[s+3],d=r[o],m=r[o+1],p=r[o+2],u=r[o+3];return e[t]=a*u+h*d+l*p-c*m,e[t+1]=l*u+h*m+c*d-a*p,e[t+2]=c*u+h*p+a*m-l*d,e[t+3]=h*u-a*d-l*m-c*p,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,s){return this._x=e,this._y=t,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let i=e._x,s=e._y,r=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(i/2),h=a(s/2),d=a(r/2),m=l(i/2),p=l(s/2),u=l(r/2);switch(o){case"XYZ":this._x=m*h*d+c*p*u,this._y=c*p*d-m*h*u,this._z=c*h*u+m*p*d,this._w=c*h*d-m*p*u;break;case"YXZ":this._x=m*h*d+c*p*u,this._y=c*p*d-m*h*u,this._z=c*h*u-m*p*d,this._w=c*h*d+m*p*u;break;case"ZXY":this._x=m*h*d-c*p*u,this._y=c*p*d+m*h*u,this._z=c*h*u+m*p*d,this._w=c*h*d-m*p*u;break;case"ZYX":this._x=m*h*d-c*p*u,this._y=c*p*d+m*h*u,this._z=c*h*u-m*p*d,this._w=c*h*d+m*p*u;break;case"YZX":this._x=m*h*d+c*p*u,this._y=c*p*d+m*h*u,this._z=c*h*u-m*p*d,this._w=c*h*d-m*p*u;break;case"XZY":this._x=m*h*d-c*p*u,this._y=c*p*d-m*h*u,this._z=c*h*u+m*p*d,this._w=c*h*d+m*p*u;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let i=t/2,s=Math.sin(i);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,i=t[0],s=t[4],r=t[8],o=t[1],a=t[5],l=t[9],c=t[2],h=t[6],d=t[10],m=i+a+d;if(m>0){let p=.5/Math.sqrt(m+1);this._w=.25/p,this._x=(h-l)*p,this._y=(r-c)*p,this._z=(o-s)*p}else if(i>a&&i>d){let p=2*Math.sqrt(1+i-a-d);this._w=(h-l)/p,this._x=.25*p,this._y=(s+o)/p,this._z=(r+c)/p}else if(a>d){let p=2*Math.sqrt(1+a-i-d);this._w=(r-c)/p,this._x=(s+o)/p,this._y=.25*p,this._z=(l+h)/p}else{let p=2*Math.sqrt(1+d-i-a);this._w=(o-s)/p,this._x=(r+c)/p,this._y=(l+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<Number.EPSILON?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(mt(this.dot(e),-1,1)))}rotateTowards(e,t){let i=this.angleTo(e);if(i===0)return this;let s=Math.min(1,t/i);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let i=e._x,s=e._y,r=e._z,o=e._w,a=t._x,l=t._y,c=t._z,h=t._w;return this._x=i*h+o*a+s*c-r*l,this._y=s*h+o*l+r*a-i*c,this._z=r*h+o*c+i*l-s*a,this._w=o*h-i*a-s*l-r*c,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);let i=this._x,s=this._y,r=this._z,o=this._w,a=o*e._w+i*e._x+s*e._y+r*e._z;if(a<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,a=-a):this.copy(e),a>=1)return this._w=o,this._x=i,this._y=s,this._z=r,this;let l=1-a*a;if(l<=Number.EPSILON){let p=1-t;return this._w=p*o+t*this._w,this._x=p*i+t*this._x,this._y=p*s+t*this._y,this._z=p*r+t*this._z,this.normalize(),this}let c=Math.sqrt(l),h=Math.atan2(c,a),d=Math.sin((1-t)*h)/c,m=Math.sin(t*h)/c;return this._w=o*d+this._w*m,this._x=i*d+this._x*m,this._y=s*d+this._y*m,this._z=r*d+this._z*m,this._onChangeCallback(),this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),i=Math.random(),s=Math.sqrt(1-i),r=Math.sqrt(i);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},D=class n{constructor(e=0,t=0,i=0){n.prototype.isVector3=!0,this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Hc.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Hc.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,i=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*i+r[6]*s,this.y=r[1]*t+r[4]*i+r[7]*s,this.z=r[2]*t+r[5]*i+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,i=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*i+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*i+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*i+r[10]*s+r[14])*o,this}applyQuaternion(e){let t=this.x,i=this.y,s=this.z,r=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*s-a*i),h=2*(a*t-r*s),d=2*(r*i-o*t);return this.x=t+l*c+o*d-a*h,this.y=i+l*h+a*c-r*d,this.z=s+l*d+r*h-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,i=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*i+r[8]*s,this.y=r[1]*t+r[5]*i+r[9]*s,this.z=r[2]*t+r[6]*i+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=mt(this.x,e.x,t.x),this.y=mt(this.y,e.y,t.y),this.z=mt(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=mt(this.x,e,t),this.y=mt(this.y,e,t),this.z=mt(this.z,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(mt(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let i=e.x,s=e.y,r=e.z,o=t.x,a=t.y,l=t.z;return this.x=s*l-r*a,this.y=r*o-i*l,this.z=i*a-s*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return Ya.copy(this).projectOnVector(e),this.sub(Ya)}reflect(e){return this.sub(Ya.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(mt(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y,s=this.z-e.z;return t*t+i*i+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){let s=Math.sin(t)*e;return this.x=s*Math.sin(i),this.y=Math.cos(t)*e,this.z=s*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,i=Math.sqrt(1-t*t);return this.x=i*Math.cos(e),this.y=t,this.z=i*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Ya=new D,Hc=new Zt,Xn=class{constructor(e=new D(1/0,1/0,1/0),t=new D(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(Bn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(Bn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let i=Bn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let i=e.geometry;if(i!==void 0){let r=i.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,Bn):Bn.fromBufferAttribute(r,o),Bn.applyMatrix4(e.matrixWorld),this.expandByPoint(Bn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Fr.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Fr.copy(i.boundingBox)),Fr.applyMatrix4(e.matrixWorld),this.union(Fr)}let s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Bn),Bn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Os),Nr.subVectors(this.max,Os),hs.subVectors(e.a,Os),ds.subVectors(e.b,Os),us.subVectors(e.c,Os),mi.subVectors(ds,hs),Ei.subVectors(us,ds),Bi.subVectors(hs,us);let t=[0,-mi.z,mi.y,0,-Ei.z,Ei.y,0,-Bi.z,Bi.y,mi.z,0,-mi.x,Ei.z,0,-Ei.x,Bi.z,0,-Bi.x,-mi.y,mi.x,0,-Ei.y,Ei.x,0,-Bi.y,Bi.x,0];return!qa(t,hs,ds,us,Nr)||(t=[1,0,0,0,1,0,0,0,1],!qa(t,hs,ds,us,Nr))?!1:(kr.crossVectors(mi,Ei),t=[kr.x,kr.y,kr.z],qa(t,hs,ds,us,Nr))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Bn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Bn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(ti[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ti[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ti[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ti[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ti[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ti[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ti[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ti[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ti),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}},ti=[new D,new D,new D,new D,new D,new D,new D,new D],Bn=new D,Fr=new Xn,hs=new D,ds=new D,us=new D,mi=new D,Ei=new D,Bi=new D,Os=new D,Nr=new D,kr=new D,Gi=new D;function qa(n,e,t,i,s){for(let r=0,o=n.length-3;r<=o;r+=3){Gi.fromArray(n,r);let a=s.x*Math.abs(Gi.x)+s.y*Math.abs(Gi.y)+s.z*Math.abs(Gi.z),l=e.dot(Gi),c=t.dot(Gi),h=i.dot(Gi);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}var Tu=new Xn,zs=new D,Za=new D,Yn=class{constructor(e=new D,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let i=this.center;t!==void 0?i.copy(t):Tu.setFromPoints(e).getCenter(i);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,i.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;zs.subVectors(e,this.center);let t=zs.lengthSq();if(t>this.radius*this.radius){let i=Math.sqrt(t),s=(i-this.radius)*.5;this.center.addScaledVector(zs,s/i),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Za.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(zs.copy(e.center).add(Za)),this.expandByPoint(zs.copy(e.center).sub(Za))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}},ni=new D,Ja=new D,Or=new D,gi=new D,Ka=new D,zr=new D,$a=new D,Wi=class{constructor(e=new D,t=new D(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ni)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let i=t.dot(this.direction);return i<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=ni.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ni.copy(this.origin).addScaledVector(this.direction,t),ni.distanceToSquared(e))}distanceSqToSegment(e,t,i,s){Ja.copy(e).add(t).multiplyScalar(.5),Or.copy(t).sub(e).normalize(),gi.copy(this.origin).sub(Ja);let r=e.distanceTo(t)*.5,o=-this.direction.dot(Or),a=gi.dot(this.direction),l=-gi.dot(Or),c=gi.lengthSq(),h=Math.abs(1-o*o),d,m,p,u;if(h>0)if(d=o*l-a,m=o*a-l,u=r*h,d>=0)if(m>=-u)if(m<=u){let f=1/h;d*=f,m*=f,p=d*(d+o*m+2*a)+m*(o*d+m+2*l)+c}else m=r,d=Math.max(0,-(o*m+a)),p=-d*d+m*(m+2*l)+c;else m=-r,d=Math.max(0,-(o*m+a)),p=-d*d+m*(m+2*l)+c;else m<=-u?(d=Math.max(0,-(-o*r+a)),m=d>0?-r:Math.min(Math.max(-r,-l),r),p=-d*d+m*(m+2*l)+c):m<=u?(d=0,m=Math.min(Math.max(-r,-l),r),p=m*(m+2*l)+c):(d=Math.max(0,-(o*r+a)),m=d>0?r:Math.min(Math.max(-r,-l),r),p=-d*d+m*(m+2*l)+c);else m=o>0?-r:r,d=Math.max(0,-(o*m+a)),p=-d*d+m*(m+2*l)+c;return i&&i.copy(this.origin).addScaledVector(this.direction,d),s&&s.copy(Ja).addScaledVector(Or,m),p}intersectSphere(e,t){ni.subVectors(e.center,this.origin);let i=ni.dot(this.direction),s=ni.dot(ni)-i*i,r=e.radius*e.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=i-o,l=i+o;return l<0?null:a<0?this.at(l,t):this.at(a,t)}intersectsSphere(e){return this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(e.normal)+e.constant)/t;return i>=0?i:null}intersectPlane(e,t){let i=this.distanceToPlane(e);return i===null?null:this.at(i,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let i,s,r,o,a,l,c=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,m=this.origin;return c>=0?(i=(e.min.x-m.x)*c,s=(e.max.x-m.x)*c):(i=(e.max.x-m.x)*c,s=(e.min.x-m.x)*c),h>=0?(r=(e.min.y-m.y)*h,o=(e.max.y-m.y)*h):(r=(e.max.y-m.y)*h,o=(e.min.y-m.y)*h),i>o||r>s||((r>i||isNaN(i))&&(i=r),(o<s||isNaN(s))&&(s=o),d>=0?(a=(e.min.z-m.z)*d,l=(e.max.z-m.z)*d):(a=(e.max.z-m.z)*d,l=(e.min.z-m.z)*d),i>l||a>s)||((a>i||i!==i)&&(i=a),(l<s||s!==s)&&(s=l),s<0)?null:this.at(i>=0?i:s,t)}intersectsBox(e){return this.intersectBox(e,ni)!==null}intersectTriangle(e,t,i,s,r){Ka.subVectors(t,e),zr.subVectors(i,e),$a.crossVectors(Ka,zr);let o=this.direction.dot($a),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;gi.subVectors(this.origin,e);let l=a*this.direction.dot(zr.crossVectors(gi,zr));if(l<0)return null;let c=a*this.direction.dot(Ka.cross(gi));if(c<0||l+c>o)return null;let h=-a*gi.dot($a);return h<0?null:this.at(h/o,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},bt=class n{constructor(e,t,i,s,r,o,a,l,c,h,d,m,p,u,f,M){n.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,s,r,o,a,l,c,h,d,m,p,u,f,M)}set(e,t,i,s,r,o,a,l,c,h,d,m,p,u,f,M){let E=this.elements;return E[0]=e,E[4]=t,E[8]=i,E[12]=s,E[1]=r,E[5]=o,E[9]=a,E[13]=l,E[2]=c,E[6]=h,E[10]=d,E[14]=m,E[3]=p,E[7]=u,E[11]=f,E[15]=M,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){let t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){let t=this.elements,i=e.elements,s=1/fs.setFromMatrixColumn(e,0).length(),r=1/fs.setFromMatrixColumn(e,1).length(),o=1/fs.setFromMatrixColumn(e,2).length();return t[0]=i[0]*s,t[1]=i[1]*s,t[2]=i[2]*s,t[3]=0,t[4]=i[4]*r,t[5]=i[5]*r,t[6]=i[6]*r,t[7]=0,t[8]=i[8]*o,t[9]=i[9]*o,t[10]=i[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,i=e.x,s=e.y,r=e.z,o=Math.cos(i),a=Math.sin(i),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),d=Math.sin(r);if(e.order==="XYZ"){let m=o*h,p=o*d,u=a*h,f=a*d;t[0]=l*h,t[4]=-l*d,t[8]=c,t[1]=p+u*c,t[5]=m-f*c,t[9]=-a*l,t[2]=f-m*c,t[6]=u+p*c,t[10]=o*l}else if(e.order==="YXZ"){let m=l*h,p=l*d,u=c*h,f=c*d;t[0]=m+f*a,t[4]=u*a-p,t[8]=o*c,t[1]=o*d,t[5]=o*h,t[9]=-a,t[2]=p*a-u,t[6]=f+m*a,t[10]=o*l}else if(e.order==="ZXY"){let m=l*h,p=l*d,u=c*h,f=c*d;t[0]=m-f*a,t[4]=-o*d,t[8]=u+p*a,t[1]=p+u*a,t[5]=o*h,t[9]=f-m*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){let m=o*h,p=o*d,u=a*h,f=a*d;t[0]=l*h,t[4]=u*c-p,t[8]=m*c+f,t[1]=l*d,t[5]=f*c+m,t[9]=p*c-u,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){let m=o*l,p=o*c,u=a*l,f=a*c;t[0]=l*h,t[4]=f-m*d,t[8]=u*d+p,t[1]=d,t[5]=o*h,t[9]=-a*h,t[2]=-c*h,t[6]=p*d+u,t[10]=m-f*d}else if(e.order==="XZY"){let m=o*l,p=o*c,u=a*l,f=a*c;t[0]=l*h,t[4]=-d,t[8]=c*h,t[1]=m*d+f,t[5]=o*h,t[9]=p*d-u,t[2]=u*d-p,t[6]=a*h,t[10]=f*d+m}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(wu,e,_u)}lookAt(e,t,i){let s=this.elements;return Sn.subVectors(e,t),Sn.lengthSq()===0&&(Sn.z=1),Sn.normalize(),Mi.crossVectors(i,Sn),Mi.lengthSq()===0&&(Math.abs(i.z)===1?Sn.x+=1e-4:Sn.z+=1e-4,Sn.normalize(),Mi.crossVectors(i,Sn)),Mi.normalize(),Vr.crossVectors(Sn,Mi),s[0]=Mi.x,s[4]=Vr.x,s[8]=Sn.x,s[1]=Mi.y,s[5]=Vr.y,s[9]=Sn.y,s[2]=Mi.z,s[6]=Vr.z,s[10]=Sn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,s=t.elements,r=this.elements,o=i[0],a=i[4],l=i[8],c=i[12],h=i[1],d=i[5],m=i[9],p=i[13],u=i[2],f=i[6],M=i[10],E=i[14],_=i[3],T=i[7],x=i[11],v=i[15],b=s[0],R=s[4],C=s[8],S=s[12],w=s[1],H=s[5],B=s[9],U=s[13],F=s[2],z=s[6],V=s[10],te=s[14],O=s[3],Q=s[7],le=s[11],Se=s[15];return r[0]=o*b+a*w+l*F+c*O,r[4]=o*R+a*H+l*z+c*Q,r[8]=o*C+a*B+l*V+c*le,r[12]=o*S+a*U+l*te+c*Se,r[1]=h*b+d*w+m*F+p*O,r[5]=h*R+d*H+m*z+p*Q,r[9]=h*C+d*B+m*V+p*le,r[13]=h*S+d*U+m*te+p*Se,r[2]=u*b+f*w+M*F+E*O,r[6]=u*R+f*H+M*z+E*Q,r[10]=u*C+f*B+M*V+E*le,r[14]=u*S+f*U+M*te+E*Se,r[3]=_*b+T*w+x*F+v*O,r[7]=_*R+T*H+x*z+v*Q,r[11]=_*C+T*B+x*V+v*le,r[15]=_*S+T*U+x*te+v*Se,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[4],s=e[8],r=e[12],o=e[1],a=e[5],l=e[9],c=e[13],h=e[2],d=e[6],m=e[10],p=e[14],u=e[3],f=e[7],M=e[11],E=e[15];return u*(+r*l*d-s*c*d-r*a*m+i*c*m+s*a*p-i*l*p)+f*(+t*l*p-t*c*m+r*o*m-s*o*p+s*c*h-r*l*h)+M*(+t*c*d-t*a*p-r*o*d+i*o*p+r*a*h-i*c*h)+E*(-s*a*h-t*l*d+t*a*m+s*o*d-i*o*m+i*l*h)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=i),this}invert(){let e=this.elements,t=e[0],i=e[1],s=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],d=e[9],m=e[10],p=e[11],u=e[12],f=e[13],M=e[14],E=e[15],_=d*M*c-f*m*c+f*l*p-a*M*p-d*l*E+a*m*E,T=u*m*c-h*M*c-u*l*p+o*M*p+h*l*E-o*m*E,x=h*f*c-u*d*c+u*a*p-o*f*p-h*a*E+o*d*E,v=u*d*l-h*f*l-u*a*m+o*f*m+h*a*M-o*d*M,b=t*_+i*T+s*x+r*v;if(b===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let R=1/b;return e[0]=_*R,e[1]=(f*m*r-d*M*r-f*s*p+i*M*p+d*s*E-i*m*E)*R,e[2]=(a*M*r-f*l*r+f*s*c-i*M*c-a*s*E+i*l*E)*R,e[3]=(d*l*r-a*m*r-d*s*c+i*m*c+a*s*p-i*l*p)*R,e[4]=T*R,e[5]=(h*M*r-u*m*r+u*s*p-t*M*p-h*s*E+t*m*E)*R,e[6]=(u*l*r-o*M*r-u*s*c+t*M*c+o*s*E-t*l*E)*R,e[7]=(o*m*r-h*l*r+h*s*c-t*m*c-o*s*p+t*l*p)*R,e[8]=x*R,e[9]=(u*d*r-h*f*r-u*i*p+t*f*p+h*i*E-t*d*E)*R,e[10]=(o*f*r-u*a*r+u*i*c-t*f*c-o*i*E+t*a*E)*R,e[11]=(h*a*r-o*d*r-h*i*c+t*d*c+o*i*p-t*a*p)*R,e[12]=v*R,e[13]=(h*f*s-u*d*s+u*i*m-t*f*m-h*i*M+t*d*M)*R,e[14]=(u*a*s-o*f*s-u*i*l+t*f*l+o*i*M-t*a*M)*R,e[15]=(o*d*s-h*a*s+h*i*l-t*d*l-o*i*m+t*a*m)*R,this}scale(e){let t=this.elements,i=e.x,s=e.y,r=e.z;return t[0]*=i,t[4]*=s,t[8]*=r,t[1]*=i,t[5]*=s,t[9]*=r,t[2]*=i,t[6]*=s,t[10]*=r,t[3]*=i,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,s))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let i=Math.cos(t),s=Math.sin(t),r=1-i,o=e.x,a=e.y,l=e.z,c=r*o,h=r*a;return this.set(c*o+i,c*a-s*l,c*l+s*a,0,c*a+s*l,h*a+i,h*l-s*o,0,c*l-s*a,h*l+s*o,r*l*l+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,s,r,o){return this.set(1,i,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,i){let s=this.elements,r=t._x,o=t._y,a=t._z,l=t._w,c=r+r,h=o+o,d=a+a,m=r*c,p=r*h,u=r*d,f=o*h,M=o*d,E=a*d,_=l*c,T=l*h,x=l*d,v=i.x,b=i.y,R=i.z;return s[0]=(1-(f+E))*v,s[1]=(p+x)*v,s[2]=(u-T)*v,s[3]=0,s[4]=(p-x)*b,s[5]=(1-(m+E))*b,s[6]=(M+_)*b,s[7]=0,s[8]=(u+T)*R,s[9]=(M-_)*R,s[10]=(1-(m+f))*R,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,i){let s=this.elements,r=fs.set(s[0],s[1],s[2]).length(),o=fs.set(s[4],s[5],s[6]).length(),a=fs.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),e.x=s[12],e.y=s[13],e.z=s[14],Gn.copy(this);let c=1/r,h=1/o,d=1/a;return Gn.elements[0]*=c,Gn.elements[1]*=c,Gn.elements[2]*=c,Gn.elements[4]*=h,Gn.elements[5]*=h,Gn.elements[6]*=h,Gn.elements[8]*=d,Gn.elements[9]*=d,Gn.elements[10]*=d,t.setFromRotationMatrix(Gn),i.x=r,i.y=o,i.z=a,this}makePerspective(e,t,i,s,r,o,a=Wn){let l=this.elements,c=2*r/(t-e),h=2*r/(i-s),d=(t+e)/(t-e),m=(i+s)/(i-s),p,u;if(a===Wn)p=-(o+r)/(o-r),u=-2*o*r/(o-r);else if(a===js)p=-o/(o-r),u=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return l[0]=c,l[4]=0,l[8]=d,l[12]=0,l[1]=0,l[5]=h,l[9]=m,l[13]=0,l[2]=0,l[6]=0,l[10]=p,l[14]=u,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(e,t,i,s,r,o,a=Wn){let l=this.elements,c=1/(t-e),h=1/(i-s),d=1/(o-r),m=(t+e)*c,p=(i+s)*h,u,f;if(a===Wn)u=(o+r)*d,f=-2*d;else if(a===js)u=r*d,f=-1*d;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return l[0]=2*c,l[4]=0,l[8]=0,l[12]=-m,l[1]=0,l[5]=2*h,l[9]=0,l[13]=-p,l[2]=0,l[6]=0,l[10]=f,l[14]=-u,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(e){let t=this.elements,i=e.elements;for(let s=0;s<16;s++)if(t[s]!==i[s])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}},fs=new D,Gn=new bt,wu=new D(0,0,0),_u=new D(1,1,1),Mi=new D,Vr=new D,Sn=new D,Pc=new bt,Ic=new Zt,gn=class n{constructor(e=0,t=0,i=0,s=n.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,s=this._order){return this._x=e,this._y=t,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){let s=e.elements,r=s[0],o=s[4],a=s[8],l=s[1],c=s[5],h=s[9],d=s[2],m=s[6],p=s[10];switch(t){case"XYZ":this._y=Math.asin(mt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(m,c),this._z=0);break;case"YXZ":this._x=Math.asin(-mt(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,p),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(mt(m,-1,1)),Math.abs(m)<.9999999?(this._y=Math.atan2(-d,p),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-mt(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(m,p),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(mt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(a,p));break;case"XZY":this._z=Math.asin(-mt(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(m,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,p),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return Pc.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Pc,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Ic.setFromEuler(this),this.setFromQuaternion(Ic,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};gn.DEFAULT_ORDER="XYZ";var vs=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},Su=0,Dc=new D,ps=new Zt,ii=new bt,Wr=new D,Vs=new D,vu=new D,bu=new Zt,Lc=new D(1,0,0),Bc=new D(0,1,0),Gc=new D(0,0,1),Uc={type:"added"},Ru={type:"removed"},ms={type:"childadded",child:null},Qa={type:"childremoved",child:null},Xt=class n extends ci{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Su++}),this.uuid=Bs(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let e=new D,t=new gn,i=new Zt,s=new D(1,1,1);function r(){i.setFromEuler(t,!1)}function o(){t.setFromQuaternion(i,void 0,!1)}t._onChange(r),i._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new bt},normalMatrix:{value:new dt}}),this.matrix=new bt,this.matrixWorld=new bt,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new vs,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return ps.setFromAxisAngle(e,t),this.quaternion.multiply(ps),this}rotateOnWorldAxis(e,t){return ps.setFromAxisAngle(e,t),this.quaternion.premultiply(ps),this}rotateX(e){return this.rotateOnAxis(Lc,e)}rotateY(e){return this.rotateOnAxis(Bc,e)}rotateZ(e){return this.rotateOnAxis(Gc,e)}translateOnAxis(e,t){return Dc.copy(e).applyQuaternion(this.quaternion),this.position.add(Dc.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Lc,e)}translateY(e){return this.translateOnAxis(Bc,e)}translateZ(e){return this.translateOnAxis(Gc,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ii.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?Wr.copy(e):Wr.set(e,t,i);let s=this.parent;this.updateWorldMatrix(!0,!1),Vs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ii.lookAt(Vs,Wr,this.up):ii.lookAt(Wr,Vs,this.up),this.quaternion.setFromRotationMatrix(ii),s&&(ii.extractRotation(s.matrixWorld),ps.setFromRotationMatrix(ii),this.quaternion.premultiply(ps.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Uc),ms.child=e,this.dispatchEvent(ms),ms.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Ru),Qa.child=e,this.dispatchEvent(Qa),Qa.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ii.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ii.multiply(e.parent.matrixWorld)),e.applyMatrix4(ii),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Uc),ms.child=e,this.dispatchEvent(ms),ms.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,s=this.children.length;i<s;i++){let o=this.children[i].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Vs,e,vu),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Vs,bu,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);let t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let i=0,s=t.length;i<s;i++)t[i].updateMatrixWorld(e)}updateWorldMatrix(e,t){let i=this.parent;if(e===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(e){let t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let d=l[c];r(e.shapes,d)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(e.materials,this.material[l]));s.material=a}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];s.animations.push(r(e.animations,l))}}if(t){let a=o(e.geometries),l=o(e.materials),c=o(e.textures),h=o(e.images),d=o(e.shapes),m=o(e.skeletons),p=o(e.animations),u=o(e.nodes);a.length>0&&(i.geometries=a),l.length>0&&(i.materials=l),c.length>0&&(i.textures=c),h.length>0&&(i.images=h),d.length>0&&(i.shapes=d),m.length>0&&(i.skeletons=m),p.length>0&&(i.animations=p),u.length>0&&(i.nodes=u)}return i.object=s,i;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){let s=e.children[i];this.add(s.clone())}return this}};Xt.DEFAULT_UP=new D(0,1,0);Xt.DEFAULT_MATRIX_AUTO_UPDATE=!0;Xt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Un=new D,si=new D,ja=new D,ri=new D,Es=new D,gs=new D,Fc=new D,el=new D,tl=new D,nl=new D,il=new Pt,sl=new Pt,rl=new Pt,Ti=class n{constructor(e=new D,t=new D,i=new D){this.a=e,this.b=t,this.c=i}static getNormal(e,t,i,s){s.subVectors(i,t),Un.subVectors(e,t),s.cross(Un);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,i,s,r){Un.subVectors(s,t),si.subVectors(i,t),ja.subVectors(e,t);let o=Un.dot(Un),a=Un.dot(si),l=Un.dot(ja),c=si.dot(si),h=si.dot(ja),d=o*c-a*a;if(d===0)return r.set(0,0,0),null;let m=1/d,p=(c*l-a*h)*m,u=(o*h-a*l)*m;return r.set(1-p-u,u,p)}static containsPoint(e,t,i,s){return this.getBarycoord(e,t,i,s,ri)===null?!1:ri.x>=0&&ri.y>=0&&ri.x+ri.y<=1}static getInterpolation(e,t,i,s,r,o,a,l){return this.getBarycoord(e,t,i,s,ri)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,ri.x),l.addScaledVector(o,ri.y),l.addScaledVector(a,ri.z),l)}static getInterpolatedAttribute(e,t,i,s,r,o){return il.setScalar(0),sl.setScalar(0),rl.setScalar(0),il.fromBufferAttribute(e,t),sl.fromBufferAttribute(e,i),rl.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(il,r.x),o.addScaledVector(sl,r.y),o.addScaledVector(rl,r.z),o}static isFrontFacing(e,t,i,s){return Un.subVectors(i,t),si.subVectors(e,t),Un.cross(si).dot(s)<0}set(e,t,i){return this.a.copy(e),this.b.copy(t),this.c.copy(i),this}setFromPointsAndIndices(e,t,i,s){return this.a.copy(e[t]),this.b.copy(e[i]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,i,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,i),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Un.subVectors(this.c,this.b),si.subVectors(this.a,this.b),Un.cross(si).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return n.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return n.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,i,s,r){return n.getInterpolation(e,this.a,this.b,this.c,t,i,s,r)}containsPoint(e){return n.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return n.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let i=this.a,s=this.b,r=this.c,o,a;Es.subVectors(s,i),gs.subVectors(r,i),el.subVectors(e,i);let l=Es.dot(el),c=gs.dot(el);if(l<=0&&c<=0)return t.copy(i);tl.subVectors(e,s);let h=Es.dot(tl),d=gs.dot(tl);if(h>=0&&d<=h)return t.copy(s);let m=l*d-h*c;if(m<=0&&l>=0&&h<=0)return o=l/(l-h),t.copy(i).addScaledVector(Es,o);nl.subVectors(e,r);let p=Es.dot(nl),u=gs.dot(nl);if(u>=0&&p<=u)return t.copy(r);let f=p*c-l*u;if(f<=0&&c>=0&&u<=0)return a=c/(c-u),t.copy(i).addScaledVector(gs,a);let M=h*u-p*d;if(M<=0&&d-h>=0&&p-u>=0)return Fc.subVectors(r,s),a=(d-h)/(d-h+(p-u)),t.copy(s).addScaledVector(Fc,a);let E=1/(M+f+m);return o=f*E,a=m*E,t.copy(i).addScaledVector(Es,o).addScaledVector(gs,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Xh={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},yi={h:0,s:0,l:0},Xr={h:0,s:0,l:0};function ol(n,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?n+(e-n)*6*t:t<1/2?e:t<2/3?n+(e-n)*6*(2/3-t):n}var ke=class{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Gt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Ct.toWorkingColorSpace(this,t),this}setRGB(e,t,i,s=Ct.workingColorSpace){return this.r=e,this.g=t,this.b=i,Ct.toWorkingColorSpace(this,s),this}setHSL(e,t,i,s=Ct.workingColorSpace){if(e=ql(e,1),t=mt(t,0,1),i=mt(i,0,1),t===0)this.r=this.g=this.b=i;else{let r=i<=.5?i*(1+t):i+t-i*t,o=2*i-r;this.r=ol(o,r,e+1/3),this.g=ol(o,r,e),this.b=ol(o,r,e-1/3)}return Ct.toWorkingColorSpace(this,s),this}setStyle(e,t=Gt){function i(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,t);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Gt){let i=Xh[e.toLowerCase()];return i!==void 0?this.setHex(i,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=oi(e.r),this.g=oi(e.g),this.b=oi(e.b),this}copyLinearToSRGB(e){return this.r=ws(e.r),this.g=ws(e.g),this.b=ws(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Gt){return Ct.fromWorkingColorSpace(fn.copy(this),e),Math.round(mt(fn.r*255,0,255))*65536+Math.round(mt(fn.g*255,0,255))*256+Math.round(mt(fn.b*255,0,255))}getHexString(e=Gt){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Ct.workingColorSpace){Ct.fromWorkingColorSpace(fn.copy(this),t);let i=fn.r,s=fn.g,r=fn.b,o=Math.max(i,s,r),a=Math.min(i,s,r),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let d=o-a;switch(c=h<=.5?d/(o+a):d/(2-o-a),o){case i:l=(s-r)/d+(s<r?6:0);break;case s:l=(r-i)/d+2;break;case r:l=(i-s)/d+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=Ct.workingColorSpace){return Ct.fromWorkingColorSpace(fn.copy(this),t),e.r=fn.r,e.g=fn.g,e.b=fn.b,e}getStyle(e=Gt){Ct.fromWorkingColorSpace(fn.copy(this),e);let t=fn.r,i=fn.g,s=fn.b;return e!==Gt?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(e,t,i){return this.getHSL(yi),this.setHSL(yi.h+e,yi.s+t,yi.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(yi),e.getHSL(Xr);let i=Zs(yi.h,Xr.h,t),s=Zs(yi.s,Xr.s,t),r=Zs(yi.l,Xr.l,t);return this.setHSL(i,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,i=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*i+r[6]*s,this.g=r[1]*t+r[4]*i+r[7]*s,this.b=r[2]*t+r[5]*i+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},fn=new ke;ke.NAMES=Xh;var Cu=0,Nn=class extends ci{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Cu++}),this.uuid=Bs(),this.name="",this.type="Material",this.blending=ki,this.side=ai,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=lo,this.blendDst=co,this.blendEquation=_i,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new ke(0,0,0),this.blendAlpha=0,this.depthFunc=Oi,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=yl,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ni,this.stencilZFail=Ni,this.stencilZPass=Ni,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let i=e[t];if(i===void 0){console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[t]=i}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(e).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(e).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(e).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(e).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(e).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==ki&&(i.blending=this.blending),this.side!==ai&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==lo&&(i.blendSrc=this.blendSrc),this.blendDst!==co&&(i.blendDst=this.blendDst),this.blendEquation!==_i&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==Oi&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==yl&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Ni&&(i.stencilFail=this.stencilFail),this.stencilZFail!==Ni&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==Ni&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(t){let r=s(e.textures),o=s(e.images);r.length>0&&(i.textures=r),o.length>0&&(i.images=o)}return i}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,i=null;if(t!==null){let s=t.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=t[r].clone()}return this.clippingPlanes=i,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}},De=class extends Nn{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new ke(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new gn,this.combine=Il,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}};var Qt=new D,Yr=new Fe,Au=0,on=class{constructor(e,t,i=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Au++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=xl,this.updateRanges=[],this.gpuType=$n,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[i+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)Yr.fromBufferAttribute(this,t),Yr.applyMatrix3(e),this.setXY(t,Yr.x,Yr.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)Qt.fromBufferAttribute(this,t),Qt.applyMatrix3(e),this.setXYZ(t,Qt.x,Qt.y,Qt.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)Qt.fromBufferAttribute(this,t),Qt.applyMatrix4(e),this.setXYZ(t,Qt.x,Qt.y,Qt.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)Qt.fromBufferAttribute(this,t),Qt.applyNormalMatrix(e),this.setXYZ(t,Qt.x,Qt.y,Qt.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)Qt.fromBufferAttribute(this,t),Qt.transformDirection(e),this.setXYZ(t,Qt.x,Qt.y,Qt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=Ts(i,this.array)),i}setComponent(e,t,i){return this.normalized&&(i=mn(i,this.array)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=Ts(t,this.array)),t}setX(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=Ts(t,this.array)),t}setY(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=Ts(t,this.array)),t}setZ(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=Ts(t,this.array)),t}setW(e,t){return this.normalized&&(t=mn(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=mn(t,this.array),i=mn(i,this.array)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,s){return e*=this.itemSize,this.normalized&&(t=mn(t,this.array),i=mn(i,this.array),s=mn(s,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=s,this}setXYZW(e,t,i,s,r){return e*=this.itemSize,this.normalized&&(t=mn(t,this.array),i=mn(i,this.array),s=mn(s,this.array),r=mn(r,this.array)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==xl&&(e.usage=this.usage),e}};var nr=class extends on{constructor(e,t,i){super(new Uint16Array(e),t,i)}};var ir=class extends on{constructor(e,t,i){super(new Uint32Array(e),t,i)}};var gt=class extends on{constructor(e,t,i){super(new Float32Array(e),t,i)}},Hu=0,An=new bt,al=new Xt,Ms=new D,vn=new Xn,Ws=new Xn,sn=new D,Yt=class n extends ci{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Hu++}),this.uuid=Bs(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Zl(e)?ir:nr)(e,1):this.index=e,this}setIndirect(e){return this.indirect=e,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let r=new dt().getNormalMatrix(e);i.applyNormalMatrix(r),i.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return An.makeRotationFromQuaternion(e),this.applyMatrix4(An),this}rotateX(e){return An.makeRotationX(e),this.applyMatrix4(An),this}rotateY(e){return An.makeRotationY(e),this.applyMatrix4(An),this}rotateZ(e){return An.makeRotationZ(e),this.applyMatrix4(An),this}translate(e,t,i){return An.makeTranslation(e,t,i),this.applyMatrix4(An),this}scale(e,t,i){return An.makeScale(e,t,i),this.applyMatrix4(An),this}lookAt(e){return al.lookAt(e),al.updateMatrix(),this.applyMatrix4(al.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ms).negate(),this.translate(Ms.x,Ms.y,Ms.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let i=[];for(let s=0,r=e.length;s<r;s++){let o=e[s];i.push(o.x,o.y,o.z||0)}this.setAttribute("position",new gt(i,3))}else{let i=Math.min(e.length,t.count);for(let s=0;s<i;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Xn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new D(-1/0,-1/0,-1/0),new D(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,s=t.length;i<s;i++){let r=t[i];vn.setFromBufferAttribute(r),this.morphTargetsRelative?(sn.addVectors(this.boundingBox.min,vn.min),this.boundingBox.expandByPoint(sn),sn.addVectors(this.boundingBox.max,vn.max),this.boundingBox.expandByPoint(sn)):(this.boundingBox.expandByPoint(vn.min),this.boundingBox.expandByPoint(vn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Yn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new D,1/0);return}if(e){let i=this.boundingSphere.center;if(vn.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){let a=t[r];Ws.setFromBufferAttribute(a),this.morphTargetsRelative?(sn.addVectors(vn.min,Ws.min),vn.expandByPoint(sn),sn.addVectors(vn.max,Ws.max),vn.expandByPoint(sn)):(vn.expandByPoint(Ws.min),vn.expandByPoint(Ws.max))}vn.getCenter(i);let s=0;for(let r=0,o=e.count;r<o;r++)sn.fromBufferAttribute(e,r),s=Math.max(s,i.distanceToSquared(sn));if(t)for(let r=0,o=t.length;r<o;r++){let a=t[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)sn.fromBufferAttribute(a,c),l&&(Ms.fromBufferAttribute(e,c),sn.add(Ms)),s=Math.max(s,i.distanceToSquared(sn))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=t.position,s=t.normal,r=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new on(new Float32Array(4*i.count),4));let o=this.getAttribute("tangent"),a=[],l=[];for(let C=0;C<i.count;C++)a[C]=new D,l[C]=new D;let c=new D,h=new D,d=new D,m=new Fe,p=new Fe,u=new Fe,f=new D,M=new D;function E(C,S,w){c.fromBufferAttribute(i,C),h.fromBufferAttribute(i,S),d.fromBufferAttribute(i,w),m.fromBufferAttribute(r,C),p.fromBufferAttribute(r,S),u.fromBufferAttribute(r,w),h.sub(c),d.sub(c),p.sub(m),u.sub(m);let H=1/(p.x*u.y-u.x*p.y);isFinite(H)&&(f.copy(h).multiplyScalar(u.y).addScaledVector(d,-p.y).multiplyScalar(H),M.copy(d).multiplyScalar(p.x).addScaledVector(h,-u.x).multiplyScalar(H),a[C].add(f),a[S].add(f),a[w].add(f),l[C].add(M),l[S].add(M),l[w].add(M))}let _=this.groups;_.length===0&&(_=[{start:0,count:e.count}]);for(let C=0,S=_.length;C<S;++C){let w=_[C],H=w.start,B=w.count;for(let U=H,F=H+B;U<F;U+=3)E(e.getX(U+0),e.getX(U+1),e.getX(U+2))}let T=new D,x=new D,v=new D,b=new D;function R(C){v.fromBufferAttribute(s,C),b.copy(v);let S=a[C];T.copy(S),T.sub(v.multiplyScalar(v.dot(S))).normalize(),x.crossVectors(b,S);let H=x.dot(l[C])<0?-1:1;o.setXYZW(C,T.x,T.y,T.z,H)}for(let C=0,S=_.length;C<S;++C){let w=_[C],H=w.start,B=w.count;for(let U=H,F=H+B;U<F;U+=3)R(e.getX(U+0)),R(e.getX(U+1)),R(e.getX(U+2))}}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new on(new Float32Array(t.count*3),3),this.setAttribute("normal",i);else for(let m=0,p=i.count;m<p;m++)i.setXYZ(m,0,0,0);let s=new D,r=new D,o=new D,a=new D,l=new D,c=new D,h=new D,d=new D;if(e)for(let m=0,p=e.count;m<p;m+=3){let u=e.getX(m+0),f=e.getX(m+1),M=e.getX(m+2);s.fromBufferAttribute(t,u),r.fromBufferAttribute(t,f),o.fromBufferAttribute(t,M),h.subVectors(o,r),d.subVectors(s,r),h.cross(d),a.fromBufferAttribute(i,u),l.fromBufferAttribute(i,f),c.fromBufferAttribute(i,M),a.add(h),l.add(h),c.add(h),i.setXYZ(u,a.x,a.y,a.z),i.setXYZ(f,l.x,l.y,l.z),i.setXYZ(M,c.x,c.y,c.z)}else for(let m=0,p=t.count;m<p;m+=3)s.fromBufferAttribute(t,m+0),r.fromBufferAttribute(t,m+1),o.fromBufferAttribute(t,m+2),h.subVectors(o,r),d.subVectors(s,r),h.cross(d),i.setXYZ(m+0,h.x,h.y,h.z),i.setXYZ(m+1,h.x,h.y,h.z),i.setXYZ(m+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)sn.fromBufferAttribute(e,t),sn.normalize(),e.setXYZ(t,sn.x,sn.y,sn.z)}toNonIndexed(){function e(a,l){let c=a.array,h=a.itemSize,d=a.normalized,m=new c.constructor(l.length*h),p=0,u=0;for(let f=0,M=l.length;f<M;f++){a.isInterleavedBufferAttribute?p=l[f]*a.data.stride+a.offset:p=l[f]*h;for(let E=0;E<h;E++)m[u++]=c[p++]}return new on(m,h,d)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new n,i=this.index.array,s=this.attributes;for(let a in s){let l=s[a],c=e(l,i);t.setAttribute(a,c)}let r=this.morphAttributes;for(let a in r){let l=[],c=r[a];for(let h=0,d=c.length;h<d;h++){let m=c[h],p=e(m,i);l.push(p)}t.morphAttributes[a]=l}t.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let i=this.attributes;for(let l in i){let c=i[l];e.data.attributes[l]=c.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let d=0,m=c.length;d<m;d++){let p=c[d];h.push(p.toJSON(e.data))}h.length>0&&(s[l]=h,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(e.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let i=e.index;i!==null&&this.setIndex(i.clone());let s=e.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(t))}let r=e.morphAttributes;for(let c in r){let h=[],d=r[c];for(let m=0,p=d.length;m<p;m++)h.push(d[m].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;let o=e.groups;for(let c=0,h=o.length;c<h;c++){let d=o[c];this.addGroup(d.start,d.count,d.materialIndex)}let a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},Nc=new bt,Ui=new Wi,qr=new Yn,kc=new D,Zr=new D,Jr=new D,Kr=new D,ll=new D,$r=new D,Oc=new D,Qr=new D,g=class extends Xt{constructor(e=new Yt,t=new De){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let s=t[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){let i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,o=i.morphTargetsRelative;t.fromBufferAttribute(s,e);let a=this.morphTargetInfluences;if(r&&a){$r.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=a[l],d=r[l];h!==0&&(ll.fromBufferAttribute(d,e),o?$r.addScaledVector(ll,h):$r.addScaledVector(ll.sub(t),h))}t.add($r)}return t}raycast(e,t){let i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),qr.copy(i.boundingSphere),qr.applyMatrix4(r),Ui.copy(e.ray).recast(e.near),!(qr.containsPoint(Ui.origin)===!1&&(Ui.intersectSphere(qr,kc)===null||Ui.origin.distanceToSquared(kc)>(e.far-e.near)**2))&&(Nc.copy(r).invert(),Ui.copy(e.ray).applyMatrix4(Nc),!(i.boundingBox!==null&&Ui.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(e,t,Ui)))}_computeIntersections(e,t,i){let s,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,m=r.groups,p=r.drawRange;if(a!==null)if(Array.isArray(o))for(let u=0,f=m.length;u<f;u++){let M=m[u],E=o[M.materialIndex],_=Math.max(M.start,p.start),T=Math.min(a.count,Math.min(M.start+M.count,p.start+p.count));for(let x=_,v=T;x<v;x+=3){let b=a.getX(x),R=a.getX(x+1),C=a.getX(x+2);s=jr(this,E,e,i,c,h,d,b,R,C),s&&(s.faceIndex=Math.floor(x/3),s.face.materialIndex=M.materialIndex,t.push(s))}}else{let u=Math.max(0,p.start),f=Math.min(a.count,p.start+p.count);for(let M=u,E=f;M<E;M+=3){let _=a.getX(M),T=a.getX(M+1),x=a.getX(M+2);s=jr(this,o,e,i,c,h,d,_,T,x),s&&(s.faceIndex=Math.floor(M/3),t.push(s))}}else if(l!==void 0)if(Array.isArray(o))for(let u=0,f=m.length;u<f;u++){let M=m[u],E=o[M.materialIndex],_=Math.max(M.start,p.start),T=Math.min(l.count,Math.min(M.start+M.count,p.start+p.count));for(let x=_,v=T;x<v;x+=3){let b=x,R=x+1,C=x+2;s=jr(this,E,e,i,c,h,d,b,R,C),s&&(s.faceIndex=Math.floor(x/3),s.face.materialIndex=M.materialIndex,t.push(s))}}else{let u=Math.max(0,p.start),f=Math.min(l.count,p.start+p.count);for(let M=u,E=f;M<E;M+=3){let _=M,T=M+1,x=M+2;s=jr(this,o,e,i,c,h,d,_,T,x),s&&(s.faceIndex=Math.floor(M/3),t.push(s))}}}};function Pu(n,e,t,i,s,r,o,a){let l;if(e.side===cn?l=i.intersectTriangle(o,r,s,!0,a):l=i.intersectTriangle(s,r,o,e.side===ai,a),l===null)return null;Qr.copy(a),Qr.applyMatrix4(n.matrixWorld);let c=t.ray.origin.distanceTo(Qr);return c<t.near||c>t.far?null:{distance:c,point:Qr.clone(),object:n}}function jr(n,e,t,i,s,r,o,a,l,c){n.getVertexPosition(a,Zr),n.getVertexPosition(l,Jr),n.getVertexPosition(c,Kr);let h=Pu(n,e,t,i,Zr,Jr,Kr,Oc);if(h){let d=new D;Ti.getBarycoord(Oc,Zr,Jr,Kr,d),s&&(h.uv=Ti.getInterpolatedAttribute(s,a,l,c,d,new Fe)),r&&(h.uv1=Ti.getInterpolatedAttribute(r,a,l,c,d,new Fe)),o&&(h.normal=Ti.getInterpolatedAttribute(o,a,l,c,d,new D),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));let m={a,b:l,c,normal:new D,materialIndex:0};Ti.getNormal(Zr,Jr,Kr,m.normal),h.face=m,h.barycoord=d}return h}var X=class n extends Yt{constructor(e=1,t=1,i=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:i,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],c=[],h=[],d=[],m=0,p=0;u("z","y","x",-1,-1,i,t,e,o,r,0),u("z","y","x",1,-1,i,t,-e,o,r,1),u("x","z","y",1,1,e,i,t,s,o,2),u("x","z","y",1,-1,e,i,-t,s,o,3),u("x","y","z",1,-1,e,t,i,s,r,4),u("x","y","z",-1,-1,e,t,-i,s,r,5),this.setIndex(l),this.setAttribute("position",new gt(c,3)),this.setAttribute("normal",new gt(h,3)),this.setAttribute("uv",new gt(d,2));function u(f,M,E,_,T,x,v,b,R,C,S){let w=x/R,H=v/C,B=x/2,U=v/2,F=b/2,z=R+1,V=C+1,te=0,O=0,Q=new D;for(let le=0;le<V;le++){let Se=le*H-U;for(let he=0;he<z;he++){let fe=he*w-B;Q[f]=fe*_,Q[M]=Se*T,Q[E]=F,c.push(Q.x,Q.y,Q.z),Q[f]=0,Q[M]=0,Q[E]=b>0?1:-1,h.push(Q.x,Q.y,Q.z),d.push(he/R),d.push(1-le/C),te+=1}}for(let le=0;le<C;le++)for(let Se=0;Se<R;Se++){let he=m+Se+z*le,fe=m+Se+z*(le+1),J=m+(Se+1)+z*(le+1),ue=m+(Se+1)+z*le;l.push(he,fe,ue),l.push(fe,J,ue),O+=6}a.addGroup(p,O,S),p+=O,m+=te}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};function ji(n){let e={};for(let t in n){e[t]={};for(let i in n[t]){let s=n[t][i];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=s.clone():Array.isArray(s)?e[t][i]=s.slice():e[t][i]=s}}return e}function pn(n){let e={};for(let t=0;t<n.length;t++){let i=ji(n[t]);for(let s in i)e[s]=i[s]}return e}function Iu(n){let e=[];for(let t=0;t<n.length;t++)e.push(n[t].clone());return e}function Jl(n){let e=n.getRenderTarget();return e===null?n.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:Ct.workingColorSpace}var Aa={clone:ji,merge:pn},Du=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Lu=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,an=class extends Nn{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Du,this.fragmentShader=Lu,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=ji(e.uniforms),this.uniformsGroups=Iu(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?t.uniforms[s]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[s]={type:"m4",value:o.toArray()}:t.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let i={};for(let s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(t.extensions=i),t}},sr=class extends Xt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new bt,this.projectionMatrix=new bt,this.projectionMatrixInverse=new bt,this.coordinateSystem=Wn}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},xi=new D,zc=new Fe,Vc=new Fe,Wt=class extends sr{constructor(e=50,t=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=Vi*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(qs*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Vi*2*Math.atan(Math.tan(qs*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,i){xi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(xi.x,xi.y).multiplyScalar(-e/xi.z),xi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(xi.x,xi.y).multiplyScalar(-e/xi.z)}getViewSize(e,t){return this.getViewBounds(e,zc,Vc),t.subVectors(Vc,zc)}setViewOffset(e,t,i,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(qs*.5*this.fov)/this.zoom,i=2*t,s=this.aspect*i,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*s/l,t-=o.offsetY*i/c,s*=o.width/l,i*=o.height/c}let a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-i,e,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},ys=-90,xs=1,Eo=class extends Xt{constructor(e,t,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Wt(ys,xs,e,t);s.layers=this.layers,this.add(s);let r=new Wt(ys,xs,e,t);r.layers=this.layers,this.add(r);let o=new Wt(ys,xs,e,t);o.layers=this.layers,this.add(o);let a=new Wt(ys,xs,e,t);a.layers=this.layers,this.add(a);let l=new Wt(ys,xs,e,t);l.layers=this.layers,this.add(l);let c=new Wt(ys,xs,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[i,s,r,o,a,l]=t;for(let c of t)this.remove(c);if(e===Wn)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===js)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,c,h]=this.children,d=e.getRenderTarget(),m=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),u=e.xr.enabled;e.xr.enabled=!1;let f=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,e.setRenderTarget(i,0,s),e.render(t,r),e.setRenderTarget(i,1,s),e.render(t,o),e.setRenderTarget(i,2,s),e.render(t,a),e.setRenderTarget(i,3,s),e.render(t,l),e.setRenderTarget(i,4,s),e.render(t,c),i.texture.generateMipmaps=f,e.setRenderTarget(i,5,s),e.render(t,h),e.setRenderTarget(d,m,p),e.xr.enabled=u,i.texture.needsPMREMUpdate=!0}},rr=class extends En{constructor(e=[],t=$i,i,s,r,o,a,l,c,h){super(e,t,i,s,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},go=class extends Pn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let i={width:e,height:e,depth:1},s=[i,i,i,i,i,i];this.texture=new rr(s,t.mapping,t.wrapS,t.wrapT,t.magFilter,t.minFilter,t.format,t.type,t.anisotropy,t.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=t.generateMipmaps!==void 0?t.generateMipmaps:!1,this.texture.minFilter=t.minFilter!==void 0?t.minFilter:Fn}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new X(5,5,5),r=new an({name:"CubemapFromEquirect",uniforms:ji(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:cn,blending:hi});r.uniforms.tEquirect.value=t;let o=new g(s,r),a=t.minFilter;return t.minFilter===Ai&&(t.minFilter=Fn),new Eo(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t=!0,i=!0,s=!0){let r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,i,s);e.setRenderTarget(r)}},re=class extends Xt{constructor(){super(),this.isGroup=!0,this.type="Group"}},Bu={type:"move"},bs=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new re,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new re,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new D,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new D),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new re,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new D,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new D),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let s=null,r=null,o=null,a=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){o=!0;for(let f of e.hand.values()){let M=t.getJointPose(f,i),E=this._getHandJoint(c,f);M!==null&&(E.matrix.fromArray(M.transform.matrix),E.matrix.decompose(E.position,E.rotation,E.scale),E.matrixWorldNeedsUpdate=!0,E.jointRadius=M.radius),E.visible=M!==null}let h=c.joints["index-finger-tip"],d=c.joints["thumb-tip"],m=h.position.distanceTo(d.position),p=.02,u=.005;c.inputState.pinching&&m>p+u?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&m<=p-u&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,i),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));a!==null&&(s=t.getPose(e.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(Bu)))}return a!==null&&(a.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let i=new re;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}},or=class n{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new ke(e),this.density=t}clone(){return new n(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var Xi=class extends Xt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new gn,this.environmentIntensity=1,this.environmentRotation=new gn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}};var ar=class extends En{constructor(e=null,t=1,i=1,s,r,o,a,l,c=yn,h=yn,d,m){super(null,o,a,l,c,h,s,r,d,m),this.isDataTexture=!0,this.image={data:e,width:t,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var cl=new D,Gu=new D,Uu=new dt,Hn=class{constructor(e=new D(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,i,s){return this.normal.set(e,t,i),this.constant=s,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,i){let s=cl.subVectors(i,t).cross(Gu.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(s,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){let i=e.delta(cl),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let r=-(e.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:t.copy(e.start).addScaledVector(i,r)}intersectsLine(e){let t=this.distanceToPoint(e.start),i=this.distanceToPoint(e.end);return t<0&&i>0||i<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let i=t||Uu.getNormalMatrix(e),s=this.coplanarPoint(cl).applyMatrix4(e),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}},Fi=new Yn,eo=new D,Si=class{constructor(e=new Hn,t=new Hn,i=new Hn,s=new Hn,r=new Hn,o=new Hn){this.planes=[e,t,i,s,r,o]}set(e,t,i,s,r,o){let a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(i),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(e){let t=this.planes;for(let i=0;i<6;i++)t[i].copy(e.planes[i]);return this}setFromProjectionMatrix(e,t=Wn){let i=this.planes,s=e.elements,r=s[0],o=s[1],a=s[2],l=s[3],c=s[4],h=s[5],d=s[6],m=s[7],p=s[8],u=s[9],f=s[10],M=s[11],E=s[12],_=s[13],T=s[14],x=s[15];if(i[0].setComponents(l-r,m-c,M-p,x-E).normalize(),i[1].setComponents(l+r,m+c,M+p,x+E).normalize(),i[2].setComponents(l+o,m+h,M+u,x+_).normalize(),i[3].setComponents(l-o,m-h,M-u,x-_).normalize(),i[4].setComponents(l-a,m-d,M-f,x-T).normalize(),t===Wn)i[5].setComponents(l+a,m+d,M+f,x+T).normalize();else if(t===js)i[5].setComponents(a,d,f,T).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Fi.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Fi.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Fi)}intersectsSprite(e){return Fi.center.set(0,0,0),Fi.radius=.7071067811865476,Fi.applyMatrix4(e.matrixWorld),this.intersectsSphere(Fi)}intersectsSphere(e){let t=this.planes,i=e.center,s=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(e){let t=this.planes;for(let i=0;i<6;i++){let s=t[i];if(eo.x=s.normal.x>0?e.max.x:e.min.x,eo.y=s.normal.y>0?e.max.y:e.min.y,eo.z=s.normal.z>0?e.max.z:e.min.z,s.distanceToPoint(eo)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let i=0;i<6;i++)if(t[i].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};var lr=class extends Nn{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new ke(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},Mo=new D,yo=new D,Wc=new bt,Xs=new Wi,to=new Yn,hl=new D,Xc=new D,xo=class extends Xt{constructor(e=new Yt,t=new lr){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,i=[0];for(let s=1,r=t.count;s<r;s++)Mo.fromBufferAttribute(t,s-1),yo.fromBufferAttribute(t,s),i[s]=i[s-1],i[s]+=Mo.distanceTo(yo);e.setAttribute("lineDistance",new gt(i,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(e,t){let i=this.geometry,s=this.matrixWorld,r=e.params.Line.threshold,o=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),to.copy(i.boundingSphere),to.applyMatrix4(s),to.radius+=r,e.ray.intersectsSphere(to)===!1)return;Wc.copy(s).invert(),Xs.copy(e.ray).applyMatrix4(Wc);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,h=i.index,m=i.attributes.position;if(h!==null){let p=Math.max(0,o.start),u=Math.min(h.count,o.start+o.count);for(let f=p,M=u-1;f<M;f+=c){let E=h.getX(f),_=h.getX(f+1),T=no(this,e,Xs,l,E,_,f);T&&t.push(T)}if(this.isLineLoop){let f=h.getX(u-1),M=h.getX(p),E=no(this,e,Xs,l,f,M,u-1);E&&t.push(E)}}else{let p=Math.max(0,o.start),u=Math.min(m.count,o.start+o.count);for(let f=p,M=u-1;f<M;f+=c){let E=no(this,e,Xs,l,f,f+1,f);E&&t.push(E)}if(this.isLineLoop){let f=no(this,e,Xs,l,u-1,p,u-1);f&&t.push(f)}}}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let s=t[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function no(n,e,t,i,s,r,o){let a=n.geometry.attributes.position;if(Mo.fromBufferAttribute(a,s),yo.fromBufferAttribute(a,r),t.distanceSqToSegment(Mo,yo,hl,Xc)>i)return;hl.applyMatrix4(n.matrixWorld);let c=e.ray.origin.distanceTo(hl);if(!(c<e.near||c>e.far))return{distance:c,point:Xc.clone().applyMatrix4(n.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:n}}var Yc=new D,qc=new D,To=class extends xo{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,i=[];for(let s=0,r=t.count;s<r;s+=2)Yc.fromBufferAttribute(t,s),qc.fromBufferAttribute(t,s+1),i[s]=s===0?0:i[s-1],i[s+1]=i[s]+Yc.distanceTo(qc);e.setAttribute("lineDistance",new gt(i,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var Yi=class extends Nn{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new ke(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Zc=new bt,Tl=new Wi,io=new Yn,so=new D,Rs=class extends Xt{constructor(e=new Yt,t=new Yi){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}raycast(e,t){let i=this.geometry,s=this.matrixWorld,r=e.params.Points.threshold,o=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),io.copy(i.boundingSphere),io.applyMatrix4(s),io.radius+=r,e.ray.intersectsSphere(io)===!1)return;Zc.copy(s).invert(),Tl.copy(e.ray).applyMatrix4(Zc);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=i.index,d=i.attributes.position;if(c!==null){let m=Math.max(0,o.start),p=Math.min(c.count,o.start+o.count);for(let u=m,f=p;u<f;u++){let M=c.getX(u);so.fromBufferAttribute(d,M),Jc(so,M,l,s,e,t,this)}}else{let m=Math.max(0,o.start),p=Math.min(d.count,o.start+o.count);for(let u=m,f=p;u<f;u++)so.fromBufferAttribute(d,u),Jc(so,u,l,s,e,t,this)}}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let s=t[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function Jc(n,e,t,i,s,r,o){let a=Tl.distanceSqToPoint(n);if(a<t){let l=new D;Tl.closestPointToPoint(n,l),l.applyMatrix4(i);let c=s.ray.origin.distanceTo(l);if(c<s.near||c>s.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:e,face:null,faceIndex:null,barycoord:null,object:o})}}var ln=class extends En{constructor(e,t,i,s,r,o,a,l,c){super(e,t,i,s,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},cr=class extends En{constructor(e,t,i=Hi,s,r,o,a=yn,l=yn,c,h=_s){if(h!==_s&&h!==Ls)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");super(null,s,r,o,a,l,h,i,c),this.isDepthTexture=!0,this.image={width:e,height:t},this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Ss(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}},bn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){console.warn("THREE.Curve: .getPoint() not implemented.")}getPointAt(e,t){let i=this.getUtoTmapping(e);return this.getPoint(i,t)}getPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return t}getSpacedPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPointAt(i/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],i,s=this.getPoint(0),r=0;t.push(0);for(let o=1;o<=e;o++)i=this.getPoint(o/e),r+=i.distanceTo(s),t.push(r),s=i;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let i=this.getLengths(),s=0,r=i.length,o;t?o=t:o=e*i[r-1];let a=0,l=r-1,c;for(;a<=l;)if(s=Math.floor(a+(l-a)/2),c=i[s]-o,c<0)a=s+1;else if(c>0)l=s-1;else{l=s;break}if(s=l,i[s]===o)return s/(r-1);let h=i[s],m=i[s+1]-h,p=(o-h)/m;return(s+p)/(r-1)}getTangent(e,t){let s=e-1e-4,r=e+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),l=t||(o.isVector2?new Fe:new D);return l.copy(a).sub(o).normalize(),l}getTangentAt(e,t){let i=this.getUtoTmapping(e);return this.getTangent(i,t)}computeFrenetFrames(e,t=!1){let i=new D,s=[],r=[],o=[],a=new D,l=new bt;for(let p=0;p<=e;p++){let u=p/e;s[p]=this.getTangentAt(u,new D)}r[0]=new D,o[0]=new D;let c=Number.MAX_VALUE,h=Math.abs(s[0].x),d=Math.abs(s[0].y),m=Math.abs(s[0].z);h<=c&&(c=h,i.set(1,0,0)),d<=c&&(c=d,i.set(0,1,0)),m<=c&&i.set(0,0,1),a.crossVectors(s[0],i).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let p=1;p<=e;p++){if(r[p]=r[p-1].clone(),o[p]=o[p-1].clone(),a.crossVectors(s[p-1],s[p]),a.length()>Number.EPSILON){a.normalize();let u=Math.acos(mt(s[p-1].dot(s[p]),-1,1));r[p].applyMatrix4(l.makeRotationAxis(a,u))}o[p].crossVectors(s[p],r[p])}if(t===!0){let p=Math.acos(mt(r[0].dot(r[e]),-1,1));p/=e,s[0].dot(a.crossVectors(r[0],r[e]))>0&&(p=-p);for(let u=1;u<=e;u++)r[u].applyMatrix4(l.makeRotationAxis(s[u],p*u)),o[u].crossVectors(s[u],r[u])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){let e={metadata:{version:4.6,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}},Cs=class extends bn{constructor(e=0,t=0,i=1,s=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=i,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(e,t=new Fe){let i=t,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+e*r,l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),d=Math.sin(this.aRotation),m=l-this.aX,p=c-this.aY;l=m*h-p*d+this.aX,c=m*d+p*h+this.aY}return i.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},wo=class extends Cs{constructor(e,t,i,s,r,o){super(e,t,i,i,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};function Kl(){let n=0,e=0,t=0,i=0;function s(r,o,a,l){n=r,e=a,t=-3*r+3*o-2*a-l,i=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){s(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,h,d){let m=(o-r)/c-(a-r)/(c+h)+(a-o)/h,p=(a-o)/h-(l-o)/(h+d)+(l-a)/d;m*=h,p*=h,s(o,a,m,p)},calc:function(r){let o=r*r,a=o*r;return n+e*r+t*o+i*a}}}var ro=new D,dl=new Kl,ul=new Kl,fl=new Kl,xn=class extends bn{constructor(e=[],t=!1,i="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=i,this.tension=s}getPoint(e,t=new D){let i=t,s=this.points,r=s.length,o=(r-(this.closed?0:1))*e,a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,h;this.closed||a>0?c=s[(a-1)%r]:(ro.subVectors(s[0],s[1]).add(s[0]),c=ro);let d=s[a%r],m=s[(a+1)%r];if(this.closed||a+2<r?h=s[(a+2)%r]:(ro.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=ro),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,u=Math.pow(c.distanceToSquared(d),p),f=Math.pow(d.distanceToSquared(m),p),M=Math.pow(m.distanceToSquared(h),p);f<1e-4&&(f=1),u<1e-4&&(u=f),M<1e-4&&(M=f),dl.initNonuniformCatmullRom(c.x,d.x,m.x,h.x,u,f,M),ul.initNonuniformCatmullRom(c.y,d.y,m.y,h.y,u,f,M),fl.initNonuniformCatmullRom(c.z,d.z,m.z,h.z,u,f,M)}else this.curveType==="catmullrom"&&(dl.initCatmullRom(c.x,d.x,m.x,h.x,this.tension),ul.initCatmullRom(c.y,d.y,m.y,h.y,this.tension),fl.initCatmullRom(c.z,d.z,m.z,h.z,this.tension));return i.set(dl.calc(l),ul.calc(l),fl.calc(l)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let s=e.points[t];this.points.push(s.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let s=this.points[t];e.points.push(s.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let s=e.points[t];this.points.push(new D().fromArray(s))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Kc(n,e,t,i,s){let r=(i-e)*.5,o=(s-t)*.5,a=n*n,l=n*a;return(2*t-2*i+r+o)*l+(-3*t+3*i-2*r-o)*a+r*n+t}function Fu(n,e){let t=1-n;return t*t*e}function Nu(n,e){return 2*(1-n)*n*e}function ku(n,e){return n*n*e}function Js(n,e,t,i){return Fu(n,e)+Nu(n,t)+ku(n,i)}function Ou(n,e){let t=1-n;return t*t*t*e}function zu(n,e){let t=1-n;return 3*t*t*n*e}function Vu(n,e){return 3*(1-n)*n*n*e}function Wu(n,e){return n*n*n*e}function Ks(n,e,t,i,s){return Ou(n,e)+zu(n,t)+Vu(n,i)+Wu(n,s)}var hr=class extends bn{constructor(e=new Fe,t=new Fe,i=new Fe,s=new Fe){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=i,this.v3=s}getPoint(e,t=new Fe){let i=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return i.set(Ks(e,s.x,r.x,o.x,a.x),Ks(e,s.y,r.y,o.y,a.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},_o=class extends bn{constructor(e=new D,t=new D,i=new D,s=new D){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=i,this.v3=s}getPoint(e,t=new D){let i=t,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return i.set(Ks(e,s.x,r.x,o.x,a.x),Ks(e,s.y,r.y,o.y,a.y),Ks(e,s.z,r.z,o.z,a.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},dr=class extends bn{constructor(e=new Fe,t=new Fe){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Fe){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Fe){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},So=class extends bn{constructor(e=new D,t=new D){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new D){let i=t;return e===1?i.copy(this.v2):(i.copy(this.v2).sub(this.v1),i.multiplyScalar(e).add(this.v1)),i}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new D){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ur=class extends bn{constructor(e=new Fe,t=new Fe,i=new Fe){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new Fe){let i=t,s=this.v0,r=this.v1,o=this.v2;return i.set(Js(e,s.x,r.x,o.x),Js(e,s.y,r.y,o.y)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},fr=class extends bn{constructor(e=new D,t=new D,i=new D){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=i}getPoint(e,t=new D){let i=t,s=this.v0,r=this.v1,o=this.v2;return i.set(Js(e,s.x,r.x,o.x),Js(e,s.y,r.y,o.y),Js(e,s.z,r.z,o.z)),i}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},pr=class extends bn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Fe){let i=t,s=this.points,r=(s.length-1)*e,o=Math.floor(r),a=r-o,l=s[o===0?o:o-1],c=s[o],h=s[o>s.length-2?s.length-1:o+1],d=s[o>s.length-3?s.length-1:o+2];return i.set(Kc(a,l.x,c.x,h.x,d.x),Kc(a,l.y,c.y,h.y,d.y)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let s=e.points[t];this.points.push(s.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let s=this.points[t];e.points.push(s.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let s=e.points[t];this.points.push(new Fe().fromArray(s))}return this}},wl=Object.freeze({__proto__:null,ArcCurve:wo,CatmullRomCurve3:xn,CubicBezierCurve:hr,CubicBezierCurve3:_o,EllipseCurve:Cs,LineCurve:dr,LineCurve3:So,QuadraticBezierCurve:ur,QuadraticBezierCurve3:fr,SplineCurve:pr}),vo=class extends bn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let i=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new wl[i](t,e))}return this}getPoint(e,t){let i=e*this.getLength(),s=this.getCurveLengths(),r=0;for(;r<s.length;){if(s[r]>=i){let o=s[r]-i,a=this.curves[r],l=a.getLength(),c=l===0?0:1-o/l;return a.getPointAt(c,t)}r++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let i=0,s=this.curves.length;i<s;i++)t+=this.curves[i].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],i;for(let s=0,r=this.curves;s<r.length;s++){let o=r[s],a=o.isEllipseCurve?e*2:o.isLineCurve||o.isLineCurve3?1:o.isSplineCurve?e*o.points.length:e,l=o.getPoints(a);for(let c=0;c<l.length;c++){let h=l[c];i&&i.equals(h)||(t.push(h),i=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let s=e.curves[t];this.curves.push(s.clone())}return this.autoClose=e.autoClose,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,i=this.curves.length;t<i;t++){let s=this.curves[t];e.curves.push(s.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,i=e.curves.length;t<i;t++){let s=e.curves[t];this.curves.push(new wl[s.type]().fromJSON(s))}return this}},bo=class extends vo{constructor(e){super(),this.type="Path",this.currentPoint=new Fe,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,i=e.length;t<i;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let i=new dr(this.currentPoint.clone(),new Fe(e,t));return this.curves.push(i),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,i,s){let r=new ur(this.currentPoint.clone(),new Fe(e,t),new Fe(i,s));return this.curves.push(r),this.currentPoint.set(i,s),this}bezierCurveTo(e,t,i,s,r,o){let a=new hr(this.currentPoint.clone(),new Fe(e,t),new Fe(i,s),new Fe(r,o));return this.curves.push(a),this.currentPoint.set(r,o),this}splineThru(e){let t=[this.currentPoint.clone()].concat(e),i=new pr(t);return this.curves.push(i),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,i,s,r,o){let a=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+a,t+l,i,s,r,o),this}absarc(e,t,i,s,r,o){return this.absellipse(e,t,i,i,s,r,o),this}ellipse(e,t,i,s,r,o,a,l){let c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+c,t+h,i,s,r,o,a,l),this}absellipse(e,t,i,s,r,o,a,l){let c=new Cs(e,t,i,s,r,o,a,l);if(this.curves.length>0){let d=c.getPoint(0);d.equals(this.currentPoint)||this.lineTo(d.x,d.y)}this.curves.push(c);let h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},vi=class n extends Yt{constructor(e=[new Fe(0,-.5),new Fe(.5,0),new Fe(0,.5)],t=12,i=0,s=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:i,phiLength:s},t=Math.floor(t),s=mt(s,0,Math.PI*2);let r=[],o=[],a=[],l=[],c=[],h=1/t,d=new D,m=new Fe,p=new D,u=new D,f=new D,M=0,E=0;for(let _=0;_<=e.length-1;_++)switch(_){case 0:M=e[_+1].x-e[_].x,E=e[_+1].y-e[_].y,p.x=E*1,p.y=-M,p.z=E*0,f.copy(p),p.normalize(),l.push(p.x,p.y,p.z);break;case e.length-1:l.push(f.x,f.y,f.z);break;default:M=e[_+1].x-e[_].x,E=e[_+1].y-e[_].y,p.x=E*1,p.y=-M,p.z=E*0,u.copy(p),p.x+=f.x,p.y+=f.y,p.z+=f.z,p.normalize(),l.push(p.x,p.y,p.z),f.copy(u)}for(let _=0;_<=t;_++){let T=i+_*h*s,x=Math.sin(T),v=Math.cos(T);for(let b=0;b<=e.length-1;b++){d.x=e[b].x*x,d.y=e[b].y,d.z=e[b].x*v,o.push(d.x,d.y,d.z),m.x=_/t,m.y=b/(e.length-1),a.push(m.x,m.y);let R=l[3*b+0]*x,C=l[3*b+1],S=l[3*b+0]*v;c.push(R,C,S)}}for(let _=0;_<t;_++)for(let T=0;T<e.length-1;T++){let x=T+_*e.length,v=x,b=x+e.length,R=x+e.length+1,C=x+1;r.push(v,b,C),r.push(R,C,b)}this.setIndex(r),this.setAttribute("position",new gt(o,3)),this.setAttribute("uv",new gt(a,2)),this.setAttribute("normal",new gt(c,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.points,e.segments,e.phiStart,e.phiLength)}},St=class n extends vi{constructor(e=1,t=1,i=4,s=8){let r=new bo;r.absarc(0,-t/2,e,Math.PI*1.5,0),r.absarc(0,t/2,e,0,Math.PI*.5),super(r.getPoints(i),s),this.type="CapsuleGeometry",this.parameters={radius:e,length:t,capSegments:i,radialSegments:s}}static fromJSON(e){return new n(e.radius,e.length,e.capSegments,e.radialSegments)}},Ut=class n extends Yt{constructor(e=1,t=32,i=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:i,thetaLength:s},t=Math.max(3,t);let r=[],o=[],a=[],l=[],c=new D,h=new Fe;o.push(0,0,0),a.push(0,0,1),l.push(.5,.5);for(let d=0,m=3;d<=t;d++,m+=3){let p=i+d/t*s;c.x=e*Math.cos(p),c.y=e*Math.sin(p),o.push(c.x,c.y,c.z),a.push(0,0,1),h.x=(o[m]/e+1)/2,h.y=(o[m+1]/e+1)/2,l.push(h.x,h.y)}for(let d=1;d<=t;d++)r.push(d,d+1,0);this.setIndex(r),this.setAttribute("position",new gt(o,3)),this.setAttribute("normal",new gt(a,3)),this.setAttribute("uv",new gt(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.segments,e.thetaStart,e.thetaLength)}},ye=class n extends Yt{constructor(e=1,t=1,i=1,s=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:i,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let h=[],d=[],m=[],p=[],u=0,f=[],M=i/2,E=0;_(),o===!1&&(e>0&&T(!0),t>0&&T(!1)),this.setIndex(h),this.setAttribute("position",new gt(d,3)),this.setAttribute("normal",new gt(m,3)),this.setAttribute("uv",new gt(p,2));function _(){let x=new D,v=new D,b=0,R=(t-e)/i;for(let C=0;C<=r;C++){let S=[],w=C/r,H=w*(t-e)+e;for(let B=0;B<=s;B++){let U=B/s,F=U*l+a,z=Math.sin(F),V=Math.cos(F);v.x=H*z,v.y=-w*i+M,v.z=H*V,d.push(v.x,v.y,v.z),x.set(z,R,V).normalize(),m.push(x.x,x.y,x.z),p.push(U,1-w),S.push(u++)}f.push(S)}for(let C=0;C<s;C++)for(let S=0;S<r;S++){let w=f[S][C],H=f[S+1][C],B=f[S+1][C+1],U=f[S][C+1];(e>0||S!==0)&&(h.push(w,H,U),b+=3),(t>0||S!==r-1)&&(h.push(H,B,U),b+=3)}c.addGroup(E,b,0),E+=b}function T(x){let v=u,b=new Fe,R=new D,C=0,S=x===!0?e:t,w=x===!0?1:-1;for(let B=1;B<=s;B++)d.push(0,M*w,0),m.push(0,w,0),p.push(.5,.5),u++;let H=u;for(let B=0;B<=s;B++){let F=B/s*l+a,z=Math.cos(F),V=Math.sin(F);R.x=S*V,R.y=M*w,R.z=S*z,d.push(R.x,R.y,R.z),m.push(0,w,0),b.x=z*.5+.5,b.y=V*.5*w+.5,p.push(b.x,b.y),u++}for(let B=0;B<s;B++){let U=v+B,F=H+B;x===!0?h.push(F,F+1,U):h.push(F+1,F,U),C+=3}c.addGroup(E,C,x===!0?1:2),E+=C}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},$e=class n extends ye{constructor(e=1,t=1,i=32,s=1,r=!1,o=0,a=Math.PI*2){super(0,e,t,i,s,r,o,a),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:i,heightSegments:s,openEnded:r,thetaStart:o,thetaLength:a}}static fromJSON(e){return new n(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}},As=class n extends Yt{constructor(e=[],t=[],i=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:i,detail:s};let r=[],o=[];a(s),c(i),h(),this.setAttribute("position",new gt(r,3)),this.setAttribute("normal",new gt(r.slice(),3)),this.setAttribute("uv",new gt(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(_){let T=new D,x=new D,v=new D;for(let b=0;b<t.length;b+=3)p(t[b+0],T),p(t[b+1],x),p(t[b+2],v),l(T,x,v,_)}function l(_,T,x,v){let b=v+1,R=[];for(let C=0;C<=b;C++){R[C]=[];let S=_.clone().lerp(x,C/b),w=T.clone().lerp(x,C/b),H=b-C;for(let B=0;B<=H;B++)B===0&&C===b?R[C][B]=S:R[C][B]=S.clone().lerp(w,B/H)}for(let C=0;C<b;C++)for(let S=0;S<2*(b-C)-1;S++){let w=Math.floor(S/2);S%2===0?(m(R[C][w+1]),m(R[C+1][w]),m(R[C][w])):(m(R[C][w+1]),m(R[C+1][w+1]),m(R[C+1][w]))}}function c(_){let T=new D;for(let x=0;x<r.length;x+=3)T.x=r[x+0],T.y=r[x+1],T.z=r[x+2],T.normalize().multiplyScalar(_),r[x+0]=T.x,r[x+1]=T.y,r[x+2]=T.z}function h(){let _=new D;for(let T=0;T<r.length;T+=3){_.x=r[T+0],_.y=r[T+1],_.z=r[T+2];let x=M(_)/2/Math.PI+.5,v=E(_)/Math.PI+.5;o.push(x,1-v)}u(),d()}function d(){for(let _=0;_<o.length;_+=6){let T=o[_+0],x=o[_+2],v=o[_+4],b=Math.max(T,x,v),R=Math.min(T,x,v);b>.9&&R<.1&&(T<.2&&(o[_+0]+=1),x<.2&&(o[_+2]+=1),v<.2&&(o[_+4]+=1))}}function m(_){r.push(_.x,_.y,_.z)}function p(_,T){let x=_*3;T.x=e[x+0],T.y=e[x+1],T.z=e[x+2]}function u(){let _=new D,T=new D,x=new D,v=new D,b=new Fe,R=new Fe,C=new Fe;for(let S=0,w=0;S<r.length;S+=9,w+=6){_.set(r[S+0],r[S+1],r[S+2]),T.set(r[S+3],r[S+4],r[S+5]),x.set(r[S+6],r[S+7],r[S+8]),b.set(o[w+0],o[w+1]),R.set(o[w+2],o[w+3]),C.set(o[w+4],o[w+5]),v.copy(_).add(T).add(x).divideScalar(3);let H=M(v);f(b,w+0,_,H),f(R,w+2,T,H),f(C,w+4,x,H)}}function f(_,T,x,v){v<0&&_.x===1&&(o[T]=_.x-1),x.x===0&&x.z===0&&(o[T]=v/2/Math.PI+.5)}function M(_){return Math.atan2(_.z,-_.x)}function E(_){return Math.atan2(-_.y,Math.sqrt(_.x*_.x+_.z*_.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.vertices,e.indices,e.radius,e.details)}},bi=class n extends As{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2,s=1/i,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-s,-i,0,-s,i,0,s,-i,0,s,i,-s,-i,0,-s,i,0,s,-i,0,s,i,0,-i,0,-s,i,0,-s,-i,0,s,i,0,s],o=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,o,e,t),this.type="DodecahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}};var mr=class n extends As{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2,s=[-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,r,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},Jt=class n extends As{constructor(e=1,t=0){let i=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],s=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(i,s,e,t),this.type="OctahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new n(e.radius,e.detail)}},ct=class n extends Yt{constructor(e=1,t=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:i,heightSegments:s};let r=e/2,o=t/2,a=Math.floor(i),l=Math.floor(s),c=a+1,h=l+1,d=e/a,m=t/l,p=[],u=[],f=[],M=[];for(let E=0;E<h;E++){let _=E*m-o;for(let T=0;T<c;T++){let x=T*d-r;u.push(x,-_,0),f.push(0,0,1),M.push(T/a),M.push(1-E/l)}}for(let E=0;E<l;E++)for(let _=0;_<a;_++){let T=_+c*E,x=_+c*(E+1),v=_+1+c*(E+1),b=_+1+c*E;p.push(T,x,b),p.push(x,v,b)}this.setIndex(p),this.setAttribute("position",new gt(u,3)),this.setAttribute("normal",new gt(f,3)),this.setAttribute("uv",new gt(M,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.widthSegments,e.heightSegments)}},qn=class n extends Yt{constructor(e=.5,t=1,i=32,s=1,r=0,o=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:i,phiSegments:s,thetaStart:r,thetaLength:o},i=Math.max(3,i),s=Math.max(1,s);let a=[],l=[],c=[],h=[],d=e,m=(t-e)/s,p=new D,u=new Fe;for(let f=0;f<=s;f++){for(let M=0;M<=i;M++){let E=r+M/i*o;p.x=d*Math.cos(E),p.y=d*Math.sin(E),l.push(p.x,p.y,p.z),c.push(0,0,1),u.x=(p.x/t+1)/2,u.y=(p.y/t+1)/2,h.push(u.x,u.y)}d+=m}for(let f=0;f<s;f++){let M=f*(i+1);for(let E=0;E<i;E++){let _=E+M,T=_,x=_+i+1,v=_+i+2,b=_+1;a.push(T,x,b),a.push(x,v,b)}}this.setIndex(a),this.setAttribute("position",new gt(l,3)),this.setAttribute("normal",new gt(c,3)),this.setAttribute("uv",new gt(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}};var de=class n extends Yt{constructor(e=1,t=32,i=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:i,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),i=Math.max(2,Math.floor(i));let l=Math.min(o+a,Math.PI),c=0,h=[],d=new D,m=new D,p=[],u=[],f=[],M=[];for(let E=0;E<=i;E++){let _=[],T=E/i,x=0;E===0&&o===0?x=.5/t:E===i&&l===Math.PI&&(x=-.5/t);for(let v=0;v<=t;v++){let b=v/t;d.x=-e*Math.cos(s+b*r)*Math.sin(o+T*a),d.y=e*Math.cos(o+T*a),d.z=e*Math.sin(s+b*r)*Math.sin(o+T*a),u.push(d.x,d.y,d.z),m.copy(d).normalize(),f.push(m.x,m.y,m.z),M.push(b+x,1-T),_.push(c++)}h.push(_)}for(let E=0;E<i;E++)for(let _=0;_<t;_++){let T=h[E][_+1],x=h[E][_],v=h[E+1][_],b=h[E+1][_+1];(E!==0||o>0)&&p.push(T,x,b),(E!==i-1||l<Math.PI)&&p.push(x,v,b)}this.setIndex(p),this.setAttribute("position",new gt(u,3)),this.setAttribute("normal",new gt(f,3)),this.setAttribute("uv",new gt(M,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};var ze=class n extends Yt{constructor(e=1,t=.4,i=12,s=48,r=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:i,tubularSegments:s,arc:r},i=Math.floor(i),s=Math.floor(s);let o=[],a=[],l=[],c=[],h=new D,d=new D,m=new D;for(let p=0;p<=i;p++)for(let u=0;u<=s;u++){let f=u/s*r,M=p/i*Math.PI*2;d.x=(e+t*Math.cos(M))*Math.cos(f),d.y=(e+t*Math.cos(M))*Math.sin(f),d.z=t*Math.sin(M),a.push(d.x,d.y,d.z),h.x=e*Math.cos(f),h.y=e*Math.sin(f),m.subVectors(d,h).normalize(),l.push(m.x,m.y,m.z),c.push(u/s),c.push(p/i)}for(let p=1;p<=i;p++)for(let u=1;u<=s;u++){let f=(s+1)*p+u-1,M=(s+1)*(p-1)+u-1,E=(s+1)*(p-1)+u,_=(s+1)*p+u;o.push(f,M,_),o.push(M,E,_)}this.setIndex(o),this.setAttribute("position",new gt(a,3)),this.setAttribute("normal",new gt(l,3)),this.setAttribute("uv",new gt(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc)}};var In=class n extends Yt{constructor(e=new fr(new D(-1,-1,0),new D(-1,1,0),new D(1,1,0)),t=64,i=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:i,radialSegments:s,closed:r};let o=e.computeFrenetFrames(t,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new D,l=new D,c=new Fe,h=new D,d=[],m=[],p=[],u=[];f(),this.setIndex(u),this.setAttribute("position",new gt(d,3)),this.setAttribute("normal",new gt(m,3)),this.setAttribute("uv",new gt(p,2));function f(){for(let T=0;T<t;T++)M(T);M(r===!1?t:0),_(),E()}function M(T){h=e.getPointAt(T/t,h);let x=o.normals[T],v=o.binormals[T];for(let b=0;b<=s;b++){let R=b/s*Math.PI*2,C=Math.sin(R),S=-Math.cos(R);l.x=S*x.x+C*v.x,l.y=S*x.y+C*v.y,l.z=S*x.z+C*v.z,l.normalize(),m.push(l.x,l.y,l.z),a.x=h.x+i*l.x,a.y=h.y+i*l.y,a.z=h.z+i*l.z,d.push(a.x,a.y,a.z)}}function E(){for(let T=1;T<=t;T++)for(let x=1;x<=s;x++){let v=(s+1)*(T-1)+(x-1),b=(s+1)*T+(x-1),R=(s+1)*T+x,C=(s+1)*(T-1)+x;u.push(v,b,C),u.push(b,R,C)}}function _(){for(let T=0;T<=t;T++)for(let x=0;x<=s;x++)c.x=T/t,c.y=x/s,p.push(c.x,c.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new n(new wl[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}};var Er=class extends Nn{constructor(e){super(),this.isShadowMaterial=!0,this.type="ShadowMaterial",this.color=new ke(0),this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.fog=e.fog,this}};var P=class extends Nn{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new ke(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new ke(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Wl,this.normalScale=new Fe(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new gn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var Ro=class extends Nn{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Ph,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Co=class extends Nn{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function oo(n,e){return!n||n.constructor===e?n:typeof e.BYTES_PER_ELEMENT=="number"?new e(n):Array.prototype.slice.call(n)}function Xu(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}var qi=class{constructor(e,t,i,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(i),this.sampleValues=t,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,i=this._cachedIndex,s=t[i],r=t[i-1];n:{e:{let o;t:{i:if(!(e<s)){for(let a=i+2;;){if(s===void 0){if(e<r)break i;return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===a)break;if(r=s,s=t[++i],e<s)break e}o=t.length;break t}if(!(e>=r)){let a=t[1];e<a&&(i=2,r=a);for(let l=i-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(s=r,r=t[--i-1],e>=r)break e}o=i,i=0;break t}break n}for(;i<o;){let a=i+o>>>1;e<t[a]?o=a:i=a+1}if(s=t[i],r=t[i-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,r,s)}return this.interpolate_(i,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,s=this.valueSize,r=e*s;for(let o=0;o!==s;++o)t[o]=i[r+o];return t}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},Ao=class extends qi{constructor(e,t,i,s){super(e,t,i,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:El,endingEnd:El}}intervalChanged_(e,t,i){let s=this.parameterPositions,r=e-2,o=e+1,a=s[r],l=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case gl:r=e,a=2*t-i;break;case Ml:r=s.length-2,a=t+s[r]-s[r+1];break;default:r=e,a=i}if(l===void 0)switch(this.getSettings_().endingEnd){case gl:o=e,l=2*i-t;break;case Ml:o=1,l=i+s[1]-s[0];break;default:o=e-1,l=t}let c=(i-t)*.5,h=this.valueSize;this._weightPrev=c/(t-a),this._weightNext=c/(l-i),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(e,t,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this._offsetPrev,d=this._offsetNext,m=this._weightPrev,p=this._weightNext,u=(i-t)/(s-t),f=u*u,M=f*u,E=-m*M+2*m*f-m*u,_=(1+m)*M+(-1.5-2*m)*f+(-.5+m)*u+1,T=(-1-p)*M+(1.5+p)*f+.5*u,x=p*M-p*f;for(let v=0;v!==a;++v)r[v]=E*o[h+v]+_*o[c+v]+T*o[l+v]+x*o[d+v];return r}},Ho=class extends qi{constructor(e,t,i,s){super(e,t,i,s)}interpolate_(e,t,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=(i-t)/(s-t),d=1-h;for(let m=0;m!==a;++m)r[m]=o[c+m]*d+o[l+m]*h;return r}},Po=class extends qi{constructor(e,t,i,s){super(e,t,i,s)}interpolate_(e){return this.copySampleValue_(e-1)}},Rn=class{constructor(e,t,i,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=oo(t,this.TimeBufferType),this.values=oo(i,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,i;if(t.toJSON!==this.toJSON)i=t.toJSON(e);else{i={name:e.name,times:oo(e.times,Array),values:oo(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(i.interpolation=s)}return i.type=e.ValueTypeName,i}InterpolantFactoryMethodDiscrete(e){return new Po(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Ho(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Ao(this.times,this.values,this.getValueSize(),e)}setInterpolation(e){let t;switch(e){case $s:t=this.InterpolantFactoryMethodDiscrete;break;case uo:t=this.InterpolantFactoryMethodLinear;break;case ao:t=this.InterpolantFactoryMethodSmooth;break}if(t===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return console.warn("THREE.KeyframeTrack:",i),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return $s;case this.InterpolantFactoryMethodLinear:return uo;case this.InterpolantFactoryMethodSmooth:return ao}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let i=0,s=t.length;i!==s;++i)t[i]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let i=0,s=t.length;i!==s;++i)t[i]*=e}return this}trim(e,t){let i=this.times,s=i.length,r=0,o=s-1;for(;r!==s&&i[r]<e;)++r;for(;o!==-1&&i[o]>t;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=i.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),e=!1);let i=this.times,s=this.values,r=i.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==r;a++){let l=i[a];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,l),e=!1;break}if(o!==null&&o>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,l,o),e=!1;break}o=l}if(s!==void 0&&Xu(s))for(let a=0,l=s.length;a!==l;++a){let c=s[a];if(isNaN(c)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),i=this.getValueSize(),s=this.getInterpolation()===ao,r=e.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=e[a],h=e[a+1];if(c!==h&&(a!==1||c!==e[0]))if(s)l=!0;else{let d=a*i,m=d-i,p=d+i;for(let u=0;u!==i;++u){let f=t[d+u];if(f!==t[m+u]||f!==t[p+u]){l=!0;break}}}if(l){if(a!==o){e[o]=e[a];let d=a*i,m=o*i;for(let p=0;p!==i;++p)t[m+p]=t[d+p]}++o}}if(r>0){e[o]=e[r];for(let a=r*i,l=o*i,c=0;c!==i;++c)t[l+c]=t[a+c];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*i)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),i=this.constructor,s=new i(this.name,e,t);return s.createInterpolant=this.createInterpolant,s}};Rn.prototype.ValueTypeName="";Rn.prototype.TimeBufferType=Float32Array;Rn.prototype.ValueBufferType=Float32Array;Rn.prototype.DefaultInterpolation=uo;var Ri=class extends Rn{constructor(e,t,i){super(e,t,i)}};Ri.prototype.ValueTypeName="bool";Ri.prototype.ValueBufferType=Array;Ri.prototype.DefaultInterpolation=$s;Ri.prototype.InterpolantFactoryMethodLinear=void 0;Ri.prototype.InterpolantFactoryMethodSmooth=void 0;var Io=class extends Rn{constructor(e,t,i,s){super(e,t,i,s)}};Io.prototype.ValueTypeName="color";var Do=class extends Rn{constructor(e,t,i,s){super(e,t,i,s)}};Do.prototype.ValueTypeName="number";var Lo=class extends qi{constructor(e,t,i,s){super(e,t,i,s)}interpolate_(e,t,i,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(i-t)/(s-t),c=e*a;for(let h=c+a;c!==h;c+=4)Zt.slerpFlat(r,0,o,c-a,o,c,l);return r}},gr=class extends Rn{constructor(e,t,i,s){super(e,t,i,s)}InterpolantFactoryMethodLinear(e){return new Lo(this.times,this.values,this.getValueSize(),e)}};gr.prototype.ValueTypeName="quaternion";gr.prototype.InterpolantFactoryMethodSmooth=void 0;var Ci=class extends Rn{constructor(e,t,i){super(e,t,i)}};Ci.prototype.ValueTypeName="string";Ci.prototype.ValueBufferType=Array;Ci.prototype.DefaultInterpolation=$s;Ci.prototype.InterpolantFactoryMethodLinear=void 0;Ci.prototype.InterpolantFactoryMethodSmooth=void 0;var Bo=class extends Rn{constructor(e,t,i,s){super(e,t,i,s)}};Bo.prototype.ValueTypeName="vector";var Go=class{constructor(e,t,i){let s=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,d){return c.push(h,d),this},this.removeHandler=function(h){let d=c.indexOf(h);return d!==-1&&c.splice(d,2),this},this.getHandler=function(h){for(let d=0,m=c.length;d<m;d+=2){let p=c[d],u=c[d+1];if(p.global&&(p.lastIndex=0),p.test(h))return u}return null}}},Yh=new Go,Uo=class{constructor(e){this.manager=e!==void 0?e:Yh,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(e,t){let i=this;return new Promise(function(s,r){i.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}};Uo.DEFAULT_MATERIAL_NAME="__DEFAULT";var Zi=class extends Xt{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new ke(e),this.intensity=t}dispose(){}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,this.groundColor!==void 0&&(t.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(t.object.distance=this.distance),this.angle!==void 0&&(t.object.angle=this.angle),this.decay!==void 0&&(t.object.decay=this.decay),this.penumbra!==void 0&&(t.object.penumbra=this.penumbra),this.shadow!==void 0&&(t.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(t.object.target=this.target.uuid),t}},Mr=class extends Zi{constructor(e,t,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Xt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new ke(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}},pl=new bt,$c=new D,Qc=new D,yr=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Fe(512,512),this.map=null,this.mapPass=null,this.matrix=new bt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Si,this._frameExtents=new Fe(1,1),this._viewportCount=1,this._viewports=[new Pt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera,i=this.matrix;$c.setFromMatrixPosition(e.matrixWorld),t.position.copy($c),Qc.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Qc),t.updateMatrixWorld(),pl.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(pl),i.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),i.multiply(pl)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.mapSize.copy(e.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},_l=class extends yr{constructor(){super(new Wt(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1}updateMatrices(e){let t=this.camera,i=Vi*2*e.angle*this.focus,s=this.mapSize.width/this.mapSize.height,r=e.distance||t.far;(i!==t.fov||s!==t.aspect||r!==t.far)&&(t.fov=i,t.aspect=s,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this}},Ji=class extends Zi{constructor(e,t,i=0,s=Math.PI/3,r=0,o=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(Xt.DEFAULT_UP),this.updateMatrix(),this.target=new Xt,this.distance=i,this.angle=s,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new _l}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}},jc=new bt,Ys=new D,ml=new D,Sl=class extends yr{constructor(){super(new Wt(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new Fe(4,2),this._viewportCount=6,this._viewports=[new Pt(2,1,1,1),new Pt(0,1,1,1),new Pt(3,1,1,1),new Pt(1,1,1,1),new Pt(3,0,1,1),new Pt(1,0,1,1)],this._cubeDirections=[new D(1,0,0),new D(-1,0,0),new D(0,0,1),new D(0,0,-1),new D(0,1,0),new D(0,-1,0)],this._cubeUps=[new D(0,1,0),new D(0,1,0),new D(0,1,0),new D(0,1,0),new D(0,0,1),new D(0,0,-1)]}updateMatrices(e,t=0){let i=this.camera,s=this.matrix,r=e.distance||i.far;r!==i.far&&(i.far=r,i.updateProjectionMatrix()),Ys.setFromMatrixPosition(e.matrixWorld),i.position.copy(Ys),ml.copy(i.position),ml.add(this._cubeDirections[t]),i.up.copy(this._cubeUps[t]),i.lookAt(ml),i.updateMatrixWorld(),s.makeTranslation(-Ys.x,-Ys.y,-Ys.z),jc.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse),this._frustum.setFromProjectionMatrix(jc)}},qt=class extends Zi{constructor(e,t,i=0,s=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=i,this.decay=s,this.shadow=new Sl}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}},Ki=class extends sr{constructor(e=-1,t=1,i=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=i,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,i,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=i-e,o=i+e,a=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},vl=class extends yr{constructor(){super(new Ki(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Hs=class extends Zi{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Xt.DEFAULT_UP),this.updateMatrix(),this.target=new Xt,this.shadow=new vl}dispose(){this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}};var Fo=class extends Wt{constructor(e=[]){super(),this.isArrayCamera=!0,this.cameras=e,this.index=0}};var $l="\\[\\]\\.:\\/",Yu=new RegExp("["+$l+"]","g"),Ql="[^"+$l+"]",qu="[^"+$l.replace("\\.","")+"]",Zu=/((?:WC+[\/:])*)/.source.replace("WC",Ql),Ju=/(WCOD+)?/.source.replace("WCOD",qu),Ku=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ql),$u=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ql),Qu=new RegExp("^"+Zu+Ju+Ku+$u+"$"),ju=["material","materials","bones","map"],bl=class{constructor(e,t,i){let s=i||Ot.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let i=this._targetGroup.nCachedObjects_,s=this._bindings[i];s!==void 0&&s.getValue(e,t)}setValue(e,t){let i=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=i.length;s!==r;++s)i[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].unbind()}},Ot=class n{constructor(e,t,i){this.path=t,this.parsedPath=i||n.parseTrackName(t),this.node=n.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,i){return e&&e.isAnimationObjectGroup?new n.Composite(e,t,i):new n(e,t,i)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(Yu,"")}static parseTrackName(e){let t=Qu.exec(e);if(t===null)throw new Error("PropertyBinding: Cannot parse trackName: "+e);let i={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=i.nodeName&&i.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=i.nodeName.substring(s+1);ju.indexOf(r)!==-1&&(i.nodeName=i.nodeName.substring(0,s),i.objectName=r)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+e);return i}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let i=e.skeleton.getBoneByName(t);if(i!==void 0)return i}if(e.children){let i=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===t||a.uuid===t)return a;let l=i(a.children);if(l)return l}return null},s=i(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)e[t++]=i[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let i=this.resolvedProperty;for(let s=0,r=i.length;s!==r;++s)i[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,i=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=n.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let c=t.objectIndex;switch(i){case"materials":if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[i]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[i]}if(c!==void 0){if(e[c]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let o=e[s];if(o===void 0){let c=t.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?a=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Ot.Composite=bl;Ot.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Ot.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Ot.prototype.GetterByBindingType=[Ot.prototype._getValue_direct,Ot.prototype._getValue_array,Ot.prototype._getValue_arrayElement,Ot.prototype._getValue_toArray];Ot.prototype.SetterByBindingTypeAndVersioning=[[Ot.prototype._setValue_direct,Ot.prototype._setValue_direct_setNeedsUpdate,Ot.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Ot.prototype._setValue_array,Ot.prototype._setValue_array_setNeedsUpdate,Ot.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Ot.prototype._setValue_arrayElement,Ot.prototype._setValue_arrayElement_setNeedsUpdate,Ot.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Ot.prototype._setValue_fromArray,Ot.prototype._setValue_fromArray_setNeedsUpdate,Ot.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Bg=new Float32Array(1);var eh=new bt,xr=class{constructor(e,t,i=0,s=1/0){this.ray=new Wi(e,t),this.near=i,this.far=s,this.camera=null,this.layers=new vs,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,(t.near+t.far)/(t.near-t.far)).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):console.error("THREE.Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return eh.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(eh),this}intersectObject(e,t=!0,i=[]){return Rl(e,this,i,t),i.sort(th),i}intersectObjects(e,t=!0,i=[]){for(let s=0,r=e.length;s<r;s++)Rl(e[s],this,i,t);return i.sort(th),i}};function th(n,e){return n.distance-e.distance}function Rl(n,e,t,i){let s=!0;if(n.layers.test(e.layers)&&n.raycast(e,t)===!1&&(s=!1),s===!0&&i===!0){let r=n.children;for(let o=0,a=r.length;o<a;o++)Rl(r[o],e,t,!0)}}var Ps=class extends To{constructor(e=10,t=10,i=4473924,s=8947848){i=new ke(i),s=new ke(s);let r=t/2,o=e/t,a=e/2,l=[],c=[];for(let m=0,p=0,u=-a;m<=t;m++,u+=o){l.push(-a,0,u,a,0,u),l.push(u,0,-a,u,0,a);let f=m===r?i:s;f.toArray(c,p),p+=3,f.toArray(c,p),p+=3,f.toArray(c,p),p+=3,f.toArray(c,p),p+=3}let h=new Yt;h.setAttribute("position",new gt(l,3)),h.setAttribute("color",new gt(c,3));let d=new lr({vertexColors:!0,toneMapped:!1});super(h,d),this.type="GridHelper"}dispose(){this.geometry.dispose(),this.material.dispose()}};function jl(n,e,t,i){let s=ef(i);switch(t){case Ul:return n*e;case Nl:return n*e;case kl:return n*e*2;case Ol:return n*e/s.components*s.byteLength;case ea:return n*e/s.components*s.byteLength;case zl:return n*e*2/s.components*s.byteLength;case ta:return n*e*2/s.components*s.byteLength;case Fl:return n*e*3/s.components*s.byteLength;case Tn:return n*e*4/s.components*s.byteLength;case na:return n*e*4/s.components*s.byteLength;case _r:case Sr:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case vr:case br:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case sa:case oa:return Math.max(n,16)*Math.max(e,8)/4;case ia:case ra:return Math.max(n,8)*Math.max(e,8)/2;case aa:case la:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case ca:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case ha:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case da:return Math.floor((n+4)/5)*Math.floor((e+3)/4)*16;case ua:return Math.floor((n+4)/5)*Math.floor((e+4)/5)*16;case fa:return Math.floor((n+5)/6)*Math.floor((e+4)/5)*16;case pa:return Math.floor((n+5)/6)*Math.floor((e+5)/6)*16;case ma:return Math.floor((n+7)/8)*Math.floor((e+4)/5)*16;case Ea:return Math.floor((n+7)/8)*Math.floor((e+5)/6)*16;case ga:return Math.floor((n+7)/8)*Math.floor((e+7)/8)*16;case Ma:return Math.floor((n+9)/10)*Math.floor((e+4)/5)*16;case ya:return Math.floor((n+9)/10)*Math.floor((e+5)/6)*16;case xa:return Math.floor((n+9)/10)*Math.floor((e+7)/8)*16;case Ta:return Math.floor((n+9)/10)*Math.floor((e+9)/10)*16;case wa:return Math.floor((n+11)/12)*Math.floor((e+9)/10)*16;case _a:return Math.floor((n+11)/12)*Math.floor((e+11)/12)*16;case Rr:case Sa:case va:return Math.ceil(n/4)*Math.ceil(e/4)*16;case Vl:case ba:return Math.ceil(n/4)*Math.ceil(e/4)*8;case Ra:case Ca:return Math.ceil(n/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function ef(n){switch(n){case Kn:case Ll:return{byteLength:1,components:1};case Is:case Bl:case Pi:return{byteLength:2,components:1};case Qo:case jo:return{byteLength:2,components:4};case Hi:case $o:case $n:return{byteLength:4,components:1};case Gl:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${n}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"175"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="175");function Ed(){let n=null,e=!1,t=null,i=null;function s(r,o){t(r,o),i=n.requestAnimationFrame(s)}return{start:function(){e!==!0&&t!==null&&(i=n.requestAnimationFrame(s),e=!0)},stop:function(){n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){n=r}}}function nf(n){let e=new WeakMap;function t(a,l){let c=a.array,h=a.usage,d=c.byteLength,m=n.createBuffer();n.bindBuffer(l,m),n.bufferData(l,c,h),a.onUploadCallback();let p;if(c instanceof Float32Array)p=n.FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?p=n.HALF_FLOAT:p=n.UNSIGNED_SHORT;else if(c instanceof Int16Array)p=n.SHORT;else if(c instanceof Uint32Array)p=n.UNSIGNED_INT;else if(c instanceof Int32Array)p=n.INT;else if(c instanceof Int8Array)p=n.BYTE;else if(c instanceof Uint8Array)p=n.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)p=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:m,type:p,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:d}}function i(a,l,c){let h=l.array,d=l.updateRanges;if(n.bindBuffer(c,a),d.length===0)n.bufferSubData(c,0,h);else{d.sort((p,u)=>p.start-u.start);let m=0;for(let p=1;p<d.length;p++){let u=d[m],f=d[p];f.start<=u.start+u.count+1?u.count=Math.max(u.count,f.start+f.count-u.start):(++m,d[m]=f)}d.length=m+1;for(let p=0,u=d.length;p<u;p++){let f=d[p];n.bufferSubData(c,f.start*h.BYTES_PER_ELEMENT,h,f.start,f.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let l=e.get(a);l&&(n.deleteBuffer(l.buffer),e.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=e.get(a);(!h||h.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let c=e.get(a);if(c===void 0)e.set(a,t(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(c.buffer,a,l),c.version=a.version}}return{get:s,remove:r,update:o}}var sf=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,rf=`#ifdef USE_ALPHAHASH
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
#endif`,of=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,af=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,lf=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,cf=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,hf=`#ifdef USE_AOMAP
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
#endif`,df=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,uf=`#ifdef USE_BATCHING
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
#endif`,ff=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,pf=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,mf=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Ef=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,gf=`#ifdef USE_IRIDESCENCE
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
#endif`,Mf=`#ifdef USE_BUMPMAP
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
#endif`,yf=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,xf=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Tf=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,wf=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,_f=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Sf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,vf=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,bf=`#if defined( USE_COLOR_ALPHA )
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
#endif`,Rf=`#define PI 3.141592653589793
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
} // validated`,Cf=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,Af=`vec3 transformedNormal = objectNormal;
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
#endif`,Hf=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Pf=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,If=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Df=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Lf="gl_FragColor = linearToOutputTexel( gl_FragColor );",Bf=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Gf=`#ifdef USE_ENVMAP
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
#endif`,Uf=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Ff=`#ifdef USE_ENVMAP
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
#endif`,Nf=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,kf=`#ifdef USE_ENVMAP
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
#endif`,Of=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,zf=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Vf=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Wf=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Xf=`#ifdef USE_GRADIENTMAP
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
}`,Yf=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,qf=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Zf=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Jf=`uniform bool receiveShadow;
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
#endif`,Kf=`#ifdef USE_ENVMAP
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
#endif`,$f=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Qf=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,jf=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,ep=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,tp=`PhysicalMaterial material;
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
#endif`,np=`struct PhysicalMaterial {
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
}`,ip=`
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
#endif`,sp=`#if defined( RE_IndirectDiffuse )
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
#endif`,rp=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,op=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,ap=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,lp=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,cp=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,hp=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,dp=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,up=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,fp=`#if defined( USE_POINTS_UV )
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
#endif`,pp=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,mp=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Ep=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,gp=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Mp=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,yp=`#ifdef USE_MORPHTARGETS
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
#endif`,xp=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Tp=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,wp=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,_p=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Sp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,vp=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,bp=`#ifdef USE_NORMALMAP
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
#endif`,Rp=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Cp=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Ap=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Hp=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Pp=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Ip=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Dp=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Lp=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Bp=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Gp=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Up=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Fp=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Np=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,kp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Op=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,zp=`float getShadowMask() {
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
}`,Vp=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Wp=`#ifdef USE_SKINNING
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
#endif`,Xp=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Yp=`#ifdef USE_SKINNING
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
#endif`,qp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Zp=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Jp=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Kp=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,$p=`#ifdef USE_TRANSMISSION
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
#endif`,Qp=`#ifdef USE_TRANSMISSION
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
#endif`,jp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,e0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,t0=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,n0=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,i0=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,s0=`uniform sampler2D t2D;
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
}`,r0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,o0=`#ifdef ENVMAP_TYPE_CUBE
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
}`,a0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,l0=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,c0=`#include <common>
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
}`,h0=`#if DEPTH_PACKING == 3200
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
}`,d0=`#define DISTANCE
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
}`,u0=`#define DISTANCE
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
}`,f0=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,p0=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,m0=`uniform float scale;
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
}`,E0=`uniform vec3 diffuse;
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
}`,g0=`#include <common>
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
}`,M0=`uniform vec3 diffuse;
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
}`,y0=`#define LAMBERT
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
}`,x0=`#define LAMBERT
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
}`,T0=`#define MATCAP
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
}`,w0=`#define MATCAP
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
}`,_0=`#define NORMAL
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
}`,S0=`#define NORMAL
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
}`,v0=`#define PHONG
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
}`,b0=`#define PHONG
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
}`,R0=`#define STANDARD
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
}`,C0=`#define STANDARD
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
}`,A0=`#define TOON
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
}`,H0=`#define TOON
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
}`,P0=`uniform float size;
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
}`,I0=`uniform vec3 diffuse;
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
}`,D0=`#include <common>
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
}`,L0=`uniform vec3 color;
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
}`,B0=`uniform float rotation;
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
}`,G0=`uniform vec3 diffuse;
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
}`,ft={alphahash_fragment:sf,alphahash_pars_fragment:rf,alphamap_fragment:of,alphamap_pars_fragment:af,alphatest_fragment:lf,alphatest_pars_fragment:cf,aomap_fragment:hf,aomap_pars_fragment:df,batching_pars_vertex:uf,batching_vertex:ff,begin_vertex:pf,beginnormal_vertex:mf,bsdfs:Ef,iridescence_fragment:gf,bumpmap_pars_fragment:Mf,clipping_planes_fragment:yf,clipping_planes_pars_fragment:xf,clipping_planes_pars_vertex:Tf,clipping_planes_vertex:wf,color_fragment:_f,color_pars_fragment:Sf,color_pars_vertex:vf,color_vertex:bf,common:Rf,cube_uv_reflection_fragment:Cf,defaultnormal_vertex:Af,displacementmap_pars_vertex:Hf,displacementmap_vertex:Pf,emissivemap_fragment:If,emissivemap_pars_fragment:Df,colorspace_fragment:Lf,colorspace_pars_fragment:Bf,envmap_fragment:Gf,envmap_common_pars_fragment:Uf,envmap_pars_fragment:Ff,envmap_pars_vertex:Nf,envmap_physical_pars_fragment:Kf,envmap_vertex:kf,fog_vertex:Of,fog_pars_vertex:zf,fog_fragment:Vf,fog_pars_fragment:Wf,gradientmap_pars_fragment:Xf,lightmap_pars_fragment:Yf,lights_lambert_fragment:qf,lights_lambert_pars_fragment:Zf,lights_pars_begin:Jf,lights_toon_fragment:$f,lights_toon_pars_fragment:Qf,lights_phong_fragment:jf,lights_phong_pars_fragment:ep,lights_physical_fragment:tp,lights_physical_pars_fragment:np,lights_fragment_begin:ip,lights_fragment_maps:sp,lights_fragment_end:rp,logdepthbuf_fragment:op,logdepthbuf_pars_fragment:ap,logdepthbuf_pars_vertex:lp,logdepthbuf_vertex:cp,map_fragment:hp,map_pars_fragment:dp,map_particle_fragment:up,map_particle_pars_fragment:fp,metalnessmap_fragment:pp,metalnessmap_pars_fragment:mp,morphinstance_vertex:Ep,morphcolor_vertex:gp,morphnormal_vertex:Mp,morphtarget_pars_vertex:yp,morphtarget_vertex:xp,normal_fragment_begin:Tp,normal_fragment_maps:wp,normal_pars_fragment:_p,normal_pars_vertex:Sp,normal_vertex:vp,normalmap_pars_fragment:bp,clearcoat_normal_fragment_begin:Rp,clearcoat_normal_fragment_maps:Cp,clearcoat_pars_fragment:Ap,iridescence_pars_fragment:Hp,opaque_fragment:Pp,packing:Ip,premultiplied_alpha_fragment:Dp,project_vertex:Lp,dithering_fragment:Bp,dithering_pars_fragment:Gp,roughnessmap_fragment:Up,roughnessmap_pars_fragment:Fp,shadowmap_pars_fragment:Np,shadowmap_pars_vertex:kp,shadowmap_vertex:Op,shadowmask_pars_fragment:zp,skinbase_vertex:Vp,skinning_pars_vertex:Wp,skinning_vertex:Xp,skinnormal_vertex:Yp,specularmap_fragment:qp,specularmap_pars_fragment:Zp,tonemapping_fragment:Jp,tonemapping_pars_fragment:Kp,transmission_fragment:$p,transmission_pars_fragment:Qp,uv_pars_fragment:jp,uv_pars_vertex:e0,uv_vertex:t0,worldpos_vertex:n0,background_vert:i0,background_frag:s0,backgroundCube_vert:r0,backgroundCube_frag:o0,cube_vert:a0,cube_frag:l0,depth_vert:c0,depth_frag:h0,distanceRGBA_vert:d0,distanceRGBA_frag:u0,equirect_vert:f0,equirect_frag:p0,linedashed_vert:m0,linedashed_frag:E0,meshbasic_vert:g0,meshbasic_frag:M0,meshlambert_vert:y0,meshlambert_frag:x0,meshmatcap_vert:T0,meshmatcap_frag:w0,meshnormal_vert:_0,meshnormal_frag:S0,meshphong_vert:v0,meshphong_frag:b0,meshphysical_vert:R0,meshphysical_frag:C0,meshtoon_vert:A0,meshtoon_frag:H0,points_vert:P0,points_frag:I0,shadow_vert:D0,shadow_frag:L0,sprite_vert:B0,sprite_frag:G0},Oe={common:{diffuse:{value:new ke(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new dt},alphaMap:{value:null},alphaMapTransform:{value:new dt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new dt}},envmap:{envMap:{value:null},envMapRotation:{value:new dt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new dt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new dt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new dt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new dt},normalScale:{value:new Fe(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new dt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new dt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new dt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new dt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new ke(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new ke(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new dt},alphaTest:{value:0},uvTransform:{value:new dt}},sprite:{diffuse:{value:new ke(16777215)},opacity:{value:1},center:{value:new Fe(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new dt},alphaMap:{value:null},alphaMapTransform:{value:new dt},alphaTest:{value:0}}},Qn={basic:{uniforms:pn([Oe.common,Oe.specularmap,Oe.envmap,Oe.aomap,Oe.lightmap,Oe.fog]),vertexShader:ft.meshbasic_vert,fragmentShader:ft.meshbasic_frag},lambert:{uniforms:pn([Oe.common,Oe.specularmap,Oe.envmap,Oe.aomap,Oe.lightmap,Oe.emissivemap,Oe.bumpmap,Oe.normalmap,Oe.displacementmap,Oe.fog,Oe.lights,{emissive:{value:new ke(0)}}]),vertexShader:ft.meshlambert_vert,fragmentShader:ft.meshlambert_frag},phong:{uniforms:pn([Oe.common,Oe.specularmap,Oe.envmap,Oe.aomap,Oe.lightmap,Oe.emissivemap,Oe.bumpmap,Oe.normalmap,Oe.displacementmap,Oe.fog,Oe.lights,{emissive:{value:new ke(0)},specular:{value:new ke(1118481)},shininess:{value:30}}]),vertexShader:ft.meshphong_vert,fragmentShader:ft.meshphong_frag},standard:{uniforms:pn([Oe.common,Oe.envmap,Oe.aomap,Oe.lightmap,Oe.emissivemap,Oe.bumpmap,Oe.normalmap,Oe.displacementmap,Oe.roughnessmap,Oe.metalnessmap,Oe.fog,Oe.lights,{emissive:{value:new ke(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ft.meshphysical_vert,fragmentShader:ft.meshphysical_frag},toon:{uniforms:pn([Oe.common,Oe.aomap,Oe.lightmap,Oe.emissivemap,Oe.bumpmap,Oe.normalmap,Oe.displacementmap,Oe.gradientmap,Oe.fog,Oe.lights,{emissive:{value:new ke(0)}}]),vertexShader:ft.meshtoon_vert,fragmentShader:ft.meshtoon_frag},matcap:{uniforms:pn([Oe.common,Oe.bumpmap,Oe.normalmap,Oe.displacementmap,Oe.fog,{matcap:{value:null}}]),vertexShader:ft.meshmatcap_vert,fragmentShader:ft.meshmatcap_frag},points:{uniforms:pn([Oe.points,Oe.fog]),vertexShader:ft.points_vert,fragmentShader:ft.points_frag},dashed:{uniforms:pn([Oe.common,Oe.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ft.linedashed_vert,fragmentShader:ft.linedashed_frag},depth:{uniforms:pn([Oe.common,Oe.displacementmap]),vertexShader:ft.depth_vert,fragmentShader:ft.depth_frag},normal:{uniforms:pn([Oe.common,Oe.bumpmap,Oe.normalmap,Oe.displacementmap,{opacity:{value:1}}]),vertexShader:ft.meshnormal_vert,fragmentShader:ft.meshnormal_frag},sprite:{uniforms:pn([Oe.sprite,Oe.fog]),vertexShader:ft.sprite_vert,fragmentShader:ft.sprite_frag},background:{uniforms:{uvTransform:{value:new dt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ft.background_vert,fragmentShader:ft.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new dt}},vertexShader:ft.backgroundCube_vert,fragmentShader:ft.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ft.cube_vert,fragmentShader:ft.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ft.equirect_vert,fragmentShader:ft.equirect_frag},distanceRGBA:{uniforms:pn([Oe.common,Oe.displacementmap,{referencePosition:{value:new D},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ft.distanceRGBA_vert,fragmentShader:ft.distanceRGBA_frag},shadow:{uniforms:pn([Oe.lights,Oe.fog,{color:{value:new ke(0)},opacity:{value:1}}]),vertexShader:ft.shadow_vert,fragmentShader:ft.shadow_frag}};Qn.physical={uniforms:pn([Qn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new dt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new dt},clearcoatNormalScale:{value:new Fe(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new dt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new dt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new dt},sheen:{value:0},sheenColor:{value:new ke(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new dt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new dt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new dt},transmissionSamplerSize:{value:new Fe},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new dt},attenuationDistance:{value:0},attenuationColor:{value:new ke(0)},specularColor:{value:new ke(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new dt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new dt},anisotropyVector:{value:new Fe},anisotropyMap:{value:null},anisotropyMapTransform:{value:new dt}}]),vertexShader:ft.meshphysical_vert,fragmentShader:ft.meshphysical_frag};var Ha={r:0,b:0,g:0},es=new gn,U0=new bt;function F0(n,e,t,i,s,r,o){let a=new ke(0),l=r===!0?0:1,c,h,d=null,m=0,p=null;function u(T){let x=T.isScene===!0?T.background:null;return x&&x.isTexture&&(x=(T.backgroundBlurriness>0?t:e).get(x)),x}function f(T){let x=!1,v=u(T);v===null?E(a,l):v&&v.isColor&&(E(v,1),x=!0);let b=n.xr.getEnvironmentBlendMode();b==="additive"?i.buffers.color.setClear(0,0,0,1,o):b==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,o),(n.autoClear||x)&&(i.buffers.depth.setTest(!0),i.buffers.depth.setMask(!0),i.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function M(T,x){let v=u(x);v&&(v.isCubeTexture||v.mapping===Tr)?(h===void 0&&(h=new g(new X(1,1,1),new an({name:"BackgroundCubeMaterial",uniforms:ji(Qn.backgroundCube.uniforms),vertexShader:Qn.backgroundCube.vertexShader,fragmentShader:Qn.backgroundCube.fragmentShader,side:cn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(b,R,C){this.matrixWorld.copyPosition(C.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),es.copy(x.backgroundRotation),es.x*=-1,es.y*=-1,es.z*=-1,v.isCubeTexture&&v.isRenderTargetTexture===!1&&(es.y*=-1,es.z*=-1),h.material.uniforms.envMap.value=v,h.material.uniforms.flipEnvMap.value=v.isCubeTexture&&v.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=x.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(U0.makeRotationFromEuler(es)),h.material.toneMapped=Ct.getTransfer(v.colorSpace)!==It,(d!==v||m!==v.version||p!==n.toneMapping)&&(h.material.needsUpdate=!0,d=v,m=v.version,p=n.toneMapping),h.layers.enableAll(),T.unshift(h,h.geometry,h.material,0,0,null)):v&&v.isTexture&&(c===void 0&&(c=new g(new ct(2,2),new an({name:"BackgroundMaterial",uniforms:ji(Qn.background.uniforms),vertexShader:Qn.background.vertexShader,fragmentShader:Qn.background.fragmentShader,side:ai,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(c)),c.material.uniforms.t2D.value=v,c.material.uniforms.backgroundIntensity.value=x.backgroundIntensity,c.material.toneMapped=Ct.getTransfer(v.colorSpace)!==It,v.matrixAutoUpdate===!0&&v.updateMatrix(),c.material.uniforms.uvTransform.value.copy(v.matrix),(d!==v||m!==v.version||p!==n.toneMapping)&&(c.material.needsUpdate=!0,d=v,m=v.version,p=n.toneMapping),c.layers.enableAll(),T.unshift(c,c.geometry,c.material,0,0,null))}function E(T,x){T.getRGB(Ha,Jl(n)),i.buffers.color.setClear(Ha.r,Ha.g,Ha.b,x,o)}function _(){h!==void 0&&(h.geometry.dispose(),h.material.dispose(),h=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return a},setClearColor:function(T,x=1){a.set(T),l=x,E(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(T){l=T,E(a,l)},render:f,addToRenderList:M,dispose:_}}function N0(n,e){let t=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},s=m(null),r=s,o=!1;function a(w,H,B,U,F){let z=!1,V=d(U,B,H);r!==V&&(r=V,c(r.object)),z=p(w,U,B,F),z&&u(w,U,B,F),F!==null&&e.update(F,n.ELEMENT_ARRAY_BUFFER),(z||o)&&(o=!1,x(w,H,B,U),F!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.get(F).buffer))}function l(){return n.createVertexArray()}function c(w){return n.bindVertexArray(w)}function h(w){return n.deleteVertexArray(w)}function d(w,H,B){let U=B.wireframe===!0,F=i[w.id];F===void 0&&(F={},i[w.id]=F);let z=F[H.id];z===void 0&&(z={},F[H.id]=z);let V=z[U];return V===void 0&&(V=m(l()),z[U]=V),V}function m(w){let H=[],B=[],U=[];for(let F=0;F<t;F++)H[F]=0,B[F]=0,U[F]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:H,enabledAttributes:B,attributeDivisors:U,object:w,attributes:{},index:null}}function p(w,H,B,U){let F=r.attributes,z=H.attributes,V=0,te=B.getAttributes();for(let O in te)if(te[O].location>=0){let le=F[O],Se=z[O];if(Se===void 0&&(O==="instanceMatrix"&&w.instanceMatrix&&(Se=w.instanceMatrix),O==="instanceColor"&&w.instanceColor&&(Se=w.instanceColor)),le===void 0||le.attribute!==Se||Se&&le.data!==Se.data)return!0;V++}return r.attributesNum!==V||r.index!==U}function u(w,H,B,U){let F={},z=H.attributes,V=0,te=B.getAttributes();for(let O in te)if(te[O].location>=0){let le=z[O];le===void 0&&(O==="instanceMatrix"&&w.instanceMatrix&&(le=w.instanceMatrix),O==="instanceColor"&&w.instanceColor&&(le=w.instanceColor));let Se={};Se.attribute=le,le&&le.data&&(Se.data=le.data),F[O]=Se,V++}r.attributes=F,r.attributesNum=V,r.index=U}function f(){let w=r.newAttributes;for(let H=0,B=w.length;H<B;H++)w[H]=0}function M(w){E(w,0)}function E(w,H){let B=r.newAttributes,U=r.enabledAttributes,F=r.attributeDivisors;B[w]=1,U[w]===0&&(n.enableVertexAttribArray(w),U[w]=1),F[w]!==H&&(n.vertexAttribDivisor(w,H),F[w]=H)}function _(){let w=r.newAttributes,H=r.enabledAttributes;for(let B=0,U=H.length;B<U;B++)H[B]!==w[B]&&(n.disableVertexAttribArray(B),H[B]=0)}function T(w,H,B,U,F,z,V){V===!0?n.vertexAttribIPointer(w,H,B,F,z):n.vertexAttribPointer(w,H,B,U,F,z)}function x(w,H,B,U){f();let F=U.attributes,z=B.getAttributes(),V=H.defaultAttributeValues;for(let te in z){let O=z[te];if(O.location>=0){let Q=F[te];if(Q===void 0&&(te==="instanceMatrix"&&w.instanceMatrix&&(Q=w.instanceMatrix),te==="instanceColor"&&w.instanceColor&&(Q=w.instanceColor)),Q!==void 0){let le=Q.normalized,Se=Q.itemSize,he=e.get(Q);if(he===void 0)continue;let fe=he.buffer,J=he.type,ue=he.bytesPerElement,pe=J===n.INT||J===n.UNSIGNED_INT||Q.gpuType===$o;if(Q.isInterleavedBufferAttribute){let ve=Q.data,W=ve.stride,Te=Q.offset;if(ve.isInstancedInterleavedBuffer){for(let $=0;$<O.locationSize;$++)E(O.location+$,ve.meshPerAttribute);w.isInstancedMesh!==!0&&U._maxInstanceCount===void 0&&(U._maxInstanceCount=ve.meshPerAttribute*ve.count)}else for(let $=0;$<O.locationSize;$++)M(O.location+$);n.bindBuffer(n.ARRAY_BUFFER,fe);for(let $=0;$<O.locationSize;$++)T(O.location+$,Se/O.locationSize,J,le,W*ue,(Te+Se/O.locationSize*$)*ue,pe)}else{if(Q.isInstancedBufferAttribute){for(let ve=0;ve<O.locationSize;ve++)E(O.location+ve,Q.meshPerAttribute);w.isInstancedMesh!==!0&&U._maxInstanceCount===void 0&&(U._maxInstanceCount=Q.meshPerAttribute*Q.count)}else for(let ve=0;ve<O.locationSize;ve++)M(O.location+ve);n.bindBuffer(n.ARRAY_BUFFER,fe);for(let ve=0;ve<O.locationSize;ve++)T(O.location+ve,Se/O.locationSize,J,le,Se*ue,Se/O.locationSize*ve*ue,pe)}}else if(V!==void 0){let le=V[te];if(le!==void 0)switch(le.length){case 2:n.vertexAttrib2fv(O.location,le);break;case 3:n.vertexAttrib3fv(O.location,le);break;case 4:n.vertexAttrib4fv(O.location,le);break;default:n.vertexAttrib1fv(O.location,le)}}}}_()}function v(){C();for(let w in i){let H=i[w];for(let B in H){let U=H[B];for(let F in U)h(U[F].object),delete U[F];delete H[B]}delete i[w]}}function b(w){if(i[w.id]===void 0)return;let H=i[w.id];for(let B in H){let U=H[B];for(let F in U)h(U[F].object),delete U[F];delete H[B]}delete i[w.id]}function R(w){for(let H in i){let B=i[H];if(B[w.id]===void 0)continue;let U=B[w.id];for(let F in U)h(U[F].object),delete U[F];delete B[w.id]}}function C(){S(),o=!0,r!==s&&(r=s,c(r.object))}function S(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:C,resetDefaultState:S,dispose:v,releaseStatesOfGeometry:b,releaseStatesOfProgram:R,initAttributes:f,enableAttribute:M,disableUnusedAttributes:_}}function k0(n,e,t){let i;function s(c){i=c}function r(c,h){n.drawArrays(i,c,h),t.update(h,i,1)}function o(c,h,d){d!==0&&(n.drawArraysInstanced(i,c,h,d),t.update(h,i,d))}function a(c,h,d){if(d===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,c,0,h,0,d);let p=0;for(let u=0;u<d;u++)p+=h[u];t.update(p,i,1)}function l(c,h,d,m){if(d===0)return;let p=e.get("WEBGL_multi_draw");if(p===null)for(let u=0;u<c.length;u++)o(c[u],h[u],m[u]);else{p.multiDrawArraysInstancedWEBGL(i,c,0,h,0,m,0,d);let u=0;for(let f=0;f<d;f++)u+=h[f]*m[f];t.update(u,i,1)}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=l}function O0(n,e,t,i){let s;function r(){if(s!==void 0)return s;if(e.has("EXT_texture_filter_anisotropic")===!0){let R=e.get("EXT_texture_filter_anisotropic");s=n.getParameter(R.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(R){return!(R!==Tn&&i.convert(R)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(R){let C=R===Pi&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(R!==Kn&&i.convert(R)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE)&&R!==$n&&!C)}function l(R){if(R==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";R="mediump"}return R==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let d=t.logarithmicDepthBuffer===!0,m=t.reverseDepthBuffer===!0&&e.has("EXT_clip_control"),p=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),u=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=n.getParameter(n.MAX_TEXTURE_SIZE),M=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),E=n.getParameter(n.MAX_VERTEX_ATTRIBS),_=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),T=n.getParameter(n.MAX_VARYING_VECTORS),x=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),v=u>0,b=n.getParameter(n.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:d,reverseDepthBuffer:m,maxTextures:p,maxVertexTextures:u,maxTextureSize:f,maxCubemapSize:M,maxAttributes:E,maxVertexUniforms:_,maxVaryings:T,maxFragmentUniforms:x,vertexTextures:v,maxSamples:b}}function z0(n){let e=this,t=null,i=0,s=!1,r=!1,o=new Hn,a=new dt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(d,m){let p=d.length!==0||m||i!==0||s;return s=m,i=d.length,p},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,m){t=h(d,m,0)},this.setState=function(d,m,p){let u=d.clippingPlanes,f=d.clipIntersection,M=d.clipShadows,E=n.get(d);if(!s||u===null||u.length===0||r&&!M)r?h(null):c();else{let _=r?0:i,T=_*4,x=E.clippingState||null;l.value=x,x=h(u,m,T,p);for(let v=0;v!==T;++v)x[v]=t[v];E.clippingState=x,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=_}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0}function h(d,m,p,u){let f=d!==null?d.length:0,M=null;if(f!==0){if(M=l.value,u!==!0||M===null){let E=p+f*4,_=m.matrixWorldInverse;a.getNormalMatrix(_),(M===null||M.length<E)&&(M=new Float32Array(E));for(let T=0,x=p;T!==f;++T,x+=4)o.copy(d[T]).applyMatrix4(_,a),o.normal.toArray(M,x),M[x+3]=o.constant}l.value=M,l.needsUpdate=!0}return e.numPlanes=f,e.numIntersection=0,M}}function V0(n){let e=new WeakMap;function t(o,a){return a===Zo?o.mapping=$i:a===Jo&&(o.mapping=Qi),o}function i(o){if(o&&o.isTexture){let a=o.mapping;if(a===Zo||a===Jo)if(e.has(o)){let l=e.get(o).texture;return t(l,o.mapping)}else{let l=o.image;if(l&&l.height>0){let c=new go(l.height);return c.fromEquirectangularTexture(n,o),e.set(o,c),o.addEventListener("dispose",s),t(c.texture,o.mapping)}else return null}}return o}function s(o){let a=o.target;a.removeEventListener("dispose",s);let l=e.get(a);l!==void 0&&(e.delete(a),l.dispose())}function r(){e=new WeakMap}return{get:i,dispose:r}}var Fs=4,qh=[.125,.215,.35,.446,.526,.582],is=20,ec=new Ki,Zh=new ke,tc=null,nc=0,ic=0,sc=!1,ns=(1+Math.sqrt(5))/2,Us=1/ns,Jh=[new D(-ns,Us,0),new D(ns,Us,0),new D(-Us,0,ns),new D(Us,0,ns),new D(0,ns,-Us),new D(0,ns,Us),new D(-1,1,-1),new D(1,1,-1),new D(-1,1,1),new D(1,1,1)],W0=new D,Da=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,i=.1,s=100,r={}){let{size:o=256,position:a=W0}=r;tc=this._renderer.getRenderTarget(),nc=this._renderer.getActiveCubeFace(),ic=this._renderer.getActiveMipmapLevel(),sc=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);let l=this._allocateTargets();return l.depthBuffer=!0,this._sceneToCubeUV(e,i,s,l,a),t>0&&this._blur(l,0,0,t),this._applyPMREM(l),this._cleanup(l),l}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Qh(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=$h(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(tc,nc,ic),this._renderer.xr.enabled=sc,e.scissorTest=!1,Pa(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===$i||e.mapping===Qi?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),tc=this._renderer.getRenderTarget(),nc=this._renderer.getActiveCubeFace(),ic=this._renderer.getActiveMipmapLevel(),sc=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let i=t||this._allocateTargets();return this._textureToCubeUV(e,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,i={magFilter:Fn,minFilter:Fn,generateMipmaps:!1,type:Pi,format:Tn,colorSpace:zi,depthBuffer:!1},s=Kh(e,t,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Kh(e,t,i);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=X0(r)),this._blurMaterial=Y0(r,e,t)}return s}_compileMaterial(e){let t=new g(this._lodPlanes[0],e);this._renderer.compile(t,ec)}_sceneToCubeUV(e,t,i,s,r){let l=new Wt(90,1,t,i),c=[1,-1,1,1,1,1],h=[1,1,1,-1,-1,-1],d=this._renderer,m=d.autoClear,p=d.toneMapping;d.getClearColor(Zh),d.toneMapping=di,d.autoClear=!1;let u=new De({name:"PMREM.Background",side:cn,depthWrite:!1,depthTest:!1}),f=new g(new X,u),M=!1,E=e.background;E?E.isColor&&(u.color.copy(E),e.background=null,M=!0):(u.color.copy(Zh),M=!0);for(let _=0;_<6;_++){let T=_%3;T===0?(l.up.set(0,c[_],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x+h[_],r.y,r.z)):T===1?(l.up.set(0,0,c[_]),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y+h[_],r.z)):(l.up.set(0,c[_],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y,r.z+h[_]));let x=this._cubeSize;Pa(s,T*x,_>2?x:0,x,x),d.setRenderTarget(s),M&&d.render(f,l),d.render(e,l)}f.geometry.dispose(),f.material.dispose(),d.toneMapping=p,d.autoClear=m,e.background=E}_textureToCubeUV(e,t){let i=this._renderer,s=e.mapping===$i||e.mapping===Qi;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Qh()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=$h());let r=s?this._cubemapMaterial:this._equirectMaterial,o=new g(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=e;let l=this._cubeSize;Pa(t,0,0,3*l,2*l),i.setRenderTarget(t),i.render(o,ec)}_applyPMREM(e){let t=this._renderer,i=t.autoClear;t.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=Jh[(s-r-1)%Jh.length];this._blur(e,r-1,r,o,a)}t.autoClear=i}_blur(e,t,i,s,r){let o=this._pingPongRenderTarget;this._halfBlur(e,o,t,i,s,"latitudinal",r),this._halfBlur(o,e,i,i,s,"longitudinal",r)}_halfBlur(e,t,i,s,r,o,a){let l=this._renderer,c=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,d=new g(this._lodPlanes[s],c),m=c.uniforms,p=this._sizeLods[i]-1,u=isFinite(r)?Math.PI/(2*p):2*Math.PI/(2*is-1),f=r/u,M=isFinite(r)?1+Math.floor(h*f):is;M>is&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${M} samples when the maximum is set to ${is}`);let E=[],_=0;for(let R=0;R<is;++R){let C=R/f,S=Math.exp(-C*C/2);E.push(S),R===0?_+=S:R<M&&(_+=2*S)}for(let R=0;R<E.length;R++)E[R]=E[R]/_;m.envMap.value=e.texture,m.samples.value=M,m.weights.value=E,m.latitudinal.value=o==="latitudinal",a&&(m.poleAxis.value=a);let{_lodMax:T}=this;m.dTheta.value=u,m.mipInt.value=T-i;let x=this._sizeLods[s],v=3*x*(s>T-Fs?s-T+Fs:0),b=4*(this._cubeSize-x);Pa(t,v,b,3*x,2*x),l.setRenderTarget(t),l.render(d,ec)}};function X0(n){let e=[],t=[],i=[],s=n,r=n-Fs+1+qh.length;for(let o=0;o<r;o++){let a=Math.pow(2,s);t.push(a);let l=1/a;o>n-Fs?l=qh[o-n+Fs-1]:o===0&&(l=0),i.push(l);let c=1/(a-2),h=-c,d=1+c,m=[h,h,d,h,d,d,h,h,d,d,h,d],p=6,u=6,f=3,M=2,E=1,_=new Float32Array(f*u*p),T=new Float32Array(M*u*p),x=new Float32Array(E*u*p);for(let b=0;b<p;b++){let R=b%3*2/3-1,C=b>2?0:-1,S=[R,C,0,R+2/3,C,0,R+2/3,C+1,0,R,C,0,R+2/3,C+1,0,R,C+1,0];_.set(S,f*u*b),T.set(m,M*u*b);let w=[b,b,b,b,b,b];x.set(w,E*u*b)}let v=new Yt;v.setAttribute("position",new on(_,f)),v.setAttribute("uv",new on(T,M)),v.setAttribute("faceIndex",new on(x,E)),e.push(v),s>Fs&&s--}return{lodPlanes:e,sizeLods:t,sigmas:i}}function Kh(n,e,t){let i=new Pn(n,e,t);return i.texture.mapping=Tr,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Pa(n,e,t,i,s){n.viewport.set(e,t,i,s),n.scissor.set(e,t,i,s)}function Y0(n,e,t){let i=new Float32Array(is),s=new D(0,1,0);return new an({name:"SphericalGaussianBlur",defines:{n:is,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${n}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:pc(),fragmentShader:`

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
		`,blending:hi,depthTest:!1,depthWrite:!1})}function $h(){return new an({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:pc(),fragmentShader:`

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
		`,blending:hi,depthTest:!1,depthWrite:!1})}function Qh(){return new an({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:pc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:hi,depthTest:!1,depthWrite:!1})}function pc(){return`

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
	`}function q0(n){let e=new WeakMap,t=null;function i(a){if(a&&a.isTexture){let l=a.mapping,c=l===Zo||l===Jo,h=l===$i||l===Qi;if(c||h){let d=e.get(a),m=d!==void 0?d.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==m)return t===null&&(t=new Da(n)),d=c?t.fromEquirectangular(a,d):t.fromCubemap(a,d),d.texture.pmremVersion=a.pmremVersion,e.set(a,d),d.texture;if(d!==void 0)return d.texture;{let p=a.image;return c&&p&&p.height>0||h&&p&&s(p)?(t===null&&(t=new Da(n)),d=c?t.fromEquirectangular(a):t.fromCubemap(a),d.texture.pmremVersion=a.pmremVersion,e.set(a,d),a.addEventListener("dispose",r),d.texture):null}}}return a}function s(a){let l=0,c=6;for(let h=0;h<c;h++)a[h]!==void 0&&l++;return l===c}function r(a){let l=a.target;l.removeEventListener("dispose",r);let c=e.get(l);c!==void 0&&(e.delete(l),c.dispose())}function o(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:i,dispose:o}}function Z0(n){let e={};function t(i){if(e[i]!==void 0)return e[i];let s;switch(i){case"WEBGL_depth_texture":s=n.getExtension("WEBGL_depth_texture")||n.getExtension("MOZ_WEBGL_depth_texture")||n.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=n.getExtension("EXT_texture_filter_anisotropic")||n.getExtension("MOZ_EXT_texture_filter_anisotropic")||n.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=n.getExtension("WEBGL_compressed_texture_s3tc")||n.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=n.getExtension("WEBGL_compressed_texture_pvrtc")||n.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=n.getExtension(i)}return e[i]=s,s}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){let s=t(i);return s===null&&Cr("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function J0(n,e,t,i){let s={},r=new WeakMap;function o(d){let m=d.target;m.index!==null&&e.remove(m.index);for(let u in m.attributes)e.remove(m.attributes[u]);m.removeEventListener("dispose",o),delete s[m.id];let p=r.get(m);p&&(e.remove(p),r.delete(m)),i.releaseStatesOfGeometry(m),m.isInstancedBufferGeometry===!0&&delete m._maxInstanceCount,t.memory.geometries--}function a(d,m){return s[m.id]===!0||(m.addEventListener("dispose",o),s[m.id]=!0,t.memory.geometries++),m}function l(d){let m=d.attributes;for(let p in m)e.update(m[p],n.ARRAY_BUFFER)}function c(d){let m=[],p=d.index,u=d.attributes.position,f=0;if(p!==null){let _=p.array;f=p.version;for(let T=0,x=_.length;T<x;T+=3){let v=_[T+0],b=_[T+1],R=_[T+2];m.push(v,b,b,R,R,v)}}else if(u!==void 0){let _=u.array;f=u.version;for(let T=0,x=_.length/3-1;T<x;T+=3){let v=T+0,b=T+1,R=T+2;m.push(v,b,b,R,R,v)}}else return;let M=new(Zl(m)?ir:nr)(m,1);M.version=f;let E=r.get(d);E&&e.remove(E),r.set(d,M)}function h(d){let m=r.get(d);if(m){let p=d.index;p!==null&&m.version<p.version&&c(d)}else c(d);return r.get(d)}return{get:a,update:l,getWireframeAttribute:h}}function K0(n,e,t){let i;function s(m){i=m}let r,o;function a(m){r=m.type,o=m.bytesPerElement}function l(m,p){n.drawElements(i,p,r,m*o),t.update(p,i,1)}function c(m,p,u){u!==0&&(n.drawElementsInstanced(i,p,r,m*o,u),t.update(p,i,u))}function h(m,p,u){if(u===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,p,0,r,m,0,u);let M=0;for(let E=0;E<u;E++)M+=p[E];t.update(M,i,1)}function d(m,p,u,f){if(u===0)return;let M=e.get("WEBGL_multi_draw");if(M===null)for(let E=0;E<m.length;E++)c(m[E]/o,p[E],f[E]);else{M.multiDrawElementsInstancedWEBGL(i,p,0,r,m,0,f,0,u);let E=0;for(let _=0;_<u;_++)E+=p[_]*f[_];t.update(E,i,1)}}this.setMode=s,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=d}function $0(n){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,o,a){switch(t.calls++,o){case n.TRIANGLES:t.triangles+=a*(r/3);break;case n.LINES:t.lines+=a*(r/2);break;case n.LINE_STRIP:t.lines+=a*(r-1);break;case n.LINE_LOOP:t.lines+=a*r;break;case n.POINTS:t.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:s,update:i}}function Q0(n,e,t){let i=new WeakMap,s=new Pt;function r(o,a,l){let c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,d=h!==void 0?h.length:0,m=i.get(a);if(m===void 0||m.count!==d){let S=function(){R.dispose(),i.delete(a),a.removeEventListener("dispose",S)};m!==void 0&&m.texture.dispose();let p=a.morphAttributes.position!==void 0,u=a.morphAttributes.normal!==void 0,f=a.morphAttributes.color!==void 0,M=a.morphAttributes.position||[],E=a.morphAttributes.normal||[],_=a.morphAttributes.color||[],T=0;p===!0&&(T=1),u===!0&&(T=2),f===!0&&(T=3);let x=a.attributes.position.count*T,v=1;x>e.maxTextureSize&&(v=Math.ceil(x/e.maxTextureSize),x=e.maxTextureSize);let b=new Float32Array(x*v*4*d),R=new tr(b,x,v,d);R.type=$n,R.needsUpdate=!0;let C=T*4;for(let w=0;w<d;w++){let H=M[w],B=E[w],U=_[w],F=x*v*4*w;for(let z=0;z<H.count;z++){let V=z*C;p===!0&&(s.fromBufferAttribute(H,z),b[F+V+0]=s.x,b[F+V+1]=s.y,b[F+V+2]=s.z,b[F+V+3]=0),u===!0&&(s.fromBufferAttribute(B,z),b[F+V+4]=s.x,b[F+V+5]=s.y,b[F+V+6]=s.z,b[F+V+7]=0),f===!0&&(s.fromBufferAttribute(U,z),b[F+V+8]=s.x,b[F+V+9]=s.y,b[F+V+10]=s.z,b[F+V+11]=U.itemSize===4?s.w:1)}}m={count:d,texture:R,size:new Fe(x,v)},i.set(a,m),a.addEventListener("dispose",S)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(n,"morphTexture",o.morphTexture,t);else{let p=0;for(let f=0;f<c.length;f++)p+=c[f];let u=a.morphTargetsRelative?1:1-p;l.getUniforms().setValue(n,"morphTargetBaseInfluence",u),l.getUniforms().setValue(n,"morphTargetInfluences",c)}l.getUniforms().setValue(n,"morphTargetsTexture",m.texture,t),l.getUniforms().setValue(n,"morphTargetsTextureSize",m.size)}return{update:r}}function j0(n,e,t,i){let s=new WeakMap;function r(l){let c=i.render.frame,h=l.geometry,d=e.get(l,h);if(s.get(d)!==c&&(e.update(d),s.set(d,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",a)===!1&&l.addEventListener("dispose",a),s.get(l)!==c&&(t.update(l.instanceMatrix,n.ARRAY_BUFFER),l.instanceColor!==null&&t.update(l.instanceColor,n.ARRAY_BUFFER),s.set(l,c))),l.isSkinnedMesh){let m=l.skeleton;s.get(m)!==c&&(m.update(),s.set(m,c))}return d}function o(){s=new WeakMap}function a(l){let c=l.target;c.removeEventListener("dispose",a),t.remove(c.instanceMatrix),c.instanceColor!==null&&t.remove(c.instanceColor)}return{update:r,dispose:o}}var gd=new En,jh=new cr(1,1),Md=new tr,yd=new mo,xd=new rr,ed=[],td=[],nd=new Float32Array(16),id=new Float32Array(9),sd=new Float32Array(4);function ks(n,e,t){let i=n[0];if(i<=0||i>0)return n;let s=e*t,r=ed[s];if(r===void 0&&(r=new Float32Array(s),ed[s]=r),e!==0){i.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,n[o].toArray(r,a)}return r}function jt(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function en(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function Ba(n,e){let t=td[e];t===void 0&&(t=new Int32Array(e),td[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function em(n,e){let t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function tm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(jt(t,e))return;n.uniform2fv(this.addr,e),en(t,e)}}function nm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(jt(t,e))return;n.uniform3fv(this.addr,e),en(t,e)}}function im(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(jt(t,e))return;n.uniform4fv(this.addr,e),en(t,e)}}function sm(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(jt(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),en(t,e)}else{if(jt(t,i))return;sd.set(i),n.uniformMatrix2fv(this.addr,!1,sd),en(t,i)}}function rm(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(jt(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),en(t,e)}else{if(jt(t,i))return;id.set(i),n.uniformMatrix3fv(this.addr,!1,id),en(t,i)}}function om(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(jt(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),en(t,e)}else{if(jt(t,i))return;nd.set(i),n.uniformMatrix4fv(this.addr,!1,nd),en(t,i)}}function am(n,e){let t=this.cache;t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function lm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(jt(t,e))return;n.uniform2iv(this.addr,e),en(t,e)}}function cm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(jt(t,e))return;n.uniform3iv(this.addr,e),en(t,e)}}function hm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(jt(t,e))return;n.uniform4iv(this.addr,e),en(t,e)}}function dm(n,e){let t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function um(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(jt(t,e))return;n.uniform2uiv(this.addr,e),en(t,e)}}function fm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(jt(t,e))return;n.uniform3uiv(this.addr,e),en(t,e)}}function pm(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(jt(t,e))return;n.uniform4uiv(this.addr,e),en(t,e)}}function mm(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s);let r;this.type===n.SAMPLER_2D_SHADOW?(jh.compareFunction=Xl,r=jh):r=gd,t.setTexture2D(e||r,s)}function Em(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTexture3D(e||yd,s)}function gm(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTextureCube(e||xd,s)}function Mm(n,e,t){let i=this.cache,s=t.allocateTextureUnit();i[0]!==s&&(n.uniform1i(this.addr,s),i[0]=s),t.setTexture2DArray(e||Md,s)}function ym(n){switch(n){case 5126:return em;case 35664:return tm;case 35665:return nm;case 35666:return im;case 35674:return sm;case 35675:return rm;case 35676:return om;case 5124:case 35670:return am;case 35667:case 35671:return lm;case 35668:case 35672:return cm;case 35669:case 35673:return hm;case 5125:return dm;case 36294:return um;case 36295:return fm;case 36296:return pm;case 35678:case 36198:case 36298:case 36306:case 35682:return mm;case 35679:case 36299:case 36307:return Em;case 35680:case 36300:case 36308:case 36293:return gm;case 36289:case 36303:case 36311:case 36292:return Mm}}function xm(n,e){n.uniform1fv(this.addr,e)}function Tm(n,e){let t=ks(e,this.size,2);n.uniform2fv(this.addr,t)}function wm(n,e){let t=ks(e,this.size,3);n.uniform3fv(this.addr,t)}function _m(n,e){let t=ks(e,this.size,4);n.uniform4fv(this.addr,t)}function Sm(n,e){let t=ks(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function vm(n,e){let t=ks(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function bm(n,e){let t=ks(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function Rm(n,e){n.uniform1iv(this.addr,e)}function Cm(n,e){n.uniform2iv(this.addr,e)}function Am(n,e){n.uniform3iv(this.addr,e)}function Hm(n,e){n.uniform4iv(this.addr,e)}function Pm(n,e){n.uniform1uiv(this.addr,e)}function Im(n,e){n.uniform2uiv(this.addr,e)}function Dm(n,e){n.uniform3uiv(this.addr,e)}function Lm(n,e){n.uniform4uiv(this.addr,e)}function Bm(n,e,t){let i=this.cache,s=e.length,r=Ba(t,s);jt(i,r)||(n.uniform1iv(this.addr,r),en(i,r));for(let o=0;o!==s;++o)t.setTexture2D(e[o]||gd,r[o])}function Gm(n,e,t){let i=this.cache,s=e.length,r=Ba(t,s);jt(i,r)||(n.uniform1iv(this.addr,r),en(i,r));for(let o=0;o!==s;++o)t.setTexture3D(e[o]||yd,r[o])}function Um(n,e,t){let i=this.cache,s=e.length,r=Ba(t,s);jt(i,r)||(n.uniform1iv(this.addr,r),en(i,r));for(let o=0;o!==s;++o)t.setTextureCube(e[o]||xd,r[o])}function Fm(n,e,t){let i=this.cache,s=e.length,r=Ba(t,s);jt(i,r)||(n.uniform1iv(this.addr,r),en(i,r));for(let o=0;o!==s;++o)t.setTexture2DArray(e[o]||Md,r[o])}function Nm(n){switch(n){case 5126:return xm;case 35664:return Tm;case 35665:return wm;case 35666:return _m;case 35674:return Sm;case 35675:return vm;case 35676:return bm;case 5124:case 35670:return Rm;case 35667:case 35671:return Cm;case 35668:case 35672:return Am;case 35669:case 35673:return Hm;case 5125:return Pm;case 36294:return Im;case 36295:return Dm;case 36296:return Lm;case 35678:case 36198:case 36298:case 36306:case 35682:return Bm;case 35679:case 36299:case 36307:return Gm;case 35680:case 36300:case 36308:case 36293:return Um;case 36289:case 36303:case 36311:case 36292:return Fm}}var oc=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=ym(t.type)}},ac=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Nm(t.type)}},lc=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(e,t[a.id],i)}}},rc=/(\w+)(\])?(\[|\.)?/g;function rd(n,e){n.seq.push(e),n.map[e.id]=e}function km(n,e,t){let i=n.name,s=i.length;for(rc.lastIndex=0;;){let r=rc.exec(i),o=rc.lastIndex,a=r[1],l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===s){rd(t,c===void 0?new oc(a,n,e):new ac(a,n,e));break}else{let d=t.map[a];d===void 0&&(d=new lc(a),rd(t,d)),t=d}}}var Ns=class{constructor(e,t){this.seq=[],this.map={};let i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){let r=e.getActiveUniform(t,s),o=e.getUniformLocation(t,r.name);km(r,o,this)}}setValue(e,t,i,s){let r=this.map[t];r!==void 0&&r.setValue(e,i,s)}setOptional(e,t,i){let s=t[i];s!==void 0&&this.setValue(e,i,s)}static upload(e,t,i,s){for(let r=0,o=t.length;r!==o;++r){let a=t[r],l=i[a.id];l.needsUpdate!==!1&&a.setValue(e,l.value,s)}}static seqWithValue(e,t){let i=[];for(let s=0,r=e.length;s!==r;++s){let o=e[s];o.id in t&&i.push(o)}return i}};function od(n,e,t){let i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}var Om=37297,zm=0;function Vm(n,e){let t=n.split(`
`),i=[],s=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=s;o<r;o++){let a=o+1;i.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return i.join(`
`)}var ad=new dt;function Wm(n){Ct._getMatrix(ad,Ct.workingColorSpace,n);let e=`mat3( ${ad.elements.map(t=>t.toFixed(4))} )`;switch(Ct.getTransfer(n)){case Qs:return[e,"LinearTransferOETF"];case It:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",n),[e,"LinearTransferOETF"]}}function ld(n,e,t){let i=n.getShaderParameter(e,n.COMPILE_STATUS),s=n.getShaderInfoLog(e).trim();if(i&&s==="")return"";let r=/ERROR: 0:(\d+)/.exec(s);if(r){let o=parseInt(r[1]);return t.toUpperCase()+`

`+s+`

`+Vm(n.getShaderSource(e),o)}else return s}function Xm(n,e){let t=Wm(e);return[`vec4 ${n}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}function Ym(n,e){let t;switch(e){case Sh:t="Linear";break;case vh:t="Reinhard";break;case bh:t="Cineon";break;case qo:t="ACESFilmic";break;case Ch:t="AgX";break;case Ah:t="Neutral";break;case Rh:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),t="Linear"}return"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var Ia=new D;function qm(){Ct.getLuminanceCoefficients(Ia);let n=Ia.x.toFixed(4),e=Ia.y.toFixed(4),t=Ia.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Zm(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Ar).join(`
`)}function Jm(n){let e=[];for(let t in n){let i=n[t];i!==!1&&e.push("#define "+t+" "+i)}return e.join(`
`)}function Km(n,e){let t={},i=n.getProgramParameter(e,n.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){let r=n.getActiveAttrib(e,s),o=r.name,a=1;r.type===n.FLOAT_MAT2&&(a=2),r.type===n.FLOAT_MAT3&&(a=3),r.type===n.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:n.getAttribLocation(e,o),locationSize:a}}return t}function Ar(n){return n!==""}function cd(n,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function hd(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var $m=/^[ \t]*#include +<([\w\d./]+)>/gm;function cc(n){return n.replace($m,jm)}var Qm=new Map;function jm(n,e){let t=ft[e];if(t===void 0){let i=Qm.get(e);if(i!==void 0)t=ft[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,i);else throw new Error("Can not resolve #include <"+e+">")}return cc(t)}var eE=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function dd(n){return n.replace(eE,tE)}function tE(n,e,t,i){let s="";for(let r=parseInt(e);r<parseInt(t);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function ud(n){let e=`precision ${n.precision} float;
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
#define LOW_PRECISION`),e}function nE(n){let e="SHADOWMAP_TYPE_BASIC";return n.shadowMapType===Al?e="SHADOWMAP_TYPE_PCF":n.shadowMapType===No?e="SHADOWMAP_TYPE_PCF_SOFT":n.shadowMapType===Zn&&(e="SHADOWMAP_TYPE_VSM"),e}function iE(n){let e="ENVMAP_TYPE_CUBE";if(n.envMap)switch(n.envMapMode){case $i:case Qi:e="ENVMAP_TYPE_CUBE";break;case Tr:e="ENVMAP_TYPE_CUBE_UV";break}return e}function sE(n){let e="ENVMAP_MODE_REFLECTION";if(n.envMap)switch(n.envMapMode){case Qi:e="ENVMAP_MODE_REFRACTION";break}return e}function rE(n){let e="ENVMAP_BLENDING_NONE";if(n.envMap)switch(n.combine){case Il:e="ENVMAP_BLENDING_MULTIPLY";break;case wh:e="ENVMAP_BLENDING_MIX";break;case _h:e="ENVMAP_BLENDING_ADD";break}return e}function oE(n){let e=n.envMapCubeUVHeight;if(e===null)return null;let t=Math.log2(e)-2,i=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:i,maxMip:t}}function aE(n,e,t,i){let s=n.getContext(),r=t.defines,o=t.vertexShader,a=t.fragmentShader,l=nE(t),c=iE(t),h=sE(t),d=rE(t),m=oE(t),p=Zm(t),u=Jm(r),f=s.createProgram(),M,E,_=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(M=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u].filter(Ar).join(`
`),M.length>0&&(M+=`
`),E=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u].filter(Ar).join(`
`),E.length>0&&(E+=`
`)):(M=[ud(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Ar).join(`
`),E=[ud(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+d:"",m?"#define CUBEUV_TEXEL_WIDTH "+m.texelWidth:"",m?"#define CUBEUV_TEXEL_HEIGHT "+m.texelHeight:"",m?"#define CUBEUV_MAX_MIP "+m.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor||t.batchingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",t.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==di?"#define TONE_MAPPING":"",t.toneMapping!==di?ft.tonemapping_pars_fragment:"",t.toneMapping!==di?Ym("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",ft.colorspace_pars_fragment,Xm("linearToOutputTexel",t.outputColorSpace),qm(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Ar).join(`
`)),o=cc(o),o=cd(o,t),o=hd(o,t),a=cc(a),a=cd(a,t),a=hd(a,t),o=dd(o),a=dd(a),t.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,M=[p,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+M,E=["#define varying in",t.glslVersion===Yl?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Yl?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+E);let T=_+M+o,x=_+E+a,v=od(s,s.VERTEX_SHADER,T),b=od(s,s.FRAGMENT_SHADER,x);s.attachShader(f,v),s.attachShader(f,b),t.index0AttributeName!==void 0?s.bindAttribLocation(f,0,t.index0AttributeName):t.morphTargets===!0&&s.bindAttribLocation(f,0,"position"),s.linkProgram(f);function R(H){if(n.debug.checkShaderErrors){let B=s.getProgramInfoLog(f).trim(),U=s.getShaderInfoLog(v).trim(),F=s.getShaderInfoLog(b).trim(),z=!0,V=!0;if(s.getProgramParameter(f,s.LINK_STATUS)===!1)if(z=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(s,f,v,b);else{let te=ld(s,v,"vertex"),O=ld(s,b,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(f,s.VALIDATE_STATUS)+`

Material Name: `+H.name+`
Material Type: `+H.type+`

Program Info Log: `+B+`
`+te+`
`+O)}else B!==""?console.warn("THREE.WebGLProgram: Program Info Log:",B):(U===""||F==="")&&(V=!1);V&&(H.diagnostics={runnable:z,programLog:B,vertexShader:{log:U,prefix:M},fragmentShader:{log:F,prefix:E}})}s.deleteShader(v),s.deleteShader(b),C=new Ns(s,f),S=Km(s,f)}let C;this.getUniforms=function(){return C===void 0&&R(this),C};let S;this.getAttributes=function(){return S===void 0&&R(this),S};let w=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return w===!1&&(w=s.getProgramParameter(f,Om)),w},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(f),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=zm++,this.cacheKey=e,this.usedTimes=1,this.program=f,this.vertexShader=v,this.fragmentShader=b,this}var lE=0,hc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){let t=e.vertexShader,i=e.fragmentShader,s=this._getShaderStage(t),r=this._getShaderStage(i),o=this._getShaderCacheForMaterial(e);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){let t=this.shaderCache,i=t.get(e);return i===void 0&&(i=new dc(e),t.set(e,i)),i}},dc=class{constructor(e){this.id=lE++,this.code=e,this.usedTimes=0}};function cE(n,e,t,i,s,r,o){let a=new vs,l=new hc,c=new Set,h=[],d=s.logarithmicDepthBuffer,m=s.vertexTextures,p=s.precision,u={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function f(S){return c.add(S),S===0?"uv":`uv${S}`}function M(S,w,H,B,U){let F=B.fog,z=U.geometry,V=S.isMeshStandardMaterial?B.environment:null,te=(S.isMeshStandardMaterial?t:e).get(S.envMap||V),O=te&&te.mapping===Tr?te.image.height:null,Q=u[S.type];S.precision!==null&&(p=s.getMaxPrecision(S.precision),p!==S.precision&&console.warn("THREE.WebGLProgram.getParameters:",S.precision,"not supported, using",p,"instead."));let le=z.morphAttributes.position||z.morphAttributes.normal||z.morphAttributes.color,Se=le!==void 0?le.length:0,he=0;z.morphAttributes.position!==void 0&&(he=1),z.morphAttributes.normal!==void 0&&(he=2),z.morphAttributes.color!==void 0&&(he=3);let fe,J,ue,pe;if(Q){let Ie=Qn[Q];fe=Ie.vertexShader,J=Ie.fragmentShader}else fe=S.vertexShader,J=S.fragmentShader,l.update(S),ue=l.getVertexShaderID(S),pe=l.getFragmentShaderID(S);let ve=n.getRenderTarget(),W=n.state.buffers.depth.getReversed(),Te=U.isInstancedMesh===!0,$=U.isBatchedMesh===!0,ne=!!S.map,_e=!!S.matcap,oe=!!te,L=!!S.aoMap,ge=!!S.lightMap,be=!!S.bumpMap,Ce=!!S.normalMap,Ge=!!S.displacementMap,G=!!S.emissiveMap,j=!!S.metalnessMap,I=!!S.roughnessMap,y=S.anisotropy>0,k=S.clearcoat>0,Z=S.dispersion>0,me=S.iridescence>0,ce=S.sheen>0,Xe=S.transmission>0,Be=y&&!!S.anisotropyMap,xe=k&&!!S.clearcoatMap,nt=k&&!!S.clearcoatNormalMap,Me=k&&!!S.clearcoatRoughnessMap,He=me&&!!S.iridescenceMap,Je=me&&!!S.iridescenceThicknessMap,st=ce&&!!S.sheenColorMap,Le=ce&&!!S.sheenRoughnessMap,Qe=!!S.specularMap,Ue=!!S.specularColorMap,Ye=!!S.specularIntensityMap,N=Xe&&!!S.transmissionMap,Re=Xe&&!!S.thicknessMap,ae=!!S.gradientMap,K=!!S.alphaMap,Ee=S.alphaTest>0,we=!!S.alphaHash,Pe=!!S.extensions,ot=di;S.toneMapped&&(ve===null||ve.isXRRenderTarget===!0)&&(ot=n.toneMapping);let ht={shaderID:Q,shaderType:S.type,shaderName:S.name,vertexShader:fe,fragmentShader:J,defines:S.defines,customVertexShaderID:ue,customFragmentShaderID:pe,isRawShaderMaterial:S.isRawShaderMaterial===!0,glslVersion:S.glslVersion,precision:p,batching:$,batchingColor:$&&U._colorsTexture!==null,instancing:Te,instancingColor:Te&&U.instanceColor!==null,instancingMorph:Te&&U.morphTexture!==null,supportsVertexTextures:m,outputColorSpace:ve===null?n.outputColorSpace:ve.isXRRenderTarget===!0?ve.texture.colorSpace:zi,alphaToCoverage:!!S.alphaToCoverage,map:ne,matcap:_e,envMap:oe,envMapMode:oe&&te.mapping,envMapCubeUVHeight:O,aoMap:L,lightMap:ge,bumpMap:be,normalMap:Ce,displacementMap:m&&Ge,emissiveMap:G,normalMapObjectSpace:Ce&&S.normalMapType===Dh,normalMapTangentSpace:Ce&&S.normalMapType===Wl,metalnessMap:j,roughnessMap:I,anisotropy:y,anisotropyMap:Be,clearcoat:k,clearcoatMap:xe,clearcoatNormalMap:nt,clearcoatRoughnessMap:Me,dispersion:Z,iridescence:me,iridescenceMap:He,iridescenceThicknessMap:Je,sheen:ce,sheenColorMap:st,sheenRoughnessMap:Le,specularMap:Qe,specularColorMap:Ue,specularIntensityMap:Ye,transmission:Xe,transmissionMap:N,thicknessMap:Re,gradientMap:ae,opaque:S.transparent===!1&&S.blending===ki&&S.alphaToCoverage===!1,alphaMap:K,alphaTest:Ee,alphaHash:we,combine:S.combine,mapUv:ne&&f(S.map.channel),aoMapUv:L&&f(S.aoMap.channel),lightMapUv:ge&&f(S.lightMap.channel),bumpMapUv:be&&f(S.bumpMap.channel),normalMapUv:Ce&&f(S.normalMap.channel),displacementMapUv:Ge&&f(S.displacementMap.channel),emissiveMapUv:G&&f(S.emissiveMap.channel),metalnessMapUv:j&&f(S.metalnessMap.channel),roughnessMapUv:I&&f(S.roughnessMap.channel),anisotropyMapUv:Be&&f(S.anisotropyMap.channel),clearcoatMapUv:xe&&f(S.clearcoatMap.channel),clearcoatNormalMapUv:nt&&f(S.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Me&&f(S.clearcoatRoughnessMap.channel),iridescenceMapUv:He&&f(S.iridescenceMap.channel),iridescenceThicknessMapUv:Je&&f(S.iridescenceThicknessMap.channel),sheenColorMapUv:st&&f(S.sheenColorMap.channel),sheenRoughnessMapUv:Le&&f(S.sheenRoughnessMap.channel),specularMapUv:Qe&&f(S.specularMap.channel),specularColorMapUv:Ue&&f(S.specularColorMap.channel),specularIntensityMapUv:Ye&&f(S.specularIntensityMap.channel),transmissionMapUv:N&&f(S.transmissionMap.channel),thicknessMapUv:Re&&f(S.thicknessMap.channel),alphaMapUv:K&&f(S.alphaMap.channel),vertexTangents:!!z.attributes.tangent&&(Ce||y),vertexColors:S.vertexColors,vertexAlphas:S.vertexColors===!0&&!!z.attributes.color&&z.attributes.color.itemSize===4,pointsUvs:U.isPoints===!0&&!!z.attributes.uv&&(ne||K),fog:!!F,useFog:S.fog===!0,fogExp2:!!F&&F.isFogExp2,flatShading:S.flatShading===!0,sizeAttenuation:S.sizeAttenuation===!0,logarithmicDepthBuffer:d,reverseDepthBuffer:W,skinning:U.isSkinnedMesh===!0,morphTargets:z.morphAttributes.position!==void 0,morphNormals:z.morphAttributes.normal!==void 0,morphColors:z.morphAttributes.color!==void 0,morphTargetsCount:Se,morphTextureStride:he,numDirLights:w.directional.length,numPointLights:w.point.length,numSpotLights:w.spot.length,numSpotLightMaps:w.spotLightMap.length,numRectAreaLights:w.rectArea.length,numHemiLights:w.hemi.length,numDirLightShadows:w.directionalShadowMap.length,numPointLightShadows:w.pointShadowMap.length,numSpotLightShadows:w.spotShadowMap.length,numSpotLightShadowsWithMaps:w.numSpotLightShadowsWithMaps,numLightProbes:w.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:S.dithering,shadowMapEnabled:n.shadowMap.enabled&&H.length>0,shadowMapType:n.shadowMap.type,toneMapping:ot,decodeVideoTexture:ne&&S.map.isVideoTexture===!0&&Ct.getTransfer(S.map.colorSpace)===It,decodeVideoTextureEmissive:G&&S.emissiveMap.isVideoTexture===!0&&Ct.getTransfer(S.emissiveMap.colorSpace)===It,premultipliedAlpha:S.premultipliedAlpha,doubleSided:S.side===vt,flipSided:S.side===cn,useDepthPacking:S.depthPacking>=0,depthPacking:S.depthPacking||0,index0AttributeName:S.index0AttributeName,extensionClipCullDistance:Pe&&S.extensions.clipCullDistance===!0&&i.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Pe&&S.extensions.multiDraw===!0||$)&&i.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:S.customProgramCacheKey()};return ht.vertexUv1s=c.has(1),ht.vertexUv2s=c.has(2),ht.vertexUv3s=c.has(3),c.clear(),ht}function E(S){let w=[];if(S.shaderID?w.push(S.shaderID):(w.push(S.customVertexShaderID),w.push(S.customFragmentShaderID)),S.defines!==void 0)for(let H in S.defines)w.push(H),w.push(S.defines[H]);return S.isRawShaderMaterial===!1&&(_(w,S),T(w,S),w.push(n.outputColorSpace)),w.push(S.customProgramCacheKey),w.join()}function _(S,w){S.push(w.precision),S.push(w.outputColorSpace),S.push(w.envMapMode),S.push(w.envMapCubeUVHeight),S.push(w.mapUv),S.push(w.alphaMapUv),S.push(w.lightMapUv),S.push(w.aoMapUv),S.push(w.bumpMapUv),S.push(w.normalMapUv),S.push(w.displacementMapUv),S.push(w.emissiveMapUv),S.push(w.metalnessMapUv),S.push(w.roughnessMapUv),S.push(w.anisotropyMapUv),S.push(w.clearcoatMapUv),S.push(w.clearcoatNormalMapUv),S.push(w.clearcoatRoughnessMapUv),S.push(w.iridescenceMapUv),S.push(w.iridescenceThicknessMapUv),S.push(w.sheenColorMapUv),S.push(w.sheenRoughnessMapUv),S.push(w.specularMapUv),S.push(w.specularColorMapUv),S.push(w.specularIntensityMapUv),S.push(w.transmissionMapUv),S.push(w.thicknessMapUv),S.push(w.combine),S.push(w.fogExp2),S.push(w.sizeAttenuation),S.push(w.morphTargetsCount),S.push(w.morphAttributeCount),S.push(w.numDirLights),S.push(w.numPointLights),S.push(w.numSpotLights),S.push(w.numSpotLightMaps),S.push(w.numHemiLights),S.push(w.numRectAreaLights),S.push(w.numDirLightShadows),S.push(w.numPointLightShadows),S.push(w.numSpotLightShadows),S.push(w.numSpotLightShadowsWithMaps),S.push(w.numLightProbes),S.push(w.shadowMapType),S.push(w.toneMapping),S.push(w.numClippingPlanes),S.push(w.numClipIntersection),S.push(w.depthPacking)}function T(S,w){a.disableAll(),w.supportsVertexTextures&&a.enable(0),w.instancing&&a.enable(1),w.instancingColor&&a.enable(2),w.instancingMorph&&a.enable(3),w.matcap&&a.enable(4),w.envMap&&a.enable(5),w.normalMapObjectSpace&&a.enable(6),w.normalMapTangentSpace&&a.enable(7),w.clearcoat&&a.enable(8),w.iridescence&&a.enable(9),w.alphaTest&&a.enable(10),w.vertexColors&&a.enable(11),w.vertexAlphas&&a.enable(12),w.vertexUv1s&&a.enable(13),w.vertexUv2s&&a.enable(14),w.vertexUv3s&&a.enable(15),w.vertexTangents&&a.enable(16),w.anisotropy&&a.enable(17),w.alphaHash&&a.enable(18),w.batching&&a.enable(19),w.dispersion&&a.enable(20),w.batchingColor&&a.enable(21),S.push(a.mask),a.disableAll(),w.fog&&a.enable(0),w.useFog&&a.enable(1),w.flatShading&&a.enable(2),w.logarithmicDepthBuffer&&a.enable(3),w.reverseDepthBuffer&&a.enable(4),w.skinning&&a.enable(5),w.morphTargets&&a.enable(6),w.morphNormals&&a.enable(7),w.morphColors&&a.enable(8),w.premultipliedAlpha&&a.enable(9),w.shadowMapEnabled&&a.enable(10),w.doubleSided&&a.enable(11),w.flipSided&&a.enable(12),w.useDepthPacking&&a.enable(13),w.dithering&&a.enable(14),w.transmission&&a.enable(15),w.sheen&&a.enable(16),w.opaque&&a.enable(17),w.pointsUvs&&a.enable(18),w.decodeVideoTexture&&a.enable(19),w.decodeVideoTextureEmissive&&a.enable(20),w.alphaToCoverage&&a.enable(21),S.push(a.mask)}function x(S){let w=u[S.type],H;if(w){let B=Qn[w];H=Aa.clone(B.uniforms)}else H=S.uniforms;return H}function v(S,w){let H;for(let B=0,U=h.length;B<U;B++){let F=h[B];if(F.cacheKey===w){H=F,++H.usedTimes;break}}return H===void 0&&(H=new aE(n,w,S,r),h.push(H)),H}function b(S){if(--S.usedTimes===0){let w=h.indexOf(S);h[w]=h[h.length-1],h.pop(),S.destroy()}}function R(S){l.remove(S)}function C(){l.dispose()}return{getParameters:M,getProgramCacheKey:E,getUniforms:x,acquireProgram:v,releaseProgram:b,releaseShaderCache:R,programs:h,dispose:C}}function hE(){let n=new WeakMap;function e(o){return n.has(o)}function t(o){let a=n.get(o);return a===void 0&&(a={},n.set(o,a)),a}function i(o){n.delete(o)}function s(o,a,l){n.get(o)[a]=l}function r(){n=new WeakMap}return{has:e,get:t,remove:i,update:s,dispose:r}}function dE(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.z!==e.z?n.z-e.z:n.id-e.id}function fd(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function pd(){let n=[],e=0,t=[],i=[],s=[];function r(){e=0,t.length=0,i.length=0,s.length=0}function o(d,m,p,u,f,M){let E=n[e];return E===void 0?(E={id:d.id,object:d,geometry:m,material:p,groupOrder:u,renderOrder:d.renderOrder,z:f,group:M},n[e]=E):(E.id=d.id,E.object=d,E.geometry=m,E.material=p,E.groupOrder=u,E.renderOrder=d.renderOrder,E.z=f,E.group=M),e++,E}function a(d,m,p,u,f,M){let E=o(d,m,p,u,f,M);p.transmission>0?i.push(E):p.transparent===!0?s.push(E):t.push(E)}function l(d,m,p,u,f,M){let E=o(d,m,p,u,f,M);p.transmission>0?i.unshift(E):p.transparent===!0?s.unshift(E):t.unshift(E)}function c(d,m){t.length>1&&t.sort(d||dE),i.length>1&&i.sort(m||fd),s.length>1&&s.sort(m||fd)}function h(){for(let d=e,m=n.length;d<m;d++){let p=n[d];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:t,transmissive:i,transparent:s,init:r,push:a,unshift:l,finish:h,sort:c}}function uE(){let n=new WeakMap;function e(i,s){let r=n.get(i),o;return r===void 0?(o=new pd,n.set(i,[o])):s>=r.length?(o=new pd,r.push(o)):o=r[s],o}function t(){n=new WeakMap}return{get:e,dispose:t}}function fE(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new D,color:new ke};break;case"SpotLight":t={position:new D,direction:new D,color:new ke,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new D,color:new ke,distance:0,decay:0};break;case"HemisphereLight":t={direction:new D,skyColor:new ke,groundColor:new ke};break;case"RectAreaLight":t={color:new ke,position:new D,halfWidth:new D,halfHeight:new D};break}return n[e.id]=t,t}}}function pE(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Fe};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Fe};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Fe,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[e.id]=t,t}}}var mE=0;function EE(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function gE(n){let e=new fE,t=pE(),i={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)i.probe.push(new D);let s=new D,r=new bt,o=new bt;function a(c){let h=0,d=0,m=0;for(let S=0;S<9;S++)i.probe[S].set(0,0,0);let p=0,u=0,f=0,M=0,E=0,_=0,T=0,x=0,v=0,b=0,R=0;c.sort(EE);for(let S=0,w=c.length;S<w;S++){let H=c[S],B=H.color,U=H.intensity,F=H.distance,z=H.shadow&&H.shadow.map?H.shadow.map.texture:null;if(H.isAmbientLight)h+=B.r*U,d+=B.g*U,m+=B.b*U;else if(H.isLightProbe){for(let V=0;V<9;V++)i.probe[V].addScaledVector(H.sh.coefficients[V],U);R++}else if(H.isDirectionalLight){let V=e.get(H);if(V.color.copy(H.color).multiplyScalar(H.intensity),H.castShadow){let te=H.shadow,O=t.get(H);O.shadowIntensity=te.intensity,O.shadowBias=te.bias,O.shadowNormalBias=te.normalBias,O.shadowRadius=te.radius,O.shadowMapSize=te.mapSize,i.directionalShadow[p]=O,i.directionalShadowMap[p]=z,i.directionalShadowMatrix[p]=H.shadow.matrix,_++}i.directional[p]=V,p++}else if(H.isSpotLight){let V=e.get(H);V.position.setFromMatrixPosition(H.matrixWorld),V.color.copy(B).multiplyScalar(U),V.distance=F,V.coneCos=Math.cos(H.angle),V.penumbraCos=Math.cos(H.angle*(1-H.penumbra)),V.decay=H.decay,i.spot[f]=V;let te=H.shadow;if(H.map&&(i.spotLightMap[v]=H.map,v++,te.updateMatrices(H),H.castShadow&&b++),i.spotLightMatrix[f]=te.matrix,H.castShadow){let O=t.get(H);O.shadowIntensity=te.intensity,O.shadowBias=te.bias,O.shadowNormalBias=te.normalBias,O.shadowRadius=te.radius,O.shadowMapSize=te.mapSize,i.spotShadow[f]=O,i.spotShadowMap[f]=z,x++}f++}else if(H.isRectAreaLight){let V=e.get(H);V.color.copy(B).multiplyScalar(U),V.halfWidth.set(H.width*.5,0,0),V.halfHeight.set(0,H.height*.5,0),i.rectArea[M]=V,M++}else if(H.isPointLight){let V=e.get(H);if(V.color.copy(H.color).multiplyScalar(H.intensity),V.distance=H.distance,V.decay=H.decay,H.castShadow){let te=H.shadow,O=t.get(H);O.shadowIntensity=te.intensity,O.shadowBias=te.bias,O.shadowNormalBias=te.normalBias,O.shadowRadius=te.radius,O.shadowMapSize=te.mapSize,O.shadowCameraNear=te.camera.near,O.shadowCameraFar=te.camera.far,i.pointShadow[u]=O,i.pointShadowMap[u]=z,i.pointShadowMatrix[u]=H.shadow.matrix,T++}i.point[u]=V,u++}else if(H.isHemisphereLight){let V=e.get(H);V.skyColor.copy(H.color).multiplyScalar(U),V.groundColor.copy(H.groundColor).multiplyScalar(U),i.hemi[E]=V,E++}}M>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=Oe.LTC_FLOAT_1,i.rectAreaLTC2=Oe.LTC_FLOAT_2):(i.rectAreaLTC1=Oe.LTC_HALF_1,i.rectAreaLTC2=Oe.LTC_HALF_2)),i.ambient[0]=h,i.ambient[1]=d,i.ambient[2]=m;let C=i.hash;(C.directionalLength!==p||C.pointLength!==u||C.spotLength!==f||C.rectAreaLength!==M||C.hemiLength!==E||C.numDirectionalShadows!==_||C.numPointShadows!==T||C.numSpotShadows!==x||C.numSpotMaps!==v||C.numLightProbes!==R)&&(i.directional.length=p,i.spot.length=f,i.rectArea.length=M,i.point.length=u,i.hemi.length=E,i.directionalShadow.length=_,i.directionalShadowMap.length=_,i.pointShadow.length=T,i.pointShadowMap.length=T,i.spotShadow.length=x,i.spotShadowMap.length=x,i.directionalShadowMatrix.length=_,i.pointShadowMatrix.length=T,i.spotLightMatrix.length=x+v-b,i.spotLightMap.length=v,i.numSpotLightShadowsWithMaps=b,i.numLightProbes=R,C.directionalLength=p,C.pointLength=u,C.spotLength=f,C.rectAreaLength=M,C.hemiLength=E,C.numDirectionalShadows=_,C.numPointShadows=T,C.numSpotShadows=x,C.numSpotMaps=v,C.numLightProbes=R,i.version=mE++)}function l(c,h){let d=0,m=0,p=0,u=0,f=0,M=h.matrixWorldInverse;for(let E=0,_=c.length;E<_;E++){let T=c[E];if(T.isDirectionalLight){let x=i.directional[d];x.direction.setFromMatrixPosition(T.matrixWorld),s.setFromMatrixPosition(T.target.matrixWorld),x.direction.sub(s),x.direction.transformDirection(M),d++}else if(T.isSpotLight){let x=i.spot[p];x.position.setFromMatrixPosition(T.matrixWorld),x.position.applyMatrix4(M),x.direction.setFromMatrixPosition(T.matrixWorld),s.setFromMatrixPosition(T.target.matrixWorld),x.direction.sub(s),x.direction.transformDirection(M),p++}else if(T.isRectAreaLight){let x=i.rectArea[u];x.position.setFromMatrixPosition(T.matrixWorld),x.position.applyMatrix4(M),o.identity(),r.copy(T.matrixWorld),r.premultiply(M),o.extractRotation(r),x.halfWidth.set(T.width*.5,0,0),x.halfHeight.set(0,T.height*.5,0),x.halfWidth.applyMatrix4(o),x.halfHeight.applyMatrix4(o),u++}else if(T.isPointLight){let x=i.point[m];x.position.setFromMatrixPosition(T.matrixWorld),x.position.applyMatrix4(M),m++}else if(T.isHemisphereLight){let x=i.hemi[f];x.direction.setFromMatrixPosition(T.matrixWorld),x.direction.transformDirection(M),f++}}}return{setup:a,setupView:l,state:i}}function md(n){let e=new gE(n),t=[],i=[];function s(h){c.camera=h,t.length=0,i.length=0}function r(h){t.push(h)}function o(h){i.push(h)}function a(){e.setup(t)}function l(h){e.setupView(t,h)}let c={lightsArray:t,shadowsArray:i,camera:null,lights:e,transmissionRenderTarget:{}};return{init:s,state:c,setupLights:a,setupLightsView:l,pushLight:r,pushShadow:o}}function ME(n){let e=new WeakMap;function t(s,r=0){let o=e.get(s),a;return o===void 0?(a=new md(n),e.set(s,[a])):r>=o.length?(a=new md(n),o.push(a)):a=o[r],a}function i(){e=new WeakMap}return{get:t,dispose:i}}var yE=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,xE=`uniform sampler2D shadow_pass;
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
}`;function TE(n,e,t){let i=new Si,s=new Fe,r=new Fe,o=new Pt,a=new Ro({depthPacking:Ih}),l=new Co,c={},h=t.maxTextureSize,d={[ai]:cn,[cn]:ai,[vt]:vt},m=new an({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Fe},radius:{value:4}},vertexShader:yE,fragmentShader:xE}),p=m.clone();p.defines.HORIZONTAL_PASS=1;let u=new Yt;u.setAttribute("position",new on(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let f=new g(u,m),M=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Al;let E=this.type;this.render=function(b,R,C){if(M.enabled===!1||M.autoUpdate===!1&&M.needsUpdate===!1||b.length===0)return;let S=n.getRenderTarget(),w=n.getActiveCubeFace(),H=n.getActiveMipmapLevel(),B=n.state;B.setBlending(hi),B.buffers.color.setClear(1,1,1,1),B.buffers.depth.setTest(!0),B.setScissorTest(!1);let U=E!==Zn&&this.type===Zn,F=E===Zn&&this.type!==Zn;for(let z=0,V=b.length;z<V;z++){let te=b[z],O=te.shadow;if(O===void 0){console.warn("THREE.WebGLShadowMap:",te,"has no shadow.");continue}if(O.autoUpdate===!1&&O.needsUpdate===!1)continue;s.copy(O.mapSize);let Q=O.getFrameExtents();if(s.multiply(Q),r.copy(O.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/Q.x),s.x=r.x*Q.x,O.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/Q.y),s.y=r.y*Q.y,O.mapSize.y=r.y)),O.map===null||U===!0||F===!0){let Se=this.type!==Zn?{minFilter:yn,magFilter:yn}:{};O.map!==null&&O.map.dispose(),O.map=new Pn(s.x,s.y,Se),O.map.texture.name=te.name+".shadowMap",O.camera.updateProjectionMatrix()}n.setRenderTarget(O.map),n.clear();let le=O.getViewportCount();for(let Se=0;Se<le;Se++){let he=O.getViewport(Se);o.set(r.x*he.x,r.y*he.y,r.x*he.z,r.y*he.w),B.viewport(o),O.updateMatrices(te,Se),i=O.getFrustum(),x(R,C,O.camera,te,this.type)}O.isPointLightShadow!==!0&&this.type===Zn&&_(O,C),O.needsUpdate=!1}E=this.type,M.needsUpdate=!1,n.setRenderTarget(S,w,H)};function _(b,R){let C=e.update(f);m.defines.VSM_SAMPLES!==b.blurSamples&&(m.defines.VSM_SAMPLES=b.blurSamples,p.defines.VSM_SAMPLES=b.blurSamples,m.needsUpdate=!0,p.needsUpdate=!0),b.mapPass===null&&(b.mapPass=new Pn(s.x,s.y)),m.uniforms.shadow_pass.value=b.map.texture,m.uniforms.resolution.value=b.mapSize,m.uniforms.radius.value=b.radius,n.setRenderTarget(b.mapPass),n.clear(),n.renderBufferDirect(R,null,C,m,f,null),p.uniforms.shadow_pass.value=b.mapPass.texture,p.uniforms.resolution.value=b.mapSize,p.uniforms.radius.value=b.radius,n.setRenderTarget(b.map),n.clear(),n.renderBufferDirect(R,null,C,p,f,null)}function T(b,R,C,S){let w=null,H=C.isPointLight===!0?b.customDistanceMaterial:b.customDepthMaterial;if(H!==void 0)w=H;else if(w=C.isPointLight===!0?l:a,n.localClippingEnabled&&R.clipShadows===!0&&Array.isArray(R.clippingPlanes)&&R.clippingPlanes.length!==0||R.displacementMap&&R.displacementScale!==0||R.alphaMap&&R.alphaTest>0||R.map&&R.alphaTest>0){let B=w.uuid,U=R.uuid,F=c[B];F===void 0&&(F={},c[B]=F);let z=F[U];z===void 0&&(z=w.clone(),F[U]=z,R.addEventListener("dispose",v)),w=z}if(w.visible=R.visible,w.wireframe=R.wireframe,S===Zn?w.side=R.shadowSide!==null?R.shadowSide:R.side:w.side=R.shadowSide!==null?R.shadowSide:d[R.side],w.alphaMap=R.alphaMap,w.alphaTest=R.alphaTest,w.map=R.map,w.clipShadows=R.clipShadows,w.clippingPlanes=R.clippingPlanes,w.clipIntersection=R.clipIntersection,w.displacementMap=R.displacementMap,w.displacementScale=R.displacementScale,w.displacementBias=R.displacementBias,w.wireframeLinewidth=R.wireframeLinewidth,w.linewidth=R.linewidth,C.isPointLight===!0&&w.isMeshDistanceMaterial===!0){let B=n.properties.get(w);B.light=C}return w}function x(b,R,C,S,w){if(b.visible===!1)return;if(b.layers.test(R.layers)&&(b.isMesh||b.isLine||b.isPoints)&&(b.castShadow||b.receiveShadow&&w===Zn)&&(!b.frustumCulled||i.intersectsObject(b))){b.modelViewMatrix.multiplyMatrices(C.matrixWorldInverse,b.matrixWorld);let U=e.update(b),F=b.material;if(Array.isArray(F)){let z=U.groups;for(let V=0,te=z.length;V<te;V++){let O=z[V],Q=F[O.materialIndex];if(Q&&Q.visible){let le=T(b,Q,S,w);b.onBeforeShadow(n,b,R,C,U,le,O),n.renderBufferDirect(C,null,U,le,b,O),b.onAfterShadow(n,b,R,C,U,le,O)}}}else if(F.visible){let z=T(b,F,S,w);b.onBeforeShadow(n,b,R,C,U,z,null),n.renderBufferDirect(C,null,U,z,b,null),b.onAfterShadow(n,b,R,C,U,z,null)}}let B=b.children;for(let U=0,F=B.length;U<F;U++)x(B[U],R,C,S,w)}function v(b){b.target.removeEventListener("dispose",v);for(let C in c){let S=c[C],w=b.target.uuid;w in S&&(S[w].dispose(),delete S[w])}}}var wE={[ko]:Oo,[zo]:Xo,[Vo]:Yo,[Oi]:Wo,[Oo]:ko,[Xo]:zo,[Yo]:Vo,[Wo]:Oi};function _E(n,e){function t(){let N=!1,Re=new Pt,ae=null,K=new Pt(0,0,0,0);return{setMask:function(Ee){ae!==Ee&&!N&&(n.colorMask(Ee,Ee,Ee,Ee),ae=Ee)},setLocked:function(Ee){N=Ee},setClear:function(Ee,we,Pe,ot,ht){ht===!0&&(Ee*=ot,we*=ot,Pe*=ot),Re.set(Ee,we,Pe,ot),K.equals(Re)===!1&&(n.clearColor(Ee,we,Pe,ot),K.copy(Re))},reset:function(){N=!1,ae=null,K.set(-1,0,0,0)}}}function i(){let N=!1,Re=!1,ae=null,K=null,Ee=null;return{setReversed:function(we){if(Re!==we){let Pe=e.get("EXT_clip_control");we?Pe.clipControlEXT(Pe.LOWER_LEFT_EXT,Pe.ZERO_TO_ONE_EXT):Pe.clipControlEXT(Pe.LOWER_LEFT_EXT,Pe.NEGATIVE_ONE_TO_ONE_EXT),Re=we;let ot=Ee;Ee=null,this.setClear(ot)}},getReversed:function(){return Re},setTest:function(we){we?ve(n.DEPTH_TEST):W(n.DEPTH_TEST)},setMask:function(we){ae!==we&&!N&&(n.depthMask(we),ae=we)},setFunc:function(we){if(Re&&(we=wE[we]),K!==we){switch(we){case ko:n.depthFunc(n.NEVER);break;case Oo:n.depthFunc(n.ALWAYS);break;case zo:n.depthFunc(n.LESS);break;case Oi:n.depthFunc(n.LEQUAL);break;case Vo:n.depthFunc(n.EQUAL);break;case Wo:n.depthFunc(n.GEQUAL);break;case Xo:n.depthFunc(n.GREATER);break;case Yo:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}K=we}},setLocked:function(we){N=we},setClear:function(we){Ee!==we&&(Re&&(we=1-we),n.clearDepth(we),Ee=we)},reset:function(){N=!1,ae=null,K=null,Ee=null,Re=!1}}}function s(){let N=!1,Re=null,ae=null,K=null,Ee=null,we=null,Pe=null,ot=null,ht=null;return{setTest:function(Ie){N||(Ie?ve(n.STENCIL_TEST):W(n.STENCIL_TEST))},setMask:function(Ie){Re!==Ie&&!N&&(n.stencilMask(Ie),Re=Ie)},setFunc:function(Ie,et,it){(ae!==Ie||K!==et||Ee!==it)&&(n.stencilFunc(Ie,et,it),ae=Ie,K=et,Ee=it)},setOp:function(Ie,et,it){(we!==Ie||Pe!==et||ot!==it)&&(n.stencilOp(Ie,et,it),we=Ie,Pe=et,ot=it)},setLocked:function(Ie){N=Ie},setClear:function(Ie){ht!==Ie&&(n.clearStencil(Ie),ht=Ie)},reset:function(){N=!1,Re=null,ae=null,K=null,Ee=null,we=null,Pe=null,ot=null,ht=null}}}let r=new t,o=new i,a=new s,l=new WeakMap,c=new WeakMap,h={},d={},m=new WeakMap,p=[],u=null,f=!1,M=null,E=null,_=null,T=null,x=null,v=null,b=null,R=new ke(0,0,0),C=0,S=!1,w=null,H=null,B=null,U=null,F=null,z=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),V=!1,te=0,O=n.getParameter(n.VERSION);O.indexOf("WebGL")!==-1?(te=parseFloat(/^WebGL (\d)/.exec(O)[1]),V=te>=1):O.indexOf("OpenGL ES")!==-1&&(te=parseFloat(/^OpenGL ES (\d)/.exec(O)[1]),V=te>=2);let Q=null,le={},Se=n.getParameter(n.SCISSOR_BOX),he=n.getParameter(n.VIEWPORT),fe=new Pt().fromArray(Se),J=new Pt().fromArray(he);function ue(N,Re,ae,K){let Ee=new Uint8Array(4),we=n.createTexture();n.bindTexture(N,we),n.texParameteri(N,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(N,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let Pe=0;Pe<ae;Pe++)N===n.TEXTURE_3D||N===n.TEXTURE_2D_ARRAY?n.texImage3D(Re,0,n.RGBA,1,1,K,0,n.RGBA,n.UNSIGNED_BYTE,Ee):n.texImage2D(Re+Pe,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,Ee);return we}let pe={};pe[n.TEXTURE_2D]=ue(n.TEXTURE_2D,n.TEXTURE_2D,1),pe[n.TEXTURE_CUBE_MAP]=ue(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),pe[n.TEXTURE_2D_ARRAY]=ue(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),pe[n.TEXTURE_3D]=ue(n.TEXTURE_3D,n.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),ve(n.DEPTH_TEST),o.setFunc(Oi),be(!1),Ce(Cl),ve(n.CULL_FACE),L(hi);function ve(N){h[N]!==!0&&(n.enable(N),h[N]=!0)}function W(N){h[N]!==!1&&(n.disable(N),h[N]=!1)}function Te(N,Re){return d[N]!==Re?(n.bindFramebuffer(N,Re),d[N]=Re,N===n.DRAW_FRAMEBUFFER&&(d[n.FRAMEBUFFER]=Re),N===n.FRAMEBUFFER&&(d[n.DRAW_FRAMEBUFFER]=Re),!0):!1}function $(N,Re){let ae=p,K=!1;if(N){ae=m.get(Re),ae===void 0&&(ae=[],m.set(Re,ae));let Ee=N.textures;if(ae.length!==Ee.length||ae[0]!==n.COLOR_ATTACHMENT0){for(let we=0,Pe=Ee.length;we<Pe;we++)ae[we]=n.COLOR_ATTACHMENT0+we;ae.length=Ee.length,K=!0}}else ae[0]!==n.BACK&&(ae[0]=n.BACK,K=!0);K&&n.drawBuffers(ae)}function ne(N){return u!==N?(n.useProgram(N),u=N,!0):!1}let _e={[_i]:n.FUNC_ADD,[rh]:n.FUNC_SUBTRACT,[oh]:n.FUNC_REVERSE_SUBTRACT};_e[ah]=n.MIN,_e[lh]=n.MAX;let oe={[ch]:n.ZERO,[hh]:n.ONE,[dh]:n.SRC_COLOR,[lo]:n.SRC_ALPHA,[gh]:n.SRC_ALPHA_SATURATE,[mh]:n.DST_COLOR,[fh]:n.DST_ALPHA,[uh]:n.ONE_MINUS_SRC_COLOR,[co]:n.ONE_MINUS_SRC_ALPHA,[Eh]:n.ONE_MINUS_DST_COLOR,[ph]:n.ONE_MINUS_DST_ALPHA,[Mh]:n.CONSTANT_COLOR,[yh]:n.ONE_MINUS_CONSTANT_COLOR,[xh]:n.CONSTANT_ALPHA,[Th]:n.ONE_MINUS_CONSTANT_ALPHA};function L(N,Re,ae,K,Ee,we,Pe,ot,ht,Ie){if(N===hi){f===!0&&(W(n.BLEND),f=!1);return}if(f===!1&&(ve(n.BLEND),f=!0),N!==sh){if(N!==M||Ie!==S){if((E!==_i||x!==_i)&&(n.blendEquation(n.FUNC_ADD),E=_i,x=_i),Ie)switch(N){case ki:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Jn:n.blendFunc(n.ONE,n.ONE);break;case Hl:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Pl:n.blendFuncSeparate(n.ZERO,n.SRC_COLOR,n.ZERO,n.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",N);break}else switch(N){case ki:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Jn:n.blendFunc(n.SRC_ALPHA,n.ONE);break;case Hl:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case Pl:n.blendFunc(n.ZERO,n.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",N);break}_=null,T=null,v=null,b=null,R.set(0,0,0),C=0,M=N,S=Ie}return}Ee=Ee||Re,we=we||ae,Pe=Pe||K,(Re!==E||Ee!==x)&&(n.blendEquationSeparate(_e[Re],_e[Ee]),E=Re,x=Ee),(ae!==_||K!==T||we!==v||Pe!==b)&&(n.blendFuncSeparate(oe[ae],oe[K],oe[we],oe[Pe]),_=ae,T=K,v=we,b=Pe),(ot.equals(R)===!1||ht!==C)&&(n.blendColor(ot.r,ot.g,ot.b,ht),R.copy(ot),C=ht),M=N,S=!1}function ge(N,Re){N.side===vt?W(n.CULL_FACE):ve(n.CULL_FACE);let ae=N.side===cn;Re&&(ae=!ae),be(ae),N.blending===ki&&N.transparent===!1?L(hi):L(N.blending,N.blendEquation,N.blendSrc,N.blendDst,N.blendEquationAlpha,N.blendSrcAlpha,N.blendDstAlpha,N.blendColor,N.blendAlpha,N.premultipliedAlpha),o.setFunc(N.depthFunc),o.setTest(N.depthTest),o.setMask(N.depthWrite),r.setMask(N.colorWrite);let K=N.stencilWrite;a.setTest(K),K&&(a.setMask(N.stencilWriteMask),a.setFunc(N.stencilFunc,N.stencilRef,N.stencilFuncMask),a.setOp(N.stencilFail,N.stencilZFail,N.stencilZPass)),G(N.polygonOffset,N.polygonOffsetFactor,N.polygonOffsetUnits),N.alphaToCoverage===!0?ve(n.SAMPLE_ALPHA_TO_COVERAGE):W(n.SAMPLE_ALPHA_TO_COVERAGE)}function be(N){w!==N&&(N?n.frontFace(n.CW):n.frontFace(n.CCW),w=N)}function Ce(N){N!==nh?(ve(n.CULL_FACE),N!==H&&(N===Cl?n.cullFace(n.BACK):N===ih?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):W(n.CULL_FACE),H=N}function Ge(N){N!==B&&(V&&n.lineWidth(N),B=N)}function G(N,Re,ae){N?(ve(n.POLYGON_OFFSET_FILL),(U!==Re||F!==ae)&&(n.polygonOffset(Re,ae),U=Re,F=ae)):W(n.POLYGON_OFFSET_FILL)}function j(N){N?ve(n.SCISSOR_TEST):W(n.SCISSOR_TEST)}function I(N){N===void 0&&(N=n.TEXTURE0+z-1),Q!==N&&(n.activeTexture(N),Q=N)}function y(N,Re,ae){ae===void 0&&(Q===null?ae=n.TEXTURE0+z-1:ae=Q);let K=le[ae];K===void 0&&(K={type:void 0,texture:void 0},le[ae]=K),(K.type!==N||K.texture!==Re)&&(Q!==ae&&(n.activeTexture(ae),Q=ae),n.bindTexture(N,Re||pe[N]),K.type=N,K.texture=Re)}function k(){let N=le[Q];N!==void 0&&N.type!==void 0&&(n.bindTexture(N.type,null),N.type=void 0,N.texture=void 0)}function Z(){try{n.compressedTexImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function me(){try{n.compressedTexImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function ce(){try{n.texSubImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Xe(){try{n.texSubImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Be(){try{n.compressedTexSubImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function xe(){try{n.compressedTexSubImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function nt(){try{n.texStorage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Me(){try{n.texStorage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function He(){try{n.texImage2D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function Je(){try{n.texImage3D(...arguments)}catch(N){console.error("THREE.WebGLState:",N)}}function st(N){fe.equals(N)===!1&&(n.scissor(N.x,N.y,N.z,N.w),fe.copy(N))}function Le(N){J.equals(N)===!1&&(n.viewport(N.x,N.y,N.z,N.w),J.copy(N))}function Qe(N,Re){let ae=c.get(Re);ae===void 0&&(ae=new WeakMap,c.set(Re,ae));let K=ae.get(N);K===void 0&&(K=n.getUniformBlockIndex(Re,N.name),ae.set(N,K))}function Ue(N,Re){let K=c.get(Re).get(N);l.get(Re)!==K&&(n.uniformBlockBinding(Re,K,N.__bindingPointIndex),l.set(Re,K))}function Ye(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),o.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),h={},Q=null,le={},d={},m=new WeakMap,p=[],u=null,f=!1,M=null,E=null,_=null,T=null,x=null,v=null,b=null,R=new ke(0,0,0),C=0,S=!1,w=null,H=null,B=null,U=null,F=null,fe.set(0,0,n.canvas.width,n.canvas.height),J.set(0,0,n.canvas.width,n.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:ve,disable:W,bindFramebuffer:Te,drawBuffers:$,useProgram:ne,setBlending:L,setMaterial:ge,setFlipSided:be,setCullFace:Ce,setLineWidth:Ge,setPolygonOffset:G,setScissorTest:j,activeTexture:I,bindTexture:y,unbindTexture:k,compressedTexImage2D:Z,compressedTexImage3D:me,texImage2D:He,texImage3D:Je,updateUBOMapping:Qe,uniformBlockBinding:Ue,texStorage2D:nt,texStorage3D:Me,texSubImage2D:ce,texSubImage3D:Xe,compressedTexSubImage2D:Be,compressedTexSubImage3D:xe,scissor:st,viewport:Le,reset:Ye}}function SE(n,e,t,i,s,r,o){let a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Fe,h=new WeakMap,d,m=new WeakMap,p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function u(I,y){return p?new OffscreenCanvas(I,y):er("canvas")}function f(I,y,k){let Z=1,me=j(I);if((me.width>k||me.height>k)&&(Z=k/Math.max(me.width,me.height)),Z<1)if(typeof HTMLImageElement<"u"&&I instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&I instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&I instanceof ImageBitmap||typeof VideoFrame<"u"&&I instanceof VideoFrame){let ce=Math.floor(Z*me.width),Xe=Math.floor(Z*me.height);d===void 0&&(d=u(ce,Xe));let Be=y?u(ce,Xe):d;return Be.width=ce,Be.height=Xe,Be.getContext("2d").drawImage(I,0,0,ce,Xe),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+me.width+"x"+me.height+") to ("+ce+"x"+Xe+")."),Be}else return"data"in I&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+me.width+"x"+me.height+")."),I;return I}function M(I){return I.generateMipmaps}function E(I){n.generateMipmap(I)}function _(I){return I.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:I.isWebGL3DRenderTarget?n.TEXTURE_3D:I.isWebGLArrayRenderTarget||I.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function T(I,y,k,Z,me=!1){if(I!==null){if(n[I]!==void 0)return n[I];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+I+"'")}let ce=y;if(y===n.RED&&(k===n.FLOAT&&(ce=n.R32F),k===n.HALF_FLOAT&&(ce=n.R16F),k===n.UNSIGNED_BYTE&&(ce=n.R8)),y===n.RED_INTEGER&&(k===n.UNSIGNED_BYTE&&(ce=n.R8UI),k===n.UNSIGNED_SHORT&&(ce=n.R16UI),k===n.UNSIGNED_INT&&(ce=n.R32UI),k===n.BYTE&&(ce=n.R8I),k===n.SHORT&&(ce=n.R16I),k===n.INT&&(ce=n.R32I)),y===n.RG&&(k===n.FLOAT&&(ce=n.RG32F),k===n.HALF_FLOAT&&(ce=n.RG16F),k===n.UNSIGNED_BYTE&&(ce=n.RG8)),y===n.RG_INTEGER&&(k===n.UNSIGNED_BYTE&&(ce=n.RG8UI),k===n.UNSIGNED_SHORT&&(ce=n.RG16UI),k===n.UNSIGNED_INT&&(ce=n.RG32UI),k===n.BYTE&&(ce=n.RG8I),k===n.SHORT&&(ce=n.RG16I),k===n.INT&&(ce=n.RG32I)),y===n.RGB_INTEGER&&(k===n.UNSIGNED_BYTE&&(ce=n.RGB8UI),k===n.UNSIGNED_SHORT&&(ce=n.RGB16UI),k===n.UNSIGNED_INT&&(ce=n.RGB32UI),k===n.BYTE&&(ce=n.RGB8I),k===n.SHORT&&(ce=n.RGB16I),k===n.INT&&(ce=n.RGB32I)),y===n.RGBA_INTEGER&&(k===n.UNSIGNED_BYTE&&(ce=n.RGBA8UI),k===n.UNSIGNED_SHORT&&(ce=n.RGBA16UI),k===n.UNSIGNED_INT&&(ce=n.RGBA32UI),k===n.BYTE&&(ce=n.RGBA8I),k===n.SHORT&&(ce=n.RGBA16I),k===n.INT&&(ce=n.RGBA32I)),y===n.RGB&&k===n.UNSIGNED_INT_5_9_9_9_REV&&(ce=n.RGB9_E5),y===n.RGBA){let Xe=me?Qs:Ct.getTransfer(Z);k===n.FLOAT&&(ce=n.RGBA32F),k===n.HALF_FLOAT&&(ce=n.RGBA16F),k===n.UNSIGNED_BYTE&&(ce=Xe===It?n.SRGB8_ALPHA8:n.RGBA8),k===n.UNSIGNED_SHORT_4_4_4_4&&(ce=n.RGBA4),k===n.UNSIGNED_SHORT_5_5_5_1&&(ce=n.RGB5_A1)}return(ce===n.R16F||ce===n.R32F||ce===n.RG16F||ce===n.RG32F||ce===n.RGBA16F||ce===n.RGBA32F)&&e.get("EXT_color_buffer_float"),ce}function x(I,y){let k;return I?y===null||y===Hi||y===Ds?k=n.DEPTH24_STENCIL8:y===$n?k=n.DEPTH32F_STENCIL8:y===Is&&(k=n.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):y===null||y===Hi||y===Ds?k=n.DEPTH_COMPONENT24:y===$n?k=n.DEPTH_COMPONENT32F:y===Is&&(k=n.DEPTH_COMPONENT16),k}function v(I,y){return M(I)===!0||I.isFramebufferTexture&&I.minFilter!==yn&&I.minFilter!==Fn?Math.log2(Math.max(y.width,y.height))+1:I.mipmaps!==void 0&&I.mipmaps.length>0?I.mipmaps.length:I.isCompressedTexture&&Array.isArray(I.image)?y.mipmaps.length:1}function b(I){let y=I.target;y.removeEventListener("dispose",b),C(y),y.isVideoTexture&&h.delete(y)}function R(I){let y=I.target;y.removeEventListener("dispose",R),w(y)}function C(I){let y=i.get(I);if(y.__webglInit===void 0)return;let k=I.source,Z=m.get(k);if(Z){let me=Z[y.__cacheKey];me.usedTimes--,me.usedTimes===0&&S(I),Object.keys(Z).length===0&&m.delete(k)}i.remove(I)}function S(I){let y=i.get(I);n.deleteTexture(y.__webglTexture);let k=I.source,Z=m.get(k);delete Z[y.__cacheKey],o.memory.textures--}function w(I){let y=i.get(I);if(I.depthTexture&&(I.depthTexture.dispose(),i.remove(I.depthTexture)),I.isWebGLCubeRenderTarget)for(let Z=0;Z<6;Z++){if(Array.isArray(y.__webglFramebuffer[Z]))for(let me=0;me<y.__webglFramebuffer[Z].length;me++)n.deleteFramebuffer(y.__webglFramebuffer[Z][me]);else n.deleteFramebuffer(y.__webglFramebuffer[Z]);y.__webglDepthbuffer&&n.deleteRenderbuffer(y.__webglDepthbuffer[Z])}else{if(Array.isArray(y.__webglFramebuffer))for(let Z=0;Z<y.__webglFramebuffer.length;Z++)n.deleteFramebuffer(y.__webglFramebuffer[Z]);else n.deleteFramebuffer(y.__webglFramebuffer);if(y.__webglDepthbuffer&&n.deleteRenderbuffer(y.__webglDepthbuffer),y.__webglMultisampledFramebuffer&&n.deleteFramebuffer(y.__webglMultisampledFramebuffer),y.__webglColorRenderbuffer)for(let Z=0;Z<y.__webglColorRenderbuffer.length;Z++)y.__webglColorRenderbuffer[Z]&&n.deleteRenderbuffer(y.__webglColorRenderbuffer[Z]);y.__webglDepthRenderbuffer&&n.deleteRenderbuffer(y.__webglDepthRenderbuffer)}let k=I.textures;for(let Z=0,me=k.length;Z<me;Z++){let ce=i.get(k[Z]);ce.__webglTexture&&(n.deleteTexture(ce.__webglTexture),o.memory.textures--),i.remove(k[Z])}i.remove(I)}let H=0;function B(){H=0}function U(){let I=H;return I>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+I+" texture units while this GPU supports only "+s.maxTextures),H+=1,I}function F(I){let y=[];return y.push(I.wrapS),y.push(I.wrapT),y.push(I.wrapR||0),y.push(I.magFilter),y.push(I.minFilter),y.push(I.anisotropy),y.push(I.internalFormat),y.push(I.format),y.push(I.type),y.push(I.generateMipmaps),y.push(I.premultiplyAlpha),y.push(I.flipY),y.push(I.unpackAlignment),y.push(I.colorSpace),y.join()}function z(I,y){let k=i.get(I);if(I.isVideoTexture&&Ge(I),I.isRenderTargetTexture===!1&&I.version>0&&k.__version!==I.version){let Z=I.image;if(Z===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(Z.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{J(k,I,y);return}}t.bindTexture(n.TEXTURE_2D,k.__webglTexture,n.TEXTURE0+y)}function V(I,y){let k=i.get(I);if(I.version>0&&k.__version!==I.version){J(k,I,y);return}t.bindTexture(n.TEXTURE_2D_ARRAY,k.__webglTexture,n.TEXTURE0+y)}function te(I,y){let k=i.get(I);if(I.version>0&&k.__version!==I.version){J(k,I,y);return}t.bindTexture(n.TEXTURE_3D,k.__webglTexture,n.TEXTURE0+y)}function O(I,y){let k=i.get(I);if(I.version>0&&k.__version!==I.version){ue(k,I,y);return}t.bindTexture(n.TEXTURE_CUBE_MAP,k.__webglTexture,n.TEXTURE0+y)}let Q={[li]:n.REPEAT,[wi]:n.CLAMP_TO_EDGE,[ho]:n.MIRRORED_REPEAT},le={[yn]:n.NEAREST,[Hh]:n.NEAREST_MIPMAP_NEAREST,[wr]:n.NEAREST_MIPMAP_LINEAR,[Fn]:n.LINEAR,[Ko]:n.LINEAR_MIPMAP_NEAREST,[Ai]:n.LINEAR_MIPMAP_LINEAR},Se={[Lh]:n.NEVER,[kh]:n.ALWAYS,[Bh]:n.LESS,[Xl]:n.LEQUAL,[Gh]:n.EQUAL,[Nh]:n.GEQUAL,[Uh]:n.GREATER,[Fh]:n.NOTEQUAL};function he(I,y){if(y.type===$n&&e.has("OES_texture_float_linear")===!1&&(y.magFilter===Fn||y.magFilter===Ko||y.magFilter===wr||y.magFilter===Ai||y.minFilter===Fn||y.minFilter===Ko||y.minFilter===wr||y.minFilter===Ai)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),n.texParameteri(I,n.TEXTURE_WRAP_S,Q[y.wrapS]),n.texParameteri(I,n.TEXTURE_WRAP_T,Q[y.wrapT]),(I===n.TEXTURE_3D||I===n.TEXTURE_2D_ARRAY)&&n.texParameteri(I,n.TEXTURE_WRAP_R,Q[y.wrapR]),n.texParameteri(I,n.TEXTURE_MAG_FILTER,le[y.magFilter]),n.texParameteri(I,n.TEXTURE_MIN_FILTER,le[y.minFilter]),y.compareFunction&&(n.texParameteri(I,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(I,n.TEXTURE_COMPARE_FUNC,Se[y.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(y.magFilter===yn||y.minFilter!==wr&&y.minFilter!==Ai||y.type===$n&&e.has("OES_texture_float_linear")===!1)return;if(y.anisotropy>1||i.get(y).__currentAnisotropy){let k=e.get("EXT_texture_filter_anisotropic");n.texParameterf(I,k.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(y.anisotropy,s.getMaxAnisotropy())),i.get(y).__currentAnisotropy=y.anisotropy}}}function fe(I,y){let k=!1;I.__webglInit===void 0&&(I.__webglInit=!0,y.addEventListener("dispose",b));let Z=y.source,me=m.get(Z);me===void 0&&(me={},m.set(Z,me));let ce=F(y);if(ce!==I.__cacheKey){me[ce]===void 0&&(me[ce]={texture:n.createTexture(),usedTimes:0},o.memory.textures++,k=!0),me[ce].usedTimes++;let Xe=me[I.__cacheKey];Xe!==void 0&&(me[I.__cacheKey].usedTimes--,Xe.usedTimes===0&&S(y)),I.__cacheKey=ce,I.__webglTexture=me[ce].texture}return k}function J(I,y,k){let Z=n.TEXTURE_2D;(y.isDataArrayTexture||y.isCompressedArrayTexture)&&(Z=n.TEXTURE_2D_ARRAY),y.isData3DTexture&&(Z=n.TEXTURE_3D);let me=fe(I,y),ce=y.source;t.bindTexture(Z,I.__webglTexture,n.TEXTURE0+k);let Xe=i.get(ce);if(ce.version!==Xe.__version||me===!0){t.activeTexture(n.TEXTURE0+k);let Be=Ct.getPrimaries(Ct.workingColorSpace),xe=y.colorSpace===ui?null:Ct.getPrimaries(y.colorSpace),nt=y.colorSpace===ui||Be===xe?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,y.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,y.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,nt);let Me=f(y.image,!1,s.maxTextureSize);Me=G(y,Me);let He=r.convert(y.format,y.colorSpace),Je=r.convert(y.type),st=T(y.internalFormat,He,Je,y.colorSpace,y.isVideoTexture);he(Z,y);let Le,Qe=y.mipmaps,Ue=y.isVideoTexture!==!0,Ye=Xe.__version===void 0||me===!0,N=ce.dataReady,Re=v(y,Me);if(y.isDepthTexture)st=x(y.format===Ls,y.type),Ye&&(Ue?t.texStorage2D(n.TEXTURE_2D,1,st,Me.width,Me.height):t.texImage2D(n.TEXTURE_2D,0,st,Me.width,Me.height,0,He,Je,null));else if(y.isDataTexture)if(Qe.length>0){Ue&&Ye&&t.texStorage2D(n.TEXTURE_2D,Re,st,Qe[0].width,Qe[0].height);for(let ae=0,K=Qe.length;ae<K;ae++)Le=Qe[ae],Ue?N&&t.texSubImage2D(n.TEXTURE_2D,ae,0,0,Le.width,Le.height,He,Je,Le.data):t.texImage2D(n.TEXTURE_2D,ae,st,Le.width,Le.height,0,He,Je,Le.data);y.generateMipmaps=!1}else Ue?(Ye&&t.texStorage2D(n.TEXTURE_2D,Re,st,Me.width,Me.height),N&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,Me.width,Me.height,He,Je,Me.data)):t.texImage2D(n.TEXTURE_2D,0,st,Me.width,Me.height,0,He,Je,Me.data);else if(y.isCompressedTexture)if(y.isCompressedArrayTexture){Ue&&Ye&&t.texStorage3D(n.TEXTURE_2D_ARRAY,Re,st,Qe[0].width,Qe[0].height,Me.depth);for(let ae=0,K=Qe.length;ae<K;ae++)if(Le=Qe[ae],y.format!==Tn)if(He!==null)if(Ue){if(N)if(y.layerUpdates.size>0){let Ee=jl(Le.width,Le.height,y.format,y.type);for(let we of y.layerUpdates){let Pe=Le.data.subarray(we*Ee/Le.data.BYTES_PER_ELEMENT,(we+1)*Ee/Le.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,ae,0,0,we,Le.width,Le.height,1,He,Pe)}y.clearLayerUpdates()}else t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,ae,0,0,0,Le.width,Le.height,Me.depth,He,Le.data)}else t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,ae,st,Le.width,Le.height,Me.depth,0,Le.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Ue?N&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,ae,0,0,0,Le.width,Le.height,Me.depth,He,Je,Le.data):t.texImage3D(n.TEXTURE_2D_ARRAY,ae,st,Le.width,Le.height,Me.depth,0,He,Je,Le.data)}else{Ue&&Ye&&t.texStorage2D(n.TEXTURE_2D,Re,st,Qe[0].width,Qe[0].height);for(let ae=0,K=Qe.length;ae<K;ae++)Le=Qe[ae],y.format!==Tn?He!==null?Ue?N&&t.compressedTexSubImage2D(n.TEXTURE_2D,ae,0,0,Le.width,Le.height,He,Le.data):t.compressedTexImage2D(n.TEXTURE_2D,ae,st,Le.width,Le.height,0,Le.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Ue?N&&t.texSubImage2D(n.TEXTURE_2D,ae,0,0,Le.width,Le.height,He,Je,Le.data):t.texImage2D(n.TEXTURE_2D,ae,st,Le.width,Le.height,0,He,Je,Le.data)}else if(y.isDataArrayTexture)if(Ue){if(Ye&&t.texStorage3D(n.TEXTURE_2D_ARRAY,Re,st,Me.width,Me.height,Me.depth),N)if(y.layerUpdates.size>0){let ae=jl(Me.width,Me.height,y.format,y.type);for(let K of y.layerUpdates){let Ee=Me.data.subarray(K*ae/Me.data.BYTES_PER_ELEMENT,(K+1)*ae/Me.data.BYTES_PER_ELEMENT);t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,K,Me.width,Me.height,1,He,Je,Ee)}y.clearLayerUpdates()}else t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,Me.width,Me.height,Me.depth,He,Je,Me.data)}else t.texImage3D(n.TEXTURE_2D_ARRAY,0,st,Me.width,Me.height,Me.depth,0,He,Je,Me.data);else if(y.isData3DTexture)Ue?(Ye&&t.texStorage3D(n.TEXTURE_3D,Re,st,Me.width,Me.height,Me.depth),N&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,Me.width,Me.height,Me.depth,He,Je,Me.data)):t.texImage3D(n.TEXTURE_3D,0,st,Me.width,Me.height,Me.depth,0,He,Je,Me.data);else if(y.isFramebufferTexture){if(Ye)if(Ue)t.texStorage2D(n.TEXTURE_2D,Re,st,Me.width,Me.height);else{let ae=Me.width,K=Me.height;for(let Ee=0;Ee<Re;Ee++)t.texImage2D(n.TEXTURE_2D,Ee,st,ae,K,0,He,Je,null),ae>>=1,K>>=1}}else if(Qe.length>0){if(Ue&&Ye){let ae=j(Qe[0]);t.texStorage2D(n.TEXTURE_2D,Re,st,ae.width,ae.height)}for(let ae=0,K=Qe.length;ae<K;ae++)Le=Qe[ae],Ue?N&&t.texSubImage2D(n.TEXTURE_2D,ae,0,0,He,Je,Le):t.texImage2D(n.TEXTURE_2D,ae,st,He,Je,Le);y.generateMipmaps=!1}else if(Ue){if(Ye){let ae=j(Me);t.texStorage2D(n.TEXTURE_2D,Re,st,ae.width,ae.height)}N&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,He,Je,Me)}else t.texImage2D(n.TEXTURE_2D,0,st,He,Je,Me);M(y)&&E(Z),Xe.__version=ce.version,y.onUpdate&&y.onUpdate(y)}I.__version=y.version}function ue(I,y,k){if(y.image.length!==6)return;let Z=fe(I,y),me=y.source;t.bindTexture(n.TEXTURE_CUBE_MAP,I.__webglTexture,n.TEXTURE0+k);let ce=i.get(me);if(me.version!==ce.__version||Z===!0){t.activeTexture(n.TEXTURE0+k);let Xe=Ct.getPrimaries(Ct.workingColorSpace),Be=y.colorSpace===ui?null:Ct.getPrimaries(y.colorSpace),xe=y.colorSpace===ui||Xe===Be?n.NONE:n.BROWSER_DEFAULT_WEBGL;n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,y.flipY),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),n.pixelStorei(n.UNPACK_ALIGNMENT,y.unpackAlignment),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,xe);let nt=y.isCompressedTexture||y.image[0].isCompressedTexture,Me=y.image[0]&&y.image[0].isDataTexture,He=[];for(let K=0;K<6;K++)!nt&&!Me?He[K]=f(y.image[K],!0,s.maxCubemapSize):He[K]=Me?y.image[K].image:y.image[K],He[K]=G(y,He[K]);let Je=He[0],st=r.convert(y.format,y.colorSpace),Le=r.convert(y.type),Qe=T(y.internalFormat,st,Le,y.colorSpace),Ue=y.isVideoTexture!==!0,Ye=ce.__version===void 0||Z===!0,N=me.dataReady,Re=v(y,Je);he(n.TEXTURE_CUBE_MAP,y);let ae;if(nt){Ue&&Ye&&t.texStorage2D(n.TEXTURE_CUBE_MAP,Re,Qe,Je.width,Je.height);for(let K=0;K<6;K++){ae=He[K].mipmaps;for(let Ee=0;Ee<ae.length;Ee++){let we=ae[Ee];y.format!==Tn?st!==null?Ue?N&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Ee,0,0,we.width,we.height,st,we.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Ee,Qe,we.width,we.height,0,we.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ue?N&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Ee,0,0,we.width,we.height,st,Le,we.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Ee,Qe,we.width,we.height,0,st,Le,we.data)}}}else{if(ae=y.mipmaps,Ue&&Ye){ae.length>0&&Re++;let K=j(He[0]);t.texStorage2D(n.TEXTURE_CUBE_MAP,Re,Qe,K.width,K.height)}for(let K=0;K<6;K++)if(Me){Ue?N&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,0,0,He[K].width,He[K].height,st,Le,He[K].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,Qe,He[K].width,He[K].height,0,st,Le,He[K].data);for(let Ee=0;Ee<ae.length;Ee++){let Pe=ae[Ee].image[K].image;Ue?N&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Ee+1,0,0,Pe.width,Pe.height,st,Le,Pe.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Ee+1,Qe,Pe.width,Pe.height,0,st,Le,Pe.data)}}else{Ue?N&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,0,0,st,Le,He[K]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,Qe,st,Le,He[K]);for(let Ee=0;Ee<ae.length;Ee++){let we=ae[Ee];Ue?N&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Ee+1,0,0,st,Le,we.image[K]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+K,Ee+1,Qe,st,Le,we.image[K])}}}M(y)&&E(n.TEXTURE_CUBE_MAP),ce.__version=me.version,y.onUpdate&&y.onUpdate(y)}I.__version=y.version}function pe(I,y,k,Z,me,ce){let Xe=r.convert(k.format,k.colorSpace),Be=r.convert(k.type),xe=T(k.internalFormat,Xe,Be,k.colorSpace),nt=i.get(y),Me=i.get(k);if(Me.__renderTarget=y,!nt.__hasExternalTextures){let He=Math.max(1,y.width>>ce),Je=Math.max(1,y.height>>ce);me===n.TEXTURE_3D||me===n.TEXTURE_2D_ARRAY?t.texImage3D(me,ce,xe,He,Je,y.depth,0,Xe,Be,null):t.texImage2D(me,ce,xe,He,Je,0,Xe,Be,null)}t.bindFramebuffer(n.FRAMEBUFFER,I),Ce(y)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,Z,me,Me.__webglTexture,0,be(y)):(me===n.TEXTURE_2D||me>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&me<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,Z,me,Me.__webglTexture,ce),t.bindFramebuffer(n.FRAMEBUFFER,null)}function ve(I,y,k){if(n.bindRenderbuffer(n.RENDERBUFFER,I),y.depthBuffer){let Z=y.depthTexture,me=Z&&Z.isDepthTexture?Z.type:null,ce=x(y.stencilBuffer,me),Xe=y.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Be=be(y);Ce(y)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,Be,ce,y.width,y.height):k?n.renderbufferStorageMultisample(n.RENDERBUFFER,Be,ce,y.width,y.height):n.renderbufferStorage(n.RENDERBUFFER,ce,y.width,y.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,Xe,n.RENDERBUFFER,I)}else{let Z=y.textures;for(let me=0;me<Z.length;me++){let ce=Z[me],Xe=r.convert(ce.format,ce.colorSpace),Be=r.convert(ce.type),xe=T(ce.internalFormat,Xe,Be,ce.colorSpace),nt=be(y);k&&Ce(y)===!1?n.renderbufferStorageMultisample(n.RENDERBUFFER,nt,xe,y.width,y.height):Ce(y)?a.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,nt,xe,y.width,y.height):n.renderbufferStorage(n.RENDERBUFFER,xe,y.width,y.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function W(I,y){if(y&&y.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(n.FRAMEBUFFER,I),!(y.depthTexture&&y.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let Z=i.get(y.depthTexture);Z.__renderTarget=y,(!Z.__webglTexture||y.depthTexture.image.width!==y.width||y.depthTexture.image.height!==y.height)&&(y.depthTexture.image.width=y.width,y.depthTexture.image.height=y.height,y.depthTexture.needsUpdate=!0),z(y.depthTexture,0);let me=Z.__webglTexture,ce=be(y);if(y.depthTexture.format===_s)Ce(y)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,me,0,ce):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,n.TEXTURE_2D,me,0);else if(y.depthTexture.format===Ls)Ce(y)?a.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,me,0,ce):n.framebufferTexture2D(n.FRAMEBUFFER,n.DEPTH_STENCIL_ATTACHMENT,n.TEXTURE_2D,me,0);else throw new Error("Unknown depthTexture format")}function Te(I){let y=i.get(I),k=I.isWebGLCubeRenderTarget===!0;if(y.__boundDepthTexture!==I.depthTexture){let Z=I.depthTexture;if(y.__depthDisposeCallback&&y.__depthDisposeCallback(),Z){let me=()=>{delete y.__boundDepthTexture,delete y.__depthDisposeCallback,Z.removeEventListener("dispose",me)};Z.addEventListener("dispose",me),y.__depthDisposeCallback=me}y.__boundDepthTexture=Z}if(I.depthTexture&&!y.__autoAllocateDepthBuffer){if(k)throw new Error("target.depthTexture not supported in Cube render targets");W(y.__webglFramebuffer,I)}else if(k){y.__webglDepthbuffer=[];for(let Z=0;Z<6;Z++)if(t.bindFramebuffer(n.FRAMEBUFFER,y.__webglFramebuffer[Z]),y.__webglDepthbuffer[Z]===void 0)y.__webglDepthbuffer[Z]=n.createRenderbuffer(),ve(y.__webglDepthbuffer[Z],I,!1);else{let me=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,ce=y.__webglDepthbuffer[Z];n.bindRenderbuffer(n.RENDERBUFFER,ce),n.framebufferRenderbuffer(n.FRAMEBUFFER,me,n.RENDERBUFFER,ce)}}else if(t.bindFramebuffer(n.FRAMEBUFFER,y.__webglFramebuffer),y.__webglDepthbuffer===void 0)y.__webglDepthbuffer=n.createRenderbuffer(),ve(y.__webglDepthbuffer,I,!1);else{let Z=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,me=y.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,me),n.framebufferRenderbuffer(n.FRAMEBUFFER,Z,n.RENDERBUFFER,me)}t.bindFramebuffer(n.FRAMEBUFFER,null)}function $(I,y,k){let Z=i.get(I);y!==void 0&&pe(Z.__webglFramebuffer,I,I.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),k!==void 0&&Te(I)}function ne(I){let y=I.texture,k=i.get(I),Z=i.get(y);I.addEventListener("dispose",R);let me=I.textures,ce=I.isWebGLCubeRenderTarget===!0,Xe=me.length>1;if(Xe||(Z.__webglTexture===void 0&&(Z.__webglTexture=n.createTexture()),Z.__version=y.version,o.memory.textures++),ce){k.__webglFramebuffer=[];for(let Be=0;Be<6;Be++)if(y.mipmaps&&y.mipmaps.length>0){k.__webglFramebuffer[Be]=[];for(let xe=0;xe<y.mipmaps.length;xe++)k.__webglFramebuffer[Be][xe]=n.createFramebuffer()}else k.__webglFramebuffer[Be]=n.createFramebuffer()}else{if(y.mipmaps&&y.mipmaps.length>0){k.__webglFramebuffer=[];for(let Be=0;Be<y.mipmaps.length;Be++)k.__webglFramebuffer[Be]=n.createFramebuffer()}else k.__webglFramebuffer=n.createFramebuffer();if(Xe)for(let Be=0,xe=me.length;Be<xe;Be++){let nt=i.get(me[Be]);nt.__webglTexture===void 0&&(nt.__webglTexture=n.createTexture(),o.memory.textures++)}if(I.samples>0&&Ce(I)===!1){k.__webglMultisampledFramebuffer=n.createFramebuffer(),k.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,k.__webglMultisampledFramebuffer);for(let Be=0;Be<me.length;Be++){let xe=me[Be];k.__webglColorRenderbuffer[Be]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,k.__webglColorRenderbuffer[Be]);let nt=r.convert(xe.format,xe.colorSpace),Me=r.convert(xe.type),He=T(xe.internalFormat,nt,Me,xe.colorSpace,I.isXRRenderTarget===!0),Je=be(I);n.renderbufferStorageMultisample(n.RENDERBUFFER,Je,He,I.width,I.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+Be,n.RENDERBUFFER,k.__webglColorRenderbuffer[Be])}n.bindRenderbuffer(n.RENDERBUFFER,null),I.depthBuffer&&(k.__webglDepthRenderbuffer=n.createRenderbuffer(),ve(k.__webglDepthRenderbuffer,I,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if(ce){t.bindTexture(n.TEXTURE_CUBE_MAP,Z.__webglTexture),he(n.TEXTURE_CUBE_MAP,y);for(let Be=0;Be<6;Be++)if(y.mipmaps&&y.mipmaps.length>0)for(let xe=0;xe<y.mipmaps.length;xe++)pe(k.__webglFramebuffer[Be][xe],I,y,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,xe);else pe(k.__webglFramebuffer[Be],I,y,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,0);M(y)&&E(n.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(Xe){for(let Be=0,xe=me.length;Be<xe;Be++){let nt=me[Be],Me=i.get(nt);t.bindTexture(n.TEXTURE_2D,Me.__webglTexture),he(n.TEXTURE_2D,nt),pe(k.__webglFramebuffer,I,nt,n.COLOR_ATTACHMENT0+Be,n.TEXTURE_2D,0),M(nt)&&E(n.TEXTURE_2D)}t.unbindTexture()}else{let Be=n.TEXTURE_2D;if((I.isWebGL3DRenderTarget||I.isWebGLArrayRenderTarget)&&(Be=I.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(Be,Z.__webglTexture),he(Be,y),y.mipmaps&&y.mipmaps.length>0)for(let xe=0;xe<y.mipmaps.length;xe++)pe(k.__webglFramebuffer[xe],I,y,n.COLOR_ATTACHMENT0,Be,xe);else pe(k.__webglFramebuffer,I,y,n.COLOR_ATTACHMENT0,Be,0);M(y)&&E(Be),t.unbindTexture()}I.depthBuffer&&Te(I)}function _e(I){let y=I.textures;for(let k=0,Z=y.length;k<Z;k++){let me=y[k];if(M(me)){let ce=_(I),Xe=i.get(me).__webglTexture;t.bindTexture(ce,Xe),E(ce),t.unbindTexture()}}}let oe=[],L=[];function ge(I){if(I.samples>0){if(Ce(I)===!1){let y=I.textures,k=I.width,Z=I.height,me=n.COLOR_BUFFER_BIT,ce=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Xe=i.get(I),Be=y.length>1;if(Be)for(let xe=0;xe<y.length;xe++)t.bindFramebuffer(n.FRAMEBUFFER,Xe.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+xe,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,Xe.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+xe,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,Xe.__webglMultisampledFramebuffer),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,Xe.__webglFramebuffer);for(let xe=0;xe<y.length;xe++){if(I.resolveDepthBuffer&&(I.depthBuffer&&(me|=n.DEPTH_BUFFER_BIT),I.stencilBuffer&&I.resolveStencilBuffer&&(me|=n.STENCIL_BUFFER_BIT)),Be){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,Xe.__webglColorRenderbuffer[xe]);let nt=i.get(y[xe]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,nt,0)}n.blitFramebuffer(0,0,k,Z,0,0,k,Z,me,n.NEAREST),l===!0&&(oe.length=0,L.length=0,oe.push(n.COLOR_ATTACHMENT0+xe),I.depthBuffer&&I.resolveDepthBuffer===!1&&(oe.push(ce),L.push(ce),n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,L)),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,oe))}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),Be)for(let xe=0;xe<y.length;xe++){t.bindFramebuffer(n.FRAMEBUFFER,Xe.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+xe,n.RENDERBUFFER,Xe.__webglColorRenderbuffer[xe]);let nt=i.get(y[xe]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,Xe.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+xe,n.TEXTURE_2D,nt,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,Xe.__webglMultisampledFramebuffer)}else if(I.depthBuffer&&I.resolveDepthBuffer===!1&&l){let y=I.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[y])}}}function be(I){return Math.min(s.maxSamples,I.samples)}function Ce(I){let y=i.get(I);return I.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&y.__useRenderToTexture!==!1}function Ge(I){let y=o.render.frame;h.get(I)!==y&&(h.set(I,y),I.update())}function G(I,y){let k=I.colorSpace,Z=I.format,me=I.type;return I.isCompressedTexture===!0||I.isVideoTexture===!0||k!==zi&&k!==ui&&(Ct.getTransfer(k)===It?(Z!==Tn||me!==Kn)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",k)),y}function j(I){return typeof HTMLImageElement<"u"&&I instanceof HTMLImageElement?(c.width=I.naturalWidth||I.width,c.height=I.naturalHeight||I.height):typeof VideoFrame<"u"&&I instanceof VideoFrame?(c.width=I.displayWidth,c.height=I.displayHeight):(c.width=I.width,c.height=I.height),c}this.allocateTextureUnit=U,this.resetTextureUnits=B,this.setTexture2D=z,this.setTexture2DArray=V,this.setTexture3D=te,this.setTextureCube=O,this.rebindTextures=$,this.setupRenderTarget=ne,this.updateRenderTargetMipmap=_e,this.updateMultisampleRenderTarget=ge,this.setupDepthRenderbuffer=Te,this.setupFrameBufferTexture=pe,this.useMultisampledRTT=Ce}function vE(n,e){function t(i,s=ui){let r,o=Ct.getTransfer(s);if(i===Kn)return n.UNSIGNED_BYTE;if(i===Qo)return n.UNSIGNED_SHORT_4_4_4_4;if(i===jo)return n.UNSIGNED_SHORT_5_5_5_1;if(i===Gl)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===Ll)return n.BYTE;if(i===Bl)return n.SHORT;if(i===Is)return n.UNSIGNED_SHORT;if(i===$o)return n.INT;if(i===Hi)return n.UNSIGNED_INT;if(i===$n)return n.FLOAT;if(i===Pi)return n.HALF_FLOAT;if(i===Ul)return n.ALPHA;if(i===Fl)return n.RGB;if(i===Tn)return n.RGBA;if(i===Nl)return n.LUMINANCE;if(i===kl)return n.LUMINANCE_ALPHA;if(i===_s)return n.DEPTH_COMPONENT;if(i===Ls)return n.DEPTH_STENCIL;if(i===Ol)return n.RED;if(i===ea)return n.RED_INTEGER;if(i===zl)return n.RG;if(i===ta)return n.RG_INTEGER;if(i===na)return n.RGBA_INTEGER;if(i===_r||i===Sr||i===vr||i===br)if(o===It)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===_r)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Sr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===vr)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===br)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===_r)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Sr)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===vr)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===br)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===ia||i===sa||i===ra||i===oa)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===ia)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===sa)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===ra)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===oa)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===aa||i===la||i===ca)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(i===aa||i===la)return o===It?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===ca)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(i===ha||i===da||i===ua||i===fa||i===pa||i===ma||i===Ea||i===ga||i===Ma||i===ya||i===xa||i===Ta||i===wa||i===_a)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(i===ha)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===da)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===ua)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===fa)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===pa)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===ma)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===Ea)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===ga)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===Ma)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===ya)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===xa)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===Ta)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===wa)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===_a)return o===It?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===Rr||i===Sa||i===va)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(i===Rr)return o===It?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===Sa)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===va)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===Vl||i===ba||i===Ra||i===Ca)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(i===Rr)return r.COMPRESSED_RED_RGTC1_EXT;if(i===ba)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Ra)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Ca)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Ds?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:t}}var bE=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,RE=`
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

}`,uc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t,i){if(this.texture===null){let s=new En,r=e.properties.get(s);r.__webglTexture=t.texture,(t.depthNear!==i.depthNear||t.depthFar!==i.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=s}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,i=new an({vertexShader:bE,fragmentShader:RE,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new g(new ct(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},fc=class extends ci{constructor(e,t){super();let i=this,s=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,d=null,m=null,p=null,u=null,f=new uc,M=t.getContextAttributes(),E=null,_=null,T=[],x=[],v=new Fe,b=null,R=new Wt;R.viewport=new Pt;let C=new Wt;C.viewport=new Pt;let S=[R,C],w=new Fo,H=null,B=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(J){let ue=T[J];return ue===void 0&&(ue=new bs,T[J]=ue),ue.getTargetRaySpace()},this.getControllerGrip=function(J){let ue=T[J];return ue===void 0&&(ue=new bs,T[J]=ue),ue.getGripSpace()},this.getHand=function(J){let ue=T[J];return ue===void 0&&(ue=new bs,T[J]=ue),ue.getHandSpace()};function U(J){let ue=x.indexOf(J.inputSource);if(ue===-1)return;let pe=T[ue];pe!==void 0&&(pe.update(J.inputSource,J.frame,c||o),pe.dispatchEvent({type:J.type,data:J.inputSource}))}function F(){s.removeEventListener("select",U),s.removeEventListener("selectstart",U),s.removeEventListener("selectend",U),s.removeEventListener("squeeze",U),s.removeEventListener("squeezestart",U),s.removeEventListener("squeezeend",U),s.removeEventListener("end",F),s.removeEventListener("inputsourceschange",z);for(let J=0;J<T.length;J++){let ue=x[J];ue!==null&&(x[J]=null,T[J].disconnect(ue))}H=null,B=null,f.reset(),e.setRenderTarget(E),p=null,m=null,d=null,s=null,_=null,fe.stop(),i.isPresenting=!1,e.setPixelRatio(b),e.setSize(v.width,v.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(J){r=J,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(J){a=J,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(J){c=J},this.getBaseLayer=function(){return m!==null?m:p},this.getBinding=function(){return d},this.getFrame=function(){return u},this.getSession=function(){return s},this.setSession=async function(J){if(s=J,s!==null){if(E=e.getRenderTarget(),s.addEventListener("select",U),s.addEventListener("selectstart",U),s.addEventListener("selectend",U),s.addEventListener("squeeze",U),s.addEventListener("squeezestart",U),s.addEventListener("squeezeend",U),s.addEventListener("end",F),s.addEventListener("inputsourceschange",z),M.xrCompatible!==!0&&await t.makeXRCompatible(),b=e.getPixelRatio(),e.getSize(v),typeof XRWebGLBinding<"u"&&"createProjectionLayer"in XRWebGLBinding.prototype){let pe=null,ve=null,W=null;M.depth&&(W=M.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,pe=M.stencil?Ls:_s,ve=M.stencil?Ds:Hi);let Te={colorFormat:t.RGBA8,depthFormat:W,scaleFactor:r};d=new XRWebGLBinding(s,t),m=d.createProjectionLayer(Te),s.updateRenderState({layers:[m]}),e.setPixelRatio(1),e.setSize(m.textureWidth,m.textureHeight,!1),_=new Pn(m.textureWidth,m.textureHeight,{format:Tn,type:Kn,depthTexture:new cr(m.textureWidth,m.textureHeight,ve,void 0,void 0,void 0,void 0,void 0,void 0,pe),stencilBuffer:M.stencil,colorSpace:e.outputColorSpace,samples:M.antialias?4:0,resolveDepthBuffer:m.ignoreDepthValues===!1,resolveStencilBuffer:m.ignoreDepthValues===!1})}else{let pe={antialias:M.antialias,alpha:!0,depth:M.depth,stencil:M.stencil,framebufferScaleFactor:r};p=new XRWebGLLayer(s,t,pe),s.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),_=new Pn(p.framebufferWidth,p.framebufferHeight,{format:Tn,type:Kn,colorSpace:e.outputColorSpace,stencilBuffer:M.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1})}_.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await s.requestReferenceSpace(a),fe.setContext(s),fe.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return f.getDepthTexture()};function z(J){for(let ue=0;ue<J.removed.length;ue++){let pe=J.removed[ue],ve=x.indexOf(pe);ve>=0&&(x[ve]=null,T[ve].disconnect(pe))}for(let ue=0;ue<J.added.length;ue++){let pe=J.added[ue],ve=x.indexOf(pe);if(ve===-1){for(let Te=0;Te<T.length;Te++)if(Te>=x.length){x.push(pe),ve=Te;break}else if(x[Te]===null){x[Te]=pe,ve=Te;break}if(ve===-1)break}let W=T[ve];W&&W.connect(pe)}}let V=new D,te=new D;function O(J,ue,pe){V.setFromMatrixPosition(ue.matrixWorld),te.setFromMatrixPosition(pe.matrixWorld);let ve=V.distanceTo(te),W=ue.projectionMatrix.elements,Te=pe.projectionMatrix.elements,$=W[14]/(W[10]-1),ne=W[14]/(W[10]+1),_e=(W[9]+1)/W[5],oe=(W[9]-1)/W[5],L=(W[8]-1)/W[0],ge=(Te[8]+1)/Te[0],be=$*L,Ce=$*ge,Ge=ve/(-L+ge),G=Ge*-L;if(ue.matrixWorld.decompose(J.position,J.quaternion,J.scale),J.translateX(G),J.translateZ(Ge),J.matrixWorld.compose(J.position,J.quaternion,J.scale),J.matrixWorldInverse.copy(J.matrixWorld).invert(),W[10]===-1)J.projectionMatrix.copy(ue.projectionMatrix),J.projectionMatrixInverse.copy(ue.projectionMatrixInverse);else{let j=$+Ge,I=ne+Ge,y=be-G,k=Ce+(ve-G),Z=_e*ne/I*j,me=oe*ne/I*j;J.projectionMatrix.makePerspective(y,k,Z,me,j,I),J.projectionMatrixInverse.copy(J.projectionMatrix).invert()}}function Q(J,ue){ue===null?J.matrixWorld.copy(J.matrix):J.matrixWorld.multiplyMatrices(ue.matrixWorld,J.matrix),J.matrixWorldInverse.copy(J.matrixWorld).invert()}this.updateCamera=function(J){if(s===null)return;let ue=J.near,pe=J.far;f.texture!==null&&(f.depthNear>0&&(ue=f.depthNear),f.depthFar>0&&(pe=f.depthFar)),w.near=C.near=R.near=ue,w.far=C.far=R.far=pe,(H!==w.near||B!==w.far)&&(s.updateRenderState({depthNear:w.near,depthFar:w.far}),H=w.near,B=w.far),R.layers.mask=J.layers.mask|2,C.layers.mask=J.layers.mask|4,w.layers.mask=R.layers.mask|C.layers.mask;let ve=J.parent,W=w.cameras;Q(w,ve);for(let Te=0;Te<W.length;Te++)Q(W[Te],ve);W.length===2?O(w,R,C):w.projectionMatrix.copy(R.projectionMatrix),le(J,w,ve)};function le(J,ue,pe){pe===null?J.matrix.copy(ue.matrixWorld):(J.matrix.copy(pe.matrixWorld),J.matrix.invert(),J.matrix.multiply(ue.matrixWorld)),J.matrix.decompose(J.position,J.quaternion,J.scale),J.updateMatrixWorld(!0),J.projectionMatrix.copy(ue.projectionMatrix),J.projectionMatrixInverse.copy(ue.projectionMatrixInverse),J.isPerspectiveCamera&&(J.fov=Vi*2*Math.atan(1/J.projectionMatrix.elements[5]),J.zoom=1)}this.getCamera=function(){return w},this.getFoveation=function(){if(!(m===null&&p===null))return l},this.setFoveation=function(J){l=J,m!==null&&(m.fixedFoveation=J),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=J)},this.hasDepthSensing=function(){return f.texture!==null},this.getDepthSensingMesh=function(){return f.getMesh(w)};let Se=null;function he(J,ue){if(h=ue.getViewerPose(c||o),u=ue,h!==null){let pe=h.views;p!==null&&(e.setRenderTargetFramebuffer(_,p.framebuffer),e.setRenderTarget(_));let ve=!1;pe.length!==w.cameras.length&&(w.cameras.length=0,ve=!0);for(let $=0;$<pe.length;$++){let ne=pe[$],_e=null;if(p!==null)_e=p.getViewport(ne);else{let L=d.getViewSubImage(m,ne);_e=L.viewport,$===0&&(e.setRenderTargetTextures(_,L.colorTexture,L.depthStencilTexture),e.setRenderTarget(_))}let oe=S[$];oe===void 0&&(oe=new Wt,oe.layers.enable($),oe.viewport=new Pt,S[$]=oe),oe.matrix.fromArray(ne.transform.matrix),oe.matrix.decompose(oe.position,oe.quaternion,oe.scale),oe.projectionMatrix.fromArray(ne.projectionMatrix),oe.projectionMatrixInverse.copy(oe.projectionMatrix).invert(),oe.viewport.set(_e.x,_e.y,_e.width,_e.height),$===0&&(w.matrix.copy(oe.matrix),w.matrix.decompose(w.position,w.quaternion,w.scale)),ve===!0&&w.cameras.push(oe)}let W=s.enabledFeatures;if(W&&W.includes("depth-sensing")&&s.depthUsage=="gpu-optimized"&&d){let $=d.getDepthInformation(pe[0]);$&&$.isValid&&$.texture&&f.init(e,$,s.renderState)}}for(let pe=0;pe<T.length;pe++){let ve=x[pe],W=T[pe];ve!==null&&W!==void 0&&W.update(ve,ue,c||o)}Se&&Se(J,ue),ue.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:ue}),u=null}let fe=new Ed;fe.setAnimationLoop(he),this.setAnimationLoop=function(J){Se=J},this.dispose=function(){}}},ts=new gn,CE=new bt;function AE(n,e){function t(M,E){M.matrixAutoUpdate===!0&&M.updateMatrix(),E.value.copy(M.matrix)}function i(M,E){E.color.getRGB(M.fogColor.value,Jl(n)),E.isFog?(M.fogNear.value=E.near,M.fogFar.value=E.far):E.isFogExp2&&(M.fogDensity.value=E.density)}function s(M,E,_,T,x){E.isMeshBasicMaterial||E.isMeshLambertMaterial?r(M,E):E.isMeshToonMaterial?(r(M,E),d(M,E)):E.isMeshPhongMaterial?(r(M,E),h(M,E)):E.isMeshStandardMaterial?(r(M,E),m(M,E),E.isMeshPhysicalMaterial&&p(M,E,x)):E.isMeshMatcapMaterial?(r(M,E),u(M,E)):E.isMeshDepthMaterial?r(M,E):E.isMeshDistanceMaterial?(r(M,E),f(M,E)):E.isMeshNormalMaterial?r(M,E):E.isLineBasicMaterial?(o(M,E),E.isLineDashedMaterial&&a(M,E)):E.isPointsMaterial?l(M,E,_,T):E.isSpriteMaterial?c(M,E):E.isShadowMaterial?(M.color.value.copy(E.color),M.opacity.value=E.opacity):E.isShaderMaterial&&(E.uniformsNeedUpdate=!1)}function r(M,E){M.opacity.value=E.opacity,E.color&&M.diffuse.value.copy(E.color),E.emissive&&M.emissive.value.copy(E.emissive).multiplyScalar(E.emissiveIntensity),E.map&&(M.map.value=E.map,t(E.map,M.mapTransform)),E.alphaMap&&(M.alphaMap.value=E.alphaMap,t(E.alphaMap,M.alphaMapTransform)),E.bumpMap&&(M.bumpMap.value=E.bumpMap,t(E.bumpMap,M.bumpMapTransform),M.bumpScale.value=E.bumpScale,E.side===cn&&(M.bumpScale.value*=-1)),E.normalMap&&(M.normalMap.value=E.normalMap,t(E.normalMap,M.normalMapTransform),M.normalScale.value.copy(E.normalScale),E.side===cn&&M.normalScale.value.negate()),E.displacementMap&&(M.displacementMap.value=E.displacementMap,t(E.displacementMap,M.displacementMapTransform),M.displacementScale.value=E.displacementScale,M.displacementBias.value=E.displacementBias),E.emissiveMap&&(M.emissiveMap.value=E.emissiveMap,t(E.emissiveMap,M.emissiveMapTransform)),E.specularMap&&(M.specularMap.value=E.specularMap,t(E.specularMap,M.specularMapTransform)),E.alphaTest>0&&(M.alphaTest.value=E.alphaTest);let _=e.get(E),T=_.envMap,x=_.envMapRotation;T&&(M.envMap.value=T,ts.copy(x),ts.x*=-1,ts.y*=-1,ts.z*=-1,T.isCubeTexture&&T.isRenderTargetTexture===!1&&(ts.y*=-1,ts.z*=-1),M.envMapRotation.value.setFromMatrix4(CE.makeRotationFromEuler(ts)),M.flipEnvMap.value=T.isCubeTexture&&T.isRenderTargetTexture===!1?-1:1,M.reflectivity.value=E.reflectivity,M.ior.value=E.ior,M.refractionRatio.value=E.refractionRatio),E.lightMap&&(M.lightMap.value=E.lightMap,M.lightMapIntensity.value=E.lightMapIntensity,t(E.lightMap,M.lightMapTransform)),E.aoMap&&(M.aoMap.value=E.aoMap,M.aoMapIntensity.value=E.aoMapIntensity,t(E.aoMap,M.aoMapTransform))}function o(M,E){M.diffuse.value.copy(E.color),M.opacity.value=E.opacity,E.map&&(M.map.value=E.map,t(E.map,M.mapTransform))}function a(M,E){M.dashSize.value=E.dashSize,M.totalSize.value=E.dashSize+E.gapSize,M.scale.value=E.scale}function l(M,E,_,T){M.diffuse.value.copy(E.color),M.opacity.value=E.opacity,M.size.value=E.size*_,M.scale.value=T*.5,E.map&&(M.map.value=E.map,t(E.map,M.uvTransform)),E.alphaMap&&(M.alphaMap.value=E.alphaMap,t(E.alphaMap,M.alphaMapTransform)),E.alphaTest>0&&(M.alphaTest.value=E.alphaTest)}function c(M,E){M.diffuse.value.copy(E.color),M.opacity.value=E.opacity,M.rotation.value=E.rotation,E.map&&(M.map.value=E.map,t(E.map,M.mapTransform)),E.alphaMap&&(M.alphaMap.value=E.alphaMap,t(E.alphaMap,M.alphaMapTransform)),E.alphaTest>0&&(M.alphaTest.value=E.alphaTest)}function h(M,E){M.specular.value.copy(E.specular),M.shininess.value=Math.max(E.shininess,1e-4)}function d(M,E){E.gradientMap&&(M.gradientMap.value=E.gradientMap)}function m(M,E){M.metalness.value=E.metalness,E.metalnessMap&&(M.metalnessMap.value=E.metalnessMap,t(E.metalnessMap,M.metalnessMapTransform)),M.roughness.value=E.roughness,E.roughnessMap&&(M.roughnessMap.value=E.roughnessMap,t(E.roughnessMap,M.roughnessMapTransform)),E.envMap&&(M.envMapIntensity.value=E.envMapIntensity)}function p(M,E,_){M.ior.value=E.ior,E.sheen>0&&(M.sheenColor.value.copy(E.sheenColor).multiplyScalar(E.sheen),M.sheenRoughness.value=E.sheenRoughness,E.sheenColorMap&&(M.sheenColorMap.value=E.sheenColorMap,t(E.sheenColorMap,M.sheenColorMapTransform)),E.sheenRoughnessMap&&(M.sheenRoughnessMap.value=E.sheenRoughnessMap,t(E.sheenRoughnessMap,M.sheenRoughnessMapTransform))),E.clearcoat>0&&(M.clearcoat.value=E.clearcoat,M.clearcoatRoughness.value=E.clearcoatRoughness,E.clearcoatMap&&(M.clearcoatMap.value=E.clearcoatMap,t(E.clearcoatMap,M.clearcoatMapTransform)),E.clearcoatRoughnessMap&&(M.clearcoatRoughnessMap.value=E.clearcoatRoughnessMap,t(E.clearcoatRoughnessMap,M.clearcoatRoughnessMapTransform)),E.clearcoatNormalMap&&(M.clearcoatNormalMap.value=E.clearcoatNormalMap,t(E.clearcoatNormalMap,M.clearcoatNormalMapTransform),M.clearcoatNormalScale.value.copy(E.clearcoatNormalScale),E.side===cn&&M.clearcoatNormalScale.value.negate())),E.dispersion>0&&(M.dispersion.value=E.dispersion),E.iridescence>0&&(M.iridescence.value=E.iridescence,M.iridescenceIOR.value=E.iridescenceIOR,M.iridescenceThicknessMinimum.value=E.iridescenceThicknessRange[0],M.iridescenceThicknessMaximum.value=E.iridescenceThicknessRange[1],E.iridescenceMap&&(M.iridescenceMap.value=E.iridescenceMap,t(E.iridescenceMap,M.iridescenceMapTransform)),E.iridescenceThicknessMap&&(M.iridescenceThicknessMap.value=E.iridescenceThicknessMap,t(E.iridescenceThicknessMap,M.iridescenceThicknessMapTransform))),E.transmission>0&&(M.transmission.value=E.transmission,M.transmissionSamplerMap.value=_.texture,M.transmissionSamplerSize.value.set(_.width,_.height),E.transmissionMap&&(M.transmissionMap.value=E.transmissionMap,t(E.transmissionMap,M.transmissionMapTransform)),M.thickness.value=E.thickness,E.thicknessMap&&(M.thicknessMap.value=E.thicknessMap,t(E.thicknessMap,M.thicknessMapTransform)),M.attenuationDistance.value=E.attenuationDistance,M.attenuationColor.value.copy(E.attenuationColor)),E.anisotropy>0&&(M.anisotropyVector.value.set(E.anisotropy*Math.cos(E.anisotropyRotation),E.anisotropy*Math.sin(E.anisotropyRotation)),E.anisotropyMap&&(M.anisotropyMap.value=E.anisotropyMap,t(E.anisotropyMap,M.anisotropyMapTransform))),M.specularIntensity.value=E.specularIntensity,M.specularColor.value.copy(E.specularColor),E.specularColorMap&&(M.specularColorMap.value=E.specularColorMap,t(E.specularColorMap,M.specularColorMapTransform)),E.specularIntensityMap&&(M.specularIntensityMap.value=E.specularIntensityMap,t(E.specularIntensityMap,M.specularIntensityMapTransform))}function u(M,E){E.matcap&&(M.matcap.value=E.matcap)}function f(M,E){let _=e.get(E).light;M.referencePosition.value.setFromMatrixPosition(_.matrixWorld),M.nearDistance.value=_.shadow.camera.near,M.farDistance.value=_.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function HE(n,e,t,i){let s={},r={},o=[],a=n.getParameter(n.MAX_UNIFORM_BUFFER_BINDINGS);function l(_,T){let x=T.program;i.uniformBlockBinding(_,x)}function c(_,T){let x=s[_.id];x===void 0&&(u(_),x=h(_),s[_.id]=x,_.addEventListener("dispose",M));let v=T.program;i.updateUBOMapping(_,v);let b=e.render.frame;r[_.id]!==b&&(m(_),r[_.id]=b)}function h(_){let T=d();_.__bindingPointIndex=T;let x=n.createBuffer(),v=_.__size,b=_.usage;return n.bindBuffer(n.UNIFORM_BUFFER,x),n.bufferData(n.UNIFORM_BUFFER,v,b),n.bindBuffer(n.UNIFORM_BUFFER,null),n.bindBufferBase(n.UNIFORM_BUFFER,T,x),x}function d(){for(let _=0;_<a;_++)if(o.indexOf(_)===-1)return o.push(_),_;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function m(_){let T=s[_.id],x=_.uniforms,v=_.__cache;n.bindBuffer(n.UNIFORM_BUFFER,T);for(let b=0,R=x.length;b<R;b++){let C=Array.isArray(x[b])?x[b]:[x[b]];for(let S=0,w=C.length;S<w;S++){let H=C[S];if(p(H,b,S,v)===!0){let B=H.__offset,U=Array.isArray(H.value)?H.value:[H.value],F=0;for(let z=0;z<U.length;z++){let V=U[z],te=f(V);typeof V=="number"||typeof V=="boolean"?(H.__data[0]=V,n.bufferSubData(n.UNIFORM_BUFFER,B+F,H.__data)):V.isMatrix3?(H.__data[0]=V.elements[0],H.__data[1]=V.elements[1],H.__data[2]=V.elements[2],H.__data[3]=0,H.__data[4]=V.elements[3],H.__data[5]=V.elements[4],H.__data[6]=V.elements[5],H.__data[7]=0,H.__data[8]=V.elements[6],H.__data[9]=V.elements[7],H.__data[10]=V.elements[8],H.__data[11]=0):(V.toArray(H.__data,F),F+=te.storage/Float32Array.BYTES_PER_ELEMENT)}n.bufferSubData(n.UNIFORM_BUFFER,B,H.__data)}}}n.bindBuffer(n.UNIFORM_BUFFER,null)}function p(_,T,x,v){let b=_.value,R=T+"_"+x;if(v[R]===void 0)return typeof b=="number"||typeof b=="boolean"?v[R]=b:v[R]=b.clone(),!0;{let C=v[R];if(typeof b=="number"||typeof b=="boolean"){if(C!==b)return v[R]=b,!0}else if(C.equals(b)===!1)return C.copy(b),!0}return!1}function u(_){let T=_.uniforms,x=0,v=16;for(let R=0,C=T.length;R<C;R++){let S=Array.isArray(T[R])?T[R]:[T[R]];for(let w=0,H=S.length;w<H;w++){let B=S[w],U=Array.isArray(B.value)?B.value:[B.value];for(let F=0,z=U.length;F<z;F++){let V=U[F],te=f(V),O=x%v,Q=O%te.boundary,le=O+Q;x+=Q,le!==0&&v-le<te.storage&&(x+=v-le),B.__data=new Float32Array(te.storage/Float32Array.BYTES_PER_ELEMENT),B.__offset=x,x+=te.storage}}}let b=x%v;return b>0&&(x+=v-b),_.__size=x,_.__cache={},this}function f(_){let T={boundary:0,storage:0};return typeof _=="number"||typeof _=="boolean"?(T.boundary=4,T.storage=4):_.isVector2?(T.boundary=8,T.storage=8):_.isVector3||_.isColor?(T.boundary=16,T.storage=12):_.isVector4?(T.boundary=16,T.storage=16):_.isMatrix3?(T.boundary=48,T.storage=48):_.isMatrix4?(T.boundary=64,T.storage=64):_.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",_),T}function M(_){let T=_.target;T.removeEventListener("dispose",M);let x=o.indexOf(T.__bindingPointIndex);o.splice(x,1),n.deleteBuffer(s[T.id]),delete s[T.id],delete r[T.id]}function E(){for(let _ in s)n.deleteBuffer(s[_]);o=[],s={},r={}}return{bind:l,update:c,dispose:E}}var La=class{constructor(e={}){let{canvas:t=Oh(),context:i=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reverseDepthBuffer:m=!1}=e;this.isWebGLRenderer=!0;let p;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=i.getContextAttributes().alpha}else p=o;let u=new Uint32Array(4),f=new Int32Array(4),M=null,E=null,_=[],T=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=di,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let x=this,v=!1;this._outputColorSpace=Gt;let b=0,R=0,C=null,S=-1,w=null,H=new Pt,B=new Pt,U=null,F=new ke(0),z=0,V=t.width,te=t.height,O=1,Q=null,le=null,Se=new Pt(0,0,V,te),he=new Pt(0,0,V,te),fe=!1,J=new Si,ue=!1,pe=!1,ve=new bt,W=new bt,Te=new D,$=new Pt,ne={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},_e=!1;function oe(){return C===null?O:1}let L=i;function ge(A,Y){return t.getContext(A,Y)}try{let A={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"175"}`),t.addEventListener("webglcontextlost",K,!1),t.addEventListener("webglcontextrestored",Ee,!1),t.addEventListener("webglcontextcreationerror",we,!1),L===null){let Y="webgl2";if(L=ge(Y,A),L===null)throw ge(Y)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(A){throw console.error("THREE.WebGLRenderer: "+A.message),A}let be,Ce,Ge,G,j,I,y,k,Z,me,ce,Xe,Be,xe,nt,Me,He,Je,st,Le,Qe,Ue,Ye,N;function Re(){be=new Z0(L),be.init(),Ue=new vE(L,be),Ce=new O0(L,be,e,Ue),Ge=new _E(L,be),Ce.reverseDepthBuffer&&m&&Ge.buffers.depth.setReversed(!0),G=new $0(L),j=new hE,I=new SE(L,be,Ge,j,Ce,Ue,G),y=new V0(x),k=new q0(x),Z=new nf(L),Ye=new N0(L,Z),me=new J0(L,Z,G,Ye),ce=new j0(L,me,Z,G),st=new Q0(L,Ce,I),Me=new z0(j),Xe=new cE(x,y,k,be,Ce,Ye,Me),Be=new AE(x,j),xe=new uE,nt=new ME(be),Je=new F0(x,y,k,Ge,ce,p,l),He=new TE(x,ce,Ce),N=new HE(L,G,Ce,Ge),Le=new k0(L,be,G),Qe=new K0(L,be,G),G.programs=Xe.programs,x.capabilities=Ce,x.extensions=be,x.properties=j,x.renderLists=xe,x.shadowMap=He,x.state=Ge,x.info=G}Re();let ae=new fc(x,L);this.xr=ae,this.getContext=function(){return L},this.getContextAttributes=function(){return L.getContextAttributes()},this.forceContextLoss=function(){let A=be.get("WEBGL_lose_context");A&&A.loseContext()},this.forceContextRestore=function(){let A=be.get("WEBGL_lose_context");A&&A.restoreContext()},this.getPixelRatio=function(){return O},this.setPixelRatio=function(A){A!==void 0&&(O=A,this.setSize(V,te,!1))},this.getSize=function(A){return A.set(V,te)},this.setSize=function(A,Y,ie=!0){if(ae.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}V=A,te=Y,t.width=Math.floor(A*O),t.height=Math.floor(Y*O),ie===!0&&(t.style.width=A+"px",t.style.height=Y+"px"),this.setViewport(0,0,A,Y)},this.getDrawingBufferSize=function(A){return A.set(V*O,te*O).floor()},this.setDrawingBufferSize=function(A,Y,ie){V=A,te=Y,O=ie,t.width=Math.floor(A*ie),t.height=Math.floor(Y*ie),this.setViewport(0,0,A,Y)},this.getCurrentViewport=function(A){return A.copy(H)},this.getViewport=function(A){return A.copy(Se)},this.setViewport=function(A,Y,ie,se){A.isVector4?Se.set(A.x,A.y,A.z,A.w):Se.set(A,Y,ie,se),Ge.viewport(H.copy(Se).multiplyScalar(O).round())},this.getScissor=function(A){return A.copy(he)},this.setScissor=function(A,Y,ie,se){A.isVector4?he.set(A.x,A.y,A.z,A.w):he.set(A,Y,ie,se),Ge.scissor(B.copy(he).multiplyScalar(O).round())},this.getScissorTest=function(){return fe},this.setScissorTest=function(A){Ge.setScissorTest(fe=A)},this.setOpaqueSort=function(A){Q=A},this.setTransparentSort=function(A){le=A},this.getClearColor=function(A){return A.copy(Je.getClearColor())},this.setClearColor=function(){Je.setClearColor(...arguments)},this.getClearAlpha=function(){return Je.getClearAlpha()},this.setClearAlpha=function(){Je.setClearAlpha(...arguments)},this.clear=function(A=!0,Y=!0,ie=!0){let se=0;if(A){let q=!1;if(C!==null){let Ae=C.texture.format;q=Ae===na||Ae===ta||Ae===ea}if(q){let Ae=C.texture.type,Ne=Ae===Kn||Ae===Hi||Ae===Is||Ae===Ds||Ae===Qo||Ae===jo,Ve=Je.getClearColor(),We=Je.getClearAlpha(),tt=Ve.r,rt=Ve.g,je=Ve.b;Ne?(u[0]=tt,u[1]=rt,u[2]=je,u[3]=We,L.clearBufferuiv(L.COLOR,0,u)):(f[0]=tt,f[1]=rt,f[2]=je,f[3]=We,L.clearBufferiv(L.COLOR,0,f))}else se|=L.COLOR_BUFFER_BIT}Y&&(se|=L.DEPTH_BUFFER_BIT),ie&&(se|=L.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),L.clear(se)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",K,!1),t.removeEventListener("webglcontextrestored",Ee,!1),t.removeEventListener("webglcontextcreationerror",we,!1),Je.dispose(),xe.dispose(),nt.dispose(),j.dispose(),y.dispose(),k.dispose(),ce.dispose(),Ye.dispose(),N.dispose(),Xe.dispose(),ae.dispose(),ae.removeEventListener("sessionstart",xt),ae.removeEventListener("sessionend",Ft),kt.stop()};function K(A){A.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),v=!0}function Ee(){console.log("THREE.WebGLRenderer: Context Restored."),v=!1;let A=G.autoReset,Y=He.enabled,ie=He.autoUpdate,se=He.needsUpdate,q=He.type;Re(),G.autoReset=A,He.enabled=Y,He.autoUpdate=ie,He.needsUpdate=se,He.type=q}function we(A){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",A.statusMessage)}function Pe(A){let Y=A.target;Y.removeEventListener("dispose",Pe),ot(Y)}function ot(A){ht(A),j.remove(A)}function ht(A){let Y=j.get(A).programs;Y!==void 0&&(Y.forEach(function(ie){Xe.releaseProgram(ie)}),A.isShaderMaterial&&Xe.releaseShaderCache(A))}this.renderBufferDirect=function(A,Y,ie,se,q,Ae){Y===null&&(Y=ne);let Ne=q.isMesh&&q.matrixWorld.determinant()<0,Ve=os(A,Y,ie,se,q);Ge.setMaterial(se,Ne);let We=ie.index,tt=1;if(se.wireframe===!0){if(We=me.getWireframeAttribute(ie),We===void 0)return;tt=2}let rt=ie.drawRange,je=ie.attributes.position,at=rt.start*tt,pt=(rt.start+rt.count)*tt;Ae!==null&&(at=Math.max(at,Ae.start*tt),pt=Math.min(pt,(Ae.start+Ae.count)*tt)),We!==null?(at=Math.max(at,0),pt=Math.min(pt,We.count)):je!=null&&(at=Math.max(at,0),pt=Math.min(pt,je.count));let Bt=pt-at;if(Bt<0||Bt===1/0)return;Ye.setup(q,se,Ve,ie,We);let Dt,Mt=Le;if(We!==null&&(Dt=Z.get(We),Mt=Qe,Mt.setIndex(Dt)),q.isMesh)se.wireframe===!0?(Ge.setLineWidth(se.wireframeLinewidth*oe()),Mt.setMode(L.LINES)):Mt.setMode(L.TRIANGLES);else if(q.isLine){let Ke=se.linewidth;Ke===void 0&&(Ke=1),Ge.setLineWidth(Ke*oe()),q.isLineSegments?Mt.setMode(L.LINES):q.isLineLoop?Mt.setMode(L.LINE_LOOP):Mt.setMode(L.LINE_STRIP)}else q.isPoints?Mt.setMode(L.POINTS):q.isSprite&&Mt.setMode(L.TRIANGLES);if(q.isBatchedMesh)if(q._multiDrawInstances!==null)Cr("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),Mt.renderMultiDrawInstances(q._multiDrawStarts,q._multiDrawCounts,q._multiDrawCount,q._multiDrawInstances);else if(be.get("WEBGL_multi_draw"))Mt.renderMultiDraw(q._multiDrawStarts,q._multiDrawCounts,q._multiDrawCount);else{let Ke=q._multiDrawStarts,zt=q._multiDrawCounts,Tt=q._multiDrawCount,rn=We?Z.get(We).bytesPerElement:1,At=j.get(se).currentProgram.getUniforms();for(let ut=0;ut<Tt;ut++)At.setValue(L,"_gl_DrawID",ut),Mt.render(Ke[ut]/rn,zt[ut])}else if(q.isInstancedMesh)Mt.renderInstances(at,Bt,q.count);else if(ie.isInstancedBufferGeometry){let Ke=ie._maxInstanceCount!==void 0?ie._maxInstanceCount:1/0,zt=Math.min(ie.instanceCount,Ke);Mt.renderInstances(at,Bt,zt)}else Mt.render(at,Bt)};function Ie(A,Y,ie){A.transparent===!0&&A.side===vt&&A.forceSinglePass===!1?(A.side=cn,A.needsUpdate=!0,zn(A,Y,ie),A.side=ai,A.needsUpdate=!0,zn(A,Y,ie),A.side=vt):zn(A,Y,ie)}this.compile=function(A,Y,ie=null){ie===null&&(ie=A),E=nt.get(ie),E.init(Y),T.push(E),ie.traverseVisible(function(q){q.isLight&&q.layers.test(Y.layers)&&(E.pushLight(q),q.castShadow&&E.pushShadow(q))}),A!==ie&&A.traverseVisible(function(q){q.isLight&&q.layers.test(Y.layers)&&(E.pushLight(q),q.castShadow&&E.pushShadow(q))}),E.setupLights();let se=new Set;return A.traverse(function(q){if(!(q.isMesh||q.isPoints||q.isLine||q.isSprite))return;let Ae=q.material;if(Ae)if(Array.isArray(Ae))for(let Ne=0;Ne<Ae.length;Ne++){let Ve=Ae[Ne];Ie(Ve,ie,q),se.add(Ve)}else Ie(Ae,ie,q),se.add(Ae)}),E=T.pop(),se},this.compileAsync=function(A,Y,ie=null){let se=this.compile(A,Y,ie);return new Promise(q=>{function Ae(){if(se.forEach(function(Ne){j.get(Ne).currentProgram.isReady()&&se.delete(Ne)}),se.size===0){q(A);return}setTimeout(Ae,10)}be.get("KHR_parallel_shader_compile")!==null?Ae():setTimeout(Ae,10)})};let et=null;function it(A){et&&et(A)}function xt(){kt.stop()}function Ft(){kt.start()}let kt=new Ed;kt.setAnimationLoop(it),typeof self<"u"&&kt.setContext(self),this.setAnimationLoop=function(A){et=A,ae.setAnimationLoop(A),A===null?kt.stop():kt.start()},ae.addEventListener("sessionstart",xt),ae.addEventListener("sessionend",Ft),this.render=function(A,Y){if(Y!==void 0&&Y.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(v===!0)return;if(A.matrixWorldAutoUpdate===!0&&A.updateMatrixWorld(),Y.parent===null&&Y.matrixWorldAutoUpdate===!0&&Y.updateMatrixWorld(),ae.enabled===!0&&ae.isPresenting===!0&&(ae.cameraAutoUpdate===!0&&ae.updateCamera(Y),Y=ae.getCamera()),A.isScene===!0&&A.onBeforeRender(x,A,Y,C),E=nt.get(A,T.length),E.init(Y),T.push(E),W.multiplyMatrices(Y.projectionMatrix,Y.matrixWorldInverse),J.setFromProjectionMatrix(W),pe=this.localClippingEnabled,ue=Me.init(this.clippingPlanes,pe),M=xe.get(A,_.length),M.init(),_.push(M),ae.enabled===!0&&ae.isPresenting===!0){let Ae=x.xr.getDepthSensingMesh();Ae!==null&&Lt(Ae,Y,-1/0,x.sortObjects)}Lt(A,Y,0,x.sortObjects),M.finish(),x.sortObjects===!0&&M.sort(Q,le),_e=ae.enabled===!1||ae.isPresenting===!1||ae.hasDepthSensing()===!1,_e&&Je.addToRenderList(M,A),this.info.render.frame++,ue===!0&&Me.beginShadows();let ie=E.state.shadowsArray;He.render(ie,A,Y),ue===!0&&Me.endShadows(),this.info.autoReset===!0&&this.info.reset();let se=M.opaque,q=M.transmissive;if(E.setupLights(),Y.isArrayCamera){let Ae=Y.cameras;if(q.length>0)for(let Ne=0,Ve=Ae.length;Ne<Ve;Ne++){let We=Ae[Ne];tn(se,q,A,We)}_e&&Je.render(A);for(let Ne=0,Ve=Ae.length;Ne<Ve;Ne++){let We=Ae[Ne];dn(M,A,We,We.viewport)}}else q.length>0&&tn(se,q,A,Y),_e&&Je.render(A),dn(M,A,Y);C!==null&&R===0&&(I.updateMultisampleRenderTarget(C),I.updateRenderTargetMipmap(C)),A.isScene===!0&&A.onAfterRender(x,A,Y),Ye.resetDefaultState(),S=-1,w=null,T.pop(),T.length>0?(E=T[T.length-1],ue===!0&&Me.setGlobalState(x.clippingPlanes,E.state.camera)):E=null,_.pop(),_.length>0?M=_[_.length-1]:M=null};function Lt(A,Y,ie,se){if(A.visible===!1)return;if(A.layers.test(Y.layers)){if(A.isGroup)ie=A.renderOrder;else if(A.isLOD)A.autoUpdate===!0&&A.update(Y);else if(A.isLight)E.pushLight(A),A.castShadow&&E.pushShadow(A);else if(A.isSprite){if(!A.frustumCulled||J.intersectsSprite(A)){se&&$.setFromMatrixPosition(A.matrixWorld).applyMatrix4(W);let Ne=ce.update(A),Ve=A.material;Ve.visible&&M.push(A,Ne,Ve,ie,$.z,null)}}else if((A.isMesh||A.isLine||A.isPoints)&&(!A.frustumCulled||J.intersectsObject(A))){let Ne=ce.update(A),Ve=A.material;if(se&&(A.boundingSphere!==void 0?(A.boundingSphere===null&&A.computeBoundingSphere(),$.copy(A.boundingSphere.center)):(Ne.boundingSphere===null&&Ne.computeBoundingSphere(),$.copy(Ne.boundingSphere.center)),$.applyMatrix4(A.matrixWorld).applyMatrix4(W)),Array.isArray(Ve)){let We=Ne.groups;for(let tt=0,rt=We.length;tt<rt;tt++){let je=We[tt],at=Ve[je.materialIndex];at&&at.visible&&M.push(A,Ne,at,ie,$.z,je)}}else Ve.visible&&M.push(A,Ne,Ve,ie,$.z,null)}}let Ae=A.children;for(let Ne=0,Ve=Ae.length;Ne<Ve;Ne++)Lt(Ae[Ne],Y,ie,se)}function dn(A,Y,ie,se){let q=A.opaque,Ae=A.transmissive,Ne=A.transparent;E.setupLightsView(ie),ue===!0&&Me.setGlobalState(x.clippingPlanes,ie),se&&Ge.viewport(H.copy(se)),q.length>0&&On(q,Y,ie),Ae.length>0&&On(Ae,Y,ie),Ne.length>0&&On(Ne,Y,ie),Ge.buffers.depth.setTest(!0),Ge.buffers.depth.setMask(!0),Ge.buffers.color.setMask(!0),Ge.setPolygonOffset(!1)}function tn(A,Y,ie,se){if((ie.isScene===!0?ie.overrideMaterial:null)!==null)return;E.state.transmissionRenderTarget[se.id]===void 0&&(E.state.transmissionRenderTarget[se.id]=new Pn(1,1,{generateMipmaps:!0,type:be.has("EXT_color_buffer_half_float")||be.has("EXT_color_buffer_float")?Pi:Kn,minFilter:Ai,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Ct.workingColorSpace}));let Ae=E.state.transmissionRenderTarget[se.id],Ne=se.viewport||H;Ae.setSize(Ne.z*x.transmissionResolutionScale,Ne.w*x.transmissionResolutionScale);let Ve=x.getRenderTarget();x.setRenderTarget(Ae),x.getClearColor(F),z=x.getClearAlpha(),z<1&&x.setClearColor(16777215,.5),x.clear(),_e&&Je.render(ie);let We=x.toneMapping;x.toneMapping=di;let tt=se.viewport;if(se.viewport!==void 0&&(se.viewport=void 0),E.setupLightsView(se),ue===!0&&Me.setGlobalState(x.clippingPlanes,se),On(A,ie,se),I.updateMultisampleRenderTarget(Ae),I.updateRenderTargetMipmap(Ae),be.has("WEBGL_multisampled_render_to_texture")===!1){let rt=!1;for(let je=0,at=Y.length;je<at;je++){let pt=Y[je],Bt=pt.object,Dt=pt.geometry,Mt=pt.material,Ke=pt.group;if(Mt.side===vt&&Bt.layers.test(se.layers)){let zt=Mt.side;Mt.side=cn,Mt.needsUpdate=!0,Dn(Bt,ie,se,Dt,Mt,Ke),Mt.side=zt,Mt.needsUpdate=!0,rt=!0}}rt===!0&&(I.updateMultisampleRenderTarget(Ae),I.updateRenderTargetMipmap(Ae))}x.setRenderTarget(Ve),x.setClearColor(F,z),tt!==void 0&&(se.viewport=tt),x.toneMapping=We}function On(A,Y,ie){let se=Y.isScene===!0?Y.overrideMaterial:null;for(let q=0,Ae=A.length;q<Ae;q++){let Ne=A[q],Ve=Ne.object,We=Ne.geometry,tt=Ne.group,rt=Ne.material;rt.allowOverride===!0&&se!==null&&(rt=se),Ve.layers.test(ie.layers)&&Dn(Ve,Y,ie,We,rt,tt)}}function Dn(A,Y,ie,se,q,Ae){A.onBeforeRender(x,Y,ie,se,q,Ae),A.modelViewMatrix.multiplyMatrices(ie.matrixWorldInverse,A.matrixWorld),A.normalMatrix.getNormalMatrix(A.modelViewMatrix),q.onBeforeRender(x,Y,ie,se,A,Ae),q.transparent===!0&&q.side===vt&&q.forceSinglePass===!1?(q.side=cn,q.needsUpdate=!0,x.renderBufferDirect(ie,Y,se,q,A,Ae),q.side=ai,q.needsUpdate=!0,x.renderBufferDirect(ie,Y,se,q,A,Ae),q.side=vt):x.renderBufferDirect(ie,Y,se,q,A,Ae),A.onAfterRender(x,Y,ie,se,q,Ae)}function zn(A,Y,ie){Y.isScene!==!0&&(Y=ne);let se=j.get(A),q=E.state.lights,Ae=E.state.shadowsArray,Ne=q.state.version,Ve=Xe.getParameters(A,q.state,Ae,Y,ie),We=Xe.getProgramCacheKey(Ve),tt=se.programs;se.environment=A.isMeshStandardMaterial?Y.environment:null,se.fog=Y.fog,se.envMap=(A.isMeshStandardMaterial?k:y).get(A.envMap||se.environment),se.envMapRotation=se.environment!==null&&A.envMap===null?Y.environmentRotation:A.envMapRotation,tt===void 0&&(A.addEventListener("dispose",Pe),tt=new Map,se.programs=tt);let rt=tt.get(We);if(rt!==void 0){if(se.currentProgram===rt&&se.lightsStateVersion===Ne)return Ln(A,Ve),rt}else Ve.uniforms=Xe.getUniforms(A),A.onBeforeCompile(Ve,x),rt=Xe.acquireProgram(Ve,We),tt.set(We,rt),se.uniforms=Ve.uniforms;let je=se.uniforms;return(!A.isShaderMaterial&&!A.isRawShaderMaterial||A.clipping===!0)&&(je.clippingPlanes=Me.uniform),Ln(A,Ve),se.needsLights=jn(A),se.lightsStateVersion=Ne,se.needsLights&&(je.ambientLightColor.value=q.state.ambient,je.lightProbe.value=q.state.probe,je.directionalLights.value=q.state.directional,je.directionalLightShadows.value=q.state.directionalShadow,je.spotLights.value=q.state.spot,je.spotLightShadows.value=q.state.spotShadow,je.rectAreaLights.value=q.state.rectArea,je.ltc_1.value=q.state.rectAreaLTC1,je.ltc_2.value=q.state.rectAreaLTC2,je.pointLights.value=q.state.point,je.pointLightShadows.value=q.state.pointShadow,je.hemisphereLights.value=q.state.hemi,je.directionalShadowMap.value=q.state.directionalShadowMap,je.directionalShadowMatrix.value=q.state.directionalShadowMatrix,je.spotShadowMap.value=q.state.spotShadowMap,je.spotLightMatrix.value=q.state.spotLightMatrix,je.spotLightMap.value=q.state.spotLightMap,je.pointShadowMap.value=q.state.pointShadowMap,je.pointShadowMatrix.value=q.state.pointShadowMatrix),se.currentProgram=rt,se.uniformsList=null,rt}function pi(A){if(A.uniformsList===null){let Y=A.currentProgram.getUniforms();A.uniformsList=Ns.seqWithValue(Y.seq,A.uniforms)}return A.uniformsList}function Ln(A,Y){let ie=j.get(A);ie.outputColorSpace=Y.outputColorSpace,ie.batching=Y.batching,ie.batchingColor=Y.batchingColor,ie.instancing=Y.instancing,ie.instancingColor=Y.instancingColor,ie.instancingMorph=Y.instancingMorph,ie.skinning=Y.skinning,ie.morphTargets=Y.morphTargets,ie.morphNormals=Y.morphNormals,ie.morphColors=Y.morphColors,ie.morphTargetsCount=Y.morphTargetsCount,ie.numClippingPlanes=Y.numClippingPlanes,ie.numIntersection=Y.numClipIntersection,ie.vertexAlphas=Y.vertexAlphas,ie.vertexTangents=Y.vertexTangents,ie.toneMapping=Y.toneMapping}function os(A,Y,ie,se,q){Y.isScene!==!0&&(Y=ne),I.resetTextureUnits();let Ae=Y.fog,Ne=se.isMeshStandardMaterial?Y.environment:null,Ve=C===null?x.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:zi,We=(se.isMeshStandardMaterial?k:y).get(se.envMap||Ne),tt=se.vertexColors===!0&&!!ie.attributes.color&&ie.attributes.color.itemSize===4,rt=!!ie.attributes.tangent&&(!!se.normalMap||se.anisotropy>0),je=!!ie.morphAttributes.position,at=!!ie.morphAttributes.normal,pt=!!ie.morphAttributes.color,Bt=di;se.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(Bt=x.toneMapping);let Dt=ie.morphAttributes.position||ie.morphAttributes.normal||ie.morphAttributes.color,Mt=Dt!==void 0?Dt.length:0,Ke=j.get(se),zt=E.state.lights;if(ue===!0&&(pe===!0||A!==w)){let wt=A===w&&se.id===S;Me.setState(se,A,wt)}let Tt=!1;se.version===Ke.__version?(Ke.needsLights&&Ke.lightsStateVersion!==zt.state.version||Ke.outputColorSpace!==Ve||q.isBatchedMesh&&Ke.batching===!1||!q.isBatchedMesh&&Ke.batching===!0||q.isBatchedMesh&&Ke.batchingColor===!0&&q.colorTexture===null||q.isBatchedMesh&&Ke.batchingColor===!1&&q.colorTexture!==null||q.isInstancedMesh&&Ke.instancing===!1||!q.isInstancedMesh&&Ke.instancing===!0||q.isSkinnedMesh&&Ke.skinning===!1||!q.isSkinnedMesh&&Ke.skinning===!0||q.isInstancedMesh&&Ke.instancingColor===!0&&q.instanceColor===null||q.isInstancedMesh&&Ke.instancingColor===!1&&q.instanceColor!==null||q.isInstancedMesh&&Ke.instancingMorph===!0&&q.morphTexture===null||q.isInstancedMesh&&Ke.instancingMorph===!1&&q.morphTexture!==null||Ke.envMap!==We||se.fog===!0&&Ke.fog!==Ae||Ke.numClippingPlanes!==void 0&&(Ke.numClippingPlanes!==Me.numPlanes||Ke.numIntersection!==Me.numIntersection)||Ke.vertexAlphas!==tt||Ke.vertexTangents!==rt||Ke.morphTargets!==je||Ke.morphNormals!==at||Ke.morphColors!==pt||Ke.toneMapping!==Bt||Ke.morphTargetsCount!==Mt)&&(Tt=!0):(Tt=!0,Ke.__version=se.version);let rn=Ke.currentProgram;Tt===!0&&(rn=zn(se,Y,q));let At=!1,ut=!1,Nt=!1,ee=rn.getUniforms(),qe=Ke.uniforms;if(Ge.useProgram(rn.program)&&(At=!0,ut=!0,Nt=!0),se.id!==S&&(S=se.id,ut=!0),At||w!==A){Ge.buffers.depth.getReversed()?(ve.copy(A.projectionMatrix),Vh(ve),Wh(ve),ee.setValue(L,"projectionMatrix",ve)):ee.setValue(L,"projectionMatrix",A.projectionMatrix),ee.setValue(L,"viewMatrix",A.matrixWorldInverse);let _t=ee.map.cameraPosition;_t!==void 0&&_t.setValue(L,Te.setFromMatrixPosition(A.matrixWorld)),Ce.logarithmicDepthBuffer&&ee.setValue(L,"logDepthBufFC",2/(Math.log(A.far+1)/Math.LN2)),(se.isMeshPhongMaterial||se.isMeshToonMaterial||se.isMeshLambertMaterial||se.isMeshBasicMaterial||se.isMeshStandardMaterial||se.isShaderMaterial)&&ee.setValue(L,"isOrthographic",A.isOrthographicCamera===!0),w!==A&&(w=A,ut=!0,Nt=!0)}if(q.isSkinnedMesh){ee.setOptional(L,q,"bindMatrix"),ee.setOptional(L,q,"bindMatrixInverse");let wt=q.skeleton;wt&&(wt.boneTexture===null&&wt.computeBoneTexture(),ee.setValue(L,"boneTexture",wt.boneTexture,I))}q.isBatchedMesh&&(ee.setOptional(L,q,"batchingTexture"),ee.setValue(L,"batchingTexture",q._matricesTexture,I),ee.setOptional(L,q,"batchingIdTexture"),ee.setValue(L,"batchingIdTexture",q._indirectTexture,I),ee.setOptional(L,q,"batchingColorTexture"),q._colorsTexture!==null&&ee.setValue(L,"batchingColorTexture",q._colorsTexture,I));let Et=ie.morphAttributes;if((Et.position!==void 0||Et.normal!==void 0||Et.color!==void 0)&&st.update(q,ie,rn),(ut||Ke.receiveShadow!==q.receiveShadow)&&(Ke.receiveShadow=q.receiveShadow,ee.setValue(L,"receiveShadow",q.receiveShadow)),se.isMeshGouraudMaterial&&se.envMap!==null&&(qe.envMap.value=We,qe.flipEnvMap.value=We.isCubeTexture&&We.isRenderTargetTexture===!1?-1:1),se.isMeshStandardMaterial&&se.envMap===null&&Y.environment!==null&&(qe.envMapIntensity.value=Y.environmentIntensity),ut&&(ee.setValue(L,"toneMappingExposure",x.toneMappingExposure),Ke.needsLights&&Ii(qe,Nt),Ae&&se.fog===!0&&Be.refreshFogUniforms(qe,Ae),Be.refreshMaterialUniforms(qe,se,O,te,E.state.transmissionRenderTarget[A.id]),Ns.upload(L,pi(Ke),qe,I)),se.isShaderMaterial&&se.uniformsNeedUpdate===!0&&(Ns.upload(L,pi(Ke),qe,I),se.uniformsNeedUpdate=!1),se.isSpriteMaterial&&ee.setValue(L,"center",q.center),ee.setValue(L,"modelViewMatrix",q.modelViewMatrix),ee.setValue(L,"normalMatrix",q.normalMatrix),ee.setValue(L,"modelMatrix",q.matrixWorld),se.isShaderMaterial||se.isRawShaderMaterial){let wt=se.uniformsGroups;for(let _t=0,Kt=wt.length;_t<Kt;_t++){let nn=wt[_t];N.update(nn,rn),N.bind(nn,rn)}}return rn}function Ii(A,Y){A.ambientLightColor.needsUpdate=Y,A.lightProbe.needsUpdate=Y,A.directionalLights.needsUpdate=Y,A.directionalLightShadows.needsUpdate=Y,A.pointLights.needsUpdate=Y,A.pointLightShadows.needsUpdate=Y,A.spotLights.needsUpdate=Y,A.spotLightShadows.needsUpdate=Y,A.rectAreaLights.needsUpdate=Y,A.hemisphereLights.needsUpdate=Y}function jn(A){return A.isMeshLambertMaterial||A.isMeshToonMaterial||A.isMeshPhongMaterial||A.isMeshStandardMaterial||A.isShadowMaterial||A.isShaderMaterial&&A.lights===!0}this.getActiveCubeFace=function(){return b},this.getActiveMipmapLevel=function(){return R},this.getRenderTarget=function(){return C},this.setRenderTargetTextures=function(A,Y,ie){let se=j.get(A);se.__autoAllocateDepthBuffer=A.resolveDepthBuffer===!1,se.__autoAllocateDepthBuffer===!1&&(se.__useRenderToTexture=!1),j.get(A.texture).__webglTexture=Y,j.get(A.depthTexture).__webglTexture=se.__autoAllocateDepthBuffer?void 0:ie,se.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(A,Y){let ie=j.get(A);ie.__webglFramebuffer=Y,ie.__useDefaultFramebuffer=Y===void 0};let Di=L.createFramebuffer();this.setRenderTarget=function(A,Y=0,ie=0){C=A,b=Y,R=ie;let se=!0,q=null,Ae=!1,Ne=!1;if(A){let We=j.get(A);if(We.__useDefaultFramebuffer!==void 0)Ge.bindFramebuffer(L.FRAMEBUFFER,null),se=!1;else if(We.__webglFramebuffer===void 0)I.setupRenderTarget(A);else if(We.__hasExternalTextures)I.rebindTextures(A,j.get(A.texture).__webglTexture,j.get(A.depthTexture).__webglTexture);else if(A.depthBuffer){let je=A.depthTexture;if(We.__boundDepthTexture!==je){if(je!==null&&j.has(je)&&(A.width!==je.image.width||A.height!==je.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");I.setupDepthRenderbuffer(A)}}let tt=A.texture;(tt.isData3DTexture||tt.isDataArrayTexture||tt.isCompressedArrayTexture)&&(Ne=!0);let rt=j.get(A).__webglFramebuffer;A.isWebGLCubeRenderTarget?(Array.isArray(rt[Y])?q=rt[Y][ie]:q=rt[Y],Ae=!0):A.samples>0&&I.useMultisampledRTT(A)===!1?q=j.get(A).__webglMultisampledFramebuffer:Array.isArray(rt)?q=rt[ie]:q=rt,H.copy(A.viewport),B.copy(A.scissor),U=A.scissorTest}else H.copy(Se).multiplyScalar(O).floor(),B.copy(he).multiplyScalar(O).floor(),U=fe;if(ie!==0&&(q=Di),Ge.bindFramebuffer(L.FRAMEBUFFER,q)&&se&&Ge.drawBuffers(A,q),Ge.viewport(H),Ge.scissor(B),Ge.setScissorTest(U),Ae){let We=j.get(A.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_CUBE_MAP_POSITIVE_X+Y,We.__webglTexture,ie)}else if(Ne){let We=j.get(A.texture),tt=Y;L.framebufferTextureLayer(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,We.__webglTexture,ie,tt)}else if(A!==null&&ie!==0){let We=j.get(A.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,We.__webglTexture,ie)}S=-1},this.readRenderTargetPixels=function(A,Y,ie,se,q,Ae,Ne){if(!(A&&A.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ve=j.get(A).__webglFramebuffer;if(A.isWebGLCubeRenderTarget&&Ne!==void 0&&(Ve=Ve[Ne]),Ve){Ge.bindFramebuffer(L.FRAMEBUFFER,Ve);try{let We=A.texture,tt=We.format,rt=We.type;if(!Ce.textureFormatReadable(tt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!Ce.textureTypeReadable(rt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}Y>=0&&Y<=A.width-se&&ie>=0&&ie<=A.height-q&&L.readPixels(Y,ie,se,q,Ue.convert(tt),Ue.convert(rt),Ae)}finally{let We=C!==null?j.get(C).__webglFramebuffer:null;Ge.bindFramebuffer(L.FRAMEBUFFER,We)}}},this.readRenderTargetPixelsAsync=async function(A,Y,ie,se,q,Ae,Ne){if(!(A&&A.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ve=j.get(A).__webglFramebuffer;if(A.isWebGLCubeRenderTarget&&Ne!==void 0&&(Ve=Ve[Ne]),Ve)if(Y>=0&&Y<=A.width-se&&ie>=0&&ie<=A.height-q){Ge.bindFramebuffer(L.FRAMEBUFFER,Ve);let We=A.texture,tt=We.format,rt=We.type;if(!Ce.textureFormatReadable(tt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!Ce.textureTypeReadable(rt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let je=L.createBuffer();L.bindBuffer(L.PIXEL_PACK_BUFFER,je),L.bufferData(L.PIXEL_PACK_BUFFER,Ae.byteLength,L.STREAM_READ),L.readPixels(Y,ie,se,q,Ue.convert(tt),Ue.convert(rt),0);let at=C!==null?j.get(C).__webglFramebuffer:null;Ge.bindFramebuffer(L.FRAMEBUFFER,at);let pt=L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE,0);return L.flush(),await zh(L,pt,4),L.bindBuffer(L.PIXEL_PACK_BUFFER,je),L.getBufferSubData(L.PIXEL_PACK_BUFFER,0,Ae),L.deleteBuffer(je),L.deleteSync(pt),Ae}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(A,Y=null,ie=0){let se=Math.pow(2,-ie),q=Math.floor(A.image.width*se),Ae=Math.floor(A.image.height*se),Ne=Y!==null?Y.x:0,Ve=Y!==null?Y.y:0;I.setTexture2D(A,0),L.copyTexSubImage2D(L.TEXTURE_2D,ie,0,0,Ne,Ve,q,Ae),Ge.unbindTexture()};let Vn=L.createFramebuffer(),Li=L.createFramebuffer();this.copyTextureToTexture=function(A,Y,ie=null,se=null,q=0,Ae=null){Ae===null&&(q!==0?(Cr("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),Ae=q,q=0):Ae=0);let Ne,Ve,We,tt,rt,je,at,pt,Bt,Dt=A.isCompressedTexture?A.mipmaps[Ae]:A.image;if(ie!==null)Ne=ie.max.x-ie.min.x,Ve=ie.max.y-ie.min.y,We=ie.isBox3?ie.max.z-ie.min.z:1,tt=ie.min.x,rt=ie.min.y,je=ie.isBox3?ie.min.z:0;else{let Et=Math.pow(2,-q);Ne=Math.floor(Dt.width*Et),Ve=Math.floor(Dt.height*Et),A.isDataArrayTexture?We=Dt.depth:A.isData3DTexture?We=Math.floor(Dt.depth*Et):We=1,tt=0,rt=0,je=0}se!==null?(at=se.x,pt=se.y,Bt=se.z):(at=0,pt=0,Bt=0);let Mt=Ue.convert(Y.format),Ke=Ue.convert(Y.type),zt;Y.isData3DTexture?(I.setTexture3D(Y,0),zt=L.TEXTURE_3D):Y.isDataArrayTexture||Y.isCompressedArrayTexture?(I.setTexture2DArray(Y,0),zt=L.TEXTURE_2D_ARRAY):(I.setTexture2D(Y,0),zt=L.TEXTURE_2D),L.pixelStorei(L.UNPACK_FLIP_Y_WEBGL,Y.flipY),L.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL,Y.premultiplyAlpha),L.pixelStorei(L.UNPACK_ALIGNMENT,Y.unpackAlignment);let Tt=L.getParameter(L.UNPACK_ROW_LENGTH),rn=L.getParameter(L.UNPACK_IMAGE_HEIGHT),At=L.getParameter(L.UNPACK_SKIP_PIXELS),ut=L.getParameter(L.UNPACK_SKIP_ROWS),Nt=L.getParameter(L.UNPACK_SKIP_IMAGES);L.pixelStorei(L.UNPACK_ROW_LENGTH,Dt.width),L.pixelStorei(L.UNPACK_IMAGE_HEIGHT,Dt.height),L.pixelStorei(L.UNPACK_SKIP_PIXELS,tt),L.pixelStorei(L.UNPACK_SKIP_ROWS,rt),L.pixelStorei(L.UNPACK_SKIP_IMAGES,je);let ee=A.isDataArrayTexture||A.isData3DTexture,qe=Y.isDataArrayTexture||Y.isData3DTexture;if(A.isDepthTexture){let Et=j.get(A),wt=j.get(Y),_t=j.get(Et.__renderTarget),Kt=j.get(wt.__renderTarget);Ge.bindFramebuffer(L.READ_FRAMEBUFFER,_t.__webglFramebuffer),Ge.bindFramebuffer(L.DRAW_FRAMEBUFFER,Kt.__webglFramebuffer);for(let nn=0;nn<We;nn++)ee&&(L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,j.get(A).__webglTexture,q,je+nn),L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,j.get(Y).__webglTexture,Ae,Bt+nn)),L.blitFramebuffer(tt,rt,Ne,Ve,at,pt,Ne,Ve,L.DEPTH_BUFFER_BIT,L.NEAREST);Ge.bindFramebuffer(L.READ_FRAMEBUFFER,null),Ge.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else if(q!==0||A.isRenderTargetTexture||j.has(A)){let Et=j.get(A),wt=j.get(Y);Ge.bindFramebuffer(L.READ_FRAMEBUFFER,Vn),Ge.bindFramebuffer(L.DRAW_FRAMEBUFFER,Li);for(let _t=0;_t<We;_t++)ee?L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,Et.__webglTexture,q,je+_t):L.framebufferTexture2D(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,Et.__webglTexture,q),qe?L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,wt.__webglTexture,Ae,Bt+_t):L.framebufferTexture2D(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,wt.__webglTexture,Ae),q!==0?L.blitFramebuffer(tt,rt,Ne,Ve,at,pt,Ne,Ve,L.COLOR_BUFFER_BIT,L.NEAREST):qe?L.copyTexSubImage3D(zt,Ae,at,pt,Bt+_t,tt,rt,Ne,Ve):L.copyTexSubImage2D(zt,Ae,at,pt,tt,rt,Ne,Ve);Ge.bindFramebuffer(L.READ_FRAMEBUFFER,null),Ge.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else qe?A.isDataTexture||A.isData3DTexture?L.texSubImage3D(zt,Ae,at,pt,Bt,Ne,Ve,We,Mt,Ke,Dt.data):Y.isCompressedArrayTexture?L.compressedTexSubImage3D(zt,Ae,at,pt,Bt,Ne,Ve,We,Mt,Dt.data):L.texSubImage3D(zt,Ae,at,pt,Bt,Ne,Ve,We,Mt,Ke,Dt):A.isDataTexture?L.texSubImage2D(L.TEXTURE_2D,Ae,at,pt,Ne,Ve,Mt,Ke,Dt.data):A.isCompressedTexture?L.compressedTexSubImage2D(L.TEXTURE_2D,Ae,at,pt,Dt.width,Dt.height,Mt,Dt.data):L.texSubImage2D(L.TEXTURE_2D,Ae,at,pt,Ne,Ve,Mt,Ke,Dt);L.pixelStorei(L.UNPACK_ROW_LENGTH,Tt),L.pixelStorei(L.UNPACK_IMAGE_HEIGHT,rn),L.pixelStorei(L.UNPACK_SKIP_PIXELS,At),L.pixelStorei(L.UNPACK_SKIP_ROWS,ut),L.pixelStorei(L.UNPACK_SKIP_IMAGES,Nt),Ae===0&&Y.generateMipmaps&&L.generateMipmap(zt),Ge.unbindTexture()},this.copyTextureToTexture3D=function(A,Y,ie=null,se=null,q=0){return Cr('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(A,Y,ie,se,q)},this.initRenderTarget=function(A){j.get(A).__webglFramebuffer===void 0&&I.setupRenderTarget(A)},this.initTexture=function(A){A.isCubeTexture?I.setTextureCube(A,0):A.isData3DTexture?I.setTexture3D(A,0):A.isDataArrayTexture||A.isCompressedArrayTexture?I.setTexture2DArray(A,0):I.setTexture2D(A,0),Ge.unbindTexture()},this.resetState=function(){b=0,R=0,C=null,Ge.reset(),Ye.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Wn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Ct._getDrawingBufferColorSpace(e),t.unpackColorSpace=Ct._getUnpackColorSpace()}};function mc(n){switch(n){case"hazardWire":return"wireSpark";case"hazardTruck":return"truckRickshaw";case"hazardTank":return"waterTank";case"hazardPit":return"roadPit";case"hazardSnake":return"giantSnake";case"hazardFood":return"chokeFood";case"hazardPhone":return"nightPhone";default:return"none"}}var Ec={punching:{rate:2.2,impact:.35},kicking:{rate:1.6,impact:.4}};function fi(n,e){let{rate:t,impact:i}=Ec[e],s=(n*t%1+1)%1,r=s<i?1-Math.pow(1-s/i,3):Math.max(0,1-(s-i)/(1-i))**2,o=s>=i?Math.exp(-(s-i)*9):0;return{extend:r,recoil:o}}function gc(n,e,t){let i=new re;i.position.set(0,-.24,.05),n.add(i);let s=new re;s.position.set(0,-.24,.05),e.add(s);let r=new re;r.visible=!1;let o=new P({color:16317180,roughness:.65,side:vt}),a=new P({color:14427686,roughness:.55}),l=new g(new ye(.18,.34,.44,18,1,!1,-Math.PI*.65,Math.PI*1.3),o);l.position.set(0,.36,.03),l.castShadow=!0,r.add(l);let c=new g(new ze(.165,.025,8,20),a);c.rotation.x=Math.PI/2+.14,c.position.set(0,.57,.02),r.add(c),t.add(r);let h=new re;h.visible=!1;let d=new P({color:16708551,roughness:.88}),m=new P({color:165063,roughness:.72}),p=new g(new ze(.142,.022,8,20),d);p.rotation.x=Math.PI/2+.22,p.position.set(0,.505,-.01),h.add(p);let u=new g(new ye(.165,.255,.34,14,1,!1,-Math.PI*.45,Math.PI*.9),d);u.position.set(0,.35,.03),u.rotation.y=Math.PI*.02,h.add(u);for(let At of[-.095,.095]){let ut=new g(new X(.072,.19,.014),d);ut.position.set(At,.34,.145),ut.rotation.x=-.16,ut.rotation.z=At<0?.18:-.18,h.add(ut);let Nt=new g(new X(.074,.024,.016),m);Nt.position.set(At*1.06,.245,.16),Nt.rotation.x=-.16,Nt.rotation.z=At<0?.18:-.18,h.add(Nt)}t.add(h);let f=new P({color:14870768,metalness:.9,roughness:.14}),M=new P({color:7877903,roughness:.52}),E=new P({color:16096779,metalness:.85,roughness:.22}),_=new P({color:14427686,roughness:.38}),T=new P({color:959977,roughness:.35}),x=new P({color:1976635,roughness:.45}),v={},b=new P({color:16317180,metalness:.72,roughness:.16,emissive:3359061,emissiveIntensity:.35}),R=new re,C=new re,S=new g(new X(.042,.32,.016),b);S.position.set(0,.16,0),C.add(S);let w=new g(new ze(.048,.014,8,16),_);w.position.set(-.028,-.06,0),C.add(w),R.add(C);let H=new re,B=new g(new X(.042,.32,.016),b);B.position.set(0,.16,.008),H.add(B);let U=new g(new ze(.048,.014,8,16),_);U.position.set(.028,-.06,.008),H.add(U),R.add(H);let F=new g(new ye(.018,.018,.032,10),E);F.rotation.x=Math.PI/2,F.position.set(0,.02,.004),R.add(F),R.rotation.x=Math.PI*1.16,R.visible=!1,i.add(R),v.scissors=R;let z=()=>{let At=new re,ut=new g(new X(.028,.22,.016),T);ut.position.set(0,.1,0),At.add(ut);for(let Nt=-3;Nt<=3;Nt++){let ee=new g(new X(.042,.012,.012),T);ee.position.set(.024,.1+Nt*.026,0),At.add(ee)}return At},V=z();V.rotation.x=Math.PI*1.12,V.visible=!1,i.add(V),v.comb=V;let te=z();te.rotation.x=Math.PI*1.12,te.visible=!1,s.add(te);let O=new re,Q=new g(new ze(.055,.014,8,16),E);Q.position.y=.03,O.add(Q);let le=new g(new ye(.014,.014,.22,8),E);le.position.y=.16,O.add(le);let Se=new g(new X(.055,.045,.016),E);Se.position.set(.032,.24,0),O.add(Se),O.rotation.x=Math.PI*.35,O.visible=!1,i.add(O),v.key=O;let he=new re,fe=new g(new X(.11,.2,.018),x);fe.position.set(0,.08,.02),he.add(fe);let J=new De({color:3718648}),ue=new g(new ct(.09,.16),J);ue.position.set(0,.08,.03),he.add(ue),he.visible=!1,i.add(he),v.phone=he;let pe=new re,ve=new g(new ye(.018,.02,.28,10),M);ve.position.y=.14,pe.add(ve);let W=new g(new ye(.052,.052,.16,12),M);W.rotation.z=Math.PI/2,W.position.y=.26,pe.add(W);let Te=new g(new ye(.055,.055,.03,12),E);Te.rotation.z=Math.PI/2,Te.position.y=.26,pe.add(Te),pe.rotation.x=Math.PI*.42,pe.visible=!1,i.add(pe),v.gavel=pe;let $=new re,ne=new g(new ye(.02,.016,.22,10),x);ne.position.y=.11,$.add(ne);let _e=new g(new de(.048,12,10),f);_e.position.y=.23,$.add(_e),$.rotation.x=Math.PI*.25,$.visible=!1,i.add($),v.mic=$;let oe=new re,L=new g(new ye(.068,.048,.11,14),new P({color:14251782,roughness:.72}));L.position.y=.06,oe.add(L);let ge=new g(new Ut(.058,12),new P({color:11817737,roughness:.25}));ge.rotation.x=-Math.PI/2,ge.position.y=.112,oe.add(ge),oe.visible=!1,i.add(oe),v.teacup=oe;let be=new re,Ce=new g(new ye(.014,.014,.36,8),f);Ce.position.y=.18,be.add(Ce);let Ge=new g(new de(.065,12,8,0,Math.PI*2,0,Math.PI*.55),f);Ge.rotation.x=Math.PI,Ge.position.set(0,.36,.03),be.add(Ge),be.rotation.x=Math.PI*.35,be.visible=!1,i.add(be),v.ladle=be;let G=new re,j=new g(new ze(.08,.012,8,16,Math.PI*1.4),x);j.position.y=.12,G.add(j);let I=new g(new ye(.045,.045,.025,12),f);I.rotation.x=Math.PI/2,I.position.set(0,.22,.03),G.add(I),G.visible=!1,i.add(G),v.stethoscope=G;let y=new re,k=new g(new ye(.038,.038,.22,12),T);k.position.y=.14,y.add(k);let Z=new g(new $e(.012,.12,8),f);Z.position.y=.31,y.add(Z),y.rotation.x=Math.PI*.45,y.visible=!1,i.add(y),v.syringe=y;let me=new re,ce=new g(new $e(.085,.055,14),E);ce.rotation.x=Math.PI,ce.position.y=.04,me.add(ce);let Xe=new g(new $e(.025,.08,10),new De({color:16707722}));Xe.position.y=.1,me.add(Xe),me.visible=!1,i.add(me),v.diya=me;let Be=new re,xe=new g(new ye(.018,.018,.46,10),E);xe.rotation.z=Math.PI/2,xe.position.set(.14,.04,.04),Be.add(xe),Be.visible=!1,i.add(Be),v.flute=Be;let nt=new re,Me=new g(new X(.18,.24,.045),_);Me.position.set(0,.1,.04),nt.add(Me);let He=new g(new X(.16,.22,.036),new P({color:16710888}));He.position.set(.01,.1,.04),nt.add(He),nt.visible=!1,i.add(nt),v.book=nt;let Je=new re,st=new g(new ye(.018,.022,.56,10),M);st.position.y=.28,Je.add(st),Je.rotation.x=Math.PI*.25,Je.visible=!1,i.add(Je),v.baton=Je;let Le=new re,Qe=new g(new ye(.012,.012,.11,8),new P({color:16777215}));Qe.position.y=.06,Le.add(Qe),Le.rotation.x=Math.PI*.35,Le.visible=!1,i.add(Le),v.chalk=Le;let Ue=new re,Ye=new g(new ye(.016,.016,.92,10),E);Ye.position.y=.36,Ue.add(Ye);let N=new g(new $e(.032,.16,8),E);N.position.y=.88,Ue.add(N);for(let At of[-1,1]){let ut=new g(new $e(.022,.14,8),E);ut.position.set(At*.065,.82,0),ut.rotation.z=-At*.25,Ue.add(ut)}Ue.visible=!1,i.add(Ue),v.trishul=Ue;let Re=new re,ae=new g(new ze(.32,.02,8,22,Math.PI),E);ae.rotation.z=-Math.PI/2,ae.position.set(0,.18,.05),Re.add(ae),Re.visible=!1,i.add(Re),v.bow=Re;let K=new re,Ee=new g(new ye(.02,.028,.56,10),E);Ee.position.y=.24,K.add(Ee);let we=new g(new de(.115,14,12),E);we.scale.set(1,1.18,1),we.position.y=.56,K.add(we);let Pe=new g(new ze(.112,.016,6,14),E);Pe.rotation.x=Math.PI/2,Pe.position.y=.56,K.add(Pe),K.rotation.x=Math.PI*.28,K.visible=!1,i.add(K),v.gada=K;let ot=new P({color:4937059,metalness:.7,roughness:.35}),ht=new re,Ie=new g(new ye(.018,.022,.78,10),M);Ie.position.y=.3,ht.add(Ie);let et=new g(new X(.22,.1,.1),ot);et.position.y=.7,et.castShadow=!0,ht.add(et),ht.rotation.x=Math.PI*.22,ht.visible=!1,i.add(ht),v.hammer=ht;let it=new re,xt=new g(new X(.045,.66,.012),f);xt.position.y=.42,xt.castShadow=!0,it.add(xt);let Ft=new g(new $e(.032,.08,4),f);Ft.position.y=.79,it.add(Ft);let kt=new g(new X(.16,.025,.04),E);kt.position.y=.08,it.add(kt);let Lt=new g(new ye(.018,.018,.12,8),x);Lt.position.y=.01,it.add(Lt),it.rotation.x=Math.PI*.28,it.visible=!1,i.add(it),v.sword=it;let dn=new re,tn=new g(new ye(.016,.016,1.4,8),M);tn.position.y=.36,dn.add(tn);let On=new g(new $e(.04,.16,8),f);On.position.y=1.13,dn.add(On),dn.visible=!1,i.add(dn),v.spear=dn;let Dn=new re,zn=new g(new ye(.02,.024,1.3,8),M);zn.position.y=.32,Dn.add(zn);let pi=new g(new de(.035,10,8),M);pi.position.y=.98,Dn.add(pi),Dn.visible=!1,i.add(Dn),v.staff=Dn;let Ln=new re,os=new g(new ye(.018,.02,.62,10),M);os.position.y=.26,Ln.add(os);let Ii=new g(new X(.16,.12,.02),f);Ii.position.set(.07,.52,0),Ln.add(Ii),Ln.rotation.x=Math.PI*.24,Ln.visible=!1,i.add(Ln),v.axe=Ln;let jn=new re,Di=new g(new X(.14,.08,.025),new P({color:2278750,roughness:.45}));Di.position.set(0,.05,.04),jn.add(Di),jn.visible=!1,i.add(jn),v.money=jn;let Vn=new re,Li=new g(new ye(.016,.016,.65,8),M);Li.position.y=.22,Vn.add(Li);let A=new g(new $e(.09,.22,10),new P({color:16638023,roughness:.9}));A.position.y=-.14,Vn.add(A),Vn.visible=!1,i.add(Vn),v.broom=Vn;let Y=new re,ie=new g(new ye(.014,.014,.55,8),x);ie.position.y=.26,Y.add(ie);let se=new g(new $e(.32,.14,14),_);se.position.y=.52,Y.add(se),Y.visible=!1,i.add(Y),v.umbrella=Y;let q=new re,Ae=new g(new ye(.12,.09,.022,14),f);Ae.position.y=.02,q.add(Ae);for(let At of[-.04,.04,0]){let ut=new g(new de(.036,10,8),new P({color:16096779,roughness:.45}));ut.position.set(At,.055,At===0?.035:-.02),q.add(ut)}q.visible=!1,i.add(q),v.sweetplate=q;let Ne=new re,Ve=new g(new X(.11,.22,.02),d);Ve.position.set(.01,-.15,.015),Ve.rotation.x=.04,Ne.add(Ve);let We=new g(new X(.114,.035,.023),m);We.position.set(.01,-.23,.018),We.rotation.x=.04,Ne.add(We),Ne.visible=!1,i.add(Ne),v.towel=Ne;let tt=new re,rt=new g(new ye(.055,.068,.18,12),T);rt.position.y=.09,tt.add(rt);let je=new g(new X(.09,.04,.035),b);je.position.set(.025,.2,0),tt.add(je),tt.rotation.x=Math.PI*.42,tt.visible=!1,i.add(tt),v.sprayBottle=tt;let at=new re,pt=new g(new ye(.014,.018,.24,8),new P({color:1409085,roughness:.65}));pt.position.y=.08,at.add(pt);let Bt=new P({color:16638023,emissive:16096779,emissiveIntensity:.42,roughness:.28}),Dt=new P({color:16020150,emissive:14362487,emissiveIntensity:.25,roughness:.34});for(let At=0;At<8;At++){let ut=At/8*Math.PI*2,Nt=new g(new $e(.042,.13,6),At%2===0?Dt:Bt);Nt.position.set(Math.cos(ut)*.068,.22,Math.sin(ut)*.068),Nt.rotation.z=-Math.cos(ut)*.62,Nt.rotation.x=Math.sin(ut)*.62,at.add(Nt)}let Mt=new g(new de(.048,10,8),Bt);Mt.position.y=.22,at.add(Mt),at.rotation.x=Math.PI*.18,at.visible=!1,i.add(at),v.lotus=at;let Ke=new re,zt=new P({color:16498468,emissive:16096779,emissiveIntensity:.78,metalness:.85,roughness:.14}),Tt=new g(new ze(.14,.022,8,22),zt);Tt.position.y=.2,Ke.add(Tt);let rn=new g(new Jt(.055,0),zt);rn.position.y=.2,Ke.add(rn);for(let At=0;At<10;At++){let ut=At/10*Math.PI*2,Nt=new g(new $e(.022,.065,4),zt);Nt.position.set(Math.cos(ut)*.165,.2+Math.sin(ut)*.165,0),Nt.rotation.z=ut-Math.PI/2,Ke.add(Nt)}return Ke.visible=!1,i.add(Ke),v.chakra=Ke,{rightGroup:i,leftGroup:s,capeGroup:r,towelNeckGroup:h,rightMeshes:v,leftComb:te,scissorUpper:C,scissorLower:H,phoneScreen:J,diyaFlame:Xe}}function Td(n,e,t,i,s,r){if(!n)return;let o=t==="removingTowel"?"towel":e&&e!=="none"?e:null;for(let a of Object.keys(n.rightMeshes))n.rightMeshes[a].visible=a===o;if(n.leftComb.visible=o==="scissors"||o==="comb",n.capeGroup.visible=r&&o!=="scissors",n.towelNeckGroup.visible=r&&o!=="scissors"&&t!=="removingTowel",o==="scissors"&&n.scissorUpper&&n.scissorLower){let l=.05+Math.pow(.5+.5*Math.sin(i*(t==="cutting"||s?18:8.5)),2)*.42;n.scissorUpper.rotation.z=l,n.scissorLower.rotation.z=-l}if(o==="phone"&&n.phoneScreen&&n.phoneScreen.color.setHex(Math.sin(i*9)>0?3718648:8246268),o==="diya"&&n.diyaFlame){let a=.85+.25*Math.sin(i*14);n.diyaFlame.scale.set(a,.9+.3*Math.cos(i*11),a)}o==="chakra"&&n.rightMeshes.chakra&&(n.rightMeshes.chakra.rotation.z=i*5.2)}function wd(n,e,t,i){if(i||n==="BrainrotLog"||n==="CupDancer"||n==="CartoonTank"||n==="ComicBobble")return null;let s=(e||"").toLowerCase();return/narasimha|narsimha|narsingh|नरसिंह|नृसिंह/.test(s)?"narasimha":/hiranyakashipu|hiranyakashyap|ravan|kansa|kans|mahishasur|asur|daitya|हिरण्यकशिपु|हिरण्यकश्यप|रावण|कंस|महिषासुर|असुर|दैत्य/.test(s)?"asuraKing":/hanuman|maruti|bajrang|pavanputra|हनुमान|मारुति|बजरंग/.test(s)?"hanuman":/shiv|mahadev|neelkanth|shambho|rudra|शिव|महादेव|नीलकंठ|शंभो/.test(s)?"shiv":/krishna|madhav|govind|keshav|gopal|murlidhar|कृष्ण|माधव|गोविंद|गोपाल/.test(s)?"krishna":/ram|raghav|raghunath|राम|राघव/.test(s)?"ram":/vishnu|hari|narayan|vasudev|विष्णु|हरि|नारायण|वासुदेव/.test(s)?"vishnu":n==="NobleWoman"?"devi":n==="ChildDevotee"?"prahladChild":n==="SageRishi"?"rishi":(t==="Temple"||t==="ForestAshram"||t==="RiverGhat"||t==="Himalaya"||t==="PalaceCourt"||t==="Cosmos")&&(n==="KingCrown"||n==="Divine"||n==="Warrior")?"genericSacred":null}function _d(n,e){switch(n){case"narasimha":return{skin:14261851,robe:14251782,sash:12131356,scale:1.18};case"asuraKing":return{skin:8867380,robe:8330525,sash:16096779,scale:1.07};case"hanuman":return{skin:14711612,robe:15357964,sash:16436245,scale:1.08};case"shiv":return{skin:13358561,robe:9584654,sash:16347926,scale:1.1};case"krishna":return{skin:6000370,robe:15381256,sash:14427686,scale:1.04};case"ram":return{skin:8234216,robe:14251782,sash:12131356,scale:1.05};case"vishnu":return{skin:6788331,robe:16096779,sash:14427686,scale:1.12};case"prahladChild":return{skin:15250056,robe:15357964,sash:16498468,scale:.78};case"rishi":return{skin:e.skin,robe:12735506,sash:16638082,scale:.98};default:return{skin:e.skin,robe:e.robe,sash:e.sash,scale:1}}}function Sd(n,e,t){let i=new P({color:t,roughness:.44,metalness:.04}),s=new P({color:15119740,roughness:.48}),r=new P({color:5972257,roughness:.35}),o=new P({color:8138002,roughness:.62}),a=new P({color:14251782,emissive:7877903,emissiveIntensity:.18,roughness:.52}),l=new P({color:16498468,emissive:11817737,emissiveIntensity:.25,roughness:.42}),c=new P({color:16776693,roughness:.18,metalness:.05}),h=new P({color:16236088,metalness:.88,roughness:.2}),d=new g(new de(e*1.04,24,18),i);d.scale.set(1.06,1.04,1.04),d.castShadow=!0,n.add(d);for(let te of[-1,1]){let O=new g(new de(e*.42,12,10),s);O.scale.set(1.05,.82,.95),O.position.set(te*e*.54,-e*.12,e*.68),n.add(O);let Q=new g(new $e(e*.24,e*.44,8),i);Q.position.set(te*e*.88,e*.72,-e*.04),Q.rotation.z=-te*.48,Q.rotation.x=.12,n.add(Q)}let m=new g(new X(e*.52,e*.54,e*.62),s);m.position.set(0,-e*.04,e*.86),m.rotation.x=.22,n.add(m);for(let te of[-1,1]){let O=new g(new de(e*.27,14,10),s);O.scale.set(1.1,.78,1.15),O.position.set(te*e*.24,-e*.25,e*1.08),n.add(O);for(let Q=0;Q<3;Q++){let le=new g(new ye(.004,.0015,e*.65,4),c);le.rotation.z=te*(Math.PI*.44+(Q-1)*.16),le.rotation.y=te*-.22,le.position.set(te*e*.58,-e*(.2+Q*.06),e*1.12),n.add(le)}}let p=new g(new $e(e*.22,e*.24,4),r);p.rotation.x=Math.PI*.52,p.rotation.z=Math.PI*.25,p.position.set(0,-e*.11,e*1.26),n.add(p);let u=-e*.46,f=new g(new de(e*.34,14,10),new De({color:7016218}));f.scale.set(1.05,.48,.85),f.position.set(0,u+e*.04,e*.96),n.add(f);let M=new g(new St(e*.052,e*.42,4,8),s);M.rotation.z=Math.PI/2,M.position.set(0,u+e*.14,e*1.16),n.add(M);let E=new re;E.position.set(0,u+e*.02,e*.72),n.add(E);let _=new g(new de(e*.32,14,10),s);_.scale.set(1.06,.65,1.18),_.position.set(0,-e*.14,e*.34),E.add(_);let T=new g(new St(e*.052,e*.38,4,8),s);T.rotation.z=Math.PI/2,T.position.set(0,-e*.04,e*.46),E.add(T);for(let te of[-1,1]){let O=new g(new $e(e*.068,e*.3,8),c);O.rotation.x=Math.PI,O.position.set(te*e*.24,u+e*.02,e*1.22),n.add(O);let Q=new g(new $e(e*.056,e*.24,8),c);Q.position.set(te*e*.2,e*.02,e*.48),E.add(Q)}let x=new P({color:16707722,emissive:16096779,emissiveIntensity:.72,roughness:.15}),v=new P({color:1705218,emissive:8133904,emissiveIntensity:.25,roughness:.1}),b=new P({color:t,roughness:.46}),R=new P({color:8138002,roughness:.55}),C=te=>{let O=te*e*.4,Q=e*.14,le=e*.92,Se=new g(new de(e*.175,14,12),x);Se.scale.set(1.05,.92,.65),Se.position.set(O,Q,le),n.add(Se);let he=new g(new de(e*.095,12,10),v);he.scale.set(.68,1.15,.7),he.position.set(O,Q,le+e*.125),n.add(he);let fe=new g(new de(e*.185,12,10,0,Math.PI*2,0,Math.PI*.52),b);fe.scale.set(1.05,.95,.68),fe.position.set(O,Q,le),fe.rotation.x=-Math.PI*.56,n.add(fe);let J=new g(new St(e*.06,e*.28,5,8),R);return J.rotation.z=Math.PI/2-te*.38,J.position.set(O,Q+e*.24,le+e*.1),n.add(J),{sclera:Se,pupil:he,eyelid:fe,brow:J}},S=C(-1),w=C(1),H=new P({color:16776171,emissive:16639626,emissiveIntensity:.45}),B=new P({color:14427686,emissive:10033947,emissiveIntensity:.35});for(let te of[-1,1]){let O=new g(new X(e*.055,e*.44,e*.05),H);O.position.set(te*e*.095,e*.48,e*.96),O.rotation.z=-te*.1,n.add(O)}let U=new g(new X(e*.22,e*.07,e*.05),H);U.position.set(0,e*.27,e*.98),n.add(U);let F=new g(new St(e*.032,e*.32,4,8),B);F.position.set(0,e*.48,e*.99),n.add(F);let z=new re;for(let te=0;te<2;te++){let O=te===0?16:14,Q=e*(te===0?1.18:1.02),le=te===0?-e*.08:-e*.34;for(let Se=0;Se<O;Se++){let he=Se/O*Math.PI*2;if(Math.sin(he)<-.78&&Math.abs(Math.cos(he))<.38&&te===0)continue;let fe=(Se+te)%3===0?l:Se%2===0?a:o,J=new g(new $e(e*(te===0?.32:.36),e*(te===0?.88:1.04),7),fe);J.position.set(Math.cos(he)*Q,Math.sin(he)*Q*1.04,le),J.rotation.z=he-Math.PI/2,J.rotation.x=te===0?-.18:-.35,J.castShadow=!0,z.add(J)}}let V=new g(new de(e*1.16,16,12),o);return V.scale.set(1.22,1.26,.82),V.position.set(0,-e*.12,-e*.48),z.add(V),n.add(z),Ga(n,e*.96,h,"narasimha"),{leftEye:S,rightEye:w,mouthCavity:f,upperLip:M,lowerLip:T,mouthBaseY:u,lowerJawPivot:E}}function Ga(n,e,t,i){let s=new re;s.position.y=i==="narasimha"?e*.84:e*.86;let r=i==="asuraKing",o=r?new P({color:11817737,metalness:.88,roughness:.24}):t,a=new g(new ye(e*.78,e*.86,e*.3,20),o);a.castShadow=!0,s.add(a);let l=r?7:5;for(let u=0;u<l;u++){let f=(u-(l-1)/2)/l*Math.PI*.85,M=r?e*(.45+u%2*.22):e*(.42-Math.abs(u-2)*.08),E=new g(new $e(e*.13,M,8),t);E.position.set(Math.sin(f)*e*.76,e*.22,Math.cos(f)*e*.76),E.rotation.z=-Math.sin(f)*(r?.42:.16),s.add(E)}if(r){let u=new P({color:16096779,metalness:.9,roughness:.18});for(let f of[-1,1]){let M=new g(new $e(e*.16,e*.92,10),u);M.position.set(f*e*.88,e*.48,0),M.rotation.z=-f*.62,M.rotation.x=-.18,s.add(M)}}let c=new g(new ye(e*.46,e*.68,e*.34,16),o);c.position.y=e*.3,s.add(c);let h=new g(new $e(e*.42,e*.56,16),t);h.position.y=e*.7,s.add(h);let d=new g(new de(e*.11,10,8),t);d.position.y=e*1,s.add(d);let m=r?14427686:i==="narasimha"?16096779:i==="krishna"?1096065:2282478,p=new g(new Jt(e*.16,0),new P({color:m,emissive:m,emissiveIntensity:.65,metalness:.25,roughness:.1}));if(p.position.set(0,e*.06,e*.84),s.add(p),i==="krishna"){let u=new g(new ye(.012,.012,e*1.1,6),t);u.position.set(e*.28,e*.85,e*.12),u.rotation.z=-.35,s.add(u);let f=new g(new de(e*.2,12,10),new P({color:366185,emissive:959977,emissiveIntensity:.45}));f.scale.set(.85,1.3,.35),f.position.set(e*.46,e*1.32,e*.14),f.rotation.z=-.35,s.add(f)}n.add(s)}function vd(n,e,t,i){let s=new P({color:1315098,roughness:.68}),r=new P({color:16776171,roughness:.22}),o=new P({color:4528669,metalness:.65,roughness:.32});for(let h of[-1,1]){let d=new g(new $e(t*.14,t*.36,8),o);d.position.set(h*t*1.02,t*.04,0),d.rotation.z=-h*.95,n.add(d)}for(let h of[-1,1]){let d=new g(new St(t*.055,t*.26,4,8),s);d.rotation.z=Math.PI*.5+h*.38,d.position.set(h*t*.19,-t*.2,t*.94),n.add(d);let m=new g(new $e(t*.045,t*.19,8),r);m.position.set(h*t*.24,-t*.29,t*.92),m.rotation.z=-h*.22,n.add(m)}let a=new g(new $e(t*.28,t*.54,10),s);a.rotation.x=Math.PI,a.position.set(0,-t*.72,t*.58),n.add(a);let l=new g(new X(t*.42,t*.075,t*.04),new P({color:14427686,emissive:8330525,emissiveIntensity:.4}));l.position.set(0,t*.26,t*.95),n.add(l);for(let h of[-1,1]){let d=new g(new de(.145,14,10,0,Math.PI*2,0,Math.PI*.58),i);d.scale.set(1.15,.82,1.05),d.position.set(h*.26,.57,.02),d.rotation.z=-h*.32,e.add(d)}let c=new g(new ye(.275,.225,.34,16),o);c.position.set(0,.4,.015),e.add(c)}function bd(n,e,t,i,s,r,o,a,l,c,h){let d={pattaEnds:[]};if(!o)return d;let m=o==="narasimha"?12131356:o==="prahladChild"?16498468:l,p=o==="narasimha"||o==="vishnu"||o==="krishna"?16096779:a,u=new P({color:m,roughness:.46,metalness:.14,side:vt}),f=new P({color:p,roughness:.5,metalness:.12});if(h&&t&&i){for(let b of[t,i]){let R=new g(new ye(.122,.114,.28,14),f);R.position.y=-.14,R.castShadow=!0,b.add(R);let C=new g(new ze(.114,.015,6,16),c);C.rotation.x=Math.PI/2,C.position.y=-.27,b.add(C)}let x=new g(new ye(.06,.135,.42,12,1,!1,-Math.PI*.35,Math.PI*.7),f);x.position.set(0,.02,.16),e.add(x);let v=new g(new X(.055,.42,.02),c);v.position.set(0,.02,.21),e.add(v)}let M=new xn([new D(-.28,.05,.18),new D(-.25,.48,.08),new D(0,.62,-.18),new D(.25,.48,.08),new D(.28,.05,.18)]),E=new g(new In(M,24,.036,8,!1),u);E.castShadow=!0,e.add(E);for(let x of[-1,1]){let v=new g(new X(.08,.36,.015),u);v.position.set(x*.26,.16,.15),v.rotation.z=x*.12;let b=new g(new X(.085,.045,.018),c);b.position.y=-.16,v.add(b),e.add(v),d.pattaEnds.push(v)}let _=new g(new de(.055,10,8),new P({color:14427686,emissive:8330525,emissiveIntensity:.45}));_.scale.set(1.2,1,.55),_.position.set(0,.24,.235),e.add(_);let T=new g(new ze(.17,.019,8,22),c);T.rotation.x=Math.PI/2+.38,T.position.set(0,.46,.08),e.add(T);for(let x of[s,r]){let v=new g(new ze(.068,.016,8,16),c);v.rotation.x=Math.PI/2,v.position.y=-.18,x.add(v)}if(o==="vishnu"||o==="narasimha"){let x=new g(new Jt(.056,0),new P({color:14753096,emissive:10424889,emissiveIntensity:.65,metalness:.35,roughness:.14}));x.scale.set(1,1.25,.55),x.position.set(0,.44,.255),e.add(x)}if(o==="shiv"){let x=new g(new ze(.098,.022,8,20),new P({color:2450411,emissive:1920728,emissiveIntensity:.72,roughness:.28}));x.rotation.x=Math.PI/2+.15,x.position.set(0,.64,.02),e.add(x);let v=new P({color:1976635,metalness:.35,roughness:.32}),b=new g(new ze(.165,.026,8,22,Math.PI*1.48),v);b.rotation.x=Math.PI/2+.22,b.rotation.z=-.35,b.position.set(0,.59,.02),e.add(b);let R=new g(new de(.055,10,8),v);R.scale.set(.95,1.35,.55),R.position.set(.165,.68,.08),e.add(R);for(let w of[-.016,.016]){let H=new g(new de(.009,6,6),c);H.position.set(.165+w,.695,.11),e.add(H)}let C=new P({color:8138002,roughness:.62});for(let w=0;w<14;w++){let H=w/14*Math.PI*2,B=new g(new de(.022,8,6),C);B.position.set(Math.sin(H)*.155,.5-Math.cos(H)*.06,Math.cos(H)*.18),e.add(B)}let S=new P({color:2694420,roughness:.78});for(let[w,H,B]of[[-.14,.14,.22],[.12,.1,.23],[-.04,.02,.24],[.16,-.02,.18]]){let U=new g(new de(.036,8,6),S);U.scale.set(1.2,.7,.35),U.position.set(w,H,B),e.add(U)}}if(o==="narasimha"||o==="vishnu"||o==="krishna"||o==="ram"||o==="hanuman"){let v=new xn([new D(-.18,.58,.11),new D(-.22,.22,.24),new D(0,-.02,.27),new D(.22,.22,.24),new D(.18,.58,.11)]).getPoints(18),b=new P({color:16710888,roughness:.55}),R=new P({color:16007006,roughness:.45});v.forEach((C,S)=>{let w=new g(new de(S%3===0?.038:.026,8,6),S%3===0?R:b);w.position.copy(C),e.add(w)})}if(o==="narasimha"||o==="vishnu"){let x=o==="vishnu"?6788331:14261851,v=new P({color:x,roughness:.44}),b=new P({color:16776693,emissive:16708551,emissiveIntensity:.2,metalness:.25,roughness:.2});if(o==="narasimha")for(let R of[s,r])for(let C=-2;C<=2;C++){let S=new g(new $e(.012,.095,6),b);S.position.set(C*.022,-.31,.035),S.rotation.x=Math.PI+.35,R.add(S)}for(let R of[-1,1]){let C=new re;C.position.set(R*.27,.54,-.1),C.rotation.set(-.22,0,-R*.48),e.add(C);let S=new g(new St(.056,.28,6,8),v);S.position.y=.22,C.add(S);let w=new re;if(w.position.set(0,.44,.02),C.add(w),R===1){let H=new re,B=new g(new ze(.18,.025,8,24),new P({color:16498468,emissive:16096779,emissiveIntensity:.72,metalness:.85,roughness:.15}));H.add(B);for(let U=0;U<12;U++){let F=U/12*Math.PI*2,z=new g(new $e(.026,.07,4),c);z.position.set(Math.cos(F)*.21,Math.sin(F)*.21,0),z.rotation.z=F-Math.PI/2,H.add(z)}w.add(H),d.chakraWheel=H}else{let H=new re,B=new P({color:16710888,emissive:16708551,emissiveIntensity:.18,roughness:.28}),U=new g(new $e(.095,.26,14),B);U.rotation.x=.35,H.add(U);let F=new g(new ze(.088,.015,6,14),c);F.rotation.x=Math.PI/2,H.add(F),w.add(H)}}}return d}var xc=["devi","mata","durga","lakshmi","laxmi","saraswati","parvati","sita","radha","\u0926\u0947\u0935\u0940","\u092E\u093E\u0924\u093E","\u0926\u0941\u0930\u094D\u0917\u093E","\u0932\u0915\u094D\u0937\u094D\u092E\u0940","\u0938\u0930\u0938\u094D\u0935\u0924\u0940","\u092A\u093E\u0930\u094D\u0935\u0924\u0940","\u0938\u0940\u0924\u093E","\u0930\u093E\u0927\u093E"];function PE(n,e){return e==="Warrior"||e==="KingCrown"||e==="BrainrotLog"||e==="CupDancer"||e==="CartoonTank"||e==="ComicBobble"||e!=="Narrator"&&(n==="Temple"||n==="ForestAshram"||n==="RiverGhat"||n==="Himalaya")?!0:n==="ComedyStage"||n==="ChaiStall"||n==="SkyGauntlet"||n==="TankArena"||n==="DoorwaySet"||n==="Bedroom"||n==="LivingRoom"||n==="Kitchen"||n==="SweetShop"||n==="BarberShop"||n==="Courtroom"||n==="DoctorClinic"||n==="Classroom"||n==="QuizStudio"||n==="NeighborhoodGate"||n==="Battlefield"||n==="PalaceCourt"||n==="ModernCity"||n==="Village"||n==="Archive"}function Tc(n){return n==="ComedyStage"||n==="ChaiStall"||n==="SkyGauntlet"||n==="TankArena"||n==="DoorwaySet"||n==="Bedroom"||n==="LivingRoom"||n==="Kitchen"||n==="SweetShop"||n==="BarberShop"||n==="Courtroom"||n==="DoctorClinic"||n==="Classroom"||n==="QuizStudio"||n==="NeighborhoodGate"||n==="ModernCity"}function IE(n,e,t){let i=2907274,s=new ke(t).getHex(),r=15250056,o=!1;switch(n){case"KingCrown":i=10036282,s=16105016;break;case"SageRishi":i=14247960,s=16638082;break;case"Divine":i=2974425,s=16767040,r=6000111,o=!0;break;case"ChildDevotee":i=15376156,s=14239782;break;case"NobleWoman":i=12725078,s=16303174;break;case"Warrior":i=7557683,s=12962774;break;case"BrainrotLog":i=10115880,s=16436245,r=12088894;break;case"CupDancer":i=16317180,s=16020150,r=16777215;break;case"CartoonTank":i=5078079,s=16436245,r=3560212;break;case"ComicBobble":i=16347926,s=3718648,r=15843995;break;default:i=3104660;break}return e&&/^#?[0-9a-fA-F]{6}$/.test(e.trim())&&(i=new ke(e.startsWith("#")?e:`#${e}`).getHex()),{robe:i,sash:s,skin:r,isDivine:o}}function DE(n,e,t,i){let s=[new Fe(n*.68,-.05),new Fe(n,.02),new Fe(n*.98,i*.22),new Fe(e,i*.48),new Fe(t,i*.82),new Fe(t*.62,i*.98),new Fe(.01,i)];return new vi(s,24)}function LE(n){let e=new re,t=new P({color:3876421,roughness:.45,metalness:.3}),i=new g(new ye(.42,.48,.08,24),t);i.position.y=.04,i.receiveShadow=!0,i.castShadow=!0,e.add(i);let s=new P({color:16020150,emissive:n,emissiveIntensity:.22,roughness:.35});for(let a=0;a<12;a++){let l=a/12*Math.PI*2,c=new g(new de(.11,10,8),s);c.scale.set(1.2,.45,2),c.position.set(Math.cos(l)*.36,.08,Math.sin(l)*.36),c.rotation.y=-l+Math.PI*.5,c.rotation.x=.22,e.add(c)}let r=new De({color:n,transparent:!0,opacity:.35,side:vt,depthWrite:!1}),o=new g(new qn(.32,.52,32),r);return o.rotation.x=-Math.PI/2,o.position.y=.015,e.add(o),{group:e,glowMesh:o}}function Rd(n,e){let t=new P({color:10594485,metalness:.78,roughness:.28}),i=new g(new de(e*1.05,20,14,0,Math.PI*2,0,Math.PI*.47),t);i.scale.set(1.02,1.12,1),i.rotation.x=-.32,n.add(i);let s=new g(new ze(e*.7,e*.12,8,16,Math.PI),new P({color:14427686,roughness:.6}));s.rotation.y=Math.PI/2,s.position.y=e*.86,n.add(s)}function BE(n,e){let t=new P({color:e,roughness:.7,side:vt}),i=new g(new ye(.3,.42,.86,18,1,!0,Math.PI*.62,Math.PI*.76),t);i.position.set(0,.16,-.02),i.castShadow=!0,n.add(i);let s=new g(new ze(.16,.018,8,18,Math.PI),new P({color:16103470,metalness:.85,roughness:.22}));s.rotation.x=Math.PI/2,s.rotation.z=Math.PI,s.position.set(0,.58,-.02),n.add(s)}function GE(n,e){let t=new P({color:e?4144966:10265519,metalness:.82,roughness:.3}),i=new P({color:e?16103470:7041664,metalness:.85,roughness:.25}),s=new g(new de(.255,22,16,-Math.PI*.42,Math.PI*.84,Math.PI*.18,Math.PI*.5),t);s.scale.set(1.12,1.05,1.04),s.position.set(0,.36,.035),s.castShadow=!0,n.add(s);let r=new g(new ze(.235,.016,8,24,Math.PI*.84),i);r.rotation.x=Math.PI/2,r.rotation.z=Math.PI*.08,r.position.set(0,.25,.03),n.add(r);for(let o of[-1,1]){let a=new g(new de(.105,16,12,0,Math.PI*2,0,Math.PI*.55),t);a.scale.set(1.15,.8,1.05),a.position.set(o*.255,.56,0),a.rotation.z=-o*.42,a.castShadow=!0,n.add(a);let l=new g(new ze(.098,.012,6,18),i);l.rotation.x=Math.PI/2,l.rotation.z=-o*.42,l.position.set(o*.255,.535,0),n.add(l)}}function UE(n,e){let t=new g(new St(e*.022,e*.26,4,8),new P({color:9124410,roughness:.8}));t.position.set(e*.46,-e*.08,e*.86),t.rotation.z=.85,n.add(t)}function Mc(n){if(!n||!/^#?[0-9a-fA-F]{6}$/.test(n.trim()))return null;let e=n.trim();return new ke(e.startsWith("#")?e:`#${e}`).getHex()}function FE(n,e,t,i,s,r,o,a,l,c){let h=new P({color:l&&/^#?[0-9a-fA-F]{6}$/.test(l.trim())?new ke(l.startsWith("#")?l:`#${l}`):1972516,roughness:.72}),d=new P({color:14277862,roughness:.6}),m=new P({color:16103470,metalness:.85,roughness:.22}),p=t.toLowerCase(),u=e==="SageRishi"&&(p.includes("narad")||p.includes("\u0928\u093E\u0930\u0926")),f=e==="NobleWoman"&&xc.some(T=>p.includes(T)),M=/hiranyakashipu|hiranyakashyap|ravan|kansa|kans|mahishasur|asur|daitya|harishchandra|dashrath|yudhishthir|duryodhan|bali|bhasmasur|हिरण्यकशिपु|हिरण्यकश्यप|रावण|कंस|महिषासुर|असुर|दैत्य|हरिश्चंद्र|दशरथ|युधिष्ठिर|दुर्योधन|बलि/i.test(p),E=()=>{let T=new g(new de(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.48),h);T.scale.set(1.01,1.11,.99),T.rotation.x=-.34,n.add(T)};if(c==="helmet"&&e!=="Warrior"){E(),Rd(n,s);return}if(c==="crown"&&e!=="KingCrown"&&e!=="Divine"){E(),Ga(n,s,m,"sacred");return}if(c==="none"&&(e==="Warrior"||e==="KingCrown")){E();return}if(c==="turban"&&e==="KingCrown"||e==="KingCrown"&&!M&&(o==="turban"||i==="PalaceCourt"||/sartaaj|sufi|shayar|prince|dulha|singer/i.test(p))&&!/maharaj|raja|samrat|emperor/i.test(p)){let T=new g(new de(s*1.02,20,14,0,Math.PI*2,0,Math.PI*.42),h);T.rotation.x=-.32,n.add(T);let x=new re,v=i==="PalaceCourt"?16117734:r??10036282,b=new P({color:v,roughness:.62}),R=new g(new de(s*1.08,22,16,0,Math.PI*2,0,Math.PI*.52),b);R.scale.set(1.04,.78,1.06),R.position.set(0,s*.48,-s*.06),R.castShadow=!0,x.add(R);for(let B=0;B<3;B++){let U=new g(new ze(s*(.94+(B===1?.04:0)),s*.105,10,24),B===1?b:new P({color:v,roughness:.55}));U.rotation.x=Math.PI/2-.28+B*.1,U.rotation.z=(B-1)*.14,U.position.set(0,s*(.6+B*.14),-s*.02),U.castShadow=!0,x.add(U)}let C=new g(new Jt(s*.15,0),m);C.position.set(s*.16,s*1.02,s*.74),x.add(C);let S=new g(new $e(s*.12,s*.44,8),new P({color:16708551,emissive:14251782,emissiveIntensity:.25,roughness:.45}));S.position.set(s*.19,s*1.26,s*.64),S.rotation.z=-.2,S.rotation.x=-.16,x.add(S),n.add(x);let w=new g(new de(s*.46,14,10),h);w.scale.set(1.22,.65,.78),w.position.set(0,-s*.72,s*.54),n.add(w);let H=new g(new St(s*.036,s*.28,4,8),h);H.rotation.z=Math.PI/2,H.position.set(0,-s*.2,s*.94),n.add(H);return}if(e==="Divine"&&/shiv|mahadev|neelkanth|shambho|rudra|शिव|महादेव|नीलकंठ|शंभो/i.test(p)){let T=new P({color:3875604,roughness:.72}),x=new g(new de(s*1.04,20,14,0,Math.PI*2,0,Math.PI*.48),T);x.scale.set(1.02,1.12,1),x.rotation.x=-.34,n.add(x);let v=new g(new de(s*.46,16,14),T);v.scale.set(.88,1.32,.88),v.position.set(0,s*1.24,-s*.12),v.castShadow=!0,n.add(v);let b=new P({color:16317180,emissive:14742270,emissiveIntensity:.85,metalness:.45,roughness:.15}),R=new g(new ze(s*.25,s*.048,8,20,Math.PI*1.22),b);R.position.set(-s*.36,s*1.12,s*.26),R.rotation.z=Math.PI*.68,R.rotation.y=.22,n.add(R);let C=new P({color:3718648,emissive:8246268,emissiveIntensity:.65,roughness:.18}),S=new xn([new D(.02,s*1.62,-s*.08),new D(s*.22,s*1.78,-s*.16),new D(s*.42,s*1.48,-s*.34),new D(s*.48,s*.96,-s*.56)]);n.add(new g(new In(S,16,s*.055,8,!1),C));let w=new g(new ze(s*.42,s*.042,8,16),m);w.rotation.x=Math.PI/2,w.position.set(0,s*.96,-s*.12),n.add(w);return}if(e==="KingCrown"||e==="Divine"||e==="NobleWoman"&&(f||i!=="PalaceCourt"&&(p.includes("rani")||p.includes("\u0930\u093E\u0928\u0940")))){let T=new g(new de(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.48),h);T.scale.set(1.01,1.11,.99),T.rotation.x=-.34,n.add(T);let v=/hiranyakashipu|hiranyakashyap|ravan|kansa|kans|mahishasur|asur|daitya|हिरण्यकशिपु|हिरण्यकश्यप|रावण|कंस|महिषासुर|असुर|दैत्य/i.test(p)?"asuraKing":/krishna|madhav|govind|keshav|gopal|murlidhar|कृष्ण|माधव|गोविंद|गोपाल/i.test(p)?"krishna":/ram|raghav|raghunath|राम|राघव/i.test(p)?"ram":e==="Divine"?"vishnu":"sacred";if(Ga(n,s,m,v),e==="NobleWoman"){let b=new g(new St(s*.22,s*1.4,8,12),h);b.position.set(0,-s*.85,-s*.82),b.rotation.x=.24,n.add(b)}return}if(e==="SageRishi"){let T=u?new P({color:2892339,roughness:.7}):d,x=new g(new de(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.47),T);x.scale.set(1.01,1.11,.99),x.rotation.x=-.36,n.add(x);let v=new g(new de(s*.42,14,12),T);if(v.scale.set(.9,1.15,.9),v.position.set(0,s*1.24,-s*.16),v.castShadow=!0,n.add(v),!u){let b=new g(new $e(s*.52,s*.95,14),T);b.rotation.x=Math.PI,b.position.set(0,-s*.88,s*.48),n.add(b)}return}if(e==="ChildDevotee"){let T=new g(new de(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.47),h);T.scale.set(1.01,1.11,.99),T.rotation.x=-.36,n.add(T);let x=new g(new de(s*.22,10,8),h);if(x.scale.set(1.3,.65,.85),x.position.set(-s*.12,s*.78,s*.68),n.add(x),!Tc(i)){let v=new g(new ze(s*.9,s*.065,10,24),m);v.rotation.x=Math.PI/2-.34,v.position.set(0,s*.55,s*.06),n.add(v);let b=new g(new Jt(s*.13,0),new P({color:1096065,emissive:366185,emissiveIntensity:.6}));b.position.set(0,s*.62,s*.92),n.add(b)}return}if(e==="NobleWoman"){let T=new g(new de(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.48),h);T.scale.set(1.01,1.11,.99),T.rotation.x=-.34,n.add(T);let x=new g(new St(s*.24,s*1.45,8,12),h);x.position.set(0,-s*.85,-s*.85),x.rotation.x=.25,n.add(x);let v=new g(new de(s*.1,10,8),m);v.position.set(0,s*.5,s*.94),n.add(v);return}if(e==="Warrior"){Rd(n,s);return}if(e==="ComicBobble"||Tc(i)){let T=new re,x=(a??"").trim().toLowerCase();if(e==="ComicBobble"&&x==="bald"){for(let B of[-1,1]){let U=new g(new de(s*.26,12,10),h);U.scale.set(.38,.8,1.2),U.position.set(B*s*.92,-s*.06,-s*.26),T.add(U)}let H=new g(new de(s*.6,14,10),h);return H.scale.set(1.25,.42,.55),H.position.set(0,-s*.2,-s*.66),T.add(H),n.add(T),{hairFullGroup:T}}let v=new g(new de(s*1.06,20,14,0,Math.PI*2,0,Math.PI*.5),h);if(v.scale.set(1.04,1.15,1.05),v.position.set(0,s*.06,-s*.02),v.rotation.x=-.15,T.add(v),e==="ComicBobble"&&x==="parted"){let H=new g(new de(s*.5,14,10),h);H.scale.set(1.5,.5,1),H.position.set(s*.22,s*.9,s*.5),H.rotation.z=-.25,T.add(H)}else if(e==="ComicBobble"&&x==="curly"){for(let B=0;B<14;B++){let U=B/14*Math.PI*2,F=new g(new de(s*.22,10,8),h);F.position.set(Math.cos(U)*s*.78,s*(.78+.12*Math.sin(B*1.7)),Math.sin(U)*s*.78),T.add(F)}let H=new g(new de(s*.42,12,10),h);H.position.set(0,s*1.08,0),T.add(H)}else if(e==="ComicBobble"&&x==="ponytail"){let H=new g(new St(s*.16,s*.7,6,10),h);H.position.set(0,s*.55,-s*1.05),H.rotation.x=.55,T.add(H);let B=new g(new ze(s*.17,s*.05,6,12),new P({color:14753096,roughness:.5}));B.position.set(0,s*.86,-s*.86),B.rotation.x=.9,T.add(B);for(let U of[-1,1]){let F=new g(new St(s*.09,s*.5,4,8),h);F.position.set(U*s*.78,s*.15,s*.42),T.add(F)}}else if(e==="ComicBobble"&&x==="short"){let H=new g(new de(s*.4,12,10),h);H.scale.set(1.5,.4,1),H.position.set(0,s*.88,s*.5),T.add(H)}else if(e==="ComicBobble"){for(let B of[-.35,0,.35]){let U=new g(new $e(s*.15,s*.4,8),h);U.position.set(B*s*.85,s*1.14,s*.2),U.rotation.z=-B*.65,U.rotation.x=.24,T.add(U)}let H=new g(new de(s*.38,12,10),h);H.scale.set(1.38,.56,.98),H.position.set(0,s*.92,s*.52),T.add(H)}else{let H=new g(new de(s*.46,14,12),h);H.scale.set(1.48,.78,1.38),H.position.set(0,s*1.1,s*.36),T.add(H);let B=new g(new de(s*.36,12,10),h);B.scale.set(1.42,.54,.96),B.position.set(0,s*.92,s*.56),T.add(B);for(let U of[-1,1]){let F=new g(new $e(s*.14,s*.34,8),h);F.position.set(U*s*.42,s*1.16,s*.26),F.rotation.z=-U*.48,F.rotation.x=.28,T.add(F)}}n.add(T);let b=new re;b.visible=!1;let R=new g(new ze(s*.88,s*.11,8,22,Math.PI*1.15),h);R.rotation.x=Math.PI/2+.18,R.rotation.z=-Math.PI*.075,R.position.set(0,s*.16,-s*.1),b.add(R);let C=new g(new $e(s*.06,s*.16,6),h);C.position.set(0,s*1.08,-s*.12),b.add(C);let S=new P({color:16775399,emissive:16770229,emissiveIntensity:.48,roughness:.1}),w=new g(new de(s*.25,12,10),S);return w.scale.set(1.3,.32,.92),w.position.set(.08*s,s*.92,s*.34),w.rotation.z=-.18,w.rotation.x=.28,b.add(w),n.add(b),{hairFullGroup:T,hairShavedGroup:b}}else{let T=new g(new de(s*1.03,20,14,0,Math.PI*2,0,Math.PI*.48),h);T.scale.set(1.01,1.11,.99),T.rotation.x=-.35,n.add(T)}}function Id(n,e,t,i,s,r){let o=new P({color:16317180,roughness:.18}),a=new P({color:1971218,roughness:.12}),l=new P({color:t,roughness:.48}),c=new P({color:i,roughness:.55}),h=r?1.38:1,d=R=>{let C=R*e*(r?.38:.36),S=e*.09,w=s,H=new g(new de(e*.165*h,14,12),o);H.scale.set(1.06,.9,.56),H.position.set(C,S,w),n.add(H);let B=new g(new de(e*.098*(r?1.15:1),12,10),a);B.scale.set(1,.95,.62),B.position.set(C,S,w+e*.068*h),n.add(B);let U=new g(new de(e*.036*h,8,6),new De({color:16777215}));U.position.set(C+e*.032,S+e*.035,w+e*.115*h),n.add(U);let F=new g(new de(e*.18*h,12,10,0,Math.PI*2,0,Math.PI*.52),l);F.scale.set(1.02,1.05,.65),F.position.set(C,S,w),F.rotation.x=-Math.PI*.48,n.add(F);let z=new g(new St(e*.034*h,e*.22*h,4,8),c);return z.rotation.z=Math.PI/2,z.position.set(C,S+e*.25*h,w+e*.08*h),n.add(z),{sclera:H,pupil:B,eyelid:F,brow:z}},m=d(-1),p=d(1),u=new P({color:t,roughness:.45}),f=new g(new de(e*.085,10,8),u);f.scale.set(.8,1.15,.9),f.position.set(0,-e*.08,s+e*.065),n.add(f);let M=new P({color:16172100,metalness:.85,roughness:.22});for(let R of[-1,1]){let C=new g(new ze(e*.085,e*.025,8,14),M);C.position.set(R*e*.94,-e*.14,e*.04),C.rotation.y=R*Math.PI*.42,n.add(C)}let E=-e*.36,_=s+e*.02,T=new g(new de(e*(r?.22:.16),12,10),new De({color:5509406}));T.scale.set(1.1,.2,.45),T.position.set(0,E,_-.01),n.add(T);let x=new P({color:10896452,roughness:.42}),v=new g(new St(e*.032,e*.22,4,8),x);v.rotation.z=Math.PI/2,v.position.set(0,E+e*.03,_+.03),n.add(v);let b=new g(new St(e*.034,e*.19,4,8),x);return b.rotation.z=Math.PI/2,b.position.set(0,E-e*.03,_+.03),n.add(b),{leftEye:m,rightEye:p,mouthCavity:T,upperLip:v,lowerLip:b,mouthBaseY:E}}function NE(n,e,t,i,s,r,o,a){let l=new re,c=new re;l.add(c);let h=new g(new qn(.46,.58,36),new De({color:a,transparent:!0,opacity:.22,side:vt,depthWrite:!1}));h.rotation.x=-Math.PI/2,h.position.y=.012,l.add(h);let d=new g(new Ut(.45,32),new De({color:a,transparent:!0,opacity:.08,side:vt,depthWrite:!1}));d.rotation.x=-Math.PI/2,d.position.y=.01,l.add(d);let m=new P({color:s,roughness:.48,metalness:n==="CartoonTank"?.35:.06}),p=new P({color:r,roughness:.35,metalness:.35}),u=new P({color:2042167,roughness:.72}),f=new re,M=n==="CartoonTank"?.26:.44;f.position.y=M,c.add(f);let E=new re,_,T,x,v,b;if(n==="CartoonTank"){for(let fe of[-.36,.36]){let J=new g(new X(.22,.26,.92),u);J.position.set(fe,-.1,0),J.castShadow=!0,f.add(J);for(let ue of[-.3,0,.3]){let pe=new g(new ye(.11,.11,.25,12),p);pe.rotation.z=Math.PI/2,pe.position.set(fe,-.12,ue),f.add(pe)}}let le=new g(new X(.68,.3,.84),m);le.position.set(0,.14,0),le.castShadow=!0,f.add(le),_=new re,_.position.set(0,.42,-.02),f.add(_);let Se=new g(new X(.56,.34,.56),m);Se.castShadow=!0,_.add(Se);let he=new g(new X(.58,.07,.58),p);he.position.y=-.1,_.add(he),T=new g(new ye(.065,.08,.66,14),u),T.rotation.x=Math.PI/2,T.position.set(0,.04,.5),T.castShadow=!0,_.add(T),E.position.set(0,.1,0),_.add(E)}else if(n==="BrainrotLog"){let le=J=>{let ue=new re;ue.position.set(J*.14,-.05,0),f.add(ue);let pe=new g(new St(.065,.28,6,8),m);pe.position.set(0,-.17,0),ue.add(pe);let ve=new g(new de(.1,10,8),p);return ve.scale.set(.9,.5,1.5),ve.position.set(0,-.34,.05),ue.add(ve),ue};v=le(-1),b=le(1);let Se=new g(new ye(.21,.25,.96,18),m);Se.position.y=.44,Se.castShadow=!0,f.add(Se);let he=new g(new ye(.18,.18,.04,16),new P({color:16639626}));he.position.y=.93,f.add(he);let fe=new g(new ye(.025,.04,.18,8),m);fe.position.set(.06,1,0),fe.rotation.z=-.35,f.add(fe),E.position.set(0,.72,0),f.add(E)}else{let le=ue=>{let pe=new re;pe.position.set(ue*.13,-.05,0),f.add(pe);let ve=new g(new St(.055,.3,6,8),u);ve.position.set(0,-.17,0),pe.add(ve);let W=new g(new de(.095,10,8),p);return W.scale.set(.95,.5,1.45),W.position.set(0,-.34,.05),pe.add(W),pe};v=le(-1),b=le(1);let Se=new g(new ye(.32,.22,.62,24),m);Se.position.y=.34,Se.castShadow=!0,f.add(Se);let he=new g(new ze(.315,.025,10,24),p);he.rotation.x=Math.PI/2,he.position.y=.65,f.add(he);let fe=new g(new Ut(.295,24),new P({color:4137748,roughness:.2}));fe.rotation.x=-Math.PI/2,fe.position.y=.62,f.add(fe);let J=new g(new ze(.14,.034,8,16,Math.PI),m);J.rotation.z=-Math.PI/2,J.position.set(-.3,.36,0),f.add(J),E.position.set(0,.42,0),f.add(E)}let S=Id(E,n==="CartoonTank"?.26:.24,o,1120295,n==="CartoonTank"?.29:n==="CupDancer"?.28:.21,!0),w=n==="CupDancer"?new P({color:16777215,roughness:.4}):m,H=new St(.048,.2,6,8),B=new St(.042,.18,6,8),U=le=>{let Se=new re;Se.position.set(le*(n==="CartoonTank"?.33:.27),n==="CartoonTank"?.24:.45,0),f.add(Se);let he=new g(H,w);he.position.y=-.11,Se.add(he);let fe=new re;fe.position.y=-.22,Se.add(fe);let J=new g(B,w);J.position.y=-.1,fe.add(J);let ue=new g(new de(.068,10,8),p);return ue.position.y=-.22,fe.add(ue),{shoulder:Se,elbow:fe,glove:ue}},F=U(-1),z=U(1),V=new re;V.position.set(0,-.25,.06);let te=new g(new ye(.11,.07,.08,14),new P({color:16317180,roughness:.35}));V.add(te);let O=new g(new de(.075,10,8),new P({color:16707722,roughness:.45}));O.scale.set(1.1,.55,1.1),O.position.y=.035,V.add(O),V.visible=!1,z.elbow.add(V);let Q=gc(z.elbow,F.elbow,f);if(n==="BrainrotLog"){x=new re,x.position.set(0,-.22,.04);let le=new g(new ye(.065,.025,.65,10),new P({color:14251782,roughness:.45}));le.position.y=-.28,le.castShadow=!0,x.add(le),z.elbow.add(x)}return l.rotation.y=t*.36,{root:l,bodyPivot:c,torsoGroup:f,headPivot:E,leftShoulder:F.shoulder,leftElbow:F.elbow,rightShoulder:z.shoulder,rightElbow:z.elbow,leftHip:v,rightHip:b,snackProp:V,handProps:Q,headY:n==="CartoonTank"?.78:n==="CupDancer"?.86:1.16,leftEyelid:S.leftEye.eyelid,rightEyelid:S.rightEye.eyelid,leftBrow:S.leftEye.brow,rightBrow:S.rightEye.brow,leftSclera:S.leftEye.sclera,rightSclera:S.rightEye.sclera,leftPupil:S.leftEye.pupil,rightPupil:S.rightEye.pupil,mouthCavity:S.mouthCavity,upperLip:S.upperLip,lowerLip:S.lowerLip,auraRing:h,auraDisc:d,turretGroup:_,cannonBarrel:T,propPivot:x,mouthBaseY:S.mouthBaseY,baseTorsoY:M,restScale:1,topY:n==="CartoonTank"?1.05:n==="CupDancer"?1.14:1.54,role:n,name:e,facingSign:t,standing:!0,seedOffset:i}}function Ua(n,e,t,i,s){let r=n.role,o=PE(t,r),a=IE(r,n.robeHex,e);n.skinHex&&/^#?[0-9a-fA-F]{6}$/.test(n.skinHex.trim())&&(a.skin=new ke(n.skinHex.startsWith("#")?n.skinHex:`#${n.skinHex}`).getHex());let l=Mc(n.sashHex);l!==null&&(a.sash=l);let{isDivine:c}=a,h=new ke(e);if(r==="BrainrotLog"||r==="CupDancer"||r==="CartoonTank")return NE(r,n.name,i,s,a.robe,a.sash,a.skin,h);let d=new re,m=new re;d.add(m);let u=Tc(t),f=wd(r,n.name,t,u),M=(n.name||"").toLowerCase(),E=!!n.look&&n.look.trim().length>0,_=/prahlad|prahalad|dhruv|प्रह्लाद|प्रहलाद|ध्रुव/.test(M),T=xc.some(K=>M.includes(K)),x=E&&(f==="prahladChild"&&!_||f==="devi"&&!T)?null:f,v=_d(x,a),b=Mc(n.robeHex)??v.robe,R=l??v.sash,C=v.skin,S=n.scale&&n.scale>0?n.scale:x?v.scale:r==="ChildDevotee"?.82:1;m.scale.setScalar(S);let w=(K,Ee)=>{let we=document.createElement("canvas");we.width=256,we.height=256;let Pe=we.getContext("2d"),ot="#"+new ke(Ee).getHexString();if(Pe.fillStyle=ot,Pe.fillRect(0,0,256,256),K==="colorful"){let Ie=["#ef4444","#f59e0b","#22c55e","#3b82f6","#a855f7","#ec4899","#14b8a6","#eab308"];for(let et=0;et<42;et++){Pe.fillStyle=Ie[et%Ie.length];let it=et*53%240,xt=et*79%240;Pe.beginPath(),Pe.moveTo(it,xt),Pe.lineTo(it+36,xt+12),Pe.lineTo(it+22,xt+42),Pe.lineTo(it-10,xt+28),Pe.closePath(),Pe.fill()}}else if(K==="striped"){Pe.fillStyle="rgba(255,255,255,0.28)";for(let Ie=0;Ie<256;Ie+=28)Pe.fillRect(Ie,0,10,256)}else if(K==="checked"){Pe.fillStyle="rgba(255,255,255,0.22)";for(let Ie=0;Ie<256;Ie+=32)Pe.fillRect(Ie,0,12,256);for(let Ie=0;Ie<256;Ie+=32)Pe.fillRect(0,Ie,256,12)}let ht=new ln(we);return ht.colorSpace=Gt,ht},H=n.shirtPattern??"solid",B=H!=="solid"?new P({map:w(H,b),roughness:.56,metalness:.05}):new P({color:b,roughness:.58,metalness:.08}),U=new P({color:new ke(b).multiplyScalar(.75),roughness:.65}),F=new P({color:R,roughness:.42,metalness:.25}),z=new P({color:C,roughness:.48,metalness:.02}),V=new P({color:16236088,metalness:.85,roughness:.22}),te=new g(new qn(.46,.58,36),new De({color:h,transparent:!0,opacity:u?0:.22,side:vt,depthWrite:!1}));te.rotation.x=-Math.PI/2,te.position.y=.012,te.visible=!u,d.add(te);let O=new g(new Ut(.45,32),new De({color:h,transparent:!0,opacity:u?0:.08,side:vt,depthWrite:!1}));O.rotation.x=-Math.PI/2,O.position.y=.01,O.visible=!u,d.add(O);let Q,le,Se,he,fe,J=.14,ue=u?new P({color:i>0?1976635:3223169,roughness:.72}):U;if(o){J=.66;let K=new g(new de(.245,16,12),ue);K.scale.set(1.06,.65,.88),K.position.set(0,J-.01,0),K.castShadow=!0,m.add(K);let Ee=new St(.104,.2,6,10),we=new St(.092,.18,6,10),Pe=new P({color:u?16317180:3875862,roughness:.45}),ot=et=>{let it=new re;it.position.set(et*.13,J-.04,0),m.add(it);let xt=new g(Ee,ue);xt.position.set(0,-.15,0),xt.castShadow=!0,xt.receiveShadow=!0,it.add(xt);let Ft=new re;Ft.position.set(0,-.3,0),it.add(Ft);let kt=new g(we,ue);kt.position.set(0,-.14,0),kt.castShadow=!0,kt.receiveShadow=!0,Ft.add(kt);let Lt=new g(new de(.105,12,8),Pe);return Lt.scale.set(.95,.55,1.55),Lt.position.set(0,-.265,.05),Lt.castShadow=!0,Ft.add(Lt),{hip:it,knee:Ft}},ht=ot(-1),Ie=ot(1);le=ht.hip,he=ht.knee,Se=Ie.hip,fe=Ie.knee}else{let K=LE(h);Q=K.glowMesh,m.add(K.group),J=.15;let Ee=new g(new de(.36,20,12),U);Ee.scale.set(1.15,.45,.92),Ee.position.set(0,J+.06,.03),Ee.castShadow=!0,Ee.receiveShadow=!0,m.add(Ee)}let pe=new re;pe.position.y=J,m.add(pe);let ve=DE(.28,.21,.27,.62),W=x==="narasimha"||x==="hanuman"||x==="shiv"||x==="vishnu"||x==="krishna"||x==="ram",Te=new g(ve,W?z:B);if(Te.castShadow=!0,Te.receiveShadow=!0,pe.add(Te),u){let K=new g(new ze(.132,.026,8,20),F);K.rotation.x=Math.PI/2+.2,K.position.set(0,.58,.03),pe.add(K);let Ee=new g(new ze(.255,.022,8,22),new P({color:988970,roughness:.65}));Ee.rotation.x=Math.PI/2,Ee.position.y=.04,pe.add(Ee)}else{if(t!=="PalaceCourt"){let we=new xn([new D(-.16,.55,.1),new D(-.02,.39,.21),new D(.18,.22,.14),new D(.14,.18,-.16)]),Pe=new g(new In(we,18,.024,8,!1),F);Pe.castShadow=!0,pe.add(Pe)}let K=new g(new ze(.22,.022,8,22),V);K.rotation.x=Math.PI/2,K.position.y=.24,pe.add(K);let Ee=new g(new ze(.142,.018,8,20),V);if(Ee.rotation.x=Math.PI/2+.25,Ee.position.set(0,.57,.04),pe.add(Ee),o&&r==="NobleWoman"){let we=[new Fe(.18,.25),new Fe(.24,.08),new Fe(.36,-.18),new Fe(.45,-.44),new Fe(.42,-.46)],Pe=new vi(we,28),ot=new P({color:b,roughness:.45,metalness:.14,side:vt}),ht=new g(Pe,ot);ht.castShadow=!0,ht.receiveShadow=!0,pe.add(ht);let Ie=new g(new ze(.44,.024,8,32),V);Ie.rotation.x=Math.PI/2,Ie.position.y=-.44,pe.add(Ie)}else if(o&&r==="KingCrown"&&(!x||x==="genericSacred")&&(t==="PalaceCourt"||n.attire==="turban")){let we=[new Fe(.22,.24),new Fe(.27,.02),new Fe(.31,-.26),new Fe(.32,-.34)],Pe=new g(new vi(we,24),new P({color:b,roughness:.5,metalness:.12,side:vt}));Pe.castShadow=!0,pe.add(Pe);for(let ot=0;ot<4;ot++){let ht=new g(new de(.022,8,8),V);ht.position.set(0,.5-ot*.075,ot<2?.248:.225),pe.add(ht)}}}let $=n.name.toLowerCase();if(r==="SageRishi"&&($.includes("narad")||$.includes("\u0928\u093E\u0930\u0926"))){let K=new re,Ee=new P({color:9584654,roughness:.42}),we=new g(new ye(.025,.025,.85,10),Ee);we.rotation.z=-.68,K.add(we);let Pe=new g(new de(.11,14,10),Ee);Pe.position.set(-.26,-.32,.04),K.add(Pe);let ot=new g(new de(.08,12,10),Ee);ot.position.set(.24,.3,.04),K.add(ot),K.position.set(0,.34,.28),pe.add(K)}else if(r==="Warrior"&&(!n.carry||n.carry==="spear")){let K=new g(new ye(.22,.22,.04,20),V);K.rotation.x=Math.PI/2,K.position.set(-.34,.28,.08),pe.add(K);let Ee=new g(new ye(.016,.016,1.45,8),new P({color:7029795}));Ee.position.set(.36,.55,.02),pe.add(Ee);let we=new g(new $e(.04,.14,8),new P({color:14870768,metalness:.85}));we.position.set(.36,1.32,.02),pe.add(we)}let ne=new St(.072,.21,6,10),_e=new St(.06,.19,6,10),oe=W||x==="asuraKing"?z:B,L=K=>{let Ee=new re;Ee.position.set(K*.245,.52,0),pe.add(Ee);let we=new g(new de(.088,12,10),oe);we.castShadow=!0,Ee.add(we);let Pe=new g(ne,oe);Pe.position.y=-.13,Pe.castShadow=!0,Ee.add(Pe);let ot=new re;ot.position.y=-.26,Ee.add(ot);let ht=new g(new de(.062,10,8),oe);ht.castShadow=!0,ot.add(ht);let Ie=new g(_e,oe);Ie.position.y=-.115,Ie.castShadow=!0,ot.add(Ie);let et=new g(new de(.066,12,10),z);return et.scale.set(.95,1.15,.8),et.position.y=-.24,et.castShadow=!0,ot.add(et),{shoulder:Ee,elbow:ot}},ge=L(-1),be=L(1),Ce=bd(m,pe,le,Se,ge.elbow,be.elbow,x,b,R,V,o),Ge=new re;Ge.position.set(0,-.25,.06);let G=new g(new ye(.11,.07,.08,14),new P({color:16317180,roughness:.35}));Ge.add(G);let j=new g(new de(.075,10,8),new P({color:16707722,roughness:.45}));j.scale.set(1.1,.55,1.1),j.position.y=.035,Ge.add(j),Ge.visible=!1,be.elbow.add(Ge);let I=gc(be.elbow,ge.elbow,pe),y=r==="ComicBobble"?.345:r==="ChildDevotee"?.265:.245,k=new g(new ye(.075,.095,.14,14),z);k.position.y=.65,pe.add(k);let Z=new re;Z.position.y=.68+y*.92,pe.add(Z);let me,ce=y*.08,Xe,Be,xe,nt,Me,He,Je,st,Le;if(x==="narasimha"){let K=Sd(Z,y,C);Le=K,st=K.lowerJawPivot}else{let K=new g(new de(y,26,20),z);K.scale.set(.98,1.08,.95),K.castShadow=!0,K.receiveShadow=!0,Z.add(K);let Ee=new g(new de(y*.14,10,8),z);Ee.scale.set(.85,1.05,1.2),Ee.position.set(0,-y*.04,y*.94),Z.add(Ee);for(let Ie of[-1,1]){let et=new g(new de(y*.18,10,8),z);if(et.scale.set(.5,1.2,.8),et.position.set(Ie*y*.96,-y*.04,0),Z.add(et),!u){let it=new g(new ze(y*.1,y*.025,8,14),V);it.rotation.y=Math.PI/2,it.position.set(Ie*y*.98,-y*.2,.01),Z.add(it)}}let we=Ie=>{let et=new g(new de(y*.19,10,8),new De({color:15680580,transparent:!0,opacity:0,depthWrite:!1}));return et.scale.set(1.2,.75,.35),et.position.set(Ie*y*.56,-y*.16,y*.84),Z.add(et),et};if(Xe=u?we(-1):void 0,Be=u?we(1):void 0,u){let Ie=new De({color:3718648,transparent:!0,opacity:.92,depthWrite:!1}),et=kt=>{let Lt=new g(new de(y*.056,8,8),Ie);return Lt.scale.set(.75,1.38,.46),Lt.position.set(kt*y*.34,-y*.02,y*.93),Lt.visible=!1,Z.add(Lt),Lt};xe=et(-1),nt=et(1),Me=new re;let it=new g(new de(y*.075,8,8),Ie);it.scale.set(.85,1.05,.55);let xt=new g(new $e(y*.068,y*.14,8),Ie);xt.position.y=y*.085,Me.add(it,xt),Me.position.set(y*.58,y*.42,y*.8),Me.visible=!1,Z.add(Me),He=new re;let Ft=new De({color:15680580});for(let[kt,Lt,dn]of[[.45,-y*.055,y*.045],[-.45,y*.055,y*.045],[-.45,-y*.055,-y*.045],[.45,y*.055,-y*.045]]){let tn=new g(new X(y*.11,y*.032,y*.03),Ft);tn.rotation.z=kt,tn.position.set(Lt,dn,0),He.add(tn)}He.position.set(-y*.46,y*.44,y*.86),He.visible=!1,Z.add(He)}if(u){me=new re,me.position.set(0,ce,y*.97);let Ie=new P({color:988970,metalness:.45,roughness:.25}),et=new De({color:12248829,transparent:!0,opacity:.24}),it=new g(new X(y*1.18,y*.09,y*.05),Ie);it.position.set(0,y*.16,.01),me.add(it);for(let Ft of[-1,1]){let kt=new g(new ze(y*.19,y*.028,8,18),Ie);kt.position.set(Ft*y*.36,0,0),me.add(kt);let Lt=new g(new Ut(y*.175,16),et);Lt.position.set(Ft*y*.36,0,-.005),me.add(Lt);let dn=new g(new X(y*.03,y*.035,y*.5),Ie);dn.position.set(Ft*y*.58,y*.06,-y*.22),me.add(dn)}let xt=new g(new ye(y*.022,y*.022,y*.36,6),Ie);xt.rotation.z=Math.PI/2,xt.position.set(0,y*.02,0),me.add(xt),me.visible=n.hasGlasses!==void 0&&n.hasGlasses!==null?!!n.hasGlasses:i>0,me.userData.wearsByDefault=me.visible,Z.add(me)}if(n.mustache&&n.mustache!=="none"){let Ie=new P({color:1120295,roughness:.65});if(n.mustache==="brush"){let et=new g(new X(y*.42,y*.14,y*.08),Ie);et.position.set(0,-y*.18,y*.96),Z.add(et)}else if(n.mustache==="handlebar")for(let et of[-1,1]){let it=new g(new St(y*.04,y*.22,4,8),Ie);it.rotation.z=et*1.15,it.position.set(et*y*.16,-y*.19,y*.95),Z.add(it)}}if(r==="NobleWoman"){let Ie=new g(new de(y*.08,10,8),new P({color:14427686,roughness:.4}));Ie.scale.z=.4,Ie.position.set(0,y*.24,y*.96),Z.add(Ie)}else if(r==="Divine"&&/shiv|mahadev|neelkanth|shambho|rudra|शिव|महादेव|नीलकंठ|शंभो/i.test($)){let Ie=new P({color:16317180,emissive:14870768,emissiveIntensity:.45,roughness:.6});for(let xt of[-.045,0,.045]){let Ft=new g(new X(y*.36,y*.025,y*.04),Ie);Ft.position.set(0,y*(.28+xt),y*.95),Z.add(Ft)}let et=new g(new St(y*.028,y*.09,4,8),new P({color:16096779,emissive:14427686,emissiveIntensity:.65}));et.position.set(0,y*.42,y*.965),Z.add(et);let it=new g(new de(y*.045,8,8),new P({color:14427686}));it.position.set(0,y*.28,y*.975),Z.add(it)}else if(x==="vishnu"||x==="krishna"||x==="ram"){let Ie=new P({color:16710888,emissive:16708551,emissiveIntensity:.25}),et=new P({color:14427686,emissive:10033947,emissiveIntensity:.35});for(let xt of[-1,1]){let Ft=new g(new X(y*.042,y*.28,y*.04),Ie);Ft.position.set(xt*y*.072,y*.36,y*.955),Ft.rotation.z=-xt*.09,Z.add(Ft)}let it=new g(new St(y*.022,y*.2,4,8),et);it.position.set(0,y*.36,y*.97),Z.add(it)}else if(r!=="Warrior"&&!u&&x!=="asuraKing"){let Ie=new g(new St(y*.036,y*.16,4,8),new P({color:r==="Divine"?16498468:15357964,emissive:8138002,emissiveIntensity:.2}));Ie.position.set(0,y*.28,y*.95),Z.add(Ie)}Je=FE(Z,r,n.name,t,y,b,n.attire,n.hairStyle,n.hairHex,n.headwear);let Pe=Mc(n.capeHex);Pe!==null&&BE(pe,Pe),n.scar&&UE(Z,y),n.armour&&GE(pe,r==="KingCrown"),x==="asuraKing"&&vd(Z,pe,y,V);let ot=r==="SageRishi"?14277862:1840930,ht=r==="ComicBobble"||t==="DoorwaySet"||t==="SkyGauntlet";Le=Id(Z,y,C,ot,y*.85,ht)}let Qe,Ue,Ye=r==="NobleWoman"&&xc.some(K=>$.includes(K));if(c||r==="SageRishi"||Ye||x==="narasimha"){Qe=new re,Qe.position.set(0,.04,-y*(x==="narasimha"?.92:.72)),Ue=new De({color:c||x==="narasimha"?16769126:h,transparent:!0,opacity:c||x==="narasimha"?.65:.28,side:vt,depthWrite:!1});let K=new g(new qn(y*1.45,y*1.62,32),Ue);Qe.add(K);for(let Ee=0;Ee<8;Ee++){let we=new g(new ct(y*.08,y*.45),Ue),Pe=Ee/8*Math.PI*2;we.position.set(Math.cos(Pe)*y*1.54,Math.sin(Pe)*y*1.54,0),we.rotation.z=Pe+Math.PI/2,Qe.add(we)}Z.add(Qe)}d.rotation.y=i*.42;let N=J+.68+y*.92,Re=(o?N:1.04)*S,ae=(o?N+y*1.48:1.4)*S;return{root:d,bodyPivot:m,torsoGroup:pe,headPivot:Z,leftShoulder:ge.shoulder,leftElbow:ge.elbow,rightShoulder:be.shoulder,rightElbow:be.elbow,leftHip:le,rightHip:Se,leftKnee:he,rightKnee:fe,snackProp:Ge,handProps:I,carryProp:n.carry&&!(r==="Warrior"&&n.carry==="spear")?n.carry:null,headY:Re,leftEyelid:Le.leftEye.eyelid,rightEyelid:Le.rightEye.eyelid,leftBrow:Le.leftEye.brow,rightBrow:Le.rightEye.brow,leftSclera:Le.leftEye.sclera,rightSclera:Le.rightEye.sclera,leftPupil:Le.leftEye.pupil,rightPupil:Le.rightEye.pupil,mouthCavity:Le.mouthCavity,upperLip:Le.upperLip,lowerLip:Le.lowerLip,glassesGroup:me,glassesBaseY:ce,hairFullGroup:Je?.hairFullGroup,hairShavedGroup:Je?.hairShavedGroup,leftCheekFlush:Xe,rightCheekFlush:Be,leftTearBead:xe,rightTearBead:nt,sweatDropGroup:Me,angerMarkGroup:He,haloGroup:Qe,haloMaterial:Ue,auraRing:te,auraDisc:O,pedestalGlow:Q,chakraWheel:Ce.chakraWheel,lowerJawPivot:st,pattaEnds:Ce.pattaEnds,isNarasimha:x==="narasimha",isAsuraKing:x==="asuraKing",isHolika:/holika|होलिका/i.test(n.name),mouthBaseY:Le.mouthBaseY,baseTorsoY:o?.66:.15,restScale:S,topY:ae,role:r,name:n.name,facingSign:i,standing:o,hasFloorAura:!u,seedOffset:s}}function Fa(n,e,t,i,s,r,o="none",a=.5,l=!1,c=null,h=!1,d=!1,m=null,p=0){let u=e+n.seedOffset,f=o||"none",M=n.role==="BrainrotLog"||n.role==="CupDancer"||n.role==="CartoonTank"||n.role==="ComicBobble";n.snackProp&&(n.snackProp.visible=f==="eating"&&(!c||c==="none"));let E=c&&c!=="none"?c:null;if(Td(n.handProps,E??n.carryProp??null,f,u,t,d),n.hairFullGroup&&n.hairShavedGroup&&(n.hairFullGroup.visible=p<2,n.hairShavedGroup.visible=p>=2,p===1?(n.hairFullGroup.scale.set(.96,.95,.96),n.hairFullGroup.position.set(.015,.01,0),n.hairFullGroup.rotation.z=.22):(n.hairFullGroup.scale.setScalar(1),n.hairFullGroup.position.set(0,0,0),n.hairFullGroup.rotation.z=0)),n.glassesGroup){let G=(m??"normal").trim().toLowerCase(),j=n.glassesGroup.userData.wearsByDefault!==!1;if(G==="none"||!m&&!j)n.glassesGroup.visible=!1;else{n.glassesGroup.visible=!0;let I=n.glassesBaseY??.028,y=0,k=0,Z=I;if(G==="ulta")y=Math.PI,Z=I-.012;else if(G==="flipping"){let me=Math.max(0,Math.min(1,(a-.35)/.25)),ce=me*me*(3-2*me);y=Math.PI*(1-ce),Z=I-.012*(1-ce)+Math.sin(ce*Math.PI)*.04}else G==="crooked"?(y=.28+Math.sin(u*9)*.04,Z=I-.01):G==="forehead"&&(k=-.35,Z=I+.105);n.glassesGroup.rotation.z=y,n.glassesGroup.rotation.x=k,n.glassesGroup.position.y=Z}}if(n.leftCheekFlush&&n.rightCheekFlush){let G=s==="angry"||f==="corpseSnapUp",j=s==="scared"||f==="brakeStop"||f==="lapSubdued",I=G?.78:s==="laughing"||f==="celebrate"?.44:s==="surprised"||f==="shockedFall"||j?.3:s==="proud"||s==="happy"||s==="smug"?.22:0,y=G?14427686:s==="laughing"||f==="celebrate"||s==="proud"?16478597:j?6333946:16281969;[n.leftCheekFlush,n.rightCheekFlush].forEach(k=>{let Z=k.material;Z.opacity=I,Z.color.setHex(y)})}let _=n.role==="ComicBobble"?.345:n.role==="ChildDevotee"?.265:.245;if(n.leftTearBead&&n.rightTearBead){let G=s==="sad";if(n.leftTearBead.visible=G,n.rightTearBead.visible=G,G){let j=u*1.65%1,I=(u*1.65+.42)%1;n.leftTearBead.position.y=-_*(.02+j*.24),n.rightTearBead.position.y=-_*(.02+I*.24),n.leftTearBead.scale.setScalar(.65+Math.sin(j*Math.PI)*.65),n.rightTearBead.scale.setScalar(.65+Math.sin(I*Math.PI)*.65)}}if(n.sweatDropGroup){let G=s==="scared"||f==="brakeStop"||f==="lapSubdued";if(n.sweatDropGroup.visible=G,G){let j=u*2.15%1;n.sweatDropGroup.position.y=_*(.44-j*.16),n.sweatDropGroup.scale.setScalar(.82+Math.sin(j*Math.PI)*.42)}}if(n.angerMarkGroup){let G=s==="angry"||f==="corpseSnapUp";if(n.angerMarkGroup.visible=G,G){let j=.86+.34*Math.abs(Math.sin(u*11.5));n.angerMarkGroup.scale.setScalar(j)}}let T=0,x=0,v=0,b=0,R=0,C=0,S=0,w=0,H=0,B=0,U=0,F=0,z=0,V=Math.sin(u*2.1)*(t?.018:.008);n.torsoGroup.position.y=n.baseTorsoY+V;let te=n.hasFloorAura!==!1;if(f==="sleeping"||f==="lyingShroud")T=-Math.PI*.48,R=f==="lyingShroud"?.14:n.standing?.06:.16,w=f==="lyingShroud"?.04:.14,H=f==="lyingShroud"?.04:.08,F=f==="lyingShroud"?.06:.28,z=f==="lyingShroud"?.06:.16,n.auraRing.visible=!1,n.auraDisc.visible=!1;else if(n.auraRing.visible=te,n.auraDisc.visible=te,f==="corpseSnapUp"){let G=Math.max(0,Math.min(1,a/.24)),j=1-Math.pow(1-G,3);T=-Math.PI*.48*(1-j)+.08*Math.sin(G*Math.PI),R=.14*(1-j)+Math.sin(G*Math.PI)*.18,C=.1*j}else if(f==="wakingUp"){let G=Math.max(0,Math.min(1,(a-.04)/.36)),j=1-Math.pow(1-G,3);T=-Math.PI*.48*(1-j)-.1*Math.sin(G*Math.PI),R=(n.standing?.06:.16)*(1-j)+Math.sin(G*Math.PI)*.12,C=-.14*Math.sin(G*Math.PI)}else if(f==="sitting"||f==="placingBook"||f==="deskSleep"||h)R=n.standing?-.26:0,w=-Math.PI*.46,H=-Math.PI*.46,F=Math.PI*.46,z=Math.PI*.46,C=f==="deskSleep"?.5+Math.sin(u*1.6)*.02:f==="placingBook"?.18:t?Math.sin(u*2.4)*.05:-.05;else if(f==="walking"||f==="running"){let G=f==="running"?14:7.5,j=Math.sin(e*G),I=f==="running"?.85:.52,y=f==="running"?1.05:.55;w=j*I,H=-j*I,F=Math.max(0,-j)*y,z=Math.max(0,j)*y,R=Math.abs(Math.cos(e*G))*(f==="running"?.095:.045),C=f==="running"?.24:.1,S=j*.06}else if(f==="praying")C=.16+Math.sin(u*2.2)*.035,R=0;else if(f==="shockedFall"){let G=Math.max(0,Math.min(1,a/.35));T=.18*Math.sin(G*Math.PI*.7),x=n.facingSign*-.05*G,R=G<.35?Math.sin(G/.35*Math.PI)*.12:-.04*G,w=-.18*G,H=.14*G,F=.24*G}else if(f==="jumping"||f==="dancing"||f==="adaab"||f==="sufiSpin")if(f==="jumping"){let G=Math.abs(Math.sin(u*6.2));R=G*.22,w=-G*.35,H=-G*.35,F=G*.55,z=G*.55}else{let j=Hd(u,M?"viralBounce":"sufiKathak",f,n.facingSign<0,0);R=j.liftY,x=j.bodyRotZ,C=j.torsoRotX,S=j.torsoRotZ,w=j.leftHipX,H=j.rightHipX,F=j.leftKneeX,z=j.rightKneeX,n.bodyPivot.rotation.y+=(j.bodyRotY-n.bodyPivot.rotation.y)*(l?1:.35)}else if(f==="punching"){let{extend:G}=fi(e,"punching");C=.1+G*.2,x=n.facingSign*-.05*G,R=-.03+G*.02,w=-.22,H=.16,F=.3,z=.22}else if(f==="kicking"){let{extend:G}=fi(e,"kicking");H=-1.25*G,z=1.1*(1-G)*Math.min(1,G*3),F=.18,C=-.16*G,R=.02*G}else if(f==="hitReact"){let{recoil:G}=fi(e,"punching");T=-.24*G,C=-.2*G,x=n.facingSign*.1*G+Math.sin(u*11)*.03,R=-.02*G,F=.22*G,z=.18*G}else if(f==="lapSubdue")R=-.22,w=-1.36,H=-1.36,B=-.44,U=.44,F=1.42,z=1.42,C=.14+Math.sin(u*7.5)*.03;else if(f==="lapSubdued"){let G=Math.sin(u*9)*.04;x=Math.PI*.48+G*.45,T=-.26,v=.92,b=.25,R=.7+Math.sin(u*11)*.015,w=.25+G*2.2,H=-.15-G*2.2,F=.85,z=1.05,C=-.1}else if(f==="pillarBurst")R=.02,w=-.28,H=.22,B=-.18,U=.18,F=.36,z=.18,C=-.06;else if(f==="clubStrike"){let G=Math.sin(a*Math.PI);R=-.04*G,w=-.24*G,H=.2*G,F=.28*G,C=.24*G}else if(f==="cliffRescue")n.role==="ChildDevotee"?(R=.32+Math.sin(u*3.4)*.08,C=.06):C=.14;else if(f==="fireTrial")(n.role==="ChildDevotee"||n.isHolika)&&(R=n.standing?-.24:0,w=-Math.PI*.46,H=-Math.PI*.46,F=Math.PI*.46,z=Math.PI*.46,C=n.isHolika&&s!=="proud"?-.18+Math.sin(u*16)*.06:.08);else if(f==="blessing")R=t?Math.abs(Math.sin(u*4.5))*.02:0,C=.04;else if(f==="brakeStop"){let G=a<.34?Math.sin(a/.34*Math.PI):0;C=a<.34?.26*G:-.14*Math.exp(-(a-.34)*3.5),S=Math.sin(u*26)*.045,b=a<.34?.12*G:-.14,R=-.05,F=.34,z=.24}else f==="celebrate"?(R=Math.abs(Math.sin(u*8.4))*.16,C=-.09,S=Math.sin(u*4.2)*.07):f==="pointing"||f==="hazardWire"||f==="hazardTruck"||f==="hazardTank"||f==="hazardPit"||f==="hazardSnake"||f==="hazardFood"||f==="hazardPhone"?f==="hazardPit"?(R=Math.abs(Math.sin(u*5.6))*.16,C=.12):f==="hazardWire"?(C=.08,S=Math.sin(u*26)*.06,R=t?Math.abs(Math.sin(u*8.5))*.04:0):(C=.1+Math.sin(u*5.8)*.04,R=t?Math.abs(Math.sin(u*7.5))*.038:0):s==="scared"?(R=n.standing?-.04:0,C=.07,S=Math.sin(u*28)*.045):s==="smug"?(C=-.06,S=n.facingSign*.07,R=t?Math.abs(Math.sin(u*6))*.03:0):s==="proud"?(C=-.09,R=t?Math.abs(Math.sin(u*7.2))*.045:.02):R=t&&n.standing?Math.abs(Math.sin(u*(M?9.2:7.2)))*(M?.055:.035):0;let Q=l?1:f==="punching"||f==="kicking"||f==="hitReact"||f==="lapSubdue"||f==="lapSubdued"||f==="pillarBurst"||f==="corpseSnapUp"?.68:f==="wakingUp"||f==="shockedFall"||f==="walking"||f==="running"?.45:.28;if(n.bodyPivot.rotation.x+=(T-n.bodyPivot.rotation.x)*Q,n.bodyPivot.rotation.z+=(x-n.bodyPivot.rotation.z)*Q,n.bodyPivot.position.x+=(v-n.bodyPivot.position.x)*Q,n.bodyPivot.position.z+=(b-n.bodyPivot.position.z)*Q,n.bodyPivot.position.y+=(R-n.bodyPivot.position.y)*Q,n.torsoGroup.rotation.x+=(C-n.torsoGroup.rotation.x)*Q,n.torsoGroup.rotation.z+=(S-n.torsoGroup.rotation.z)*Q,n.leftHip&&(n.leftHip.rotation.x+=(w-n.leftHip.rotation.x)*Q,n.leftHip.rotation.z+=(B-n.leftHip.rotation.z)*Q),n.rightHip&&(n.rightHip.rotation.x+=(H-n.rightHip.rotation.x)*Q,n.rightHip.rotation.z+=(U-n.rightHip.rotation.z)*Q),n.leftKnee&&(n.leftKnee.rotation.x+=(F-n.leftKnee.rotation.x)*Q),n.rightKnee&&(n.rightKnee.rotation.x+=(z-n.rightKnee.rotation.x)*Q),f!=="dancing"&&f!=="adaab"&&f!=="sufiSpin"&&(n.bodyPivot.rotation.y+=(0-n.bodyPivot.rotation.y)*Q),f==="sleeping"){let G=1+Math.sin(u*2.2)*.025;n.bodyPivot.scale.set(n.restScale,n.restScale*G,n.restScale)}else if(f==="fireTrial"&&n.isHolika&&s!=="proud"){let G=Math.max(.28,1-Math.max(0,a-.25)*.85);n.bodyPivot.scale.setScalar(n.restScale*G)}else if(M&&t){let G=1+Math.max(0,R)*.85,j=1-Math.max(0,R)*.35;n.bodyPivot.scale.set(n.restScale*j,n.restScale*G,n.restScale*j)}else n.bodyPivot.scale.setScalar(n.restScale);let le=f==="fireTrial"&&(n.role==="ChildDevotee"||n.isHolika),Se=f==="corpseSnapUp"&&a<.24;if(n.standing&&f!=="sleeping"&&f!=="lyingShroud"&&!Se&&f!=="wakingUp"&&f!=="sitting"&&f!=="lapSubdued"&&!h&&!le&&kE(n,Math.max(0,R)),n.turretGroup&&(n.turretGroup.rotation.y=t?Math.sin(u*2.4)*.18:n.facingSign*-.15,n.turretGroup.rotation.x=f==="sleeping"?.28:0),n.cannonBarrel){let G=t&&(s==="angry"||s==="proud")?Math.max(0,Math.sin(u*10.5))*.14:0;n.cannonBarrel.position.z=.5-G}n.propPivot&&(n.propPivot.rotation.x=t?Math.sin(u*8.5)*.65:Math.sin(u*2)*.12);let he=s==="surprised"||s==="scared"||f==="brakeStop"||f==="shockedFall"||f==="hitReact"||f==="corpseSnapUp"||f==="wakingUp"&&a>.25,fe=s==="scared"||f==="brakeStop"?1.44:he?1.4:s==="angry"||f==="punching"||f==="kicking"?1.24:1;n.leftSclera.scale.set(fe,fe*1.08,.5),n.rightSclera.scale.set(fe,fe*1.08,.5);let J=s==="confused"||s==="scared"||f==="slapForehead"?Math.sin(u*(s==="scared"?16:9))*.02:s==="smug"?n.facingSign*.012:0,ue=s==="scared"||f==="brakeStop"?.58:he?.86:s==="angry"?.88:s==="smug"?.94:1;if(n.leftPupil.scale.set(ue,ue,.92),n.rightPupil.scale.set(ue,ue,.92),n.leftPupil.rotation.y=J*8,n.rightPupil.rotation.y=-J*8,f==="sleeping")n.headPivot.rotation.set(.18,n.facingSign*.28,.24);else if(f==="deskSleep")n.headPivot.rotation.set(.32,0,.32+Math.sin(u*1.6)*.03);else if(f==="lyingShroud"){let G=s==="angry"?Math.sin(u*8)*.08:0;n.headPivot.rotation.set(.14,.52+G,Math.sin(u*1.2)*.04)}else if(f==="corpseSnapUp")n.headPivot.rotation.set(.12+Math.sin(u*20)*.04,0,Math.sin(u*24)*.05);else if(f==="brakeStop")n.headPivot.rotation.set(-.22+Math.sin(u*24)*.05,n.facingSign*-.14,Math.sin(u*30)*.06);else if(f==="celebrate")n.headPivot.rotation.set(-.1+Math.sin(u*8.4)*.09,n.facingSign*-.06,Math.sin(u*4.2)*.09);else if(f==="lookInMirror"){let G=Math.sin(a*Math.PI*1.4);n.headPivot.rotation.set(.06,-n.facingSign*(.68+G*.28),G*.08)}else if(f==="eating")n.headPivot.rotation.set(.14+Math.sin(u*5.4)*.12,0,Math.sin(u*2.7)*.08);else if(f==="slapForehead")n.headPivot.rotation.set(.18,n.facingSign*-.1,-.22+Math.sin(u*6.5)*.06);else if(f==="lapSubdue"||f==="pillarBurst"){let G=Math.sin(u*10.5)*.05;n.headPivot.rotation.set(f==="lapSubdue"?.24+G:-.1+G,0,Math.sin(u*7.2)*.04)}else if(f==="lapSubdued"){let G=Math.sin(u*13)*.14;n.headPivot.rotation.set(-.22+G,-.35+G*.5,.12)}else if(f==="hitReact"){let{recoil:G}=fi(e,"punching");n.headPivot.rotation.set(-.3*G,n.facingSign*.35*G,n.facingSign*.18*G)}else if(f==="punching"||f==="kicking")n.headPivot.rotation.set(.1,n.facingSign*-.12,0);else if(s==="laughing")n.headPivot.rotation.set(-.18+Math.abs(Math.sin(u*13.5))*.16,n.facingSign*-.06,Math.sin(u*6.8)*.11);else if(s==="angry")n.headPivot.rotation.set(.14+(t?Math.sin(u*3.2)*.05:0),n.facingSign*-.14,Math.sin(u*1.3)*.02);else if(s==="scared")n.headPivot.rotation.set(-.08,n.facingSign*-.18+Math.sin(u*1.9)*.16,Math.sin(u*1.1)*.03);else if(s==="smug")n.headPivot.rotation.set(-.08+(t?Math.sin(u*4.5)*.04:0),n.facingSign*-.08,n.facingSign*.13);else if(s==="proud")n.headPivot.rotation.set(-.07+(t?Math.sin(u*5)*.06:0),n.facingSign*(t?-.1:.06),0);else{let G=t?Math.sin(u*3.4)*.055:Math.sin(u*.9)*.012,j=s==="confused"?.16:t?Math.sin(u*1.7)*.045:0;n.headPivot.rotation.x=G,n.headPivot.rotation.z=j,n.headPivot.rotation.y=f==="walking"||f==="running"?Math.sin(u*3)*.08:n.facingSign*(t?-.14:.1)}let ve=u*.28%1>.955,W=-Math.PI*.48;f==="sleeping"||f==="praying"||f==="deskSleep"?W=.26:f==="lyingShroud"?W=s==="angry"?-.18:.28:f==="corpseSnapUp"?W=-Math.PI*.66:f==="wakingUp"&&a<.2?W=.24:f==="lapSubdue"||f==="pillarBurst"?W=-Math.PI*.64:ve?W=.15:s==="laughing"?W=.12:s==="sad"?W=-Math.PI*.28:s==="smug"?W=-.1:s==="scared"||f==="brakeStop"?W=-Math.PI*.68:(he||s==="angry")&&(W=-Math.PI*.64),n.leftEyelid.rotation.x=s==="smug"?-.06:W,n.rightEyelid.rotation.x=s==="smug"?-.16:W;let Te=.085,$=t?.014:0,ne=$,_e=0,oe=0;s==="angry"||f==="corpseSnapUp"?($=ne=-.032,_e=oe=.62):s==="scared"||f==="brakeStop"?($=ne=.062,_e=oe=-.34):he?($=ne=.054,_e=oe=-.1):s==="smug"?($=.052,ne=-.012,_e=-.2,oe=.26):s==="sad"||f==="slapForehead"?($=ne=.012,_e=oe=-.34):(s==="laughing"||s==="happy"||s==="proud")&&($=ne=.042,_e=oe=-.08),n.leftBrow.position.y=Te+$,n.rightBrow.position.y=Te+ne,n.leftBrow.rotation.z=Math.PI/2-_e,n.rightBrow.rotation.z=Math.PI/2+oe;let L=t&&i>.028,ge=L?Math.min(1,i*1.5):0,be=.5+.5*Math.sin(e*24+n.seedOffset),Ce=L?.16+ge*(.7+.3*be):.02;f==="sleeping"&&!L?Ce=.04+.14*Math.max(0,Math.sin(u*2.1)):f==="eating"&&!L?Ce=.08+.32*Math.max(0,Math.sin(u*5.2)):f==="corpseSnapUp"||s==="angry"&&t?Ce=Math.max(Ce,f==="corpseSnapUp"?.88:.52):he&&!t&&a<.16||f==="brakeStop"?Ce=Math.max(Ce,.72):s==="laughing"||f==="celebrate"?Ce=Math.max(Ce,.44+.18*Math.abs(Math.sin(u*11))):s==="proud"&&!t?Ce=Math.max(Ce,.22):s==="smug"&&!t?Ce=.08:s==="sad"&&t&&(Ce=Math.max(Ce,.12));let Ge=L?.9+.36*(1-be):s==="happy"||s==="laughing"||s==="proud"||f==="celebrate"?1.44:s==="smug"?1.24:s==="scared"||f==="brakeStop"?.74:s==="angry"||f==="corpseSnapUp"?1.22:.96;if(n.mouthCavity.scale.set(1.16*Ge,Ce*1.22,.58),n.mouthCavity.rotation.z=s==="smug"?n.facingSign*.1:0,n.upperLip.position.y=n.mouthBaseY+Ce*.028,n.lowerLip.position.y=n.mouthBaseY-Ce*.056,f==="deskSleep")n.leftShoulder.rotation.set(-1.25,0,.18),n.leftElbow.rotation.set(-1.1,0,-.5),n.rightShoulder.rotation.set(-1.25,0,-.18),n.rightElbow.rotation.set(-1.1,0,.5);else if(f==="sleeping")n.leftShoulder.rotation.set(-.2,0,.25),n.leftElbow.rotation.set(-.6,0,-.35),n.rightShoulder.rotation.set(-.2,0,-.25),n.rightElbow.rotation.set(-.6,0,.35);else if(f==="lyingShroud")n.leftShoulder.rotation.set(-.52,.24,.34),n.leftElbow.rotation.set(-.88,0,-.26),n.rightShoulder.rotation.set(-.52,-.24,-.34),n.rightElbow.rotation.set(-.88,0,.26);else if(f==="corpseSnapUp"){let G=Math.sin(u*16)*.26;n.leftShoulder.rotation.set(-1.45+G,.22,.55),n.leftElbow.rotation.set(-.62,0,-.12),n.rightShoulder.rotation.set(-1.45-G,-.22,-.55),n.rightElbow.rotation.set(-.62,0,.12)}else if(f==="wakingUp"||f==="shockedFall"){let G=Math.sin(u*14)*.22;n.leftShoulder.rotation.set(-1.38+G,.25,.62),n.leftElbow.rotation.set(-.55,0,0),n.rightShoulder.rotation.set(-1.38-G,-.25,-.62),n.rightElbow.rotation.set(-.55,0,0)}else if(f==="praying"||r&&!n.standing)n.leftShoulder.rotation.set(-.95,.25,-.42),n.leftElbow.rotation.set(-1.35,0,-.5),n.rightShoulder.rotation.set(-.95,-.25,.42),n.rightElbow.rotation.set(-1.35,0,.5);else if(f==="slapForehead")n.rightShoulder.rotation.set(-1.85,-.35,.32),n.rightElbow.rotation.set(-1.45,0,.45),n.leftShoulder.rotation.set(-.25,.2,.42),n.leftElbow.rotation.set(-.9,0,-.55);else if(f==="eating"){let G=.5+.5*Math.sin(u*5.2);n.rightShoulder.rotation.set(-.55-G*.78,-.22,.22),n.rightElbow.rotation.set(-.85-G*.72,0,.24),n.leftShoulder.rotation.set(-.32,.15,.22),n.leftElbow.rotation.set(-.85,0,-.2)}else if(f==="walking"||f==="running"){let j=Math.sin(e*(f==="running"?14:7.5))*(f==="running"?.95:.55);n.leftShoulder.rotation.set(-j,.1,.16),n.leftElbow.rotation.set(f==="running"?-1.45:-.45,0,0),n.rightShoulder.rotation.set(j,-.1,-.16),n.rightElbow.rotation.set(f==="running"?-1.45:-.45,0,0)}else if(f==="pointing"){let G=Math.sin(u*8.5)*.14;n.rightShoulder.rotation.set(-1.42+G,-.15*n.facingSign,-.22),n.rightElbow.rotation.set(-.22,0,0),n.leftShoulder.rotation.set(-.25,.18,.42),n.leftElbow.rotation.set(-.95,0,-.48)}else if(f==="punching"){let G=Math.floor(e*Ec.punching.rate),{extend:j}=fi(e,"punching"),I=G%2===0,y=I?n.rightShoulder:n.leftShoulder,k=I?n.rightElbow:n.leftElbow,Z=I?n.leftShoulder:n.rightShoulder,me=I?n.leftElbow:n.rightElbow,ce=I?-1:1;y.rotation.set(-.9-j*.68,ce*.18*(1-j),ce*-.12),k.rotation.set(-1.55*(1-j)-.08,0,0),Z.rotation.set(-1.05,-ce*.3,-ce*.3),me.rotation.set(-1.75,0,-ce*.25)}else if(f==="kicking")n.leftShoulder.rotation.set(-1,.3,.38),n.leftElbow.rotation.set(-1.7,0,.25),n.rightShoulder.rotation.set(-.95,-.3,-.38),n.rightElbow.rotation.set(-1.7,0,-.25);else if(f==="hitReact"){let{recoil:G}=fi(e,"punching"),j=Math.sin(u*15)*.18*G;n.leftShoulder.rotation.set(-.55-G*.75+j,.25,.55+G*.35),n.leftElbow.rotation.set(-.5,0,0),n.rightShoulder.rotation.set(-.55-G*.75-j,-.25,-.55-G*.35),n.rightElbow.rotation.set(-.5,0,0)}else if(f==="cutting"||c==="scissors"){let G=Math.sin(u*8)*.11;n.rightShoulder.rotation.set(-2.06+G,.1,.14),n.rightElbow.rotation.set(-.24+Math.cos(u*16)*.08,0,-.06),n.leftShoulder.rotation.set(-1.76,.18,.18),n.leftElbow.rotation.set(-.42+Math.sin(u*4.8)*.1,0,-.1)}else if(f==="combing"||c==="comb"){let G=Math.sin(u*6.5)*.24;n.rightShoulder.rotation.set(-1.82+G,.12,.18),n.rightElbow.rotation.set(-.48-G*.35,0,-.08),n.leftShoulder.rotation.set(-.4,.12,.2),n.leftElbow.rotation.set(-.85,0,-.2)}else if(f==="removingTowel"){let G=Math.sin(Math.min(1,a*1.35)*Math.PI*.82);n.leftShoulder.rotation.set(-.62-G*.22,.25,.55),n.leftElbow.rotation.set(-.72,0,-.22),n.rightShoulder.rotation.set(-.92-G*.26,-.36,-.68-G*.34),n.rightElbow.rotation.set(-.56,0,.24)}else if(f==="adjustingGlasses"){let G=Math.sin(a*Math.PI);n.rightShoulder.rotation.set(-1.72-G*.25,.18,.38),n.rightElbow.rotation.set(-1.42,0,.28),n.leftShoulder.rotation.set(-.42,.14,.22),n.leftElbow.rotation.set(-.9,0,-.22)}else if(f==="spraying"||c==="sprayBottle"){let G=Math.sin(u*14)*.12;n.rightShoulder.rotation.set(-1.58+G,.14,.18),n.rightElbow.rotation.set(-.46,0,-.1),n.leftShoulder.rotation.set(-.85,.18,.25),n.leftElbow.rotation.set(-.85,0,-.15)}else if(f==="lookInMirror"){let G=Math.sin(u*6)*.12;n.leftShoulder.rotation.set(-1.78+G,.25,.28),n.leftElbow.rotation.set(-1.55,0,-.2),n.rightShoulder.rotation.set(-1.78-G,-.25,-.28),n.rightElbow.rotation.set(-1.55,0,.2)}else if(f==="callingPhone"||c==="phone")n.rightShoulder.rotation.set(-1.08,-.22,.25),n.rightElbow.rotation.set(-1.95,0,.25),n.leftShoulder.rotation.set(-.38,.14,.2),n.leftElbow.rotation.set(-.88,0,-.22);else if(f==="showingKey"||c==="key"){let G=Math.sin(u*6.5)*.18;n.rightShoulder.rotation.set(-1.28,-.15,-.18+G),n.rightElbow.rotation.set(-.42,0,0),n.leftShoulder.rotation.set(-.32,.12,.2),n.leftElbow.rotation.set(-.85,0,-.22)}else if(f==="bangingGavel"||c==="gavel"){let G=Math.pow(Math.max(0,Math.sin(u*7.2)),3);n.rightShoulder.rotation.set(-.65-G*.85,-.15,-.18),n.rightElbow.rotation.set(-.85+G*.45,0,0),n.leftShoulder.rotation.set(-.35,.14,.22),n.leftElbow.rotation.set(-.85,0,-.22)}else if(f==="holdingMic"||c==="mic"){let G=t?Math.sin(u*5.2)*.08:0;n.rightShoulder.rotation.set(-.92+G,-.25,.28),n.rightElbow.rotation.set(-1.62,0,.22),n.leftShoulder.rotation.set(-.42,.18,.22),n.leftElbow.rotation.set(-.9,0,-.22)}else if(f==="examining"||c==="stethoscope"||c==="syringe"){let G=Math.sin(u*4.5)*.16;n.rightShoulder.rotation.set(-1.18+G,-.16,-.22),n.rightElbow.rotation.set(-.55-G*.4,0,0),n.leftShoulder.rotation.set(-.38,.15,.2),n.leftElbow.rotation.set(-.88,0,-.2)}else if(f==="stirring"||c==="ladle"){let G=Math.sin(u*7)*.26,j=Math.cos(u*7)*.18;n.rightShoulder.rotation.set(-.95+j,-.18+G,-.24),n.rightElbow.rotation.set(-.78-j*.5,0,G*.5),n.leftShoulder.rotation.set(-.35,.15,.24),n.leftElbow.rotation.set(-.88,0,-.2)}else if(f==="sipping"||c==="teacup"){let G=.5+.5*Math.sin(u*3.8);n.rightShoulder.rotation.set(-.68-G*.52,-.18,.22),n.rightElbow.rotation.set(-1.05-G*.65,0,.18),n.leftShoulder.rotation.set(-.34,.12,.2),n.leftElbow.rotation.set(-.85,0,-.22)}else if(f==="aarti"||c==="diya"){let G=Math.cos(u*3.6)*.26,j=Math.sin(u*3.6)*.28;n.rightShoulder.rotation.set(-1.15+j,-.15,-.18+G),n.rightElbow.rotation.set(-.65,0,0),n.leftShoulder.rotation.set(-.52,.2,.3),n.leftElbow.rotation.set(-1.1,0,-.35)}else if(f==="playingFlute"||c==="flute")n.rightShoulder.rotation.set(-1.15,-.28,.35),n.rightElbow.rotation.set(-1.75,0,.28),n.leftShoulder.rotation.set(-1.08,.28,-.15),n.leftElbow.rotation.set(-1.65,0,.22);else if(f==="sweeping"||c==="broom"){let G=Math.sin(u*6)*.38;n.rightShoulder.rotation.set(-.65,-.15,-.22+G),n.rightElbow.rotation.set(-.8,0,G*.4),n.leftShoulder.rotation.set(-.55,.15,.22+G*.5),n.leftElbow.rotation.set(-.85,0,0)}else if(f==="lapSubdue"){let G=Math.sin(u*7.5)*.08;n.leftShoulder.rotation.set(-1.12+G,.12,.1),n.leftElbow.rotation.set(-.75,0,-.14),n.rightShoulder.rotation.set(-1.12-G,-.12,-.1),n.rightElbow.rotation.set(-.75,0,.14)}else if(f==="lapSubdued"){let G=Math.sin(u*14.5)*.28;n.leftShoulder.rotation.set(-1.45+G,.25,.65),n.leftElbow.rotation.set(-.65,0,0),n.rightShoulder.rotation.set(-1.45-G,-.25,-.65),n.rightElbow.rotation.set(-.65,0,0)}else if(f==="pillarBurst"){let G=Math.sin(u*5.5)*.1;n.leftShoulder.rotation.set(-.85,.22,.92+G),n.leftElbow.rotation.set(-.55,0,-.18),n.rightShoulder.rotation.set(-.85,-.22,-.92-G),n.rightElbow.rotation.set(-.55,0,.18)}else if(f==="clubStrike"){let G=Math.sin(Math.min(1,a*1.45)*Math.PI);n.rightShoulder.rotation.set(-2.15+G*1.55,-.14,-.22),n.rightElbow.rotation.set(-.35,0,0),n.leftShoulder.rotation.set(-.65,.2,.35),n.leftElbow.rotation.set(-.85,0,-.22)}else if(f==="fireTrial"||f==="serpentAttack"||f==="elephantCharge"||f==="cliffRescue")if(n.isHolika&&s!=="proud"){let G=Math.sin(u*15)*.26;n.leftShoulder.rotation.set(-1.55+G,.22,.52),n.leftElbow.rotation.set(-.65,0,0),n.rightShoulder.rotation.set(-1.55-G,-.22,-.52),n.rightElbow.rotation.set(-.65,0,0)}else if(n.role==="ChildDevotee")n.leftShoulder.rotation.set(-.95,.25,-.42),n.leftElbow.rotation.set(-1.35,0,-.5),n.rightShoulder.rotation.set(-.95,-.25,.42),n.rightElbow.rotation.set(-1.35,0,.5);else{let G=Math.sin(u*7.5)*.14;n.rightShoulder.rotation.set(-1.38+G,-.15*n.facingSign,-.22),n.rightElbow.rotation.set(-.22,0,0),n.leftShoulder.rotation.set(-.28,.18,.38),n.leftElbow.rotation.set(-.9,0,-.45)}else if(f==="blessing")n.rightShoulder.rotation.set(-1.35,-.14,-.16),n.rightElbow.rotation.set(-1.05,0,.14),n.leftShoulder.rotation.set(-.32,.12,.18),n.leftElbow.rotation.set(-.85,0,-.2);else if(f==="dancing"||f==="adaab"||f==="sufiSpin"){let j=Hd(u,M?"viralBounce":"sufiKathak",f,n.facingSign<0,0);n.leftShoulder.rotation.set(j.leftShoulder[0],j.leftShoulder[1],j.leftShoulder[2]),n.leftElbow.rotation.set(j.leftElbow[0],j.leftElbow[1],j.leftElbow[2]),n.rightShoulder.rotation.set(j.rightShoulder[0],j.rightShoulder[1],j.rightShoulder[2]),n.rightElbow.rotation.set(j.rightElbow[0],j.rightElbow[1],j.rightElbow[2]),n.torsoGroup.rotation.y+=(j.torsoRotY-n.torsoGroup.rotation.y)*.35,n.headPivot.rotation.z+=(j.headRotZ-n.headPivot.rotation.z)*.35}else if(f==="celebrate"){let G=Math.sin(u*9)*.3;n.leftShoulder.rotation.set(-2.42+G,.18,.3),n.leftElbow.rotation.set(-.38,0,-.1),n.rightShoulder.rotation.set(-2.42-G,-.18,-.3),n.rightElbow.rotation.set(-.38,0,.1)}else if(f==="brakeStop"){let G=Math.sin(u*22)*.07;n.leftShoulder.rotation.set(-1.32+G,.18,.26),n.leftElbow.rotation.set(-.26,0,-.12),n.rightShoulder.rotation.set(-1.32-G,-.18,-.26),n.rightElbow.rotation.set(-.26,0,.12)}else if(f==="jumping"){let G=Math.sin(u*8.5)*.48;n.leftShoulder.rotation.set(-1.4+G,.2,.48),n.leftElbow.rotation.set(-.6,0,.2),n.rightShoulder.rotation.set(-1.4-G,-.2,-.48),n.rightElbow.rotation.set(-.6,0,-.2)}else if(t)if(s==="surprised"||s==="scared"){let G=s==="scared"?Math.sin(u*19)*.12:0;n.leftShoulder.rotation.set(-1.3+G,.2,.55),n.leftElbow.rotation.set(-.65,0,0),n.rightShoulder.rotation.set(-1.35-G,-.2,-.55),n.rightElbow.rotation.set(-.65,0,0)}else if(s==="angry"){let G=Math.sin(u*16)*.26;n.leftShoulder.rotation.set(-1.25+G,.25,.38),n.leftElbow.rotation.set(-1.28,0,-.24),n.rightShoulder.rotation.set(-1.25-G,-.25,-.38),n.rightElbow.rotation.set(-1.28,0,.24)}else if(s==="laughing"){let G=Math.sin(u*14)*.24;n.leftShoulder.rotation.set(-1.05+G*.5,.22,.32),n.leftElbow.rotation.set(-.52,0,-.12),n.rightShoulder.rotation.set(-.58+G,-.22,-.28),n.rightElbow.rotation.set(-1.25-G*.4,0,-.32)}else if(s==="smug")n.leftShoulder.rotation.set(-.48,.22,-.25),n.leftElbow.rotation.set(-1.28,0,-.45),n.rightShoulder.rotation.set(-.92+Math.sin(u*4.2)*.16,-.18,-.28),n.rightElbow.rotation.set(-.85,0,.12);else if(s==="proud")n.leftShoulder.rotation.set(-.42,.22,.36),n.leftElbow.rotation.set(-1.05,0,-.45),n.rightShoulder.rotation.set(-1.22+Math.sin(u*5)*.15,-.18,-.3),n.rightElbow.rotation.set(-.62,0,.18);else{let G=Math.sin(u*4.8)*.32,j=Math.cos(u*3.9)*.24;n.rightShoulder.rotation.set(-.85+G,-.2,-.26),n.rightElbow.rotation.set(-.95+j,0,0),n.leftShoulder.rotation.set(-.42+j*.4,.15,.18),n.leftElbow.rotation.set(-.85,0,-.15)}else if(s==="scared"||s==="surprised"){let G=Math.sin(u*18)*.08;n.leftShoulder.rotation.set(-.95+G,.2,.38),n.leftElbow.rotation.set(-1.12,0,-.18),n.rightShoulder.rotation.set(-.95-G,-.2,-.38),n.rightElbow.rotation.set(-1.12,0,.18)}else s==="angry"?(n.leftShoulder.rotation.set(-.42,.2,.42),n.leftElbow.rotation.set(-1.08,0,-.46),n.rightShoulder.rotation.set(-.42,-.2,-.42),n.rightElbow.rotation.set(-1.08,0,.46)):s==="smug"?(n.leftShoulder.rotation.set(-.48,.24,-.32),n.leftElbow.rotation.set(-1.35,0,-.52),n.rightShoulder.rotation.set(-.48,-.24,.32),n.rightElbow.rotation.set(-1.35,0,.52)):s==="sad"?(n.leftShoulder.rotation.set(-.18,.06,.14),n.leftElbow.rotation.set(-.55,0,-.15),n.rightShoulder.rotation.set(-.18,-.06,-.14),n.rightElbow.rotation.set(-.55,0,.15)):(n.leftShoulder.rotation.set(-.32,.12,.18),n.leftElbow.rotation.set(-.85,0,-.25),n.rightShoulder.rotation.set(-.32,-.12,-.18),n.rightElbow.rotation.set(-.85,0,.25));if(te){let G=n.auraRing.material,j=n.auraDisc.material;G.opacity=t?.55+.15*Math.sin(u*5):.18,j.opacity=t?.22:.06;let I=t?1.08+.06*Math.sin(u*4.5):.92;n.auraRing.scale.setScalar(I)}if(n.haloGroup&&n.haloMaterial&&(n.haloGroup.visible=n.hasFloorAura!==!1,n.haloGroup.rotation.z=e*.45,n.haloMaterial.opacity=n.role==="Divine"?.72:t?.42:.18),n.pedestalGlow){let G=n.pedestalGlow.material;G.opacity=t?.48:.22}if(n.chakraWheel&&(n.chakraWheel.rotation.z=e*(f==="lapSubdue"||f==="pillarBurst"?6.5:2.8)),n.lowerJawPivot){let G=f==="lapSubdue"||f==="pillarBurst"?Math.max(.26,Ce*.42):Ce*.36;n.lowerJawPivot.rotation.x=G}n.pattaEnds&&n.pattaEnds.length>0&&n.pattaEnds.forEach((G,j)=>{if(f==="lapSubdued"){G.visible=!1;return}G.visible=!0;let I=j===0?-1:1,y=f==="pillarBurst"||f==="lapSubdue"?.14:.05;G.rotation.z=I*(.14+Math.sin(u*3.4+j)*y),G.rotation.x=Math.cos(u*2.8+j)*y*.7})}var Cd=(n,e,t)=>n+(e-n)*t,Ad=n=>{let e=Math.max(0,Math.min(1,n));return e*e*(3-2*e)};function Hd(n,e,t="dancing",i=!1,s=0){let r=i?-1:1;if(e==="viralBounce"){let u=Math.abs(Math.sin(n*7.2)),f=Math.sin(n*3.6);return{hipOffsetX:f*.14*r,liftY:Math.pow(u,2.4)*.06,bodyRotY:Math.sin(n*1.8)*.24*r,bodyRotZ:f*.08*r,torsoRotX:.06+u*.06,torsoRotY:-f*.14*r,torsoRotZ:-f*.07*r,headRotZ:f*.1*r,leftHipX:-u*.24+f*.16,rightHipX:-u*.24-f*.16,leftKneeX:u*.44,rightKneeX:u*.44,leftShoulder:[-.95+f*.55,.22*r,.52*r],leftElbow:[-.85+u*.35,0,.22*r],rightShoulder:[-.95-f*.55,-.22*r,-.52*r],rightElbow:[-.85+u*.35,0,-.22*r]}}let o=e==="bhangra"?1.32:.92,a=n*o%4,l=t==="adaab"?0:t==="sufiSpin"?3:Math.floor(a),c=t==="dancing"?a-Math.floor(a):n*o%1,h=s>0?Math.pow(1-s,2)*.16:Math.abs(Math.sin(n*Math.PI*o*2))*.14,d=Math.sin(c*Math.PI*2);if(l===0){let u=Ad(Math.sin(c*Math.PI));return{hipOffsetX:-.09*r*u,liftY:0,bodyRotY:.16*r*u,bodyRotZ:.04*r*u,torsoRotX:.09*u,torsoRotY:-.12*r*u,torsoRotZ:-.07*r*u,headRotZ:.1*r*u,leftHipX:-.14-h*.25,rightHipX:-.06-h*.15,leftKneeX:.24+h*.55,rightKneeX:.12+h*.35,leftShoulder:[-.78*u-.24,.28*r,(.42+.18*u)*r],leftElbow:[-.48-.28*u,0,-.18*r],rightShoulder:[Cd(-.45,-1.42,u),-.32*r,(-.36-.16*u)*r],rightElbow:[Cd(-.55,-1.28,u),0,.24*u*r]}}if(l===1){let u=Math.sin(c*Math.PI*2);return{hipOffsetX:u*.15*r,liftY:0,bodyRotY:u*.22*r,bodyRotZ:u*.05*r,torsoRotX:.05,torsoRotY:-u*.22*r,torsoRotZ:-u*.09*r,headRotZ:u*.14*r,leftHipX:-.16+Math.max(0,u)*.18,rightHipX:-.16+Math.max(0,-u)*.18,leftKneeX:.26+Math.abs(u)*.24+h,rightKneeX:.26+Math.abs(u)*.24+h,leftShoulder:[-1.18+u*.52,.32*r,(.58+u*.32)*r],leftElbow:[-.72+Math.cos(c*Math.PI*2)*.35,0,.26*r],rightShoulder:[-1.18-u*.52,-.32*r,(-.58+u*.32)*r],rightElbow:[-.72-Math.cos(c*Math.PI*2)*.35,0,-.26*r]}}if(l===2){let u=d,f=e==="bhangra"?.35:0;return{hipOffsetX:u*.16*r,liftY:e==="bhangra"?Math.max(0,Math.abs(u)-.6)*.12:0,bodyRotY:u*.2*r,bodyRotZ:u*.06*r,torsoRotX:.08+h*.25,torsoRotY:-u*.18*r,torsoRotZ:-u*.07*r,headRotZ:u*.11*r,leftHipX:-.12+u*.28,rightHipX:-.12-u*.28,leftKneeX:.2+Math.max(0,-u)*.48+h,rightKneeX:.2+Math.max(0,u)*.48+h,leftShoulder:[-1.45-f+u*.38,.24*r,(.64+u*.24)*r],leftElbow:[-.88+u*.24,0,.18*r],rightShoulder:[-1.05-f-u*.42,-.24*r,(-.52+u*.24)*r],rightElbow:[-.88-u*.24,0,-.18*r]}}let m=Ad(c),p=Math.sin(m*Math.PI);return{hipOffsetX:Math.sin(m*Math.PI)*.08*r,liftY:e==="bhangra"?p*.08:0,bodyRotY:m*Math.PI*2*r,bodyRotZ:.04*r*p,torsoRotX:-.05*p,torsoRotY:0,torsoRotZ:0,headRotZ:-.08*r*p,leftHipX:-.12,rightHipX:-.12,leftKneeX:.22+h*.4,rightKneeX:.22+h*.4,leftShoulder:[-1.55-.35*p,.28*r,(.68+.32*p)*r],leftElbow:[-.42-.22*p,0,.24*r],rightShoulder:[-1.55-.35*p,-.28*r,(-.68-.32*p)*r],rightElbow:[-.42-.22*p,0,-.24*r]}}function kE(n,e=0){let t=zE(n);n.bodyPivot.position.y=0,n.bodyPivot.updateMatrixWorld(!0);let i=1/0;for(let r of[t.left,t.right])r&&(r.getWorldPosition(yc),n.root.worldToLocal(yc),i=Math.min(i,yc.y));let s=Number.isFinite(i)?Math.max(-.55,Math.min(.45,-i)):0;n.bodyPivot.position.y=s+Math.max(0,Math.min(.6,e))}var Gx=new D(0,-1,0),Ux=new D(0,1,0),OE=new D(1,0,0),Fx=new Zt,Nx=new Zt().setFromAxisAngle(OE,-.3),kx=new Zt().setFromEuler(new gn(-.1,0,-.18)),Ox=new Zt().setFromEuler(new gn(-.1,0,.18)),zx=new Zt().setFromEuler(new gn(-.25,0,0)),Vx=new Zt,Wx=new Zt,Xx=new Zt,Yx=new Zt,qx=new Zt,Zx=new Zt,Jx=new D,Kx=new D,$x=new D,Qx=new D,jx=new D,yc=new D,eT=new bt,Pd=new WeakMap;function zE(n){let e=Pd.get(n);if(!e){let t=(i,s)=>{let r=s??i;if(!r)return null;let o=new Xt;return o.position.set(0,s?-.323:-.39,.04),r.add(o),o};e={left:t(n.leftHip,n.leftKnee),right:t(n.rightHip,n.rightKnee)},Pd.set(n,e)}return e}function Dd(n){let e=n.width/n.height,t=n.height>n.width,i=t?37:36,s=new Wt(i,e,.1,100),r=t?4.65:4.8,o=t?1.24:1.05,a=t?1.04:.92;return s.position.set(0,o,r),s.lookAt(0,a,0),{camera:s,currentPos:new D(0,o,r),currentLook:new D(0,a,0),baseFov:i}}function Ld(n,e,t,i,s,r,o,a,l,c="auto",h="none",d=!1,m=.5,p=1.38,u="Auto",f,M){let E=e.height>e.width,_=u==="PalaceCourt",T=_?E?5.95:5.45:E?4.65:4.8,x=_?E?1.32:1.18:E?1.24:1.05,v=_?E?1.04:.96:E?1.04:.92;if(e.stageLayout?.templateBackdrop&&!e.sceneBlueprint&&u!=="Classroom"){n.camera.position.set(0,x,T),n.camera.lookAt(0,v,0);return}let b=(r+o)*.45,R=x,C=T,S=(r+o)*.48,w=v,H=0,B=(r+o)*.5;if(!e.enableDynamicCamera||l){let he=l?Math.min(1,t/2.6)*.45:0;C=T-he,R=x+(l?(1-Math.min(1,t/2.6))*.25:0)}else i>.88?(C=T+.35,R=x+.12):s==="Left"?(b=B*.72+r*.28,C=T*.92,R=x+.03,S=B*.65+r*.35,w=v+.05):s==="Right"&&(b=B*.72+o*.28,C=T*.92,R=x+.03,S=B*.65+o*.35,w=v+.05);let U=!!e.isComedyMode,F=Math.sin(t*.35)*.006,z=Math.cos(t*.28)*.004,V=0;if(a==="surprised"||a==="angry"){let he=U&&c==="auto"&&!l&&s!=="Narrator"&&h!=="cutting"&&h!=="lookInMirror";if(C*=U?a==="angry"&&he?.66:.72:.93,U){let fe=s==="Left"?r:s==="Right"?o:B;he&&a==="angry"?(b=B*.4+fe*.6,S=B*.25+fe*.75,w=Math.max(E?1.08:1.18,p*.94)):(b=B*.65+fe*.35,S=B*.55+fe*.45,w=E?1.08:1.18),R=E?1.24:1.25}}else U&&a==="laughing"&&(C*=.82);let te=h==="lapSubdue"||h==="lapSubdued"||h==="pillarBurst",O=h==="serpentAttack"||h==="elephantCharge"||h==="fireTrial"||h==="cliffRescue";(_||O)&&!te&&(C=Math.max(C,E?5.65:5.05),R=Math.max(R,x),w=Math.min(w,1.04),O&&(b=0,S=0));let Q=!!e.stageLayout?.templateBackdrop;if(!Q&&!l&&(!_&&!O||te)){let he=s==="Left"?r:s==="Right"?o:(r+o)*.5;if(h==="corpseSnapUp"){let fe=Math.max(0,1-Math.min(1,m/.28));b=0,R=Math.max(E?1.18:1.06,p*.96),C=(E?2.48:2.32)-fe*.24,S=0,w=Math.max(.88,p*.88),V+=Math.sin(t*28)*.024*fe,F+=Math.cos(t*42)*.026*fe,z+=Math.sin(t*36)*.02*fe}else if(U&&u==="LivingRoom"&&h.startsWith("hazard"))b=B*.12,R=E?1.8:1.62,C=E?5.35:4.25,S=B*.12,w=E?1.18:1.04;else if(U&&u==="LivingRoom"&&E&&(c==="twoShot"||c==="wideEstablishing"))b=B*.12,R=1.66,C=5.1,S=B*.12,w=1.06;else if(te)b=0,R=E?1.16:1.04,C=E?5.2:4.45,S=0,w=1.06;else if(c==="closeUpSpeaker"&&s!=="Narrator"){let fe=u==="Temple"||u==="RiverGhat"||u==="PalaceCourt";b=fe?he*.65:he,R=fe?1.16:Math.max(E?1.08:.92,p*.98),C=fe?E?3.25:3.15:E?2.68:2.55,S=fe?he*.55:he,w=fe?.92:Math.max(.76,p*.88)}else if(c==="crashPunch"&&s!=="Narrator"){let fe=Math.max(0,1-Math.min(1,m/.28));b=he,R=Math.max(E?1.08:.92,p*.98),C=(E?2.48:2.35)-fe*.28,S=he,w=Math.max(.78,p*.88),V+=Math.sin(t*28)*.025*fe,F+=Math.cos(t*42)*.028*fe,z+=Math.sin(t*36)*.022*fe}else if(c==="twoShot")b=B,R=E?1.2:1.18,C=E?3.35:3.05,S=B,w=E?1.05:1;else if(c==="reactionZoom"){let fe=he*.65+B*.35;b=fe*.9,R=E?1.22:1.26,C=E?2.85:2.45,S=fe,w=Math.max(E?1.06:1.14,p*.94)}else if(c==="wideEstablishing")b=(r+o)*.25,R=E?1.32:1.44,C=E?4.85:4.45,S=(r+o)*.35,w=E?1.02:.92;else if(c==="lowDramatic")b=he*.45,R=E?.92:.68,C=E?2.85:2.95,S=he*.8,w=Math.max(1.12,p*.9);else if(c==="overShoulder"&&s!=="Narrator"){let fe=s==="Left"?o:r;b=E?(r+o)*.45:fe*.9,R=E?1.24:1.38,C=E?3.25:2.75,S=E?he*.68+fe*.32:he,w=Math.max(E?1.04:.9,p*.92)}(h==="walking"||h==="running")&&(b=he*.65,S=he*.85)}if(l&&U&&u==="LivingRoom"&&E&&(b=0,R=1.62,C=5.15,S=0,w=1.04),f){let he=f,fe=M??{x:he.x,y:he.y,z:he.z+2.2,rotY:he.rotY+Math.PI},J=Math.sin(he.rotY),ue=Math.cos(he.rotY),pe=Math.max(.85,he.y+p-.08);if(c==="closeUpSpeaker"||c==="crashPunch"||c==="reactionZoom"){let ve=c==="crashPunch"?1.35:1.62;b=he.x+J*ve,R=pe+.02,C=he.z+ue*ve,S=he.x,w=pe-.04,H=he.z}else if(c==="lowDramatic")b=he.x+J*1.78+.22,R=Math.max(.62,pe-.62),C=he.z+ue*1.78,S=he.x,w=pe+.04,H=he.z;else if(c==="overShoulder"){let ve=Math.sin(fe.rotY),W=Math.cos(fe.rotY),Te=Math.cos(fe.rotY),$=-Math.sin(fe.rotY);b=fe.x-ve*.92+Te*.85,R=Math.max(1.42,fe.y+1.46),C=fe.z-W*.92+$*.85,S=he.x*.85+fe.x*.15,w=pe*.88,H=he.z*.88+fe.z*.12}else if(c==="twoShot"){let ve=(he.x+fe.x)*.5,W=(he.z+fe.z)*.5;b=ve+2.25,R=1.48,C=W+2.35,S=ve,w=.98,H=W}else b=.35,R=1.85,C=3.55,S=-.15,w=1.05,H=-1.15}let le=new D(b+F,R+z,C),Se=new D(S,w,H);if(e.isSeamlessLoop){let he=new D(0,x,T),fe=new D(0,v,0);if(i>.86){let J=Math.min(1,(i-.86)/.14);le.lerp(he,J),Se.lerp(fe,J),V*=1-J}else if(i<.06){let J=1-i/.06;le.lerp(he,J),Se.lerp(fe,J),V*=1-J}}if(d&&!Q&&(U||c==="crashPunch"||c==="closeUpSpeaker"))n.currentPos.lerp(le,.94),n.currentLook.lerp(Se,.94);else{let fe=1-Math.exp(-(U?13:c==="wideEstablishing"?4.2:6.4)/Math.max(1,e.fps));n.currentPos.lerp(le,fe),n.currentLook.lerp(Se,fe)}n.camera.position.copy(n.currentPos),n.camera.lookAt(n.currentLook),n.camera.rotation.z+=V}function Gd(n,e){return e<1?[n,n*1.3,n*1.6,n*1.9]:[n]}function Ud(n){return{plan:null}}var Na=new xr,Hr=new Xn,ka=new D,wn=new Wt,wc=new Si,Bd=new bt,ss=new D(0,1,0);function VE(n,e){let t=n;for(;t;){if(t===e)return!0;t=t.parent}return!1}function WE(n){let e=n;for(;e;){if(!e.visible)return!1;e=e.parent}return!0}function _c(n){if(n.headPivot.updateWorldMatrix(!0,!0),Hr.makeEmpty(),n.headPivot.traverseVisible(i=>{let s=i;if(!s.isMesh||!s.geometry)return;s.geometry.boundingBox||s.geometry.computeBoundingBox();let r=s.geometry.boundingBox.clone().applyMatrix4(s.matrixWorld);[r.min.x,r.min.y,r.min.z,r.max.x,r.max.y,r.max.z].every(Number.isFinite)&&Hr.union(r)}),Hr.isEmpty())return{rig:n,center:n.headPivot.getWorldPosition(new D),radius:.28};let e=Hr.getCenter(new D);Hr.getSize(ka);let t=Math.max(.12,Math.min(.6,Math.max(ka.x,ka.y,ka.z)*.5));return{rig:n,center:e,radius:t}}function Fd(n){return n.root.rotation.y+n.bodyPivot.rotation.y}function Oa(n){let e=Fd(n);return new D(Math.sin(e),0,Math.cos(e))}function XE(n,e){return Math.abs(n.x)<e.halfWidth-.25&&Math.abs(n.z)<e.halfDepth-.25&&n.y>.35&&n.y<e.height-.15}function YE(n,e,t,i,s){let r=t.clone().sub(e),o=r.length();if(o<.001)return!0;r.divideScalar(o),Na.set(e,r),Na.near=.05,Na.far=Math.max(.1,o-i);for(let a of Na.intersectObjects(n.children,!0)){let l=a.object;if(l.isPoints||l.isSprite||!WE(l))continue;let c=l.material,h=Array.isArray(c)?c[0]:c;if(!(h&&h.transparent&&(h.opacity??1)<.5)&&!s.some(d=>VE(l,d)))return!1}return!0}function qE(n,e,t,i){let s=t.radius;return[t.center,t.center.clone().addScaledVector(ss,s*.55),t.center.clone().addScaledVector(ss,-s*.85)].every(o=>YE(n,e,o,s*.45,i))}function Ir(n,e,t,i,s,r,o={}){if(!XE(e,n.room))return null;let a=o.allowNear??[],c=[...i.map(p=>p.rig.root),...a.map(p=>p.root)];wn.fov=r,wn.aspect=n.aspect,wn.near=.05,wn.far=60,wn.position.copy(e),wn.up.copy(ss),wn.lookAt(t),wn.updateMatrixWorld(!0),wn.updateProjectionMatrix(),Bd.multiplyMatrices(wn.projectionMatrix,wn.matrixWorldInverse),wc.setFromProjectionMatrix(Bd);let h=0,d=1/0,m=Math.tan(Gs.degToRad(r*.5));for(let p of i){if(!wc.containsPoint(p.center))return null;if(o.wholeInFrame){let E=p.center.clone().project(wn),_=p.radius/Math.max(.001,e.distanceTo(p.center))/m;if(Math.abs(E.x)+_*1.2/n.aspect>.95||Math.abs(E.y)+_>.95)return null}let u=e.clone().sub(p.center),f=u.length();if(o.maxElevation!==void 0){let E=Math.hypot(u.x,u.z);if(Math.atan2(u.y,Math.max(.001,E))>o.maxElevation)return null}d=Math.min(d,f),u.y=0,u.normalize();let M=Oa(p.rig).dot(u);if(M<(o.minFacing??.15)||(h+=M,!qE(n.scene,e,p,c)))return null}for(let p of s){if(i.some(f=>f.rig===p.rig)||a.includes(p.rig))continue;let u=e.distanceTo(p.center);if(o.relaxed?.includes(p.rig)){if(u<p.radius*2.8)return null;continue}if(u<p.radius*(o.master?4.5:3.6))return null;if(!o.master&&wc.intersectsSphere(new Yn(p.center,p.radius))){if(u<d*.8)return null;if(u<d*(o.foreground??.8)){let f=Math.tan(Gs.degToRad(r*.5)),M=p.center.clone().project(wn),E=p.radius/u/f;if(Math.abs(M.x)+E/n.aspect>.96||Math.abs(M.y)+E>.96)return null;for(let _ of i){let T=_.center.clone().project(wn),x=_.radius/e.distanceTo(_.center)/f,v=(M.x-T.x)*n.aspect,b=M.y-T.y;if(Math.hypot(v,b)<(E+x)*.9)return null}}}}return h/Math.max(1,i.length)}function Pr(n,e,t,i,s,r){let o=e.radius,a=Math.tan(Gs.degToRad(r*.5))*Math.min(1,n.aspect),l=i*o/a,c=Fd(e.rig),h=new D(0,-o*.35,0),d=e.center.clone().add(h),m=[.22,-.22,.45,-.45,0,.7,-.7,.95,-.95],p=[1,.86,1.15,.74,.62],u=[0,o*.5,o*1.1,o*1.9,o*3];for(let f of u)for(let M of p)for(let E of m){let _=c+E,T=l*M,x=new D(d.x+Math.sin(_)*T,d.y+o*s+f,d.z+Math.cos(_)*T);if(Ir(n,x,d,[e],t,r,{minFacing:.3,foreground:1.08,maxElevation:.42,relaxed:n.listener?[n.listener]:[]})!==null)return{offset:x.sub(e.center),lookOffset:h,pushIn:.05,punch:!1}}return null}function Nd(n,e,t,i,s){let r=e.center.clone().add(t.center).multiplyScalar(.5),o=new D(t.center.x-e.center.x,0,t.center.z-e.center.z),a=o.length(),l=a>.001?new D(-o.z,0,o.x).divideScalar(a):Oa(e.rig);l.dot(Oa(e.rig))+l.dot(Oa(t.rig))<0&&l.negate();let c=Math.max(e.radius,t.radius),h=r.clone().addScaledVector(ss,-c*.6);for(let d of Gd(s,n.aspect)){let m=Math.tan(Gs.degToRad(d*.5)),p=m*n.aspect,u=Math.max((a*.5+c*2.4)/p,(Math.abs(e.center.y-t.center.y)*.5+c*2.6)/m),f=null;for(let M of[0,.25,-.25,.5,-.5,.75,-.75]){for(let E of[1,1.15,.9])for(let _ of[c*.5,c*1.6,c*2.8]){let T=l.clone().applyAxisAngle(ss,M),x=h.clone().addScaledVector(T,u*E);x.y+=_;let v=Ir(n,x,h,[e,t],i,d,{minFacing:-.05,wholeInFrame:!0});if(v===null)continue;let b=v-Math.abs(M)*.2;(!f||b>f.score)&&(f={pos:x,score:b})}if(f&&f.score>.5)break}if(f)return{offset:f.pos.sub(e.center),lookOffset:h.clone().sub(e.center),pushIn:.03,punch:!1,fov:d===s?void 0:d}}return null}function ZE(n,e,t,i,s){let r=t.center.clone().sub(e.center);if(r.y=0,r.lengthSq()<1e-4)return null;r.normalize();let o=new D(r.z,0,-r.x),a=e.center.clone().addScaledVector(ss,-e.radius*.3);for(let l of[1,-1])for(let c of[2.8,3.4]){let h=t.center.clone().addScaledVector(r,t.radius*c).addScaledVector(o,l*t.radius*1.6);if(h.y+=t.radius*.6,Ir(n,h,a,[e],i,s,{allowNear:[t.rig],minFacing:.2})!==null)return{offset:h.sub(e.center),lookOffset:a.sub(e.center),pushIn:.02,punch:!1}}return null}function JE(n,e,t,i){let{room:s}=n,r=s.height-.45,o=s.halfWidth-.5,a=s.halfDepth-.5,l=[new D(o,r,a),new D(-o,r,a),new D(.6,r,a),new D(o,r,-a),new D(-o,r,-a),new D(-.6,r,-a+.2),new D(o,r-.4,0),new D(-o,r-.4,0)],c=t.reduce((m,p)=>m.add(p.center),new D).divideScalar(Math.max(1,t.length)),h=null,d=n.listener?t.find(m=>m.rig===n.listener):void 0;if(d){let m=e.center.clone().add(d.center).multiplyScalar(.5);for(let p of Gd(i,n.aspect)){for(let u of l){let f=m.clone().multiplyScalar(.6).add(c.clone().multiplyScalar(.4));f.y=Math.min(e.center.y,1.05);let M=Ir(n,u,f,[e,d],t,p,{minFacing:0,master:!0,wholeInFrame:!0});M!==null&&(!h||M>h.score)&&(h={pos:u,look:f,score:M,lens:p})}if(h)break}if(!h){let p=Nd(n,e,d,t,i);if(p)return p}}if(!h)for(let m of l){let p=e.center.clone().multiplyScalar(.6).add(c.clone().multiplyScalar(.4));p.y=Math.min(e.center.y,1.05);let u=Ir(n,m,p,[e],t,i,{minFacing:.2,master:!0});u!==null&&(!h||u>h.score)&&(h={pos:m,look:p,score:u,lens:i})}if(!h){let m=l[0],p=e.center.clone();p.y=1,h={pos:m,look:p,score:0,lens:i}}return{offset:new D,lookOffset:new D,fixedPos:h.pos,fixedLook:h.look,pushIn:.025,punch:!1,fov:h.lens===i?void 0:h.lens}}function kd(n,e,t,i){let s=n.baseFov;i.scene.updateMatrixWorld(!0);let r=_c(i.speaker),o=i.shot||"auto";if(i.cut||!e.plan){let m=i.everyone.filter(f=>f.root.visible).map(_c),p=i.listener?_c(i.listener):void 0,u=null;o==="closeUpSpeaker"?u=Pr(i,r,m,1.6,.1,s):o==="reactionZoom"?u=Pr(i,r,m,1.3,.05,s):o==="crashPunch"?(u=Pr(i,r,m,1.4,.05,s),u&&(u.punch=!0)):o==="lowDramatic"?u=Pr(i,r,m,1.9,-1.2,s):o==="twoShot"&&p?u=Nd(i,r,p,m,s):o==="overShoulder"&&p&&(u=ZE(i,r,p,m,s)),!u&&o!=="wideEstablishing"&&o!=="auto"&&(u=Pr(i,r,m,2.2,.3,s)),e.plan=u??JE(i,r,m,s)}let a=e.plan,l,c;a.fixedPos&&a.fixedLook?(l=a.fixedPos.clone(),c=a.fixedLook.clone()):(l=r.center.clone().add(a.offset),c=r.center.clone().add(a.lookOffset));let h=m=>m*m*(3-2*m),d=a.pushIn*h(Math.max(0,Math.min(1,i.turnLocal)));if(a.punch){let m=Math.min(1,i.turnLocal/.2);d=-.25+.31*(1-Math.pow(1-m,3))}if(l.lerp(c,d),i.cut)n.currentPos.copy(l),n.currentLook.copy(c);else{let m=1-Math.exp(-2.2/Math.max(1,t.fps));n.currentPos.lerp(l,m),n.currentLook.lerp(c,m)}n.camera.fov=a.fov??s,n.camera.updateProjectionMatrix(),n.camera.position.copy(n.currentPos),n.camera.up.copy(ss),n.camera.lookAt(n.currentLook)}var Dr=class n extends g{constructor(e,t={}){super(e),this.isReflector=!0,this.type="Reflector",this.forceUpdate=!1,this.camera=new Wt;let i=this,s=t.color!==void 0?new ke(t.color):new ke(8355711),r=t.textureWidth||512,o=t.textureHeight||512,a=t.clipBias||0,l=t.shader||n.ReflectorShader,c=t.multisample!==void 0?t.multisample:4,h=new Hn,d=new D,m=new D,p=new D,u=new bt,f=new D(0,0,-1),M=new Pt,E=new D,_=new D,T=new Pt,x=new bt,v=this.camera,b=new Pn(r,o,{samples:c,type:Pi}),R=new an({name:l.name!==void 0?l.name:"unspecified",uniforms:Aa.clone(l.uniforms),fragmentShader:l.fragmentShader,vertexShader:l.vertexShader});R.uniforms.tDiffuse.value=b.texture,R.uniforms.color.value=s,R.uniforms.textureMatrix.value=x,this.material=R,this.onBeforeRender=function(C,S,w){if(m.setFromMatrixPosition(i.matrixWorld),p.setFromMatrixPosition(w.matrixWorld),u.extractRotation(i.matrixWorld),d.set(0,0,1),d.applyMatrix4(u),E.subVectors(m,p),E.dot(d)>0===!0&&this.forceUpdate===!1)return;E.reflect(d).negate(),E.add(m),u.extractRotation(w.matrixWorld),f.set(0,0,-1),f.applyMatrix4(u),f.add(p),_.subVectors(m,f),_.reflect(d).negate(),_.add(m),v.position.copy(E),v.up.set(0,1,0),v.up.applyMatrix4(u),v.up.reflect(d),v.lookAt(_),v.far=w.far,v.updateMatrixWorld(),v.projectionMatrix.copy(w.projectionMatrix),x.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),x.multiply(v.projectionMatrix),x.multiply(v.matrixWorldInverse),x.multiply(i.matrixWorld),h.setFromNormalAndCoplanarPoint(d,m),h.applyMatrix4(v.matrixWorldInverse),M.set(h.normal.x,h.normal.y,h.normal.z,h.constant);let B=v.projectionMatrix;T.x=(Math.sign(M.x)+B.elements[8])/B.elements[0],T.y=(Math.sign(M.y)+B.elements[9])/B.elements[5],T.z=-1,T.w=(1+B.elements[10])/B.elements[14],M.multiplyScalar(2/M.dot(T)),B.elements[2]=M.x,B.elements[6]=M.y,B.elements[10]=M.z+1-a,B.elements[14]=M.w,i.visible=!1;let U=C.getRenderTarget(),F=C.xr.enabled,z=C.shadowMap.autoUpdate;C.xr.enabled=!1,C.shadowMap.autoUpdate=!1,C.setRenderTarget(b),C.state.buffers.depth.setMask(!0),C.autoClear===!1&&C.clear(),C.render(S,v),C.xr.enabled=F,C.shadowMap.autoUpdate=z,C.setRenderTarget(U);let V=w.viewport;V!==void 0&&C.state.viewport(V),i.visible=!0,this.forceUpdate=!1},this.getRenderTarget=function(){return b},this.dispose=function(){b.dispose(),i.material.dispose()}}};Dr.ReflectorShader={name:"ReflectorShader",uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`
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

		}`};function KE(n){let e=document.createElement("canvas");e.width=256,e.height=256;let t=e.getContext("2d");t.fillStyle=n,t.fillRect(0,0,256,256);for(let s=0;s<420;s++)t.fillStyle=s%2===0?"rgba(255,255,255,0.08)":"rgba(0,0,0,0.08)",t.fillRect(s*73%256,s*137%256,3,3);t.strokeStyle="rgba(0,0,0,0.16)",t.lineWidth=3;for(let s=0;s<=256;s+=64)t.beginPath(),t.moveTo(s,0),t.lineTo(s,256),t.stroke(),t.beginPath(),t.moveTo(0,s),t.lineTo(256,s),t.stroke();let i=new ln(e);return i.wrapS=li,i.wrapT=li,i.repeat.set(5,5),i.colorSpace=Gt,i}function $E(n="#9a6234"){let e=document.createElement("canvas");e.width=256,e.height=256;let t=e.getContext("2d");t.fillStyle=n,t.fillRect(0,0,256,256);for(let s=0;s<256;s+=4)t.fillStyle=s%8===0?"rgba(60,30,10,0.12)":"rgba(255,220,175,0.06)",t.fillRect(0,s,256,2);let i=new ln(e);return i.wrapS=li,i.wrapT=li,i.colorSpace=Gt,i}function QE(){let n=document.createElement("canvas");n.width=256,n.height=256;let e=n.getContext("2d");e.fillStyle="#f8fafc",e.beginPath(),e.arc(128,128,122,0,Math.PI*2),e.fill(),e.strokeStyle="#334155",e.lineWidth=8,e.stroke(),e.fillStyle="#0f172a",e.font="bold 24px sans-serif",e.textAlign="center",e.textBaseline="middle";for(let i=1;i<=12;i++){let s=i/12*Math.PI*2-Math.PI/2;e.fillText(String(i),128+Math.cos(s)*90,128+Math.sin(s)*90)}e.strokeStyle="#0f172a",e.lineWidth=6,e.beginPath(),e.moveTo(128,128),e.lineTo(84,88),e.stroke(),e.lineWidth=4,e.beginPath(),e.moveTo(128,128),e.lineTo(186,98),e.stroke(),e.strokeStyle="#dc2626",e.lineWidth=2,e.beginPath(),e.moveTo(128,128),e.lineTo(175,165),e.stroke();let t=new ln(n);return t.colorSpace=Gt,t}function jE(){let n=document.createElement("canvas");n.width=512,n.height=256;let e=n.getContext("2d");e.fillStyle="#182420",e.fillRect(0,0,512,256);for(let i=0;i<18;i++)e.fillStyle="rgba(255,255,255,0.03)",e.beginPath(),e.arc(i*67%512,i*43%256,34,0,Math.PI*2),e.fill();e.strokeStyle="rgba(241,245,249,0.55)",e.lineWidth=3,e.beginPath(),e.moveTo(60,190),e.lineTo(150,190),e.lineTo(60,95),e.closePath(),e.stroke(),e.beginPath(),e.arc(380,130,48,0,Math.PI*2),e.stroke(),e.fillStyle="rgba(248,250,252,0.75)",e.font="bold 26px sans-serif",e.fillText("EXAM HALL \u2014 NO CHEATING",120,46);let t=new ln(n);return t.colorSpace=Gt,t}function eg(){let n=document.createElement("canvas");n.width=256,n.height=192;let e=n.getContext("2d");e.fillStyle="#4a321f",e.fillRect(0,0,256,192);let t=[[26,26,42,46,"#fde047"],[92,34,40,44,"#fef08a"],[164,24,44,48,"#bbf7d0"],[40,96,46,48,"#fed7aa"],[118,102,42,46,"#fde047"],[182,92,40,44,"#bfdbfe"]];for(let[s,r,o,a,l]of t)e.fillStyle=l,e.fillRect(s,r,o,a);let i=new ln(n);return i.colorSpace=Gt,i}function tg(n,e){let t=new re;t.position.set(e.x,e.y,e.z),t.rotation.y=e.rotY??0;let i=e.width??1.2,s=e.height??1;if(e.kind==="blackboard"){let r=new g(new X(i+.16,s+.16,.08),new P({color:6044193,roughness:.65}));t.add(r);let o=new g(new ct(i,s),new P({map:jE(),roughness:.92}));o.position.z=.045,t.add(o);let a=new g(new X(i+.16,.06,.14),new P({color:6044193,roughness:.65}));a.position.set(0,-s/2-.05,.05),t.add(a)}else if(e.kind==="clock"){let r=new g(new ye(i*.52,i*.52,.06,28),new P({color:4674921,metalness:.5,roughness:.35}));r.rotation.x=Math.PI/2,t.add(r);let o=new g(new Ut(i*.48,28),new De({map:QE()}));o.position.z=.035,t.add(o)}else if(e.kind==="portraitFrame"){let r=new g(new X(i+.08,s+.08,.05),new P({color:7028251,roughness:.55}));t.add(r);let o=new g(new ct(i,s),new P({color:e.color??"#cbd5e1",roughness:.8}));o.position.z=.03,t.add(o);let a=new g(new Ut(Math.min(i,s)*.22,16),new P({color:10105874,roughness:.7}));a.position.set(0,s*.06,.035),t.add(a)}else if(e.kind==="noticeBoard"){let r=new g(new X(i+.08,s+.08,.05),new P({color:3876374,roughness:.65}));t.add(r);let o=new g(new ct(i,s),new P({map:eg(),roughness:.9}));o.position.z=.03,t.add(o)}else if(e.kind==="window"){let r=new P({color:7877903,roughness:.55}),o=new g(new ct(i,s),new De({color:16710083}));o.position.z=.01,t.add(o);let a=new g(new X(i+.1,.07,.08),r);a.position.y=s/2;let l=a.clone();l.position.y=-s/2;let c=new g(new X(.05,s,.07),r);t.add(a,l,c)}else if(e.kind==="door"){let r=new g(new X(i,s,.08),new P({color:e.color??"#94a3b8",roughness:.5}));t.add(r);let o=new g(new X(i+.12,s+.08,.05),new P({color:4674921,roughness:.6}));o.position.z=-.02,t.add(o)}n.add(t)}function ng(n,e,t){let i=new re;i.position.set(e.x,e.y??0,e.z),i.rotation.y=e.rotY??0;let s=new P({map:t,color:e.color??"#c88a55",roughness:.62}),r=new P({color:3359061,metalness:.55,roughness:.45}),o=e.width??1.1,a=e.height??.72,l=e.depth??.55;if(e.kind==="desk"||e.kind==="table"){let c=new g(new X(o,.05,l),s);c.position.y=a,c.castShadow=!0,c.receiveShadow=!0,i.add(c);let h=new g(new X(o-.08,.22,.04),s);h.position.set(0,a-.14,l/2-.06),i.add(h);let d=new X(.05,a,.05);for(let m of[-o/2+.06,o/2-.06])for(let p of[-l/2+.06,l/2-.06]){let u=new g(d,r);u.position.set(m,a/2,p),u.castShadow=!0,i.add(u)}}else if(e.kind==="bench"||e.kind==="chair"){let c=e.seatHeight??.42,h=new g(new X(o,.045,l),s);h.position.y=c,h.castShadow=!0,h.receiveShadow=!0,i.add(h);let d=new g(new X(o,.36,.04),s);d.position.set(0,c+.22,-l/2+.03),d.castShadow=!0,i.add(d);let m=new X(.045,c,.045);for(let p of[-o/2+.06,o/2-.06])for(let u of[-l/2+.06,l/2-.06]){let f=new g(m,r);f.position.set(p,c/2,u),i.add(f)}}else if(e.kind==="podium"){let c=new g(new X(o,a,l),s);c.position.y=a/2,c.castShadow=!0,c.receiveShadow=!0,i.add(c)}n.add(i)}function ig(n,e){let t=new re;t.position.set(e.x,e.y,e.z),t.rotation.y=e.rotY??0;let i=e.scale??1;if(t.scale.setScalar(i),e.kind==="examPaper"){let s=new g(new X(.24,.006,.3),new P({color:16317180,roughness:.9}));t.add(s)}else if(e.kind==="pen"){let s=new g(new ye(.008,.006,.14,8),new P({color:e.color??"#0284c7",roughness:.4}));s.rotation.z=Math.PI/2,s.position.y=.01,t.add(s)}else if(e.kind==="book"){let s=new g(new X(.22,.04,.28),new P({color:e.color??"#1d4ed8",roughness:.7}));s.position.y=.02,t.add(s)}else if(e.kind==="duster"){let s=new g(new X(.14,.04,.06),new P({color:7877903,roughness:.8}));s.position.y=.02,t.add(s)}n.add(t)}function Sc(n,e,t){let i=e.room??{},s=i.width??9.6,r=i.depth??8.4,o=i.height??3.6,a=-r/2,l=r/2,c=KE(i.floorColor??"#d6b4a1"),h=$E("#a86b3a"),d=new g(new ct(s,r),new P({map:c,roughness:.78}));d.rotation.x=-Math.PI/2,d.receiveShadow=!0,n.add(d);let m=new P({color:i.wallColor??"#dcd795",roughness:.88}),p=new P({color:i.wallTrimColor??"#a3a86b",roughness:.85}),u=new g(new ct(s,o),m);u.position.set(0,o/2,a),n.add(u);let f=new g(new ct(s,o),m);f.position.set(0,o/2,l),f.rotation.y=Math.PI,n.add(f);let M=new g(new ct(r,o),m);M.position.set(-s/2,o/2,0),M.rotation.y=Math.PI/2,n.add(M);let E=new g(new ct(r,o),m);E.position.set(s/2,o/2,0),E.rotation.y=-Math.PI/2,n.add(E);let _=new g(new X(s,.25,.04),p);_.position.set(0,.125,a+.02),n.add(_);let T=new g(new ct(s,r),new P({color:i.ceilingColor??"#b4c6b8",roughness:.92}));T.rotation.x=Math.PI/2,T.position.y=o,n.add(T);let x=new qt(16776171,1.35,14);x.position.set(0,o-.35,0),n.add(x);for(let v of e.wallFixtures??[])tg(n,v);for(let v of e.furniture??[])ng(n,v,h);for(let v of e.props??[])ig(n,v);e.spots&&Object.assign(t,e.spots)}function Od(){let n=[{id:"teacher_podium",kind:"podium",x:.85,z:-2.05,width:1.05,height:.84,depth:.62,color:"#8b4513"}],e=[{kind:"book",x:.72,y:.85,z:-2.02,rotY:.15,color:"#991b1b"},{kind:"duster",x:1.1,y:.85,z:-2.05,rotY:-.2}],t=[-1.55,1.35],i=[-.45,1.05,2.55],s={teacher_podium:{x:.15,y:0,z:-2.55,rotY:.05,pose:"standing"},teacher_aisle:{x:-.1,y:0,z:-1.35,rotY:0,pose:"standing"},door_exit:{x:4.1,y:1.15,z:-4.05,rotY:Math.PI,pose:"standing"}},r=1;return i.forEach((o,a)=>{t.forEach((l,c)=>{n.push({id:`desk_r${a}_c${c}`,kind:"desk",x:l,z:o,width:1.5,height:.72,depth:.56,color:"#b4743e"}),n.push({id:`bench_r${a}_c${c}`,kind:"bench",x:l,z:o+.52,rotY:Math.PI,width:1.5,depth:.42,seatHeight:.42,color:"#b4743e"});for(let h of[-.38,.38])e.push({kind:"examPaper",x:l+h,y:.73,z:o+.04,rotY:h*.12}),e.push({kind:"pen",x:l+h+.16,y:.73,z:o+.02,rotY:.4}),s[`student_${r}`]={x:l+h,y:0,z:o+.38,rotY:Math.PI,pose:"sitting",seatHeight:.42},r++})}),i.forEach((o,a)=>{s[`aisle_r${a}_faceLeft`]={x:-.32,y:0,z:o+.42,rotY:-Math.PI/2,pose:"standing"},s[`aisle_r${a}_faceRight`]={x:.12,y:0,z:o+.42,rotY:Math.PI/2,pose:"standing"},s[`aisle_r${a}_faceFront`]={x:-.1,y:0,z:o+.42,rotY:Math.PI,pose:"standing"}}),s.door_inside={x:3.55,y:0,z:-3.2,rotY:-.8,pose:"standing"},s.front_center={x:-.1,y:0,z:-1.75,rotY:0,pose:"standing"},s.student_front_left=s.student_1,s.student_front_right=s.student_2,s.student_side_left=s.student_3,s.student_side_right=s.student_4,s.student_back_left=s.student_5,s.student_back_right=s.student_6,{room:{width:9.6,depth:8.4,height:3.6,floorColor:"#caa594",floorPattern:"tiles",wallColor:"#dcd795",wallTrimColor:"#a3a86b",ceilingColor:"#9fb4a6"},wallFixtures:[{kind:"blackboard",x:-.35,y:1.85,z:-4.16,width:4,height:1.55},{kind:"clock",x:-2.05,y:2.95,z:-4.15,width:.62,height:.62},{kind:"portraitFrame",x:-.75,y:2.98,z:-4.15,width:.48,height:.62,color:"#fde68a"},{kind:"portraitFrame",x:.05,y:2.98,z:-4.15,width:.48,height:.62,color:"#e2e8f0"},{kind:"noticeBoard",x:2.45,y:2.05,z:-4.16,width:1.35,height:1.05},{kind:"door",x:4.1,y:1.25,z:-4.15,width:1.15,height:2.45,color:"#cbd5e1"},{kind:"window",x:-4.76,y:1.95,z:-1.4,rotY:Math.PI/2,width:1.5,height:1.3},{kind:"window",x:-4.76,y:1.95,z:1.3,rotY:Math.PI/2,width:1.5,height:1.3}],furniture:n,props:e,spots:s}}function zd(n){let e=new P({color:16236088,metalness:.85,roughness:.2}),t=new re;t.visible=!1;let i=new P({color:1976635,roughness:.35,metalness:.25}),s=new P({color:14251782,emissive:7877903,emissiveIntensity:.35}),r=new De({color:16707722}),o=new De({color:16777215}),a=new De({color:15680580}),l=[],c=[{side:-1,z:.36,scale:1.05,phase:0},{side:1,z:.28,scale:.96,phase:1.9},{side:-1,z:-.18,scale:1.15,phase:3.4}];for(let W of c){let Te=new re;Te.position.set(W.side*1.15,0,W.z),Te.scale.setScalar(W.scale);let $=new xn([new D(-W.side*.26,.05,-.1),new D(0,.07,.16),new D(W.side*.22,.08,-.08),new D(0,.16,-.12),new D(0,.42,.02)]),ne=new g(new In($,22,.052,10,!1),i);ne.castShadow=!0,Te.add(ne);let _e=new re;_e.position.set(0,.42,.02);let oe=new g(new ye(.048,.062,.44,10),i);oe.position.y=.2,_e.add(oe);let L=new g(new de(.16,14,10),i);L.scale.set(1.28,1.48,.38),L.position.set(0,.44,.02),L.castShadow=!0,_e.add(L);let ge=new g(new ze(.08,.015,6,14),s);ge.position.set(0,.44,-.04),_e.add(ge);let be=new g(new de(.082,12,10),i);be.scale.set(1.05,.72,1.45),be.position.set(0,.56,.11),_e.add(be);for(let Ge of[-1,1]){let G=new g(new de(.022,8,6),r);G.position.set(Ge*.048,.58,.19),_e.add(G);let j=new g(new $e(.01,.045,5),o);j.rotation.x=Math.PI,j.position.set(Ge*.028,.5,.21),_e.add(j)}let Ce=new g(new X(.016,.008,.12),a);Ce.position.set(0,.52,.27),_e.add(Ce),Te.add(_e),Te.rotation.y=-W.side*.95,t.add(Te),l.push({root:Te,neckPivot:_e,sideSign:W.side,phase:W.phase})}n.add(t);let h=new re;h.visible=!1;let d=new P({color:5396582,roughness:.78}),m=new P({color:3883085,roughness:.84}),p=new P({color:12131356,roughness:.52}),u=new P({color:16776171,roughness:.22}),f=new g(new de(.56,20,16),d);f.scale.set(1.38,1.05,.96),f.position.set(0,.96,0),f.castShadow=!0,h.add(f);let M=new g(new ye(.58,.62,.65,16,1,!1,-Math.PI*.45,Math.PI*.9),p);M.rotation.z=Math.PI/2,M.position.set(0,1.02,0),h.add(M);let E=new g(new X(.76,.08,1.12),e);E.position.set(0,.74,0),h.add(E);let _=[];for(let[W,Te]of[[-.44,-.28],[-.44,.28],[.42,-.28],[.42,.28]]){let $=new g(new ye(.145,.165,.74,12),m);$.position.set(W,.37,Te),$.castShadow=!0;let ne=new g(new ze(.165,.022,6,14),e);ne.rotation.x=Math.PI/2,ne.position.y=-.28,$.add(ne),h.add($),_.push($)}let T=new re;T.position.set(.78,1.18,0),h.add(T);let x=new g(new de(.38,18,14),d);x.scale.set(1.06,1.15,.96),x.castShadow=!0,T.add(x);let v=new g(new X(.28,.42,.42),e);v.position.set(.24,.06,0),v.rotation.z=-.22,T.add(v);let b=new g(new $e(.12,.28,12),e);b.position.set(.06,.46,0),T.add(b);for(let W of[-1,1]){let Te=new g(new de(.042,8,6),r);Te.position.set(.28,.08,W*.24),T.add(Te)}let R=[];for(let W of[-1,1]){let Te=new g(new de(.32,12,10),m);Te.scale.set(.18,1.12,.92),Te.position.set(-.08,.02,W*.42),Te.rotation.y=W*.35,T.add(Te),R.push(Te);let $=new xn([new D(.24,-.18,W*.16),new D(.56,-.26,W*.2),new D(.76,-.05,W*.18)]),ne=new g(new In($,14,.036,8,!1),u);ne.castShadow=!0,T.add(ne)}let C=new re;C.position.set(.34,-.1,0);let S=new xn([new D(0,0,0),new D(.24,-.28,0),new D(.36,-.62,0),new D(.52,-.58,0)]),w=new g(new In(S,18,.085,10,!1),d);w.castShadow=!0,C.add(w),T.add(C);let H=new g(new ye(.022,.015,.55,6),m);H.position.set(-.76,.72,0),H.rotation.z=-.35,h.add(H),h.position.set(-1.35,0,.12),n.add(h);let B=new re;B.visible=!1,B.position.set(0,0,.16);let U=new P({color:7893356,roughness:.85}),F=new P({color:16347926,emissive:14427686,emissiveIntensity:1.4,roughness:.4}),z=new g(new ze(.95,.12,8,28),U);z.rotation.x=Math.PI/2,z.position.y=.08,z.castShadow=!0,B.add(z);let V=new g(new ye(.9,.94,.1,24),F);V.position.y=.05,B.add(V);let te=[];for(let W=0;W<16;W++){let Te=W/16*Math.PI*2,$=Math.sin(Te)>.2,ne=$?1.02:W%2===0?.88:1.08,_e=$?.28+W%3*.08:.95+W%4*.25,oe=new De({color:W%3===0?16707722:W%2===0?16347926:15680580,transparent:!0,opacity:$?.65:.84,depthWrite:!1}),L=new g(new $e($?.14:.2+W%3*.05,_e,7),oe);L.position.set(Math.cos(Te)*ne,_e*.5+.06,Math.sin(Te)*ne),B.add(L),te.push({mesh:L,baseH:_e,phase:W*.85,radius:ne,angle:Te})}let O=new qt(16743196,0,8.5,1.5);O.position.set(0,1.45,.45),B.add(O),n.add(B);let Q=new re;Q.visible=!1;let le=new P({color:4674921,roughness:.92});for(let[W,Te,$,ne]of[[-1.3,.22,-.35,1.1],[1.25,.16,-.25,.95],[0,.1,-.65,1.35]]){let _e=new g(new bi(.45*ne,0),le);_e.position.set(W,Te,$),_e.scale.set(1.4,.75,1.1),Q.add(_e)}let Se=[],he=new De({color:14742270,transparent:!0,opacity:.32,depthWrite:!1});for(let W=0;W<6;W++){let Te=new g(new de(.48,12,10),he);Te.scale.set(1.9,.42,1.3),Te.position.set((W-2.5)*.85,.14+W%2*.12,.25-W%3*.35),Q.add(Te),Se.push(Te)}n.add(Q);let fe=new re;fe.visible=!1;let J=new De({color:16638023,transparent:!0,opacity:.2,side:vt,depthWrite:!1}),ue=new g(new de(.58,24,18),J);ue.scale.set(1,1.35,1),ue.position.y=.78,fe.add(ue);let pe=new De({color:16498468,transparent:!0,opacity:.72,side:vt,depthWrite:!1}),ve=new g(new ze(.62,.024,8,36),pe);ve.rotation.x=Math.PI/2,ve.position.y=.1,fe.add(ve);for(let W=0;W<8;W++){let Te=W/8*Math.PI*2,$=new g(new de(.14,10,8),new P({color:16020150,emissive:16498468,emissiveIntensity:.4}));$.scale.set(1.1,.38,1.8),$.position.set(Math.cos(Te)*.42,.08,Math.sin(Te)*.42),$.rotation.y=-Te+Math.PI/2,fe.add($)}return n.add(fe),{serpentGroup:t,cobras:l,elephantGroup:h,elephantTrunk:C,elephantHead:T,elephantEars:R,elephantLegs:_,fireTrialGroup:B,flames:te,fireLight:O,cliffGroup:Q,cliffClouds:Se,devoteeShieldGroup:fe,shieldDome:ue,shieldRing:ve}}function Vd(n,e,t,i,s){let r=t!=="none";if(n.devoteeShieldGroup.visible=r,r){n.devoteeShieldGroup.position.set(i,0,.16),n.shieldRing.rotation.z=e*1.4;let o=.96+Math.sin(e*5)*.05;n.shieldDome.scale.setScalar(o)}if(n.serpentGroup.visible=t==="serpentAttack",t==="serpentAttack"&&n.cobras.forEach(o=>{let a=Math.max(0,Math.sin(e*4.2+o.phase)),l=Math.exp(-Math.pow(a-.85,2)*8)*.24;o.root.position.x=i+o.sideSign*(.98-a*.16+l),o.neckPivot.rotation.x=.38*a-.18,o.neckPivot.rotation.z=Math.sin(e*7.5+o.phase)*.14}),n.elephantGroup.visible=t==="elephantCharge",t==="elephantCharge"){let o=i>=0?1:-1,a=i-o*(1.75-Math.min(1,s*1.6)*.65);n.elephantGroup.position.x=a,n.elephantGroup.rotation.y=o>=0?0:Math.PI;let l=Math.sin(e*8.5)*(s<.65?.25:.05);n.elephantLegs.forEach((h,d)=>{h.rotation.z=(d%2===0?1:-1)*l}),n.elephantEars.forEach((h,d)=>{h.rotation.y=(d===0?-1:1)*(.35+Math.sin(e*6)*.25)});let c=s>.45?Math.min(1,(s-.45)*2.4)*.65:Math.sin(e*4.5)*.18;n.elephantTrunk.rotation.z=c,n.elephantHead.rotation.z=Math.sin(e*3.5)*.08}n.fireTrialGroup.visible=t==="fireTrial",n.fireLight.intensity=t==="fireTrial"?3.2+Math.sin(e*14)*.7:0,t==="fireTrial"&&(n.fireTrialGroup.position.x=0,n.flames.forEach(o=>{let a=.8+.32*Math.sin(e*13.5+o.phase);o.mesh.scale.set(.92+.12*Math.cos(e*9+o.phase),a,1),o.mesh.position.y=o.baseH*a*.5+.05,o.mesh.position.x=Math.cos(o.angle)*o.radius,o.mesh.position.z=Math.sin(o.angle)*o.radius})),n.cliffGroup.visible=t==="cliffRescue",t==="cliffRescue"&&n.cliffClouds.forEach((o,a)=>{o.position.x=(a-2.5)*.85+Math.sin(e*1.4+a)*.22})}function Wd(n){let e=new re;e.visible=!1;let t=new P({color:16317180,roughness:.78}),i=new P({color:16708551,roughness:.72}),s=new P({color:16096779,roughness:.55}),r=new P({color:15357964,roughness:.58}),o=new P({color:14251782,metalness:.75,roughness:.25}),a=new g(new X(1.56,.12,.86),t);a.position.set(.08,.06,.25),a.receiveShadow=!0,e.add(a);let l=new g(new X(.36,.14,.62),i);l.position.set(-.44,.18,.25),l.castShadow=!0,e.add(l);let c=new g(new ye(.08,.1,.05,12),o);c.position.set(-.68,.025,.56),e.add(c);let h=new g(new ye(.008,.008,.24,6),new P({color:4140577}));h.position.set(-.68,.15,.56),h.rotation.z=-.15,e.add(h);let d=new g(new de(.016,8,6),new De({color:16347926}));d.position.set(-.66,.265,.56),e.add(d);let m=new re,p=new g(new ye(.3,.27,1.04,18,1,!1,-Math.PI*.5,Math.PI),t);p.rotation.z=-Math.PI/2,p.scale.set(.92,1,1.15),p.position.set(.24,.26,.25),p.castShadow=!0,m.add(p);let u=new g(new X(1.06,.24,.64),t);u.position.set(.24,.22,.25),m.add(u);let f=new re;for(let y=0;y<9;y++){let k=(y-4)/4,Z=new g(new de(.044,8,6),y%2===0?s:r);Z.position.set(.14+Math.abs(k)*.14,.54-Math.abs(k)*.1,.25+k*.22),f.add(Z)}m.add(f),e.add(m),n.add(e);let M=new re;M.position.set(0,2.22,-1.16),M.visible=!1;let E=new g(new Ut(.72,32),new De({color:988970,transparent:!0,opacity:.84}));E.position.z=-.18,M.add(E);let _=new g(new ze(.74,.04,12,40),new De({color:16436245}));_.position.z=-.16,M.add(_);let T=()=>{let y=new re;return y.visible=!1,M.add(y),y},x=T(),v=new P({color:4674921,metalness:.4,roughness:.5});for(let y of[-.36,.36]){let k=new g(new ye(.032,.036,.65,8),v);k.position.set(y,-.05,0),x.add(k)}let b=new g(new ze(.36,.025,8,20,Math.PI*.72),new P({color:1120295,roughness:.7}));b.position.set(0,.25,0),b.rotation.z=Math.PI*1.14,x.add(b);let R=new g(new ye(.024,.024,.16,8),new P({color:14251782,metalness:.85,roughness:.2}));R.rotation.z=Math.PI/2,R.position.set(0,-.08,.04),x.add(R);let C=[],S=new De({color:3718648}),w=new De({color:16707722});for(let y=0;y<6;y++){let k=new g(new Jt(.058,0),y%2===0?w:S);x.add(k),C.push(k)}let H=T(),B=new re;B.position.set(-.22,-.08,0);let U=new g(new X(.36,.34,.32),new P({color:16347926,roughness:.45}));U.position.y=.08,B.add(U);let F=new g(new X(.3,.13,.34),new De({color:12248829}));F.position.set(0,.15,.01),B.add(F);for(let y of[-.11,.11]){let k=new g(new de(.036,8,6),w);k.position.set(y,-.02,.17),B.add(k)}let z=new g(new X(.4,.4,.32),new P({color:15381256,roughness:.55}));z.position.set(-.18,.12,-.18),B.add(z),H.add(B);let V=new re;V.position.set(.28,-.12,.14);let te=new g(new X(.24,.16,.24),new P({color:1483594,roughness:.45}));V.add(te);let O=new g(new $e(.18,.18,4),new P({color:16436245,roughness:.5}));O.rotation.y=Math.PI/4,O.position.y=.16,V.add(O),H.add(V);let Q=T(),le=new P({color:165063,roughness:.4}),Se=new g(new ye(.24,.24,.48,18),le);Se.position.set(.06,.04,0),Q.add(Se);for(let y of[-.08,.04,.16]){let k=new g(new ze(.245,.014,8,20),le);k.rotation.x=Math.PI/2,k.position.set(.06,y,0),Q.add(k)}let he=new g(new ye(.12,.12,.05,12),new P({color:988970}));he.position.set(.06,.3,0),Q.add(he);let fe=new g(new Ut(.4,20),new De({color:8246268,transparent:!0,opacity:.85}));fe.rotation.x=-Math.PI/2,fe.position.set(0,-.24,0),Q.add(fe);for(let y of[-.3,-.18]){let k=new g(new ye(.015,.015,.56,8),v);k.position.set(y,-.02,.08),k.rotation.z=-.24,Q.add(k)}let J=T(),ue=new g(new ye(.46,.46,.06,20),new P({color:3359061,roughness:.8}));ue.position.set(0,-.22,0),J.add(ue);let pe=new g(new Ut(.28,20),new De({color:132631}));pe.rotation.x=-Math.PI/2,pe.position.set(0,-.185,0),J.add(pe);for(let y of[-.32,.32]){let k=new g(new $e(.085,.24,12),r);k.position.set(y,-.06,.12),J.add(k);let Z=new g(new ze(.055,.012,6,12),new De({color:16777215}));Z.rotation.x=Math.PI/2,Z.position.set(y,-.06,.12),J.add(Z)}let ve=T(),W=new P({color:1483594,roughness:.35}),Te=new P({color:16638023,roughness:.45}),$=[];for(let y=0;y<8;y++){let k=.075-y*.0055,Z=new g(new de(Math.max(.025,k),10,8),y%2===0?W:Te);ve.add(Z),$.push(Z)}let ne=new g(new de(.11,12,10),W);ne.scale.set(1.25,1.35,.65),ne.position.set(-.24,.16,.08),ve.add(ne);for(let y of[-.048,.048]){let k=new g(new de(.032,8,6),new De({color:16777215}));k.position.set(y,.04,.09),ne.add(k);let Z=new g(new de(.016,6,6),new De({color:593174}));Z.position.set(y,.04,.115),ne.add(Z)}let _e=new g(new X(.018,.01,.14),new De({color:15680580}));_e.position.set(-.24,.12,.22),ve.add(_e),$.push(ne);let oe=T(),L=new g(new ye(.32,.26,.04,24),new P({color:14870768,metalness:.85,roughness:.2}));L.position.set(-.08,-.14,.04),oe.add(L);let ge=new g(new de(.11,14,10),s);ge.position.set(-.08,-.02,.06),oe.add(ge);let be=new g(new ye(.09,.065,.28,16),new P({color:3718648,transparent:!0,opacity:.78,roughness:.15}));be.position.set(.28,-.02,.08),oe.add(be);let Ce=T(),Ge=new g(new X(.28,.48,.045),new P({color:988970,roughness:.3}));Ge.rotation.z=-.12,Ce.add(Ge);let G=new De({color:3718648}),j=new g(new ct(.24,.42),G);j.position.set(0,0,.026),j.rotation.z=-.12,Ce.add(j);let I=new g(new de(.11,12,10),w);return I.position.set(-.32,.24,-.05),Ce.add(I),n.add(M),{funeralGroup:e,shroudMesh:m,shroudGarland:f,bubbleGroup:M,hazards:{wireSpark:x,truckRickshaw:H,waterTank:Q,roadPit:J,giantSnake:ve,chokeFood:oe,nightPhone:Ce},wireSparks:C,truckGroup:B,rickshawGroup:V,snakeBody:$,snakeTongue:_e,phoneGlowMat:G}}function Xd(n,e,t,i,s,r){if(n.funeralGroup.visible=t,n.shroudMesh.visible=t&&!i,s==="none"){n.bubbleGroup.visible=!1;return}n.bubbleGroup.visible=!0,n.bubbleGroup.position.y=2.22+Math.sin(e*3.2)*.045;let o=r<.16?.65+r/.16*.38:1+Math.sin(e*5)*.025;n.bubbleGroup.scale.setScalar(o);for(let[a,l]of Object.entries(n.hazards))l.visible=a===s;s==="wireSpark"?n.wireSparks.forEach((a,l)=>{let c=e*9+l/n.wireSparks.length*Math.PI*2,h=.08+(e*3.2+l*.2)%.22;a.position.set(Math.cos(c)*h,-.08+Math.sin(c)*h,.06),a.scale.setScalar(.65+.55*Math.abs(Math.sin(e*22+l)))}):s==="truckRickshaw"&&n.truckGroup&&n.rickshawGroup?(n.truckGroup.position.y=-.08+Math.abs(Math.sin(e*14))*.022,n.rickshawGroup.position.y=-.12+Math.abs(Math.sin(e*16+.8))*.028,n.truckGroup.rotation.y=Math.sin(e*2.5)*.15,n.rickshawGroup.rotation.y=Math.sin(e*2.5)*.15):s==="giantSnake"?(n.snakeBody.forEach((a,l)=>{if(l===n.snakeBody.length-1)a.position.set(-.22,.14+Math.sin(e*5.2)*.04,.08),a.rotation.z=Math.sin(e*4.2)*.14;else{let c=-.14+l*.068,h=-.12+Math.sin(e*6-l*.7)*.075,d=Math.cos(e*6-l*.7)*.1;a.position.set(c,h,d)}}),n.snakeTongue&&(n.snakeTongue.visible=Math.sin(e*14)>0,n.snakeTongue.position.y=.1+Math.sin(e*5.2)*.04)):s==="nightPhone"&&n.phoneGlowMat&&n.phoneGlowMat.color.setHex(Math.sin(e*8)>0?3718648:8246268)}function sg(n,e){let t=new ke(e.topBackdropHex),i=new ke(e.midBackdropHex),s=new ke(e.botBackdropHex);return n==="Night"?(t.lerp(new ke(1448251),.58),i.lerp(new ke(3482974),.58),s.lerp(new ke(2495785),.58),{top:t.getHex(),mid:i.getHex(),bot:s.getHex(),sunColor:15127807,sunIntensity:1.48,fogDensity:.024}):n==="Sunset"?(t.lerp(new ke(2756672),.68),i.lerp(new ke(14242598),.68),s.lerp(new ke(3805978),.62),{top:t.getHex(),mid:i.getHex(),bot:s.getHex(),sunColor:16752196,sunIntensity:1.92,fogDensity:.036}):n==="Day"?(t.lerp(new ke(3718648),.55),i.lerp(new ke(9684477),.55),s.lerp(new ke(1981023),.55),{top:t.getHex(),mid:i.getHex(),bot:s.getHex(),sunColor:16774624,sunIntensity:2,fogDensity:.025}):(t.lerp(new ke(1970486),.48),i.lerp(new ke(12076580),.42),s.lerp(new ke(1707800),.48),{top:t.getHex(),mid:i.getHex(),bot:s.getHex(),sunColor:16764807,sunIntensity:1.85,fogDensity:.036})}function hn(n,e,t,i,s,r,o){let a=new P({color:14251782,metalness:.8,roughness:.25}),l=new g(new $e(.11,.07,14),a);l.rotation.x=Math.PI,l.position.set(e,t+.035,i),n.add(l);let c=new g(new $e(.032,.1,10),new De({color:16768875}));c.position.set(e,t+.11,i),n.add(c);let h=new g(new de(.11,10,8),new De({color:16752412,transparent:!0,opacity:.3,depthWrite:!1}));if(h.position.set(e,t+.11,i),n.add(h),r.animatedProps.push({object:c,kind:"diya",baseY:t+.11,phase:s,speed:7.5}),o){let d=new qt(16752440,1.4,5.5,1.6);d.position.set(e,t+.22,i),n.add(d),r.ambientFireLights.push({light:d,baseIntensity:1.4,phase:s})}}function Lr(n,e,t,i,s,r,o){let a=new re;a.position.set(e,0,t);let l=new P({color:4861725,roughness:.85}),c=new g(new ye(.08*i,.15*i,1.5*i,10),l);c.position.y=.75*i,c.castShadow=!0,a.add(c);let h=new P({color:s,roughness:.72}),d=[[0,1.65,0,.65],[-.36,1.42,.15,.48],[.38,1.45,-.1,.48],[0,1.95,.08,.44]];for(let[m,p,u,f]of d){let M=new g(new mr(f*i,1),h);M.position.set(m*i,p*i,u*i),M.castShadow=!0,M.receiveShadow=!0,a.add(M)}n.add(a),o.animatedProps.push({object:a,kind:"sway",baseRotZ:0,phase:r,speed:1.1})}function rg(n,e){let t=new P({color:10380100,roughness:.68}),i=new P({color:15261649,roughness:.42,metalness:.08}),s=new P({color:16172100,metalness:.85,roughness:.22}),r=new P({color:2278750,roughness:.45}),o=new g(new ye(5.6,5.9,.26,36),t);o.position.y=-.13,o.receiveShadow=!0,n.add(o);let a=new g(new qn(1.38,1.56,48),new De({color:16172100,transparent:!0,opacity:.58,side:vt}));a.rotation.x=-Math.PI/2,a.position.y=.012,n.add(a);for(let B of[-2.45,-1.68,1.68,2.45]){let U=Math.abs(B)>2?-1.45:-2.45,F=new g(new X(.42,.26,.42),s);F.position.set(B,.13,U),n.add(F);let z=new g(new ye(.15,.19,3.55,14),t);z.position.set(B,1.88,U),z.castShadow=!0,z.receiveShadow=!0,n.add(z);let V=new g(new ye(.27,.18,.22,14),s);V.position.set(B,3.56,U),n.add(V)}let l=new g(new ze(1.75,.085,10,32,Math.PI),s);l.position.set(0,2.55,-2.35),n.add(l);let c=new g(new X(1.75,.95,1.55),t);c.position.set(0,.48,-4.45),n.add(c);for(let B=0;B<3;B++){let U=1.42-B*.28,F=new g(new X(U,.48,U),B===2?s:t);F.position.set(0,1.15+B*.46,-4.45),n.add(F)}let h=new g(new de(.19,12,10),s);h.position.set(0,2.48,-4.45),n.add(h);let d=new g(new $e(.09,.28,12),s);d.position.set(0,2.74,-4.45),n.add(d);for(let B of[-1.42,1.42]){let U=new g(new ye(.032,.075,1.05,10),s);U.position.set(B,.52,-.88),n.add(U),hn(n,B,1.04,-.88,B>0?1.4:.3,e,!0)}for(let[B,U]of[[-1.35,0],[1.35,1.3]]){let F=new re;F.position.set(B,3.35,-.6);let z=new g(new ye(.014,.014,.65,8),s);z.position.y=-.32,F.add(z);let V=new g(new $e(.16,.25,16,1,!0),s);V.position.y=-.72,V.castShadow=!0,F.add(V),n.add(F),e.animatedProps.push({object:F,kind:"bell",baseRotZ:0,phase:U,speed:1.5})}let m=new re;m.position.set(0,1.92,-3.05);let p=new g(new ze(1.18,.028,10,48),s),u=new g(new ze(.84,.024,10,36),s);m.add(p,u),n.add(m),e.animatedProps.push({object:p,kind:"ring",phase:0,speed:.35}),e.animatedProps.push({object:u,kind:"ring",phase:1.4,speed:-.52}),hn(n,-1.12,0,-.45,.2,e,!0),hn(n,1.12,0,-.45,1.9,e,!0),hn(n,-.52,0,-1.05,3.1,e,!1),hn(n,.52,0,-1.05,4.4,e,!1);let f=new re;f.position.set(0,.14,-1.32);let M=new P({color:2500922,metalness:.42,roughness:.18}),E=new g(new ye(.56,.64,.14,24),i);E.position.y=-.07,f.add(E);let _=new g(new ye(.4,.48,.26,24),i);_.position.y=.13,_.castShadow=!0,_.receiveShadow=!0,f.add(_);let T=new g(new ze(.32,.055,10,24),s);T.rotation.x=Math.PI/2,T.position.y=.27,f.add(T);let x=new g(new St(.17,.4,12,20),M);x.position.y=.54,x.castShadow=!0,f.add(x);let v=new g(new ye(.025,.032,.88,10),s);v.position.set(0,.54,-.22),f.add(v);let b=new g(new de(.2,14,10),s);b.scale.set(1.25,.72,.42),b.position.set(0,.98,-.1),b.rotation.x=.35,f.add(b);for(let B of[.58,.62,.66]){let U=new g(new X(.16,.016,.022),new De({color:16708551}));U.position.set(0,B,.165),f.add(U)}let R=new P({color:16638023,emissive:16096779,emissiveIntensity:.42,roughness:.26}),C=new P({color:16020150,emissive:14362487,emissiveIntensity:.3,roughness:.32});for(let B=0;B<14;B++){let U=B/14*Math.PI*2,F=new g(new de(B%2===0?.068:.06,8,6),B%2===0?R:C);F.position.set(Math.cos(U)*.3,.31,Math.sin(U)*.3),f.add(F)}let S=new g(new Jt(.09,1),R);S.scale.set(1.25,.55,1.25),S.position.set(0,.77,0),f.add(S);let w=new g(new de(.055,8,6),r);w.scale.set(1.2,.35,1.2),w.position.set(.08,.76,.06),f.add(w);for(let B of[-.58,.58]){let U=new g(new ye(.24,.18,.045,20),s);U.position.set(B,-.1,.24),f.add(U);for(let F=0;F<7;F++){let z=F/7*Math.PI*2,V=F===0?0:.12,te=F===0?.04:0,O=new g(new Jt(.068,1),F%2===0?R:C);O.scale.set(1.2,.62,1.2),O.position.set(B+Math.cos(z)*V,-.04+te,.24+Math.sin(z)*V),f.add(O)}}let H=new qt(16763750,2.35,6.2,1.4);H.position.set(0,1.25,.45),f.add(H),n.add(f)}function og(n,e){let t=new P({color:2507300,roughness:.92}),i=new g(new Ut(9,40),t);i.rotation.x=-Math.PI/2,i.receiveShadow=!0,n.add(i);let s=new re;s.position.set(.1,0,-3.2);let r=new g(new ye(.95,1,1.05,18),new P({color:10251846,roughness:.85}));r.position.y=.52,r.castShadow=!0,r.receiveShadow=!0,s.add(r);let o=new g(new $e(1.38,.95,20),new P({color:12558414,roughness:.9}));o.position.y=1.42,o.castShadow=!0,s.add(o);let a=new g(new ct(.42,.65),new De({color:16758605}));a.position.set(0,.34,.96),s.add(a),n.add(s),Lr(n,-2.1,-1.8,1.45,3108407,.3,e),Lr(n,2.2,-1.9,1.38,3635775,1.6,e),Lr(n,-1.65,-3.9,1.65,2314793,2.8,e),Lr(n,1.75,-4.1,1.55,2711344,4.1,e),hn(n,0,0,-1.4,.5,e,!0)}function ag(n,e){let t=new P({color:10186830,roughness:.72}),i=new P({color:16096779,metalness:.78,roughness:.28}),s=new g(new X(8.5,.3,2.2),t);s.position.set(0,-.15,.1),s.receiveShadow=!0,n.add(s);let r=new g(new X(8.5,.16,.6),t);r.position.set(0,-.16,-1.25),n.add(r);let o=new g(new X(8.5,.12,.55),t);o.position.set(0,-.22,-1.75),n.add(o);for(let c of[-2.4,2.4]){let h=new g(new ye(.14,.17,2.45,12),t);h.position.set(c,1.15,-2.1),n.add(h);let d=new g(new $e(.42,.55,12),i);d.position.set(c,2.55,-2.1),n.add(d)}let a=new P({color:1994655,emissive:799826,emissiveIntensity:.45,metalness:.72,roughness:.18}),l=new g(new ct(20,11,24,16),a);l.rotation.x=-Math.PI/2,l.position.set(0,-.09,-7.2),l.receiveShadow=!0,n.add(l),e.animatedProps.push({object:l,kind:"water",phase:0,speed:1.8}),hn(n,-1.2,0,-.65,.4,e,!0),hn(n,1.2,0,-.65,2.1,e,!0),hn(n,-.75,-.07,-2.4,3.4,e,!1),hn(n,.85,-.07,-3.1,4.9,e,!1),hn(n,-.15,-.07,-3.8,1.5,e,!1),hn(n,1.45,-.07,-4.4,5.2,e,!1)}function lg(n,e,t){let i=new P({color:1053482,metalness:.7,roughness:.24}),s=new g(new ye(5.5,5.5,.2,48),i);s.position.y=-.1,s.receiveShadow=!0,n.add(s);let r=new De({color:t,transparent:!0,opacity:.75}),o=new P({color:16498468,metalness:.85,roughness:.2}),a=new re;a.position.set(0,2.05,-3.3);let l=new g(new ze(1.58,.032,10,64),o),c=new g(new ze(1.16,.026,10,48),r),h=new g(new ze(.76,.022,10,48),o);c.rotation.x=.7,h.rotation.y=.55;let d=new g(new de(.28,20,16),new De({color:16638023}));a.add(l,c,h,d),n.add(a);let m=new qt(16498468,3,9,1.4);m.position.set(0,2.1,-2.5),n.add(m),e.ambientFireLights.push({light:m,baseIntensity:3,phase:.3}),e.animatedProps.push({object:l,kind:"ring",phase:.2,speed:.35}),e.animatedProps.push({object:c,kind:"ring",phase:1.5,speed:-.55}),e.animatedProps.push({object:h,kind:"ring",phase:.9,speed:.48});let p=new re;p.position.set(0,2.75,-2.8);let u=new De({color:16774589,transparent:!0,opacity:0}),f=new g(new Jt(.18,0),u),M=new g(new $e(.95,3.6,24,1,!0),new De({color:16770180,transparent:!0,opacity:0,side:vt,depthWrite:!1,blending:Jn}));M.position.y=-1.6,p.add(f,M),n.add(p),e.poleStarGroup=p,e.poleStarMat=M.material}function cg(n,e){let t=new P({color:6371360,roughness:.45,metalness:.1}),i=new g(new ye(5.2,5.4,.25,40),t);i.position.y=-.125,i.receiveShadow=!0,n.add(i);let s=new g(new X(8.5,4.5,.25),new P({color:4528676,roughness:.85}));s.position.set(0,2.1,-3.5),s.receiveShadow=!0,n.add(s);let r=new P({color:10033947,roughness:.8});for(let p of[-1,1])for(let u=0;u<3;u++){let f=new g(new ye(.24,.28,4.4,12),r);f.position.set(p*(2.2+u*.36),2.1,-2.8+u*.12),f.castShadow=!0,n.add(f)}let o=new P({color:14870768,metalness:.92,roughness:.15}),a=new g(new ye(.016,.024,1.18,8),o);a.position.set(0,.59,.58),a.castShadow=!0,n.add(a);let l=new g(new ye(.14,.15,.04,16),o);l.position.set(0,.02,.58),n.add(l);let c=new g(new de(.055,12,10),o);c.position.set(0,1.21,.58),n.add(c);let h=new g(new ze(.65,.028,10,40),new De({color:16486972}));h.position.set(0,2.25,-3.3),n.add(h);let d=new Ji(16638023,4.2,12,.42,.55,1.2);d.position.set(-1.6,4.2,2.2),n.add(d,d.target),e.animatedProps.push({object:d,kind:"spotlight",phase:0,speed:1.3});let m=new Ji(16020150,3.6,12,.42,.55,1.2);m.position.set(1.6,4.2,2.2),n.add(m,m.target),e.animatedProps.push({object:m,kind:"spotlight",phase:1.7,speed:1.5})}function hg(n,e){let t=new P({color:2959666,roughness:.9}),i=new g(new ct(14,14),t);i.rotation.x=-Math.PI/2,i.receiveShadow=!0,n.add(i);let s=new P({color:8145446,roughness:.72}),r=new re;r.position.set(0,0,-2);let o=new g(new X(2.1,.85,.7),s);o.position.y=.425,o.castShadow=!0,o.receiveShadow=!0,r.add(o);for(let m of[-.98,.98]){let p=new g(new X(.08,2.15,.08),s);p.position.set(m,1.075,-.25),r.add(p)}let a=new g(new X(2.4,.08,1.1),new P({color:14251782,roughness:.75}));a.position.set(0,2.15,.05),a.rotation.x=.2,a.castShadow=!0,r.add(a);let l=new P({color:16096779,metalness:.75,roughness:.25}),c=new g(new de(.14,14,12),l);c.position.set(-.35,.98,.05),r.add(c);let h=new P({color:11817737,roughness:.85});for(let m of[.1,.28,.46]){let p=new g(new ye(.05,.035,.09,12),h);p.position.set(m,.9,.08),r.add(p)}for(let m=0;m<4;m++){let p=new g(new de(.06,8,8),new De({color:16708551,transparent:!0,opacity:.28,depthWrite:!1}));p.position.set(-.35+m%2*.06,1.18+m*.14,.05),r.add(p),e.animatedProps.push({object:p,kind:"steam",baseY:1.16,phase:m*1.4,speed:1.8})}e.spots.counter={x:.25,y:0,z:-.9,rotY:.12};let d=new qt(16758605,2.6,7,1.5);d.position.set(0,1.88,.25),r.add(d),e.ambientFireLights.push({light:d,baseIntensity:2.6,phase:.4}),n.add(r)}function dg(n,e){let t=new g(new Ut(9,32),new P({color:13358561,roughness:.85}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new P({color:3359061,roughness:.82}),s=new P({color:15857145,roughness:.55}),r=[[-2.4,-4.5,2.6,1.8],[0,-5.6,3.8,2.3],[2.5,-4.4,2.4,1.7]];for(let[o,a,l,c]of r){let h=new g(new $e(c,l,7),i);h.position.set(o,l*.5-.1,a),n.add(h);let d=new g(new $e(c*.45,l*.42,7),s);d.position.set(o,l*.78-.1,a),n.add(d)}hn(n,0,0,-1.1,.8,e,!0)}function ug(n,e,t=!1){let i=new P({color:15127221,roughness:.72}),s=new P({color:13284758,roughness:.58}),r=new P({color:16041038,metalness:.85,roughness:.22}),o=new P({color:7017510,roughness:.8}),a=new P({color:2822922,emissive:14251782,emissiveIntensity:.42,roughness:.6}),l=new g(new Ut(10.5,48),s);l.rotation.x=-Math.PI/2,l.receiveShadow=!0,n.add(l);let c=new g(new X(8.8,.06,5.2),i);c.position.set(0,-.02,-.6),c.receiveShadow=!0,n.add(c);let h=new g(new X(3.75,.016,2.35),r);h.position.set(0,.012,.15),h.receiveShadow=!0,n.add(h);let d=new g(new X(3.45,.022,2.08),o);d.position.set(0,.015,.15),d.receiveShadow=!0,n.add(d);let m=new g(new X(10.8,4.4,.28),s);m.position.set(0,2.2,-3.55),m.receiveShadow=!0,n.add(m);let p=new g(new X(10.4,.24,.72),i);p.position.set(0,.12,-2.55),p.receiveShadow=!0,n.add(p);let u=[-3.6,-1.25,1.25,3.6];for(let E of u){let _=new g(new X(.42,.34,.42),i);_.position.set(E,.26,-2.55),_.castShadow=!0,n.add(_);let T=new g(new ye(.15,.17,2.75,14),i);T.position.set(E,1.78,-2.55),T.castShadow=!0,n.add(T);let x=new g(new X(.46,.22,.46),r);x.position.set(E,3.2,-2.55),n.add(x)}let f=[-2.42,0,2.42];for(let E=0;E<f.length;E++){let _=f[E],T=E===1?2.42:2.28,x=new g(new X(T,.65,.26),i);x.position.set(_,3.55,-2.55),x.castShadow=!0,n.add(x);let v=new g(new ze(.88,.065,8,20,Math.PI),i);v.position.set(_,2.52,-2.52),n.add(v);let b=new g(new X(1.18,1.72,.08),r);b.position.set(_,1.56,-3.38),n.add(b);let R=new g(new X(1.02,1.56,.1),a);R.position.set(_,1.56,-3.35),n.add(R);for(let S of[-1,1]){let w=new g(new ye(.09,.14,1.95,10),o);w.position.set(_+S*.54,1.55,-3.28),w.rotation.z=S*.06,n.add(w)}let C=new g(new X(1.22,.56,.12),a);C.position.set(_,3.12,-3.32),n.add(C)}let M=[-2.18,2.18];for(let E=0;E<M.length;E++){let _=M[E],T=-.35,x=new re;x.position.set(_,0,T);let v=new g(new ye(.1,.22,.16,14),r);v.position.y=.08,x.add(v);let b=new g(new ye(.025,.036,1.18,10),r);b.position.y=.74,b.castShadow=!0,x.add(b);for(let[C,S]of[[-.14,0],[.14,0],[0,.12],[0,-.1]]){let w=new g(new ye(.042,.024,.05,8),r);w.position.set(C,1.34,S),x.add(w);let H=new g(new $e(.022,.09,8),new De({color:16707722}));H.position.set(C,1.4,S),x.add(H),e.animatedProps.push({object:H,kind:"diya",phase:E*1.4+C*3,speed:12.5})}let R=new qt(16757844,1.9,6.2,1.6);R.position.set(0,1.48,0),x.add(R),e.ambientFireLights.push({light:R,baseIntensity:1.9,phase:E*1.7}),n.add(x)}if(hn(n,-1.65,.24,-2.2,.3,e,!1),hn(n,1.65,.24,-2.2,1.9,e,!0),t){let E=new g(new X(3.2,.042,.62),i);E.position.set(0,.021,.08),E.receiveShadow=!0,n.add(E);let _=new g(new X(3.08,.014,.06),r);_.position.set(0,.045,.34),n.add(_);for(let U of[-2.95,2.95]){let F=new g(new X(.3,3.2,.34),i);F.position.set(U,1.6,-1.45),F.castShadow=!0,n.add(F);let z=new g(new X(.38,.16,.42),r);z.position.set(U,3.22,-1.45),n.add(z)}let T=new re;T.position.set(0,0,-.78);let x=new g(new X(.68,.38,.68),i);x.position.y=.19,x.castShadow=!0,T.add(x);let v=new g(new ye(.24,.28,2.75,10),i);v.position.y=1.72,v.castShadow=!0,T.add(v);for(let U of[.85,1.72,2.58]){let F=new g(new ze(.27,.032,8,16),r);F.rotation.x=Math.PI/2,F.position.y=U,T.add(F)}let b=new g(new X(.64,.28,.64),r);b.position.y=3.16,T.add(b),n.add(T),e.stambhaWholeGroup=T;let R=new re;R.position.set(0,0,-.78),R.visible=!1;let C=new g(new X(.72,.38,.72),i);C.position.y=.19,R.add(C);let S=new g(new ye(.2,.28,.72,9),i);S.position.y=.72,R.add(S);let w=new P({color:16707722,emissive:16347926,emissiveIntensity:1.55,roughness:.2}),H=new g(new bi(.32,1),w);H.position.y=1.06,H.scale.set(1.2,1.5,.85),R.add(H);for(let U of[-1,1]){let F=new g(new bi(.24,0),i);F.position.set(U*.78,.14,.18),F.scale.set(1.25,.65,.95),F.rotation.set(.18,.55*U,U*.35),R.add(F);let z=new g(new X(.26,.16,.22),i);z.position.set(U*1.12,.09,-.1),z.rotation.y=U*.48,R.add(z)}let B=new qt(16758578,0,7.5,1.4);B.position.set(0,1.35,.35),R.add(B),e.stambhaFireLights=[B],n.add(R),e.stambhaBrokenGroup=R}}function fg(n,e,t,i){if(e==="ModernCity"){let l=new g(new ct(24,24),new P({color:593183,roughness:.35,metalness:.6}));l.rotation.x=-Math.PI/2,l.receiveShadow=!0,n.add(l);let c=new Ps(20,28,new ke(i),1976635);c.position.y=.01,n.add(c);let h=new g(new Jt(.55,0),new P({color:i,wireframe:!0,emissive:i,emissiveIntensity:.6}));h.position.set(0,1.9,-2.5),n.add(h),t.animatedProps.push({object:h,kind:"ring",phase:0,speed:.6});return}let s=e==="PalaceCourt"?6038067:e==="Battlefield"?4140322:4535592,r=new g(new Ut(8.5,36),new P({color:s,roughness:.78}));r.rotation.x=-Math.PI/2,r.receiveShadow=!0,n.add(r);let o=e==="PalaceCourt"?14264170:e==="Archive"?6898214:7033664,a=new P({color:o,roughness:.72});for(let l of[-2.1,2.1]){let c=new g(new X(.35,3.4,.35),a);c.position.set(l,1.7,-2.4),c.castShadow=!0,n.add(c)}hn(n,-1.5,0,-1.2,.4,t,!0),hn(n,1.5,0,-1.2,2,t,!0)}function pg(n,e,t){let i=new P({color:1976635,roughness:.35,metalness:.55}),s=new P({color:t%2===0?2282478:11032055,emissive:959977,emissiveIntensity:.55}),r=new g(new X(3.8,.22,9.5),i);r.position.set(0,-.11,-1.5),r.receiveShadow=!0,n.add(r);for(let c of[-1.85,1.85]){let h=new g(new X(.12,.25,9.5),s);h.position.set(c,-.09,-1.5),n.add(h)}let o=[[-1.08,2282478],[1.08,16007006]];for(let c=0;c<o.length;c++){let[h,d]=o[c],m=new re;m.position.set(h,1.15,-2.5);let p=new g(new ze(.75,.08,12,32),new P({color:d,emissive:d,emissiveIntensity:.85,roughness:.2}));m.add(p);let u=new g(new Ut(.7,24),new De({color:d,transparent:!0,opacity:.24,side:vt}));m.add(u),n.add(m),e.animatedProps.push({object:p,kind:"portal",phase:c*1.4,speed:1.6})}let a=new P({color:16317180,roughness:.9});for(let c=0;c<6;c++){let h=(c-2.5)*2.1,d=-1.2+c%2*.45,m=new g(new de(.95+c%3*.25,12,10),a);m.scale.set(1.8,.55,1.1),m.position.set(h,d,-5.2-c%2*1.2),n.add(m)}let l=new g(new ye(.14,.14,1.6,12),new P({color:16436245,roughness:.35}));l.rotation.z=Math.PI/2,l.position.set(0,.35,-1),n.add(l),e.animatedProps.push({object:l,kind:"hazard",phase:0,speed:1.9})}function mg(n,e){let t=new P({color:10576438,roughness:.92}),i=new g(new Ut(11,36),t);i.rotation.x=-Math.PI/2,i.receiveShadow=!0,n.add(i);let s=new P({color:8142627,roughness:.88});for(let[l,c,h,d]of[[-3.4,-4.6,2.2,1.4],[.4,-5.8,2.8,1.9],[3.5,-4.3,2,1.3]]){let m=new g(new ye(d*.72,d,h,8),s);m.position.set(l,h*.5-.1,c),m.castShadow=!0,n.add(m)}let r=new P({color:12753761,roughness:.85});for(let l=-2;l<=2;l++){let c=new g(new St(.18,.34,6,8),r);c.rotation.z=Math.PI/2,c.position.set(l*.56,.18,-2.3),c.castShadow=!0,n.add(c)}let o=new P({color:16436245,roughness:.5});for(let l of[-2.2,2.2]){let c=new g(new $e(.22,.58,12),o);c.position.set(l,.29,-1.6),c.castShadow=!0,n.add(c)}let a=new qt(16347926,2.4,8,1.5);a.position.set(0,1.4,-2.6),n.add(a),e.ambientFireLights.push({light:a,baseIntensity:2.4,phase:.6})}function Eg(n,e,t){let i=new P({color:15857145,roughness:.55}),s=new P({color:t%2===0?3359061:4988309,roughness:.55});for(let m=-4;m<=4;m++)for(let p=-3;p<=3;p++){let u=new g(new X(.98,.06,.98),(m+p)%2===0?i:s);u.position.set(m,-.03,p),u.receiveShadow=!0,n.add(u)}let r=new P({color:t%3===0?5195493:t%3===1?1013358:11817737,roughness:.78});for(let m of[-2.45,2.45]){let p=new g(new X(3.4,4.2,.25),r);p.position.set(m,2.1,-2.8),p.receiveShadow=!0,n.add(p)}let o=new g(new X(1.7,1.4,.25),r);o.position.set(0,3.5,-2.8),n.add(o);let a=new P({color:8138002,roughness:.6});for(let m of[-.78,.78]){let p=new g(new X(.14,2.85,.34),a);p.position.set(m,1.425,-2.8),n.add(p)}let l=new g(new X(1.72,.16,.36),a);l.position.set(0,2.86,-2.8),n.add(l);let c=new re;c.position.set(-.7,0,-2.76);let h=new g(new X(1.38,2.75,.08),new P({color:14251782,roughness:.5}));h.position.set(.69,1.375,0),h.castShadow=!0,c.add(h);let d=new g(new de(.08,12,10),new P({color:16436245,metalness:.85,roughness:.2}));d.position.set(1.22,1.25,.07),c.add(d),n.add(c),e.animatedProps.push({object:c,kind:"door",phase:.3,speed:2.2})}function rs(n,e){let t=e.width??12.6,i=e.height??5.4,s=e.backZ??-2.9,r=e.depth??10.5,o=new P({color:e.backColor,roughness:.82}),a=new P({color:e.sideColor??e.backColor,roughness:.84}),l=new g(new X(t,i,.18),o);l.position.set(0,i*.5,s),l.receiveShadow=!0,n.add(l);let c=new g(new X(.18,i,r),a);c.position.set(-t*.5+.09,i*.5,s+r*.5-.1),c.receiveShadow=!0,n.add(c);let h=new g(new X(.18,i,r),a);h.position.set(t*.5-.09,i*.5,s+r*.5-.1),h.receiveShadow=!0,n.add(h);let d=e.trimColor??4674921,m=new P({color:d,roughness:.65}),p=new g(new X(t,.16,.22),m);p.position.set(0,.08,s+.04),n.add(p);let u=new g(new X(t,.35,r),m);u.position.set(0,i+.1,s+r*.5-.1),n.add(u);let f=new g(new X(t,i,.2),o);f.position.set(0,i*.5,s+r-.15),n.add(f);let M=new g(new X(t,.72,.22),m);return M.position.set(0,.36,s+r-.16),n.add(M),o}function gg(n,e){let t=new P({color:6044968,roughness:.78}),i=new g(new ct(14,14),t);i.rotation.x=-Math.PI/2,i.receiveShadow=!0,n.add(i);let s=new g(new X(3.6,.02,2.6),new P({color:10424889,roughness:.88}));s.position.set(0,.01,-.4),s.receiveShadow=!0,n.add(s),rs(n,{backColor:3878738,sideColor:3221063,trimColor:6044968,backZ:-2.9});let r=new qt(14412542,2.2,9.5,1.3);r.position.set(.75,2.65,.65),n.add(r),e.ambientFireLights.push({light:r,baseIntensity:2.2,phase:.1});let o=new g(new X(1.5,1.55,.08),new P({color:8145446,roughness:.65}));o.position.set(1.15,2.25,-2.78),n.add(o);let a=new g(new ct(1.28,1.32),new De({color:12248829}));a.position.set(1.15,2.25,-2.73),n.add(a);let l=new P({color:7877903,roughness:.62}),c=new re;c.position.set(-.88,0,-.58);let h=new g(new X(1.52,.14,2.1),l);h.position.y=.24,h.castShadow=!0,h.receiveShadow=!0,c.add(h);for(let[_,T]of[[-.68,-.95],[.68,-.95],[-.68,.95],[.68,.95]]){let x=new g(new ye(.055,.045,.26,8),l);x.position.set(_,.13,T),x.castShadow=!0,c.add(x)}let d=new g(new X(1.54,.72,.1),l);d.position.set(0,.56,-1),d.castShadow=!0,c.add(d);let m=new g(new X(1.42,.16,1.94),new P({color:16708551,roughness:.8}));m.position.set(0,.38,.02),m.receiveShadow=!0,c.add(m);let p=new g(new X(1.44,.18,1.24),new P({color:15357964,roughness:.75}));p.position.set(0,.39,.34),p.castShadow=!0,c.add(p);let u=new g(new X(1.04,.14,.42),new P({color:16777215,roughness:.68}));u.position.set(0,.51,-.72),c.add(u),n.add(c);let f=new g(new X(.55,.52,.52),l);f.position.set(-1.98,.26,-.82),f.castShadow=!0,n.add(f);let M=new g(new $e(.18,.24,16,1,!0),new P({color:16638023,emissive:16096779,emissiveIntensity:.55,side:vt}));M.position.set(-1.98,.72,-.82),n.add(M);let E=new qt(16758605,2.4,6.5,1.5);E.position.set(-1.98,.66,-.82),n.add(E),e.ambientFireLights.push({light:E,baseIntensity:2.4,phase:.7}),e.spots.bed={x:-.88,y:.47,z:.16,rotY:.16},e.spots.door={x:1.45,y:0,z:-1.35,rotY:-.35}}function Mg(n,e){let t=new g(new ct(14,14),new P({color:4141901,roughness:.72}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new g(new X(4,.02,2.8),new P({color:1013358,roughness:.86}));i.position.set(0,.01,-.2),i.receiveShadow=!0,n.add(i),rs(n,{backColor:3359061,sideColor:2503236,trimColor:7027230,backZ:-2.95});let s=new P({color:14251782,roughness:.7}),r=new P({color:16707722,roughness:.68}),o=new re;o.position.set(-.78,0,-1.28);let a=new g(new X(1.9,.36,.85),s);a.position.y=.22,a.castShadow=!0,a.receiveShadow=!0,o.add(a);let l=new g(new X(1.9,.68,.22),s);l.position.set(0,.56,-.34),l.castShadow=!0,o.add(l);for(let _ of[-.92,.92]){let T=new g(new X(.18,.48,.86),s);T.position.set(_,.38,0),o.add(T)}let c=new g(new X(.32,.28,.14),r);c.position.set(-.55,.48,-.14),c.rotation.z=.18,o.add(c),n.add(o);let h=new P({color:7027230,roughness:.55}),d=new re,m=new g(new X(1.15,.08,.65),h);m.position.set(.08,.34,.12),m.castShadow=!0,d.add(m);let p=new g(new ye(.14,.09,.08,16),new P({color:16317180,roughness:.35}));p.position.set(.08,.42,.12),d.add(p),n.add(d),e.livingRoomTableGroup=d;let u=new g(new X(1.1,.78,.06),h);u.position.set(-.7,2.15,-2.84),n.add(u);let f=new g(new ct(.92,.62),new P({color:16498468,roughness:.5}));f.position.set(-.7,2.15,-2.8),n.add(f);let M=new re;M.position.set(1.25,0,-2.7);let E=new g(new X(.95,2.25,.08),h);E.position.set(.475,1.125,0),E.castShadow=!0,M.add(E),n.add(M),e.animatedProps.push({object:M,kind:"door",phase:.4,speed:.85}),e.spots.sofa={x:-.78,y:.38,z:-.74,rotY:.25},e.spots.door={x:1.45,y:0,z:-1.4,rotY:-.4}}function yg(n,e){let t=new g(new ct(14,14),new P({color:3359061,roughness:.6}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new Ps(12,16,9741240,4674921);i.position.y=.01,n.add(i),rs(n,{backColor:10105874,sideColor:8138002,trimColor:16639626,backZ:-2.85});let s=new g(new X(6.8,.92,.05),new P({color:16708551,roughness:.55}));s.position.set(0,1.32,-2.74),n.add(s);let r=new P({color:4674921,roughness:.55}),o=new P({color:14870768,roughness:.3}),a=new g(new X(3.2,.88,.9),r);a.position.set(0,.44,-1.45),a.castShadow=!0,a.receiveShadow=!0,n.add(a);let l=new g(new X(3.28,.07,.96),o);l.position.set(0,.91,-1.45),n.add(l);let c=new De({color:3718648}),h=new g(new ze(.18,.025,8,20),c);h.rotation.x=Math.PI/2,h.position.set(-.22,.96,-1.4),n.add(h),e.animatedProps.push({object:h,kind:"diya",phase:0,speed:9});let d=new P({color:14251782,metalness:.72,roughness:.25}),m=new g(new ye(.32,.22,.26,20),d);m.position.set(-.22,1.1,-1.4),m.castShadow=!0,n.add(m);let p=new g(new Ut(.3,20),new P({color:16708551,roughness:.28}));p.rotation.x=-Math.PI/2,p.position.set(-.22,1.22,-1.4),n.add(p);for(let M=0;M<5;M++){let E=new g(new de(.075,8,8),new De({color:16777215,transparent:!0,opacity:.3,depthWrite:!1}));E.position.set(-.22+(M%3-1)*.08,1.32+M*.14,-1.4),n.add(E),e.animatedProps.push({object:E,kind:"steam",baseY:1.28,phase:M*1.1,speed:1.7})}let u=new g(new X(2.6,.08,.32),new P({color:7877903,roughness:.65}));u.position.set(0,1.85,-2.6),n.add(u);for(let M=-2;M<=2;M++){let E=[15680580,16096779,2278750,3900150,15381256][M+2],_=new g(new ye(.075,.075,.22,12),new P({color:E,roughness:.35}));_.position.set(M*.42,2,-2.58),n.add(_)}let f=new qt(16775149,3.3,9.5,1.25);f.position.set(0,2.75,.45),n.add(f),e.ambientFireLights.push({light:f,baseIntensity:3.3,phase:.2}),e.spots.counter={x:-.42,y:0,z:-.68,rotY:.3},e.spots.door={x:1.35,y:0,z:-1.15,rotY:-.45}}function Br(n,e,t,i,s,r,o="#0f172a",a="#f59e0b"){let l=document.createElement("canvas");l.width=512,l.height=192;let c=l.getContext("2d");c.fillStyle=o,c.fillRect(0,0,512,192),c.strokeStyle=a,c.lineWidth=10,c.strokeRect(10,10,492,172),c.fillStyle=a,c.font="bold 42px sans-serif",c.textAlign="center",c.fillText(e,256,86),c.fillStyle="#e2e8f0",c.font="600 24px sans-serif",c.fillText(t,256,138);let h=new ln(l);h.colorSpace=Gt;let d=new g(new X(1.48,.56,.05),new P({color:1976635,roughness:.45,metalness:.4}));d.position.set(i,s,r-.02),n.add(d);let m=new g(new ct(1.38,.48),new De({map:h}));m.position.set(i,s,r+.01),n.add(m)}function xg(n,e){let t=new g(new ct(14,14),new P({color:4860970,roughness:.75}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t),rs(n,{backColor:8138002,sideColor:6037518,trimColor:16096779,backZ:-2.9}),Br(n,"MITHAI & KESHAV","FRESH SHAHI HALWAI",0,2.75,-2.76,"#431407","#fbbf24");let i=new P({color:8138002,roughness:.58}),s=new g(new X(2.8,.92,.85),i);s.position.set(0,.46,-1.45),s.castShadow=!0,s.receiveShadow=!0,n.add(s);let r=new P({color:14870768,metalness:.85,roughness:.2}),o=new P({color:16096779,roughness:.45}),a=new P({color:16708551,roughness:.38});for(let h of[-.65,0,.65]){let d=new g(new X(.52,.04,.48),r);d.position.set(h,.94,-1.42),n.add(d);for(let m=-.14;m<=.15;m+=.14)for(let p=-.1;p<=.12;p+=.14){let u=h===0?new g(new X(.11,.08,.11),a):new g(new de(.06,10,8),o);u.position.set(h+m,1,-1.42+p),n.add(u)}}let l=new g(new X(3.2,.1,1.2),new P({color:15357964,roughness:.65}));l.position.set(0,2.35,-1.35),l.rotation.x=.18,n.add(l);for(let h=-5;h<=5;h++){let d=new g(new de(.075,10,8),new P({color:h%2===0?16096779:16436245,roughness:.6}));d.position.set(h*.28,2.15-Math.cos(h*.35)*.14,-.82),n.add(d)}let c=new qt(16758605,3,8,1.4);c.position.set(0,2.15,-1),n.add(c),e.ambientFireLights.push({light:c,baseIntensity:3,phase:.5}),e.spots.counter={x:.38,y:0,z:-.62,rotY:.22}}function Yd(n,e,t,i,s,r,o,a,l=512,c=256){let h=new re;h.position.set(i,s,r),h.rotation.y=o;let d=new g(new X(e+.2,t+.2,.08),a);d.position.z=-.045,h.add(d);let m=new Dr(new ct(e,t),{clipBias:.003,textureWidth:l,textureHeight:c,color:14412542,multisample:0});m.position.z=.002,h.add(m);let p=new g(new ct(.07,t*.92),new De({color:16777215,transparent:!0,opacity:.16}));p.position.set(-e*.34,0,.006),p.rotation.z=-.35,h.add(p),n.add(h)}function Tg(n,e){let t=new P({color:3359061,roughness:.42,metalness:.12}),i=new P({color:6583435,roughness:.45,metalness:.08}),s=new g(new ct(14,14),t);s.rotation.x=-Math.PI/2,s.receiveShadow=!0,n.add(s);for(let O=-4;O<=4;O++)for(let Q=-4;Q<=3;Q++){if((O+Q)%2!==0)continue;let le=new g(new ct(.95,.95),i);le.rotation.x=-Math.PI/2,le.position.set(O*1,.004,Q*1),le.receiveShadow=!0,n.add(le)}rs(n,{backColor:16051425,sideColor:15129288,trimColor:1013358,backZ:-2.9});let r=new g(new X(12.6,1.02,.21),new P({color:1013358,roughness:.45}));r.position.set(0,.51,-2.86),n.add(r),Br(n,"SHAHI SALON","KESHAV STUDIO \u2022 VIP CUTS",2.34,2.26,-2.75,"#0f172a","#f59e0b"),Br(n,"STYLE CHART","1. BAHUBALI  2. FADE  3. KATORA",2.34,1.64,-2.75,"#1e293b","#38bdf8");let o=new P({color:14870768,metalness:.88,roughness:.16});Yd(n,3.25,1.38,-.25,1.92,-2.7,0,o,512,256);let a=new g(new ye(.032,.032,.65,10),o);a.rotation.z=Math.PI/2,a.position.set(-2.5,1.62,-.88),n.add(a),Yd(n,1.42,1.18,-2.14,1.62,-.78,1.04,o,384,320);let l=new g(new X(2.8,.08,.14),new De({color:16776171}));l.position.set(-.25,2.78,-2.7),n.add(l);let c=new qt(16776171,3.2,9.5,1.3);c.position.set(-.25,2.65,-1.25),n.add(c);let h=new g(new X(3.6,.08,.22),new De({color:16708551}));h.position.set(0,3.85,1.2),n.add(h);let d=new P({color:1013358,roughness:.48}),m=new g(new X(6.4,1.2,.12),d);m.position.set(0,1.85,7.25),n.add(m);let p=new g(new X(2.6,.015,2.2),new P({color:1013358,roughness:.9}));p.position.set(-.55,.008,-.78),p.receiveShadow=!0,n.add(p);let u=new re;u.position.set(3.48,1.68,-2.55);let f=new g(new ye(.11,.11,.92,16),new P({color:16317180,roughness:.25}));u.add(f),[14427686,2450411,14427686].forEach((O,Q)=>{let le=new g(new ze(.112,.028,8,18),new P({color:O,roughness:.3}));le.rotation.x=Math.PI/2+.42,le.position.y=-.26+Q*.26,u.add(le)});let M=new P({color:13948120,metalness:.85,roughness:.2});for(let O of[-.5,.5]){let Q=new g(new de(.125,12,10),M);Q.position.y=O,u.add(Q)}n.add(u),e.animatedProps.push({object:u,kind:"hazard",phase:0,speed:3.2});let E=new g(new X(.75,.72,.56),new P({color:16317180,roughness:.32}));E.position.set(-2.98,.36,-2.42),n.add(E);let _=new g(new ye(.28,.2,.18,16),new P({color:16777215,roughness:.22}));_.position.set(-2.98,.78,-2.38),n.add(_);let T=new g(new ye(.02,.02,.24,8),o);T.position.set(-2.98,.92,-2.58),n.add(T);let x=new g(new X(3.3,.08,.36),new P({color:7029795,roughness:.6}));x.position.set(-.25,1.02,-2.6),n.add(x),[14753096,959977,16096779,1096065,9133302].forEach((O,Q)=>{let le=new g(new ye(.055,.055,.22,10),new P({color:O,roughness:.3}));le.position.set(-1.2+Q*.48,1.17,-2.55),n.add(le)});let v=new re;v.position.set(.96,0,-1.26);let b=new g(new X(.46,.8,.36),new P({color:1976635,roughness:.5}));b.position.y=.42,v.add(b);let R=new g(new X(.5,.05,.4),o);R.position.y=.84,v.add(R);let C=new g(new ye(.04,.052,.16,10),new P({color:959977,roughness:.3}));C.position.set(-.14,.94,.04),v.add(C);let S=new g(new X(.05,.05,.14),o);S.position.set(0,.89,.06),v.add(S),[16708551,14742270].forEach((O,Q)=>{let le=new g(new X(.2,.055,.22),new P({color:O,roughness:.85}));le.position.set(.11,.895+Q*.056,-.02),v.add(le)}),n.add(v);let w=new re;w.position.set(-.44,0,-.78),w.rotation.y=.2;let H=new P({color:12131356,roughness:.42}),B=new g(new ye(.36,.4,.08,18),o);B.position.y=.04,w.add(B);let U=new g(new ye(.08,.1,.42,12),o);U.position.y=.25,w.add(U);let F=new g(new X(.76,.16,.72),H);F.position.y=.46,F.castShadow=!0,w.add(F);let z=new g(new X(.74,.76,.14),H);z.position.set(0,.84,-.32),z.rotation.x=-.14,z.castShadow=!0,w.add(z);for(let O of[-.41,.41]){let Q=new g(new X(.08,.08,.62),o);Q.position.set(O,.68,0),w.add(Q)}let V=new g(new X(.46,.05,.22),o);V.position.set(0,.22,.48),w.add(V),n.add(w);let te=new g(new X(1.9,.42,.68),new P({color:2450411,roughness:.6}));te.position.set(1.76,.21,-1.68),te.castShadow=!0,n.add(te),e.spots.sofa={x:-.44,y:.28,z:-.66,rotY:.18},e.spots.counter={x:.34,y:0,z:-.96,rotY:-.36},e.spots.door={x:1.76,y:0,z:-1.45,rotY:-.35}}function wg(n,e){let t=new g(new ct(14,14),new P({color:4927003,roughness:.68}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new P({color:7029795,roughness:.62});rs(n,{backColor:7029795,sideColor:5715482,trimColor:9584654,backZ:-2.9}),Br(n,"SATYAMEVA JAYATE","KESHAV DISTRICT COURT",0,3.05,-2.76,"#451a03","#f59e0b");let s=new g(new X(3.4,1.25,1),i);s.position.set(0,.62,-1.9),s.castShadow=!0,n.add(s);let r=new g(new ze(.32,.04,10,24),new P({color:16096779,metalness:.85,roughness:.2}));r.position.set(0,2.4,-2.76),n.add(r);let o=new g(new X(1.1,.92,.9),i);o.position.set(-.95,.46,-.55),o.castShadow=!0,n.add(o),e.spots.sofa={x:0,y:.42,z:-1.45,rotY:.08},e.spots.counter={x:-.95,y:.1,z:-.35,rotY:.38}}function _g(n,e){let t=new g(new ct(14,14),new P({color:14412542,roughness:.52}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t),rs(n,{backColor:16317180,sideColor:14870768,trimColor:165063,backZ:-2.9}),Br(n,"CITY CLINIC","DR. DIAGNOSTICS \u2022 OPD 1",2.25,2.35,-2.75,"#0c4a6e","#38bdf8");let i=new De({color:15680580}),s=new g(new X(.22,.72,.05),i);s.position.set(0,2.35,-2.78),n.add(s);let r=new g(new X(.72,.22,.05),i);r.position.set(0,2.35,-2.78),n.add(r);let o=new g(new X(1.8,.52,.88),new P({color:959977,roughness:.6}));o.position.set(-.95,.26,-.88),o.castShadow=!0,n.add(o);let a=new g(new X(1.4,.75,.72),new P({color:6583435,roughness:.5}));a.position.set(.85,.38,-.85),a.castShadow=!0,n.add(a),e.spots.bed={x:-.95,y:.52,z:-.82,rotY:.32},e.spots.sofa={x:.85,y:0,z:-.45,rotY:-.35}}function Sg(n,e){let t=new g(new ct(14,14),new P({color:593188,roughness:.35,metalness:.3}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new De({color:3718648}),s=new g(new ze(2.15,.06,12,48),i);s.rotation.x=Math.PI/2,s.position.set(0,.04,0),n.add(s),e.animatedProps.push({object:s,kind:"ring",phase:0,speed:.4});let r=new g(new ze(2.7,.08,12,48),new De({color:11032055}));r.position.set(0,1.9,-2.5),n.add(r),e.animatedProps.push({object:r,kind:"portal",phase:.4,speed:.8});let o=new P({color:1976635,metalness:.55,roughness:.3});[-.95,.95].forEach(l=>{let c=new g(new ye(.38,.44,.82,16),o);c.position.set(l,.41,-.35),c.castShadow=!0,n.add(c)});let a=new Ji(3718648,8.5,16,Math.PI/5,.4);a.position.set(0,4.6,1.5),n.add(a),n.add(a.target),e.animatedProps.push({object:a,kind:"spotlight",phase:0,speed:1.5})}function vg(n,e){let t=new g(new ct(14,14),new P({color:7041664,roughness:.85}));t.rotation.x=-Math.PI/2,t.receiveShadow=!0,n.add(t);let i=new P({color:10105874,roughness:.82}),s=new P({color:16708551,roughness:.55}),r=new De({color:16638023});[-2.6,2.6].forEach(h=>{let d=new g(new X(3,2.2,.28),i);d.position.set(h,1.1,-2.4),d.castShadow=!0,n.add(d)}),[-1.08,1.08].forEach(h=>{let d=new g(new X(.38,2.55,.38),i);d.position.set(h,1.28,-2.35),d.castShadow=!0,n.add(d);let m=new g(new X(.46,.12,.46),s);m.position.set(h,2.58,-2.35),n.add(m);let p=new g(new de(.11,10,8),r);p.position.set(h,2.74,-2.35),n.add(p)});let o=new re;o.position.set(-.92,0,-2.35);let a=new P({color:1976635,metalness:.65,roughness:.35});for(let h of[.35,1.85]){let d=new g(new X(1.84,.08,.08),a);d.position.set(.92,h,0),o.add(d)}for(let h=0;h<=7;h++){let d=new g(new ye(.025,.025,2.05,8),a);d.position.set(.08+h*.24,1.05,0),d.castShadow=!0,o.add(d)}let l=new g(new X(.14,.16,.08),new P({color:16096779,metalness:.85,roughness:.2}));l.position.set(1.72,1.12,.08),o.add(l),n.add(o),e.animatedProps.push({object:o,kind:"door",phase:.1,speed:.7});let c=new g(new ye(.09,.11,3.8,12),new P({color:4674921,metalness:.5,roughness:.5}));c.position.set(2.15,1.9,-1.6),n.add(c),Lr(n,-2.75,-1.25,1.05,1409085,.3,e),e.spots.door={x:0,y:0,z:-1.35,rotY:.1}}function bg(n,e){let t=new P({color:3875606,roughness:.72}),i=new P({color:6042653,roughness:.65}),s=new P({color:16041038,metalness:.85,roughness:.25}),r=new P({color:1920728,roughness:.45,metalness:.2}),o=new P({color:8330525,roughness:.82}),a=new g(new Ut(10,44),t);a.rotation.x=-Math.PI/2,a.receiveShadow=!0,n.add(a);let l=new g(new X(3.6,.02,2.2),o);l.position.set(0,.015,.1),l.receiveShadow=!0,n.add(l);for(let f of[-2.4,2.4]){let M=new g(new X(2,3.1,.45),i);M.position.set(f,1.55,-2.9),M.castShadow=!0,n.add(M);for(let E of[.85,1.65,2.45]){let _=new g(new X(1.75,.22,.48),s);_.position.set(f,E,-2.9),n.add(_)}}let c=new g(new ye(.42,.56,1.05,20),i);c.position.set(0,.525,-2.35),c.castShadow=!0,n.add(c);let h=new re;h.position.set(0,1.55,-2.35);let d=new g(new de(.46,24,18),r);h.add(d);let m=new g(new ze(.55,.032,10,42),s);h.add(m);let p=new g(new ze(.51,.024,10,42),s);p.rotation.x=Math.PI/2,h.add(p),n.add(h),e.animatedProps.push({object:h,kind:"ring",phase:0,speed:.45});let u=new qt(16639626,3.2,8,1.4);u.position.set(0,2.65,-1.65),n.add(u),e.ambientFireLights.push({light:u,baseIntensity:3.2,phase:.4})}function Rg(n,e,t){let i=new P({color:988970,roughness:.5,metalness:.25}),s=new P({color:1976635,roughness:.45,metalness:.35}),r=new De({color:t||"#38bdf8"}),o=new g(new Ut(10,44),i);o.rotation.x=-Math.PI/2,o.receiveShadow=!0,n.add(o);let a=new g(new ze(2.3,.04,10,48),r);a.rotation.x=Math.PI/2,a.position.y=.02,n.add(a);let l=[[-3.6,-4.2,1.1,4.2],[-2.1,-4.6,1,5.1],[-.4,-5,1.25,5.8],[1.4,-4.6,1,4.8],[3.1,-4.2,1.15,4]];for(let[d,m,p,u]of l){let f=new g(new X(p,u,.9),s);f.position.set(d,u*.5,m),n.add(f);for(let M=1;M<u-.5;M+=.95){let E=new g(new X(p*.72,.14,.94),r);E.position.set(d,M,m),n.add(E)}}let c=new g(new ze(1.8,.035,10,48),r);c.position.set(0,2.6,-3.1),n.add(c),e.animatedProps.push({object:c,kind:"ring",phase:.4,speed:.35});let h=new qt(t||"#38bdf8",2.8,9,1.4);h.position.set(0,2.8,-1.8),n.add(h),e.ambientFireLights.push({light:h,baseIntensity:2.8,phase:.6})}function qd(n,e,t,i,s){let{top:r,mid:o,bot:a,sunColor:l,sunIntensity:c,fogDensity:h}=sg(i,e.palette);n.fog=new or(o,h);let d=new de(28,32,20),m=new an({side:cn,depthWrite:!1,uniforms:{uTop:{value:new ke(r)},uMid:{value:new ke(o)},uBot:{value:new ke(a)}},vertexShader:`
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
    `}),p=new g(d,m);n.add(p);let u=new Mr(l,a,.85);n.add(u);let f=new Hs(l,c);f.position.set(2.8,5.2,3.8),f.castShadow=!0,f.shadow.mapSize.set(1024,1024),f.shadow.camera.near=.5,f.shadow.camera.far=16,f.shadow.camera.left=-4,f.shadow.camera.right=4,f.shadow.camera.top=4,f.shadow.camera.bottom=-4,f.shadow.bias=-8e-4,n.add(f);let M=new Hs(e.palette.secondaryHex,.65);M.position.set(-3,3.4,-3.5),n.add(M);let E=new re;n.add(E);let _={group:E,skyMaterial:m,keyLight:f,hemiLight:u,ambientFireLights:[],animatedProps:[],backdropTextures:s,spots:{},dynamicSpots:{}};if(e.sceneBlueprint)return Sc(E,e.sceneBlueprint,_.dynamicSpots),_;if(s.length>0){let T=new g(new ct(14,14),new Er({opacity:.42}));T.rotation.x=-Math.PI/2,T.receiveShadow=!0,E.add(T);let x=!!e.stageLayout?.templateBackdrop,v=e.width/e.height,b=x?6.2:9.4,R=b*v,C=new g(new ct(R,b),new De({map:s[0],depthWrite:!1,fog:!1}));return C.position.set(0,x?1.32:2.15,x?-2.1:-4.8),E.add(C),_.backdropMesh=C,_}switch(t){case"Temple":rg(E,_);break;case"ForestAshram":og(E,_);break;case"RiverGhat":ag(E,_);break;case"Cosmos":lg(E,_,e.palette.primaryHex);break;case"ComedyStage":cg(E,_);break;case"ChaiStall":hg(E,_);break;case"SkyGauntlet":pg(E,_,e.uniqueVariant??e.seed??0);break;case"TankArena":mg(E,_);break;case"DoorwaySet":Eg(E,_,e.uniqueVariant??e.seed??0);break;case"Himalaya":dg(E,_);break;case"PalaceCourt":{let T=[e.title,e.leftCharacter?.name,e.rightCharacter?.name,...e.supportingCast.map(v=>v.name)].join(" "),x=/narasimha|narsimha|hiranyakashipu|prahlad|नरसिंह|नृसिंह|हिरण्यकशिपु|प्रह्लाद|खंभ|स्तंभ/i.test(T);ug(E,_,x);break}case"Bedroom":gg(E,_);break;case"LivingRoom":Mg(E,_);break;case"Kitchen":yg(E,_);break;case"SweetShop":xg(E,_);break;case"BarberShop":Tg(E,_);break;case"Courtroom":wg(E,_);break;case"DoctorClinic":_g(E,_);break;case"Classroom":Sc(E,Od(),_.dynamicSpots);break;case"QuizStudio":Sg(E,_);break;case"Archive":bg(E,_);break;case"ModernCity":Rg(E,_,e.palette.primaryHex);break;case"NeighborhoodGate":vg(E,_);break;default:fg(E,t,_,e.palette.primaryHex);break}return(t==="Temple"||t==="PalaceCourt"||t==="Himalaya"||t==="ForestAshram"||t==="RiverGhat"||t==="Cosmos")&&(_.trialProps=zd(E)),t==="LivingRoom"&&(_.comedyGags=Wd(E)),_}function Zd(n,e,t,i,s,r,o=!1,a="none",l=0,c=.5,h){for(let d of n.ambientFireLights)d.light.intensity=d.baseIntensity*(.86+.14*Math.sin(e*9.5+d.phase));for(let d of n.animatedProps)if(d.kind==="bell")d.object.rotation.z=Math.sin(e*d.speed+d.phase)*.16;else if(d.kind==="sway")d.object.rotation.z=Math.sin(e*d.speed+d.phase)*.035;else if(d.kind==="ring")d.object.rotation.z=e*d.speed+d.phase,d.object.rotation.y=Math.sin(e*.4+d.phase)*.25;else if(d.kind==="diya")d.object.scale.y=.85+.22*Math.sin(e*d.speed+d.phase),d.object.scale.x=.92+.12*Math.cos(e*d.speed*1.1+d.phase);else if(d.kind==="steam"){let m=(e*.55+d.phase)%1;d.object.position.y=(d.baseY??1.16)+m*.65,d.object.scale.setScalar(.75+m*1.15);let p=d.object.material;p.opacity=Math.sin(m*Math.PI)*.28}else if(d.kind==="spotlight"){let m=d.object;m.target.position.set(Math.sin(e*d.speed+d.phase)*1.1,.8,0),m.target.updateMatrixWorld()}else if(d.kind==="portal"){d.object.rotation.z=e*d.speed+d.phase;let m=.94+.08*Math.sin(e*3.8+d.phase);d.object.scale.setScalar(m)}else d.kind==="door"?d.object.rotation.y=.35+Math.sin(e*d.speed+d.phase)*.48:d.kind==="hazard"&&(d.object.rotation.y=e*d.speed+d.phase);if(n.poleStarGroup&&n.poleStarMat){let d=Math.max(0,Math.min(1,(t-.55)/.35));n.poleStarGroup.visible=d>.02,n.poleStarGroup.rotation.y=e*.8,n.poleStarMat.opacity=d*.28}if(n.stambhaWholeGroup&&n.stambhaBrokenGroup&&(n.stambhaWholeGroup.visible=!o,n.stambhaBrokenGroup.visible=o),n.stambhaFireLights){let d=o?3.8+Math.sin(e*14)*.55:0;n.stambhaFireLights.forEach(m=>{m.intensity=d})}if(n.trialProps&&Vd(n.trialProps,e,a,l,c),n.livingRoomTableGroup&&(n.livingRoomTableGroup.visible=!h?.hasFuneralShroud),n.comedyGags&&Xd(n.comedyGags,e,h?.hasFuneralShroud??!1,h?.shroudOpen??!1,h?.hazardMode??"none",c),n.backdropMesh&&n.backdropTextures.length>0){let d=Math.max(0,i)%n.backdropTextures.length,m=n.backdropMesh.material;if(m.map!==n.backdropTextures[d]&&(m.map=n.backdropTextures[d],m.needsUpdate=!0),r?.templateBackdrop){let p=r.templateMotion==="AutoSmooth"?["GentleZoom","OrbitRound","ZoomOut","SlowPan","GentleRotate"][Math.max(0,i>=0?i:Math.floor(e/5.5))%5]:r.templateMotion;if(n.backdropMesh.rotation.z=0,n.backdropMesh.position.y=1.32,p==="GentleZoom"){let u=1+.06*(.5-.5*Math.cos(e*Math.PI*2/20));n.backdropMesh.scale.setScalar(u),n.backdropMesh.position.x=0}else if(p==="ZoomOut"){let u=1.1-.09*(.5-.5*Math.cos(e*Math.PI*2/20));n.backdropMesh.scale.setScalar(u),n.backdropMesh.position.x=0}else if(p==="SlowPan")n.backdropMesh.scale.setScalar(1.08),n.backdropMesh.position.x=Math.sin(e*Math.PI*2/32)*.16;else if(p==="OrbitRound"){let u=e*Math.PI*2/22;n.backdropMesh.scale.setScalar(1.1),n.backdropMesh.position.x=Math.sin(u)*.13,n.backdropMesh.position.y=1.32+(Math.sin(u+1.25)-Math.sin(1.25))*.055}else if(p==="GentleRotate"){let u=1.08+.03*(.5-.5*Math.cos(e*Math.PI*2/20));n.backdropMesh.scale.setScalar(u),n.backdropMesh.position.x=0,n.backdropMesh.rotation.z=.032*Math.sin(e*Math.PI*2/18)}else n.backdropMesh.scale.setScalar(1),n.backdropMesh.position.x=0}else{let p=s*s*(3-2*s);n.backdropMesh.scale.setScalar(1.04+.09*p),n.backdropMesh.position.x=(d%2===0?1:-1)*.14*(p-.5)}}}function Jd(n,e,t,i,s,r){let o=new re;n.add(o);let a=document.createElement("canvas");a.width=64,a.height=64;let l=a.getContext("2d"),c=l.createRadialGradient(32,32,2,32,32,30);c.addColorStop(0,"rgba(255,255,255,1)"),c.addColorStop(.35,"rgba(255,255,255,0.75)"),c.addColorStop(1,"rgba(255,255,255,0)"),l.fillStyle=c,l.fillRect(0,0,64,64);let h=new ln(a),d="upward";t==="ComedyBurst"||e==="ComedyStage"?d="star":e==="ForestAshram"?d="firefly":e==="Himalaya"?d="snow":(t==="DivineAura"||e==="PalaceCourt")&&(d="petal");let m=110,p=new Float32Array(m*3),u=new Float32Array(m*3),f=new Float32Array(m*3),M=new ke(i),E=new ke(s),_=new ke(16775126),T=(r^2654435769)>>>0,x=()=>(T=Math.imul(1664525,T)+1013904223>>>0,T/4294967296);for(let ge=0;ge<m;ge++){let be=(x()-.5)*6.2,Ce=x()*4.2,Ge=(x()-.5)*4.5-.4;p[ge*3]=be,p[ge*3+1]=Ce,p[ge*3+2]=Ge,f[ge*3]=x()*6.283,f[ge*3+1]=.4+x()*.9,f[ge*3+2]=be;let G=ge%3===0?M:ge%3===1?E:_;u[ge*3]=G.r,u[ge*3+1]=G.g,u[ge*3+2]=G.b}let v=new Yt;v.setAttribute("position",new on(p,3)),v.setAttribute("color",new on(u,3));let b=new Yi({size:d==="star"?.065:.12,map:h,vertexColors:!0,transparent:!0,opacity:d==="star"?.16:.78,blending:Jn,depthWrite:!1}),R=new Rs(v,b);d==="star"&&(R.visible=!1),o.add(R);let C=36,S=new Float32Array(C*3),w=new Yt;w.setAttribute("position",new on(S,3));let H=new Yi({size:.16,map:h,color:16638023,transparent:!0,opacity:0,blending:Jn,depthWrite:!1}),B=new Rs(w,H);o.add(B);let U=[];if(e!=="ModernCity"&&d!=="star")for(let ge=0;ge<4;ge++){let be=new an({transparent:!0,depthWrite:!1,side:vt,blending:Jn,uniforms:{uColor:{value:new ke(i)},uOpacity:{value:.08}},vertexShader:`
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
        `}),Ce=new g(new $e(.85,7.2,20,1,!0),be);Ce.position.set(-1.6+ge*1.05,2.6,-1.9),Ce.rotation.z=-.32+ge*.1,o.add(Ce),U.push(Ce)}let F=[];for(let ge=0;ge<7;ge++){let be=new g(new de(.036,10,8),new De({color:s,transparent:!0,opacity:0,blending:Jn,depthWrite:!1}));o.add(be),F.push(be)}let z=new re,V=new De({color:8246268,transparent:!0,opacity:.85});for(let ge=0;ge<3;ge++){let be=new re,Ce=.06+ge*.028,Ge=new g(new X(Ce*1.6,Ce*.35,Ce*.35),V);Ge.position.y=Ce*.7;let G=new g(new X(Ce*1.8,Ce*.32,Ce*.35),V);G.rotation.z=.72;let j=new g(new X(Ce*1.6,Ce*.35,Ce*.35),V);j.position.y=-Ce*.7,be.add(Ge,G,j),z.add(be)}z.visible=!1,o.add(z);let te=new re,O=new De({color:16436245,side:vt});for(let ge=0;ge<6;ge++){let be=ge/6*Math.PI*2,Ce=new g(new $e(.036,.16,4),O);Ce.position.set(Math.cos(be)*.22,Math.sin(be)*.22,0),Ce.rotation.z=be-Math.PI/2,te.add(Ce)}te.visible=!1,o.add(te);let Q=new re,le=new De({color:16638023});for(let ge=0;ge<3;ge++){let be=new g(new Jt(.068,0),le);Q.add(be)}Q.visible=!1,o.add(Q);let Se=new re,he=new De({color:14870768,transparent:!0,opacity:.55});for(let ge=0;ge<4;ge++){let be=new g(new de(.085,8,6),he);Se.add(be)}Se.visible=!1,o.add(Se);let fe=new re,J=new De({color:1120295,transparent:!0,opacity:.94});for(let ge=0;ge<12;ge++){let be=new g(new X(.068,.022,.024),J);fe.add(be)}fe.visible=!1,o.add(fe);let ue=new re,pe=new De({color:16708338,transparent:!0,opacity:.85}),ve=new De({color:15680580,transparent:!0,opacity:.92});for(let ge=0;ge<6;ge++){let be=new g(new de(.065+ge%2*.022,8,6),ge%3===2?ve:pe);ue.add(be)}ue.visible=!1,o.add(ue);let W=new re,Te=new De({color:8246268,transparent:!0,opacity:.82});for(let ge=0;ge<10;ge++){let be=new g(new de(.024,6,5),Te);W.add(be)}W.visible=!1,o.add(W);let $=new re,ne=[16436245,16638023,3718648,16020150,4906624];for(let ge=0;ge<10;ge++){let be=new g(new Jt(.062+ge%2*.025,0),new De({color:ne[ge%ne.length],transparent:!0,opacity:.94}));$.add(be)}$.visible=!1,o.add($);let _e=new re,oe=new De({color:13358561,transparent:!0,opacity:.72}),L=new De({color:15857145,transparent:!0,opacity:.78});for(let ge=0;ge<8;ge++){let be=new g(new de(.095+ge%3*.028,8,6),ge%2===0?oe:L);_e.add(be)}return _e.visible=!1,o.add(_e),{group:o,ambientPoints:R,ambientPositions:p,ambientSeeds:f,burstPoints:B,burstPositions:S,burstMat:H,streamDots:F,godRays:U,particleMode:d,sleepZGroup:z,shockBurstGroup:te,dizzyStarsGroup:Q,dustGroup:Se,hairCutGroup:fe,angrySteamGroup:ue,sprayMistGroup:W,celebrateStarsGroup:$,brakeSmokeGroup:_e}}function Kd(n,e,t,i,s,r,o,a,l,c,h="none",d="none",m=0,p=0,u=!1,f="calm",M="calm",E=!1,_=null){let T=n.ambientPositions.length/3,x=n.particleMode==="snow"||n.particleMode==="petal"&&t>.6;for(let $=0;$<T;$++){let ne=n.ambientSeeds[$*3],_e=n.ambientSeeds[$*3+1],oe=n.ambientSeeds[$*3+2];if(n.particleMode==="firefly")n.ambientPositions[$*3]=oe+Math.sin(e*.9*_e+ne)*.45,n.ambientPositions[$*3+1]=.4+(($*.17+Math.sin(e*.65+ne)*.6)%2.8+2.8)%2.8;else{let L=((e*.14*_e+ne*.15)%1+1)%1;n.ambientPositions[$*3]=oe+Math.sin(e*1.1+ne)*.25,n.ambientPositions[$*3+1]=x?3.9-L*3.8:.15+L*3.8}}n.ambientPoints.geometry.attributes.position.needsUpdate=!0;for(let $=0;$<n.godRays.length;$++){let _e=n.godRays[$].material;_e.uniforms.uOpacity.value=.075+.04*Math.sin(e*.8+$*1.1)}let v=n.particleMode==="star",b=i==="Left"||i==="Right",R=i==="Left"?l:c;for(let $=0;$<n.streamDots.length;$++){let ne=n.streamDots[$],_e=ne.material;if(!b||v){_e.opacity=0;continue}let oe=i==="Left"?s+.2:r-.2,L=i==="Left"?r-.2:s+.2,ge=(e*1.35+$/n.streamDots.length)%1;ne.position.set(oe+(L-oe)*ge,1.38+Math.sin(ge*Math.PI)*.42+Math.sin(e*7+$)*.03,-.38+Math.cos(e*6+$)*.06),_e.color.set(R),_e.opacity=Math.sin(ge*Math.PI)*.22}if(b&&(v?u:(o==="laughing"||o==="surprised"||o==="proud"||u)&&(a<.4||u))){let $=Math.min(1,a/.4),ne=i==="Left"?s:r;n.burstMat.color.setHex(o==="angry"?16347926:16638023);let _e=n.burstPositions.length/3;for(let oe=0;oe<_e;oe++){let L=oe/_e*Math.PI*2,ge=.68+$*.92;n.burstPositions[oe*3]=ne+Math.cos(L)*ge,n.burstPositions[oe*3+1]=1.55+Math.sin(L)*ge*.85-$*.16,n.burstPositions[oe*3+2]=v?-1.08:-.42}n.burstPoints.geometry.attributes.position.needsUpdate=!0,n.burstMat.opacity=(1-$*.82)*(v?.36:.45)}else n.burstMat.opacity=0;let S=h==="sleeping";if(S||d==="sleeping"){n.sleepZGroup.visible=!0;let $=S?s:r,ne=(S?m:p)+.62,_e=S&&m>.25?-.78:-.35;n.sleepZGroup.children.forEach((oe,L)=>{let ge=(e*.55+L*.33)%1;oe.position.set($+Math.sin(e*2.2+L)*.12+ge*.14,ne+ge*.65,_e),oe.rotation.z=Math.sin(e*1.8+L)*.22;let be=Math.sin(ge*Math.PI)*.85;oe.scale.setScalar(Math.max(.01,be))})}else n.sleepZGroup.visible=!1;let H=E?0:i==="Right"?r:s,B=E?.04:i==="Right"?p:m,U=E?"corpseSnapUp":i==="Right"?d:h,F=v&&(E||u||(U==="shockedFall"||U==="wakingUp"||o==="surprised")&&a<.42),z=v&&(h==="punching"||h==="kicking"),V=v&&(d==="punching"||d==="kicking"),te=z?h:d,O=z||V?fi(e,te).recoil:0;if(O>.08){let $=z?r:s,ne=z?p:m;n.shockBurstGroup.visible=!0,n.shockBurstGroup.position.set($+(z?-.28:.28),ne+(te==="kicking"?.95:1.45),-.05),n.shockBurstGroup.rotation.z=e*3.1,n.shockBurstGroup.scale.setScalar(.45+O*.85)}else if(F){n.shockBurstGroup.visible=!0,n.shockBurstGroup.position.set(H,B+2.08,-.18),n.shockBurstGroup.rotation.z=e*2.2;let $=.88+.18*Math.sin(e*16);n.shockBurstGroup.scale.setScalar($)}else n.shockBurstGroup.visible=!1;if(h==="slapForehead"||d==="slapForehead"||o==="confused"){n.dizzyStarsGroup.visible=!0;let $=d==="slapForehead"?r:h==="slapForehead"?s:H,ne=(d==="slapForehead"?p:h==="slapForehead"?m:B)+1.82;n.dizzyStarsGroup.children.forEach((_e,oe)=>{let L=e*4.5+oe/3*Math.PI*2;_e.position.set($+Math.cos(L)*.28,ne+Math.sin(L*2)*.04,Math.sin(L)*.24),_e.rotation.y=e*5})}else n.dizzyStarsGroup.visible=!1;let le=h==="walking"||h==="running";if(le||(d==="walking"||d==="running")){n.dustGroup.visible=!0;let $=le?s:r,ne=(le?m:p)+.06;n.dustGroup.children.forEach((_e,oe)=>{let L=(e*(h==="running"||d==="running"?3.2:1.8)+oe*.25)%1;_e.position.set($-L*.35+(oe%2===0?-.1:.1),ne+L*.28,-.05),_e.scale.setScalar(Math.max(.01,Math.sin(L*Math.PI)*1.25))})}else n.dustGroup.visible=!1;let he=h==="cutting";if(he||d==="cutting"){n.hairCutGroup.visible=!0;let $=he?r:s,ne=(he?p:m)+1.44,_e=-.6;n.hairCutGroup.children.forEach((oe,L)=>{let ge=(e*2.25+L*.13)%1,be=(L%2===0?1:-1)*(.09+ge*.28);oe.position.set($+be+Math.sin(e*7+L)*.04,ne-ge*1.12,_e+.08),oe.rotation.set(e*6+L,L*.9,e*8),oe.scale.setScalar(Math.max(.08,Math.sin(ge*Math.PI)*1.25))})}else n.hairCutGroup.visible=!1;let J=f==="angry",ue=M==="angry";if(J||ue||E){n.angrySteamGroup.visible=!0;let $=E?0:ue?r:s,ne=(E?.06:ue?p:m)+1.54,_e=E?-.06:ue?-.68:-.58;n.angrySteamGroup.children.forEach((oe,L)=>{let ge=L%2===0?-1:1,be=(e*2.4+Math.floor(L/2)*.34)%1;oe.position.set($+ge*(.24+be*.22),ne+be*.36,_e),oe.scale.setScalar(Math.max(.05,Math.sin(be*Math.PI)*.68))})}else n.angrySteamGroup.visible=!1;let pe=h==="spraying";if(pe||d==="spraying"){n.sprayMistGroup.visible=!0;let $=pe?r:s,ne=(pe?p:m)+1.48,_e=pe?s:r;n.sprayMistGroup.children.forEach((oe,L)=>{let ge=(e*3.6+L*.1)%1,be=(L%5-2)*.055;oe.position.set(_e+($-_e)*(.35+ge*.65),ne+be+Math.sin(ge*3)*.04,-.62),oe.scale.setScalar(Math.max(.1,(1-ge*.4)*1.15))})}else n.sprayMistGroup.visible=!1;if(h==="celebrate"||d==="celebrate"||f==="proud"||M==="proud"||_==="tada"||_==="coin"){n.celebrateStarsGroup.visible=!0;let $=d==="celebrate"||M==="proud"?r:h==="celebrate"||f==="proud"?s:H,ne=(d==="celebrate"||M==="proud"?p:h==="celebrate"||f==="proud"?m:B)+1.55;n.celebrateStarsGroup.children.forEach((_e,oe)=>{let L=(e*1.9+oe*.12)%1,ge=oe/10*Math.PI*2+e*2.2,be=.24+L*.46;_e.position.set($+Math.cos(ge)*be,ne+Math.sin(ge)*.22+L*.44,-.46+Math.sin(ge)*.16),_e.rotation.set(e*4+oe,e*5,oe),_e.scale.setScalar(Math.max(.05,Math.sin(L*Math.PI)*1.25))})}else n.celebrateStarsGroup.visible=!1;if(h==="brakeStop"||d==="brakeStop"||h==="hazardTruck"||d==="hazardTruck"||_==="brake"){n.brakeSmokeGroup.visible=!0;let $=d==="brakeStop"||d==="hazardTruck"?r:h==="brakeStop"||h==="hazardTruck"?s:H,ne=(d==="brakeStop"||d==="hazardTruck"?p:h==="brakeStop"||h==="hazardTruck"?m:B)+.12;n.brakeSmokeGroup.children.forEach((_e,oe)=>{let L=(e*2.8+oe*.14)%1,ge=oe%2===0?-1:1;_e.position.set($+ge*(.14+L*.62),ne+L*.42,-.45+oe%3*.08),_e.scale.setScalar(Math.max(.08,Math.sin(L*Math.PI)*1.55))})}else n.brakeSmokeGroup.visible=!1}function $d(n){let e=(n??"calm").trim().toLowerCase();return e==="laugh"||e==="laughing"||e==="excited"?"laughing":e==="smug"||e==="sarcastic"||e==="mischievous"||e==="deadpan"||e==="playful"?"smug":e==="scared"||e==="panicked"||e==="panic"||e==="nervous"||e==="terrified"?"scared":e==="surprised"||e==="shocked"||e==="gasp"?"surprised":e==="angry"||e==="shouting"||e==="determined"?"angry":e==="sad"||e==="worried"?"sad":e==="happy"||e==="loving"||e==="hopeful"||e==="relieved"?"happy":e==="proud"||e==="dramatic"?"proud":e==="confused"||e==="shy"?"confused":"calm"}function Qd(n){switch(n){case"CosmosSacred3D":return"Cosmos";case"HistoryChronicle3D":return"Archive";case"NeonCyberGrid3D":return"ModernCity";case"SereneNatureGlow":return"ForestAshram";case"ComedyStage3D":return"ComedyStage";default:return"Temple"}}function Cg(n,e){let t=n.sceneRuns??[];if(t.length===0){let l=Math.max(0,Math.min(1,e/Math.max(1,n.durationSeconds))),c=Qd(n.theme);return n.hasCharacters&&n.turns.length>=5&&n.theme==="VedicTempleSunrise3D"&&(c=l<.34?"Temple":l<.68?"ForestAshram":"Cosmos"),{setting:c,timeOfDay:"Dawn",sceneIndex:0,startSeconds:0,localProgress:l}}let i=0;for(;i+1<t.length&&e>=t[i+1].startSeconds;)i++;let s=t[i],r=s.endSeconds>0?s.endSeconds:n.durationSeconds,o=Math.max(0,Math.min(1,(e-s.startSeconds)/Math.max(.5,r-s.startSeconds)));return{setting:s.setting==="Auto"?Qd(n.theme):s.setting,timeOfDay:s.timeOfDay==="Auto"?"Dawn":s.timeOfDay,sceneIndex:Math.max(0,s.sceneIndex),startSeconds:s.startSeconds,localProgress:o,activeCharacters:s.activeCharacters,characterEntryAt:s.characterEntryAt}}async function Ag(n){let e=[];for(let t=0;t<n.backdropCount;t++){let i=await fetch(`/backdrop/${t}.rgba`);if(!i.ok)continue;let s=new Uint8Array(await i.arrayBuffer());if(s.byteLength!==n.width*n.height*4)continue;let r=new ar(s,n.width,n.height,Tn);r.flipY=!0,r.colorSpace=Gt,r.needsUpdate=!0,e.push(r)}return e}function Hg(n,e){let t=n.speechEnvelope;if(!t||t.length===0)return .35;let i=Math.max(0,Math.min(t.length-1,e));return t[i]??0}function Pg(n,e){return n.turns.find(t=>!t.isTitleHook&&e>=t.startSeconds-.005&&e<=t.endSeconds+.005)}function jd(n,e,t,i){if(t)return t;let s=n.turns.filter(r=>!r.isTitleHook);if(s.length!==0){if(e<s[0].startSeconds)return s[0].action==="sleeping"||s[0].action==="sitting"?s[0]:void 0;for(let r=s.length-1;r>=0;r--)if(s[r].endSeconds<=e){let o=s[r],a=r+1<s.length?s[r+1]:void 0;return a&&a.sceneBackdropCue!==o.sceneBackdropCue&&e>=a.startSeconds-.1?a:!o.sceneBackdropCue||o.sceneBackdropCue.startsWith(i)?o:void 0}}}function eu(n,e){let t=e?1.55:2.55,i=(n.x-.5)*2*t,s=Math.max(0,(.72-n.y)*2.2);return{x:i,y:s,scale:Math.max(.5,Math.min(1.8,n.scale||1))}}function Ig(n){n.traverse(e=>{let t=e;t.isReflector&&t.dispose&&t.dispose();let i=e;i.geometry&&i.geometry.dispose();let s=i.material;Array.isArray(s)?s.forEach(r=>r?.dispose()):s&&s.dispose()})}async function Dg(){try{let n=await fetch("/job.json");if(!n.ok)throw new Error(`Failed to load /job.json: ${n.status}`);let e=await n.json(),t=document.getElementById("stage");t.width=e.width,t.height=e.height;let i=new La({canvas:t,antialias:!0,preserveDrawingBuffer:!0,powerPreference:"high-performance"});i.setSize(e.width,e.height,!1),i.setPixelRatio(1),i.shadowMap.enabled=!0,i.shadowMap.type=No,i.toneMapping=qo,i.toneMappingExposure=1.08,i.outputColorSpace=Gt;let s=await Ag(e),r=i.getContext(),o=e.width*e.height*4,a=new Uint8Array(o),l=e.height>e.width,c=Dd(e),h=null,d=null;if(e.showWatermark!==!1&&(e.footerLabel||e.isComedyMode)){let W=Math.round(Math.max(158,Math.min(212,e.width*.17))),Te=Math.round(W*.26),$=document.createElement("canvas");$.width=512,$.height=132;let ne=$.getContext("2d");ne.fillStyle="rgba(15, 23, 42, 0.78)",ne.beginPath(),ne.roundRect(6,6,500,120,26),ne.fill(),ne.strokeStyle="#f59e0b",ne.lineWidth=4,ne.stroke(),ne.fillStyle="#f59e0b",ne.beginPath(),ne.arc(64,66,36,0,Math.PI*2),ne.fill(),ne.fillStyle="#0f172a",ne.font="bold 34px sans-serif",ne.textAlign="center",ne.textBaseline="middle",ne.fillText("KS",64,68);let _e=(e.footerLabel&&e.footerLabel.trim().length>0?e.footerLabel.trim():"KESHAV STUDIO").toUpperCase().slice(0,18);ne.fillStyle="#f8fafc",ne.font="bold 28px sans-serif",ne.textAlign="left",ne.fillText(_e,118,54),ne.fillStyle="#fbbf24",ne.font="600 18px sans-serif",ne.fillText("ANIMSTUDIO 3D",118,90);let oe=new ln($);oe.colorSpace=Gt;let L=new De({map:oe,transparent:!0,depthTest:!1,depthWrite:!1}),ge=new g(new ct(W,Te),L),be=l?18:22,Ce=l?62:16;ge.position.set(e.width-W*.5-be,e.height-Te*.5-Ce,0),h=new Xi,h.add(ge),d=new Ki(0,e.width,e.height,0,-10,10),i.autoClear=!1}let m=null,p=null,u=new Xi,f=null,M=null,E=null,_=null,T=[],x=l?-.6:-1.05,v=l?.6:1.05,b=0,R=(W,Te)=>{u&&Ig(u);let $=new Xi,ne=qd($,e,W,Te,s),_e=Jd($,W,e.vfxStyle,e.palette.primaryHex,e.palette.secondaryHex,e.seed),oe=null,L=null,ge=[];if(e.hasCharacters&&e.leftCharacter&&e.rightCharacter){let be=e.stageLayout?.left,Ce=e.stageLayout?.right,Ge=be?eu(be,l):{x,y:b,scale:1},G=Ce?eu(Ce,l):{x:v,y:b,scale:1},j=.12,I=.12,y=.42,k=-.42;if(W==="BarberShop"&&!e.stageLayout?.templateBackdrop&&ne.spots.sofa&&ne.spots.counter){let Be=/नाई|barber|salon|amrendra|अमरेंद्र|stylist|कटिंग मास्टर|हेयर/i.test(e.leftCharacter.name??""),xe=/नाई|barber|salon|amrendra|अमरेंद्र|stylist|कटिंग मास्टर|हेयर/i.test(e.rightCharacter.name??""),nt=Be&&!xe,Me=ne.spots.counter,He=ne.spots.sofa;Ge=nt?{x:Me.x,y:Me.y,scale:1}:{x:He.x,y:He.y,scale:1},G=nt?{x:He.x,y:He.y,scale:1}:{x:Me.x,y:Me.y,scale:1},j=nt?Me.z:He.z,I=nt?He.z:Me.z,y=nt?Me.rotY??-.92:He.rotY??.22,k=nt?He.rotY??.22:Me.rotY??-.92}let Z=Ge.x<=G.x?1:-1;oe=Ua(e.leftCharacter,e.palette.speakerAHex,W,Z,0),oe.root.position.set(Ge.x,Ge.y,j),oe.root.rotation.y=y,oe.root.scale.setScalar(Ge.scale),$.add(oe.root),L=Ua(e.rightCharacter,e.palette.speakerBHex,W,-Z,1.7),L.root.position.set(G.x,G.y,I),L.root.rotation.y=k,L.root.scale.setScalar(G.scale),$.add(L.root);let me=W==="BarberShop"?l?e.supportingCast.length===1?[.78]:e.supportingCast.length===2?[.68,-1.22]:[.68,-1.22,1.08,-1.48,.34]:e.supportingCast.length===1?[1.76]:e.supportingCast.length===2?[1.38,2.12]:e.supportingCast.length===3?[1.14,1.72,2.3]:[.92,1.4,1.88,2.36,.48]:e.supportingCast.length===1?[0]:e.supportingCast.length===2?[-.48,.48]:e.supportingCast.length===3?[0,-.68,.68]:[-.36,.36,-.96,.96,0],ce=W==="BarberShop"?l?-1.62:-1.48:-.86,Xe=[-.66,.66,0,-1.26,1.26];ge=e.supportingCast.slice(0,16).map((Be,xe)=>{let nt=xe>=5&&W!=="BarberShop",Me=nt?Xe[xe-5]??(xe%2===0?-1:1)*(.9+.42*Math.floor((xe-5)/2)):me[xe]??(xe%2===0?-1:1)*(.6+.42*Math.floor(xe/2)),He=Ua(Be,e.palette.secondaryHex,W,Me<=0?1:-1,3.1+xe*1.4),Je=nt?-.82:xe>=3?-.34:0;return He.root.position.set(Me,b+(W==="BarberShop"?.36:nt?.09:.05),ce+Je),He.root.scale.setScalar(nt?.66:xe>=3?.72:.76),$.add(He.root),He})}u=$,f=ne,M=_e,E=oe,_=L,T=ge,m=W,p=Te},C=e.turns.find(W=>!W.isTitleHook&&W.action==="cutting")??e.turns.find(W=>!W.isTitleHook&&W.listenerAction==="cutting"),S=e.turns.find(W=>!W.isTitleHook&&(W.action==="removingTowel"||/तौलिया तो हटा|तौलिया हटा|remove towel/i.test(W.text??""))),w=e.turns.find(W=>!W.isTitleHook&&(W.action==="lookInMirror"||W.action==="removingTowel"||/टकला|कटोरा|मैदान साफ़|चाँद|चांद|शीशे में|mirror/i.test(W.text??""))),H=C?C.endSeconds:9999,B=S?S.startSeconds:9999,U=w?w.startSeconds+.08:Math.max(H+2.5,e.durationSeconds*.56),F=e.turns.find(W=>!W.isTitleHook&&(W.action==="pillarBurst"||W.action==="lapSubdue"||W.action==="lapSubdued"||W.listenerAction==="lapSubdue"||W.listenerAction==="lapSubdued")),z=F?F.startSeconds:Number.POSITIVE_INFINITY,V=e.turns.filter(W=>!W.isTitleHook&&(W.action==="lapSubdue"||W.action==="lapSubdued"||W.listenerAction==="lapSubdue"||W.listenerAction==="lapSubdued")),te=V.length>0?V[0].startSeconds:Number.POSITIVE_INFINITY,O=V.length>0?V[V.length-1].endSeconds:-1,Q=e.turns.some(W=>W.action==="lyingShroud"||W.listenerAction==="lyingShroud"||W.action==="corpseSnapUp"||W.listenerAction==="corpseSnapUp"),le=e.turns.find(W=>W.action==="corpseSnapUp"||W.listenerAction==="corpseSnapUp"),Se=le?le.startSeconds:Number.POSITIVE_INFINITY,he=-1,fe=-2,J=Ud(c),ue=Math.max(1,e.totalFrames),pe=Math.max(0,Math.min(ue,e.startFrame??0)),ve=Math.max(pe,Math.min(ue,e.endFrame??ue));for(let W=pe;W<ve;W++){let Te=W/e.fps,$=Math.max(0,Math.min(1,Te/Math.max(1,e.durationSeconds))),ne=Cg(e,Te),_e=ne.setting!==m||ne.timeOfDay!==p;_e&&R(ne.setting,ne.timeOfDay);let oe=Pg(e,Te),L=jd(e,Te,oe,ne.setting),ge=!oe&&e.turns.some(ee=>ee.isTitleHook&&Te>=ee.startSeconds&&Te<=ee.endSeconds)&&Te<(e.turns.find(ee=>!ee.isTitleHook)?.startSeconds??99),be=oe?oe.index:-1,Ce=be!==he,Ge=Object.keys(f?.dynamicSpots??{}).length>0,G=(oe??jd(e,Te,oe,ne.setting))?.index??-1,j=Ge&&G!==fe;he=be;let I=Hg(e,W),y=$d((oe??L)?.emotion),k=(oe??L)?.action||"none",Z=(oe??L)?.listenerAction||"none",me=(oe??L)?.speakerProp??null,ce=(oe??L)?.listenerProp??null,Xe=(oe??L)?.cameraShot||"auto",Be=(oe??L)?.stageTarget||"default",xe=oe??L,nt=xe?Math.max(.2,xe.endSeconds-xe.startSeconds):1,Me=xe?Math.max(0,Math.min(1,(Te-xe.startSeconds)/nt)):0,He=xe?T.findIndex(ee=>ee.name.toLowerCase()===xe.speakerName.toLowerCase()):-1,Je=He<0&&!!oe&&oe.slot==="Left",st=He<0&&!!oe&&oe.slot==="Right",Le=He<0&&xe?.slot==="Left"?"Left":He<0&&xe?.slot==="Right"?"Right":"Narrator",Qe=xe?.slot,Ue=E,Ye=_,N=Qe==="Left"?k:Qe==="Right"?Z:"none",Re=Qe==="Right"?k:Qe==="Left"?Z:"none";if(ne.setting==="PalaceCourt"&&(N==="dancing"||Re==="dancing"||N==="sufiSpin"||Re==="sufiSpin"||N==="adaab"||Re==="adaab")){let qe=N==="dancing"||N==="adaab"||N==="sufiSpin"?N:Re;N==="none"&&(N=qe),Re==="none"&&(Re=qe)}let ae=Te>=z-.04,K=k==="pillarBurst"||Z==="pillarBurst",Ee=k==="lapSubdue"||k==="lapSubdued"||Z==="lapSubdue"||Z==="lapSubdued"||!K&&k!=="blessing"&&Te>=te-.04&&Te<=O+.04,we=k==="serpentAttack"||Z==="serpentAttack"?"serpentAttack":k==="elephantCharge"||Z==="elephantCharge"?"elephantCharge":k==="fireTrial"||Z==="fireTrial"?"fireTrial":k==="cliffRescue"||Z==="cliffRescue"?"cliffRescue":"none",Pe=Te>=Se-.04,ot=mc(k),ht=ot!=="none"?ot:mc(Z),Ie=(ee,qe)=>{if(!ee)return qe;if(Ee){if(ee.isNarasimha)return"lapSubdue";if(ee.isAsuraKing)return"lapSubdued";if(ee.role==="ChildDevotee")return"praying"}else if(K){if(ee.isNarasimha)return"pillarBurst";if(ee.isAsuraKing)return"shockedFall";if(ee.role==="ChildDevotee")return"praying"}else if(ae&&!Ee&&!K){if(ee.isNarasimha)return"blessing";if(ee.role==="ChildDevotee"&&(qe==="none"||qe==="praying"))return"praying"}else{if(we==="fireTrial"&&ee.role==="ChildDevotee")return"fireTrial";if(we==="cliffRescue"&&ee.role==="ChildDevotee")return"cliffRescue"}return qe};N=Ie(Ue,N),Re=Ie(Ye,Re);let et=xe?.characterActions??{};Ue&&Qe!=="Left"&&et[Ue.name]&&(N=et[Ue.name]),Ye&&Qe!=="Right"&&et[Ye.name]&&(Re=et[Ye.name]);let it=Qe==="Left"?me:Qe==="Right"?ce:null,xt=Qe==="Right"?me:Qe==="Left"?ce:null,Ft=/नाई|barber|salon|amrendra|अमरेंद्र|stylist|कटिंग मास्टर|हेयर/i.test(Ue?.name??""),kt=/नाई|barber|salon|amrendra|अमरेंद्र|stylist|कटिंग मास्टर|हेयर/i.test(Ye?.name??""),Lt=Ft&&!kt?"Left":kt?"Right":Be==="barberStand"&&Qe==="Left"?"Left":"Right";ne.setting==="BarberShop"&&(Lt==="Left"?(it||(it="scissors"),(xt==="scissors"||xt==="comb")&&(xt="cape"),(N==="lookInMirror"||Re==="lookInMirror")&&(Re="lookInMirror",N==="lookInMirror"&&(N="pointing"))):(xt||(xt="scissors"),(it==="scissors"||it==="comb")&&(it="cape"),(N==="lookInMirror"||Re==="lookInMirror")&&(N="lookInMirror",Re==="lookInMirror"&&(Re="pointing"))));let dn=(ee,qe,Et,wt,_t)=>{let Kt=f?.dynamicSpots??{},nn=ee==="Left"?e.leftCharacter:e.rightCharacter,Mn=nn?.name??"",lt=Mn&&xe?.characterSpots?.[Mn]||(Et?xe?.speakerSpot:xe?.listenerSpot)||nn?.defaultSpot||"";if(lt==="hidden"||lt==="outside")return{x:99,y:-99,z:99,rotY:0,seated:!1,showCape:!1};if(lt&&Kt[lt]){let $t=Kt[lt];return{x:$t.x,y:$t.y??0,z:$t.z,rotY:$t.rotY??_t,seated:$t.pose==="sitting"||qe==="sitting"||qe==="placingBook",showCape:!1}}let Rt=b;if(e.stageLayout?.templateBackdrop)return{x:wt,y:Rt,z:.12,rotY:_t,seated:!1,showCape:!1};let Ze=f?.spots??{},yt=Et?Be:"default";if(ne.setting==="BarberShop"){if(ee===Lt)return{x:Ze.counter?.x??-.22,y:Rt,z:Ze.counter?.z??-.92,rotY:Ze.counter?.rotY??-.92,seated:!1,showCape:!1};if(Ze.sofa){let Ht=qe!=="removingTowel"&&Te<B-.1,Vt=qe==="lookInMirror"||k==="lookInMirror"||Z==="lookInMirror",_n=Me<.45?-.64+Math.sin(Me*Math.PI*2.2)*.22:.28;return{x:Ze.sofa.x,y:Ze.sofa.y,z:Ze.sofa.z,rotY:Vt?_n:Ze.sofa.rotY??.22,seated:!0,showCape:Ht}}}if(ne.setting==="Courtroom"){if(yt==="judgeBench"&&Ze.sofa)return{x:Ze.sofa.x,y:Ze.sofa.y,z:Ze.sofa.z,rotY:Ze.sofa.rotY??.08,seated:!0,showCape:!1};if(yt==="witnessStand"&&Ze.counter)return{x:Ze.counter.x,y:Ze.counter.y,z:Ze.counter.z,rotY:Ze.counter.rotY??.38,seated:!1,showCape:!1}}if(ne.setting==="DoctorClinic"){if(yt==="doctorDesk"&&Ze.sofa)return{x:Ze.sofa.x,y:Ze.sofa.y,z:Ze.sofa.z,rotY:Ze.sofa.rotY??-.35,seated:!1,showCape:!1};if(yt==="patientBed"&&Ze.bed)return{x:Ze.bed.x+.15,y:.32,z:-.32,rotY:.32,seated:!0,showCape:!1}}if(qe==="sleeping"&&Ze.bed)return{x:Ze.bed.x,y:Ze.bed.y,z:Ze.bed.z,rotY:Ze.bed.rotY??_t,seated:!1,showCape:!1};if(yt==="bed"&&(qe==="wakingUp"||qe==="sitting")&&Ze.bed)return{x:Ze.bed.x+.28,y:.34,z:-.05,rotY:.35,seated:!0,showCape:!1};if((qe==="sitting"||yt==="sofa")&&Ze.sofa)return{x:Ze.sofa.x,y:Ze.sofa.y,z:Ze.sofa.z,rotY:Ze.sofa.rotY??_t,seated:!0,showCape:!1};if((yt==="counter"||qe==="eating"||qe==="stirring")&&Ze.counter)return ee==="Left"?{x:Ze.counter.x,y:Ze.counter.y,z:Ze.counter.z,rotY:Ze.counter.rotY??.3,seated:!1,showCape:!1}:{x:Math.max(.55,Ze.counter.x+.96),y:Ze.counter.y,z:-.22,rotY:-.48,seated:!1,showCape:!1};if(ne.setting==="Kitchen"||ne.setting==="SweetShop")return ee==="Left"?{x:Ze.counter?.x??-.45,y:Rt,z:-.52,rotY:.34,seated:!1,showCape:!1}:{x:.6,y:Rt,z:-.18,rotY:-.46,seated:!1,showCape:!1};if(qe==="walking"||qe==="running"){let $t=Me<.85?Math.min(1,Me/.85):1,Ht=$t*$t*(3-2*$t),Vt=yt==="door"&&Ze.door?Ze.door.x:wt*1.45,_n=yt==="door"&&Ze.door?Ze.door.z:-.35,Cn=yt==="center"?wt*.45:wt,as=.22,za=Vt+(Cn-Vt)*Ht,ls=_n+(as-_n)*Ht,Gr=Cn-Vt,ei=Math.abs(Gr)>.05?Math.atan2(Gr,as-_n)*.65:_t;return{x:za,y:Rt,z:ls,rotY:ei,seated:!1,showCape:!1}}return qe==="lapSubdue"?{x:-.04,y:.04,z:.08,rotY:.06,seated:!1,showCape:!1}:qe==="lapSubdued"?{x:-.04,y:.04,z:.08,rotY:0,seated:!1,showCape:!1}:qe==="pillarBurst"?{x:0,y:.04,z:-.04,rotY:.04,seated:!1,showCape:!1}:Ee?{x:l?.72:1.18,y:Rt,z:.16,rotY:-.58,seated:!1,showCape:!1}:ne.setting==="LivingRoom"&&Q?{x:ee==="Left"?l?-.78:-1.16:l?.78:1.16,y:Rt,z:-.36,rotY:ee==="Left"?.44:-.44,seated:!1,showCape:!1}:yt==="center"||Et&&qe==="pointing"?{x:wt*.84,y:Rt,z:.18,rotY:_t*.78,seated:!1,showCape:!1}:{x:wt,y:Rt,z:.12,rotY:_t,seated:!1,showCape:!1}},tn=1-Math.exp(-(e.isComedyMode?13.5:8.5)/Math.max(1,e.fps)),On=!1,Dn=!1;if(Ue&&!e.stageLayout?.templateBackdrop){let ee=dn("Left",N,Qe==="Left",x,.42);On=ee.seated,Dn=ee.showCape;let qe=_e||j||Ce&&(N==="sleeping"||N==="sitting"||ee.seated)?1:tn;Ue.root.position.x+=(ee.x-Ue.root.position.x)*qe,Ue.root.position.y+=(ee.y-Ue.root.position.y)*qe,Ue.root.position.z+=(ee.z-Ue.root.position.z)*qe,Ue.root.rotation.y+=(ee.rotY-Ue.root.rotation.y)*qe}let zn=!1,pi=!1;if(Ye&&!e.stageLayout?.templateBackdrop){let ee=dn("Right",Re,Qe==="Right",v,-.42);zn=ee.seated,pi=ee.showCape;let qe=_e||j||Ce&&(Re==="sleeping"||Re==="sitting"||ee.seated)?1:tn;Ye.root.position.x+=(ee.x-Ye.root.position.x)*qe,Ye.root.position.y+=(ee.y-Ye.root.position.y)*qe,Ye.root.position.z+=(ee.z-Ye.root.position.z)*qe,Ye.root.rotation.y+=(ee.rotY-Ye.root.rotation.y)*qe}let Ln=Ue?Ue.root.position.x:x,os=Ye?Ye.root.position.x:v,Ii=Ue?Ue.root.position.y:b,jn=Ye?Ye.root.position.y:b,Di=xe?.listenerEmotion?$d(xe.listenerEmotion):"calm",Vn=(ee,qe,Et)=>ee==="lapSubdue"||ee==="pillarBurst"?"angry":ee==="lapSubdued"?"surprised":qe?y:ee==="brakeStop"?"scared":ee==="celebrate"?"proud":ee==="lookInMirror"||ee==="shockedFall"?"surprised":Et&&Di!=="calm"?Di:"calm",Li=Vn(N,Je,st),A=Vn(Re,st,Je),Y=e.turns.find(ee=>!ee.isTitleHook),ie=xe&&!xe.isTitleHook?xe:Y,se=ie?.slot,q=se==="Left"?ie?.speakerGlasses??null:se==="Right"?ie?.listenerGlasses??null:null,Ae=se==="Right"?ie?.speakerGlasses??null:se==="Left"?ie?.listenerGlasses??null:null,Ne=ne.setting!=="BarberShop"?0:Te>=U||N==="lookInMirror"||Re==="lookInMirror"?2:C&&Te>=C.startSeconds?1:0,Ve=Lt==="Left"?0:Ne,We=Lt==="Right"?0:Ne,tt=!e.isComedyMode&&!e.stageLayout?.templateBackdrop&&(e.sceneRuns?.length??0)>1;if(Ue){let ee=Ue.name&&xe?.characterSpots?.[Ue.name]||(Qe==="Left"?xe?.speakerSpot:xe?.listenerSpot)||e.leftCharacter?.defaultSpot||"";Ue.root.visible=ee!=="hidden"&&ee!=="outside",Ue.root.rotation.z=ee==="door_exit"?Math.min(1,Me*1.4)*Math.PI:0,Fa(Ue,Te,Je,I,Li,ge,N,Me,_e,it,On,Dn,q,Ve)}if(Ye){let ee=Ye.name&&xe?.characterSpots?.[Ye.name]||(Qe==="Right"?xe?.speakerSpot:xe?.listenerSpot)||e.rightCharacter?.defaultSpot||"";Ye.root.visible=ee!=="hidden"&&ee!=="outside",Ye.root.rotation.z=ee==="door_exit"?Math.min(1,Me*1.4)*Math.PI:0,Fa(Ye,Te,st,I,A,ge,Re,Me,_e,xt,zn,pi,Ae,We)}T.forEach((ee,qe)=>{let Et=qe===He,wt=!tt&&ne.setting==="LivingRoom"&&Q&&qe===0,_t=!tt&&ne.setting==="LivingRoom"&&Q&&qe===1,Kt=f?.dynamicSpots??{},nn=e.supportingCast[qe],Mn=ee.name&&xe?.characterSpots?.[ee.name]||nn?.defaultSpot||"",lt=Mn?Kt[Mn]:void 0,Rt=!1;if(Mn==="hidden"||Mn==="outside")ee.root.visible=!1;else if(lt){ee.root.visible=!0;let Cn=_e||j?1:tn;ee.root.position.x+=(lt.x-ee.root.position.x)*Cn,ee.root.position.y+=((lt.y??0)-ee.root.position.y)*Cn,ee.root.position.z+=(lt.z-ee.root.position.z)*Cn,ee.root.rotation.y+=((lt.rotY??Math.PI)-ee.root.rotation.y)*Cn,ee.root.rotation.z=Mn==="door_exit"?Math.min(1,Me*1.4)*Math.PI:0,ee.root.scale.setScalar(1),Rt=lt.pose==="sitting"}else if(wt)Pe?(ee.root.position.x+=(0-ee.root.position.x)*Math.max(tn,.55),ee.root.position.y+=(.02-ee.root.position.y)*Math.max(tn,.55),ee.root.position.z=.25,ee.root.rotation.y+=(0-ee.root.rotation.y)*Math.max(tn,.55)):(ee.root.position.set(.68,.14,.25),ee.root.rotation.y=Math.PI*.5),ee.root.scale.setScalar(.92);else if(_t)ee.root.position.set(.02,.38,-1.24),ee.root.rotation.y=.05,ee.root.scale.setScalar(.84);else if(Ee&&ee.isNarasimha)ee.root.position.set(-.04,.04,.08),ee.root.rotation.y=.06,ee.root.scale.setScalar(1);else if(Ee&&ee.isAsuraKing)ee.root.position.set(-.04,.04,.08),ee.root.rotation.y=0,ee.root.scale.setScalar(1);else if(K&&ee.isNarasimha)ee.root.position.set(0,.04,-.04),ee.root.rotation.y=.04,ee.root.scale.setScalar(1);else if(!tt)if(ne.setting==="BarberShop")ee.root.position.z=-1.52,ee.root.position.y=Et?.34:.3,ee.root.scale.setScalar(Et?.8:.76);else if(ne.setting==="PalaceCourt"){let Cn=qe%2===0?-1:1,as=Math.floor(qe/2);ee.root.position.x=Cn*(1.82+as*.72),ee.root.position.z=-.68-as*.44,ee.root.position.y=0,ee.root.scale.setScalar(.94)}else ee.root.position.z=Et?-.35:-.82,ee.root.scale.setScalar(Et?.94:.88);let Ze=N==="dancing"||Re==="dancing"||N==="adaab"||N==="sufiSpin",yt=Et?void 0:xe?.characterActions?.[ee.name],$t=yt||(wt?Pe?"corpseSnapUp":"lyingShroud":_t?Pe?"shockedFall":"sitting":Et?k:Ze&&ne.setting==="PalaceCourt"?N==="dancing"||N==="adaab"||N==="sufiSpin"?N:Re:k==="punching"||k==="kicking"?"shockedFall":Rt?"sitting":"none"),Ht=Ie(ee,$t),Vt=wt?Pe||$>.54?"angry":"happy":_t?Pe?"surprised":Et?y:"sad":Ht==="lapSubdue"||Ht==="pillarBurst"?"angry":Ht==="lapSubdued"?"surprised":Ht==="blessing"?"proud":Et?y:y==="angry"||y==="surprised"?"surprised":y==="laughing"?"laughing":"calm",_n=Et&&ne.setting!=="BarberShop"?me:null;Rt=Rt||ne.setting==="BarberShop"||_t&&!Pe,Fa(ee,Te,Et,I,Vt,!1,Ht,Me,_e,_n,Rt,!1,null,0)});let rt=Ln,je=os,at=Le,pt=Le==="Left"?Ii+(Ue?.headY??1.4):Le==="Right"?jn+(Ye?.headY??1.4):1.38;if(tt){let ee=e.sceneRuns?.[1]?.activeCharacters?.slice(0,2)??[Ue?.name,Ye?.name].filter(lt=>!!lt),qe=(ne.activeCharacters?.length??0)>0?ne.activeCharacters:ee,Et=ne.characterEntryAt??{},wt=lt=>{let Rt=lt.name;if((K||Ee)&&(lt.isNarasimha||lt.isAsuraKing))return z;if(we!=="none"&&(lt.role==="ChildDevotee"||we==="fireTrial"&&lt.isHolika)||ae&&!Ee&&!K&&(lt.isNarasimha||lt.role==="ChildDevotee")&&qe.some(Ht=>/प्रह्लाद|prahlad|नरसिंह|नृसिंह|narasimha|narsimha/i.test(Ht)))return ne.startSeconds;let Ze=qe.find(Ht=>Ht.toLowerCase()===Rt.toLowerCase()),yt=!!oe&&oe.speakerName.toLowerCase()===Rt.toLowerCase();return!Ze&&!yt?null:Object.entries(Et).find(([Ht])=>Ht.toLowerCase()===Rt.toLowerCase())?.[1]??ne.startSeconds},_t=[...Ue?[Ue]:[],...Ye?[Ye]:[],...T],Kt=[];for(let lt of _t){let Rt=wt(lt),Ze=Rt!==null&&Te>=Rt-.04;lt.root.visible=Ze,Ze&&Rt!==null&&Kt.push({rig:lt,entryAt:Rt})}let nn=Kt.length,Mn=l?.56:.88;if(Kt.forEach(({rig:lt,entryAt:Rt},Ze)=>{let yt=0,$t=0,Ht=.14,Vt=0;if(Ee)lt.isNarasimha?(yt=-.04,$t=.04,Ht=.08,Vt=.06):lt.isAsuraKing?(yt=-.04,$t=.04,Ht=.08,Vt=0):(yt=l?.72:1.18,$t=0,Ht=.16,Vt=-.58);else if(K&&lt.isNarasimha)yt=0,$t=.04,Ht=-.04,Vt=.04;else if(we==="elephantCharge")lt.role==="ChildDevotee"?(yt=l?.62:.96,Ht=.16,Vt=-.35):(yt=l?-.78:-1.52,Ht=-.24,Vt=.45);else if(we==="fireTrial")lt.role==="ChildDevotee"?(yt=.42,Ht=.24,Vt=-.25):lt.isHolika?(yt=-.42,Ht=.2,Vt=.25):(yt=-1.38,Ht=.05,Vt=.48);else if(nn===1)yt=0,Ht=.16,Vt=.12;else if(nn===2)yt=Ze===0?-Mn:Mn,Ht=.16,Vt=Ze===0?.42:-.42;else if(nn===3)yt=[-Mn*1.15,.04,Mn*1.15][Ze],Ht=Ze===1?-.18:.16,Vt=yt<-.1?.44:yt>.1?-.44:.08;else{let ei=Math.min(nn,5),Va=Mn*(l?1.3:1.5);if(Ze<ei){let Ur=ei===1?.5:Ze/(ei-1);yt=-Va+2*Va*Ur,Ht=.16-.22*Math.abs(Ur-.5)*2}else{let Ur=nn-ei,tu=Ze-ei,vc=2*Va/Math.max(1,ei-1);yt=-(Math.max(0,Ur-1)*vc)/2+tu*vc,Ht=-.62}Vt=yt<-.1?.38:yt>.1?-.38:.06}let _n=Math.max(0,Te-Rt),Cn=_n<.72?Math.sin(_n/.72*Math.PI*.5):1,za=!Ee&&!K&&lt.role==="Divine"&&Rt>ne.startSeconds+.25&&_n<.9?(1-Cn)*.85:0,ls=_e||_n<.06?1:Ee?Math.max(tn,.55):tn;lt.root.position.x+=(yt-lt.root.position.x)*ls,lt.root.position.y+=($t+za-lt.root.position.y)*ls,lt.root.position.z+=(Ht-lt.root.position.z)*ls,lt.root.rotation.y+=(Vt-lt.root.rotation.y)*ls;let Gr=_n<.55?.78+.22*Cn:1;lt.root.scale.setScalar(Gr)}),Ee||K)rt=-.55,je=.55,at="Narrator",pt=1.48;else if(Kt.length>0){rt=Math.min(...Kt.map(Rt=>Rt.rig.root.position.x)),je=Math.max(...Kt.map(Rt=>Rt.rig.root.position.x));let lt=xe?Kt.find(Rt=>Rt.rig.name.toLowerCase()===xe.speakerName.toLowerCase())?.rig:void 0;lt?(at=lt.root.position.x<=.05?"Left":"Right",pt=lt.root.position.y+lt.headY):(at="Narrator",pt=Kt[0].rig.root.position.y+Kt[0].rig.headY)}}let Bt=Q&&(k==="corpseSnapUp"||Pe&&He===0);if(Bt&&T[0]&&(pt=T[0].root.position.y+T[0].headY),f){let ee=[Ue,Ye,...T].find(Et=>!!Et&&Et.role==="ChildDevotee"),qe=ee?ee.root.position.x:0;Zd(f,Te,$,ne.sceneIndex,ne.localProgress,e.stageLayout,ae,we,qe,Me,{hasFuneralShroud:Q,shroudOpen:Pe,hazardMode:ht})}let Dt=!!e.memeCues?.some(ee=>Te>=ee.startSeconds-.05&&Te<=ee.startSeconds+Math.min(.75,ee.seconds));M&&Kd(M,Te,$,at,rt,je,y,Me,e.palette.primaryHex,e.palette.secondaryHex,N,Re,Ii,jn,Dt,Li,A,Bt,xe?.sfxCue??null);let Mt=Ee?"lapSubdue":K?"pillarBurst":Bt?"corpseSnapUp":we!=="none"?we:k,Ke=f,zt=M,Tt=!!Ke&&Object.keys(Ke.dynamicSpots).length>0,rn=xe?xe.index:-1,At=rn!==fe;fe=rn;let ut=!1;if(Tt){zt&&(zt.group.visible=!1);let ee=[...Ue?[Ue]:[],...Ye?[Ye]:[],...T].filter(wt=>wt.root.visible),qe=wt=>wt?ee.find(_t=>_t.name.toLowerCase()===wt.trim().toLowerCase()):void 0,Et=qe(xe?.speakerName)??(at==="Left"?Ue:at==="Right"?Ye:null)??ee[0];if(Et){let wt=qe(xe?.listenerName)??ee.find(Kt=>Kt!==Et),_t=e.sceneBlueprint?.room;kd(c,J,e,{shot:ge?"wideEstablishing":Dt?"crashPunch":Xe,speaker:Et,listener:wt,everyone:ee,aspect:e.width/e.height,scene:u,room:{halfWidth:(_t?.width??9.6)/2,halfDepth:(_t?.depth??8.4)/2,height:_t?.height??3.6},turnLocal:Me,cut:At||_e}),ut=!0}}ut||Ld(c,e,Te,$,at,rt,je,y,ge,Dt?"crashPunch":Xe,Mt,Ce||_e,Me,pt,ne.setting),h&&d?(i.clear(),i.render(u,c.camera),i.clearDepth(),i.render(h,d)):i.render(u,c.camera),r.readPixels(0,0,e.width,e.height,r.RGBA,r.UNSIGNED_BYTE,a);let Nt=await fetch(`/frame/${W}`,{method:"POST",headers:{"Content-Type":"application/octet-stream"},body:a});if(!Nt.ok)throw new Error(`Frame ${W} upload failed: ${Nt.status}`)}await fetch("/done",{method:"POST"}),document.title="DONE"}catch(n){let e=n instanceof Error?n.stack||n.message:String(n);await fetch("/error",{method:"POST",body:e}).catch(()=>{}),document.title="ERROR"}}Dg();})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2025 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
