.PHONY: help install test preview build check-account init plan apply invoke invoke-dry logs

FUNCTION := opsbrief

help: ## Show this list
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  %-14s %s\n", $$1, $$2}'

install: ## Install app dependencies
	cd app && npm ci

test: ## Typecheck and run unit tests
	cd app && npm run typecheck && npm test

preview: ## Print a demo brief locally (no AWS needed)
	cd app && npm run preview

build: ## Bundle the Lambda into app/dist
	cd app && npm run build

check-account: ## Stop unless the AWS CLI is signed in to your personal account
	@test -n "$(OPSBRIEF_ACCOUNT_ID)" || { echo "OPSBRIEF_ACCOUNT_ID is not set. Is direnv loaded? See .envrc.local.example"; exit 1; }
	@actual=$$(aws sts get-caller-identity --query Account --output text) || exit 1; \
	if [ "$$actual" != "$(OPSBRIEF_ACCOUNT_ID)" ]; then \
	  echo "Refusing: signed in to account $$actual, expected $(OPSBRIEF_ACCOUNT_ID)"; exit 1; \
	fi; \
	echo "AWS account $$actual (profile $(AWS_PROFILE))"

init: check-account ## terraform init with your backend.hcl
	terraform -chdir=infra init -backend-config=backend.hcl

plan: build check-account ## Build, then show what would change in AWS
	terraform -chdir=infra plan

apply: build check-account ## Build, then deploy
	terraform -chdir=infra apply

invoke: check-account ## Run the brief now and send the email
	aws lambda invoke --function-name $(FUNCTION) --cli-binary-format raw-in-base64-out --payload '{}' /dev/stdout

invoke-dry: check-account ## Build the brief in AWS and print it, without sending
	aws lambda invoke --function-name $(FUNCTION) --cli-binary-format raw-in-base64-out --payload '{"dryRun":true}' /dev/stdout

logs: check-account ## Tail the Lambda logs
	aws logs tail /aws/lambda/$(FUNCTION) --follow
