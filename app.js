// ===== Utilidades =====
const $ = (id) => document.getElementById(id);
const show = (el) => el.classList.remove('hidden');
const hide = (el) => el.classList.add('hidden');

// ===== TARJETA / CUENTA =====
const KEY = 'ripley_cuenta', KEY_ENVIO = 'ripley_ultimo_envio';
const MINUTOS_CODIGO = 10, MAX_INTENTOS = 5, ESPERA_MS = 60000;
let pendiente = null; // datos + código, solo en memoria hasta verificar

const perks = [
  ['i-tag', 'Descuentos exclusivos', 'Precios especiales en marcas y categorías seleccionadas.'],
  ['i-clock', 'Promociones anticipadas', 'Acceso a campañas antes que el resto de clientes.'],
  ['i-spark', 'Ofertas personalizadas por IA', 'Recomendaciones según lo que realmente te interesa.'],
  ['i-star', 'Compras en cuotas', 'Opciones de pago en campañas seleccionadas.'],
  ['i-box', 'Seguimiento de tus compras', 'Historial y estado de tus pedidos en un solo lugar.'],
  ['i-chat', 'Atención prioritaria', 'Soporte más rápido para tus pedidos y reclamos.']
];
const comparaFilas = [
  ['Descuentos exclusivos', false], ['Promociones anticipadas', false], ['Ofertas personalizadas por IA', false],
  ['Compras en cuotas en campañas', false], ['Historial de compras y pedidos', false],
  ['Atención prioritaria', false], ['Ver stock y estado del pedido', true]
];
function getCuenta() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } }
function setCuenta(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (_) {} }
function clearCuenta() { try { localStorage.removeItem(KEY); } catch (_) {} }

function renderPerks() {
  const c = getCuenta();
  $('perks').innerHTML = perks.map(p =>
    '<div class="perk ' + (c ? 'open' : 'locked') + '">' +
    '<span class="perk-ic"><svg class="ic"><use href="#' + p[0] + '"/></svg></span>' +
    '<h4>' + p[1] + '</h4><p>' + p[2] + '</p>' +
    '<span class="perk-tag"><svg class="ic xs"><use href="#' + (c ? 'i-check' : 'i-lock') + '"/></svg> ' + (c ? 'En tu cuenta' : 'Solo socios') + '</span></div>'
  ).join('');
  $('compare').innerHTML = '<tr><th>Beneficio</th><th>Sin cuenta</th><th>Con cuenta</th></tr>' +
    comparaFilas.map(f => '<tr><td>' + f[0] + '</td><td class="' + (f[1] ? 'yes' : 'no') + '">' + (f[1] ? '✓' : '✕') + '</td><td class="yes">✓</td></tr>').join('');
}
function renderCuenta() {
  const c = getCuenta();
  $('navCuenta').textContent = c ? 'Hola, ' + c.nombre.split(' ')[0] : 'Crear cuenta';
  if (c) {
    $('coNombre').textContent = 'Hola, ' + c.nombre + (c.apellidos ? ' ' + c.apellidos : '');
    $('coCorreo').textContent = c.correo || 'Registrado con DNI (no guardado)';
    show($('cuentaOk')); hide($('formCuenta'));
  } else hide($('cuentaOk'));
  renderPerks();
}
function avisoCuenta(txt) { $('cuentaOk').querySelector('p:not(.muted)').textContent = txt; }

