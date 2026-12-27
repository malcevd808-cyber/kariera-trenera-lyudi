#!/bin/bash
# Собирает 3D-часть (three.js и сцены) в game/src/trx.js. Нужен npm install в корне проекта.
set -e
cd "$(dirname "$0")/../.."
npx esbuild game/lib3/trx.entry.js --bundle --minify --format=iife --target=chrome84 --define:import.meta.url=location.href --legal-comments=none --outfile=game/src/trx.js
cp node_modules/three/examples/jsm/libs/draco/gltf/draco_decoder.js game/src/
