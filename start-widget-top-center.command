#!/bin/bash
cd "$(dirname "$0")" || exit 1
node packages/widget/launch-widget.mjs --pos=top-center
