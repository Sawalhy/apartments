# ===========================================================================
# ECS Fargate — runs the two images. This is the AWS translation of the
# `backend` and `frontend` service blocks from docker-compose.yml.
# ===========================================================================

resource "aws_ecs_cluster" "main" {
  name = local.name
}

# --- IAM: execution role (pull from ECR, read secrets, write logs) ----------

data "aws_iam_policy_document" "ecs_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "execution" {
  name               = "${local.name}-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

resource "aws_iam_role_policy_attachment" "execution_managed" {
  role       = aws_iam_role.execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# Allow the execution role to read exactly the two secrets we inject.
resource "aws_iam_role_policy" "execution_secrets" {
  name = "read-secrets"
  role = aws_iam_role.execution.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = ["secretsmanager:GetSecretValue"]
      Resource = [
        aws_secretsmanager_secret.database_url.arn,
        aws_secretsmanager_secret.s3_secret_key.arn,
      ]
    }]
  })
}

# --- Log groups -------------------------------------------------------------

resource "aws_cloudwatch_log_group" "backend" {
  name              = "/ecs/${local.name}-backend"
  retention_in_days = 7
}

resource "aws_cloudwatch_log_group" "frontend" {
  name              = "/ecs/${local.name}-frontend"
  retention_in_days = 7
}

# --- Backend task definition ------------------------------------------------
# Compare the `environment` block below to backend's block in docker-compose.yml:
# same variable NAMES, production VALUES. Note what's deliberately absent:
#   - no S3_ENDPOINT  -> the SDK talks to real AWS S3 (and skips MinIO's
#     bucket auto-create / world-readable policy, as intended).

resource "aws_ecs_task_definition" "backend" {
  family                   = "${local.name}-backend"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = "256"
  memory                   = "512"
  execution_role_arn       = aws_iam_role.execution.arn

  container_definitions = jsonencode([{
    name      = "backend"
    image     = "${aws_ecr_repository.backend.repository_url}:${var.backend_image_tag}"
    essential = true
    portMappings = [{ containerPort = local.backend_port }]

    environment = [
      { name = "NODE_ENV", value = "production" },
      { name = "PORT", value = tostring(local.backend_port) },
      { name = "S3_REGION", value = var.region },
      { name = "S3_BUCKET", value = aws_s3_bucket.images.bucket },
      { name = "S3_FORCE_PATH_STYLE", value = "false" },
      # Presigned uploads are signed against this (real S3, browser-reachable).
      # Reads are served via CloudFront (the frontend's NEXT_PUBLIC_STORAGE_BASE_URL).
      # Must be the REGIONAL endpoint, not a bucket-specific one: StorageService
      # passes this straight to the SDK as `endpoint` with forcePathStyle=false,
      # and the SDK prepends the bucket as a subdomain itself. Passing
      # "https://<bucket>.s3.<region>..." here yields "<bucket>.<bucket>.s3..."
      # — a host that does not resolve, which surfaces in the browser as a CORS
      # error on photo upload.
      { name = "S3_PUBLIC_ENDPOINT", value = "https://s3.${var.region}.amazonaws.com" },
      { name = "S3_ACCESS_KEY", value = aws_iam_access_key.app.id },
      { name = "MAX_IMAGE_SIZE_MB", value = tostring(var.max_image_size_mb) },
      { name = "MAX_IMAGES_PER_APARTMENT", value = tostring(var.max_images_per_apartment) },
      { name = "SEED_ON_START", value = tostring(var.seed_on_start) },
    ]

    secrets = [
      { name = "DATABASE_URL", valueFrom = aws_secretsmanager_secret.database_url.arn },
      { name = "S3_SECRET_KEY", valueFrom = aws_secretsmanager_secret.s3_secret_key.arn },
    ]

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        "awslogs-group"         = aws_cloudwatch_log_group.backend.name
        "awslogs-region"        = var.region
        "awslogs-stream-prefix" = "backend"
      }
    }
  }])
}

# --- Frontend task definition -----------------------------------------------
# Server Components fetch the API at runtime; point them at the ALB (which
# routes /api/* to the backend). Image URLs are baked at BUILD time via
# NEXT_PUBLIC_STORAGE_BASE_URL (see scripts/deploy.sh), not here.

resource "aws_ecs_task_definition" "frontend" {
  family                   = "${local.name}-frontend"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = "256"
  memory                   = "512"
  execution_role_arn       = aws_iam_role.execution.arn

  container_definitions = jsonencode([{
    name      = "frontend"
    image     = "${aws_ecr_repository.frontend.repository_url}:${var.frontend_image_tag}"
    essential = true
    portMappings = [{ containerPort = local.frontend_port }]

    environment = [
      { name = "NODE_ENV", value = "production" },
      { name = "PORT", value = tostring(local.frontend_port) },
      { name = "HOSTNAME", value = "0.0.0.0" },
      { name = "INTERNAL_API_URL", value = "http://${aws_lb.main.dns_name}" },
    ]

    logConfiguration = {
      logDriver = "awslogs"
      options = {
        "awslogs-group"         = aws_cloudwatch_log_group.frontend.name
        "awslogs-region"        = var.region
        "awslogs-stream-prefix" = "frontend"
      }
    }
  }])
}

# --- Services ---------------------------------------------------------------

resource "aws_ecs_service" "backend" {
  name            = "${local.name}-backend"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.backend.arn
  desired_count   = 1
  launch_type     = "FARGATE"

  # First boot runs migrations + seeding (downloads photos) — give it room
  # before the ALB health check starts counting failures.
  health_check_grace_period_seconds = 120

  network_configuration {
    subnets          = aws_subnet.public[*].id
    security_groups  = [aws_security_group.ecs.id]
    assign_public_ip = true # public subnet, no NAT -> needs a public IP
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.backend.arn
    container_name   = "backend"
    container_port   = local.backend_port
  }

  depends_on = [aws_lb_listener.http]
}

resource "aws_ecs_service" "frontend" {
  name            = "${local.name}-frontend"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.frontend.arn
  desired_count   = 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = aws_subnet.public[*].id
    security_groups  = [aws_security_group.ecs.id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.frontend.arn
    container_name   = "frontend"
    container_port   = local.frontend_port
  }

  depends_on = [aws_lb_listener.http]
}
