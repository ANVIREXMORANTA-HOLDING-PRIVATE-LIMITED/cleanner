app_name = "role_cleanup"
app_title = "Role Cleaner"
app_publisher = "ANVIREXMORANTA HOLDING PRIVATE LIMITED"
app_description = "Professional role inventory, audit, and safe cleanup for Frappe"
app_license = "MIT"
app_version = "0.2.0"
required_apps = ["frappe"]

before_app_uninstall = "role_cleanup.uninstall.before_app_uninstall"

page_js = {
    "role-cleanup-dashboard": "public/js/role_cleanup_dashboard.js",
}

after_install = "role_cleanup.install.after_install"
after_migrate = "role_cleanup.install.after_migrate"
