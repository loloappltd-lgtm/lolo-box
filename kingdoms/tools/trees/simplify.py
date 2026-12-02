#!/usr/bin/env python3
"""LOLO WORLDS — makes a lighter copy of a hex-pack tree model (fewer triangles, same look and colours).
Quadric edge collapse (Garland & Heckbert): each step merges the two corners of the edge that changes the shape least
into one of them. Colour seams (same point, different texture spot) and open edges are never moved, and a step is
refused if it flips or squashes a triangle. Normals are rebuilt with a crease angle so the low-poly facets stay.
Usage: python3 tools/trees/simplify.py assets/hex/trees_B_medium.gltf 0.45   -> assets/hex/trees_B_medium_lite.gltf/.bin"""
import json, sys, heapq, os, numpy as np

def load(path):
    g = json.load(open(path)); b = open(os.path.join(os.path.dirname(path), g['buffers'][0]['uri']), 'rb').read()
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a['componentType']]
        return np.frombuffer(b, dt, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n) if n > 1 else np.frombuffer(b, dt, a['count'], v.get('byteOffset', 0) + a.get('byteOffset', 0))
    p = g['meshes'][0]['primitives'][0]
    return g, acc(p['attributes']['POSITION']).astype(np.float64), acc(p['attributes']['TEXCOORD_0']).astype(np.float64), acc(p['indices']).reshape(-1, 3).astype(np.int64)

def simplify(P, UV, F, keep):
    # weld identical corners (same point and same texture spot)
    key = {}; wid = np.zeros(len(P), np.int64); VP = []; VU = []
    for i in range(len(P)):
        k = tuple(np.round(P[i], 5)) + tuple(np.round(UV[i], 4))
        if k not in key: key[k] = len(VP); VP.append(P[i].copy()); VU.append(UV[i].copy())
        wid[i] = key[k]
    VP = np.array(VP); VU = np.array(VU); F = [list(wid[f]) for f in F]; F = [f for f in F if len(set(f)) == 3]
    nv = len(VP); locked = np.zeros(nv, bool)
    # colour seams: same point used with different texture spots
    pk = {}
    for i in range(nv): pk.setdefault(tuple(np.round(VP[i], 5)), []).append(i)
    for l in pk.values():
        if len(l) > 1: locked[l] = True
    # open edges
    ec = {}
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): e = (min(a, b), max(a, b)); ec[e] = ec.get(e, 0) + 1
    for (a, b), c in ec.items():
        if c == 1: locked[a] = locked[b] = True
    alive = [True] * len(F); vf = [set() for _ in range(nv)]
    for i, f in enumerate(F):
        for v in f: vf[v].add(i)
    def fn(f):
        n = np.cross(VP[f[1]] - VP[f[0]], VP[f[2]] - VP[f[0]]); return n
    Q = np.zeros((nv, 4, 4))
    for f in F:
        n = fn(f); a = np.linalg.norm(n)
        if a < 1e-12: continue
        n = n / a; d = -n @ VP[f[0]]; pl = np.append(n, d); K = np.outer(pl, pl) * a
        for v in f: Q[v] += K
    def cost(r, k):  # move r onto k
        if locked[r]: return None
        q = Q[r] + Q[k]; x = np.append(VP[k], 1); c = x @ q @ x
        for fi in vf[r]:
            f = F[fi]
            if k in f: continue
            n0 = fn(f); g2 = [k if v == r else v for v in f]; n1 = np.cross(VP[g2[1]] - VP[g2[0]], VP[g2[2]] - VP[g2[0]])
            l0, l1 = np.linalg.norm(n0), np.linalg.norm(n1)
            if l1 < 1e-9 or l0 < 1e-12 or (n0 @ n1) / (l0 * l1) < 0.3: return None
        return c
    H = []; ver = [0] * nv
    def push(a, b):
        for r, k in ((a, b), (b, a)):
            c = cost(r, k)
            if c is not None: heapq.heappush(H, (c, r, k, ver[r], ver[k]))
    edges = set()
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): edges.add((min(a, b), max(a, b)))
    for a, b in edges: push(a, b)
    target = int(len(F) * keep); count = len(F)
    while H and count > target:
        c, r, k, vr, vk = heapq.heappop(H)
        if vr != ver[r] or vk != ver[k] or locked[r]: continue
        c2 = cost(r, k)
        if c2 is None: continue
        for fi in list(vf[r]):
            f = F[fi]
            if k in f: alive[fi] = False; count -= 1; [vf[v].discard(fi) for v in f]; continue
            F[fi] = [k if v == r else v for v in f]; vf[k].add(fi)
        vf[r] = set(); Q[k] += Q[r]; ver[r] += 1; ver[k] += 1
        nb = set()
        for fi in vf[k]: nb.update(F[fi])
        nb.discard(k)
        for v in nb: ver[v] += 1
        for v in nb:
            push(k, v)
            for fi in vf[v]:
                for w in F[fi]:
                    if w != v: push(v, w)
    F = [F[i] for i in range(len(F)) if alive[i]]
    return VP, VU, F

