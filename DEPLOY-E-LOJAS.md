# Visão IA · Sinais de Velas — deploy e lojas (v41)

Guia direto para rodar, publicar e empacotar o app. Versão atual: **v41**, cache do service worker `visao-ia-v41`.

---

## 1. Estrutura do projeto

```
.
├── index.html              # entrada do PWA (meta tags mobile + manifest)
├── styles.css
├── manifest.webmanifest    # manifest do PWA
├── sw.js                   # service worker (cache visao-ia-v41)
├── icons/                  # 180, 192, 512 e maskable-512
├── src/                    # código-fonte (fonte da verdade)
│   ├── app.js              # bootstrap da UI
│   ├── state.js
│   ├── data/pairs.js
│   ├── core/               # motor: candles, indicators, regime, strategies,
│   │                       # backtest, priceAction, candleSet, decision,
│   │                       # simulator, scenario, timing, vision
│   └── ui/                 # alerts, chart, format, render
├── dist/                   # build publicado (cópia de src + raiz + sw.js)
├── scripts/                # engine-check, scenario-check, vision-check,
│                           # make-icons, exa-search
├── server/exa-search.mjs   # busca web (opcional, usa EXA_API_KEY)
├── deploy/worker.js        # worker de assets
├── sites.manifest.json     # configuração de publicação do site
├── package.json / package-lock.json
├── .env.example
└── artifacts/              # capturas de tela do app
```

Regra: **`src/` é a fonte**. `dist/` é gerado a partir dela.

---

## 2. Rodar localmente

Requisitos: Node.js 18+ (para os checks) e Python 3 (para o servidor estático).

```bash
npm install          # instala exa-js (só para o script de busca)
npm start            # http://localhost:4173  (root do projeto)
```

`npm start` roda `python3 -m http.server 4173 --bind 0.0.0.0`. O service worker só funciona em `localhost` ou HTTPS.

Para servir o build:

```bash
cd dist && python3 -m http.server 4173 --bind 0.0.0.0
```

## 3. Build (`src/` → `dist/`)

Não há bundler. O build é cópia de arquivos:

```bash
rm -rf dist
mkdir -p dist
cp -R src dist/src
cp index.html styles.css manifest.webmanifest sw.js dist/
cp -R icons dist/icons
```

Ou, sem apagar (atualização incremental):

```bash
cp -R src/. dist/src/
cp index.html styles.css manifest.webmanifest sw.js dist/
```

Conferir sincronia:

```bash
diff -r src dist/src && diff sw.js dist/sw.js && echo "dist sincronizado"
```

## 4. Cache e versão

Antes de cada publicação, suba a versão do cache em `sw.js` **e** em `dist/sw.js`:

```js
const CACHE = 'visao-ia-v41'; // v42, v43...
```

Isso força a troca do cache no navegador de quem já instalou o app.

## 5. Checks (antes de publicar)

```bash
node --check src/app.js
node --check src/core/decision.js
node --check src/core/strategies.js
node --check src/core/candleSet.js
node --check src/core/scenario.js
node --check src/core/priceAction.js
node --check src/core/timing.js
npm run check:engine        # motor: avaliações, sinais, bloqueios (aprox. 30 s)
node scripts/scenario-check.mjs
npm run check:vision        # leitura de print por pixels
```

Todos devem sair com código 0 e `problems: []`.

## 6. O que já está pronto (PWA)

- `manifest.webmanifest` com `name`, `short_name`, `start_url`, `scope`, `display: standalone`, `orientation: portrait`, cores e 3 ícones (incluindo maskable).
- Service worker com cache do shell, estratégia network-first para navegação e `push` / `notificationclick` prontos.
- Meta tags mobile no `index.html`: viewport com `viewport-fit=cover`, `theme-color`, `apple-mobile-web-app-*`, `mobile-web-app-capable`, `apple-touch-icon`.
- Instalação pelo navegador ("Instalar app") com `beforeinstallprompt` tratado no app.
- Alerta de sinal no app (som, vibração, overlay e alarme estilo relógio).
- Funciona 100% offline depois do primeiro carregamento.
- Sem backend: todo o motor roda no cliente. `deploy/worker.js` só serve arquivos estáticos.

## 7. O que falta para publicar nas lojas

O projeto já vem com Capacitor e com o workflow do GitHub Actions que gera o APK. Para isso, siga o `INSTRUCOES-APK.md`. Os passos abaixo valem para a publicação na loja.

### 7.1 Antes de tudo: domínio próprio com HTTPS

A Play Store exige um domínio estável. Não use o preview (`*.freebuff.site`).

