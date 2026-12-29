#!/bin/bash
# bash art/build.sh covers: пересобрать обложки услуг и волну из art/covers.html
# bash art/build.sh: пересобрать img/hero.jpg из art/hero.html, рендер, подгонка под фон сайта #080e15, сжатие. Нужны Chrome, puppeteer-core, ffmpeg, cwebp, macOS (sips)
set -e
cd "$(dirname "$0")/.."; T=$(mktemp -d)
if [ "$1" = covers ]; then
  node art/render.mjs "$T" covers.html
  for i in 1 2 3 4 5 6 7; do ffmpeg -v error -y -i "$T/cover-$i.png" -f lavfi -i color=0x111a22:s=960x540 -filter_complex "[0]format=gbrp[a];[1]format=gbrp[b];[a][b]blend=all_mode=lighten:shortest=1,format=rgb24" -frames:v 1 "$T/c$i.png"; cwebp -quiet -q 80 "$T/c$i.png" -o "img/cover-$i.webp"; done
  cwebp -quiet -q 75 -alpha_q 80 "$T/wave.png" -o img/wave.webp
  exit
fi
node art/render.mjs "$T/s.png"
ffmpeg -v error -y -i "$T/s.png" -f lavfi -i color=0x080e15:s=2880x1440 -filter_complex "[0]format=gbrp[a];[1]format=gbrp,split[b][b2];[a][b]blend=all_mode=lighten:shortest=1,format=gbrap,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*min(1,X/160)*min(1,(W-1-X)/160)*min(1,Y/70)*min(1,(H-1-Y)/260)'[c];[b2][c]overlay=format=gbrp:shortest=1,format=rgb24" -frames:v 1 "$T/f.png"
sips -s format jpeg -s formatOptions 78 -Z 2000 "$T/f.png" --out img/hero.jpg >/dev/null
cwebp -quiet -q 80 img/hero.jpg -o img/hero.webp
