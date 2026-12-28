// 404.html's second half: a profile or Code Lab address loads Code Lab, anything else says Not found.
// (A file, so the profile pages' script rule in 404.html allows it.)
if (CL_PROFILE) {
    if (CL_BASE) document.write('<script src="/test/assets/test-gate.js"><\/script>');
    document.write('<script src="' + CL_BASE + '/assets/dk-scores.js"><\/script><script src="' + CL_BASE + '/assets/dk-names.js"><\/script>' +
        '<script src="' + CL_BASE + '/codelab/program-store.js"><\/script><script src="' + CL_BASE + '/codelab/codelab.js"><\/script>');
} else {
    // (not a profile: the page isn't here; the studio's header)
    var h = document.getElementById('cl-top');
    h.removeAttribute('id');
    h.removeAttribute('class');
    h.setAttribute('data-site-header', '');
    h.setAttribute('data-site-root', '/');
    document.getElementById('cl').innerHTML = '<h1 style="font-family:var(--font-display);letter-spacing:.03em;font-weight:400;font-size:clamp(34px,6vw,56px);margin:24px 0 8px">Not found</h1>' +
        '<p style="color:var(--text-2)">There\u2019s no page at this address. <a href="/" style="color:var(--btn-purple-light);font-weight:700">Go to the home page</a></p>';
    document.write('<script src="/assets/site.js"><\/script>');
}
