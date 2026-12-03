// Mounted in every signed-in frame: what the browser kept ("clippifi:" keys: drafts, half-filled
// forms) belongs to one account. When a different account opens the app here, it's cleared; the
// same account signing out and back in keeps its unfinished drafts. An inline script, so it runs
// before the page reads any saved draft (no flash of another account's data).
export function StorageOwner({ userId }: { userId: string }) {
  const id = JSON.stringify(userId).replace(/</g, "\\u003c");
  const code = `try{var o=localStorage.getItem("clippifi:owner");if(o!==${id}){[localStorage,sessionStorage].forEach(function(s){Object.keys(s).forEach(function(k){if(k.indexOf("clippifi:")===0)s.removeItem(k)})});localStorage.setItem("clippifi:owner",${id})}}catch(e){}`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
