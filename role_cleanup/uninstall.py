from role_cleanup.api import cleanup_during_uninstall


def before_app_uninstall(app_name: str):
    """Frappe calls this hook before another app's modules are removed."""
    cleanup_during_uninstall(app_name)
