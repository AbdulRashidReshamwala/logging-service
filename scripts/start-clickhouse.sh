#!/bin/bash

# Start ClickHouse for local development without password
docker run -d \
  --name clickhouse-logs \
  -p 8123:8123 \
  -p 9000:9000 \
  -e CLICKHOUSE_DB=logs \
  -e CLICKHOUSE_USER=default \
  -e CLICKHOUSE_DEFAULT_ACCESS_MANAGEMENT=1 \
  -v clickhouse_data:/var/lib/clickhouse \
  clickhouse/clickhouse-server:latest

echo "ClickHouse started on port 8123"
echo "Wait a few seconds for it to initialize, then run: npm run clickhouse:init"