# ==============================================================================
#  Sobe a stack Docker (postgres + backend + frontend + mobile + n8n) numa janela nova.
#
#  Uso (da raiz do repo):   .\subir.cmd        (ou duplo clique no subir.cmd)
#  Parar:                   .\subir.cmd down
#  QR do Expo Go (mobile):  .\subir.cmd qr     (também abre sozinho ao subir)
#
#  Chamar o .ps1 direto (.\scripts\subir-docker.ps1) falha se a ExecutionPolicy
#  for Restricted (padrão do Windows); o subir.cmd já passa -ExecutionPolicy Bypass.
#
#  Na primeira execução cria infra/.env a partir do .env.example, gerando
#  POSTGRES_PASSWORD, INTERNAL_API_KEY e N8N_ENCRYPTION_KEY automaticamente.
#  Os segredos do sandbox/SearXNG do n8n Assistant são gerados sempre que faltarem.
# ==============================================================================
param([string]$Acao = "up")

$ErrorActionPreference = "Stop"
$infra = (Resolve-Path (Join-Path $PSScriptRoot "..\infra")).Path

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Docker não encontrado. Instale o Docker Desktop:" -ForegroundColor Red
    Write-Host "  winget install -e --id Docker.DockerDesktop" -ForegroundColor Yellow
    exit 1
}

# No Windows PowerShell 5.1, redirecionar o stderr de um exe com EAP=Stop vira
# erro fatal (NativeCommandError). Por isso o "docker info" roda com EAP local = Continue.
function Test-DockerDaemon {
    $ErrorActionPreference = "Continue"
    docker info *> $null
    return ($LASTEXITCODE -eq 0)
}

if (-not (Test-DockerDaemon)) {
    Write-Host "Docker instalado, mas o daemon não responde. Abrindo o Docker Desktop..." -ForegroundColor Yellow
    $desktop = Join-Path $env:ProgramFiles "Docker\Docker\Docker Desktop.exe"
    if (Test-Path $desktop) { Start-Process $desktop }
    $limite = (Get-Date).AddMinutes(3)
    while (-not (Test-DockerDaemon)) {
        if ((Get-Date) -gt $limite) {
            Write-Host "O Docker não respondeu em 3 minutos. Abra o Docker Desktop manualmente e rode de novo." -ForegroundColor Red
            exit 1
        }
        Start-Sleep -Seconds 3
    }
}

if ($Acao -eq "down") {
    Push-Location $infra; docker compose down; Pop-Location
    exit
}

function Novo-Segredo { [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 })) }
function Novo-Hex { -join (1..24 | ForEach-Object { '{0:x2}' -f (Get-Random -Max 256) }) }

$utf8 = New-Object System.Text.UTF8Encoding($false)
$envFile = Join-Path $infra ".env"
if (-not (Test-Path $envFile)) {
    # Senha do postgres sem caracteres que atrapalham URL/shell
    $senhaDb = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 24 | ForEach-Object { [char]$_ })

    $conteudo = [IO.File]::ReadAllText((Join-Path $infra ".env.example"), $utf8)
    $conteudo = $conteudo -replace '(?m)^POSTGRES_PASSWORD=.*$', "POSTGRES_PASSWORD=$senhaDb"
    $conteudo = $conteudo -replace '(?m)^INTERNAL_API_KEY=.*$', "INTERNAL_API_KEY=$(Novo-Segredo)"
    $conteudo = $conteudo -replace '(?m)^N8N_ENCRYPTION_KEY=.*$', "N8N_ENCRYPTION_KEY=$(Novo-Segredo)"
    [IO.File]::WriteAllText($envFile, $conteudo, $utf8)
    Write-Host "infra/.env criado com segredos gerados." -ForegroundColor Green
}

# Segredos internos do sandbox/SearXNG do n8n Assistant: preenche os que faltam
# ou estão vazios, também num .env antigo (de antes desses serviços existirem).
$conteudo = [IO.File]::ReadAllText($envFile, $utf8)
$gerados = @()
foreach ($chave in "SANDBOX_API_KEY", "SANDBOX_RUNNER_REGISTRATION_TOKEN", "SANDBOX_RUNNER_API_KEY", "SEARXNG_SECRET", "EVOLUTION_API_KEY") {
    if ($conteudo -match "(?m)^$chave=[^\s#]+") { continue }
    if ($conteudo -match "(?m)^$chave=") {
        $conteudo = $conteudo -replace "(?m)^$chave=.*$", "$chave=$(Novo-Hex)"
    } else {
        $conteudo = $conteudo.TrimEnd() + "`n$chave=$(Novo-Hex)`n"
    }
    $gerados += $chave
}
if ($gerados) {
    [IO.File]::WriteAllText($envFile, $conteudo, $utf8)
    Write-Host "infra/.env: gerados $($gerados -join ', ')." -ForegroundColor Green
}

