# K-BEÇA — GitHub e APK Android offline

Este projeto já usa banco local IndexedDB e tem configuração do Capacitor. O workflow do GitHub Actions incluído gera um APK de teste/instalação automaticamente.

## 1. Colocar no GitHub pelo celular ou computador

1. Entre em https://github.com e crie uma conta, se ainda não tiver.
2. Crie um repositório novo, por exemplo `kbeca-oficina`.
3. Deixe o repositório **Private** para manter o código da oficina privado (recomendado).
4. Use **Add file > Upload files** e envie o conteúdo desta pasta (incluindo a pasta oculta `.github`).
5. Confirme em **Commit changes**.

Importante: confirme que `.github/workflows/build-apk.yml` foi enviado. Sem esse arquivo o GitHub não iniciará a compilação automática.

## 2. Baixar o APK

1. No repositório, abra a aba **Actions**.
2. Entre na execução chamada **Gerar APK Android** (aguarde ficar verde/concluída).
3. Na seção **Artifacts**, toque em **K-BECA-APK** para baixar.
4. Extraia o ZIP baixado. Dentro estará `app-debug.apk`.
5. Envie o APK para o celular Android e instale. Se o Android pedir, autorize a instalação de apps dessa origem.

Se a aba Actions estiver desabilitada, abra **Settings > Actions > General** e permita workflows no repositório.

## 3. Uso sem internet e cuidados

- O aplicativo usa IndexedDB no próprio aparelho; ordens e caixa não dependem de servidor.
- O APK gerado inclui os arquivos web dentro do aplicativo e não precisa abrir um site para iniciar.
- Faça backups regularmente na tela inicial e guarde os arquivos fora do celular.
- Os dados ficam no aparelho em que foram cadastrados. Instalar o app em outro aparelho não transfere os dados automaticamente.
- Este workflow gera um APK `debug`, adequado para instalar e testar. Para publicar na Play Store ou distribuir uma versão assinada de produção, será necessário configurar uma chave de assinatura Android.

## Observação

A geração do APK acontece nos servidores do GitHub Actions. Não é necessário instalar Android Studio no celular. A primeira compilação pode levar alguns minutos.
