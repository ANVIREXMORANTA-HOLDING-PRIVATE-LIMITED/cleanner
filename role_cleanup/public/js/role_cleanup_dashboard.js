frappe.pages["role-cleanup-dashboard"].on_page_load = function (wrapper) {
  const page = frappe.ui.make_app_page({
    parent: wrapper,
    title: "Role Cleanup Manager",
    single_column: true
  });
  page.set_primary_action("Refresh Roles", () => load_roles(), "refresh");
  const root = $(wrapper).find(".layout-main-section");
  root.html(`
    <div class="role-cleanup-manager">
      <p class="text-muted">Select roles to review. Roles assigned to users or referenced by Link fields cannot be deleted.</p>
      <div class="mb-3">
        <input class="form-control role-search" placeholder="Search roles..." />
      </div>
      <div class="mb-3">
        <button class="btn btn-default select-visible">Select visible</button>
        <button class="btn btn-default clear-selection">Clear selection</button>
        <button class="btn btn-default preview-selected">Preview selected</button>
        <button class="btn btn-danger delete-selected">Delete selected</button>
      </div>
      <div class="role-list"><div class="text-muted">Loading roles...</div></div>
      <div class="role-preview mt-4"></div>
    </div>`);
  let roles = [];
  let selected = new Set();
  function render() {
    const q = root.find(".role-search").val().toLowerCase();
    const visible = roles.filter(r => r.name.toLowerCase().includes(q));
    const html = visible.map(r => `
      <label class="role-row" style="display:flex;gap:12px;align-items:center;padding:10px;border-bottom:1px solid var(--border-color)">
        <input type="checkbox" class="role-check" data-role="${frappe.utils.escape_html(r.name)}" ${selected.has(r.name) ? "checked" : ""}>
        <span style="flex:1"><strong>${frappe.utils.escape_html(r.name)}</strong>
        <small class="text-muted"> · Users: ${r.assigned_users} · References: ${r.reference_count}</small></span>
        ${r.assigned_users || r.reference_count ? '<span class="indicator-pill orange">In use</span>' : '<span class="indicator-pill green">No detected use</span>'}
      </label>`).join("");
    root.find(".role-list").html(html || '<p class="text-muted">No matching roles.</p>');
    root.find(".role-list .role-check").on("change", function () {
      const name = $(this).attr("data-role");
      this.checked ? selected.add(name) : selected.delete(name);
    });
  }
  function load_roles() {
    frappe.call({method:"role_cleanup.api.get_roles"}).then(r => {
      roles = r.message || [];
      render();
    });
  }
  root.on("input", ".role-search", render);
  root.on("click", ".select-visible", () => {
    const q = root.find(".role-search").val().toLowerCase();
    roles.filter(r => r.name.toLowerCase().includes(q)).forEach(r => selected.add(r.name));
    render();
  });
  root.on("click", ".clear-selection", () => { selected.clear(); render(); root.find(".role-preview").empty(); });
  root.on("click", ".preview-selected", () => {
    if (!selected.size) return frappe.msgprint("Select at least one role.");
    frappe.call({method:"role_cleanup.api.preview_selected_roles",args:{roles:Array.from(selected)}}).then(r => {
      const rows = r.message || [];
      root.find(".role-preview").html('<h4>Cleanup Preview</h4>' + rows.map(x =>
        '<div class="alert alert-' + (x.status === "Ready" ? "success" : "warning") + '"><strong>' +
        frappe.utils.escape_html(x.role) + '</strong>: ' + frappe.utils.escape_html(x.status + " — " + x.reason) +
        (x.assigned_users ? ' (assigned users: ' + x.assigned_users + ')' : '') + '</div>').join(""));
    });
  });
  root.on("click", ".delete-selected", () => {
    if (!selected.size) return frappe.msgprint("Select at least one role.");
    frappe.confirm("Delete the selected roles that pass the safety checks? This cannot be undone.", () => {
      frappe.prompt([{fieldname:"confirm_text",fieldtype:"Data",label:"Type DELETE to confirm",reqd:1}],
        values => {
          if (values.confirm_text !== "DELETE") return frappe.msgprint("Confirmation text did not match.");
          frappe.call({method:"role_cleanup.api.cleanup_selected_roles",args:{roles:Array.from(selected),confirm:1}}).then(r => {
            frappe.msgprint({title:"Cleanup results",message:(r.message || []).map(x => x.role + ": " + x.status).join("<br>"),wide:true});
            selected.clear(); root.find(".role-preview").empty(); load_roles();
          });
        }, "Confirm Role Cleanup", "Continue");
    });
  });
  load_roles();
};
