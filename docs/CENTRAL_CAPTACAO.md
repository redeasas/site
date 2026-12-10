# Central de Captação da Rede ASAS Brasil

## Diagnóstico e escopo

O repositório mantém o site público em HTML/CSS/JS, o tema WordPress em `wordpress-theme/` e o ASAS HUB em `hub/`. O Supabase concentra autenticação, perfis ativos, CRM e integrações de formulários e pagamentos por Edge Functions. A Central usa o mesmo contrato de autenticação e autorização, com tabelas próprias e hospedagem separada. O tema, rotas públicas e integrações existentes não fazem parte desta alteração.

A primeira entrega registra projetos em planejamento com fonte, data e meta indicativa. A carteira inicial soma R$ 1.880.000. A construção da sede não é somada como segunda meta de infraestrutura. O painel calcula os valores a partir dos registros disponíveis. Nenhum valor representa recurso recebido ou aprovado.

## Modelo e permissões

`auth.users → asas_staff_profiles → políticas da Central → asas_captacao_projects 1:N asas_captacao_audit`

Conta ativa e MFA verificado são obrigatórios no banco. Admin e Projetos leem e registram projetos. Financeiro e Auditoria leem a carteira. Admin e Auditoria leem a trilha. O registro é incluído automaticamente a cada inserção. Os perfis especializados e permissões por projeto entram conforme os módulos dependentes. A interface atual não edita nem exclui registros.

## Instalar e homologar

1. Usar um projeto Supabase separado para homologação. Aplicar as migrations versionadas do repositório em ordem e conferir o histórico antes de aplicar a migration da Central. Não copiar dados pessoais ou financeiros da produção.
2. Criar a primeira conta por convite administrativo pelo procedimento do ASAS HUB, vincular perfil ativo e cadastrar um autenticador TOTP. A Central suporta verificação de um fator já cadastrado.
3. Preencher `captacao/config.js` com URL e chave publicável do ambiente. Este arquivo é o modelo de configuração pública. Chaves administrativas não pertencem ao frontend.
4. Servir apenas `captacao/` em uma hospedagem estática HTTPS segregada. Usar acesso privado no ambiente de homologação. Configurar cabeçalho `X-Robots-Tag: noindex, nofollow`, CSP com scripts locais e conexão apenas ao Supabase escolhido, e `Cache-Control: no-store` na entrada e configuração.
5. Na homologação, testar logins sem fator, perfil inativo, AAL1, AAL2, leitura por papel e gravação proibida para Financeiro/Auditoria. Confirmar inserção, unicidade, auditoria, totais, logout e leitura em celular. Aplicar também a migração `20261209130000_captacao_radar.sql` e testar a criação de uma fonte e de um edital pela seção Radar de Editais. Entrar com outra conta autorizada para confirmar que os mesmos registros aparecem.
6. Após homologação, adicionar o domínio à hospedagem de produção e copiar o CNAME fornecido pelo provedor para o registro `captacao` na zona de `redeasas.org.br`. Aguardar DNS e emissão TLS antes de ativar o redirecionamento HTTP→HTTPS e incluir o link no rodapé. O destino CNAME depende da hospedagem escolhida.

## Operação e evolução

Contato institucional da Central: `captacao@redeasas.org.br`. O link na interface abre o aplicativo de e-mail do usuário. A criação da caixa e a validação do recebimento são feitas na hospedagem de e-mail.

Em hospedagem Apache/LiteSpeed com suporte aos módulos correspondentes, o arquivo `captacao/.htaccess` aplica os cabeçalhos e o tipo MIME de JavaScript. Verifique os cabeçalhos no ambiente servido e restrinja `connect-src` ao host Supabase configurado. O arquivo `robots.txt` permite que mecanismos de busca leiam a diretiva `noindex`.

Usar o pipeline de hospedagem com revisão da branch e implantação de homologação antes da produção. Registrar a SHA publicada. Monitorar a disponibilidade HTTPS e erros de autenticação/API. Antes de alteração crítica, exportar backup verificado. Testar sua restauração em ambiente isolado. Para recuar sem perda de dados, republicar a versão anterior da interface e remover o acesso pelas políticas ou privilégios dedicados após revisão administrativa. Manter tabelas e trilha para recuperação.

Esta entrega não adiciona fornecedor pago. Os valores mensais de banco, backups, hospedagem e domínio variam com o plano escolhido. Produção depende de homologação com MFA, acesso a DNS/hospedagem e definição da política operacional de backup.

O Radar compartilhado está implementado no código para cadastro manual e consulta. A prévia local usa armazenamento do navegador e seus dados de teste ficam separados dos dados compartilhados. As próximas entregas incluem monitoramento automático de fontes, agenda, IA com citações e revisão humana, gestão financeira com conciliação, prestação de contas e publicação por aprovação.
