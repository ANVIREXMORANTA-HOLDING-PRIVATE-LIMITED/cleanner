# Role Cleaner for ERPNext v16

A standalone Frappe app for reviewing, auditing, and safely cleaning up roles.

## Role Cleaner workspace
After installation, open the **Role Cleaner** workspace from Desk. Use its **Role Cleanup Manager** entry to open the dashboard. The dashboard includes role inventory, usage indicators, filters, multi-select, preview, explicit delete confirmation, and recent audit activity.

## Direct cleanup
1. Assign **Role Cleanup Admin** to trusted administrators (System Manager also has access).
2. Open **Role Cleaner** from Desk.
3. Open **Role Cleanup Manager**.
4. Search and select roles. Use **Preview selected** before deletion.
5. Select **Delete eligible**, review the confirmation, and type `DELETE`.
6. Review results in **Cleanup Audit Log**.

The server rechecks usage immediately before deletion. Roles assigned to users, referenced by database Link fields, registered to an owning app, or protected as system/admin roles are not eligible. Deletions use Frappe's normal document deletion validations and are audited.

## Safety limits
Database Link scanning cannot detect references embedded in arbitrary Python/JavaScript, raw SQL, free-text/JSON fields, external integrations, or custom app logic. A role that appears unused may still be required by code. Back up the site, inspect custom apps, and test on staging before production cleanup.

## Installation
```bash
bench get-app https://github.com/ANVIREXMORANTA-HOLDING-PRIVATE-LIMITED/cleanner
bench --site your-site-name install-app role_cleanup
bench --site your-site-name migrate
```

## App-owned roles
For roles owned by another app, register them explicitly with `role_cleanup.api.register_role(role, app_name)`. The existing `before_app_uninstall` hook handles only roles registered to the app being uninstalled. Manual cleanup and app-uninstall cleanup are separate workflows.

## Tests
```bash
bench --site your-site-name run-tests --app role_cleanup
```
