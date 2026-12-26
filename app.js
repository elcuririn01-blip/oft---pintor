/* Pintor no Preço Certo */

const CONFIG = {
  preco: window.OFERTA.preco,
  precoDe: window.OFERTA.precoDe,       // preço "de" (ancoragem); o % OFF sai daqui
  checkoutUrl: /^https:\/\//i.test(window.OFERTA.checkout.trim()) ? window.OFERTA.checkout.trim() : "",
};

// Depoimentos: SÓ print real. Vazio = a tela de depoimento e a seção da página somem sozinhas.
// Só adicionar arquivo e nome quando houver print real autorizado pelo dono.
const DEPOIMENTOS_TELA = []; // 2 prints lado a lado na tela do quiz
const DEPOIMENTOS = [];      // grade de 2 colunas na página de vendas

const IMG_V = "?v=2";
const img = (src, attrs = "") => `<img src="${src}${IMG_V}" ${attrs}>`;

const state = { step: 0, answers: {} };
let preview = new URLSearchParams(location.search).get("previa") === "oferta";

/* ---------- Diagnóstico ----------
   Frases montadas a partir das respostas. As chaves são os textos exatos das opções. */

const DIAG = {
  "tipo-pintura": {
    "Casas e apartamentos": "Na visita, separe paredes e tetos por cômodo. Desconte os vãos que não serão pintados.",
    "Fachadas e muros": "Inclua o acesso à fachada, a proteção do piso e o aluguel de equipamentos.",
    "Portas, grades e portões": "Confira se o preço por peça inclui lixar, retirar ferrugem e aplicar fundo.",
    "Massa, textura e acabamento": "Combine o estado em que a parede será entregue e quantas etapas de preparo estão incluídas.",
    "Faço um pouco de tudo": "Salve preços separados para paredes, tetos e peças. Assim você reaproveita a tabela em obras diferentes."
  },
  "como-orca": {
    "Faço a conta de cabeça": "Na conta de cabeça, é fácil lembrar da tinta e esquecer fita, lona e lixa. Separe uma linha para esses materiais.",
    "Uso a calculadora do celular": "Registre a conta junto com as medidas. Se o cliente mudar uma parede, você consegue recalcular.",
    "Anoto tudo no caderno": "Passe as medidas para a proposta ainda na visita e evite copiar o caderno à noite.",
    "Já uso uma planilha ou app": "Confira há quanto tempo você atualizou os custos da tinta e da diária do ajudante."
  },
  "base-mao-de-obra": {
    "Faço o mesmo preço por m²": "O metro quadrado é o mesmo, mas a parede descascando exige mais horas. Orce a raspagem e o preparo à parte.",
    "Aumento um pouco no olho": "Estime as horas de raspagem e multiplique pelo custo da hora. Compare com o adicional que costuma cobrar.",
    "Cobro pelas diárias da equipe": "Inclua o tempo de proteger o ambiente, fazer reparos e voltar para o acabamento.",
    "Separo o preparo da pintura": "Você já separa o preparo. Especifique as demãos incluídas e combine o preço de uma adicional."
  },
  "cobrou-pouco": {},
  "reacao-preco": {
    "“Dá pra fazer mais barato?”": "Simule o desconto antes de responder. Cada real que sai do preço reduz em um real o que sobra, se os custos não mudarem.",
    "“O outro pintor cobrou menos.”": "Mostre quantas demãos, quais reparos e quem fornece a tinta. Isso ajuda o cliente a comparar as duas propostas.",
    "“O teto também está incluído?”": "Especifique cada superfície no PDF e deixe claro se portas e teto estão incluídos.",
    "O cliente visualiza e some": "Envie uma proposta com prazo de validade e agende um retorno para esclarecer dúvidas.",
    "Geralmente aprovam o orçamento": "Guarde os dados e a proposta aprovada. No próximo serviço você já tem uma referência do que foi combinado."
  },
  "tempo-orcamento": {
    "Até 10 minutos": "Você já responde rápido. Aproveite para conferir a margem antes de enviar.",
    "Cerca de meia hora": "Uma tabela com seus custos por m² evita repetir as mesmas contas.",
    "Uma hora ou mais": "Dite as medidas no local e deixe só a revisão para depois.",
    "Às vezes só mando no dia seguinte": "Monte o rascunho por voz na visita. Assim as medidas ficam salvas para a revisão."
  },
  "o-que-atrapalha": {
    "Calcular quantas latas comprar": "Use a área da parede, as demãos e o rendimento por litro indicado na lata para estimar a compra.",
    "Acertar o preço da mão de obra": "Cadastre o custo da sua mão de obra por m². Lance a preparação à parte quando precisar.",
    "Saber quanto vai sobrar": "Inclua sua própria mão de obra como custo e só depois escolha a margem sobre o preço de venda.",
    "Fazer uma proposta profissional": "Salve sua marca e as condições de pagamento uma vez para usar em todos os PDFs."
  },
  "usaria-app": {
    "Falando as medidas e os custos": "Comece pelo microfone e confira os números que aparecerem.",
    "Digitando e usando meus preços": "Abra a tabela de serviços e cadastre os preços que você já pratica.",
    "Combinando áudio e digitação": "Dite as medidas enquanto estiver na obra e ajuste os preços por escrito antes de enviar."
  }
};
const TEMPO=DIAG["tempo-orcamento"];
const RISCO={"Já, mais de uma vez":{"nivel":"Alto","pct":95},"Sim, quando precisei dar outra demão":{"nivel":"Alto","pct":82},"Às vezes nem sei quanto sobrou":{"nivel":"Médio","pct":55},"Ainda não, quero evitar isso":{"nivel":"Baixo","pct":25}};

/* ---------- Toque confiável no celular ----------
   No iPhone o primeiro toque às vezes vira só "hover". O toque dispara no
   pointerup (se o dedo não arrastou) e o click continua valendo pro mouse. */

