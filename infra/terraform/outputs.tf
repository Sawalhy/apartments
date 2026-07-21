output "app_url" {
  description = "Visit this — the app over HTTPS via CloudFront."
  value       = "https://${aws_cloudfront_distribution.app.domain_name}"
}

output "images_cdn_url" {
  description = "CloudFront base URL for photos (used as the frontend's NEXT_PUBLIC_STORAGE_BASE_URL build arg)."
  value       = "https://${aws_cloudfront_distribution.images.domain_name}"
}

output "alb_dns" {
  description = "ALB hostname (frontend build arg + server-side API base)."
  value       = aws_lb.main.dns_name
}

output "ecr_backend_url" {
  value = aws_ecr_repository.backend.repository_url
}

output "ecr_frontend_url" {
  value = aws_ecr_repository.frontend.repository_url
}

output "ecs_cluster" {
  value = aws_ecs_cluster.main.name
}

output "backend_service" {
  value = aws_ecs_service.backend.name
}

output "frontend_service" {
  value = aws_ecs_service.frontend.name
}

output "region" {
  value = var.region
}
