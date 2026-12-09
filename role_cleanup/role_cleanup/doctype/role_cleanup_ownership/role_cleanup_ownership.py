import frappe
from frappe.model.document import Document


class RoleCleanupOwnership(Document):
    def validate(self):
        self.app_name = (self.app_name or "").strip()
        if not self.app_name:
            frappe.throw("Owning App is required.")
        if self.app_name == "role_cleanup":
            frappe.throw("Role Cleanup cannot own its internal roles.")
        if not frappe.db.exists("Role", self.role):
            frappe.throw(f"Role does not exist: {self.role}")
        existing = frappe.db.get_value(
            "Role Cleanup Ownership", {"role": self.role},
            ["name", "app_name"], as_dict=True
        )
        if existing and existing.name != self.name:
            frappe.throw(f"{self.role} is already registered to {existing.app_name}.")
