"""API for registering and safely cleaning app-owned roles."""
import json
import frappe
from frappe.utils import now_datetime

OWNERSHIP = "Role Cleanup Ownership"
LOG = "Role Cleanup Log"
INTERNAL_DOCTYPES = {OWNERSHIP, LOG}


def _require_manager():
    if frappe.session.user == "Guest" or not (frappe.has_role("System Manager") or frappe.has_role("Role Cleanup Admin")):
        frappe.throw("Only System Managers can manage role cleanup.", frappe.PermissionError)


@frappe.whitelist()
def register_role(role: str, app_name: str, notes: str | None = None):
    _require_manager()
    role, app_name = (role or "").strip(), (app_name or "").strip()
    if not role or not app_name:
        frappe.throw("Both role and app name are required.")
    if app_name == "role_cleanup":
        frappe.throw("The cleanup app cannot own its internal roles.")
    if not frappe.db.exists("Role", role):
        frappe.throw(f"Role does not exist: {role}")
    existing = frappe.db.get_value(OWNERSHIP, {"role": role}, "name")
    if existing:
        doc = frappe.get_doc(OWNERSHIP, existing)
        if doc.app_name != app_name:
            frappe.throw(f"{role} is already registered to {doc.app_name}.")
        doc.is_active, doc.notes = 1, notes
        doc.save()
    else:
        doc = frappe.get_doc({"doctype": OWNERSHIP, "app_name": app_name,
                              "role": role, "is_active": 1, "notes": notes})
        doc.insert()
    return {"name": doc.name, "role": role, "app_name": app_name}


def _find_role_references(role_name: str):
    """Scan database-backed Link fields targeting Role. Errors abort deletion."""
    found = []
    for doctype in frappe.get_all("DocType", pluck="name"):
        if doctype in INTERNAL_DOCTYPES or not frappe.db.table_exists(doctype):
            continue
        meta = frappe.get_meta(doctype)
        for field in meta.fields:
            if field.fieldtype != "Link" or field.options != "Role":
                continue
            if not field.fieldname or not frappe.db.has_column(doctype, field.fieldname):
                continue
            if frappe.db.exists(doctype, {field.fieldname: role_name}):
                found.append({"doctype": doctype, "field": field.fieldname})
    return found


def _log(app_name, role, status, reason="", details=None, dry_run=False):
    frappe.get_doc({
        "doctype": LOG, "app_name": app_name, "role": role, "status": status,
        "reason": reason, "details": json.dumps(details or [], ensure_ascii=False),
        "dry_run": int(dry_run), "executed_by": frappe.session.user,
        "executed_on": now_datetime(),
    }).insert(ignore_permissions=True)


def _process(app_name: str, dry_run: bool):
    records = frappe.get_all(OWNERSHIP,
        filters={"app_name": app_name, "is_active": 1},
        fields=["name", "role"], order_by="role asc")
    results = []
    for record in records:
        role = record.role
        if not frappe.db.exists("Role", role):
            _log(app_name, role, "Skipped", "Role record no longer exists.", dry_run=dry_run)
            results.append({"role": role, "status": "Skipped", "reason": "Role record no longer exists."})
            if not dry_run:
                frappe.delete_doc(OWNERSHIP, record.name, ignore_permissions=True)
            continue
        try:
            refs = _find_role_references(role)
            if refs:
                reason = "Role is referenced by one or more DocTypes."
                _log(app_name, role, "Skipped", reason, refs, dry_run)
                results.append({"role": role, "status": "Skipped", "reason": reason, "references": refs})
                continue
            if dry_run:
                _log(app_name, role, "Would Delete", "No Link-field references found.", dry_run=True)
                results.append({"role": role, "status": "Would Delete", "reason": "No Link-field references found."})
                continue
            # Remove the registry Link first so Frappe's own link checker does not
            # treat our ownership row as a reason to block deletion. A savepoint
            # restores the registry if Role deletion or audit logging fails.
            savepoint = "role_cleanup_delete"
            frappe.db.savepoint(savepoint)
            try:
                frappe.delete_doc(OWNERSHIP, record.name, ignore_permissions=True)
                frappe.delete_doc("Role", role, ignore_permissions=True)
                _log(app_name, role, "Deleted", "Role deleted successfully.")
            except Exception:
                frappe.db.rollback(save_point=savepoint)
                raise
            results.append({"role": role, "status": "Deleted", "reason": "Role deleted successfully."})
        except Exception:
            error = frappe.get_traceback()
            frappe.log_error(title=f"Role cleanup failed: {role}", message=error)
            _log(app_name, role, "Failed", "Frappe blocked deletion or an error occurred.",
                 {"error": error[-2500:]}, dry_run)
            results.append({"role": role, "status": "Failed",
                            "reason": "Frappe blocked deletion or an error occurred."})
    return results


