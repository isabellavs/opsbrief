.PHONY: help install test preview build init plan apply invoke invoke-dry logs

FUNCTION := opsbrief

help: ## Show this list
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  %-12s %s\n", $$1, $$2}'

install: ## Install app dependencies
	cd app && npm ci

test: ## Typecheck and run unit tests
	cd app && npm run typecheck && npm test

preview: ## Print a demo brief locally (no AWS needed)
	cd app && npm run preview

build: ## Bundle the Lambda into app/dist
	cd app && npm run build

init: ## terraform init with your backend.hcl
	terraform -chdir=infra init -backend-config=backend.hcl

plan: build ## Build, then show what would change in AWS
	terraform -chdir=infra plan

apply: build ## Build, then deploy
	terraform -chdir=infra apply

invoke: ## Run the brief now and send the email
	aws lambda invoke --function-name $(FUNCTION) --cli-binary-format raw-in-base64-out --payload '{}' /dev/stdout

invoke-dry: ## Build the brief in AWS and print it, without sending
	aws lambda invoke --function-name $(FUNCTION) --cli-binary-format raw-in-base64-out --payload '{"dryRun":true}' /dev/stdout

logs: ## Tail the Lambda logs
	aws logs tail /aws/lambda/$(FUNCTION) --follow