def normals(VP, VU, F, crease=60):
    # split corners whose triangles bend more than `crease` degrees, so the facets stay sharp
    fnrm = []
    for f in F:
        n = np.cross(VP[f[1]] - VP[f[0]], VP[f[2]] - VP[f[0]]); fnrm.append(n)
    fnrm = np.array(fnrm); fu = fnrm / np.maximum(np.linalg.norm(fnrm, axis=1, keepdims=True), 1e-12)
    byv = {}
    for i, f in enumerate(F):
        for v in f: byv.setdefault(v, []).append(i)
    cs = np.cos(np.radians(crease)); P, U, N, I = [], [], [], []; made = {}
    for i, f in enumerate(F):
        tri = []
        for v in f:
            grp = tuple(sorted(j for j in byv[v] if fu[j] @ fu[i] > cs))
            kk = (v, grp)
            if kk not in made:
                n = fnrm[list(grp)].sum(0); n = n / max(np.linalg.norm(n), 1e-12); made[kk] = len(P); P.append(VP[v]); U.append(VU[v]); N.append(n)
            tri.append(made[kk])
        I.append(tri)
    return np.array(P, np.float32), np.array(U, np.float32), np.array(N, np.float32), np.array(I, np.uint16)

def save(g, path, P, U, N, I):
    stem = os.path.splitext(os.path.basename(path))[0]; out = path.replace('.gltf', '_lite.gltf'); binname = stem + '_lite.bin'
    parts = [P.tobytes(), U.tobytes(), N.tobytes(), I.reshape(-1).tobytes()]; offs = []; o = 0; blob = b''
    for b in parts:
        pad = (-len(blob)) % 4; blob += b'\0' * pad; offs.append(len(blob)); blob += b
    blob += b'\0' * ((-len(blob)) % 4)
    g = json.loads(json.dumps(g)); g['asset']['generator'] = 'LOLO WORLDS tools/trees/simplify.py (from ' + stem + ')'
    g['bufferViews'] = [{'buffer': 0, 'byteOffset': offs[i], 'byteLength': len(parts[i]), 'target': 34963 if i == 3 else 34962} for i in range(4)]
    g['accessors'] = [{'bufferView': 0, 'componentType': 5126, 'count': len(P), 'type': 'VEC3', 'min': P.min(0).tolist(), 'max': P.max(0).tolist()},
                      {'bufferView': 1, 'componentType': 5126, 'count': len(U), 'type': 'VEC2'}, {'bufferView': 2, 'componentType': 5126, 'count': len(N), 'type': 'VEC3'},
                      {'bufferView': 3, 'componentType': 5123, 'count': I.size, 'type': 'SCALAR'}]
    g['buffers'] = [{'byteLength': len(blob), 'uri': binname}]
    json.dump(g, open(out, 'w')); open(os.path.join(os.path.dirname(path), binname), 'wb').write(blob); return out

if __name__ == '__main__':
    path, keep = sys.argv[1], float(sys.argv[2]); g, P, UV, F = load(path); VP, VU, F2 = simplify(P, UV, F, keep)
    out = save(g, path, *normals(VP, VU, F2)); print(os.path.basename(path), len(F), '->', len(F2), 'triangles ->', out)
