# ERPNext Role Cleanup

Standalone Frappe app for tracking app-owned roles and safely cleaning orphaned roles when another app is uninstalled. Target: Frappe / ERPNext v16. Package: `role_cleanup`.

## Features
- Explicit ownership registry; no guessing from role names.
- Desk dashboard to register roles, preview cleanup and review audit logs.
- Frappe `before_app_uninstall` lifecycle hook.
- Scans database-backed DocType Link fields targeting Role.
- Deletes through normal Frappe document validation (never force-deletes).
- Audit records for deleted, skipped and failed candidates.
- Dry-run preview; no scheduled blanket deletion.

## Ownership is explicit
Frappe Role records do not have a universal owning-app field. Register each app-owned role in **Role Cleanup Ownership** or call `role_cleanup.api.register_role(role, app_name)`. Existing roles need one-time registration. Unregistered roles are never considered.

## Install
```bash
bench get-app https://github.com/ANVIREXMORANTA-HOLDING-PRIVATE-LIMITED/cleanner --branch feature/erpnext-v16-role-cleanup
bench --site your-site-name install-app role_cleanup
bench --site your-site-name migrate
```

## Register a role from the owning app
```python
from role_cleanup.api import register_role
register_role("Stock Reconciliation Operator", "my_stock_extension")
```
Call after creating the Role. The app name must match Frappe's uninstall app slug. System Manager permission is required for the whitelisted API.

## Uninstall behavior
When Frappe uninstalls another app, the `before_app_uninstall` hook receives its app name. Only active ownership records for that exact app are considered. Link-field references to Role block deletion. Frappe's own `frappe.delete_doc` validations remain enabled. Ownership is removed only after successful role deletion.

## Reference detection limits
Generic scanning cannot find role names embedded in arbitrary Python/JavaScript, raw SQL, JSON text, external integrations, or custom logic without Link fields. Review custom app code and test on staging. Metadata/database scan errors fail closed.

## Manual use
Open **Role Cleanup Dashboard** as System Manager. Preview never deletes. Manual destructive cleanup is blocked while the owning app is still installed; normal uninstall is the supported automatic path.

## Tests
```bash
bench --site your-site-name run-tests --app role_cleanup
```

Back up the site and test on staging before production uninstalls.
