# ---------------------------------------------------------------------------
# Photo storage: a PRIVATE S3 bucket, read only through CloudFront (OAC).
# This is the "serious" replacement for MinIO's world-readable bucket.
#   - writes: browser uploads directly to S3 via presigned POST (needs CORS)
#   - reads:  browser loads images from CloudFront (cached, HTTPS)
# ---------------------------------------------------------------------------

resource "aws_s3_bucket" "images" {
  bucket        = local.bucket_name
  force_destroy = true # demo: let `terraform destroy` empty + delete it
}

resource "aws_s3_bucket_public_access_block" "images" {
  bucket                  = aws_s3_bucket.images.id
  block_public_acls       = true
  block_public_policy     = false # bucket policy below grants CloudFront read
  ignore_public_acls      = true
  restrict_public_buckets = false
}

# Presigned uploads are cross-origin POSTs from the app -> allow them.
resource "aws_s3_bucket_cors_configuration" "images" {
  bucket = aws_s3_bucket.images.id
  cors_rule {
    allowed_methods = ["GET", "PUT", "POST"]
    allowed_origins = ["*"] # demo; tighten to the app domain for production
    allowed_headers = ["*"]
    expose_headers  = ["ETag"]
    max_age_seconds = 3000
  }
}

# --- CloudFront in front of the bucket (Origin Access Control) --------------

resource "aws_cloudfront_origin_access_control" "images" {
  name                              = "${local.name}-images"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "images" {
  enabled             = true
  comment             = "${local.name} images"
  default_root_object = ""

  origin {
    domain_name              = aws_s3_bucket.images.bucket_regional_domain_name
    origin_id                = "s3-images"
    origin_access_control_id = aws_cloudfront_origin_access_control.images.id
  }

  default_cache_behavior {
    target_origin_id       = "s3-images"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    # No edge caching — every request is served fresh from S3.
    cache_policy_id = data.aws_cloudfront_cache_policy.disabled.id
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }

  viewer_certificate {
    cloudfront_default_certificate = true # free *.cloudfront.net HTTPS
  }
}

# Bucket policy: only THIS CloudFront distribution may read the bucket.
resource "aws_s3_bucket_policy" "images" {
  bucket = aws_s3_bucket.images.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "AllowCloudFrontRead"
      Effect    = "Allow"
      Principal = { Service = "cloudfront.amazonaws.com" }
      Action    = "s3:GetObject"
      Resource  = "${aws_s3_bucket.images.arn}/*"
      Condition = {
        StringEquals = {
          "AWS:SourceArn" = aws_cloudfront_distribution.images.arn
        }
      }
    }]
  })
}

# ---------------------------------------------------------------------------
# IAM user the backend uses to sign presigned uploads / seed sample photos.
# (The app code passes explicit S3 credentials, so we hand it static keys
# rather than a task role. Keys are generated here — no need to supply them.)
# ---------------------------------------------------------------------------

resource "aws_iam_user" "app" {
  name = "${local.name}-app"
}

resource "aws_iam_access_key" "app" {
  user = aws_iam_user.app.name
}

resource "aws_iam_user_policy" "app_s3" {
  name = "s3-access"
  user = aws_iam_user.app.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["s3:PutObject", "s3:GetObject"]
        Resource = "${aws_s3_bucket.images.arn}/*"
      },
      {
        Effect   = "Allow"
        Action   = ["s3:ListBucket"]
        Resource = aws_s3_bucket.images.arn
      }
    ]
  })
}