function abrirBeneficios() { hide($('msgAhoraNo')); show($('panelBeneficios')); $('panelBeneficios').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
function abrirFormulario() {
  hide($('msgAhoraNo'));
  const id = getCuenta() ? 'cuentaOk' : pendiente ? 'formVerif' : 'formCuenta';
  show($(id)); $(id).scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (id === 'formCuenta') $('nombre').focus({ preventScroll: true });
}

// Formulario del código (se crea desde JS, no hay que tocar el HTML)
$('formCuenta').insertAdjacentHTML('afterend',
  '<form id="formVerif" class="card form hidden" novalidate autocomplete="off">' +
  '<h3>Verifica tu correo</h3><p class="muted" id="verifTexto"></p>' +
  '<div class="field"><label for="codigo">Código de 6 dígitos</label>' +
  '<input type="text" id="codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000"></div>' +
  '<div class="decide"><button class="btn btn-primary" type="submit">Verificar y crear cuenta</button>' +
  '<button class="btn btn-ghost" id="btnReenviar" type="button">Reenviar código</button>' +
  '<button class="btn btn-ghost" id="btnCambiar" type="button">Cambiar correo</button></div>' +
  '<p id="msgVerif" class="note hidden" role="status"></p></form>');

function cancelarVerificacion() { pendiente = null; $('formVerif').reset(); hide($('formVerif')); hide($('msgVerif')); }

$('chVer').addEventListener('click', abrirBeneficios);
$('chCrear').addEventListener('click', abrirFormulario);
$('btnCrear2').addEventListener('click', abrirFormulario);
$('btnVerPrimero').addEventListener('click', abrirBeneficios);
$('navCuenta').addEventListener('click', (e) => { e.preventDefault(); $('tarjeta').scrollIntoView({ behavior: 'smooth' }); setTimeout(abrirFormulario, 450); });
$('btnAhoraNo').addEventListener('click', () => { cancelarVerificacion(); hide($('panelBeneficios')); hide($('formCuenta')); show($('msgAhoraNo')); });
$('btnBorrar').addEventListener('click', () => {
  clearCuenta(); $('formCuenta').reset();
  document.querySelectorAll('#formCuenta .good,#formCuenta .bad').forEach(x => x.classList.remove('good', 'bad'));
  hide($('msgCuenta')); renderCuenta();
});

// simulador
const gasto = $('gasto');
gasto.addEventListener('input', () => {
  const v = Number(gasto.value);
  $('gastoVal').textContent = 'S/ ' + v;
  $('ahorro').textContent = 'S/ ' + Math.round(v * 0.10);
  $('ahorroAnual').textContent = 'S/ ' + Math.round(v * 0.10 * 12);
});

// ----- envío de correos con EmailJS (usa config.js) -----
async function enviarEmail(plantilla, params) {
  const c = window.EMAIL_CONFIG || {};
  if (!c.serviceId || !c[plantilla] || !c.publicKey) return { ok: false, motivo: 'no-config' };
  try {
    const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ service_id: c.serviceId, template_id: c[plantilla], user_id: c.publicKey, template_params: params })
    });
    if (r.ok) return { ok: true };
    console.error('EmailJS:', r.status, await r.text()); // aquí se ve la causa exacta
    return { ok: false, motivo: 'servicio' };
  } catch (_) { return { ok: false, motivo: 'red' }; }
}
function enviarBienvenida(nombre, correo) {
  return enviarEmail('templateId', {
    to_name: nombre, to_email: correo,
    beneficios_html: '<ul>' + perks.map(p => '<li><strong>' + p[1] + ':</strong> ' + p[2] + '</li>').join('') + '</ul>',
    beneficios_texto: perks.map(p => '• ' + p[1] + ': ' + p[2]).join('\n'),
    proyecto: 'Ripley Smart QR (proyecto académico)', enlace: location.origin + location.pathname
  });
}
async function enviarCodigo(nombre, correo, codigo) {
  const res = await enviarEmail('verifyTemplateId', {
    to_name: nombre, to_email: correo, email: correo,
    codigo: codigo, passcode: codigo, time: MINUTOS_CODIGO + ' minutos'
  });
  if (res.ok) { try { localStorage.setItem(KEY_ENVIO, String(Date.now())); } catch (_) {} }
  return res;
}
function generarCodigo() {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return String(n[0] % 1000000).padStart(6, '0');
}
function segundosEspera() {
  let ultimo = 0; try { ultimo = Number(localStorage.getItem(KEY_ENVIO) || 0); } catch (_) {}
  return Math.max(0, Math.ceil((ESPERA_MS - (Date.now() - ultimo)) / 1000));
}
function nota(id, txt, tipo) { const m = $(id); m.className = 'note ' + tipo; m.textContent = txt; }

// ----- validación dinámica del formulario -----
const reglas = {
  nombre: { ok: v => v.trim().length >= 2, msg: 'Escribe tu nombre.' },
  apellidos: { ok: v => v.trim().length >= 2, msg: 'Escribe tus apellidos.' },
  celular: { ok: v => /^9\d{8}$/.test(v), msg: 'Debe tener 9 dígitos y empezar con 9.' }
};
let idTipo = 'correo';
const reglaId = () => idTipo === 'correo'
  ? { ok: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), msg: 'Escribe un correo válido, por ejemplo nombre@correo.com.' }
  : { ok: v => /^\d{8}$/.test(v), msg: 'El DNI tiene 8 dígitos.' };
