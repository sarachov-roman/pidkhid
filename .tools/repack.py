# Підставляє зібраний веб-інтерфейс у встановлену програму «Підхід» (без перезбирання Electron)
import sys,struct,json,hashlib,os,re
A,W=sys.argv[1],sys.argv[2]
asar=A+'/Resources/app.asar'
raw=open(asar,'rb').read()
a,b,c,l=struct.unpack('<IIII',raw[:16]); h=json.loads(raw[16:16+l]); base=8+b
files={}
def walk(n,p=''):
    for k,v in n['files'].items():
        q=(p+'/'+k).lstrip('/')
        if 'files' in v: walk(v,q)
        else:
            o=int(v['offset']); files[q]=raw[base+o:base+o+v['size']]
walk(h)
files={k:v for k,v in files.items() if not k.startswith('web/')}
_mj=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','desktop','main.js')
if os.path.exists(_mj): files['main.js']=open(_mj,'rb').read()
for root,_,fs in os.walk(W):
    for fn in fs:
        p=os.path.join(root,fn); files['web/'+os.path.relpath(p,W)]=open(p,'rb').read()
tree={'files':{}}; data=bytearray(); bs=4194304
for path in sorted(files):
    d=files[path]; node=tree; parts=path.split('/')
    for part in parts[:-1]: node=node['files'].setdefault(part,{'files':{}})
    node['files'][parts[-1]]={'size':len(d),'offset':str(len(data)),'integrity':{'algorithm':'SHA256','hash':hashlib.sha256(d).hexdigest(),'blockSize':bs,'blocks':[hashlib.sha256(d[i:i+bs]).hexdigest() for i in range(0,max(len(d),1),bs)]}}
    data+=d
hs=json.dumps(tree,separators=(',',':')).encode(); pad=(4-len(hs)%4)%4
hp=struct.pack('<II',4+len(hs)+pad,len(hs))+hs+b'\0'*pad
out=struct.pack('<II',4,len(hp))+hp+bytes(data)
with open(asar,'r+b') as fh: fh.seek(0); fh.write(out); fh.truncate()
hh=hashlib.sha256(hs).hexdigest()
pl=open(A+'/Info.plist',encoding='utf-8').read()
pl2=re.sub(r'(<key>Resources/app.asar</key>[\s\S]*?<key>hash</key>\s*<string>)[0-9a-f]+(</string>)',r'\g<1>'+hh+r'\2',pl,count=1)
assert pl2!=pl or hh in pl
with open(A+'/Info.plist','r+',encoding='utf-8') as fh: fh.seek(0); fh.write(pl2); fh.truncate()
print('repacked',len(files),'files')