# Conta Expo do mobile: o token é pessoal, então não dá para gerar. Só garante que
# a linha exista num .env antigo, para a pessoa colar o valor.
if ($conteudo -notmatch "(?m)^EXPO_TOKEN=") {
    $conteudo = $conteudo.TrimEnd() + "`n`n# Token da conta Expo: https://expo.dev/settings/access-tokens`nEXPO_TOKEN=`n"
    [IO.File]::WriteAllText($envFile, $conteudo, $utf8)
}
$semContaExpo = $conteudo -notmatch "(?m)^EXPO_TOKEN=[^\s#]+"

# Mobile: o QR Code do Expo Go precisa do IP da máquina na rede (com "localhost"
# o celular não acha o Metro). Se MOBILE_HOST_IP estiver vazio ou ausente no .env,
# usa o IPv4 da placa com gateway padrão. Vai só para o ambiente da janela do
# compose (que tem precedência sobre o .env), então um IP novo do DHCP é pego na
# próxima subida. Um valor preenchido no .env sempre vence.
$ipMobile = $null
if ($conteudo -notmatch "(?m)^MOBILE_HOST_IP=[^\s#]+") {
    $ipMobile = Get-NetIPConfiguration -ErrorAction SilentlyContinue |
        Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq "Up" } |
        Select-Object -First 1 | ForEach-Object { $_.IPv4Address.IPAddress } | Select-Object -First 1
    if ($ipMobile) { $env:MOBILE_HOST_IP = $ipMobile }
}

# Endereço que o Expo anuncia (o mesmo do QR do log): IP detectado ou o do .env.
$hostMobile = $ipMobile
if (-not $hostMobile -and $conteudo -match "(?m)^MOBILE_HOST_IP=([^\s#]+)") { $hostMobile = $Matches[1] }
$portaMobile = if ($conteudo -match "(?m)^MOBILE_PORT=(\d+)") { $Matches[1] } else { "8081" }
$urlExpo = if ($hostMobile) { "exp://${hostMobile}:${portaMobile}" } else { $null }

# O QR do log do Expo é feito de caracteres e sai deformado no Docker Desktop.
# Gera uma página com o QR em imagem (scripts/qr-expo-go.js, rodando na mesma
# imagem base do mobile) e abre no navegador padrão.
function Abrir-QrExpo {
    if ($conteudo -match "(?m)^MOBILE_EXPO_HOST=tunnel") {
        Write-Host "  QR Code: modo tunnel ligado, o endereço só aparece no log (docker compose logs -f mobile)." -ForegroundColor Yellow
        return
    }
    if (-not $urlExpo -or $hostMobile -eq "localhost") {
        Write-Host "  QR Code: não achei o IP da máquina na rede; preencha MOBILE_HOST_IP em infra/.env." -ForegroundColor Yellow
        return
    }
    $pasta = Join-Path $env:TEMP "fintech-app"
    New-Item -ItemType Directory -Force -Path $pasta | Out-Null
    $arquivo = Join-Path $pasta "qr-expo-go.html"
    Remove-Item $arquivo -ErrorAction SilentlyContinue      # nunca abrir um QR antigo

    $ErrorActionPreference = "Continue"
    docker run --rm -v "${PSScriptRoot}:/scripts:ro" -v "${pasta}:/out" node:22-bookworm-slim `
        node /scripts/qr-expo-go.js $urlExpo /out/qr-expo-go.html *> $null
    if ($LASTEXITCODE -eq 0 -and (Test-Path $arquivo)) {
        Start-Process $arquivo
        Write-Host "  QR Code do Expo Go aberto no navegador ($urlExpo)." -ForegroundColor Green
    } else {
        Write-Host "  Não consegui gerar o QR. No Expo Go, use 'Enter URL manually': $urlExpo" -ForegroundColor Yellow
    }
}

# ".\subir.cmd qr": só reabre o QR, sem mexer nos containers.
if ($Acao -eq "qr") { Abrir-QrExpo; exit }

# Janela nova de cmd com os logs ao vivo; fechar a janela NÃO derruba os containers.
Start-Process cmd -WorkingDirectory $infra -ArgumentList "/k", "title FinTech App - docker && docker compose up -d --build && docker compose logs -f"

Write-Host ""
Write-Host "Subindo em outra janela. Quando terminar:" -ForegroundColor Cyan
Write-Host "  App      http://localhost:3000"
Write-Host "  Mobile   http://localhost:${portaMobile}"
if ($urlExpo) { Write-Host "           Expo Go no celular (mesmo Wi-Fi): $urlExpo" }
if ($semContaExpo) { Write-Host "           Sem conta Expo: cole seu token em EXPO_TOKEN no infra/.env (https://expo.dev/settings/access-tokens)" -ForegroundColor DarkYellow }
Write-Host "  Swagger  http://localhost:8082/swagger-ui.html"
Write-Host "  n8n      http://localhost:5678"
Write-Host ""
Abrir-QrExpo
Write-Host "  Reabrir o QR depois: .\subir.cmd qr"
