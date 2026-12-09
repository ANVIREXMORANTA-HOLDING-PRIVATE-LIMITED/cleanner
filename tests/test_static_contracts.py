import ast
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class TestRoleCleanupContracts(unittest.TestCase):
    def test_python_sources_parse(self):
        for path in (ROOT / "role_cleanup").rglob("*.py"):
            ast.parse(path.read_text(encoding="utf-8"), filename=str(path))

    def test_uninstall_hook_is_registered(self):
        hooks = (ROOT / "role_cleanup/hooks.py").read_text(encoding="utf-8")
        self.assertIn("before_app_uninstall", hooks)
        self.assertIn("role_cleanup.uninstall.before_app_uninstall", hooks)
        self.assertIn("after_migrate", hooks)

    def test_ownership_requires_explicit_role_link(self):
        data = json.loads((ROOT / "role_cleanup/role_cleanup/doctype/role_cleanup_ownership/role_cleanup_ownership.json").read_text(encoding="utf-8"))
        fields = {f["fieldname"]: f for f in data["fields"]}
        self.assertEqual(fields["role"]["fieldtype"], "Link")
        self.assertEqual(fields["role"]["options"], "Role")
        self.assertEqual(fields["app_name"]["fieldtype"], "Data")

    def test_role_deletion_is_not_forced(self):
        api = (ROOT / "role_cleanup/api.py").read_text(encoding="utf-8")
        self.assertIn('frappe.delete_doc("Role", role, ignore_permissions=True)', api)
        self.assertNotIn(", force=True)", api)

    def test_manual_cleanup_rechecks_assignments_and_ownership(self):
        api = (ROOT / "role_cleanup/api.py").read_text(encoding="utf-8")
        self.assertIn('frappe.db.count("Has Role", {"role": role_name})', api)
        self.assertIn("PROTECTED_ROLES", api)
        self.assertIn('savepoint = "role_cleanup_manual"', api)
        self.assertIn("frappe.db.rollback(save_point=savepoint)", api)

    def test_workspace_and_page_are_wired(self):
        workspace = json.loads((ROOT / "role_cleanup/role_cleanup/workspace/role_cleaner/role_cleaner.json").read_text(encoding="utf-8"))
        self.assertEqual(workspace["doctype"], "Workspace")
        self.assertIn("Role Cleanup Manager", [item["label"] for item in workspace["sidebar_items"]])
        page = json.loads((ROOT / "role_cleanup/page/role_cleanup_dashboard/role_cleanup_dashboard.json").read_text(encoding="utf-8"))
        self.assertEqual(page["page_name"], "role-cleanup-dashboard")
        js = (ROOT / "role_cleanup/public/js/role_cleanup_dashboard.js").read_text(encoding="utf-8")
        self.assertIn("cleanup_selected_roles", js)
        self.assertIn("preview_selected_roles", js)
        self.assertIn("btn-delete", js)

    def test_manual_cleanup_requires_uninstalled_app(self):
        api = (ROOT / "role_cleanup/api.py").read_text(encoding="utf-8")
        self.assertIn("app_name in frappe.get_installed_apps()", api)


if __name__ == "__main__":
    unittest.main()
