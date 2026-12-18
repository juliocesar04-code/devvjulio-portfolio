# devvjulio · portfólio 3D

Portfólio de **Júlio César Souza Daronco**: uma mesa de setup gamer à noite, vista em isométrico, onde você pilota um carrinho de controle remoto até as zonas de cada projeto.

> 🚧 Em construção, por etapas. Etapa atual: **1 — mesa e câmera**.

## Rodar localmente

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # checa tipos + gera dist/
```

Parâmetros úteis na URL: `?debug` (mostra o tier de qualidade) e `?quality=low|medium|high` (força um tier).

## Estrutura

```
src/
  config.ts          medidas da mesa, paleta, câmera
  core/              renderer + bloom, detecção de qualidade, reduced-motion
  camera/            câmera isométrica que segue o alvo
  input/             teclado (WASD/setas/espaço/R)
  world/             mesa, monitor, teclado, objetos, luminária, materiais
  i18n/locales/      TODOS os textos (pt.ts e en.ts)
  ui/                HUD
public/projects/<projeto>/   prints de cada projeto (etapa 4)
```

## Trocar textos

Edite `src/i18n/locales/pt.ts` e `src/i18n/locales/en.ts`. O TypeScript avisa se o inglês ficar com alguma chave faltando.

## Deploy

Cada `git push` na branch `main` gera um deploy automático na Vercel.
