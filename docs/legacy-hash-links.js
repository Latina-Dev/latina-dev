// The old Docsify site used hash routes such as /#/pages/getting-started?id=section.
// Browsers never send the hash to the server, so Mintlify redirects can't match it.
// This sends those links to the same page on the Mintlify site.
(function () {
  var match = window.location.hash.match(/^#\/([^?]*)(?:\?id=(.*))?$/);
  if (!match) return;
  var page = match[1].replace(/\.md$/, "");
  var path = !page || page === "README" ? "/" : "/" + page;
  var anchor = match[2] ? "#" + match[2] : "";
  window.location.replace(path + anchor);
})();
