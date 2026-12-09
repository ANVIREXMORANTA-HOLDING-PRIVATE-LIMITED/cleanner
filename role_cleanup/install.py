"""Install-time setup for Role Cleanup."""

import frappe


def after_install():
    if not frappe.db.exists("Role", "Role Cleanup Admin"):
        frappe.get_doc({
            "doctype": "Role",
            "role_name": "Role Cleanup Admin",
            "desk_access": 1,
        }).insert(ignore_permissions=True)
