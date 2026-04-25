# New Point Mobile

Versão refinada do app Android com:
- login apenas com PIN
- PIN obrigatório em toda entrada no app
- verificação do dispositivo no login
- visual mais clean, elegante e profissional
- matrix infinito no fundo

## Configuração da API
A URL da API não aparece mais no app.
Se precisar trocar o backend, edite este arquivo:

`src/config/app.ts`

## Como iniciar
```bash
npm install
npx expo start
```


## Segurança do aparelho
- Login do funcionário com PIN + autenticação segura do aparelho.
- Login admin com e-mail/senha + autenticação segura do aparelho.
- Registro de ponto exige nova validação segura do aparelho.
- A autenticação usa o que o celular suportar e tiver configurado, como digital, rosto ou credencial de bloqueio.


## Neon update
- Alguns campos, cards e indicadores agora usam destaque em azul neon e verde neon.
- Mantido o fundo matrix e a autenticação segura do aparelho.


Fix: expo-local-authentication atualizado para ~55.0.13 e package-lock removido.


Atualização v5: bordas dos cards padronizadas em azul ciano neon e botões redesenhados com fundo preto + contorno neon ciano.


## Admin Ops v6
- Admin mobile com guias reais para funcionários, folha de ponto, solicitações e dispositivos.
- Cadastro e edição real de funcionários pelo backend.
- Gestão real do status dos pontos, revisão de solicitações e autorização de dispositivos.
- Exclusão de funcionário ainda depende de rota DELETE no backend.


## Folha do colaborador v7
- Funcionário pode visualizar a folha mensal no app.
- Resumo do mês com horas mensais, horas extras estimadas, dias trabalhados e pendências.
- Compartilhamento da folha em CSV pelo botão Baixar folha.


## Dispositivos v8
- Admin vê apenas o último dispositivo pendente de cada funcionário.
- Autorização e recusa de dispositivo conectadas ao backend.


## Fix dispositivos v9
- Corrigido o helper HTTP para não enviar Content-Type application/json em requisições sem body.
- Isso corrige autorizar e recusar dispositivo no admin mobile.


## PDF premium v10
- Folha do colaborador com geração real de PDF usando expo-print.
- Compartilhamento do PDF com expo-sharing.
- CSV mantido como opção extra.


## Admin folha v12
- Admin mobile pode editar manualmente o ponto do funcionário selecionado.
- Ajuste de data, horário, tipo, status e observação do registro.


## Admin day sheet v13
- Admin mobile pode editar a folha diária com data, entrada, início/fim de intervalo e saída.


## Home sync fix v14
- A Home do colaborador ressincroniza o resumo periodicamente.
- A contagem ao vivo agora é resetada com o valor retornado pelo backend quando o expediente encerra.
