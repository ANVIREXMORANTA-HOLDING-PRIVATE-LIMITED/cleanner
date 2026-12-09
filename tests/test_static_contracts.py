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

    def test_ownership_requires_explicit_role_link(self):
        path = ROOT / "role_cleanup/role_cleanup/doctype/role_cleanup_ownership/role_cleanup_ownership.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        fields = {f["fieldname"]: f for f in data["fields"]}
        self.assertEqual(fields["role"]["fieldtype"], "Link")
        self.assertEqual(fields["role"]["options"], "Role")
        self.assertEqual(fields["app_name"]["fieldtype"], "Data")

    def test_role_deletion_is_not_forced(self):
        api = (ROOT / "role_cleanup/api.py").read_text(encoding="utf-8")
        self.assertIn('frappe.delete_doc("Role", role, ignore_permissions=True)', api)
        self.assertNotIn(", force=True)", api)

    def test_manual_cleanup_requires_uninstalled_app(self):
        api = (ROOT / "role_cleanup/api.py").read_text(encoding="utf-8")
        self.assertIn("app_name in frappe.get_installed_apps()", api)


if __name__ == "__main__":
    unittest.main()
