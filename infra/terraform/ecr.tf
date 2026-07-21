# One private image repository per image (backend, frontend). Fargate pulls
# from here. force_delete lets `terraform destroy` remove them even with images.

resource "aws_ecr_repository" "backend" {
  name         = "${local.name}/backend"
  force_delete = true
  image_scanning_configuration { scan_on_push = false }
}

resource "aws_ecr_repository" "frontend" {
  name         = "${local.name}/frontend"
  force_delete = true
  image_scanning_configuration { scan_on_push = false }
}
