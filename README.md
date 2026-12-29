# Shift-Left DevSecOps Pipeline — OWASP NodeGoat Lab

An automated, zero-cost **Shift-Left Application Security (DevSecOps)** pipeline built on GitHub Actions for an intentionally vulnerable Node.js application (OWASP NodeGoat).

Rather than relying on late-stage manual scanning, this repository demonstrates how to embed automated security guardrails directly into the Pull Request (PR) workflow—catching hardcoded secrets, OWASP Top 10 vulnerabilities, third-party CVEs, and custom anti-patterns before code reaches `master`.

---

## Pipeline Architecture

Every `push` and `pull_request` targeting `master` triggers four parallel security gates defined in [`.github/workflows/devsecops.yml`](.github/workflows/devsecops.yml):

| Gate | Tool | Security Control | Enforcement Mode |
| :--- | :--- | :--- | :--- |
| **1. Secret Scanning** | **Gitleaks** (Docker) | Scans full git commit history (`fetch-depth: 0`) for leaked API keys, tokens, and credentials | **Blocking** (`--exit-code 1`) |
| **2. SAST (Baseline)** | **Semgrep** (`p/owasp-top-ten`) | Static analysis for injection flaws, XSS, insecure crypto, and OWASP Top 10 patterns | **Blocking** (`--error`) |
| **3. Custom SAST Guardrail** | **Semgrep** (`.semgrep/`) | Enforces organization-specific secure coding standards on every PR | **Blocking** (`--error`) |
| **4. SCA & Supply Chain** | **Trivy** (Docker) + **Syft** | Scans dependencies for `HIGH`/`CRITICAL` CVEs and exports a **CycloneDX JSON SBOM** artifact | **Audit** (`--exit-code 0`) |

> **Supply-Chain Hardening Note:** Core scanners (Gitleaks, Semgrep, Trivy) are executed directly via official container images rather than unverified third-party GitHub Action wrappers, reducing CI/CD dependency risk.

---

## Custom Semgrep Rule: Blocking Hardcoded JWT Secrets

Out-of-the-box scanners generate noise; custom rules enforce high-signal, zero-false-positive guardrails tailored to an engineering team's stack.

* **Rule File:** [`.semgrep/custom-jwt-rule.yml`](.semgrep/custom-jwt-rule.yml)
* **Target:** Detects hardcoded string literals passed as signing secrets to `jwt.sign()` while explicitly allowing environment variables (`process.env.*`).
* **Mapping:** `OWASP A02:2021 – Cryptographic Failures` | `CWE-798: Use of Hard-coded Credentials`

### Developer Feedback Loop (Red → Green PR Proof)

1. **Vulnerable PR Blocked (Red):** A feature branch (`test/insecure-jwt`) introduced `test-jwt-auth.js` containing a hardcoded JWT signing secret. The `Custom SAST Rule (Semgrep)` job failed the PR and pointed directly to the offending line.
   * *(Replace this line with your screenshot of the Red PR check / Semgrep log)*
2. **Remediated PR Passed (Green):** Replacing the hardcoded string with `process.env.JWT_SECRET` on the same branch automatically re-triggered the pipeline, flipped the check to green, and allowed the PR to merge cleanly.
   * *(Replace this line with your screenshot of the Green PR check)*

---

## Production Rollout & Developer Velocity Strategy

Rolling out CI/CD security on a legacy codebase requires balancing risk reduction with engineering velocity:

1. **Audit Before Enforcing:** Third-party dependency scanning (Trivy SCA) starts in **audit mode (`--exit-code 0`)** to inventory existing technical debt without halting releases. Once baseline CVEs are triaged, enforcement flips to blocking on *new* `CRITICAL`/`HIGH` vulnerabilities.
2. **Baseline Suppression for Legacy Secrets:** Initial Gitleaks runs flagged 5 pre-existing secrets in NodeGoat's history. In production, active credentials are rotated immediately, while verified test/dummy fixtures are baselined via `.gitleaksignore` fingerprints so the gate only blocks newly introduced leaks.
3. **False-Positive Governance:** Exceptions are handled transparently via `.semgrepignore` or inline `// nosemgrep` comments paired with a mandatory justification and security review.
4. **Continuous SBOM Inventory:** Every workflow run uploads `cyclonedx-sbom` (`sbom.cdx.json`) as a build artifact. When a new zero-day (e.g., Log4Shell or a critical npm CVE) drops, security teams can query SBOMs across repositories in seconds without triggering full rescans.

---

## Key Takeaways & Skills Demonstrated

* **Shift-Left CI/CD Engineering:** GitHub Actions workflow design, parallel job execution, and artifact management.
* **Custom SAST Authoring:** Writing pattern-based Semgrep rules with `pattern-not` exclusions to eliminate false positives.
* **Software Supply Chain Security:** Automated SCA triage and CycloneDX SBOM generation.
* **AppSec Program Thinking:** Phased audit-to-enforce rollouts that protect production without breaking developer velocity.

---

## Architecture Threat Model (STRIDE)

Built using **OWASP Threat Dragon** following Adam Shostack's 4-Question Framework across two trust boundaries (**Application Server Zone** and **Internal Data Zone**).

![NodeGoat STRIDE Data Flow Diagram](threat-models/nodegoat-stride-dfd.png)

* **Coverage:** 8 engineering-level threats spanning all six STRIDE categories (`Spoofing`, `Tampering`, `Repudiation`, `Information Disclosure`, `Denial of Service`, `Elevation of Privilege`).
* **Artifacts:** [Full Threat Model Report (PDF)](threat-models/nodegoat-stride-report.pdf) | [Threat Dragon Source (JSON)](threat-models/NodeGoat%20Web%20%26%20API%20Threat%20Model.json)
