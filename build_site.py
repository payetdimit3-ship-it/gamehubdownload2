#!/usr/bin/env python3
"""Hujenga tovuti kamili kutoka source/ kwenda site/.
Kila ukurasa unapata CSS na JavaScript ndani yake, kwa hiyo unaupload mafaili tu (hakuna folda ya assets).
Matumizi:  python3 build_site.py [toleo] [folda-ya-kutoa]
Mfano:     python3 build_site.py v12 ../site
"""
import os, shutil, sys
here = os.path.dirname(os.path.abspath(__file__))
ver = sys.argv[1] if len(sys.argv) > 1 else 'v12'
out = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else os.path.join(here, '..', 'site')
rd = lambda p: open(os.path.join(here, p), encoding='utf-8').read()
css, tw, js = rd('assets/style.css'), rd('assets/tailwind-config.js'), rd('assets/app.js')
shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
pages = sorted(f for f in os.listdir(here) if f.endswith('.html'))
for f in pages:
    h = rd(f)
    h = h.replace('<script src="assets/tailwind-config.js"></script>', '<script>' + tw + '</script>')
    h = h.replace('<link rel="stylesheet" href="assets/style.css" />', '<style>' + css + '</style>')
    h = h.replace('<script src="assets/app.js"></script>', '<script>' + js + '</script>')
    h = h.replace('</body>', f'<div style="text-align:center;font-size:11px;color:#8b93c7;padding:14px 0 22px">Zuri Studio {ver} — LIFEISGAMETZ</div></body>')
    assert 'assets/' not in h, f
    open(os.path.join(out, f), 'w', encoding='utf-8').write(h)
for f in ['config.js', 'manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'PLAY-STORE-GUIDE.md']:
    shutil.copy(os.path.join(here, f), os.path.join(out, f))
print(f'Imejenga kurasa {len(pages)} kwenda {out}')
