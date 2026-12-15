# Como gerar o APK no GitHub

O projeto já tem o Capacitor e o workflow `.github/workflows/build-apk.yml`. O GitHub gera o APK para você, de graça.

## 1. Suba os arquivos no GitHub

1. Crie uma conta em https://github.com e um repositório novo (**New repository**). Deixe **Private** ou **Public**.
2. Descompacte o `.zip` no seu computador.
3. No repositório, clique em **Add file → Upload files**.
4. Arraste **todo o conteúdo** da pasta descompactada (não a pasta em si). Inclua `.github`, `android`, `src`, `dist`, `scripts`, `icons` e os arquivos da raiz.
5. Clique em **Commit changes**.

> A pasta `.github` é oculta no Windows e no macOS. Ligue "mostrar arquivos ocultos" para enviá-la. Sem ela o GitHub não roda o build.
>
> `node_modules` não precisa ir. O GitHub instala tudo sozinho.

Se preferir o terminal:

```bash
git init
git add .
git commit -m "Visão IA v41 + Android"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/SEU-REPO.git
git push -u origin main
```

## 2. Rode o build

- O build começa sozinho no primeiro `push`.
- Para rodar de novo: aba **Actions** → **Build Android APK** → **Run workflow** → escolha `debug`, `release` ou `both` → **Run workflow**.
- Leva uns 5 a 10 minutos na primeira vez.

## 3. Baixe o APK

1. Abra a aba **Actions**.
2. Clique na execução com o check verde.
3. Role até **Artifacts** e baixe `visao-ia-apk-debug` (ou `visao-ia-apk-release`).
4. O download é um `.zip`. Descompacte e pegue o arquivo `.apk` (ex.: `app-debug.apk`).

## 4. Instale no Android

1. Envie o `.apk` para o celular (cabo, Google Drive, WhatsApp).
2. Toque no arquivo.
3. Se o Android pedir, permita **Instalar apps desconhecidos** para o app que abriu o arquivo (Arquivos ou Chrome).
4. Toque em **Instalar** e abra o **Visão IA**.

O APK de `debug` instala direto. O de `release` sem secrets sai sem assinatura e o Android pode recusar — use `debug` para testar.

## 5. Assinatura para a Play Store (opcional)

1. Crie o keystore no seu computador:
   ```bash
   keytool -genkey -v -keystore release.keystore -alias visaoia \
     -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Converta para texto:
   ```bash
   base64 -w 0 release.keystore > keystore.txt
   ```
3. No GitHub: **Settings → Secrets and variables → Actions → New repository secret**. Crie:
   - `KEYSTORE_BASE64` — conteúdo de `keystore.txt`
   - `KEYSTORE_PASSWORD` — senha do keystore
   - `KEY_ALIAS` — `visaoia`
   - `KEY_PASSWORD` — senha da chave
4. Rode o workflow com `release` ou `both`. O APK sai assinado.
5. Para a Play Store você precisa de um `.aab`. No seu computador, rode `cd android && ./gradlew bundleRelease`. O arquivo fica em `android/app/build/outputs/bundle/release/app-release.aab`.

## Problemas comuns

- **Actions não aparece:** a pasta `.github/workflows` não subiu. Envie de novo.
- **Erro de Java:** o workflow já instala o Java 21. Não mude.
- **APK não instala:** desinstale a versão antiga e permita a instalação de fontes desconhecidas.
- **`npm ci` falha:** envie também o `package-lock.json`.
