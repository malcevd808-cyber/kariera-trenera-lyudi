cd /tmp/k/js; for f in golova pryadi; do sed "s#from 'three'#from './three.js'#" /home/claude/kariera-trenera-lyudi/game/lib3/$f.js > $f.js; done; /root/.bun/bin/bun cnt.js
