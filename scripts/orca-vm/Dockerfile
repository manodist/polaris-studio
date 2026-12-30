# 작업공간용 기본 이미지: SSH 서버 + Git + Codex CLI
FROM node:24-bookworm-slim

# 설치 중 생긴 SSH 호스트 키는 컨테이너끼리 공유되지 않도록 지웁니다.
RUN apt-get -o Acquire::Retries=5 update \
 && apt-get -o Acquire::Retries=5 install -y --no-install-recommends \
      openssh-server git ca-certificates curl procps ripgrep \
 && rm -rf /var/lib/apt/lists/* /etc/ssh/ssh_host_*

RUN npm install -g @openai/codex && npm cache clean --force

RUN install -d -o node -g node /workspace \
 && install -d -o node -g node -m 700 /home/node/.ssh \
 && printf 'PasswordAuthentication no\nPermitRootLogin no\nAllowUsers node\nSetEnv LANG=C.UTF-8\n' \
      > /etc/ssh/sshd_config.d/orca.conf

# 호스트 키는 컨테이너가 처음 켜질 때 새로 만들고, 재시작해도 유지합니다.
ENTRYPOINT ["/bin/sh", "-c", "mkdir -p /run/sshd && ssh-keygen -A && exec /usr/sbin/sshd -D -e"]
