// domutils 4.1.0 fixes GHSA-67qx-9g9r-35qr, GHSA-42h4-gpjh-8xhf and related
// advisories, but domutils 4 no longer re-exports these domhandler predicates.
// cheerio 1.2.0 (through css-select 5) still reads them from domutils 3, and
// there is no patched 3.x release. This module supplies both.
//
// Remove it, and the "domutils" override, once cheerio accepts domutils 4.1+.
export * from "domutils-patched";
export {
  hasChildren,
  isCDATA,
  isComment,
  isDocument,
  isTag,
  isText,
} from "domhandler";
