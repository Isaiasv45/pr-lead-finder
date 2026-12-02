# Buscador de clientes (PR)

Busca negocios de Puerto Rico **sin página web** y, para cada uno, prepara:

- una página de muestra con su nombre (`demos/`),
- una foto de esa página en tamaño celular para mandarla por DM (`fotos/`),
- un mensaje personalizado listo para copiar,
- un panel (`panel.html`) para llevar la cuenta de a quién ya le escribiste.

## Cómo usarlo

**Fácil:** doble clic en **`Buscar clientes.bat`**, escribe el pueblo (o Enter para toda la isla) y se abre el panel.

**Desde la terminal** (en esta carpeta):

```
node buscar.mjs --pueblo Aguadilla --rubro barberia,belleza --max 30 --fotos --abrir
```

| Opción | Qué hace |
|---|---|
| `--pueblo X` | Solo ese municipio (ej. `Mayagüez`, `San Juan`) |
| `--rubro a,b` | `barberia`, `belleza`, `comida`, `taller`, `dentista` |
| `--max N` | Cuántos prospectos preparar con demo (default 25) |
| `--fotos` | Crea la foto PNG de cada demo (usa Microsoft Edge) |
| `--abrir` | Abre el panel al terminar |
| `--firma X` | Nombre que firma el mensaje (default `Isaias`) |

Los resultados quedan en `salida/<fecha>[-pueblo]/`. La lista completa está en `leads.csv` y se abre en Excel.

## Flujo para cada negocio (en el panel)

1. **Verificar en Maps.** OpenStreetMap puede estar viejo. Si en Google ya tiene página, márcalo *No aplica*.
2. **Ver demo.** Si sabes sus servicios o precios reales (salen de sus fotos o su Facebook), mejor: edita el bloque `NEGOCIO` del archivo del demo y corre de nuevo solo la foto (o tómale screenshot en el celular).
3. **Mensaje 1** (solo texto, pide permiso): con **WhatsApp con mensaje 1** ya sale escrito. Márcalo *Contactado*.
4. Si dice que sí, manda el **Mensaje 2** con la **foto** adjunta. Si pregunta el precio, usa **Precio**. Si dice que no, usa **No, gracias** y márcalo *No aplica*.
5. Cambia el estado: *Respondió*, luego *Cliente*.

**Reglas:** máximo 15–20 mensajes por semana. Escríbele al negocio, no a números personales. Si alguien dice que no o no contesta, no insistas. Las muestras dicen claramente "Propuesta de muestra, no es la página oficial". **No las publiques en internet** hasta que el dueño diga que sí.

## Datos más completos (opcional): Google Places

OpenStreetMap es gratis, pero solo tiene una parte de los negocios (aprox. 640 contactables en toda la isla). Google tiene casi todos y además dice con certeza si tienen página web y cuántas reseñas tienen.

1. Entra a https://console.cloud.google.com/, crea un proyecto y activa **Places API (New)**. Pide tarjeta, pero tiene uso gratis mensual. Verifica los límites actuales en la página de precios de Google y pon una alerta de presupuesto de $1.
2. Crea una **API key** (Credenciales → Crear credencial → Clave de API) y restríngela a Places API.
3. En PowerShell, antes de correr:
   ```
   $env:GOOGLE_PLACES_API_KEY = "tu-clave"
   node buscar.mjs --pueblo Isabela --max 30 --fotos --abrir
   ```
   No subas la clave a GitHub ni la compartas.

Las búsquedas se guardan 24 h en `cache/`, así que repetir el mismo comando no vuelve a gastar.

## Archivos

- `buscar.mjs`: el buscador (rubros, precios de ejemplo y mensajes están arriba y se pueden editar)
- `plantilla.html`: la página demo base
- `panel-plantilla.html`: el panel de prospectos