function onTap(el, fn) {
  let id = null, sx = 0, sy = 0, lastTap = 0;
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    id = e.pointerId; sx = e.clientX; sy = e.clientY;
  }, { passive: true });
  el.addEventListener("pointercancel", () => { id = null; });
  el.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse" || e.pointerId !== id) return;
    id = null;
    if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) return;
    lastTap = Date.now();
    fn(e);
  });
  el.addEventListener("click", (e) => {
    if (Date.now() - lastTap < 700) { e.preventDefault(); return; }
    fn(e);
  });
}

// .is-in quando o elemento entra na tela (uma vez só)
function revealOnScroll(nodes) {
  if (!("IntersectionObserver" in window)) { nodes.forEach((n) => n.classList.add("is-in")); return () => {}; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { threshold: 0, rootMargin: "0px 0px -12% 0px" });
  nodes.forEach((n) => io.observe(n));
  return () => io.disconnect();
}

function seqReveal(root) {
  root.classList.add("seq");
  const passos = [];
  [...root.children].filter((b) => !b.matches(".q__top, .pv__bar")).forEach((b) => {
    passos.push(b);
    b.querySelectorAll("li, .perk, .faq__item, .proofs__item, .vs__col").forEach((e) => { if (!e.closest(".story")) passos.push(e); });
  });
  passos.forEach((e) => e.classList.add("sq"));
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    passos.forEach((e) => e.classList.add("on")); return () => {};
  }
  let fila = [], timer = null;
  const solta = () => {
    fila.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    let t = 0;
    fila.forEach((e) => {
      e.style.setProperty("--d", `${t}ms`);
      e.classList.add("on");
      t = Math.min(t + (e.matches("li, .faq__item") ? 80 : 160), 1800);
    });
    fila = [];
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { fila.push(en.target); io.unobserve(en.target); } });
    clearTimeout(timer); timer = setTimeout(solta, 40);
  }, { rootMargin: "0px 0px -6% 0px" });
  passos.forEach((e) => io.observe(e));
  return () => { io.disconnect(); clearTimeout(timer); };
}

/* ---------- Ícones ---------- */

