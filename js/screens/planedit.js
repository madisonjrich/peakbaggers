// PLAN EDIT: the small form for adding or changing one line of a trip plan (js/planitems.js).
// fields: [key, label, type, options]. Types: text, textarea, url, day (pick one of the trip's days),
// pick (one of options [[value, label]]), person (one hiker), people (any hikers), toggle (done "Y").
var PlanEdit = (function () {
  "use strict";
  var h = U.h;
  function open(title, item, fields, days, done) {
    var rec = Object.assign({ day: "", time: "", text: "", note: "", who: "", "with": "", done: "", url: "" }, item);
    var isNew = !item.id, msg = h("p", { role: "status", class: "small save-msg" });
    var form = h("div", { class: "plan-form" });
    fields.forEach(function (f) {
      var key = f[0], label = f[1], type = f[2], opts = f[3], id = "pf-" + key;
      if (type === "text" || type === "url") {
        var inp = h("input", { type: type === "url" ? "url" : "text", id: id, value: rec[key] || "", maxlength: key === "time" ? "40" : "500",
          autocomplete: "off", placeholder: type === "url" ? "https://" : "" });
        inp.addEventListener("input", function () { rec[key] = inp.value; });
        form.appendChild(h("label", { for: id }, label)); form.appendChild(inp);
      } else if (type === "textarea") {
        var ta = h("textarea", { id: id, maxlength: "500" }, rec[key] || "");
        ta.addEventListener("input", function () { rec[key] = ta.value; });
        form.appendChild(h("label", { for: id }, label)); form.appendChild(ta);
      } else if (type === "day" || type === "pick") {
        var list = type === "day" ? days.map(function (d) { return [d, PlanItems.dayName(d)]; }) : opts;
        if (type === "day" && !rec[key] && list[0]) rec[key] = list[0][0];
        var sel = h("select", { id: id }, list.map(function (o) { return h("option", { value: o[0], selected: rec[key] === o[0] }, o[1]); }));
        if (type === "pick" && !rec[key] && list[0]) rec[key] = list[0][0];
        sel.addEventListener("change", function () { rec[key] = sel.value; });
        form.appendChild(h("label", { for: id }, label)); form.appendChild(sel);
      } else if (type === "person" || type === "people") {
        var box = h("div", { class: "chips" });
        var draw = function () {
          U.clear(box);
          var on = PlanItems.ids(rec[key]);
          App.hikers().forEach(function (p) {
            box.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(on.indexOf(p.id) >= 0), onclick: function () {
              var i = on.indexOf(p.id);
              if (type === "person") on = i >= 0 ? [] : [p.id]; else if (i >= 0) on.splice(i, 1); else on.push(p.id);
              rec[key] = on.join(","); draw(); } }, p.trail || p.name));
          });
        };
        draw();
        form.appendChild(h("h3", { class: "sub" }, label)); form.appendChild(box);
      } else if (type === "toggle") {
        var b = h("button", { type: "button", class: "chip mt", "aria-pressed": String(rec[key] === "Y"), onclick: function () {
          rec[key] = rec[key] === "Y" ? "" : "Y"; b.setAttribute("aria-pressed", String(rec[key] === "Y")); } }, label);
        form.appendChild(h("div", null, b));
      }
    });
    var close = App.sheet(title, h("div", null, form, msg,
      h("div", { class: "row mt" },
        isNew ? null : h("button", { type: "button", class: "btn light grow", onclick: function () { PlanItems.remove(rec).then(function () { close(); done(); }); } }, "Remove"),
        h("button", { type: "button", class: "btn grow", onclick: function () {
          if (!String(rec.text || "").trim() && fields.some(function (f) { return f[0] === "text"; })) { msg.textContent = "Fill in " + fields.filter(function (f) { return f[0] === "text"; })[0][1].toLowerCase() + "."; return; }
          if (rec.url && !/^https:\/\//.test(rec.url.trim())) { msg.textContent = "Links must start with https://"; return; }
          if (isNew) rec.id = U.newId();
          PlanItems.save(rec).then(function (r) { if (r && r.ok === false) return; close(); done(); });
        } }, "Save"))), "plan-sheet");
  }
  return { open: open };
})();
