#!/bin/bash
set -e

echo "Starting build process..."

# Install dependencies
echo "Installing dependencies..."
npm install

# Build the static site
echo "Building static site..."
npx expo export --platform web --output-dir dist

echo "Build completed successfully!"
ls -la dist/