const ICON = {
  check: '<path d="m6 12.5 4 4 8-9"/>',
  x: '<path d="M7 7l10 10M17 7 7 17"/>',
  alert: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17.2v.1"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/>',
  wa: '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20l1.2-4.2A8.5 8.5 0 1 1 20.5 11.5z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-1.8-1-1 .8c-1-.4-1.8-1.2-2.2-2.2l.8-1-1-1.8z"/>',
  snow: '<path d="M12 2v20M4.5 6.5l15 11M19.5 6.5l-15 11"/><path d="m9 3.5 3 2 3-2M9 20.5l3-2 3 2M3 10l3.4.6L5 13.8M21 10l-3.4.6 1.4 3.2"/>',
  ac: '<rect x="2.5" y="5" width="19" height="8" rx="2"/><path d="M6 10h12M7 16c0 1.5-1 2.5-1 3.5M12 16c0 1.5-1 2.5-1 3.5M17 16c0 1.5-1 2.5-1 3.5"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M8 18h2M12 18h2M16 15v3"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-6.1 6.1a1.5 1.5 0 0 0 2.1 2.1l6.1-6.1a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.1-.5-.5-2.1z"/>',
  pct: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  folder: '<path d="M3 7h7l2 2h9v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  star: '<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
  headset: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/>',
  pipe: '<path d="M3 8h8a3 3 0 0 1 3 3v10M7 4v8M3 12h4"/><path d="M14 17h7"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  bracket: '<path d="M4 4v16M4 8h12l4 4M4 16h8"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
};
const ic = (name, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
const okIc = (bad) => `<span class="ok${bad ? " ok--bad" : ""}"><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="${bad ? "M7 7l10 10M17 7 7 17" : "m6 12.5 4 4 8-9"}"/></svg></span>`;

/* ---------- Perguntas ---------- */

const TOTAL_QUESTIONS = 8;
let questionCount = 0;

function topBar(number) {
  return `
    <header class="q__top">
      <button class="q__back" type="button" data-back aria-label="Voltar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
      </button>
      <div class="q__progress" role="progressbar" aria-valuemin="0" aria-valuemax="${TOTAL_QUESTIONS}" aria-valuenow="${number}">
        <span style="width:${(number / TOTAL_QUESTIONS) * 100}%"></span>
      </div>
      <span class="q__count">${number}/${TOTAL_QUESTIONS}</span>
    </header>`;
}

const CORES = ["c-blue", "c-sky", "c-green", "c-orange", "c-purple"];

function question({ id, title, subtitle, options, longa }) {
  const number = ++questionCount;
  return {
    id,
    render: ({ state }) => `
      <section class="q">
        ${topBar(number)}
        <h2 class="q__title reveal${longa ? " q__title--long" : ""}">${title}</h2>
        ${subtitle ? `<p class="q__sub reveal">${subtitle}</p>` : ""}
        <ul class="q__options" role="list">
          ${options.map((o, i) => `
            <li class="reveal" style="animation-delay:${0.1 + i * 0.06}s">
              <button class="opt ${CORES[i % CORES.length]}${state.answers[id] === o.label ? " is-picked" : ""}" type="button" data-option="${i}">
                <span class="opt__emoji" aria-hidden="true">${o.emoji}</span>
                <span class="opt__text"><b>${o.label}</b></span>
                <span class="opt__check" aria-hidden="true"></span>
              </button>
            </li>`).join("")}
        </ul>
      </section>`,
    mount: (el) => {
      let locked = false, timer;
      el.querySelectorAll("[data-option]").forEach((btn) => {
        onTap(btn, () => {
          if (locked) return;
          locked = true;
          window.quizEvent?.("QuizAnswer", { step: id, question: number, option: Number(btn.dataset.option) + 1 });
          el.querySelectorAll(".opt").forEach((b) => b.classList.remove("is-picked"));
          btn.classList.add("is-picked");
          const picked = options[Number(btn.dataset.option)];
          timer = setTimeout(() => next(picked.label), 380);
        });
      });
      return () => clearTimeout(timer);
    },
  };
}

/* ---------- Etapas ---------- */

const STEPS = [
  {
    id: "capa",
    render: () => `
      <section class="cover">
        <p class="cover__tag reveal"><img class="cover__logo" src="img/simbolo.svg?v=4" alt="" width="20" height="20"> Pintor no Preço Certo</p>
        <h1 class="reveal">
          Pintor, depois da última demão, <span class="warn">quanto sobra pra você?</span></h1>
        <p class="lede reveal">
          Descubra o que pode estar ficando de fora da conta. Veja como <strong>fazer o orçamento por áudio</strong> e mandar o PDF pelo WhatsApp ainda na visita.</p>
        ${antesDepois(true)}
        <div class="reveal"><button class="btn btn--pulse" type="button" data-next>Começar o quiz gratuito</button><small class="duration">8 perguntas · Cerca de 1 minuto</small></div>
      </section>`,
  },

  question({
  "id": "tipo-pintura",
  "title": "Que tipo de pintura você mais faz?",
  "options": [
    {
      "label": "Casas e apartamentos",
      "emoji": "<i class=\"ph-bold ph-house\"></i>"
    },
    {
      "label": "Fachadas e muros",
      "emoji": "<i class=\"ph-bold ph-buildings\"></i>"
    },
    {
      "label": "Portas, grades e portões",
      "emoji": "<i class=\"ph-bold ph-paint-brush\"></i>"
    },
    {
      "label": "Massa, textura e acabamento",
      "emoji": "<i class=\"ph-bold ph-paint-roller\"></i>"
    },
    {
      "label": "Faço um pouco de tudo",
      "emoji": "<i class=\"ph-bold ph-toolbox\"></i>"
    }
  ]
}),
  question({
  "id": "como-orca",
  "title": "Quando o cliente pede o preço, por onde você começa?",
  "options": [
    {
      "label": "Faço a conta de cabeça",
      "emoji": "<i class=\"ph-bold ph-brain\"></i>"
    },
    {
      "label": "Uso a calculadora do celular",
      "emoji": "<i class=\"ph-bold ph-calculator\"></i>"
    },
    {
      "label": "Anoto tudo no caderno",
      "emoji": "<i class=\"ph-bold ph-notebook\"></i>"
    },
    {
      "label": "Já uso uma planilha ou app",
      "emoji": "<i class=\"ph-bold ph-table\"></i>"
    }
  ]
}),
  question({
  "id": "base-mao-de-obra",
  "title": "Uma parede lisa e outra descascando têm o mesmo tamanho. Como você cobra?",
  "options": [
    {
      "label": "Faço o mesmo preço por m²",
      "emoji": "<i class=\"ph-bold ph-ruler\"></i>"
    },
    {
      "label": "Aumento um pouco no olho",
      "emoji": "<i class=\"ph-bold ph-eye\"></i>"
    },
    {
      "label": "Cobro pelas diárias da equipe",
      "emoji": "<i class=\"ph-bold ph-calendar\"></i>"
    },
    {
      "label": "Separo o preparo da pintura",
      "emoji": "<i class=\"ph-bold ph-check-circle\"></i>"
    }
  ]
}),
  question({
  "id": "cobrou-pouco",
  "title": "Já terminou uma pintura e percebeu que cobrou pouco?",
  "options": [
    {
      "label": "Já, mais de uma vez",
      "emoji": "<i class=\"ph-bold ph-trend-down\"></i>"
    },
    {
      "label": "Sim, quando precisei dar outra demão",
      "emoji": "<i class=\"ph-bold ph-paint-roller\"></i>"
    },
    {
      "label": "Às vezes nem sei quanto sobrou",
      "emoji": "<i class=\"ph-bold ph-scales\"></i>"
    },
    {
      "label": "Ainda não, quero evitar isso",
      "emoji": "<i class=\"ph-bold ph-shield-check\"></i>"
    }
  ]
}),
  question({
  "id": "reacao-preco",
  "title": "O que você mais ouve depois de passar o valor?",
  "options": [
    {
      "label": "“Dá pra fazer mais barato?”",
      "emoji": "<i class=\"ph-bold ph-percent\"></i>"
    },
    {
      "label": "“O outro pintor cobrou menos.”",
      "emoji": "<i class=\"ph-bold ph-tag\"></i>"
    },
    {
      "label": "“O teto também está incluído?”",
      "emoji": "<i class=\"ph-bold ph-house\"></i>"
    },
    {
      "label": "O cliente visualiza e some",
      "emoji": "<i class=\"ph-bold ph-chat-circle-dots\"></i>"
    },
    {
      "label": "Geralmente aprovam o orçamento",
      "emoji": "<i class=\"ph-bold ph-check-circle\"></i>"
    }
  ]
}),
  ((n = questionCount) => ({
    id: "orcamento-detalhado",
    render: () => `
      <section class="q info">
        ${topBar(n)}
        <h2 class="q__title reveal">O cliente vê a pintura pronta. <span class="hl">Mostre também o preparo.</span></h2>
        <figure class="pintura-obra reveal"><img src="assets/mostrando.webp" alt="Pintor aplicando uma demão de tinta azul na parede" width="508" height="507"></figure>
        <div class="checks" data-checks>
          <p class="checks__title">Assim, tudo fica mais claro:</p>
          <ul role="list">
            <li>${okIc()}<span><b>Material separado</b><small>Tinta, lixa e fita entram na conta antes de fechar o preço.</small></span></li>
            <li>${okIc()}<span><b>Serviços detalhados</b><small>Deixe claro se o serviço inclui massa, lixamento e quantas demãos você vai aplicar.</small></span></li>
            <li>${okIc()}<span><b>Mão de obra visível</b><small>O cliente vê o valor do seu trabalho. Sua margem fica só com você.</small></span></li>
          </ul>
        </div>
        <p class="punch" data-punch>Assim, o cliente consegue comparar<br><span class="punch__hl">o que cada proposta inclui.</span></p>
        <div class="reveal"><button class="btn btn--pulse" type="button" data-next>Continuar</button></div>
      </section>`,
    mount: (el) => {
      return revealOnScroll(el.querySelectorAll("[data-checks], [data-punch]"));
    },
  }))(),

  question({
  "id": "tempo-orcamento",
  "title": "Quanto tempo leva pra mandar o orçamento depois de medir?",
  "options": [
    {
      "label": "Até 10 minutos",
      "emoji": "<i class=\"ph-bold ph-lightning\"></i>"
    },
    {
      "label": "Cerca de meia hora",
      "emoji": "<i class=\"ph-bold ph-clock\"></i>"
    },
    {
      "label": "Uma hora ou mais",
      "emoji": "<i class=\"ph-bold ph-hourglass\"></i>"
    },
    {
      "label": "Às vezes só mando no dia seguinte",
      "emoji": "<i class=\"ph-bold ph-calendar\"></i>"
    }
  ]
}),
  question({
  "id": "o-que-atrapalha",
  "title": "Qual parte do orçamento mais te dá trabalho?",
  "options": [
    {
      "label": "Calcular quantas latas comprar",
      "emoji": "<i class=\"ph-bold ph-paint-bucket\"></i>"
    },
    {
      "label": "Acertar o preço da mão de obra",
      "emoji": "<i class=\"ph-bold ph-timer\"></i>"
    },
    {
      "label": "Saber quanto vai sobrar",
      "emoji": "<i class=\"ph-bold ph-calculator\"></i>"
    },
    {
      "label": "Fazer uma proposta profissional",
      "emoji": "<i class=\"ph-bold ph-file-pdf\"></i>"
    }
  ]
}),
  question({
  "id": "usaria-app",
  "title": "Como você prefere montar sua próxima proposta?",
  "options": [
    {
      "label": "Falando as medidas e os custos",
      "emoji": "<i class=\"ph-bold ph-microphone\"></i>"
    },
    {
      "label": "Digitando e usando meus preços",
      "emoji": "<i class=\"ph-bold ph-note-pencil\"></i>"
    },
    {
      "label": "Combinando áudio e digitação",
      "emoji": "<i class=\"ph-bold ph-keyboard\"></i>"
    }
  ]
}),
  ((n = questionCount) => ({
    id: "perdendo-dinheiro",
    render: () => `
      <section class="q info">
        ${topBar(n)}
        <h2 class="q__title reveal">Quanto custa uma <span class="warn">demão a mais?</span></h2>
        <div class="simulador reveal">
         <p><b>Imagine uma pintura de 40 m² por R$ 900.</b> Você já contou R$ 240 de material e R$ 480 de mão de obra. Sobram R$ 180.</p>
         <label for="gasto">Custo extra com tinta e tempo <output id="valorExtra">R$ 120</output></label>
         <input id="gasto" type="range" min="0" max="300" step="10" value="120">
         <small>Arraste para testar outro valor</small>
         <div class="sobra" aria-live="polite">Lucro estimado <strong id="saldo">R$ 60</strong></div>
        </div>
        <div class="note note--good reveal"><b>Combine as demãos antes de fechar.</b><p>No app, você registra o que está incluído e pode recalcular a proposta se o cliente pedir mais uma demão.</p></div>
        <div class="reveal"><button class="btn" type="button" data-next>Ver meu diagnóstico</button></div>
      </section>`,
    mount(el) {
      const slider=el.querySelector('#gasto'), saldo=el.querySelector('#saldo');
      const update=()=>{const n=Number(slider.value);el.querySelector('#valorExtra').textContent='R$ '+n;saldo.textContent=(n>180?'−':'')+'R$ '+Math.abs(180-n);saldo.parentElement.classList.toggle('prejuizo',n>180);saldo.parentElement.firstChild.textContent=n>180?'Prejuízo estimado ':'Lucro estimado ';};
      slider.addEventListener('input',update);
    },
  }))(),

  ((n = questionCount) => ({
    id: "depoimento",
    skip: () => DEPOIMENTOS_TELA.length < 2, // sem print real, a tela some
    render: () => `
      <section class="q info">
        ${topBar(n)}
        <h2 class="q__title reveal">Veja o resultado do ${DEPOIMENTOS_TELA[0].nome} e do ${DEPOIMENTOS_TELA[1].nome} com o <span class="hl">Pintor no Preço Certo</span> 👇</h2>
        <div class="proofs reveal">
          ${DEPOIMENTOS_TELA.map((d) => `
            <figure class="proofs__item">${img(d.print, `alt="Mensagem de ${d.nome} contando o resultado com o aplicativo" width="${d.w}" height="${d.h}" decoding="async"`)}<figcaption>${d.nome}</figcaption></figure>`).join("")}
        </div>
        <div class="checks" data-checks>
          <ul role="list">
            <li>${okIc()}<span><b>Eles ditam as medidas e os custos no mesmo áudio</b></span></li>
            <li>${okIc()}<span><b>Melhoraram a margem de lucro</b></span></li>
            <li>${okIc()}<span><b>Estão conseguindo mais clientes por conta dos orçamentos profissionais</b></span></li>
            <li>${okIc()}<span><b>Eles cobram mais pelos serviços</b></span></li>
          </ul>
        </div>
        <div class="reveal"><button class="btn btn--pulse" type="button" data-next>Quero esse resultado também!</button></div>
      </section>`,
    mount: (el) => revealOnScroll(el.querySelectorAll("[data-checks]")),
  }))(),

  {
    id: "diagnostico",
    render: ({ state }) => {
      const a = state.answers;
      const steps = [
        ["Analisando como você faz seus orçamentos", a["como-orca"]],
        ["Conferindo como você cobra o preparo", a["base-mao-de-obra"]],
        ["Verificando o que acontece quando você passa o preço", a["reacao-preco"]],
        ["Medindo o tempo que você gasta em cada orçamento", a["tempo-orcamento"]],
        ["Reunindo sugestões para os seus orçamentos", null],
      ];
      const risco = RISCO[a["cobrou-pouco"]] || { nivel: "Alto", pct: 78 };
      const achados = [DIAG["tipo-pintura"][a["tipo-pintura"]], DIAG["como-orca"][a["como-orca"]], DIAG["base-mao-de-obra"][a["base-mao-de-obra"]], DIAG["reacao-preco"][a["reacao-preco"]]].filter(Boolean);
      const tempo = TEMPO[a["tempo-orcamento"]];
      return `
      <section class="q diag">
        <div class="diag__run" data-run>
          <div class="ring" data-ring style="--p:0">
            <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="ring__bar" cx="60" cy="60" r="52" pathLength="100"/></svg>
            <span class="ring__n" data-pct>0%</span>
          </div>
          <h2 class="q__title">Analisando suas respostas...</h2>
          <ul class="diag__steps" role="list">
            ${steps.map(([t, r]) => `
              <li><span class="diag__ic"><i class="spin"></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9"/></svg></span>
              <span><b>${t}</b>${r ? `<small>Você respondeu: “${r}”</small>` : ""}</span></li>`).join("")}
          </ul>
        </div>

        <div class="diag__res" data-res hidden>
          <p class="diag__tag">Seu diagnóstico</p>
          <h2 class="q__title">O que revisar <span class="hl">antes de passar o preço</span></h2>
          <div class="risk">
            <div class="risk__top"><span>Nível de atenção</span><b class="risk__lvl risk__lvl--${risco.nivel.toLowerCase()}">${risco.nivel}</b></div>
            <div class="risk__bar"><i style="--w:${risco.pct}%"></i></div>
            <p class="risk__time">${risco.nivel === "Alto" ? "Você já cobrou pouco em uma pintura. Reserve uma linha para custos extras antes de definir o total." : risco.nivel === "Médio" ? "Se fica na dúvida sobre quanto sobrou, compare a proposta com os custos que teve ao terminar o serviço." : "Você ainda não teve esse problema. Mantenha os preços dos materiais atualizados para continuar orçando com segurança."}</p>${tempo ? `<p class="risk__time">${tempo}</p>` : ""}
          </div>
          <div class="finds">
            <p class="checks__title">Sugestões para o seu orçamento</p>
            <ul role="list">
              ${achados.map((f) => `<li><span class="finds__ic">${ic("alert")}</span><span>${f}</span></li>`).join("")}
            </ul>
          </div>
          <div class="note note--good">
            <b>Por onde começar</b>
            <p>${DIAG["o-que-atrapalha"][a["o-que-atrapalha"]] || ""} ${DIAG["usaria-app"][a["usaria-app"]] || ""}</p>
          </div>
          <button class="btn btn--pulse" type="button" data-next>Ver os próximos passos</button>
        </div>
      </section>`;
    },
    mount: (el) => {
      if (state.answers.__diagVisto) {
        el.querySelector("[data-run]").hidden = true;
        const res = el.querySelector("[data-res]");
        res.hidden = false; res.classList.add("is-in");
        return null;
      }
      const ring = el.querySelector("[data-ring]");
      const pctEl = el.querySelector("[data-pct]");
      const items = [...el.querySelectorAll(".diag__steps li")];
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const TOTAL = reduce ? 600 : 3200;
      const per = TOTAL / items.length;
      let raf, t0, finishTimer, done = false;
      const tick = (now) => {
        if (!t0) t0 = now;
        const p = Math.min(1, (now - t0) / TOTAL);
        const shown = Math.round(p * 100);
        ring.style.setProperty("--p", shown);
        pctEl.textContent = shown + "%";
        const idx = Math.min(items.length - 1, Math.floor((now - t0) / per));
        items.forEach((li, i) => {
          li.classList.toggle("is-done", i < idx || p === 1);
          li.classList.toggle("is-active", i === idx && p < 1);
        });
        if (p < 1) raf = requestAnimationFrame(tick);
        else if (!done) { done = true; finishTimer = setTimeout(showResult, 450); }
      };
      raf = requestAnimationFrame(tick);
      function showResult() {
        el.querySelector("[data-run]").hidden = true;
        const res = el.querySelector("[data-res]");
        res.hidden = false;
        window.scrollTo(0, 0);
        requestAnimationFrame(() => res.classList.add("is-in"));
        state.answers.__diagVisto = true;
        saveProgress();
      }
      return () => { cancelAnimationFrame(raf); clearTimeout(finishTimer); };
    },
  },

  ((n = questionCount) => ({
    id: "como-usar",
    render: () => `
      <section class="q info">
        ${topBar(n)}
        <h2 class="q__title reveal">Da visita ao orçamento <span class="hl">em três passos</span></h2>
        <div class="how">
          ${[
            ["Fale o serviço", "Diga o nome do cliente, a área, as demãos e os custos. Se preferir, use a tabela que você salvou.", "c-blue"],
            ["Confira o orçamento", "Material, mão de obra e o total já prontos e separados. Toque no que quiser mudar e coloque um imprevisto se precisar.", "c-purple"],
            ["Envie no WhatsApp", "O PDF leva a sua marca e o preço de venda. Compartilhe pelo celular ou baixe e anexe à conversa.", "c-green"],
          ].map(([t, d, cor], i) => `
            <article class="how__step ${cor}">
              <span class="how__n" aria-hidden="true">${i + 1}</span>
              <div class="how__body">
                <small class="how__eyebrow">Passo ${i + 1} de 3</small>
                <h3>${t}</h3>
                <p>${d}</p>
              </div>
              <img class="passo-arte" src="app/ilustracoes/${["audio","calculo","cliente"][i]}.svg" width="210" height="120" alt="">
            </article>`).join("")}
        </div>
        <div class="reveal"><button class="btn btn--pulse" type="button" data-next>Ver a oferta do aplicativo</button></div>
      </section>`,
  }))(),

  {
    id: "oferta",
    render: () => {
      const preco = CONFIG.preco ? `R$ ${CONFIG.preco}` : `<span class="todo">R$ ??</span>`;
      const num = (v) => Number(String(v || "").replace(",", ".")) || 0;
      const valor = num(CONFIG.preco), de = num(CONFIG.precoDe);
      const desconto = valor && de ? Math.round((1 - valor / de) * 100) : 0;
      const economia = (de - valor).toFixed(2).replace(".", ",");
      const cta = () => `<a class="btn btn--pulse" data-checkout>Quero comprar por ${preco}</a><small class="checkout-status" role="status" hidden>O pagamento ainda não está disponível.</small>`;
      const lista = (itens, bad) => `<ul role="list">${itens.map((t) => `<li>${okIc(bad)}<span><b>${t}</b></span></li>`).join("")}</ul>`;
      return `
      <section class="pv">
        <div class="pv__bar">
          <button class="q__back" type="button" data-restart aria-label="Voltar e refazer o quiz do início">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
          </button>
        </div>

        <header class="pv__hero">
          <h1 class="pv__h1 reveal">Da medida ao PDF <span class="hl">com um áudio</span> no celular</h1>
          <p class="case-title">Exemplo ilustrativo · Pintura de uma sala</p><figure class="story reveal" data-story aria-label="Animação: Ana pede um orçamento de pintura, recebe o PDF e aprova o serviço"></figure>
        </header>

        <div class="perks" data-checks>
          <article class="perk c-blue">
            <div class="perk__top"><p class="perk__stat"><b>1</b><span><strong>áudio</strong><small>com medidas e custos</small></span></p><span class="perk__ic">${ic("mic")}</span></div>
            <h3>Orçamento automático por áudio</h3>
            <p>Diga “Pintura interna, 40 metros quadrados, duas demãos, material 240 reais, mão de obra 480 e margem de 20%”. O app calcula <b>R$ 900 de venda e R$ 180 de lucro estimado.</b></p></p>
          </article>
          <article class="perk c-green">
            <div class="perk__top"><p class="perk__stat"><b>1</b><span><strong>PDF</strong><small>pra mandar no WhatsApp</small></span></p><span class="perk__ic">${ic("wa")}</span></div>
            <h3>Envio direto no WhatsApp</h3>
            <p>O cliente vê as medidas, as demãos e o preço da pintura. <b>A sua margem fica só pra você.</b></p>
            <div class="perk__pdf"><i>PDF</i><span><b>Orcamento-0428.pdf</b><small>enviado agora</small></span><em>✓✓</em></div>
          </article>
          <article class="perk c-purple">
            <div class="perk__top"><p class="perk__stat"><b>1</b><span><strong>app só</strong><small>pra todos os serviços</small></span></p><span class="perk__ic">${ic("star")}</span></div>
            <h3>Do muro ao acabamento, use seus preços</h3>
            <div class="perk__chips">${["pintura interna","fachada","teto","massa corrida","textura","grafiato","portas","portões","grades","muros","impermeabilização","lixamento"].map((t) => `<span>${t}</span>`).join("")}<span class="more">e muito mais</span></div>
          </article>
        </div>

        <p class="case-title">O que muda no WhatsApp da Ana</p>
        <div class="vs" data-checks><div class="vs__col vs__col--bad"><p class="vs__h">Só o preço</p><p>“Pra pintar a sala fica R$ 900.”</p><p>“Mas a tinta é por minha conta? E o teto?”</p></div><div class="vs__col vs__col--good"><p class="vs__h">Com a proposta</p><p>“Ana, são 40 m² de paredes, duas demãos e tinta inclusa. O teto fica à parte. Te mandei o PDF de R$ 900.”</p><p>“Entendi! Você consegue começar na sexta?”</p></div></div>
        <div class="reveal vendaRapida"><p><b>Acesso ao aplicativo completo</b> · Sem mensalidade</p>${cta()}</div>
        <div class="turn reveal"><p>A conta começa <span>antes</span> da primeira demão</p><i aria-hidden="true"></i></div>
        <h2 class="pv__h2 reveal">De onde vieram os <span class="hl">R$ 900?</span></h2>
        <div class="numbered" data-checks><p class="checks__title">Exemplo de uma sala com 40 m² de paredes</p><ol role="list">
          ${["Material a R$ 6 por m² custa R$ 240.", "Mão de obra a R$ 12 por m² custa R$ 480, já contando as duas demãos.", "Somando os dois, o custo é de R$ 720.", "Para ter 20% de margem sobre a venda, divida R$ 720 por 0,80. O preço é R$ 900."].map((t,i)=>`<li><i>0${i+1}</i><span>${t}</span></li>`).join("")}
        </ol></div>
        <p class="punch punch--static reveal">Com esses custos, sobram <span class="punch__hl">R$ 180 de lucro estimado.</span></p>
        <figure class="photo reveal">${img("assets/mostrando.webp", 'width="508" height="507" loading="lazy" alt="Pintor aplicando tinta azul na parede"')}</figure>
        <div class="meet reveal">
          <p class="meet__tag">Conheça o</p>
          <h2 class="meet__marca"><img src="img/logo-completa.svg?v=4" alt="Pintor no Preço Certo" width="600" height="372" loading="lazy"></h2>
          <p>Monte a proposta de uma parede ou da casa inteira no celular. Ajuste os valores ao seu jeito de trabalhar.</p>
          <p class="meet__sub">Você só precisa:</p>
          <ol class="meet__steps">
            <li><i>1</i>Toque em gravar</li>
            <li><i>2</i>Fale o serviço, as medidas e o material</li>
            <li><i>3</i>Revise os valores e envie o PDF pelo WhatsApp</li>
          </ol>
          <p class="meet__ok">✅ Simples assim</p>
        </div>

        <h2 class="pv__h2 reveal">O que esse aplicativo faz?</h2>
        <div class="feats" data-checks>
          <p class="checks__title">Com o Pintor no Preço Certo você consegue...</p>
          <ul role="list">
            ${[["mic","Dite ou digite cliente, medidas e custos. Guarde anotações privadas por orçamento.","c-blue"],["grid","Salve seus preços de pintura, preparo e acabamento.","c-orange"],["wrench","Calcule litros e latas de tinta pelo rendimento e pelas demãos.","c-purple"],["alert","Inclua despesas extras, como uma demão adicional. O total muda na hora.","c-orange"],["file","Gere um PDF com a sua marca, prazo de validade e garantia.","c-red"],["wa","Compartilhe a proposta pelo WhatsApp.","c-green"],["refresh","Agende um retorno para falar com o cliente ou revisar a pintura.","c-blue"]].map(([i, t, cor]) => `<li><span class="feats__ic ${cor}">${ic(i)}</span><span>${t}</span></li>`).join("")}
          </ul>
        </div>

        <div class="note note--good reveal"><b>Quanto realmente sobra do serviço?</b><p>Na tela de revisão você vê quanto vai gastar e quanto sobra de lucro antes de negociar com o cliente.</p></div>
        <div class="checks checks--tight" data-checks>
          <p class="checks__title">Com ele você pode:</p>
          ${lista(["Calcular a área de cada parede pelas medidas","Conferir os custos antes de dar desconto","Mostrar ao cliente o que está incluso","Reaproveitar os dados de quem já comprou","Deixar a margem de lucro fora do PDF do cliente"])}
        </div>

        ${DEPOIMENTOS.length ? `
        <h2 class="pv__h2 reveal">Veja o que outros pintores estão falando...</h2>
        <div class="proofs">
          ${DEPOIMENTOS.map((d) => `<figure class="proofs__item reveal">${img(d.print, `alt="Depoimento de ${d.nome} no WhatsApp" width="${d.w}" height="${d.h}" loading="lazy" decoding="async"`)}<figcaption>${d.nome}</figcaption></figure>`).join("")}
        </div>` : ""}

        <div class="nofee reveal">
          <p class="nofee__k">Modelo de pagamento</p>
          <p class="nofee__big">Pague uma vez.<br><span>Sem mensalidade.</span></p>
          <p>Use o app para os seus próximos orçamentos sem uma nova cobrança a cada mês.</p>
        </div>

        <div class="box" data-checks>
          <p class="checks__title">Você receberá...</p>
          <ul role="list">
            ${[
              ["phone", "Aplicativo de orçamento por áudio", "c-blue"],
              ["file", "Criador de orçamento em PDF", "c-red"],
              ["drop", "Catálogo de pintura com preços editáveis", "c-orange"],
              ["alert", "Imprevisto que soma no total na hora", "c-orange"], ["refresh", "Lembrete de retorno do cliente", "c-purple"], ["refresh", "Histórico de propostas", "c-purple"],
              ["grid", "Cadastro de clientes", "c-green"],
            ].map(([i, t, cor]) => `<li><span class="box__ic ${cor}">${ic(i)}</span><span>${t}</span><em>Incluso</em></li>`).join("")}
          </ul>
        </div>

        <div class="offer reveal" id="oferta">
          ${desconto ? `<span class="offer__off">${desconto}% OFF</span>` : ""}
          <p class="offer__k">Aplicativo completo por</p>
          <p class="offer__price">${preco}</p>
          <p class="offer__once">Pagamento único · instalação obrigatória do app</p>
          <ul class="offer__stack" role="list">
            ${["Orçamento por áudio", "Calculadora de tinta e margem", "Gerador de PDF profissional", "Material e mão de obra separados", "Todos os serviços inclusos"].map((t) => `<li><span>${t}</span><em>Incluso</em></li>`).join("")}
          </ul>
          <p class="offer__sum">Use em quantos orçamentos precisar.</p>
          ${cta()}
          <p class="offer__safe">Pagamento único · Garantia de 7 dias</p>
        </div>

        <div class="guarantee reveal" role="group" aria-label="Garantia de 7 dias">
          <div class="seal" aria-hidden="true"><b>7</b><span>dias</span><small>Garantia incondicional</small></div>
          <p><b>Garantia de 7 dias após a compra.</b></p>
          <p>Se quiser cancelar nesse prazo, é só mandar uma mensagem para solicitar o reembolso integral.</p>
          <p><b>Sem pergunta e sem burocracia.</b></p>
        </div>

        <h2 class="pv__h2 reveal">Perguntas frequentes</h2>
        <div class="faq reveal">
          ${[["Como eu recebo o aplicativo?","Após a confirmação da compra, acesse o link do aplicativo pelo navegador do celular ou computador."],["Preciso instalar alguma coisa?","Sim. Instale pelo Chrome no Android, Safari no iPhone ou Chrome/Edge no computador e abra pelo ícone. Notas e orçamentos ficam no aparelho. Limpar os dados pode apagá-los. Guarde cópias dos PDFs."],["E se eu não puder gravar áudio?","Você pode digitar o pedido ou preencher a proposta à mão. A gravação depende do suporte do navegador e da permissão para usar o microfone."],["Posso usar meus próprios preços?","Sim. Cadastre material e mão de obra por m² ou por peça. O valor informado no pedido tem prioridade. Se faltar um custo, o app pede que você complete."],["Como o app calcula as latas?","Você informa a área, as demãos, o rendimento por litro por demão e o tamanho da lata. Confira na embalagem se o rendimento já considera o acabamento completo."],["E se eu precisar cobrar um extra?","Inclua o custo em Imprevistos e confira o novo valor antes de reenviar o PDF."],["O cliente vai ver minha margem?","Não. O PDF mostra os itens com os preços de venda e o total. Os custos internos e a sua margem ficam no app."],["Tem mensalidade?","Não. O pagamento é único e a oferta inclui 7 dias de garantia."]].map(([q, r]) => `<details class="faq__item"><summary>${q}</summary><p>${r}</p></details>`).join("")}
        </div>

        <p class="pv__close reveal">Já tem as medidas da próxima pintura? <b>Transforme o pedido em proposta.</b><br><br>Grave o áudio, confira e mande no WhatsApp. O cliente vê o material, vê a mão de obra e entende o que está pagando.<br><br>Por <b>${preco}</b>, pagamento único, garantia de 7 dias.</p>
        <div class="reveal">${cta()}</div>
      </section>`;
    },
    mount: (el) => {
      const stopStory = window.mountHistoria ? window.mountHistoria(el.querySelector("[data-story]")) : () => {};
      const stopReveal = seqReveal(el.querySelector("section"));
      const destination = CONFIG.checkoutUrl && window.quizCheckout(CONFIG.checkoutUrl);
      el.querySelectorAll("[data-checkout]").forEach((link, index) => {
        if (!destination) {
          link.setAttribute("role", "button");
          link.tabIndex = 0;
          const aviso = () => { link.nextElementSibling.hidden = false; };
          link.addEventListener("click", aviso);
          link.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {event.preventDefault(); aviso();}
          });
          return;
        }
        link.href = destination;
        link.addEventListener("click", () => {
          window.quizEvent?.("QuizOfferClick", { position: index + 1 });
          window.quizEvent?.("QuizCheckoutClick");
        });
      });
      return () => { stopStory(); stopReveal(); };
    },
  },
];

