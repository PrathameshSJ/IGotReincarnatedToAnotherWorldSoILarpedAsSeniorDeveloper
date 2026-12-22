#!/bin/sh
# Makes dist/senior-moment-itch.zip, ready to upload to itch.io (index.html at the root).
cd "$(dirname "$0")" && mkdir -p dist && rm -f dist/senior-moment-itch.zip && zip -qr dist/senior-moment-itch.zip index.html style.css js lib fonts data && ls -lh dist
