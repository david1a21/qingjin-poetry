#!/usr/bin/env python3
"""Build a zip with zopfli-compressed entries (raw deflate) for RPK repacking.
Usage: zopfli_zip.py manifest.json out.zip
manifest: {"comment": "...", "entries": [{"path": "index/index.js", "src": "/tmp/x"} ...]}
"""
import json, os, struct, sys, time, zlib
from zopfli.zopfli import compress as zopfli_compress

def dos_time():
    t = time.localtime()
    if t.tm_year < 1980:
        return (0, 0x21)
    return ((t.tm_hour << 11) | (t.tm_min << 5) | (t.tm_sec // 2),
            ((t.tm_year - 1980) << 9) | (t.tm_mon << 5) | t.tm_mday)

def raw_deflate(data):
    if not data:
        return b''
    z = zopfli_compress(data, numiterations=15)
    # zlib wrapper: 2-byte header + raw deflate + 4-byte adler32
    assert zlib.decompress(z, 15) == data, 'zopfli verify failed'
    return z[2:-4]

def main():
    manifest = json.load(open(sys.argv[1], encoding='utf-8'))
    out_path = sys.argv[2]
    dt, dd = dos_time()
    entries = []  # (name, is_dir, data, method, comp)；不写目录项（zip 读取器按文件路径即可）
    for it in manifest['entries']:
        name = it['path'].lstrip('/')
        data = open(it['src'], 'rb').read()
        comp = raw_deflate(data)
        if len(comp) >= len(data):
            entries.append((name, False, data, 0, data))
        else:
            entries.append((name, False, data, 8, comp))
    # local headers + data
    body = bytearray()
    central = bytearray()
    for name, is_dir, data, method, comp in entries:
        nb = name.encode('utf-8')
        crc = zlib.crc32(data) & 0xffffffff
        off = len(body)
        body += struct.pack('<IHHHHHIIIHH', 0x04034b50, 20, 0, method, dt, dd, crc, len(comp), len(data), len(nb), 0)
        body += nb + comp
        ext = 0x10 if is_dir else 0
        central += struct.pack('<IHHHHHHIIIHHHHHII', 0x02014b50, 20, 20 if not is_dir else 20, 0, method, dt, dd, crc, len(comp), len(data), len(nb), 0, 0, 0, 0, ext, off)
        central += nb
    comment = (manifest.get('comment') or '').encode('utf-8')
    eocd = struct.pack('<IHHHHIIH', 0x06054b50, 0, 0, len(entries), len(entries), len(central), len(body), len(comment)) + comment
    with open(out_path, 'wb') as f:
        f.write(body); f.write(central); f.write(eocd)
    print('zip', out_path, 'entries', len(entries), 'size', len(body) + len(central) + len(eocd))

if __name__ == '__main__':
    main()
