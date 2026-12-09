from setuptools import setup, find_packages
from role_cleanup import __version__

setup(
    name="role_cleanup",
    version=__version__,
    description="Safe cleanup of app-owned orphan roles in Frappe / ERPNext",
    author="ANVIREXMORANTA HOLDING PRIVATE LIMITED",
    packages=find_packages(),
    include_package_data=True,
    zip_safe=False,
)
