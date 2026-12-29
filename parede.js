/* --- SESSÕES E FOTOGRAFIAS ---
   A parede usa, por agora, vários enquadramentos das 5 fotos de capa do Jorge.
   recortes: [x, y, zoom], em que x e y são o ponto da foto que fica ao centro (0 a 1).
   Um recorte com zoom 1 aparece inteiro quando se abre a sessão.
   racio: largura da foto a dividir pela altura. */
const sessoes = [
  {
    nome: "Maternidade",
    valor: "Maternidade",
    src: "fotos/maternidadecapa.jpg",
    racio: 1366 / 2048,
    frase: "A celebração da espera e o brilho de uma nova vida que começa em si.",
    recortes: [[0.5, 0.5, 1], [0.55, 0.6, 2.1], [0.48, 0.4, 2.3], [0.55, 0.45, 1.4]],
  },
  {
    nome: "Newborn",
    valor: "Newborn",
    src: "fotos/newborncapa.jpg",
    racio: 2048 / 1365,
    frase: "Os detalhes mais puros e a fragilidade dos primeiros dias, guardados para sempre.",
    recortes: [[0.52, 0.4, 1], [0.18, 0.55, 1.9], [0.5, 0.45, 1.4], [0.525, 0.3, 2]],
  },
  {
    nome: "Smashcake",
    valor: "Smashcake",
    src: "fotos/smashcakecapa.jpg",
    racio: 2048 / 1505,
    frase: "A descoberta, o sorriso e a alegria espontânea do primeiro grande capítulo.",
    recortes: [[0.54, 0.45, 1], [0.69, 0.6, 2.3], [0.55, 0.32, 1.8], [0.55, 0.88, 2.1]],
  },
  {
    nome: "Moda",
    valor: "Moda",
    src: "fotos/modacapa.jpg",
    racio: 2048 / 1365,
    frase: "A sua essência sob a luz certa. Onde a personalidade se torna arte.",
    recortes: [[0.4, 0.4, 1], [0.19, 0.64, 2.2], [0.39, 0.2, 2.2], [0.62, 0.55, 1.6]],
  },
  {
    nome: "Família",
    valor: "Familia",
    src: "fotos/familiacapa.jpg",
    racio: 2048 / 1366,
    frase: "O reflexo do que é verdadeiro: o amor que une e as memórias que ficam.",
    recortes: [[0.67, 0.38, 1.7], [0.33, 0.2, 1.8], [0.4, 0.66, 1.8], [0.55, 0.3, 1]],
  },
];
// Alterna as sessões: maternidade, newborn, smashcake, moda, família, maternidade...
const foto = [0, 1, 2, 3].flatMap((k) =>
  sessoes.map((s, n) => ({ n, k, x: s.recortes[k][0], y: s.recortes[k][1], zoom: s.recortes[k][2] })),
);

/* Enquadra um recorte dentro de um elemento com o rácio dado */
function enquadra(el, f, racio) {
  const { src, racio: r } = sessoes[f.n];
  const w = (r > racio ? r / racio : 1) * f.zoom;
  const h = (r > racio ? 1 : racio / r) * f.zoom;
  const p = (foco, s) => (s <= 1.001 ? 50 : Math.min(100, Math.max(0, ((foco * s - 0.5) / (s - 1)) * 100)));
  el.style.backgroundImage = `url("${src}")`;
  el.style.backgroundSize = `${w * 100}% ${h * 100}%`;
  el.style.backgroundPosition = `${p(f.x, w)}% ${p(f.y, h)}%`;
}

const parete = document.querySelector(".parete");
const mosaico = document.querySelector(".mosaico");
const grigio = document.querySelector(".grigio");
const calmo = window.matchMedia("(prefers-reduced-motion: reduce)");
const mod = (a, n) => ((a % n) + n) % n;

/* --- MOSAICO INFINITO: poucas peças, recicladas à medida que se arrasta --- */
let formato = "alto";
let L, A, largo, alto, spazio, colonne, righe;
let tessere = [];
const pos = { x: 0, y: 0 };
const vel = { x: 0, y: 0 };

function misura() {
  L = parete.clientWidth;
  A = parete.clientHeight;
  if (!L) return;
  const piccolo = L < 760;
  spazio = piccolo ? 5 : 8;
  const base = Math.min(300, Math.max(140, L / (piccolo ? 2.5 : 5)));
  largo = Math.round(formato === "deitadas" ? base * 1.35 : base);
  alto = Math.round(formato === "deitadas" ? largo / 1.5 : largo * 1.4);
  colonne = Math.ceil(L / (largo + spazio)) + 1;
  righe = Math.ceil(A / (alto + spazio)) + 2;
  mosaico.replaceChildren();
  tessere = Array.from({ length: colonne * righe }, () => {
    const el = document.createElement("div");
    el.className = "tessera";
    el.style.width = `${largo}px`;
    el.style.height = `${alto}px`;
    mosaico.append(el);
    return { el, f: null };
  });
}

/* Na abertura do site, as fotos saem empilhadas do centro e espalham-se até ao seu lugar */
let leque = null; // { t0, x, y, escala }: início, centro da pilha e tamanho do cartão
const LEQUE = 1900;
const macio = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2);
function espalha(t, x, y) {
  const dx = x + largo / 2 - leque.x;
  const dy = y + alto / 2 - leque.y;
  const longe = Math.min(1, Math.hypot(dx, dy) / Math.hypot(L, A));
  // As de fora partem primeiro, para a pilha se ir desfazendo
  const v = ((performance.now() - leque.t0) / LEQUE - (1 - longe) * 0.14) / 0.86;
  const e = macio(Math.min(1, Math.max(0, v)));
  t.el.style.zIndex = 100 - Math.round(longe * 100);
  t.el.style.transform = `translate3d(${x - dx * (1 - e)}px, ${y - dy * (1 - e)}px, 0) scale(${leque.escala + (1 - leque.escala) * e})`;
}

