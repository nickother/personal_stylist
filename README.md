# <MARCA>, personal stylist

Aplicativo em HTML, sem etapa de build: look do dia e da noite, sugestões, vestir, armário, looks, agenda, números, malas, desejos e estilista. `<MARCA>` é um marcador até o nome ser escolhido.

As fotos das roupas em `roupas/` vêm com o app e são públicas, como todo o repositório. Perfil, looks, viagens, conversas e fotos novas ficam só no aparelho de quem usa (IndexedDB). Não envie esses dados para cá.

## Publicar
Em *Settings > Pages*, escolha *Deploy from a branch*, a branch `main` e a pasta `/ (root)`.

## Usar no iPhone
1. Abra o endereço no Safari, toque em Compartilhar e em *Adicionar à Tela de Início*. Use sempre pelo ícone: o Safari pode apagar dados de sites que ficam dias sem uso, e o ícone guarda os dados à parte.
2. Em *Perfil > Seus dados > Trazer dados de um arquivo*, escolha a sua cópia, se tiver uma. As roupas já aparecem sem ela.
3. De tempos em tempos, use *Baixar cópia dos dados*.

## Estilista
Pedidos de look para o dia ou a noite são respondidos pelas regras de `js/regras.js`, sem IA. A consultoria com a equipe:
- Sem chave: o app monta o texto com as instruções, o perfil e as peças, e você cola no Claude.
- Com chave da API do Claude, digitada em *Perfil > Seus dados*: a conversa acontece no app. A chave fica só no aparelho. Nunca coloque chaves neste repositório.

## Estrutura
- `js/dados.js`: única porta das telas para os dados.
- `js/local.js`: armazenamento no aparelho e chamadas à API. Para ter login e servidor, troque este arquivo por outro com `db`, `assets`, `downloads` e `criarSample`.
- `js/ia.js`: instruções da equipe e pedidos ao Claude.
- `js/hoje.js` (Hoje e Perfil), `sugestoes.js`, `vestir.js`, `pecas.js`, `looks.js`, `agenda.js`, `consultoria.js` (Estilista), `outras.js` (Números, Desejos e Seus dados): telas.
- `roupas/`: peças que já vêm no app. Para trocar uma imagem, substitua o arquivo `.webp` de mesmo nome.
- `js/ui.js`, `css/ui.css`: componentes e cores. `css/app.css`: telas.
- `modelo/`: recorte do fundo das fotos, feito no aparelho.

Para testar no computador: `python3 -m http.server` e abra `http://localhost:8000`.

## Componentes de terceiros
Preact e htm, ONNX Runtime Web, U²-Net (versão pequena) e o SDK da Anthropic, cada um com a sua licença.
