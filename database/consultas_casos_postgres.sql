-- CANELLIA · consultas de ejemplo para probar los casos (PostgreSQL). Ejecútalas una por una.
--   psql -U postgres -d canellia -f consultas_casos_postgres.sql

-- 1) Resumen de la base
SELECT 'clientes' AS tabla, COUNT(*) AS filas FROM clientes UNION ALL SELECT 'usuarios', COUNT(*) FROM usuarios
UNION ALL SELECT 'pedidos', COUNT(*) FROM pedidos UNION ALL SELECT 'ventas', COUNT(*) FROM ventas
UNION ALL SELECT 'promocion_usos', COUNT(*) FROM promocion_usos UNION ALL SELECT 'accesos_log', COUNT(*) FROM accesos_log;

-- 2) Los 17 casos de prueba (correo casoNN@canellia.test, contraseña Cliente123!)
SELECT c.id, c.nombre, c.fecha_nacimiento, c.es_madre, c.activo, c.eliminado, c.observaciones FROM clientes c WHERE c.id LIKE 'cs%' ORDER BY c.id;

-- 3) ¿Quién puede usar qué promoción HOY? (cs01, cs02, cs03, cs07 deben aparecer con cumple_en_ventana = true)
SELECT cliente_id, nombre, dias_al_cumple, cumple_en_ventana, madre_en_fechas, uso_cumple_este_anio, uso_madre_este_anio,
       (cumple_en_ventana AND NOT uso_cumple_este_anio) AS puede_usar_cumpleanos,
       (madre_en_fechas   AND NOT uso_madre_este_anio)  AS puede_usar_dia_madre
FROM v_elegibilidad_promos
WHERE cliente_id LIKE 'cs%' ORDER BY cliente_id;

-- 4) Cuántos clientes (de los 2 000 reales) pueden usar la promo de cumpleaños hoy
SELECT COUNT(*) AS cumpleaneros_elegibles FROM v_elegibilidad_promos WHERE cumple_en_ventana AND NOT uso_cumple_este_anio;

-- 5) Uso de promociones por año y total descontado
SELECT * FROM v_promociones_uso ORDER BY anio, codigo;

-- 6) Mejores clientes y clientes sin compras
SELECT * FROM v_clientes_resumen ORDER BY total_comprado DESC LIMIT 10;
SELECT COUNT(*) AS clientes_sin_compras FROM v_clientes_resumen WHERE pedidos_entregados = 0 AND NOT eliminado;

-- 7) Pedidos por estado y por tipo
SELECT estado, tipo, COUNT(*) AS pedidos, ROUND(SUM(total), 2) AS monto FROM pedidos GROUP BY estado, tipo ORDER BY estado, tipo;

-- 8) Ingresos por mes (ventas completadas)
SELECT to_char(fecha, 'YYYY-MM') AS mes, COUNT(*) AS ventas, ROUND(SUM(total), 2) AS total FROM ventas WHERE estado = 'Completada' GROUP BY mes ORDER BY mes;

-- 9) Productos más vendidos
SELECT nombre, ventas, stock, precio FROM productos WHERE NOT eliminado ORDER BY ventas DESC LIMIT 10;

-- 10) Seguridad: cuentas bloqueadas ahora, últimos accesos y tokens de recuperación
SELECT email, intentos, bloqueado_hasta, bloqueado_hasta > NOW() AS bloqueada_ahora FROM intentos_login;
SELECT usuario_email, evento, ip, navegador, fecha FROM accesos_log ORDER BY fecha DESC, id DESC LIMIT 15;
SELECT usuario_id, expira, usado, expira > NOW() AS vigente FROM tokens_recuperacion;

-- 11) Volver a bloquear / desbloquear al caso 15
-- Bloquear 10 minutos:
--   INSERT INTO intentos_login (email, intentos, bloqueado_hasta) VALUES ('caso15@canellia.test', 0, NOW() + INTERVAL '10 minutes')
--   ON CONFLICT (email) DO UPDATE SET intentos = EXCLUDED.intentos, bloqueado_hasta = EXCLUDED.bloqueado_hasta;
-- Desbloquear:
--   DELETE FROM intentos_login WHERE email = 'caso15@canellia.test';

-- 12) Eliminación lógica (papelera): marcar y restaurar un producto sin borrarlo
-- UPDATE productos SET eliminado = TRUE  WHERE id = 'p001';   -- a la papelera
-- UPDATE productos SET eliminado = FALSE WHERE id = 'p001';   -- restaurar
