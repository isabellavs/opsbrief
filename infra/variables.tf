variable "aws_region" {
  description = "Region to deploy into."
  type        = string
  default     = "eu-west-1"
}

variable "from_address" {
  description = "Address the brief is sent from. Must be verified in SES."
  type        = string

  validation {
    condition     = can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", var.from_address))
    error_message = "from_address must be an email address."
  }
}

variable "to_address" {
  description = "Address the brief is sent to. While SES is in sandbox mode it must also be verified."
  type        = string

  validation {
    condition     = can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", var.to_address))
    error_message = "to_address must be an email address."
  }
}

variable "schedule_expression" {
  description = "When the brief runs, as an EventBridge Scheduler expression."
  type        = string
  default     = "cron(30 7 ? * MON-FRI *)"
}

variable "schedule_timezone" {
  description = "IANA time zone for the schedule and for dates in the brief."
  type        = string
  default     = "Africa/Johannesburg"
}

variable "max_items" {
  description = "Maximum number of items in one brief."
  type        = number
  default     = 15
}

variable "enable_demo_source" {
  description = "Include fake demo items. Turn off once real sources are connected."
  type        = bool
  default     = true
}

variable "log_retention_days" {
  description = "How long to keep Lambda logs."
  type        = number
  default     = 14
}

variable "monthly_budget_usd" {
  description = "Monthly cost alert threshold for the whole account, in USD."
  type        = number
  default     = 5
}

variable "budget_alert_email" {
  description = "Where budget alerts go. Defaults to to_address."
  type        = string
  default     = null
}
