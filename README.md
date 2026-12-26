# Pintor no Preço Certo

O projeto funciona como site estático. O quiz e a página de venda são públicos. A área de orçamentos abre apenas em modo instalado.

## Prévia no Windows

Com Node.js instalado, abra **Abrir projeto.cmd**. A janela do servidor precisa ficar aberta durante o teste. Se a prévia já estiver rodando, o atalho abre o navegador novamente.

- Quiz — http://127.0.0.1:4186/
- Oferta direta — http://127.0.0.1:4186/?previa=oferta
- Instalação do aplicativo — http://127.0.0.1:4186/app/

O quiz retoma o progresso salvo. Para recomeçar depois de concluir, use o botão de voltar no topo da página de venda. Use o Chrome ou Edge do computador para testar a instalação. O endereço local pertence a este computador. Para usar em um celular, hospede o projeto em HTTPS.

## Antes de anunciar

1. Edite **oferta.js**. Preencha checkout com o link HTTPS do produto de pintura e pixelId com o ID do pixel da UTMify da campanha. Com o campo checkout vazio, os botões de compra exibem um aviso sem abrir outra página. Sem pixel, nenhum script da UTMify é carregado. As UTMs e os identificadores de clique seguem no link do checkout.
2. Confira o preço de R$ 29,90, pagamento único e garantia de sete dias com a oferta na plataforma. Configure a entrega do link /app/ no produto após a compra. A instalação é obrigatória e o projeto não valida a compra nem tem login. Qualquer pessoa com o endereço do app pode instalá-lo.
3. Publique os arquivos do ZIP na raiz de um site estático com HTTPS. Preserve a pasta app e os caminhos relativos. O servidor deve entregar arquivos .webmanifest como application/manifest+json e .js como JavaScript. Ao alterar arquivos do aplicativo, aumente a versão em app/sw.js.
4. Confira o pagamento e os eventos da campanha antes de ativar os anúncios. Os eventos QuizStep, QuizStart, QuizAnswer, QuizNext, QuizBack, QuizComplete, QuizRestart, QuizFAQ, QuizOfferClick e QuizCheckoutClick vão ao dataLayer. O quiz não registra uma compra por clique. A confirmação da compra depende da plataforma de pagamento.

## Primeiro orçamento

Abra o link de instalação no Chrome do Android, Safari do iPhone ou Chrome/Edge no computador. Instale e abra pelo ícone com internet na primeira vez. Cadastre sua marca em Minha empresa. Em Serviços, preencha o custo de material e mão de obra por unidade, considerando o preparo e as demãos combinadas. Informe zero nos custos que não se aplicam.

Em Falar o serviço, toque em Iniciar gravação, permita o microfone e dite um serviço por vez. Também é possível digitar ou usar o ditado do teclado.

> Para Ana, pintura interna de quarenta metros quadrados, duas demãos, material duzentos e quarenta reais, mão de obra quatrocentos e oitenta reais e margem de vinte por cento.

Neste exemplo o custo é R$ 720. O preço de venda é 720 ÷ 0,80 = R$ 900. O lucro estimado é R$ 180. A margem é calculada sobre o preço de venda. O PDF do cliente mostra os preços de venda. Notas privadas e margem permanecem no aplicativo.

> Para Marcos, pintura de muro de dez por dois vírgula cinco metros, material do cliente, mão de obra quinze reais por metro quadrado, ajudante oitenta reais, deslocamento quarenta e cinco reais.

O segundo exemplo tem 25 m² e custa R$ 500. O valor ditado prevalece sobre a tabela. Confira a transcrição, as medidas e os custos antes de salvar. O reconhecimento em português usa o serviço do navegador, pode exigir conexão e pode processar o áudio fora do aparelho. Evite ditar dados sensíveis. Não há chave de API a configurar.

## Dados e funcionamento offline

O orçamento manual, a tabela, as notas e o PDF funcionam offline após o primeiro carregamento completo. O WhatsApp exige conexão. Se o navegador não puder compartilhar arquivos, baixe o PDF e anexe na conversa. O lembrete pode ser exportado ao calendário.

Os dados ficam no aparelho e no navegador em uso. Use Minha empresa > Exportar cópia antes de limpar dados ou trocar de dispositivo. Importar uma cópia substitui os dados atuais após confirmação. O arquivo contém dados de clientes e deve ser guardado com cuidado.