function disegna() {
  const pl = largo + spazio;
  const pa = alto + spazio;
  const c0 = Math.floor(-pos.x / pl);
  for (let i = 0; i < colonne; i++) {
    const c = c0 + i;
    const sfalso = mod(c, 2) * (pa / 2);
    const r0 = Math.floor((-pos.y - sfalso) / pa);
    for (let j = 0; j < righe; j++) {
      const r = r0 + j;
      const t = tessere[mod(c, colonne) * righe + mod(r, righe)];
      const f = foto[mod(c * 7 + r * 11, foto.length)];
      if (t.f !== f) {
        t.f = f;
        enquadra(t.el, f, largo / alto);
      }
      const x = c * pl + pos.x;
      const y = r * pa + sfalso + pos.y;
      if (leque) espalha(t, x, y);
      else t.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
  }
}

/* --- MOLDURA (só no computador) ---
   Desliza até à foto que está debaixo do rato; dentro dela a foto fica a cores. */
const pc = window.matchMedia("(hover: hover) and (pointer: fine)");
const moldura = document.querySelector(".moldura");
const BORDA = 14;
const LEGENDA = 32;
let mira = null; // ponto da parede para onde se está a apontar
let quadroFoto = null; // posição atual da moldura

function emoldura(s, dx, dy) {
  if (!mira) {
    quadroFoto = null;
    moldura.classList.remove("visivel");
    grigio.style.clipPath = "";
    return;
  }
  const pl = largo + spazio;
  const pa = alto + spazio;
  const c = Math.floor((mira.x - pos.x) / pl);
  const sfalso = mod(c, 2) * (pa / 2);
  const r = Math.floor((mira.y - pos.y - sfalso) / pa);
  const fx = c * pl + pos.x;
  const fy = r * pa + sfalso + pos.y;
  // Nas fotos cortadas pela margem, a moldura encolhe para a legenda ficar sempre à vista
  const x = Math.max(fx, BORDA);
  const y = Math.max(fy, BORDA);
  const w = Math.min(fx + largo, L - BORDA) - x;
  const h = Math.min(fy + alto, A - LEGENDA) - y;
  if (w > 40 && h > 40) {
    if (!quadroFoto) quadroFoto = { x, y, w, h };
    const q = quadroFoto;
    // Enquanto se arrasta, vai colada à foto; depois de largar, fica junto ao rato
    if (presa) {
      q.x += dx;
      q.y += dy;
    }
    q.x += (x - q.x) * s;
    q.y += (y - q.y) * s;
    q.w += (w - q.w) * s;
    q.h += (h - q.h) * s;
    moldura.firstElementChild.textContent = sessoes[foto[mod(c * 7 + r * 11, foto.length)].n].nome;
  }
  if (!quadroFoto) return;
  const q = quadroFoto;
  moldura.classList.add("visivel");
  moldura.style.width = `${q.w}px`;
  moldura.style.height = `${q.h}px`;
  moldura.style.transform = `translate(${q.x - BORDA}px, ${q.y - BORDA}px)`;
  const [a, b, d, e] = [q.x, q.y, q.x + q.w, q.y + q.h].map((v) => `${v.toFixed(1)}px`);
  grigio.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${a} ${b}, ${d} ${b}, ${d} ${e}, ${a} ${e}, ${a} ${b})`;
}

/* --- MOVIMENTO --- */
let presa = null;
let ultimoGesto = -Infinity;
let prima = performance.now();
const luce = { x: innerWidth / 2, y: innerHeight / 2, versoX: innerWidth / 2, versoY: innerHeight / 2, r: 0 };
const ultima = { x: 0, y: 0 };
const gesto = () => (ultimoGesto = performance.now());

function quadro(t) {
  requestAnimationFrame(quadro);
  const dt = Math.max(0, Math.min(50, t - prima)) / 16.7;
  prima = t;
  if (!sobre.hidden) flutua(t, dt);
  if (parete.hidden) return;
  if (!presa) {
    pos.x += vel.x * dt;
    pos.y += vel.y * dt;
    const freno = 0.94 ** dt;
    vel.x *= freno;
    vel.y *= freno;
    // Sem ninguém a mexer, a parede desliza devagar
    if (t - ultimoGesto > 2500 && !calmo.matches && !mira) {
      pos.x -= 0.35 * dt;
      pos.y -= 0.18 * dt;
    }
  }
  const s = calmo.matches ? 1 : 1 - 0.86 ** dt;
  if (pc.matches) emoldura(calmo.matches ? 1 : 1 - 0.8 ** dt, pos.x - ultima.x, pos.y - ultima.y);
  Object.assign(ultima, pos);
  luce.x += (luce.versoX - luce.x) * s;
  luce.y += (luce.versoY - luce.y) * s;
  // O círculo de cor fica só para o telemóvel; no computador a cor está na moldura
  luce.r += ((pc.matches ? 0 : Math.min(260, Math.max(120, L * 0.17))) - luce.r) * s;
  grigio.style.setProperty("--x", `${luce.x.toFixed(1)}px`);
  grigio.style.setProperty("--y", `${luce.y.toFixed(1)}px`);
  grigio.style.setProperty("--r", `${luce.r.toFixed(1)}px`);
  disegna();
}

function punta(e) {
  const r = parete.getBoundingClientRect();
  luce.versoX = e.clientX - r.left;
  luce.versoY = e.clientY - r.top;
  mira = pc.matches && e.pointerType !== "touch" ? { x: luce.versoX, y: luce.versoY } : null;
}
parete.addEventListener("pointerleave", () => (mira = null));
parete.addEventListener("blur", () => (mira = null));
parete.addEventListener("pointerdown", (e) => {
  if (e.button || presa) return;
  parete.setPointerCapture(e.pointerId);
  presa = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, totale: 0 };
  vel.x = vel.y = 0;
  punta(e);
  gesto();
});
parete.addEventListener("pointermove", (e) => {
  punta(e);
  if (!presa || e.pointerId !== presa.id) return;
  gesto();
  const dx = e.clientX - presa.x;
  const dy = e.clientY - presa.y;
  const dt = Math.max(4, e.timeStamp - presa.t) / 16.7;
  Object.assign(presa, { x: e.clientX, y: e.clientY, t: e.timeStamp, totale: presa.totale + Math.hypot(dx, dy) });
  pos.x += dx;
  pos.y += dy;
  vel.x = vel.x * 0.6 + (dx / dt) * 0.4;
  vel.y = vel.y * 0.6 + (dy / dt) * 0.4;
  if (presa.totale > 6) parete.classList.add("trascina");
});
function lascia(e) {
  if (!presa || e.pointerId !== presa.id) return;
  const { totale, t } = presa;
  presa = null;
  parete.classList.remove("trascina");
  gesto();
  if (e.timeStamp - t > 80 || calmo.matches) vel.x = vel.y = 0;
  if (e.type === "pointerup" && totale <= 6) apriIn(e.clientX, e.clientY);
}
parete.addEventListener("pointerup", lascia);
parete.addEventListener("pointercancel", lascia);
parete.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    gesto();
    const k = e.deltaMode ? 30 : 1;
    const laterale = e.shiftKey && !e.deltaX;
    pos.x -= (laterale ? e.deltaY : e.deltaX) * k;
    pos.y -= (laterale ? 0 : e.deltaY) * k;
  },
  { passive: false },
);
parete.addEventListener("keydown", (e) => {
  const freccia = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (freccia) {
    e.preventDefault();
    gesto();
    // Com o teclado, a moldura mostra a foto do centro, que é a que o Enter abre
    if (pc.matches) mira = { x: L / 2, y: A / 2 };
    if (calmo.matches) {
      pos.x += (freccia[0] * largo) / 2;
      pos.y += (freccia[1] * largo) / 2;
    } else {
      vel.x = freccia[0] * 14;
      vel.y = freccia[1] * 14;
    }
  } else if (e.key === "Enter") {
    const r = parete.getBoundingClientRect();
    apriIn(r.x + r.width / 2, r.y + r.height / 2);
  }
});

/* --- FORMATO: deitadas ou ao alto --- */
const formati = document.querySelectorAll("[data-formato]");
formati.forEach((b) =>
  b.addEventListener("click", () => {
    if (formato === b.dataset.formato) return;
    formato = b.dataset.formato;
    formati.forEach((o) => o.setAttribute("aria-pressed", o === b));
    mosaico.classList.add("cambia");
    setTimeout(() => {
      misura();
      mosaico.classList.remove("cambia");
    }, 300);
  }),
);

/* --- ANIMAÇÕES DE ENTRADA --- */
let vivas = []; // animações a decorrer na página aberta
let atraso = calmo.matches ? 0 : 3350; // na primeira página, espera que o logo abra
let inicio = 0;
function anima(el, passos, { delay = 0, ...resto } = {}) {
  if (calmo.matches) return;
  vivas.push(
    el.animate(passos, {
      duration: 800,
      easing: "cubic-bezier(0.19, 1, 0.22, 1)",
      fill: "backwards",
      delay: delay + atraso,
      ...resto,
    }),
  );
}
/* Quem mexe na página não fica à espera: as animações aceleram */
function apressa() {
  if (performance.now() - inicio > 400) vivas.forEach((a) => a.playState === "running" && a.updatePlaybackRate(4));
}
["wheel", "touchmove", "pointerdown", "keydown"].forEach((t) => window.addEventListener(t, apressa, { passive: true }));

/* O título aparece letra a letra, do desfocado para o nítido */
function escreve(h, texto, delay = 0) {
  h.setAttribute("aria-label", texto);
  h.replaceChildren(
    ...texto.split(" ").flatMap((palavra, i) => {
      const p = document.createElement("span");
      p.className = "palavra";
      p.setAttribute("aria-hidden", "true");
      p.append(
        ...[...palavra].map((l) => {
          const s = document.createElement("span");
          s.textContent = l;
          return s;
        }),
      );
      return i ? [" ", p] : [p];
    }),
  );
  const letras = h.querySelectorAll(".palavra > span");
  letras.forEach((l, i) =>
    anima(
      l,
      [
        { opacity: 0, filter: "blur(14px)" },
        { opacity: 1, filter: "blur(0px)" },
      ],
      { duration: 900, delay: delay + ((i * 5) % letras.length) * 55, easing: "ease-out" },
    ),
  );
}
const surge = (el, delay, y = 14) =>
  anima(el, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "none" }], { delay });

/* "Peso da Régua" em rolos, como um contador: as letras rodam e param sempre no mesmo nome */
const marcado = document.querySelector(".abertura mark");
const rolos = [...marcado.textContent].map((l) => {
  const casa = document.createElement("span");
  casa.className = "casa";
  casa.innerHTML = `<span>${l === " " ? "&nbsp;" : l}</span>`;
  return casa;
});
{
  const lido = Object.assign(document.createElement("span"), { className: "so-leitor", textContent: marcado.textContent });
  const visto = document.createElement("span");
  visto.setAttribute("aria-hidden", "true");
  visto.append(...rolos);
  marcado.replaceChildren(lido, visto);
}
function roda(delay = 0) {
  if (calmo.matches) return;
  rolos.forEach((casa, i) => {
    const rolo = casa.firstElementChild;
    const certa = rolo.firstChild.textContent;
    if (!certa.trim()) return;
    const voltas = 5 + (i % 3);
    const sentido = i % 2 ? 1 : -1; // umas rodam para cima, outras para baixo
    rolo.replaceChildren(
      certa,
      ...Array.from({ length: voltas }, (_, k) => {
        const b = document.createElement("b");
        // A última é a letra certa: a roda parte dela e volta a ela, sem saltos
        const outra = "aeiourstlnmgdp"[Math.floor(Math.random() * 14)];
        b.textContent = k === voltas - 1 ? certa : certa === certa.toUpperCase() ? outra.toUpperCase() : outra;
        b.style.top = `${(k + 1) * 100 * sentido}%`;
        return b;
      }),
    );
    rolo.animate([{ transform: `translateY(${-voltas * 100 * sentido}%)` }, { transform: "none" }], {
      duration: 1100 + i * 60,
      delay: delay + i * 35,
      easing: "cubic-bezier(0.6, 0, 0.15, 1)",
      fill: "backwards",
    });
  });
}
setInterval(() => document.body.dataset.vista === "sessoes" && !document.hidden && roda(), 4500);

function entraPagina(vista) {
  const pagina = document.getElementById(`v-${vista}`);
  const h = pagina.querySelector("h1");
  escreve(h, h.getAttribute("aria-label") || h.textContent.trim());
  surge(pagina.querySelector(".abertura p"), 250);
  if (vista === "marcacoes") return entraMarcacoes();
  roda(atraso + 500);
  surge(pagina.querySelector(".cabecalho"), 350, 0);
  pagina.querySelectorAll(".linhas .linha").forEach((li, n) => {
    const delay = 400 + n * 90;
    anima(li, [{ borderColor: "transparent" }, {}], { delay: delay - 100 });
    [...li.children].slice(0, -1).forEach((e, i) => surge(e, delay + 250 + i * 60, 10));
    // A primeira miniatura aparece pequena; as outras abrem-se a partir dela
    const provas = [...li.querySelector(".provas").children];
    provas.forEach((e, k) => {
      const x = provas[0].offsetLeft - e.offsetLeft;
      const junta = `translateX(${x}px) scale(0.4)`;
      anima(
        e,
        [
          { opacity: 0, transform: `translateX(${x}px) scale(0.15)` },
          { opacity: k ? 0 : 1, transform: junta, offset: 0.35, easing: "cubic-bezier(0.6, 0, 0.1, 1)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 1200, delay, easing: "ease-out" },
      );
    });
  });
}

/* --- MARCAÇÕES ---
   O tipo de sessão escolhe-se numa foto; a moldura desliza até à escolhida. */
const opcoes = document.querySelector(".opcoes");
const pedido = document.querySelector(".pedido");
opcoes.append(
  ...[...sessoes, { nome: "Marcar reunião", valor: "Reuniao" }].map((s, n) => {
    const op = document.createElement("label");
    op.className = "opcao";
    op.innerHTML = `<input type="radio" name="sessao" value="${s.valor}" required /><i class="quadro"></i><span>${s.nome}</span>`;
    const quadro = op.querySelector(".quadro");
    if (s.src) {
      const [x, y, zoom] = s.recortes.find((r) => r[2] === 1);
      enquadra(quadro, { n, x, y, zoom }, 3 / 2);
    } else {
      quadro.classList.add("conversa");
      quadro.textContent = "Falar primeiro";
    }
    return op;
  }),
);
function mostraEscolha() {
  const op = opcoes.querySelector(".opcao:has(:checked)");
  const cursor = opcoes.querySelector(".cursor");
  cursor.classList.toggle("visivel", !!op);
  const nome = op ? op.querySelector("span").textContent : "por escolher";
  if (pedido.textContent !== nome) {
    pedido.textContent = nome;
    if (!calmo.matches)
      pedido.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], { duration: 450, easing: "ease-out" });
  }
  if (!op || !op.offsetWidth) return;
  const quadro = op.querySelector(".quadro");
  cursor.style.width = `${quadro.offsetWidth + 10}px`;
  cursor.style.height = `${quadro.offsetHeight + 10}px`;
  cursor.style.transform = `translate(${op.offsetLeft - 5}px, ${op.offsetTop - 5}px)`;
}
opcoes.addEventListener("change", mostraEscolha);
window.addEventListener("resize", mostraEscolha);

function entraMarcacoes() {
  mostraEscolha();
  const form = opcoes.closest("form");
  form.querySelectorAll("legend").forEach((e) => surge(e, 350, 0));
  // Como nas Sessões: as fotos abrem-se a partir da primeira
  const ops = [...opcoes.querySelectorAll(".opcao")];
  ops.forEach((e, k) => {
    const junta = `translate(${ops[0].offsetLeft - e.offsetLeft}px, ${ops[0].offsetTop - e.offsetTop}px)`;
    anima(
      e,
      [
        { opacity: 0, transform: `${junta} scale(0.15)` },
        { opacity: k ? 0 : 1, transform: `${junta} scale(0.4)`, offset: 0.35, easing: "cubic-bezier(0.6, 0, 0.1, 1)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 1300, delay: 400, easing: "ease-out" },
    );
  });
  anima(opcoes.querySelector(".cursor"), [{ opacity: 0 }, {}], { delay: 1700, duration: 300 });
  form.querySelectorAll(".campo, .fim").forEach((e, i) => surge(e, 550 + i * 80));
}

/* --- SOBRE ---
   A assinatura sai da barra, cresce para cima da foto e fica a flutuar, a seguir o rato. */
const sobre = document.getElementById("v-sobre");
const marca = document.querySelector(".marca img");
const nomeFoto = sobre.querySelector(".nome-foto");
const nomeVoo = sobre.querySelector(".nome-voo");
const rotulo = sobre.querySelector(".rotulo");
const rosto = sobre.querySelector(".retrato > img");
const branco = "brightness(0) invert(1)";
const escuro = "brightness(0) invert(0)";
const voo = "cubic-bezier(0.76, 0, 0.24, 1)";
const rato = { x: 0, y: 0 }; // de -1 a 1, a partir do centro da foto
const deriva = { x: 0, y: 0 };

sobre.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  const r = nomeFoto.parentElement.getBoundingClientRect();
  const limita = (v) => Math.max(-1, Math.min(1, v));
  rato.x = limita(((e.clientX - r.x) / r.width) * 2 - 1);
  rato.y = limita(((e.clientY - r.y) / r.height) * 2 - 1);
});
sobre.addEventListener("pointerleave", () => (rato.x = rato.y = 0));

function flutua(t, dt) {
  if (calmo.matches) return;
  const { clientWidth: w, clientHeight: h } = nomeFoto.parentElement;
  const s = 1 - 0.95 ** dt;
  // Balanço próprio, mais um empurrão na direção do rato
  deriva.x += (Math.sin(t / 1900) * 0.06 * w + rato.x * 0.09 * w - deriva.x) * s;
  deriva.y += (Math.sin(t / 1300) * 0.018 * h + rato.y * 0.055 * h - deriva.y) * s;
  nomeFoto.style.transform = `translate(${deriva.x.toFixed(2)}px, ${deriva.y.toFixed(2)}px) rotate(${(Math.sin(t / 2600) * 1.2).toFixed(2)}deg)`;
  rosto.style.transform = `scale(1.06) translate(${(-deriva.x * 0.12).toFixed(2)}px, ${(-deriva.y * 0.12).toFixed(2)}px)`;
}

// A etiqueta por baixo do nome vai mudando
let palavra = 0;
setInterval(() => {
  if (sobre.hidden || calmo.matches || document.hidden) return;
  palavra = (palavra + 1) % sessoes.length;
  rotulo.textContent = sessoes[palavra].nome;
  rotulo.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], { duration: 450, easing: "ease-out" });
}, 2400);

/* Leva um elemento do sítio "de" até onde ele está */
function voa(el, de, cores, op) {
  const a = el.getBoundingClientRect();
  anima(
    el,
    [
      { transform: `translate(${de.x - a.x}px, ${de.y - a.y}px) scale(${de.width / a.width})`, filter: cores[0] },
      { filter: cores[1], offset: 0.3 },
      { transform: "none", filter: cores[1] },
    ],
    { duration: 1300, easing: voo, ...op },
  );
}
function entraSobre() {
  const h = sobre.querySelector("h1");
  escreve(h, "Jorge Alminhas", 500);
  if (calmo.matches) return;
  deriva.x = deriva.y = rato.x = rato.y = 0;
  nomeFoto.style.transform = "none";
  // Na primeira página, espera que a assinatura da entrada chegue à barra
  const espera = atraso ? 300 : 0;
  if (atraso) nomeVoo.animate([{ opacity: 0 }, { opacity: 0 }], { duration: atraso + espera });
  anima(nomeFoto.parentElement, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], { duration: 1000, easing: voo });
  voa(nomeVoo, marca.getBoundingClientRect(), [escuro, branco], { delay: 150 + espera });
  anima(rotulo, [{ opacity: 0 }, { opacity: 1 }], { delay: 1500 + espera, duration: 300 });
  surge(sobre.querySelector(".folha header p"), 900);
  // Cada linha aparece por baixo de uma tarja preta, que se recolhe
  sobre.querySelectorAll("dt").forEach((dt, i) => {
    const dd = dt.nextElementSibling;
    const tarja = dd.querySelector(".tarja") || dd.appendChild(Object.assign(document.createElement("i"), { className: "tarja" }));
    const delay = 650 + i * 110;
    surge(dt, delay, 0);
    anima(dd, [{ opacity: 0 }, { opacity: 1 }], { delay, duration: 60 });
    anima(tarja, [{ transform: "none" }, { transform: "scaleX(0)" }], { delay: delay + 150, duration: 700, easing: voo });
  });
  surge(sobre.querySelector("figure"), 1300, 40);
}

/* --- GALERIA DE UMA SESSÃO ---
   Título, fita de fotos que passa para a esquerda, e as fotos espalhadas pela página. */
const galeria = document.getElementById("v-sessao");
const provinhas = galeria.querySelector(".provinhas");
const espalhadas = galeria.querySelector(".espalhadas");
// Colunas (de 12) de cada foto, conforme seja deitada ou ao alto; repete de 5 em 5.
const lugares = [
  { deitada: "1 / 9", alto: "2 / 7", racio: 3 / 2 },
  { deitada: "9 / 13", alto: "10 / 13", racio: 3 / 4, desce: true },
  { deitada: "3 / 11", alto: "5 / 10", racio: 3 / 2 },
  { deitada: "1 / 7", alto: "2 / 6", racio: 3 / 4 },
  { deitada: "8 / 13", alto: "8 / 12", racio: 3 / 2, desce: true },
];
const vigia = new IntersectionObserver(
  (vistas) =>
    vistas.forEach((v) => {
      if (!v.isIntersecting) return;
      vigia.unobserve(v.target);
      v.target.classList.remove("espera");
      // As que já se veem ao abrir esperam pela fita
      surge(v.target, Math.max(0, inicio + 2600 - performance.now()), 60);
    }),
  { root: galeria, rootMargin: "0px 0px -6% 0px" },
);

function segueGaleria() {
  const c = galeria.scrollTop + galeria.clientHeight / 2;
  const botoes = [...provinhas.querySelectorAll("button")];
  if (!botoes.length) return;
  const longe = [...espalhadas.querySelectorAll("figure")].map((f) =>
    Math.abs(espalhadas.offsetTop + f.offsetTop + f.offsetHeight / 2 - c),
  );
  const k = longe.indexOf(Math.min(...longe));
  botoes.forEach((b, i) => b.setAttribute("aria-current", i === k));
  provinhas.querySelector(".cursor").style.transform = `translateY(${botoes[k].offsetTop}px)`;
}
galeria.addEventListener("scroll", segueGaleria, { passive: true });
window.addEventListener("resize", () => galeria.hidden || segueGaleria());

function abreGaleria(n) {
  const s = sessoes[n];
  const total = s.recortes.length;
  const dois = (v) => String(v).padStart(2, "0");
  const cursor = provinhas.querySelector(".cursor");
  vigia.disconnect();

  const figuras = s.recortes.map(([x, y, zoom], i) => {
    const lugar = lugares[i % lugares.length];
    const racio = zoom === 1 ? s.racio : lugar.racio;
    const fig = document.createElement("figure");
    fig.style.gridColumn = racio > 1 ? lugar.deitada : lugar.alto;
    fig.classList.toggle("desce", !!lugar.desce);
    fig.classList.toggle("espera", !calmo.matches);
    fig.innerHTML = `<div role="img" aria-label="Sessão de ${s.nome}, foto ${i + 1}"></div><figcaption>Foto ${dois(i + 1)}</figcaption>`;
    fig.firstElementChild.style.aspectRatio = racio;
    enquadra(fig.firstElementChild, { n, x, y, zoom }, racio);
    return fig;
  });
  const fecho = document.createElement("div");
  fecho.className = "fecho";
  fecho.innerHTML = `<p>${s.nome}</p><a class="marcar" href="#marcacoes">Marcar sessão</a>`;
  fecho.lastElementChild.addEventListener("click", () => marcar(n));
  espalhadas.replaceChildren(...figuras, fecho);

  const botoes = s.recortes.map(([x, y, zoom], i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Ver a foto ${i + 1}`);
    enquadra(b, { n, x, y, zoom }, 1);
    b.addEventListener("click", () =>
      galeria.scrollTo({
        top: espalhadas.offsetTop + figuras[i].offsetTop + figuras[i].offsetHeight / 2 - galeria.clientHeight / 2,
        behavior: calmo.matches ? "instant" : "smooth",
      }),
    );
    return b;
  });
  provinhas.replaceChildren(...botoes, cursor);
  galeria.scrollTop = 0;
  segueGaleria();
  galeria.focus({ preventScroll: true });

  // --- Sequência de abertura ---
  const titulo = galeria.querySelector("h1");
  const sub = galeria.querySelector(".sub");
  const frase = galeria.querySelector(".capa .frase");
  sub.firstElementChild.textContent = `${dois(total)} fotos`;
  frase.textContent = s.frase;
  escreve(titulo, s.nome);
  figuras.forEach((f) => vigia.observe(f));
  if (calmo.matches) return;

  const PARTE = 1900; // quando a fita sai do centro
  const DURA = 1000;
  const vai = "cubic-bezier(0.76, 0, 0.24, 1)";
  // Enquanto a fita está ao centro, o título sobe e a frase desce para lhe dar lugar
  const lado = botoes[0].offsetWidth;
  const escala = Math.min(1.7, (galeria.clientWidth * 0.8) / (total * (lado + 4)));
  const folga = (lado * escala) / 2 + 22;
  const abre = (el, y) =>
    anima(el, [{ transform: `translateY(${y}px)` }, { transform: "none" }], { delay: PARTE + 450, duration: DURA, easing: vai });
  abre(titulo, -folga);
  abre(sub, -folga);
  abre(frase, folga);
  [...sub.children].forEach((e, i) => surge(e, 550 + i * 90, 0));
  anima(frase, [{ opacity: 0 }, { opacity: 1 }], { delay: 1200 });

  const a = sub.getBoundingClientRect();
  const b = frase.getBoundingClientRect();
  const centro = { x: a.x + a.width / 2, y: (a.bottom + b.top) / 2 };
  botoes.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    const x = centro.x + (i - (total - 1) / 2) * (lado + 4) * escala - (r.x + r.width / 2);
    const y = centro.y - (r.y + r.height / 2);
    const naFita = `translate(${x}px, ${y}px) scale(${escala})`;
    // Aparece na fita, espera, e segue para a coluna da esquerda, uma a seguir à outra
    const delay = 900 + i * 70;
    const duration = PARTE + i * 45 + DURA - delay;
    anima(
      el,
      [
        { opacity: 0, transform: `translate(${x}px, ${y + 16}px) scale(${escala * 0.7})`, easing: "ease-out" },
        { opacity: 1, transform: naFita, offset: 500 / duration },
        { opacity: 1, transform: naFita, offset: 1 - DURA / duration, easing: vai },
        { opacity: 1, transform: "none" },
      ],
      { delay, duration, easing: "linear" },
    );
  });
  anima(cursor, [{ opacity: 0 }, { opacity: 1 }], { delay: PARTE + DURA, duration: 400 });
}

