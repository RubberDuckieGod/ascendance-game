"""New reproducible stability gate, not the unavailable historical runner."""
import os
import shutil
import subprocess
import sys

environ = dict(os.environ)
if not environ.get('CHROMIUM_PATH') and shutil.which('chromium'):
    environ['CHROMIUM_PATH'] = shutil.which('chromium')
command = ['npm', 'run', 'audit:mechanics']
if sys.argv[1:]:
    command.extend(['--', *sys.argv[1:]])
result = subprocess.run(command, env=environ, check=False)
sys.exit(result.returncode)
