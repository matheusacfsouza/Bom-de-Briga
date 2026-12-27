import json,gzip,struct,numpy as np
H='/home/claude/mat/hf/assets/human/'
M=json.load(open(H+'manifest.json'))
def glb(f):
    b=gzip.open(H+f).read();jl=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+jl]);bs=20+jl+8
    DT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};SZ={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def rd(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d=np.dtype(DT[a['componentType']]);n=SZ[a['type']];st=v.get('byteStride') or d.itemsize*n;o=bs+v.get('byteOffset',0)+a.get('byteOffset',0)
        r=np.ndarray((a['count'],n),d,b,o,(st,d.itemsize)).copy()
        if a.get('normalized'): r=r.astype('f8')/np.iinfo(d).max
        return r
    p=j['meshes'][0]['primitives'][0];return {k:rd(i) for k,i in p['attributes'].items()},rd(p['indices']).reshape(-1,3).astype(int)
def shapes():
    s=M['shapes'];b=gzip.open(H+s['file']).read();n=M['vertexCount']
    q=np.frombuffer(b,'<u2',n*3,s['baseOffset']).reshape(-1,3);base=q*np.array(s['baseScale'])+np.array(s['baseMin']);mo={}
    for m in s['morphs']: mo[m['name']]=m
    return b,base,mo
