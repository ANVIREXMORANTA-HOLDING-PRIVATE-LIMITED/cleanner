frappe.pages["role-cleanup-dashboard"].on_page_load = function (wrapper) {
  const page = frappe.ui.make_app_page({
    parent: wrapper, title: __("Role Cleanup Dashboard"), single_column: true,
  });
  const $main = $(page.main);
  $main.html(`
    <div class="role-cleanup-dashboard">
      <div class="alert alert-warning"><strong>${__("Safety first")}:</strong>
        ${__("Only explicitly registered roles are considered. Preview never deletes.")}</div>
      <div class="form-group">
        <label>${__("Owning app package name")}</label>
        <input id="rc-app" class="form-control" placeholder="my_custom_app">
      </div>
      <div class="form-group">
        <label>${__("Role to register")}</label>
        <input id="rc-role" class="form-control" placeholder="Exact Role name">
      </div>
      <div class="form-group">
        <label>${__("Notes (optional)")}</label>
        <input id="rc-notes" class="form-control">
      </div>
      <button class="btn btn-default" id="rc-register">${__("Register role")}</button>
      <button class="btn btn-primary" id="rc-preview">${__("Preview cleanup")}</button>
      <button class="btn btn-danger" id="rc-clean">${__("Clean up removed app")}</button>
      <div id="rc-message" class="margin-top"></div>
      <div id="rc-results" class="margin-top"></div>
      <p class="text-muted small margin-top">${__("Destructive manual cleanup is allowed only after the owning app is uninstalled. The uninstall hook is the automatic path.")}</p>
    </div>`);
  const appName = () => $main.find("#rc-app").val().trim();
  const message = (text, type = "info") => $main.find("#rc-message").html(
    `<div class="alert alert-${type}">${frappe.utils.escape_html(text)}</div>`
  );
  const render = (data) => {
    const rows = (data.results || []).map((r) => `<tr>
      <td>${frappe.utils.escape_html(r.role || "")}</td>
      <td>${frappe.utils.escape_html(r.status || "")}</td>
      <td>${frappe.utils.escape_html(r.reason || "")}</td>
    </tr>`).join("");
    $main.find("#rc-results").html(`<h4>${__("Results for")} ${frappe.utils.escape_html(data.app_name || "")}</h4>
      <table class="table table-bordered"><thead><tr><th>${__("Role")}</th><th>${__("Status")}</th><th>${__("Details")}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="3">${__("No registered roles found.")}</td></tr>`}</tbody></table>`);
  };
  $main.find("#rc-register").on("click", () => {
    const app_name = appName();
    const role = $main.find("#rc-role").val().trim();
    const notes = $main.find("#rc-notes").val().trim();
    if (!app_name || !role) return message(__("Enter both app name and exact Role name."), "warning");
    frappe.call({method:"role_cleanup.api.register_role", args:{app_name, role, notes}, freeze:true,
      callback:(r) => { if (r.message) { message(__("Role registered."), "success"); $main.find("#rc-role, #rc-notes").val(""); } }});
  });
  $main.find("#rc-preview").on("click", () => {
    const app_name = appName();
    if (!app_name) return message(__("Enter an app package name."), "warning");
    frappe.call({method:"role_cleanup.api.preview_cleanup", args:{app_name}, freeze:true,
      callback:(r) => r.message && render(r.message)});
  });
  $main.find("#rc-clean").on("click", () => {
    const app_name = appName();
    if (!app_name) return message(__("Enter an app package name."), "warning");
    frappe.confirm(__("Delete safe registered roles owned by {0}? This cannot be undone.", [app_name]), () => {
      frappe.call({method:"role_cleanup.api.cleanup_removed_app", args:{app_name, confirm:1},
        freeze:true, freeze_message:__("Cleaning up roles..."), callback:(r) => r.message && render(r.message)});
    });
  });
};
