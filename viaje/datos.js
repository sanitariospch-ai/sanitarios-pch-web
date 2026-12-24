// Datos fijos del viaje (no cambian). Lo único que se guarda/sincroniza
// entre todos (itinerario y gastos) viene de la planilla de Google, vía
// la URL del Apps Script configurada en config.js.

const CONTRASENA = 'buzios2027';

const GRUPO = ['Chapu', 'Juani', 'Feli', 'Buezo', 'Vicky', 'Pili', 'Juli', 'Chabe'];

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
  direccion: 'Rua das Conchas, Casa 5 - Condomínio Kailua, Búzios, RJ, 28950-000, Brasil',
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

// Pagos pendientes por persona, a confirmar con el organizador (al 28/12).
const PAGO_ALQUILER_PP = { monto: 164, moneda: 'USD', vencimiento: '28 de diciembre' };
const PAGO_SENA_TRASLADO_PP = { monto: 19304, moneda: 'ARS' };
const PAGO_TRASLADO_COMPLETO_USD_PP = { monto: 40, moneda: 'USD' };

const DATOS_BANCARIOS = {
  ars: { medio: 'Mercado Pago', alias: 'sanitariospch', titular: 'Sanitarios Norte Sociedad de Comerciantes' },
  usd: { medio: 'BBVA · Cuenta en USD', cbu: '0170001544000061170751', alias: 'PERLA.LIMON.AMIGA', titular: 'Sonia Patricia Goldschmidt' },
  arsEquivalente: { medio: 'Cuenta en Pesos', cbu: '0170001540000007186097', alias: 'NOVIO.CAL.AMBO', titular: 'Sonia Patricia Goldschmidt' },
};

const MAPA_ORIGEN = 'Aeroporto Internacional do Rio de Janeiro-Galeão (GIG), Rio de Janeiro, Brasil';
const MAPA_QUERY = 'Rua das Conchas, Búzios, RJ, Brasil';

const SPOTIFY_PLAYLIST_ID = '7azycKBsrAUJAChPi0zAY7';

// Catálogo de comidas: para cada una, qué comprar para cubrir a las 8
// personas (4 mujeres, 4 varones, comen bien). Son estimados para ir al
// súper con una idea clara, no una receta exacta.
const COMIDAS = [
  { nombre: 'Sándwiches de jamón y queso', nota: 'Sin cocinar', compras: ['2 paquetes de pan lactal (o 2 baguettes grandes)', '500 g de jamón cocido', '500 g de queso de máquina', '1 pote de manteca o mayonesa'] },
  { nombre: 'Sándwiches de salame y queso', nota: 'Sin cocinar', compras: ['2 paquetes de pan lactal (o 2 baguettes grandes)', '400 g de salame fileteado', '400 g de queso de máquina', '1 pote de manteca o mayonesa'] },
  { nombre: 'Sándwiches de jamón, queso y tomate', nota: 'Sin cocinar', compras: ['2 paquetes de pan lactal (o 2 baguettes grandes)', '500 g de jamón cocido', '500 g de queso de máquina', '4-5 tomates', '1 pote de manteca o mayonesa'] },
  { nombre: 'Sándwiches de pollo', nota: 'Sin cocinar (pollo ya cocido/fiambre)', compras: ['2 paquetes de pan lactal (o 2 baguettes grandes)', '600-800 g de pollo cocido desmenuzado o fiambre de pollo', '1 pote de mayonesa', 'Lechuga (opcional)'] },
  { nombre: 'Sándwiches de milanesa', nota: 'Milanesas ya hechas (rotisería o congeladas)', compras: ['2 paquetes de pan (tipo flauta, 1 por persona)', '8-10 milanesas de carne o pollo', 'Lechuga y tomate', '1 pote de mayonesa'] },
  { nombre: 'Rapiditas de jamón y queso', nota: 'Congeladas, al horno', compras: ['3 cajas de Rapiditas de jamón y queso (~15-20 u. c/u)'] },
  { nombre: 'Empanadas', nota: 'Compradas (rotisería o congeladas)', compras: ['36-40 empanadas (4-5 por persona)', 'Variar gustos: carne, jamón y queso, verdura'] },
  { nombre: 'Pizza', nota: 'Congelada o por porción', compras: ['5-6 pizzas grandes congeladas (o 20-24 porciones si se compran por porción)'] },
  { nombre: 'Nuggets o patitas de pollo con papas noisette', nota: 'Al horno', compras: ['2 bolsas grandes de nuggets o patitas de pollo (~1 kg)', '2 bolsas de papas noisette (~1 kg)', 'Ketchup y mostaza'] },
  { nombre: 'Fideos con tuco y queso rallado', nota: 'Requiere cocinar', compras: ['1,2-1,5 kg de fideos secos', '2-3 frascos grandes de salsa/tuco', '200-300 g de queso rallado', '500 g de carne picada (opcional, para la salsa)'] },
  { nombre: 'Fideos con crema y jamón', nota: 'Requiere cocinar', compras: ['1,2-1,5 kg de fideos secos', '2 cajas de crema de leche (~1 litro total)', '400 g de jamón cocido en cubos', 'Queso rallado'] },
  { nombre: 'Hamburguesas con papas fritas', nota: 'Requiere cocinar/freír', compras: ['16 medallones de hamburguesa (2 por persona)', '16 panes de hamburguesa', '1 paquete de queso en fetas', 'Lechuga, tomate y cebolla', '2 kg de papas congeladas', 'Ketchup, mostaza y mayonesa'] },
  { nombre: 'Arroz con atún', nota: 'Requiere cocinar', compras: ['1 kg de arroz', '6-8 latas de atún', '1 cebolla', '2 latas de choclo o arvejas (opcional)', 'Aceite y condimentos'] },
  { nombre: 'Salchichas con puré', nota: 'Requiere cocinar', compras: ['2 paquetes grandes de salchichas (16 u., 2 por persona)', '2 kg de papas (o 4 cajas de puré instantáneo)', 'Manteca y leche para el puré'] },
  { nombre: 'Milanesas con ensalada', nota: 'Milanesas ya hechas o para freír', compras: ['16 milanesas de carne o pollo (2 por persona)', 'Lechuga, tomate y cebolla', 'Limón'] },
  { nombre: 'Tarta de jamón y queso', nota: 'Masa comprada (prearmada)', compras: ['3-4 tartas grandes de jamón y queso, con masa comprada (prearmada), listas para horno'] },
];
