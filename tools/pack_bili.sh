#!/bin/bash
# B站玩具打包：只放游戏运行需要的文件 → dist/xiangsuyongzhe_bili.zip
set -e; cd "$(dirname "$0")/.."; OUT=dist/bili; rm -rf $OUT dist/xiangsuyongzhe_bili.zip; mkdir -p $OUT
python3 tools/pack_bili.py "$OUT"
(cd $OUT && zip -qr9 ../xiangsuyongzhe_bili.zip .)
du -sh $OUT dist/xiangsuyongzhe_bili.zip
