# Editor de Envelopes AD Paranaguá
Aplicativo independente, em um arquivo só. `node build.js` gera `dist/`; `node testes/testar.js` testa.
- Os dados de cada igreja ficam só no aparelho (IndexedDB `editor-envelopes`).
- A chave PIX é da igreja (`church.pix`), nunca do modelo.
- O QR do membro leva só o código de membro.
- Para a arte já vir no aplicativo de todas as igrejas, colocar o modelo em `src/modelos.js`.
- Publicação: a Vercel serve a pasta `dist/` da `main` (ver `vercel.json`). Rode `node build.js` e envie `dist/` junto em cada mudança.
- Leve cada mudança à `main` por pull request com "merge commit": no plano gratuito, a Vercel só publica de repositório privado o commit cujo autor é o dono da conta.
