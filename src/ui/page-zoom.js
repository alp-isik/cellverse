// A visitor can zoom the whole page with 2 fingers. Then a finger moves the page to see its other parts, so it must not turn the
// globe or change the scene, and 2 fingers must be able to zoom out again. The class page-zoomed gives the globe back to the
// browser (see globe.css).

// A browser can leave a tiny rest of a zoom.
const LEAST_ZOOM = 1.01;

export function isPageZoomed() {
  return (window.visualViewport?.scale ?? 1) > LEAST_ZOOM;
}

function showPageZoom() {
  document.documentElement.classList.toggle("page-zoomed", isPageZoomed());
}

showPageZoom();
window.visualViewport?.addEventListener("resize", showPageZoom);
