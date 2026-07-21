locals {
  name = var.project_name

  backend_port  = 4000
  frontend_port = 3000

  # S3 bucket names allow only lowercase alphanumerics, hyphens and dots, and
  # must be globally unique across all of AWS. db_name ("nawy_apartments") has
  # an underscore, so it can't appear here; the random suffix also avoids
  # colliding with anyone else who deploys this stack.
  bucket_name = "${var.project_name}-images-${random_id.bucket_suffix.hex}"
}

resource "random_id" "bucket_suffix" {
  byte_length = 4
}

data "aws_availability_zones" "available" {
  state = "available"
}

data "aws_caller_identity" "current" {}
