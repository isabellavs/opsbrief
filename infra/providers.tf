provider "aws" {
  region = var.aws_region

  # Guard against deploying into the wrong (e.g. work) account.
  allowed_account_ids = var.allowed_account_ids

  default_tags {
    tags = {
      Project    = "opsbrief"
      ManagedBy  = "terraform"
      Repository = "github.com/isabellavs/opsbrief"
    }
  }
}

data "aws_caller_identity" "current" {}
