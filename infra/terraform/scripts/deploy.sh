#!/usr/bin/env bash
# Build + push both images, then roll the ECS services onto them.
#
# Run AFTER `terraform apply` (which creates the ECR repos, ALB, and the
# CloudFront domains this script bakes into the frontend image). The ECS
# services will have failing tasks until this runs — that's expected on a
# fresh stack; they retry and go healthy once the images exist.
#
#   cd infra/terraform && terraform apply && ./scripts/deploy.sh

set -euo pipefail
cd "$(dirname "$0")/.." # -> infra/terraform (where the state lives)

REPO_ROOT=$(cd ../.. && pwd)

REGION=$(terraform output -raw region)
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
ECR_BACKEND=$(terraform output -raw ecr_backend_url)
ECR_FRONTEND=$(terraform output -raw ecr_frontend_url)
ALB_DNS=$(terraform output -raw alb_dns)
IMAGES_CDN=$(terraform output -raw images_cdn_url)
CLUSTER=$(terraform output -raw ecs_cluster)
BACKEND_SVC=$(terraform output -raw backend_service)
FRONTEND_SVC=$(terraform output -raw frontend_service)

echo ">> Logging in to ECR"
aws ecr get-login-password --region "$REGION" \
  | docker login --username AWS --password-stdin "${ACCOUNT}.dkr.ecr.${REGION}.amazonaws.com"

echo ">> Building + pushing backend"
docker build -t "${ECR_BACKEND}:latest" "${REPO_ROOT}/backend"
docker push "${ECR_BACKEND}:latest"

echo ">> Building + pushing frontend (baking in the deployed URLs)"
docker build \
  --build-arg INTERNAL_API_URL="http://${ALB_DNS}" \
  --build-arg INTERNAL_STORAGE_URL="${IMAGES_CDN}" \
  --build-arg NEXT_PUBLIC_STORAGE_BASE_URL="${IMAGES_CDN}" \
  -t "${ECR_FRONTEND}:latest" "${REPO_ROOT}/frontend"
docker push "${ECR_FRONTEND}:latest"

echo ">> Rolling the ECS services onto the new images"
aws ecs update-service --cluster "$CLUSTER" --service "$BACKEND_SVC" \
  --force-new-deployment --region "$REGION" >/dev/null
aws ecs update-service --cluster "$CLUSTER" --service "$FRONTEND_SVC" \
  --force-new-deployment --region "$REGION" >/dev/null

echo ">> Done. App URL:"
terraform output -raw app_url
echo
