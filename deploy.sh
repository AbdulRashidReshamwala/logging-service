#!/bin/bash

# LogStream Deployment Script
set -e

echo "🚀 Starting LogStream deployment..."

# Check if required tools are installed
if ! command -v eb &> /dev/null; then
    echo "❌ AWS Elastic Beanstalk CLI is not installed. Please install it first:"
    echo "pip install awsebcli"
    exit 1
fi

if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI is not installed. Please install it first:"
    echo "npm install -g firebase-tools"
    exit 1
fi

# Build and deploy backend to AWS Elastic Beanstalk
echo "🔧 Building backend..."
npm run build

echo "☁️ Deploying backend to AWS Elastic Beanstalk..."
eb deploy

# Build and deploy frontend to Firebase
echo "🔧 Building frontend..."
npm run viewer:build

echo "🔥 Deploying frontend to Firebase..."
firebase deploy --only hosting

echo "✅ Deployment completed successfully!"
echo ""
echo "🌐 Your LogStream is now live:"
echo "   Frontend: https://your-project.firebaseapp.com"
echo "   Backend:  https://your-backend.elasticbeanstalk.com"