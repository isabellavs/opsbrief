provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project    = "opsbrief"
      ManagedBy  = "terraform"
      Repository = "github.com/isabellavs/opsbrief"
    }
  }
}

data "aws_caller_identity" "current" {}
