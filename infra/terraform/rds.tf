# ---------------------------------------------------------------------------
# Managed Postgres (replaces the `postgres` container + its volume). Single-AZ,
# smallest instance — it's a demo. AWS handles persistence and backups.
# ---------------------------------------------------------------------------

resource "aws_db_subnet_group" "main" {
  name       = local.name
  subnet_ids = aws_subnet.public[*].id
}

resource "aws_db_instance" "main" {
  identifier     = local.name
  engine         = "postgres"
  engine_version = "16"
  instance_class = "db.t4g.micro"

  allocated_storage = 20
  storage_type      = "gp3"

  db_name  = var.db_name
  username = var.db_username
  password = var.db_password

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]
  publicly_accessible    = false
  multi_az               = false

  skip_final_snapshot = true # demo: no final snapshot on destroy
  apply_immediately   = true
  deletion_protection = false
}

# The full connection string, kept in Secrets Manager and injected into the
# backend task at runtime (never baked into the image or plan output).
resource "aws_secretsmanager_secret" "database_url" {
  name                    = "${local.name}/database-url"
  recovery_window_in_days = 0 # demo: delete immediately on destroy
}

resource "aws_secretsmanager_secret_version" "database_url" {
  secret_id = aws_secretsmanager_secret.database_url.id
  secret_string = format(
    "postgresql://%s:%s@%s:%s/%s?schema=public",
    var.db_username,
    var.db_password,
    aws_db_instance.main.address,
    aws_db_instance.main.port,
    var.db_name,
  )
}

# The S3 secret key, likewise injected at runtime.
resource "aws_secretsmanager_secret" "s3_secret_key" {
  name                    = "${local.name}/s3-secret-key"
  recovery_window_in_days = 0
}

resource "aws_secretsmanager_secret_version" "s3_secret_key" {
  secret_id     = aws_secretsmanager_secret.s3_secret_key.id
  secret_string = aws_iam_access_key.app.secret
}
