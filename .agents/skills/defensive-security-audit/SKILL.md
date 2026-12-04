---
name: defensive-security-audit
description: "Passive cybersecurity and defensive code auditing skill. Use when reviewing code for security weaknesses (SAST), auditing dependencies for known CVEs, scanning repositories for exposed secrets or API tokens, and enforcing OWASP secure coding standards. 100% defensive and non-offensive."
---

# Defensive Security & Codebase Protection

This skill provides operational workflows for **passive protection, vulnerability auditing, and codebase hardening**.

> [!IMPORTANT]
> **Strict Non-Offensive & Defensive-Only Policy**:
> This skill is strictly scoped to defensive auditing, secret detection, patching, and secure development. It never performs penetration testing, exploitation, or attack payload generation.

---

## Capabilities & Defensive Tooling

| Task | Tool | Method | Action |
|---|---|---|---|
| **Static Code Analysis (SAST)** | `bandit` | AST Parsing | Detects injection risks, shell executions, unsafe YAML/pickle, weak ciphers. |
| **Dependency CVE Auditing** | `pip-audit` | OSV/PyPA Database | Scans installed packages and `requirements.txt` against known CVEs. |
| **Secret & Credential Scan** | `tools/security_auditor.py` | Regex & Entropy | Detects exposed API keys, private keys, and passwords before commit. |
| **Dependency Isolation** | Virtual Environments | Local Scoping | Prevents global library pollution and malicious package cross-contamination. |

---

## 1. Running a Defensive Code Audit (SAST)

Scan Python source files for potential security weaknesses using Bandit:

```bash
# Scan a directory recursively for medium/high severity security issues
python -m bandit -r . -ll

# Output audit results in JSON format
python -m bandit -r src/ -f json -o security_report.json
```

### Common Flaws Detected & Remediations:
* **Command Injection (`B602/B605`)**:
  * *Flaw*: `subprocess.Popen("rm -rf " + user_input, shell=True)`
  * *Fix*: Always pass argument lists with `shell=False`: `subprocess.run(["rm", "-rf", user_input])`
* **Unsafe Deserialization (`B301/B506`)**:
  * *Flaw*: `pickle.loads(untrusted_data)` or `yaml.load(data)`
  * *Fix*: Use `json.loads()` or `yaml.safe_load(data)`
* **SQL Injection (`B608`)**:
  * *Flaw*: `cursor.execute(f"SELECT * FROM users WHERE id = '{uid}'")`
  * *Fix*: Use parameterized queries: `cursor.execute("SELECT * FROM users WHERE id = %s", (uid,))`

---

## 2. Auditing Third-Party Packages for Known CVEs

Audit your virtual environment or `requirements.txt` against the open-source PyPA vulnerability database:

```bash
# Audit the active Python environment
python -m pip_audit

# Audit a specific requirements file
python -m pip_audit -r requirements.txt
```

---

## 3. Secret & Credential Leak Detection

Prevent accidental commits of sensitive tokens:

```bash
# Run local secret scan across project files
python tools/security_auditor.py --dir . --mode secrets
```

Ensure sensitive files are ignored in `.gitignore`:
```gitignore
.env
.env.*
*.pem
*.key
credentials.json
service-account.json
```

---

## 4. Unified Defensive Security Runner

Execute a comprehensive defensive review covering code, dependencies, and credentials:

```bash
python tools/security_auditor.py --dir . --mode full --output defensive_audit.json
```
