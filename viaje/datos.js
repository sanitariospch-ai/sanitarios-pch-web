// Datos fijos del viaje (no cambian). Lo único que se guarda/sincroniza
// entre todos (itinerario y gastos) viene de la planilla de Google, vía
// la URL del Apps Script configurada en config.js.

const CONTRASENA = 'buzios2027';

const GRUPO = ['Chapu', 'Juani', 'Feli', 'Buezo', 'Vicky', 'Pili', 'Juli', 'Chabe'];

// El organizador puede cargar el estado de pago de cualquiera, no solo el propio.
const ORGANIZADOR = 'Chapu';

const VUELOS = [
  {
    tramo: 'Ida',
    fecha: '12 de enero',
    aerolinea: 'Jetsmart Airlines · JA 3812',
    salida: { hora: '04:15', aeropuerto: 'EZE', ciudad: 'Buenos Aires' },
    llegada: { hora: '07:10', aeropuerto: 'GIG', ciudad: 'Río de Janeiro' },
  },
  {
    tramo: 'Vuelta',
    fecha: '22 de enero',
    aerolinea: 'Jetsmart Airlines · JA 3815',
    salida: { hora: '20:05', aeropuerto: 'GIG', ciudad: 'Río de Janeiro' },
    llegada: { hora: '23:29', aeropuerto: 'AEP', ciudad: 'Buenos Aires' },
  },
];

const AIRBNB = {
  direccion: 'Rua das Conchas, 6, Casa 5 - Condomínio Kailua, Búzios, RJ, 28950-000, Brasil',
  checkin: { fecha: '12 de enero', hora: '16:00' },
  checkout: { fecha: '22 de enero', hora: '10:00' },
  link: 'https://www.airbnb.com.ar/trips/v1/1766965698319231471',
  costos: [
    { label: 'Alquiler total', total: '3051 USD', porPersona: '382 USD' },
    { label: 'Seña (ya pagada)', total: '1744 USD', porPersona: '218 USD' },
    { label: 'Resta pagar (28/12)', total: '1307 USD', porPersona: '164 USD' },
  ],
};

const TRASLADO = {
  proveedor: 'Lacazette Viajes (Sebas)',
  costos: [
    { label: 'Valor total', total: '1900 Reales', porPersona: '' },
    { label: 'Seña (ya pagada, pix)', total: '500 Reales · $154.430 ARS', porPersona: '$19.304 ARS' },
    { label: 'Resta pagar (día del servicio, efectivo o pix)', total: '1400 Reales', porPersona: '175 Reales (≈ $54.000 ARS)' },
  ],
};

// Montos de referencia por persona para el traslado/alquiler, usados en
// la sección Pagos (las cuentas bancarias ahora las carga cada uno).
const PAGO_ALQUILER_PP = { monto: 164, moneda: 'USD', vencimiento: '28 de diciembre' };
const PAGO_SENA_TRASLADO_PP = { monto: 19304, moneda: 'ARS' };
const PAGO_TRASLADO_COMPLETO_USD_PP = { monto: 40, moneda: 'USD' };

const MAPA_QUERY = 'Rua das Conchas, 6, Búzios, RJ, Brasil';

const SPOTIFY_PLAYLIST_ID = '7azycKBsrAUJAChPi0zAY7';
