# Open Policy Agent (OPA) — Complete Architectural & Operational Guide

[![CNCF Status](https://img.shields.io/badge/CNCF-Graduated-blue.svg)](https://www.cncf.io/projects/open-policy-agent/)
[![Docs](https://img.shields.io/badge/Docs-openpolicyagent.org%2Fdocs-brightgreen.svg)](https://www.openpolicyagent.org/docs)
[![GitHub](https://img.shields.io/badge/GitHub-open--policy--agent%2Fopa-black.svg?logo=github)](https://github.com/open-policy-agent/opa)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

> **Official Documentation:** [https://www.openpolicyagent.org/docs](https://www.openpolicyagent.org/docs)

The **Open Policy Agent (OPA)** (pronounced *"oh-pa"*) is an open-source, general-purpose policy engine that enables unified, context-aware policy enforcement across cloud-native environments, microservices, Kubernetes clusters, CI/CD pipelines, APIs, and data layers. 

Originally created by [Styra](https://www.styra.com) in 2016, OPA is a graduated project under the [Cloud Native Computing Foundation (CNCF)](https://www.cncf.io/).

---

## Table of Contents

- [1. Executive Summary: What is OPA?](#1-executive-summary-what-is-opa)
- [2. Core Philosophy: Decoupling Policy from Enforcement](#2-core-philosophy-decoupling-policy-from-enforcement)
- [3. Architecture & Operational Mechanics](#3-architecture--operational-mechanics)
  - [3.1 The Evaluation Cycle: Input, Data, and Decisions](#31-the-evaluation-cycle-input-data-and-decisions)
  - [3.2 Deployment Models (Sidecar, Daemon, Library, Wasm)](#32-deployment-models-sidecar-daemon-library-wasm)
- [4. The Rego Policy Language](#4-the-rego-policy-language)
  - [4.1 Why Rego?](#41-why-rego)
  - [4.2 Modern Rego (Rego v1) Syntax](#42-modern-rego-rego-v1-syntax)
  - [4.3 Rules: Complete vs. Partial Rules](#43-rules-complete-vs-partial-rules)
  - [4.4 Working with Collections & Comprehensions](#44-working-with-collections--comprehensions)
  - [4.5 Built-in Functions](#45-built-in-functions)
- [5. Concrete Rego Examples](#5-concrete-rego-examples)
  - [Example 1: Microservice HTTP API Authorization (RBAC + ABAC)](#example-1-microservice-http-api-authorization-rbac--abac)
  - [Example 2: Returning Rich Structured Decisions (Beyond Boolean)](#example-2-returning-rich-structured-decisions-beyond-boolean)
- [6. OPA Management APIs & Control Plane](#6-opa-management-apis--control-plane)
  - [Bundle API](#bundle-api)
  - [Decision Logs API](#decision-logs-api)
  - [Status & Health APIs](#status--health-apis)
  - [Discovery API](#discovery-api)
- [7. Primary Use Cases Across the Cloud Stack](#7-primary-use-cases-across-the-cloud-stack)
  - [7.1 Kubernetes Admission Control (Gatekeeper)](#71-kubernetes-admission-control-gatekeeper)
  - [7.2 Service Mesh & API Gateways (Envoy, Istio, Kong)](#72-service-mesh--api-gateways-envoy-istio-kong)
  - [7.3 Infrastructure as Code (IaC) & CI/CD (Conftest)](#73-infrastructure-as-code-iac--cicd-conftest)
  - [7.4 Application Authorization & Data Filtering](#74-application-authorization--data-filtering)
- [8. Hands-on Quickstart Guide](#8-hands-on-quickstart-guide)
  - [Step 1: Install the OPA CLI](#step-1-install-the-opa-cli)
  - [Step 2: Interactive REPL](#step-2-interactive-repl)
  - [Step 3: Evaluate Policies via CLI (`opa eval`)](#step-3-evaluate-policies-via-cli-opa-eval)
  - [Step 4: Run OPA as a REST Server](#step-4-run-opa-as-a-rest-server)
  - [Step 5: Query the REST API](#step-5-query-the-rest-api)
  - [Step 6: Unit Testing Policies (`opa test`)](#step-6-unit-testing-policies-opa-test)
- [9. Production Best Practices](#9-production-best-practices)
- [10. Ecosystem & Recommended Tools](#10-ecosystem--recommended-tools)
- [11. References & Official Links](#11-references--official-links)

---

## 1. Executive Summary: What is OPA?

In traditional software systems, policy rules (authorization, quota management, compliance constraints, admission criteria) are hardcoded inside application business logic, configuration files, scripts, or database queries. This creates serious operational hurdles:
- **Tight Coupling:** Any change to compliance or security rules requires recompiling, testing, and redeploying the application.
- **Inconsistent Enforcement:** Every language, microservice, or infrastructure tier implements security checks differently.
- **Lack of Visibility:** Auditing who allowed what action across disparate systems is extremely difficult.

**OPA solves this by providing a unified, declarative policy engine.** Instead of baking access logic into your service, your service delegates decision-making to OPA.

```
       +-------------------------------------------------------------+
       |                     Your Architecture                       |
       |                                                             |
       |   +------------------+             +--------------------+   |
       |   |  Service / PEP   |             |   OPA Engine / PDP |   |
       |   | (Enforces Policy)|             |  (Evaluates Logic) |   |
       |   +--------+---------+             +---------+----------+   |
       |            |                                 ^              |
       |            | 1. Query: What can user do?     |              |
       |            |    (JSON Request Context)       |              |
       |            +-------------------------------->+              |
       |            |                                 |              |
       |            | 2. Decision: allow=true / deny  |              |
       |            |    (Structured JSON Decision)   |              |
       |            +<--------------------------------+              |
       |            |                                                |
       +-------------------------------------------------------------+
```

---

## 2. Core Philosophy: Decoupling Policy from Enforcement

OPA enforces a clear architectural boundary between two distinct roles:

| Concept | Role | Description |
| :--- | :--- | :--- |
| **PEP** | **Policy Enforcement Point** | The service or component that receives a user action (e.g., an API gateway, Kubernetes API server, or backend web service). It captures the context and **enforces** the final decision (e.g., returns `403 Forbidden` or allows the request through). |
| **PDP** | **Policy Decision Point** | **OPA**. It receives queries from the PEP, evaluates declarative Rego policies against current data/state, and produces an authoritative policy decision. |

### Advantages of Decoupling
1. **Zero Downtime Updates:** Policies can be updated dynamically via bundle downloads without restarting or redeploying backend applications.
2. **Polyglot Consistency:** Python, Go, Java, Node.js, Kubernetes, and Terraform can all query the exact same policy engine using the exact same semantics.
3. **Auditable & Testable:** Policies are plain-text code (Policy-as-Code), versioned in Git, tested with automated test suites (`opa test`), and reviewed through standard Pull Requests.

---

## 3. Architecture & Operational Mechanics

### 3.1 The Evaluation Cycle: Input, Data, and Decisions

OPA evaluates decisions strictly in-memory for sub-millisecond execution latency.

```
              +--------------------------+
              |    External Base Data    |
              |   (Users, Roles, ACLs)   |
              +-------------+------------+
                            | (Loaded via Bundles / Push API)
                            v
+--------------+      +-----+-----+      +---------------+
| Input Query  | ---> |   OPA     | ---> | Policy Output |
| (JSON Event) |      | Evaluation|      | (JSON Result) |
+--------------+      +-----+-----+      +---------------+
                            ^
                            | (Evaluated against)
              +-------------+------------+
              |   Rego Policy Documents  |
              |   (Rules & Constraints)  |
              +--------------------------+
```

1. **`input` Document:** A JSON document sent by the PEP representing the event to evaluate (e.g., caller identity, HTTP method, URL path, headers, client IP, requested resource attributes).
2. **`data` Document:** Base contextual documents stored in OPA's memory (e.g., user-to-role mappings, department hierarchies, IP allowlists). This data can be pushed to OPA ahead of time or pulled asynchronously via **Bundles**.
3. **Policy Rules:** Written in Rego. Rules query `input` and `data` documents.
4. **Decision Output:** OPA returns a JSON document representing the evaluation result. This can be a simple boolean (`true`/`false`) or arbitrary structured data (e.g., reasons for denial, rate limit parameters, mutated configurations).

### 3.2 Deployment Models

To achieve ultra-low latency (< 1 ms per query), OPA is designed to run close to the enforcing service:

```
[ Deployment Topologies ]

1. Host-Local Sidecar (Most Common)
   Pod / VM:
   +---------------------------------------+
   |  [ App Container ]                    |
   |         | localhost:8181 (HTTP)       |
   |         v                             |
   |  [ OPA Sidecar Container ]            |
   +---------------------------------------+

2. Centralized / Daemonset Service
   [ App 1 ] ---\
   [ App 2 ] ----> [ OPA Daemon (Host or Cluster Level) ]
   [ App 3 ] ---/

3. In-Process Library (Go)
   [ Go Application (Imports github.com/open-policy-agent/opa/rego) ]

4. WebAssembly (Wasm)
   [ Browser / Edge Worker / Node.js ] <--- OPA compiled to Wasm target
```

- **Sidecar Container (Recommended for Microservices & Kubernetes):** Co-located with each application instance. Communication happens over `localhost` via HTTP REST or Unix domain sockets. Ensures high availability and zero network hops across cluster nodes.
- **Node-Level Daemon / DaemonSet:** Single OPA instance per Kubernetes node or virtual machine, serving multiple local workloads.
- **In-Process Go SDK:** Embeds OPA directly into Go binaries as an imported library (`github.com/open-policy-agent/opa/rego`), completely eliminating socket overhead.
- **WebAssembly (Wasm):** Policies compiled into standalone `.wasm` binaries for execution in Cloudflare Workers, Node.js, Envoy proxy filters, or browser environments.

---

## 4. The Rego Policy Language

### 4.1 Why Rego?

Rego (pronounced *"ray-go"*) is a high-level declarative query language inspired by Datalog.
- **Declarative:** You specify *what* conditions must be satisfied, rather than writing procedural loops and branches on *how* to execute checks.
- **First-class Support for Hierarchical Data:** Nested JSON objects, arrays, and sets are queried and traversed effortlessly.
- **Side-Effect Free:** Rego queries are pure functions of `input` and `data`; they cannot alter state or mutate input.

### 4.2 Modern Rego (Rego v1) Syntax

Modern OPA releases adhere to the **Rego v1** standard, which introduces explicit syntax (`if`, `contains`, `in`) to improve readability and eliminate ambiguities.

Always start modern Rego files with:
```rego
package authz

import rego.v1
```

### 4.3 Rules: Complete vs. Partial Rules

#### Complete Rules (Single value, such as a boolean or string)
```rego
package authz

import rego.v1

# Default value if no rule matches
default allow := false

# The rule succeeds (allow becomes true) only if ALL conditions match
allow if {
    input.user.role == "admin"
    input.method == "GET"
}
```

#### Partial Rules (Generating sets or collections)
Partial rules allow multiple matching definitions to contribute to a composite output (e.g., accumulating permission lists or error messages).

```rego
package compliance

import rego.v1

# Generate a set of all violation messages
violation contains msg if {
    input.security_group.ingress[_].cidr == "0.0.0.0/0"
    msg := "Security groups must not allow open ingress from 0.0.0.0/0"
}

violation contains msg if {
    not input.tags.Environment
    msg := "Resource is missing mandatory tag: Environment"
}
```

### 4.4 Working with Collections & Comprehensions

Rego provides intuitive comprehensions for arrays, sets, and objects:

```rego
package inventory

import rego.v1

# Array comprehension: extract all active user IDs
active_user_ids := [user.id | 
    some user in data.users
    user.active == true
]

# Set comprehension: unique departments of engineers
engineering_depts := {user.department | 
    some user in data.users
    user.title == "Software Engineer"
}

# Object comprehension: map ID to username
user_map := {user.id: user.name | 
    some user in data.users
}
```

### 4.5 Built-in Functions

OPA ships with over 150 built-in functions:
- **Strings & RegEx:** `startswith`, `endswith`, `regex.match`, `split`, `sprintf`
- **Networking & CIDRs:** `net.cidr_contains`, `net.cidr_overlap`, `net.ip_in_range`
- **Crypto & Tokens:** `io.jwt.decode`, `io.jwt.verify_rs256`, `crypto.sha256`
- **Time Operations:** `time.now_ns`, `time.weekday`, `time.parse_rfc3339_ns`
- **Runtime HTTP:** `http.send` (fetches remote context dynamically during evaluation)

---

## 5. Concrete Rego Examples

### Example 1: Microservice HTTP API Authorization (RBAC + ABAC)

This policy protects a banking microservice. It allows:
1. `admin` users full access.
2. `teller` users access to view accounts in their assigned branch during business hours.
3. Account owners access to read their own account data.

```rego
package http.authz

import rego.v1

default allow := false

# Rule 1: Admins have unrestricted access
allow if input.user.role == "admin"

# Rule 2: Account owners can read their own account
allow if {
    input.method == "GET"
    input.path == ["accounts", input.user.account_id]
}

# Rule 3: Branch tellers can inspect accounts belonging to their branch
allow if {
    input.user.role == "teller"
    input.method == "GET"
    
    # Path format: ["accounts", <account_id>]
    input.path = ["accounts", account_id]
    
    # Lookup branch from base data
    target_account := data.accounts[account_id]
    target_account.branch_code == input.user.branch_code
}
```

### Example 2: Returning Rich Structured Decisions (Beyond Boolean)

OPA is **not limited to true/false answers**. It can return arbitrary JSON documents (e.g., error arrays, HTTP headers to inject, routing destinations, or filtering criteria).

```rego
package api.decision

import rego.v1

# Structured decision response
decision := {
    "allowed": is_allowed,
    "reasons": denial_reasons,
    "headers": injected_headers,
    "audit_level": audit_level
}

default is_allowed := false
is_allowed if count(denial_reasons) == 0

# Collect all denial reasons
denial_reasons contains "Missing Bearer Token" if {
    not input.headers.authorization
}

denial_reasons contains "IP Address Blocked" if {
    net.cidr_contains("198.51.100.0/24", input.client_ip)
}

# Dynamic headers passed back to the API Gateway
injected_headers := {
    "X-User-ID": input.user.id,
    "X-Tenant-ID": input.user.tenant_id,
    "X-Decision-Origin": "OPA-Policy-Cluster"
}

audit_level := "HIGH" if input.method in ["POST", "PUT", "DELETE"]
audit_level := "LOW" if input.method == "GET"
```

---

## 6. OPA Management APIs & Control Plane

When operating OPA at scale across dozens or thousands of nodes, centralized management is required. OPA includes built-in background management APIs:

```
                      +-----------------------------+
                      |   Central Control Plane     |
                      |  (Styra DAS / Custom HTTP)  |
                      +--------------+--------------+
                                     ^
        +----------------------------+----------------------------+
        | (Bundles: Polled)          | (Logs: Pushed)             | (Status: Pushed)
        v                            |                            |
+-------+------+              +------+-------+             +------+-------+
|  OPA Node 1  |              |  OPA Node 2  |             |  OPA Node N  |
+--------------+              +--------------+             +--------------+
```

### Bundle API
Enables OPA to periodically download policy bundles (`.tar.gz` containing Rego files and data files) from an HTTP server or S3 bucket. Bundles support cryptographic digital signatures (X.509/cosign) to ensure policy authenticity and integrity.

### Decision Logs API
Every query evaluated by OPA can be captured as an audit record containing:
- Exact timestamp and decision ID
- Input query payload
- Returned decision output
- Policy execution latency and metrics

OPA buffers these logs locally and periodically pushes them in batches to your SIEM, Elasticsearch, S3, or Splunk.

### Status & Health APIs
- `GET /health` (`/health?plugins`): Liveness and readiness endpoints for Kubernetes probes.
- Status API: Periodically reports bundle version currently loaded, CPU/memory metrics, and error rates to the control plane.

### Discovery API
Allows OPA instances to boot with minimal bootstrap configuration and download their full configuration (which bundle sources to track, log shipping endpoints, credentials) from a central service.

---

## 7. Primary Use Cases Across the Cloud Stack

| Layer | Technology | Problem Solved by OPA |
| :--- | :--- | :--- |
| **Containers & Orchestration** | **Kubernetes Admission Control (Gatekeeper)** | Enforce cluster hygiene: disallow privileged containers, mandate resource requests/limits, enforce image registry whitelists, block ingress host collisions. |
| **API Gateways & Service Mesh** | **Envoy, Istio, Traefik, Kong, NGINX** | Microservice-to-microservice authorization, JWT verification, rate-limit policies, path and method level RBAC/ABAC. |
| **Infrastructure as Code (IaC)** | **Terraform, CloudFormation, Conftest** | Shift-left security in CI/CD: scan Terraform plans to prevent public S3 buckets, unencrypted databases, or non-compliant VPC configurations before `terraform apply`. |
| **Data Filtering & Application Auth** | **SQL databases, GraphQL, Elasticsearch** | Compile Rego rules into SQL `WHERE` clauses (Partial Evaluation), avoiding fetching unpermitted records into memory. |
| **Software Supply Chain & CI/CD** | **GitHub Actions, Tekton, GitLab CI** | Validate that container images have valid Cosign signatures and passed vulnerability scans before deployment. |

### 7.1 Kubernetes Admission Control (Gatekeeper)
[OPA Gatekeeper](https://open-policy-agent.github.io/gatekeeper/website/) is the official Kubernetes-native admission controller. It wraps OPA inside Custom Resource Definitions (CRDs):
- **ConstraintTemplates:** Define the Rego logic and configurable parameters.
- **Constraints:** Instantiate the template with specific parameters against selected Kubernetes resources.

### 7.2 Service Mesh & API Gateways (Envoy)
OPA provides an official plugin implementing Envoy's `External Authorization (ext_authz)` gRPC filter. Envoy intercepts inbound HTTP/gRPC requests and queries OPA before forwarding traffic to upstream services.

### 7.3 Infrastructure as Code (IaC) via Conftest
[Conftest](https://www.conftest.dev/) allows developers to run Rego policies directly against static configuration files (Kubernetes YAML, Terraform HCL/JSON, Dockerfiles, Helm charts) in local shells or CI pipelines.

---

## 8. Hands-on Quickstart Guide

### Step 1: Install the OPA CLI

#### macOS / Linux
```bash
# macOS via Homebrew
brew install opa

# Linux binary download
curl -L -o opa https://openpolicyagent.org/downloads/latest/opa_linux_amd64
chmod 755 ./opa
sudo mv ./opa /usr/local/bin/
```

#### Windows
```powershell
# Windows via Winget
winget install OpenPolicyAgent.OPA

# Or via Chocolatey
choco install opa

# Or direct download via PowerShell
Invoke-WebRequest -Uri https://openpolicyagent.org/downloads/latest/opa_windows_amd64.exe -OutFile opa.exe
```

#### Docker
```bash
docker pull openpolicyagent/opa:latest
```

Verify installation:
```bash
opa version
```

---

### Step 2: Interactive REPL

Start the interactive Rego shell:
```bash
opa run
```

Try evaluating Rego expressions directly in the REPL:
```rego
> import rego.v1
> 1 + 2
3
> ["alice", "bob", "charlie"][_] == "bob"
true
> x := [1, 2, 3]; double := [n * 2 | some n in x]
```
Type `exit` or press `Ctrl+D` to quit.

---

### Step 3: Evaluate Policies via CLI (`opa eval`)

Create a policy file named `policy.rego`:

```rego
package example.authz

import rego.v1

default allow := false

# Allow if the user has the 'admin' role
allow if input.user.role == "admin"

# Allow if it's a GET request to a public route
allow if {
    input.method == "GET"
    startswith(input.path, "/public/")
}
```

Create an `input.json` file:
```json
{
  "user": {
    "name": "alice",
    "role": "admin"
  },
  "method": "POST",
  "path": "/api/v1/resource"
}
```

Run evaluation from your terminal:
```bash
opa eval --data policy.rego --input input.json "data.example.authz.allow"
```

**Output:**
```json
{
  "result": [
    {
      "expressions": [
        {
          "value": true,
          "text": "data.example.authz.allow",
          "location": {
            "row": 1,
            "col": 1
          }
        }
      ]
    }
  ]
}
```

---

### Step 4: Run OPA as a REST Server

Start OPA listening on port 8181 and load your policy:
```bash
opa run --server policy.rego
```

OPA is now listening at `http://localhost:8181`.

---

### Step 5: Query the REST API

Query OPA using `curl` or PowerShell:

#### Using `curl` (Linux / macOS):
```bash
curl -X POST http://localhost:8181/v1/data/example/authz/allow \
  -H "Content-Type: application/json" \
  -d '{
    "input": {
      "user": { "name": "bob", "role": "viewer" },
      "method": "GET",
      "path": "/public/documentation"
    }
  }'
```

#### Using PowerShell (Windows):
```powershell
$body = @{
    input = @{
        user = @{ name = "bob"; role = "viewer" }
        method = "GET"
        path = "/public/documentation"
    }
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:8181/v1/data/example/authz/allow" `
                  -Method Post `
                  -ContentType "application/json" `
                  -Body $body
```

**Response:**
```json
{
  "result": true
}
```

---

### Step 6: Unit Testing Policies (`opa test`)

OPA includes an integrated unit testing framework. Test files follow the naming convention `*_test.rego`.

Create `policy_test.rego`:

```rego
package example.authz_test

import rego.v1
import data.example.authz

# Test case 1: Admins can do anything
test_admin_allowed if {
    authz.allow with input as {
        "user": {"role": "admin"},
        "method": "DELETE",
        "path": "/api/v1/users"
    }
}

# Test case 2: Anonymous users can read public path
test_public_get_allowed if {
    authz.allow with input as {
        "user": {"role": "anonymous"},
        "method": "GET",
        "path": "/public/terms"
    }
}

# Test case 3: Regular users cannot perform POST to sensitive paths
test_regular_user_denied if {
    not authz.allow with input as {
        "user": {"role": "user"},
        "method": "POST",
        "path": "/admin/settings"
    }
}
```

Execute tests:
```bash
opa test . -v
```

**Output:**
```
data.example.authz_test.test_admin_allowed: PASS (432.1µs)
data.example.authz_test.test_public_get_allowed: PASS (189.4µs)
data.example.authz_test.test_regular_user_denied: PASS (164.2µs)
--------------------------------------------------------------------------------
PASS: 3/3
```

---

## 9. Production Best Practices

1. **Always Use `rego.v1`:**
   Start all new policies with `import rego.v1`. It prevents subtle syntax traps and ensures future compatibility.
2. **Explicit Defaults:**
   Always declare `default allow := false` to enforce secure-by-default behavior.
3. **Keep Context In-Memory (Push > Pull):**
   Avoid calling remote services via `http.send` inside hot evaluation paths. Instead, replicate reference data into OPA asynchronously using Bundles or the Data API.
4. **Leverage Rule Indexing:**
   OPA automatically builds hash tables for rules checking exact equality on primitive fields (e.g. `input.action == "read"`). Place equality checks early in rule bodies to take advantage of OPA's query compiler indexer.
5. **Linting and Formatting:**
   Run `opa fmt -w .` and `opa check --strict .` in your pre-commit hooks and CI pipelines.
6. **Benchmark Performance:**
   Use `opa bench --benchmem` to identify inefficient set iterations, high memory allocations, or redundant traversals.

---

## 10. Ecosystem & Recommended Tools

- **[OPA Gatekeeper](https://github.com/open-policy-agent/gatekeeper):** Kubernetes admission controller with auditing and mutation support.
- **[Conftest](https://www.conftest.dev/):** Command-line tool to test configuration files (YAML, JSON, Terraform, Dockerfile) against Rego policies.
- **[Rego Playground](https://play.openpolicyagent.org/):** Official browser-based playground to write, test, share, and debug Rego policies interactively.
- **[VS Code OPA Extension](https://marketplace.visualstudio.com/items?itemName=tsandall.opa):** Syntax highlighting, real-time evaluation, coverage analysis, and debugging in Visual Studio Code.
- **[Styra DAS (Declarative Authorization Service)](https://www.styra.com/):** Enterprise control plane for managing, distributing, and monitoring OPA at scale.

---

## 11. References & Official Links

- **Official Documentation:** [https://www.openpolicyagent.org/docs](https://www.openpolicyagent.org/docs)
- **Policy Language Reference:** [https://www.openpolicyagent.org/docs/latest/policy-language/](https://www.openpolicyagent.org/docs/latest/policy-language/)
- **Built-in Functions Catalog:** [https://www.openpolicyagent.org/docs/latest/policy-reference/](https://www.openpolicyagent.org/docs/latest/policy-reference/)
- **Deployment Best Practices:** [https://www.openpolicyagent.org/docs/latest/deployments/](https://www.openpolicyagent.org/docs/latest/deployments/)
- **OPA GitHub Repository:** [https://github.com/open-policy-agent/opa](https://github.com/open-policy-agent/opa)
- **Community Slack:** [https://slack.openpolicyagent.org/](https://slack.openpolicyagent.org/)
- **CNCF Project Page:** [https://www.cncf.io/projects/open-policy-agent/](https://www.cncf.io/projects/open-policy-agent/)
