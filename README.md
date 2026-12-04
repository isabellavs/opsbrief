# opsbrief

[![ci](https://github.com/isabellavs/opsbrief/actions/workflows/ci.yml/badge.svg)](https://github.com/isabellavs/opsbrief/actions/workflows/ci.yml)

A morning brief for an engineering lead. Every weekday at 07:30 it collects what needs attention across code and cloud (pull requests waiting for review, certificates about to expire, old access keys, notes to self), ranks it with rules you can read, and sends one short email.

It runs serverless on AWS, is deployed entirely with Terraform, and costs well under US$1 a month.

> **Status:** in progress. See the [roadmap](#roadmap).

## How it works

```mermaid
flowchart TD
    S["EventBridge Scheduler<br/>weekdays 07:30 SAST"] --> L["Lambda (TypeScript)<br/>collect, rank, format"]
    L --> G["GitHub API<br/>review requests, issues"]
    L --> A["AWS APIs (read-only)<br/>certificates, keys, budgets"]
    L --> D["DynamoDB<br/>quick-capture inbox"]
    Q["Quick capture<br/>from a phone"] --> D
    L --> E["SES<br/>one email"]
```

1. **Collect.** Each source runs in parallel with a timeout. A source that fails is listed at the bottom of the email; it never stops the brief from going out, so silence never means "nothing to do".
2. **Rank.** Every item gets points for severity, time spent waiting and how close its deadline is. Each point comes with a reason that is shown in the brief, e.g. `high (+60) · waiting 3d (+15)`.
3. **Send.** One email, highest score first, at most 15 items.

Example output (from the demo source, `make preview`):

```text
Subject: opsbrief · Fri 4 Dec · 4 items, 1 urgent

1. [high] IAM access key for user ci-deployer is 120 days old
   demo · high (+60) · waiting 30d (+40)
2. [high] Review requested: example-org/payments-api#128 Add retry to webhook consumer
   demo · high (+60) · waiting 3d (+15)
   https://github.com/example-org/payments-api/pull/128
3. [normal] Note to self: chase the vendor about the SLA renewal
   demo · normal (+30) · waiting 1d (+5) · due in 1d (+30)
4. [normal] TLS certificate for api.example.com expires soon
   demo · normal (+30) · due in 12d (+10)
```

## Design decisions

- **Serverless, scheduled.** Nothing runs between briefs, so there is nothing to patch and almost nothing to pay for.
- **Least privilege.** The Lambda can write its own logs and send email from verified addresses, nothing else. The scheduler can invoke this one function, and only from this account.
- **Explainable ranking.** Plain rules instead of a model, so the order of the brief can always be explained and tested.
- **Fail soft.** One broken source degrades the brief; it does not cancel it.
- **Testable core.** Collection, ranking and formatting have no AWS dependencies. AWS is wired in only in `handler.ts`.
- **Safe retries.** One Lambda retry covers a transient SES error without risking a stream of duplicate emails.

## Cost

| Service | Usage | Monthly cost |
| --- | --- | --- |
| Lambda | ~22 runs | $0 (always-free tier) |
| EventBridge Scheduler | ~22 invocations | $0 (free tier) |
| SES | ~22 emails | < $0.01 |
| CloudWatch Logs | a few KB, 14-day retention | ~$0 |
| S3 (Terraform state) | a few KB | ~$0 |
| Secrets Manager (from session 3) | 1–2 secrets | $0.40–0.80 |

An account-wide AWS Budget alerts at 80% of US$5 (actual) and 100% (forecast).

## Security

- No credentials in the repository. Local settings live in `.envrc.local`, `terraform.tfvars` and `backend.hcl`, all git-ignored; examples are committed instead.
- Three layers stop a deploy into the wrong AWS account: direnv clears inherited credentials, Terraform's `allowed_account_ids`, and a `make` account check.
- Terraform state is stored in a versioned, private S3 bucket with native S3 locking.
- Third-party tokens (GitHub, from session 3) are kept in Secrets Manager and read at run time.
- CI runs with read-only repository permissions.

## Getting started

You need: an AWS account you own, the AWS CLI v2 with a profile for that account, [direnv](https://direnv.net), Terraform 1.10 or later, Node.js 22 or later, and `make`.

### Keeping it separate from other AWS accounts

The repo's `.envrc` makes sure nothing here can touch another account, such as an employer's, even when the shell is set up for one:

- On entering the directory, direnv clears any AWS keys, session tokens and `AWS_PROFILE` already in the shell, then loads your personal profile from `.envrc.local` (git-ignored). Leaving the directory restores the previous settings.
- Terraform's AWS provider only accepts the account in `OPSBRIEF_ACCOUNT_ID` (`allowed_account_ids`), and stops otherwise.
- Every `make` target that talks to AWS first checks `aws sts get-caller-identity` against that same account.

```sh
cp .envrc.local.example .envrc.local   # set AWS_PROFILE and OPSBRIEF_ACCOUNT_ID
direnv allow
make check-account
```

**1. Try it locally (no AWS):**

```sh
make install
make test
make preview
```

**2. Create a bucket for Terraform state (once, inside the repo so direnv is active):**

```sh
make check-account
BUCKET="opsbrief-tfstate-${OPSBRIEF_ACCOUNT_ID}"
aws s3api create-bucket --bucket "$BUCKET" --region eu-west-1 \
  --create-bucket-configuration LocationConstraint=eu-west-1
aws s3api put-bucket-versioning --bucket "$BUCKET" \
  --versioning-configuration Status=Enabled
aws s3api put-public-access-block --bucket "$BUCKET" \
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
```

**3. Configure:**

```sh
cp infra/backend.hcl.example infra/backend.hcl             # set the bucket name
cp infra/terraform.tfvars.example infra/terraform.tfvars   # set your email addresses
```

**4. Deploy:**

```sh
make init
make plan
make apply
```

AWS sends a verification email to each address. Click the links before the first run.

**5. Run it:**

```sh
make invoke-dry   # builds the brief in AWS and prints it, sends nothing
make invoke       # sends the email now
```

If the email doesn't arrive, check your spam folder. Sending from a personal mailbox address through SES often lands there; verifying your own domain fixes that.

Run `make help` for every command.

## Repository layout

```text
app/
  src/
    handler.ts        Lambda entry point: wires in AWS
    brief.ts          collect → rank → format → send
    collect.ts        runs sources in parallel, with timeouts
    rank.ts           scoring rules
    format.ts         subject, text and HTML email
    sources/          one file per source
  test/               unit tests (Vitest)
infra/                Terraform: Lambda, schedule, IAM, SES, budget
.github/workflows/    CI: typecheck, tests, build, terraform fmt and validate
.envrc                direnv: pins this repo to your personal AWS account
```

## Roadmap

Built in short sessions, each ending with something deployed and working.

- [ ] 1. Repository, Terraform state, scheduled Lambda that emails a demo brief
- [ ] 2. CI deploys: GitHub Actions signs in to AWS with OIDC (no stored keys), posts `terraform plan` on pull requests
- [ ] 3. GitHub source: review requests and assigned issues across organisations
- [ ] 4. AWS hygiene source: certificate expiry, access key age
- [ ] 5. AWS Budgets and Security Hub findings
- [ ] 6. Quick capture: send a note from a phone into the inbox table
- [ ] 7. Ranking and email layout improvements
- [ ] 8. Integration tests
- [ ] 9. Architecture and threat-model write-up
- [ ] 10. Screenshot of a real brief, v1.0

## License

[MIT](LICENSE)
