#!/usr/bin/env python3
# FF_CANONICAL_REVIEW_BRIDGE_V1
"""Compatibility entry: the public campaign uses canonical ff-work dev."""
import os, pathlib, sys
entry=pathlib.Path.home()/'.local/bin/ff-work'
print('Public campaign review uses canonical source on port 3400. Operator/payment qualification remains separate.',flush=True)
os.execv(sys.executable,[sys.executable,str(entry),'dev'])