const reglaPass = { ok: v => v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v), msg: 'Mínimo 8 caracteres, con letras y números.' };

function marcar(input, hintEl, ok, msg, vacio) {
  input.classList.toggle('bad', !ok && !vacio);
  input.classList.toggle('good', ok);
  if (hintEl) { hintEl.textContent = ok ? '✓ Correcto' : (vacio ? hintEl.dataset.def || '' : msg); hintEl.className = 'hint ' + (ok ? 'good' : (vacio ? '' : 'bad')); }
}
['nombre', 'apellidos', 'celular'].forEach(id => {
  $(id).addEventListener('input', () => {
    if (id === 'celular') $(id).value = $(id).value.replace(/\D/g, '').slice(0, 9);
    const v = $(id).value;
    marcar($(id), $(id).closest('.field').querySelector('.hint'), reglas[id].ok(v), reglas[id].msg, v === '');
  });
});
$('idValor').addEventListener('input', () => {
  if (idTipo === 'dni') $('idValor').value = $('idValor').value.replace(/\D/g, '').slice(0, 8);
  const v = $('idValor').value, r = reglaId(); marcar($('idValor'), $('idHint'), r.ok(v), r.msg, v === '');
});
function setTipo(t) {
  idTipo = t;
  $('tipoCorreo').classList.toggle('active', t === 'correo'); $('tipoDni').classList.toggle('active', t === 'dni');
  $('tipoCorreo').setAttribute('aria-selected', t === 'correo'); $('tipoDni').setAttribute('aria-selected', t === 'dni');
  const i = $('idValor'); i.value = ''; i.classList.remove('good', 'bad');
  i.placeholder = t === 'correo' ? 'tucorreo@ejemplo.com' : '8 dígitos (usa uno de prueba)';
  i.inputMode = t === 'correo' ? 'email' : 'numeric'; i.maxLength = t === 'correo' ? 120 : 8;
  $('idHint').textContent = t === 'dni' ? 'Con DNI no podremos enviarte el correo con la información.' : ''; $('idHint').className = 'hint';
}
$('tipoCorreo').addEventListener('click', () => setTipo('correo'));
$('tipoDni').addEventListener('click', () => setTipo('dni'));
$('togglePass').addEventListener('click', () => {
  const p = $('pass'), ver = p.type === 'password'; p.type = ver ? 'text' : 'password';
  $('togglePass').setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Mostrar contraseña');
});
$('pass').addEventListener('input', () => {
  const v = $('pass').value; let pts = 0;
  if (v.length >= 8) pts++; if (v.length >= 12) pts++; if (/[a-z]/.test(v) && /[A-Z]/.test(v)) pts++; if (/\d/.test(v)) pts++; if (/[^A-Za-z0-9]/.test(v)) pts++;
  const nivel = v === '' ? 0 : Math.min(4, Math.max(1, pts));
  const bar = $('meterBar'); bar.style.width = (nivel * 25) + '%';
  bar.style.background = ['#e2e8f0', '#dc2626', '#f59e0b', '#2563eb', '#16a34a'][nivel];
  const ok = reglaPass.ok(v);
  marcar($('pass'), $('passHint'), ok, reglaPass.msg, v === '');
  if (ok) $('passHint').textContent = ['', '', 'Seguridad: media', 'Seguridad: buena', 'Seguridad: excelente'][nivel] || '✓ Correcto';
  if (v === '') $('passHint').textContent = 'Usa letras y números.';
});

