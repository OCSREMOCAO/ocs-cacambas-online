<div align="center">

# 🛠️ OCS | Caçambas Online

### Automação fiscal, financeira e operacional

**Versão atual: 0.9.84 · Biblioteca fiscal: 1.0.5**

**Userscript independente desenvolvido para a OCS Remoção de Caçambas, com automação fiscal, integração MACRO BD, gestão financeira, notificações, atendimentos e documentação ambiental.**

<br>

[![Instalar no Tampermonkey](https://img.shields.io/badge/INSTALAR%20OCS-008000?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/OCSREMOCAO/ocs-cacambas-online/f3bec5eabeb5b90318d79d14b7667c930738d1cd/OCS.user.js)

<br>

![Versão](https://img.shields.io/badge/Vers%C3%A3o-0.9.84-blue?style=flat-square&cacheSeconds=300)
![Biblioteca fiscal](https://img.shields.io/badge/Biblioteca%20fiscal-1.0.5-blue?style=flat-square)
![Plataforma](https://img.shields.io/badge/Plataforma-Tampermonkey-green?style=flat-square)
![Status](https://img.shields.io/badge/Status-Publicado-blue?style=flat-square)
![Licença](https://img.shields.io/badge/Projeto-Independente-lightgrey?style=flat-square)

</div>

---

## 🚀 Funcionalidades

### 🧾 Automação fiscal e MACRO BD

- Preparação de NFS-e a partir dos dados da fatura e das descrições fiscais.
- Consulta ao MACRO BD e regras de descrição dos serviços.
- Painel de configurações fiscais.
- Atualização do número de controle, vencimento e desconto de ISS quando retido.
- Emissão fiscal sem dependência da integração Cora e atualização da conta financeira para Banco Itaú, mesmo com Cora desabilitado.
- Renovação assistida da sessão da Prefeitura, quando habilitada, sem garantia contra expiração pelo servidor.
- Confirmação final da emissão na interface nativa da Prefeitura.

### 🗂️ MACRO BD e cadastro de clientes

- Botão **MACRO BD** na fatura para gerenciamento assistido, mediante configuração da integração e autorização do usuário.
- Campos opcionais de prazo de faturamento e periodicidade de medição (mensal, quinzenal, semanal ou por pedido).
- Preenchimento das informações adicionais no cadastro, preservando as demais observações.
- Fluxo de novo pedido com gravação condicionada à confirmação do pedido.

### 📊 Gestão financeira

- ✅ Indicadores de lançamentos que vencem hoje, vencidos, pagos, em aberto e sem nota fiscal (SNF)
- ✅ Atalhos de filtros integrados aos controles nativos
- ✅ Duplicação de lançamentos com identificação `[DUPLICATA]` e situação pendente
- ✅ Preparação de lançamentos de juros
- ✅ Acesso rápido aos anexos das transações

### 📑 Importação de documentos fiscais e despesas

- Leitura assistida de PDFs de notas fiscais, DANFE, boletos e faturas de serviços.
- Identificação de fornecedor, CNPJ, número do documento, emissão, valor e vencimento quando disponível.
- Biblioteca fiscal externa com modelos declarativos JSON, atualizável independentemente do userscript.
- Descrição do lançamento baseada no campo **Informações Adicionais** do cadastro do fornecedor; permanece vazia quando não preenchido.
- Fluxo de salvamento, reabertura do lançamento e anexação do PDF, com verificações para evitar duplicidade.
- Suporte ao modelo NFS-e São Paulo com IBS/CBS na biblioteca 1.0.5. O vencimento tributário não deve ser usado como vencimento financeiro.

A biblioteca contém regras genéricas de leitura, sem PDFs ou dados específicos de clientes. Confira os campos extraídos antes de salvar. O novo modelo municipal ainda requer validação prática.

[Consultar biblioteca fiscal](biblioteca-fiscal/manifest.json)

### 📋 Atendimentos e produtividade

- ✅ Botão **Ordenar** para organizar os atendimentos por data
- ✅ Prioridade para entregas, trocas e coletas, com **entrega antes da coleta** nas trocas
- ✅ Agrupamento de trocas do **mesmo cliente na mesma data**, mesmo quando os endereços são diferentes (v0.7.94)
- ✅ Separadores visuais por dia na tabela
- ✅ Caixa de seleção do dia, para selecionar os atendimentos daquele dia exibidos na página
- ✅ Caixa extra para selecionar atendimentos do mesmo cliente e dia, mantendo a seleção individual
- ✅ Reagendamento rápido pelas setas ao lado da data, utilizando o fluxo nativo do sistema
- ✅ Paginação nativa preservada; sem carregamento global automático de todas as páginas

> **Seleções e ordenação:** operam sobre os atendimentos carregados na página atual. A caixa extra por cliente não seleciona automaticamente registros de outras páginas. A versão 0.7.94 retoma a base leve da 0.7.78, sem o mecanismo de ordenação global das versões intermediárias.

### 🔔 Notificações inteligentes

- ✅ Avisos de pagamento recebido e atendimento com falha
- ✅ Alertas visuais distintos e efeitos sonoros configuráveis
- ✅ Avisos no topo com duração ajustável de até 10 segundos
- ✅ Notificações compactas e persistentes no canto da tela, com opção de fechar individualmente ou todas
- ✅ Consulta da razão social do cliente quando disponível no cadastro

### 📄 Documentação ambiental (CTR)

- ✅ Botão individual **Exibir CTR** na listagem de atendimentos
- ✅ Ação **Exibir CTRs selecionadas** para abrir múltiplas documentações
- ✅ Abertura em grupos de até **5 guias**, com barra de progresso e contagem regressiva
- ✅ Intervalo entre grupos configurável em **Configurações → CTR** (1 a 30 segundos; padrão 20 segundos)
- ✅ Suporte à seleção de atendimentos na aba **Concluídos**, inclusive quando **Gerar MTR** não estiver presente
- ✅ Utiliza o endereço de visualização da documentação externa disponibilizado pelo sistema

> **Importante:** o intervalo controla somente a abertura das guias; o script não confirma a conclusão dos downloads. O OCS exibe as CTRs; não gera nem baixa automaticamente os PDFs. O botão de download do comprovante do pedido foi removido. O navegador pode solicitar permissão para abrir várias guias.

### 🎨 Aparência

Em **Configurações → Aparência**, escolha uma das sete opções:

| Tema | Estilo |
|---|---|
| Visual original | Aparência nativa do sistema |
| Atlas | Botões arredondados e brilho suave |
| Grafite e âmbar | Cantos retos e acabamento fosco |
| Titânio | Relevo metálico e campos estruturados |
| Esmeralda | Botões ovais e cartões elevados |
| Ônix | Contraste e contornos geométricos |
| Cobalto | Abas destacadas e acabamento tecnológico |

A preferência é aplicada imediatamente e compartilhada entre abas abertas. Os antigos temas simples e minimalistas foram removidos; preferências incompatíveis retornam ao visual original. Os quatro novos temas ainda requerem conferência visual no sistema.

### ⚙️ Configurações

- ✅ Acesso pelo ícone de ferramentas na barra lateral
- ✅ Abas Geral, Aparência, Financeiro, Faturas e boletos, NFS-e, Atendimentos, CTR e Atualizações
- ✅ Aba **Atendimentos** para ativar ou desativar separadamente a seleção por dia e por cliente
- ✅ Consulta de novas versões publicadas no GitHub
- ✅ Preferências armazenadas localmente no navegador

---

## 📥 Instalação

**1.** Instale a extensão **Tampermonkey** em um navegador compatível.

**2.** Clique no botão de instalação:

<div align="center">

[![INSTALAR OCS](https://img.shields.io/badge/INSTALAR%20OCS-008000?style=for-the-badge&logo=tampermonkey&logoColor=white)](https://raw.githubusercontent.com/OCSREMOCAO/ocs-cacambas-online/f3bec5eabeb5b90318d79d14b7667c930738d1cd/OCS.user.js)

</div>

**3.** Confirme a instalação no Tampermonkey.

**4.** Acesse o [Caçambas Online](https://app.cacambasonline.com/) e entre no painel de parceiros.

**5.** Para ajustar as preferências, clique no ícone amarelo de ferramentas da barra lateral.

---

## ⚙️ Como funciona

**Para ordenar atendimentos:** acesse **Atendimentos** e clique em **Ordenar**. A organização considera a data, o tipo de serviço e as trocas identificadas pelo mesmo cliente na mesma data.

**Para selecionar um dia:** marque a caixa adicional na faixa azul da data. Para selecionar atendimentos do mesmo cliente, use a caixa extra junto à seleção individual. Ambas podem ser desativadas em **Configurações → Atendimentos**.

**Para exibir uma CTR:** acesse **Atendimentos**, localize o atendimento e utilize **Exibir CTR**. A documentação abre em outra guia quando o endereço estiver disponível.

**Para exibir várias CTRs:** selecione os atendimentos, abra **AÇÕES** e escolha **Exibir CTRs selecionadas**. Atendimentos sem documentação disponível podem não ser abertos.

**Para usar os recursos financeiros:** acesse a área de transações financeiras. Os indicadores, filtros e atalhos são incorporados à tela correspondente.

---

## 🔄 Atualizações pelo GitHub

O userscript declara `@updateURL` e `@downloadURL` apontando para o arquivo `OCS.user.js` da branch `main` deste repositório.

Quando uma versão nova for publicada, o Tampermonkey poderá detectá-la e instalá-la conforme as configurações da extensão. O painel OCS também permite consultar atualizações.

A publicação de uma nova versão do userscript exige a atualização de `OCS.user.js` na branch `main`, com o número de versão correspondente. A biblioteca fiscal em `biblioteca-fiscal/manifest.json` possui versionamento independente e pode receber novos modelos sem alterar o userscript.

---

## 🛠️ Informações técnicas

| Informação | Detalhes |
|---|---|
| Projeto | OCS \| Caçambas Online |
| Versão publicada | **0.9.84** |
| Biblioteca fiscal | **1.0.5** |
| Tecnologia | JavaScript (userscript) |
| Gerenciador | Tampermonkey |
| Sistema-alvo | Caçambas Online — painel de parceiros |
| Escopo | `https://app.cacambasonline.com/partner_area/*` |
| Atualizações | GitHub, branch `main` |
| Autor | Tarcísio Silveira |
| Organização | OCS Remoção de Caçambas |

---

## 🧾 Emissão de boletos com NF

- ✅ Ação **Emissão rápida com NF** na área financeira, com preenchimento assistido a partir da nota fiscal
- ✅ Consulta das regras de vencimento da planilha de clientes quando disponíveis
- ✅ Emissão em lote com acompanhamento de progresso e intervalo entre operações
- ✅ Tentativas de download do boleto e ajuste do nome do arquivo com o sufixo **BOLETO**

> **Atenção:** confira os dados e o vencimento antes de confirmar a cobrança. A emissão depende das funcionalidades e permissões disponíveis no sistema financeiro e no banco integrado.

---

## 📝 Histórico de versões recentes

| Versão | Alteração principal |
|---|---|
| **0.9.84** | Visual original e seis temas avançados; remoção dos temas simples e minimalistas |
| **0.9.83** | Leitura de NFS-e São Paulo e ajustes na importação fiscal |
| **0.9.82** | Correção da reabertura do lançamento para anexar o PDF após salvar |
| **0.9.80–0.9.81** | Descrição baseada no cadastro do fornecedor e ajustes no salvamento |
| **0.9.77** | Integração com biblioteca fiscal externa e leitura de documentos |
| **0.9.45** | Validada em testes: atualização para Banco Itaú sem depender da integração Cora |
| **0.9.44** | Emissão fiscal independente da tabela de cobranças Cora |
| **0.9.43** | Painel de configurações e descrições fiscais  |
| **0.8.08** | Ajustes na emissão rápida de NF e no download do boleto gerado |
| **0.7.94** | Agrupamento de trocas por cliente e data e ajustes de CTRs |
| **0.7.91** | Retorno à base leve 0.7.78; seleção por dia e por cliente com opções em Configurações |
| **0.7.78** | Botão Ordenar compacto e ajustes de paginação |
| **0.7.77** | Ordenação por data com separadores visuais de dia |
| **0.7.75** | Ordenação de trocas com entrega antes da coleta |
| **0.7.73** | Reagendamento rápido pela rota nativa do sistema |
| **0.7.67** | Ajustes das CTRs selecionadas e intervalo configurável entre lotes |
| **0.7.62** | Remoção do download de comprovante do pedido |
| **0.7.58** | Exibição individual e múltipla de CTRs |
| **0.7.49** | Painel de configurações e consulta de atualizações |

---

## Histórico da biblioteca fiscal

| Versão | Alteração |
|---|---|
| **1.0.5** | Modelo NFS-e São Paulo IBS/CBS, sem inferir vencimento financeiro |
| **1.0.4** | Regras de identificação de NFS-e e demais modelos fiscais |

---

## ⚠️ Observações importantes

Este é um projeto **independente**, sem vínculo oficial com a plataforma Caçambas Online.

Algumas funções utilizam recursos nativos do sistema, inclusive a criação e edição de lançamentos financeiros quando acionadas pelo usuário. Confira os dados antes de confirmar operações.

O funcionamento depende da estrutura do site, das permissões, da sessão autenticada e das configurações do navegador. Mudanças na plataforma podem exigir adaptações. A disponibilidade das integrações bancárias e as demais operações devem ser verificadas no ambiente de uso.

---

<div align="center">

**Desenvolvido por Tarcísio Silveira**

**OCS Remoção de Caçambas**

Versão **0.9.84** · Biblioteca fiscal **1.0.5**

</div>
