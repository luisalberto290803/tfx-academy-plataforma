-- Contenido fijo que viene del Discord: reglas y glosario de conceptos (mensajes del equipo, fijados).
-- Se puede correr más de una vez: no duplica.

insert into public.mensajes (canal, user_id, autor, es_equipo, fijado, texto)
select 'reglas-del-servidor', null, 'Equipo TFX', true, true, $t$Reglas de la comunidad

1. Pon tu nombre y apellido en Mi cuenta. Sin nombre real no puedes escribir en la comunidad.
2. Se comparte análisis, no señales para copiar.
3. Nada de promesas de rentabilidad ni de vender cursos, cuentas o servicios.
4. Trata a todos con respeto.

El equipo puede ocultar mensajes y quitar el acceso a quien no cumpla estas reglas. Si ves algo que no va, usa Reportar en el mensaje.$t$
where not exists (select 1 from public.mensajes where canal = 'reglas-del-servidor' and fijado);

insert into public.mensajes (canal, user_id, autor, es_equipo, fijado, texto)
select 'conceptos', null, 'Equipo TFX', true, true, $t$Lista de palabras, conceptos y abreviaciones para interpretar la información de la sala.

MOM = Momentum
CTL = Línea de contratendencia (counter trendline)
TL = Línea de tendencia (trendline)
DMA = Media móvil desplazada (displaced moving average)
HAW = Postura de banco central de subir tasas (hawkish)
DOV = Postura de banco central de bajar tasas (dovish)
GZ = Zona dorada de retroceso de Fibonacci (golden zone)
SOP = Soporte, nivel o área de precio donde puede subir un instrumento
RES = Resistencia, nivel o área de precio donde puede bajar un instrumento
FOMO = Miedo a perderse algo (fear of missing out)
TF = Temporalidad (timeframe)
LPS = Precio más bajo de la sesión (lowest price session)
HPS = Precio más alto de la sesión (highest price session)
VP = Perfil de volumen (volume profile)
VAH = Área de valor mayor (value area high)
VAL = Área de valor menor (value area low)
POC = Punto de control (point of control)
BRK = El instrumento atravesó un nivel o zona (breakout)
RTS = El instrumento regresó a un nivel o zona (retest)
HH, HL, LL, LH = Estructura de mercado: altos más altos, bajos más altos, bajos más bajos, altos más bajos
IR = Tasas de interés (interest rate)
TMG = Timing, momento de ejecutar una orden
DIV = Divergencia entre el precio y un indicador técnico
PULLB = Retroceso, movimiento en contra de la tendencia
HRB = Compras de alto riesgo (high risk buys)

En las clases y en las sesiones en vivo vas a ver estos términos aplicados en tiempo real.$t$
where not exists (select 1 from public.mensajes where canal = 'conceptos' and fijado);
