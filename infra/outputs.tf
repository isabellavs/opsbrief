output "function_name" {
  description = "Lambda function that builds the brief."
  value       = aws_lambda_function.brief.function_name
}

output "schedule_name" {
  description = "EventBridge schedule that triggers the brief."
  value       = aws_scheduler_schedule.daily.name
}

output "log_group" {
  description = "Where the Lambda logs go."
  value       = aws_cloudwatch_log_group.lambda.name
}

output "ses_identities" {
  description = "Addresses that must be verified (check your inbox for AWS emails)."
  value       = sort(tolist(local.ses_identities))
}
