# LogStream Production Deployment Guide

## Prerequisites

1. **AWS Account** with Elastic Beanstalk access
2. **Firebase Account** with hosting enabled
3. **AWS EB CLI** installed: `pip install awsebcli`
4. **Firebase CLI** installed: `npm install -g firebase-tools`

## Step 1: Configure Production ClickHouse

Your production ClickHouse credentials are already configured in `.env.production`:
```
CLICKHOUSE_HOST=ubdeurqb9h.ap-south-1.aws.clickhouse.cloud
CLICKHOUSE_PORT=8443
CLICKHOUSE_USERNAME=default
CLICKHOUSE_PASSWORD=_gJbrI2hN~3OR
CLICKHOUSE_TLS=true
```

## Step 2: Initialize Production Database

```bash
# Test the production ClickHouse connection
npm run build
npx tsx scripts/init-production.ts
```

## Step 3: Set up AWS Elastic Beanstalk

```bash
# Initialize EB application
eb init

# Follow the prompts:
# - Region: ap-south-1 (to match your ClickHouse)
# - Application name: logstream-backend
# - Platform: Node.js
# - Setup SSH: Yes (recommended)

# Create environment
eb create production

# This will create:
# - Application: logstream-backend
# - Environment: production
# - URL: https://production.xxxxxx.ap-south-1.elasticbeanstalk.com
```

## Step 4: Configure Environment Variables in AWS

Set these environment variables in your Elastic Beanstalk environment:

```bash
eb setenv CLICKHOUSE_HOST=ubdeurqb9h.ap-south-1.aws.clickhouse.cloud
eb setenv CLICKHOUSE_PORT=8443
eb setenv CLICKHOUSE_DATABASE=default
eb setenv CLICKHOUSE_USERNAME=default
eb setenv CLICKHOUSE_PASSWORD="_gJbrI2hN~3OR"
eb setenv CLICKHOUSE_TLS=true
eb setenv NODE_ENV=production
eb setenv PORT=8081
eb setenv FIREBASE_PROJECT_ID=your_project_id
eb setenv FIREBASE_CLIENT_EMAIL="your_client_email"
eb setenv FIREBASE_PRIVATE_KEY="your_private_key"
eb setenv ALLOWED_DOMAIN=reclaimprotocol.org
```

## Step 5: Set up Firebase Hosting

```bash
# Login to Firebase
firebase login

# Initialize Firebase hosting
firebase init hosting

# Select your project
# Choose public directory: dist-frontend
# Configure as SPA: Yes
# Set up automatic builds: No
```

## Step 6: Update Production URLs

1. **Update vite.config.ts** with your actual Elastic Beanstalk URL:
   ```typescript
   __API_BASE_URL__: JSON.stringify('https://your-actual-eb-url.elasticbeanstalk.com')
   ```

2. **Update Firebase config** in `src/viewer/config/firebase.ts` with production values

## Step 7: Deploy

### Option 1: Deploy Everything at Once
```bash
./deploy.sh
```

### Option 2: Deploy Individually
```bash
# Deploy backend only
npm run deploy:backend

# Deploy frontend only  
npm run deploy:frontend
```

## Step 8: Verify Deployment

1. **Test backend**: Visit `https://your-backend-url.elasticbeanstalk.com/health`
2. **Test frontend**: Visit `https://your-project.firebaseapp.com`
3. **Test ClickHouse**: Check logs are being ingested properly

## Environment Variables Summary

### Backend (Elastic Beanstalk)
- `CLICKHOUSE_HOST`: ubdeurqb9h.ap-south-1.aws.clickhouse.cloud
- `CLICKHOUSE_PORT`: 8443
- `CLICKHOUSE_USERNAME`: default
- `CLICKHOUSE_PASSWORD`: _gJbrI2hN~3OR
- `CLICKHOUSE_TLS`: true
- `NODE_ENV`: production
- `PORT`: 8081
- Firebase Admin SDK variables
- `ALLOWED_DOMAIN`: reclaimprotocol.org

### Frontend (Firebase)
- Firebase client configuration in `src/viewer/config/firebase.ts`
- API base URL pointing to your Elastic Beanstalk backend

## Security Considerations

1. **Never commit sensitive credentials** to version control
2. **Use Firebase Admin SDK** for backend authentication
3. **Configure CORS** properly for production domains
4. **Use HTTPS** for all production traffic
5. **Set up proper domain restrictions**

## Monitoring and Logs

- **Backend logs**: AWS CloudWatch (Elastic Beanstalk logs)
- **Frontend logs**: Firebase Console (Hosting logs)
- **ClickHouse logs**: ClickHouse Cloud console

## Troubleshooting

### Common Issues:

1. **CORS errors**: Check NGINX configuration in `.ebextensions/02_nginx_cors.config`
2. **ClickHouse connection**: Verify credentials and TLS settings
3. **Firebase auth**: Ensure Firebase Admin SDK is properly configured
4. **Build failures**: Check Node.js version compatibility

### Health Checks:

- Backend: `GET /health`
- ClickHouse: `GET /api/logs/stats`
- Frontend: Firebase hosting serves the app

## Cost Optimization

1. **EB Instance**: Use t3.micro for low traffic
2. **ClickHouse**: Monitor usage on ClickHouse Cloud
3. **Firebase**: Free tier covers most use cases
4. **Redis**: Consider AWS ElastiCache for caching if needed