// ----- paso 1: validar y enviar el código -----
$('formCuenta').addEventListener('submit', async (e) => {
  e.preventDefault();
  if ($('web').value) return; // trampa para bots
  const nombre = $('nombre').value.trim(), apellidos = $('apellidos').value.trim(), idv = $('idValor').value.trim();
  const checks = [
    ['nombre', reglas.nombre.ok(nombre)], ['apellidos', reglas.apellidos.ok(apellidos)],
    ['idValor', reglaId().ok(idv)], ['pass', reglaPass.ok($('pass').value)], ['celular', reglas.celular.ok($('celular').value)]
  ];
  checks.forEach(([id, ok]) => { if (!ok) $(id).classList.add('bad'); });
  const falla = checks.find(c => !c[1]);
  if (falla) { $(falla[0]).focus(); return nota('msgCuenta', 'Revisa los campos marcados en rojo.', 'warn'); }
  if (!$('consent').checked) return nota('msgCuenta', 'Para continuar, marca la autorización o elige "Ahora no".', 'warn');

  if (idTipo === 'dni') { // sin correo no hay código
    setCuenta({ nombre, apellidos, correo: '', fecha: new Date().toISOString() });
    $('pass').value = ''; $('celular').value = ''; $('idValor').value = '';
    renderCuenta();
    return avisoCuenta('Cuenta creada. Como te registraste con DNI, no enviamos correo.');
  }
  const espera = segundosEspera();
  if (espera) return nota('msgCuenta', 'Espera ' + espera + ' segundos antes de pedir otro código.', 'warn');

  const btn = $('btnEnviar'); btn.disabled = true; btn.textContent = 'Enviando código…';
  const codigo = generarCodigo();
  const res = await enviarCodigo(nombre + ' ' + apellidos, idv, codigo);
  btn.disabled = false; btn.textContent = 'Crear cuenta y recibir información';
  if (!res.ok) return nota('msgCuenta', res.motivo === 'no-config'
    ? 'Falta configurar el envío de correo en config.js.'
    : 'No pudimos enviar el código. Inténtalo de nuevo en unos minutos.', 'warn');

  pendiente = { nombre, apellidos, correo: idv, codigo, vence: Date.now() + MINUTOS_CODIGO * 60000, intentos: 0 };
  $('pass').value = ''; $('celular').value = '';
  hide($('formCuenta')); hide($('msgCuenta'));
  $('verifTexto').textContent = 'Enviamos un código a ' + idv + '. Vence en ' + MINUTOS_CODIGO + ' minutos; revisa también el spam.';
  $('formVerif').reset(); hide($('msgVerif'));
  show($('formVerif')); $('codigo').focus();
});

// ----- paso 2: verificar el código y recién crear la cuenta -----
$('codigo').addEventListener('input', () => { $('codigo').value = $('codigo').value.replace(/\D/g, '').slice(0, 6); });
$('formVerif').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!pendiente) return;
  if (Date.now() > pendiente.vence) return nota('msgVerif', 'El código venció. Pulsa "Reenviar código".', 'warn');
  if (pendiente.intentos >= MAX_INTENTOS) return nota('msgVerif', 'Demasiados intentos. Pulsa "Reenviar código".', 'warn');
  if ($('codigo').value !== pendiente.codigo) {
    pendiente.intentos++;
    return nota('msgVerif', 'Código incorrecto. Te quedan ' + (MAX_INTENTOS - pendiente.intentos) + ' intentos.', 'warn');
  }
  const { nombre, apellidos, correo } = pendiente;
  setCuenta({ nombre, apellidos, correo, fecha: new Date().toISOString() });
  cancelarVerificacion();
  renderCuenta();
  avisoCuenta('Correo verificado. Enviando la información de la tarjeta…');
  const res = await enviarBienvenida(nombre + ' ' + apellidos, correo);
  avisoCuenta(res.ok
    ? 'Correo verificado y cuenta creada. Te enviamos la información de la tarjeta.'
    : 'Cuenta creada, pero no pudimos enviar la información de la tarjeta.');
});
$('btnReenviar').addEventListener('click', async () => {
  if (!pendiente) return;
  const espera = segundosEspera();
  if (espera) return nota('msgVerif', 'Espera ' + espera + ' segundos para reenviar.', 'warn');
  const btn = $('btnReenviar'); btn.disabled = true;
  const datos = pendiente, codigo = generarCodigo();
  const res = await enviarCodigo(datos.nombre + ' ' + datos.apellidos, datos.correo, codigo);
  btn.disabled = false;
  if (!res.ok) return nota('msgVerif', 'No pudimos reenviar el código.', 'warn');
  Object.assign(datos, { codigo, vence: Date.now() + MINUTOS_CODIGO * 60000, intentos: 0 });
  nota('msgVerif', 'Te enviamos un código nuevo. El anterior ya no sirve.', 'ok');
});
$('btnCambiar').addEventListener('click', () => { cancelarVerificacion(); show($('formCuenta')); $('idValor').focus(); });
renderCuenta();

