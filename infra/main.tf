locals {
  name               = "opsbrief"
  account_id         = data.aws_caller_identity.current.account_id
  budget_alert_email = coalesce(var.budget_alert_email, var.to_address)

  # One identity if you send to yourself from the same address, two otherwise.
  ses_identities = toset(distinct([var.from_address, var.to_address]))
}

# --- Email -----------------------------------------------------------------

# AWS emails a verification link to each address. Click it before the first run.
resource "aws_sesv2_email_identity" "this" {
  for_each = local.ses_identities

  email_identity = each.value
}

# --- Lambda ----------------------------------------------------------------

data "archive_file" "lambda" {
  type        = "zip"
  source_file = "${path.module}/../app/dist/index.mjs"
  output_path = "${path.module}/build/opsbrief.zip"
}

resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${local.name}"
  retention_in_days = var.log_retention_days
}

resource "aws_lambda_function" "brief" {
  function_name    = local.name
  description      = "Builds and emails the morning brief"
  role             = aws_iam_role.lambda.arn
  runtime          = "nodejs24.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.lambda.output_path
  source_code_hash = data.archive_file.lambda.output_base64sha256
  memory_size      = 256
  timeout          = 60

  environment {
    variables = {
      FROM_ADDRESS       = var.from_address
      TO_ADDRESS         = var.to_address
      TIME_ZONE          = var.schedule_timezone
      MAX_ITEMS          = tostring(var.max_items)
      ENABLE_DEMO_SOURCE = tostring(var.enable_demo_source)
    }
  }

  depends_on = [
    aws_cloudwatch_log_group.lambda,
    aws_iam_role_policy.lambda,
  ]
}

# The scheduler invokes asynchronously. One retry covers a transient SES
# error without risking a pile of duplicate emails.
resource "aws_lambda_function_event_invoke_config" "brief" {
  function_name                = aws_lambda_function.brief.function_name
  maximum_retry_attempts       = 1
  maximum_event_age_in_seconds = 3600
}

# --- Schedule --------------------------------------------------------------

resource "aws_scheduler_schedule" "daily" {
  name                         = "${local.name}-daily"
  description                  = "Sends the morning brief"
  schedule_expression          = var.schedule_expression
  schedule_expression_timezone = var.schedule_timezone

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.brief.arn
    role_arn = aws_iam_role.scheduler.arn
    input    = jsonencode({})

    retry_policy {
      maximum_retry_attempts       = 2
      maximum_event_age_in_seconds = 3600
    }
  }
}

# --- Cost guard ------------------------------------------------------------

# Watches the whole account, not just this project: in a personal account
# that is the safer guard against a surprise bill.
resource "aws_budgets_budget" "monthly" {
  name         = "${local.name}-account-monthly"
  budget_type  = "COST"
  limit_amount = tostring(var.monthly_budget_usd)
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = [local.budget_alert_email]
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = [local.budget_alert_email]
  }
}
