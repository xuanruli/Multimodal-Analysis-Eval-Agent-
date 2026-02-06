#!/bin/bash
set -e

# Configuration
IMAGE_NAME="${IMAGE_NAME:-evalagent-frontend}"
IMAGE_TAG="${IMAGE_TAG:-latest}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Get script directory and project root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

echo -e "${YELLOW}========================================${NC}"
echo -e "${YELLOW}Building Docker image: ${IMAGE_NAME}:${IMAGE_TAG}${NC}"
echo -e "${YELLOW}Project root: ${PROJECT_ROOT}${NC}"
echo -e "${YELLOW}========================================${NC}"

# Build the Docker image
docker build \
    -t "${IMAGE_NAME}:${IMAGE_TAG}" \
    -f "${SCRIPT_DIR}/Dockerfile" \
    "${PROJECT_ROOT}"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}Build successful!${NC}"
    echo -e "${GREEN}Image: ${IMAGE_NAME}:${IMAGE_TAG}${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo -e "Run the container with:"
    echo -e "${YELLOW}  docker run -p 3000:3000 -e MODAL_API_URL=http://host.docker.internal:8000 ${IMAGE_NAME}:${IMAGE_TAG}${NC}"
    echo ""
    echo -e "Or with a remote backend:"
    echo -e "${YELLOW}  docker run -p 3000:3000 -e MODAL_API_URL=https://your-backend.com ${IMAGE_NAME}:${IMAGE_TAG}${NC}"
else
    echo -e "${RED}========================================${NC}"
    echo -e "${RED}Build failed!${NC}"
    echo -e "${RED}========================================${NC}"
    exit 1
fi

