// 로컬 Docker 컨테이너를 Orca 작업공간 환경으로 쓰기 위한 스크립트입니다.
//   직접 실행: build(기본 이미지 생성) → auth(Codex 로그인 후 이미지 저장)
//   Orca 실행: create / suspend / resume / destroy
// stdout에는 Orca가 읽는 JSON 한 줄만 쓰고, 진행 상황은 모두 stderr로 보냅니다.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_URL = 'https://github.com/manodist/polaris-studio.git'
const PROJECT_ROOT = '/workspace/polaris-studio'
const BASE_IMAGE = 'polaris-studio-orca:base'
const AUTH_IMAGE = 'polaris-studio-orca:auth'
const SSH_DIR = join(homedir(), '.ssh')
const KNOWN_HOSTS = join(SSH_DIR, 'known_hosts')
// SSH 키는 실수로 커밋되지 않도록 저장소 밖(사용자 폴더)에 둡니다.
const IDENTITY = join(SSH_DIR, 'orca-polaris-studio')

const run = (cmd, args, input) =>
  execFileSync(cmd, args, { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit'] }).trim()
const docker = (...args) => run('docker', args)
const asNode = (name, args, input) =>
  run('docker', ['exec', '-i', '-u', 'node', '-e', 'HOME=/home/node', name, ...args], input)
const show = (cmd, args) => execFileSync(cmd, args, { stdio: ['inherit', 2, 2] })

// 서비스가 뜰 때까지 짧게 재시도합니다.
async function retry(fn, times = 20) {
  for (let i = 1; ; i++) {
    try {
      return fn()
    } catch (error) {
      if (i >= times) throw error
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }
}

function containerName(instanceId) {
  if (!instanceId) throw new Error('작업공간 ID가 없어 컨테이너를 찾을 수 없습니다.')
  return `orca-polaris-${instanceId.replace(/[^a-zA-Z0-9_.-]/g, '-')}`
}

function lifecycleContainer() {
  const payload = JSON.parse(readFileSync(0, 'utf8'))
  return payload.recipeResult?.userData?.resourceId ?? containerName(payload.instanceId)
}

// 이 컨테이너의 주소로 등록된 키를 모두 지우고(SSH가 자동으로 덧붙인 키 포함), 새 키가 있으면 등록합니다.
function updateKnownHosts(name, endpoint, key) {
  const mark = ` orca:${name}`
  const lines = existsSync(KNOWN_HOSTS) ? readFileSync(KNOWN_HOSTS, 'utf8').split(/\r?\n/).filter(Boolean) : []
  const stale = new Set(lines.filter((line) => line.endsWith(mark)).map((line) => line.split(' ')[0]))
  if (endpoint) stale.add(endpoint)
  const kept = lines.filter((line) => !stale.has(line.split(' ')[0]))
  if (key) kept.push(`${endpoint} ${key}${mark}`)
  writeFileSync(KNOWN_HOSTS, kept.length ? `${kept.join('\n')}\n` : '')
}

// GitHub 토큰은 컨테이너의 git 메모리 캐시에만 넣습니다. 파일, 이미지, 로그에는 남지 않습니다.
function giveGitAccess(name) {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || run('gh', ['auth', 'token'])
  asNode(name, ['git', 'config', '--global', 'credential.https://github.com.helper', 'cache --timeout=2592000'])
  asNode(name, ['git', 'credential', 'approve'],
    `protocol=https\nhost=github.com\nusername=x-access-token\npassword=${token}\n\n`)
}

// 컨테이너의 실제 호스트 키를 docker로 읽어 등록한 뒤, 엄격한 검사로 SSH 접속을 확인합니다.
async function connectionResult(name) {
  const port = docker('port', name, '22/tcp').split('\n')[0].split(':').pop()
  const publicKey = await retry(() => docker('exec', name, 'cat', '/etc/ssh/ssh_host_ed25519_key.pub'))
  const key = publicKey.split(' ').slice(0, 2).join(' ')
  await retry(() => {
    // 다른 작업공간과 동시에 만들 때 등록이 덮어써질 수 있어, 재시도마다 다시 등록합니다.
    updateKnownHosts(name, `[127.0.0.1]:${port}`, key)
    run('ssh', ['-i', IDENTITY, '-p', port, '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes',
      '-o', 'StrictHostKeyChecking=yes', 'node@127.0.0.1', `test -d ${PROJECT_ROOT}/.git`])
  })
  return {
    schemaVersion: 1,
    connection: {
      type: 'ssh',
      projectRoot: PROJECT_ROOT,
      target: {
        label: name, host: '127.0.0.1', port: Number(port), username: 'node',
        identityFile: IDENTITY, identitiesOnly: true,
      },
    },
    userData: { provider: 'docker', resourceId: name },
  }
}

const commands = {
  build() {
    show('docker', ['build', '-t', BASE_IMAGE, dirname(fileURLToPath(import.meta.url))])
  },

  // 사람이 직접 실행합니다. 화면에 나온 주소를 열고 코드를 입력하면 로그인됩니다.
  auth() {
    const name = docker('run', '-d', '--entrypoint', 'sleep', BASE_IMAGE, 'infinity')
    try {
      show('docker', ['exec', process.stdin.isTTY ? '-it' : '-i', '-u', 'node', name, 'codex', 'login', '--device-auth'])
      show('docker', ['exec', '-u', 'node', name, 'codex', 'login', 'status']) // 미로그인이면 여기서 중단됩니다.
      const [entrypoint] = JSON.parse(docker('image', 'inspect', BASE_IMAGE, '--format', '[{{json .Config.Entrypoint}}]'))
      docker('commit', '--change', `ENTRYPOINT ${JSON.stringify(entrypoint)}`, '--change', 'CMD []', name, AUTH_IMAGE)
      console.error(`로그인된 이미지를 저장했습니다: ${AUTH_IMAGE}`)
    } finally {
      docker('rm', '-f', name)
    }
  },

  async create() {
    const name = containerName(process.env.ORCA_VM_INSTANCE_ID)
    if (!docker('image', 'ls', '-q', AUTH_IMAGE)) {
      throw new Error('로그인된 이미지가 없습니다. docker.mjs build, docker.mjs auth를 먼저 실행하세요.')
    }
    if (!existsSync(IDENTITY)) {
      mkdirSync(SSH_DIR, { recursive: true, mode: 0o700 })
      show('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-C', 'orca-polaris-studio', '-f', IDENTITY])
    }
    docker('run', '-d', '--init', '--name', name, '-p', '127.0.0.1::22', AUTH_IMAGE)
    try {
      asNode(name, ['sh', '-c', 'umask 077; cat > ~/.ssh/authorized_keys'], readFileSync(`${IDENTITY}.pub`, 'utf8'))
      giveGitAccess(name)
      // 환경 안에서 커밋할 수 있도록 이 PC의 Git 작성자 정보를 그대로 사용합니다.
      for (const key of ['user.name', 'user.email']) {
        asNode(name, ['git', 'config', '--global', key, run('git', ['config', key])])
      }
      asNode(name, ['git', 'clone', '--quiet', REPO_URL, PROJECT_ROOT])
      return await connectionResult(name)
    } catch (error) {
      commands.remove(name)
      throw error
    }
  },

  suspend() {
    docker('stop', lifecycleContainer())
  },

  // 다시 켜면 SSH 포트가 바뀌고 메모리의 토큰도 사라지므로 둘 다 새로 준비합니다.
  async resume() {
    const name = lifecycleContainer()
    docker('start', name)
    giveGitAccess(name)
    return connectionResult(name)
  },

  destroy() {
    commands.remove(lifecycleContainer())
  },

  remove(name) {
    docker('rm', '-f', name)
    updateKnownHosts(name)
  },
}

const command = process.argv[2]
if (!['build', 'auth', 'create', 'suspend', 'resume', 'destroy'].includes(command)) {
  console.error('사용법: node scripts/orca-vm/docker.mjs <build|auth|create|suspend|resume|destroy>')
  process.exit(1)
}
try {
  const result = await commands[command]()
  if (result) console.log(JSON.stringify(result))
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