@frappe.whitelist()
def preview_cleanup(app_name: str):
    _require_manager()
    app_name = (app_name or "").strip()
    if not app_name:
        frappe.throw("Select an app to preview.")
    return {"app_name": app_name, "dry_run": True, "results": _process(app_name, True)}


@frappe.whitelist()
def cleanup_removed_app(app_name: str, confirm: int = 0):
    _require_manager()
    app_name = (app_name or "").strip()
    if not app_name or not int(confirm):
        frappe.throw("App name and explicit confirmation are required.")
    if app_name in frappe.get_installed_apps():
        frappe.throw(f"{app_name} is still installed. Uninstall it through Bench so the lifecycle hook can run.")
    return {"app_name": app_name, "dry_run": False, "results": _process(app_name, False)}


def cleanup_during_uninstall(app_name: str):
    if not app_name or app_name == "role_cleanup":
        return
    if not frappe.db.table_exists(OWNERSHIP):
        return
    results = _process(app_name, False)
    frappe.logger("role_cleanup").info(
        "Uninstall cleanup for %s: %s", app_name, json.dumps(results, default=str)
    )


@frappe.whitelist()
def get_roles():
    """Return selectable non-standard roles for the direct cleanup manager."""
    _require_manager()
    roles = frappe.get_all(
        "Role",
        filters={"name": ["not in", ["All", "Guest", "Administrator", "Desk User", "System Manager"]]},
        fields=["name", "desk_access"],
        order_by="name asc",
    )
    for item in roles:
        item["assigned_users"] = frappe.db.count("Has Role", {"role": item.name})
        item["references"] = _find_role_references(item.name)
        item["reference_count"] = len(item["references"])
    return roles


@frappe.whitelist()
def preview_selected_roles(roles):
    """Dry-run preview for explicitly selected existing roles."""
    _require_manager()
    if isinstance(roles, str):
        roles = json.loads(roles)
    if not isinstance(roles, list) or not roles:
        frappe.throw("Select at least one role.")
    results = []
    for role in dict.fromkeys(roles):
        if not frappe.db.exists("Role", role):
            results.append({"role": role, "status": "Skipped", "reason": "Role does not exist."})
            continue
        refs = _find_role_references(role)
        users = frappe.db.count("Has Role", {"role": role})
        if refs or users:
            results.append({"role": role, "status": "Blocked", "reason": "Role is still in use.",
                            "assigned_users": users, "references": refs})
        else:
            results.append({"role": role, "status": "Ready", "reason": "No user assignments or Link-field references found."})
    return results


@frappe.whitelist()
def cleanup_selected_roles(roles, confirm: int = 0):
    """Delete explicitly selected roles after rechecking all known references."""
    _require_manager()
    if isinstance(roles, str):
        roles = json.loads(roles)
    if not isinstance(roles, list) or not roles or not int(confirm):
        frappe.throw("Select roles and confirm the cleanup operation.")
    results = []
    protected = {"All", "Guest", "Administrator", "Desk User", "System Manager", "Role Cleanup Admin"}
    for role in dict.fromkeys(roles):
        if role in protected:
            results.append({"role": role, "status": "Blocked", "reason": "This is a protected system/admin role."})
            continue
        if not frappe.db.exists("Role", role):
            results.append({"role": role, "status": "Skipped", "reason": "Role does not exist."})
            continue
        try:
            refs = _find_role_references(role)
            users = frappe.db.count("Has Role", {"role": role})
            if refs or users:
                results.append({"role": role, "status": "Blocked", "reason": "Role is still in use.",
                                "assigned_users": users, "references": refs})
                _log("manual", role, "Skipped", "Role is still in use.", {"users": users, "references": refs})
                continue
            frappe.delete_doc("Role", role, ignore_permissions=True)
            _log("manual", role, "Deleted", "Role deleted by Role Cleanup Manager.")
            results.append({"role": role, "status": "Deleted", "reason": "Role deleted successfully."})
        except Exception:
            error = frappe.get_traceback()
            frappe.log_error(title=f"Manual role cleanup failed: {role}", message=error)
            results.append({"role": role, "status": "Failed", "reason": "Frappe blocked deletion or an error occurred."})
            _log("manual", role, "Failed", "Frappe blocked deletion or an error occurred.", {"error": error[-2500:]})
    return results
