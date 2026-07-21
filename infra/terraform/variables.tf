variable "region" {
  description = "AWS region. eu-central-1 (Frankfurt) is low-latency from Egypt. CloudFront is global and needs no ACM cert (we use its default domain), so no region is forced."
  type        = string
  default     = "eu-central-1"
}

variable "project_name" {
  description = "Name prefix for all resources."
  type        = string
  default     = "nawy-demo"
}

# --- Database ---------------------------------------------------------------

variable "db_name" {
  description = "Postgres database name."
  type        = string
  default     = "nawy_apartments"
}

variable "db_username" {
  description = "Postgres master username."
  type        = string
  default     = "nawy"
}

variable "db_password" {
  description = "Postgres master password. Set via TF_VAR_db_password or a *.tfvars file NOT committed to git."
  type        = string
  sensitive   = true
}

# --- Object storage / uploads ------------------------------------------------

# NOTE: S3 credentials are not variables — Terraform creates a dedicated IAM
# user with an access key for the app (see storage.tf) and wires it in.

variable "max_image_size_mb" {
  description = "Per-image upload limit."
  type        = number
  default     = 5
}

variable "max_images_per_apartment" {
  description = "Max images per apartment."
  type        = number
  default     = 10
}

variable "seed_on_start" {
  description = "Seed sample data on first boot. true for the demo's first deploy."
  type        = bool
  default     = true
}

# --- Container images (set after building/pushing to ECR) --------------------

variable "backend_image_tag" {
  description = "Tag of the backend image pushed to ECR (e.g. a git SHA)."
  type        = string
  default     = "latest"
}

variable "frontend_image_tag" {
  description = "Tag of the frontend image pushed to ECR."
  type        = string
  default     = "latest"
}