// ===== PEDIDOS (datos de ejemplo) =====
const pasos = ['Pedido confirmado', 'Stock verificado', 'Preparando', 'En camino', 'Entregado'];
const pedidos = {
  'RP-204518': { paso: 3, eta: 'Hoy, 18:00 – 20:00', detalle: ['Polo básico M', 'Jeans slim 32'], nota: 'El repartidor está a 12 min de tu dirección.' },
  'RP-300112': { paso: 2, eta: 'Mañana, 10:00 – 13:00', detalle: ['Cafetera programable'], nota: 'Estamos preparando tu pedido en tienda.' },
  'RP-100777': { paso: 4, eta: 'Entregado ayer, 17:42', detalle: ['Zapatillas urbanas 41'], nota: 'Prueba de entrega: firma digital registrada.' }
};
$('formPedido').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('numPedido').value.trim().toUpperCase();
  const box = $('pedidoRes');
  show(box);
  const p = pedidos[code];
  if (!p) {
    box.innerHTML = '<span class="status s-rojo">No encontrado</span><p class="muted" style="margin-top:10px">No encontramos el pedido <strong>' + escapeHtml(code || '—') + '</strong>. Revisa el número o prueba con <code>RP-204518</code>.</p>';
    return;
  }
  const tl = pasos.map((s, i) => '<li class="' + (i <= p.paso ? 'on' : '') + (i === p.paso ? ' now' : '') + '">' + s + (i === p.paso ? '<small>Estado actual</small>' : '') + '</li>').join('');
  box.innerHTML =
    '<div class="res-h"><h3>Pedido ' + code + '</h3><span class="status s-azul">' + pasos[p.paso] + '</span></div>' +
    '<div class="eta"><svg class="ic"><use href="#i-clock"/></svg><div><small>Entrega estimada por IA</small><strong>' + p.eta + '</strong></div></div>' +
    '<p><strong>Productos:</strong> ' + p.detalle.join(', ') + '</p>' +
    '<p class="muted">' + p.nota + '</p><ol class="tl">' + tl + '</ol>' +
    '<p class="mini">Datos de ejemplo. No necesitas llamar al call center: aquí ves cada etapa.</p>';
});

