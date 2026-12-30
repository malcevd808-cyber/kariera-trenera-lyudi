#!/bin/bash
# bash build.sh <корень kariera> <куда trx.js>: сборка 3D-части здесь, без npm
set -e
B=/tmp/k/gl/b$$; mkdir -p $B/game/lib3; cp $1/game/lib3/*.js $B/game/lib3/
sed -i "s#from 'three'#from '/tmp/k/gl/three.js'#;s#from 'three/examples[^']*'#from '/tmp/k/gl/three.js'#" $B/game/lib3/*.js
/root/.bun/bin/bun build $B/game/lib3/trx.entry.js --minify --format=iife --target=browser --define import.meta.url=location.href --outfile=$2 | tail -2
rm -r /tmp/k/gl/b$$
