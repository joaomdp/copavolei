# Copa Vôlei

Tabela e jogos do vôlei em dupla da semana. Abre no navegador (celular ou computador), ninguém precisa de login para ver, e só quem tem o token do GitHub consegue editar.

## Como funciona

- O site é estático e fica no **GitHub Pages**.
- Todos os dados (nome da equipe, jogadores e jogos) ficam no arquivo `data.json` do repositório.
- Quem só olha lê esse arquivo. Você edita pelo próprio app: cada alteração vira um commit no `data.json`, usando um token que fica salvo **só no seu navegador**. Assim o histórico do git guarda todas as mudanças.
- Depois de salvar, os outros veem a alteração em cerca de 1 minuto, o tempo que o GitHub Pages leva para publicar.

## Publicar (uma vez só)

1. Crie um repositório **público** no GitHub, por exemplo `copavolei`. O Pages gratuito exige repositório público, e os dados ficam visíveis para quem tiver o link.
2. Envie esta pasta para o repositório:
   ```bash
   git init
   git add .
   git commit -m "Copa Vôlei"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/copavolei.git
   git push -u origin main
   ```
3. No repositório, abra **Settings → Pages** e, em *Build and deployment*, escolha **Deploy from a branch**, branch `main` e pasta `/ (root)`.
4. Em um ou dois minutos o site fica em `https://SEU-USUARIO.github.io/copavolei/`. Esse é o link para mandar para a turma.

## Ligar o modo de edição (só no seu aparelho)

1. No GitHub: **Settings (do seu perfil) → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - *Repository access*: **Only select repositories** → `copavolei`.
   - *Permissions → Repository permissions → Contents*: **Read and write**.
   - Escolha a validade que preferir e gere o token. Ele começa com `github_pat_`.
2. No site, toque no **cadeado** no canto de cima, cole o token e confirme. Dono e nome do repositório já vêm preenchidos.
3. O cadeado vira um **lápis**, e aparecem os botões de edição:
   - **Jogadores**: adicionar, renomear e tirar da lista quem parou de jogar.
   - **Registrar jogo**: data, as duas duplas e o placar. Para editar ou excluir, toque no placar.
   - **Lápis → Configurações**: nome da equipe, pontos da partida (12) e se tem vantagem de 2.

### Ligar a edição em outro aparelho, sem digitar o token

No aparelho que já está editando, toque no **lápis → Configurações → Criar link de edição** e compartilhe o link com você mesmo (WhatsApp, e-mail, o que preferir). Abra o link no outro aparelho: ele confere a chave com o GitHub, entra no modo de edição e apaga o link da barra de endereço.

O link carrega a chave de acesso. A chave vai depois do `#`, parte que o navegador não envia ao servidor, mas quem tiver o link consegue editar. Mande só para você mesmo e apague a mensagem depois de usar.

### Tirar o acesso

Num aparelho, use **Sair do modo de edição**. Para cortar o acesso de todos os aparelhos e links de uma vez, apague o token no GitHub e crie outro.

## Regras usadas

- Partida única até 12 pontos. Sem vantagem, o vencedor faz exatamente 12 (12 x 11 vale). Com a opção *vantagem* ligada, acima de 12 o jogo termina com diferença de 2 (14 x 12).
- **Tabela individual**: cada jogador soma o resultado da dupla em que jogou. A ordem é vitórias, depois aproveitamento, saldo de pontos e pontos feitos.
- **Duplas**: cada combinação de parceiros tem sua própria linha.
- Dá para filtrar tudo por mês.

## Rodar no computador

```bash
npm run dev          # abre em http://localhost:5173
npm test             # testes das regras e da tabela
npm run versionar    # rode antes de publicar mudanças em CSS ou JS
```

O GitHub Pages manda o navegador guardar cada arquivo por 10 minutos. O `npm run versionar` coloca no endereço de cada arquivo uma versão calculada pelo conteúdo (`js/app.js?v=…`). Assim, quem abre o site logo depois de uma publicação recebe o JavaScript e o CSS novos, e não uma mistura de versões.

Para testar a edição sem GitHub, abra `http://localhost:5173/?modo=local`. Nesse modo os dados ficam só no navegador.