// ===== STOCK =====
const G = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:';
const productos = [
  { n: 'Polo básico M', cat: 'Polos y camisas', q: 3, precio: 39.90, foto: G + 'ANd9GcTL8IfydZjrla1ZuhA1k6vgC_YNNvDxFLpLTF0RkNFj_g&s=10' },
  { n: 'Camisa celeste L', cat: 'Polos y camisas', q: 14, precio: 89.90, foto: G + 'ANd9GcTYEtEWRLLiY7Vp4KKcfZjhlVZhedNuq2sSnpfwfvcEWg&s=10' },
  { n: 'Jeans slim 32', cat: 'Pantalones', q: 41, precio: 119.90, foto: G + 'ANd9GcSBVgxbKnjt5QsYT-Ar4QTOEx5Y6Fmwt0-RON3ScbCDZQ&s=10' },
  { n: 'Zapatillas 42', cat: 'Calzado', q: 0, precio: 249.90, foto: G + 'ANd9GcQ3sPM1-T8OjwYB39MaYqzpkKJwVe5b09Tj-9mYFn_PKA&s=10' },
  { n: 'Zapatos de vestir 41', cat: 'Calzado', q: 6, precio: 189.90, foto: G + 'ANd9GcS7XF2h0UMu-boUCYlkttsoIxRavxaHAv-tCOCMpdVlZQ&s=10' },
  { n: 'Casaca denim', cat: 'Abrigos', q: 4, precio: 159.90, foto: G + 'ANd9GcSrbUgoERCSYQQNTeRd_6AEeUh3AegoYf8AYLrgzQ34Cw&s=10' },
  { n: 'Vestido de verano', cat: 'Vestidos', q: 22, precio: 99.90, foto: G + 'ANd9GcSgeCI0oMAB7k1eeQI9R4ud0atH9z1lA-idq8FyF1zHRQ&s=10' },
  { n: 'Polera con capucha', cat: 'Abrigos', q: 9, precio: 129.90, foto: G + 'ANd9GcToigNqI8P5BZQvG9KfGoaG5ODZUObYC5LfNAOGtYuMsA&s=10' }
];
function estado(q) {
  if (q === 0) return { cls: 's-rojo', txt: 'Agotado' };
  if (q <= 5) return { cls: 's-amarillo', txt: 'Quedan ' + q };
  return { cls: 's-verde', txt: 'Disponible · ' + q };
}
function imagenProducto(p) {
  const wrap = document.createElement('div');
  wrap.className = 'pimg';
  const img = new Image();
  img.alt = p.n; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer';
  img.onerror = () => { const t = document.createElement('div'); t.className = 'fb'; t.textContent = p.n; img.replaceWith(t); };
  img.src = p.foto;
  wrap.appendChild(img);
  return wrap;
}
const grid = $('prodGrid');
const cats = ['Todo', ...new Set(productos.map(p => p.cat))];
let catActual = 'Todo', selActual = null;
function renderChips() {
  $('catChips').innerHTML = '';
  cats.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cat' + (c === catActual ? ' active' : ''); b.textContent = c; b.setAttribute('role', 'tab');
    b.addEventListener('click', () => { catActual = c; renderChips(); renderGrid(); });
    $('catChips').appendChild(b);
  });
}
function renderGrid() {
  grid.innerHTML = '';
  productos.forEach((p, i) => {
    if (catActual !== 'Todo' && p.cat !== catActual) return;
    const e = estado(p.q);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'prod' + (selActual === i ? ' sel' : ''); b.dataset.i = i;
    b.appendChild(imagenProducto(p));
    const badge = document.createElement('span');
    badge.className = 'status badge ' + e.cls; badge.textContent = e.txt;
    b.firstChild.appendChild(badge);
    const body = document.createElement('div');
    body.className = 'pbody';
    body.innerHTML = '<span class="cat-l">' + p.cat + '</span><b>' + p.n + '</b><span class="price">S/ ' + p.precio.toFixed(2) + '</span>';
    b.appendChild(body);
    b.addEventListener('click', () => selectProd(i, b));
    grid.appendChild(b);
  });
}
renderChips(); renderGrid();
let timerId = null;
function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }
function selectProd(i, btn) {
  stopTimer(); selActual = i;
  document.querySelectorAll('.prod').forEach(x => x.classList.remove('sel'));
  btn.classList.add('sel');
  const p = productos[i], e = estado(p.q), box = $('stockRes');
  show(box);
  const extra = p.q === 0
    ? '<p class="muted">No hay unidades disponibles ahora. No te cobraremos por algo que no tenemos.</p>'
    : '<button class="btn btn-primary small" id="btnReserva" type="button">Reservar 10 minutos</button>';
  box.innerHTML = '<div class="detail"><div class="detail-img" id="detailImg"></div><div class="detail-t"><div class="res-h"><h3>' + p.n + '</h3><span class="status ' + e.cls + '">' + e.txt + '</span></div><p class="price big">S/ ' + p.precio.toFixed(2) + '</p><p class="mini">Stock verificado ahora (dato de ejemplo).</p><div id="reservaZona" style="margin-top:14px">' + extra + '</div></div></div>';
  $('detailImg').appendChild(imagenProducto(p));
  const r = $('btnReserva');
  if (r) r.addEventListener('click', startReserva);
}
function startReserva() {
  let left = 600;
  const zona = $('reservaZona');
  zona.innerHTML = '<p><strong>Reserva temporal de 1 unidad</strong></p><div class="timer" id="timer">10:00</div><p class="mini">Completa el pago antes de que expire.</p><button class="btn btn-ghost small" id="btnCancelar" type="button">Cancelar reserva</button>';
  const t = $('timer');
  timerId = setInterval(() => {
    left--;
    t.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
    if (left <= 0) { stopTimer(); zona.innerHTML = '<p class="note warn">La reserva expiró. Puedes volver a reservar si aún hay stock.</p>'; }
  }, 1000);
  $('btnCancelar').addEventListener('click', () => { stopTimer(); zona.innerHTML = '<p class="note ok">Reserva cancelada. La unidad volvió al stock.</p>'; });
}

