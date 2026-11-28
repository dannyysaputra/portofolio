// The thin brass line at the top that fills as the page scrolls. It is driven
// by a CSS scroll timeline (see `.progress-bar` in app/globals.css) and stays
// empty where the browser has none.
export default function ProgressBar() {
  return <div className="progress-bar" aria-hidden="true" />;
}
