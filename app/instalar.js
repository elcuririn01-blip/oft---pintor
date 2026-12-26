(() => {
  'use strict';
  if (location.pathname.endsWith('/app')) return;
  const byId = id => document.getElementById(id);
  const installButton = byId('install-app');
  const guide = byId('install-guide');
  const address = byId('install-address');
  const copyLabel = byId('copy-app').querySelector('span');
  const appURL = new URL('./', document.currentScript.src);
  const standalone = matchMedia('(display-mode: standalone)');
  const ua = navigator.userAgent;
  const apple = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const embedded = /Instagram|FBAN|FBAV|WhatsApp|TikTok|; wv\)/i.test(ua);
  let installEvent = null;
  let installed = false;

  function updateButton() {
    const ready=standalone.matches || navigator.standalone===true;
    window.appInstalled=ready;
    document.body.classList.toggle('locked',!ready);
    if(ready){
      guide.close();
      window.dispatchEvent(new Event('appready'));
      return;
    }
    instructions();
    installButton.hidden=!installEvent;
    if(installed)byId('required').textContent='Instalação confirmada. Abra Pintor pelo ícone para começar.';
  }
  updateButton();
  standalone.addEventListener?.('change', updateButton);
  window.addEventListener('appinstalled', () => {
    installed = true;
    installEvent = null;
    updateButton();
  });
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event;
    installed = false;
    updateButton();
  });

  function instructions() {
    const icon = name => '<i aria-hidden="true" class="ph-bold ph-' + name + '"></i>';
    const step = (symbol, text) => '<li>' + icon(symbol) + '<span>' + text + '</span></li>';
    let title, steps;
    if (apple) {
      title = 'Instalar no ' + (/iPhone|iPod/.test(ua) ? 'iPhone' : 'iPad');
      const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) && !embedded;
      steps = (safari ? '' : step('arrow-square-out', 'Copie o link abaixo e abra no <b>Safari</b>.')) +
        step('export', 'No Safari, toque em <b>Compartilhar</b>. Se precisar, abra o menu da página primeiro.') +
        step('plus-square', 'Role a lista e toque em <b>Adicionar à Tela de Início</b>.') +
        step('check-circle', 'Se aparecer <b>Abrir como App da Web</b>, ative a opção. Toque em <b>Adicionar</b>.');
    } else if (android) {
      title = 'Instalar no Android';
      steps = (!embedded && /Chrome\//.test(ua) && !/SamsungBrowser|EdgA|OPR\//.test(ua) ? '' :
        step('arrow-square-out','Copie o link abaixo e abra no <b>Chrome</b>.')) +
        step('dots-three-vertical','No Chrome, abra o menu de <b>três pontos</b>.') +
        step('plus-square','Escolha <b>Instalar e criar atalho</b>, <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.') +
        step('check-circle','Confirme em <b>Instalar</b> ou <b>Adicionar</b>.');
    } else {
      title = 'Instalar o app';
      steps = step('desktop','No Chrome ou Edge, procure o botão <b>Instalar</b> na barra de endereço ou no menu do navegador.') +
        step('device-mobile','Para instalar no celular, abra o link no Safari do iPhone ou no Chrome do Android e siga as instruções.');
    }
    byId('guide-title').textContent = title;
    byId('guide-content').innerHTML = '<ol>' + steps + '</ol><p>Depois de instalar, abra o app pelo ícone com internet uma vez. Os orçamentos ficam salvos no aparelho e podem não aparecer em outro navegador.</p>';
    address.hidden = true;
    copyLabel.textContent = 'Copiar link do app';
    if (!guide.open) guide.showModal();
  }

  installButton.addEventListener('click', async () => {
    if (!installEvent) return instructions();
    const prompt = installEvent;
    installEvent = null;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') {
        installed = true;
        updateButton();
      }
    } catch { instructions(); } finally { updateButton(); }
  });
  guide.addEventListener('cancel',e=>e.preventDefault());
  byId('copy-app').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(appURL.href);
      copyLabel.textContent = 'Link copiado';
    } catch {
      address.value = appURL.href;
      address.hidden = false;
      address.focus();
      address.select();
      copyLabel.textContent = 'Selecione e copie o link abaixo';
    }
  });

  function showConnection() { byId('offline').hidden = navigator.onLine; }
  window.addEventListener('online', showConnection);
  window.addEventListener('offline', showConnection);
  showConnection();
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register(new URL('sw.js', appURL), {
      scope: appURL.href, updateViaCache: 'none'
    }).catch(error => console.warn('O acesso offline não está disponível.', error));
  }
})();
