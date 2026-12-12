#!/usr/bin/env bash
# Installs or updates PocketBase on the VM: the pinned binary, pb_migrations/, pb_hooks/ and the systemd unit.
# pb_data/ on the VM is never touched. Pending migrations apply when the service restarts.
# The VM needs no curl or unzip: the binary is downloaded and checksum-verified here, then copied over ssh.
# sudo on the VM asks for your password.
# Usage: deploy/deploy.sh [ssh-host]   (default: trainer-vm, from ~/.ssh/config)
set -euo pipefail

HOST="${1:-trainer-vm}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(sed -n 's/^VERSION=//p' "$ROOT/pb/pocketbase.sh")"
BIN="$ROOT/pb/.bin/pocketbase-$VERSION"

# shortcut: assumes this machine and the VM are both linux x86_64, upgrade if one changes.
[[ "$(uname -sm)" == "Linux x86_64" ]] || { echo "Run this from a linux x86_64 machine" >&2; exit 1; }
[[ -x "$BIN" ]] || "$ROOT/pb/pocketbase.sh" --version >/dev/null

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
cp "$BIN" "$STAGE/pocketbase"
cp -r "$ROOT/pb/pb_migrations" "$ROOT/pb/pb_hooks" "$ROOT/deploy/pocketbase.service" "$STAGE/"
tar -czf "$STAGE.tgz" -C "$STAGE" .
trap 'rm -rf "$STAGE" "$STAGE.tgz"' EXIT

echo "Copying PocketBase $VERSION to $HOST"
ssh "$HOST" 'cat > /tmp/that-trainer-pb.tgz' < "$STAGE.tgz"

echo "Installing on $HOST (sudo password may be asked)"
ssh -t "$HOST" 'sudo sh -euc "
  id pocketbase >/dev/null 2>&1 || useradd --system --home-dir /opt/pocketbase --shell /usr/sbin/nologin pocketbase
  mkdir -p /opt/pocketbase/pb_data
  # Replace code folders whole, so a migration or hook deleted in the repo is gone on the VM too.
  rm -rf /opt/pocketbase/pb_migrations /opt/pocketbase/pb_hooks
  tar -xzf /tmp/that-trainer-pb.tgz -C /opt/pocketbase --no-same-owner
  rm /tmp/that-trainer-pb.tgz
  mv /opt/pocketbase/pocketbase.service /etc/systemd/system/pocketbase.service
  chown root:root /opt/pocketbase
  chown -R root:root /opt/pocketbase/pocketbase /opt/pocketbase/pb_migrations /opt/pocketbase/pb_hooks
  chown -R pocketbase:pocketbase /opt/pocketbase/pb_data
  chmod 755 /opt/pocketbase /opt/pocketbase/pocketbase
  chmod 700 /opt/pocketbase/pb_data
  systemctl daemon-reload
  systemctl enable pocketbase >/dev/null 2>&1
  systemctl restart pocketbase
  sleep 2
  systemctl is-active pocketbase
"'

IP="$(ssh -G "$HOST" | awk '/^hostname /{print $2}')"
echo "Health: $(curl -s -m 5 "http://$IP:8090/api/health" || echo 'no answer on :8090 (firewall, or check: journalctl -u pocketbase)')"