/* --- SESSÃO ABERTA: miniaturas à esquerda, fotos ao centro, informação à direita --- */
const sessao = document.getElementById("v-foto");
const coluna = sessao.querySelector(".fotos-sessao");
const miniaturas = sessao.querySelector(".miniaturas");
const fita = sessao.querySelector(".fita");
const chave = (s) => s.valor.toLowerCase();
let aberta = 0; // sessão aberta
let atual = 0; // foto que está ao centro
let partida = null; // sítio de onde a foto cresce

function apri(n, k, el) {
  partida = el.getBoundingClientRect();
  location.hash = `foto/${chave(sessoes[n])}/${k + 1}`;
}
function apriIn(x, y) {
  const t = tessere.find(({ el }) => {
    const r = el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  });
  if (t) apri(t.f.n, t.f.k, t.el);
}

const meio = (el) => el.offsetTop + el.offsetHeight / 2;
function vaiPara(k, suave = true) {
  const el = coluna.children[Math.max(0, Math.min(coluna.children.length - 1, k))];
  sessao.scrollTo({
    top: meio(el) - sessao.clientHeight / 2,
    behavior: suave && !calmo.matches ? "smooth" : "instant",
  });
}
function centra() {
  // Espaço antes e depois, para a primeira e a última foto também chegarem ao centro
  const largo = window.matchMedia("(min-width: 761px)").matches;
  const folga = (el) => (largo ? `${Math.max(20, (sessao.clientHeight - el.offsetHeight) / 2)}px` : "");
  coluna.style.paddingTop = folga(coluna.firstElementChild);
  coluna.style.paddingBottom = folga(coluna.lastElementChild);
}
let posicao = 0; // posição entre fotos (1.5 = a meio caminho da segunda para a terceira)
function segue() {
  const fotos = [...coluna.children];
  const c = sessao.scrollTop + sessao.clientHeight / 2;
  let p = 0;
  for (let i = 0; i < fotos.length - 1; i++) {
    const a = meio(fotos[i]);
    p += Math.min(1, Math.max(0, (c - a) / (meio(fotos[i + 1]) - a)));
  }
  posicao = p;
  atual = Math.round(p);
  const botoes = miniaturas.querySelectorAll("button");
  // A fita desliza com o scroll; a moldura fica parada ao centro
  const passo = botoes.length > 1 ? botoes[1].offsetLeft - botoes[0].offsetLeft : 0;
  fita.style.transform = `translateX(${miniaturas.clientWidth / 2 - botoes[0].offsetWidth / 2 - p * passo}px)`;
  botoes.forEach((b, i) => b.setAttribute("aria-current", i === atual));
  const dois = (v) => String(v).padStart(2, "0");
  sessao.querySelectorAll(".conta").forEach((e) => (e.textContent = `${dois(atual + 1)} / ${dois(fotos.length)}`));
}

