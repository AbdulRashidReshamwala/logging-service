# LogStream ⚡

A high-performance, scalable logging service inspired by [Zerodha's logging architecture](https://zerodha.tech/blog/logging-at-zerodha/). Built with Node.js, Express, ClickHouse, and React for enterprise-grade log analytics.

## 🚀 Features

- **High-throughput ingestion**: Handles millions of logs with batch processing
- **ClickHouse-powered storage**: Optimized for time-series data with automatic partitioning
- **Real-time web viewer**: Search, filter, and analyze logs through an intuitive UI
- **Statistics dashboard**: Pre-aggregated metrics for instant insights
- **Google Authentication**: Secure access with Firebase Auth and domain restrictions
- **Domain-restricted access**: Limit access to specific company domains (@company.com)
- **Automatic data lifecycle**: TTL-based log expiration (configurable, default 30 days)
- **Session-based grouping**: Efficient storage and retrieval by session
- **Rate limiting**: Built-in protection against abuse
- **Request tracing**: Unique request IDs for debugging

## 📋 Table of Contents

- [Architecture](#architecture)
- [Installation](#installation)
- [Configuration](#configuration)
- [API Documentation](#api-documentation)
- [Web Viewer](#web-viewer)
- [Performance Optimization](#performance-optimization)
- [Monitoring](#monitoring)
- [Production Deployment](#production-deployment)
- [Development](#development)

## 🏗 Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐
│   Client    │────▶│  API Server  │────▶│  ClickHouse │
│   (Logs)    │     │   (Express)  │     │  (Storage)  │
└─────────────┘     └──────────────┘     └─────────────┘
                            │                     │
                            ▼                     ▼
                    ┌──────────────┐     ┌─────────────┐
                    │  Web Viewer  │────▶│ Materialized│
                    │    (React)   │     │    Views    │
                    └──────────────┘     └─────────────┘
```

### Components

- **API Server**: Express.js application handling log ingestion and queries
- **ClickHouse**: Column-oriented database optimized for analytics
- **Batch Processor**: In-memory batching with configurable flush intervals
- **Web Viewer**: React-based UI for log exploration and analytics
- **Buffer Tables**: Write optimization using ClickHouse Buffer engine
- **Materialized Views**: Pre-computed aggregations for dashboard performance

## 📦 Installation

### Prerequisites

- Node.js 20+ 
- Docker & Docker Compose (for ClickHouse)
- npm or yarn
- Firebase project (for authentication)

### Firebase Setup

1. **Create a Firebase Project**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project or select existing one
   - Enable Authentication and select Google as sign-in provider

2. **Configure Authentication Domain Restriction**
   - In Firebase Console, go to Authentication → Settings → Authorized domains
   - Add your domain (e.g., `your-logstream-domain.com`)
   - In Google Cloud Console, configure OAuth consent screen with domain restrictions

3. **Get Firebase Configuration**
   - Go to Project Settings → General → Your apps
   - Add a web app and copy the configuration

### Quick Start with Docker Compose

1. **Clone the repository**
```bash
git clone <repository-url>
cd logstream
```

2. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your Firebase configuration and allowed domain
```

**Required Environment Variables:**
```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com  
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Domain Restriction (restrict to specific company domain)
VITE_ALLOWED_DOMAIN=your-company.com
```

3. **Start all services**
```bash
docker-compose up -d
```

4. **Initialize the database**
```bash
docker-compose exec logstream npm run clickhouse:init
```

5. **Access the services**
- API Server: http://localhost:3000
- Web Viewer: http://localhost:5173
- ClickHouse: http://localhost:8123

### Local Development Setup

1. **Install dependencies**
```bash
npm install
```

2. **Start ClickHouse**
```bash
# Option 1: Use the provided script
./scripts/start-clickhouse.sh

# Option 2: Run Docker command directly
docker run -d \
  --name clickhouse-logs \
  -p 8123:8123 \
  -p 9000:9000 \
  -e CLICKHOUSE_DB=logs \
  -e CLICKHOUSE_USER=default \
  -e CLICKHOUSE_DEFAULT_ACCESS_MANAGEMENT=1 \
  clickhouse/clickhouse-server:latest
```

3. **Initialize database schema**
```bash
npm run clickhouse:init
```

4. **Start the API server**
```bash
npm run dev
```

5. **Start the web viewer** (in another terminal)
```bash
npm run viewer:dev
```

## ⚙️ Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | API server port | `3000` |
| `CLICKHOUSE_HOST` | ClickHouse hostname | `localhost` |
| `CLICKHOUSE_PORT` | ClickHouse HTTP port | `8123` |
| `CLICKHOUSE_DATABASE` | Database name | `logs` |
| `CLICKHOUSE_USERNAME` | Database username | `default` |
| `CLICKHOUSE_PASSWORD` | Database password | ` ` |
| `BATCH_SIZE` | Logs per batch | `1000` |
| `FLUSH_INTERVAL_MS` | Max time between flushes | `5000` |
| `MAX_BATCH_AGE_MS` | Max batch age before force flush | `10000` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit time window | `60000` |
| `RATE_LIMIT_MAX` | Max requests per window | `1000` |

## 📡 API Documentation

### Endpoints

#### **POST /api/logs/ingest**
Ingest log entries in batches.

**Request Body:**
```json
{
  "logs": [
    {
      "ts": "1704092400000",
      "sessionId": "uuid-session-123",
      "logLine": "User action performed",
      "appId": "mobile-app",
      "providerId": "auth-service",
      "type": "info",
      "deviceId": "device-xyz"
    }
  ],
  "source": "rn-app",
  "deviceId": "device-xyz"
}
```

**Response:**
```json
{
  "success": true,
  "requestId": "req-uuid",
  "logsProcessed": 1,
  "sessions": 1,
  "processingTime": 15
}
```

#### **GET /api/logs/query**
Query stored logs with filters.

**Query Parameters:**
- `sessionId` - Filter by session ID
- `deviceId` - Filter by device ID  
- `source` - Filter by log source
- `logType` - Filter by log type (info, error, warning, debug)
- `appId` - Filter by application ID
- `providerId` - Filter by provider ID
- `startTime` - ISO 8601 timestamp for range start
- `endTime` - ISO 8601 timestamp for range end
- `limit` - Maximum results (default: 100, max: 1000)
- `offset` - Pagination offset

**Example:**
```bash
GET /api/logs/query?sessionId=uuid-123&logType=error&limit=50
GET /api/logs/query?providerId=auth-service&appId=mobile-app
GET /api/logs/query?providerId=payment-gateway&startTime=2024-01-01T00:00:00Z
```

#### **GET /api/logs/stats**
Get aggregated statistics.

**Query Parameters:**
- `startDate` - Start date (YYYY-MM-DD)
- `endDate` - End date (YYYY-MM-DD)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "date": "2024-01-01",
      "source": "rn-app",
      "log_type": "info",
      "total_logs": 50000,
      "unique_sessions": 1200,
      "unique_devices": 800
    }
  ]
}
```

#### **GET /health**
Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

## 🖥 Web Viewer

The web viewer provides a user-friendly interface for log exploration.

### Features

- **Real-time Search**: Filter logs by multiple criteria
- **Session Tracking**: View all logs from a specific session
- **Log Details**: Expandable rows showing complete log information
- **Statistics Dashboard**: Visual representation of log metrics
- **Date Range Selection**: Analyze logs within specific time periods
- **Export Capabilities**: Download filtered results (coming soon)

### Usage

1. Navigate to http://localhost:5173 (development) or your deployed URL
2. Use the filter panel to search for specific logs
3. Click "Show Details" to expand log entries
4. Switch to the Statistics tab for aggregated metrics

## ⚡ Performance Optimization

### Database Optimizations

1. **Partitioning**: Monthly partitions for efficient data management
2. **Indexes**: 
   - Bloom filters for session and device IDs
   - Token index for full-text search
   - Set index for log types
3. **Buffer Tables**: Handles write bursts efficiently
4. **Materialized Views**: Pre-computed statistics for instant dashboards
5. **TTL**: Automatic data expiration to manage storage

### Application Optimizations

1. **Batch Processing**: Accumulates logs before database insertion
2. **Async Inserts**: Non-blocking writes to ClickHouse
3. **Connection Pooling**: Reuses database connections
4. **Compression**: Gzip compression for API responses
5. **Rate Limiting**: Prevents system overload

### Recommended Settings for Production

```env
BATCH_SIZE=5000
FLUSH_INTERVAL_MS=2000
MAX_BATCH_AGE_MS=5000
```

## 📊 Monitoring

### Metrics

The service logs important metrics:
- Request processing time
- Batch sizes and flush frequency
- Error rates and types
- Session and device counts

### Health Checks

- API health: `GET /health`
- ClickHouse health: Built into docker-compose
- Request tracing: X-Request-Id header

### Logging

All operations include:
- Request IDs for tracing
- Processing time measurements
- Error details (in development mode)

## 🚢 Production Deployment

### Building for Production

1. **Build the API server**
```bash
npm run build
```

2. **Build the web viewer**
```bash
npm run viewer:build
```

3. **Create production Docker image**
```bash
docker build -t logstream:latest .
```

### Deployment Checklist

- [ ] Configure environment variables for production
- [ ] Set up SSL/TLS certificates
- [ ] Configure firewall rules
- [ ] Set up monitoring and alerting
- [ ] Implement backup strategy
- [ ] Configure log rotation
- [ ] Set appropriate rate limits
- [ ] Enable CORS for specific domains only
- [ ] Set up horizontal scaling if needed

### Scaling Considerations

1. **Horizontal Scaling**: Run multiple API server instances behind a load balancer
2. **ClickHouse Cluster**: Set up sharding and replication for high availability
3. **Redis Cache**: Add caching layer for frequently accessed data
4. **CDN**: Serve static viewer assets through CDN

## 🛠 Development

### Project Structure

```
logstream/
├── src/
│   ├── api/          # API route handlers
│   ├── services/     # Business logic and database
│   ├── types/        # TypeScript type definitions
│   ├── utils/        # Utility functions
│   ├── viewer/       # React web viewer
│   └── index.ts      # Server entry point
├── scripts/
│   └── init-db.ts    # Database initialization
├── config/           # Configuration files
├── docker-compose.yml
├── Dockerfile
└── package.json
```

### Available Scripts

```bash
# Development
npm run dev          # Start API server in watch mode
npm run viewer:dev   # Start web viewer dev server

# Building
npm run build        # Build API server
npm run viewer:build # Build web viewer

# Database
npm run clickhouse:init  # Initialize database schema

# Testing (to be implemented)
npm test            # Run tests
npm run test:watch  # Run tests in watch mode
```

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

MIT License - see LICENSE file for details

## 🤝 Acknowledgments

- Inspired by [Zerodha's logging architecture](https://zerodha.tech/blog/logging-at-zerodha/)
- Built with ClickHouse for high-performance analytics
- Uses React and TailwindCSS for the web interface

## 📞 Support

For issues, questions, or suggestions:
- Create an issue in the GitHub repository
- Contact the development team
- Check the documentation

---

**Note**: This is a production-ready logging service designed for high-throughput scenarios. Ensure proper testing and configuration before deploying to production environments.