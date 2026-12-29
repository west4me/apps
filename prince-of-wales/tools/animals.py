# Sculpts the island's animals out of blended capsules, paints them, binds them to a few bones and packs them into data/animals.bin
# Sizes and markings follow Alaska Fish and Game species pages and photos taken on the island. Forward is +z, up is +y, metres.
import numpy as np,json,sys,struct,gzip
from concurrent.futures import ProcessPoolExecutor
from skimage.measure import marching_cubes
import fast_simplification as fs
OUT=sys.argv[1] if len(sys.argv)>1 else '../data'
V=lambda *a:np.array(a,'f4');mix=lambda a,b,t:np.asarray(a)*(1-t[:,None])+np.asarray(b)*t[:,None];st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def hsh(p,f):
    q=np.floor(p*f);h=np.sin(q@V(12.9,78.2,37.7))*43758.5;return h-np.floor(h)
class A:
    def __init__(s,name,res,tris,k=.03):s.name=name;s.res=res;s.tris=tris;s.k=k;s.b=[];s.p=[];s.x=[];s.paint=None
    def bone(s,n,par,*at):
        s.b.append((n,par,V(*at)))
        if n.endswith('L'):s.b.append((n[:-1]+'R',par[:-1]+'R' if par and par.endswith('L') else par,V(-at[0],at[1],at[2])))
    def cap(s,bone,a,b,ra,rb,c,e=(1,1,1),k=None):     # one capsule; anything on an L bone is mirrored to the R side; mirror ears and antlers with bone '*head'
        m=bone[0]=='*';bone=bone.lstrip('*');s.p.append((bone,V(*a),V(*b),ra,rb,V(*c)/255,V(*e),k or s.k))
        if bone.endswith('L') or m:f=V(-1,1,1);s.p.append((bone[:-1]+'R' if bone.endswith('L') else bone,V(*a)*f,V(*b)*f,ra,rb,V(*c)/255,V(*e),k or s.k))
    def chain(s,bone,pts,c,**kw):
        for (a,ra),(b,rb) in zip(pts,pts[1:]):s.cap(bone,a,b,ra,rb,c,**kw)
    def sheet(s,rows,bones,col,mirror=True):          # flat feathers, fins: rows of [root..tip] points; both sides are drawn by the game
        for f in ((1,-1) if mirror else (1,)):
            P=np.array(rows,'f4')*V(f,1,1);n,m=P.shape[:2];q=P.reshape(-1,3);T=[]
            for i in range(n-1):
                for j in range(m-1):
                    a=i*m+j;t=[(a,a+1,a+m),(a+1,a+m+1,a+m)];T+=t if f>0 else [x[::-1] for x in t]
            T=np.array(T);N=np.zeros_like(q);fn=np.cross(q[T[:,1]]-q[T[:,0]],q[T[:,2]]-q[T[:,0]])
            if fn[:,1].sum()<0:T=T[:,::-1];fn=-fn
            for i in range(3):np.add.at(N,T[:,i],fn)
            N/=np.linalg.norm(N,axis=1)[:,None]+1e-9;bw=[]
            for i in range(n):
                for j in range(m):
                    b,w=bones(i/(n-1),j/(m-1));bw.append(([x[:-1]+'R' if f<0 and x.endswith('L') else x for x in b],w))
            u=np.repeat(np.linspace(0,1,n),m);v=np.tile(np.linspace(0,1,m),n);s.x.append((q,N,col(u,v)/255,T,bw))
    def eye(s,bone,p,r,c=(16,12,10)):                    # bright round eyes, one each side
        for f in (1,-1):
            u=np.linspace(0,2*np.pi,7)[:-1];q=[V(0,0,1)]+[V(np.cos(t)*.87,np.sin(t)*.87,.5) for t in u]+[V(np.cos(t+.5)*.87,np.sin(t+.5)*.87,-.5) for t in u]+[V(0,0,-1)];q=np.array(q);T=[(0,1+i,1+(i+1)%6) for i in range(6)]+[(1+i,7+i,1+(i+1)%6) for i in range(6)]+[(1+(i+1)%6,7+i,7+(i+1)%6) for i in range(6)]+[(13,7+(i+1)%6,7+i) for i in range(6)]
            s.x.append((q*r+V(p[0]*f,p[1],p[2]),q,np.tile(V(*c)/255,(14,1)),np.array(T),[([bone],1)]*14))
    def sdf(s,q,each=False):
        D=[]
        for _,a,b,ra,rb,_,e,k in s.p:
            Q=(q-(a+b)/2)/e;A_=(a-b)/2/e;ab=-2*A_;t=np.clip(((Q-A_)@ab)/max(1e-9,ab@ab),0,1);D.append((np.linalg.norm(Q-A_-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t))*min(e))
        D=np.array(D,'f4')
        if each:return D
        K=np.array([x[7] for x in s.p],'f4')[:,None];w=np.exp(-np.clip(D/K,-30,40));k=(K*w).sum(0)/(w.sum(0)+1e-30);return -k*np.log(w.sum(0)+1e-30)
    def build(s):
        names=[b[0] for b in s.b];G=dict(v=[],n=[],c=[],i=[],bi=[],bw=[]);off=0
        if s.p:
            lo=np.min([np.minimum(p[1]-p[3]*p[6],p[2]-p[4]*p[6]) for p in s.p],0)-3*s.res-s.k;hi=np.max([np.maximum(p[1]+p[3]*p[6],p[2]+p[4]*p[6]) for p in s.p],0)+3*s.res+s.k
            ax=[np.arange(l,h,s.res) for l,h in zip(lo,hi)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3).astype('f4')
            d=np.concatenate([s.sdf(x) for x in np.array_split(g,max(1,len(g)//200000))]).reshape([len(a) for a in ax])
            v,f,_,_=marching_cubes(d,0);v=v*s.res+lo;f=f[:,::-1] if False else f
            v,f=fs.simplify(v.astype('f4'),f.astype('i4'),target_count=s.tris) if len(f)>s.tris else (v,f);v=v.astype('f4')
            e=s.res*.5;n=np.stack([s.sdf(v+V(*(np.eye(3)[i]*e)))-s.sdf(v-V(*(np.eye(3)[i]*e))) for i in range(3)],1);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
            fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
            if (fn*n[f[:,0]]).sum()<0:f=f[:,::-1]
            D=s.sdf(v,True);w=np.exp(-np.clip((D-D.min(0))/(s.k*.22),0,40));w/=w.sum(0);c=w.T@np.array([p[5] for p in s.p])
            W=np.zeros((len(names),len(v)),'f4');wb=np.exp(-np.clip((D-D.min(0))/(s.k*1.1),0,40))
            for i,p in enumerate(s.p):W[names.index(p[0])]=np.maximum(W[names.index(p[0])],wb[i])
            o=np.argsort(-W,0)[:2];ww=np.take_along_axis(W,o,0);ww=ww/ww.sum(0);bi=o.T.copy();bw=ww[0].copy()
            if len(names)==1:bi=np.zeros((len(v),2),int);bw[:]=1
            if s.paint is not None:c=s.paint(v,n,c)
            c=c*(.93+.14*hsh(v,1/(s.res*2.5)))[:,None]
            G['v'].append(v);G['n'].append(n);G['c'].append(c);G['i'].append(f);G['bi'].append(bi);G['bw'].append(bw);off=len(v)
        for q,N,c,T,bw in s.x:
            G['v'].append(q);G['n'].append(N);G['c'].append(c);G['i'].append(T+off);G['bi'].append(np.array([[names.index(b[0]),names.index(b[-1])] for b,_ in bw]));G['bw'].append(np.array([w for _,w in bw],'f4'));off+=len(q)
        return s.name,[(b[0],names.index(b[1]) if b[1] else -1,[round(float(x),4) for x in b[2]]) for b in s.b],{k:np.concatenate(x) for k,x in G.items()}
L=[];add=lambda a:(L.append(a),a)[1]
EYE=(14,11,9)
def legs(a,F,H,c,cf,k=None):                            # F,H: lists of joints (point, radius); the bone changes at index 1 of F and 2 of H
    a.bone('fuL','body',*F[0][0]);a.bone('flL','fuL',*F[1][0]);a.bone('huL','body',*H[0][0]);a.bone('hlL','huL',*H[2][0])
    a.chain('fuL',F[:2],c,k=k);a.chain('flL',F[1:-1],c,k=k);a.chain('flL',F[-2:],cf,k=k);a.chain('huL',H[:3],c,k=k);a.chain('hlL',H[2:-1],c,k=k);a.chain('hlL',H[-2:],cf,k=k)
# ---- Sitka black-tailed deer: small and stocky, short face, reddish-brown summer coat, black-topped tail, pale throat and rump
def deer(buck):
    a=add(A('buck' if buck else 'doe',.0105,2300,.02));C=(132,98,70);D=(108,80,58);a.bone('body',None,0,.62,0);a.bone('neck','body',0,.70,.36);a.bone('head','neck',0,1.0,.57);a.bone('tail','body',0,.72,-.50)
    w=1.08 if buck else 1
    a.chain('body',[((0,.61,.30),.150*w),((0,.60,.02),.152*w),((0,.65,-.32),.148)],C,e=(.82,1,1),k=.05);a.cap('body',(0,.70,.32),(0,.69,-.3),.085,.09,D,k=.05)
    a.chain('neck',[((0,.69,.37),.100*w),((0,.86,.49),.072*w),((0,1.0,.575),.056)],C,k=.03);a.chain('head',[((0,1.035,.60),.064),((0,1.02,.68),.047),((0,.985,.785),.030)],(124,94,70),e=(.86,1,1));a.cap('head',(0,.985,.808),(0,.982,.815),.017,.015,EYE,k=.004)
    a.cap('*head',(.036,1.085,.585),(.118,1.16,.545),.022,.010,(112,86,66),e=(1,1.35,.6),k=.012);a.eye('head',(.046,1.052,.655),.0125,EYE)
    a.cap('tail',(0,.71,-.45),(0,.55,-.52),.030,.022,(34,28,24),k=.012)
    if buck:                                              # still in velvet in August
        Vv=(110,86,64)
        for p,q,r1,r2 in [((.028,1.09,.60),(.075,1.20,.56),.013,.011),((.075,1.20,.56),(.135,1.30,.58),.011,.009),((.135,1.30,.58),(.15,1.40,.64),.009,.006),((.105,1.25,.57),(.10,1.37,.55),.009,.006)]:a.cap('*head',p,q,r1,r2,Vv,k=.005)
    legs(a,[((.075,.56,.31),.075),((.075,.35,.325),.031),((.075,.20,.315),.0165),((.075,.06,.325),.0150),((.075,.018,.340),.019)],[((.080,.60,-.32),.098),((.088,.43,-.27),.056),((.080,.325,-.445),.024),((.080,.07,-.415),.0155),((.080,.018,-.400),.019)],C,(38,32,28),k=.022)
    def paint(p,n,c):
        x,y,z=p.T;c=mix(c,V(206,192,170)/255,st(.35,.9,-n[:,1])*st(.42,.5,y)*st(.36,.2,np.abs(z))*.7);c=mix(c,V(214,204,186)/255,st(-.44,-.50,z)*st(.075,.045,np.abs(x))*st(.46,.52,y)*st(.70,.64,y)*(1-st(.05,.0,np.abs(y-.62))*st(.03,.0,np.abs(x))))
        c=mix(c,V(208,198,180)/255,st(.55,.63,z)*st(.99,.965,y)*st(.80,.77,z)*.9);c=mix(c,V(62,46,36)/255,st(1.05,1.08,y)*st(.60,.66,z)*st(.035,.02,np.abs(x))*.7);return mix(c,V(96,70,50)/255,st(.35,.15,y)*.55)
    a.paint=paint
deer(0);deer(1)
# ---- black bear: glossy black, tan muzzle, flat back without a hump, big round ears
def bear():
    a=add(A('bear',.018,2600,.045));C=(46,42,41);a.bone('body',None,0,.62,0);a.bone('neck','body',0,.68,.46);a.bone('head','neck',0,.72,.66)
    a.chain('body',[((0,.60,.38),.215),((0,.59,.02),.255),((0,.64,-.40),.245)],C,e=(.88,1,1),k=.1);a.chain('neck',[((0,.66,.44),.185),((0,.71,.64),.142)],C,k=.07);a.chain('head',[((0,.72,.70),.130),((0,.70,.80),.092)],C,k=.04);a.chain('head',[((0,.685,.85),.064),((0,.675,.955),.045)],(122,92,64),k=.025);a.cap('head',(0,.695,.995),(0,.69,1.0),.021,.02,(12,12,12),k=.006)
    a.cap('*head',(.092,.825,.665),(.105,.865,.655),.040,.036,C,e=(1,1,.6),k=.014);a.eye('head',(.052,.745,.845),.012,(46,28,18))
    legs(a,[((.135,.56,.38),.135),((.150,.32,.40),.085),((.150,.13,.39),.068),((.150,.055,.40),.062),((.150,.038,.49),.047)],[((.135,.56,-.40),.180),((.150,.38,-.33),.118),((.150,.22,-.47),.075),((.150,.055,-.46),.058),((.150,.038,-.35),.048)],C,(22,20,20),k=.04)
    a.paint=lambda p,n,c:mix(c,V(86,80,80)/255,st(.3,1,n[:,1])*.35)
bear()
# ---- Alexander Archipelago wolf: rangy, smaller than mainland wolves, tawny grey with a dark saddle
def wolf():
    a=add(A('wolf',.0115,2300,.022));C=(142,122,98);D=(82,72,64);a.bone('body',None,0,.58,0);a.bone('neck','body',0,.66,.34);a.bone('head','neck',0,.76,.54);a.bone('tail','body',0,.62,-.44)
    a.chain('body',[((0,.56,.28),.152),((0,.59,.0),.125),((0,.60,-.32),.112)],C,e=(.8,1,1),k=.05);a.cap('body',(0,.68,.28),(0,.66,-.3),.055,.05,D,k=.04);a.chain('neck',[((0,.64,.34),.122),((0,.74,.50),.095)],(150,130,106),k=.04);a.chain('head',[((0,.775,.56),.078),((0,.765,.64),.058)],(132,114,92),k=.03);a.chain('head',[((0,.745,.68),.036),((0,.738,.785),.024)],(158,138,112),k=.014);a.cap('head',(0,.750,.806),(0,.748,.81),.014,.013,EYE,k=.004)
    a.cap('*head',(.046,.835,.535),(.060,.915,.525),.027,.008,(98,80,62),e=(1,1,.6),k=.01);a.eye('head',(.034,.788,.655),.009,(120,92,34));a.chain('tail',[((0,.62,-.42),.036),((0,.47,-.54),.052),((0,.32,-.58),.022)],(124,106,86),k=.02)
    legs(a,[((.070,.54,.29),.070),((.068,.36,.30),.036),((.068,.15,.30),.023),((.068,.045,.305),.021),((.068,.024,.345),.023)],[((.070,.55,-.32),.085),((.078,.40,-.26),.053),((.070,.25,-.43),.026),((.070,.045,-.405),.021),((.070,.024,-.365),.023)],(166,146,118),(150,132,108),k=.02)
    a.paint=lambda p,n,c:mix(mix(mix(c,V(196,180,154)/255,st(.3,.9,-n[:,1])*st(.4,.46,p[:,1])*.7),V(74,66,60)/255,st(.35,.95,n[:,1])*st(.55,.62,p[:,1])*.75),V(48,42,38)/255,st(.42,.33,p[:,1])*st(-.5,-.56,p[:,2]))
wolf()
# ---- mustelids share one build: marten, mink, river otter
def weasel(name,L_,C,T,tail,fat,legc,res):
    a=add(A(name,res,1300,L_*.028));q=lambda *p:tuple(np.array(p)*L_);a.bone('body',None,*q(0,.20,0));a.bone('neck','body',*q(0,.24,.22));a.bone('head','neck',*q(0,.29,.36));a.bone('tail','body',*q(0,.22,-.30))
    a.chain('body',[(q(0,.21,.22),.078*fat*L_),(q(0,.23,-.04),.080*fat*L_),(q(0,.215,-.26),.082*fat*L_)],C,k=.05*L_);a.chain('neck',[(q(0,.235,.24),.070*fat*L_),(q(0,.285,.36),.058*fat*L_)],C,k=.03*L_);a.chain('head',[(q(0,.30,.39),.058*L_),(q(0,.285,.475),.032*L_)],C,k=.015*L_);a.cap('head',q(0,.292,.508),q(0,.292,.51),.011*L_,.011*L_,EYE,k=.003*L_)
    a.cap('*head',q(.042,.345,.365),q(.05,.365,.36),(.022 if name=='marten' else .012)*L_,.014*L_,C,k=.006*L_);a.eye('head',q(.027,.318,.45),.008*L_,EYE)
    a.chain('tail',[(q(0,.215,-.32),tail[0]*L_),(q(0,.17,-.50),tail[1]*L_),(q(0,.13,-.72),tail[2]*L_)],legc,k=.02*L_)
    legs(a,[(q(.055,.17,.21),.045*L_),(q(.062,.09,.22),.028*L_),(q(.062,.04,.215),.020*L_),(q(.062,.018,.22),.020*L_),(q(.062,.014,.25),.018*L_)],[(q(.055,.18,-.25),.055*L_),(q(.066,.12,-.21),.036*L_),(q(.062,.07,-.27),.022*L_),(q(.062,.018,-.26),.020*L_),(q(.062,.014,-.22),.018*L_)],C,legc,k=.018*L_)
    a.paint=lambda p,n,c:mix(c,V(*T)/255,st(.2,.8,-n[:,1])*st(.15*L_,.24*L_,p[:,2])*st(.17*L_,.2*L_,p[:,1]))
weasel('marten',.62,(116,76,44),(204,140,70),(.03,.05,.02),.92,(54,38,28),.0065);weasel('mink',.5,(46,32,26),(180,170,160),(.026,.032,.012),.85,(36,26,22),.0055);weasel('otter',1.0,(74,54,42),(138,116,94),(.062,.040,.012),1.12,(62,46,36),.0105)
# ---- beaver, mostly seen swimming
def beaver():
    a=add(A('beaver',.013,900,.03));C=(92,60,38);a.bone('body',None,0,.16,0);a.bone('head','body',0,.2,.26);a.bone('tail','body',0,.1,-.34)
    a.chain('body',[((0,.17,.2),.12),((0,.18,-.15),.165)],C,k=.05);a.cap('head',(0,.22,.32),(0,.2,.42),.088,.055,C,k=.03);a.cap('head',(0,.215,.475),(0,.213,.48),.022,.02,EYE,k=.006);a.cap('*head',(.06,.29,.29),(.063,.3,.288),.02,.018,(60,40,28),k=.008);a.eye('head',(.052,.245,.39),.011,EYE);a.cap('tail',(0,.11,-.36),(0,.07,-.60),.05,.07,(44,38,36),e=(1,.3,1),k=.02);a.cap('*body',(.10,.05,.17),(.10,.03,.24),.03,.026,(58,42,32),k=.02);a.cap('*body',(.13,.06,-.18),(.13,.03,-.05),.05,.036,(58,42,32),k=.02)
beaver()
# ---- harbor seal hauled out, head up, spotted silver-grey
def seal():
    a=add(A('seal',.02,1500,.05));C=(84,82,78);a.bone('body',None,0,.2,0);a.bone('neck','body',0,.25,.42);a.bone('head','neck',0,.42,.62);a.bone('tail','body',0,.16,-.5)
    a.chain('body',[((0,.24,.38),.200),((0,.25,.02),.245),((0,.18,-.42),.150)],C,e=(1.1,.95,1),k=.1);a.chain('neck',[((0,.28,.46),.165),((0,.42,.62),.112)],C,k=.07);a.chain('head',[((0,.455,.67),.102),((0,.435,.755),.062)],C,k=.035);a.cap('head',(0,.452,.812),(0,.45,.815),.018,.017,EYE,k=.005);a.eye('head',(.055,.488,.735),.019,EYE)
    a.chain('tail',[((0,.17,-.46),.12),((0,.11,-.72),.06)],C,k=.05);a.cap('*tail',(.03,.1,-.74),(.11,.08,-.92),.045,.05,(96,92,86),e=(1,.4,1),k=.02);a.cap('*body',(.19,.13,.32),(.31,.04,.20),.06,.04,(100,96,90),e=(1,.5,1),k=.03)
    a.paint=lambda p,n,c:mix(c,V(128,124,114)/255,st(.1,.8,-n[:,1])*.5)
seal()
# ---- sea otter resting on its back, pale head, paws on chest, hind flippers up
def sotter():
    a=add(A('sotter',.0135,1300,.03));C=(66,46,36);a.bone('body',None,0,0,0);a.bone('head','body',0,.08,.42);a.bone('armL','body',.09,.09,.24);a.bone('tail','body',0,.05,-.42)
    a.chain('body',[((0,.02,.32),.115),((0,.02,0),.145),((0,.02,-.32),.115)],C,k=.05);a.chain('head',[((0,.10,.44),.092),((0,.155,.475),.078)],(186,160,128),k=.03);a.cap('head',(0,.222,.485),(0,.236,.482),.043,.036,(204,182,152),k=.018);a.cap('head',(0,.268,.492),(0,.27,.492),.017,.016,EYE,k=.004);a.eye('head',(.042,.212,.525),.011,EYE);a.cap('armL',(.095,.09,.25),(.035,.165,.21),.036,.028,(78,56,44),k=.015);a.chain('tail',[((0,.04,-.4),.05),((0,.05,-.62),.03)],C,k=.03);a.cap('*tail',(.07,.05,-.40),(.10,.17,-.50),.045,.052,(44,32,28),e=(1,1,.5),k=.02)
sotter()
# ---- pink salmon buck in spawning colour: humped, olive back, white belly, spotted tail
def fish(name,hump,back,side,belly,ln):
    a=add(A(name,.009*ln/.55,700,.02*ln/.55));f=ln/.55;q=lambda *p:tuple(np.array(p)*f);a.bone('body',None,0,0,0);a.bone('mid','body',*q(0,0,-.05));a.bone('tail','mid',*q(0,0,-.17))
    a.cap('body',q(0,0,.20),q(0,.0,.08),.040*f,.058*f,side,e=(.55,1,1));a.cap('body',q(0,hump*.9,.07),q(0,hump*.5,-.02),.045*f,.045*f,back,e=(.4,1,1));a.cap('body',q(0,-.004,.21),q(0,-.012,.262),.030*f,.014*f,back,e=(.6,1,1));a.cap('mid',q(0,.0,.06),q(0,0,-.12),.058*f,.036*f,side,e=(.55,1,1));a.cap('tail',q(0,0,-.13),q(0,0,-.21),.032*f,.018*f,side,e=(.55,1,1))
    B=lambda b:(lambda i,j:([b],1));cc=lambda u,v:np.tile(V(*back)*.8,(len(u),1));z=0.0
    a.sheet([[q(0,.012,-.20),q(0,.058,-.275)],[q(0,0,-.205),q(0,0,-.262)],[q(0,-.012,-.20),q(0,-.058,-.275)]],B('tail'),cc,False);a.sheet([[q(0,.05+hump*.5,.0),q(0,.04,-.06)],[q(0,.095+hump*.6,-.03),q(0,.075,-.07)]],B('mid'),cc,False);a.sheet([[q(.02,-.03,.13),q(.02,-.035,.10)],[q(.075,-.05,.07),q(.06,-.05,.055)]],B('body'),cc)
    def paint(p,n,c):c=mix(np.tile(V(*side)/255,(len(p),1)),V(*back)/255,st(.0,.03*f,p[:,1]));c=mix(c,V(*belly)/255,st(-.008*f,-.028*f,p[:,1]));return c
    a.paint=paint
fish('pink',.055,(84,92,62),(138,128,104),(216,212,196),.55);fish('sockeye',.03,(130,46,36),(148,54,42),(136,74,58),.62)
# ---- whales
def whale():
    a=add(A('humpback',.17,2200,.5));C=(38,42,48);a.bone('body',None,0,0,0);a.bone('head','body',0,0,3);a.bone('mid','body',0,0,-1.5);a.bone('tail','mid',0,0,-4.2)
    a.chain('body',[((0,0,3),1.35),((0,0,0),1.55),((0,.1,-2),1.25)],C,e=(1,.95,1));a.chain('head',[((0,.0,3),1.33),((0,-.05,5),.95),((0,-.1,6.4),.42)],C,e=(.95,.85,1));a.chain('mid',[((0,.1,-1.8),1.25),((0,.15,-4.3),.65)],C,k=.4);a.chain('tail',[((0,.15,-4.2),.66),((0,.15,-6.4),.26)],C,k=.3);a.cap('mid',(0,1.12,-2.2),(0,1.34,-2.7),.3,.12,C,k=.25);a.cap('body',(0,1.36,3.0),(0,1.42,2.7),.22,.2,C,k=.2)
    for z in (3.6,4.4,5.2,5.9):a.cap('*head',(.35,.62-.09*(z-3.6),z),(.35,.64-.09*(z-3.6),z),.10,.09,(60,62,66),k=.05)
    fl=[[(0,.15,-5.9),(0,.15,-6.55)],[(.9,.13,-6.05),(.9,.13,-6.95)],[(1.7,.1,-6.5),(1.7,.1,-7.1)],[(2.25,.08,-7.2),(2.2,.08,-7.25)]];a.sheet(fl,lambda i,j:(['tail'],1),lambda u,v:np.where((hsh(np.stack([u*9,v*9,u],1),1)>.6)[:,None],V(150,152,150),V(40,44,50)));a.sheet([[(1.1,-.5,2.6),(1.1,-.5,1.5)],[(2.4,-1.1,1.9),(2.3,-1.1,.9)],[(3.9,-1.7,.4),(3.7,-1.7,-.2)]],lambda i,j:(['body'],1),lambda u,v:np.where((u>.4)[:,None],V(190,192,190),V(60,64,70)))
    a.paint=lambda p,n,c:mix(c,V(120,122,120)/255,st(-.4,-.9,p[:,1])*.7)
whale()
def orca():
    a=add(A('orca',.1,1900,.28));C=(32,33,37);a.bone('body',None,0,0,0);a.bone('mid','body',0,0,-1);a.bone('tail','mid',0,0,-2.4)
    a.chain('body',[((0,0,2.6),.55),((0,0,1.2),.86),((0,0,-.6),.88)],C);a.cap('body',(0,-.05,2.7),(0,-.08,3.1),.5,.34,C);a.chain('mid',[((0,.02,-.7),.86),((0,.05,-2.4),.42)],C);a.chain('tail',[((0,.05,-2.4),.42),((0,.05,-3.5),.18)],C,k=.15)
    blk=lambda u,v:np.tile(V(20,21,24),(len(u),1));a.sheet([[(0,.7,.55),(0,.75,-.55)],[(0,1.5,.05),(0,1.4,-.5)],[(0,2.3,-.42),(0,2.25,-.55)]],lambda i,j:(['body'],1),blk,False);a.sheet([[(0,.05,-3.25),(0,.05,-3.6)],[(.6,.04,-3.45),(.6,.04,-3.85)],[(1.15,.03,-3.95),(1.12,.03,-4.0)]],lambda i,j:(['tail'],1),blk);a.sheet([[(.6,-.4,1.6),(.65,-.4,.8)],[(1.3,-.75,1.0),(1.2,-.75,.4)]],lambda i,j:(['body'],1),blk)
    def paint(p,n,c):
        x,y,z=p.T;w=V(232,232,226)/255;c=mix(c,w,st(-.42,-.52,y));c=mix(c,w,(((z-2.35)/.42)**2+((y-.24)/.15)**2<1).astype('f4')*(np.abs(x)>.25));c=mix(c,w,(((z+1.1+.7*y)/.8)**2+((y+.22)/.24)**2<1).astype('f4'));return mix(c,V(108,110,114)/255,(((z+.95)/.42)**2+(x/.42)**2<1).astype('f4')*(y>.55)*.8)
    a.paint=paint
orca()
# ---- birds: each has a flying body with two-part wings, and a perched one
def bird(name,L_,body,head,tailc,bill,legc,span,chord,tail,neck=.0,fing=0,crest=0,under=None,billL=.10,billR=.03,tips=None,leg=.16,fat=1,perch=True,swim=False,res=None,upper=None):
    q=lambda *p:tuple(np.array(p,'f4')*L_);res=res or L_*.018;upper=upper or body
    a=add(A(name+'F',res,700,L_*.03));a.bone('body',None,0,0,0);a.bone('head','body',*q(0,.04,.22));a.bone('waL','body',*q(.07,.05,.1));a.bone('wbL','waL',.42*span/2,.06*L_,.13*L_);a.bone('tail','body',*q(0,.02,-.24))
    a.chain('body',[(q(0,.01,.16),.085*fat*L_),(q(0,.0,-.04),.098*fat*L_),(q(0,.01,-.26),.045*L_)],body,k=.04*L_);nz=.25+neck*.35;a.chain('head',[(q(0,.02,.2),.07*L_),(q(0,.04+neck*.1,nz),(.045 if neck else .062)*L_),(q(0,.055+neck*.05,nz+.05),.060*L_)],head,k=.02*L_);a.cap('head',q(0,.045+neck*.05,nz+.10),q(0,.035+neck*.05,nz+.10+billL),billR*L_,billR*.35*L_,bill,k=.006*L_);a.eye('head',q(.045,.075+neck*.05,nz+.075),(.013 if L_>.4 else .016)*L_,EYE if name!='eagle' else (210,180,60))
    if neck:a.cap('body',q(0,-.02,-.2),q(0,-.02,-.62),.014*L_,.012*L_,legc,k=.01*L_)
    H=span/2;W=[];n=9
    for i in range(n):                                     # broad inner wing, then the hand sweeps back to a rounded or fingered tip
        t=i/(n-1);x=.05*L_+t*(H-.05*L_);ch=chord*(1-.10*np.sin(t*3.1))*(1-st(.66,1.04,np.array([t]))[0]*(.55 if fing else .82));lead=.15*L_+chord*.22*np.sin(min(1,t/.45)*1.57)-max(0,t-.45)**1.6*chord*(.55 if fing else 1.1);W.append([(x,.055*L_+.012*L_*np.sin(t*3),lead),(x,.066*L_,lead-ch*.4),(x,.050*L_,lead-ch)])
    tp=tips or upper
    a.sheet(W,lambda i,j:(['waL','wbL'],float(1-st(.36,.5,np.array([i]))[0])) if i<.9 else (['wbL'],1),lambda u,v:mix(mix(np.tile(V(*upper),(len(u),1)),V(*upper)*.62,(v>.6).astype('f4')),V(*tp),st(.72,.86,u)))
    if fing:
        for i in range(6):                                 # separate outer primaries
            y=.055*L_;f=i/5;x0=H-.01*L_-.05*chord*i;z0=W[-1][0][2]-chord*.45*f*.95;d=np.array([np.cos(.25+f*.75),.0,-np.sin(.25+f*.75)])*chord*(.62-.12*abs(f-.3));w=np.array([d[2],0,-d[0]])*.10;r=np.array([x0-.10*chord,y,z0]);a.sheet([[r+w,r-w],[r+d*.6+w,r+d*.6-w],[r+d,r+d-w*.6]],lambda i,j:(['wbL'],1),lambda u,v:np.tile(V(*tp)*.8,(len(u),1)))
    tw=tail[1]*L_;tl=tail[0]*L_;a.sheet([[(0,.02*L_,-.22*L_),(0,.012*L_,-.22*L_-tl)],[(.03*L_,.02*L_,-.22*L_),(tw,.008*L_,-.22*L_-tl*.92)]],lambda i,j:(['tail'],1),lambda u,v:np.tile(V(*tailc),(len(u),1)))
    if not perch:return
    a=add(A(name+'P',res,900,L_*.03));up=not swim;R=(lambda *p:q(*p)) 
    if swim:B=[(0,.05,.18),(0,.05,-.05),(0,.07,-.30)];hd=(0,.30,.27);nk=(0,.10,.22)
    else:B=[(0,leg+.20,.10),(0,leg+.13,.0),(0,leg+.05,-.16)];hd=(0,leg+.33+neck*.55,.15+neck*.12);nk=(0,leg+.24,.11)
    a.bone('body',None,*R(0,leg if up else 0,0));a.bone('head','body',*R(*nk));a.bone('tail','body',*R(*B[2]));a.chain('body',[(R(*B[0]),.090*fat*L_),(R(*B[1]),.108*fat*L_),(R(*B[2]),.055*L_)],body,k=.04*L_)
    if neck:a.chain('head',[(R(*nk),.060*L_),(R(0,(nk[1]+hd[1])/2,nk[2]-.02),.034*L_),(R(*hd),.036*L_)],head,k=.02*L_)
    else:a.cap('head',R(*nk),R(hd[0],hd[1]-.03,hd[2]),.072*L_,.060*L_,head,k=.03*L_)
    a.cap('head',R(*hd),R(hd[0],hd[1],hd[2]+.03),.062*L_*(.75 if neck else 1),.052*L_*(.8 if neck else 1),head,k=.015*L_);a.cap('head',R(0,hd[1]-.008,hd[2]+.07),R(0,hd[1]-.022,hd[2]+.07+billL),billR*L_,billR*.35*L_,bill,k=.006*L_);a.eye('head',R(.042,hd[1]+.018,hd[2]+.045),(.013 if L_>.4 else .016)*L_,EYE if name!='eagle' else (210,180,60))
    if crest:a.cap('head',R(0,hd[1]+.04,hd[2]-.01),R(0,hd[1]+.13,hd[2]-.075),.030*L_,.008*L_,head,e=(.5,1,1),k=.01*L_)
    sy=B[0][1]+.02;by=B[2][1];a.cap('*body',R(.082*fat,sy,.08),R(.050,by+.0,-.24 if up else -.36),.050*L_,.018*L_,upper,e=(.55,1.25,1),k=.012*L_)
    a.sheet([[R(0,by+.01,B[2][2]-.02),R(0,by-tail[0]*(.75 if up else .1),B[2][2]-tail[0]*(.66 if up else .7))],[R(.03,by+.01,B[2][2]-.02),R(tail[1]*.45,by-tail[0]*(.74 if up else .1),B[2][2]-tail[0]*(.65 if up else .7))]],lambda i,j:(['tail'],1),lambda u,v:np.tile(V(*tailc),(len(u),1)))
    if up:
        for f in (1,):a.cap('*body',R(.045,leg+.10,.0),R(.045,leg*.42,.012),(.040 if not neck else .022)*L_,.014*L_,body if name in('eagle','raven') else legc,k=.012*L_);a.cap('*body',R(.045,leg*.5,.01),R(.045,.012,.02),.012*L_,.010*L_,legc,k=.008*L_);a.cap('*body',R(.045,.012,.0),R(.045,.010,.075),.012*L_,.009*L_,legc,k=.006*L_)
    if name=='loon':a.paint=lambda p,n,c:mix(c,V(228,228,222)/255,st(.05*L_,.0,p[:,1])*st(.0,.1,p[:,2]+.1))
    if under is not None:
        g=lambda p,n,c:mix(c,V(*under)/255,st(.05,.5,n[:,2]-n[:,1]*.4)*st(hd[1]*L_-.03*L_,hd[1]*L_-.09*L_,p[:,1]));a.paint=g
W_=(236,234,226);BR=(56,42,34)
bird('eagle',.86,BR,W_,W_,(232,180,48),(222,176,60),2.15,.42,(.30,.17),fing=1,billL=.075,billR=.034,fat=1.1,upper=(66,50,40),tips=(40,30,26))
bird('raven',.62,(34,34,42),(32,32,40),(30,30,38),(30,30,32),(28,28,28),1.22,.25,(.34,.13),fing=1,billL=.105,billR=.032,upper=(24,25,32))
bird('jay',.30,(52,84,130),(38,38,46),(58,98,152),(24,24,26),(24,24,24),.46,.115,(.44,.10),crest=1,billL=.085,billR=.022,upper=(54,92,144))
bird('gull',.62,W_,W_,W_,(226,184,60),(206,150,150),1.35,.20,(.24,.12),billL=.09,billR=.022,upper=(150,156,164),tips=(120,126,134))
bird('heron',.95,(116,124,134),(168,170,170),(108,116,126),(196,164,70),(112,104,72),1.8,.36,(.16,.09),neck=.62,billL=.16,billR=.018,leg=.52,fat=.82,upper=(110,120,134),tips=(52,56,66))
bird('loon',.80,(28,30,32),(18,22,24),(24,26,28),(22,22,24),(20,20,20),1.2,.17,(.08,.06),billL=.11,billR=.024,swim=True,fat=1.12)
bird('sapsucker',.21,(92,88,76),(196,36,28),(34,32,32),(60,58,54),(70,66,60),.38,.10,(.36,.08),billL=.10,billR=.020,upper=(38,36,36))
# ---- banana slug: olive-yellow, some with dark spots
a=add(A('slug',.0035,420,.010));a.bone('body',None,0,0,0);a.bone('head','body',0,.008,.05);a.chain('body',[((0,.010,-.085),.004),((0,.012,-.03),.012),((0,.013,.03),.013),((0,.011,.065),.009)],(166,150,62));a.cap('*head',(.004,.018,.068),(.009,.032,.082),.0022,.0024,(120,108,50),k=.002);
def run(i):return L[i].build()
if __name__=='__main__':
    with ProcessPoolExecutor(4) as x:R=list(x.map(run,range(len(L))))
    head=[];blob=b''
    def put(b):
        global blob
        o=len(blob);blob+=b+b'\0'*(-len(b)%4);return o
    for n,b,g in R:
        s=float(np.abs(g['v']).max())
        head.append(dict(n=n,s=round(s,5),b=b,nv=len(g['v']),ni=int(g['i'].size),p=put(np.rint(g['v']/s*32767).astype('<i2').tobytes()),r=put(np.rint(np.clip(g['n'],-1,1)*127).astype('i1').tobytes()),c=put((np.clip(g['c'],0,1)*255).astype('u1').tobytes()),k=put(np.c_[g['bi'],np.rint(g['bw']*255)].astype('u1').tobytes()),i=put(g['i'].astype('<u2').tobytes())));print(n,len(g['v']),g['i'].size//3,g['v'].min(0).round(2),g['v'].max(0).round(2))
    j=json.dumps(head,separators=(',',':')).encode();j+=b' '*(-len(j)%4);z=gzip.compress(struct.pack('<I',len(j))+j+blob,9);open(OUT+'/animals.bin','wb').write(z);print(len(z)//1024,'KB')
