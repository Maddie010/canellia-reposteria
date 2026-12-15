# PostgreSQL 16 con la base CANELLIA ya cargada la primera vez que arranca el contenedor.
# (La imagen oficial ejecuta todo lo que haya en /docker-entrypoint-initdb.d solo cuando el volumen está vacío.)
FROM postgres:16
COPY canellia_postgres.sql /docker-entrypoint-initdb.d/01_canellia.sql
