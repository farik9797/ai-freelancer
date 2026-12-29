#!/bin/bash
# Пересобрать img/hero.jpg из art/hero.html: рендер, подгонка под фон сайта #080e15, сжатие. Нужны Chrome, puppeteer-core, ffmpeg, cwebp, macOS (sips)
set -e
cd "$(dirname "$0")/.."; T=$(mktemp -d)
node art/render.mjs "$T/s.png"
ffmpeg -v error -y -i "$T/s.png" -f lavfi -i color=0x080e15:s=2880x1440 -filter_complex "[0]format=gbrp[a];[1]format=gbrp,split[b][b2];[a][b]blend=all_mode=lighten:shortest=1,format=gbrap,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*min(1,X/160)*min(1,(W-1-X)/160)*min(1,Y/70)*min(1,(H-1-Y)/260)'[c];[b2][c]overlay=format=gbrp:shortest=1,format=rgb24" -frames:v 1 "$T/f.png"
sips -s format jpeg -s formatOptions 78 -Z 2000 "$T/f.png" --out img/hero.jpg >/dev/null
cwebp -quiet -q 80 img/hero.jpg -o img/hero.webp
