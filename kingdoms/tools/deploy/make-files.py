#!/usr/bin/env python3
"""LOLO WORLDS — list of the big files the game can keep on the device (files.json), used by sw.js and the
"download the game's files" button on the home screen. Every file under assets/ and js/lib/ with its size and a short
content hash: a file whose hash changes is downloaded again, the others stay on the phone.
Run by deploy-staging.sh on the published folder:  python3 make-files.py <folder>"""
import hashlib, json, os, sys
root = sys.argv[1] if len(sys.argv) > 1 else '.'
SKIP = {'assets/manifest.json'}
out = []
for top in ('assets', 'js/lib'):
    for d, _, names in os.walk(os.path.join(root, top)):
        for n in names:
            p = os.path.join(d, n); rel = os.path.relpath(p, root).replace(os.sep, '/')
            if rel in SKIP or n.startswith('.') or n.endswith(('.md', '.txt', '.py', '.bak', '.mp4')) or '.bak' in n: continue
            h = hashlib.md5(open(p, 'rb').read()).hexdigest()[:10]
            out.append([rel, os.path.getsize(p), h])
out.sort()
json.dump({'v': 1, 'files': out, 'bytes': sum(f[1] for f in out)}, open(os.path.join(root, 'files.json'), 'w'), separators=(',', ':'))
print('files.json: %d files, %.1f MB' % (len(out), sum(f[1] for f in out) / 1e6))
