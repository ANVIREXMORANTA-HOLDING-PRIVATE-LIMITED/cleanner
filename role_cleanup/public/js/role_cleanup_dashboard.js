frappe.pages["role-cleanup-dashboard"].on_page_load = function (wrapper) {
  const page = frappe.ui.make_app_page({ parent: wrapper, title: __("Role Cleaner"), single_column: true });
  const $main = $(wrapper).find(".layout-main-section");
  let roles = [], selected = new Set(), filter = "all";
  page.set_primary_action(__("Refresh"), refresh, "refresh");
  page.add_menu_item(__("View Audit Log"), () => frappe.set_route("List", "Role Cleanup Log"));
  page.add_menu_item(__("Role Ownership Registry"), () => frappe.set_route("List", "Role Cleanup Ownership"));
  $main.html([
    '<div class="role-cleaner-dashboard"><div class="role-cleaner-hero"><div><div class="text-muted small">ADMINISTRATION / SECURITY</div><h2>' + __("Role Cleaner") + '</h2><p class="text-muted">' + __("Review role usage, preview cleanup, and safely remove unused roles.") + '</p></div>',
    '<div class="role-cleaner-actions"><button class="btn btn-default btn-refresh"><i class="fa fa-refresh"></i> ' + __("Refresh") + '</button> <button class="btn btn-primary btn-preview" disabled>' + __("Preview selected") + '</button> <button class="btn btn-danger btn-delete" disabled>' + __("Delete eligible") + '</button></div></div>',
    '<div class="role-cleaner-stats"><div class="role-stat"><div class="text-muted small">' + __("Total roles") + '</div><div class="role-stat-value" data-stat="total">—</div><div class="text-muted small">' + __("Including protected roles") + '</div></div>',
    '<div class="role-stat"><div class="text-muted small">' + __("No detected usage") + '</div><div class="role-stat-value text-success" data-stat="eligible">—</div><div class="text-muted small">' + __("Potential cleanup candidates") + '</div></div>',
    '<div class="role-stat"><div class="text-muted small">' + __("In use") + '</div><div class="role-stat-value text-warning" data-stat="in-use">—</div><div class="text-muted small">' + __("Assignments, references, or ownership") + '</div></div>',
    '<div class="role-stat"><div class="text-muted small">' + __("Selected") + '</div><div class="role-stat-value" data-stat="selected">0</div><div class="text-muted small">' + __("Roles in current selection") + '</div></div></div>',
    '<div class="role-cleaner-panel"><div class="role-cleaner-toolbar"><div class="role-cleaner-search"><i class="fa fa-search"></i><input type="search" class="form-control role-search" placeholder="' + __("Search roles...") + '"></div>',
    '<div class="role-cleaner-filters"><button class="btn btn-default active" data-filter="all">' + __("All roles") + '</button><button class="btn btn-default" data-filter="eligible">' + __("Eligible") + '</button><button class="btn btn-default" data-filter="blocked">' + __("In use") + '</button></div></div>',
    '<div class="role-cleaner-table-wrap"><table class="table role-cleaner-table"><thead><tr><th><input type="checkbox" class="select-page"></th><th>' + __("Role") + '</th><th>' + __("User assignments") + '</th><th>' + __("Link references") + '</th><th>' + __("Ownership") + '</th><th>' + __("Status") + '</th></tr></thead><tbody class="role-rows"><tr><td colspan="6" class="text-muted text-center">' + __("Loading roles...") + '</td></tr></tbody></table></div>',
    '<div class="role-cleaner-footer"><span class="text-muted role-count"></span><button class="btn btn-default btn-clear">' + __("Clear selection") + '</button></div></div>',
    '<div class="role-cleaner-bottom"><section class="role-cleaner-panel"><div class="role-panel-heading"><h4>' + __("Cleanup preview") + '</h4><span class="text-muted small">' + __("Preview before deleting") + '</span></div><div class="role-preview-content text-muted">' + __("No preview run yet.") + '</div></section>',
    '<section class="role-cleaner-panel"><div class="role-panel-heading"><h4>' + __("Recent activity") + '</h4><button class="btn btn-xs btn-default btn-audit">' + __("Open audit log") + '</button></div><div class="role-recent-activity text-muted">' + __("Loading activity...") + '</div></section></div>',
    '<div class="role-cleaner-notice"><i class="fa fa-shield"></i><span>' + __("Safety checks cover user assignments and database Link fields. They cannot detect every reference embedded in custom code, raw SQL, text, or external integrations. Review custom app logic and test on a backup or staging site.") + '</span></div></div>',
    '<style>.role-cleaner-dashboard{max-width:1500px;margin:0 auto;padding:8px 2px 28px}.role-cleaner-hero{display:flex;justify-content:space-between;align-items:center;gap:18px;margin:8px 0 22px;flex-wrap:wrap}.role-cleaner-hero h2{font-size:25px;font-weight:650;margin:6px 0}.role-cleaner-actions{display:flex;gap:8px;flex-wrap:wrap}.role-cleaner-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:18px}.role-stat{background:var(--card-bg);border:1px solid var(--border-color);border-radius:10px;padding:17px 18px;min-height:112px}.role-stat-value{font-size:29px;font-weight:650;line-height:1.4;margin:4px 0}.role-cleaner-panel{background:var(--card-bg);border:1px solid var(--border-color);border-radius:10px;padding:16px 18px;margin-bottom:16px;min-width:0}.role-cleaner-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}.role-cleaner-search{position:relative;min-width:230px;max-width:380px;flex:1}.role-cleaner-search .fa-search{position:absolute;left:12px;top:11px;color:var(--text-muted)}.role-cleaner-search input{padding-left:34px}.role-cleaner-filters{display:flex;gap:6px;flex-wrap:wrap}.role-cleaner-filters .active{background:var(--control-bg);border-color:var(--primary)}.role-cleaner-table-wrap{overflow-x:auto}.role-cleaner-table{margin-bottom:0;min-width:760px}.role-cleaner-table th{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-muted);font-weight:600}.role-cleaner-table td{vertical-align:middle}.role-cleaner-table .role-name{font-weight:600}.role-cleaner-footer{display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:12px;margin-top:4px}.role-cleaner-bottom{display:grid;grid-template-columns:1.15fr 1fr;gap:16px}.role-panel-heading{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px}.role-panel-heading h4{font-size:15px;font-weight:650;margin:0}.role-preview-row{padding:10px 0;border-bottom:1px solid var(--border-color)}.role-cleaner-notice{display:flex;gap:10px;align-items:flex-start;background:var(--subtle-fg);border-radius:8px;padding:12px 14px;color:var(--text-muted);font-size:12px;line-height:1.55;margin-top:2px}.role-activity-row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--border-color);font-size:12px}@media(max-width:900px){.role-cleaner-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.role-cleaner-bottom{grid-template-columns:1fr}}@media(max-width:560px){.role-cleaner-stats{grid-template-columns:1fr 1fr}.role-cleaner-hero{align-items:flex-start}.role-cleaner-actions{width:100%}.role-cleaner-actions button{flex:1}}</style>'
  ].join(""));
  function esc(value) { return frappe.utils.escape_html(String(value == null ? "" : value)); }
  function updateActions() {
    $main.find('[data-stat="selected"]').text(selected.size);
    $main.find(".btn-preview, .btn-delete").prop("disabled", selected.size === 0);
  }
  function visibleRoles() {
    const query = ($main.find(".role-search").val() || "").toLowerCase();
    return roles.filter(role => role.name.toLowerCase().includes(query) &&
      (filter === "all" || (filter === "eligible" ? !role.is_blocked : role.is_blocked)));
  }
  function renderRoles() {
    const visible = visibleRoles();
    const html = visible.map(role => {
      const checked = selected.has(role.name) ? "checked" : "";
      const status = role.is_blocked ? '<span class="indicator-pill orange">' + __("In use / protected") + '</span>' :
        '<span class="indicator-pill green">' + __("No detected usage") + '</span>';
      const owner = role.owned_by_app ? esc(role.owned_by_app) : '<span class="text-muted">—</span>';
      const detail = role.references && role.references.length ? '<div class="text-muted small">' +
        role.references.map(ref => esc(ref.doctype) + "." + esc(ref.field)).join(", ") + '</div>' : "";
      return '<tr><td><input type="checkbox" class="role-select" data-role="' + esc(role.name) + '" ' + checked + '></td><td><span class="role-name">' +
        esc(role.name) + '</span>' + detail + '</td><td>' + role.assigned_users + '</td><td>' + role.reference_count +
        '</td><td>' + owner + '</td><td>' + status + '</td></tr>';
    }).join("");
    $main.find(".role-rows").html(html || '<tr><td colspan="6" class="text-muted text-center">' + __("No roles match this filter.") + '</td></tr>');
    $main.find(".role-count").text(visible.length + " " + __("roles shown"));
    $main.find(".select-page").prop("checked", visible.length > 0 && visible.every(role => selected.has(role.name)));
    updateActions();
  }
  function renderRecent(logs) {
    const html = (logs || []).map(log => '<div class="role-activity-row"><div><strong>' + esc(log.role) + '</strong><div class="text-muted">' +
      esc(log.app_name) + ' · ' + esc(log.executed_by) + '</div></div><span>' + esc(log.status) + '</span></div>').join("");
    $main.find(".role-recent-activity").html(html || '<span class="text-muted">' + __("No cleanup activity recorded yet.") + '</span>');
  }
  function refresh() {
    $main.find(".role-rows").html('<tr><td colspan="6" class="text-muted text-center">' + __("Refreshing role inventory...") + '</td></tr>');
    return Promise.all([frappe.call({method:"role_cleanup.api.get_roles"}),frappe.call({method:"role_cleanup.api.get_dashboard_summary"})])
      .then(([roleResponse, summaryResponse]) => {
        roles = roleResponse.message || [];
        const summary = summaryResponse.message || {};
        $main.find('[data-stat="total"]').text(summary.total_roles || 0);
        $main.find('[data-stat="eligible"]').text(roles.filter(role => !role.is_blocked).length);
        $main.find('[data-stat="in-use"]').text(roles.filter(role => role.is_blocked).length);
        renderRoles(); renderRecent(summary.recent_logs || []);
      }).catch(() => frappe.msgprint({title:__("Could not load Role Cleaner"),message:__("Check your permissions and server error log, then try Refresh again."),indicator:"red"}));
  }
  function preview() {
    if (!selected.size) return Promise.resolve([]);
    $main.find(".role-preview-content").html('<span class="text-muted">' + __("Checking selected roles...") + '</span>');
    return frappe.call({method:"role_cleanup.api.preview_selected_roles",args:{roles:Array.from(selected)}}).then(response => {
      const rows = response.message || [], ready = rows.filter(row => row.status === "Ready").length;
      const html = rows.map(row => '<div class="role-preview-row"><div class="d-flex justify-content-between"><strong>' + esc(row.role) +
        '</strong><span class="indicator-pill ' + (row.status === "Ready" ? "green" : "orange") + '">' + esc(row.status) +
        '</span></div><div class="text-muted small">' + esc(row.reason) + '</div></div>').join("");
      $main.find(".role-preview-content").html('<div class="mb-3"><strong>' + ready + '</strong> ' + __("of") +
        ' <strong>' + rows.length + '</strong> ' + __("selected roles are eligible.") + '</div>' + html);
      return rows;
    }).catch(() => { frappe.msgprint({title:__("Preview failed"),message:__("Unable to check selected roles. See the Error Log."),indicator:"red"}); return []; });
  }
  function deleteEligible() {
    if (!selected.size) return;
    preview().then(rows => {
      if (!rows.some(row => row.status === "Ready")) return frappe.msgprint(__("No selected roles passed the safety checks."));
      frappe.confirm(__("The server will recheck every selected role and delete only those that still pass all checks. This cannot be undone. Continue?"), () => {
        frappe.prompt([{fieldname:"confirmation",fieldtype:"Data",label:__("Type DELETE to confirm"),reqd:1}], values => {
          if (values.confirmation !== "DELETE") return frappe.msgprint(__("Confirmation text did not match. Nothing was deleted."));
          frappe.call({method:"role_cleanup.api.cleanup_selected_roles",args:{roles:Array.from(selected),confirm:1}}).then(response => {
            const results = response.message || [], deleted = results.filter(row => row.status === "Deleted").length;
            frappe.msgprint({title:__("Cleanup completed"),indicator:deleted ? "green" : "orange",
              message:esc(deleted) + " " + __("role(s) deleted.") + "<br>" +
                results.map(row => esc(row.role) + ": " + esc(row.status) + " — " + esc(row.reason)).join("<br>"),wide:true});
            selected.clear(); refresh();
          });
        }, __("Confirm permanent deletion"), __("Delete roles"));
      });
    });
  }
  $main.on("change", ".role-select", function () {
    const name = $(this).attr("data-role"); this.checked ? selected.add(name) : selected.delete(name);
    updateActions(); const visible = visibleRoles();
    $main.find(".select-page").prop("checked", visible.length > 0 && visible.every(role => selected.has(role.name)));
  });
  $main.on("change", ".select-page", function () {
    const checked = this.checked; visibleRoles().forEach(role => checked ? selected.add(role.name) : selected.delete(role.name)); renderRoles();
  });
  $main.on("input", ".role-search", renderRoles);
  $main.on("click", "[data-filter]", function () {
    filter = $(this).attr("data-filter"); $main.find("[data-filter]").removeClass("active"); $(this).addClass("active"); renderRoles();
  });
  $main.on("click", ".btn-refresh", refresh);
  $main.on("click", ".btn-clear", () => { selected.clear(); renderRoles(); $main.find(".role-preview-content").text(__("Selection cleared.")); });
  $main.on("click", ".btn-preview", preview);
  $main.on("click", ".btn-delete", deleteEligible);
  $main.on("click", ".btn-audit", () => frappe.set_route("List", "Role Cleanup Log"));
  refresh();
};