// Antes x depois (capa e página). O cartão do "depois" é HTML por cima da foto.
function antesDepois(prioridade) {
  const carga = prioridade ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
  return `
    <div class="ba reveal" role="img" aria-label="Antes: Paulo fazendo a conta no caderno. Depois: Paulo ditando o orçamento na obra.">
      <figure class="ba__item ba__item--before">${img("assets/antes.webp", `alt="" width="720" height="960" ${carga}`)}<figcaption>Antes</figcaption><span class="valores conta" aria-hidden="true">240 + 480 + margem?</span></figure>
      <figure class="ba__item ba__item--after">${img("assets/depois.webp", `alt="" width="720" height="960" ${carga}`)}<figcaption>Depois</figcaption><span class="valores orcado" aria-hidden="true">${ic("mic")}<span><small>Pintura · 40 m²</small>R$ 900,00</span></span></figure>
    </div>`;
}

/* ---------- História do topo da página ----------
   Desenho animado em loop: fica em js/historia.js (window.mountHistoria). */

/* ---------- Motor ---------- */

const app = document.getElementById("app");
let cleanup = null;
const SAVE_KEY = "quiz-pintor-pc:v1";
let restoredScroll = 0;

function saveProgress() {
  if(preview) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ stepId: STEPS[state.step].id, answers: state.answers, scroll: Math.round(window.scrollY) }));
  } catch (_) {}
}

function restoreProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!saved) return;
    const i = STEPS.findIndex((s) => s.id === saved.stepId);
    if (i < 0) return;
    state.step = i;
    state.answers = {};
    const parser = document.createElement('div');
    for (const step of STEPS) {
      if (!saved.answers || !Object.hasOwn(saved.answers,step.id) || !step.id || !['tipo-pintura','como-orca','base-mao-de-obra','cobrou-pouco','reacao-preco','tempo-orcamento','o-que-atrapalha','usaria-app'].includes(step.id)) continue;
      parser.innerHTML=step.render({state});
      if ([...parser.querySelectorAll('.opt__text b')].some(item=>item.textContent===saved.answers[step.id])) state.answers[step.id]=saved.answers[step.id];
    }
    if(saved.answers?.__diagVisto===true) state.answers.__diagVisto=true;
    restoredScroll = saved.scroll || 0;
  } catch (_) {}
}

/* ---------- Cookie de "já fez o quiz" ----------
   Quem chegou na página de vendas ganha um cookie de 1 ano: voltando ao link, cai direto na página de vendas,
   mesmo se o navegador limpou o progresso salvo. A setinha de voltar da página de vendas apaga e recomeça. */
const COOKIE_FEITO = "pintorpc_quiz_feito";
const temCookie = () => { try { return document.cookie.split("; ").some((c) => c.startsWith(COOKIE_FEITO + "=")); } catch (_) { return false; } };
const gravaCookie = () => { try { document.cookie = `${COOKIE_FEITO}=1; max-age=31536000; path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; } catch (_) {} };
const apagaCookie = () => { try { document.cookie = `${COOKIE_FEITO}=; max-age=0; path=/`; } catch (_) {} };

let scrollTimer = null;
window.addEventListener("scroll", () => {
  if (scrollTimer) return;
  scrollTimer = setTimeout(() => { scrollTimer = null; saveProgress(); }, 400);
}, { passive: true });

function render() {
  if (cleanup) { cleanup(); cleanup = null; }
  const step = STEPS[state.step];
  const oldProgress = app.querySelector(".q__progress span")?.style.width;
  app.innerHTML = step.render({ state });
  app.dataset.step = step.id;
  window.quizEvent?.("QuizStep", { step: step.id });
  const bar = app.querySelector('.q__progress span');
  if (bar && oldProgress && !matchMedia('(prefers-reduced-motion: reduce)').matches) bar.animate([{width:oldProgress},{width:bar.style.width}],{duration:500,easing:'cubic-bezier(.2,.8,.2,1)'});
  const title=app.querySelector('h1,h2');
  if(title){title.tabIndex=-1; title.focus({preventScroll:true});}
  const y = restoredScroll; restoredScroll = 0;
  window.scrollTo(0, y);
  if (y) requestAnimationFrame(() => window.scrollTo(0, y));
  saveProgress();
  if (!preview && step.id === "oferta") gravaCookie();
  const nextBtn = app.querySelector("[data-next]");
  if (nextBtn) onTap(nextBtn, () => {
    window.quizEvent?.(step.id === "capa" ? "QuizStart" : "QuizNext", { step: step.id });
    next();
  });
  const backBtn = app.querySelector("[data-back]");
  if (backBtn) onTap(backBtn, back);
  const restartBtn = app.querySelector("[data-restart]");
  if (restartBtn) onTap(restartBtn, restart);
  if (step.mount) cleanup = step.mount(app, { state }) || null;
}

const pula = (i) => STEPS[i] && STEPS[i].skip && STEPS[i].skip();

function next(answer) {
  const step = STEPS[state.step];
  if (answer !== undefined) state.answers[step.id] = answer;
  if (step.onNext) step.onNext(state);
  let i = state.step + 1;
  while (i < STEPS.length - 1 && pula(i)) i++;
  if (i < STEPS.length) {
    if (STEPS[i].id === "oferta") window.quizEvent?.("QuizComplete");
    state.step = i; render();
  }
}

function back() {
  window.quizEvent?.("QuizBack", { step: STEPS[state.step].id });
  let i = state.step - 1;
  while (i > 0 && pula(i)) i--;
  if (i >= 0) { state.step = i; render(); }
}

function restart() {
  if(preview) { location.assign(location.pathname.split("/").pop() || "./"); return; }
  window.quizEvent?.("QuizRestart");
  try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
  apagaCookie();
  state.step = 0; state.answers = {};
  render();
}

if(preview) state.step = STEPS.findIndex(s=>s.id==="oferta"); else restoreProgress();
// já fez o quiz antes: abre direto na página de vendas
if (temCookie() && STEPS[state.step].id !== "oferta") { state.step = STEPS.findIndex((s) => s.id === "oferta"); restoredScroll = 0; }
if (pula(state.step)) state.step = Math.min(state.step + 1, STEPS.length - 1);
render();
