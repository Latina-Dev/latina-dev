// The old Docsify site used hash routes such as /#/pages/getting-started?id=section.
// Browsers never send the hash to the server, so Mintlify redirects can't match it.
// This sends those links to the same page on the Mintlify site. It only accepts plain
// page names and anchors, so a crafted hash can't send visitors to another site.
(function () {
  var match = window.location.hash.match(
    /^#\/([a-z0-9-]+(?:\/[a-z0-9-]+)*)?(?:\.md)?(?:\?id=([a-z0-9_-]+))?$/i
  );
  if (!match) return;
  var page = match[1] || "";
  var path = !page || page === "README" ? "/" : "/" + page;
  var anchor = match[2] ? "#" + match[2] : "";
  window.location.replace(path + anchor);
})();
