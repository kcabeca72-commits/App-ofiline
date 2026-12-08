# K-BEÇA Torneadora e Retífica — app 100% off-line

React + TypeScript + Tailwind + IndexedDB. Sem login, sem PIN, sem consulta pública, sem nuvem.
Nunca mostra número sequencial de OS.

## Gerar o app (precisa fazer UMA vez)
O código precisa ser "compilado" (npm run build). Duas formas:

### A) Pelo celular/PC, sem instalar nada (Netlify)
1. Crie conta grátis no github.com e um repositório novo; envie TODOS os arquivos desta pasta.
2. Em netlify.com: Add new site > Import from Git > escolha o repositório. Deploy.
   (o netlify.toml já configura tudo)
3. Abra o endereço no Chrome do celular. Menu ⋮ > "Instalar app" / "Adicionar à tela inicial".
4. Abra uma vez com internet. Depois funciona sem internet.

### B) No computador
    npm install
    npm run dev        (testar)
    npm run build      (gera a pasta dist)

## Virar APK
- Mais fácil: com o site publicado (A), entre em pwabuilder.com, cole o endereço,
  "Package for Android", baixe o APK.
- Ou com Android Studio:
    npm install
    npx cap add android
    npm run cap:sync
    npx cap open android      (Build > Build APK)

## Observações
- Os dados ficam só no aparelho. Use "Fazer backup" na tela inicial com frequência.
- "Imprimir / PDF" funciona no navegador/PWA. Dentro do APK pode não abrir; use o WhatsApp.
- Ordens "Pagas/Entregues" = paga OU entregue; as demais ficam em "Abertas".