function abreSessao(n, k) {
  aberta = n;
  const s = sessoes[n];
  sessao.querySelector("h2").textContent = s.nome;
  sessao.querySelector(".nome").textContent = s.nome;
  sessao.querySelector(".frase").textContent = s.frase;
  fita.replaceChildren();
  coluna.replaceChildren(
    ...s.recortes.map(([x, y, zoom], i) => {
      const racio = zoom === 1 ? s.racio : 3 / 4;
      const f = document.createElement("div");
      f.setAttribute("role", "img");
      f.setAttribute("aria-label", `Sessão de ${s.nome}, foto ${i + 1}`);
      f.style.aspectRatio = racio;
      enquadra(f, { n, x, y, zoom }, racio);

      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", `Ver a foto ${i + 1}`);
      enquadra(b, { n, x, y, zoom }, 4 / 3);
      b.addEventListener("click", () => vaiPara(i));
      fita.append(b);
      return f;
    }),
  );
  centra();
  vaiPara(k, false);
  segue();
  repouso = k;
  sessao.focus({ preventScroll: true });

  const de = partida;
  partida = null;
  if (!de || calmo.matches) return;
  // A foto cresce a partir do sítio onde estava
  const foto = coluna.children[k];
  const a = foto.getBoundingClientRect();
  const z = Math.max(de.width / a.width, de.height / a.height);
  const dx = de.x + de.width / 2 - (a.x + a.width / 2);
  const dy = de.y + de.height / 2 - (a.y + a.height / 2);
  const corte = `inset(${(a.height - de.height / z) / 2}px ${(a.width - de.width / z) / 2}px)`;
  foto.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(${z})`, clipPath: corte },
      { transform: "none", clipPath: "inset(0px 0px)" },
    ],
    { duration: 750, easing: "cubic-bezier(0.19, 1, 0.22, 1)" },
  );
  const resto = [...coluna.children].filter((e) => e !== foto).concat(...sessao.querySelectorAll(".lado"));
  resto.forEach((e) => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay: 250, fill: "backwards" }));
}
function volta() {
  location.hash = document.body.dataset.vista === "sessao" ? "sessoes" : "fotos";
}
/* No computador, quando o scroll pára, a foto seguinte vem sozinha para o centro.
   No telemóvel é o CSS (scroll-snap) que trata disso. */
let espera = 0;
let repouso = 0; // última foto que parou ao centro
function assenta() {
  if (!pc.matches || sessao.hidden) return;
  const d = posicao - repouso;
  const alvo = Math.abs(d) < 0.06 ? repouso : d > 0 ? Math.ceil(posicao - 0.06) : Math.floor(posicao + 0.06);
  repouso = alvo;
  if (Math.abs(posicao - alvo) > 0.004) vaiPara(alvo);
}
sessao.addEventListener(
  "scroll",
  () => {
    segue();
    clearTimeout(espera);
    espera = setTimeout(assenta, 130);
  },
  { passive: true },
);
sessao.querySelector(".marcar").addEventListener("click", () => marcar(aberta));
document.querySelector(".voltar").addEventListener("click", volta);
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (!galeria.hidden && e.key === "Escape") return volta();
  if (sessao.hidden) return;
  const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (e.key === "Escape") volta();
  else if (passo) {
    e.preventDefault();
    vaiPara(atual + passo);
  }
});
window.addEventListener("resize", () => {
  if (sessao.hidden) return;
  const k = atual;
  centra();
  vaiPara(k, false);
  segue();
});

/* --- LISTA DE SESSÕES --- */
function marcar(n) {
  opcoes.querySelector(`[value=${sessoes[n].valor}]`).checked = true;
  mostraEscolha();
}
document.querySelector(".linhas").append(
  ...sessoes.map((s, n) => {
    const li = document.createElement("li");
    li.className = "linha";
    li.innerHTML = `
      <h2><a href="#sessao/${chave(s)}">${s.nome}</a></h2>
      <p>${s.frase}</p>
      <span class="total">${String(s.recortes.length).padStart(2, "0")}<i> fotos</i></span>
      <a class="marcar" href="#marcacoes" aria-label="Marcar sessão de ${s.nome}">Marcar</a>
      <div class="provas"></div>`;
    li.querySelector(".marcar").addEventListener("click", () => marcar(n));
    const provas = li.querySelector(".provas");
    provas.append(
      ...s.recortes.map(([x, y, zoom]) => {
        const prova = document.createElement("span");
        enquadra(prova, { n, x, y, zoom }, 3 / 2);
        return prova;
      }),
    );
    // A linha inteira abre a sessão
    li.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      location.hash = `sessao/${chave(s)}`;
    });
    return li;
  }),
);
// Etiqueta que acompanha o rato em cima de uma linha
const etiqueta = document.querySelector(".etiqueta");
document.querySelector(".linhas").addEventListener("pointermove", (e) => {
  const mostra = pc.matches && e.pointerType === "mouse" && e.target.closest(".linha") && !e.target.closest(".marcar");
  etiqueta.classList.toggle("visivel", !!mostra);
  const x = Math.min(e.clientX + 14, innerWidth - etiqueta.offsetWidth - 8);
  etiqueta.style.transform = `translate(${x}px, ${e.clientY + 16}px)`;
});
document.querySelector(".linhas").addEventListener("pointerleave", () => etiqueta.classList.remove("visivel"));

/* --- MENU DO TELEMÓVEL: abre como o diafragma de uma lente, a partir do botão --- */
const visor = document.querySelector(".visor");
const menu = document.getElementById("menu");
const estreito = window.matchMedia("(max-width: 760px)");
let iris = null;
function diafragma(raio, volta) {
  const r = visor.getBoundingClientRect();
  const pontos = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + volta;
    return `${(r.x + r.width / 2 + Math.cos(a) * raio).toFixed(1)}px ${(r.y + r.height / 2 + Math.sin(a) * raio).toFixed(1)}px`;
  });
  return { clipPath: `polygon(${pontos.join(", ")})` };
}
function abreMenu(abre) {
  const aberto = visor.getAttribute("aria-expanded") === "true";
  if (abre === aberto) return;
  visor.setAttribute("aria-expanded", abre);
  visor.setAttribute("aria-label", abre ? "Fechar menu" : "Menu");
  document.querySelectorAll("main, footer").forEach((e) => (e.inert = abre));
  iris?.cancel();
  if (abre) document.body.classList.add("menu-aberto");
  if (calmo.matches || !estreito.matches) {
    document.body.classList.toggle("menu-aberto", abre);
    return;
  }
  // O hexágono tem de chegar ao canto mais longe do ecrã
  const fechado = diafragma(0, -1.4);
  const cheio = diafragma(Math.hypot(innerWidth, innerHeight) * 1.2, 0);
  iris = menu.animate(abre ? [fechado, cheio] : [cheio, fechado], {
    duration: abre ? 750 : 450,
    easing: abre ? "cubic-bezier(0.6, 0, 0.2, 1)" : "cubic-bezier(0.4, 0, 0.6, 1)",
    fill: abre ? "none" : "forwards",
  });
  if (!abre) {
    const fecha = iris;
    fecha.finished.then(
      () => {
        document.body.classList.remove("menu-aberto");
        fecha.cancel();
      },
      () => {},
    );
    return;
  }
  [...menu.children].forEach((e, i) =>
    e.animate(
      [
        { opacity: 0, filter: "blur(12px)", transform: "translateY(18px)" },
        { opacity: 1, filter: "blur(0px)", transform: "none" },
      ],
      { duration: 600, delay: 260 + i * 70, easing: "cubic-bezier(0.19, 1, 0.22, 1)", fill: "backwards" },
    ),
  );
}
visor.addEventListener("click", () => abreMenu(visor.getAttribute("aria-expanded") !== "true"));
menu.addEventListener("click", (e) => e.target.closest("a") && abreMenu(false));
estreito.addEventListener("change", () => abreMenu(false));
window.addEventListener(
  "keydown",
  (e) => {
    if (e.key !== "Escape" || visor.getAttribute("aria-expanded") !== "true") return;
    e.stopImmediatePropagation();
    abreMenu(false);
    visor.focus();
  },
  { capture: true },
);

/* --- SECÇÕES --- */
function vai() {
  abreMenu(false);
  const viste = ["fotos", "foto", "sessoes", "sessao", "sobre", "marcacoes"];
  // "#foto/maternidade/2" abre a segunda foto dessa sessão
  const [chiesta, qual, numero] = location.hash.slice(1).split("/");
  const n = sessoes.findIndex((s) => chave(s) === qual);
  const vista = viste.includes(chiesta) && (!["foto", "sessao"].includes(chiesta) || n >= 0) ? chiesta : "fotos";
  // Ao sair da página Sobre, a assinatura volta para a barra
  const regresso = document.body.dataset.vista === "sobre" && vista !== "sobre" && nomeVoo.getBoundingClientRect();
  vivas.forEach((a) => a.cancel());
  vivas = [];
  inicio = performance.now() + atraso;
  mira = null;
  etiqueta.classList.remove("visivel");
  document.body.dataset.vista = vista;
  viste.forEach((v) => (document.getElementById(`v-${v}`).hidden = v !== vista));
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.hash === `#${{ foto: "fotos", sessao: "sessoes" }[vista] || vista}`) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (vista === "fotos") {
    misura();
    gesto();
  }
  if (vista === "foto") {
    const total = sessoes[n].recortes.length;
    abreSessao(n, Math.min(total, Math.max(1, parseInt(numero, 10) || 1)) - 1);
  }
  if (vista === "sessao") abreGaleria(n);
  if (["sessoes", "marcacoes"].includes(vista)) entraPagina(vista);
  if (vista === "sobre") entraSobre();
  if (regresso) voa(marca, regresso, [branco, escuro], { duration: 900 });
  atraso = 0;
}
window.addEventListener("hashchange", vai);
window.addEventListener("resize", misura);
vai();
requestAnimationFrame(quadro);

