# Role Cleaner for ERPNext v16

Role Cleaner helps administrators review existing ERPNext roles and remove selected roles directly, without first registering them to an owning app.

## Direct role cleanup

1. Install the app and run migrations.
2. Create or assign the **Role Cleanup Admin** role to trusted administrators (System Manager also has access).
3. Open **Role Cleanup Dashboard** from the Awesome Bar.
4. Search and select existing roles, then choose **Preview selected**.
5. Review the safety results. Roles assigned to users or referenced by database Link fields are blocked.
6. Choose **Delete selected** and type `DELETE` to confirm. Only roles that pass the checks are eligible.

The dashboard shows detected user assignments and Link-field references. Deletions use Frappe's normal document deletion validation and are recorded in **Role Cleanup Log**.

## Safety notes

- Built-in and administrative roles are protected from direct deletion.
- Roles assigned to users or referenced through database Link fields are blocked.
- Frappe's own delete validations remain enabled.
- The scanner cannot discover every reference embedded in custom Python/JavaScript, raw SQL, JSON text, external integrations, or application-specific logic.
- Back up your site and test on staging before cleanup. Review custom app code and integrations before deleting roles.

## Installation

```bash
bench get-app https://github.com/ANVIREXMORANTA-HOLDING-PRIVATE-LIMITED/cleanner --branch feature/direct-role-cleanup-manager
bench --site your-site-name install-app role_cleanup
bench --site your-site-name migrate
```

## Permissions

The app creates a **Role Cleanup Admin** role during installation. Assign it only to trusted users. System Managers can also access the manager. If the role was not created automatically on an existing installation, run:

```bash
bench --site your-site-name console
```

Then:

```python
import frappe
if not frappe.db.exists("Role", "Role Cleanup Admin"):
    frappe.get_doc({"doctype": "Role", "role_name": "Role Cleanup Admin", "desk_access": 1}).insert(ignore_permissions=True)
frappe.db.commit()
```

## Automated app-uninstall cleanup

The original ownership-based workflow remains available for apps that explicitly register their own roles. Direct manual cleanup is available independently through the dashboard.

## Tests

```bash
bench --site your-site-name run-tests --app role_cleanup
```
