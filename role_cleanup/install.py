"""Install-time setup for Role Cleaner."""

import frappe


def after_install():
    _ensure_role()
    _ensure_workspace()


def after_migrate():
    _ensure_role()
    _ensure_workspace()


def _ensure_role():
    if not frappe.db.exists("Role", "Role Cleanup Admin"):
        frappe.get_doc({
            "doctype": "Role",
            "role_name": "Role Cleanup Admin",
            "desk_access": 1,
        }).insert(ignore_permissions=True)


def _ensure_workspace():
    if frappe.db.exists("Workspace", "Role Cleaner"):
        return
    workspace = frappe.get_doc({
        "doctype": "Workspace",
        "label": "Role Cleaner",
        "title": "Role Cleaner",
        "module": "Role Cleanup",
        "icon": "shield",
        "public": 1,
        "is_hidden": 0,
        "app": "role_cleanup",
        "content": '[{"id":"rolecleanerintro","type":"header","data":{"text":"<span class=\\"h4\\"><b>Role administration</b></span>","col":12}}]',
        "shortcuts": [],
        "links": [],
        "charts": [],
        "number_cards": [],
        "quick_lists": [],
        "custom_blocks": [],
        "roles": [{"role": "System Manager"}, {"role": "Role Cleanup Admin"}],
        "sidebar_items": [
            {"label": "Role Cleanup Manager", "type": "Link", "link_type": "Page",
             "link_to": "role-cleanup-dashboard", "child": 0, "indent": 0,
             "collapsible": 0, "keep_closed": 0, "show_arrow": 0, "open_in_new_tab": 0},
            {"label": "Cleanup Audit Log", "type": "Link", "link_type": "DocType",
             "link_to": "Role Cleanup Log", "child": 0, "indent": 0,
             "collapsible": 0, "keep_closed": 0, "show_arrow": 0, "open_in_new_tab": 0},
            {"label": "Role Ownership Registry", "type": "Link", "link_type": "DocType",
             "link_to": "Role Cleanup Ownership", "child": 0, "indent": 0,
             "collapsible": 0, "keep_closed": 0, "show_arrow": 0, "open_in_new_tab": 0}
        ],
    })
    workspace.insert(ignore_permissions=True)
