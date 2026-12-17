#!/usr/bin/env bash
set -euo pipefail

# Run once as root on a fresh Ubuntu/Debian MilesWeb VPS:
#   bash ops/scripts/bootstrap-vps.sh

if [[ "$(id -u)" -ne 0 ]]; then
  echo "ERROR: Please run this script as root." >&2
  exit 1
fi

DEPLOY_USER="${DEPLOY_USER:-deploy}"
APP_DIR="${APP_DIR:-/opt/incepto}"

echo "==> [1/6] Updating apt packages and installing prerequisites..."
apt-get update -y
apt-get install -y ca-certificates curl gnupg git ufw unzip sudo

echo "==> [2/6] Creating non-root user '${DEPLOY_USER}' with sudo and SSH keys..."
if ! id -u "$DEPLOY_USER" >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" "$DEPLOY_USER"
fi
usermod -aG sudo "$DEPLOY_USER"

mkdir -p "/home/${DEPLOY_USER}/.ssh"
if [[ -f /root/.ssh/authorized_keys ]]; then
  cp /root/.ssh/authorized_keys "/home/${DEPLOY_USER}/.ssh/authorized_keys"
fi
chmod 700 "/home/${DEPLOY_USER}/.ssh"
chmod 600 "/home/${DEPLOY_USER}/.ssh/authorized_keys" 2>/dev/null || true
chown -R "${DEPLOY_USER}:${DEPLOY_USER}" "/home/${DEPLOY_USER}/.ssh"

echo "${DEPLOY_USER} ALL=(ALL) NOPASSWD:ALL" > "/etc/sudoers.d/${DEPLOY_USER}"
chmod 440 "/etc/sudoers.d/${DEPLOY_USER}"

echo "==> [3/6] Installing Docker Engine & Docker Compose v2..."
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi
usermod -aG docker "$DEPLOY_USER"

echo "==> [4/6] Installing Bun 1.4.2 for ${DEPLOY_USER}..."
su - "$DEPLOY_USER" -c 'curl -fsSL https://bun.sh/install | bash -s "bun-v1.4.2"'

echo "==> [5/6] Configuring UFW firewall (22, 80, 443)..."
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "==> [6/6] Preparing ${APP_DIR} and hardening SSH..."
mkdir -p "$APP_DIR"
chown -R "${DEPLOY_USER}:${DEPLOY_USER}" "$APP_DIR"

if [[ -s "/home/${DEPLOY_USER}/.ssh/authorized_keys" ]]; then
  cat << 'EOF' > /etc/ssh/sshd_config.d/99-incepto-hardening.conf
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
EOF
  systemctl reload ssh || systemctl reload sshd || true
  echo "SSH hardened: root login and password auth disabled."
else
  echo "WARNING: /home/${DEPLOY_USER}/.ssh/authorized_keys is empty; skipping SSH password disable so you are not locked out."
fi

echo "==> Bootstrap complete! Test login with: ssh incepto-vps"
