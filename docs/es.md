# NJ Transit

Próximos trenes y retrasos en estaciones de Nueva Jersey (trenes de NJ Transit), leídos desde la API en la nube de NJ Transit. Solo Estados Unidos.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **NJ Transit** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

1. Cree una cuenta gratuita en el [portal de desarrolladores de NJ Transit](https://developer.njtransit.com) y solicite acceso a la API de datos ferroviarios.
2. Abra la pestaña **Configuración** e introduzca el **usuario** y la **contraseña** de esa cuenta.
3. Introduzca los **códigos de estación** a seguir, separados por comas (por ejemplo `NY` para New York Penn, `NP` para Newark Penn, `TR` para Trenton).
4. Elija el **intervalo de actualización** (mínimo 60 s, 300 s por defecto: la API de NJ Transit limita el número de solicitudes).
5. Guarde y pulse **Probar la conexión con NJ Transit**.

## Dispositivos

Cada estación se convierte en un dispositivo con cuatro valores de solo lectura: minutos hasta la próxima salida, su retraso en minutos, su destino y su vía. Los trenes cancelados se ignoran.

## Escenas y paneles

- **Disparadores**: _Tren retrasado_ y _Tren cancelado_, con un filtro de estación y las variables `station_code`, `train`, `destination` (y `delay_minutes`). Un retraso se anuncia una vez por tren, y de nuevo si aumenta 5 minutos o más. La primera lectura tras un arranque sirve de referencia y no envía ningún evento.
- **Acciones**: _Actualizar salidas_ (salida `stations`) y _Obtener la próxima salida_ (salidas `found`, `minutes`, `delay_minutes`, `destination`, `track`).
- **Widget** _Próximos trenes_: próxima salida, destino y vía de cada estación, con un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregúntela en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-nj-transit/issues).
