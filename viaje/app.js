(function () {
  'use strict';

  const STORAGE_KEY = 'viajeBuzios.sesion';

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function sinSync() {
    return !APPS_SCRIPT_URL;
  }

  // ---------- Formato de miles en los campos de monto ----------

  function formatearMiles(numeroOtexto) {
    const str = String(numeroOtexto == null ? '' : numeroOtexto);
    const partes = str.split('.');
    const entero = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return partes.length > 1 && partes[1] !== '' ? entero + ',' + partes[1] : entero;
  }

  function limpiarMonto(texto) {
    return String(texto == null ? '' : texto).replace(/\./g, '').replace(',', '.');
  }

  function activarFormatoMiles(input) {
    input.addEventListener('input', function () {
      let valor = input.value.replace(/[^\d,]/g, '');
      const posComa = valor.indexOf(',');
      if (posComa !== -1) {
        valor = valor.slice(0, posComa + 1) + valor.slice(posComa + 1).replace(/,/g, '');
      }
      const partes = valor.split(',');
      let entero = partes[0].replace(/^0+(?=\d)/, '');
      entero = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      input.value = partes.length > 1 ? entero + ',' + partes[1].slice(0, 2) : entero;
    });
  }

  function apiGet(accion) {
    if (sinSync()) return Promise.resolve(null);
    return fetch(APPS_SCRIPT_URL + '?action=' + encodeURIComponent(accion))
      .then(function (r) { return r.json(); })
      .catch(function () { return { error: 'No se pudo conectar. Revisá tu conexión e intentá de nuevo.' }; });
  }

  function apiPost(payload) {
    if (sinSync()) return Promise.resolve({ error: 'sync_no_configurado' });
    return fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    }).then(function (r) { return r.json(); })
      .catch(function () { return { error: 'No se pudo conectar. Revisá tu conexión e intentá de nuevo.' }; });
  }

  // ---------- Login ----------

  function sesionActual() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch (e) {
      return null;
    }
  }

  function guardarSesion(nombre) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ nombre: nombre }));
    } catch (e) {
      // Modo privado/incógnito u otro bloqueo de almacenamiento: seguimos
      // igual, solo que no va a recordar la sesión en el próximo ingreso.
    }
  }

  function borrarSesion() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // Nada que limpiar si el almacenamiento está bloqueado.
    }
  }

  function iniciarLogin() {
    const select = document.getElementById('loginNombre');
    select.innerHTML = GRUPO.map(function (n) { return '<option value="' + escapeHtml(n) + '">' + escapeHtml(n) + '</option>'; }).join('');

    document.getElementById('formLogin').addEventListener('submit', function (e) {
      e.preventDefault();
      const nombre = select.value;
      const contrasena = document.getElementById('loginContrasena').value;
      const error = document.getElementById('loginError');
      if (contrasena !== CONTRASENA) {
        error.hidden = false;
        return;
      }
      error.hidden = true;
      guardarSesion(nombre);
      location.href = 'app.html';
    });

    const campoContrasena = document.getElementById('loginContrasena');
    const botonVerContrasena = document.getElementById('btnVerContrasena');
    const iconoAbierto = botonVerContrasena.querySelector('.icono-ojo-abierto');
    const iconoCerrado = botonVerContrasena.querySelector('.icono-ojo-cerrado');
    botonVerContrasena.addEventListener('click', function () {
      const verla = campoContrasena.type === 'password';
      campoContrasena.type = verla ? 'text' : 'password';
      iconoAbierto.classList.toggle('oculto', verla);
      iconoCerrado.classList.toggle('oculto', !verla);
      botonVerContrasena.setAttribute('aria-label', verla ? 'Ocultar contraseña' : 'Mostrar contraseña');
    });
  }

  function iniciarApp() {
    const sesion = sesionActual();
    if (!sesion || !sesion.nombre || GRUPO.indexOf(sesion.nombre) === -1) {
      location.href = 'index.html';
      return;
    }
    window.YO = sesion.nombre;
    document.getElementById('saludoUsuario').textContent = 'Hola, ' + sesion.nombre;
    document.getElementById('btnSalir').addEventListener('click', function () {
      borrarSesion();
      location.href = 'index.html';
    });
    iniciarTabs();
    arrancarApp();
  }

  function iniciarTabs() {
    const botones = Array.prototype.slice.call(document.querySelectorAll('.tab-item'));
    botones.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activarTab(btn.getAttribute('data-tab'));
      });
    });
    activarTab(botones[0].getAttribute('data-tab'));
  }

  function activarTab(tab) {
    document.querySelectorAll('.pagina').forEach(function (sec) {
      sec.classList.toggle('activa', sec.id === tab);
    });
    document.querySelectorAll('.tab-item').forEach(function (b) {
      b.classList.toggle('activo', b.getAttribute('data-tab') === tab);
    });
    window.scrollTo(0, 0);
  }

  // ---------- Resumen ----------

  function renderResumen() {
    const vuelosHtml = VUELOS.map(function (v) {
      return (
        '<div class="card">' +
        '<div class="card-label">' + escapeHtml(v.tramo) + ' · ' + escapeHtml(v.fecha) + '</div>' +
        '<p><strong>' + escapeHtml(v.aerolinea) + '</strong></p>' +
        '<div class="flight-route">' +
        '<div><strong>' + escapeHtml(v.salida.hora) + '</strong><span>' + escapeHtml(v.salida.aeropuerto) + '</span><small>' + escapeHtml(v.salida.ciudad) + '</small></div>' +
        '<div class="flight-arrow">→</div>' +
        '<div><strong>' + escapeHtml(v.llegada.hora) + '</strong><span>' + escapeHtml(v.llegada.aeropuerto) + '</span><small>' + escapeHtml(v.llegada.ciudad) + '</small></div>' +
        '</div></div>'
      );
    }).join('');
    document.getElementById('vuelos-lista').innerHTML = vuelosHtml;

    const airbnbCostos = AIRBNB.costos.map(function (c) {
      return '<tr><td>' + escapeHtml(c.label) + '</td><td>' + escapeHtml(c.total) + (c.porPersona ? ' <span class="muted">(' + escapeHtml(c.porPersona) + ' c/u)</span>' : '') + '</td></tr>';
    }).join('');
    document.getElementById('airbnb-card').innerHTML =
      '<div class="direccion-row"><span class="info-label">Dirección</span><p>' + escapeHtml(AIRBNB.direccion) + '</p></div>' +
      '<div class="checkinout-grid">' +
      '<div class="checkinout-item"><span class="info-label">Check-in</span><strong>' + escapeHtml(AIRBNB.checkin.fecha) + '</strong><span class="checkinout-hora">' + escapeHtml(AIRBNB.checkin.hora) + ' hs</span></div>' +
      '<div class="checkinout-item"><span class="info-label">Check-out</span><strong>' + escapeHtml(AIRBNB.checkout.fecha) + '</strong><span class="checkinout-hora">' + escapeHtml(AIRBNB.checkout.hora) + ' hs</span></div>' +
      '</div>' +
      '<a href="' + escapeHtml(AIRBNB.link) + '" target="_blank" rel="noopener" class="btn-secondary">Ver reserva en Airbnb</a>' +
      '<table class="cost-table">' + airbnbCostos + '</table>';

    const trasladoCostos = TRASLADO.costos.map(function (c) {
      return '<tr><td>' + escapeHtml(c.label) + '</td><td>' + escapeHtml(c.total) + (c.porPersona ? ' <span class="muted">(' + escapeHtml(c.porPersona) + ' c/u)</span>' : '') + '</td></tr>';
    }).join('');
    document.getElementById('traslado-card').innerHTML =
      '<p>' + escapeHtml(TRASLADO.proveedor) + '</p>' +
      '<table class="cost-table">' + trasladoCostos + '</table>';
  }

  // ---------- Mapa / Música ----------

  function renderMapaYMusica() {
    document.getElementById('mapaIframe').src =
      'https://www.google.com/maps?q=' + encodeURIComponent(MAPA_QUERY) + '&output=embed';
    document.getElementById('btnComoLlegar').href =
      'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(MAPA_QUERY);
    const botonUber = document.getElementById('btnUber');
    const textoUberOriginal = botonUber.textContent;
    botonUber.addEventListener('click', function () {
      function abrirUber() {
        window.open('https://m.uber.com/ul/?action=setPickup&pickup=my_location', '_blank');
      }
      function avisarCopiado() {
        botonUber.textContent = 'Dirección copiada ✓ (pegala en Uber)';
        setTimeout(function () { botonUber.textContent = textoUberOriginal; }, 3500);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(MAPA_QUERY).then(avisarCopiado).catch(function () {});
      }
      abrirUber();
    });
    document.getElementById('spotifyIframe').src =
      'https://open.spotify.com/embed/playlist/' + encodeURIComponent(SPOTIFY_PLAYLIST_ID) + '?utm_source=generator';
    document.getElementById('spotifyIframe').height = 352;
  }

  // ---------- Comidas ----------

  function inicializarFormularioComida() {
    document.getElementById('form-comida').addEventListener('submit', function (e) {
      e.preventDefault();
      const nombre = document.getElementById('com-nombre').value;
      const nota = document.getElementById('com-nota').value;
      const ingredientes = document.getElementById('com-ingredientes').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      apiPost({
        action: 'agregar_comida', nombre: nombre, nota: nota, ingredientes: ingredientes, actualizado_por: window.YO,
      }).then(function (res) {
        if (res && res.ok) {
          document.getElementById('form-comida').reset();
          cargarComidas();
        } else {
          alert((res && res.error) || 'No se pudo agregar la comida.');
        }
      });
    });
  }

  function cargarComidas() {
    const cont = document.getElementById('comidas-lista');
    if (sinSync()) {
      cont.innerHTML = '<p class="muted">La sincronización de comidas todavía no está configurada.</p>';
      return;
    }
    cont.innerHTML = '<p class="muted">Cargando…</p>';
    apiGet('comidas').then(function (data) {
      if (!data || !data.comidas) {
        cont.innerHTML = '<p class="error">No se pudieron cargar las comidas.</p>';
        return;
      }

      cont.innerHTML = data.comidas.map(function (c) {
        return (
          '<details class="comida-item" data-id="' + c.id + '">' +
          '<summary><span>' + escapeHtml(c.nombre) + '</span><span class="comida-nota">' + escapeHtml(c.nota) + '</span></summary>' +
          '<ul>' + c.ingredientes.map(function (i) { return '<li>' + escapeHtml(i) + '</li>'; }).join('') + '</ul>' +
          '<div class="comida-acciones">' +
          '<button type="button" class="btn-editar-comida">Editar</button>' +
          '<button type="button" class="btn-borrar-comida">Borrar</button>' +
          '</div></details>'
        );
      }).join('');

      cont.querySelectorAll('.btn-borrar-comida').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (!confirm('¿Borrar esta comida?')) return;
          const id = btn.closest('.comida-item').getAttribute('data-id');
          apiPost({ action: 'borrar_comida', id: Number(id) }).then(function (res) {
            if (res && res.ok) cargarComidas();
            else alert((res && res.error) || 'No se pudo borrar.');
          });
        });
      });

      cont.querySelectorAll('.btn-editar-comida').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const item = btn.closest('.comida-item');
          const id = item.getAttribute('data-id');
          const c = data.comidas.find(function (x) { return String(x.id) === String(id); });

          item.open = true;
          item.innerHTML =
            '<summary>Editando: ' + escapeHtml(c.nombre) + '</summary>' +
            '<div class="comida-edit-form">' +
            '<input type="text" class="comida-edit-nombre" placeholder="Nombre" value="' + escapeHtml(c.nombre) + '">' +
            '<input type="text" class="comida-edit-nota" placeholder="Nota" value="' + escapeHtml(c.nota) + '">' +
            '<textarea class="comida-edit-ingredientes" rows="5" placeholder="Un ingrediente por línea">' + escapeHtml(c.ingredientes.join('\n')) + '</textarea>' +
            '<div class="dia-footer">' +
            '<button type="button" class="btn-guardar-dia btn-guardar-comida">Guardar</button>' +
            '<button type="button" class="link-muted btn-cancelar-comida" style="background:none;border:none;cursor:pointer;font:inherit;">Cancelar</button>' +
            '</div></div>';

          item.querySelector('.btn-cancelar-comida').addEventListener('click', cargarComidas);
          item.querySelector('.btn-guardar-comida').addEventListener('click', function () {
            const nombre = item.querySelector('.comida-edit-nombre').value;
            const nota = item.querySelector('.comida-edit-nota').value;
            const ingredientes = item.querySelector('.comida-edit-ingredientes').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
            apiPost({
              action: 'editar_comida', id: Number(id), nombre: nombre, nota: nota, ingredientes: ingredientes, actualizado_por: window.YO,
            }).then(function (res) {
              if (res && res.ok) cargarComidas();
              else alert((res && res.error) || 'No se pudo guardar.');
            });
          });
        });
      });
    });
  }

  // ---------- Itinerario ----------

  function cargarItinerario() {
    const cont = document.getElementById('itinerario-lista');
    if (sinSync()) {
      cont.innerHTML = '<p class="muted">La sincronización del itinerario todavía no está configurada.</p>';
      return;
    }
    cont.innerHTML = '<p class="muted">Cargando…</p>';
    apiGet('itinerario').then(function (data) {
      if (!data || !data.dias) {
        cont.innerHTML = '<p class="error">No se pudo cargar el itinerario.</p>';
        return;
      }
      const ultimaFecha = data.dias.length ? data.dias[data.dias.length - 1].fecha : null;

      cont.innerHTML = data.dias.map(function (dia) {
        const fechaLegible = new Date(dia.fecha + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
        const esUltimoDia = dia.fecha === ultimaFecha;
        return (
          '<div class="dia-card" data-fecha="' + escapeHtml(dia.fecha) + '">' +
          '<div class="dia-fecha">' + escapeHtml(fechaLegible) + '</div>' +
          '<input type="text" class="dia-titulo" placeholder="Título del día (ej: Playa Geribá)" value="' + escapeHtml(dia.titulo) + '">' +
          '<textarea class="dia-desc" rows="2" placeholder="Notas, plan, horarios...">' + escapeHtml(dia.descripcion) + '</textarea>' +
          (esUltimoDia ? '' :
            '<div class="noche-grupo">' +
            '<div class="noche-titulo">Noche</div>' +
            '<input type="text" class="noche-fiesta" placeholder="¿A qué fiesta/evento ir?" value="' + escapeHtml(dia.noche_fiesta) + '">' +
            '<div class="noche-fila">' +
            '<input type="text" class="noche-costo" placeholder="Costo" value="' + escapeHtml(dia.noche_costo) + '">' +
            '<input type="text" class="noche-lugar" placeholder="Dónde es" value="' + escapeHtml(dia.noche_lugar) + '">' +
            '</div></div>'
          ) +
          '<div class="dia-footer">' +
          '<button type="button" class="btn-guardar-dia">Guardar</button>' +
          '<span class="dia-guardado" hidden>Guardado ✓</span>' +
          '</div></div>'
        );
      }).join('');

      cont.querySelectorAll('.dia-card').forEach(function (card) {
        card.querySelector('.btn-guardar-dia').addEventListener('click', function () {
          const fecha = card.getAttribute('data-fecha');
          const titulo = card.querySelector('.dia-titulo').value;
          const descripcion = card.querySelector('.dia-desc').value;
          const campoFiesta = card.querySelector('.noche-fiesta');
          const campoCosto = card.querySelector('.noche-costo');
          const campoLugar = card.querySelector('.noche-lugar');
          apiPost({
            action: 'actualizar_dia', fecha: fecha, titulo: titulo, descripcion: descripcion,
            noche_fiesta: campoFiesta ? campoFiesta.value : '',
            noche_costo: campoCosto ? campoCosto.value : '',
            noche_lugar: campoLugar ? campoLugar.value : '',
            nombre: window.YO,
          }).then(function (res) {
            const aviso = card.querySelector('.dia-guardado');
            if (res && res.ok) {
              aviso.hidden = false;
              setTimeout(function () { aviso.hidden = true; }, 2000);
            }
          });
        });
      });
    });
  }

  // ---------- Gastos ----------

  function inicializarFormularioGasto() {
    const selectPagado = document.getElementById('g-pagado-por');
    selectPagado.innerHTML = GRUPO.map(function (n) { return '<option value="' + escapeHtml(n) + '"' + (n === window.YO ? ' selected' : '') + '>' + escapeHtml(n) + '</option>'; }).join('');

    const cont = document.getElementById('g-participantes');
    cont.innerHTML = GRUPO.map(function (n) {
      return (
        '<label class="checkbox-item"><input type="checkbox" value="' + escapeHtml(n) + '" checked> ' + escapeHtml(n) + '</label>'
      );
    }).join('');

    activarFormatoMiles(document.getElementById('g-monto'));

    document.getElementById('form-gasto').addEventListener('submit', function (e) {
      e.preventDefault();
      const descripcion = document.getElementById('g-descripcion').value;
      const monto = limpiarMonto(document.getElementById('g-monto').value);
      const moneda = document.getElementById('g-moneda').value;
      const pagadoPor = selectPagado.value;
      const participantes = Array.prototype.slice.call(cont.querySelectorAll('input:checked')).map(function (i) { return i.value; });

      apiPost({
        action: 'agregar_gasto',
        descripcion: descripcion,
        monto: monto,
        moneda: moneda,
        pagado_por: pagadoPor,
        participantes: participantes,
      }).then(function (res) {
        if (res && res.ok) {
          document.getElementById('form-gasto').reset();
          cargarGastos();
        } else {
          alert((res && res.error) || 'No se pudo agregar el gasto.');
        }
      });
    });
  }

  // El símbolo $ lo usamos solo para pesos argentinos. En dólares y reales
  // ponemos el número seguido de la abreviación (USD / BRL), para que no se
  // confundan las tres monedas entre sí.
  const FORMATEADOR_ARS = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
  const FORMATEADOR_NUMERO = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
  function formatMonto(monto, moneda) {
    if (moneda === 'ARS') return FORMATEADOR_ARS.format(monto);
    if (moneda === 'USD') return FORMATEADOR_NUMERO.format(monto) + ' USD';
    if (moneda === 'BRL') return FORMATEADOR_NUMERO.format(monto) + ' BRL';
    return moneda + ' ' + monto;
  }

  function cargarGastos() {
    const lista = document.getElementById('lista-gastos');
    const liquidacionDiv = document.getElementById('liquidacion');
    if (sinSync()) {
      lista.innerHTML = '';
      liquidacionDiv.innerHTML = '<p class="muted">La sincronización de gastos todavía no está configurada.</p>';
      return;
    }
    apiGet('gastos').then(function (data) {
      if (!data || !data.gastos) {
        lista.innerHTML = '<p class="error">No se pudieron cargar los gastos.</p>';
        return;
      }

      lista.innerHTML = data.gastos.map(function (g) {
        return (
          '<div class="gasto-item" data-id="' + g.id + '" data-descripcion="' + escapeHtml(g.descripcion) + '" data-monto="' + g.monto + '" data-moneda="' + escapeHtml(g.moneda) + '" data-participantes="' + escapeHtml(g.participantes.join(',')) + '">' +
          '<div><strong class="gasto-desc-texto">' + escapeHtml(g.descripcion) + '</strong><br>' +
          '<span class="muted">Pagó ' + escapeHtml(g.pagado_por) + ' · entre ' + g.participantes.length + ' personas</span></div>' +
          '<div class="gasto-monto">' + formatMonto(g.monto, g.moneda) +
          ' <button type="button" class="btn-editar-gasto" title="Editar">✎</button>' +
          ' <button type="button" class="btn-borrar-gasto" title="Borrar">✕</button>' +
          '</div></div>'
        );
      }).join('');

      lista.querySelectorAll('.btn-borrar-gasto').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (!confirm('¿Borrar este gasto?')) return;
          const id = btn.closest('.gasto-item').getAttribute('data-id');
          apiPost({ action: 'borrar_gasto', id: Number(id), nombre: window.YO }).then(function (res) {
            if (res && res.ok) cargarGastos();
            else alert((res && res.error) || 'No se pudo borrar.');
          });
        });
      });

      lista.querySelectorAll('.btn-editar-gasto').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const item = btn.closest('.gasto-item');
          const id = item.getAttribute('data-id');
          const descripcionActual = item.getAttribute('data-descripcion');
          const montoActual = item.getAttribute('data-monto');
          const monedaActual = item.getAttribute('data-moneda');
          const participantesActuales = item.getAttribute('data-participantes').split(',').filter(Boolean);

          item.classList.add('editando');
          item.innerHTML =
            '<div class="gasto-edit-form">' +
            '<input type="text" class="edit-descripcion" value="' + escapeHtml(descripcionActual) + '">' +
            '<div class="form-row">' +
            '<input type="text" inputmode="decimal" class="edit-monto monto-field" value="' + escapeHtml(formatearMiles(montoActual)) + '">' +
            '<select class="edit-moneda moneda-field">' +
            '<option value="ARS"' + (monedaActual === 'ARS' ? ' selected' : '') + '>ARS</option>' +
            '<option value="BRL"' + (monedaActual === 'BRL' ? ' selected' : '') + '>BRL</option>' +
            '<option value="USD"' + (monedaActual === 'USD' ? ' selected' : '') + '>USD</option>' +
            '</select>' +
            '</div>' +
            '<div class="checkbox-grid edit-participantes">' +
            GRUPO.map(function (n) {
              return '<label class="checkbox-item"><input type="checkbox" value="' + escapeHtml(n) + '"' + (participantesActuales.indexOf(n) !== -1 ? ' checked' : '') + '> ' + escapeHtml(n) + '</label>';
            }).join('') +
            '</div>' +
            '<div class="dia-footer">' +
            '<button type="button" class="btn-guardar-dia btn-guardar-edicion-gasto">Guardar</button>' +
            '<button type="button" class="link-muted btn-cancelar-edicion-gasto" style="background:none;border:none;cursor:pointer;font:inherit;">Cancelar</button>' +
            '</div></div>';

          activarFormatoMiles(item.querySelector('.edit-monto'));
          item.querySelector('.btn-cancelar-edicion-gasto').addEventListener('click', cargarGastos);
          item.querySelector('.btn-guardar-edicion-gasto').addEventListener('click', function () {
            const nuevaDescripcion = item.querySelector('.edit-descripcion').value;
            const nuevoMonto = limpiarMonto(item.querySelector('.edit-monto').value);
            const nuevaMoneda = item.querySelector('.edit-moneda').value;
            const nuevosParticipantes = Array.prototype.slice.call(item.querySelectorAll('.edit-participantes input:checked')).map(function (i) { return i.value; });
            apiPost({
              action: 'editar_gasto', id: Number(id), nombre: window.YO,
              descripcion: nuevaDescripcion, monto: nuevoMonto, moneda: nuevaMoneda, participantes: nuevosParticipantes,
            }).then(function (res) {
              if (res && res.ok) cargarGastos();
              else alert((res && res.error) || 'No se pudo guardar.');
            });
          });
        });
      });

      const cotizacion = data.cotizacion || { usd_ars: 0, brl_ars: 0 };
      actualizarCamposCotizacion(cotizacion);

      const faltanUsd = !cotizacion.usd_ars && data.gastos.some(function (g) { return g.moneda === 'USD'; });
      const faltanBrl = !cotizacion.brl_ars && data.gastos.some(function (g) { return g.moneda === 'BRL'; });
      let avisoCotizacion = '';
      if (faltanUsd || faltanBrl) {
        avisoCotizacion = '<p class="error">Hay gastos en ' +
          [faltanUsd ? 'USD' : null, faltanBrl ? 'Reales' : null].filter(Boolean).join(' y ') +
          ' que todavía no entran en la liquidación: cargá la cotización de arriba.</p>';
      }

      const movs = (data.liquidacion && data.liquidacion.ARS) || [];
      if (movs.length === 0) {
        liquidacionDiv.innerHTML = avisoCotizacion + '<p class="muted">Todavía no hay nada para liquidar.</p>';
        return;
      }
      liquidacionDiv.innerHTML = avisoCotizacion + '<div class="card liquidacion-card"><h3>Quién le debe a quién (en pesos)</h3><ul>' +
        movs.map(function (m) { return '<li>' + escapeHtml(m.de) + ' → ' + escapeHtml(m.a) + ': ' + formatMonto(m.monto, 'ARS') + '</li>'; }).join('') +
        '</ul></div>';
    });
  }

  function actualizarCamposCotizacion(cotizacion) {
    const campoUsd = document.getElementById('cot-usd');
    const campoBrl = document.getElementById('cot-brl');
    if (document.activeElement !== campoUsd) campoUsd.value = cotizacion.usd_ars ? formatearMiles(cotizacion.usd_ars) : '';
    if (document.activeElement !== campoBrl) campoBrl.value = cotizacion.brl_ars ? formatearMiles(cotizacion.brl_ars) : '';
    const info = document.getElementById('cot-info');
    info.textContent = cotizacion.actualizado_por ? ('Última actualización: ' + cotizacion.actualizado_por) : 'Todavía nadie cargó la cotización.';
  }

  function iniciarCotizacion() {
    activarFormatoMiles(document.getElementById('cot-usd'));
    activarFormatoMiles(document.getElementById('cot-brl'));
    document.getElementById('form-cotizacion').addEventListener('submit', function (e) {
      e.preventDefault();
      const usdArs = limpiarMonto(document.getElementById('cot-usd').value);
      const brlArs = limpiarMonto(document.getElementById('cot-brl').value);
      apiPost({ action: 'actualizar_cotizacion', usd_ars: usdArs, brl_ars: brlArs, nombre: window.YO }).then(function (res) {
        if (res && res.ok) cargarGastos();
        else alert((res && res.error) || 'No se pudo guardar la cotización.');
      });
    });
  }

  // ---------- Pagos pendientes ----------

  function renderTrasladoResumen(pagos) {
    const pagaronCompleto = pagos.filter(function (p) { return p.pago_estado === 'alquiler_completo'; });
    const noPagaron = pagos.filter(function (p) { return p.pago_estado !== 'alquiler_completo'; });
    const totalCubreChapu = noPagaron.length * PAGO_TRASLADO_COMPLETO_USD_PP.monto;

    document.getElementById('traslado-resumen').innerHTML =
      '<p><strong>Pagaron el traslado completo:</strong> ' + (pagaronCompleto.length ? pagaronCompleto.map(function (p) { return escapeHtml(p.nombre); }).join(', ') : 'nadie todavía') + '</p>' +
      '<p><strong>Lo pagan allá (Chapu lo cubre con su cuenta):</strong> ' + (noPagaron.length ? noPagaron.map(function (p) { return escapeHtml(p.nombre); }).join(', ') : 'nadie') + '</p>' +
      '<p><strong>Total que cubre Chapu allá:</strong> ' + formatMonto(totalCubreChapu, 'USD') + '</p>';
  }

  function cargarPagos() {
    const cont = document.getElementById('pagos-lista');
    if (sinSync()) {
      cont.innerHTML = '<p class="muted">La sincronización de pagos todavía no está configurada.</p>';
      return;
    }
    cont.innerHTML = '<p class="muted">Cargando…</p>';
    apiGet('pagos').then(function (data) {
      if (!data || !data.pagos) {
        cont.innerHTML = '<p class="error">No se pudieron cargar los pagos.</p>';
        return;
      }

      renderTrasladoResumen(data.pagos);

      cont.innerHTML = data.pagos.map(function (p) {
        const esYo = p.nombre === window.YO;
        const puedeEditar = esYo || window.YO === ORGANIZADOR;
        let textoEstado = 'Pendiente';
        let esOk = false;
        let nota = '';
        if (p.pago_estado === 'alquiler_completo') {
          textoEstado = 'Alquiler + traslado completo ✓';
          esOk = true;
        } else if (p.pago_estado === 'alquiler_sena') {
          textoEstado = 'Alquiler + seña ✓';
          esOk = true;
          nota = '<span class="muted"> (paga el resto del traslado allá)</span>';
        } else if (p.pago_estado === 'alquiler_sin_sena') {
          textoEstado = 'Alquiler ✓';
          esOk = true;
          nota = '<span class="muted"> (paga el traslado completo allá)</span>';
        }
        const chipEstado = '<span class="pago-chip' + (esOk ? ' ok' : '') + '">' + textoEstado + '</span>' + nota;

        return (
          '<div class="pago-item" data-nombre="' + escapeHtml(p.nombre) + '">' +
          '<div class="pago-item-nombre"><span>' + escapeHtml(p.nombre) + (esYo ? ' (vos)' : '') + '</span>' +
          (puedeEditar ? '<button type="button" class="btn-editar-pago" title="Editar">✎</button>' : '') +
          '</div>' +
          '<div>' + chipEstado + '</div>' +
          (p.monto_pagado ? '<span class="muted">Informó: ' + escapeHtml(formatearMiles(p.monto_pagado)) + ' ' + escapeHtml(p.moneda_pagada === 'ARS' ? 'pesos' : 'USD') + '</span>' : '') +
          '</div>'
        );
      }).join('');

      cont.querySelectorAll('.btn-editar-pago').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const item = btn.closest('.pago-item');
          const nombreObjetivo = item.getAttribute('data-nombre');
          const p = data.pagos.find(function (x) { return x.nombre === nombreObjetivo; });
          const esYo = nombreObjetivo === window.YO;

          item.classList.add('editando');
          item.innerHTML =
            '<div class="pago-item-nombre"><span>' + escapeHtml(nombreObjetivo) + (esYo ? ' (vos)' : '') + '</span></div>' +
            '<label>¿Qué pagó' + (esYo ? 'aste' : ' ' + escapeHtml(nombreObjetivo)) + '?' +
            '<select class="pago-estado-select">' +
            '<option value=""' + (p.pago_estado ? '' : ' selected') + '>Todavía no pagó nada</option>' +
            '<option value="alquiler_sena"' + (p.pago_estado === 'alquiler_sena' ? ' selected' : '') + '>Alquiler + seña del traslado</option>' +
            '<option value="alquiler_completo"' + (p.pago_estado === 'alquiler_completo' ? ' selected' : '') + '>Alquiler + traslado completo</option>' +
            '<option value="alquiler_sin_sena"' + (p.pago_estado === 'alquiler_sin_sena' ? ' selected' : '') + '>Alquiler (sin seña del traslado)</option>' +
            '</select></label>' +
            '<div class="form-row">' +
            '<label>¿En qué moneda?' +
            '<select class="pago-moneda-select">' +
            '<option value="ARS"' + (p.moneda_pagada === 'ARS' ? ' selected' : '') + '>Pesos</option>' +
            '<option value="USD"' + (p.moneda_pagada === 'USD' || !p.moneda_pagada ? ' selected' : '') + '>Dólares</option>' +
            '</select></label>' +
            '<label>¿Cuánto?' +
            '<input type="text" inputmode="decimal" class="pago-monto-input" placeholder="Ej: 204" value="' + escapeHtml(formatearMiles(p.monto_pagado)) + '">' +
            '</label>' +
            '</div>' +
            '<div class="dia-footer">' +
            '<button type="button" class="btn-guardar-dia btn-guardar-pago">Guardar</button>' +
            '<button type="button" class="link-muted btn-cancelar-pago" style="background:none;border:none;cursor:pointer;font:inherit;">Cancelar</button>' +
            '</div>';

          activarFormatoMiles(item.querySelector('.pago-monto-input'));
          item.querySelector('.btn-cancelar-pago').addEventListener('click', cargarPagos);
          item.querySelector('.btn-guardar-pago').addEventListener('click', function () {
            const pagoEstado = item.querySelector('.pago-estado-select').value;
            const monedaPagada = item.querySelector('.pago-moneda-select').value;
            const montoPagado = limpiarMonto(item.querySelector('.pago-monto-input').value);
            apiPost({
              action: 'actualizar_pago', nombre: nombreObjetivo,
              pago_estado: pagoEstado, moneda_pagada: monedaPagada, monto_pagado: montoPagado,
            }).then(function (res) {
              if (res && res.ok) cargarPagos();
              else alert((res && res.error) || 'No se pudo guardar.');
            });
          });
        });
      });
    });
  }

  // ---------- Cuentas bancarias ----------

  function inicializarFormularioCuenta() {
    document.getElementById('form-cuenta').addEventListener('submit', function (e) {
      e.preventDefault();
      const moneda = document.getElementById('cuenta-moneda').value;
      const bancoMedio = document.getElementById('cuenta-banco').value;
      const cvuCbu = document.getElementById('cuenta-cvu').value;
      const alias = document.getElementById('cuenta-alias').value;
      apiPost({
        action: 'agregar_cuenta', nombre: window.YO,
        moneda: moneda, banco_medio: bancoMedio, cvu_cbu: cvuCbu, alias: alias,
      }).then(function (res) {
        if (res && res.ok) {
          document.getElementById('form-cuenta').reset();
          cargarCuentas();
        } else {
          alert((res && res.error) || 'No se pudo agregar la cuenta.');
        }
      });
    });
  }

  function cargarCuentas() {
    const cont = document.getElementById('cuentas-lista');
    if (sinSync()) {
      cont.innerHTML = '<p class="muted">La sincronización de cuentas todavía no está configurada.</p>';
      return;
    }
    cont.innerHTML = '<p class="muted">Cargando…</p>';
    apiGet('cuentas').then(function (data) {
      if (!data || !data.cuentas) {
        cont.innerHTML = '<p class="error">No se pudieron cargar las cuentas.</p>';
        return;
      }

      const porPersona = {};
      GRUPO.forEach(function (n) { porPersona[n] = []; });
      data.cuentas.forEach(function (c) { if (porPersona[c.nombre]) porPersona[c.nombre].push(c); });

      cont.innerHTML = GRUPO.map(function (nombre) {
        const cuentas = porPersona[nombre];
        const esYo = nombre === window.YO;
        return (
          '<div class="pago-item">' +
          '<div class="pago-item-nombre"><span>' + escapeHtml(nombre) + (esYo ? ' (vos)' : '') + '</span></div>' +
          (cuentas.length === 0 ? '<p class="muted">Todavía no cargó ninguna cuenta.</p>' :
            cuentas.map(function (c) {
              return (
                '<div class="cuenta-item" data-id="' + c.id + '">' +
                '<strong>' + escapeHtml(c.moneda === 'ARS' ? 'Pesos' : 'Dólares') + ' · ' + escapeHtml(c.banco_medio) + '</strong>' +
                (c.cvu_cbu ? '<p>CVU/CBU: <strong>' + escapeHtml(c.cvu_cbu) + '</strong></p>' : '') +
                (c.alias ? '<p>Alias: <strong>' + escapeHtml(c.alias) + '</strong></p>' : '') +
                (esYo ? '<button type="button" class="btn-borrar-cuenta" data-id="' + c.id + '">✕ Borrar</button>' : '') +
                '</div>'
              );
            }).join('')
          ) +
          '</div>'
        );
      }).join('');

      cont.querySelectorAll('.btn-borrar-cuenta').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (!confirm('¿Borrar esta cuenta?')) return;
          apiPost({ action: 'borrar_cuenta', id: Number(btn.getAttribute('data-id')), nombre: window.YO }).then(function (res) {
            if (res && res.ok) cargarCuentas();
            else alert((res && res.error) || 'No se pudo borrar.');
          });
        });
      });
    });
  }

  // ---------- Arranque ----------

  function arrancarApp() {
    renderResumen();
    renderMapaYMusica();
    inicializarFormularioComida();
    cargarComidas();
    cargarItinerario();
    iniciarCotizacion();
    inicializarFormularioGasto();
    cargarGastos();
    cargarPagos();
    inicializarFormularioCuenta();
    cargarCuentas();
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (document.getElementById('formLogin')) {
      iniciarLogin();
      const sesion = sesionActual();
      if (sesion && sesion.nombre && GRUPO.indexOf(sesion.nombre) !== -1) {
        location.href = 'app.html';
      }
    } else if (document.getElementById('app')) {
      iniciarApp();
    }
  });
})();
