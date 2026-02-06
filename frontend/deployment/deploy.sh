#!/bin/bash
set -e

# Configuration
IMAGE_NAME="model-eval-frontend"
CONTAINER_NAME="model-eval-frontend"
PORT=80
TARGET_PORT=3000

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get script directory and project root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# Assuming deployment/ is inside frontend/
FRONTEND_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Deploying ${IMAGE_NAME} on Port ${PORT}${NC}"
echo -e "${BLUE}========================================${NC}"

# 1. Update Code
echo -e "${YELLOW}Pulling latest code...${NC}"
# We are likely in a monorepo, so git pull should happen at the repo root or just run it from here assuming git is set up
# Ideally we should go to repo root, but if we are just deploying this subfolder, we might just rely on the user having pulled or pull here.
# Since the plan explicitly says "Execute git pull", I will do it.
if git rev-parse --git-dir > /dev/null 2>&1; then
    git pull
else
    echo -e "${YELLOW}Not a git repository or git not found. Skipping git pull.${NC}"
fi

# 2. Validation
echo -e "${YELLOW}Checking configuration...${NC}"
ENV_FILE="${FRONTEND_ROOT}/.env.production"
if [ ! -f "$ENV_FILE" ]; then
    echo -e "${RED}Error: .env.production file not found at ${ENV_FILE}${NC}"
    echo -e "${YELLOW}Please create a .env.production file with necessary environment variables.${NC}"
    exit 1
fi
echo -e "${GREEN}Configuration found: ${ENV_FILE}${NC}"

# 3. Build Image
echo -e "${YELLOW}Building Docker image...${NC}"
# Dockerfile is in deployment/ directory, context should probably be FRONTEND_ROOT
docker build \
    -t "${IMAGE_NAME}" \
    -f "${SCRIPT_DIR}/Dockerfile" \
    "${FRONTEND_ROOT}"

# 4. Restart Container
echo -e "${YELLOW}Managing containers...${NC}"

# Stop existing container if running
if [ "$(docker ps -q -f name=${CONTAINER_NAME})" ]; then
    echo -e "Stopping existing container..."
    docker stop "${CONTAINER_NAME}"
fi

# Remove existing container if exists (running or stopped)
if [ "$(docker ps -aq -f name=${CONTAINER_NAME})" ]; then
    echo -e "Removing existing container..."
    docker rm "${CONTAINER_NAME}"
fi

# Run new container
echo -e "${YELLOW}Starting new container...${NC}"
docker run -d \
    --name "${CONTAINER_NAME}" \
    --restart unless-stopped \
    -p "${PORT}:${TARGET_PORT}" \
    --env-file "${ENV_FILE}" \
    "${IMAGE_NAME}"

# 5. Verification
echo -e "${YELLOW}Verifying deployment...${NC}"
sleep 2
if [ "$(docker ps -q -f name=${CONTAINER_NAME})" ]; then
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}Deployment successful!${NC}"
    echo -e "${GREEN}App running on http://localhost:${PORT}${NC}"
    echo -e "${GREEN}========================================${NC}"
else
    echo -e "${RED}Container failed to start. Check logs:${NC}"
    docker logs "${CONTAINER_NAME}"
    exit 1
fi
