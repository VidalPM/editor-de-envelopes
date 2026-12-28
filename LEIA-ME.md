# Editor de Envelopes AD Paranaguá
Aplicativo independente, em um arquivo só. `node build.js` gera `docs/`; `node testes/testar.js` testa.
- Os dados de cada igreja ficam só no aparelho (IndexedDB `editor-envelopes`).
- A chave PIX é da igreja (`church.pix`), nunca do modelo.
- O QR do membro leva só o código de membro.
- Para a arte já vir no aplicativo de todas as igrejas, colocar o modelo em `src/modelos.js`.
- Publicação: GitHub Pages, ramo `main`, pasta `/docs`. Rode `node build.js` e envie `docs/` junto em cada mudança; o link não muda e as igrejas recebem a versão nova ao abrir.
- Cada modelo de `src/modelos.js` precisa de um `id` fixo: é por ele que a arte nova substitui a antiga nas igrejas.
