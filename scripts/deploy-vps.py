#!/usr/bin/env python3
import json
import os
import subprocess
import sys

CREDS_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".vps_credentials.json")

if not os.path.exists(CREDS_FILE):
    print("\x1b[31mError: .vps_credentials.json not found!\x1b[0m")
    sys.exit(1)

with open(CREDS_FILE, "r") as f:
    creds = json.load(f)

host = str(creds.get("host", "46.28.44.82")).strip()
port = str(creds.get("port", 22)).strip()
user = str(creds.get("username", "root")).strip()
password = str(creds.get("password", "")).strip()

target = sys.argv[1] if len(sys.argv) > 1 else "all"

print("\x1b[36m======================================================================\x1b[0m")
print(f"\x1b[1m\x1b[32m 🚀 Deploying Latest Code to VPS (Target: {target})...\x1b[0m")
print("\x1b[36m======================================================================\x1b[0m\n")

remote_cmd = f"freshctl update-code {target}"

expect_script = f"""
set timeout 180
spawn ssh -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 -p {port} {user}@{host} "{remote_cmd}"
expect {{
    -nocase "password:" {{
        send "{password}\\r"
        exp_continue
    }}
    eof
}}
"""

temp_exp = "/tmp/run_vps_deploy.exp"
with open(temp_exp, "w") as f:
    f.write(expect_script)
os.chmod(temp_exp, 0o700)

proc = subprocess.run(["/usr/bin/expect", temp_exp])
if os.path.exists(temp_exp):
    os.remove(temp_exp)

sys.exit(proc.returncode)