/* --- HORA LOCAL do estúdio, em Peso da Régua --- */
const relogio = new Intl.DateTimeFormat("pt-PT", { timeStyle: "medium", timeZone: "Europe/Lisbon" });
const horas = document.querySelectorAll(".hora time");
const acertaHora = () => horas.forEach((t) => (t.textContent = relogio.format(new Date())));
acertaHora();
setInterval(acertaHora, 1000);

/* --- ENTRADA: o logo escreve-se, as fotos passam depressa ao centro, a assinatura vai para a barra
   e as fotos espalham-se do centro para a parede ---
   Um clique ou uma tecla passa à frente. */
const entrada = document.querySelector(".entrada");

function fechaEntrada() {
  entrada.classList.add("saiu");
  document.body.classList.remove("a-entrar");
}
async function abreEntrada() {
  const [cima, baixo, voo] = entrada.children;
  const assinatura = voo.firstElementChild;
  const destino = document.querySelector(".marca img");
  document.body.classList.add("a-entrar");
  const salta = () => leque || fechaEntrada();
  entrada.addEventListener("pointerdown", salta);
  window.addEventListener("keydown", salta, { once: true });

  const logo = new Image();
  logo.src = "fotos/logo-JA.png";
  const capas = sessoes.map(({ src }) => Object.assign(new Image(), { src }));
  const imagens = Promise.all([assinatura, destino, logo, ...capas].map((i) => i.decode().catch(() => {})));
  await Promise.race([imagens, new Promise((r) => setTimeout(r, 1500))]);
  // Salvaguarda: a página nunca pode ficar tapada
  setTimeout(fechaEntrada, 6000);

  const suave = "cubic-bezier(0.76, 0, 0.24, 1)";
  // 1. A assinatura escreve-se
  assinatura.animate([{ maskPosition: "100% 0" }, { maskPosition: "0% 0" }], {
    duration: 1300,
    delay: 150,
    easing: "cubic-bezier(0.45, 0, 0.4, 1)",
    fill: "both",
  });
  // 2. "Studio" e "Fotografia" saem de trás dela e apagam-se quando ela parte
  [
    [cima, 60],
    [baixo, -60],
  ].forEach(([m, y]) =>
    m.firstElementChild.animate(
      [
        { opacity: 0, transform: `translateY(${y}%)`, easing: "ease-out" },
        { opacity: 1, transform: "none", offset: 0.5 },
        { opacity: 1, transform: "none", offset: 0.8 },
        { opacity: 0, transform: "none" },
      ],
      { duration: 850, delay: 750, fill: "both" },
    ),
  );
  // 3. As fotos passam depressa num cartão ao centro. A última é a que fica no meio da parede
  const CARTAO = 1500;
  const TROCA = 110;
  const pronta = (f) => capas[f.n].complete && capas[f.n].naturalWidth;
  const passam = [...foto.slice(1, 13), foto[0]].filter(pronta);
  const cartao = document.createElement("div");
  cartao.className = "cartao";
  const racio = largo ? largo / alto : 1 / 1.4;
  cartao.style.aspectRatio = racio;
  passam.forEach((f, i) => {
    const el = document.createElement("div");
    enquadra(el, f, racio);
    cartao.append(el);
    el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: CARTAO + i * TROCA });
  });
  entrada.insertBefore(cartao, voo);
  cartao.animate(
    [
      { transform: "translate(-50%, -50%) scale(0)", easing: "cubic-bezier(0.19, 1, 0.22, 1)" },
      { transform: "translate(-50%, -50%) scale(1)", offset: 0.35, easing: "ease-out" },
      { transform: "translate(-50%, -50%) scale(1.08)" },
    ],
    { duration: 1500, delay: CARTAO, fill: "both" },
  );
  // 4. A assinatura voa para a barra e pousa antes de as fotos se espalharem
  const de = voo.getBoundingClientRect();
  const para = destino.getBoundingClientRect();
  const voa = voo.animate(
    [
      { transform: "none" },
      { transform: `translate(${para.x - de.x}px, ${para.y - de.y}px) scale(${para.width / de.width})` },
    ],
    { duration: 850, delay: 2150, easing: suave, fill: "both" },
  );
  voa.finished.then(() => abreFotos(cartao, voo), () => {});
}
// 5. A pilha de fotos desfaz-se e cada uma vai para o seu lugar na parede
function abreFotos(cartao, voo) {
  if (entrada.classList.contains("saiu")) return;
  voo.classList.add("pousou");
  const passa = { duration: 900, easing: "ease", fill: "backwards" };
  const aparece = [{ opacity: 0 }, { opacity: 1 }];
  if (parete.hidden) {
    // Quem entra por outra página vê só o cartão a apagar-se
    const some = { duration: 600, easing: "ease", fill: "forwards" };
    cartao.animate([{ opacity: 1 }, { opacity: 0 }], some);
    entrada.animate([{ background: "#f3f3f1" }, { background: "#f3f3f100" }], some).finished.then(fechaEntrada, () => {});
    return;
  }
  const c = cartao.getBoundingClientRect();
  const p = parete.getBoundingClientRect();
  pos.x = (L - largo) / 2;
  pos.y = (A - alto) / 2;
  gesto();
  leque = { t0: performance.now(), x: c.x + c.width / 2 - p.x, y: c.y + c.height / 2 - p.y, escala: c.width / largo };
  disegna();
  cartao.remove();
  entrada.classList.add("aberta");
  document.querySelectorAll(".barra").forEach((b) => b.animate(aparece, passa));
  // Espalham-se a cores e só depois passam a preto e branco
  grigio.animate(aparece, { ...passa, delay: LEQUE * 0.6 });
  setTimeout(() => {
    leque = null;
    tessere.forEach((t) => (t.el.style.zIndex = ""));
    gesto();
    fechaEntrada();
  }, LEQUE);
}
if (calmo.matches) fechaEntrada();
else abreEntrada();
