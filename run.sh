#!/bin/bash

# OS Sim Lab — Universal Run Script
# This script automatically detects the environment and handles common issues.

echo "=========================================================="
echo " OS Simulation Platform - Automated Runner"
echo "=========================================================="
echo ""

# Prefer Docker if available and running, as it guarantees a clean environment
if command -v docker &> /dev/null && docker info &> /dev/null; then
    echo "[✓] Docker detected and running."
    echo "Building and running via Docker to ensure a clean environment..."
    
    # Try to build, if it fails, try with --no-cache to solve cache-related docker issues
    echo "Building Docker image (this may take a minute)..."
    if ! docker build -t os-sim-lab .; then
        echo "[!] Standard Docker build failed. Retrying without cache to resolve issues..."
        docker build --no-cache -t os-sim-lab . || { echo "[✗] Docker build completely failed. Exiting."; exit 1; }
    fi
    
    echo "Cleaning up any old containers..."
    docker rm -f os-sim-lab-container 2>/dev/null
    
    echo "Starting Docker container..."
    if ! docker run -d --name os-sim-lab-container -p 8080:80 os-sim-lab; then
        echo "[!] Failed to start Docker container on port 8080. Port might be in use."
        echo "Trying port 8081 instead..."
        docker run -d --name os-sim-lab-container -p 8081:80 os-sim-lab || { echo "[✗] Failed to start container. Exiting."; exit 1; }
        echo ""
        echo "=========================================================="
        echo " [✓] Success! Project running at http://localhost:8081"
        echo "=========================================================="
    else
        echo ""
        echo "=========================================================="
        echo " [✓] Success! Project running at http://localhost:8080"
        echo "=========================================================="
    fi
    
    echo "To stop the project later, run: docker stop os-sim-lab-container"
    exit 0
fi

echo "[!] Docker not found or not running."
echo "Falling back to local Node.js environment..."
echo ""

if ! command -v node &> /dev/null; then
    echo "[✗] Error: Node.js is not installed and Docker is not available."
    echo "Please install Node.js (https://nodejs.org/) or Docker (https://www.docker.com/)."
    exit 1
fi

echo "[✓] Node.js version: $(node -v)"
echo "[✓] npm version: $(npm -v)"
echo ""

echo "Installing dependencies..."
# Use --legacy-peer-deps to automatically solve peer dependency conflicts
# Use --no-audit to skip slow vulnerability checks
# Use --no-fund to skip funding messages
if ! npm install --legacy-peer-deps --no-audit --no-fund; then
    echo "[!] Standard install failed. Attempting force install to bypass conflict issues..."
    npm install --force --no-audit --no-fund || { echo "[✗] Failed to install dependencies. Exiting."; exit 1; }
fi

echo "[✓] Dependencies installed."

# Clean vite cache which sometimes causes issues when swapping node versions
echo "Cleaning Vite cache to prevent stale configuration issues..."
rm -rf node_modules/.vite 2>/dev/null

echo ""
echo "=========================================================="
echo " Starting development server..."
echo "=========================================================="
npm run dev
