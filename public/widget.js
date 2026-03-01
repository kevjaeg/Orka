/**
 * Orka Chat Widget - Standalone embed script.
 *
 * Usage:
 *   <script src="https://orka.app/widget.js"
 *     data-bot-id="my-bot-slug"
 *     data-color="#6366f1"
 *     data-position="bottom-right">
 *   </script>
 *
 * Vanilla JS IIFE -- no dependencies, no build step.
 * Target size: < 5 KB minified.
 */
(function () {
  "use strict";

  // -----------------------------------------------------------------------
  // 1. Read configuration from script tag attributes
  // -----------------------------------------------------------------------

  var scriptEl = document.currentScript;
  if (!scriptEl) {
    // Fallback: find the last script tag with our src
    var scripts = document.querySelectorAll('script[src*="widget.js"]');
    scriptEl = scripts[scripts.length - 1];
  }

  if (!scriptEl) {
    console.error("Orka: Could not locate widget script element.");
    return;
  }

  var botId = scriptEl.getAttribute("data-bot-id");
  if (!botId) {
    console.error("Orka: data-bot-id attribute is required");
    return;
  }

  var color = scriptEl.getAttribute("data-color") || "#6366f1";
  var position = scriptEl.getAttribute("data-position") || "bottom-right";
  var isLeft = position === "bottom-left";

  // Derive origin from script src (handles cross-origin embedding)
  var scriptSrc = scriptEl.getAttribute("src") || "";
  var origin = "";
  try {
    var url = new URL(scriptSrc, window.location.href);
    origin = url.origin;
  } catch (_e) {
    // Fallback: use current page origin
    origin = window.location.origin;
  }

  var iframeSrc = origin + "/chat/" + encodeURIComponent(botId) + "?embed=true";

  // -----------------------------------------------------------------------
  // 2. State
  // -----------------------------------------------------------------------

  var isOpen = false;
  var iframeLoaded = false;
  var iframeEl = null;
  var containerEl = null;

  // -----------------------------------------------------------------------
  // 3. Create host element with Shadow DOM for style isolation
  // -----------------------------------------------------------------------

  var hostEl = document.createElement("div");
  hostEl.id = "orka-widget-host";
  var shadow = hostEl.attachShadow
    ? hostEl.attachShadow({ mode: "open" })
    : hostEl; // Fallback for very old browsers

  // -----------------------------------------------------------------------
  // 4. Inject styles
  // -----------------------------------------------------------------------

  var styleEl = document.createElement("style");
  styleEl.textContent =
    // Reset and container
    ":host{all:initial;position:fixed;z-index:2147483647;font-family:system-ui,-apple-system,sans-serif;}" +
    // Toggle button
    ".orka-btn{position:fixed;z-index:2147483647;bottom:20px;" +
    (isLeft ? "left:20px;" : "right:20px;") +
    "width:56px;height:56px;border-radius:50%;border:none;cursor:pointer;" +
    "background:" + color + ";color:#fff;display:flex;align-items:center;justify-content:center;" +
    "box-shadow:0 4px 12px rgba(0,0,0,.15);transition:transform .2s ease,box-shadow .2s ease;}" +
    ".orka-btn:hover{transform:scale(1.05);box-shadow:0 6px 20px rgba(0,0,0,.2);}" +
    ".orka-btn svg{width:24px;height:24px;transition:transform .3s ease;}" +
    ".orka-btn .orka-icon-close{display:none;}" +
    ".orka-btn.orka-open .orka-icon-chat{display:none;}" +
    ".orka-btn.orka-open .orka-icon-close{display:block;}" +
    // Container for iframe
    ".orka-container{position:fixed;z-index:2147483646;bottom:88px;" +
    (isLeft ? "left:20px;" : "right:20px;") +
    "width:380px;height:min(560px,calc(100vh - 120px));" +
    "border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.15);" +
    "opacity:0;transform:translateY(16px) scale(.95);pointer-events:none;" +
    "transition:opacity .25s ease,transform .25s ease;background:#fff;border:1px solid #e5e7eb;}" +
    ".orka-container.orka-visible{opacity:1;transform:translateY(0) scale(1);pointer-events:auto;}" +
    ".orka-container iframe{width:100%;height:100%;border:none;}" +
    // Mobile responsive: full screen on small viewports
    "@media(max-width:639px){" +
    ".orka-container{top:0;left:0;right:0;bottom:0;width:100%;height:100%;border-radius:0;max-height:none;}" +
    ".orka-container.orka-visible~.orka-btn{bottom:12px;" + (isLeft ? "left:12px;" : "right:12px;") + "}" +
    "}";
  shadow.appendChild(styleEl);

  // -----------------------------------------------------------------------
  // 5. Create toggle button with SVG icons
  // -----------------------------------------------------------------------

  var btnEl = document.createElement("button");
  btnEl.className = "orka-btn";
  btnEl.setAttribute("aria-label", "Chat öffnen");

  // Chat icon (message circle)
  btnEl.innerHTML =
    '<svg class="orka-icon-chat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
    '<svg class="orka-icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  shadow.appendChild(btnEl);

  // -----------------------------------------------------------------------
  // 6. Toggle logic
  // -----------------------------------------------------------------------

  function toggle() {
    isOpen = !isOpen;

    if (isOpen) {
      btnEl.classList.add("orka-open");
      btnEl.setAttribute("aria-label", "Chat schliessen");

      // Lazy-load iframe on first open
      if (!iframeLoaded) {
        containerEl = document.createElement("div");
        containerEl.className = "orka-container";

        iframeEl = document.createElement("iframe");
        iframeEl.src = iframeSrc;
        iframeEl.setAttribute("title", "Orka Chat");
        iframeEl.setAttribute("allow", "clipboard-write");
        iframeEl.setAttribute("loading", "lazy");

        containerEl.appendChild(iframeEl);
        shadow.insertBefore(containerEl, btnEl);
        iframeLoaded = true;

        // Small delay to trigger CSS transition
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            if (containerEl) containerEl.classList.add("orka-visible");
          });
        });
      } else if (containerEl) {
        containerEl.classList.add("orka-visible");
      }
    } else {
      btnEl.classList.remove("orka-open");
      btnEl.setAttribute("aria-label", "Chat öffnen");
      if (containerEl) containerEl.classList.remove("orka-visible");
    }
  }

  btnEl.addEventListener("click", toggle);

  // -----------------------------------------------------------------------
  // 7. postMessage listener
  // -----------------------------------------------------------------------

  window.addEventListener("message", function (event) {
    if (!event.data || typeof event.data !== "object") return;

    var type = event.data.type;

    if (type === "orka:ready") {
      // iFrame reports ready -- nothing needed currently
    } else if (type === "orka:resize" && typeof event.data.height === "number") {
      // Optional resize support
      if (containerEl) {
        containerEl.style.height = Math.min(event.data.height, window.innerHeight - 120) + "px";
      }
    } else if (type === "orka:toggle") {
      toggle();
    }
  });

  // -----------------------------------------------------------------------
  // 8. Append to document
  // -----------------------------------------------------------------------

  document.body.appendChild(hostEl);
})();