// ===== ASISTENTE (respuestas por reglas, de ejemplo) =====
const log = $('chatLog');
function addMsg(text, who) {
  const d = document.createElement('div');
  d.className = 'msg ' + who; d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight;
}
const faq = [
  { k: ['beneficio', 'ventaja', 'descuento'], a: 'La tarjeta ofrece descuentos y promociones para socios. En la sección "Tarjeta" puedes simular tu ahorro. Es información de ejemplo para este proyecto.' },
  { k: ['afili', 'solicit', 'requisito', 'quiero la tarjeta', 'tarjeta'], a: 'Puedes afiliarte cuando tú decidas: en la sección "Tarjeta" pulsa "Crear mi cuenta". Nadie te va a llamar sin tu permiso.' },
  { k: ['presion', 'promotor', 'vendedor', 'insist', 'moles'], a: 'Justo por eso existe este QR: te informas por tu cuenta. El promotor solo te atiende si tú lo pides.' },
  { k: ['dato', 'privacidad', 'segur'], a: 'Tus datos solo se usan con tu autorización: si creas una cuenta, tu nombre y correo se guardan en tu navegador y se usan para enviarte la información. Puedes borrarlos cuando quieras.' },
  { k: ['pedido', 'estado', 'donde', 'dónde', 'llega', 'entrega'], a: 'Ve a la sección "Mi pedido" y escribe tu número (por ejemplo RP-204518). Verás cada etapa y una hora estimada de entrega.' },
  { k: ['stock', 'disponible', 'quedan', 'agotado', 'talla'], a: 'En la sección "Stock" eliges el producto y ves si hay unidades: verde (disponible), amarillo (pocas) o rojo (agotado).' },
  { k: ['reserva', 'reservar'], a: 'Si hay unidades, puedes reservarlas 10 minutos mientras completas el pago.' },
  { k: ['cancel', 'reclamo', 'call center', 'llamar'], a: 'Si un producto no tiene stock real te lo mostramos antes de pagar, para evitar cancelaciones. Y con el estado paso a paso no necesitas llamar al call center.' }
];
function responder(q) {
  const t = q.toLowerCase();
  const hit = faq.find(f => f.k.some(w => t.includes(w)));
  return hit ? hit.a : 'No estoy seguro de eso. Puedo ayudarte con: beneficios de la tarjeta, estado de tu pedido, stock y reservas, o privacidad de tus datos.';
}
function ask(q) { addMsg(q, 'me'); setTimeout(() => addMsg(responder(q), 'bot'), 350); }
addMsg('¡Hola! Soy el asistente. ¿En qué te ayudo?', 'bot');
['¿Qué beneficios tiene la tarjeta?', '¿Cómo veo mi pedido?', '¿Hay stock?', '¿Usan mis datos?'].forEach(q => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = q; b.addEventListener('click', () => ask(q)); $('chips').appendChild(b);
});
$('chatForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('chatInput').value.trim(); if (!v) return; $('chatInput').value = ''; ask(v); });

// ===== ENCUESTA (solo local) =====
$('formEncuesta').addEventListener('submit', (e) => {
  e.preventDefault();
  const msg = $('msgEncuesta'); show(msg);
  const f = new FormData(e.target);
  if (['q1', 'q2', 'q3', 'q4'].some(q => !f.get(q))) { msg.className = 'note warn'; msg.textContent = 'Responde las 4 preguntas para continuar.'; return; }
  msg.className = 'note ok';
  const resp = { q1: f.get('q1'), q2: f.get('q2'), q3: f.get('q3'), q4: f.get('q4'), comentario: $('comentario').value.trim(), fecha: new Date().toISOString() };
  try { const prev = JSON.parse(localStorage.getItem('respuestas_ripley') || '[]'); prev.push(resp); localStorage.setItem('respuestas_ripley', JSON.stringify(prev)); } catch (_) {}
  msg.textContent = '¡Gracias por tu opinión! (Prototipo: tus respuestas quedan solo en este navegador.)';
  e.target.reset();
});

function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ===== Navegación, scroll y animaciones =====
const menuBtn = $('menuBtn'), nav = $('nav'), topbar = $('top');
menuBtn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); menuBtn.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); }));
window.addEventListener('scroll', () => topbar.classList.toggle('scrolled', window.scrollY > 8), { passive: true });

if ('IntersectionObserver' in window) {
  // aparición suave
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  // sección activa en el menú
  const links = [...nav.querySelectorAll('a')];
  const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const so = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => so.observe(s));
} else {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
}