1. Aponte um domínio (ex.: `app.seudominio.com`) para a hospedagem dos arquivos de `dist/`.
2. Ative HTTPS (certificado automático em Netlify, Vercel, Cloudflare Pages ou similar).
3. Confirme que `/manifest.webmanifest` e `/sw.js` respondem em HTTPS e que o app instala no Chrome Android.

### 7.2 `assetlinks.json` (Digital Asset Links)

O TWA só abre sem barra de endereço se o site declarar o app.

1. Gere a chave de assinatura (veja 7.3) e pegue o **SHA-256** do certificado:
   ```bash
   keytool -list -v -keystore android.keystore -alias visaoia | grep SHA256
   ```
2. Crie `dist/.well-known/assetlinks.json`:
   ```json
   [
     {
       "relation": ["delegate_permission/common.handle_all_urls"],
       "target": {
         "namespace": "android_app",
         "package_name": "com.seudominio.visaoia",
         "sha256_cert_fingerprints": ["AA:BB:CC:..."]
       }
     }
   ]
   ```
3. Publique e teste em `https://app.seudominio.com/.well-known/assetlinks.json`.
4. Use o mesmo `package_name` no projeto TWA.

### 7.3 Opção A — TWA com Bubblewrap (recomendado para PWA)

Gera um app Android que abre o seu PWA em tela cheia.

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://app.seudominio.com/manifest.webmanifest
# package name: com.seudominio.visaoia
# escolha o keystore e guarde a senha com segurança
bubblewrap build
```

Saída: `app-release-signed.apk` e `app-release-bundle.aab`.

Para atualizar depois:

```bash
bubblewrap update
bubblewrap build
```

O conteúdo do app continua sendo o site. Atualizações de código não exigem novo `.aab` — só um novo cache no `sw.js`.

### 7.4 Opção B — Capacitor (WebView + plugins nativos)

Use se precisar de recursos nativos: notificação local agendada, overlay flutuante, alarme com tela cheia, acesso a arquivos.

```bash
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Visão IA" com.seudominio.visaoia --web-dir=dist
npx cap add android
npx cap sync android
npx cap open android          # abre no Android Studio
```

Plugins úteis:

```bash
npm i @capacitor/local-notifications @capacitor/haptics @capacitor/app
```

No Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle**.

Atenção: o Capacitor carrega `dist/` dentro do app. Cada mudança de código exige `npx cap sync` e novo `.aab`.

### 7.5 Assinatura e upload

1. Crie o keystore uma vez e **guarde** (perder = não atualiza mais o app):
   ```bash
   keytool -genkey -v -keystore android.keystore -alias visaoia \
     -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Gere o `.aab` assinado (Bubblewrap ou Android Studio).
3. Play Console → criar app → enviar o `.aab` na faixa de teste interno primeiro.
4. Preencha: descrição, capturas de tela (use `artifacts/mobile-signal.png` como base), ícone 512×512, imagem de destaque 1024×500, política de privacidade (URL pública).
5. `targetSdkVersion` atualizado (Play exige API recente). O Bubblewrap já usa o valor suportado.
6. Envie para revisão.

### 7.6 Pontos de atenção na revisão da Play Store

- **Conteúdo financeiro**: descreva o app como simulação educacional. Não use "sinais garantidos", "lucro", "investimento". O texto atual já traz o aviso de que não é recomendação financeira — mantenha.
- **Política de privacidade obrigatória**: o app não coleta dados, não usa login e não envia imagens para servidor (a leitura do print é local). Declare isso na Play Console (Data safety: nenhum dado coletado).
- **Permissões**: TWA puro não pede permissão extra. Com Capacitor, peça só o necessário (notificações).
- **Notificações com app fechado**: o `sw.js` já tem o listener `push`, mas Web Push exige servidor VAPID. Sem servidor, o alerta funciona com o app aberto ou em segundo plano recente.
- **Apple App Store**: TWA não serve. Seria necessário Capacitor + build iOS em um Mac. Não incluído.

---

## 8. Publicar o site (preview/produção)

```bash
# arquivos publicados: dist/ (assetsDirectory em sites.manifest.json)
# entrypoint: deploy/worker.js
```

Checklist rápido:

- [ ] `sw.js` e `dist/sw.js` com a mesma `CACHE` nova
- [ ] `diff -r src dist/src` sem diferenças
- [ ] `npm run check:engine`, `scenario-check`, `check:vision` verdes
- [ ] HTTPS ativo no domínio final
- [ ] `/manifest.webmanifest` e `/sw.js` acessíveis
- [ ] app instala e abre offline no celular
